// ตรวจและเทียบไฟล์กระทบยอด (B-26 แท็บ 3) — โครงไฟล์เป็นสมมติฐานรอ spec ธนาคาร (Q-26)
//   H,<Biller ID>,<YYYYMMDD>,<จำนวนรายการ>,<ยอดรวม>
//   D,<ลำดับ>,<วันเวลาชำระ>,<เลขอ้างอิงธนาคาร>,<Ref.1>,<Ref.2>,<เลขแคตตาล็อก>,<จำนวนเงิน>,<ช่องทาง>
//   T,<จำนวนรายการ>,<ยอดรวม>
// ชั่วคราวจนกว่าจะมี API: ระบบจริง backend เป็นผู้ตรวจไฟล์ คำนวณ checksum และเทียบรายการ (BR-EP-01, BR-EP-10)
import { epaymentText } from "@/content/epayment.js";
import { defaultCatalogCode, paidOn, reconItem } from "@/mocks/epayment.js";
import { downloadText } from "@/utils/download.js";

// ใช้ตัวช่วยดาวน์โหลดกลาง (utils/download.js) — re-export ไว้ให้ component ในโฟลเดอร์นี้ import ที่เดียว
export { downloadText };

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_EXTENSIONS = [".csv", ".txt"];

export const extensionOf = (name) => (name.includes(".") ? name.slice(name.lastIndexOf(".")).toLowerCase() : "");

const AMOUNT = /^\d+(\.\d{1,2})?$/;
const COUNT = /^\d+$/;
const same = (a, b) => Math.abs(a - b) < 0.005;

// expected = { date: "YYYY-MM-DD" ของรอบที่เลือก, billerId ของธนาคารที่เลือก } — ไฟล์ของวัน / ธนาคารอื่นถือว่าผิดรูปแบบ (BR-EP-10)
// คืน { ok, error?: "structure" | "amount" | "biller" | "date" | "count" | "total" | "trailer", header, details }
export function parseReconFile(text, expected = {}) {
  const rows = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split(",").map((c) => c.trim()));
  const heads = rows.filter((r) => r[0] === "H");
  const trailers = rows.filter((r) => r[0] === "T");
  const raw = rows.filter((r) => r[0] === "D");
  const details = raw.map((r) => ({ seq: r[1], paidAt: r[2], bankRef: r[3], ref1: r[4], ref2: r[5], catalogCode: r[6], amount: Number(r[7]), channel: r[8] ?? "" }));
  const fail = (error, header = null) => ({ ok: false, error, header, details });
  const [head] = heads;
  const [trailer] = trailers;
  const numbersOk = (count, total) => COUNT.test(count ?? "") && AMOUNT.test(total ?? "");
  if (heads.length !== 1 || trailers.length !== 1 || head.length < 5 || trailer.length < 3 || rows.some((r) => !["H", "D", "T"].includes(r[0]))) return fail("structure");
  // จำนวนเงินรายรายการ: ตัวเลขทศนิยมไม่เกิน 2 ตำแหน่ง และมากกว่า 0 (ไม่รับค่าว่าง / ติดลบ)
  // ตรวจก่อนยอดรวมของ Header / Trailer — ไฟล์ที่มีจำนวนเงินติดลบ ยอดรวมก็ติดลบตาม ต้องแจ้งสาเหตุที่ต้นทาง (จำนวนเงินไม่ถูกต้อง)
  const header = { billerId: head[1], date: head[2], count: Number(head[3]), total: Number(head[4]) };
  if (raw.some((r) => !AMOUNT.test(r[7] ?? "") || Number(r[7]) <= 0)) return fail("amount", numbersOk(head[3], head[4]) ? header : null);
  if (!numbersOk(head[3], head[4]) || !numbersOk(trailer[1], trailer[2]) || details.some((d) => !d.ref1 || !d.ref2)) return fail("structure");
  if (expected.billerId && header.billerId !== expected.billerId) return fail("biller", header);
  if (expected.date && header.date !== expected.date.replaceAll("-", "")) return fail("date", header);
  if (header.count !== details.length) return fail("count", header);
  const total = details.reduce((a, d) => a + d.amount, 0);
  if (!same(total, header.total)) return fail("total", header);
  if (Number(trailer[1]) !== details.length || !same(Number(trailer[2]), total)) return fail("trailer", header);
  return { ok: true, header, details };
}

// เทียบรายการในไฟล์กับรายการ "ชำระแล้ว" ของธนาคารในวันนั้น — กุญแจ = รหัสธนาคาร + Ref.1 + Ref.2 + วันที่ชำระ (BR-EP-01)
// รายการระบบ 1 รายการจับคู่กับแถวในไฟล์ได้แถวเดียว — แถวที่ Ref.1 / Ref.2 ซ้ำ (ชำระซ้ำ) เป็นรายการไม่ตรง "ไม่พบในระบบ"
export function reconcile(details, payments, bankCode, date) {
  const system = paidOn(payments, bankCode, date);
  const key = (x) => `${x.ref1}|${x.ref2}`;
  const unmatched = new Map();
  system.forEach((p) => unmatched.set(key(p), [...(unmatched.get(key(p)) ?? []), p]));
  const items = details.map((d, i) => {
    const pay = unmatched.get(key(d))?.shift();
    if (pay) return reconItem(pay, d.amount, same(pay.amount, d.amount) ? "matched" : "amountMismatch", { bankRef: d.bankRef, channel: d.channel });
    // ธนาคารมีรายการ แต่ระบบไม่มีรายการ "ชำระแล้ว" เหลือให้จับคู่ — ถ้าพบคำสั่งชำระที่ Ref ตรงกันให้ผูกไว้เพื่อเปิดดูที่ B-11
    const other = payments.find((p) => p.bankCode === bankCode && key(p) === key(d));
    const duplicate = system.some((p) => key(p) === key(d));
    return {
      id: `${bankCode}-${date}-${i + 1}`,
      payId: other?.id ?? null,
      requestNo: other?.requestNo ?? "",
      ref1: d.ref1,
      ref2: d.ref2,
      catalogCode: d.catalogCode || defaultCatalogCode,
      bankRef: d.bankRef,
      channel: d.channel,
      paidAt: d.paidAt,
      systemAmount: null,
      systemStatus: other?.status ?? null,
      bankAmount: d.amount,
      result: "notInSystem",
      handling: "review",
      resolution: null,
      note: duplicate ? epaymentText.reconcile.duplicateNote : "",
      handledBy: "",
      handledAt: null,
    };
  });
  const missing = [...unmatched.values()].flat().map((p) => reconItem(p, null, "notInFile"));
  return [...items, ...missing];
}

// เขียนไฟล์ตามโครง H / D / T ข้างบน — details = [{ paidAt, bankRef, ref1, ref2, catalogCode, amount, channel }]
// headerCount ใช้เมื่อต้องคงจำนวนรายการใน Header ตามไฟล์เดิม (ไฟล์ผิดรูปแบบ "จำนวนไม่ตรง")
const writeReconFile = (billerId, date, details, headerCount = details.length) => {
  const total = details.reduce((a, d) => a + d.amount, 0).toFixed(2);
  const lines = [
    ["H", billerId, date.replaceAll("-", ""), headerCount, total],
    ...details.map((d, i) => ["D", i + 1, (d.paidAt ?? "").slice(0, 19), d.bankRef, d.ref1, d.ref2, d.catalogCode || defaultCatalogCode, d.amount.toFixed(2), d.channel || "mobile"]),
    ["T", details.length, total],
  ];
  return lines.map((l) => l.join(",")).join("\r\n");
};

// รูปแบบไฟล์ (Template) ของรอบที่เลือก — สร้างจากรายการ "ชำระแล้ว" ในระบบ ใช้ทดสอบอัปโหลดได้ทันที (ผลการเทียบ = ตรงกันทั้งหมด)
export function buildSampleFile(payments, bankCode, date, billerId) {
  const details = paidOn(payments, bankCode, date).map((p) => ({
    paidAt: p.paidAt,
    bankRef: `BK${bankCode}${p.id.slice(3)}`,
    ref1: p.ref1,
    ref2: p.ref2,
    catalogCode: defaultCatalogCode,
    amount: p.amount,
    channel: "mobile",
  }));
  return writeReconFile(billerId, date, details);
}

// เนื้อไฟล์ต้นฉบับของรอบ (ดาวน์โหลดจาก dialog ไฟล์รอบ)
// ไฟล์ที่อัปโหลดด้วยมือในรอบนี้ใช้เนื้อไฟล์ที่ผู้ใช้อัปโหลด (file.content) · ไฟล์อื่นสร้างจากรายการที่ธนาคารส่งมาในรอบนั้น (bankAmount ไม่ใช่ null)
// ชั่วคราวจนกว่าจะมี API: backend ส่งไฟล์ที่เก็บไว้จริง (GET ไฟล์กระทบยอดตาม id)
export function buildRoundFile(file, billerId) {
  if (file.content) return file.content;
  const details = file.items
    .filter((i) => i.bankAmount !== null)
    .map((i) => ({ ...i, amount: i.bankAmount }));
  return writeReconFile(billerId, file.date, details, file.invalidReason?.header ?? details.length);
}

// mime ตามนามสกุล — .csv ส่ง text/csv ส่วน .txt ใช้ค่าเริ่มต้นของ downloadText
export const downloadReconFile = (name, text) =>
  extensionOf(name) === ".csv" ? downloadText(name, text, "text/csv;charset=utf-8") : downloadText(name, text);

// SHA-256 ของเนื้อไฟล์ (hex) — ใช้ตรวจไฟล์ซ้ำ (BR-EP-10)
export async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  // ไม่มี Web Crypto (เปิดผ่าน http ที่ไม่ใช่ localhost) — ใช้ค่าคงที่ต่อเนื้อไฟล์แทนเพื่อให้ Prototype ทำงานต่อได้
  let h = 0;
  bytes.forEach((b) => (h = (h * 31 + b) >>> 0));
  return h.toString(16).padStart(8, "0").repeat(8);
}
