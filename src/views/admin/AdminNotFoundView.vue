<script setup>
// หน้าไม่พบหน้าที่ต้องการ (404) ของหลังบ้าน — route /admin/:pathMatch(.*)* (ต้องเข้าสู่ระบบก่อน)
import { useRouter } from "vue-router";
import AdminLayout from "@/layouts/AdminLayout.vue";
import EmptyState from "@/components/EmptyState.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import { notFoundText as t } from "@/content/not-found.js";

const router = useRouter();
// แสดงปุ่มย้อนกลับเฉพาะเมื่อมาจากหน้าอื่นในระบบ (เปิดลิงก์ตรง = ไม่มีหน้าก่อนหน้า)
const canGoBack = !!window.history.state?.back;
</script>

<template>
  <AdminLayout :breadcrumb="t.admin.breadcrumb">
    <v-card class="pf-bordered">
      <EmptyState :icon="t.icon" :tone="t.tone" :title="t.title" :description="t.admin.description">
        <template #actions>
          <v-btn color="primary" prepend-icon="fas fa-house" :to="{ name: 'admin-home' }">{{ t.admin.home }}</v-btn>
          <SecondaryButton v-if="canGoBack" icon="fas fa-arrow-left" @click="router.back()">{{ t.admin.back }}</SecondaryButton>
        </template>
      </EmptyState>
    </v-card>
  </AdminLayout>
</template>
