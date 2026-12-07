// แสดงค่าของ CPA เป็นข้อความ (หน้าสรุปการนำเข้า และ changes ใน Audit Log) — ข้อความอยู่ใน content/cpa.js
import { cpaText } from "@/content/cpa.js";

const t = cpaText.importDialog;
export const formatValue = (v) => {
  if (v === null || v === undefined || v === "") return t.none;
  if (typeof v === "boolean") return v ? t.on : t.off;
  if (Array.isArray(v)) return v.join(", ");
  return String(v);
};
