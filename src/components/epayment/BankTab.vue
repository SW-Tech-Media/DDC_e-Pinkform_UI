<script setup>
// B-26 แท็บ 1 · การเชื่อมต่อธนาคาร — TOR 7.8.13, 7.8.34 – 7.8.36, 10.2.5.1, 10.3.1.3
// แก้ไข / ทดสอบได้เฉพาะกลุ่ม IT (BR-EP-02) · บันทึกผ่าน Dialog ยืนยันค่าเดิม → ค่าใหม่ + เหตุผล (BR-EP-05, BR-EP-08)
import { computed, reactive, ref } from "vue";
import KpiCard from "@/components/KpiCard.vue";
import AppDataTable from "@/components/AppDataTable.vue";
import AlertBox from "@/components/AlertBox.vue";
import StatusBadge from "@/components/StatusBadge.vue";
import SegmentedControl from "@/components/SegmentedControl.vue";
import TableIconButton from "@/components/TableIconButton.vue";
import BankFormDialog from "@/components/epayment/BankFormDialog.vue";
import ChangeConfirmDialog from "@/components/epayment/ChangeConfirmDialog.vue";
import ConnectionTestDialog from "@/components/epayment/ConnectionTestDialog.vue";
import { epaymentText } from "@/content/epayment.js";
import { accountByNo, bankCodes, bankTestSteps, cpaById, environments } from "@/mocks/epayment.js";
import { cpaStatuses } from "@/mocks/cpa.js";
import { bankName, useEpaymentStore } from "@/stores/epayment.js";
import { usePaymentsStore } from "@/stores/payments.js";
import { formatDateTime } from "@/utils/format.js";

const emit = defineEmits(["notify"]);
const store = useEpaymentStore();
const payments = usePaymentsStore();
const t = epaymentText.bank;
const MIN_ACTIVE = 2; // TOR 10.3.1.3

const env = ref("production");
const envOptions = environments.map((value) => ({ value, label: t.env[value] }));
const canEdit = computed(() => store.perms.editBank);
const rows = computed(() => bankCodes.map((code) => store.connections.find((c) => c.bankCode === code && c.env === env.value)).filter(Boolean));
const activeCount = computed(() => rows.value.filter((c) => c.status === "active").length);

const kpis = computed(() => [
  { key: "total", ...t.kpis.total, value: rows.value.length },
  { key: "active", ...t.kpis.active, value: activeCount.value },
  { key: "testing", ...t.kpis.testing, value: rows.value.filter((c) => c.status === "testing").length },
  { key: "failed", ...t.kpis.failed, value: rows.value.filter((c) => c.lastTest.result === "fail").length },
]);
const rowClass = (c) => (c.lastTest.result === "fail" ? "pf-row-highlight" : "");
const testIcon = { success: "fas fa-circle-check", fail: "fas fa-circle-xmark", none: "far fa-circle" };
const testClass = { success: "text-status-success-fg", fail: "text-status-danger-fg", none: "text-text-tertiary" };
const timeOf = (iso) => `${formatDateTime(iso)} ${epaymentText.timeSuffix}`;

// ---------- ดู / แก้ไข ----------
const editor = reactive({ open: false, connection: null, readonly: true });
const openEditor = (connection, readonly) => Object.assign(editor, { open: true, connection, readonly });

// ค่าเดิม → ค่าใหม่ ของฟิลด์ที่เปลี่ยน (ค่าลับบันทึกเพียงว่า "มีการเปลี่ยนค่า" — BR-EP-09)
const accountLabel = (no) => (accountByNo[no] ? `${no} · ${accountByNo[no].paymentType}` : no);
const channelsLabel = (list) => list.map((c) => t.channels[c]).join(", ");
const describe = (c) => ({
  [t.form.status]: cpaStatuses[c.status].label,
  [t.form.mode]: t.modes[c.mode],
  [t.form.cpa]: c.cpaId ?? "",
  [t.form.clientId]: c.clientId,
  [t.form.billerId]: c.billerId,
  [t.form.serviceCode]: c.serviceCode,
  [t.form.account]: accountLabel(c.accountNo),
  [t.form.channels]: channelsLabel(c.channels),
  [t.form.contactName]: c.contact.name,
  [t.form.contactPhone]: c.contact.phone,
  [t.form.contactEmail]: c.contact.email,
});
const confirm = reactive({ open: false, data: null, secretChanged: false, changes: [], warnings: [] });
const review = (data, secret) => {
  const current = editor.connection;
  const before = describe(current);
  const after = describe(data);
  const changes = Object.keys(after)
    .filter((field) => before[field] !== after[field])
    .map((field) => ({ field, before: before[field], after: after[field] }));
  if (secret) changes.push({ field: t.form.clientSecret, before: current.secretSetAt ? epaymentText.mask : null, after: t.confirm.secretChanged });
  if (!changes.length) {
    editor.open = false;
    emit("notify", epaymentText.noChanges);
    return;
  }
  const warnings = [];
  if (current.env === "production") {
    warnings.push(t.confirm.production);
    if (current.status === "active" && data.status !== "active") {
      if (activeCount.value - 1 < MIN_ACTIVE) warnings.push(t.confirm.belowMin(activeCount.value - 1));
      const pending = payments.all.filter((p) => p.bankCode === current.bankCode && p.status === "pending").length;
      warnings.push(t.confirm.pendingOrders(pending));
    }
  }
  Object.assign(confirm, { open: true, data, secretChanged: !!secret, changes, warnings });
};
const save = (reason) => {
  store.saveConnection(editor.connection.id, confirm.data, confirm.changes, reason, confirm.secretChanged);
  editor.open = false;
  emit("notify", t.saved(bankName(editor.connection.bankCode)));
};

// ---------- ทดสอบการเชื่อมต่อ ----------
const tester = reactive({ open: false, connection: null });
const openTest = (connection) => Object.assign(tester, { open: true, connection });
const testSteps = bankTestSteps.map((k) => epaymentText.test.bankSteps[k]);
const testSubtitle = computed(() => {
  const c = tester.connection;
  if (!c) return "";
  return [bankName(c.bankCode), t.env[c.env], c.cpaId ? cpaById[c.cpaId].endpoint : t.modes[c.mode]].join(" · ");
});
// เวลาที่แสดงใน Dialog = เวลาที่ store บันทึกผลทดสอบรอบนี้ (ตรงกับประวัติการแก้ไขและ Audit Log)
const testedAt = computed(() => (tester.connection?.lastTest.at ? timeOf(tester.connection.lastTest.at) : ""));
const onTested = (outcome) => {
  store.recordBankTest(tester.connection.id, outcome);
  emit("notify", t.tested(bankName(tester.connection.bankCode), t.testResult[outcome.result]));
};
</script>

<template>
  <div>
    <div class="d-flex flex-wrap align-center ga-3 mb-4">
      <SegmentedControl v-model="env" :options="envOptions" :label="t.envLabel" />
      <span class="pf-type-body-sm text-text-secondary">{{ env === "production" ? t.productionNotice : t.testNotice }}</span>
    </div>

    <AlertBox v-if="!canEdit" tone="info" icon="fas fa-lock" class="mb-4">{{ t.readOnly }}</AlertBox>
    <AlertBox v-if="env === 'production' && activeCount < MIN_ACTIVE" tone="warning" :title="t.minActiveTitle(activeCount)" class="mb-4">
      {{ t.minActiveBody }}
    </AlertBox>

    <v-row class="mb-2">
      <v-col v-for="k in kpis" :key="k.key" cols="12" sm="6" lg="3">
        <KpiCard :icon="k.icon" :tone="k.tone" :label="k.label" :value="k.value" :caption="k.caption" />
      </v-col>
    </v-row>

    <v-card class="pf-bordered">
      <AppDataTable :headers="t.headers" :items="rows" :paginate="false" :row-class="rowClass" class="ep-table">
        <template #item.bank="{ item }">
          <div class="py-3">
            <div class="pf-type-body-sm-strong">{{ bankName(item.bankCode) }}</div>
            <div class="pf-type-caption text-text-tertiary">{{ t.modes[item.mode] }}</div>
          </div>
        </template>
        <template #item.status="{ item }">
          <StatusBadge :tone="cpaStatuses[item.status].tone" dot>{{ cpaStatuses[item.status].label }}</StatusBadge>
        </template>
        <template #item.connection="{ item }">
          <template v-if="item.cpaId">
            <div class="pf-type-body-sm">{{ item.cpaId }}</div>
            <div class="endpoint pf-type-caption text-text-tertiary" :title="cpaById[item.cpaId].endpoint">{{ cpaById[item.cpaId].endpoint }}</div>
          </template>
          <span v-else class="text-text-secondary">{{ t.apiNoCpa }}</span>
        </template>
        <template #item.billerId="{ item }">
          <div class="pf-type-body-sm">{{ item.billerId }}</div>
          <div v-if="item.serviceCode" class="pf-type-caption text-text-tertiary">{{ item.serviceCode }}</div>
        </template>
        <template #item.account="{ item }">
          <div class="pf-type-body-sm">{{ item.accountNo }}</div>
          <div class="pf-type-caption text-text-tertiary">{{ accountByNo[item.accountNo]?.paymentType }}</div>
        </template>
        <template #item.channels="{ item }">
          <div class="channels d-flex flex-wrap ga-1 py-2">
            <StatusBadge v-for="c in item.channels" :key="c" tone="neutral">{{ t.channels[c] }}</StatusBadge>
          </div>
        </template>
        <template #item.lastTest="{ item }">
          <div class="py-3">
            <div class="pf-type-body-sm-strong" :class="testClass[item.lastTest.result]">
              <v-icon :icon="testIcon[item.lastTest.result]" size="x-small" class="me-1" />{{ t.testResult[item.lastTest.result] }}
            </div>
            <div v-if="item.lastTest.at" class="pf-type-caption text-text-tertiary">
              {{ timeOf(item.lastTest.at) }} · {{ item.lastTest.result === "success" ? t.ms(item.lastTest.ms) : item.lastTest.message }}
            </div>
          </div>
        </template>
        <template #item.actions="{ item }">
          <div class="d-flex justify-center ga-2">
            <TableIconButton icon="far fa-eye" :label="t.rowAria(t.view, bankName(item.bankCode))" @click="openEditor(item, true)" />
            <template v-if="canEdit">
              <TableIconButton icon="far fa-pen-to-square" :label="t.rowAria(t.edit, bankName(item.bankCode))" @click="openEditor(item, false)" />
              <TableIconButton icon="fas fa-plug" :label="t.rowAria(t.test, bankName(item.bankCode))" @click="openTest(item)" />
            </template>
          </div>
        </template>
      </AppDataTable>
    </v-card>

    <BankFormDialog v-model="editor.open" :connection="editor.connection" :readonly="editor.readonly" @save="review" />
    <ChangeConfirmDialog
      v-model="confirm.open"
      :title="t.confirm.title"
      :message="editor.connection ? t.confirm.message(bankName(editor.connection.bankCode), t.env[editor.connection.env]) : ''"
      :changes="confirm.changes"
      :warnings="confirm.warnings"
      :confirm-text="t.confirm.confirmText"
      @confirm="save"
    />
    <ConnectionTestDialog
      v-model="tester.open"
      :title="epaymentText.test.bankTitle"
      :subtitle="testSubtitle"
      :steps="testSteps"
      :outcome="tester.connection?.testOutcome"
      :success-text="tester.connection ? epaymentText.test.bankSuccessBody(tester.connection.testOutcome.ms, testedAt) : ''"
      :fail-text="tester.connection ? epaymentText.test.failBody(tester.connection.testOutcome.message, testedAt) : ''"
      @result="onTested"
    />
  </div>
</template>

<style scoped>
.ep-table :deep(td) {
  white-space: nowrap;
}
.ep-table :deep(th),
.ep-table :deep(td) {
  padding-inline: var(--pf-space-12) !important;
}
.endpoint {
  max-width: calc(var(--pf-space-120) + var(--pf-space-64));
  overflow: hidden;
  text-overflow: ellipsis;
}
.channels {
  white-space: normal;
  min-width: calc(var(--pf-space-120) + var(--pf-space-40));
  max-width: calc(var(--pf-space-120) * 2);
}
</style>
