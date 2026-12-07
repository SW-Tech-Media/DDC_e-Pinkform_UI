import { createRouter, createWebHistory } from "vue-router";
import HomeView from "@/views/HomeView.vue";
import { screens } from "./screens.js";
import { adminNav } from "@/content/navigation.js";
import { notFoundText } from "@/content/not-found.js";
import { MOCK } from "@/utils/api-mode.js";
import { useSessionStore } from "@/stores/session.js";
import { cancelPrint } from "@/utils/download.js";

const APP_TITLE = "DDC e-Pinkforms";
// หน้าเลือกโซน (/) เป็นหน้าเสริม จึงยังใช้ชื่อ Prototype ได้
const HOME_TITLE = "DDC e-Pinkforms Prototype";

// route ของเมนู Sidebar → key ในตารางสิทธิ์ (meta.permission) และชื่อแท็บเบราว์เซอร์ (= ชื่อเมนู)
const navItems = adminNav.flatMap((section) => section.items);
const navPermission = Object.fromEntries(navItems.map((item) => [item.to.name, item.key]));
const navTitle = Object.fromEntries(navItems.map((item) => [item.to.name, item.title]));

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", name: "home", component: HomeView, meta: { title: HOME_TITLE } },
    {
      path: "/prototype",
      name: "prototype",
      component: () => import("@/views/PrototypeView.vue"),
      meta: { title: "Prototype ระบบ" },
    },
    {
      path: "/design-system",
      name: "design-system",
      component: () => import("@/views/DesignSystemView.vue"),
      meta: { title: "คู่มือ Design System" },
    },
    {
      path: "/tor-trace",
      name: "tor-trace",
      component: () => import("@/views/TorTraceView.vue"),
      meta: { title: "เทียบ TOR กับ Prototype" },
    },
    ...screens.map((x) => ({
      path: x.path,
      name: x.name,
      component: x.component,
      meta: {
        title: x.docTitle ?? navTitle[x.name] ?? x.title,
        screen: x,
        permission: x.permission ?? navPermission[x.name],
        // หน้าหลังบ้านทุกหน้า (รวมหน้าไม่มีสิทธิ์) ต้องเข้าสู่ระบบก่อน — กลุ่ม auth / portal ไม่ต้อง
        requiresAuth: x.group === "admin",
      },
    })),
    // ไม่พบหน้า — แยกตาม layout ของกลุ่มหน้า (route แบบ catch-all มีลำดับต่ำกว่า path ที่ระบุตรงเสมอ)
    {
      path: "/admin/:pathMatch(.*)*",
      name: "admin-not-found",
      component: () => import("@/views/admin/AdminNotFoundView.vue"),
      meta: { title: notFoundText.title, requiresAuth: true },
    },
    {
      path: "/portal/:pathMatch(.*)*",
      name: "portal-not-found",
      component: () => import("@/views/portal/PortalNotFoundView.vue"),
      meta: { title: notFoundText.title },
    },
    // path นอกกลุ่มระบบ → หน้าเลือกโซน (หน้าเสริม)
    { path: "/:pathMatch(.*)*", redirect: "/" },
  ],
  scrollBehavior: (to) => (to.hash ? { el: to.hash, behavior: "smooth" } : { top: 0 }),
});

// ลำดับการตรวจก่อนเข้า route
// 1. ?as=<username> (เฉพาะโหมด mock) = เข้าสู่ระบบด้วยบัญชีนั้นทันที แล้วลบ as ออกจาก URL — ใช้จากหน้าเสริม /prototype, /tor-trace
// 2. หน้าที่ต้องเข้าสู่ระบบ → หน้าเข้าสู่ระบบพร้อม redirect (หลังยืนยัน PIN พากลับมาหน้าเดิม · ตรวจด้วย utils/safe-redirect.js)
// 3. ตรวจสิทธิ์ดูเมนู → หน้าไม่มีสิทธิ์ (Flow 4 "ไม่มีสิทธิ์ แจ้งติดต่อผู้ดูแลระบบ")
// หน้าจอซ่อนเมนูตามสิทธิ์ แต่ backend ต้องตรวจการเข้าสู่ระบบและสิทธิ์ทุกคำขอ API อีกครั้ง
router.beforeEach((to) => {
  const session = useSessionStore();
  if (MOCK && typeof to.query.as === "string") {
    session.useAccount(to.query.as);
    const { as: _as, ...query } = to.query;
    return { path: to.path, query, hash: to.hash, replace: true };
  }
  if (to.meta.requiresAuth && !session.isLoggedIn) {
    const query = { redirect: to.fullPath };
    // เพิ่งออกจากระบบแล้วกด Back / เปิดหน้าหลังบ้านซ้ำ → แจ้งว่าออกจากระบบแล้ว
    if (session.signedOut) query.notice = "logout";
    return { name: "admin-login", query };
  }
  const menu = to.meta.permission;
  if (menu && !session.can(menu)) return { name: "admin-forbidden", query: { menu } };
});

router.afterEach((to) => {
  // คืนสภาพงานพิมพ์ที่ค้าง (printElement) ก่อนตั้งชื่อแท็บของหน้าใหม่
  cancelPrint();
  document.title = to.meta.title === HOME_TITLE ? HOME_TITLE : `${to.meta.title} · ${APP_TITLE}`;
});

export default router;
