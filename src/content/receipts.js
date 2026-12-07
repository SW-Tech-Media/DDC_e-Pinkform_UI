// ข้อความหน้า B-12 · ใบเสร็จรับเงิน (TOR 4.4.4 (2)(3))
import { common } from "@/content/common.js";
import { ddcOrganization } from "@/mocks/master-data.js";

export const receiptsText = {
  breadcrumb: [{ title: "การเงิน" }, { title: "ใบเสร็จรับเงิน" }],
  title: "ใบเสร็จรับเงิน",
  description: "ใบเสร็จรับเงินอิเล็กทรอนิกส์ที่ออกหลังได้รับการชำระเงิน ลงนามด้วยลายมือชื่อดิจิทัลของผู้มีอำนาจลงนาม",
  // การ์ดสรุป — ตัวเลขคำนวณจากรายการใบเสร็จ / การชำระเงิน (ReceiptsView)
  kpis: {
    today: { icon: "fas fa-file-invoice-dollar", tone: "teal", label: "ใบเสร็จที่ออกวันนี้", caption: (n) => `ลงนามดิจิทัลแล้ว ${n} ฉบับ` },
    amount: {
      icon: "far fa-credit-card",
      tone: "green",
      label: "ยอดเงินวันนี้ (บาท)",
      caption: (matched, paid) => (matched ? "ตรงกับยอดรับชำระ" : `ยอดรับชำระ ${paid} บาท`),
    },
    month: { icon: "far fa-calendar", tone: "blue", label: (month) => `ใบเสร็จเดือนนี้ (${month})`, caption: (sum) => `ยอดรวม ${sum} บาท` },
    pending: { icon: "far fa-clock", tone: "amber", label: "รอลงนาม", caption: "ลงนามอัตโนมัติภายใน 5 นาที" },
  },
  actions: {
    exported: (n) => common.feedback.exported("รายการใบเสร็จรับเงิน", n),
  },
  // ไฟล์ส่งออก — stamp = fileStamp() → "ใบเสร็จรับเงิน_2569-10-26.csv" · คอลัมน์เพิ่มจากตาราง (ตารางแสดงใต้ชื่อบริษัท / เป็น badge)
  csv: {
    file: (stamp) => `ใบเสร็จรับเงิน_${stamp}.csv`,
    taxId: "เลขประจำตัวผู้เสียภาษี",
    status: "สถานะ",
  },
  filters: {
    taxId: "เลขประจำตัวผู้เสียภาษี",
    company: "ชื่อบริษัท",
    reference: "เลขที่อ้างอิง / เลขที่ใบเสร็จ",
    requestNo: "เลขที่ใบคำขอ",
    ref1: "Ref.1 (เลขที่ใบกำกับสินค้า)",
    status: "สถานะ",
    bank: "รหัสธนาคาร",
    date: "วันที่ส่งข้อมูล / ออกใบเสร็จ",
    numberPlaceholder: "ระบุเลขที่",
    textPlaceholder: "ระบุ",
    datePlaceholder: "เลือกช่วงวันที่",
    all: "ทั้งหมด",
  },
  headers: [
    { title: "วันที่\nออกใบเสร็จ", key: "issuedAt" },
    { title: "เลขที่\nอ้างอิง", key: "reference" },
    { title: "ชื่อบริษัท", key: "company" },
    { title: "เลขที่\nใบคำขอ", key: "requestNo" },
    { title: "Ref.1", key: "ref1" },
    { title: "Ref.2", key: "ref2" },
    { title: "รหัส\nธนาคาร", key: "bankCode" },
    { title: "เลขที่\nใบเสร็จ", key: "receiptNo" },
    { title: "ผู้มีอำนาจ\nลงนาม", key: "signer" },
    { title: "จำนวนเงิน\n(บาท)", key: "amount", align: "end" },
    { title: "ดู / PDF", key: "actions", align: "center", sortable: false },
  ],
  timeSuffix: "น.",
  viewLabel: "ดูใบเสร็จรับเงิน (PDF)",
  noData: "ไม่พบใบเสร็จรับเงินที่ตรงกับเงื่อนไข",
  noDataHint: "ลองเปลี่ยนเงื่อนไขการค้นหา หรือล้างตัวกรอง",

  preview: {
    title: (no) => `ใบเสร็จรับเงิน ${no}`,
    subtitle: (company) => company,
    org: "กรมควบคุมโรค กระทรวงสาธารณสุข",
    division: "กองโรคติดต่อทั่วไป",
    address: "ถนนติวานนท์ ตำบลตลาดขวัญ อำเภอเมือง จังหวัดนนทบุรี 11000",
    // เลขสมมติที่ check digit ถูกต้อง — รอเลขจริงของกรมควบคุมโรค (Q-v313-1)
    // อ่านจากข้อมูลหน่วยงาน (B-15) ให้ตรงกันทั้งระบบ — ค่าสมมติ รอค่าจริง (G-29)
    orgTaxId: `เลขประจำตัวผู้เสียภาษี ${ddcOrganization.taxId}`,
    docTitle: "ใบเสร็จรับเงิน",
    docTitleEn: "e-Receipt",
    original: "ต้นฉบับ",
    fields: {
      receiptNo: "เลขที่",
      issuedAt: "วันที่",
      payer: "ได้รับเงินจาก",
      taxId: "เลขประจำตัวผู้เสียภาษี",
      branch: "สาขา",
      requestNo: "เลขที่ใบคำขอ",
      reference: "เลขที่อ้างอิง",
      ref: "Ref.1 / Ref.2",
      bank: "ชำระผ่าน",
      certificate: "ใบรับรองฯ ที่เกี่ยวข้อง",
    },
    table: { no: "ลำดับ", item: "รายการ", qty: "จำนวน", price: "ราคาต่อหน่วย", amount: "จำนวนเงิน (บาท)" },
    feeItem: "ค่าธรรมเนียมการออกใบรับรองแหล่งผลิต แหล่งกำเนิดอาหารปลอดโรค",
    total: "รวมเงินทั้งสิ้น",
    signTitle: "ผู้มีอำนาจลงนาม",
    signedDigitally: "ลงนามด้วยลายมือชื่อดิจิทัล",
    signedAt: (at) => `ลงนามเมื่อ ${at}`,
    serial: (s) => `Serial ใบรับรอง ${s}`,
    verified: "ตรวจสอบลายมือชื่อดิจิทัลแล้ว ถูกต้องและเอกสารไม่ถูกแก้ไข",
    pendingSign: "ใบเสร็จนี้รอผู้มีอำนาจลงนามด้วยลายมือชื่อดิจิทัล ระบบจะลงนามอัตโนมัติเมื่อเชื่อมต่อ HSM สำเร็จ",
    cancelled: "ใบเสร็จนี้ถูกยกเลิก (ชำระซ้ำ — คืนเงินผ่านธนาคารแล้ว) ไม่สามารถใช้อ้างอิงได้",
    cancelledMark: "ยกเลิก",
    qr: "QR ตรวจสอบเอกสาร",
    // ชื่อไฟล์ PDF (ไม่มีนามสกุล) — "ใบเสร็จรับเงิน_R69-0104384"
    file: (no) => `ใบเสร็จรับเงิน_${no}`,
  },
};
