<script setup>
// Dialog รายละเอียด / แก้ไขการเชื่อมต่อธนาคาร (B-26 แท็บ 1)
// readonly = ดูอย่างเดียว (AC-03) · emit save(draft, newSecret) → BankTab เปิด Dialog ยืนยันค่าเดิม → ค่าใหม่ (BR-EP-05)
// Endpoint / ใบรับรอง / เลขบัญชี อ่านจากหน้าต้นทาง (B-23, B-18, B-15) ไม่แก้ที่นี่
import { computed, ref, watch } from "vue";
import AppDialog from "@/components/AppDialog.vue";
import AlertBox from "@/components/AlertBox.vue";
import FieldLabel from "@/components/FieldLabel.vue";
import KeyValueList from "@/components/KeyValueList.vue";
import StatusBadge from "@/components/StatusBadge.vue";
import SecretField from "@/components/epayment/SecretField.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import { epaymentText } from "@/content/epayment.js";
import { common } from "@/content/common.js";
import { bankAccounts, bankCpaOptions, channelKeys, connectionModes, cpaById, epaymentToday, refSample } from "@/mocks/epayment.js";
import { cpaStatuses } from "@/mocks/cpa.js";
import { nearExpiryDays } from "@/mocks/pki.js";
import { bankName } from "@/stores/epayment.js";
import { useSessionStore } from "@/stores/session.js";
import { formatDate, formatDateTime } from "@/utils/format.js";
import { useDisplay } from "vuetify";
import { size } from "@/design/tokens.js";

const props = defineProps({
  connection: { type: Object, default: null },
  readonly: { type: Boolean, default: false },
});
const open = defineModel({ type: Boolean, default: false });
const emit = defineEmits(["save"]);
const t = epaymentText.bank;
const f = t.form;
const e = f.errors;
const session = useSessionStore();
const { smAndUp } = useDisplay();

const draft = ref(null);
const secret = ref("");
const formRef = ref(null);
const openCount = ref(0);
watch(open, (v) => {
  // ปิด / ยกเลิก: ล้าง Client Secret ที่พิมพ์ค้างไว้ทันที ไม่ให้ค้างใน memory ของ component (ส่งออกไปแล้วผ่าน emit save เท่านั้น)
  if (!v) {
    secret.value = "";
    return;
  }
  if (!props.connection) return;
  draft.value = JSON.parse(JSON.stringify(props.connection));
  secret.value = "";
  openCount.value += 1;
  formRef.value?.resetValidation();
});

const statusItems = Object.entries(cpaStatuses).map(([value, s]) => ({ value, title: s.label }));
const modeItems = connectionModes.map((value) => ({ value, title: t.modes[value] }));
const cpaItems = bankCpaOptions.map((c) => ({ value: c.id, title: `${c.id} · ${c.partner}` }));
// บัญชีรับเงินเลือกได้เฉพาะบัญชีของธนาคารนั้น (ข้อมูลหลัก B-15 · bankCode — G-25) — บัญชีที่ผูกอยู่เดิมคงไว้ในรายการเสมอ
const accountItems = computed(() =>
  bankAccounts
    .filter((a) => a.bankCode === draft.value?.bankCode || a.accountNo === props.connection?.accountNo)
    .map((a) => ({ value: a.accountNo, title: `${a.accountNo} · ${a.paymentType}` }))
);

const isApi = computed(() => draft.value?.mode === "api");
const cpa = computed(() => (draft.value?.cpaId ? cpaById[draft.value.cpaId] : null));
const certDays = computed(() => (cpa.value ? Math.ceil((new Date(cpa.value.validTo) - new Date(epaymentToday)) / 86400000) : null));
const cpaInfo = computed(() =>
  cpa.value
    ? [
        { key: "endpoint", label: f.endpoint, value: cpa.value.endpoint },
        { key: "version", label: f.cpaVersion, value: `v${cpa.value.version}` },
        { key: "cert", label: f.certificate, value: `${cpa.value.certificate} · ${f.certExpiry(formatDate(cpa.value.validTo))}` },
      ]
    : []
);
const lastTest = computed(() => {
  const r = props.connection?.lastTest;
  if (!r) return "";
  return [t.testResult[r.result], r.at ? `${formatDateTime(r.at)} ${epaymentText.timeSuffix}` : "", r.result === "success" ? t.ms(r.ms) : r.message].filter(Boolean).join(" · ");
});

const required = (v) => (v !== "" && v !== null && v !== undefined) || e.required;
const rules = {
  required: [required],
  billerId: [(v) => /^\d{15}$/.test(v ?? "") || e.billerId],
  serviceCode: [(v) => !v || /^[A-Z0-9]{1,10}$/.test(v) || e.serviceCode],
  email: [(v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || e.email],
  cpa: [(v) => !!v || e.cpa],
  channels: [(v) => (v ?? []).length > 0 || e.channels],
};

const submit = async () => {
  const { valid } = await formRef.value.validate();
  if (!valid) return;
  const data = { ...draft.value, cpaId: isApi.value ? null : draft.value.cpaId, clientId: isApi.value ? draft.value.clientId : "" };
  emit("save", data, isApi.value ? secret.value : "");
};
</script>

<template>
  <AppDialog
    v-model="open"
    :title="readonly ? f.titleView : f.titleEdit"
    :subtitle="connection ? `${bankName(connection.bankCode)} · ${t.env[connection.env]}` : ''"
    wide
  >
    <v-form v-if="draft" ref="formRef" :readonly="readonly" @submit.prevent="submit">
      <AlertBox v-if="!readonly && draft.env === 'production'" tone="warning" class="mb-5">{{ t.productionNotice }}</AlertBox>

      <h3 class="pf-type-label-lg text-text-primary mb-3">{{ f.sectionGeneral }}</h3>
      <v-row dense>
        <v-col cols="12" sm="6">
          <FieldLabel :label="f.bank" for="ep-b-bank" />
          <v-text-field id="ep-b-bank" :model-value="bankName(draft.bankCode)" readonly :hint="readonly ? '' : f.bankHint" persistent-hint hide-details="auto" />
        </v-col>
        <v-col cols="12" sm="6">
          <FieldLabel :label="f.env" for="ep-b-env" />
          <v-text-field id="ep-b-env" :model-value="t.env[draft.env]" readonly hide-details />
        </v-col>
        <v-col cols="12" sm="6">
          <FieldLabel :label="f.status" required for="ep-b-status" />
          <v-select id="ep-b-status" v-model="draft.status" :items="statusItems" :rules="rules.required" hide-details="auto" />
        </v-col>
        <v-col cols="12" sm="6">
          <FieldLabel :label="f.mode" required for="ep-b-mode" />
          <v-select id="ep-b-mode" v-model="draft.mode" :items="modeItems" :rules="rules.required" hide-details="auto" />
        </v-col>
      </v-row>

      <h3 class="pf-type-label-lg text-text-primary mt-6 mb-3">{{ f.sectionConnection }}</h3>
      <v-row v-if="!isApi" dense>
        <v-col cols="12">
          <FieldLabel :label="f.cpa" required for="ep-b-cpa" />
          <v-select id="ep-b-cpa" v-model="draft.cpaId" :items="cpaItems" :rules="rules.cpa" hide-details="auto" />
        </v-col>
        <v-col v-if="cpa" cols="12">
          <div class="pa-4 rounded-lg bg-bg-surface-muted">
            <KeyValueList :items="cpaInfo" :columns="smAndUp ? 2 : 1">
              <template #value="{ item }">
                <span class="break">{{ item.value }}</span>
                <StatusBadge v-if="item.key === 'cert' && certDays <= nearExpiryDays" tone="warning" class="ms-2">{{ f.certNear(certDays) }}</StatusBadge>
              </template>
            </KeyValueList>
            <p class="pf-type-caption text-text-tertiary mt-3">{{ f.sourceNote }}</p>
            <div class="d-flex flex-wrap ga-2 mt-2">
              <v-btn v-if="session.can('cpa')" :to="{ name: 'admin-cpa' }" variant="text" color="primary" :height="size['control-sm']" append-icon="fas fa-arrow-up-right-from-square">
                {{ f.openCpa }}
              </v-btn>
              <v-btn v-if="session.can('pki')" :to="{ name: 'admin-pki' }" variant="text" color="primary" :height="size['control-sm']" append-icon="fas fa-arrow-up-right-from-square">
                {{ f.openPki }}
              </v-btn>
            </div>
          </div>
        </v-col>
      </v-row>
      <v-row v-else dense>
        <v-col cols="12" sm="6">
          <FieldLabel :label="f.clientId" required for="ep-b-client" />
          <v-text-field id="ep-b-client" v-model="draft.clientId" :rules="rules.required" autocomplete="off" hide-details="auto" />
        </v-col>
        <v-col cols="12" sm="6">
          <FieldLabel :label="f.clientSecret" :required="!draft.secretSetAt" for="ep-b-secret" />
          <SecretField
            id="ep-b-secret"
            :key="openCount"
            v-model="secret"
            :set-at="draft.secretSetAt"
            :readonly="readonly"
            required
            :required-message="e.secret"
          />
        </v-col>
      </v-row>

      <h3 class="pf-type-label-lg text-text-primary mt-6 mb-3">{{ f.sectionPayment }}</h3>
      <v-row dense>
        <v-col cols="12" sm="6">
          <FieldLabel :label="f.billerId" required for="ep-b-biller" />
          <v-text-field
            id="ep-b-biller"
            v-model="draft.billerId"
            :rules="rules.billerId"
            :hint="f.billerHint"
            persistent-hint
            inputmode="numeric"
            maxlength="15"
            hide-details="auto"
          />
        </v-col>
        <v-col cols="12" sm="6">
          <FieldLabel :label="f.serviceCode" for="ep-b-service" />
          <v-text-field id="ep-b-service" v-model="draft.serviceCode" :rules="rules.serviceCode" :hint="f.serviceHint" persistent-hint hide-details="auto" />
        </v-col>
        <v-col cols="12">
          <FieldLabel :label="f.account" required for="ep-b-account" />
          <v-select
            id="ep-b-account"
            v-model="draft.accountNo"
            :items="accountItems"
            :rules="rules.required"
            :hint="readonly ? '' : f.accountHint"
            persistent-hint
            hide-details="auto"
          />
          <v-btn
            v-if="session.can('masterData')"
            :to="{ name: 'admin-master-data' }"
            variant="text"
            color="primary"
            :height="size['control-sm']"
            class="mt-1 px-2"
            append-icon="fas fa-arrow-up-right-from-square"
          >
            {{ f.openMaster }}
          </v-btn>
        </v-col>
        <v-col cols="12">
          <v-input v-model="draft.channels" :rules="rules.channels" hide-details="auto">
            <fieldset class="channels">
              <legend class="pf-type-label-md text-text-primary mb-1">
                {{ f.channels }}<span class="text-status-danger-fg"> *</span>
              </legend>
              <div class="d-flex flex-wrap column-gap-4">
                <v-checkbox
                  v-for="c in channelKeys"
                  :key="c"
                  v-model="draft.channels"
                  :value="c"
                  :label="t.channels[c]"
                  :readonly="readonly"
                  color="primary"
                  density="compact"
                  hide-details
                />
              </div>
            </fieldset>
          </v-input>
        </v-col>
        <v-col cols="12">
          <FieldLabel :label="f.refFormat" for="ep-b-ref" />
          <v-text-field id="ep-b-ref" :model-value="f.refFormatValue(refSample.ref1, refSample.ref2)" readonly hide-details />
        </v-col>
      </v-row>

      <h3 class="pf-type-label-lg text-text-primary mt-6 mb-3">{{ f.sectionContact }}</h3>
      <v-row dense>
        <v-col cols="12" sm="6">
          <FieldLabel :label="f.contactName" for="ep-b-cname" />
          <v-text-field id="ep-b-cname" v-model="draft.contact.name" hide-details />
        </v-col>
        <v-col cols="12" sm="6">
          <FieldLabel :label="f.contactPhone" for="ep-b-cphone" />
          <v-text-field id="ep-b-cphone" v-model="draft.contact.phone" type="tel" hide-details />
        </v-col>
        <v-col cols="12">
          <FieldLabel :label="f.contactEmail" for="ep-b-cemail" />
          <v-text-field id="ep-b-cemail" v-model="draft.contact.email" type="email" :rules="rules.email" hide-details="auto" />
        </v-col>
      </v-row>

      <h3 class="pf-type-label-lg text-text-primary mt-6 mb-3">{{ f.sectionTest }}</h3>
      <div class="d-flex align-start ga-2 pf-type-body-sm" :class="connection.lastTest.result === 'fail' ? 'text-status-danger-fg' : 'text-text-secondary'">
        <v-icon
          :icon="{ success: 'fas fa-circle-check', fail: 'fas fa-circle-xmark', none: 'far fa-circle' }[connection.lastTest.result]"
          :color="{ success: 'status-success-fg', fail: 'status-danger-fg', none: 'icon-muted' }[connection.lastTest.result]"
          size="small"
          class="mt-1"
        />
        <span>{{ lastTest }}</span>
      </div>
    </v-form>
    <template #actions>
      <SecondaryButton @click="open = false">{{ readonly ? common.actions.close : common.actions.cancel }}</SecondaryButton>
      <v-btn v-if="!readonly" color="primary" prepend-icon="fas fa-check" @click="submit">{{ f.save }}</v-btn>
    </template>
  </AppDialog>
</template>

<style scoped>
.channels {
  border: 0;
  width: 100%;
}
.break {
  overflow-wrap: anywhere;
}
</style>
