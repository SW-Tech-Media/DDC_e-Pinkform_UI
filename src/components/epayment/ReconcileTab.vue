<script setup>
// B-26 แท็บ 3 · ไฟล์กระทบยอด (SFTP) — US-EP-03, US-EP-04 · TOR 7.8.36, 4.4.6
// KPI และตารางคำนวณจากไฟล์ใน store (ไม่ใส่ตัวเลขคงที่) · แหล่งข้อมูลเดียวของการกระทบยอด (G-24 — ปุ่ม "กระทบยอด" ของ B-11 ลิงก์มาที่นี่)
import { computed, reactive } from "vue";
import KpiCard from "@/components/KpiCard.vue";
import AppDataTable from "@/components/AppDataTable.vue";
import AlertBox from "@/components/AlertBox.vue";
import DateField from "@/components/DateField.vue";
import EmptyState from "@/components/EmptyState.vue";
import FieldLabel from "@/components/FieldLabel.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import SectionCard from "@/components/SectionCard.vue";
import StatusBadge from "@/components/StatusBadge.vue";
import TableIconButton from "@/components/TableIconButton.vue";
import ReconFileDialog from "@/components/epayment/ReconFileDialog.vue";
import ReconUploadDialog from "@/components/epayment/ReconUploadDialog.vue";
import SftpPanel from "@/components/epayment/SftpPanel.vue";
import { epaymentText } from "@/content/epayment.js";
import { banks, bankCodes, fileStatusKeys } from "@/mocks/epayment.js";
import { ACTION_STATUSES, bankName, diffOf, openIssuesOf, useEpaymentStore } from "@/stores/epayment.js";
import { downloadCsv } from "@/utils/csv.js";
import { fileStamp } from "@/utils/download.js";
import { formatDate, formatDateTime, formatMoney, formatNumber, formatTime } from "@/utils/format.js";

const emit = defineEmits(["notify"]);
const store = useEpaymentStore();
const t = epaymentText.reconcile;
const s = epaymentText.sftp;
const perms = computed(() => store.perms);
const sftpOf = (code) => store.sftp.find((x) => x.bankCode === code);

// ---------- KPI ----------
const kpis = computed(() => {
  const received = store.files.filter((f) => f.status !== "waiting");
  const latestDate = received.length ? received.reduce((a, f) => (f.date > a ? f.date : a), received[0].date) : null;
  const latest = received.filter((f) => f.date === latestDate);
  const matched = latest.filter((f) => ["matched", "confirmed"].includes(f.status)).length;
  const mismatched = latest.filter((f) => f.status === "mismatched").length;
  const open = store.files.filter((f) => f.status === "mismatched");
  return [
    {
      key: "latest",
      icon: t.kpis.latest.icon,
      tone: t.kpis.latest.tone,
      label: t.kpis.latest.label(latestDate ? formatDate(latestDate) : epaymentText.empty),
      value: t.kpis.latest.value(matched, latest.length),
      caption: t.kpis.latest.caption(matched, mismatched, latest.length - matched - mismatched),
    },
    { key: "pending", ...t.kpis.pending, value: formatNumber(store.files.filter((f) => f.status !== "confirmed").reduce((a, f) => a + openIssuesOf(f).length, 0)) },
    { key: "missing", ...t.kpis.missing, value: formatNumber(store.files.filter((f) => ["missing", "invalid"].includes(f.status)).length) },
    {
      key: "diff",
      ...t.kpis.diff,
      value: formatMoney(open.reduce((a, f) => a + Math.abs(diffOf(f) ?? 0), 0)),
      caption: t.kpis.diff.caption(open.length),
    },
  ];
});

// ---------- ตัวกรอง ----------
const NEED_ACTION = "needAction";
const filters = reactive({ dates: null, bank: null, status: null });
const bankItems = [{ title: t.filters.all, value: null }, ...bankCodes.map((value) => ({ title: bankName(value), value }))];
const statusItems = [
  { title: t.filters.all, value: null },
  { title: t.filters.needAction, value: NEED_ACTION },
  ...fileStatusKeys.map((value) => ({ title: t.fileStatuses[value].label, value })),
];
const rows = computed(() => {
  const [from, to] = filters.dates ?? [];
  return store.files.filter(
    (f) =>
      (!from || (f.date >= from && f.date <= (to ?? from))) &&
      (!filters.bank || f.bankCode === filters.bank) &&
      (!filters.status || (filters.status === NEED_ACTION ? ACTION_STATUSES.includes(f.status) : f.status === filters.status))
  );
});
const rowClass = (f) => (ACTION_STATUSES.includes(f.status) ? "pf-row-highlight" : "");
const money = (v) => (v === null || v === undefined ? epaymentText.empty : formatMoney(v));
const count = (v) => (v === null || v === undefined ? epaymentText.empty : formatNumber(v));
const signed = (v) => (v === null ? epaymentText.empty : `${v > 0 ? "+" : ""}${formatMoney(v)}`);
const hasNumbers = (f) => ["matched", "mismatched", "confirmed"].includes(f.status);

// ---------- รายละเอียด / อัปโหลด ----------
const detail = reactive({ open: false, fileId: null });
const openDetail = (f) => Object.assign(detail, { open: true, fileId: f.id });
const upload = reactive({ open: false, preset: null });
const openUpload = (preset = null) => Object.assign(upload, { open: true, preset });
const onUploaded = (file) => {
  emit("notify", t.upload.done[file.status](file.fileName));
  openDetail(file);
};

const fetchNow = () => {
  store.logFetch();
  emit("notify", t.fetched(bankCodes.length));
};
// ส่งออกทุกแถวที่ตรงตัวกรอง · เงินเป็นตัวเลขทศนิยม 2 ตำแหน่ง (Excel คำนวณต่อได้) · บันทึก Audit Log ด้วยชื่อไฟล์
const amount = (v) => (v === null || v === undefined ? "" : v.toFixed(2));
const exportCsv = () => {
  const name = t.csvFile(fileStamp());
  downloadCsv(
    name,
    t.csvHeaders,
    rows.value.map((f) => [
      formatDate(f.date),
      f.bankCode,
      banks[f.bankCode],
      f.fileName,
      f.source ? t.sources[f.source] : "",
      f.receivedAt ? formatDateTime(f.receivedAt) : "",
      f.fileCount ?? "",
      f.systemCount,
      amount(f.fileAmount),
      amount(f.systemAmount),
      amount(diffOf(f)),
      t.fileStatuses[f.status].label,
      f.confirmedBy,
      f.confirmedAt ? formatDateTime(f.confirmedAt) : "",
    ])
  );
  store.logExport(name, rows.value.length);
  emit("notify", t.exported(rows.value.length));
};
</script>

<template>
  <div>
    <AlertBox v-if="!perms.confirm" tone="info" icon="fas fa-lock" class="mb-4">{{ t.readOnlyConfirm }}</AlertBox>

    <v-row class="mb-2">
      <v-col v-for="k in kpis" :key="k.key" cols="12" sm="6" lg="3">
        <KpiCard :icon="k.icon" :tone="k.tone" :label="k.label" :value="k.value" :caption="k.caption" />
      </v-col>
    </v-row>

    <v-card class="pf-bordered mb-6">
      <v-row dense align="end" class="pa-5">
        <v-col cols="12" sm="6" md="4">
          <FieldLabel :label="t.filters.date" for="ep-r-date" />
          <DateField id="ep-r-date" v-model="filters.dates" range clearable :placeholder="t.filters.datePlaceholder" />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <FieldLabel :label="t.filters.bank" for="ep-r-bank" />
          <v-select id="ep-r-bank" v-model="filters.bank" :items="bankItems" hide-details />
        </v-col>
        <v-col cols="12" sm="6" md="4">
          <FieldLabel :label="t.filters.status" for="ep-r-status" />
          <v-select id="ep-r-status" v-model="filters.status" :items="statusItems" hide-details />
        </v-col>
      </v-row>
      <div class="d-flex flex-wrap align-center ga-2 px-5 py-3 pf-bordered-top pf-bordered-bottom">
        <span class="pf-type-body-sm-strong text-text-secondary flex-grow-1" aria-live="polite">{{ t.resultCount(rows.length) }}</span>
        <SecondaryButton icon="fas fa-file-csv" :disabled="!rows.length" @click="exportCsv">{{ t.actions.export }}</SecondaryButton>
        <SecondaryButton v-if="perms.fetch" icon="fas fa-arrows-rotate" @click="fetchNow">{{ t.actions.fetch }}</SecondaryButton>
        <v-btn v-if="perms.upload" color="primary" prepend-icon="fas fa-file-arrow-up" @click="openUpload()">
          {{ t.actions.upload }}
        </v-btn>
      </div>

      <AppDataTable :headers="t.headers" :items="rows" :row-class="rowClass" class="ep-table" @click:row="openDetail">
        <template #item.date="{ item }">
          <span class="pf-type-body-sm-strong">{{ formatDate(item.date) }}</span>
        </template>
        <template #item.bankCode="{ item }">
          <div class="pf-type-body-sm-strong">{{ item.bankCode }}</div>
          <div class="pf-type-caption text-text-tertiary">{{ banks[item.bankCode] }}</div>
        </template>
        <template #item.fileName="{ item }">
          <div class="py-3">
            <div>{{ item.fileName }}</div>
            <div v-if="item.source" class="pf-type-caption text-text-tertiary">
              <v-icon :icon="item.source === 'manual' ? 'fas fa-file-arrow-up' : 'fas fa-server'" size="x-small" class="me-1" />
              {{ t.sources[item.source] }}<template v-if="item.uploadedBy"> · {{ t.uploadedBy(item.uploadedBy) }}</template>
            </div>
          </div>
        </template>
        <template #item.receivedAt="{ item }">
          <template v-if="item.receivedAt">
            <div>{{ formatDate(item.receivedAt) }}</div>
            <div class="pf-type-caption text-text-tertiary">{{ formatTime(item.receivedAt) }} {{ epaymentText.timeSuffix }}</div>
          </template>
          <span v-else-if="item.status === 'waiting'" class="pf-type-caption text-text-tertiary">{{ t.scheduled(sftpOf(item.bankCode).pickupTime) }}</span>
          <span v-else-if="item.status === 'missing'" class="pf-type-caption text-status-warning-fg">
            {{ t.retried(item.attempts, sftpOf(item.bankCode).retryUntil) }}
          </span>
          <span v-else>{{ epaymentText.empty }}</span>
        </template>
        <template #item.count="{ item }">
          {{ hasNumbers(item) || item.status === "invalid" ? t.pair(count(item.fileCount), count(item.systemCount)) : epaymentText.empty }}
        </template>
        <template #item.amount="{ item }">
          {{ hasNumbers(item) ? t.pair(money(item.fileAmount), money(item.systemAmount)) : epaymentText.empty }}
        </template>
        <template #item.diff="{ item }">
          <span v-if="hasNumbers(item)" class="pf-type-body-sm-strong" :class="{ 'text-status-danger-fg': diffOf(item) }">{{ signed(diffOf(item)) }}</span>
          <span v-else>{{ epaymentText.empty }}</span>
        </template>
        <template #item.status="{ item }">
          <StatusBadge :tone="t.fileStatuses[item.status].tone">
            <v-icon :icon="t.fileStatusIcons[item.status]" size="x-small" start />{{ t.fileStatuses[item.status].label }}
          </StatusBadge>
        </template>
        <template #item.confirmedBy="{ item }">
          <template v-if="item.confirmedBy">
            <div>{{ item.confirmedBy }}</div>
            <div class="pf-type-caption text-text-tertiary">{{ formatDateTime(item.confirmedAt) }} {{ epaymentText.timeSuffix }}</div>
          </template>
          <span v-else class="text-text-tertiary">{{ epaymentText.empty }}</span>
        </template>
        <template #item.view="{ item }">
          <div class="d-flex justify-center ga-2">
            <TableIconButton icon="far fa-eye" :label="t.viewLabel(formatDate(item.date), bankName(item.bankCode))" @click="openDetail(item)" />
            <TableIconButton
              v-if="perms.upload && ['missing', 'invalid'].includes(item.status)"
              icon="fas fa-file-arrow-up"
              tone="icon-brand"
              :label="`${t.actions.upload} ${formatDate(item.date)} ${bankName(item.bankCode)}`"
              @click="openUpload({ bankCode: item.bankCode, date: item.date })"
            />
          </div>
        </template>
        <template #no-data>
          <EmptyState icon="fas fa-magnifying-glass" tone="neutral" :title="t.noData" />
        </template>
      </AppDataTable>
    </v-card>

    <SectionCard :title="s.title" :subtitle="s.subtitle" flush>
      <AlertBox v-if="!perms.editSftp" tone="info" icon="fas fa-lock" class="ma-5">{{ s.readOnly }}</AlertBox>
      <v-expansion-panels variant="accordion" flat>
        <v-expansion-panel v-for="code in bankCodes" :key="code" elevation="0">
          <v-expansion-panel-title>
            <div class="d-flex align-center flex-wrap ga-3 w-100 pe-4">
              <div class="flex-grow-1 min-w-0">
                <div class="pf-type-body-md-strong text-text-primary">{{ bankName(code) }}</div>
                <div class="pf-type-caption text-text-tertiary">
                  {{ s.summary(s.protocols[sftpOf(code).protocol], sftpOf(code).host, sftpOf(code).pickupTime) }}
                </div>
              </div>
              <StatusBadge :tone="sftpOf(code).enabled ? 'success' : 'neutral'" dot>{{ s.enabledBadge[sftpOf(code).enabled] }}</StatusBadge>
            </div>
          </v-expansion-panel-title>
          <v-expansion-panel-text>
            <SftpPanel :bank-code="code" @notify="emit('notify', $event)" />
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>
    </SectionCard>

    <ReconFileDialog v-model="detail.open" :file-id="detail.fileId" @notify="emit('notify', $event)" @upload="openUpload" />
    <ReconUploadDialog v-model="upload.open" :preset="upload.preset" @done="onUploaded" />
  </div>
</template>

<style scoped>
.ep-table :deep(th) {
  white-space: pre !important;
}
.ep-table :deep(td) {
  white-space: nowrap;
}
.ep-table :deep(th),
.ep-table :deep(td) {
  padding-inline: var(--pf-space-12) !important;
}
.ep-table :deep(tbody tr) {
  cursor: pointer;
}
:deep(.v-expansion-panel-text__wrapper) {
  padding: var(--pf-space-8) var(--pf-space-24) var(--pf-space-24);
}
</style>
