// ตั้งค่า e-Payment และกระทบยอด (B-26) — ข้อมูลจำลอง + การแก้ไขในรอบนี้ (ใช้ร่วมกันทุกแท็บและกระดิ่งแจ้งเตือนบน Topbar)
// ชั่วคราวจนกว่าจะมี API: backend เป็นเจ้าของค่าตั้งค่า ตรวจสิทธิ์ ตรวจไฟล์ เทียบรายการ และบันทึก Audit Log เอง (BR-EP-12)
// ค่าลับ (Client Secret / รหัสผ่าน SFTP / SSH Private Key) ไม่เก็บใน store — เก็บเฉพาะวันที่ตั้งค่า (BR-EP-09)
import { defineStore } from "pinia";
import {
  catalogs as seedCatalogs,
  connections as seedConnections,
  editHistory,
  reconFiles,
  rules as seedRules,
  sftpSettings,
} from "@/mocks/epayment.js";
import { banks } from "@/mocks/banks.js";
import { epaymentText as t } from "@/content/epayment.js";
import { formatDate } from "@/utils/format.js";
import { useSessionStore } from "@/stores/session.js";
import { useAuditStore } from "@/stores/audit.js";

const deep = (o) => JSON.parse(JSON.stringify(o));
// ประวัติ / Audit Log บันทึกเฉพาะ field ที่ค่าก่อน – หลังต่างกันจริง
const onlyChanged = (changes) => changes.filter((c) => c.before !== c.after);

// การกระทำในประวัติการแก้ไข → key การกระทำของ Audit Log (auditText.actions)
const AUDIT_ACTION = {
  create: "create",
  update: "update",
  delete: "delete",
  test: "testConnection",
  upload: "uploadFile",
  fetch: "fetchFile",
  handle: "update",
  confirm: "confirmReconcile",
  reopen: "reopenReconcile",
  download: "download",
  export: "export",
};

// สถานะไฟล์ที่ฝ่ายการเงินต้องดำเนินการ
export const ACTION_STATUSES = ["mismatched", "missing", "invalid"];
// รายการไม่ตรงที่ยังไม่ "แก้ไขแล้ว"
export const openIssuesOf = (file) => file.items.filter((i) => i.result !== "matched" && i.handling !== "resolved");
// ผลต่าง = ยอดไฟล์ − ยอดระบบ (null = ยังไม่มีไฟล์ที่เทียบได้)
export const diffOf = (file) => (file.fileAmount === null ? null : file.fileAmount - file.systemAmount);
export const bankName = (code) => t.bankLabel(code, banks[code]);
// จำนวนรายการและยอดรวมของไฟล์เท่ากับระบบ
const balanced = (file) => file.fileCount === file.systemCount && Math.abs((file.fileAmount ?? 0) - file.systemAmount) < 0.005;
const allMatched = (file) => file.items.every((i) => i.result === "matched");
// "ตรงกันทั้งหมด" = ทุกรายการตรง และจำนวน / ยอดรวมของไฟล์เท่ากับระบบ (BR-EP-01)
const comparedStatus = (file) => (allMatched(file) && balanced(file) ? "matched" : "mismatched");

export const useEpaymentStore = defineStore("epayment", {
  state: () => ({
    connections: deep(seedConnections),
    catalogs: deep(seedCatalogs),
    files: deep(reconFiles),
    sftp: deep(sftpSettings),
    rules: deep(seedRules),
    history: deep(editHistory), // ใหม่ → เก่า
  }),
  getters: {
    // กฎระดับแท็บตามกลุ่มงาน (BR-EP-02) บนสิทธิ์รายเมนู `epayment` — backend ตรวจจริงอีกครั้ง
    //   IT (Admin / Super Admin) แก้การเชื่อมต่อและการตั้งค่ารับไฟล์ · ฝ่ายการเงินแก้เลขแคตตาล็อก
    //   จัดการรายการไม่ตรง / ยืนยันกระทบยอด / ดาวน์โหลดไฟล์ต้นฉบับ ต้องมีสิทธิ์ "อนุมัติ" · เปิดรอบใหม่เฉพาะ Super Admin
    perms() {
      const session = useSessionStore();
      const a = session.account;
      const it = a?.group === "it";
      const finance = a?.group === "finance";
      const superAdmin = a?.role === "superadmin";
      const can = (action) => session.can("epayment", action);
      return {
        editBank: can("edit") && (it || superAdmin),
        editSftp: can("edit") && (it || superAdmin),
        createCatalog: can("create") && (finance || superAdmin),
        editCatalog: can("edit") && (finance || superAdmin),
        deleteCatalog: can("delete") && (finance || superAdmin),
        upload: can("create"),
        fetch: can("edit"),
        handle: can("approve"),
        confirm: can("approve"),
        download: can("approve"),
        reopen: can("approve") && superAdmin,
        editRules: can("edit"),
      };
    },
    fileById: (state) => (id) => state.files.find((f) => f.id === id) ?? null,
    needAction: (state) => state.files.filter((f) => ACTION_STATUSES.includes(f.status)),
    // การแจ้งเตือนบนกระดิ่ง Topbar (AC-43) ตามกติกาแท็บ 4: ช่องทาง "ในระบบ" + กลุ่มงานผู้รับแจ้ง
    alerts(state) {
      const session = useSessionStore();
      const a = session.account;
      const r = state.rules;
      if (!a || !session.can("epayment") || !r.channels.includes("inApp")) return [];
      if (a.role !== "superadmin" && !r.recipientGroups.includes(a.group)) return [];
      const files = this.needAction
        .filter((f) => (f.status === "mismatched" ? r.alertMismatch : r.alertMissingFile))
        .map((f) => ({ key: f.id, kind: "file", status: f.status, bankCode: f.bankCode, date: f.date, open: openIssuesOf(f).length }));
      const failed = r.alertConnectionFail
        ? state.connections
            .filter((c) => c.env === "production" && c.lastTest.result === "fail")
            .map((c) => ({ key: c.id, kind: "connection", bankCode: c.bankCode }))
        : [];
      return [...files, ...failed];
    },
  },
  actions: {
    // บันทึกประวัติการแก้ไขของแท็บ + Audit Log (menu "epayment") — เหตุผลเก็บเป็นฟิลด์หนึ่งของ Audit Log
    // เวลา = เวลาของรายการ Audit Log ที่เพิ่งบันทึก (stores/audit.js ใช้นาฬิกาของ Prototype — utils/clock.js) — การกระทำเดียวกันแสดงเวลาเดียวกันทั้งสองที่แน่นอน
    // คืนเวลาที่บันทึก — action ใช้ค่าเดียวกันประทับลงข้อมูล (วันที่ทดสอบ / รับไฟล์ / ยืนยัน)
    log(tab, action, target, changes = [], reason = "") {
      const audit = useAuditStore();
      const withReason = reason ? [...changes, { field: t.history.reasonField, before: null, after: reason }] : changes;
      audit.record("epayment", AUDIT_ACTION[action], target, withReason);
      const at = audit.entries[0].at;
      this.history.unshift({ at, by: useSessionStore().user.name, tab, action, target, changes, reason });
      return at;
    },

    // ---------- แท็บ 1 ----------
    saveConnection(id, data, changes, reason, secretChanged) {
      const c = this.connections.find((x) => x.id === id);
      Object.assign(c, deep(data));
      const at = this.log("bank", "update", t.bank.historyTarget(bankName(c.bankCode), t.bank.env[c.env]), changes, reason);
      if (secretChanged) c.secretSetAt = at;
    },
    recordBankTest(id, outcome) {
      const c = this.connections.find((x) => x.id === id);
      const text = (r) => [t.bank.testResult[r.result], r.message].filter(Boolean).join(" · ");
      const at = this.log("bank", "test", t.bank.historyTarget(bankName(c.bankCode), t.bank.env[c.env]), [
        { field: t.bank.form.sectionTest, before: text(c.lastTest), after: text(outcome) },
      ]);
      c.lastTest = { ...outcome, at };
    },

    // ---------- แท็บ 2 ----------
    // autoClose: [{ id, to }] = รายการเดิมที่ระบบปิดในวันก่อนวันที่มีผลของรายการใหม่ (BR-EP-06)
    saveCatalog({ mode, id, data, autoClose, changes, reason }) {
      const at = this.log("catalog", mode === "edit" ? "update" : "create", t.catalog.historyTarget(data.code, data.nameTh), changes, reason);
      const stamp = { updatedBy: useSessionStore().user.name, updatedAt: at };
      autoClose.forEach((x) => Object.assign(this.catalogs.find((c) => c.id === x.id), { to: x.to, ...stamp }));
      if (mode === "edit") Object.assign(this.catalogs.find((c) => c.id === id), deep(data), stamp);
      else this.catalogs.push({ ...deep(data), id: Math.max(...this.catalogs.map((c) => c.id)) + 1, used: false, ...stamp });
    },
    deleteCatalog(id) {
      const c = this.catalogs.find((x) => x.id === id);
      if (!c || c.used) return false;
      this.catalogs = this.catalogs.filter((x) => x.id !== id);
      this.log("catalog", "delete", t.catalog.historyTarget(c.code, c.nameTh), [
        { field: t.catalog.fields.code, before: c.code, after: null },
        { field: t.catalog.fields.rate, before: c.rate.toFixed(2), after: null },
      ]);
      return true;
    },

    // ---------- แท็บ 3 · ไฟล์กระทบยอด ----------
    // result = ผลจาก recon-utils: { ok, error, header, details, items } · system = รายการชำระแล้วของวัน / ธนาคารนั้น
    // content = เนื้อไฟล์ที่อัปโหลด เก็บไว้ให้ดาวน์โหลดไฟล์ต้นฉบับของรอบได้ (ชั่วคราวจนกว่าจะมี API — backend เก็บไฟล์เอง)
    // คืน null เมื่อรอบนั้นยืนยันกระทบยอดแล้ว (แทนที่ไฟล์ไม่ได้ — BR-EP-04)
    applyUpload({ bankCode, date, fileName, sizeBytes, checksum, reason, result, system, content = "" }) {
      let file = this.fileById(`${bankCode}-${date}`);
      if (file?.status === "confirmed") return null;
      if (!file) {
        file = { id: `${bankCode}-${date}`, date, bankCode, versions: 0, items: [], attempts: 0 };
        this.files.push(file);
        this.files.sort((a, b) => b.date.localeCompare(a.date));
        file = this.fileById(file.id);
      }
      // ค่าก่อนแทนที่ไฟล์ (รอบที่มีไฟล์อยู่แล้ว) — ใช้เทียบในประวัติ
      const before = {
        source: file.source ? t.reconcile.sources[file.source] : null,
        checksum: file.checksum || null,
        status: file.status ? t.reconcile.fileStatuses[file.status].label : null,
      };
      const f = t.reconcile.upload.fields;
      Object.assign(file, {
        fileName,
        content,
        source: "manual",
        fileCount: result.ok ? result.details.length : result.header?.count ?? null,
        fileAmount: result.ok ? result.details.reduce((a, d) => a + d.amount, 0) : null,
        systemCount: system.length,
        systemAmount: system.reduce((a, p) => a + p.amount, 0),
        checksum,
        sizeBytes,
        uploadedBy: useSessionStore().user.name,
        reason,
        confirmedBy: "",
        confirmedAt: null,
        invalidReason: result.ok ? null : { type: result.error, header: result.header?.count ?? 0, detail: result.details.length },
        versions: (file.versions ?? 0) + 1,
        items: result.ok ? result.items : [],
      });
      const status = result.ok ? comparedStatus(file) : "invalid";
      file.status = status;
      file.receivedAt = this.log(
        "reconcile",
        "upload",
        t.reconcile.historyTarget.upload(fileName, bankName(bankCode)),
        onlyChanged([
          { field: f.source, before: before.source, after: t.reconcile.sources.manual },
          { field: f.checksum, before: before.checksum, after: checksum },
          { field: f.status, before: before.status, after: t.reconcile.fileStatuses[status].label },
        ]),
        reason
      );
      return file;
    },
    // คืน false เมื่อรอบนั้นยืนยันกระทบยอดแล้ว (อ่านอย่างเดียว — BR-EP-04), ไม่พบรายการ หรือไม่มีค่าใดเปลี่ยน (ไม่บันทึกประวัติ)
    handleItem(fileId, itemId, data) {
      const file = this.fileById(fileId);
      const item = file?.items.find((i) => i.id === itemId);
      if (!item || file.status === "confirmed") return false;
      const f = t.reconcile.item.fields;
      const h = t.reconcile.handling;
      const label = (key) => (key ? t.reconcile.resolutions[key] : null);
      // วิธีแก้ไขเก็บเฉพาะเมื่อสถานะเป็น "แก้ไขแล้ว" — ใช้ค่าที่เก็บจริงทั้งในประวัติและข้อมูล
      const resolution = data.handling === "resolved" ? data.resolution ?? null : null;
      const note = (data.note ?? "").trim();
      // บันทึกเฉพาะ field ที่ค่าเปลี่ยนจริง (เช่น รอตรวจสอบ → รอตรวจสอบ ไม่ลงประวัติ) · หมายเหตุบันทึกเป็นค่าเดิม → ใหม่
      const changes = [];
      if (data.handling !== item.handling) changes.push({ field: f.handling, before: item.handling ? h[item.handling].label : null, after: h[data.handling].label });
      if (resolution !== (item.resolution ?? null)) changes.push({ field: f.resolution, before: label(item.resolution), after: label(resolution) });
      if (note !== (item.note ?? "")) changes.push({ field: f.note, before: item.note || null, after: note || null });
      if (data.evidenceName) changes.push({ field: f.evidence, before: null, after: data.evidenceName });
      if (!changes.length) return false;
      const handledAt = this.log("reconcile", "handle", t.reconcile.historyTarget.item(item.payId ?? item.ref1, formatDate(file.date), bankName(file.bankCode)), changes);
      Object.assign(item, { handling: data.handling, resolution, note, handledBy: useSessionStore().user.name, handledAt });
      return true;
    },
    // ยืนยันได้เมื่อทุกรายการ "ตรง" หรือ "แก้ไขแล้ว" (BR-EP-04) — คืน false ถ้ายังไม่ครบ
    // ผลต่างของจำนวน / ยอดรวมต้องมีรายการไม่ตรงที่ "แก้ไขแล้ว" รองรับ: ถ้าทุกรายการ "ตรง" ยอดไฟล์ต้องเท่ากับระบบ
    confirmFile(fileId) {
      const file = this.fileById(fileId);
      if (!file || !["matched", "mismatched"].includes(file.status) || openIssuesOf(file).length) return false;
      if (allMatched(file) && !balanced(file)) return false;
      const before = t.reconcile.fileStatuses[file.status].label;
      const confirmedAt = this.log("reconcile", "confirm", t.reconcile.historyTarget.file(formatDate(file.date), bankName(file.bankCode)), [
        { field: t.reconcile.detail.statusField, before, after: t.reconcile.fileStatuses.confirmed.label },
      ]);
      Object.assign(file, { status: "confirmed", confirmedBy: useSessionStore().user.name, confirmedAt });
      return true;
    },
    reopenFile(fileId, reason) {
      const file = this.fileById(fileId);
      const status = comparedStatus(file);
      Object.assign(file, { status, confirmedBy: "", confirmedAt: null });
      this.log(
        "reconcile",
        "reopen",
        t.reconcile.historyTarget.file(formatDate(file.date), bankName(file.bankCode)),
        [{ field: t.reconcile.detail.statusField, before: t.reconcile.fileStatuses.confirmed.label, after: t.reconcile.fileStatuses[status].label }],
        reason
      );
    },
    logFetch() {
      this.log("reconcile", "fetch", t.reconcile.historyTarget.fetch);
    },
    logExport(fileName, n) {
      this.log("reconcile", "export", t.reconcile.historyTarget.export(fileName, n));
    },
    logDownload(file) {
      this.log("reconcile", "download", t.reconcile.historyTarget.upload(file.fileName, bankName(file.bankCode)));
    },

    // ---------- แท็บ 3 · การตั้งค่ารับไฟล์ ----------
    saveSftp(bankCode, data, changes) {
      Object.assign(this.sftp.find((s) => s.bankCode === bankCode), deep(data));
      this.log("reconcile", "update", t.sftp.historyTarget(bankName(bankCode)), changes);
    },
    recordSftpTest(bankCode, outcome) {
      const s = this.sftp.find((x) => x.bankCode === bankCode);
      const text = (r) => [t.bank.testResult[r.result], r.message].filter(Boolean).join(" · ");
      const at = this.log("reconcile", "test", t.sftp.historyTarget(bankName(bankCode)), [{ field: t.sftp.lastTest, before: text(s.lastTest), after: text(outcome) }]);
      s.lastTest = { ...outcome, at };
    },

    // ---------- แท็บ 4 ----------
    saveRules(data, changes) {
      Object.assign(this.rules, deep(data));
      this.log("rules", "update", t.rules.historyTarget, changes);
    },
  },
});
