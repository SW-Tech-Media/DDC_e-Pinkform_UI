<script setup>
// D09 · Admin / Requests – Pending List (B-05) และ D18 · No Results (Empty state ของหน้าเดียวกัน)
// รองรับ query สำหรับลิงก์ / ทดสอบ: ?ref= &taxId= &company= &invoice= &cert= &from=YYYY-MM-DD &to= &tab= &sort=<value ใน requestsText.sort.options>
// ช่องค้นหาบน Topbar ส่ง ?tab=all&ref=<q> หรือ ?tab=all&company=<q> มาได้ทั้งตอนเปิดหน้าและตอนอยู่หน้านี้แล้ว (ดู watch route.query)
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import AdminLayout from "@/layouts/AdminLayout.vue";
import PageHeader from "@/components/PageHeader.vue";
import FilterCard from "@/components/FilterCard.vue";
import FieldLabel from "@/components/FieldLabel.vue";
import SectionCard from "@/components/SectionCard.vue";
import StatusTabs from "@/components/StatusTabs.vue";
import EmptyState from "@/components/EmptyState.vue";
import DateRangeField from "@/components/requests/DateRangeField.vue";
import RequestTable from "@/components/requests/RequestTable.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import { requestsText as t } from "@/content/requests.js";
import { common } from "@/content/common.js";
import { autoCheck, requestDetails, requestStatuses, requests } from "@/mocks/requests.js";
import { operators } from "@/mocks/operators.js";
import { useReviewStore } from "@/stores/review.js";
import { useSessionStore } from "@/stores/session.js";
import { formatDate, formatDateTime } from "@/utils/format.js";
import { nowMs } from "@/utils/clock.js";
import { downloadCsv } from "@/utils/csv.js";
import { fileStamp } from "@/utils/download.js";
import { useAuditStore } from "@/stores/audit.js";

const route = useRoute();
const router = useRouter();
const store = useReviewStore();
// แสดงเวลาที่ยังยกเลิกการอนุมัติได้เฉพาะผู้มีสิทธิ์อนุมัติ (TOR 4.4.7) — backend เป็นผู้ตรวจจริง
const canDecide = computed(() => useSessionStore().can("requests", "approve"));

// ช่วงวันที่เริ่มต้นตาม Figma (01/10/2569 – 26/10/2569)
const DEFAULT_RANGE = ["2026-10-01", "2026-10-26"];
const TEXT_KEYS = ["ref", "taxId", "company", "invoice", "cert"];

const blank = () => ({ ref: "", taxId: "", company: "", invoice: "", cert: "", range: [...DEFAULT_RANGE] });
const fromQuery = (q) => {
  const f = blank();
  TEXT_KEYS.forEach((k) => typeof q[k] === "string" && (f[k] = q[k]));
  if (q.from) f.range = [q.from, q.to || q.from];
  return f;
};

const tabFromQuery = (q) => (t.tabs.some((x) => x.value === q.tab) ? q.tab : "pending");
const form = reactive(fromQuery(route.query));
const applied = ref({ ...form, range: [...form.range] });
const tab = ref(tabFromQuery(route.query));
const tabDef = computed(() => t.tabs.find((x) => x.value === tab.value));
const sortFromQuery = (q) => (t.sort.options.some((o) => o.value === q.sort) ? q.sort : tabDef.value.sort);
const sort = ref(sortFromQuery(route.query));

const exported = ref({ show: false, text: "" });

// กลับมาจากหน้าพิจารณาหลังบันทึกผล (?decided=<Reference No.>) — แจ้งผล และเปิดคำขอเพื่อยกเลิกการอนุมัติได้
const decided = ref(null);
if (typeof route.query.decided === "string") {
  const dec = store.record(route.query.decided)?.decision;
  if (dec) decided.value = { ref: route.query.decided, type: dec.type, show: true };
}

// ข้อมูลเสริมสำหรับค้นหา: เลขผู้เสียภาษี / ชื่ออังกฤษ (จากทะเบียนผู้ประกอบการ) และเลขที่ใบรับรอง (จากรายละเอียดคำขอ)
const operatorByName = Object.fromEntries(operators.map((o) => [o.nameTh, o]));
const searchable = requests.map((r) => {
  const op = operatorByName[r.company];
  const issued = requestDetails[r.ref]?.issued;
  return {
    ...r,
    taxId: op?.taxId ?? requestDetails[r.ref]?.exporter?.taxId ?? "",
    companyEn: op?.nameEn ?? "",
    certNos: issued ? [issued.certificate, r.ref] : [r.ref],
  };
});

const norm = (s) => String(s ?? "").toLowerCase().replace(/\s+/g, "");
const has = (value, term) => norm(value).includes(norm(term));

const isFiltered = computed(() => {
  const f = applied.value;
  return TEXT_KEYS.some((k) => f[k].trim()) || f.range.join() !== DEFAULT_RANGE.join();
});

// เวลาที่สถานะเปลี่ยนล่าสุด: ผลที่บันทึกในรอบนี้ → ประวัติในข้อมูลจำลอง → เวลาที่ยื่น (คำขอรอพิจารณา)
const statusAtOf = (r, status) => {
  if (status === "pending") return r.submittedAt;
  const dec = store.record(r.ref)?.decision;
  if (dec && !dec.seeded) return dec.at;
  return requestDetails[r.ref]?.history?.[0]?.at ?? r.submittedAt;
};

// สถานะล่าสุด (รวมผลอนุมัติ / ไม่อนุมัติที่บันทึกในรอบนี้) + เวลาที่ยังยกเลิกการอนุมัติได้
const now = ref(nowMs());
let timer;
onMounted(() => (timer = setInterval(() => (now.value = nowMs()), 30000)));
onBeforeUnmount(() => clearInterval(timer));
const current = computed(() =>
  searchable.map((r) => {
    const deadline = store.undoDeadline(r.ref);
    const status = store.statusOf(r.ref);
    return { ...r, status, statusAt: statusAtOf(r, status), undoUntil: canDecide.value && deadline > now.value ? deadline : null };
  })
);

const matched = computed(() => {
  const f = applied.value;
  const [from, to] = f.range;
  return current.value.filter((r) => {
    const day = r.submittedAt.slice(0, 10);
    return (
      (!f.ref || has(r.ref, f.ref)) &&
      (!f.taxId || has(r.taxId, f.taxId)) &&
      (!f.company || has(r.company, f.company) || has(r.companyEn, f.company)) &&
      (!f.invoice || has(r.invoice, f.invoice)) &&
      (!f.cert || r.certNos.some((n) => has(n, f.cert))) &&
      (!from || day >= from) &&
      (!to || day <= to)
    );
  });
});

const inTab = (r, value) => {
  const def = t.tabs.find((x) => x.value === value);
  return !def.statuses || def.statuses.includes(r.status);
};

// ตัวนับแท็บตามผลค้นหา
const tabs = computed(() =>
  t.tabs.map((x) => ({ value: x.value, label: x.label, count: matched.value.filter((r) => inTab(r, x.value)).length }))
);

// เรียง: สถานะที่ต้องดำเนินการของแท็บ (pin) ก่อน แล้วตามเวลาที่เลือก — เวลามีหลายรูปแบบ (+07:00 / Z) จึงเทียบเป็น ms
const ordered = computed(() => {
  const { key, dir } = t.sort.options.find((o) => o.value === sort.value);
  const pin = tabDef.value.pin ?? [];
  const pinned = (r) => (pin.includes(r.status) ? 0 : 1);
  return matched.value
    .filter((r) => inTab(r, tab.value))
    .sort((a, b) => pinned(a) - pinned(b) || dir * (Date.parse(a[key]) - Date.parse(b[key])));
});
// ตารางแสดงเวลาอัปเดตเฉพาะเมื่อเรียงตามเวลาอัปเดต
const rows = computed(() => {
  const { key } = t.sort.options.find((o) => o.value === sort.value);
  return ordered.value.map((r) => (key === "statusAt" && r.status !== "pending" ? r : { ...r, statusAt: null }));
});

// ส่งออก CSV ตามแท็บ ตัวกรอง และลำดับปัจจุบัน (ทุกแถว ไม่ใช่เฉพาะหน้าที่แสดง)
// ชั่วคราวจนกว่าจะมี API: backend สร้างไฟล์และบันทึก Audit เอง (TOR 4.1.15)
const exportCsv = () => {
  const h = t.export.headers;
  const file = `${t.export.file}_${fileStamp()}.csv`;
  downloadCsv(
    file,
    [h.ref, h.submittedAt, h.invoice, h.company, h.taxId, h.brand, h.country, h.items, h.autoCheck, h.status, h.statusAt],
    ordered.value.map((r) => [
      r.ref,
      formatDateTime(r.submittedAt),
      r.invoice,
      r.company,
      r.taxId,
      r.brand,
      r.country,
      r.items,
      (r.flagged ? autoCheck.flagged(r.flagged) : autoCheck.passed).label.replace(/\u00a0/g, " "),
      requestStatuses[r.status].label,
      formatDateTime(r.statusAt),
    ])
  );
  useAuditStore().record("requests", "export", file);
  exported.value = { show: true, text: t.export.done(ordered.value.length) };
};

// คำขอรอพิจารณาที่ยื่นก่อนสุด (ต้องพิจารณาเป็นลำดับแรก)
const oldestRef = computed(
  () =>
    rows.value
      .filter((r) => inTab(r, "pending"))
      .reduce((min, r) => (!min || Date.parse(r.submittedAt) < Date.parse(min.submittedAt) ? r : min), null)?.ref ?? null
);

const emptyDescription = computed(() => {
  const f = applied.value;
  const term = ["company", "ref", "taxId", "invoice", "cert"].map((k) => f[k].trim()).find(Boolean);
  const [from, to] = f.range;
  const range = from ? `${formatDate(from)} – ${formatDate(to || from)}` : "";
  return t.empty.description(term, range);
});

// query ของสถานะปัจจุบัน (ตัวกรองที่ใช้ แท็บ และการเรียง)
const currentQuery = () => {
  const f = applied.value;
  const query = {};
  TEXT_KEYS.forEach((k) => f[k].trim() && (query[k] = f[k].trim()));
  if (f.range.join() !== DEFAULT_RANGE.join() && f.range[0]) Object.assign(query, { from: f.range[0], to: f.range[1] });
  if (tab.value !== "pending") query.tab = tab.value;
  if (sort.value !== tabDef.value.sort) query.sort = sort.value;
  return query;
};
const sameQuery = (a, b) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((k) => String(a[k] ?? "") === String(b[k] ?? ""));
};
const syncQuery = () => router.replace({ query: currentQuery() });

// เปลี่ยนแท็บ → ใช้การเรียงที่แนะนำของแท็บนั้น
const changeTab = () => {
  sort.value = tabDef.value.sort;
  syncQuery();
};

const search = () => {
  applied.value = { ...form, range: [...form.range] };
  syncQuery();
};
const reset = () => {
  Object.assign(form, blank());
  search();
};

const open = (item) => router.push({ name: "admin-request-review", params: { ref: item.ref } });
if (decided.value) syncQuery();

// ลิงก์ใหม่เข้ามาขณะอยู่หน้านี้ (เช่น ค้นหาจาก Topbar → ?tab=all&company=…) — คอมโพเนนต์ไม่ถูกสร้างใหม่ จึงอ่าน query ซ้ำ
// query ที่หน้านี้เขียนเอง (syncQuery) ตรงกับสถานะปัจจุบันอยู่แล้ว จึงข้าม
watch(
  () => route.query,
  (q) => {
    if (route.name !== "admin-requests" || sameQuery(q, currentQuery())) return;
    const f = fromQuery(q);
    Object.assign(form, f);
    applied.value = { ...f, range: [...f.range] };
    tab.value = tabFromQuery(q);
    sort.value = sortFromQuery(q);
  }
);
</script>

<template>
  <AdminLayout :breadcrumb="t.breadcrumb">
    <PageHeader :title="t.title" :description="t.description">
      <template #actions>
        <SecondaryButton icon="fas fa-file-csv" :disabled="!rows.length" @click="exportCsv">
          {{ common.actions.exportCsv }}
        </SecondaryButton>
      </template>
    </PageHeader>

    <FilterCard @search="search" @reset="reset">
      <v-col cols="12" sm="6" lg="2">
        <FieldLabel :label="t.filters.ref.label" for="f-ref" />
        <v-text-field id="f-ref" v-model="form.ref" :placeholder="t.filters.ref.placeholder" hide-details />
      </v-col>
      <v-col cols="12" sm="6" lg="2">
        <FieldLabel :label="t.filters.taxId.label" for="f-tax" />
        <v-text-field id="f-tax" v-model="form.taxId" :placeholder="t.filters.taxId.placeholder" inputmode="numeric" hide-details />
      </v-col>
      <v-col cols="12" sm="6" lg="3">
        <FieldLabel :label="t.filters.company.label" for="f-company" />
        <v-text-field id="f-company" v-model="form.company" :placeholder="t.filters.company.placeholder" hide-details />
      </v-col>
      <v-col cols="12" sm="6" lg="2">
        <FieldLabel :label="t.filters.invoice.label" for="f-invoice" />
        <v-text-field id="f-invoice" v-model="form.invoice" :placeholder="t.filters.invoice.placeholder" hide-details />
      </v-col>
      <v-col cols="12" sm="6" lg="3">
        <FieldLabel :label="t.filters.dateRange.label" for="f-range" />
        <DateRangeField id="f-range" v-model="form.range" :placeholder="t.filters.dateRange.placeholder" />
      </v-col>
      <v-col cols="12" sm="6" lg="3">
        <FieldLabel :label="t.filters.certificate.label" for="f-cert" />
        <v-text-field id="f-cert" v-model="form.cert" :placeholder="t.filters.certificate.placeholder" hide-details />
      </v-col>
    </FilterCard>

    <SectionCard flush>
      <div class="d-flex flex-wrap align-center justify-space-between column-gap-4 px-2 pf-bordered-bottom">
        <StatusTabs v-model="tab" :tabs="tabs" class="requests__tabs" @update:model-value="changeTab" />
        <div class="d-flex align-center ga-3 px-4 py-2">
          <span class="pf-type-body-sm text-text-secondary text-no-wrap">{{ t.sort.label }}</span>
          <v-select
            v-model="sort"
            :items="t.sort.options"
            :aria-label="t.sort.label"
            hide-details
            class="requests__sort"
            @update:model-value="syncQuery"
          />
        </div>
      </div>

      <RequestTable :items="rows" :highlight="oldestRef" @open="open">
        <template #empty>
          <EmptyState
            v-if="isFiltered"
            :icon="t.empty.icon"
            :title="t.empty.title"
            :description="emptyDescription"
            class="requests__empty"
          >
            <template #actions>
              <SecondaryButton icon="fas fa-rotate" @click="reset">{{ t.empty.clear }}</SecondaryButton>
            </template>
          </EmptyState>
          <EmptyState
            v-else
            :icon="t.empty.icon"
            :title="t.empty.tabTitle"
            :description="t.empty.tabDescription(tabs.find((x) => x.value === tab).label)"
            class="requests__empty"
          />
        </template>
      </RequestTable>
    </SectionCard>

    <v-snackbar v-model="exported.show" color="bg-bg-inverse" location="bottom right" timeout="3000">{{ exported.text }}</v-snackbar>
    <v-snackbar v-if="decided" v-model="decided.show" color="bg-bg-inverse" location="bottom right" timeout="8000">
      {{ t.decided[decided.type](decided.ref) }}
      <template #actions>
        <v-btn variant="text" color="text-text-on-inverse-accent" @click="open(decided)">{{ t.decided.open }}</v-btn>
      </template>
    </v-snackbar>
  </AdminLayout>
</template>

<style scoped>
.requests__tabs {
  min-width: 0;
  max-width: 100%;
}
.requests__sort {
  min-width: calc(var(--pf-size-desktop-search) / 2);
}
.requests__empty {
  white-space: normal;
}
.requests__empty :deep(p) {
  font-size: var(--pf-type-body-sm-size);
  line-height: var(--pf-type-body-sm-line);
  max-width: calc(var(--pf-size-dialog-md) - var(--pf-space-80) * 3);
  margin-inline: auto;
}
.requests__empty :deep(h1) {
  font-size: var(--pf-type-h4-size);
  line-height: var(--pf-type-h4-line);
}
</style>
