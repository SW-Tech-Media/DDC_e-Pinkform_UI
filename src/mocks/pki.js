// ข้อมูลจำลองหน้า D17 · จัดการใบรับรองอิเล็กทรอนิกส์ (PKI) (ตาม Figma node 22:5813)
// ชั่วคราวจนกว่าจะมี API: backend / Certificate Agent เป็นผู้ตรวจ OCSP และเก็บใบรับรองแยกตามสภาพแวดล้อม
import { MOCK_TODAY, mockAt } from "@/utils/clock.js";

export const pkiToday = MOCK_TODAY;
export const pkiNow = mockAt("11:20:00", { zone: false });
export const nearExpiryDays = 30;

// ประเภทใบรับรอง → แท็บ (organization แสดงเฉพาะแท็บ "ทั้งหมด")
export const certCategories = ["signer", "partner", "ssl"];

// สภาพแวดล้อมของใบรับรอง — production = ระบบใช้งานจริง (ค่าเริ่มต้น) · test = ระบบทดสอบ (เปิดด้วย ?env=test)
export const pkiEnvs = ["production", "test"];

// checkedAt = เวลาที่ตรวจสถานะผ่าน OCSP ครั้งล่าสุด (Certificate Agent ตรวจตามรอบ) — กด "ตรวจสอบสถานะใหม่" แล้วอัปเดต
// ชื่อ CA (DDC Issuing CA G2 / DDC Test CA G2) เป็นชื่อสมมติ รอยืนยัน CA ที่ใช้จริง (Q-v313-1)
const prod = (c) => ({ env: "production", checkedAt: pkiNow, ...c });
const test = (c) => ({ env: "test", checkedAt: mockAt("11:15:00", { zone: false }), ...c });

export const certificates = [
  prod({
    id: 1,
    subject: "CN=DDC e-Pinkforms Organization",
    type: "Organization (ลงนามระบบ)",
    category: "organization",
    issuer: "DDC Issuing CA G2",
    serial: "4F:2A:91:0C",
    validFrom: "2026-03-14",
    expiresOn: "2028-03-14",
    ocsp: "good",
    keyUsage: "Digital Signature, Non-Repudiation",
    fingerprint: "A1:3C:9E:52:…:7D:04",
  }),
  prod({
    id: 2,
    subject: "CN=Wipawan Thongdee (Authorized Signer)",
    type: "Signer (ผู้มีอำนาจลงนาม)",
    category: "signer",
    issuer: "DDC Issuing CA G2",
    serial: "7B:11:E4:5D",
    validFrom: "2024-11-16",
    expiresOn: "2026-11-16",
    ocsp: "good",
    keyUsage: "Digital Signature, Non-Repudiation",
    fingerprint: "5E:88:0B:C1:…:2A:9F",
  }),
  prod({
    id: 3,
    subject: "CN=Finance Officer Signer",
    type: "Signer (ใบเสร็จรับเงิน)",
    category: "signer",
    issuer: "DDC Issuing CA G2",
    serial: "7B:11:E4:6A",
    validFrom: "2024-11-20",
    expiresOn: "2026-11-20",
    ocsp: "good",
    keyUsage: "Digital Signature",
    fingerprint: "C4:17:6D:E0:…:51:3B",
  }),
  prod({
    id: 4,
    subject: "CN=gw-ebms.ddc.example",
    type: "SSL Certificate (ebMS Gateway)",
    category: "ssl",
    issuer: "Public SSL CA",
    serial: "02:9C:44:A1",
    validFrom: "2026-06-30",
    expiresOn: "2027-06-30",
    ocsp: "good",
    keyUsage: "Server Authentication",
    fingerprint: "0D:B2:7A:19:…:E6:C8",
  }),
  prod({
    id: 5,
    subject: "CN=pki.ddc.example",
    type: "SSL Certificate (PKI Server)",
    category: "ssl",
    issuer: "Public SSL CA",
    serial: "02:9C:44:A2",
    validFrom: "2026-06-30",
    expiresOn: "2027-06-30",
    ocsp: "good",
    keyUsage: "Server Authentication",
    fingerprint: "9F:40:C3:8B:…:12:D7",
  }),
  prod({
    id: 6,
    subject: "CN=Thailand NSW Gateway",
    type: "Partner (NSW)",
    category: "partner",
    issuer: "Partner CA",
    serial: "11:0E:7F:3B",
    validFrom: "2026-01-09",
    expiresOn: "2028-01-09",
    ocsp: "good",
    keyUsage: "Digital Signature, Key Encipherment",
    fingerprint: "73:AE:05:D9:…:6B:F1",
  }),
  prod({
    id: 7,
    subject: "CN=Bank 014 ePayment",
    type: "Partner (ธนาคาร)",
    category: "partner",
    issuer: "Partner CA",
    serial: "5E:A0:2D:90",
    validFrom: "2025-05-27",
    expiresOn: "2027-05-27",
    ocsp: "good",
    keyUsage: "Digital Signature, Key Encipherment",
    fingerprint: "E2:5C:91:4F:…:08:A3",
  }),
  // ---------- ระบบทดสอบ (Test) ----------
  test({
    id: 101,
    subject: "CN=DDC e-Pinkforms Organization (Test)",
    type: "Organization (ลงนามระบบ)",
    category: "organization",
    issuer: "DDC Test CA G2",
    serial: "6C:10:3A:01",
    validFrom: "2026-01-05",
    expiresOn: "2027-01-05",
    ocsp: "good",
    keyUsage: "Digital Signature, Non-Repudiation",
    fingerprint: "3B:7E:21:A0:…:C9:15",
  }),
  test({
    id: 102,
    subject: "CN=UAT Authorized Signer (Test)",
    type: "Signer (ผู้มีอำนาจลงนาม)",
    category: "signer",
    issuer: "DDC Test CA G2",
    serial: "6C:10:3A:2F",
    validFrom: "2025-11-10",
    expiresOn: "2026-11-09",
    ocsp: "good",
    keyUsage: "Digital Signature, Non-Repudiation",
    fingerprint: "8D:02:F4:6B:…:17:E2",
  }),
  test({
    id: 103,
    subject: "CN=gw-ebms-uat.ddc.example",
    type: "SSL Certificate (ebMS Gateway ทดสอบ)",
    category: "ssl",
    issuer: "DDC Test CA G2",
    serial: "6C:10:3B:44",
    validFrom: "2026-04-01",
    expiresOn: "2027-04-01",
    ocsp: "good",
    keyUsage: "Server Authentication",
    fingerprint: "F0:59:8E:33:…:4A:B6",
  }),
  test({
    id: 104,
    subject: "CN=Thailand NSW Gateway (UAT)",
    type: "Partner (NSW ทดสอบ)",
    category: "partner",
    issuer: "Partner Test CA",
    serial: "21:9A:0D:7C",
    validFrom: "2026-02-15",
    expiresOn: "2027-02-15",
    ocsp: "unknown",
    keyUsage: "Digital Signature, Key Encipherment",
    fingerprint: "1E:C4:B7:52:…:90:6D",
  }),
];

// วันเวลาที่ระบบส่งอีเมลแจ้งเตือนครั้งล่าสุด
export const lastAlertAt = mockAt("08:00:00", { zone: false });

// ค่าเริ่มต้นของแผง "ตั้งค่าการแจ้งเตือน"
export const alertSettings = {
  lead: 30,
  leadUnit: "day",
  frequency: "week",
  email: true,
  soap: true,
  emailTo: "it-pinkforms@ddc.example",
  interval: 5,
  intervalUnit: "minute",
  ocspUrl: "http://ocsp.ca-example.th",
};

// ระบบลูกข่าย (Agent) แยกตามสภาพแวดล้อม
export const agents = [
  { id: "ebms", env: "production", name: "Certificate Agent – ebMS Gateway", host: "gw-ebms (Production)", syncedAt: "11:20:00", online: true },
  { id: "app", env: "production", name: "Certificate Agent – Application", host: "app-pinkforms (Production)", syncedAt: "11:20:00", online: true },
  { id: "signer", env: "production", name: "Signature Agent – ผู้ลงนาม", host: "Signer / Issuer", syncedAt: "11:19:58", online: true },
  { id: "ebms-uat", env: "test", name: "Certificate Agent – ebMS Gateway", host: "gw-ebms-uat (Test)", syncedAt: "11:15:00", online: true },
  { id: "app-uat", env: "test", name: "Certificate Agent – Application", host: "app-pinkforms-uat (Test)", syncedAt: "10:42:10", online: false },
];
