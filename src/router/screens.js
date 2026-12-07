// ทะเบียนหน้าจอทั้งหมดของ Prototype — router และหน้ารวมหน้าจอ (/prototype) อ่านจากที่นี่
// figma = รหัสหน้าจอใน Figma · code = รหัสในรายการหน้าจอ (md/system-overview.md)
// design: false = ยังไม่มีใน Figma (แสดงเป็นป้ายใน /prototype)
// docTitle = ชื่อแท็บเบราว์เซอร์ของหน้าระบบ (ไม่มี = ชื่อเมนูใน Sidebar หรือ title) — ห้ามมีคำว่า Prototype / รหัสหน้าจอ
// permission = key เมนูในตารางสิทธิ์ (router/index.js อ่านจาก adminNav ให้อัตโนมัติ ระบุเองเฉพาะหน้าย่อยที่ไม่อยู่ใน Sidebar)
// hint = วิธีสาธิตกรณียกเว้น (ค่าตัวอย่าง / query string) แสดงใต้ชื่อหน้าจอในหน้ารวมหน้าจอเท่านั้น — ไม่แสดงบนหน้าระบบ
import { authText } from "@/content/auth.js";

export const screenGroups = [
  { key: "portal", title: "เว็บไซต์ประชาสัมพันธ์ (Portal)", icon: "fas fa-globe", tone: "teal" },
  { key: "auth", title: "เข้าสู่ระบบเจ้าหน้าที่", icon: "fas fa-lock", tone: "pink" },
  { key: "admin", title: "ระบบหลังบ้าน (Back Office)", icon: "fas fa-table-columns", tone: "blue" },
];

const view = {
  portalHome: () => import("@/views/portal/PortalHomeView.vue"),
  portalDashboard: () => import("@/views/portal/PortalDashboardView.vue"),
  portalOutbreak: () => import("@/views/portal/PortalOutbreakView.vue"),
  login: () => import("@/views/auth/LoginView.vue"),
  pin: () => import("@/views/auth/PinView.vue"),
  loginThaid: () => import("@/views/auth/ThaidLoginView.vue"),
  setPin: () => import("@/views/auth/SetPinView.vue"),
  adminHome: () => import("@/views/admin/AdminHomeView.vue"),
  operators: () => import("@/views/admin/OperatorsView.vue"),
  requests: () => import("@/views/admin/RequestsView.vue"),
  review: () => import("@/views/admin/RequestReviewView.vue"),
  tracking: () => import("@/views/admin/TrackingView.vue"),
  payments: () => import("@/views/admin/PaymentsView.vue"),
  outbreakAreas: () => import("@/views/admin/OutbreakAreasView.vue"),
  users: () => import("@/views/admin/UsersView.vue"),
  ebxml: () => import("@/views/admin/EbxmlView.vue"),
  pki: () => import("@/views/admin/PkiView.vue"),
  news: () => import("@/views/portal/NewsView.vue"),
  newsDetail: () => import("@/views/portal/NewsDetailView.vue"),
  laws: () => import("@/views/portal/LawsView.vue"),
  survey: () => import("@/views/portal/SurveyView.vue"),
  policy: () => import("@/views/portal/PolicyView.vue"),
  forgotPin: () => import("@/views/auth/ForgotPinView.vue"),
  forgotPassword: () => import("@/views/auth/ForgotPasswordView.vue"),
  thnsw: () => import("@/views/admin/ThnswView.vue"),
  certificates: () => import("@/views/admin/CertificatesView.vue"),
  receipts: () => import("@/views/admin/ReceiptsView.vue"),
  reports: () => import("@/views/admin/ReportsView.vue"),
  masterData: () => import("@/views/admin/MasterDataView.vue"),
  auditLog: () => import("@/views/admin/AuditLogView.vue"),
  visitors: () => import("@/views/admin/VisitorsView.vue"),
  content: () => import("@/views/admin/ContentView.vue"),
  surveys: () => import("@/views/admin/SurveysView.vue"),
  cpa: () => import("@/views/admin/CpaView.vue"),
  api: () => import("@/views/admin/ApiMonitorView.vue"),
  backofficeSync: () => import("@/views/admin/BackofficeSyncView.vue"),
  epayment: () => import("@/views/admin/EpaymentView.vue"),
  forbidden: () => import("@/views/admin/ForbiddenView.vue"),
};

const s = (group, name, path, component, title, figma = [], code = "", extra = {}) => ({
  group,
  name,
  path,
  component,
  title,
  figma,
  code,
  design: figma.length > 0,
  ...extra,
});

export const screens = [
  s("portal", "portal-home", "/portal", view.portalHome, "หน้าแรกเว็บไซต์", ["D01", "S01"], "P-01", { docTitle: "หน้าแรก" }),
  s("portal", "portal-news", "/portal/news", view.news, "ข่าวประชาสัมพันธ์", ["D33"], "P-04"),
  s("portal", "portal-news-detail", "/portal/news/:id", view.newsDetail, "รายละเอียดข่าว", ["D34"], "P-04", { example: { id: "1" } }),
  s("portal", "portal-dashboard", "/portal/dashboard", view.portalDashboard, "Dashboard สถิติใบรับรองฯ", ["D02"], "P-02", { docTitle: "Dashboard สถิติ" }),
  s("portal", "portal-outbreak", "/portal/outbreak", view.portalOutbreak, "ตรวจสอบพื้นที่โรคระบาด", ["D03", "S02"], "P-03"),
  s("portal", "portal-laws", "/portal/laws", view.laws, "กฎหมายและคู่มือที่เกี่ยวข้อง", ["D35"], "P-05", { docTitle: "กฎหมายและคู่มือ" }),
  s("portal", "portal-survey", "/portal/survey", view.survey, "แบบสอบถามความพึงพอใจ", ["D36"], "P-06"),
  s("portal", "portal-cookies", "/portal/cookies", view.policy, "นโยบายคุกกี้ / ความเป็นส่วนตัว", ["D37"], "P-07", { docTitle: "นโยบายคุกกี้และความเป็นส่วนตัว" }),

  s("auth", "admin-login", "/admin/login", view.login, "เข้าสู่ระบบ (Username / Password)", ["D04"], "B-01", {
    docTitle: "เข้าสู่ระบบ",
    hint: authText.demoHints.login,
  }),
  s("auth", "admin-pin", "/admin/login/pin", view.pin, "เข้าสู่ระบบ (PIN 6 หลัก)", ["D05"], "B-01.2", {
    docTitle: "ยืนยัน PIN",
    hint: authText.demoHints.pin,
  }),
  s("auth", "admin-login-thaid", "/admin/login/thaid", view.loginThaid, "เข้าสู่ระบบด้วย ThaID", ["D38"], "B-01.6", {
    docTitle: "เข้าสู่ระบบด้วย ThaID",
    proposed: true,
    hint: authText.demoHints.thaid,
  }),
  s("auth", "admin-forgot-pin", "/admin/forgot-pin", view.forgotPin, "ลืม PIN / ตั้ง PIN ใหม่", ["D39"], "B-01.4", {
    docTitle: "ลืม PIN",
    hint: authText.demoHints.forgotPin,
  }),
  s("auth", "admin-forgot-password", "/admin/forgot-password", view.forgotPassword, "ลืมรหัสผ่าน / ตั้งรหัสผ่านใหม่", ["D40"], "B-01.5", {
    docTitle: "ลืมรหัสผ่าน",
    proposed: true,
    hint: authText.demoHints.forgotPassword,
  }),
  s("auth", "admin-set-pin", "/admin/set-pin", view.setPin, "ยืนยันอีเมล ตั้งรหัสผ่านและ PIN", ["D06"], "B-01.3", {
    docTitle: "ตั้งรหัสผ่านและ PIN",
    hint: authText.demoHints.setPin,
  }),

  s("admin", "admin-home", "/admin", view.adminHome, "หน้าหลักเจ้าหน้าที่", ["D07", "D07f", "D07s", "D07a"], "B-02", {
    hint: "เปิดหน้าหลังบ้านจากหน้านี้ = เข้าสู่ระบบเป็น superadmin อัตโนมัติ (?as=superadmin) · สลับบัญชีได้ที่ชื่อผู้ใช้มุมขวาบน · ?as=<username> = สลับบัญชีผ่านลิงก์",
  }),
  s("admin", "admin-operators", "/admin/operators", view.operators, "ทะเบียนผู้ประกอบการ", ["D08"], "B-03"),
  s("admin", "admin-thnsw", "/admin/thnsw", view.thnsw, "พิจารณาอนุมัติ THNSW", ["D20"], "B-04"),
  s("admin", "admin-requests", "/admin/requests", view.requests, "คำขอใบรับรองฯ", ["D09", "D18"], "B-05"),
  s("admin", "admin-request-review", "/admin/requests/:ref", view.review, "พิจารณาคำขอ + Preview", ["D10", "D11", "D10w", "D10u", "D11r"], "B-06 / B-07", {
    docTitle: "พิจารณาคำขอ",
    example: { ref: "PF6910260003" },
    permission: "requests",
    hint: "?preview = เปิด Preview ใบรับรองฯ / คำสั่งชำระ · ?preview=complete = Checklist ครบ พร้อมอนุมัติ · เลขที่ไม่มีในระบบ = หน้าไม่พบคำขอ",
  }),
  s("admin", "admin-tracking", "/admin/tracking", view.tracking, "ติดตามสถานะคำขอ", ["D12"], "B-09"),
  s("admin", "admin-certificates", "/admin/certificates", view.certificates, "ข้อมูลใบรับรองฯ", ["D21"], "B-10"),
  s("admin", "admin-payments", "/admin/payments", view.payments, "ติดตามการชำระเงิน", ["D13"], "B-11"),
  s("admin", "admin-receipts", "/admin/receipts", view.receipts, "ใบเสร็จรับเงิน", ["D22"], "B-12"),
  s("admin", "admin-reports", "/admin/reports", view.reports, "รายงานสรุป", ["D31"], "B-13"),
  s("admin", "admin-outbreak-areas", "/admin/outbreak-areas", view.outbreakAreas, "ข้อมูลพื้นที่โรคระบาด", ["D14"], "B-14"),
  s("admin", "admin-master-data", "/admin/master-data", view.masterData, "ข้อมูลหลักอื่น ๆ", ["D25"], "B-15"),
  s("admin", "admin-users", "/admin/users", view.users, "ผู้ใช้งานและสิทธิ์", ["D15"], "B-16", {
    hint: "chaiwat.p = บัญชีที่ถูกระงับ ทดสอบปลดล็อกได้",
  }),
  s("admin", "admin-ebxml", "/admin/ebxml", view.ebxml, "ติดตามการรับ-ส่งข้อความ ebXML", ["D16"], "B-17"),
  s("admin", "admin-pki", "/admin/pki", view.pki, "จัดการใบรับรอง PKI", ["D17"], "B-18", { hint: "?env=test = ใบรับรองของระบบทดสอบ (ไม่ระบุ = Production) · สลับที่ปุ่มบนหน้าแล้ว query เปลี่ยนตาม" }),
  s("admin", "admin-audit-log", "/admin/audit-log", view.auditLog, "ประวัติการใช้งาน (Audit Log)", ["D24"], "B-19"),
  s("admin", "admin-visitors", "/admin/visitors", view.visitors, "รายงานผู้เข้าชมเว็บไซต์", ["D32"], "B-20"),
  s("admin", "admin-content", "/admin/content", view.content, "จัดการเนื้อหาเว็บไซต์", ["D23"], "B-21", { proposed: true }),
  s("admin", "admin-surveys", "/admin/surveys", view.surveys, "จัดการแบบสอบถามและผล", ["D26"], "B-22", { proposed: true }),
  s("admin", "admin-cpa", "/admin/cpa", view.cpa, "ตั้งค่า CPA / การเชื่อมต่อ ebMS", ["D27"], "B-23", {
    proposed: true,
    hint: "?id=<CPA ID> = เปิด XML ของ CPA นั้น (เช่น ?id=NSW_DDC_CPA_v2) · CPA ID ที่ไม่มีในระบบ = แจ้งว่าไม่พบ",
  }),
  s("admin", "admin-api", "/admin/api", view.api, "ติดตามการเชื่อมโยง API", ["D28"], "B-24", { proposed: true }),
  s("admin", "admin-forbidden", "/admin/forbidden", view.forbidden, "ไม่มีสิทธิ์เข้าใช้งาน", ["D19"], "B-00", {
    docTitle: "ไม่มีสิทธิ์เข้าใช้งาน",
    proposed: true,
  }),
  s("admin", "admin-backoffice-sync", "/admin/backoffice-sync", view.backofficeSync, "ส่งข้อมูลระบบงานภายใน DDC", ["D29"], "B-25", { proposed: true }),
  s("admin", "admin-epayment", "/admin/epayment", view.epayment, "ตั้งค่า e-Payment และกระทบยอด", ["D30"], "B-26", {
    proposed: true,
    hint:
      "แท็บ: ?tab=bank | catalog | reconcile | rules · สิทธิ์รายแท็บ: ?as=thanakorn.s (IT) / ?as=prapaporn.m (การเงิน) · ไฟล์สำหรับทดสอบอัปโหลด: แท็บกระทบยอด → อัปโหลดไฟล์ด้วยมือ → ดาวน์โหลดรูปแบบไฟล์ (Template) ระบบสร้างจากรายการชำระของรอบนั้น",
  }),
];

export const screenByName = Object.fromEntries(screens.map((x) => [x.name, x]));
