<script setup>
// Dialog เพิ่ม / แก้ไข / สร้างอัตราใหม่ / ดูเลขแคตตาล็อก (B-26 แท็บ 2)
// mode: create | edit | newRate | view · รายการที่ถูกใช้แล้ว (used) ล็อกเลข อัตรา หน่วยคิด วันที่มีผล (BR-EP-06)
// ตรวจช่วงเวลาทับกันในประเภท + หน่วยงานเดียวกัน: รายการเดิมที่เริ่มก่อนถูกปิดวันก่อนหน้าอัตโนมัติ (autoClose) รายการที่เริ่มทีหลังถือว่าทับ
// emit save({ mode, id, data, autoClose: [{ id, code, prevTo, to }] }) → CatalogTab เปิด Dialog ยืนยัน · emit new-rate(catalog)
import { computed, reactive, ref, watch } from "vue";
import AppDialog from "@/components/AppDialog.vue";
import AlertBox from "@/components/AlertBox.vue";
import FieldLabel from "@/components/FieldLabel.vue";
import DateField from "@/components/DateField.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import { epaymentText } from "@/content/epayment.js";
import { common } from "@/content/common.js";
import { bankAccounts, catalogTypes, catalogUnits, centralIssuer, epaymentTomorrow, regionalIssuers } from "@/mocks/epayment.js";
import { useEpaymentStore } from "@/stores/epayment.js";
import { formatDate, formatDateTime } from "@/utils/format.js";
import { size } from "@/design/tokens.js";

const props = defineProps({
  mode: { type: String, default: "create" },
  catalog: { type: Object, default: null },
  presetType: { type: String, default: "central" },
  canNewRate: { type: Boolean, default: false },
});
const open = defineModel({ type: Boolean, default: false });
const emit = defineEmits(["save", "new-rate"]);
const store = useEpaymentStore();
const t = epaymentText.catalog;
const f = t.form;
const e = f.errors;

const draft = ref(null);
const formRef = ref(null);
const errors = reactive({ from: "", to: "", overlap: "" });
const clearErrors = () => Object.assign(errors, { from: "", to: "", overlap: "" });

const blank = () => ({
  type: props.presetType,
  code: "",
  nameTh: "",
  nameEn: "",
  issuer: props.presetType === "central" ? centralIssuer : "",
  rate: "",
  unit: "perRequest",
  from: epaymentTomorrow,
  to: null,
  accountNo: bankAccounts[0].accountNo,
  reference: "",
  enabled: true,
});
watch(open, (v) => {
  if (!v) return;
  clearErrors();
  const c = props.catalog;
  if (props.mode === "create" || !c) draft.value = blank();
  else {
    const { id: _id, used: _used, updatedBy: _by, updatedAt: _at, ...rest } = c;
    draft.value = { ...rest, rate: c.rate.toFixed(2) };
    if (props.mode === "newRate") Object.assign(draft.value, { from: epaymentTomorrow, to: null, enabled: true });
  }
  formRef.value?.resetValidation();
});

// โหมดดู: ทุกช่องอ่านอย่างเดียว — ช่องที่ส่ง :readonly เองต้องรวมค่านี้ด้วย เพราะ prop ของช่องทับค่า readonly ของ v-form
const readonly = computed(() => props.mode === "view");
// รายการที่ถูกใช้แล้ว: ล็อกค่าที่กระทบคำสั่งชำระเดิม
const locked = computed(() => props.mode === "edit" && !!props.catalog?.used);
const typeLocked = computed(() => props.mode !== "create");
const title = computed(() => ({ create: f.titleCreate, edit: f.titleEdit, newRate: f.titleNewRate, view: f.titleView })[props.mode]);
const subtitle = computed(() => {
  if (!props.catalog || props.mode === "create") return "";
  return props.mode === "newRate" ? f.newRateSubtitle(props.catalog.code) : `${props.catalog.code} · ${props.catalog.nameTh}`;
});

const typeItems = catalogTypes.map((value) => ({ value, title: t.types[value] }));
const unitItems = catalogUnits.map((value) => ({ value, title: t.units[value] }));
const accountItems = bankAccounts.map((a) => ({ value: a.accountNo, title: `${a.accountNo} · ${a.paymentType}` }));
const issuerItems = computed(() => (draft.value?.type === "regional" ? regionalIssuers : [centralIssuer, ...regionalIssuers]));
const onType = (type) => (draft.value.issuer = type === "central" ? centralIssuer : "");

const rateChanged = computed(() => props.mode === "edit" && Number(draft.value?.rate) !== props.catalog?.rate);
const fromChanged = computed(() => props.mode === "edit" && draft.value?.from !== props.catalog?.from);
// รายการใหม่ / สร้างอัตราใหม่ / แก้อัตรา / เปลี่ยนวันที่มีผล → วันที่มีผลต้องตั้งแต่พรุ่งนี้ (ห้ามมีผลย้อนหลัง)
const fromMin = computed(() =>
  props.mode === "create" || props.mode === "newRate" || rateChanged.value || fromChanged.value ? epaymentTomorrow : undefined
);

const required = (v) => (v !== "" && v !== null && v !== undefined) || e.required;
const max = (n) => (v) => (v ?? "").length <= n || e.max(n);
const rules = {
  required: [required],
  code: [(v) => /^[A-Za-z0-9]{1,20}$/.test(v ?? "") || e.code],
  nameTh: [required, max(150)],
  nameEn: [max(150)],
  reference: [max(200)],
  issuer: [(v) => !!v || e.issuer],
  // > 0, ≤ 999,999.99, ทศนิยมไม่เกิน 2 ตำแหน่ง (AC-25)
  rate: [(v) => (/^\d+(\.\d{1,2})?$/.test(String(v ?? "").trim()) && Number(v) > 0 && Number(v) <= 999999.99) || e.rate],
};

const dayBefore = (iso) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};
// คืนรายการที่ต้องปิดอัตโนมัติ หรือ null เมื่อมีข้อผิดพลาด (ข้อความอยู่ใน errors)
const checkDates = () => {
  clearErrors();
  const d = draft.value;
  if (!d.from) errors.from = e.fromRequired;
  else if (fromMin.value && d.from < fromMin.value && !locked.value) errors.from = e.fromMin(formatDate(fromMin.value));
  if (d.to && d.from && d.to < d.from) errors.to = e.toMin;
  if (errors.from || errors.to) return null;
  if (!d.enabled) return [];

  const selfId = props.mode === "edit" ? props.catalog.id : null;
  const others = store.catalogs.filter((c) => c.enabled && c.id !== selfId);
  const autoClose = [];
  for (const c of others.filter((x) => x.type === d.type && (x.issuer || "") === (d.issuer || ""))) {
    if (c.from < d.from) {
      if (c.to === null || c.to >= d.from) autoClose.push({ id: c.id, code: c.code, prevTo: c.to, to: dayBefore(d.from) });
    } else if (d.to === null || d.to >= c.from) {
      errors.overlap = e.overlap(c.code, formatDate(c.from), formatDate(dayBefore(c.from)));
      return null;
    }
  }
  const closing = autoClose.map((x) => x.id);
  const dup = others.find(
    (c) => c.code === d.code.trim() && !closing.includes(c.id) && (c.to === null || c.to >= d.from) && (d.to === null || d.to >= c.from)
  );
  if (dup) {
    errors.overlap = e.codeDup(dup.code, t.types[dup.type]);
    return null;
  }
  return autoClose;
};

const submit = async () => {
  const { valid } = await formRef.value.validate();
  const autoClose = checkDates();
  if (!valid || !autoClose) return;
  const d = draft.value;
  emit("save", {
    mode: props.mode,
    id: props.mode === "edit" ? props.catalog.id : null,
    data: { ...d, code: d.code.trim(), nameTh: d.nameTh.trim(), nameEn: d.nameEn.trim(), reference: d.reference.trim(), rate: Number(d.rate) },
    autoClose,
  });
};
</script>

<template>
  <AppDialog v-model="open" :title="title" :subtitle="subtitle" wide>
    <v-form v-if="draft" ref="formRef" :readonly="readonly" @submit.prevent="submit">
      <AlertBox v-if="locked" tone="info" icon="fas fa-lock" :title="f.lockedTitle" class="mb-5">
        {{ f.lockedBody }}
        <template v-if="canNewRate" #aside>
          <v-btn color="primary" :height="size['control-sm']" prepend-icon="fas fa-plus" class="flex-shrink-0" @click="emit('new-rate', catalog)">{{ f.newRate }}</v-btn>
        </template>
      </AlertBox>

      <v-row dense>
        <v-col cols="12" sm="6">
          <FieldLabel :label="f.type" required for="ep-c-type" />
          <v-select
            id="ep-c-type"
            v-model="draft.type"
            :items="typeItems"
            :readonly="readonly || typeLocked"
            :hint="typeLocked ? '' : f.typeHint"
            persistent-hint
            hide-details="auto"
            @update:model-value="onType"
          />
        </v-col>
        <v-col cols="12" sm="6">
          <FieldLabel :label="f.code" required for="ep-c-code" />
          <v-text-field
            id="ep-c-code"
            v-model="draft.code"
            :rules="rules.code"
            :readonly="readonly || locked"
            :prepend-inner-icon="locked ? 'fas fa-lock' : undefined"
            :hint="f.codeHint"
            persistent-hint
            maxlength="20"
            hide-details="auto"
          />
        </v-col>
        <v-col cols="12">
          <FieldLabel :label="f.nameTh" required for="ep-c-name-th" />
          <v-text-field id="ep-c-name-th" v-model="draft.nameTh" :rules="rules.nameTh" hide-details="auto" />
        </v-col>
        <v-col cols="12">
          <FieldLabel :label="f.nameEn" for="ep-c-name-en" />
          <v-text-field id="ep-c-name-en" v-model="draft.nameEn" :rules="rules.nameEn" hide-details="auto" />
        </v-col>
        <v-col cols="12">
          <FieldLabel :label="f.issuer" :required="draft.type !== 'sickFee'" for="ep-c-issuer" />
          <v-text-field v-if="draft.type === 'central'" id="ep-c-issuer" :model-value="draft.issuer" readonly hide-details />
          <v-select
            v-else
            id="ep-c-issuer"
            v-model="draft.issuer"
            :items="issuerItems"
            :rules="draft.type === 'regional' ? rules.issuer : []"
            :readonly="readonly || mode === 'newRate'"
            :placeholder="f.issuerAny"
            :clearable="draft.type === 'sickFee' && mode !== 'newRate' && !readonly"
            persistent-placeholder
            hide-details="auto"
            @click:clear="draft.issuer = ''"
          />
        </v-col>
        <v-col cols="12" sm="6">
          <FieldLabel :label="f.rate" required for="ep-c-rate" />
          <v-text-field
            id="ep-c-rate"
            v-model="draft.rate"
            :rules="rules.rate"
            :readonly="readonly || locked"
            :prepend-inner-icon="locked ? 'fas fa-lock' : undefined"
            :hint="f.rateHint"
            persistent-hint
            inputmode="decimal"
            hide-details="auto"
          />
        </v-col>
        <v-col cols="12" sm="6">
          <FieldLabel :label="f.unit" required for="ep-c-unit" />
          <v-select id="ep-c-unit" v-model="draft.unit" :items="unitItems" :readonly="readonly || locked" hide-details />
        </v-col>
        <v-col cols="12" sm="6">
          <FieldLabel :label="f.from" required for="ep-c-from" />
          <v-text-field v-if="locked || readonly" id="ep-c-from" :model-value="formatDate(draft.from)" readonly prepend-inner-icon="far fa-calendar" hide-details />
          <DateField v-else id="ep-c-from" v-model="draft.from" :min="fromMin" :error="!!errors.from" :aria-describedby="errors.from ? 'ep-c-from-msg' : undefined" />
          <p v-if="errors.from" id="ep-c-from-msg" class="pf-type-caption text-status-danger-fg mt-1" role="alert">{{ errors.from }}</p>
          <p v-else-if="fromMin && !locked" class="pf-type-caption text-text-tertiary mt-1">{{ f.fromHint(formatDate(fromMin)) }}</p>
        </v-col>
        <v-col cols="12" sm="6">
          <FieldLabel :label="f.to" for="ep-c-to" />
          <v-text-field
            v-if="readonly"
            id="ep-c-to"
            :model-value="draft.to ? formatDate(draft.to) : t.noEnd"
            readonly
            prepend-inner-icon="far fa-calendar"
            hide-details
          />
          <DateField
            v-else
            id="ep-c-to"
            v-model="draft.to"
            :min="draft.from ?? undefined"
            :placeholder="f.toPlaceholder"
            clearable
            :error="!!errors.to"
            :aria-describedby="errors.to ? 'ep-c-to-msg' : undefined"
          />
          <p v-if="errors.to" id="ep-c-to-msg" class="pf-type-caption text-status-danger-fg mt-1" role="alert">{{ errors.to }}</p>
        </v-col>
        <v-col cols="12">
          <FieldLabel :label="f.account" required for="ep-c-account" />
          <v-select id="ep-c-account" v-model="draft.accountNo" :items="accountItems" :rules="rules.required" hide-details="auto" />
        </v-col>
        <v-col cols="12">
          <FieldLabel :label="f.reference" for="ep-c-reference" />
          <v-text-field id="ep-c-reference" v-model="draft.reference" :rules="rules.reference" :placeholder="f.referencePlaceholder" hide-details="auto" />
        </v-col>
        <v-col v-if="mode !== 'newRate'" cols="12">
          <v-switch v-model="draft.enabled" :label="f.enabled" :readonly="readonly" color="success" inset hide-details density="compact" />
        </v-col>
        <v-col v-if="catalog && mode !== 'create' && mode !== 'newRate'" cols="12">
          <p class="pf-type-caption text-text-tertiary">
            {{ f.updated }}: {{ f.updatedValue(catalog.updatedBy, `${formatDateTime(catalog.updatedAt)} ${epaymentText.timeSuffix}`) }}
          </p>
        </v-col>
      </v-row>

      <AlertBox v-if="errors.overlap" tone="danger" class="mt-4" role="alert">{{ errors.overlap }}</AlertBox>
    </v-form>
    <template #actions>
      <SecondaryButton @click="open = false">{{ readonly ? common.actions.close : common.actions.cancel }}</SecondaryButton>
      <v-btn v-if="!readonly" color="primary" prepend-icon="fas fa-check" @click="submit">{{ f.save }}</v-btn>
    </template>
  </AppDialog>
</template>
