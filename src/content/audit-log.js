// ข้อความหน้า B-19 · ประวัติการใช้งาน (Audit Log) — TOR 4.1.15 (Figma ยังไม่มี — ออกแบบตามสไตล์ D15/D16)
import { formatNumber } from "@/utils/format.js";
import { common } from "@/content/common.js";

export const auditText = {
  breadcrumb: [{ title: "ผู้ดูแลระบบ" }, { title: "ประวัติการใช้งาน (Audit Log)" }],
  title: "ประวัติการใช้งาน (Audit Log)",
  description: "บันทึกว่าใครทำอะไร จากเครื่องใด เมื่อไร และข้อมูลก่อน – หลังแก้ไข สำหรับตรวจสอบย้อนหลัง",
  exportCsv: common.actions.exportCsv,
  // CSV 1 แถวต่อ 1 ฟิลด์ที่แก้ไข → แจ้งทั้งจำนวนรายการและจำนวนแถว: exported(23, 39) → "ส่งออกประวัติการใช้งาน 23 รายการ (39 แถว) แล้ว"
  exported: (n, lines) => `ส่งออกประวัติการใช้งาน ${formatNumber(n)} รายการ (${formatNumber(lines)} แถว) แล้ว`,
  // stamp = fileStamp() → "AuditLog_2569-10-26.csv"
  csvFile: (stamp) => `AuditLog_${stamp}.csv`,

  retention: {
    title: "ระบบเก็บ Log ไม่น้อยกว่า 90 วัน",
    body: (oldest, total) =>
      `ขยายระยะเวลาเก็บได้สูงสุด 2 ปีเมื่อมีคำสั่ง · ข้อมูลเก่าสุด ${oldest} · ทั้งหมด ${formatNumber(total)} รายการ · Log แก้ไขหรือลบไม่ได้`,
  },

  filters: {
    user: "ผู้ใช้",
    action: "ประเภทการกระทำ",
    menu: "เมนู",
    date: "ช่วงวันที่",
    datePlaceholder: "ทุกวัน",
    ip: "IP Address",
    ipPlaceholder: "เช่น 10.20.31",
    all: "ทั้งหมด",
  },

  headers: [
    { title: "วันเวลา", key: "at", sortable: false },
    { title: "ผู้ใช้", key: "user", sortable: false },
    { title: "IP / เครื่อง", key: "ip", sortable: false },
    { title: "เมนู", key: "menu", sortable: false },
    { title: "การกระทำ", key: "action", sortable: false },
    { title: "รายการ", key: "target", sortable: false },
    { title: "", key: "view", align: "center", sortable: false },
  ],
  resultCount: (n) => `พบ ${formatNumber(n)} รายการ`,
  view: "ดูรายละเอียด",
  // ใต้ชื่อรายการ: "แก้ไข n ฟิลด์" เฉพาะการกระทำ "แก้ไข" · การกระทำอื่น (ทดสอบ / อนุมัติ / อัปโหลด …) = จำนวนรายละเอียดที่บันทึก
  changed: (n) => `แก้ไข ${n} ฟิลด์`,
  recorded: (n) => `รายละเอียด ${n} รายการ`,
  noData: "ไม่พบประวัติที่ตรงกับเงื่อนไข",
  timeSuffix: "น.",

  // tone: StatusBadge
  actions: {
    login: { label: "เข้าสู่ระบบ", tone: "info" },
    loginFailed: { label: "เข้าสู่ระบบไม่สำเร็จ", tone: "danger" },
    logout: { label: "ออกจากระบบ", tone: "neutral" },
    view: { label: "ดูข้อมูล", tone: "neutral" },
    create: { label: "เพิ่ม", tone: "success" },
    update: { label: "แก้ไข", tone: "warning" },
    delete: { label: "ลบ", tone: "danger" },
    approve: { label: "อนุมัติ", tone: "success" },
    reject: { label: "ไม่อนุมัติ", tone: "danger" },
    undoApprove: { label: "ยกเลิกการอนุมัติ", tone: "warning" },
    sign: { label: "ลงนาม", tone: "accent" },
    resend: { label: "ส่งข้อความซ้ำ", tone: "info" },
    resetPin: { label: "รีเซ็ต PIN", tone: "warning" },
    accountLocked: { label: "ระงับบัญชี", tone: "danger" },
    unlock: { label: "ปลดล็อกบัญชี", tone: "success" },
    resendVerification: { label: "ส่งลิงก์ยืนยันอีเมลใหม่", tone: "info" },
    setPassword: { label: "ตั้งรหัสผ่าน", tone: "info" },
    resetPassword: { label: "รีเซ็ตรหัสผ่าน", tone: "warning" },
    export: { label: "ส่งออกข้อมูล", tone: "neutral" },
    // B-26 ตั้งค่า e-Payment (BR-EP-12)
    testConnection: { label: "ทดสอบการเชื่อมต่อ", tone: "info" },
    uploadFile: { label: "อัปโหลดไฟล์", tone: "info" },
    fetchFile: { label: "ดึงไฟล์", tone: "neutral" },
    confirmReconcile: { label: "ยืนยันกระทบยอด", tone: "success" },
    reopenReconcile: { label: "เปิดรอบกระทบยอดใหม่", tone: "danger" },
    download: { label: "ดาวน์โหลดไฟล์", tone: "neutral" },
  },

  // key เดียวกับเมนูใน Sidebar (content/navigation.js) — ทุกเมนูที่ส่งออก / ดาวน์โหลดไฟล์ต้องมีชื่อที่นี่ (audit.record(<key>, "export" | "download", ชื่อไฟล์))
  menus: {
    login: "เข้าสู่ระบบ",
    operators: "ทะเบียนผู้ประกอบการ",
    thnsw: "พิจารณาอนุมัติ THNSW",
    requests: "คำขอใบรับรองฯ",
    tracking: "ติดตามสถานะคำขอ",
    certificates: "ข้อมูลใบรับรองฯ",
    payments: "ติดตามการชำระเงิน",
    receipts: "ใบเสร็จรับเงิน",
    epayment: "ตั้งค่า e-Payment",
    outbreak: "พื้นที่โรคระบาด",
    masterData: "ข้อมูลหลักอื่น ๆ",
    reports: "รายงานสรุป",
    visitors: "รายงานผู้เข้าชม",
    content: "จัดการเนื้อหา",
    surveys: "แบบสอบถาม",
    users: "ผู้ใช้งานและสิทธิ์",
    ebxml: "ติดตาม ebXML",
    pki: "ใบรับรอง PKI",
    cpa: "ตั้งค่า CPA",
    api: "ติดตาม API",
    backofficeSync: "ส่งข้อมูลระบบงานภายใน",
    auditLog: "ประวัติการใช้งาน (Audit Log)",
  },

  detail: {
    title: "รายละเอียดประวัติการใช้งาน",
    subtitle: (id) => `Log ID ${id}`,
    fields: {
      at: "วันเวลา",
      user: "ผู้ใช้",
      ip: "IP Address",
      host: "ชื่อเครื่อง",
      device: "ระบบปฏิบัติการ / เบราว์เซอร์",
      menu: "เมนู",
      action: "การกระทำ",
      target: "รายการ",
    },
    diffTitle: "ข้อมูลก่อน – หลังแก้ไข",
    field: "ฟิลด์",
    before: "ข้อมูลเดิม",
    after: "ข้อมูลใหม่",
    empty: "–",
    noChanges: "รายการนี้ไม่มีการเปลี่ยนแปลงข้อมูล",
  },

  csv: {
    // ลำดับรายการ = ลำดับของ Log ในผลค้นหา (1, 2, …) — แถวของ Log เดียวกันได้ลำดับเดียวกัน เรียง / กรองใน Excel แล้วยังจัดกลุ่มกลับได้
    headers: ["ลำดับรายการ", "Log ID", "วันเวลา", "ผู้ใช้", "Username", "IP Address", "ชื่อเครื่อง", "อุปกรณ์", "เมนู", "การกระทำ", "รายการ", "ฟิลด์ที่แก้ไข", "ข้อมูลเดิม", "ข้อมูลใหม่"],
  },
};
