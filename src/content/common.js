// ข้อความที่ใช้ร่วมกันทั้งระบบ
import { formatNumber } from "@/utils/format.js";

export const common = {
  org: "กรมควบคุมโรค กระทรวงสาธารณสุข",
  division: "กองโรคติดต่อทั่วไป",
  actions: {
    search: "ค้นหา",
    reset: "ล้าง",
    view: "ดู",
    edit: "แก้ไข",
    delete: "ลบ",
    save: "บันทึก",
    cancel: "ยกเลิก",
    close: "ปิด",
    back: "กลับ",
    exportCsv: "ส่งออก CSV",
    printPdf: "พิมพ์ / บันทึก PDF",
    downloadXml: "ดาวน์โหลด XML",
    download: "ดาวน์โหลด",
    viewAll: "ดูทั้งหมด",
    all: "ทั้งหมด",
  },
  pagination: {
    range: (from, to, total) => `แสดง ${from} – ${to} จาก ${total.toLocaleString("th-TH")} รายการ`,
    show: "แสดง",
    perPage: "รายการ/หน้า",
  },
  // ข้อความแจ้งผล (toast) ของปุ่มไฟล์ — คำและไอคอนของแต่ละปุ่มดู docs/design/v0.3.13-production-look.md ข้อ 1.2
  feedback: {
    // ส่งออกตาราง: exported("รายการคำขอ", 28) → "ส่งออกรายการคำขอ 28 รายการแล้ว"
    exported: (what, n) => `ส่งออก${what} ${formatNumber(n)} รายการแล้ว`,
    // ไฟล์ที่ระบบสร้าง (XML / JSON / ไฟล์ข้อความ)
    downloaded: (name) => `ดาวน์โหลด ${name} แล้ว`,
    // ไฟล์แนบ / เอกสารเผยแพร่ (static)
    downloadStarted: (name) => `เริ่มดาวน์โหลด “${name}”`,
    copied: "คัดลอกแล้ว",
    copyFailed: "คัดลอกไม่สำเร็จ กรุณาเลือกข้อความแล้วคัดลอกเอง",
  },
};
