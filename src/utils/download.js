// ตัวช่วยสร้างไฟล์ให้ผู้ใช้ดาวน์โหลด / พิมพ์ — ใช้ร่วมทุกหน้า (ส่งออก CSV ใช้ downloadCsv ใน utils/csv.js ซึ่งเรียก downloadBlob ของไฟล์นี้)
// ชื่อไฟล์ตามแบบ <ชื่อชุดข้อมูล>_<พ.ศ.-MM-DD>.<ext> เช่น `คำขอใบรับรอง_${fileStamp()}.csv` (docs/design/v0.3.13-production-look.md ข้อ 1.3)
// ชั่วคราวจนกว่าจะมี API: ไฟล์ทั้งหมดสร้างจากข้อมูลบนจอฝั่งเบราว์เซอร์ — เมื่อ backend ส่งไฟล์ (PDF ลงนาม / XML ที่ลงลายมือชื่อ) ได้แล้ว
//   ให้เปลี่ยนไปใช้ downloadBlob(ชื่อไฟล์, blob จาก API) โดยหน้าจอยังเรียกฟังก์ชันชุดนี้เหมือนเดิม
import { todayIso } from "./clock.js";

/**
 * วันที่สำหรับต่อท้ายชื่อไฟล์ เป็นปี พ.ศ. — fileStamp() → "2569-10-26"
 * @param {string} [iso] วันที่ ISO "YYYY-MM-DD…" (ค่าเริ่มต้น = วันนี้ตามนาฬิกาของระบบ utils/clock.js)
 */
export const fileStamp = (iso = todayIso()) => {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${Number(y) + 543}-${m}-${d}`;
};

/**
 * แทนอักขระที่ใช้เป็นชื่อไฟล์ไม่ได้ (/ \ : * ? " < > |) ด้วย "-" — safeFileName("ใบรับรอง_DDC-PF 69/012847") → "ใบรับรอง_DDC-PF 69-012847"
 * และตัดอักขระควบคุม (U+0000–U+001F, U+007F) กับอักขระกำหนดทิศทาง (U+202A–U+202E, U+2066–U+2069) ที่ใช้ปลอมนามสกุลไฟล์ได้
 * @param {string} s
 */
export const safeFileName = (s) =>
  String(s ?? "")
    .replace(/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, "")
    .replace(/[/\\:*?"<>|]/g, "-")
    .trim();

/**
 * ดาวน์โหลด Blob เป็นไฟล์ (สร้าง <a download> คลิก แล้วคืนหน่วยความจำของ URL)
 * @param {string} filename ชื่อไฟล์ที่ผู้ใช้จะได้ (ผ่าน safeFileName ให้อัตโนมัติ)
 * @param {Blob} blob
 */
export function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: safeFileName(filename) });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/**
 * ดาวน์โหลดไฟล์ข้อความ (เช่น ไฟล์กระทบยอดของธนาคาร)
 * @param {string} filename
 * @param {string} text
 * @param {string} [mime] ค่าเริ่มต้น "text/plain;charset=utf-8" — ไฟล์ .csv ของธนาคารส่ง "text/csv;charset=utf-8"
 */
export function downloadText(filename, text, mime = "text/plain;charset=utf-8") {
  downloadBlob(filename, new Blob([text], { type: mime }));
}

/**
 * ดาวน์โหลด XML (เติม XML declaration ให้ถ้ายังไม่มี) — สร้างค่าในแท็กด้วย escapeXml เสมอ
 * @param {string} filename เช่น "ใบรับรอง_DDC-PF-69-012847.xml"
 * @param {string} xmlString
 */
export function downloadXml(filename, xmlString) {
  const body = String(xmlString ?? "").trimStart();
  const xml = body.startsWith("<?xml") ? body : `<?xml version="1.0" encoding="UTF-8"?>\n${body}`;
  downloadText(filename, xml, "application/xml;charset=utf-8");
}

/**
 * ดาวน์โหลด JSON (จัดย่อหน้า 2 ช่อง)
 * @param {string} filename
 * @param {unknown} obj
 */
export function downloadJson(filename, obj) {
  downloadText(filename, JSON.stringify(obj, null, 2), "application/json;charset=utf-8");
}

/**
 * ดาวน์โหลดไฟล์ static ของเว็บเดียวกัน (public/docs/…) โดยตั้งชื่อไฟล์ที่ผู้ใช้จะได้
 * ใช้คู่กับ docUrl — downloadStatic(docUrl("portal", doc.file), doc.file)
 * @param {string} url
 * @param {string} filename
 */
export function downloadStatic(url, filename) {
  const a = Object.assign(document.createElement("a"), { href: url, download: safeFileName(filename) });
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/**
 * URL ของไฟล์เอกสารใน public/docs/<folder>/<name> (รองรับชื่อภาษาไทย / ช่องว่าง)
 * folder ที่มี: "attachments" (inv.pdf · pkl.pdf · src.jpg ตาม id ของเอกสารแนบคำขอ) · "portal" (ไฟล์แนบข่าวและเอกสารกฎหมาย ชื่อตาม mock)
 * @param {"attachments"|"portal"} folder
 * @param {string} name
 */
export const docUrl = (folder, name) => `${import.meta.env?.BASE_URL ?? "/"}docs/${folder}/${encodeURIComponent(name)}`;

/**
 * escape ค่าที่จะใส่ใน XML (& < > " ') และตัดอักขระที่ XML 1.0 ไม่อนุญาต: ควบคุม U+0000–U+001F (คง Tab / LF / CR),
 * surrogate ที่ไม่มีคู่ และ U+FFFE / U+FFFF
 * @param {unknown} s
 */
export const escapeXml = (s) =>
  String(s ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "")
    .replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);

// งานพิมพ์ที่ยังค้างอยู่ (ยังไม่ได้ afterprint) — router เรียก cancelPrint() ตอนเปลี่ยนหน้า เพื่อไม่ให้สำเนา / class pf-printing ค้างไปหน้าอื่น
let pendingRestore = null;
export const cancelPrint = () => pendingRestore?.();

/**
 * พิมพ์ / บันทึก PDF เฉพาะเอกสารหนึ่งชิ้นบนหน้า (เช่น CertificatePreview ใน dialog หรือแม่แบบที่ซ่อนไว้ด้วย .pf-print-only)
 * - document.title ระหว่างพิมพ์ = safeFileName(title) → เบราว์เซอร์ใช้เป็นชื่อไฟล์ PDF
 * - คัดลอก el ไปวางเป็นลูกของ <body> (ติด attribute data-print-target) แล้วใส่ class pf-printing ที่ <body>
 *   CSS ใน main.css ซ่อนส่วนอื่นทั้งหมดตอนพิมพ์ — ใช้สำเนาเพื่อให้เอกสารใน dialog (position: fixed / scroll) พิมพ์ได้ครบทุกหน้า
 * - คืนค่าทั้งหมดเมื่อเกิด afterprint (คืนฟังก์ชัน restore ให้เรียกเองได้ เช่น ในการทดสอบที่ stub window.print)
 * @param {HTMLElement|{ $el: HTMLElement }} el element หรือ component ref
 * @param {{ title?: string }} [options] title = ชื่อไฟล์ PDF ไม่มีนามสกุล เช่น "ใบรับรอง_DDC-PF-69-012847"
 * @returns {() => void} restore
 */
export function printElement(el, { title } = {}) {
  const source = el?.$el ?? el;
  if (!(source instanceof HTMLElement)) return () => {};
  pendingRestore?.(); // งานพิมพ์ก่อนหน้าที่ยังค้าง คืนสภาพก่อนเริ่มงานใหม่

  const prevTitle = document.title;
  // ใช้ class ของธีม (v-theme--light, v-locale--is-ltr) ให้สำเนาได้สีและทิศทางตัวอักษรเหมือนบนจอ
  const themeClasses = [...(document.querySelector(".v-application")?.classList ?? [])].filter((c) => /^v-(theme|locale)--/.test(c));
  const root = document.createElement("div");
  root.className = ["pf-print-root", ...themeClasses].join(" ");
  const copy = source.cloneNode(true);
  copy.setAttribute("data-print-target", "");
  root.appendChild(copy);
  document.body.appendChild(root);
  document.body.classList.add("pf-printing");
  if (title) document.title = safeFileName(title);

  let done = false;
  const restore = () => {
    if (done) return;
    done = true;
    if (pendingRestore === restore) pendingRestore = null;
    window.removeEventListener("afterprint", restore);
    document.title = prevTitle;
    document.body.classList.remove("pf-printing");
    root.remove();
  };
  pendingRestore = restore;
  window.addEventListener("afterprint", restore);
  window.print();
  return restore;
}
