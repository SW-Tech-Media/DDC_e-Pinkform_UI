// ข้อความหน้าจอ D10 พิจารณาคำขอใบรับรองฯ และ D11 Preview & Confirm (Modal)
import { formatDate } from "@/utils/format.js";
import { emailText } from "@/content/notifications.js";
import { common } from "@/content/common.js";

export const reviewText = {
  breadcrumb: { group: "งานบริการ", requests: "คำขอใบรับรองฯ" },
  title: "พิจารณาคำขอใบรับรองฯ",
  description: "ตรวจสอบรายละเอียดคำขอ ทำเครื่องหมายรายการตรวจสอบ และบันทึกผลการพิจารณา",
  back: "กลับไปรายการคำขอ",
  tracking: "ติดตามสถานะคำขอ",
  openEbxml: "ดูข้อความ ebXML",

  notFound: {
    title: "ไม่พบรายละเอียดคำขอฉบับเต็ม",
    description: (ref) => `ไม่พบคำขอเลขที่ ${ref} ในระบบ กรุณาตรวจสอบ Reference No. อีกครั้ง`,
    back: "กลับไปรายการคำขอ",
  },

  summary: {
    ref: "Reference No.",
    applicant: "ผู้ยื่นคำขอ",
    via: "ยื่นผ่าน",
    submittedAt: "วันที่ส่งข้อมูล",
    inProgress: { label: "อยู่ระหว่างดำเนินการ", tone: "warning" },
    signatureValid: "ลายมือชื่อดิจิทัลถูกต้อง",
    signatureInvalid: "ลายมือชื่อดิจิทัลไม่ถูกต้อง",
  },

  tabs: {
    info: "ข้อมูลคำขอ",
    products: "รายการสินค้า",
    documents: "เอกสารประกอบ",
    history: "ประวัติสถานะ",
  },

  info: {
    exporter: "ผู้ส่งออก (Exporter)",
    consignee: "ผู้รับสินค้า (Consignee)",
    companyName: "ชื่อบริษัท",
    companyNameTh: "ชื่อบริษัท (ไทย)",
    companyNameEn: "ชื่อบริษัท (Eng)",
    taxBranch: "เลขผู้เสียภาษี / สาขา",
    brand: "ตราสินค้า",
    invoice: "Invoice No.",
    invoiceDate: "วันที่ Invoice",
    consigneeName: "ชื่อผู้รับ",
    country: "ประเทศ",
    route: "ท่าขนถ่าย",
    transport: "วิธีการขนส่ง",
    transports: ["ทางเรือ", "ทางอากาศ", "ทางบก", "ทางไปรษณีย์"],
    edit: "แก้ไขข้อมูลคำขอ",
    editing: "โหมดแก้ไขข้อมูลโดยเจ้าหน้าที่",
    editHint: "การแก้ไข / เพิ่มเติมข้อมูลจะถูกบันทึกชื่อผู้แก้ไขและวันเวลาลง Log และแสดงในใบรับรองฯ",
    save: "บันทึกการแก้ไข",
    cancel: "ยกเลิก",
    edited: (by, at) => `แก้ไขข้อมูลล่าสุดโดย ${by} · ${at}`,
    locked: "คำขอนี้บันทึกผลการพิจารณาแล้ว จึงแก้ไขข้อมูลไม่ได้",
    noPermission: "บัญชีนี้ไม่มีสิทธิ์แก้ไขข้อมูลคำขอ",
  },

  products: {
    title: "รายการสินค้า",
    autoChecked: (at) => `ตรวจสอบอัตโนมัติ ${at}`,
    flagged: (n) => `พบ ${n} รายการที่ต้องตรวจสอบ`,
    allPassed: "ผ่านทุกรายการ",
    headers: {
      no: "#",
      name: "ชื่อสินค้า (ไทย / อังกฤษ)",
      hs: "พิกัดศุลกากร",
      source: "แหล่งผลิต",
      producedAt: "วันที่ผลิต",
      qty: "จำนวน",
      result: "ผลตรวจ",
    },
    results: {
      ok: { label: "ถูกต้อง", tone: "success" },
      watch: { label: "พื้นที่เฝ้าระวัง", tone: "warning" },
    },
    outbreak: (no, area, reportedAt, freeAt) =>
      `รายการที่ ${no} แหล่งผลิต ${area} อยู่ในพื้นที่ที่มีรายงานโรคระบาดเมื่อ ${formatDate(reportedAt)} · ปลอดโรคตั้งแต่ ${formatDate(freeAt)} (คำนวณ +21 วัน)`,
  },

  documents: {
    title: "เอกสารประกอบคำขอ",
    subtitle: "ไฟล์แนบที่ผู้ประกอบการส่งมาพร้อมคำขอผ่าน NSW",
    view: "ดูเอกสาร",
    download: "ดาวน์โหลด",
    viewAria: (name) => `ดูเอกสาร ${name}`,
    downloadAria: (name) => `ดาวน์โหลด ${name}`,
    uploadedAt: (at) => `แนบเมื่อ ${at}`,
    loading: "กำลังเปิดไฟล์…",
    previewUnsupported: "ไฟล์ประเภทนี้เปิดดูบนหน้าเว็บไม่ได้ กรุณาดาวน์โหลดเพื่อเปิดด้วยโปรแกรมในเครื่อง",
    previewError: "เปิดไฟล์ไม่สำเร็จ กรุณาลองใหม่ หรือดาวน์โหลดไฟล์",
    retry: "ลองใหม่",
    downloaded: (name) => common.feedback.downloadStarted(name),
  },

  history: {
    title: "ประวัติสถานะของคำขอ",
    events: {
      opened: { label: "อยู่ระหว่างดำเนินการ", tone: "warning" },
      autoCheck: { label: "ตรวจสอบข้อมูลใบคำขอ", tone: "info" },
      edited: { label: "แก้ไขข้อมูลคำขอ", tone: "neutral" },
      approved: { label: "เจ้าหน้าที่อนุมัติ", tone: "success" },
      rejected: { label: "เจ้าหน้าที่ไม่อนุมัติ", tone: "danger" },
      undone: { label: "ยกเลิกการอนุมัติ", tone: "danger" },
      billRequested: { label: "ขอสร้าง Bill Payment", tone: "info" }, // Flow 7 ขั้น 6
      debitOrdered: { label: "ส่งคำสั่งหักบัญชีอัตโนมัติ", tone: "info" }, // Flow 7.1 ขั้น 6–7
      emailed: emailText.event, // ส่งอีเมลแจ้งผู้ยื่น (G-06)
    },
    editedDetail: (fields) => `แก้ไข ${fields}`,
    approvedDetail: (n, total) => `ตรวจ Checklist ครบ ${n}/${total} ข้อ`,
    billRequestedDetail: (fee, bank) => `ส่งข้อมูลคำขอและค่าธรรมเนียม ${fee} บาท ไป${bank}`,
    orderedDetail: (ref1, ref2, id, bank) => `${bank} ออก Bill Payment ${id} Ref.1 ${ref1} / Ref.2 ${ref2} · ส่งให้ผู้ประกอบการผ่าน NSW`,
    debitOrderedDetail: (fee, bank, id) =>
      `สร้างรายการหักบัญชี ${id} ${fee} บาท ตามบัญชีที่ผูกกับเลขผู้ประกอบการ · ส่งคำสั่งหักบัญชีไป${bank} ผ่าน Gateway`,
    bank: "ธนาคาร",
    rejectedDetail: (reply) => `ข้อความตอบกลับ ${reply}`,
    undoneDetail: (reason, paymentId) => `เหตุผล: ${reason}${paymentId ? ` · ยกเลิกคำสั่งชำระ ${paymentId}` : ""}`,
    system: "ระบบ",
  },

  // ฟิลด์ใน Audit Log (B-19) ของการอนุมัติ / ไม่อนุมัติ / ยกเลิกการอนุมัติ
  audit: {
    status: "สถานะคำขอ",
    reply: "ข้อความตอบกลับ",
    note: "ข้อความเพิ่มเติม",
    payment: "คำสั่งชำระเงิน",
    paymentValue: (id, ref1) => `${id} (Ref.1 ${ref1})`,
    paymentCancelled: "ยกเลิกคำสั่งชำระ",
    reason: "เหตุผลการยกเลิก",
  },

  checklist: {
    title: "รายการตรวจสอบก่อนอนุมัติ",
    hint: "ต้องทำเครื่องหมายครบทุกข้อจึงจะอนุมัติได้",
    done: "ตรวจครบทุกข้อแล้ว พร้อมอนุมัติ",
    locked: "บันทึกผลการพิจารณาแล้ว",
    viewOnly: "บัญชีนี้ดูรายการตรวจสอบได้อย่างเดียว",
    count: (n, total) => `${n} / ${total}`,
  },

  reply: {
    title: "ข้อความตอบกลับผู้ประกอบการ",
    select: "เลือกข้อความตอบกลับ",
    placeholder: "เลือกข้อความตอบกลับ",
    note: "ข้อความเพิ่มเติม",
    notePlaceholder: "พิมพ์ข้อความเพิ่มเติมถึงผู้ประกอบการ",
    item: (r) => `${r.code} – ${r.text}`,
    // รายการข้อความกรองตามประเภทการตัดสิน (TOR 4.4.2 (6)) — ข้อความไม่ตรงประเภทจะถูกล้างเมื่อเปลี่ยนประเภท
    type: "ประเภทผลการพิจารณา",
    types: { approve: "อนุมัติ", reject: "ไม่อนุมัติ" },
    typeHint: {
      approve: "ข้อความแจ้งผู้ประกอบการเมื่ออนุมัติ (ไม่บังคับเลือก)",
      reject: "ต้องเลือกข้อความตอบกลับก่อนกดไม่อนุมัติ",
    },
    defaultNote: (no, freeAt) => `กรุณาแก้ไขแหล่งผลิตรายการที่ ${no} หรือยื่นคำขอใหม่หลังวันที่ ${formatDate(freeAt)}`,
  },

  actions: {
    preview: "Preview ใบรับรองฯ (TH / EN)",
    reject: "ไม่อนุมัติ",
    approve: "อนุมัติ",
    approveHint: (n, total) => `ทำเครื่องหมายแล้ว ${n} / ${total} ข้อ`,
    approveReplyHint: "ข้อความตอบกลับที่เลือกเป็นประเภทไม่อนุมัติ — เปลี่ยนประเภทเป็น \"อนุมัติ\" ก่อนอนุมัติ",
    rejectHint: "เลือกข้อความตอบกลับประเภท \"ไม่อนุมัติ\" ก่อนกดไม่อนุมัติ",
    previewNote: "ทั้งการอนุมัติและไม่อนุมัติจะเปิด Preview ใบรับรองฯ ให้ตรวจก่อนยืนยันทุกครั้ง",
    noPermission: "บัญชีนี้ดูคำขอได้อย่างเดียว ไม่มีสิทธิ์อนุมัติ / ไม่อนุมัติ",
    viewPayment: "ดูคำสั่งชำระเงิน",
  },

  decided: {
    approved: (at, by) => `อนุมัติคำขอแล้วเมื่อ ${at} โดย ${by}`,
    // Flow 7 (Bill Payment) / Flow 7.1 (หักบัญชีอัตโนมัติ)
    approvedNote: (id, method) =>
      method === "debit"
        ? `ระบบส่งคำสั่งหักบัญชีอัตโนมัติ${id ? ` ${id}` : ""} ไปยังธนาคารผ่าน Gateway แล้ว · คำขออยู่ในสถานะเจ้าหน้าที่อนุมัติ รอธนาคารยืนยันผลการหักบัญชี`
        : `ระบบขอสร้าง Bill Payment ที่ธนาคารแล้ว ธนาคารออก Bill Payment${id ? ` ${id}` : ""} และส่งให้ผู้ประกอบการผ่าน NSW · คำขออยู่ในสถานะรอการชำระเงิน`,
    rejected: (at, by) => `ไม่อนุมัติคำขอเมื่อ ${at} โดย ${by}`,
    rejectedNote: (reply) => `ส่งข้อความตอบกลับผู้ประกอบการแล้ว: ${reply}`,
    invalid: (at) => `ระบบตรวจพบข้อมูลไม่ถูกต้องเมื่อ ${at} คำขอนี้จึงไม่เข้าสู่ขั้นพิจารณา`,
    invalidNote: (reason) => `${reason} · แจ้งผู้ประกอบการให้แก้ไขและยื่นคำขอใหม่ผ่าน NSW แล้ว`,
    undoTitle: "ยกเลิกการอนุมัติได้ภายใน 15 นาที",
    undoLeft: "เหลือเวลา",
    undo: "ยกเลิกการอนุมัติ",
    undoExpired: "พ้นระยะเวลายกเลิกการอนุมัติ 15 นาทีแล้ว",
    undone: "ยกเลิกการอนุมัติและคำสั่งชำระเงินแล้ว คำขอกลับสู่สถานะอยู่ระหว่างดำเนินการ",
    undoNoPermission: "บัญชีนี้ไม่มีสิทธิ์ยกเลิกการอนุมัติ",
  },

  undoDialog: {
    title: "ยกเลิกการอนุมัติคำขอ",
    description: "ระบบจะยกเลิกคำสั่งชำระเงินและบันทึกเหตุผล ผู้ดำเนินการ และวันเวลาลง Log",
    reason: "เหตุผลการยกเลิก",
    reasonPlaceholder: "ระบุเหตุผลการยกเลิกการอนุมัติ",
    required: "กรุณาระบุเหตุผล",
    cancel: "ปิด",
    confirm: "ยืนยันยกเลิกการอนุมัติ",
  },

  rejectDialog: {
    title: "ยืนยันการไม่อนุมัติคำขอ",
    description: "ตรวจสอบใบรับรองฯ และใบแนบอีกครั้ง ระบบจะแจ้งผลไม่อนุมัติพร้อมข้อความตอบกลับด้านล่างไปยังผู้ประกอบการผ่าน NSW และส่งอีเมลแจ้งผู้ยื่นอัตโนมัติ",
    reply: "ข้อความตอบกลับที่เลือก",
    note: "ข้อความเพิ่มเติม",
    noReply: "ยังไม่ได้เลือกข้อความตอบกลับประเภทไม่อนุมัติ — กรุณาปิดหน้าต่างนี้และเลือกข้อความตอบกลับก่อนยืนยัน",
    empty: "—",
    company: "ผู้ส่งออก",
    ref: "Reference No.",
    cancel: "ยกเลิก",
    confirm: "ยืนยันไม่อนุมัติ",
  },

  preview: {
    title: "Preview ใบรับรองฯ และยืนยันผลการพิจารณา",
    close: "ปิด",
    tabs: { cert: "ใบรับรองฯ (EN)", annexTh: "ใบแนบภาษาไทย", annexEn: "ใบแนบภาษาอังกฤษ" },
    variantLabel: "เลือกเอกสารที่จะดู",
    page: (n, total) => `หน้า ${n} / ${total}`,
    confirmTitle: "ยืนยันการอนุมัติคำขอ",
    confirmDescription: "กรุณาตรวจสอบความถูกต้องของข้อมูลในใบรับรองฯ และใบแนบอีกครั้งก่อนยืนยัน",
    viewTitle: "ผลการพิจารณา",
    summary: {
      exporter: "ผู้ส่งออก",
      country: "ประเทศ",
      items: "รายการสินค้า",
      checklist: "Checklist",
      fee: "ค่าบริการ",
      payMethod: "วิธีชำระ",
    },
    itemsValue: (n) => `${n} รายการ`,
    checklistDone: (n, total) => `ครบ ${n} / ${total} ข้อ`,
    checklistPartial: (n, total) => `${n} / ${total} ข้อ (ยังไม่ครบ)`,
    fee: (v) => `${v} บาท`,
    undoNote: "หลังอนุมัติ สามารถยกเลิกการอนุมัติได้ภายใน 15 นาที และระบบจะบันทึกเหตุผลลง Log",
    billNote: "ระบบจะขอสร้าง Bill Payment ที่ธนาคาร แล้วส่ง Bill Payment (Ref.1 / Ref.2) ให้ผู้ประกอบการผ่าน NSW โดยอัตโนมัติ",
    debitNote: "ผู้ประกอบการลงทะเบียนบัญชีหักอัตโนมัติไว้ ระบบจะส่งคำสั่งหักบัญชีไปยังธนาคารผ่าน Gateway โดยอัตโนมัติ — ถ้าหักบัญชีไม่สำเร็จ ระบบจะปฏิเสธการออกใบรับรองฯ",
    blocked: (n, total) =>
      `ยังยืนยันอนุมัติไม่ได้ เพราะทำเครื่องหมาย Checklist แล้ว ${n} / ${total} ข้อ กรุณาปิดหน้าต่างนี้และตรวจสอบให้ครบทุกข้อ`,
    blockedTitle: "Checklist ยังไม่ครบ",
    cancel: "ยกเลิก",
    confirm: "ยืนยันอนุมัติ",
  },

  certificate: {
    dept: "DEPARTMENT OF DISEASE CONTROL",
    ministry: "Ministry of Public Health, Thailand",
    deptTh: "กรมควบคุมโรค",
    ministryTh: "กระทรวงสาธารณสุข",
    certNo: "Certificate No.",
    certNoTh: "ใบรับรองเลขที่",
    title: "CERTIFICATE OF DISEASE-FREE FOOD PRODUCTION SOURCE",
    subtitle: "(Pinkforms)",
    annexTitleEn: "ANNEX TO CERTIFICATE · LIST OF GOODS",
    annexTitleTh: "ใบแนบใบรับรองแหล่งผลิตอาหารปลอดโรค",
    annexSubtitleTh: "(รายการสินค้าแนบท้ายใบรับรองฯ)",
    labels: {
      exporter: "Exporter",
      consignee: "Consignee",
      invoice: "Invoice No.",
      port: "Port of Loading",
      route: "Route",
      ref: "Reference No.",
    },
    labelsTh: {
      exporter: "ผู้ส่งออก",
      consignee: "ผู้รับสินค้า",
      country: "ประเทศปลายทาง",
      invoice: "Invoice No.",
      route: "ท่าขนถ่าย",
      ref: "Reference No.",
    },
    table: {
      no: "No.",
      goods: "Description of Goods",
      hs: "HS Code",
      source: "Production Source",
      producedAt: "Production Date",
      qty: "Quantity",
    },
    tableTh: {
      no: "ลำดับ",
      goods: "ชื่อสินค้า",
      hs: "พิกัดศุลกากร",
      source: "แหล่งผลิต",
      producedAt: "วันที่ผลิต",
      qty: "จำนวน",
    },
    statement:
      "This is to certify that the above products were produced in areas which, according to the records of the Department of Disease Control, were free from reported outbreaks of communicable diseases on the date of production.",
    statementTh:
      "กรมควบคุมโรคขอรับรองว่า สินค้าตามรายการข้างต้นผลิตจากแหล่งผลิตที่ไม่มีรายงานการระบาดของโรคติดต่อ ณ วันที่ผลิต ตามข้อมูลของกรมควบคุมโรค",
    consigneeWithCountry: (name, country) => `${name} (${country})`,
    qr: "QR Code ตรวจสอบ",
    signedBy: "Digitally signed by",
    signedByTh: "ลงนามด้วยลายมือชื่อดิจิทัลโดย",
    officer: "Authorized Officer",
    officerTh: "เจ้าหน้าที่ผู้มีอำนาจลงนาม",
    division: "Division of General Communicable Diseases",
    divisionTh: "กองโรคติดต่อทั่วไป",
    watermark: "PREVIEW",
    // Preview ก่อนอนุมัติยังไม่มีเลขที่ — ระบบออกเลขตอนอนุมัติ (docs/design/v0.3.13-production-look.md ข้อ 10 P1)
    pendingNo: "ออกเลขที่เมื่ออนุมัติ",
  },

  snack: { close: "ปิด" },
};
