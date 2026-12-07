<script setup>
// หน้าไม่พบหน้าที่ต้องการ (404) ของเว็บไซต์ประชาสัมพันธ์ — route /portal/:pathMatch(.*)* (มีเมนูและ Footer ตามปกติ)
import { useDisplay } from "vuetify";
import PortalLayout from "@/layouts/PortalLayout.vue";
import EmptyState from "@/components/EmptyState.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import { notFoundText as t } from "@/content/not-found.js";

// จอแคบ (xs): ปุ่มเรียงลงเต็มความกว้างของการ์ด
const { xs } = useDisplay();
</script>

<template>
  <PortalLayout portal>
    <div class="pf-container px-4 px-md-6 py-10">
      <v-card class="pf-bordered" :class="{ 'not-found--stack': xs }">
        <EmptyState :icon="t.icon" :tone="t.tone" :title="t.title" :description="t.portal.description">
          <template #actions>
            <div class="not-found__actions d-flex ga-3" :class="{ 'flex-column': xs }">
              <v-btn color="primary" prepend-icon="fas fa-house" :to="{ name: 'portal-home' }">{{ t.portal.home }}</v-btn>
              <SecondaryButton :to="{ name: 'portal-news' }">{{ t.portal.news }}</SecondaryButton>
            </div>
          </template>
        </EmptyState>
      </v-card>
    </div>
  </PortalLayout>
</template>

<style scoped>
/* กล่อง actions ของ EmptyState กว้างตามเนื้อหา — จอแคบยืดให้เต็มแถวเพื่อให้ปุ่มเต็มความกว้าง */
.not-found--stack :deep(div:has(> .not-found__actions)) {
  align-self: stretch;
}
.not-found--stack .not-found__actions {
  width: 100%;
}
</style>
