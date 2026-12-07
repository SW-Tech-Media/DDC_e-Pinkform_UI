<script setup>
// B-01.6 · เข้าสู่ระบบด้วย ThaID (ข้อเสนอ ไม่มีใน TOR — รอลูกค้ายืนยัน) ทางเลือกของขั้นที่ 1 ในหน้า B-01
// สถานะ: กำลังสร้าง QR → รอสแกน → กำลังยืนยัน (สแกนแล้ว) → สำเร็จ · กรณียกเว้น unlinked / locked (บัญชีถูกระงับ — ไม่ปลดล็อกให้) / denied / expired / network
// ThaID ยืนยันตัวตน 2 ปัจจัยในแอปแล้ว จึงไม่มีขั้น PIN — สำเร็จ = เข้าสู่ระบบแล้วพากลับหน้าที่ต้องการ (?redirect= ตรวจด้วย utils/safe-redirect.js)
// ระบบจริงใช้ OIDC Authorization Code + PKCE ผ่าน backend (ดู api/auth.js) · ?result= ใช้ดูกรณียกเว้นในโหมด mock เท่านั้น
// จอ < md: ปุ่ม "เปิดแอป ThaID" เด่นกว่า QR (ผู้ใช้เปิดจากมือถือเครื่องเดียวกับแอป)
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useDisplay } from "vuetify";
import AuthLayout from "@/layouts/AuthLayout.vue";
import StepIndicator from "@/components/StepIndicator.vue";
import AlertBox from "@/components/AlertBox.vue";
import IconTile from "@/components/IconTile.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import QrCode from "@/components/auth/QrCode.vue";
import { authText } from "@/content/auth.js";
import { authApi } from "@/api/auth.js";
import { useSessionStore } from "@/stores/session.js";
import { size } from "@/design/tokens.js";
import { nowMs } from "@/utils/clock.js";
import { safeRedirect } from "@/utils/safe-redirect.js";

const t = authText.thaid;
const route = useRoute();
const router = useRouter();
const session = useSessionStore();
const { mdAndUp } = useDisplay();

const SCENARIOS = ["unlinked", "locked", "denied", "expired", "network"];
// กรณีที่สร้าง QR ใหม่ไม่ช่วย — ปุ่มหลักคือกลับไปเข้าสู่ระบบด้วยรหัสผ่าน
const DEAD_ENDS = ["unlinked", "locked"];
const POLL_MS = 1000;
const REDIRECT_MS = 1500;

const redirect = computed(() => safeRedirect(route.query.redirect));
const backTo = computed(() => ({ name: "admin-login", query: redirect.value ? { redirect: redirect.value } : {} }));

// 'loading' | 'waiting' | 'verifying' | 'success' | 'error'
const phase = ref("loading");
const error = ref("");
const flow = ref(null);
const remainingMs = ref(0);
const signedInName = ref("");
const stepIndex = computed(() => ({ verifying: 1, success: 2 })[phase.value] ?? 0);

const remaining = computed(() => {
  const s = Math.max(0, Math.ceil(remainingMs.value / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
});

// ---------- timer และรอบการเข้าสู่ระบบ ----------
// runId = รอบปัจจุบัน (เพิ่มทุกครั้งที่สร้าง QR ใหม่ / ล้มเหลว / ออกจากหน้า) · disposed = ออกจากหน้าแล้ว
// ทุกจุดหลัง await ตรวจ alive(run) ก่อนเปลี่ยนสถานะ — ผลของรอบเก่าหรือหลังออกจากหน้า (เช่น poll ค้างอยู่) ต้องไม่ทำให้เข้าสู่ระบบ
let runId = 0;
let disposed = false;
let tickTimer = null;
let pollTimer = null;
let redirectTimer = null;
let polling = false;
const alive = (run) => !disposed && run === runId;
const stopTimers = () => {
  clearInterval(tickTimer);
  clearInterval(pollTimer);
  clearTimeout(redirectTimer);
  tickTimer = pollTimer = redirectTimer = null;
};
// ปิดรอบปัจจุบัน: ถอด timer และทำให้ผลที่ยังค้างของรอบนี้ถูกทิ้ง
const endRun = () => {
  runId += 1;
  stopTimers();
};
onBeforeUnmount(() => {
  disposed = true;
  endRun();
});

const fail = (code) => {
  endRun();
  error.value = code;
  phase.value = "error";
};

const goNext = () => {
  if (disposed) return;
  endRun();
  router.replace(redirect.value ?? { name: "admin-home" });
};

const poll = async () => {
  const run = runId;
  if (polling || !flow.value || !alive(run)) return;
  polling = true;
  try {
    const res = await authApi.thaidPoll(flow.value.state);
    if (!alive(run) || (phase.value !== "waiting" && phase.value !== "verifying")) return;
    if (res.status === "scanned") phase.value = "verifying";
    else if (res.status === "approved") {
      stopTimers();
      const ok = session.useAccount(res.username);
      if (ok === false || !session.isLoggedIn) return fail("unlinked");
      signedInName.value = session.user.name;
      phase.value = "success";
      redirectTimer = setTimeout(goNext, REDIRECT_MS);
    } else if (["denied", "expired", "unlinked", "locked"].includes(res.status)) fail(res.status);
  } catch {
    if (alive(run)) fail("network");
  } finally {
    polling = false;
  }
};

const tick = () => {
  if (!flow.value) return;
  remainingMs.value = Date.parse(flow.value.expiresAt) - nowMs();
  if (remainingMs.value <= 0 && phase.value === "waiting") fail("expired");
};

// scenario = ?result= ครั้งแรกเท่านั้น — กดสร้าง QR ใหม่ / ลองใหม่แล้วเป็นการเข้าสู่ระบบปกติ
// เรียกซ้อนได้: รอบก่อนถูกปิด (endRun) และผลของรอบก่อนที่มาทีหลังถูกทิ้ง
const start = async (scenario) => {
  if (disposed) return;
  endRun();
  const run = runId;
  phase.value = "loading";
  error.value = "";
  flow.value = null;
  polling = false;
  let next;
  try {
    next = await authApi.thaidStart({ scenario });
  } catch {
    if (alive(run)) fail("network");
    return;
  }
  if (!alive(run)) return;
  flow.value = next;
  phase.value = "waiting";
  tick();
  tickTimer = setInterval(tick, 1000);
  pollTimer = setInterval(poll, POLL_MS);
};

const regenerate = () => {
  if (route.query.result) router.replace({ query: { ...route.query, result: undefined } });
  start();
};

const openApp = async () => {
  const run = runId;
  if (!flow.value || !alive(run)) return;
  await authApi.thaidOpenApp(flow.value);
  if (alive(run)) poll();
};

onMounted(() => start(SCENARIOS.includes(route.query.result) ? route.query.result : undefined));

const err = computed(() => t.errors[error.value]);
const showQr = computed(() => phase.value === "loading" || phase.value === "waiting");
</script>

<template>
  <AuthLayout>
    <StepIndicator :steps="t.steps" :current="stepIndex" :complete="phase === 'success'" compact class="mb-8" />

    <div class="d-flex align-center ga-3 mb-1">
      <IconTile :icon="t.icon" tone="blue" />
      <h1 class="pf-type-h1 text-text-primary">{{ t.title }}</h1>
    </div>
    <p class="pf-type-body-md text-text-secondary mt-2 mb-6">{{ t.subtitle }}</p>

    <!-- สำเร็จ -->
    <div v-if="phase === 'success'" class="text-center py-4" aria-live="polite">
      <IconTile icon="fas fa-circle-check" tone="green" size="lg" class="mx-auto mb-4" />
      <h2 class="pf-type-h3 text-text-primary">{{ t.successTitle }}</h2>
      <p class="pf-type-body-md text-text-secondary mt-2 mb-6">{{ t.success(signedInName) }}</p>
      <v-btn color="bg-bg-inverse" block class="pf-type-label-lg" @click="goNext">
        {{ t.continue }}
        <v-icon icon="fas fa-chevron-right" size="x-small" end class="text-text-on-inverse-muted" />
      </v-btn>
    </div>

    <!-- ผิดพลาด -->
    <template v-else-if="phase === 'error'">
      <AlertBox :tone="err.tone" :icon="err.icon" :title="err.title" class="mb-6" role="alert">{{ err.body }}</AlertBox>
      <div class="d-flex flex-column ga-3">
        <v-btn v-if="DEAD_ENDS.includes(error)" color="bg-bg-inverse" block class="pf-type-label-lg" :to="backTo">{{ t.back }}</v-btn>
        <v-btn v-else color="bg-bg-inverse" block class="pf-type-label-lg" prepend-icon="fas fa-rotate-right" @click="regenerate">
          {{ error === "network" ? t.retry : t.regenerate }}
        </v-btn>
        <SecondaryButton v-if="error === 'unlinked'" block prepend-icon="fas fa-rotate-right" @click="regenerate">{{ t.regenerate }}</SecondaryButton>
        <SecondaryButton v-else-if="error !== 'locked'" block :to="backTo">{{ t.back }}</SecondaryButton>
      </div>
    </template>

    <!-- กำลังยืนยันในแอป -->
    <div v-else-if="phase === 'verifying'" class="text-center pf-bordered rounded-xl pa-8" aria-live="polite">
      <v-progress-circular indeterminate color="primary" class="mb-4" />
      <h2 class="pf-type-h3 text-text-primary">{{ t.verifyingTitle }}</h2>
      <p class="pf-type-body-md text-text-secondary mt-2">{{ t.verifying }}</p>
    </div>

    <!-- รอสแกน: จอกว้าง QR เด่น · จอแคบปุ่มเปิดแอปเด่น -->
    <template v-if="showQr">
      <v-btn
        v-if="!mdAndUp"
        color="bg-bg-inverse"
        block
        class="pf-type-label-lg mb-4"
        prepend-icon="fas fa-mobile-screen-button"
        :disabled="phase !== 'waiting'"
        @click="openApp"
      >
        {{ t.openApp }}
      </v-btn>
      <p v-if="!mdAndUp" class="pf-type-caption text-text-tertiary text-center mb-3">{{ t.otherDevice }}</p>

      <div class="pf-bordered rounded-xl pa-5 d-flex flex-column align-center" aria-live="polite">
        <div class="qr-box" :class="{ 'qr-box--sm': !mdAndUp }">
          <QrCode v-if="flow" :value="flow.qrPayload" :label="t.qrLabel" />
          <div v-else class="qr-box__loading d-flex align-center justify-center bg-bg-surface-muted rounded-lg">
            <v-progress-circular indeterminate color="primary" :aria-label="t.preparing" />
          </div>
        </div>
        <p class="pf-type-label-md text-text-secondary mt-3">
          <v-icon icon="far fa-clock" size="x-small" class="me-1" />
          <span v-if="flow">{{ t.expiresIn(remaining) }}</span>
          <span v-else>{{ t.preparing }}</span>
        </p>
        <v-btn variant="text" color="primary" :height="size['control-sm']" prepend-icon="fas fa-rotate-right" class="mt-1" :disabled="!flow" @click="regenerate">
          {{ t.regenerate }}
        </v-btn>
      </div>

      <SecondaryButton v-if="mdAndUp" block icon="fas fa-mobile-screen-button" class="mt-4" :disabled="phase !== 'waiting'" @click="openApp">
        {{ t.openApp }}
      </SecondaryButton>
    </template>

    <!-- วิธีเข้าสู่ระบบ 3 ขั้น -->
    <section v-if="phase !== 'success'" class="mt-6" :aria-label="t.howTitle">
      <h2 class="pf-type-label-md text-text-primary mb-3">{{ t.howTitle }}</h2>
      <ol class="how d-flex flex-column ga-3">
        <li v-for="(s, i) in t.how" :key="s.text" class="d-flex align-start ga-3 pf-type-body-sm text-text-secondary">
          <span class="how__no d-flex align-center justify-center rounded-circle bg-bg-subtle pf-type-caption-strong text-text-primary flex-shrink-0">
            {{ i + 1 }}
          </span>
          <v-icon :icon="s.icon" size="small" color="icon-muted" class="mt-1" />
          <span>{{ s.text }}</span>
        </li>
      </ol>
    </section>

    <SecondaryButton v-if="phase !== 'error' && phase !== 'success'" block :to="backTo" class="mt-6">{{ t.back }}</SecondaryButton>
  </AuthLayout>
</template>

<style scoped>
.qr-box {
  width: calc(var(--pf-space-120) * 2);
}
.qr-box--sm {
  width: calc(var(--pf-space-120) + var(--pf-space-40));
}
.qr-box__loading {
  aspect-ratio: 1;
}
.how {
  list-style: none;
}
.how__no {
  width: var(--pf-space-24);
  height: var(--pf-space-24);
}
</style>
