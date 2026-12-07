// ตัวช่วยของหน้า B-23 · ตั้งค่า CPA — เลขเวอร์ชัน และอ่านไฟล์ CPA 2.0 (XML) ที่นำเข้า (E21)
// ชั่วคราวจนกว่าจะมี API: backend ตรวจไฟล์ CPA กับ XML Schema ของ OASIS และเก็บเวอร์ชันจริง — หน้าจออ่านเฉพาะค่าที่ต้องแสดงให้ยืนยัน

// รูปแบบเลขเวอร์ชันที่รับ: "2", "2.3", "2.0-rc1"
const VERSION = /^(\d+)(?:\.(\d+))?(?:-([0-9A-Za-z.]+))?$/;
export const isVersion = (v) => typeof v === "string" && VERSION.test(v);
const parts = (v) => {
  const [, major, minor = "0", pre] = VERSION.exec(v);
  return { major: Number(major), minor: Number(minor), pre };
};
// เทียบเวอร์ชัน: < 0 = a เก่ากว่า b · เวอร์ชันทดสอบ (มี -rc) เก่ากว่าเวอร์ชันจริงเลขเดียวกัน
export const compareVersion = (a, b) => {
  const x = parts(a);
  const y = parts(b);
  if (x.major !== y.major) return x.major - y.major;
  if (x.minor !== y.minor) return x.minor - y.minor;
  if (x.pre === y.pre) return 0;
  if (!x.pre) return 1;
  if (!y.pre) return -1;
  return x.pre < y.pre ? -1 : 1;
};

// เลขเวอร์ชันถัดไป: "2.3" → "2.4", "2.0-rc1" → "2.0" · รูปแบบไม่ถูกต้อง → "1.0"
export const nextVersion = (v) => {
  if (!isVersion(v)) return "1.0";
  const { major, minor, pre } = parts(v);
  return pre ? `${major}.${minor}` : `${major}.${minor + 1}`;
};

// เวอร์ชันของ CPA ที่นำเข้าทับรายการเดิม — ใช้เลขในไฟล์เมื่อรูปแบบถูกต้อง ใหม่กว่าเวอร์ชันปัจจุบัน และไม่เคยมีในประวัติ
// ไม่เช่นนั้น (รวมไฟล์ที่ระบุเวอร์ชันเก่ากว่า) = เลื่อนเป็นเวอร์ชันถัดไป เวอร์ชันจึงไม่ถอยหลัง
export const importedVersion = (existing, fileVersion) =>
  isVersion(fileVersion) &&
  (!isVersion(existing.version) || compareVersion(fileVersion, existing.version) > 0) &&
  !existing.history.some((h) => h.version === fileVersion)
    ? fileVersion
    : nextVersion(existing.version);

export const MAX_CPA_BYTES = 1024 * 1024;
export const isCpaFile = (file) => !!file && /\.xml$/i.test(file.name) && file.size <= MAX_CPA_BYTES;

// "PT60S" → 60 · ค่าอื่น → undefined
const seconds = (v) => {
  const m = /^PT(\d+)S$/i.exec(v?.trim() ?? "");
  return m ? Number(m[1]) : undefined;
};
const bool = (v) => (v == null || v === "" ? undefined : v.trim() === "true");

/**
 * อ่านข้อความ XML ของ CPA 2.0 (tp:CollaborationProtocolAgreement) — ไม่สนใจ namespace prefix
 * ฝั่ง Partner = PartyInfo ที่ PartyId ไม่ใช่ของ DDC (ownPartyId)
 * @returns {null | { cpaId, partyId, partyName?, endpoint, service?, actions, certificate?, version?, validTo?, retries?, interval?, timeout?, signature?, encryption? }}
 *   null = ไม่ใช่ CPA ที่ถูกต้อง (parse ไม่ผ่าน / ไม่พบ cpaid หรือ PartyId ของ Partner)
 */
export function parseCpaXml(text, ownPartyId) {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.getElementsByTagName("parsererror").length) return null;
  const root = doc.documentElement;
  const attr = (el, name) => (el ? ([...el.attributes].find((a) => a.localName === name)?.value ?? "").trim() : "");
  const within = (el, name) => [...el.getElementsByTagNameNS("*", name)];
  const textOf = (el, name) => within(el, name)[0]?.textContent.trim();

  const cpaId = attr(root, "cpaid");
  const partyIdsOf = (pi) => within(pi, "PartyId").map((e) => e.textContent.trim()).filter(Boolean);
  const partner = within(root, "PartyInfo").find((pi) => {
    const ids = partyIdsOf(pi);
    return ids.length && !ids.includes(ownPartyId);
  });
  if (!cpaId || !partner) return null;

  const endpointEl = within(partner, "Endpoint")[0] ?? within(root, "Endpoint")[0];
  const actionEls = [...partner.getElementsByTagName("*")].filter((el) => attr(el, "action"));
  return {
    cpaId,
    partyId: partyIdsOf(partner)[0],
    partyName: attr(partner, "partyName") || undefined,
    endpoint: attr(endpointEl, "uri"),
    service: textOf(partner, "Service") || undefined,
    actions: [...new Set(actionEls.map((el) => attr(el, "action")))],
    certificate: attr(within(partner, "Certificate")[0], "certId") || undefined,
    version: isVersion(attr(root, "version")) ? attr(root, "version") : undefined,
    validTo: textOf(root, "End")?.slice(0, 10) || undefined,
    // จำนวนครั้งต้องเป็นจำนวนเต็มไม่ติดลบ — ค่าอื่น (เช่น "abc") = ไม่ระบุ ใช้ค่าเดิม แทนที่จะเป็น NaN
    retries: /^\d+$/.test(textOf(root, "Retries") ?? "") ? Number(textOf(root, "Retries")) : undefined,
    interval: seconds(textOf(root, "RetryInterval")),
    timeout: seconds(textOf(root, "PersistDuration")),
    signature: bool(textOf(root, "SenderNonRepudiation")),
    encryption: bool(textOf(root, "SenderDigitalEnvelope")),
  };
}

// ---------- นำเข้า CPA: ตรวจค่า + สรุปการเปลี่ยนแปลง (กฎเดียวกับ CpaFormDialog) ----------
// ฟิลด์ที่ไฟล์เปลี่ยนได้ (ลำดับ = ลำดับในหน้าสรุปและ Audit) · ชื่อฟิลด์อยู่ใน cpaText.form
export const IMPORT_FIELDS = ["partyId", "service", "actions", "endpoint", "certificate", "validTo", "retries", "interval", "timeout", "signature", "encryption"];

// ค่าจากไฟล์ที่จะเขียนทับ (เฉพาะที่ไฟล์ระบุ) — ใช้ทั้งหน้าสรุปใน CpaImportDialog และการบันทึกใน CpaView ให้ตรงกัน
export const importPatch = (data) => {
  const patch = {};
  for (const key of IMPORT_FIELDS) {
    const v = data[key];
    if (v === undefined || v === "" || (Array.isArray(v) && !v.length)) continue;
    patch[key] = v;
  }
  return patch;
};

// ตรวจค่าที่นำเข้า — คืน key ของข้อความ error ใน cpaText.importDialog.invalid หรือ null
//   isNew = CPA ใหม่ (ต้องมี endpoint) · endpoint ต้องเป็น https:// · retries / interval / timeout ต้องมากกว่า 0
export const importError = (data, isNew) => {
  if (!data.endpoint && isNew) return "endpointRequired";
  if (data.endpoint && !/^https:\/\/[^\s]+$/i.test(data.endpoint)) return "endpointHttps";
  for (const key of ["retries", "interval", "timeout"]) if (data[key] !== undefined && !(data[key] > 0)) return key;
  return null;
};

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
// รายการที่เปลี่ยน [{ key, before, after }] — before = null เมื่อเป็น CPA ใหม่
export const importChanges = (existing, data) =>
  Object.entries(importPatch(data))
    .filter(([key, after]) => !existing || !same(existing[key], after))
    .map(([key, after]) => ({ key, before: existing ? (existing[key] ?? null) : null, after }));

// ปิดการลงลายมือชื่อ / การเข้ารหัส (จากเดิมเปิด หรือ CPA ใหม่ที่ปิด) — ต้องเตือนก่อนนำเข้า
export const weakenedSecurity = (changes) => changes.filter((c) => ["signature", "encryption"].includes(c.key) && c.after === false && c.before !== false).map((c) => c.key);

// บรรทัดของ CodeViewer → ข้อความ XML (ย่อหน้า 2 ช่อง) สำหรับคัดลอก / ดาวน์โหลด
export const linesToText = (lines) => lines.map((l) => `${"  ".repeat(l.indent ?? 0)}${l.text}`).join("\n");
