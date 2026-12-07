// สถานะการเข้าสู่ระบบของเจ้าหน้าที่ — บัญชีที่ใช้แสดงบน Topbar และตรวจสิทธิ์เมนู (TOR 4.1.10, 4.4.7)
// ชั่วคราวจนกว่าจะมี API: ระบบจริงรับบัญชีและสิทธิ์จาก backend หลังยืนยัน PIN และใช้ session cookie ของ backend
// โหมด mock เก็บเฉพาะ username ใน sessionStorage ของแท็บนี้ เพื่อให้รีเฟรชแล้วยังอยู่ในระบบ
// (ไม่เก็บ token / รหัสผ่าน / PIN / ข้อมูลส่วนบุคคล และไม่ใช้ localStorage)
import { defineStore } from "pinia";
import { staff } from "@/mocks/users.js";
import { roles } from "@/mocks/users-roles.js";
import { useUsersStore } from "@/stores/users.js";
import { MOCK } from "@/utils/api-mode.js";

const ACTIONS = ["view", "create", "edit", "delete", "approve"];
const STORAGE_KEY = "pf.session.username";
// ป้ายว่าเพิ่งออกจากระบบในแท็บนี้ (ไม่ใช่ข้อมูลส่วนบุคคล) — เปิดหน้าหลังบ้านซ้ำหลังรีเฟรชยังแจ้งว่าออกจากระบบแล้ว
const SIGNED_OUT_KEY = "pf.session.signedOut";
// ยังไม่เข้าสู่ระบบ / ระหว่างออกจากระบบ — layout และ Audit อ่านค่าได้โดยไม่พัง
const NO_USER = Object.freeze({ name: "", username: "", initials: "", role: "" });
const staffByUsername = Object.fromEntries(Object.values(staff).map((s) => [s.username, s]));

const storage = {
  read: (key) => {
    if (!MOCK) return "";
    try {
      return window.sessionStorage.getItem(key) ?? "";
    } catch {
      return "";
    }
  },
  // username = "" → ล้างบัญชีและติดป้ายว่าออกจากระบบแล้ว
  write: (username) => {
    if (!MOCK) return;
    try {
      if (username) {
        window.sessionStorage.setItem(STORAGE_KEY, username);
        window.sessionStorage.removeItem(SIGNED_OUT_KEY);
      } else {
        window.sessionStorage.removeItem(STORAGE_KEY);
        window.sessionStorage.setItem(SIGNED_OUT_KEY, "1");
      }
    } catch {
      // เบราว์เซอร์ปิด storage — อยู่ในระบบได้จนกว่าจะรีเฟรช
    }
  },
};

export const useSessionStore = defineStore("session", {
  state: () => ({
    accountUsername: storage.read(STORAGE_KEY),
    // true = เพิ่งกดออกจากระบบในแท็บนี้ — guard ส่ง notice=logout ไปหน้าเข้าสู่ระบบเมื่อกด Back กลับหน้าหลังบ้าน
    signedOut: storage.read(SIGNED_OUT_KEY) === "1",
    pendingUsername: "",
    pinAttemptsLeft: 5,
  }),
  getters: {
    account: (state) => (state.accountUsername ? useUsersStore().byUsername(state.accountUsername) : undefined),
    // บัญชีที่ถูกปิดใช้งาน (active = false) หรือถูกระงับจากการกรอกรหัสผ่านผิดครบ ไม่นับว่าเข้าสู่ระบบ
    isLoggedIn() {
      return !!this.account?.active && !useUsersStore().lockOf(this.accountUsername);
    },
    // ผู้ใช้ที่แสดงบน Topbar และใช้เป็นชื่อผู้ดำเนินการในหน้าต่าง ๆ
    user() {
      const a = this.account;
      if (!a) return NO_USER;
      return staffByUsername[a.username] ?? { name: a.name, username: a.username, initials: a.name.slice(0, 2), role: roles[a.role].label };
    },
    // can("payments") = ดูเมนูได้ · can("users", "edit") = แก้ไขในเมนูได้ — ใช้ซ่อนเมนู/ปุ่ม backend เป็นผู้ตรวจจริง
    can() {
      return (menu, action = "view") => {
        const row = this.account?.active ? this.account.permissions[menu] : null;
        return !!row?.[ACTIONS.indexOf(action)];
      };
    },
  },
  actions: {
    startLogin(username) {
      this.pendingUsername = username;
      this.pinAttemptsLeft = 5;
    },
    // เข้าสู่ระบบสำเร็จ (หลังยืนยัน PIN) / สลับบัญชีที่ user card / ?as=<username> — บัญชีที่ไม่มีในรายชื่อ = ไม่เปลี่ยน
    // บัญชีที่ถูกระงับ (กรอกรหัสผ่านผิดครบ / ผู้ดูแลระงับ) = ไม่เปลี่ยน รวมถึง ?as=chaiwat.p
    useAccount(username) {
      const users = useUsersStore();
      const user = users.byUsername(username);
      if (!user || !user.active || users.lockOf(username)) return false;
      Object.assign(this, { accountUsername: username, signedOut: false });
      storage.write(username);
      return true;
    },
    // ออกจากระบบ — หน้าจอนำทางไปหน้าเข้าสู่ระบบก่อนแล้วจึงเรียก เพื่อไม่ให้หน้าหลังบ้านแสดงผลด้วยบัญชีว่าง
    logout() {
      Object.assign(this, { accountUsername: "", signedOut: true, pendingUsername: "", pinAttemptsLeft: 5 });
      storage.write("");
    },
  },
});
