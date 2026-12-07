<script setup>
// Dialog ทดสอบการเชื่อมต่อของ B-26 (ธนาคาร / SFTP) — ไล่ทีละขั้นแบบเดียวกับ B-23 แล้วแสดงผล เวลา และข้อความ error (จำลอง)
// steps: [ป้ายขั้นตอน] · outcome: { result: "success" | "fail", ms?, message } — ล้มเหลวที่ขั้นสุดท้าย
// emit result(outcome) เมื่อทดสอบจบแต่ละรอบ (ผู้เรียกบันทึกผลและ Audit Log)
import { computed, onBeforeUnmount, ref, watch } from "vue";
import AppDialog from "@/components/AppDialog.vue";
import AlertBox from "@/components/AlertBox.vue";
import StatusBadge from "@/components/StatusBadge.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import { epaymentText } from "@/content/epayment.js";
import { common } from "@/content/common.js";
import { size, space } from "@/design/tokens.js";

const props = defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: "" },
  steps: { type: Array, required: true },
  outcome: { type: Object, default: null },
  successText: { type: String, default: "" },
  failText: { type: String, default: "" },
});
const open = defineModel({ type: Boolean, default: false });
const emit = defineEmits(["result"]);
const t = epaymentText.test;

const done = ref(0);
let timer = null;
const failIndex = computed(() => (props.outcome?.result === "fail" ? props.steps.length - 1 : -1));
const finished = computed(() => done.value >= props.steps.length);
const passed = computed(() => finished.value && failIndex.value < 0);

const stepState = (i) => {
  if (i < done.value) return i === failIndex.value ? "fail" : "pass";
  if (i === done.value && !finished.value) return "running";
  return "wait";
};
const stepTone = { pass: "success", fail: "danger", running: "info", wait: "neutral" };
const stepIcon = { pass: "fas fa-circle-check", fail: "fas fa-circle-xmark", wait: "far fa-circle" };
const stepColor = { pass: "status-success-fg", fail: "status-danger-fg", wait: "icon-muted" };

const run = () => {
  clearInterval(timer);
  done.value = 0;
  timer = setInterval(() => {
    done.value += 1;
    if (finished.value) {
      clearInterval(timer);
      emit("result", { ...props.outcome });
    }
  }, 450);
};
watch(open, (v) => (v ? run() : clearInterval(timer)));
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <AppDialog v-model="open" :title="title" :subtitle="subtitle">
    <ol class="steps mb-4">
      <li v-for="(s, i) in steps" :key="s" class="d-flex align-center ga-3 py-3 pf-bordered-bottom">
        <v-progress-circular v-if="stepState(i) === 'running'" indeterminate color="primary" :size="size['icon-md']" :width="space[1]" />
        <v-icon v-else :icon="stepIcon[stepState(i)]" :color="stepColor[stepState(i)]" size="small" />
        <span class="pf-type-body-sm text-text-primary flex-grow-1">{{ s }}</span>
        <StatusBadge :tone="stepTone[stepState(i)]" dot>{{ t.step[stepState(i)] }}</StatusBadge>
      </li>
    </ol>
    <div aria-live="polite">
      <AlertBox v-if="!finished" tone="neutral">{{ t.running }}</AlertBox>
      <AlertBox v-else-if="passed" tone="success" :title="t.success">{{ successText }}</AlertBox>
      <AlertBox v-else tone="danger" :title="t.fail">{{ failText }}</AlertBox>
    </div>
    <template #actions>
      <SecondaryButton icon="fas fa-arrows-rotate" height="control-md" :disabled="!finished" @click="run">{{ t.retest }}</SecondaryButton>
      <v-btn color="primary" :height="size['control-md']" @click="open = false">{{ common.actions.close }}</v-btn>
    </template>
  </AppDialog>
</template>

<style scoped>
.steps {
  list-style: none;
}
</style>
