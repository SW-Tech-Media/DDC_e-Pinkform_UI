// สร้างไฟล์เอกสาร static ใน public/docs/ (เปิดดู / ดาวน์โหลดได้จริงจากหน้าระบบ) — ไม่มี dependency เพิ่ม
//   public/docs/portal/<ชื่อตาม mock>      ไฟล์แนบข่าว (mocks/portal-pages.js attachments.name) + เอกสารกฎหมาย (legalDocuments → "<title>.pdf")
//   public/docs/attachments/inv.pdf · pkl.pdf · src.jpg   เอกสารแนบคำขอ ตาม id ใน mocks/review.js (ใช้ร่วมทุกคำขอ)
// รัน: node scripts/build-docs.mjs (หลังเปลี่ยนชื่อไฟล์ใน mock) แล้ว commit ไฟล์ผลลัพธ์ — ไม่สร้างตอน build
// วิธีสร้าง: เขียน HTML (ฟอนต์และสีจาก Design Token) → Chrome headless --print-to-pdf / --screenshot (JPG แปลงด้วย sips ของ macOS)
//   เครื่องที่ไม่มี Chrome: เขียน PDF 1 หน้าแบบ ASCII (ชื่อไฟล์) เป็นทางสำรอง
// ชื่อไฟล์ .docx ใน mock สร้างเป็น .pdf (ชุด 6 ของ v0.3.13 เปลี่ยนชื่อใน mock ให้ตรง)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { colors, font } from "../src/design/tokens.js";

const OUT = "public/docs";
const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const hasChrome = existsSync(CHROME);
const tmp = mkdtempSync(join(tmpdir(), "pf-docs-"));
const c = colors.light;

// ---------- อ่านชื่อไฟล์จาก mock (อ่านเป็นข้อความ เพราะ mock ใช้ alias "@/" ที่ node import ตรงไม่ได้) ----------
const portalPages = readFileSync("src/mocks/portal-pages.js", "utf8");
const portalHome = readFileSync("src/mocks/portal.js", "utf8");
const dateOfNews = {};
for (const m of (portalHome + portalPages).matchAll(/id: "(N\d+)",[\s\S]*?date: "([\d-]+)"/g)) dateOfNews[m[1]] ??= m[2];

const portalDocs = [];
// ไฟล์แนบข่าว: หา id ข่าวที่อยู่ก่อน attachments (homeExtra ใช้ key N001: ส่วน moreNews ใช้ id: "N004")
const newsBlocks = portalPages.split(/\n(?=\s{2}(?:N\d+:|\{\s*\n\s*id: "N\d+"))/);
for (const block of newsBlocks) {
  const id = block.match(/(?:^|\s)(N\d+):/)?.[1] ?? block.match(/id: "(N\d+)"/)?.[1];
  for (const m of block.matchAll(/\{ name: "([^"]+)", size: "[^"]+" \}/g)) {
    portalDocs.push({ file: m[1].replace(/\.docx$/, ".pdf"), title: m[1].replace(/\.(pdf|docx)$/, ""), issuer: "กองโรคติดต่อทั่วไป กรมควบคุมโรค", date: dateOfNews[id] });
  }
}
const legal = portalPages.slice(portalPages.indexOf("export const legalDocuments"));
for (const m of legal.matchAll(/title: "([^"]+)",\s*issuer: "([^"]+)",\s*date: "([\d-]+)"/g)) {
  portalDocs.push({ file: `${m[1]}.pdf`, title: m[1], issuer: m[2], date: m[3] });
}

// ---------- HTML ----------
const thaiDate = (iso) => (iso ? new Intl.DateTimeFormat("th-TH", { dateStyle: "long" }).format(new Date(`${iso}T00:00:00`)) : "");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
const [h3, , ] = font.scale.h3;
const [bodySize, bodyLine] = font.scale["body-md"];
const [capSize] = font.scale.caption;
// width / pad: ใช้กับภาพ JPG (screenshot ไม่มีระยะขอบกระดาษจาก @page)
// title: <title> = ชื่อเอกสารใน metadata ของ PDF (ตัวดู PDF ของเบราว์เซอร์แสดงชื่อนี้ ไม่มี = แสดงชื่อไฟล์ HTML ชั่วคราว)
const page = (inner, { title = "", width = "210mm", pad = 0, mark = c.accent } = {}) => `<!doctype html><html lang="th"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
  @page { size: A4; margin: 18mm 20mm; }
  body { margin: 0; box-sizing: border-box; padding: ${pad}px; width: ${width}; font-family: ${font.family.replace("'Noto Sans Thai'", "'Noto Sans Thai', 'IBM Plex Sans Thai', 'Sukhumvit Set', Thonburi")}; color: ${c["text-primary"]}; font-size: ${bodySize}px; line-height: ${bodyLine}px; }
  .head { display: flex; align-items: center; gap: 12px; border-bottom: 2px solid ${c.accent}; padding-bottom: 12px; }
  .mark { width: 40px; height: 40px; border-radius: 10px; background: ${mark}; }
  .org { font-weight: 700; } .muted { color: ${c["text-secondary"]}; font-size: ${capSize + 2}px; }
  h1 { font-size: ${h3}px; line-height: 1.4; margin: 32px 0 8px; }
  table { border-collapse: collapse; width: 100%; margin-top: 20px; }
  th, td { border: 1px solid ${c["border-default"]}; padding: 8px 10px; text-align: left; vertical-align: top; }
  th { background: ${c["bg-subtle"] ?? c.surface}; width: 34%; font-weight: 600; }
  .foot { margin-top: 40px; color: ${c["text-tertiary"]}; font-size: ${capSize}px; }
</style></head><body>${inner}</body></html>`;

const header = (org, sub) => `<div class="head"><div class="mark"></div><div><div class="org">${esc(org)}</div><div class="muted">${esc(sub)}</div></div></div>`;

const portalHtml = (d) =>
  page(`${header("กรมควบคุมโรค กระทรวงสาธารณสุข", d.issuer)}
  <h1>${esc(d.title)}</h1>
  <table>
    <tr><th>หน่วยงานผู้ออก</th><td>${esc(d.issuer)}</td></tr>
    <tr><th>วันที่</th><td>${esc(thaiDate(d.date))}</td></tr>
  </table>
  <p style="margin-top:24px">เผยแพร่ทางเว็บไซต์ระบบ DDC e-Pinkforms เพื่อให้ผู้ประกอบการและผู้เกี่ยวข้องใช้ประกอบการยื่นคำขอใบรับรองแหล่งผลิตแหล่งกำเนิดอาหารปลอดโรค ฉบับเต็มที่มีผลทางกฎหมายให้ยึดตามที่ประกาศโดยหน่วยงานผู้ออก</p>
  <div class="foot">กองโรคติดต่อทั่วไป กรมควบคุมโรค · สายด่วนกรมควบคุมโรค 1422 · saraban@ddc.mail.go.th</div>`, { title: d.title });

// เอกสารแนบคำขอ (ข้อมูลตามคำขอ PF6910260003 ใน mocks/requests.js)
const exporter = "SIAM FRUIT EXPORT CO., LTD. (บริษัท สยามฟรุ๊ต เอ็กซ์ปอร์ต จำกัด)";
const attachments = [
  {
    file: "inv.pdf",
    html: page(`${header("SIAM FRUIT EXPORT CO., LTD.", "Bangkok, Thailand")}
    <h1>COMMERCIAL INVOICE</h1>
    <table>
      <tr><th>Invoice No.</th><td>INV-6910-1024</td></tr>
      <tr><th>Invoice Date</th><td>26 October 2026</td></tr>
      <tr><th>Seller / Exporter</th><td>${esc(exporter)}</td></tr>
      <tr><th>Country of Destination</th><td>Taiwan</td></tr>
      <tr><th>Description of Goods</th><td>Fresh Mango (GOLDEN MANGO) — 4 items</td></tr>
      <tr><th>Terms</th><td>FOB Laem Chabang</td></tr>
    </table>`, { title: "Commercial Invoice" }),
  },
  {
    file: "pkl.pdf",
    html: page(`${header("SIAM FRUIT EXPORT CO., LTD.", "Bangkok, Thailand")}
    <h1>PACKING LIST</h1>
    <table>
      <tr><th>Packing List No.</th><td>PL-6910-1024</td></tr>
      <tr><th>Invoice No.</th><td>INV-6910-1024</td></tr>
      <tr><th>Shipper</th><td>${esc(exporter)}</td></tr>
      <tr><th>Country of Destination</th><td>Taiwan</td></tr>
      <tr><th>Packages</th><td>Carton boxes · 4 items</td></tr>
    </table>`, { title: "Packing List" }),
  },
];
const sourceCert = page(
  `${header("กรมวิชาการเกษตร กระทรวงเกษตรและสหกรณ์", "Department of Agriculture")}
  <h1>หนังสือรับรองแหล่งผลิต (GAP)</h1>
  <table>
    <tr><th>ผู้ได้รับการรับรอง</th><td>บริษัท สยามฟรุ๊ต เอ็กซ์ปอร์ต จำกัด</td></tr>
    <tr><th>ประเภทการรับรอง</th><td>การปฏิบัติทางการเกษตรที่ดี (GAP) สำหรับพืช</td></tr>
    <tr><th>ชนิดพืช</th><td>มะม่วง</td></tr>
  </table>`,
  { title: "หนังสือรับรองแหล่งผลิต (GAP)", width: "794px", pad: 56, mark: c["primary"] },
);

// ---------- เขียนไฟล์ ----------
const minimalPdf = (text) => {
  const ascii = text.replace(/[^\x20-\x7E]/g, "?").replace(/[()\\]/g, "");
  const stream = `BT /F1 14 Tf 72 760 Td (${ascii}) Tj ET`;
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets = objs.map((o, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return out;
};

const chrome = (args, html) => {
  const src = join(tmp, "doc.html");
  writeFileSync(src, html);
  execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", `--user-data-dir=${join(tmp, "profile")}`, "--virtual-time-budget=3000", ...args, pathToFileURL(src).href], { stdio: "ignore" });
};

const writePdf = (path, html, fallbackTitle) => {
  if (hasChrome) chrome(["--no-pdf-header-footer", `--print-to-pdf=${path}`], html);
  else writeFileSync(path, minimalPdf(fallbackTitle));
};

mkdirSync(join(OUT, "portal"), { recursive: true });
mkdirSync(join(OUT, "attachments"), { recursive: true });
for (const d of portalDocs) writePdf(join(OUT, "portal", d.file), portalHtml(d), d.title);
for (const a of attachments) writePdf(join(OUT, "attachments", a.file), a.html, a.file);
if (hasChrome) {
  const png = join(tmp, "src.png");
  chrome(["--hide-scrollbars", "--window-size=794,1123", `--screenshot=${png}`], sourceCert);
  execFileSync("sips", ["-s", "format", "jpeg", png, "--out", join(OUT, "attachments", "src.jpg")], { stdio: "ignore" });
}
rmSync(tmp, { recursive: true, force: true });
console.log(`สร้าง ${portalDocs.length} ไฟล์ใน ${OUT}/portal และ ${attachments.length + (hasChrome ? 1 : 0)} ไฟล์ใน ${OUT}/attachments${hasChrome ? "" : " (ไม่มี Chrome: ใช้ PDF สำรอง และไม่ได้สร้าง src.jpg)"}`);
