// ข้อความหน้า B-13 · รายงานสรุป (TOR 4.4.6)
// headers[].format: text | date | number | money | percent | status (ใช้จัดรูปแบบในตารางและไฟล์ CSV)

export const reportsText = {
  breadcrumb: [{ title: "รายงาน" }, { title: "รายงานสรุป" }],
  title: "รายงานสรุป",
  description: "เลือกประเภทรายงานและช่วงวันที่ แสดงผล แล้วส่งออกเป็นไฟล์ CSV · บันทึกรายงานที่ใช้บ่อยไว้เรียกดูภายหลังได้",
  actions: {
    save: "บันทึกรายงานนี้",
    // ชื่อไฟล์ (ไม่มีนามสกุล) — from / to = fileStamp() → "รายงานค่าชำระบริการ_2569-10-01_ถึง_2569-10-26"
    file: (label, from, to) => `${label}_${from}_ถึง_${to}`,
    csvDone: (file) => `ส่งออก ${file} แล้ว`,
  },

  settings: {
    title: "ตั้งค่ารายงาน",
    type: "ประเภทรายงาน",
    range: "ช่วงวันที่",
    rangePlaceholder: "เลือกช่วงวันที่",
    submit: "แสดงรายงาน",
  },

  saved: {
    title: "รายงานที่บันทึกไว้",
    subtitle: (n) => `${n} รายงาน`,
    empty: "ยังไม่มีรายงานที่บันทึกไว้",
    open: "เปิดรายงาน",
    edit: "แก้ไข",
    delete: "ลบ",
    updated: (at) => `แก้ไขล่าสุด ${at}`,
    addTitle: "บันทึกรายงาน",
    editTitle: "แก้ไขรายงานที่บันทึกไว้",
    name: "ชื่อรายงาน",
    namePlaceholder: "เช่น สรุปค่าชำระบริการประจำเดือน",
    nameRequired: "กรุณาระบุชื่อรายงาน",
    added: (name) => `บันทึกรายงาน "${name}" แล้ว`,
    edited: (name) => `แก้ไขรายงาน "${name}" แล้ว`,
    deleteTitle: "ลบรายงานที่บันทึกไว้",
    deleteMessage: (name) => `ต้องการลบรายงาน "${name}" ใช่หรือไม่ การลบไม่กระทบข้อมูลในระบบ`,
    deleted: (name) => `ลบรายงาน "${name}" แล้ว`,
    loaded: (name) => `เปิดรายงาน "${name}"`,
  },

  preview: {
    noValue: "–",
    range: (from, to) => `ช่วงวันที่ ${from} – ${to}`,
    generatedAt: (at) => `ข้อมูล ณ ${at}`,
    rows: (n) => `${n} แถว`,
    chartTitle: "แผนภูมิ",
    tableTitle: "ตารางข้อมูล",
    total: "รวม",
    emptyTitle: "ไม่มีข้อมูลในช่วงวันที่ที่เลือก",
    emptyDescription: "ลองเลือกช่วงวันที่อื่น",
  },

  // ประเภทรายงาน — chart = { labelKey (ไม่ระบุ = แกนวันที่ รวมรายเดือนเมื่อเกิน 31 วัน), series: [{ key, name }] } · null = ไม่มีกราฟ
  types: {
    operators: {
      label: "รายงานผู้ประกอบการ",
      short: "ผู้ประกอบการ",
      icon: "far fa-building",
      tone: "teal",
      description: "จำนวนคำขอ ใบรับรองฯ และค่าบริการ แยกรายผู้ประกอบการ",
      headers: [
        { title: "เลขผู้เสียภาษี", key: "taxId", format: "text" },
        { title: "ชื่อผู้ประกอบการ", key: "name", format: "text" },
        { title: "ประเภท", key: "type", format: "text" },
        { title: "คำขอ", key: "requests", format: "number", align: "end" },
        { title: "ใบรับรองฯ", key: "certificates", format: "number", align: "end" },
        { title: "ค่าบริการ (บาท)", key: "amount", format: "money", align: "end" },
      ],
      totals: ["requests", "certificates", "amount"],
      chart: null,
    },
    fees: {
      label: "รายงานค่าชำระบริการ",
      short: "ค่าชำระบริการ",
      icon: "far fa-credit-card",
      tone: "green",
      description: "คำสั่งชำระเงิน (Bill Payment) และยอดรับชำระรายวัน",
      headers: [
        { title: "วันที่", key: "date", format: "date" },
        { title: "คำสั่งชำระ", key: "bills", format: "number", align: "end" },
        { title: "ชำระแล้ว", key: "paid", format: "number", align: "end" },
        { title: "รอชำระ", key: "pending", format: "number", align: "end" },
        { title: "ไม่สำเร็จ", key: "failed", format: "number", align: "end" },
        { title: "ยอดรับชำระ (บาท)", key: "amount", format: "money", align: "end" },
      ],
      totals: ["bills", "paid", "pending", "failed", "amount"],
      chart: { series: [{ key: "amount", name: "ยอดรับชำระ (บาท)" }] },
    },
    receipts: {
      label: "รายงานใบเสร็จรับเงิน",
      short: "ใบเสร็จรับเงิน",
      icon: "fas fa-file-invoice-dollar",
      tone: "blue",
      description: "จำนวนใบเสร็จที่ออก ลงนามดิจิทัล และยกเลิก รายวัน",
      headers: [
        { title: "วันที่", key: "date", format: "date" },
        { title: "ออกใบเสร็จ", key: "issued", format: "number", align: "end" },
        { title: "ลงนามแล้ว", key: "signed", format: "number", align: "end" },
        { title: "ยกเลิก", key: "cancelled", format: "number", align: "end" },
        { title: "จำนวนเงิน (บาท)", key: "amount", format: "money", align: "end" },
      ],
      totals: ["issued", "signed", "cancelled", "amount"],
      chart: { series: [{ key: "signed", name: "ลงนามแล้ว" }, { key: "cancelled", name: "ยกเลิก" }] },
    },
    countries: {
      label: "รายงานใบรับรองฯ ตามประเทศผู้รับสินค้า",
      short: "ใบรับรองฯ ตามประเทศ",
      icon: "fas fa-earth-asia",
      tone: "pink",
      description: "จำนวนใบรับรองฯ และรายการสินค้า แยกตามประเทศปลายทาง",
      headers: [
        { title: "ประเทศผู้รับสินค้า", key: "country", format: "text" },
        { title: "ใบรับรองฯ", key: "count", format: "number", align: "end" },
        { title: "รายการสินค้า", key: "items", format: "number", align: "end" },
        { title: "สัดส่วน (%)", key: "share", format: "percent", align: "end" },
      ],
      totals: ["count", "items"],
      chart: { labelKey: "country", series: [{ key: "count", name: "ใบรับรองฯ" }, { key: "items", name: "รายการสินค้า" }] },
    },
    daily: {
      label: "รายงานการชำระเงินประจำวันและกระทบยอด",
      short: "ชำระเงินและกระทบยอด",
      icon: "fas fa-scale-balanced",
      tone: "amber",
      description: "เทียบยอดระบบกับยอดที่ธนาคารแจ้ง แยกตามธนาคาร",
      headers: [
        { title: "ธนาคาร", key: "bank", format: "text" },
        { title: "รายการ", key: "count", format: "number", align: "end" },
        { title: "ยอดระบบ (บาท)", key: "system", format: "money", align: "end" },
        { title: "ยอดธนาคาร (บาท)", key: "bankAmount", format: "money", align: "end" },
        { title: "ผลต่าง (บาท)", key: "diff", format: "money", align: "end" },
        { title: "รอเทียบ (บาท)", key: "unmatched", format: "money", align: "end" },
        { title: "ผลกระทบยอด", key: "result", format: "status" },
      ],
      totals: ["count", "system", "bankAmount", "diff", "unmatched"],
      // คำอธิบายใต้ตาราง — ยอดระบบ = ยอดธนาคาร − ผลต่าง + รอเทียบ
      note: "ยอดธนาคารและผลต่างคิดเฉพาะวันที่ได้รับไฟล์ธนาคารที่เทียบได้ · \"รอเทียบ\" = ยอดระบบของวันที่ยังไม่มีไฟล์ (รอไฟล์ / ไม่ได้รับ / ผิดรูปแบบ) จึงได้ ยอดระบบ = ยอดธนาคาร − ผลต่าง + รอเทียบ · ผลต่างรวมของหลายวันอาจหักล้างกัน (เช่น วันหนึ่ง +300 อีกวัน −300 รวมเป็น 0) ดูรายวันที่ตั้งค่า e-Payment แท็บไฟล์กระทบยอด",
      chart: { labelKey: "bank", series: [{ key: "system", name: "ยอดระบบ (บาท)" }, { key: "bankAmount", name: "ยอดธนาคาร (บาท)" }] },
    },
  },

  // ผลกระทบยอด (format: status)
  statuses: {
    matched: { label: "ตรงกัน", tone: "success" },
    mismatch: { label: "ยอดไม่ตรง", tone: "danger" },
    resolved: { label: "ยืนยันแล้ว มีผลต่าง", tone: "info" },
    pending: { label: "รอไฟล์ธนาคาร", tone: "warning" },
  },
};
