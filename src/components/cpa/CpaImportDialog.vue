<script setup>
// Dialog นำเข้า CPA จากไฟล์ XML (B-23 · E21) — เลือกไฟล์ .xml ≤ 1 MB → อ่านด้วย FileReader + DOMParser → แสดงสรุปให้ยืนยัน → นำเข้า
// emit import({ data, fileName }) — data = ผลจาก parseCpaXml · หน้าเป็นผู้เพิ่มแถว / เวอร์ชันใหม่ในสถานะ "ทดสอบ"
// ชั่วคราวจนกว่าจะมี API: backend ตรวจไฟล์กับ Schema และบันทึก — หน้าจอส่งไฟล์ไปแทนการอ่านเอง
import { computed, ref, watch } from "vue";
import AppDialog from "@/components/AppDialog.vue";
import FieldLabel from "@/components/FieldLabel.vue";
import AlertBox from "@/components/AlertBox.vue";
import KeyValueList from "@/components/KeyValueList.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import AppDataTable from "@/components/AppDataTable.vue";
import { importChanges, importError, importedVersion, isCpaFile, parseCpaXml, weakenedSecurity } from "@/components/cpa/cpa-utils.js";
import { formatValue } from "@/components/cpa/cpa-format.js";
import { cpaText } from "@/content/cpa.js";
import { common } from "@/content/common.js";
import { useDisplay } from "vuetify";

const props = defineProps({
  // รายการ CPA ปัจจุบัน — ใช้บอกว่าไฟล์จะเป็นเวอร์ชันใหม่ของรายการเดิมหรือเป็นรายการใหม่
  cpas: { type: Array, required: true },
  ownPartyId: { type: String, required: true },
});
const open = defineModel({ type: Boolean, default: false });
const emit = defineEmits(["import"]);
const t = cpaText.importDialog;
const { smAndUp } = useDisplay();

const file = ref(null);
const parsed = ref(null);
const error = ref("");
const reading = ref(false);
const fileOf = (v) => (Array.isArray(v) ? v[0] : v);

watch(open, (v) => {
  if (!v) return;
  file.value = null;
  parsed.value = null;
  error.value = "";
});

watch(file, async (v) => {
  const f = fileOf(v);
  parsed.value = null;
  error.value = "";
  if (!f) return;
  if (!isCpaFile(f)) {
    error.value = t.fileInvalid;
    return;
  }
  reading.value = true;
  try {
    const data = parseCpaXml(await f.text(), props.ownPartyId);
    if (fileOf(file.value) !== f) return; // ผู้ใช้เปลี่ยนไฟล์ระหว่างอ่าน
    if (!data) return (error.value = t.notCpa);
    // กฎเดียวกับ CpaFormDialog (endpoint https://, ค่าตัวเลข > 0) — ไม่ผ่าน = นำเข้าไม่ได้
    const invalid = importError(data, !props.cpas.some((c) => c.id === data.cpaId));
    if (invalid) return (error.value = t.invalid[invalid]);
    parsed.value = data;
  } catch {
    error.value = t.notCpa;
  } finally {
    reading.value = false;
  }
});

const existing = computed(() => (parsed.value ? props.cpas.find((c) => c.id === parsed.value.cpaId) : null));
const summary = computed(() => {
  const d = parsed.value;
  if (!d) return [];
  return [
    { label: t.cpaId, value: d.cpaId },
    { label: t.partyId, value: d.partyName ? `${d.partyId} · ${d.partyName}` : d.partyId },
    { label: t.endpoint, value: d.endpoint || t.none },
    { label: t.version, value: d.version || t.none },
    { label: t.actions, value: d.actions.length ? d.actions.join(", ") : t.none },
  ];
});
// ทุกฟิลด์ที่จะเปลี่ยน: ค่าเดิม → ค่าใหม่ (CPA ใหม่ = ค่าเดิมว่าง)
const changes = computed(() => (parsed.value ? importChanges(existing.value, parsed.value) : []));
const changeRows = computed(() =>
  changes.value.map((c) => ({ key: c.key, label: cpaText.form[c.key], before: existing.value ? formatValue(c.before) : t.none, after: formatValue(c.after) })),
);
const weakenedKeys = computed(() => weakenedSecurity(changes.value));
const weakened = computed(() => weakenedKeys.value.map((k) => cpaText.form[k]).join(" และ"));
const outcome = computed(() => {
  const d = parsed.value;
  if (!d) return "";
  return existing.value
    ? t.asNewVersion(d.cpaId, existing.value.version, importedVersion(existing.value, d.version))
    : t.asNew(d.cpaId);
});

const submit = () => {
  if (!parsed.value) return;
  emit("import", { data: parsed.value, fileName: fileOf(file.value).name });
  open.value = false;
};
</script>

<template>
  <AppDialog v-model="open" :title="t.title" :subtitle="t.subtitle">
    <div class="d-flex flex-column ga-4">
      <div>
        <FieldLabel :label="t.file" required for="cpa-import-file" />
        <v-file-input
          id="cpa-import-file"
          v-model="file"
          accept=".xml,application/xml,text/xml"
          :placeholder="t.filePlaceholder"
          prepend-icon=""
          prepend-inner-icon="fas fa-file-code"
          :error-messages="error"
          :loading="reading"
          :hint="reading ? t.reading : ''"
          persistent-hint
          show-size
        />
      </div>
      <template v-if="parsed">
        <div>
          <h3 class="pf-type-label-lg text-text-primary mb-2">{{ t.summaryTitle }}</h3>
          <KeyValueList :items="summary" :columns="1" class="summary" />
        </div>
        <AlertBox v-if="weakened" tone="warning" icon="fas fa-triangle-exclamation" :title="t.weakenedTitle">{{ t.weakened(weakened) }}</AlertBox>
        <div>
          <h3 class="pf-type-label-lg text-text-primary mb-2">{{ existing ? t.changesTitle : t.newTitle }}</h3>
          <v-card v-if="changeRows.length && smAndUp" class="pf-bordered">
            <AppDataTable :headers="t.headers" :items="changeRows" item-value="key" :paginate="false" class="changes">
              <template #item.after="{ item }">
                <span :class="weakenedKeys.includes(item.key) ? 'text-status-danger-fg pf-type-body-sm-strong' : ''">{{ item.after }}</span>
              </template>
            </AppDataTable>
          </v-card>
          <!-- จอแคบ: ตาราง 3 คอลัมน์ตัดคำจนอ่านยาก → แสดงเป็นรายการ ชื่อฟิลด์ / ค่าเดิม → ค่าใหม่ -->
          <v-card v-else-if="changeRows.length" class="pf-bordered">
            <dl class="changes-list">
              <div v-for="row in changeRows" :key="row.key" class="pa-4">
                <dt class="pf-type-label-md text-text-primary mb-1">{{ row.label }}</dt>
                <dd class="pf-type-body-sm text-text-secondary">
                  <span class="d-sr-only">{{ t.headers[1].title }}</span>{{ row.before }}
                  <v-icon icon="fas fa-arrow-right" size="x-small" class="mx-1" aria-hidden="true" />
                  <span class="d-sr-only">{{ t.headers[2].title }}</span>
                  <span :class="weakenedKeys.includes(row.key) ? 'text-status-danger-fg pf-type-body-sm-strong' : 'text-text-primary'">{{ row.after }}</span>
                </dd>
              </div>
            </dl>
          </v-card>
          <p v-else class="pf-type-body-sm text-text-secondary">{{ t.noChanges }}</p>
        </div>
        <AlertBox tone="info">{{ outcome }} · {{ t.statusNote }}</AlertBox>
      </template>
    </div>
    <template #actions>
      <SecondaryButton @click="open = false">{{ common.actions.cancel }}</SecondaryButton>
      <v-btn color="primary" prepend-icon="fas fa-file-import" :disabled="!parsed" @click="submit">{{ t.submit }}</v-btn>
    </template>
  </AppDialog>
</template>

<style scoped>
.summary :deep(dd),
.changes :deep(td),
.changes-list dd {
  word-break: break-all;
}
.changes-list > div + div {
  border-top: var(--pf-stroke-default) solid rgb(var(--v-theme-border-default));
}
</style>
