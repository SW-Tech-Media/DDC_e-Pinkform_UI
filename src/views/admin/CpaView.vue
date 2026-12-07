<script setup>
// B-23 · ตั้งค่า CPA / การเชื่อมต่อ ebMS (เสนอเพิ่ม — ยังไม่มีใน Figma) — TOR 4.6.1 (1), 8.6
// query: ?id=<CPA ID> = เปิดจากหน้า B-17 "ตั้งค่า CPA" → กรองตาราง และเปิด XML ของ CPA นั้น
import { computed, onMounted, reactive, ref } from "vue";
import { useRoute } from "vue-router";
import AdminLayout from "@/layouts/AdminLayout.vue";
import PageHeader from "@/components/PageHeader.vue";
import KpiCard from "@/components/KpiCard.vue";
import AppDataTable from "@/components/AppDataTable.vue";
import AppDialog from "@/components/AppDialog.vue";
import StatusBadge from "@/components/StatusBadge.vue";
import AlertBox from "@/components/AlertBox.vue";
import EmptyState from "@/components/EmptyState.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import TableIconButton from "@/components/TableIconButton.vue";
import CodeViewer from "@/components/CodeViewer.vue";
import CpaFormDialog from "@/components/cpa/CpaFormDialog.vue";
import ConnectionTestDialog from "@/components/cpa/ConnectionTestDialog.vue";
import CpaImportDialog from "@/components/cpa/CpaImportDialog.vue";
import { importChanges, importError, importPatch, importedVersion, linesToText } from "@/components/cpa/cpa-utils.js";
import { formatValue } from "@/components/cpa/cpa-format.js";
import { buildCpaXml, cpaText as t } from "@/content/cpa.js";
import { common } from "@/content/common.js";
import { cpaList, cpaStatuses, ownPartyId } from "@/mocks/cpa.js";
import { formatDateTime, nowThaiIso } from "@/utils/format.js";
import { addDaysIso, todayIso } from "@/utils/clock.js";
import { downloadXml } from "@/utils/download.js";
import { useSessionStore } from "@/stores/session.js";
import { useAuditStore } from "@/stores/audit.js";

const session = useSessionStore();
const audit = useAuditStore();
const route = useRoute();

// lastTest = ผลการทดสอบอัตโนมัติรอบล่าสุด
const list = ref(
  cpaList.map((c) => ({ ...c, lastTest: c.testResult, actions: [...c.actions], history: c.history.map((h) => ({ ...h })) }))
);
// ok = false → แจ้งไม่สำเร็จ (ไอคอนเตือน)
const snack = reactive({ show: false, text: "", ok: true });
const notify = (text, ok = true) => Object.assign(snack, { show: true, text, ok });

const kpis = computed(() => [
  { key: "total", icon: "fas fa-handshake", tone: "teal", label: t.kpis.total, value: list.value.length },
  { key: "active", icon: "fas fa-circle-check", tone: "green", label: t.kpis.active, value: list.value.filter((c) => c.status === "active").length },
  { key: "testing", icon: "fas fa-flask", tone: "blue", label: t.kpis.testing, value: list.value.filter((c) => c.status === "testing").length },
  {
    key: "failed",
    icon: "fas fa-plug-circle-xmark",
    tone: "red",
    label: t.kpis.failed,
    value: list.value.filter((c) => c.lastTest === "fail").length,
    caption: t.kpis.failedCaption,
  },
]);

// ---------- ตัวกรอง ----------
const filters = reactive({ q: "", status: null });
const statusItems = [
  { title: t.filters.allStatuses, value: null },
  ...Object.entries(cpaStatuses).map(([value, s]) => ({ title: s.label, value })),
];
const filtered = computed(() => {
  const q = filters.q.trim().toLowerCase();
  return list.value.filter(
    (c) =>
      (!q || [c.id, c.partner, c.partyId].some((v) => v.toLowerCase().includes(q))) && (!filters.status || c.status === filters.status)
  );
});
const rowClass = (c) => (c.lastTest === "fail" ? "pf-row-highlight" : "");
// eb:Action ในตาราง — แสดงไม่เกิน ACTION_PREVIEW รายการ ที่เหลือรวมเป็น "+n" (ดูครบใน Tooltip / XML ของ CPA)
const ACTION_PREVIEW = 3;
const shownActions = (c) => (c.actions.length > ACTION_PREVIEW + 1 ? c.actions.slice(0, ACTION_PREVIEW) : c.actions);
const hiddenActions = (c) => c.actions.slice(shownActions(c).length);

// ---------- แก้ไข ----------
const editor = reactive({ open: false, cpa: null });
const openEditor = (c) => Object.assign(editor, { open: true, cpa: c });
const save = (data, note) => {
  const target = list.value.find((c) => c.id === editor.cpa.id);
  Object.assign(target, data);
  target.history.unshift({ version: data.version, at: nowThaiIso(), by: session.user.name, note });
  notify(t.form.saved(target.id, data.version));
};

// ---------- ทดสอบการเชื่อมต่อ ----------
const tester = reactive({ open: false, cpa: null });
const openTest = (c) => Object.assign(tester, { open: true, cpa: c });
const setResult = (result) => (tester.cpa.lastTest = result);
const testAll = () => {
  list.value.forEach((c) => (c.lastTest = c.testResult));
  notify(t.testedAll(list.value.filter((c) => c.lastTest === "success").length, list.value.length));
};

// ---------- XML / ประวัติ ----------
const xml = reactive({ open: false, cpa: null });
const openXml = (c) => Object.assign(xml, { open: true, cpa: c });
const xmlText = (c) => linesToText(buildCpaXml(c, ownPartyId));
const copyXml = async () => {
  try {
    await navigator.clipboard.writeText(xmlText(xml.cpa));
    notify(t.xmlDialog.copied);
  } catch {
    notify(common.feedback.copyFailed, false);
  }
};
const downloadCpaXml = () => {
  const file = t.xmlDialog.file(xml.cpa.id, xml.cpa.version);
  downloadXml(file, xmlText(xml.cpa));
  audit.record("cpa", "download", file);
  notify(common.feedback.downloaded(file));
};
const history = reactive({ open: false, cpa: null });
const openHistory = (c) => Object.assign(history, { open: true, cpa: c });

// ---------- นำเข้า CPA (XML) — E21 · เฉพาะผู้มีสิทธิ์แก้ไขเมนู CPA (backend เป็นผู้ตรวจจริง) ----------
// มี CPA ID นี้แล้ว = เพิ่มเวอร์ชันใหม่ + ประวัติ · ยังไม่มี = เพิ่มรายการใหม่ · ทั้งสองกรณีตั้งสถานะ "ทดสอบ" ให้ทดสอบการเชื่อมต่อก่อนเปิดใช้
// ชั่วคราวจนกว่าจะมี API: backend ตรวจไฟล์และบันทึก CPA / ประวัติ / Audit Log
const canEdit = computed(() => session.can("cpa", "edit"));
const importOpen = ref(false);
const importCpa = ({ data, fileName }) => {
  const note = t.importDialog.historyNote(fileName);
  const entry = (version) => ({ version, at: nowThaiIso(), by: session.user.name, note });
  const target = list.value.find((c) => c.id === data.cpaId);
  // ตรวจซ้ำก่อนบันทึก (dialog ตรวจแล้ว) — backend ต้องตรวจไฟล์กับ Schema และกฎเดียวกันอีกครั้ง
  if (importError(data, !target)) return;
  const fromFile = importPatch(data);
  // Audit: ค่าเดิม → ค่าใหม่ ของทุกฟิลด์ที่เปลี่ยน (รวมเวอร์ชัน)
  const auditChanges = (version) => [
    { field: t.form.version, before: target?.version ?? null, after: version },
    ...importChanges(target, data).map((c) => ({ field: t.form[c.key], before: target ? formatValue(c.before) : null, after: formatValue(c.after) })),
  ];
  if (target) {
    const version = importedVersion(target, data.version);
    const changes = auditChanges(version);
    Object.assign(target, fromFile, { version, status: "testing", lastTest: null, testResult: "success" });
    target.history.unshift(entry(version));
    audit.record("cpa", "update", `${target.id} · ${fileName}`, changes);
  } else {
    const version = data.version || "1.0"; // parseCpaXml คืน version เฉพาะรูปแบบที่ถูกต้อง
    list.value.push({
      id: data.cpaId,
      partner: data.partyName || data.partyId,
      service: "–",
      actions: [],
      endpoint: "–",
      certificate: "–",
      retries: 5,
      interval: 60,
      timeout: 30,
      signature: true,
      encryption: true,
      validTo: addDaysIso(todayIso(), 365),
      ...fromFile,
      version,
      status: "testing",
      lastTest: null,
      testResult: "success",
      history: [entry(version)],
    });
    audit.record("cpa", "create", `${data.cpaId} · ${fileName}`, auditChanges(version));
  }
  filters.q = data.cpaId;
  filters.status = null;
  notify(t.importDialog.done(fileName, data.cpaId));
};

// ---------- เปิดจากหน้า B-17 (?id=) ----------
onMounted(() => {
  const id = typeof route.query.id === "string" ? route.query.id : "";
  if (!id) return;
  const c = list.value.find((x) => x.id === id);
  if (!c) return notify(t.notFound(id), false);
  filters.q = id;
  openXml(c);
});
</script>

<template>
  <AdminLayout :breadcrumb="t.breadcrumb">
    <PageHeader :title="t.title" :description="t.description">
      <template #actions>
        <SecondaryButton icon="fas fa-tower-broadcast" :to="{ name: 'admin-ebxml' }">{{ t.actions.monitor }}</SecondaryButton>
        <SecondaryButton icon="fas fa-plug-circle-check" @click="testAll">{{ t.actions.testAll }}</SecondaryButton>
        <v-btn v-if="canEdit" color="primary" prepend-icon="fas fa-file-import" @click="importOpen = true">
          {{ t.actions.import }}
        </v-btn>
      </template>
    </PageHeader>

    <v-row class="mb-2">
      <v-col v-for="k in kpis" :key="k.key" cols="12" sm="6" lg="3">
        <KpiCard :icon="k.icon" :tone="k.tone" :label="k.label" :value="k.value" :caption="k.caption" />
      </v-col>
    </v-row>

    <v-card class="pf-bordered">
      <v-row dense class="pa-5">
        <v-col cols="12" md="8">
          <v-text-field
            v-model="filters.q"
            :placeholder="t.filters.search"
            :aria-label="t.filters.search"
            prepend-inner-icon="fas fa-magnifying-glass"
            clearable
            hide-details
          />
        </v-col>
        <v-col cols="12" md="4">
          <v-select v-model="filters.status" :items="statusItems" :aria-label="t.filters.allStatuses" hide-details />
        </v-col>
      </v-row>

      <AppDataTable :headers="t.headers" :items="filtered" :paginate="false" :row-class="rowClass" class="cpa-table">
        <template #item.id="{ item }">
          <div class="py-3">
            <div class="pf-type-body-sm-strong">{{ item.id }}</div>
            <div v-if="item.lastTest" class="pf-type-caption" :class="item.lastTest === 'fail' ? 'text-status-danger-fg' : 'text-status-success-fg'">
              <v-icon :icon="item.lastTest === 'fail' ? 'fas fa-circle-xmark' : 'fas fa-circle-check'" size="x-small" class="me-1" />
              {{ t.lastTest[item.lastTest] }}
            </div>
          </div>
        </template>
        <template #item.service="{ item }">
          <div class="service py-3">
            <div>{{ item.service }}</div>
            <div class="d-flex flex-wrap ga-1 mt-1">
              <StatusBadge v-for="a in shownActions(item)" :key="a" tone="neutral">{{ a }}</StatusBadge>
              <v-tooltip v-if="hiddenActions(item).length" location="top" max-width="320">
                <template #activator="{ props: tip }">
                  <StatusBadge
                    v-bind="tip"
                    tone="info"
                    tabindex="0"
                    :aria-label="t.moreActionsAria(hiddenActions(item).length, hiddenActions(item).join(', '))"
                  >
                    {{ t.moreActions(hiddenActions(item).length) }}
                  </StatusBadge>
                </template>
                {{ item.actions.join(" · ") }}
              </v-tooltip>
            </div>
          </div>
        </template>
        <template #item.version="{ item }">
          <StatusBadge tone="neutral">v{{ item.version }}</StatusBadge>
        </template>
        <template #item.endpoint="{ item }">
          <span class="endpoint d-inline-block text-text-secondary">{{ item.endpoint }}</span>
        </template>
        <template #item.certificate="{ item }">
          <span class="d-inline-flex align-center ga-1">
            <v-icon icon="fas fa-shield-halved" color="icon-brand" size="x-small" />{{ item.certificate.replace("CN=", "") }}
          </span>
        </template>
        <template #item.status="{ item }">
          <StatusBadge :tone="cpaStatuses[item.status].tone" dot>{{ cpaStatuses[item.status].label }}</StatusBadge>
        </template>
        <template #item.actions="{ item }">
          <div class="d-flex justify-center ga-2">
            <TableIconButton icon="far fa-pen-to-square" :label="t.edit" @click="openEditor(item)" />
            <TableIconButton icon="fas fa-plug" :label="t.test" @click="openTest(item)" />
            <TableIconButton icon="fas fa-code" :label="t.viewXml" @click="openXml(item)" />
            <TableIconButton icon="fas fa-clock-rotate-left" :label="t.history" @click="openHistory(item)" />
          </div>
        </template>
        <template #no-data>
          <EmptyState icon="fas fa-magnifying-glass" tone="neutral" :title="t.noData" />
        </template>
      </AppDataTable>
      <div class="pa-4 pf-bordered-top">
        <AlertBox tone="info">{{ t.standards }}</AlertBox>
      </div>
    </v-card>

    <CpaFormDialog v-model="editor.open" :cpa="editor.cpa" @save="save" />
    <ConnectionTestDialog v-model="tester.open" :cpa="tester.cpa" @result="setResult" />
    <CpaImportDialog v-model="importOpen" :cpas="list" :own-party-id="ownPartyId" @import="importCpa" />

    <AppDialog
      v-model="xml.open"
      :title="t.xmlDialog.title"
      :subtitle="xml.cpa ? t.xmlDialog.subtitle(xml.cpa.id, xml.cpa.version) : ''"
      wide
    >
      <div class="rounded-lg overflow-hidden">
        <CodeViewer v-if="xml.cpa" :lines="buildCpaXml(xml.cpa, ownPartyId)" />
      </div>
      <template #actions>
        <SecondaryButton icon="far fa-copy" @click="copyXml">{{ t.xmlDialog.copy }}</SecondaryButton>
        <SecondaryButton icon="fas fa-file-code" @click="downloadCpaXml">{{ common.actions.downloadXml }}</SecondaryButton>
        <v-btn color="primary" @click="xml.open = false">{{ common.actions.close }}</v-btn>
      </template>
    </AppDialog>

    <AppDialog v-model="history.open" :title="t.historyDialog.title" :subtitle="history.cpa ? `${history.cpa.id} · ${history.cpa.partner}` : ''" wide>
      <v-card v-if="history.cpa" class="pf-bordered">
        <AppDataTable :headers="t.historyDialog.headers" :items="history.cpa.history" item-value="at" :paginate="false" :hover="false" class="cpa-table">
          <template #item.version="{ item, index }">
            <div class="d-flex align-center ga-2">
              <StatusBadge :tone="index === 0 ? 'success' : 'neutral'">v{{ item.version }}</StatusBadge>
              <span v-if="index === 0" class="pf-type-caption text-status-success-fg">{{ t.historyDialog.current }}</span>
            </div>
          </template>
          <template #item.at="{ item }">{{ formatDateTime(item.at) }}</template>
          <template #item.note="{ item }">
            <span class="note d-inline-block py-3">{{ item.note }}</span>
          </template>
        </AppDataTable>
      </v-card>
      <template #actions>
        <v-btn color="primary" @click="history.open = false">{{ common.actions.close }}</v-btn>
      </template>
    </AppDialog>

    <v-snackbar v-model="snack.show" color="bg-bg-inverse" location="bottom right" :timeout="3000">
      <v-icon
        :icon="snack.ok ? 'fas fa-circle-check' : 'fas fa-circle-exclamation'"
        color="text-text-on-inverse-accent"
        size="small"
        class="me-2"
      />
      {{ snack.text }}
    </v-snackbar>
  </AdminLayout>
</template>

<style scoped>
.cpa-table :deep(td) {
  white-space: nowrap;
}
.cpa-table :deep(th),
.cpa-table :deep(td) {
  padding-inline: var(--pf-space-12) !important;
}
/* Service / Action ตัดบรรทัดได้ ให้ Action ทุกตัวอ่านได้ไม่ถูกคอลัมน์จัดการบัง */
.service {
  white-space: normal;
  min-width: calc(var(--pf-space-120) * 2 + var(--pf-space-40));
  max-width: calc(var(--pf-space-120) * 2 + var(--pf-space-80));
}
.endpoint {
  max-width: calc(var(--pf-space-120) + var(--pf-space-80));
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: middle;
}
.note {
  white-space: normal;
  min-width: calc(var(--pf-space-120) + var(--pf-space-80));
}
</style>
