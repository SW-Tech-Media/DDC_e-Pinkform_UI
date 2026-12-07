<script setup>
// Dialog รายละเอียดไฟล์กระทบยอดรายรายการ (B-26 แท็บ 3 · spec 2.3.3)
// จัดการรายการไม่ตรง / ยืนยันกระทบยอด / ดาวน์โหลดไฟล์ต้นฉบับ ต้องมีสิทธิ์ "อนุมัติ" (BR-EP-02, BR-EP-10)
// ยืนยันได้เมื่อทุกรายการ "ตรง" หรือ "แก้ไขแล้ว" · ยืนยันแล้วอ่านอย่างเดียว · เปิดรอบใหม่เฉพาะ Super Admin (BR-EP-04)
// emit notify(text) · emit upload({ bankCode, date }) เมื่อขออัปโหลดไฟล์ของรอบนี้
import { computed, reactive, ref, watch } from "vue";
import AppDialog from "@/components/AppDialog.vue";
import AppDataTable from "@/components/AppDataTable.vue";
import AlertBox from "@/components/AlertBox.vue";
import ConfirmDialog from "@/components/ConfirmDialog.vue";
import EmptyState from "@/components/EmptyState.vue";
import KeyValueList from "@/components/KeyValueList.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import StatusBadge from "@/components/StatusBadge.vue";
import StatusTabs from "@/components/StatusTabs.vue";
import TableIconButton from "@/components/TableIconButton.vue";
import ChangeConfirmDialog from "@/components/epayment/ChangeConfirmDialog.vue";
import ReconItemDialog from "@/components/epayment/ReconItemDialog.vue";
import { buildRoundFile, downloadReconFile } from "@/components/epayment/recon-utils.js";
import { epaymentText } from "@/content/epayment.js";
import { common } from "@/content/common.js";
import { paymentStatuses } from "@/mocks/payments.js";
import { bankName, diffOf, openIssuesOf, useEpaymentStore } from "@/stores/epayment.js";
import { useSessionStore } from "@/stores/session.js";
import { formatDate, formatDateTime, formatMoney, formatNumber } from "@/utils/format.js";
import { useDisplay } from "vuetify";

const props = defineProps({
  fileId: { type: String, default: null },
});
const open = defineModel({ type: Boolean, default: false });
const emit = defineEmits(["notify", "upload"]);
const store = useEpaymentStore();
const session = useSessionStore();
const r = epaymentText.reconcile;
const t = r.detail;
const { smAndUp } = useDisplay();

const file = computed(() => (props.fileId ? store.fileById(props.fileId) : null));
const perms = computed(() => store.perms);
const sftp = computed(() => store.sftp.find((s) => s.bankCode === file.value?.bankCode));
const dateText = computed(() => (file.value ? formatDate(file.value.date) : ""));
const bankText = computed(() => (file.value ? bankName(file.value.bankCode) : ""));
const hasFile = computed(() => !!file.value?.source);
const comparable = computed(() => ["matched", "mismatched", "confirmed"].includes(file.value?.status));
const locked = computed(() => file.value?.status === "confirmed");
const openIssues = computed(() => (file.value ? openIssuesOf(file.value).length : 0));
const canConfirm = computed(() => perms.value.confirm && ["matched", "mismatched"].includes(file.value?.status));

const money = (v) => (v === null || v === undefined ? epaymentText.empty : formatMoney(v));
const signed = (v) => (v === null ? epaymentText.empty : `${v > 0 ? "+" : ""}${formatMoney(v)}`);
const timeOf = (iso) => `${formatDateTime(iso)} ${epaymentText.timeSuffix}`;
const info = computed(() => {
  const f = file.value;
  if (!f || !hasFile.value) return [];
  const rows = [
    { key: "fileName", label: t.fields.fileName, value: f.versions > 1 ? `${f.fileName} · ${t.versions(f.versions)}` : f.fileName },
    { key: "source", label: t.fields.source, value: r.sources[f.source] },
    { key: "receivedAt", label: t.fields.receivedAt, value: timeOf(f.receivedAt) },
    { key: "size", label: t.fields.size, value: t.bytes(f.sizeBytes) },
    { key: "checksum", label: t.fields.checksum, value: f.checksum },
  ];
  if (f.uploadedBy) rows.push({ key: "uploadedBy", label: t.fields.uploadedBy, value: f.uploadedBy }, { key: "reason", label: t.fields.reason, value: f.reason });
  if (comparable.value) {
    rows.push(
      { key: "count", label: t.fields.count, value: r.pair(formatNumber(f.fileCount), formatNumber(f.systemCount)) },
      { key: "amount", label: t.fields.amount, value: r.pair(money(f.fileAmount), money(f.systemAmount)) },
      { key: "diff", label: t.fields.diff, value: signed(diffOf(f)) }
    );
  }
  return rows;
});
const invalidText = computed(() => {
  const reason = file.value?.invalidReason;
  if (!reason) return "";
  if (reason.type === "count") return t.notice.invalidCount(reason.header, reason.detail);
  const key = { total: "invalidTotal", trailer: "invalidTrailer", amount: "invalidAmount", date: "invalidDate", biller: "invalidBiller" }[reason.type];
  return t.notice[key ?? "invalidStructure"];
});

// ---------- แท็บย่อย ----------
const groups = {
  all: () => true,
  matched: (i) => i.result === "matched",
  mismatch: (i) => i.result === "amountMismatch",
  notFound: (i) => i.result === "notInSystem" || i.result === "notInFile",
};
const group = ref("all");
watch(open, (v) => v && (group.value = "all"));
const tabs = computed(() => Object.keys(groups).map((value) => ({ value, label: t.tabs[value], count: (file.value?.items ?? []).filter(groups[value]).length })));
const items = computed(() => (file.value?.items ?? []).filter(groups[group.value]));
const rowClass = (i) => (i.result !== "matched" && i.handling !== "resolved" ? "pf-row-highlight" : "");
const canOpenPayment = computed(() => session.can("payments"));
const paymentLink = (i) => ({ name: "admin-payments", query: { reference: i.payId, detail: i.payId } });
const headers = computed(() => (perms.value.handle && !locked.value ? t.headers : t.headers.filter((h) => h.key !== "actions")));

// ---------- จัดการรายการ ----------
const manager = reactive({ open: false, item: null });
const manage = (item) => Object.assign(manager, { open: true, item });
const saveItem = (data) => {
  if (!store.handleItem(file.value.id, manager.item.id, data)) return;
  emit("notify", r.item.saved(manager.item.payId ?? manager.item.ref1));
};

// ---------- ยืนยัน / เปิดรอบใหม่ / ดาวน์โหลด ----------
const confirmOpen = ref(false);
const confirm = () => {
  if (store.confirmFile(file.value.id)) emit("notify", t.confirmed(dateText.value, bankText.value));
};
const reopenOpen = ref(false);
const reopen = (reason) => {
  store.reopenFile(file.value.id, reason);
  emit("notify", t.reopened(dateText.value, bankText.value));
};
// ไฟล์ต้นฉบับของรอบ: ชื่อไฟล์ตามรอบ (เช่น 006_20261026.csv) · Biller ID ของธนาคาร (Production) อยู่ใน Header ของไฟล์
const billerId = computed(() => store.connections.find((c) => c.bankCode === file.value?.bankCode && c.env === "production")?.billerId ?? "");
const download = () => {
  downloadReconFile(file.value.fileName, buildRoundFile(file.value, billerId.value));
  store.logDownload(file.value);
  emit("notify", t.downloaded(file.value.fileName));
};
const requestUpload = () => {
  emit("upload", { bankCode: file.value.bankCode, date: file.value.date });
  open.value = false;
};
</script>

<template>
  <AppDialog v-model="open" :title="t.title" :subtitle="file ? t.subtitle(dateText, bankText) : ''" class="recon-file" wide>
    <template v-if="file">
      <div class="d-flex flex-wrap align-center ga-2 mb-4">
        <StatusBadge :tone="r.fileStatuses[file.status].tone">
          <v-icon :icon="r.fileStatusIcons[file.status]" size="x-small" start />{{ r.fileStatuses[file.status].label }}
        </StatusBadge>
        <span class="pf-type-body-sm text-text-secondary">{{ file.fileName }}</span>
      </div>

      <AlertBox v-if="file.status === 'waiting'" tone="neutral" icon="far fa-clock" class="mb-4">{{ t.notice.waiting(sftp.pickupTime) }}</AlertBox>
      <AlertBox v-else-if="file.status === 'missing'" tone="warning" :title="t.notice.missingTitle" class="mb-4">
        {{ t.notice.missing(file.attempts, sftp.retryUntil) }}
      </AlertBox>
      <AlertBox v-else-if="file.status === 'invalid'" tone="danger" :title="t.notice.invalidTitle" class="mb-4">{{ invalidText }}</AlertBox>
      <AlertBox v-else-if="locked" tone="success" icon="fas fa-lock" :title="t.notice.confirmedTitle" class="mb-4">
        {{ t.notice.confirmed(file.confirmedBy, formatDateTime(file.confirmedAt)) }}
      </AlertBox>
      <div v-if="perms.upload && ['missing', 'invalid'].includes(file.status)" class="mb-4">
        <v-btn color="primary" prepend-icon="fas fa-file-arrow-up" @click="requestUpload">{{ t.upload }}</v-btn>
      </div>

      <div v-if="info.length" class="pa-4 rounded-lg bg-bg-surface-muted mb-5">
        <KeyValueList :items="info" :columns="smAndUp ? 2 : 1">
          <template #value="{ item }">
            <span class="break" :class="{ 'text-status-danger-fg': item.key === 'diff' && diffOf(file) }">{{ item.value }}</span>
          </template>
        </KeyValueList>
      </div>

      <template v-if="comparable">
        <StatusTabs v-model="group" :tabs="tabs" class="pf-bordered-bottom mb-0" />
        <v-card class="pf-bordered mt-4">
          <AppDataTable :headers="headers" :items="items" :paginate="false" :hover="false" :row-class="rowClass" class="ep-table">
            <template #item.ref1="{ item }">
              <div class="py-3">
                <div class="pf-type-body-sm-strong">{{ item.ref1 }}</div>
                <div class="pf-type-caption text-text-tertiary">{{ item.ref2 }}</div>
              </div>
            </template>
            <template #item.requestNo="{ item }">
              <router-link
                v-if="item.payId && canOpenPayment"
                :to="paymentLink(item)"
                class="pf-type-body-sm-strong text-text-link"
                :aria-label="t.openPayment(item.payId)"
              >
                {{ item.requestNo }}
              </router-link>
              <span v-else>{{ item.requestNo || epaymentText.empty }}</span>
              <div v-if="item.payId" class="pf-type-caption text-text-tertiary">{{ item.payId }}</div>
            </template>
            <template #item.bankRef="{ item }">{{ item.bankRef || epaymentText.empty }}</template>
            <template #item.systemAmount="{ item }">
              <div class="pf-type-body-sm-strong">{{ money(item.systemAmount) }}</div>
              <div v-if="item.systemAmount === null && item.systemStatus" class="pf-type-caption text-text-tertiary">
                {{ t.systemStatus(paymentStatuses[item.systemStatus].label) }}
              </div>
            </template>
            <template #item.bankAmount="{ item }">
              <span class="pf-type-body-sm-strong">{{ money(item.bankAmount) }}</span>
            </template>
            <template #item.result="{ item }">
              <StatusBadge :tone="r.itemResults[item.result].tone" dot>{{ r.itemResults[item.result].label }}</StatusBadge>
            </template>
            <template #item.handling="{ item }">
              <div v-if="item.handling" class="handling py-3">
                <StatusBadge :tone="r.handling[item.handling].tone" wrap>{{ r.handling[item.handling].label }}</StatusBadge>
                <div v-if="item.resolution" class="pf-type-caption text-text-secondary mt-1">{{ r.resolutions[item.resolution] }}</div>
                <div v-if="item.note" class="pf-type-caption text-text-secondary mt-1">{{ item.note }}</div>
                <div v-if="item.handledBy" class="pf-type-caption text-text-tertiary mt-1">{{ t.handledBy(item.handledBy, timeOf(item.handledAt)) }}</div>
              </div>
              <span v-else class="text-text-tertiary">{{ epaymentText.empty }}</span>
            </template>
            <template #item.actions="{ item }">
              <TableIconButton
                v-if="item.result !== 'matched'"
                icon="far fa-pen-to-square"
                :label="t.manageAria(item.payId ?? item.ref1)"
                @click="manage(item)"
              />
            </template>
            <template #no-data>
              <EmptyState v-if="file.items.length" icon="fas fa-magnifying-glass" tone="neutral" :title="t.noItems" />
              <EmptyState v-else icon="far fa-file-lines" tone="neutral" :title="t.notice.zero" />
            </template>
          </AppDataTable>
        </v-card>
        <p
          v-if="canConfirm"
          class="pf-type-body-sm mt-4"
          :class="openIssues ? 'text-status-danger-fg' : 'text-status-success-fg'"
          aria-live="polite"
        >
          <v-icon :icon="openIssues ? 'fas fa-circle-exclamation' : 'fas fa-circle-check'" size="x-small" class="me-1" />
          {{ openIssues ? t.confirmBlocked(openIssues) : t.confirmReady }}
        </p>
      </template>
    </template>

    <template #actions>
      <SecondaryButton v-if="perms.download && hasFile" icon="fas fa-download" @click="download">{{ t.download }}</SecondaryButton>
      <SecondaryButton v-if="perms.reopen && locked" icon="fas fa-lock-open" @click="reopenOpen = true">{{ t.reopen }}</SecondaryButton>
      <SecondaryButton @click="open = false">{{ common.actions.close }}</SecondaryButton>
      <v-btn
        v-if="canConfirm"
        color="primary"
        prepend-icon="fas fa-check-double"
        :disabled="openIssues > 0"
        @click="confirmOpen = true"
      >
        {{ t.confirm }}
      </v-btn>
    </template>
  </AppDialog>

  <ReconItemDialog v-model="manager.open" :item="manager.item" @save="saveItem" />
  <ConfirmDialog
    v-model="confirmOpen"
    :title="t.confirmDialog.title"
    :message="file ? t.confirmDialog.message(dateText, bankText) : ''"
    :confirm-text="t.confirmDialog.confirm"
    icon="fas fa-check-double"
    tone="teal"
    :danger="false"
    @confirm="confirm"
  />
  <ChangeConfirmDialog
    v-model="reopenOpen"
    :title="t.reopenDialog.title"
    :message="file ? t.reopenDialog.message(dateText, bankText) : ''"
    :confirm-text="t.reopenDialog.confirm"
    danger
    @confirm="reopen"
  />
</template>

<!-- ไม่ scoped: เนื้อหา dialog ถูก teleport ออกนอก component จึงอ้างด้วย class ของ dialog นี้โดยตรง -->
<style>
/* ตารางรายรายการมี 9 คอลัมน์ — กว้างกว่า dialog wide มาตรฐาน */
.v-overlay.recon-file.app-dialog--wide .v-overlay__content {
  width: min(calc(var(--pf-size-dialog-md) * 1.8), calc(100% - 2 * var(--pf-space-16)));
}
</style>

<style scoped>
.ep-table :deep(td) {
  white-space: nowrap;
}
.ep-table :deep(th),
.ep-table :deep(td) {
  padding-inline: var(--pf-space-12) !important;
}
.handling {
  white-space: normal;
  min-width: calc(var(--pf-space-120) + var(--pf-space-80));
  max-width: calc(var(--pf-space-120) * 2 + var(--pf-space-40));
}
.break {
  overflow-wrap: anywhere;
}
</style>
