<script setup>
// แท็บ "เอกสารประกอบ" ของ D10 — รายการไฟล์แนบ ดู (PDF ใน iframe / รูปภาพ) และดาวน์โหลด
// ไฟล์อยู่ที่ public/docs/attachments/<id>.<pdf|jpg> (utils/download.js docUrl) ชื่อไฟล์ที่ได้ตรงกับชื่อที่แสดง
// ชั่วคราวจนกว่าจะมี API: ไฟล์จริงมาจาก GET ไฟล์แนบของคำขอ — เปลี่ยนเฉพาะ urlOf
// emit download(ชื่อไฟล์) หลังเริ่มดาวน์โหลดแล้ว — ให้หน้าแสดง toast / บันทึก Audit
import { computed, ref, watch } from "vue";
import IconTile from "@/components/IconTile.vue";
import EmptyState from "@/components/EmptyState.vue";
import AppDialog from "@/components/AppDialog.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import TableIconButton from "@/components/TableIconButton.vue";
import { reviewText } from "@/content/review.js";
import { common } from "@/content/common.js";
import { formatDateTime } from "@/utils/format.js";
import { docUrl, downloadStatic } from "@/utils/download.js";
import { size } from "@/design/tokens.js";

defineProps({
  documents: { type: Array, required: true },
});
const emit = defineEmits(["download"]);
const t = reviewText.documents;

// ประเภทไฟล์ที่เปิดดูบนหน้าเว็บได้ (ตามนามสกุลของชื่อไฟล์)
const extOf = (name) => name.split(".").pop().toLowerCase();
const kindOf = (doc) => ({ pdf: "pdf", jpg: "image", jpeg: "image", png: "image" })[extOf(doc.name)] ?? "other";
const urlOf = (doc) => docUrl("attachments", `${doc.id}.${extOf(doc.name) === "jpeg" ? "jpg" : extOf(doc.name)}`);

const download = (doc) => {
  downloadStatic(urlOf(doc), doc.name);
  emit("download", doc.name);
};

// ----- Dialog ดูเอกสาร: loading → แสดงไฟล์ | error (ลองใหม่ได้) | ประเภทที่เปิดไม่ได้ -----
const viewing = ref(null);
const open = computed({
  get: () => !!viewing.value,
  set: (v) => !v && (viewing.value = null),
});
const state = ref("loading"); // loading | ready | error
const attempt = ref(0); // เปลี่ยน key เพื่อโหลดใหม่เมื่อกดลองใหม่
const kind = computed(() => (viewing.value ? kindOf(viewing.value) : "other"));
const src = computed(() => (viewing.value ? urlOf(viewing.value) : ""));

// รูปภาพแจ้งผลเองผ่าน @load / @error · iframe ไม่แจ้ง error เมื่อไฟล์ไม่พบ จึงตรวจ PDF ด้วย HEAD ก่อนแสดง
const load = async () => {
  state.value = "loading";
  if (kind.value !== "pdf") return;
  const doc = viewing.value;
  let ok = false;
  try {
    const res = await fetch(src.value, { method: "HEAD", cache: "no-store" });
    // เซิร์ฟเวอร์แบบ SPA ตอบ index.html (200) เมื่อไม่พบไฟล์ → ถือว่าเปิดไม่สำเร็จ
    ok = res.ok && !(res.headers.get("content-type") ?? "").includes("text/html");
  } catch {
    ok = false;
  }
  if (viewing.value === doc) state.value = ok ? "ready" : "error";
};
const retry = () => {
  attempt.value += 1;
  load();
};
watch(viewing, (v) => v && load());

const view = (doc) => {
  attempt.value = 0;
  viewing.value = doc;
};
</script>

<template>
  <div>
    <p class="pf-type-body-sm text-text-secondary mb-4">{{ t.subtitle }}</p>
    <div class="d-flex flex-column ga-3">
      <div
        v-for="doc in documents"
        :key="doc.id"
        class="pf-bordered rounded-lg pa-4 d-flex flex-wrap align-center ga-4"
      >
        <IconTile :icon="doc.icon" tone="teal" />
        <div class="flex-grow-1 min-w-0">
          <div class="pf-type-body-sm-strong text-text-primary text-break">{{ doc.name }}</div>
          <div class="pf-type-caption text-text-tertiary">
            {{ doc.type }} · {{ doc.size }} · {{ t.uploadedAt(formatDateTime(doc.at)) }}
          </div>
        </div>
        <div class="d-flex align-center ga-2">
          <v-btn
            variant="outlined"
            color="primary"
            size="small"
            :height="size['control-sm']"
            prepend-icon="far fa-eye"
            :aria-label="t.viewAria(doc.name)"
            @click="view(doc)"
          >
            {{ t.view }}
          </v-btn>
          <TableIconButton icon="fas fa-download" :label="t.downloadAria(doc.name)" tone="primary" @click="download(doc)" />
        </div>
      </div>
    </div>

    <AppDialog v-model="open" :title="viewing?.name ?? ''" :subtitle="viewing ? `${viewing.type} · ${viewing.size}` : ''" wide>
      <template v-if="viewing">
        <EmptyState v-if="kind === 'other'" :icon="viewing.icon" tone="neutral" :title="viewing.type" :description="t.previewUnsupported" />
        <EmptyState v-else-if="state === 'error'" icon="fas fa-triangle-exclamation" tone="amber" :title="viewing.name" :description="t.previewError">
          <template #actions>
            <SecondaryButton icon="fas fa-rotate" @click="retry">{{ t.retry }}</SecondaryButton>
          </template>
        </EmptyState>
        <div v-else class="viewer rounded-lg pf-bordered">
          <div v-if="state === 'loading'" class="viewer__loading d-flex flex-column align-center justify-center ga-3" role="status">
            <v-progress-circular indeterminate color="primary" />
            <span class="pf-type-body-sm text-text-secondary">{{ t.loading }}</span>
          </div>
          <iframe v-if="kind === 'pdf' && state === 'ready'" :key="attempt" :src="src" :title="viewing.name" class="viewer__frame" />
          <img
            v-if="kind === 'image'"
            v-show="state === 'ready'"
            :key="attempt"
            :src="src"
            :alt="viewing.name"
            class="viewer__img"
            @load="state = 'ready'"
            @error="state = 'error'"
          />
        </div>
      </template>
      <template #actions>
        <SecondaryButton @click="open = false">{{ common.actions.close }}</SecondaryButton>
        <v-btn v-if="viewing" color="primary" prepend-icon="fas fa-download" @click="download(viewing)">{{ t.download }}</v-btn>
      </template>
    </AppDialog>
  </div>
</template>

<style scoped>
.viewer {
  position: relative;
  overflow: hidden;
  background: rgb(var(--v-theme-bg-surface-muted));
  min-height: calc(var(--pf-size-dialog-md) * 0.75);
}
.viewer__loading {
  position: absolute;
  inset: 0;
}
.viewer__frame {
  display: block;
  width: 100%;
  height: calc(100vh - var(--pf-size-topbar) * 4);
  min-height: calc(var(--pf-size-dialog-md) * 0.75);
  border: 0;
}
.viewer__img {
  display: block;
  max-width: 100%;
  margin-inline: auto;
}
</style>
