// Enter ในช่องข้อความบรรทัดเดียวของ <form> ใน Dialog = ส่งฟอร์ม (เหมือนกดปุ่มบันทึกที่อยู่นอกฟอร์ม เช่น แถบปุ่มด้านล่างของ Dialog)
//   ไม่ส่งเมื่อ: กดค้าง (repeat), textarea (ขึ้นบรรทัดใหม่), ช่องเลือก select / autocomplete (Enter เปิดเมนู), ช่องอ่านอย่างเดียว (โหมดดู / ช่องวันที่), กำลังพิมพ์ IME
//   ฟอร์มต้องมี @submit.prevent ที่เรียก handler เดียวกับปุ่มบันทึก
// ใช้: <v-card @keydown="submitOnEnter"> (AppDialog และ Dialog ที่เขียนด้วย v-dialog เอง)
const TEXT_TYPES = ["text", "email", "tel", "number", "password", "search", "url"];

export function submitOnEnter(e) {
  if (e.key !== "Enter" || e.repeat || e.defaultPrevented || e.isComposing || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
  const el = e.target;
  if (!(el instanceof HTMLInputElement) || !TEXT_TYPES.includes(el.type) || el.readOnly || el.disabled) return;
  if (el.closest(".v-select, .v-autocomplete, .v-combobox, [aria-expanded='true']")) return;
  const form = el.closest("form");
  if (!form) return;
  e.preventDefault();
  form.requestSubmit();
}
