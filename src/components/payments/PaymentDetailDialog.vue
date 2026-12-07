<script setup>
// Dialog รายละเอียดการชำระเงิน (D13 › ปุ่ม View)
import { computed } from "vue";
import AppDialog from "@/components/AppDialog.vue";
import AlertBox from "@/components/AlertBox.vue";
import KeyValueList from "@/components/KeyValueList.vue";
import StatusBadge from "@/components/StatusBadge.vue";
import SecondaryButton from "@/components/SecondaryButton.vue";
import { paymentsText } from "@/content/payments.js";
import { emailText } from "@/content/notifications.js";
import { common } from "@/content/common.js";
import { banks, payMethods, paymentStatuses } from "@/mocks/payments.js";
import { formatDateTime, formatMoney } from "@/utils/format.js";

const props = defineProps({
  payment: { type: Object, default: null },
});
const open = defineModel({ type: Boolean, default: false });

const t = paymentsText.detail;
const f = t.fields;
const dash = (v) => v ?? t.empty;

const sections = computed(() => {
  const p = props.payment;
  if (!p) return [];
  return [
    {
      title: t.payer,
      items: [
        { label: f.company, value: p.company },
        { label: f.taxId, value: p.taxId },
        { label: f.requestNo, value: p.requestNo },
        { label: f.id, value: p.id },
      ],
    },
    {
      title: t.bill,
      items: [
        { label: f.method, value: payMethods[p.method ?? "bill"].label },
        { label: f.ref1, value: p.ref1 },
        { label: f.ref2, value: p.ref2 },
        { label: f.bank, value: `${p.bankCode} · ${banks[p.bankCode]}` },
        { label: f.amount, value: formatMoney(p.amount) },
        { label: f.sentAt, value: formatDateTime(p.sentAt) },
      ],
    },
    {
      title: t.result,
      items: [
        { label: f.status, value: p.status, badge: true },
        { label: f.paidAt, value: p.paidAt ? formatDateTime(p.paidAt) : dash() },
        { label: f.receiptNo, value: dash(p.receiptNo) },
      ],
    },
  ];
});

// ร่องรอยอีเมลแจ้งผู้ยื่นเมื่อชำระไม่สำเร็จ (G-06 · TOR 7.8.36)
const ef = emailText.fields;
const emailItems = computed(() => {
  const n = props.payment?.notification;
  if (!n) return null;
  return {
    meta: [
      { label: ef.to, value: n.to },
      { label: ef.at, value: formatDateTime(n.at) },
    ],
    content: [
      { label: ef.subject, value: n.subject },
      { label: ef.summary, value: n.summary },
    ],
  };
});
</script>

<template>
  <AppDialog v-model="open" :title="t.title" :subtitle="payment?.id">
    <template v-if="payment">
      <section v-for="(s, i) in sections" :key="s.title" :class="{ 'mt-6': i }">
        <h3 class="pf-type-label-lg text-text-primary mb-3">{{ s.title }}</h3>
        <KeyValueList :items="s.items" :columns="2">
          <template #value="{ item }">
            <StatusBadge v-if="item.badge" :tone="paymentStatuses[item.value].tone" dot>
              {{ paymentStatuses[item.value].label }}
            </StatusBadge>
            <template v-else>{{ item.value }}</template>
          </template>
        </KeyValueList>
      </section>
      <AlertBox v-if="payment.status === 'failed'" tone="danger" :title="payment.failReason" class="mt-6">
        {{ t.failedNote }}
      </AlertBox>
      <section v-if="emailItems" class="mt-6">
        <h3 class="pf-type-label-lg text-text-primary mb-3 d-flex align-center ga-2">
          {{ emailText.sectionTitle }}
          <StatusBadge tone="success" dot>{{ emailText.sent }}</StatusBadge>
        </h3>
        <KeyValueList :items="emailItems.meta" :columns="2" />
        <KeyValueList :items="emailItems.content" class="mt-4" />
      </section>
      <AlertBox v-else-if="payment.status === 'pending'" tone="warning" class="mt-6">{{ t.pendingNote[payment.method ?? "bill"] }}</AlertBox>
      <AlertBox v-else-if="payment.status === 'cancelled'" tone="neutral" :title="t.cancelledTitle" class="mt-6">
        {{ t.cancelledNote(formatDateTime(payment.cancelledAt), payment.cancelReason) }}
      </AlertBox>
    </template>
    <template #actions>
      <SecondaryButton @click="open = false">{{ common.actions.close }}</SecondaryButton>
    </template>
  </AppDialog>
</template>
