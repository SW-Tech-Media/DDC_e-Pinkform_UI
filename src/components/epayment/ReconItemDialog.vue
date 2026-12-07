<script setup>
// Dialog จัดการรายการไม่ตรง (B-26 แท็บ 3 · spec 2.3.6) — สถานะการจัดการ / วิธีแก้ไข / หมายเหตุ ≥ 10 ตัวอักษร / หลักฐาน
// การกระทบยอดไม่เปลี่ยนสถานะการชำระ (BR-EP-03) · emit save({ handling, resolution, note, evidenceName })
import { computed, ref, watch } from "vue";
import AppDialog from "@/components/AppDialog.vue";
import AlertBox from "@/components/AlertBox.vue";
import FieldLabel from "@/components/FieldLabel.vue";
import KeyValueList from "@/components/KeyValueList.vue";
import StatusBadge from "@/components/StatusBadge.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import { epaymentText } from "@/content/epayment.js";
import { common } from "@/content/common.js";
import { handlingKeys, resolutionKeys } from "@/mocks/epayment.js";
import { formatMoney } from "@/utils/format.js";
import { useDisplay } from "vuetify";

const props = defineProps({
  item: { type: Object, default: null },
});
const open = defineModel({ type: Boolean, default: false });
const emit = defineEmits(["save"]);
const r = epaymentText.reconcile;
const t = r.item;
const { smAndUp } = useDisplay();
const MIN_NOTE = 10;

const form = ref({ handling: "review", resolution: null, note: "", evidence: null });
const formRef = ref(null);
watch(open, (v) => {
  if (!v || !props.item) return;
  form.value = { handling: props.item.handling ?? "review", resolution: props.item.handling === "resolved" ? props.item.resolution ?? null : null, note: props.item.note ?? "", evidence: null };
  formRef.value?.resetValidation();
});

const handlingItems = handlingKeys.map((value) => ({ value, title: r.handling[value].label }));
const resolutionItems = resolutionKeys.map((value) => ({ value, title: r.resolutions[value] }));
const resolved = computed(() => form.value.handling === "resolved");
// วิธีแก้ไขเก็บเฉพาะเมื่อ "แก้ไขแล้ว" — เปลี่ยนเป็นสถานะอื่นแล้วล้างค่าในช่องให้ตรงกับที่จะบันทึก (ไม่แสดงค่าเก่าในช่องที่ปิดไว้)
watch(resolved, (v) => {
  if (!v) form.value.resolution = null;
});
const money = (v) => (v === null || v === undefined ? epaymentText.empty : formatMoney(v));
const summary = computed(() => {
  const i = props.item;
  if (!i) return [];
  return [
    { key: "requestNo", label: t.summary.requestNo, value: i.requestNo || epaymentText.empty },
    { key: "payId", label: t.summary.payId, value: i.payId ?? epaymentText.empty },
    { key: "systemAmount", label: t.summary.systemAmount, value: money(i.systemAmount) },
    { key: "bankAmount", label: t.summary.bankAmount, value: money(i.bankAmount) },
    { key: "result", label: t.summary.result, value: i.result },
  ];
});
const rules = {
  handling: [(v) => !!v || t.errors.required],
  resolution: [(v) => !resolved.value || !!v || t.errors.resolution],
  note: [(v) => (v ?? "").trim().length >= MIN_NOTE || t.errors.note],
};

// ไม่มีค่าใดเปลี่ยนจากที่บันทึกไว้ → ไม่บันทึก (ไม่ลงประวัติ / Audit Log) แจ้งในหน้าต่าง
const unchanged = ref(false);
watch(form, () => (unchanged.value = false), { deep: true });
const evidenceFile = () => (Array.isArray(form.value.evidence) ? form.value.evidence[0] : form.value.evidence);
const isUnchanged = () => {
  const i = props.item;
  const resolution = resolved.value ? form.value.resolution ?? null : null;
  const before = i.handling === "resolved" ? i.resolution ?? null : null;
  return form.value.handling === (i.handling ?? "review") && resolution === before && form.value.note.trim() === (i.note ?? "") && !evidenceFile();
};

const submit = async () => {
  const { valid } = await formRef.value.validate();
  if (!valid) return;
  if (isUnchanged()) {
    unchanged.value = true;
    return;
  }
  const file = evidenceFile();
  emit("save", { handling: form.value.handling, resolution: resolved.value ? form.value.resolution : null, note: form.value.note.trim(), evidenceName: file?.name ?? "" });
  open.value = false;
};
</script>

<template>
  <AppDialog v-model="open" :title="t.title" :subtitle="item ? t.subtitle(item.ref1, item.ref2) : ''">
    <v-form v-if="item" ref="formRef" @submit.prevent="submit">
      <div class="pa-4 rounded-lg bg-bg-surface-muted mb-5">
        <KeyValueList :items="summary" :columns="smAndUp ? 2 : 1">
          <template #value="{ item: row }">
            <StatusBadge v-if="row.key === 'result'" :tone="r.itemResults[row.value].tone" dot>{{ r.itemResults[row.value].label }}</StatusBadge>
            <template v-else>{{ row.value }}</template>
          </template>
        </KeyValueList>
      </div>

      <v-row dense>
        <v-col cols="12" sm="6">
          <FieldLabel :label="t.handling" required for="ep-i-handling" />
          <v-select id="ep-i-handling" v-model="form.handling" :items="handlingItems" :rules="rules.handling" hide-details="auto" />
        </v-col>
        <v-col cols="12" sm="6">
          <FieldLabel :label="t.resolution" :required="resolved" for="ep-i-resolution" />
          <v-select
            id="ep-i-resolution"
            v-model="form.resolution"
            :items="resolutionItems"
            :rules="rules.resolution"
            :disabled="!resolved"
            hide-details="auto"
          />
        </v-col>
        <v-col cols="12">
          <FieldLabel :label="t.note" required for="ep-i-note" />
          <v-textarea
            id="ep-i-note"
            v-model="form.note"
            :placeholder="t.notePlaceholder"
            :rules="rules.note"
            :hint="t.errors.note"
            persistent-hint
            rows="3"
            auto-grow
            counter
          />
        </v-col>
        <v-col cols="12">
          <FieldLabel :label="t.evidence" for="ep-i-evidence" />
          <v-file-input id="ep-i-evidence" v-model="form.evidence" :hint="t.evidenceHint" persistent-hint prepend-icon="" prepend-inner-icon="fas fa-paperclip" hide-details="auto" />
        </v-col>
      </v-row>
      <AlertBox v-if="unchanged" tone="warning" class="mt-4">{{ epaymentText.noChanges }}</AlertBox>
      <AlertBox tone="info" class="mt-4">{{ t.policy }}</AlertBox>
    </v-form>
    <template #actions>
      <SecondaryButton @click="open = false">{{ common.actions.cancel }}</SecondaryButton>
      <v-btn color="primary" prepend-icon="fas fa-check" @click="submit">{{ t.save }}</v-btn>
    </template>
  </AppDialog>
</template>
