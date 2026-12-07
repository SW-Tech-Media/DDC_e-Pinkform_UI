// สร้างไฟล์ XML ของใบรับรองฯ ที่ออกแล้ว — ใช้ร่วมกันระหว่าง dialog ดูใบรับรองฯ (B-10) และเอกสารที่ออกแล้วในหน้าติดตามสถานะ (D12)
// โครงตาม docs/design/v0.3.13-production-look.md ข้อ 4 E8: <HealthCertificate> CertificateNo, ReferenceNo, InvoiceNo, IssueDate,
//   Exporter/Name, Exporter/TaxId, ConsigneeCountry, ItemCount, ELicensingStatus — ทุกค่าผ่าน escapeXml
// ชั่วคราวจนกว่าจะมี API: ระบบจริงใช้ XML ที่ลงลายมือชื่อดิจิทัลจาก backend (ข้อความเดียวกับที่ส่ง e-Licensing)
//   เมื่อมีแล้วให้ downloadCertificateXml ดึงไฟล์จาก API แล้วส่งให้ downloadBlob โดยหน้าจอยังเรียกฟังก์ชันนี้เหมือนเดิม
import { downloadXml, escapeXml, safeFileName } from "@/utils/download.js";
import { eLicensingStatuses } from "@/mocks/certificates.js";

// ชื่อไฟล์ของเอกสารรายฉบับ (ไม่มีนามสกุล) — "DDC-PF 69/012847" → "ใบรับรอง_DDC-PF-69-012847" (ใช้ทั้ง XML และชื่อไฟล์ PDF ตอนพิมพ์)
export const certificateFileBase = (certNo) => safeFileName(`ใบรับรอง_${String(certNo).replace(/[\s/]+/g, "-")}`);

/**
 * XML ของใบรับรองฯ 1 ฉบับ
 * @param {{ certNo: string, ref: string, invoice: string, sentAt: string, company: string, taxId: string, country: string, items: number, eLicensing: string }} cert
 *   รายการจาก mocks/certificates.js (certificates)
 */
export function certificateXml(cert) {
  const tag = (name, value, indent = "  ") => `${indent}<${name}>${escapeXml(value)}</${name}>`;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    "<HealthCertificate>",
    tag("CertificateNo", cert.certNo),
    tag("ReferenceNo", cert.ref),
    tag("InvoiceNo", cert.invoice),
    tag("IssueDate", cert.sentAt),
    "  <Exporter>",
    tag("Name", cert.company, "    "),
    tag("TaxId", cert.taxId, "    "),
    "  </Exporter>",
    tag("ConsigneeCountry", cert.country),
    tag("ItemCount", cert.items),
    tag("ELicensingStatus", eLicensingStatuses[cert.eLicensing]?.label ?? cert.eLicensing),
    "</HealthCertificate>",
    "",
  ].join("\n");
}

/**
 * ดาวน์โหลด XML ของใบรับรองฯ แล้วคืนชื่อไฟล์ (ใช้แสดง toast และบันทึก Audit)
 * @param {Parameters<typeof certificateXml>[0]} cert
 * @returns {string} ชื่อไฟล์ เช่น "ใบรับรอง_DDC-PF-69-012847.xml"
 */
export function downloadCertificateXml(cert) {
  const name = `${certificateFileBase(cert.certNo)}.xml`;
  downloadXml(name, certificateXml(cert));
  return name;
}
