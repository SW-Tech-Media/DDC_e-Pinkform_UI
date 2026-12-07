<script setup>
// Dialog ยืนยันค่าที่กระทบการเงิน (B-26 · BR-EP-05) — แสดงค่าเดิม → ค่าใหม่ และบังคับกรอกเหตุผล ≥ 10 ตัวอักษร
// changes: [{ field, before, after }] (null = ไม่มีค่า) · warnings: [ข้อความเตือน] · emit confirm(reason)
import { ref, watch } from "vue";
import AppDialog from "@/components/AppDialog.vue";
import AlertBox from "@/components/AlertBox.vue";
import FieldLabel from "@/components/FieldLabel.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import { epaymentText } from "@/content/epayment.js";
import { common } from "@/content/common.js";

defineProps({
  title: { type: String, required: true },
  message: { type: String, default: "" },
  changes: { type: Array, default: () => [] },
  warnings: { type: Array, default: () => [] },
  confirmText: { type: String, required: true },
  danger: { type: Boolean, default: false },
});
const open = defineModel({ type: Boolean, default: false });
const emit = defineEmits(["confirm"]);
const t = epaymentText.confirm;
const MIN_REASON = 10;

const reason = ref("");
const formRef = ref(null);
watch(open, (v) => {
  if (!v) return;
  reason.value = "";
  formRef.value?.resetValidation();
});
const rules = [(v) => (v ?? "").trim().length >= MIN_REASON || t.reasonRule];
const show = (v) => (v === null || v === undefined || v === "" ? epaymentText.empty : v);

const submit = async () => {
  const { valid } = await formRef.value.validate();
  if (!valid) return;
  emit("confirm", reason.value.trim());
  open.value = false;
};
</script>

<template>
  <AppDialog v-model="open" :title="title" :subtitle="message">
    <v-form ref="formRef" @submit.prevent="submit">
      <div v-if="warnings.length" class="d-flex flex-column ga-2 mb-4">
        <AlertBox v-for="w in warnings" :key="w" tone="warning">{{ w }}</AlertBox>
      </div>

      <template v-if="changes.length">
        <h3 class="pf-type-label-lg text-text-primary mb-2">{{ t.changesTitle }}</h3>
        <dl class="changes pf-bordered rounded-lg mb-5">
          <div v-for="c in changes" :key="c.field" class="change px-4 py-3">
            <dt class="pf-type-body-sm-strong text-text-primary mb-1">{{ c.field }}</dt>
            <dd class="d-flex flex-wrap align-center ga-2">
              <span class="change__value pa-2 rounded bg-bg-surface-muted">
                <span class="d-block pf-type-caption text-text-tertiary">{{ t.before }}</span>
                <span class="pf-type-body-sm text-text-secondary">{{ show(c.before) }}</span>
              </span>
              <v-icon icon="fas fa-arrow-right" size="x-small" color="icon-default" aria-hidden="true" />
              <span class="change__value pa-2 rounded bg-accent-teal-subtle">
                <span class="d-block pf-type-caption text-text-brand">{{ t.after }}</span>
                <span class="pf-type-body-sm-strong text-text-primary">{{ show(c.after) }}</span>
              </span>
            </dd>
          </div>
        </dl>
      </template>

      <FieldLabel :label="t.reason" required for="ep-confirm-reason" />
      <v-textarea
        id="ep-confirm-reason"
        v-model="reason"
        :placeholder="t.reasonPlaceholder"
        :rules="rules"
        :hint="t.reasonRule"
        persistent-hint
        rows="3"
        auto-grow
        counter
      />
      <p class="pf-type-caption text-text-tertiary mt-2">
        <v-icon icon="fas fa-clock-rotate-left" size="x-small" class="me-1" aria-hidden="true" />{{ t.auditNote }}
      </p>
    </v-form>
    <template #actions>
      <SecondaryButton @click="open = false">{{ common.actions.cancel }}</SecondaryButton>
      <v-btn :color="danger ? 'error' : 'primary'" prepend-icon="fas fa-check" @click="submit">{{ confirmText }}</v-btn>
    </template>
  </AppDialog>
</template>

<style scoped>
.change + .change {
  border-top: var(--pf-stroke-default) solid rgb(var(--v-theme-border-default));
}
.change__value {
  flex: 1 1 var(--pf-space-120);
  min-width: 0;
  overflow-wrap: anywhere;
}
</style>
