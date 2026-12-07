// ข้อความหน้าจอ D12 ติดตามสถานะคำขอ (รายการ + รายละเอียด)
import { common } from "./common.js";

export const trackingText = {
  breadcrumb: { group: "งานบริการ", title: "ติดตามสถานะคำขอ" },
  title: "ติดตามสถานะคำขอ",
  description: "ค้นหาและติดตามขั้นตอนของคำขอใบรับรองฯ ตั้งแต่รับคำขอจนเสร็จสมบูรณ์",
  backToList: "กลับไปรายการ",
  openReview: "เปิดหน้าพิจารณาคำขอ",
  openEbxml: "ดูข้อความ ebXML ของคำขอนี้",

  filters: {
    query: "ค้นหา (Reference No. / เลขที่ใบรับรอง / Invoice No.)",
    queryPlaceholder: "เช่น PF6910260003",
    taxId: "เลขประจำตัวผู้เสียภาษี",
    taxIdPlaceholder: "เลข 13 หลัก",
    company: "ชื่อบริษัท (ไทย / Eng)",
    companyPlaceholder: "ระบุชื่อบริษัท",
    date: "วันที่ส่งข้อมูล",
    datePlaceholder: "วว/ดด/ปปปป",
  },

  list: {
    title: "รายการติดตามสถานะคำขอ",
    subtitle: "คลิกแถวหรือปุ่มดูเพื่อดูขั้นตอนของคำขอ",
    headers: {
      ref: "Reference No.",
      submittedAt: "วันที่ส่งข้อมูล",
      invoice: "Invoice No.",
      company: "ชื่อบริษัท",
      bankCode: "รหัสธนาคาร",
      certificate: "เลขที่ใบรับรอง",
      brand: "ตราสินค้า",
      country: "ประเทศ",
      items: "จำนวน",
      status: "สถานะ",
      view: "ดู",
    },
    empty: "—",
    noResult: { title: "ไม่พบคำขอที่ตรงกับเงื่อนไข", description: "ลองเปลี่ยนคำค้นหา หรือกด ล้าง เพื่อแสดงทั้งหมด" },
  },

  notFound: {
    title: "ไม่พบคำขอ",
    description: (q) => `ไม่พบคำขอที่ตรงกับ “${q}” กรุณาตรวจสอบ Reference No. / เลขที่ใบรับรอง / Invoice No. อีกครั้ง`,
  },

  steps: { title: (ref) => `ขั้นตอนของคำขอ ${ref}` },

  history: {
    title: "ประวัติสถานะ",
    download: "ส่งออก CSV",
    file: (ref) => `ประวัติสถานะ_${ref}.csv`,
    exported: (n) => common.feedback.exported("ประวัติสถานะ", n),
    headers: { status: "สถานะ", detail: "รายละเอียด", at: "วันที่และเวลา", by: "ผู้ดำเนินการ" },
  },

  applicant: {
    title: "ข้อมูลผู้ยื่นคำขอ",
    ref: "Reference No.",
    businessType: "ประเภทกิจการ",
    taxId: "เลขผู้เสียภาษี",
    branch: "สาขา",
    company: "ชื่อบริษัท",
    agentTitle: "ยื่นแทนโดยตัวแทนออกของ (Profile ตัวแทน)",
    agentMeta: (taxId, branch) => `${taxId} · สาขา ${branch}`,
    defaultBusinessType: "ผู้ส่งออก",
    empty: "—",
  },

  issued: {
    title: "เอกสารที่ออกแล้ว",
    empty: "ยังไม่มีเอกสารที่ออก — ระบบจะออกใบรับรองฯ และใบเสร็จรับเงินหลังได้รับการชำระเงิน",
    download: (title) => `ดาวน์โหลด ${title}`,
    // ปุ่มรูปแบบไฟล์ของเอกสารแต่ละฉบับ — PDF เปิดหน้าต่างพิมพ์ (ไม่มี toast) · XML ดาวน์โหลดไฟล์
    formats: { PDF: common.actions.printPdf, XML: common.actions.downloadXml },
    formatAria: (label, title) => `${label} ${title}`,
    receiptFile: "ใบเสร็จรับเงิน", // ชื่อไฟล์ PDF = ใบเสร็จรับเงิน_<เลขที่ใบเสร็จ>
  },

  downloaded: (name) => common.feedback.downloaded(name),
  snackClose: "ปิด",
};
