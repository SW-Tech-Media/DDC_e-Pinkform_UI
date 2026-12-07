<script setup>
// ช่องค่าลับแบบ write-only (B-26 · BR-EP-09) — ไม่มีค่าเดิมส่งมาที่หน้าจอ แสดง "••••••••" กับวันที่ตั้งค่า ไม่มีปุ่มดูค่า
// v-model = ค่าใหม่ที่จะแทนที่ ("" = ไม่แตะ ค่าเดิมคงอยู่) · setAt = วันที่ตั้งค่าล่าสุด (null = ยังไม่เคยตั้ง)
import { computed, ref, watch } from "vue";
import { epaymentText } from "@/content/epayment.js";
import { formatDate } from "@/utils/format.js";
import { size } from "@/design/tokens.js";

const props = defineProps({
  id: { type: String, required: true },
  setAt: { type: String, default: null },
  readonly: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  requiredMessage: { type: String, default: "" },
});
const model = defineModel({ type: String, default: "" });
const t = epaymentText.secret;

const replacing = ref(false);
// ยังไม่เคยตั้งค่า = กรอกได้ทันที
const editing = computed(() => !props.readonly && (replacing.value || !props.setAt));
watch(
  () => props.setAt,
  () => (replacing.value = false)
);
const cancel = () => {
  replacing.value = false;
  model.value = "";
};
const rules = computed(() => (props.required && !props.setAt ? [(v) => !!v || props.requiredMessage] : []));
</script>

<template>
  <div>
    <v-text-field
      v-if="editing"
      :id="id"
      v-model="model"
      type="password"
      autocomplete="new-password"
      :placeholder="t.placeholder"
      :rules="rules"
      :hint="setAt ? t.replaceHint : ''"
      persistent-hint
      hide-details="auto"
    />
    <v-text-field
      v-else
      :id="id"
      :model-value="setAt ? epaymentText.mask : t.notSet"
      readonly
      :hint="setAt ? t.setAt(formatDate(setAt)) : ''"
      persistent-hint
      hide-details="auto"
      prepend-inner-icon="fas fa-lock"
    />
    <v-btn v-if="!readonly && setAt" variant="text" color="primary" :height="size['control-sm']" class="mt-1 px-2" @click="replacing ? cancel() : (replacing = true)">
      {{ replacing ? t.cancelReplace : t.replace }}
    </v-btn>
  </div>
</template>
