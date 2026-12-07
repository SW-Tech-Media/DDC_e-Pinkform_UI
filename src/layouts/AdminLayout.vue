<script>
import { reactive } from "vue";
// toast ของ layout ใช้ร่วมกันทุกหน้า — สลับบัญชีแล้วถูกพากลับหน้าหลัก (layout ตัวใหม่) ข้อความยังแสดงต่อ
const snack = reactive({ show: false, text: "" });
</script>

<script setup>
// Layout Back Office (Figma: Web/Sidebar + Web/Topbar) — Sidebar 264 / Topbar 72 / body padding 32
// breadcrumb: [{ title, to? }]
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useDisplay } from "vuetify";
import AppBrand from "@/components/AppBrand.vue";
import SidebarItem from "@/components/SidebarItem.vue";
import { accountSwitchText, adminNav, adminText } from "@/content/navigation.js";
import { MOCK } from "@/utils/api-mode.js";
import { badges, staff } from "@/mocks/users.js";
import { size } from "@/design/tokens.js";
import { useSessionStore } from "@/stores/session.js";
import { useReviewStore } from "@/stores/review.js";
import { useAuditStore } from "@/stores/audit.js";
import { usersText } from "@/content/users-roles.js";
import { requests } from "@/mocks/requests.js";
import { epaymentText } from "@/content/epayment.js";
import { bankName, useEpaymentStore } from "@/stores/epayment.js";
import { formatDate } from "@/utils/format.js";

defineProps({
  breadcrumb: { type: Array, default: () => [] },
});

const session = useSessionStore();
const review = useReviewStore();
// badge คำขอใบรับรองฯ = จำนวนคำขอที่รอพิจารณาอยู่ขณะนี้
const navBadges = computed(() => ({ ...badges, requests: requests.filter((r) => review.statusOf(r.ref) === "pending").length }));
const router = useRouter();
const route = useRoute();
// เมนูยัง active เมื่ออยู่ในหน้าย่อย เช่น /admin/requests/PF… → "คำขอใบรับรองฯ" (ยกเว้นหน้าหลักที่ต้องตรงทุกตัว)
const isActive = (to) => {
  const path = router.resolve(to).path;
  return path === "/admin" ? route.path === path : route.path === path || route.path.startsWith(`${path}/`);
};
const { mdAndUp } = useDisplay();
const drawer = defineModel("drawer", { type: Boolean, default: null });
const crumbClass = computed(() => "pa-0 pf-type-body-sm-strong");

// Sidebar แสดงเฉพาะเมนูที่บัญชีปัจจุบันมีสิทธิ์ "ดู" (กลุ่มที่ไม่เหลือเมนูถูกซ่อนทั้งกลุ่ม)
const nav = computed(() =>
  adminNav
    .map((section) => ({ ...section, items: section.items.filter((item) => session.can(item.key)) }))
    .filter((section) => section.items.length)
);
// สิทธิ์เปลี่ยนขณะอยู่ในหน้า (Admin แก้สิทธิ์ของตัวเอง) → ไปหน้าไม่มีสิทธิ์ทันที
// การสลับบัญชี / ออกจากระบบที่ user card จัดการปลายทางเอง จึงข้ามระหว่างนั้น
const switching = ref(false);
watch(
  () => !!route.meta.permission && !session.can(route.meta.permission),
  (denied) => denied && !switching.value && router.replace({ name: "admin-forbidden", query: { menu: route.meta.permission } }),
  { immediate: true }
);

// ค้นหาคำขอจาก Topbar → Reference No. ที่ตรงและมีอยู่ = เปิดหน้าพิจารณา · ขึ้นต้น PF = กรองเลขที่ · อื่น ๆ = กรองชื่อบริษัท
// ชั่วคราวจนกว่าจะมี API: ระบบจริงให้ backend ค้นหา (GET /requests?ref= | company=)
const query = ref("");
const search = () => {
  const q = query.value.trim();
  if (!q) return;
  const upper = q.toUpperCase();
  const to =
    /^PF\d{10}$/.test(upper) && requests.some((r) => r.ref === upper)
      ? { name: "admin-request-review", params: { ref: upper } }
      : { name: "admin-requests", query: { tab: "all", ...(upper.startsWith("PF") ? { ref: q } : { company: q }) } };
  router.push(to).then(() => (query.value = ""));
};

// กระดิ่งแจ้งเตือน — ตอนนี้มีเฉพาะการแจ้งเตือนของ B-26 (ไฟล์ไม่มา / ผิดรูปแบบ / พบรายการไม่ตรง / เชื่อมต่อธนาคารล้มเหลว)
// แสดงตามกติกาแท็บ 4 ของ B-26 และสิทธิ์ดูเมนู `epayment` (AC-43) — จุดแดงแสดงเมื่อมีรายการ
const epayment = useEpaymentStore();
const alertText = epaymentText.alerts;
const alertIcons = { missing: "fas fa-file-circle-xmark", invalid: "fas fa-file-circle-exclamation", mismatched: "fas fa-not-equal", awaiting: "fas fa-check-double", connection: "fas fa-plug-circle-xmark" };
const notifications = computed(() =>
  epayment.alerts.map((a) => {
    if (a.kind === "connection") {
      return { key: a.key, icon: alertIcons.connection, title: alertText.connection(bankName(a.bankCode)), caption: "", to: { name: "admin-epayment", query: { tab: "bank" } } };
    }
    const caption = alertText.fileCaption[a.status];
    // รอบที่จัดการรายการไม่ตรงครบแล้ว เหลือเพียงกดยืนยัน
    const awaiting = a.status === "mismatched" && a.open === 0;
    return {
      key: a.key,
      icon: awaiting ? alertIcons.awaiting : alertIcons[a.status],
      title: alertText.file(awaiting ? alertText.awaitingConfirm : epaymentText.reconcile.fileStatuses[a.status].label, bankName(a.bankCode), formatDate(a.date)),
      caption: typeof caption === "function" ? caption(a.open) : caption,
      to: { name: "admin-epayment", query: { tab: "reconcile" } },
    };
  })
);

// user card — สลับบัญชีผู้ใช้ (เฉพาะโหมด mock · บัญชีที่ใช้อยู่มีเครื่องหมายถูก) และออกจากระบบ (ทุกโหมด)
// โหมด http ไม่มีเมนูสลับบัญชี — ระบบจริงเปลี่ยนบัญชีด้วยการออกแล้วเข้าสู่ระบบใหม่เท่านั้น
const am = adminText.accountMenu;
const sw = MOCK ? accountSwitchText : null;
const staffByUsername = MOCK ? Object.fromEntries(Object.values(staff).map((s) => [s.username, s])) : {};
const accounts = MOCK ? sw.usernames.map((u) => staffByUsername[u]).filter(Boolean) : [];
const isCurrent = (username) => session.accountUsername === username;
const switchTo = async (account) => {
  if (isCurrent(account.username) || !session.useAccount(account.username)) return;
  const text = sw.switched(account.name, account.role);
  const menu = route.meta.permission;
  // บัญชีใหม่ไม่มีสิทธิ์หน้าเดิม → กลับหน้าหลักแทนการพาไปหน้าไม่มีสิทธิ์ (การสลับเป็นการกระทำโดยตั้งใจ)
  if (menu && !session.can(menu)) {
    switching.value = true;
    Object.assign(snack, { show: true, text: text + sw.movedHome });
    await router.replace({ name: "admin-home" });
    switching.value = false;
    return;
  }
  Object.assign(snack, { show: true, text });
};

// ล้างบัญชีแล้วไปหน้าเข้าสู่ระบบ (หน้า login ไม่เรียก logout เอง) — ข้ามการพาไปหน้าไม่มีสิทธิ์ระหว่างนี้
// session.user คืนค่าว่างที่ปลอดภัยเมื่อไม่มีบัญชี layout จึงไม่พังก่อนเปลี่ยนหน้า
const logout = () => {
  switching.value = true;
  // บันทึกก่อนล้างบัญชี (ผู้กระทำ = บัญชีที่กำลังออก) · ชั่วคราวจนกว่าจะมี API: backend บันทึกเองเมื่อเรียก POST /auth/logout
  useAuditStore().record("login", "logout", usersText.audit.account(session.user.name, session.user.username));
  session.logout();
  router.push({ name: "admin-login", query: { notice: "logout" } });
};
</script>

<template>
  <v-navigation-drawer
    v-model="drawer"
    :permanent="mdAndUp"
    :width="size.sidebar"
    class="sidebar bg-bg-inverse"
    border="0"
  >
    <!-- Figma: Web/Sidebar — Brand (24/20) · Menu (16/8, ระยะเมนู 2) -->
    <div class="px-6 py-5 pf-bordered-bottom sidebar__brand">
      <router-link :to="{ name: 'admin-home' }" class="text-decoration-none">
        <AppBrand inverse size="sm" />
      </router-link>
    </div>
    <nav class="sidebar__menu d-flex flex-column px-4 py-2">
      <template v-for="section in nav" :key="section.group">
        <div class="pf-type-caption text-text-on-inverse-muted px-4 pt-3 pb-1">{{ section.group }}</div>
        <SidebarItem
          v-for="item in section.items"
          :key="item.title"
          :to="item.to"
          :icon="item.icon"
          :label="item.title"
          :badge="item.badge ? navBadges[item.badge] : null"
          :active="isActive(item.to)"
        />
      </template>
    </nav>
  </v-navigation-drawer>

  <v-app-bar :height="size.topbar" flat color="surface" class="pf-bordered-bottom">
    <div class="d-flex align-center w-100 ga-2 ga-md-4 px-4 px-md-8 min-w-0">
      <v-app-bar-nav-icon v-if="!mdAndUp" icon="fas fa-bars" @click="drawer = !drawer" />
      <v-breadcrumbs :items="breadcrumb" :class="crumbClass" class="topbar__crumbs flex-grow-1 min-w-0 text-text-secondary">
        <template #divider>/</template>
      </v-breadcrumbs>
      <form v-if="mdAndUp && session.can('requests')" role="search" class="topbar__search flex-grow-0" @submit.prevent="search">
        <v-text-field
          v-model="query"
          :placeholder="adminText.searchPlaceholder"
          :aria-label="adminText.searchAria"
          prepend-inner-icon="fas fa-magnifying-glass"
          hide-details
          @click:prepend-inner="search"
        />
      </form>
      <v-menu location="bottom end">
        <template #activator="{ props }">
          <v-btn
            v-bind="props"
            icon
            variant="outlined"
            color="border-default"
            size="small"
            :aria-label="adminText.notificationsAria(notifications.length)"
          >
            <v-badge dot color="accent" :model-value="notifications.length > 0">
              <v-icon icon="far fa-bell" color="icon-default" size="small" />
            </v-badge>
          </v-btn>
        </template>
        <v-list density="compact" class="topbar__notifications" :aria-label="alertText.title">
          <v-list-subheader class="pf-type-caption-strong text-text-tertiary">{{ alertText.title }}</v-list-subheader>
          <v-list-item v-for="n in notifications" :key="n.key" :value="n.key" :to="n.to" :active="false" lines="two">
            <template #prepend>
              <v-icon :icon="n.icon" color="status-danger-fg" size="small" class="me-3" />
            </template>
            <v-list-item-title class="pf-type-body-sm-strong text-text-primary notification__text">{{ n.title }}</v-list-item-title>
            <v-list-item-subtitle v-if="n.caption" class="pf-type-caption text-text-secondary notification__text">{{ n.caption }}</v-list-item-subtitle>
          </v-list-item>
          <v-list-item v-if="!notifications.length" class="pf-type-body-sm text-text-secondary">{{ alertText.empty }}</v-list-item>
        </v-list>
      </v-menu>
      <v-menu location="bottom end">
        <template #activator="{ props }">
          <button v-bind="props" class="d-flex align-center ga-3 text-start" :aria-label="am.triggerAria(session.user.name)">
            <v-avatar color="accent-teal-subtle" :size="size['avatar-md']" class="pf-type-label-md text-text-brand">
              {{ session.user.initials }}
            </v-avatar>
            <span v-if="mdAndUp">
              <span class="d-block pf-type-label-md text-text-primary">{{ session.user.name }}</span>
              <span class="d-block pf-type-caption text-text-tertiary">{{ session.user.role }}</span>
            </span>
            <v-icon icon="fas fa-chevron-down" size="x-small" color="icon-default" />
          </button>
        </template>
        <v-list density="compact" class="topbar__menu" :aria-label="MOCK ? sw.title : am.label">
          <template v-if="MOCK">
            <v-list-subheader class="pf-type-caption-strong text-text-tertiary">{{ sw.title }}</v-list-subheader>
            <v-list-item
              v-for="a in accounts"
              :key="a.username"
              :active="isCurrent(a.username)"
              color="primary"
              lines="two"
              @click="switchTo(a)"
            >
              <template #prepend>
                <v-avatar color="accent-teal-subtle" :size="size['avatar-md']" class="pf-type-label-sm text-text-brand me-3">
                  {{ a.initials }}
                </v-avatar>
              </template>
              <v-list-item-title class="pf-type-body-sm-strong">{{ a.name }}</v-list-item-title>
              <v-list-item-subtitle class="pf-type-caption">{{ a.role }}</v-list-item-subtitle>
              <template v-if="isCurrent(a.username)" #append>
                <v-icon icon="fas fa-check" size="small" class="ms-3" />
                <span class="d-sr-only">{{ sw.current }}</span>
              </template>
            </v-list-item>
            <v-divider class="my-1" />
          </template>
          <v-list-item prepend-icon="fas fa-right-from-bracket" :title="adminText.logout" @click="logout" />
        </v-list>
      </v-menu>
    </div>
  </v-app-bar>

  <v-main class="bg-background">
    <div class="pa-4 pa-md-8">
      <slot />
    </div>
  </v-main>

  <v-snackbar v-model="snack.show" color="bg-bg-inverse" location="bottom right" :timeout="3000">
    <v-icon icon="fas fa-circle-check" color="text-text-on-inverse-accent" size="small" class="me-2" />
    {{ snack.text }}
  </v-snackbar>
</template>

<style scoped>
.sidebar__brand {
  border-color: rgb(var(--v-theme-border-inverse)) !important;
}
.sidebar__menu {
  gap: var(--pf-space-2);
}
.topbar__crumbs {
  overflow: hidden;
  flex-wrap: nowrap;
}
.topbar__crumbs :deep(.v-breadcrumbs-item--disabled) {
  opacity: 1;
  color: rgb(var(--v-theme-text-primary));
}
.topbar__notifications {
  width: min(calc(var(--pf-size-desktop-search) + var(--pf-space-40)), calc(100vw - 2 * var(--pf-space-16)));
}
.notification__text {
  white-space: normal;
  opacity: 1;
}
.topbar__search {
  width: var(--pf-size-desktop-search);
}
</style>
