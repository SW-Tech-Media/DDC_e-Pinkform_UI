<script setup>
// ช่องเลือกวันที่ (แสดงรูปแบบ วว/ดด/ปปปป พ.ศ.) — ค่าเป็น ISO "2026-10-26" หรือ [เริ่ม, สิ้นสุด] เมื่อ range
// ขนาด / ข้อความใต้ช่องตามค่า default ของระบบ (หลังบ้าน 40 px · hideDetails "auto" · ใน FilterCard ไม่แสดงข้อความใต้ช่อง) — ส่ง hide-details / rules ผ่าน attrs ได้
// คีย์บอร์ด: Enter / Space / ↓ เปิดปฏิทิน (focus ไปที่วันที่เลือกไว้) · Enter หรือ Space เลือกวัน · Esc ปิด · ปิดแล้ว focus กลับช่องวันที่
import { computed, nextTick, ref } from "vue";
import { formatDate } from "@/utils/format.js";
import { useFocusReturn } from "@/utils/focus-return.js";

const props = defineProps({
  range: { type: Boolean, default: false },
  placeholder: { type: String, default: "" },
  clearable: { type: Boolean, default: false },
  id: { type: String, default: undefined },
  min: { type: String, default: undefined },
});
defineOptions({ inheritAttrs: false });
const model = defineModel({ type: [String, Array], default: null });
const open = ref(false);
const fieldRef = ref(null);
const pickerRef = ref(null);
const input = () => fieldRef.value?.$el?.querySelector("input") ?? null;
useFocusReturn(open, { fallback: input });

const pad = (n) => String(n).padStart(2, "0");
const toIso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toDate = (iso) => new Date(`${iso}T00:00:00`);

const display = computed(() => {
  if (!model.value || (Array.isArray(model.value) && !model.value.length)) return "";
  if (props.range) {
    const [a, b] = model.value;
    return b && b !== a ? `${formatDate(a)} – ${formatDate(b)}` : formatDate(a);
  }
  return formatDate(model.value);
});

const picker = computed({
  get() {
    if (!model.value) return props.range ? [] : null;
    if (!props.range) return toDate(model.value);
    const [a, b] = model.value;
    if (!b) return [toDate(a)];
    const days = [];
    for (let d = toDate(a); d <= toDate(b); d.setDate(d.getDate() + 1)) days.push(new Date(d));
    return days;
  },
  set(v) {
    if (!props.range) {
      model.value = v ? toIso(v) : null;
      open.value = false;
      return;
    }
    const list = (v ?? []).map(toIso).sort();
    model.value = list.length ? [list[0], list[list.length - 1]] : null;
    if (list.length > 1) open.value = false;
  },
});

// Enter / Space บนช่อง → เปิดปฏิทินแล้ว focus วันที่เลือกไว้ (หรือวันแรกที่เลือกได้) · preventDefault กันไม่ให้ Enter ส่งฟอร์มของ Dialog
const onFieldKeydown = async (e) => {
  // เฉพาะตัวช่อง — Enter บนปุ่มล้างค่า (clearable) ทำงานตามเดิม
  if (!["Enter", " "].includes(e.key) || e.target.tagName !== "INPUT" || e.altKey || e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  open.value = true;
  await nextTick();
  // รอเมนูแสดงผล (v-menu ใช้ setTimeout ซ้อน 2 ชั้นแบบเดียวกันกับปุ่ม ↓)
  setTimeout(() => setTimeout(() => {
    const root = pickerRef.value?.$el;
    const day =
      root?.querySelector(".v-date-picker-month__day--selected .v-btn") ??
      root?.querySelector(".v-date-picker-month__day:not(.v-date-picker-month__day--adjacent) .v-btn:not([disabled])");
    day?.focus();
  }));
};
// v-menu (close-on-content-click = false) ยกเลิก Enter แล้วย้าย focus ไปปุ่มถัดไป — กดปุ่มในปฏิทินเองก่อน event ถึง v-menu
const onPickerKeydown = (e) => {
  const btn = e.key === "Enter" ? e.target.closest?.("button") : null;
  if (!btn || btn.disabled) return;
  e.preventDefault();
  e.stopPropagation();
  btn.click();
};
</script>

<template>
  <v-menu v-model="open" :close-on-content-click="false" location="bottom start">
    <template #activator="{ props: menuProps }">
      <v-text-field
        ref="fieldRef"
        v-bind="{ ...menuProps, ...$attrs }"
        :id="id"
        :model-value="display"
        :placeholder="placeholder"
        :clearable="clearable"
        prepend-inner-icon="far fa-calendar"
        readonly
        @click:clear="model = null"
        @keydown="onFieldKeydown"
      />
    </template>
    <v-date-picker
      ref="pickerRef"
      v-model="picker"
      :multiple="range ? 'range' : false"
      :min="min"
      color="primary"
      show-adjacent-months
      hide-header
      @keydown="onPickerKeydown"
    />
  </v-menu>
</template>
