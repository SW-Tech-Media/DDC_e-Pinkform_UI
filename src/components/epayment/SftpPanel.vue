<script setup>
// การตั้งค่ารับไฟล์กระทบยอดของธนาคาร 1 ราย (B-26 แท็บ 3 · spec 2.3.4) — แก้ได้เฉพาะกลุ่ม IT (BR-EP-02)
// ค่าลับ (รหัสผ่าน / SSH Private Key) เป็น write-only แสดงเฉพาะวันที่ตั้งค่าและ fingerprint (BR-EP-09)
// emit notify(text)
import { computed, onBeforeUnmount, ref, watch } from "vue";
import AlertBox from "@/components/AlertBox.vue";
import FieldLabel from "@/components/FieldLabel.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import SecretField from "@/components/epayment/SecretField.vue";
import ConnectionTestDialog from "@/components/epayment/ConnectionTestDialog.vue";
import { sha256Hex } from "@/components/epayment/recon-utils.js";
import { epaymentText } from "@/content/epayment.js";
import { epaymentToday, fileNameFor, sftpTestSteps } from "@/mocks/epayment.js";
import { bankName, useEpaymentStore } from "@/stores/epayment.js";
import { formatDate, formatDateTime, nowThaiIso } from "@/utils/format.js";
import { size } from "@/design/tokens.js";

const props = defineProps({
  bankCode: { type: String, required: true },
});
const emit = defineEmits(["notify"]);
const store = useEpaymentStore();
const t = epaymentText.sftp;
const e = t.errors;
const uid = `ep-s-${props.bankCode}`;

const saved = computed(() => store.sftp.find((s) => s.bankCode === props.bankCode));
const canEdit = computed(() => store.perms.editSftp);
const draft = ref(null);
const password = ref("");
const keyFile = ref(null);
const replacingKey = ref(false);
const formRef = ref(null);
const version = ref(0);
const load = () => {
  draft.value = JSON.parse(JSON.stringify(saved.value));
  password.value = "";
  keyFile.value = null;
  replacingKey.value = false;
  version.value += 1;
  formRef.value?.resetValidation();
};
// โหลดครั้งแรกและหลังบันทึกเท่านั้น — ผลทดสอบการเชื่อมต่อไม่ล้างค่าที่กำลังแก้
load();

// ค่าลับที่พิมพ์ / เลือกค้างไว้ ล้างทันทีเมื่อเปลี่ยนวิธีพิสูจน์ตัวตน, หมดสิทธิ์แก้ไข หรือออกจากแท็บ (กดยกเลิกการแก้ไข = load() ล้างอยู่แล้ว)
const clearSecrets = () => {
  password.value = "";
  keyFile.value = null;
  replacingKey.value = false;
};
watch(() => draft.value?.authMethod, (now, before) => before && now !== before && clearSecrets());
watch(canEdit, (v) => !v && clearSecrets());
onBeforeUnmount(clearSecrets);

// Fingerprint แบบ OpenSSH = "SHA256:" + Base64 ของ digest 32 ไบต์ ไม่มี "=" ท้าย (43 ตัว) — เก็บเต็มเสมอ
const FINGERPRINT = /^SHA256:[A-Za-z0-9+/]{43}$/;
const fingerprintOf = (hex) => `SHA256:${btoa(String.fromCharCode(...hex.match(/../g).map((h) => parseInt(h, 16)))).replace(/=+$/, "")}`;

const items = (map) => Object.entries(map).map(([value, title]) => ({ value, title }));
const directionItems = items(t.directions);
const protocolItems = items(t.protocols);
const formatItems = items(t.fileFormats);
const encodingItems = items(t.encodings);
const scheduleItems = items(t.schedules);

const example = computed(() => (draft.value.filePattern.includes("{YYYYMMDD}") ? fileNameFor(draft.value.filePattern, props.bankCode, epaymentToday) : ""));
const pickedKey = computed(() => (Array.isArray(keyFile.value) ? keyFile.value[0] : keyFile.value) ?? null);
const showKeyInput = computed(() => canEdit.value && (replacingKey.value || !draft.value.keySetAt));

const required = (v) => (v !== "" && v !== null && v !== undefined) || e.required;
const isPath = (v) => /^\//.test(v) && !v.includes("..");
const isTime = (v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v ?? "");
const rules = {
  required: [required],
  host: [(v) => /^(?=.{1,253}$)[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)*$/.test(v ?? "") || e.host],
  port: [(v) => (/^\d+$/.test(String(v ?? "")) && Number(v) >= 1 && Number(v) <= 65535) || e.port],
  path: [(v) => isPath(v ?? "") || e.path],
  archive: [(v) => !v || isPath(v) || e.path],
  hostKey: [(v) => draft.value.protocol !== "sftp" || FINGERPRINT.test((v ?? "").trim()) || e.hostKey],
  pattern: [(v) => (v ?? "").includes("{YYYYMMDD}") || e.pattern],
  time: [(v) => isTime(v) || e.time],
  retry: [(v) => (/^\d+$/.test(String(v ?? "")) && Number(v) >= 5 && Number(v) <= 120) || e.retry],
  retryUntil: [(v) => isTime(v) || e.time, (v) => !isTime(draft.value.pickupTime) || v > draft.value.pickupTime || e.retryUntil],
  key: [() => !!pickedKey.value || !!draft.value.keySetAt || e.key],
};

const describe = (s) => ({
  [t.enabled]: s.enabled ? epaymentText.rules.on : epaymentText.rules.off,
  [t.direction]: t.directions[s.direction],
  [t.protocol]: t.protocols[s.protocol],
  [t.host]: s.host,
  [t.port]: String(s.port),
  [t.inboundPath]: s.inboundPath,
  [t.archivePath]: s.archivePath,
  [t.username]: s.username,
  [t.authMethod]: t.authMethods[s.authMethod],
  [t.hostKey]: s.hostKeyFingerprint,
  [t.filePattern]: s.filePattern,
  [t.fileFormat]: t.fileFormats[s.fileFormat],
  [t.encoding]: t.encodings[s.encoding],
  [t.pickupTime]: s.pickupTime,
  [t.retryMinutes]: String(s.retryMinutes),
  [t.retryUntil]: s.retryUntil,
  [t.schedule]: t.schedules[s.schedule],
});

const save = async () => {
  const { valid } = await formRef.value.validate();
  if (!valid) return;
  const data = {
    ...draft.value,
    hostKeyFingerprint: (draft.value.hostKeyFingerprint ?? "").trim(),
    port: Number(draft.value.port),
    retryMinutes: Number(draft.value.retryMinutes),
  };
  const before = describe(saved.value);
  const after = describe(data);
  const changes = Object.keys(after)
    .filter((field) => before[field] !== after[field])
    .map((field) => ({ field, before: before[field], after: after[field] }));
  const secretChange = (field, setAt) => ({ field, before: setAt ? epaymentText.mask : null, after: epaymentText.secret.changed });
  if (data.authMethod === "password" && password.value) {
    changes.push(secretChange(t.password, data.passwordSetAt));
    data.passwordSetAt = nowThaiIso();
  }
  if (data.authMethod === "key" && pickedKey.value) {
    // ชั่วคราวจนกว่าจะมี API: hash เนื้อไฟล์ในเบราว์เซอร์ — ระบบจริง backend คำนวณจาก public key และไม่ส่ง Private Key กลับมา (BR-EP-09)
    const hex = await sha256Hex(await pickedKey.value.text());
    changes.push(secretChange(t.privateKey, data.keySetAt));
    Object.assign(data, { keySetAt: nowThaiIso(), keyFingerprint: fingerprintOf(hex) });
  }
  if (!changes.length) {
    emit("notify", epaymentText.noChanges);
    return;
  }
  store.saveSftp(props.bankCode, data, changes);
  load();
  emit("notify", t.saved(bankName(props.bankCode)));
};

// ---------- ทดสอบการเชื่อมต่อ ----------
const testOpen = ref(false);
const testSteps = sftpTestSteps.map((k) => epaymentText.test.sftpSteps[k]);
const timeOf = (iso) => `${formatDateTime(iso)} ${epaymentText.timeSuffix}`;
const onTested = (outcome) => {
  store.recordSftpTest(props.bankCode, outcome);
  emit("notify", t.tested(bankName(props.bankCode), epaymentText.bank.testResult[outcome.result]));
};
// เวลาที่แสดงใน Dialog = เวลาที่ store บันทึกผลทดสอบรอบนี้
const testedAt = computed(() => (saved.value.lastTest.at ? timeOf(saved.value.lastTest.at) : ""));
const lastTest = computed(() => {
  const r = saved.value.lastTest;
  return t.lastTestValue(epaymentText.bank.testResult[r.result], r.at ? timeOf(r.at) : "", r.message);
});
const testIcon = { success: "fas fa-circle-check", fail: "fas fa-circle-xmark", none: "far fa-circle" };
</script>

<template>
  <v-form ref="formRef" :readonly="!canEdit" @submit.prevent="save">
    <h3 class="pf-type-label-lg text-text-primary mb-3">{{ t.sectionGeneral }}</h3>
    <v-row dense>
      <v-col cols="12">
        <v-switch v-model="draft.enabled" :label="t.enabled" color="success" inset hide-details density="compact" />
      </v-col>
      <v-col cols="12" sm="6">
        <FieldLabel :label="t.direction" required :for="`${uid}-direction`" />
        <v-select :id="`${uid}-direction`" v-model="draft.direction" :items="directionItems" hide-details />
      </v-col>
      <v-col cols="12" sm="6">
        <FieldLabel :label="t.protocol" required :for="`${uid}-protocol`" />
        <v-select :id="`${uid}-protocol`" v-model="draft.protocol" :items="protocolItems" :hint="t.protocolHint" persistent-hint hide-details="auto" />
      </v-col>
    </v-row>

    <h3 class="pf-type-label-lg text-text-primary mt-6 mb-3">{{ t.sectionServer }}</h3>
    <v-row dense>
      <v-col cols="12" sm="8">
        <FieldLabel :label="t.host" required :for="`${uid}-host`" />
        <v-text-field :id="`${uid}-host`" v-model="draft.host" :rules="rules.host" autocomplete="off" hide-details="auto" />
      </v-col>
      <v-col cols="12" sm="4">
        <FieldLabel :label="t.port" required :for="`${uid}-port`" />
        <v-text-field :id="`${uid}-port`" v-model="draft.port" :rules="rules.port" inputmode="numeric" hide-details="auto" />
      </v-col>
      <v-col cols="12" sm="6">
        <FieldLabel :label="t.inboundPath" required :for="`${uid}-in`" />
        <v-text-field :id="`${uid}-in`" v-model="draft.inboundPath" :rules="rules.path" hide-details="auto" />
      </v-col>
      <v-col cols="12" sm="6">
        <FieldLabel :label="t.archivePath" :for="`${uid}-archive`" />
        <v-text-field :id="`${uid}-archive`" v-model="draft.archivePath" :rules="rules.archive" hide-details="auto" />
      </v-col>
      <v-col cols="12">
        <FieldLabel :label="t.hostKey" :required="draft.protocol === 'sftp'" :for="`${uid}-hostkey`" />
        <v-text-field :id="`${uid}-hostkey`" v-model="draft.hostKeyFingerprint" :rules="rules.hostKey" hide-details="auto" />
      </v-col>
    </v-row>

    <h3 class="pf-type-label-lg text-text-primary mt-6 mb-3">{{ t.sectionAuth }}</h3>
    <v-row dense>
      <v-col cols="12" sm="6">
        <FieldLabel :label="t.username" required :for="`${uid}-user`" />
        <v-text-field :id="`${uid}-user`" v-model="draft.username" :rules="rules.required" autocomplete="off" hide-details="auto" />
      </v-col>
      <v-col cols="12" sm="6">
        <fieldset class="auth">
          <legend class="pf-type-label-md text-text-primary mb-1">{{ t.authMethod }}<span class="text-status-danger-fg"> *</span></legend>
          <v-radio-group v-model="draft.authMethod" inline color="primary" hide-details density="compact">
            <v-radio v-for="(label, value) in t.authMethods" :key="value" :value="value" :label="label" :readonly="!canEdit" />
          </v-radio-group>
        </fieldset>
      </v-col>
      <v-col v-if="draft.authMethod === 'password'" cols="12" sm="6">
        <FieldLabel :label="t.password" :required="!draft.passwordSetAt" :for="`${uid}-password`" />
        <SecretField
          :id="`${uid}-password`"
          :key="version"
          v-model="password"
          :set-at="draft.passwordSetAt"
          :readonly="!canEdit"
          required
          :required-message="e.password"
        />
      </v-col>
      <v-col v-else cols="12">
        <FieldLabel :label="t.privateKey" :required="!draft.keySetAt" :for="`${uid}-key`" />
        <v-text-field
          v-if="draft.keySetAt && !replacingKey"
          :id="`${uid}-key`"
          :model-value="t.keyFingerprint(draft.keyFingerprint)"
          readonly
          prepend-inner-icon="fas fa-lock"
          :hint="`${epaymentText.secret.setAt(formatDate(draft.keySetAt))} · ${t.keyHint}`"
          persistent-hint
          hide-details="auto"
        />
        <v-file-input
          v-if="showKeyInput"
          :id="`${uid}-key`"
          v-model="keyFile"
          :rules="rules.key"
          :placeholder="t.keyPlaceholder"
          :hint="draft.keySetAt ? t.keyPending : t.keyHint"
          persistent-hint
          prepend-icon=""
          prepend-inner-icon="fas fa-key"
          hide-details="auto"
        />
        <v-btn
          v-if="canEdit && draft.keySetAt"
          variant="text"
          color="primary"
          :height="size['control-sm']"
          class="mt-1 px-2"
          @click="
            replacingKey = !replacingKey;
            keyFile = null;
          "
        >
          {{ replacingKey ? epaymentText.secret.cancelReplace : t.keyReplace }}
        </v-btn>
      </v-col>
    </v-row>

    <h3 class="pf-type-label-lg text-text-primary mt-6 mb-3">{{ t.sectionFile }}</h3>
    <v-row dense>
      <v-col cols="12">
        <FieldLabel :label="t.filePattern" required :for="`${uid}-pattern`" />
        <v-text-field :id="`${uid}-pattern`" v-model="draft.filePattern" :rules="rules.pattern" :hint="t.filePatternHint" persistent-hint hide-details="auto" />
        <p v-if="example" class="pf-type-caption text-text-secondary mt-1" aria-live="polite">
          <v-icon icon="far fa-file-lines" size="x-small" class="me-1" />{{ t.fileExample(example) }}
        </p>
      </v-col>
      <v-col cols="12" sm="6">
        <FieldLabel :label="t.fileFormat" required :for="`${uid}-format`" />
        <v-select :id="`${uid}-format`" v-model="draft.fileFormat" :items="formatItems" hide-details />
      </v-col>
      <v-col cols="12" sm="6">
        <FieldLabel :label="t.encoding" required :for="`${uid}-encoding`" />
        <v-select :id="`${uid}-encoding`" v-model="draft.encoding" :items="encodingItems" hide-details />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <FieldLabel :label="t.pickupTime" required :for="`${uid}-time`" />
        <v-text-field :id="`${uid}-time`" v-model="draft.pickupTime" type="time" :rules="rules.time" hide-details="auto" />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <FieldLabel :label="t.retryMinutes" required :for="`${uid}-retry`" />
        <v-text-field :id="`${uid}-retry`" v-model="draft.retryMinutes" :rules="rules.retry" inputmode="numeric" hide-details="auto" />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <FieldLabel :label="t.retryUntil" required :for="`${uid}-until`" />
        <v-text-field :id="`${uid}-until`" v-model="draft.retryUntil" type="time" :rules="rules.retryUntil" hide-details="auto" />
      </v-col>
      <v-col cols="12" sm="6" md="3">
        <FieldLabel :label="t.schedule" required :for="`${uid}-schedule`" />
        <v-select :id="`${uid}-schedule`" v-model="draft.schedule" :items="scheduleItems" hide-details />
      </v-col>
    </v-row>

    <AlertBox
      :tone="{ success: 'success', fail: 'danger', none: 'neutral' }[saved.lastTest.result]"
      :icon="testIcon[saved.lastTest.result]"
      :title="t.lastTest"
      class="mt-5"
    >
      {{ lastTest }}
    </AlertBox>

    <div v-if="canEdit" class="d-flex flex-wrap justify-end ga-2 mt-5">
      <SecondaryButton icon="fas fa-plug" @click="testOpen = true">{{ t.test }}</SecondaryButton>
      <SecondaryButton @click="load">{{ t.reset }}</SecondaryButton>
      <v-btn color="primary" prepend-icon="fas fa-check" @click="save">{{ t.save }}</v-btn>
    </div>

    <ConnectionTestDialog
      v-model="testOpen"
      :title="epaymentText.test.sftpTitle"
      :subtitle="`${bankName(bankCode)} · ${saved.host}:${saved.port}`"
      :steps="testSteps"
      :outcome="saved.testOutcome"
      :success-text="epaymentText.test.sftpSuccessBody(saved.testOutcome.message, testedAt)"
      :fail-text="epaymentText.test.failBody(saved.testOutcome.message, testedAt)"
      @result="onTested"
    />
  </v-form>
</template>

<style scoped>
.auth {
  border: 0;
}
</style>
