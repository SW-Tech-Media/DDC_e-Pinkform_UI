<script setup>
// D13 · Admin / Payments – List (B-11) — Figma node 19:3539
// รายการ = usePaymentsStore().all (ข้อมูลจำลอง + คำสั่งชำระที่เกิดจากการอนุมัติ / ยกเลิกการอนุมัติในรอบนี้)
// รองรับ query สำหรับลิงก์ / รีเฟรช: ?reference= &ref1= &company= &status=<key ใน paymentStatuses> &bank= &date=YYYY-MM-DD
// ?detail=<เลขที่อ้างอิง> = เปิดรายละเอียดรายการนั้นทันที (ลิงก์จากรายการในไฟล์กระทบยอด B-26)
// กระทบยอด: ทำที่ B-26 แท็บไฟล์กระทบยอด (แหล่งข้อมูลเดียว — G-24) ปุ่มในหน้านี้เป็นลิงก์ไปหน้านั้น
// ตัวกรองวันที่เริ่มต้น = ทุกวัน เพื่อให้คำสั่งชำระที่ค้างจากวันก่อนยังเห็นได้ (การ์ดสรุป / รายงานประจำวันยังนับตามวัน)
import { computed, nextTick, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import AdminLayout from "@/layouts/AdminLayout.vue";
import PageHeader from "@/components/PageHeader.vue";
import KpiCard from "@/components/KpiCard.vue";
import FilterCard from "@/components/FilterCard.vue";
import FieldLabel from "@/components/FieldLabel.vue";
import AppDataTable from "@/components/AppDataTable.vue";
import StatusBadge from "@/components/StatusBadge.vue";
import EmptyState from "@/components/EmptyState.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import TableIconButton from "@/components/TableIconButton.vue";
import PaymentDetailDialog from "@/components/payments/PaymentDetailDialog.vue";
import AppDialog from "@/components/AppDialog.vue";
import DateField from "@/components/DateField.vue";
import { paymentsText as t } from "@/content/payments.js";
import { common } from "@/content/common.js";
import { banks, paymentDayOf, paymentStatuses, paymentToday } from "@/mocks/payments.js";
import { receipts } from "@/mocks/receipts.js";
import { formatDate, formatDateTime, formatMoney, formatNumber, formatThaiDate, formatTime } from "@/utils/format.js";
import { fileStamp, printElement } from "@/utils/download.js";
import { nowThaiIso } from "@/utils/clock.js";
import { useSessionStore } from "@/stores/session.js";
import { usePaymentsStore } from "@/stores/payments.js";
import { useAuditStore } from "@/stores/audit.js";

const session = useSessionStore();
const store = usePaymentsStore();
const route = useRoute();
const router = useRouter();
// ปุ่ม "กระทบยอด" แสดงเมื่อบัญชีเห็นเมนูตั้งค่า e-Payment (B-26) — การยืนยันกระทบยอดตรวจสิทธิ์ "อนุมัติ" ที่หน้านั้น
const canReconcile = computed(() => session.can("epayment"));
const payments = computed(() => store.all);

// ----- การ์ดสรุป: นับจากรายการชำระ / ใบเสร็จ (ไม่ใช่ตัวเลขคงที่) -----
// รายการประจำวัน = รายการที่เกิดผลในวันนั้น (paymentDayOf) · รอชำระ = คำสั่งชำระที่ยังค้างทั้งหมด
const sum = (list) => list.reduce((a, p) => a + p.amount, 0);
const today = computed(() => payments.value.filter((p) => paymentDayOf(p) === paymentToday));
const byStatus = (list, status) => list.filter((p) => p.status === status);
const receiptsToday = receipts.filter((r) => r.issuedAt.startsWith(paymentToday));
const k = t.kpis;
const kpis = computed(() => {
  const paid = byStatus(today.value, "paid");
  const pending = byStatus(payments.value, "pending");
  return [
    { key: "received", ...k.received, value: formatMoney(sum(paid)), caption: k.received.caption(paid.length) },
    { key: "pending", ...k.pending, value: formatNumber(pending.length), caption: k.pending.caption(formatMoney(sum(pending))) },
    { key: "failed", ...k.failed, value: formatNumber(byStatus(today.value, "failed").length) },
    {
      key: "receipts",
      ...k.receipts,
      value: formatNumber(receiptsToday.length),
      caption: k.receipts.caption(receiptsToday.filter((r) => r.status === "signed").length, receiptsToday.length),
    },
  ];
});

const statusOptions = [
  { title: t.filters.all, value: null },
  ...Object.entries(paymentStatuses).map(([value, s]) => ({ title: s.label, value })),
];
const bankOptions = [
  { title: t.filters.all, value: null },
  ...Object.entries(banks).map(([value, name]) => ({ title: `${value} · ${name}`, value })),
];

const TEXT_KEYS = ["reference", "ref1", "company"];
const blank = () => ({ reference: "", ref1: "", company: "", status: null, bank: null, date: null });
const fromQuery = (q) => {
  const f = blank();
  TEXT_KEYS.forEach((key) => typeof q[key] === "string" && (f[key] = q[key]));
  if (typeof q.status === "string" && Object.hasOwn(paymentStatuses, q.status)) f.status = q.status;
  if (typeof q.bank === "string" && Object.hasOwn(banks, q.bank)) f.bank = q.bank;
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.date ?? "")) f.date = q.date;
  return f;
};
const draft = reactive(fromQuery(route.query));
const applied = ref({ ...draft });

const has = (value, q) => !q || value.toLowerCase().includes(q.trim().toLowerCase());
const filtered = computed(() => {
  const f = applied.value;
  return payments.value.filter(
    (p) =>
      (has(p.id, f.reference) || has(p.requestNo, f.reference)) &&
      has(p.ref1, f.ref1) &&
      (has(p.company, f.company) || has(p.taxId, f.company)) &&
      (!f.status || p.status === f.status) &&
      (!f.bank || p.bankCode === f.bank) &&
      (!f.date || p.sentAt.startsWith(f.date))
  );
});
const syncQuery = () => {
  const f = applied.value;
  const query = {};
  TEXT_KEYS.forEach((key) => f[key].trim() && (query[key] = f[key].trim()));
  ["status", "bank", "date"].forEach((key) => f[key] && (query[key] = f[key]));
  router.replace({ query });
};
const search = () => {
  applied.value = { ...draft };
  syncQuery();
};
const reset = () => {
  Object.assign(draft, blank());
  search();
};

const rowClass = (item) => (item.status === "failed" ? "pf-row-highlight" : "");
const dateLabel = computed(() => (applied.value.date ? formatThaiDate(applied.value.date) : t.filters.allDates));

// Dialog รายละเอียด / รายงานประจำวัน
const detail = reactive({ open: false, payment: null });
const openDetail = (payment) => Object.assign(detail, { open: true, payment });
const linked = typeof route.query.detail === "string" ? payments.value.find((p) => p.id === route.query.detail) : null;
if (linked) openDetail(linked);

const reportOpen = ref(false);
const reportRows = computed(() => {
  const rows = Object.keys(paymentStatuses).map((status) => {
    const list = byStatus(today.value, status);
    return { key: status, label: t.report.rows[status], count: list.length, sum: list.reduce((a, p) => a + p.amount, 0) };
  });
  const total = rows.reduce((a, r) => ({ count: a.count + r.count, sum: a.sum + r.sum }), { count: 0, sum: 0 });
  return [...rows, { key: "total", label: t.report.rows.total, ...total }];
});
// พิมพ์ / บันทึก PDF เฉพาะเนื้อหารายงาน (หัวรายงาน + ยอดแยกสถานะ + ยอดรวม) — ชื่อไฟล์ตามวันที่ของรายงาน
// หน้าต่างพิมพ์ของเบราว์เซอร์แจ้งผลเอง จึงไม่มี toast · บันทึก Audit Log เป็น "ดาวน์โหลดไฟล์"
const reportEl = ref(null);
const printedAt = ref("");
const printReport = async () => {
  const title = t.report.file(fileStamp(paymentToday));
  printedAt.value = formatDateTime(nowThaiIso());
  await nextTick(); // ให้เวลาพิมพ์แสดงในเนื้อหาก่อนคัดลอกไปพิมพ์
  printElement(reportEl.value, { title });
  useAuditStore().record("payments", "download", `${title}.pdf`);
};
</script>

<template>
  <AdminLayout :breadcrumb="t.breadcrumb">
    <PageHeader :title="t.title" :description="t.description">
      <template #actions>
        <SecondaryButton v-if="canReconcile" prepend-icon="fas fa-arrows-rotate" :to="{ name: 'admin-epayment', query: { tab: 'reconcile' } }">
          {{ t.actions.reconcile }}
        </SecondaryButton>
        <v-btn color="primary" prepend-icon="far fa-file-lines" @click="reportOpen = true">
          {{ t.actions.dailyReport }}
        </v-btn>
      </template>
    </PageHeader>

    <v-row class="mb-2">
      <v-col v-for="k in kpis" :key="k.key" cols="12" sm="6" lg="3">
        <KpiCard :icon="k.icon" :tone="k.tone" :label="k.label" :value="k.value" :caption="k.caption" />
      </v-col>
    </v-row>

    <FilterCard class="pay-filters" :show-reset="false" @search="search" @reset="reset">
      <v-col cols="12" sm="6" md>
        <FieldLabel :label="t.filters.reference" for="pay-ref" />
        <v-text-field id="pay-ref" v-model="draft.reference" :placeholder="t.filters.numberPlaceholder" hide-details />
      </v-col>
      <v-col cols="12" sm="6" md>
        <FieldLabel :label="t.filters.ref1" for="pay-ref1" />
        <v-text-field id="pay-ref1" v-model="draft.ref1" :placeholder="t.filters.numberPlaceholder" hide-details />
      </v-col>
      <v-col cols="12" sm="6" md>
        <FieldLabel :label="t.filters.company" for="pay-company" />
        <v-text-field id="pay-company" v-model="draft.company" :placeholder="t.filters.textPlaceholder" hide-details />
      </v-col>
      <v-col cols="6" sm="3" md>
        <FieldLabel :label="t.filters.status" for="pay-status" />
        <v-select id="pay-status" v-model="draft.status" :items="statusOptions" hide-details />
      </v-col>
      <v-col cols="6" sm="3" md>
        <FieldLabel :label="t.filters.bank" for="pay-bank" />
        <v-select id="pay-bank" v-model="draft.bank" :items="bankOptions" hide-details />
      </v-col>
      <v-col cols="12" sm="6" md="2">
        <FieldLabel :label="t.filters.date" for="pay-date" />
        <DateField id="pay-date" v-model="draft.date" clearable :placeholder="t.filters.allDates" />
      </v-col>
    </FilterCard>

    <v-card class="pf-bordered">
      <div class="d-flex flex-wrap align-center ga-2 px-4 py-3 pf-bordered-bottom">
        <span class="pf-type-body-sm-strong text-text-secondary">{{ t.resultCount(filtered.length, dateLabel) }}</span>
      </div>
      <AppDataTable
        :headers="t.headers"
        :items="filtered"
        :row-class="rowClass"
        class="payments-table"
        @click:row="openDetail"
      >
        <template #item.sentAt="{ item }">
          <div class="py-3">
            <div class="pf-type-body-sm-strong">{{ formatDate(item.sentAt) }}</div>
            <div class="pf-type-caption text-text-tertiary">{{ formatTime(item.sentAt) }} {{ t.timeSuffix }}</div>
          </div>
        </template>
        <template #item.id="{ item }">
          <span class="pf-type-body-sm-strong text-text-link">{{ item.id }}</span>
        </template>
        <template #item.company="{ item }">
          <span class="company">{{ item.company }}</span>
        </template>
        <template #item.bankCode="{ item }">
          <div class="pf-type-body-sm-strong">{{ item.bankCode }}</div>
          <div class="pf-type-caption text-text-tertiary">{{ banks[item.bankCode] }}</div>
        </template>
        <template #item.amount="{ item }">
          <span class="pf-type-body-sm-strong">{{ formatMoney(item.amount) }}</span>
        </template>
        <template #item.status="{ item }">
          <StatusBadge :tone="paymentStatuses[item.status].tone" dot>{{ paymentStatuses[item.status].label }}</StatusBadge>
        </template>
        <template #item.actions="{ item }">
          <TableIconButton icon="far fa-eye" :label="t.viewLabel" @click="openDetail(item)" />
        </template>
        <template #no-data>
          <EmptyState icon="fas fa-magnifying-glass" tone="neutral" :title="t.noData" />
        </template>
      </AppDataTable>
    </v-card>

    <PaymentDetailDialog v-model="detail.open" :payment="detail.payment" />

    <AppDialog v-model="reportOpen" :title="t.report.title" :subtitle="`${t.report.date} ${formatThaiDate(paymentToday)}`">
      <div ref="reportEl" class="d-flex flex-column ga-3">
        <!-- หัวรายงานสำหรับฉบับพิมพ์ (บนจอใช้หัวของ dialog) -->
        <header class="report__print-head mb-2">
          <div class="pf-type-body-sm text-text-secondary">{{ common.org }} · {{ common.division }}</div>
          <h2 class="pf-type-h3 text-text-primary">{{ t.report.title }}</h2>
          <div class="pf-type-body-sm text-text-secondary">{{ t.report.date }} {{ formatThaiDate(paymentToday) }}</div>
        </header>
        <div
          v-for="r in reportRows"
          :key="r.key"
          class="d-flex align-center justify-space-between ga-4 pa-4 rounded-lg"
          :class="r.key === 'total' ? 'bg-accent-teal-subtle' : 'bg-bg-surface-muted'"
        >
          <div>
            <StatusBadge v-if="r.key !== 'total'" :tone="paymentStatuses[r.key].tone" dot>{{ r.label }}</StatusBadge>
            <span v-else class="pf-type-label-lg text-text-brand">{{ r.label }}</span>
            <div class="pf-type-caption text-text-tertiary mt-1">{{ t.report.count(r.count) }}</div>
          </div>
          <span class="pf-type-h4 text-text-primary">{{ formatMoney(r.sum) }}</span>
        </div>
        <p class="report__print-head pf-type-caption text-text-tertiary">{{ t.report.printedAt(printedAt) }}</p>
      </div>
      <template #actions>
        <SecondaryButton @click="reportOpen = false">{{ common.actions.close }}</SecondaryButton>
        <v-btn color="primary" prepend-icon="fas fa-print" @click="printReport">{{ common.actions.printPdf }}</v-btn>
      </template>
    </AppDialog>

  </AdminLayout>
</template>

<style scoped>
.payments-table :deep(th) {
  white-space: pre !important;
}
.payments-table :deep(td) {
  white-space: nowrap;
}
.payments-table :deep(th),
.payments-table :deep(td) {
  padding-inline: var(--pf-space-10) !important;
}
.pay-filters :deep(label) {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.payments-table :deep(tbody tr) {
  cursor: pointer;
}
/* หัวรายงาน / เวลาพิมพ์ แสดงเฉพาะฉบับพิมพ์ (printElement คัดลอกเนื้อหาพร้อม attribute ของ scoped style) */
.report__print-head {
  display: none;
}
@media print {
  .report__print-head {
    display: block;
  }
}
.company {
  display: inline-block;
  white-space: normal;
  min-width: var(--pf-space-120);
}
</style>
