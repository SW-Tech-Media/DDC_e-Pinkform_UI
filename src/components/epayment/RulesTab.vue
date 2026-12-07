<script setup>
// B-26 แท็บ 4 · กติกาและการแจ้งเตือน (ข้อเสนอทั้งแท็บ — US-EP-05) · อายุคำสั่งชำระผูก Q-07
// แก้ได้เมื่อมีสิทธิ์ "แก้ไข" ของเมนู · การแจ้งเตือนในระบบแสดงที่กระดิ่งบน Topbar (AC-43)
import { computed, ref } from "vue";
import AlertBox from "@/components/AlertBox.vue";
import FieldLabel from "@/components/FieldLabel.vue";
import SectionCard from "@/components/SectionCard.vue";
import { epaymentText } from "@/content/epayment.js";
import { groups } from "@/mocks/users-roles.js";
import { useEpaymentStore } from "@/stores/epayment.js";
import { size } from "@/design/tokens.js";

const emit = defineEmits(["notify"]);
const store = useEpaymentStore();
const t = epaymentText.rules;
const e = t.errors;
const canEdit = computed(() => store.perms.editRules);

const draft = ref(null);
const formRef = ref(null);
const load = () => {
  draft.value = JSON.parse(JSON.stringify(store.rules));
  formRef.value?.resetValidation();
};
load();

const groupItems = Object.entries(groups).map(([value, title]) => ({ value, title }));
const switches = ["alertMissingFile", "alertMismatch", "alertConnectionFail"];
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const intRange = (v) => (/^\d+$/.test(String(v ?? "")) && Number(v) >= 1 && Number(v) <= 30) || e.integerRange;
const rules = {
  days: [intRange],
  emails: [(list) => (list ?? []).every(isEmail) || e.email((list ?? []).find((x) => !isEmail(x)))],
  // เปิดแจ้งทางอีเมลแต่ไม่มีผู้รับ → บันทึกไม่ได้ (AC-42)
  recipients: [() => !draft.value.channels.includes("email") || draft.value.recipientGroups.length + draft.value.extraEmails.length > 0 || e.recipients],
};

const onOff = (v) => (v ? t.on : t.off);
const describe = (r) => ({
  [t.orderExpiryDays]: String(r.orderExpiryDays),
  [t.alertMissingFile]: onOff(r.alertMissingFile),
  [t.alertMismatch]: onOff(r.alertMismatch),
  [t.alertConnectionFail]: onOff(r.alertConnectionFail),
  [t.overdueDays]: String(r.overdueDays),
  [t.channels]: r.channels.map((c) => t.channelOptions[c]).join(t.listSeparator),
  [t.recipientGroups]: r.recipientGroups.map((g) => groups[g]).join(t.listSeparator),
  [t.extraEmails]: r.extraEmails.join(t.listSeparator),
});
const save = async () => {
  const { valid } = await formRef.value.validate();
  if (!valid) return;
  const data = { ...draft.value, orderExpiryDays: Number(draft.value.orderExpiryDays), overdueDays: Number(draft.value.overdueDays) };
  const before = describe(store.rules);
  const after = describe(data);
  const changes = Object.keys(after)
    .filter((field) => before[field] !== after[field])
    .map((field) => ({ field, before: before[field], after: after[field] }));
  if (!changes.length) {
    emit("notify", epaymentText.noChanges);
    return;
  }
  store.saveRules(data, changes);
  load();
  emit("notify", t.saved);
};
</script>

<template>
  <v-form ref="formRef" :readonly="!canEdit" @submit.prevent="save">
    <AlertBox v-if="!canEdit" tone="info" icon="fas fa-lock" class="mb-4">{{ t.readOnly }}</AlertBox>

    <v-row>
      <v-col cols="12" lg="6">
        <SectionCard :title="t.sectionOrder" class="mb-6">
          <FieldLabel :label="t.orderExpiryDays" required for="ep-g-expiry" />
          <v-text-field
            id="ep-g-expiry"
            v-model="draft.orderExpiryDays"
            :rules="rules.days"
            :hint="t.orderExpiryHint"
            persistent-hint
            inputmode="numeric"
            hide-details="auto"
            class="short"
          />
        </SectionCard>

        <SectionCard :title="t.sectionAlerts">
          <div class="d-flex flex-column ga-1 mb-4">
            <v-switch v-for="k in switches" :key="k" v-model="draft[k]" :label="t[k]" color="success" inset hide-details density="compact" />
          </div>
          <FieldLabel :label="t.overdueDays" required for="ep-g-overdue" />
          <v-text-field
            id="ep-g-overdue"
            v-model="draft.overdueDays"
            :rules="rules.days"
            :hint="t.overdueHint"
            persistent-hint
            inputmode="numeric"
            hide-details="auto"
            class="short"
          />
        </SectionCard>
      </v-col>

      <v-col cols="12" lg="6">
        <SectionCard :title="t.sectionRecipients" class="mb-6">
          <fieldset class="group mb-4">
            <legend class="pf-type-label-md text-text-primary mb-1">{{ t.channels }}</legend>
            <div class="d-flex flex-wrap column-gap-4">
              <v-checkbox
                v-for="(label, value) in t.channelOptions"
                :key="value"
                v-model="draft.channels"
                :value="value"
                :label="label"
                :readonly="!canEdit"
                color="primary"
                density="compact"
                hide-details
              />
            </div>
          </fieldset>
          <FieldLabel :label="t.recipientGroups" for="ep-g-groups" />
          <v-select
            id="ep-g-groups"
            v-model="draft.recipientGroups"
            :items="groupItems"
            :rules="rules.recipients"
            :placeholder="t.recipientGroupsPlaceholder"
            multiple
            chips
            :closable-chips="canEdit"
            hide-details="auto"
            class="mb-4"
          />
          <FieldLabel :label="t.extraEmails" for="ep-g-emails" />
          <v-combobox
            id="ep-g-emails"
            v-model="draft.extraEmails"
            :rules="rules.emails"
            :placeholder="t.extraEmailsPlaceholder"
            :hint="t.extraEmailsHint"
            persistent-hint
            multiple
            chips
            :closable-chips="canEdit"
            hide-details="auto"
          />
        </SectionCard>

        <SectionCard :title="t.sectionControl">
          <v-switch :model-value="true" :label="t.confirmFinancial" color="success" inset hide-details density="compact" readonly />
          <p class="pf-type-caption text-text-secondary mt-2">
            <v-icon icon="fas fa-lock" size="x-small" class="me-1" />{{ t.confirmFinancialHint }}
          </p>
        </SectionCard>
      </v-col>
    </v-row>

    <div v-if="canEdit" class="d-flex flex-wrap justify-end ga-2 mt-6">
      <v-btn variant="outlined" color="secondary" :height="size['control-lg']" @click="load">{{ t.reset }}</v-btn>
      <v-btn color="primary" prepend-icon="fas fa-check" :height="size['control-lg']" @click="save">{{ t.save }}</v-btn>
    </div>
  </v-form>
</template>

<style scoped>
.group {
  border: 0;
}
.short {
  max-width: calc(var(--pf-space-120) * 2);
}
</style>
