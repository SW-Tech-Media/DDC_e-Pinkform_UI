// โหมดของชั้น API — VITE_API_MODE=mock (ค่าเริ่มต้น) จำลองในเบราว์เซอร์ · http = เรียก backend จริง
// ใช้ค่าคงที่นี้ที่เดียวทุกไฟล์ (session, router, api, layout, content) — Vite แทนค่าตอน build จึงตัดโค้ดสาธิตในโหมด http ทิ้งทั้งก้อน
//   (เมนูสลับบัญชี, ค่าที่เติมให้ในหน้า login, ?as=, คำใบ้ของ /prototype)
export const MOCK = import.meta.env.VITE_API_MODE !== "http";
