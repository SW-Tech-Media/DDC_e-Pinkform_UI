<script setup>
// Dialog อัปโหลดไฟล์กระทบยอดด้วยมือ (B-26 แท็บ 3 · spec 2.3.5 · US-EP-04)
// ตรวจ: นามสกุล .csv/.txt, ขนาด ≤ 5 MB, ชื่อตรงรูปแบบที่ตั้งไว้, Header ตรงวันที่ / Biller ID ของธนาคารที่เลือก, ไฟล์ซ้ำ (checksum เดิม — BR-EP-10), รอบที่ยืนยันแล้วแทนที่ไม่ได้ (BR-EP-04)
// แล้วตรวจโครงไฟล์และเทียบรายการ (recon-utils.js) · emit done(file) เมื่อบันทึกผลแล้ว
import { computed, reactive, ref, watch } from "vue";
import AppDialog from "@/components/AppDialog.vue";
import AlertBox from "@/components/AlertBox.vue";
import FieldLabel from "@/components/FieldLabel.vue";
import DateField from "@/components/DateField.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import { ALLOWED_EXTENSIONS, MAX_FILE_BYTES, buildSampleFile, downloadReconFile, extensionOf, parseReconFile, reconcile, sha256Hex } from "@/components/epayment/recon-utils.js";
import { epaymentText } from "@/content/epayment.js";
import { common } from "@/content/common.js";
import { bankCodes, epaymentToday, fileNameFor, paidOn } from "@/mocks/epayment.js";
import { bankName, useEpaymentStore } from "@/stores/epayment.js";
import { usePaymentsStore } from "@/stores/payments.js";
import { formatDate } from "@/utils/format.js";
import { size } from "@/design/tokens.js";

const props = defineProps({
  // ค่าเริ่มต้นเมื่อเปิดจากแถว "ไฟล์ไม่มา / ผิดรูปแบบ": { bankCode, date }
  preset: { type: Object, default: null },
});
const open = defineModel({ type: Boolean, default: false });
const emit = defineEmits(["done"]);
const store = useEpaymentStore();
const payments = usePaymentsStore();
const r = epaymentText.reconcile;
const t = r.upload;
const e = t.errors;
const MIN_REASON = 10;

const form = reactive({ bankCode: null, date: null, file: null, reason: "", replace: false });
const errors = reactive({ date: "", file: "", replace: "" });
const formRef = ref(null);
const busy = ref(false);
watch(open, (v) => {
  if (!v) return;
  Object.assign(form, { bankCode: props.preset?.bankCode ?? null, date: props.preset?.date ?? null, file: null, reason: "", replace: false });
  Object.assign(errors, { date: "", file: "", replace: "" });
  formRef.value?.resetValidation();
});

const bankItems = bankCodes.map((value) => ({ value, title: bankName(value) }));
const picked = computed(() => (Array.isArray(form.file) ? form.file[0] : form.file) ?? null);
const expectedName = computed(() => {
  if (!form.bankCode || !form.date) return "";
  return fileNameFor(store.sftp.find((s) => s.bankCode === form.bankCode).filePattern, form.bankCode, form.date);
});
// ไฟล์ของวันและธนาคารนี้ที่รับมาแล้ว (ต้องติ๊ก "แทนที่ไฟล์เดิม")
const existing = computed(() => {
  const f = form.bankCode && form.date ? store.fileById(`${form.bankCode}-${form.date}`) : null;
  return f?.source ? f : null;
});
const rules = {
  bank: [(v) => !!v || e.bank],
  reason: [(v) => (v ?? "").trim().length >= MIN_REASON || e.reason],
};

// Biller ID ของธนาคารที่เลือก (Production) — ใช้ตรวจ Header ของไฟล์ และสร้างรูปแบบไฟล์ (Template)
const billerId = computed(() => store.connections.find((c) => c.bankCode === form.bankCode && c.env === "production")?.billerId ?? "");
// รูปแบบไฟล์ (Template) ของรอบที่เลือก — ชื่อไฟล์และคอลัมน์ตรงกับที่ระบบตรวจ
const downloadSample = () => downloadReconFile(expectedName.value, buildSampleFile(payments.all, form.bankCode, form.date, billerId.value));

const check = async () => {
  Object.assign(errors, { date: "", file: "", replace: "" });
  const file = picked.value;
  if (!form.date) errors.date = e.date;
  else if (form.date > epaymentToday) errors.date = e.dateFuture;
  if (!file) errors.file = e.file;
  else if (!ALLOWED_EXTENSIONS.includes(extensionOf(file.name))) errors.file = e.extension;
  else if (file.size > MAX_FILE_BYTES) errors.file = e.size;
  else if (expectedName.value && file.name !== expectedName.value) errors.file = e.name(expectedName.value);
  if (existing.value?.status === "confirmed") errors.replace = e.confirmed;
  else if (existing.value && !form.replace) errors.replace = e.replace;
  const { valid } = await formRef.value.validate();
  return valid && !errors.date && !errors.file && !errors.replace;
};

const submit = async () => {
  if (busy.value || !(await check())) return;
  busy.value = true;
  try {
    const file = picked.value;
    const text = await file.text();
    const checksum = await sha256Hex(text);
    const dup = store.files.find((f) => f.checksum === checksum);
    if (dup) {
      errors.file = e.duplicate(formatDate(dup.date), bankName(dup.bankCode));
      return;
    }
    const parsed = parseReconFile(text, { date: form.date, billerId: billerId.value });
    const result = parsed.ok ? { ...parsed, items: reconcile(parsed.details, payments.all, form.bankCode, form.date) } : parsed;
    const saved = store.applyUpload({
      bankCode: form.bankCode,
      date: form.date,
      fileName: file.name,
      sizeBytes: file.size,
      checksum,
      reason: form.reason.trim(),
      result,
      system: paidOn(payments.all, form.bankCode, form.date),
      content: text,
    });
    // store ปฏิเสธเมื่อรอบนั้นยืนยันกระทบยอดแล้ว (BR-EP-04)
    if (!saved) {
      errors.replace = e.confirmed;
      return;
    }
    open.value = false;
    emit("done", saved);
  } finally {
    busy.value = false;
  }
};
</script>

<template>
  <AppDialog v-model="open" :title="t.title" :subtitle="t.subtitle">
    <v-form ref="formRef" @submit.prevent="submit">
      <v-row dense>
        <v-col cols="12" sm="6">
          <FieldLabel :label="t.bank" required for="ep-u-bank" />
          <v-select id="ep-u-bank" v-model="form.bankCode" :items="bankItems" :rules="rules.bank" hide-details="auto" />
        </v-col>
        <v-col cols="12" sm="6">
          <FieldLabel :label="t.date" required for="ep-u-date" />
          <DateField id="ep-u-date" v-model="form.date" :error="!!errors.date" :aria-describedby="errors.date ? 'ep-u-date-msg' : undefined" />
          <p v-if="errors.date" id="ep-u-date-msg" class="pf-type-caption text-status-danger-fg mt-1" role="alert">{{ errors.date }}</p>
        </v-col>
        <v-col cols="12">
          <FieldLabel :label="t.file" required for="ep-u-file" />
          <v-file-input
            id="ep-u-file"
            v-model="form.file"
            :accept="ALLOWED_EXTENSIONS.join(',')"
            :placeholder="t.filePlaceholder"
            :error-messages="errors.file ? [errors.file] : []"
            :hint="expectedName ? t.fileHint(expectedName) : ''"
            persistent-hint
            prepend-icon=""
            prepend-inner-icon="fas fa-file-arrow-up"
            show-size
            hide-details="auto"
          />
          <div v-if="expectedName" class="mt-2">
            <v-btn variant="text" color="primary" :height="size['control-sm']" class="px-2" prepend-icon="fas fa-download" @click="downloadSample">{{ t.sample }}</v-btn>
            <p class="pf-type-caption text-text-tertiary">{{ t.sampleHint }}</p>
          </div>
        </v-col>
        <v-col cols="12">
          <FieldLabel :label="t.reason" required for="ep-u-reason" />
          <v-textarea
            id="ep-u-reason"
            v-model="form.reason"
            :placeholder="t.reasonPlaceholder"
            :rules="rules.reason"
            :hint="e.reason"
            persistent-hint
            rows="3"
            auto-grow
            counter
          />
        </v-col>
        <v-col v-if="existing" cols="12">
          <AlertBox :tone="existing.status === 'confirmed' ? 'danger' : 'warning'">
            {{ t.existing(r.fileStatuses[existing.status].label) }}
            <v-checkbox
              v-if="existing.status !== 'confirmed'"
              v-model="form.replace"
              :label="t.replace"
              color="primary"
              density="compact"
              hide-details
              class="mt-1"
            />
          </AlertBox>
          <p v-if="errors.replace" class="pf-type-caption text-status-danger-fg mt-1" role="alert">{{ errors.replace }}</p>
        </v-col>
      </v-row>
    </v-form>
    <template #actions>
      <SecondaryButton @click="open = false">{{ common.actions.cancel }}</SecondaryButton>
      <v-btn color="primary" prepend-icon="fas fa-file-arrow-up" :loading="busy" @click="submit">{{ t.submit }}</v-btn>
    </template>
  </AppDialog>
</template>
