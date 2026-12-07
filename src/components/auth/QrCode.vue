<script setup>
// รูป QR code (SVG) จากข้อความ — ใช้แสดง QR ของ ThaID (B-01.6)
// ชั่วคราวจนกว่าจะมี API: ยังไม่ได้เข้ารหัสตามมาตรฐาน QR จริง (ห้ามเพิ่ม dependency) วาดเฉพาะ finder / timing pattern + จุดข้อมูลที่สุ่มแบบคงที่จาก value
//   จึงสแกนไม่ได้ · เมื่อต่อ ThaID จริง ให้ backend ส่งรูป QR (PNG / SVG) มา หรือเปลี่ยนไส้ในไฟล์นี้เป็นตัวเข้ารหัส QR โดย props เดิม
// value = ข้อความใน QR (เช่น URL authorize ของ ThaID) · label = ข้อความสำหรับโปรแกรมอ่านหน้าจอ · ขนาดตามความกว้างของกล่องที่วาง
import { computed } from "vue";

const props = defineProps({
  value: { type: String, required: true },
  label: { type: String, required: true },
});

const N = 25; // version 2 = 25 × 25 โมดูล
const QUIET = 4; // ขอบว่างรอบ QR ตามมาตรฐาน

// FNV-1a → seed ของ xorshift32 (ค่าเดิมได้รูปเดิมเสมอ)
const seedOf = (s) => {
  let h = 0x811c9dc5;
  for (const ch of s) h = Math.imul(h ^ ch.codePointAt(0), 0x01000193) >>> 0;
  return h || 1;
};

const path = computed(() => {
  let x = seedOf(props.value);
  const rand = () => {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    return x / 0x100000000;
  };
  const finder = [
    [0, 0],
    [N - 7, 0],
    [0, N - 7],
  ];
  // พื้นที่ของ finder + เส้นคั่น 1 โมดูล
  const inFinder = (r, c) => finder.some(([fc, fr]) => r >= fr - 1 && r <= fr + 7 && c >= fc - 1 && c <= fc + 7);
  const finderDark = (r, c) =>
    finder.some(([fc, fr]) => {
      const dr = r - fr;
      const dc = c - fc;
      if (dr < 0 || dr > 6 || dc < 0 || dc > 6) return false;
      return dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4);
    });
  // alignment pattern ของ version 2 (กลางที่ 18, 18)
  const align = (r, c) => {
    const dr = Math.abs(r - 18);
    const dc = Math.abs(c - 18);
    return dr <= 2 && dc <= 2 ? { dark: dr === 2 || dc === 2 || (dr === 0 && dc === 0) } : null;
  };
  let d = "";
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      let dark;
      if (inFinder(r, c)) dark = finderDark(r, c);
      else if (align(r, c)) dark = align(r, c).dark;
      else if (r === 6 || c === 6) dark = (r + c) % 2 === 0;
      else dark = rand() < 0.5;
      if (dark) d += `M${c + QUIET} ${r + QUIET}h1v1h-1z`;
    }
  }
  return d;
});
const box = N + QUIET * 2;
</script>

<template>
  <svg :viewBox="`0 0 ${box} ${box}`" role="img" :aria-label="label" class="qr bg-surface text-text-primary" shape-rendering="crispEdges">
    <path :d="path" fill="currentColor" />
  </svg>
</template>

<style scoped>
.qr {
  display: block;
  width: 100%;
  height: auto;
}
</style>
