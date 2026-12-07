// นาฬิกาของ Prototype — "วันนี้ / ตอนนี้" แหล่งเดียวทั้งระบบ (ข้อมูลจำลอง, Audit Log, ปฏิทิน DateField, ตัวนับถอยหลัง)
// ชั่วคราวจนกว่าจะมี API: ระบบจริงใช้เวลาของ server — เปลี่ยนเฉพาะไฟล์นี้ (nowMs) ให้คืนเวลาจริง หน้าจอไม่ต้องแก้
//
// รูปแบบที่เลือก
//   - ข้อมูลจำลองทั้งหมดอ้างวันที่ 26/10/2569 → "ตอนนี้" เริ่มที่ 26/10/2569 11:30 (เวลาไทย) ตอนโหลดหน้า
//     แล้วเดินต่อตามเวลาจริงที่ผ่านไป — รายการที่บันทึกต่อกันจึงเรียงเวลาถูก และไม่ขึ้นกับวันที่ของเครื่อง
//   - ส่วนต่างจากเวลาจริงคงที่ตลอดการใช้งาน → ตัวนับถอยหลัง / กำหนดเวลา (เช่น ยกเลิกการอนุมัติ 15 นาที) ที่เทียบกับ nowMs() เดินตามจริง
//     ตัวจับเวลาแบบนับจำนวนวินาทีเอง (setInterval) ไม่เกี่ยวกับวันที่ ใช้ได้ตามเดิม
//   - ค่าอ้างอิงของแต่ละโมดูลใน src/mocks/ (xxxToday / xxxNow) ใช้ MOCK_TODAY / MOCK_NOW / mockAt() จากไฟล์นี้
//     ค่าเหล่านี้เป็น "เวลาของภาพข้อมูล" (snapshot) จึงคงที่ ไม่เดินตามนาฬิกา — เวลาในข้อมูลจำลองทุกรายการต้องไม่เกิน MOCK_NOW
//     (ไม่เช่นนั้นรายการที่ผู้ใช้เพิ่งทำจะเรียงอยู่ใต้รายการ "ในอนาคต" เช่น Audit Log)
//   - การกระทำของผู้ใช้ (บันทึก / อนุมัติ / แก้ไข) ประทับเวลาด้วย nowThaiIso() เสมอ ไม่ใช้ค่าคงที่ของ mock
//   - ห้ามใช้ new Date() ไม่มีอาร์กิวเมนต์ / Date.now() ในหน้าจอเพื่อหาวันหรือเวลาปัจจุบัน — ใช้ nowMs() / nowThaiIso() / todayIso()
//     (Date.now() ใช้ได้เฉพาะงานที่ไม่ใช่วันเวลา เช่น สร้าง id)

export const MOCK_TODAY = "2026-10-26";
export const MOCK_START_TIME = "11:30:00";
export const MOCK_NOW = `${MOCK_TODAY}T${MOCK_START_TIME}+07:00`;

const BKK_OFFSET_MS = 7 * 3600 * 1000;
const anchor = Date.parse(MOCK_NOW);
const loadedAt = Date.now();

// เวลาปัจจุบันของ Prototype (ms แบบเดียวกับ Date.now())
export const nowMs = () => anchor + (Date.now() - loadedAt);

// "2026-10-26T11:30:05+07:00" — รูปแบบเดียวกับข้อมูลจำลอง · slice(0, 10) ได้วันที่ตามเวลาไทย
export const nowThaiIso = (ms = nowMs()) => `${new Date(ms + BKK_OFFSET_MS).toISOString().slice(0, 19)}+07:00`;

// วันที่ปัจจุบันตามเวลาไทย "2026-10-26"
export const todayIso = () => nowThaiIso().slice(0, 10);

// Date เที่ยงคืน (เวลาเครื่อง) ของวันที่ปัจจุบันตามเวลาไทย — ใช้กับปฏิทินที่เทียบวันด้วยเวลาเครื่อง ไม่ขึ้นกับ timezone ของเครื่อง
export const todayLocalDate = () => {
  const [y, m, d] = todayIso().split("-").map(Number);
  return new Date(y, m - 1, d);
};

// เวลาอ้างอิงของข้อมูลจำลองในวัน MOCK_TODAY — mockAt("11:20") → "2026-10-26T11:20:00+07:00" · zone = false ไม่ต่อท้ายเขตเวลา
export const mockAt = (time, { zone = true } = {}) => `${MOCK_TODAY}T${time.length === 5 ? `${time}:00` : time}${zone ? "+07:00" : ""}`;

// เลื่อนวันที่ ISO "YYYY-MM-DD" ไป n วัน
export const addDaysIso = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
