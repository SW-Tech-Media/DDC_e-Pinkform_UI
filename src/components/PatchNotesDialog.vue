<script setup>
// Dialog แสดง Patch Notes ทุกเวอร์ชัน (เวอร์ชันล่าสุดเปิดไว้ก่อน)
import { ref } from "vue";
import StatusBadge from "./StatusBadge.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import { changeTypes, patchNotes, patchNotesText } from "@/content/patch-notes.js";
import { formatThaiDate } from "@/utils/format.js";
import { useFocusReturn } from "@/utils/focus-return.js";

const open = defineModel({ type: Boolean, default: false });
const expanded = ref([patchNotes[0]?.version]);
// ปิดแล้ว focus กลับปุ่มที่เปิด (เช่น ป้ายเวอร์ชัน)
useFocusReturn(open);
</script>

<template>
  <v-dialog v-model="open" class="patch-notes" :aria-label="patchNotesText.title">
    <v-card class="pf-elevation-modal">
      <div class="d-flex align-start ga-4 pa-6">
        <div class="flex-grow-1">
          <h2 class="pf-type-h3 text-text-primary">{{ patchNotesText.title }}</h2>
          <p class="pf-type-body-sm text-text-secondary mt-1">{{ patchNotesText.subtitle }}</p>
        </div>
        <v-btn icon="fas fa-xmark" variant="text" size="small" :aria-label="patchNotesText.close" @click="open = false" />
      </div>
      <v-divider color="border-default" class="border-opacity-100" />

      <v-card-text class="pa-6">
        <v-expansion-panels v-model="expanded" multiple variant="accordion" flat>
          <v-expansion-panel
            v-for="(note, i) in patchNotes"
            :key="note.version"
            :value="note.version"
            class="pf-bordered"
          >
            <v-expansion-panel-title>
              <div class="d-flex flex-wrap align-center ga-3">
                <span class="pf-type-label-lg text-text-primary">v{{ note.version }}</span>
                <StatusBadge v-if="i === 0" tone="info">{{ patchNotesText.latest }}</StatusBadge>
                <span class="pf-type-body-sm text-text-secondary">{{ note.title }}</span>
                <span class="pf-type-caption text-text-tertiary">{{ formatThaiDate(note.date) }}</span>
              </div>
            </v-expansion-panel-title>
            <v-expansion-panel-text>
              <v-table density="comfortable" class="change-table bg-transparent pf-bordered">
                <thead>
                  <tr>
                    <th class="col-type pf-type-label-sm text-text-secondary">{{ patchNotesText.columns.type }}</th>
                    <th class="pf-type-label-sm text-text-secondary">{{ patchNotesText.columns.detail }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(c, j) in note.changes" :key="j">
                    <td class="col-type py-3">
                      <StatusBadge :tone="changeTypes[c.type].tone">{{ changeTypes[c.type].label }}</StatusBadge>
                    </td>
                    <td class="py-3 pf-type-body-sm text-text-primary">{{ c.text }}</td>
                  </tr>
                </tbody>
              </v-table>
            </v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>
      </v-card-text>

      <v-divider color="border-default" class="border-opacity-100" />
      <div class="d-flex justify-end pa-4">
        <SecondaryButton @click="open = false">{{ patchNotesText.close }}</SecondaryButton>
      </div>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.patch-notes :deep(.v-overlay__content) {
  width: min(var(--pf-size-dialog-md), calc(100% - 2 * var(--pf-space-16)));
}
.change-table {
  border-radius: var(--pf-radius-md);
  overflow: hidden;
}
.change-table th {
  background: rgb(var(--v-theme-bg-surface-muted)) !important;
  white-space: nowrap;
}
/* คอลัมน์ประเภทกว้างเท่า chip ที่ยาวที่สุด — chip ทุกแถวเริ่มตรงกัน และรายละเอียดเริ่มที่แนวเดียวกัน */
.change-table .col-type {
  width: 1%;
  white-space: nowrap;
}
.change-table th {
  vertical-align: middle;
}
.change-table td {
  vertical-align: top;
}
</style>
