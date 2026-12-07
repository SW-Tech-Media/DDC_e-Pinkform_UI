import { createVuetify } from "vuetify";
import { aliases, fa } from "vuetify/iconsets/fa-svg";
import { mdi } from "vuetify/iconsets/mdi";
import { th, en } from "vuetify/locale";
import "@mdi/font/css/materialdesignicons.css";
import "vuetify/styles";
import { VuetifyDateAdapter } from "vuetify/date/adapters/vuetify";
import { colors } from "@/design/tokens.js";
import { todayLocalDate } from "@/utils/clock.js";

// วันที่ "วันนี้" ของปฏิทิน (v-date-picker / DateField) = นาฬิกาของ Prototype (utils/clock.js) ไม่ใช่วันที่ของเครื่อง
//   ปฏิทินที่ยังไม่มีค่าเปิดที่เดือนของข้อมูลจำลอง และไฮไลต์วันนี้ตรงกับข้อมูล — adapter.date() ไม่มีอาร์กิวเมนต์ = เวลาปัจจุบัน
//   ใช้วันที่ตามเวลาไทย (ไม่ขึ้นกับ timezone ของเครื่อง) · ปฏิทินใช้เฉพาะวันที่ จึงคืนเที่ยงคืนของวันนั้น
class PrototypeDateAdapter extends VuetifyDateAdapter {
  date(value) {
    return value == null ? todayLocalDate() : super.date(value);
  }
}

// ช่องกรอกทุกชนิด: ขอบสี border-strong, โฟกัสสี primary
//   ขนาดมาตรฐานหลังบ้าน = compact (สูง control-md 40 px) · PortalLayout / AuthLayout ตั้ง comfortable (control-lg 48 px) ผ่าน v-defaults-provider
//   hideDetails "auto" = ไม่จองพื้นที่ใต้ช่องเมื่อไม่มีข้อความ error / hint · ห้ามใส่ density / :height ให้ช่องกรอกในหน้าเอง (components/README.md หัวข้อ "ขนาด control")
const field = { variant: "outlined", density: "compact", rounded: "lg", baseColor: "border-strong", color: "primary", hideDetails: "auto" };

// Portal / Auth (หน้าสัมผัส): ช่องกรอกสูง control-lg 48 px — PortalLayout / AuthLayout ส่งให้ v-defaults-provider
const touchField = { density: "comfortable" };
export const touchDefaults = {
  VTextField: touchField,
  VSelect: touchField,
  VTextarea: touchField,
  VAutocomplete: touchField,
  VCombobox: touchField,
  VFileInput: touchField,
};

export default createVuetify({
  theme: {
    defaultTheme: "light",
    themes: {
      light: { dark: false, colors: colors.light },
    },
  },
  icons: {
    defaultSet: "fa",
    aliases,
    sets: { fa, mdi },
  },
  date: { adapter: PrototypeDateAdapter },
  locale: {
    locale: "th",
    fallback: "en",
    messages: { th, en },
  },
  // ค่ามาตรฐานของ Component ทั้งระบบ (ตาม flamework.md)
  defaults: {
    // ความสูงปุ่มข้อความมาจาก main.css (--v-btn-height) ไม่ตั้ง height ที่นี่ เพราะจะทำให้ปุ่มไอคอนผิดรูป
    VBtn: { rounded: "lg" },
    VCard: { rounded: "xl", elevation: 0 },
    VTextField: field,
    VSelect: field,
    VTextarea: field,
    VAutocomplete: field,
    VCombobox: field,
    VFileInput: field,
    // สวิตช์หลังบ้าน = compact (สูง control-md 40 px เท่าช่องกรอก) · Portal ไม่ได้ override ใน touchDefaults (CookieTypeItem ใช้ compact เอง)
    VSwitch: { density: "compact" },
    VDialog: { scrollable: true },
  },
});
