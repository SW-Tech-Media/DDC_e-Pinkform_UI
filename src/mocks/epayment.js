// ข้อมูลจำลองหน้า B-26 · ตั้งค่า e-Payment และกระทบยอด (เสนอเพิ่ม — docs/requirements/epayment-settings.md)
// ผูกกับข้อมูลจริงของ Prototype: ธนาคาร (banks.js), รายการชำระ (payments.js), บัญชีธนาคาร DDC (master-data.js), CPA (cpa.js)
// หน้าจออ่านผ่าน useEpaymentStore() (stores/epayment.js) — การแก้ไขในรอบนี้เก็บใน store
// ชั่วคราวจนกว่าจะมี API: เลขแคตตาล็อก / อัตรา / โครงไฟล์ / เวลารับไฟล์เป็นค่าสมมติ รอคำตอบ Q-24 – Q-32
// ค่าลับ (Client Secret, รหัสผ่าน SFTP, SSH Private Key) ไม่อยู่ใน mock — มีเฉพาะวันที่ตั้งค่า (BR-EP-09)
import { banks } from "./banks.js";
import { payments } from "./payments.js";
import { masterRows } from "./master-data.js";
import { cpaList } from "./cpa.js";
import { MOCK_TODAY, addDaysIso, mockAt } from "@/utils/clock.js";

export { banks };

// เวลาอ้างอิงของ mock (ตรงกับ cpaNow / paymentToday)
export const epaymentNow = mockAt("11:30:00");
export const epaymentToday = MOCK_TODAY;
export const epaymentTomorrow = addDaysIso(MOCK_TODAY, 1);

// ลำดับธนาคารที่แสดง (A → B → C)
export const bankCodes = ["006", "014", "002"];

// สถานะการเชื่อมต่อใช้ชุดเดียวกับ B-23 (cpaStatuses) — active / testing / inactive
export const connectionModes = ["nsw", "direct", "api"];
export const environments = ["production", "test"];
export const channelKeys = ["mobile", "internet", "counter", "directDebit"];

export const bankAccounts = masterRows.bankAccounts;
export const accountByNo = Object.fromEntries(bankAccounts.map((a) => [a.accountNo, a]));
export const cpaById = Object.fromEntries(cpaList.map((c) => [c.id, c]));
// CPA ที่ผูกได้ = CPA ของธนาคาร (B-23)
export const bankCpaOptions = cpaList.filter((c) => c.partyId.startsWith("BANK-"));

// ---------- แท็บ 1 · การเชื่อมต่อธนาคาร ----------
// testOutcome = ผลที่การทดสอบรอบถัดไปจะได้ (จำลอง) · lastTest = ผลทดสอบล่าสุดที่บันทึกไว้
const conn = (bankCode, env, data) => ({ id: `${bankCode}-${env}`, bankCode, env, ...data });
const ok = (at, ms) => ({ result: "success", at, ms, message: "" });

export const connections = [
  conn("006", "production", {
    status: "active",
    mode: "nsw",
    cpaId: "DDC_BANK006_CPA_v2",
    billerId: "099400016455201",
    serviceCode: "DDCPF",
    accountNo: "067-6-01458-2",
    channels: ["mobile", "internet", "counter"],
    clientId: "",
    secretSetAt: null,
    contact: { name: "ฝ่ายสนับสนุน e-Payment ธนาคาร A", phone: "0 2000 0601", email: "epayment-support@bank-a.example" },
    lastTest: ok("2026-10-26T08:00:00+07:00", 420),
    testOutcome: { result: "success", ms: 420, message: "" },
  }),
  conn("014", "production", {
    status: "active",
    mode: "direct",
    cpaId: "DDC_BANK014_CPA_v2",
    billerId: "099400016455202",
    serviceCode: "DDCPF",
    accountNo: "098-2-33120-4",
    channels: ["mobile", "internet", "directDebit"],
    clientId: "",
    secretSetAt: null,
    contact: { name: "ฝ่ายสนับสนุน e-Payment ธนาคาร B", phone: "0 2000 1401", email: "epayment-support@bank-b.example" },
    lastTest: ok("2026-10-26T08:00:00+07:00", 388),
    testOutcome: { result: "success", ms: 388, message: "" },
  }),
  conn("002", "production", {
    status: "testing",
    mode: "api",
    cpaId: null,
    billerId: "099400016455203",
    serviceCode: "DDCPF",
    accountNo: "123-0-45678-9",
    channels: ["mobile", "internet"],
    clientId: "ddc-pinkforms-prod",
    secretSetAt: "2026-09-12T10:20:00+07:00",
    contact: { name: "ฝ่ายสนับสนุน e-Payment ธนาคาร C", phone: "0 2000 0201", email: "epayment-support@bank-c.example" },
    lastTest: { result: "fail", at: "2026-10-26T08:00:00+07:00", ms: 45000, message: "Timeout 45 วินาที" },
    testOutcome: { result: "fail", ms: 45000, message: "Timeout 45 วินาที" },
  }),
  conn("006", "test", {
    status: "testing",
    mode: "nsw",
    cpaId: "DDC_BANK006_CPA_v2",
    billerId: "099400016455291",
    serviceCode: "DDCPFT",
    accountNo: "067-6-01458-2",
    channels: ["mobile", "internet", "counter"],
    clientId: "",
    secretSetAt: null,
    contact: { name: "ทีมทดสอบระบบ ธนาคาร A", phone: "0 2000 0609", email: "uat-epayment@bank-a.example" },
    lastTest: ok("2026-10-24T14:10:00+07:00", 512),
    testOutcome: { result: "success", ms: 512, message: "" },
  }),
  conn("014", "test", {
    status: "testing",
    mode: "direct",
    cpaId: "DDC_BANK014_CPA_v2",
    billerId: "099400016455292",
    serviceCode: "DDCPFT",
    accountNo: "098-2-33120-4",
    channels: ["mobile", "internet", "directDebit"],
    clientId: "",
    secretSetAt: null,
    contact: { name: "ทีมทดสอบระบบ ธนาคาร B", phone: "0 2000 1409", email: "uat-epayment@bank-b.example" },
    lastTest: ok("2026-10-24T14:12:00+07:00", 470),
    testOutcome: { result: "success", ms: 470, message: "" },
  }),
  conn("002", "test", {
    status: "testing",
    mode: "api",
    cpaId: null,
    billerId: "099400016455293",
    serviceCode: "DDCPFT",
    accountNo: "123-0-45678-9",
    channels: ["mobile", "internet"],
    clientId: "ddc-pinkforms-uat",
    secretSetAt: "2026-08-30T15:05:00+07:00",
    contact: { name: "ทีมทดสอบระบบ ธนาคาร C", phone: "0 2000 0209", email: "uat-epayment@bank-c.example" },
    lastTest: { result: "none", at: null, ms: 0, message: "" },
    testOutcome: { result: "success", ms: 640, message: "" },
  }),
];

// ขั้นตอนทดสอบการเชื่อมต่อ (จำลอง) — ขั้นสุดท้ายคือขั้นที่ล้มเหลวเมื่อผลเป็น fail
export const bankTestSteps = ["network", "tls", "auth", "ping"];
export const sftpTestSteps = ["network", "hostKey", "auth", "list"];

// ตัวอย่าง Ref.1 / Ref.2 (TOR 4.4.4 (1)) = คำสั่งชำระล่าสุดในระบบ
export const refSample = { ref1: payments[0].ref1, ref2: payments[0].ref2 };

// ---------- แท็บ 2 · เลขแคตตาล็อก ----------
// used = เคยถูกใช้ในคำสั่งชำระแล้ว (BR-EP-06: ห้ามแก้เลข / อัตรา ห้ามลบ)
// สถานะคำนวณจาก enabled + ช่วงวันที่ (catalogStatusOf) ไม่เก็บเป็นค่าคงที่
export const catalogTypes = ["central", "regional", "sickFee"];
export const catalogUnits = ["perRequest", "perVisit"];
export const centralIssuer = "กองโรคติดต่อทั่วไป (ส่วนกลาง)";
// รายชื่อหน่วยงานส่วนภูมิภาครอ Q-25
export const regionalIssuers = [
  "ทุกหน่วยงานส่วนภูมิภาค",
  "สำนักงานป้องกันควบคุมโรคที่ 6 ชลบุรี",
  "สำนักงานป้องกันควบคุมโรคที่ 12 สงขลา",
];

const cat = (id, type, code, nameTh, nameEn, issuer, rate, unit, from, to, extra = {}) => ({
  id,
  type,
  code,
  nameTh,
  nameEn,
  issuer,
  rate,
  unit,
  from,
  to,
  accountNo: "067-6-01458-2",
  reference: "ประกาศกรมควบคุมโรค เรื่อง อัตราค่าธรรมเนียม ปีงบประมาณ 2570",
  enabled: true,
  used: false,
  updatedBy: "ประภาพร มั่นคง",
  updatedAt: "2026-10-20T16:42:00+07:00",
  ...extra,
});

export const catalogs = [
  cat(1, "central", "6902101", "ค่าธรรมเนียมใบรับรองฯ (Pinkform) – ส่วนกลาง", "Pinkform certificate fee – Central", centralIssuer, 300, "perRequest", "2026-10-01", null, {
    used: true,
  }),
  cat(2, "regional", "6902102", "ค่าธรรมเนียมใบรับรองฯ (Pinkform) – ส่วนภูมิภาค", "Pinkform certificate fee – Regional", regionalIssuers[0], 300, "perRequest", "2026-10-01", null, {
    accountNo: "123-0-45678-9",
  }),
  // สิ้นสุด 31/12/2569 เพราะ #5 เริ่มมีผล 01/01/2570 (BR-EP-06 ช่วงเวลาห้ามทับกัน)
  cat(3, "sickFee", "6902103", "ค่าป่วยการเจ้าหน้าที่", "Officer service allowance", "", 200, "perVisit", "2026-10-01", "2026-12-31", {
    accountNo: "123-0-45678-9",
  }),
  cat(4, "central", "6802101", "ค่าธรรมเนียมใบรับรองฯ (Pinkform) – ส่วนกลาง (ปีงบประมาณ 2568)", "Pinkform certificate fee – Central (FY2025)", centralIssuer, 300, "perRequest", "2025-10-01", "2026-09-30", {
    used: true,
    reference: "ประกาศกรมควบคุมโรค เรื่อง อัตราค่าธรรมเนียม ปีงบประมาณ 2568",
    updatedAt: "2025-09-22T10:15:00+07:00",
  }),
  cat(5, "sickFee", "7002103", "ค่าป่วยการเจ้าหน้าที่ (อัตราใหม่)", "Officer service allowance (new rate)", "", 250, "perVisit", "2027-01-01", null, {
    accountNo: "123-0-45678-9",
    updatedBy: "สุนิสา รุ่งเรือง",
    updatedAt: "2026-10-22T11:05:00+07:00",
  }),
  cat(6, "regional", "6902199", "ค่าธรรมเนียมใบรับรองฯ (Pinkform) – ส่วนภูมิภาค (ทดสอบ)", "Pinkform certificate fee – Regional (test)", regionalIssuers[1], 300, "perRequest", "2026-10-01", null, {
    accountNo: "123-0-45678-9",
    enabled: false,
    updatedAt: "2026-10-05T09:30:00+07:00",
  }),
];

// key สถานะ: upcoming (รอมีผล) / active / ended / disabled
export const catalogStatusOf = (c, today = epaymentToday) => {
  if (!c.enabled) return "disabled";
  if (c.from > today) return "upcoming";
  if (c.to && c.to < today) return "ended";
  return "active";
};

// เลขแคตตาล็อกที่ใช้กับรายการในไฟล์กระทบยอด (ทุกคำขอใน Prototype เป็นใบรับรองส่วนกลาง — G-23)
export const defaultCatalogCode = "6902101";

// ---------- แท็บ 3 · การตั้งค่ารับไฟล์ (ต่อธนาคาร) ----------
const sftp = (bankCode, slug, data = {}) => ({
  bankCode,
  enabled: true,
  direction: "inbound",
  protocol: "sftp",
  host: `sftp.bank-${slug}.example`,
  port: 22,
  inboundPath: "/outbound/ddc/recon",
  archivePath: "/outbound/ddc/archive",
  username: "ddc_pinkforms",
  authMethod: "key",
  passwordSetAt: null,
  keyFingerprint: "SHA256:vntGp34i/jbIqw4CucSvY5n+eYcHdBfxl4KWTm6asag",
  keySetAt: "2026-09-12T10:20:00+07:00",
  hostKeyFingerprint: "SHA256:pmr0tq/6OlBH9aAPKQQQmk+eLFT2HiLk8o7nlecq+nE",
  filePattern: "DDCPF_{BANK}_{YYYYMMDD}.csv",
  fileFormat: "csv",
  encoding: "utf8",
  pickupTime: "18:00",
  retryMinutes: 30,
  retryUntil: "21:00",
  schedule: "daily",
  lastTest: { result: "success", at: "2026-10-26T08:05:00+07:00", message: "พบ 1 ไฟล์" },
  testOutcome: { result: "success", message: "พบ 1 ไฟล์" },
  ...data,
});

export const sftpSettings = [
  sftp("006", "a"),
  sftp("014", "b", {
    keyFingerprint: "SHA256:uGiluAZ4IqAHgsNkPQ+H4ch/sf5WCLOTgLjIyjUQUag",
    hostKeyFingerprint: "SHA256:THIrxqciIo6qu41/lE2GbxubJqBpZVZW2yLAhMSqJDk",
  }),
  sftp("002", "c", {
    authMethod: "password",
    passwordSetAt: "2026-09-12T10:20:00+07:00",
    keyFingerprint: "",
    keySetAt: null,
    hostKeyFingerprint: "SHA256:mRZ00QLwTfvarX1odamwR5QAohJ8oty6EHK2xQeabOQ",
  }),
];

// ชื่อไฟล์ตามรูปแบบ เช่น DDCPF_{BANK}_{YYYYMMDD}.csv + 006 + 2026-10-26 → DDCPF_006_20261026.csv
export const fileNameFor = (pattern, bankCode, date) => pattern.replaceAll("{BANK}", bankCode).replaceAll("{YYYYMMDD}", date.replaceAll("-", ""));

// ---------- แท็บ 3 · ไฟล์กระทบยอด 20 – 26/10/2569 (spec หัวข้อ 5) ----------
// สถานะไฟล์: waiting / processing / matched / mismatched / missing / invalid / confirmed
// ผลรายรายการ: matched / amountMismatch / notInSystem / notInFile · การจัดการ: review / coordinating / resolved
export const fileStatusKeys = ["waiting", "processing", "matched", "mismatched", "missing", "invalid", "confirmed"];
export const handlingKeys = ["review", "coordinating", "resolved"];
export const resolutionKeys = ["bankResent", "adjustAtPayments", "duplicateRefund", "other"];

// รายการ "ชำระแล้ว" ของธนาคารในวันนั้น (BR-EP-01) — วันที่ชำระตามเวลาไทย
export const paidOn = (list, bankCode, date) => list.filter((p) => p.status === "paid" && p.bankCode === bankCode && p.paidAt.startsWith(date));
const sumOf = (list, key = "amount") => list.reduce((a, p) => a + (p[key] ?? 0), 0);
const bankRefOf = (p) => `BK${p.bankCode}${p.id.slice(3)}`;
const channelOf = (p) => (Number(p.id.slice(-1)) % 2 ? "internet" : "mobile");

// แถวรายการจากคำสั่งชำระในระบบ — bankAmount = null คือธนาคารไม่มีรายการนี้
export const reconItem = (p, bankAmount, result, extra = {}) => ({
  id: p.id,
  payId: p.id,
  requestNo: p.requestNo,
  ref1: p.ref1,
  ref2: p.ref2,
  catalogCode: defaultCatalogCode,
  bankRef: bankAmount === null ? "" : bankRefOf(p),
  channel: channelOf(p),
  // วันเวลาชำระตามที่ธนาคารแจ้งในไฟล์ (ใช้สร้างไฟล์ต้นฉบับของรอบ — recon-utils buildRoundFile) · รายการที่ระบบบันทึกว่าไม่สำเร็จใช้เวลาที่แจ้งผล
  paidAt: p.paidAt ?? p.failedAt ?? "",
  systemAmount: p.status === "paid" ? p.amount : null,
  systemStatus: p.status,
  bankAmount,
  result,
  handling: result === "matched" ? null : "review",
  resolution: null,
  note: "",
  handledBy: "",
  handledAt: null,
  ...extra,
});

// รายการที่ไม่ตรงตาม spec 5.2 (ข, ค, ง) — รายการอื่นของไฟล์ตรงทั้งหมด
const overrides = {
  // ข · ยอดธนาคาร 600.00 (สงสัยชำระซ้ำ) — รอตรวจสอบ
  PAY6910250172: { bankAmount: 600, result: "amountMismatch", extra: { handling: "review", note: "ธนาคารแจ้งยอด 600.00 บาท สงสัยชำระซ้ำ" } },
  // ค · ไม่พบในไฟล์ธนาคาร — แก้ไขแล้ว
  PAY6910240098: {
    bankAmount: null,
    result: "notInFile",
    extra: {
      handling: "resolved",
      resolution: "bankResent",
      note: "ธนาคารส่งไฟล์แก้ไข 25/10 10:15 พบรายการครบ",
      handledBy: "ประภาพร มั่นคง",
      handledAt: "2026-10-25T10:20:00+07:00",
    },
  },
};
// ง · รายการ "ไม่สำเร็จ" ของธนาคาร 002 วันที่ 25/10 แต่ธนาคารแจ้งรับเงินแล้ว — อยู่ระหว่างประสานธนาคาร
const failedC = payments.find((p) => p.status === "failed" && p.bankCode === "002" && p.failedAt?.startsWith("2026-10-25"));
const extraItems = {
  "002-2026-10-25": failedC
    ? [
        reconItem(failedC, failedC.amount, "notInSystem", {
          handling: "coordinating",
          note: "ธนาคารแจ้งรับเงินแล้ว แต่ระบบได้รับผลชำระไม่สำเร็จ — ส่งเรื่องให้ธนาคารตรวจสอบ",
          handledBy: "ประภาพร มั่นคง",
          handledAt: "2026-10-26T09:20:00+07:00",
        }),
      ]
    : [],
};

const P = "ประภาพร มั่นคง";
const S = "สุนิสา รุ่งเรือง";
const at = (date, time) => `${date}T${time}:00+07:00`;
const next = (date) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};
const confirmed = (date, time, by = P) => ({ status: "confirmed", confirmedBy: by, confirmedAt: at(next(date), time) });
const checksumOf = (id) => {
  // ค่าจำลองรูป SHA-256 (64 hex) คงที่ต่อไฟล์
  let h = 0;
  let out = "";
  for (let i = 0; i < 64; i += 1) {
    h = (h * 31 + id.charCodeAt(i % id.length) + i) % 16;
    out += h.toString(16);
  }
  return out;
};

// สถานะและเวลารับของแต่ละรอบ — ไม่ระบุ = ยืนยันกระทบยอดแล้ว รับผ่าน SFTP
const plan = {
  "2026-10-26": { "006": { status: "waiting" }, "014": { status: "waiting" }, "002": { status: "waiting" } },
  "2026-10-25": {
    "006": { status: "mismatched", time: "18:02" },
    "014": { status: "matched", time: "18:01" },
    "002": { status: "mismatched", time: "18:05" },
  },
  "2026-10-24": { "006": confirmed("2026-10-24", "09:10"), "014": confirmed("2026-10-24", "09:12"), "002": { ...confirmed("2026-10-24", "10:30"), time: "18:04" } },
  "2026-10-23": {
    "006": { status: "missing", attempts: 6 },
    "014": confirmed("2026-10-23", "09:05", S),
    "002": { status: "invalid", time: "18:03", invalidReason: { type: "count", header: 1, detail: 0 } },
  },
  "2026-10-22": {
    "006": confirmed("2026-10-22", "09:02"),
    "014": {
      ...confirmed("2026-10-22", "09:55", S),
      source: "manual",
      receivedAt: at("2026-10-23", "09:40"),
      uploadedBy: S,
      reason: "ธนาคารแจ้งระบบ SFTP ขัดข้อง ส่งไฟล์ทางอีเมล",
    },
    "002": confirmed("2026-10-22", "09:03"),
  },
  "2026-10-21": { "006": confirmed("2026-10-21", "09:15"), "014": confirmed("2026-10-21", "09:16"), "002": confirmed("2026-10-21", "09:17") },
  "2026-10-20": { "006": confirmed("2026-10-20", "09:08"), "014": confirmed("2026-10-20", "09:09"), "002": confirmed("2026-10-20", "09:10") },
};

const HAS_FILE = ["matched", "mismatched", "confirmed"];
const buildFile = (date, bankCode) => {
  const id = `${bankCode}-${date}`;
  const p = plan[date][bankCode];
  const pattern = sftpSettings.find((s) => s.bankCode === bankCode).filePattern;
  const system = paidOn(payments, bankCode, date);
  const hasFile = HAS_FILE.includes(p.status);
  const items = hasFile
    ? [
        ...system.map((pay) => {
          const o = overrides[pay.id];
          return o ? reconItem(pay, o.bankAmount, o.result, o.extra) : reconItem(pay, pay.amount, "matched");
        }),
        ...(extraItems[id] ?? []),
      ]
    : [];
  const inFile = items.filter((i) => i.bankAmount !== null);
  const received = hasFile || p.status === "invalid";
  return {
    id,
    date,
    bankCode,
    fileName: fileNameFor(pattern, bankCode, date),
    status: p.status,
    source: received ? p.source ?? "sftp" : null,
    receivedAt: received ? p.receivedAt ?? at(date, p.time ?? "18:02") : null,
    fileCount: hasFile ? inFile.length : p.invalidReason ? p.invalidReason.header : null,
    fileAmount: hasFile ? sumOf(inFile, "bankAmount") : null,
    systemCount: system.length,
    systemAmount: sumOf(system),
    checksum: received ? checksumOf(id) : "",
    sizeBytes: received ? 96 + inFile.length * 118 : 0,
    uploadedBy: p.uploadedBy ?? "",
    reason: p.reason ?? "",
    confirmedBy: p.confirmedBy ?? "",
    confirmedAt: p.confirmedAt ?? null,
    attempts: p.attempts ?? 0,
    invalidReason: p.invalidReason ?? null,
    versions: received ? 1 : 0,
    items,
  };
};

// ใหม่ → เก่า แล้วเรียงธนาคาร A → B → C
export const reconFiles = Object.keys(plan)
  .sort((a, b) => b.localeCompare(a))
  .flatMap((date) => bankCodes.map((code) => buildFile(date, code)));

// ---------- แท็บ 4 · กติกาและการแจ้งเตือน ----------
export const rules = {
  orderExpiryDays: 7,
  alertMissingFile: true,
  alertMismatch: true,
  alertConnectionFail: true,
  overdueDays: 3,
  channels: ["inApp", "email"],
  recipientGroups: ["finance", "it"],
  extraEmails: [],
  confirmFinancialChanges: true,
};

// ---------- ประวัติการแก้ไข (ต่อแท็บ) — ใหม่ → เก่า ----------
// รูปเดียวกับ Audit Log: { at, by, tab, action, target, changes: [{ field, before, after }], reason }
// action = key ใน epaymentText.history.actions · การแก้ไขในรอบนี้เพิ่มผ่าน store และบันทึก Audit Log (menu "epayment") ด้วย
const hist = (atIso, by, tab, action, target, changes = [], reason = "") => ({ at: atIso, by, tab, action, target, changes, reason });

export const editHistory = [
  hist("2026-10-26T09:20:00+07:00", P, "reconcile", "handle", "PAY6910250176 · รอบ 25/10/2569 ธนาคาร C", [
    { field: "สถานะการจัดการ", before: "รอตรวจสอบ", after: "อยู่ระหว่างประสานธนาคาร" },
  ], "ธนาคารแจ้งรับเงินแล้ว แต่ระบบได้รับผลชำระไม่สำเร็จ — ส่งเรื่องให้ธนาคารตรวจสอบ"),
  hist("2026-10-26T08:00:00+07:00", "ระบบ", "bank", "test", "002 · ธนาคาร C (Production)", [
    { field: "ผลทดสอบ", before: "สำเร็จ", after: "ล้มเหลว · Timeout 45 วินาที" },
  ]),
  hist("2026-10-25T10:30:00+07:00", P, "reconcile", "confirm", "รอบ 24/10/2569 · ธนาคาร C", [
    { field: "สถานะไฟล์", before: "พบรายการไม่ตรง", after: "ยืนยันกระทบยอดแล้ว" },
  ]),
  hist("2026-10-23T09:40:00+07:00", S, "reconcile", "upload", "DDCPF_014_20261022.csv · ธนาคาร B", [
    { field: "ที่มา", before: null, after: "อัปโหลดด้วยมือ" },
  ], "ธนาคารแจ้งระบบ SFTP ขัดข้อง ส่งไฟล์ทางอีเมล"),
  hist("2026-10-22T11:05:00+07:00", S, "catalog", "create", "7002103 · ค่าป่วยการเจ้าหน้าที่ (อัตราใหม่)", [
    { field: "อัตรา (บาท)", before: "200.00", after: "250.00" },
    { field: "วันที่มีผล", before: null, after: "01/01/2570" },
    { field: "วันที่สิ้นสุดของ 6902103", before: "ไม่กำหนด", after: "31/12/2569" },
  ], "ปรับอัตราค่าป่วยการตามประกาศกรมฯ ปี 2570"),
  hist("2026-10-20T16:42:00+07:00", P, "catalog", "update", "6902101 · ค่าธรรมเนียมใบรับรองฯ – ส่วนกลาง", [
    { field: "เอกสารอ้างอิง", before: "–", after: "ประกาศกรมควบคุมโรค เรื่อง อัตราค่าธรรมเนียม ปีงบประมาณ 2570" },
  ], "เพิ่มเลขประกาศอ้างอิงตามที่ฝ่ายกฎหมายแจ้ง"),
  hist("2026-10-12T15:10:00+07:00", "ธนกร ศรีสุข", "rules", "update", "กติกาและการแจ้งเตือน", [
    { field: "แจ้งเตือนรายการไม่ตรงค้างเกิน (วันทำการ)", before: "5", after: "3" },
  ]),
  hist("2026-09-12T10:20:00+07:00", "ธนกร ศรีสุข", "reconcile", "update", "การตั้งค่ารับไฟล์ · ธนาคาร A", [
    { field: "SSH Private Key", before: "••••••••", after: "มีการเปลี่ยนค่า" },
    { field: "เวลารับไฟล์", before: "17:30", after: "18:00" },
  ]),
  hist("2026-09-12T10:20:00+07:00", "ธนกร ศรีสุข", "bank", "update", "002 · ธนาคาร C (Production)", [
    { field: "Client Secret", before: "••••••••", after: "มีการเปลี่ยนค่า" },
  ], "ธนาคาร C ออก Client Secret ชุดใหม่สำหรับ Production"),
];
