// ข้อความหน้าไม่พบหน้าที่ต้องการ (404) — หลังบ้าน /admin/* และเว็บไซต์ประชาสัมพันธ์ /portal/*
const description = "หน้านี้อาจถูกย้ายหรือยกเลิก หรือที่อยู่ไม่ถูกต้อง กรุณาตรวจสอบที่อยู่อีกครั้ง";

export const notFoundText = {
  title: "ไม่พบหน้าที่ต้องการ",
  icon: "far fa-compass",
  tone: "neutral",
  admin: {
    breadcrumb: [{ title: "ไม่พบหน้าที่ต้องการ" }],
    description: `${description} หรือเลือกเมนูทางซ้าย`,
    home: "กลับหน้าหลัก",
    back: "ย้อนกลับ",
  },
  portal: {
    description,
    home: "กลับหน้าแรก",
    news: "ข่าวประชาสัมพันธ์",
  },
};
