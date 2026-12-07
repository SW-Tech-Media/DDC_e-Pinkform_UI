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
const field = { variant: "outlined", density: "default", rounded: "lg", baseColor: "border-strong", color: "primary" };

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
    VBtn: { rounded: "lg" },
    VCard: { rounded: "xl", elevation: 0 },
    VTextField: field,
    VSelect: field,
    VTextarea: field,
    VAutocomplete: field,
    VCombobox: field,
    VFileInput: field,
    VDialog: { scrollable: true },
  },
});
