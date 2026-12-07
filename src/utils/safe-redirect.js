// ปลายทางหลังเข้าสู่ระบบ (?redirect=) — ใช้ร่วม LoginView (ส่งต่อไปหน้า PIN) และ PinView (พากลับหลังยืนยัน PIN)
// กัน open redirect: รับเฉพาะ path ภายในกลุ่ม /admin ที่ไม่ใช่หน้าเข้าสู่ระบบ / ลืม PIN / ลืมรหัสผ่าน / ตั้ง PIN
// ไม่ผ่านเงื่อนไข = null แล้วผู้เรียกใช้หน้าหลักแทน · backend ต้องตรวจซ้ำถ้ารับค่า redirect ฝั่ง server

// ไม่สนตัวพิมพ์ใหญ่เล็ก (/admin/LOGIN) และรวม /admin/login/pin · /admin/login/thaid
const AUTH_PATH = /^\/admin\/(login|forgot-pin|forgot-password|set-pin)(?:[/?#]|$)/i;

export const safeRedirect = (value) => {
  if (typeof value !== "string") return null;
  // ต้องขึ้นต้น /admin ตามด้วย / ? # หรือจบ — ไม่รับ //host, \\host, /adminxyz หรือ URL เต็ม
  if (!/^\/admin(?:[/?#]|$)/.test(value) || value.startsWith("//") || value.includes("\\")) return null;
  if (AUTH_PATH.test(value)) return null;
  return value;
};
