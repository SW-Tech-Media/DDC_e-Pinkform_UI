<script setup>
// แถบแจ้งผลอนุมัติ + ยกเลิกการอนุมัติภายใน 15 นาที (TOR 4.4.2 (3)) — ต้องกรอกเหตุผลก่อนยกเลิก
// canUndo = มีสิทธิ์อนุมัติในเมนูคำขอ (session.can("requests", "approve")) — ไม่มีสิทธิ์จะเห็นเวลาที่เหลือแต่ไม่มีปุ่มยกเลิก
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import AlertBox from "@/components/AlertBox.vue";
import FieldLabel from "@/components/FieldLabel.vue";
import IconTile from "@/components/IconTile.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import { reviewText } from "@/content/review.js";
import { formatDateTime } from "@/utils/format.js";
import { size } from "@/design/tokens.js";
import { nowMs } from "@/utils/clock.js";
import { useFocusReturn } from "@/utils/focus-return.js";
import { submitOnEnter } from "@/utils/submit-on-enter.js";

const props = defineProps({
  decision: { type: Object, required: true }, // { at, by, paymentId? }
  deadline: { type: Number, required: true }, // ms
  canUndo: { type: Boolean, default: true },
});
const emit = defineEmits(["undo"]);
const t = reviewText.decided;
const d = reviewText.undoDialog;

// เวลาของ Prototype (utils/clock.js) — กำหนดเวลายกเลิกคำนวณจากเวลาอนุมัติที่บันทึกด้วยนาฬิกาเดียวกัน
const now = ref(nowMs());
let timer;
onMounted(() => (timer = setInterval(() => (now.value = nowMs()), 1000)));
onBeforeUnmount(() => clearInterval(timer));

const left = computed(() => Math.max(0, props.deadline - now.value));
const pad = (n) => String(n).padStart(2, "0");
const countdown = computed(() => {
  const s = Math.ceil(left.value / 1000);
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
});

const dialog = ref(false);
// ปิดแล้ว focus กลับปุ่ม "ยกเลิกการอนุมัติ" (ยกเลิกสำเร็จแล้วแถบนี้หายไป → กล่องที่ใกล้ที่สุด) · ช่องเหตุผลเป็น textarea: Enter ขึ้นบรรทัดใหม่
useFocusReturn(dialog);
const reason = ref("");
const form = ref(null);
const rules = [(v) => !!v?.trim() || d.required];
const openDialog = () => {
  reason.value = "";
  dialog.value = true;
};
const submit = async () => {
  const { valid } = await form.value.validate();
  if (!valid || left.value <= 0) return;
  emit("undo", reason.value.trim());
  dialog.value = false;
};
</script>

<template>
  <AlertBox tone="success" :title="t.approved(formatDateTime(decision.at), decision.by)" class="mb-6">
    {{ t.approvedNote(decision.paymentId, decision.method) }}
    <template #aside>
      <div v-if="left > 0" class="d-flex flex-wrap align-center justify-end ga-3">
        <div class="text-end">
          <div class="pf-type-caption text-text-secondary">{{ t.undoLeft }}</div>
          <div class="pf-type-h4 text-status-danger-fg" role="timer">{{ countdown }}</div>
        </div>
        <v-btn v-if="canUndo" variant="outlined" color="error" prepend-icon="fas fa-rotate-left" @click="openDialog">{{ t.undo }}</v-btn>
        <span v-else class="pf-type-caption text-text-tertiary">{{ t.undoNoPermission }}</span>
      </div>
      <span v-else class="pf-type-caption text-text-tertiary">{{ t.undoExpired }}</span>
    </template>
  </AlertBox>

  <v-dialog v-model="dialog" :max-width="size['dialog-md']">
    <v-card class="pf-elevation-modal pa-6" @keydown="submitOnEnter">
      <div class="d-flex align-start ga-4 mb-5">
        <IconTile icon="fas fa-rotate-left" tone="red" />
        <div>
          <h2 class="pf-type-h3 text-text-primary">{{ d.title }}</h2>
          <p class="pf-type-body-sm text-text-secondary mt-1">{{ d.description }}</p>
        </div>
      </div>
      <AlertBox tone="warning" icon="far fa-clock" class="mb-5">
        {{ t.undoTitle }} · {{ t.undoLeft }} {{ countdown }}
      </AlertBox>
      <v-form ref="form" @submit.prevent="submit">
        <FieldLabel :label="d.reason" required for="undo-reason" />
        <v-textarea id="undo-reason" v-model="reason" :rules="rules" :placeholder="d.reasonPlaceholder" rows="3" auto-grow />
        <div class="d-flex justify-end ga-3 mt-2">
          <SecondaryButton @click="dialog = false">{{ d.cancel }}</SecondaryButton>
          <v-btn type="submit" color="error" :disabled="left <= 0">{{ d.confirm }}</v-btn>
        </div>
      </v-form>
    </v-card>
  </v-dialog>
</template>
