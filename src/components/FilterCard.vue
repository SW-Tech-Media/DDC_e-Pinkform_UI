<script setup>
// แผงตัวกรองเหนือตาราง — ใส่ช่องกรอกใน slot (ใช้ <v-col> ได้เลย) แล้วกด ค้นหา / ล้าง
// ทุก control สูง control-md 40 px (ค่า default ของระบบ) ขอบบนและล่างของช่องกับปุ่มจึงตรงกัน — หน้าไม่ต้องใส่ density / :height / hide-details เอง
// ช่องกรอกใน slot ไม่แสดงข้อความใต้ช่อง (hideDetails) เพื่อไม่ให้แถวเบี้ยว ถ้าเงื่อนไขค้นหาผิดให้แสดง AlertBox เหนือแถบนี้
// จอ < md: ปุ่มค้นหา / ล้างกว้างเท่ากันคนละครึ่งแถว ต่อจากช่องสุดท้าย
import { useDisplay } from "vuetify";
import SecondaryButton from "./SecondaryButton.vue";
import { common } from "@/content/common.js";

defineProps({
  showReset: { type: Boolean, default: true },
});
defineEmits(["search", "reset"]);
const { mdAndUp } = useDisplay();

const fieldDefaults = { hideDetails: true };
const defaults = {
  VTextField: fieldDefaults,
  VSelect: fieldDefaults,
  VAutocomplete: fieldDefaults,
  VCombobox: fieldDefaults,
  VFileInput: fieldDefaults,
};
</script>

<template>
  <v-card class="pf-bordered pa-5 mb-6">
    <v-form @submit.prevent="$emit('search')">
      <v-defaults-provider :defaults="defaults">
        <v-row dense align="end">
          <slot />
          <v-col cols="12" md="auto" class="ga-2" :class="mdAndUp ? 'd-flex' : 'filter-card__actions--fill'">
            <v-btn type="submit" color="primary" prepend-icon="fas fa-magnifying-glass">
              {{ common.actions.search }}
            </v-btn>
            <SecondaryButton v-if="showReset" @click="$emit('reset')">
              {{ common.actions.reset }}
            </SecondaryButton>
          </v-col>
        </v-row>
      </v-defaults-provider>
    </v-form>
  </v-card>
</template>

<style scoped>
/* จอแคบ (< md ของ Vuetify): ปุ่มแบ่งความกว้างเท่ากัน (grid 1fr — flex-basis 0 ยังบวกเส้นขอบของปุ่มรอง ทำให้กว้างไม่เท่ากัน) */
.filter-card__actions--fill {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
}
</style>
