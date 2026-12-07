<script setup>
// การ์ด "เอกสารที่ออกแล้ว" (Figma D12) — ใบรับรองฯ (PDF / XML) · ใบเสร็จรับเงิน (PDF)
// emit download(doc, format) — format "PDF" = พิมพ์ / บันทึก PDF · "XML" = ดาวน์โหลด XML (หน้าเป็นผู้สร้างไฟล์)
import SectionCard from "@/components/SectionCard.vue";
import IconTile from "@/components/IconTile.vue";
import { trackingText } from "@/content/tracking.js";

defineProps({
  documents: { type: Array, default: () => [] }, // [{ id, title, number, icon, tone, formats }]
});
const emit = defineEmits(["download"]);
const t = trackingText.issued;
const formatIcon = { PDF: "fas fa-print", XML: "fas fa-file-code" };
</script>

<template>
  <SectionCard :title="t.title">
    <div v-if="documents.length" class="d-flex flex-column ga-3">
      <div v-for="doc in documents" :key="doc.id" class="pf-bordered rounded-lg pa-4 d-flex align-center ga-4">
        <IconTile :icon="doc.icon" :tone="doc.tone" />
        <div class="flex-grow-1 min-w-0">
          <div class="pf-type-body-sm-strong text-text-primary">{{ doc.title }}</div>
          <div class="pf-type-caption text-text-tertiary">{{ doc.number }}</div>
        </div>
        <v-menu v-if="doc.formats.length > 1">
          <template #activator="{ props }">
            <v-btn v-bind="props" icon="fas fa-download" variant="text" color="icon-default" size="small" :aria-label="t.download(doc.title)" />
          </template>
          <v-list density="compact">
            <v-list-item
              v-for="f in doc.formats"
              :key="f"
              :title="t.formats[f]"
              :prepend-icon="formatIcon[f]"
              @click="emit('download', doc, f)"
            />
          </v-list>
        </v-menu>
        <v-btn
          v-else
          :icon="formatIcon[doc.formats[0]]"
          variant="text"
          color="icon-default"
          size="small"
          :aria-label="t.formatAria(t.formats[doc.formats[0]], doc.title)"
          :title="t.formats[doc.formats[0]]"
          @click="emit('download', doc, doc.formats[0])"
        />
      </div>
    </div>
    <p v-else class="pf-type-body-sm text-text-tertiary">{{ t.empty }}</p>
  </SectionCard>
</template>
