// คืน focus ให้ element ที่ focus อยู่ก่อนเปิด Dialog / เมนู (WCAG 2.4.3 ลำดับ focus)
// v-dialog / v-menu ที่เปิดด้วย v-model (ไม่มี activator) ปล่อย focus ไปที่ BODY เมื่อปิด — ผู้ใช้คีย์บอร์ดต้องเริ่ม Tab ใหม่จากต้นหน้า
// รองรับ Dialog ซ้อน (ปิดชั้นบน → กลับ element ในชั้นล่าง) · element เดิมถูกลบ / ซ่อนไปแล้ว → ข้าม ไม่ error
import { nextTick, watch } from "vue";

// อยู่ใน DOM, มองเห็น และไม่อยู่ใน overlay (dialog / menu) ที่กำลังปิด
const usable = (el) =>
  el instanceof HTMLElement && el.isConnected && el.getClientRects().length > 0 && !el.closest(".v-overlay:not(.v-overlay--active)");

// Dialog ที่เปิดต่อทันทีตอนอีก Dialog ปิด (เช่น อัปโหลดเสร็จ → เปิดรายละเอียดไฟล์) จะจำปุ่มใน Dialog ที่ปิดไปแล้ว
// เก็บว่า element นั้นส่งต่อ focus ไปที่ใด เพื่อให้ Dialog ถัดไปคืน focus ตามสายเดียวกัน
const handoff = new WeakMap();

// element เดิมอยู่ในเมนูที่ปิดไปแล้ว (เช่น เปิด Dialog จากเมนู "⋯" ของแถว) → กลับไปที่ปุ่มที่เปิดเมนูนั้น
const resolve = (el, depth = 0) => {
  if (usable(el)) return el;
  if (handoff.has(el) && depth < 5) return resolve(handoff.get(el), depth + 1);
  const menuId = el instanceof HTMLElement ? el.closest(".v-overlay")?.id : "";
  const activator = menuId ? document.querySelector(`[aria-controls="${CSS.escape(menuId)}"]`) : null;
  return usable(activator) ? activator : null;
};

// open = ref / getter ของสถานะเปิด · fallback = () => element สำรองเมื่อ element เดิมใช้ไม่ได้ (เช่น ช่องวันที่ของ DateField)
export function useFocusReturn(open, { fallback } = {}) {
  let previous = null;
  watch(
    open,
    async (isOpen) => {
      // flush: "sync" = เก็บ element ก่อนที่ Dialog จะย้าย focus เข้าไปในตัวเอง
      if (isOpen) {
        previous = document.activeElement;
        return;
      }
      const el = previous;
      previous = null;
      // element ที่ focus อยู่ขณะปิด (มักอยู่ในตัว Dialog / เมนูที่กำลังปิด)
      const leaving = document.activeElement;
      await nextTick();
      // focus ถูกย้ายไปที่อื่นที่ยังใช้งานได้แล้ว (เช่น Vuetify คืนให้ activator เอง หรือมี Dialog อื่นรับ focus) → ไม่ดึงกลับ
      const active = document.activeElement;
      if (active && active !== document.body && active !== leaving && usable(active)) return;
      const target = resolve(el) ?? (fallback ? resolve(fallback()) : null);
      if (target && leaving instanceof HTMLElement && leaving !== document.body) handoff.set(leaving, target);
      target?.focus({ preventScroll: true });
    },
    { flush: "sync" }
  );
}
