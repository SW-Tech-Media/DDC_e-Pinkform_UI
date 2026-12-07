<script setup>
// B-26 · ตั้งค่า e-Payment และกระทบยอด (เสนอเพิ่ม — ไม่มี Figma) — docs/requirements/epayment-settings.md
// TOR 7.8.13, 7.8.34 – 7.8.36, 10.2.5.1, 10.3.1.3, 4.4.6, 4.1.15 · แท็บผ่าน ?tab=bank|catalog|reconcile|rules
// ไม่ระบุแท็บ: ฝ่ายการเงินเริ่มที่ "ไฟล์กระทบยอด" (งานประจำวัน) บทบาทอื่นเริ่มที่ "การเชื่อมต่อธนาคาร"
// สิทธิ์: เมนู `epayment` + กฎระดับแท็บตามกลุ่มงานใน stores/epayment.js `perms` (BR-EP-02)
import { computed, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import AdminLayout from "@/layouts/AdminLayout.vue";
import PageHeader from "@/components/PageHeader.vue";
import AppDataTable from "@/components/AppDataTable.vue";
import AppDialog from "@/components/AppDialog.vue";
import EmptyState from "@/components/EmptyState.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import StatusBadge from "@/components/StatusBadge.vue";
import StatusTabs from "@/components/StatusTabs.vue";
import BankTab from "@/components/epayment/BankTab.vue";
import CatalogTab from "@/components/epayment/CatalogTab.vue";
import ReconcileTab from "@/components/epayment/ReconcileTab.vue";
import RulesTab from "@/components/epayment/RulesTab.vue";
import { epaymentText as t } from "@/content/epayment.js";
import { common } from "@/content/common.js";
import { useEpaymentStore } from "@/stores/epayment.js";
import { useSessionStore } from "@/stores/session.js";
import { formatDateTime } from "@/utils/format.js";
import { size } from "@/design/tokens.js";
import { useDisplay } from "vuetify";

const session = useSessionStore();
session.signInAs("prapaporn");
const store = useEpaymentStore();
const route = useRoute();
const router = useRouter();

const TAB_KEYS = ["bank", "catalog", "reconcile", "rules"];
const defaultTab = computed(() => (session.account?.group === "finance" ? "reconcile" : "bank"));
const tab = computed({
  get: () => (TAB_KEYS.includes(route.query.tab) ? route.query.tab : defaultTab.value),
  set: (value) => router.replace({ query: { ...route.query, tab: value } }),
});
// ตัวนับบนแท็บกระทบยอด = รอบที่ต้องดำเนินการ (ไม่ตรง / ไฟล์ไม่มา / ผิดรูปแบบ)
const tabs = computed(() =>
  TAB_KEYS.map((value) => ({ value, label: t.tabs[value], ...(value === "reconcile" ? { count: store.needAction.length } : {}) }))
);
const panels = { bank: BankTab, catalog: CatalogTab, reconcile: ReconcileTab, rules: RulesTab };

const { xs } = useDisplay();
const snack = reactive({ show: false, text: "" });
const notify = (text) => Object.assign(snack, { show: true, text });

// ---------- ประวัติการแก้ไขของแท็บปัจจุบัน ----------
const historyOpen = ref(false);
const history = computed(() => store.history.filter((h) => h.tab === tab.value).map((h, i) => ({ ...h, key: `${h.at}-${i}` })));
const show = (v) => (v === null || v === undefined || v === "" ? t.empty : v);
</script>

<template>
  <AdminLayout :breadcrumb="t.breadcrumb">
    <PageHeader :title="t.title" :description="t.description">
      <template #actions>
        <SecondaryButton icon="fas fa-clock-rotate-left" @click="historyOpen = true">{{ t.actions.history }}</SecondaryButton>
        <SecondaryButton v-if="session.can('payments')" icon="far fa-credit-card" :to="{ name: 'admin-payments' }">{{ t.actions.payments }}</SecondaryButton>
      </template>
    </PageHeader>

    <StatusTabs v-model="tab" :tabs="tabs" show-arrows class="pf-bordered-bottom mb-6" />
    <component :is="panels[tab]" @notify="notify" />

    <AppDialog v-model="historyOpen" :title="t.history.title" :subtitle="t.history.subtitle(t.tabs[tab])" wide>
      <v-card class="pf-bordered">
        <AppDataTable :headers="t.history.headers" :items="history" item-value="key" :paginate="false" :hover="false" class="history-table">
          <template #item.at="{ item }">
            <span class="text-no-wrap">{{ formatDateTime(item.at) }} {{ t.timeSuffix }}</span>
          </template>
          <template #item.by="{ item }">
            <span class="text-no-wrap">{{ item.by }}</span>
          </template>
          <template #item.action="{ item }">
            <StatusBadge :tone="t.history.actions[item.action].tone" dot>{{ t.history.actions[item.action].label }}</StatusBadge>
          </template>
          <template #item.target="{ item }">
            <div class="cell py-3">{{ item.target }}</div>
          </template>
          <template #item.changes="{ item }">
            <div class="cell py-3">
              <div v-for="c in item.changes" :key="c.field">{{ t.history.change(c.field, show(c.before), show(c.after)) }}</div>
              <div v-if="item.reason" class="pf-type-caption text-text-secondary mt-1">{{ t.history.reason(item.reason) }}</div>
              <span v-if="!item.changes.length && !item.reason" class="text-text-tertiary">{{ t.empty }}</span>
            </div>
          </template>
          <template #no-data>
            <EmptyState icon="fas fa-clock-rotate-left" tone="neutral" :title="t.history.noData" />
          </template>
        </AppDataTable>
      </v-card>
      <template #actions>
        <SecondaryButton v-if="session.can('auditLog')" icon="fas fa-list" height="control-md" :to="{ name: 'admin-audit-log' }">
          {{ t.history.auditLink }}
        </SecondaryButton>
        <v-btn color="primary" :height="size['control-md']" @click="historyOpen = false">{{ common.actions.close }}</v-btn>
      </template>
    </AppDialog>

    <!-- กลางล่าง ไม่ใช่ขวาล่างแบบหน้าอื่น: ปุ่มบันทึกของแท็บกติกา / การตั้งค่ารับไฟล์อยู่ขวาล่าง (QA D-2) · จอแคบ (xs) ปุ่มกว้างเกือบเต็มจอจึงย้ายขึ้นบน -->
    <v-snackbar v-model="snack.show" color="bg-bg-inverse" :location="xs ? 'top' : 'bottom'" :timeout="4000">
      <v-icon icon="fas fa-circle-check" color="text-text-on-inverse-accent" size="small" class="me-2" />
      {{ snack.text }}
    </v-snackbar>
  </AdminLayout>
</template>

<style scoped>
.history-table :deep(th),
.history-table :deep(td) {
  padding-inline: var(--pf-space-12) !important;
}
.cell {
  min-width: calc(var(--pf-space-120) + var(--pf-space-80));
  overflow-wrap: anywhere;
}
</style>
