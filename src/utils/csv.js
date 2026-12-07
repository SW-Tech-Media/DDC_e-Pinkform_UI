// สร้างไฟล์ CSV (UTF-8 + BOM ให้ Excel อ่านภาษาไทยได้) แล้วดาวน์โหลดในเบราว์เซอร์
// downloadCsv("ชื่อไฟล์.csv", ["หัวคอลัมน์", …], [[ค่า, …], …])
// รูปแบบค่า (docs/design/v0.3.13-production-look.md ข้อ 2.2): เงิน = ตัวเลขทศนิยม 2 ตำแหน่งไม่มีจุลภาค (เช่น amount.toFixed(2))
//   วันที่ = formatDate (พ.ศ.) แบบบนจอ · สถานะ = label ไม่ใช่ key · หัวคอลัมน์ = title ของตารางบนจอ (แทน \n ด้วยช่องว่าง) ไม่ส่งออกคอลัมน์ actions / view
import { downloadBlob } from "./download.js";

// กันสูตร (CSV / Formula injection): ข้อความที่ขึ้นต้นด้วย = + - @ Tab หรือ CR จะถูก Excel ตีความเป็นสูตร → เติม ' นำหน้า
//   ยกเว้นข้อความที่เป็นตัวเลขทั้งค่า (เช่น "-300.00", "+66") เพื่อให้ Excel คำนวณต่อได้ · ค่าชนิด number ไม่ต้องแปลง
const FORMULA_START = /^[=+\-@\t\r]/;
const NUMERIC = /^[-+]?\d+(\.\d+)?$/;
const guard = (s) => (FORMULA_START.test(s) && !NUMERIC.test(s) ? `'${s}` : s);

// ทุกชนิดค่าที่ไม่ใช่ number ผ่าน guard (เช่น array / object ที่ toString เป็นสูตร) · quote ค่าที่มี " , ; Tab หรือขึ้นบรรทัด
//   (; เป็นตัวคั่นของ Excel บางภาษา)
const cell = (v) => {
  const s = typeof v === "number" ? String(v) : guard(String(v ?? ""));
  return /[",;\t\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const toCsv = (headers, rows) => [headers, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");

export const downloadCsv = (filename, headers, rows) => {
  downloadBlob(filename, new Blob(["﻿", toCsv(headers, rows)], { type: "text/csv;charset=utf-8" }));
};
