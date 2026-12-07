<script setup>
// ปุ่มเลือกแบบกลุ่ม (Figma: Segmented Control ใน D17) — options: [{ value, label }]
// ขนาด: กรอบนอกสูงเท่าช่องกรอกข้าง ๆ — หลังบ้าน control-md 40 (ตัวเลือก control-sm 32) · Portal / Auth (.pf-touch) control-lg 48 (ตัวเลือก control-md 40)
defineProps({
  options: { type: Array, required: true },
  label: { type: String, default: "" },
});
const model = defineModel({ type: [String, Number], default: null });
</script>

<template>
  <v-btn-toggle
    v-model="model"
    mandatory
    density="comfortable"
    rounded="lg"
    class="segmented"
    :aria-label="label"
  >
    <v-btn
      v-for="o in options"
      :key="o.value"
      :value="o.value"
      rounded="md"
      class="pf-type-label-md px-4"
      :class="model === o.value ? 'bg-primary text-text-on-inverse' : 'text-text-secondary'"
    >
      {{ o.label }}
    </v-btn>
  </v-btn-toggle>
</template>

<style scoped>
/* กรอบนอก = ตัวเลือก + padding 4 ด้านละ (รวมเส้นขอบ) · min-height เพื่อให้ตัดบรรทัดได้เมื่อใส่ class flex-wrap บนจอแคบ */
.segmented {
  border: var(--pf-stroke-default) solid rgb(var(--v-theme-border-default));
  box-sizing: border-box;
  height: auto !important;
  min-height: calc(var(--segmented-item, var(--pf-size-control-sm)) + 2 * var(--pf-space-4));
  padding: calc(var(--pf-space-4) - var(--pf-stroke-default)) !important;
  gap: var(--pf-space-2);
}
/* Portal / Auth (.pf-touch ที่ layout) */
:global(.pf-touch) {
  --segmented-item: var(--pf-size-control-md);
}
.segmented :deep(.v-btn) {
  height: var(--segmented-item, var(--pf-size-control-sm)) !important;
  border: 0 !important;
}
.segmented :deep(.v-btn__overlay) {
  opacity: 0;
}
</style>
