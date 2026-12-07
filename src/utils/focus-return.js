// คืน focus ให้ element ที่ focus อยู่ก่อนเปิด Dialog / เมนู (WCAG 2.4.3 ลำดับ focus)
// v-dialog / v-menu ที่เปิดด้วย v-model (ไม่มี activator) ปล่อย focus ไปที่ BODY เมื่อปิด — ผู้ใช้คีย์บอร์ดต้องเริ่ม Tab ใหม่จากต้นหน้า
// รองรับ Dialog ซ้อน (ปิดชั้นบน → กลับ element ในชั้นล่าง)
// element เดิมถูกลบไปแล้ว (เช่น ยืนยันลบแถวที่มีปุ่มเปิด) → focus กล่องที่ใกล้ที่สุดที่ยังอยู่ (ตาราง / การ์ด / แผงแท็บ) หรือหัวข้อหลักของหน้า
// กัน Enter ซ้ำ: Enter ที่ส่งฟอร์มแล้วปิด Dialog → focus กลับปุ่มที่เปิด — Enter ครั้งถัดไปที่ตามมาเร็ว ๆ (กดซ้ำ / ค้างปุ่ม) ไม่เปิด Dialog ซ้ำ
import { nextTick, watch } from "vue";

// ช่วงเวลาหลังคืน focus ที่ไม่รับ Enter / Space บน element นั้น (กดสองครั้งเร็ว ๆ) — กดครั้งเดียวแล้วรอเกินนี้ใช้งานได้ตามปกติ
const KEY_GUARD_MS = 500;
// กล่องที่ใช้รับ focus แทน element ที่ถูกลบ (ใกล้ที่สุดก่อน)
const CONTAINERS = ".v-table, table, [role='tabpanel'], .v-card, section, main";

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

// focus กล่องที่ไม่ใช่ปุ่ม (tabindex = -1 ชั่วคราว ลบออกเมื่อ focus ออก) — Tab ถัดไปเข้าเนื้อหาในกล่องนั้นต่อ
const focusContainer = (el) => {
  if (!el.hasAttribute("tabindex")) {
    el.setAttribute("tabindex", "-1");
    el.addEventListener("blur", () => el.removeAttribute("tabindex"), { once: true });
  }
  el.focus({ preventScroll: true });
};

// element เดิมถูกลบออกจาก DOM → กล่องที่ใกล้ที่สุดซึ่งยังแสดงอยู่ (จำ ancestor ไว้ตอนเปิด) · ไม่พบ → หัวข้อหลัก / main ของหน้า
const containerFallback = (ancestors) => {
  const box = ancestors.find((a) => a.isConnected && a.getClientRects().length > 0 && a.matches(CONTAINERS));
  if (box) return box;
  const main = document.querySelector("main");
  return main?.querySelector("h1") ?? main;
};

// ไม่รับ Enter / Space บน target ช่วงสั้น ๆ หลังคืน focus และไม่รับ keydown ที่ค้าง (repeat) จนกว่าจะปล่อยปุ่ม
const guardKeys = (target) => {
  const until = performance.now() + KEY_GUARD_MS;
  const block = (e) => {
    if (e.target !== target || !["Enter", " "].includes(e.key)) return;
    if (e.type === "keydown" && !e.repeat && performance.now() > until) {
      stop();
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  const stop = () => {
    document.removeEventListener("keydown", block, true);
    document.removeEventListener("keyup", block, true);
  };
  document.addEventListener("keydown", block, true);
  document.addEventListener("keyup", block, true);
  setTimeout(stop, KEY_GUARD_MS * 4);
};

// ปุ่มที่เปิดเมนู ถ้า element อยู่ในเมนู (เช่น เมนู "⋯" ของแถว) — ใช้หากล่องที่ครอบแถวนั้นเมื่อแถวถูกลบ
const anchorOf = (el) => {
  const id = el instanceof HTMLElement ? el.closest(".v-overlay")?.id : "";
  return (id && document.querySelector(`[aria-controls="${CSS.escape(id)}"]`)) || el;
};
const ancestorsOf = (el) => {
  const list = [];
  for (let a = el?.parentElement; a && a !== document.body; a = a.parentElement) list.push(a);
  return list;
};
const isGone = (el) => !(el instanceof HTMLElement) || !el.isConnected;

// แถวที่ถูกลบหลังคืน focus แล้ว (ลบหลังรอผลจาก API) → focus หลุดไป BODY — ตรวจช่วงสั้น ๆ แล้วย้ายไปกล่องที่ใกล้ที่สุด
const watchRemoval = (target, chain) => {
  let tries = 0;
  const timer = setInterval(() => {
    tries += 1;
    const lost = document.activeElement === document.body || !document.activeElement;
    if (lost && isGone(target)) {
      const box = containerFallback(chain);
      if (box) focusContainer(box);
    }
    if (tries >= 15 || document.activeElement !== target) clearInterval(timer);
  }, 100);
};

// open = ref / getter ของสถานะเปิด · fallback = () => element สำรองเมื่อ element เดิมใช้ไม่ได้ (เช่น ช่องวันที่ของ DateField)
export function useFocusReturn(open, { fallback } = {}) {
  let previous = null;
  let anchor = null; // element เดิม หรือปุ่มที่เปิดเมนูของ element นั้น
  let ancestors = [];
  watch(
    open,
    async (isOpen) => {
      // flush: "sync" = เก็บ element ก่อนที่ Dialog จะย้าย focus เข้าไปในตัวเอง
      if (isOpen) {
        previous = document.activeElement;
        anchor = anchorOf(previous);
        ancestors = ancestorsOf(anchor);
        return;
      }
      const el = previous;
      const origin = anchor;
      const chain = ancestors;
      previous = null;
      anchor = null;
      ancestors = [];
      // element ที่ focus อยู่ขณะปิด (มักอยู่ในตัว Dialog / เมนูที่กำลังปิด)
      const leaving = document.activeElement;
      await nextTick();
      // focus ถูกย้ายไปที่อื่นที่ยังใช้งานได้แล้ว (เช่น Vuetify คืนให้ activator เอง หรือมี Dialog อื่นรับ focus) → ไม่ดึงกลับ
      const active = document.activeElement;
      if (active && active !== document.body && active !== leaving && usable(active)) return;
      const target = resolve(el) ?? (fallback ? resolve(fallback()) : null);
      if (target) {
        if (leaving instanceof HTMLElement && leaving !== document.body) handoff.set(leaving, target);
        target.focus({ preventScroll: true });
        guardKeys(target);
        if (chain.length) watchRemoval(target, chain);
        return;
      }
      // element เดิม (หรือปุ่มที่เปิดเมนูของมัน) ถูกลบ → กล่องที่ใกล้ที่สุด
      if (el instanceof HTMLElement && isGone(origin)) {
        const box = containerFallback(chain);
        if (box) focusContainer(box);
      }
    },
    { flush: "sync" }
  );
}
