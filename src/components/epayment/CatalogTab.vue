<script setup>
// B-26 แท็บ 2 · เลขแคตตาล็อก 3 ประเภท (ใบรับรองส่วนกลาง / ส่วนภูมิภาค / ค่าป่วยการ) — ความต้องการของผู้ใช้ ไม่มีใน TOR (รอ Q-24, Q-25)
// แก้ไขได้เฉพาะฝ่ายการเงินและ Super Admin (BR-EP-02) · ทุกการบันทึกผ่าน Dialog ยืนยันค่าเดิม → ค่าใหม่ + เหตุผล (BR-EP-05)
import { computed, reactive, ref } from "vue";
import AppDataTable from "@/components/AppDataTable.vue";
import AlertBox from "@/components/AlertBox.vue";
import ConfirmDialog from "@/components/ConfirmDialog.vue";
import EmptyState from "@/components/EmptyState.vue";
import SegmentedControl from "@/components/SegmentedControl.vue";
import StatusBadge from "@/components/StatusBadge.vue";
import TableIconButton from "@/components/TableIconButton.vue";
import CatalogFormDialog from "@/components/epayment/CatalogFormDialog.vue";
import ChangeConfirmDialog from "@/components/epayment/ChangeConfirmDialog.vue";
import { epaymentText } from "@/content/epayment.js";
import { catalogStatusOf, catalogTypes } from "@/mocks/epayment.js";
import { useEpaymentStore } from "@/stores/epayment.js";
import { formatDate, formatMoney } from "@/utils/format.js";
import { size } from "@/design/tokens.js";

const emit = defineEmits(["notify"]);
const store = useEpaymentStore();
const t = epaymentText.catalog;
const perms = computed(() => store.perms);

const type = ref("all");
const typeOptions = [{ value: "all", label: t.all }, ...catalogTypes.map((value) => ({ value, label: t.types[value] }))];
// เรียง: ประเภท → วันที่มีผลใหม่ก่อน
const rows = computed(() =>
  store.catalogs
    .filter((c) => type.value === "all" || c.type === type.value)
    .map((c) => ({ ...c, status: catalogStatusOf(c) }))
    .sort((a, b) => catalogTypes.indexOf(a.type) - catalogTypes.indexOf(b.type) || b.from.localeCompare(a.from))
);
// ประเภทที่ไม่มีรายการ "ใช้งาน" (BR-EP-07)
const typesWithoutActive = computed(() => catalogTypes.filter((k) => !store.catalogs.some((c) => c.type === k && catalogStatusOf(c) === "active")));
const periodOf = (c) => t.period(formatDate(c.from), c.to ? formatDate(c.to) : t.noEnd);

// ---------- ฟอร์ม ----------
const form = reactive({ open: false, mode: "create", catalog: null });
const openForm = (mode, catalog = null) => Object.assign(form, { open: true, mode, catalog });
const openRow = (c) => openForm(perms.value.editCatalog ? "edit" : "view", store.catalogs.find((x) => x.id === c.id));
// "สร้างอัตราใหม่" จากรายการที่ถูกใช้แล้ว — ปิด Dialog แก้ไขแล้วเปิดใหม่ในโหมด newRate
const startNewRate = (catalog) => {
  form.open = false;
  setTimeout(() => openForm("newRate", catalog), 0);
};

const describe = (d) => ({
  [t.fields.type]: t.types[d.type],
  [t.fields.code]: d.code,
  [t.fields.nameTh]: d.nameTh,
  [t.fields.nameEn]: d.nameEn,
  [t.fields.issuer]: d.issuer || (d.type === "sickFee" ? t.form.issuerAny : ""),
  [t.fields.rate]: formatMoney(d.rate),
  [t.fields.unit]: t.units[d.unit],
  [t.fields.from]: formatDate(d.from),
  [t.fields.to]: d.to ? formatDate(d.to) : t.noEnd,
  [t.fields.accountNo]: d.accountNo,
  [t.fields.reference]: d.reference,
  [t.fields.enabled]: t.enabledValue[d.enabled],
});
const confirm = reactive({ open: false, payload: null, title: "", message: "", changes: [], warnings: [] });
const review = (payload) => {
  const { mode, data, autoClose } = payload;
  const base = form.catalog;
  const after = describe(data);
  const before = mode === "create" ? {} : describe(base);
  const changes = Object.keys(after)
    .filter((field) => (mode === "create" ? after[field] !== "" : before[field] !== after[field]))
    .map((field) => ({ field, before: before[field] ?? null, after: after[field] }));
  autoClose.forEach((x) => changes.push({ field: t.fields.autoClose(x.code), before: x.prevTo ? formatDate(x.prevTo) : t.noEnd, after: formatDate(x.to) }));
  if (!changes.length) {
    form.open = false;
    emit("notify", epaymentText.noChanges);
    return;
  }
  Object.assign(confirm, {
    open: true,
    payload: { ...payload, changes },
    title: { create: t.confirm.titleCreate, edit: t.confirm.titleEdit, newRate: t.confirm.titleNewRate }[mode],
    message:
      mode === "newRate"
        ? t.confirm.newRateMessage(formatMoney(base.rate), formatMoney(data.rate), formatDate(data.from))
        : t.confirm.message(data.code, data.nameTh),
    changes,
    warnings: autoClose.map((x) => t.confirm.autoClose(x.code, formatDate(x.to))),
  });
};
const save = (reason) => {
  store.saveCatalog({ ...confirm.payload, reason });
  form.open = false;
  emit("notify", t.saved(confirm.payload.data.code));
};

// ---------- ลบ (เฉพาะรายการที่ยังไม่เคยถูกใช้) ----------
const remover = reactive({ open: false, catalog: null });
const askRemove = (c) => Object.assign(remover, { open: true, catalog: c });
const remove = () => {
  if (store.deleteCatalog(remover.catalog.id)) emit("notify", t.deleted(remover.catalog.code));
};
</script>

<template>
  <div>
    <AlertBox v-if="!perms.editCatalog" tone="info" icon="fas fa-lock" class="mb-4">{{ t.readOnly }}</AlertBox>
    <AlertBox v-for="k in typesWithoutActive" :key="k" tone="danger" :title="t.noActiveTitle(t.types[k])" class="mb-4" role="alert">
      {{ t.noActiveBody }}
    </AlertBox>

    <v-card class="pf-bordered">
      <div class="d-flex flex-wrap align-center ga-3 pa-5">
        <div class="filter">
          <SegmentedControl v-model="type" :options="typeOptions" :label="t.filterLabel" />
        </div>
        <span class="pf-type-body-sm-strong text-text-secondary flex-grow-1" aria-live="polite">{{ t.resultCount(rows.length) }}</span>
        <v-btn v-if="perms.createCatalog" color="primary" prepend-icon="fas fa-plus" :height="size['control-lg']" @click="openForm('create')">
          {{ t.add }}
        </v-btn>
      </div>
      <p class="pf-type-caption text-text-tertiary px-5 pb-4">{{ t.intro }}</p>

      <AppDataTable :headers="t.headers" :items="rows" :paginate="false" class="ep-table" @click:row="openRow">
        <template #item.type="{ item }">
          <StatusBadge :tone="t.typeTones[item.type]">{{ t.types[item.type] }}</StatusBadge>
        </template>
        <template #item.code="{ item }">
          <div class="py-3">
            <div class="pf-type-body-sm-strong">{{ item.code }}</div>
            <div v-if="item.used" class="pf-type-caption text-text-tertiary">
              <v-icon icon="fas fa-lock" size="x-small" class="me-1" />{{ t.usedBadge }}
            </div>
          </div>
        </template>
        <template #item.nameTh="{ item }">
          <div class="name py-3">
            <div>{{ item.nameTh }}</div>
            <div v-if="item.issuer" class="pf-type-caption text-text-tertiary">{{ item.issuer }}</div>
          </div>
        </template>
        <template #item.rate="{ item }">
          <div class="pf-type-body-sm-strong">{{ formatMoney(item.rate) }}</div>
          <div class="pf-type-caption text-text-tertiary">{{ t.units[item.unit] }}</div>
        </template>
        <template #item.period="{ item }">{{ periodOf(item) }}</template>
        <template #item.status="{ item }">
          <StatusBadge :tone="t.statuses[item.status].tone" dot>{{ t.statuses[item.status].label }}</StatusBadge>
        </template>
        <template #item.actions="{ item }">
          <div class="d-flex justify-center ga-2">
            <TableIconButton
              :icon="perms.editCatalog ? 'far fa-pen-to-square' : 'far fa-eye'"
              :label="t.rowAria(perms.editCatalog ? t.edit : t.view, item.code)"
              @click="openRow(item)"
            />
            <TableIconButton
              v-if="perms.deleteCatalog && !item.used"
              icon="far fa-trash-can"
              tone="status-danger-fg"
              :label="t.rowAria(t.delete, item.code)"
              @click="askRemove(item)"
            />
          </div>
        </template>
        <template #no-data>
          <EmptyState icon="fas fa-magnifying-glass" tone="neutral" :title="t.noData" />
        </template>
      </AppDataTable>
    </v-card>

    <CatalogFormDialog
      v-model="form.open"
      :mode="form.mode"
      :catalog="form.catalog"
      :preset-type="type === 'all' ? 'central' : type"
      :can-new-rate="perms.createCatalog"
      @save="review"
      @new-rate="startNewRate"
    />
    <ChangeConfirmDialog
      v-model="confirm.open"
      :title="confirm.title"
      :message="confirm.message"
      :changes="confirm.changes"
      :warnings="confirm.warnings"
      :confirm-text="t.confirm.confirmText"
      @confirm="save"
    />
    <ConfirmDialog
      v-model="remover.open"
      :title="t.deleteDialog.title"
      :message="remover.catalog ? t.deleteDialog.message(remover.catalog.code, remover.catalog.nameTh) : ''"
      :confirm-text="t.deleteDialog.confirm"
      @confirm="remove"
    />
  </div>
</template>

<style scoped>
.filter {
  max-width: 100%;
  overflow-x: auto;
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
.name {
  white-space: normal;
  min-width: calc(var(--pf-space-120) * 2);
  max-width: calc(var(--pf-space-120) * 3);
}
</style>
