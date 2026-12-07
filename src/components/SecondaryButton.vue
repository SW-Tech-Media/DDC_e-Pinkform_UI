<script setup>
// ปุ่มรอง (Figma: Button/Secondary) — พื้นขาว ขอบ border-strong ตัวอักษร text-primary เช่น "ส่งออก CSV", "ล้าง"
// ความสูงตามมาตรฐานของพื้นที่ (หลังบ้าน control-md 40 · Portal / Auth control-lg 48 จาก .pf-touch) — ไม่ต้องส่ง height
import { size } from "@/design/tokens.js";

defineProps({
  icon: { type: String, default: "" },
  // ชื่อ size ใน tokens.js (เช่น "control-sm") หรือตัวเลขจาก size[...] — ใช้เฉพาะกรณียกเว้น (ข้อ "ขนาด control" ใน components/README.md)
  // ไม่ส่ง = ใช้ความสูงมาตรฐานจาก main.css
  height: { type: [String, Number], default: undefined },
});
</script>

<template>
  <v-btn variant="outlined" :height="height == null ? undefined : typeof height === 'number' ? height : size[height]" class="secondary-btn bg-surface">
    <v-icon v-if="icon" :icon="icon" start />
    <slot />
  </v-btn>
</template>

<style scoped>
.secondary-btn {
  color: rgb(var(--v-theme-text-primary));
  border-color: rgb(var(--v-theme-border-strong));
}
</style>
