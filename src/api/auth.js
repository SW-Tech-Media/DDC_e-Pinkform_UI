// ชั้น API การยืนยันตัวตน (B-01, B-01.3, B-01.5 — Flow 4, 4.1 · TOR 4.1.11, 6.7 MFA)
// หน้าจอเรียกผ่านไฟล์นี้เท่านั้น — VITE_API_MODE=mock (ค่าเริ่มต้น) จำลองใน browser · http = เรียก backend จริง
// รูป response / error code เป็นข้อเสนอ รอ docs/api/openapi.yaml (backend-developer) แล้วปรับให้ตรง
// ความปลอดภัย: session ใช้ httpOnly cookie จาก backend (credentials: "include") — ไม่เก็บ token ใน localStorage
//
// error ทุกกรณี throw AuthApiError { status, code, data }
//   INVALID_CREDENTIALS (401, data.attemptsLeft) · ACCOUNT_SUSPENDED (423) · NETWORK (0)
//   LINK_EXPIRED (410) · LINK_USED (409) · LINK_INVALID (404) · PASSWORD_REUSED (422) · PASSWORD_POLICY (422)
//
// เข้าสู่ระบบด้วย ThaID (B-01.6 · ข้อเสนอ ไม่มีใน TOR — รอลูกค้ายืนยัน) ตามรูป OIDC
//   ระบบจริง: backend เป็น OIDC client ของ ThaID ใช้ Authorization Code + PKCE — client_secret / code_verifier อยู่ที่ backend เท่านั้น
//   thaidStart() → backend สร้าง state + nonce + PKCE แล้วคืน URL authorize (ทำเป็น QR / ลิงก์เปิดแอป) · ThaID redirect กลับ callback ของ backend
//   thaidStart() ต้องผูกรอบนี้กับเบราว์เซอร์ที่เริ่มด้วย cookie ชั่วคราว (HttpOnly, Secure, SameSite=Strict) ใช้ได้ครั้งเดียว อายุสั้นเท่าอายุ QR
//   thaidPoll(state) → endpoint สถานะต้องตรวจ cookie ของรอบนี้เป็นกุญแจ ห้ามใช้ state ที่อยู่ใน QR อย่างเดียว (ผู้ที่เห็น QR จะชิง session ได้)
//     และจำกัดอัตราการ poll · เมื่อ approved = ออก session cookie (HttpOnly) ให้เบราว์เซอร์นั้นแล้วยกเลิก cookie ชั่วคราว
//   callback ต้องตรวจ ID Token: iss / aud / exp / nonce และ acr (ระดับการยืนยันตัวตน) ก่อนหาบัญชีที่ผูกไว้
//   บัญชีที่ถูกระงับ / ปิดใช้งาน = locked ห้ามปลดล็อกหรือล้างตัวนับรหัสผิดด้วย ThaID
//   ThaID ยืนยันตัวตน 2 ปัจจัยในแอปแล้ว จึงไม่ต้องยืนยัน PIN ซ้ำ — อนุมัติแบบมีเงื่อนไข (security-reviewer) · รอลูกค้ายืนยันเพราะต่างจาก TOR 4.1.11
//   status: waiting (รอสแกน) · scanned (สแกนแล้ว กำลังยืนยันในแอป) · approved { username } · denied · expired · unlinked (ThaID ยังไม่ผูกกับบัญชี) · locked (บัญชีถูกระงับ / ปิดใช้งาน)
import { authAccounts, authMock, mockCredentials } from "@/mocks/auth.js";
import { MOCK } from "@/utils/api-mode.js";
import { usersText } from "@/content/users-roles.js";
import { useAuditStore } from "@/stores/audit.js";
import { useUsersStore } from "@/stores/users.js";
import { nowThaiIso } from "@/utils/format.js";
import { nowMs } from "@/utils/clock.js";

export class AuthApiError extends Error {
  constructor(status, code, data = {}) {
    super(code);
    Object.assign(this, { status, code, data });
  }
}


const BASE = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

// ---------- โหมด http (endpoint ที่เสนอ) ----------
const http = async (method, path, body) => {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new AuthApiError(0, "NETWORK");
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new AuthApiError(res.status, json.code ?? "UNKNOWN", json);
  return json;
};

// ---------- โหมด mock (จำลองสถานะฝั่ง server ไว้ในหน่วยความจำ รีเฟรชหน้า = เริ่มใหม่) ----------
// ชั่วคราวจนกว่าจะมี API: การนับครั้งที่ผิด / การระงับบัญชี / นโยบายรหัสผ่าน backend เป็นเจ้าของ (สมมติฐานรอ Q-20)
// ตัวนับรหัสผิด / การระงับอยู่ใน authAccounts (mocks/auth.js) ใช้ร่วมกับ B-16 — ปลดล็อกที่ B-16 แล้วเข้าสู่ระบบได้อีก
// Audit Log (B-19) และประวัติการจัดการผู้ใช้ (B-16) ของเหตุการณ์บัญชี: ระบบจริง backend บันทึกเอง — mock บันทึกแทนที่นี่
const passwords = new Map(); // username → รหัสผ่านที่ตั้งใหม่ (B-01.5)
const a = usersText.audit;
// ผู้กระทำของ Log = บัญชีที่กรอก (ยังไม่ได้เข้าสู่ระบบ) — บัญชีที่ไม่มีในรายชื่อใช้ชื่อผู้ใช้ที่กรอก
const actorOf = (u) => ({ name: useUsersStore().byUsername(u)?.name ?? u, username: u });
const audit = (u, action, changes) => useAuditStore().record("login", action, a.account(actorOf(u).name, u), changes, actorOf(u));
const failuresOf = (u) => authAccounts.failures[u] ?? 0;
const clearFailures = (u) => {
  delete authAccounts.failures[u];
  delete authAccounts.lockedAt[u];
};
const delay = (ms = 400) => new Promise((r) => setTimeout(r, ms));
const key = (username) => username.trim().toLowerCase();

// ThaID โหมด mock: state → { startedAt, expiresAt, scenario, appOpenedAt } (อยู่ในหน่วยความจำ)
const thaidFlows = new Map();
const randomHex = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, "0")).join("");

const linkCheck = (token) => {
  const { expired, used, invalid, error } = authMock.linkTokens;
  if (token === error) throw new AuthApiError(0, "NETWORK");
  if (token === expired) throw new AuthApiError(410, "LINK_EXPIRED");
  if (token === used) throw new AuthApiError(409, "LINK_USED");
  if (token === invalid) throw new AuthApiError(404, "LINK_INVALID");
};

const mock = {
  // นับครั้งที่ผิดตามชื่อผู้ใช้ที่กรอก แม้ไม่มีบัญชีนี้ — ตอบเหมือนกันทุกกรณีเพื่อไม่ให้เดาได้ว่าบัญชีมีอยู่หรือไม่
  async login({ username, password }) {
    await delay();
    const u = key(username);
    if (u === authMock.offlineUsername) throw new AuthApiError(0, "NETWORK");
    const max = authMock.maxAttempts;
    const count = failuresOf(u);
    if (count >= max) {
      audit(u, "loginFailed", [{ field: a.reason, before: null, after: a.lockedAttempt }]);
      throw new AuthApiError(423, "ACCOUNT_SUSPENDED");
    }
    if (password !== (passwords.get(u) ?? mockCredentials.password)) {
      authAccounts.failures[u] = count + 1;
      audit(u, "loginFailed", [
        { field: a.reason, before: null, after: a.invalidPassword },
        { field: a.attempts, before: a.attemptsValue(count, max), after: a.attemptsValue(count + 1, max) },
      ]);
      const attemptsLeft = max - count - 1;
      if (attemptsLeft <= 0) {
        // ครบ 5 ครั้ง = ระงับบัญชี — แสดงสถานะ "ระงับ" ที่ B-16 พร้อมปุ่มปลดล็อก
        authAccounts.lockedAt[u] = nowThaiIso();
        audit(u, "accountLocked", [
          { field: a.status, before: usersText.status.active.label, after: usersText.status.locked.label },
          { field: a.reason, before: null, after: a.lockedReason(max) },
        ]);
        const user = useUsersStore().byUsername(u);
        if (user) useUsersStore().addHistory(usersText.log.system, usersText.log.locked, user.name, usersText.log.lockedDetail(max));
        throw new AuthApiError(423, "ACCOUNT_SUSPENDED");
      }
      throw new AuthApiError(401, "INVALID_CREDENTIALS", { attemptsLeft });
    }
    clearFailures(u);
    // ระบบจริงคืน challenge สำหรับขั้น PIN (ยังไม่ออก session จนกว่า PIN ถูกต้อง)
    return { username: u, next: "pin" };
  },

  // ลิงก์ยืนยันอีเมลของบัญชีใหม่ (Flow 4.1 ขั้น 3)
  async verifyEmailLink(token) {
    await delay();
    linkCheck(token);
    const { username, email } = authMock.verifyAccount;
    return { username, email };
  },

  // ลิงก์หมดอายุ / ใช้แล้ว → ส่งลิงก์ใหม่ไปอีเมลหน่วยงานของบัญชีนั้น (Flow 4.1 "ไม่ใช่: ส่งลิงก์ใหม่") ลิงก์เดิมถูกยกเลิก
  async resendVerification(token) {
    await delay();
    if (token === authMock.linkTokens.error) throw new AuthApiError(0, "NETWORK");
    return { email: authMock.verifyAccount.email, expiresInHours: authMock.verifyAccount.linkHours };
  },

  // บันทึกรหัสผ่าน + PIN พร้อมกันครั้งเดียวเมื่อจบขั้นตอน (Flow 4.1 ขั้น 4 – 6) — ไม่มีบัญชีที่ตั้งได้ครึ่งเดียว
  // backend: Hash รหัสผ่านและ PIN แยกกัน · ลิงก์ใช้แล้ว · สถานะบัญชี "ใช้งาน" · บันทึก Audit Log
  async activateAccount({ token, password }) {
    await delay();
    linkCheck(token);
    const u = authMock.verifyAccount.username;
    passwords.set(u, password);
    audit(u, "setPassword", [
      { field: a.password, before: null, after: a.passwordChanged },
      { field: a.via, before: null, after: a.viaActivate },
    ]);
    return { username: authMock.verifyAccount.username, status: "active" };
  },

  // ขอลิงก์ตั้งรหัสผ่านใหม่ — ตอบสำเร็จเสมอ (ไม่บอกว่าบัญชีมีอยู่หรือไม่) ยกเว้นบัญชีถูกระงับ
  async requestPasswordReset(account) {
    await delay();
    const u = key(account).split("@")[0];
    if (u === authMock.offlineUsername) throw new AuthApiError(0, "NETWORK");
    if (failuresOf(u) >= authMock.maxAttempts) throw new AuthApiError(423, "ACCOUNT_SUSPENDED");
    return { expiresInMinutes: authMock.resetLinkMinutes };
  },

  // ตั้งรหัสผ่านใหม่จากลิงก์ — PIN เดิมยังใช้ต่อ · mock ไม่มี token จริงจึงใช้ account ที่กรอกในขั้นแรก (เข้าสู่ระบบยังต้องผ่าน 2FA ครบ 2 ชั้น)
  async resetPassword({ account, password }) {
    await delay();
    if (mockCredentials.recentPasswords.includes(password)) throw new AuthApiError(422, "PASSWORD_REUSED");
    const u = key(account).split("@")[0];
    passwords.set(u, password);
    clearFailures(u);
    audit(u, "resetPassword", [
      { field: a.password, before: null, after: a.passwordChanged },
      { field: a.via, before: null, after: a.viaReset },
    ]);
    return { username: u };
  },

  // เริ่มเข้าสู่ระบบด้วย ThaID — คืน { state, qrPayload, appUrl, expiresAt } · scenario ใช้เฉพาะโหมด mock (?result=)
  async thaidStart({ scenario } = {}) {
    await delay();
    if (scenario === "network") throw new AuthApiError(0, "NETWORK");
    const state = randomHex(16);
    const startedAt = nowMs();
    const expiresAt = nowThaiIso(startedAt + authMock.thaid.qrMinutes * 60_000);
    thaidFlows.set(state, { startedAt, expiresAt, scenario, appOpenedAt: null });
    // qrPayload ระบบจริง = URL authorize ที่ backend สร้าง (มี client_id, redirect_uri, state, code_challenge) — mock ใช้ค่าภายในที่เปิดไม่ได้
    return { state, qrPayload: `thaid-auth:${state}`, appUrl: null, expiresAt };
  },

  // ตรวจสถานะของ state (หน้าจอเรียกทุก 1 วินาที)
  async thaidPoll(state) {
    await delay(150);
    const flow = thaidFlows.get(state);
    if (!flow) return { status: "expired" };
    const now = nowMs();
    if (flow.scenario === "expired" || now >= Date.parse(flow.expiresAt)) return { status: "expired" };
    const { scannedAfterMs, decidedAfterMs } = authMock.thaid;
    // เปิดแอปจากปุ่มบนมือถือ = นับว่าสแกนแล้วตั้งแต่ตอนกด
    const elapsed = now - (flow.appOpenedAt ? Math.min(flow.startedAt, flow.appOpenedAt - scannedAfterMs) : flow.startedAt);
    if (elapsed < scannedAfterMs) return { status: "waiting" };
    if (elapsed < decidedAfterMs) return { status: "scanned" };
    thaidFlows.delete(state);
    if (flow.scenario === "denied") return { status: "denied" };
    if (flow.scenario === "unlinked") return { status: "unlinked" };
    const { username, maskedCid } = authMock.thaid.links[0];
    const via = { field: a.via, before: null, after: a.viaThaid(maskedCid) };
    // บัญชีถูกระงับ (กรอกรหัสผิดครบ) หรือผู้ดูแลปิดใช้งาน = ไม่ให้เข้า และไม่ล้างตัวนับ — ปลดล็อกได้ที่ B-16 เท่านั้น
    const user = useUsersStore().byUsername(username);
    if (flow.scenario === "locked" || !user?.active || failuresOf(username) >= authMock.maxAttempts) {
      audit(username, "loginFailed", [via, { field: a.reason, before: null, after: a.lockedAttempt }]);
      return { status: "locked" };
    }
    audit(username, "login", [via]);
    return { status: "approved", username };
  },

  // ปุ่ม "เปิดแอป ThaID" (มือถือ) — ระบบจริงเปิด appUrl ให้แอป ThaID รับต่อ · mock นับว่าผู้ใช้เปิดแอปแล้ว
  async thaidOpenApp({ state }) {
    const flow = thaidFlows.get(state);
    if (flow && !flow.appOpenedAt) flow.appOpenedAt = nowMs();
  },
};

const httpApi = {
  login: (body) => http("POST", "/auth/login", body),
  verifyEmailLink: (token) => http("GET", `/auth/email-verification/${encodeURIComponent(token)}`),
  resendVerification: (token) => http("POST", "/auth/email-verification/resend", { token }),
  activateAccount: (body) => http("POST", "/auth/activate", body),
  requestPasswordReset: (account) => http("POST", "/auth/password-reset", { account }),
  // ระบบจริงระบุบัญชีจาก token ในลิงก์ (ไม่ส่งชื่อผู้ใช้)
  resetPassword: ({ token, password }) => http("POST", "/auth/password-reset/confirm", { token, password }),
  thaidStart: () => http("POST", "/auth/thaid/start"),
  thaidPoll: (state) => http("GET", `/auth/thaid/status/${encodeURIComponent(state)}`),
  thaidOpenApp: async ({ appUrl }) => {
    if (appUrl) window.location.assign(appUrl);
  },
};

export const authApi = MOCK ? mock : httpApi;

// รหัสผ่านที่เติมไว้ในหน้า login (ผู้ใช้สั่งให้กดเข้าได้ทันทีในโหมด mock) · โหมด http = ว่างเสมอ และไม่มีค่านี้ใน bundle
export const prefilledPassword = () => (MOCK ? mockCredentials.password : "");
