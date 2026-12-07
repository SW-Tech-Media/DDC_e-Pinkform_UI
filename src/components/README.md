# Components & กฎการสร้างหน้า

## กฎ

1. **ห้าม hardcode** สี / px / ฟอนต์ / เงา / radius ในหน้าหรือ component
   - สี → ชื่อสีใน `src/design/tokens.js` ผ่าน Vuetify: `color="primary"`, `class="bg-bg-subtle text-text-secondary"`, CSS `rgb(var(--v-theme-border-default))`
   - ระยะ / ขนาด / radius / เงา → `var(--pf-space-16)`, `var(--pf-size-control-md)`, `var(--pf-radius-lg)`, `var(--pf-shadow-card)`
   - ตัวอักษร → class `.pf-type-h2`, `.pf-type-body-sm`, `.pf-type-label-md`, `.pf-type-caption`, `.pf-type-kpi` … (ดู `font.scale` ใน tokens.js)
   - ⚠️ prop `color` ของ Vuetify **ตัดคำนำหน้า `bg-` / `text-` ออก** ชื่อสีที่ขึ้นต้นด้วย `bg-` หรือ `text-` (เช่น `bg-inverse`, `text-secondary`) จึงใส่ใน `color` ไม่ได้ ให้ใช้ class แทน (`class="bg-bg-inverse text-text-on-inverse"`) หรือเขียนคำนำหน้าซ้ำ (`color="bg-bg-inverse"`, `color="text-text-link"`) — ส่วนสีอื่น (`primary`, `accent-teal-subtle`, `border-strong`, `icon-muted` …) ใส่ใน `color` ได้ตามปกติ
   - class `rounded-*` ที่มี: `rounded-0`, `rounded-sm`, `rounded` (md), `rounded-lg`, `rounded-xl`, `rounded-pill`, `rounded-circle` — ถ้าต้องการ xs ใช้ `border-radius: var(--pf-radius-xs)`
   - ระยะห่างใช้ utility ของ Vuetify ได้ (`pa-6` = 24px = space-24, `ga-4` = 16px) เพราะฐาน 4 ตรงกับ token
   - ค่าที่ต้องเป็นตัวเลขใน JS (เช่น `:height` ของ v-btn) ใช้ `size[...]` จาก tokens.js
2. **ใช้ Component เสมอ** — ใช้ของในโฟลเดอร์นี้ก่อน ถ้าไม่มีให้สร้าง component ใหม่ แล้วค่อยใช้ในหน้า
3. **ข้อความอยู่ใน `src/content/`**, **ข้อมูลจำลองอยู่ใน `src/mocks/`** — template ไม่เขียนข้อความ/ข้อมูลตรง ๆ
4. วันที่ / เวลา / เงิน / ตัวเลข จัดรูปแบบด้วย `src/utils/format.js` (ปี พ.ศ. อัตโนมัติ)

## Layouts (`src/layouts/`)

| Layout          | ใช้กับ                         | Props / Slots                                                     |
| --------------- | ------------------------------ | ----------------------------------------------------------------- |
| `PortalLayout`  | หน้า Portal, หน้าแรก Prototype   | `portal` (แสดงเมนู Portal + Footer) · slot `actions`               |
| `AuthLayout`    | D04 – D06 เข้าสู่ระบบ             | slot default = ฟอร์มด้านขวา                                         |
| `AdminLayout`   | หน้า Back Office ทั้งหมด          | `breadcrumb: [{ title, to? }]` · Sidebar/Topbar มาจาก content/navigation.js |

## Components

| Component          | ใช้ทำอะไร (Figma)                         | Props สำคัญ                                                                                   |
| ------------------ | ---------------------------------------- | -------------------------------------------------------------------------------------------- |
| `AppBrand`         | โลโก้ (Brand/Logo)                        | `inverse`, `subtitle`, `size`: lg · sm                                                                        |
| `PageHeader`       | หัวหน้าจอ Back Office                      | `title`, `description` · slot `actions`                                                       |
| `PageHero`         | แถบหัวหน้าจอ Portal (Web/Page Hero)        | `title`, `description`, `breadcrumb`, `overlap` (เว้นที่ให้การ์ดซ้อน)                           |
| `SectionCard`      | การ์ดมีหัวข้อ (Card/Header)                | `title`, `subtitle`, `flush` (ไม่มี padding — ใช้กับตาราง) · slot `header`, `actions`, `footer`   |
| `KpiCard`          | การ์ดตัวเลข (Card/KPI)                     | `icon`, `tone`, `label`, `value`, `caption`, `trend: { direction, value, text }`              |
| `IconTile`         | กล่องไอคอนพื้นอ่อน                         | `icon`, `tone`: teal · pink · blue · green · amber · red · neutral, `size`: md · lg              |
| `StatusBadge`      | Badge สถานะ                              | `tone`: success · warning · danger · info · neutral · accent, `dot`, `wrap` (ข้อความยาวตัดบรรทัดในคอลัมน์ตาราง) |
| `SvgIcon`          | ไอคอนเส้นจาก Figma (Icon/*) สีตาม currentColor | `name` = ชื่อไฟล์ใน `src/assets/icons/` · กำหนดขนาดด้วย CSS width/height |
| `SidebarItem`      | เมนูด้านข้าง (Web/Sidebar Item)            | `to`, `icon` (ชื่อ SvgIcon), `label`, `badge`, `active` |
| `SecondaryButton`  | ปุ่มรอง พื้นขาว ขอบเทา ตัวอักษรเข้ม (Button/Secondary) | `icon`, `height` (ชื่อ size เช่น `control-lg`) · props อื่นส่งต่อให้ v-btn                 |
| `AlertBox`         | กล่องแจ้งเตือน / ข้อมูล                     | `tone`, `title`, `icon` · slot `aside` (ปุ่ม/ตัวเลขด้านขวา)                                   |
| `FilterCard`       | แผงตัวกรอง + ปุ่ม ค้นหา / ล้าง               | `showReset` · emit `search`, `reset` · ใส่ `<v-col>` + field ใน slot                           |
| `FieldLabel`       | ป้ายชื่อเหนือช่องกรอก (Form/Field)          | `label`, `required`, `for`                                                                   |
| `StatusTabs`       | แท็บพร้อมตัวนับ (Tab/Item)                  | `tabs: [{ value, label, count? }]` · `v-model`                                              |
| `AppDataTable`     | ตาราง + Pagination (Table, Pagination)    | `headers`, `items`, `itemValue`, `paginate`, `perPage`, `showPerPage`, `total` (จำนวนรวมในระบบ), `rowClass(item)` (`'pf-row-highlight'` = แถวชมพู) · slot `item.<key>`, `no-data` (สร้าง slot ตาม headers ที่เปลี่ยนได้) · emit `click:row` · คอลัมน์ `actions` / `view` sticky ขวา และมีเส้นแบ่งเมื่อมีเนื้อหาซ่อนอยู่ข้างใต้ |
| `TablePagination`  | แถบเลื่อนหน้าแยก                           | `total` · `v-model:page`, `v-model:per-page`                                                |
| `BarChart`         | กราฟแท่ง (Chart/Bar Group)                 | `labels`, `series: [{ name, color: 'chart-series-1', data }]`, `ticks`, `max`, `axisLabel`, `hideLegend`     |
| `StepIndicator`    | ขั้นตอนแนวนอน (Stepper)                    | `steps: [{ label, caption? }]`, `current`, `complete`, `compact` (แบบบรรทัดเดียว ใช้หน้า Login — จอแคบป้ายขั้นตอนตัดบรรทัด) |
| `KeyValueList`     | รายการ ชื่อ–ค่า (List/Key Value)            | `items: [{ label, value }]`, `columns` · slot `value`                                         |
| `EntryCard`        | การ์ดลิงก์ (Card/Quick Link)               | `icon`, `tone`, `title`, `description`, `cta`, `to`                                          |
| `EmptyState`       | สถานะว่าง (State/Empty & Error)            | `icon`, `tone`, `title`, `description` · slot `actions`                                       |
| `PatchNotesDialog` | Dialog Patch Notes                       | `v-model`                                                                                    |
| `PortalFooter`     | Footer ของ Portal (อยู่ใน PortalLayout แล้ว) | —                                                                                            |
| `AppDialog`        | Dialog มาตรฐาน (Modal/Dialog)             | `title`, `subtitle`, `wide` · `v-model` · slot default, `actions` · ปิดแล้ว focus กลับที่เดิม · Enter ในช่องข้อความบรรทัดเดียวของ `<v-form>` = ส่งฟอร์ม (ฟอร์มต้องมี `@submit.prevent` = handler ของปุ่มบันทึก) |
| `ConfirmDialog`    | Dialog ยืนยัน                             | `title`, `message`, `confirmText`, `icon`, `tone`, `danger` · `v-model` · emit `confirm` · ปิดแล้ว focus กลับที่เดิม (ซ้อนบน Dialog อื่นได้) |
| `DateField`        | ช่องเลือกวันที่ / ช่วงวันที่ (ปี พ.ศ.)          | `range`, `placeholder`, `clearable`, `id`, `min` · `v-model` (ISO string หรือ [from, to]) · Enter / Space / ↓ เปิดปฏิทิน, Enter / Space เลือกวัน |
| `SegmentedControl` | ปุ่มเลือกแบบแบ่งช่อง (Segmented/Item)        | `options: [{ value, label }]`, `label` · `v-model`                                          |
| `CodeViewer`       | แสดงโค้ด XML / JSON พื้นเข้ม (ebXML Header, Payload, CPA, API) | ดู props ในไฟล์ |
| `TableIconButton`  | ปุ่มไอคอนในตาราง (ดู / แก้ไข / ลบ)          | `icon`, `label` (aria), `tone` (ชื่อสีไอคอน), `disabled` · emit `click`                        |

> อ่านรายละเอียด props จริงในไฟล์ก่อนใช้ทุกครั้ง · ห้ามสร้างตัวซ้ำของ component ในตารางนี้

> คู่มือแบบดูได้จริง (สี ตัวอักษร ระยะ ไอคอน และตัวอย่าง Component ทุกตัว) อยู่ที่หน้า `/design-system` (`src/views/DesignSystemView.vue`) — เพิ่ม Component ใหม่ในตารางนี้แล้วให้เพิ่มตัวอย่างใน `src/content/design-system.js` ด้วย

Component เฉพาะกลุ่มหน้าจอ ให้สร้างในโฟลเดอร์ย่อย เช่น `components/portal/`, `components/auth/`, `components/requests/`

- `components/auth/` — `PinCells` (ช่อง PIN 6 หลัก), `PinKeypad` (แป้นสุ่ม), `PinRuleList` (checklist เงื่อนไข `rules: [{ label, state }]` ใช้กับนโยบายรหัสผ่านด้วย), `PasswordField` (ช่องรหัสผ่าน + ปุ่มแสดง/ซ่อน · `v-model`, `icon` · props อื่นส่งต่อ v-text-field)

- `components/epayment/` (B-26 ตั้งค่า e-Payment) — `ChangeConfirmDialog` (ยืนยันค่าที่กระทบการเงิน: `title`, `message`, `changes: [{ field, before, after }]`, `warnings`, `confirmText`, `danger` · emit `confirm(reason)` เหตุผล ≥ 10 ตัวอักษร), `SecretField` (ค่าลับ write-only: `id`, `setAt`, `readonly`, `required` · `v-model` = ค่าใหม่ ไม่มีปุ่มดูค่า), `ConnectionTestDialog` (ทดสอบการเชื่อมต่อทีละขั้น: `steps`, `outcome`, `successText`, `failText` · emit `result`), แท็บ `BankTab` / `CatalogTab` / `ReconcileTab` / `RulesTab` และ dialog ของแต่ละแท็บ · `recon-utils.js` ตรวจ / เทียบไฟล์กระทบยอด · สถานะและสิทธิ์รายแท็บอยู่ที่ `stores/epayment.js` (`perms`)

## ข้อมูลที่ใช้ร่วมกัน

- `src/mocks/requests.js` — คำขอ, สถานะคำขอ (`requestStatuses` → label + tone), ขั้นตอน 9 ขั้น, ค่าบริการ (`serviceFee`), รายละเอียดคำขอทุกรายการ (`requestDetails` — PF6910260003 เขียนครบตาม Figma D10 ส่วนรายการอื่นสร้างจาก `requests` — คำขอที่มี `outcome` ได้ประวัติสถานะ / Stepper / ผลการพิจารณา และ `payment` / `receipt` / `issued` ตามขั้นที่ไปถึง) · สถานะปัจจุบันของคำขออ่านจาก `useReviewStore().statusOf(ref)`
- `src/mocks/payments.js`, `receipts.js`, `certificates.js` — สร้างจาก `requestDetails` ทั้งหมด (แหล่งความจริงเดียว: สถานะคำขอกำหนดว่ามีรายการชำระ / ใบเสร็จ / ใบรับรองฯ หรือไม่) · KPI ของ B-02 / B-10 / B-11 / B-12 คำนวณจากรายการในหน้า ห้ามใส่ตัวเลขคงที่
- `src/mocks/users.js` — เจ้าหน้าที่ตัวอย่าง, badge sidebar, ตัวนับผู้เข้าชม
- `src/utils/focus-return.js` — `useFocusReturn(openRef, { fallback })` คืน focus ให้ element ที่ focus อยู่ก่อนเปิด Dialog / เมนูที่เปิดด้วย v-model (ใช้ใน AppDialog, ConfirmDialog, DateField และ v-dialog ที่เขียนเองทุกตัว) · element เดิมถูกลบ (เช่น ลบแถว) → focus กล่องที่ใกล้ที่สุด (ตาราง / การ์ด / แผงแท็บ) หรือหัวข้อหลักของหน้า · Enter / Space ที่ตามมาเร็ว ๆ หลังคืน focus (กดซ้ำ) ไม่เปิด Dialog ซ้ำ
- `src/utils/submit-on-enter.js` — `submitOnEnter(event)` ใส่ที่ `<v-card @keydown>` ของ Dialog: Enter ในช่องข้อความบรรทัดเดียว = ส่ง `<form>` (ใช้ใน AppDialog และ v-dialog ที่เขียนเองที่มีฟอร์ม)
- `src/utils/clock.js` — นาฬิกาของ Prototype แหล่งเดียว: `MOCK_TODAY` (26/10/2569), `nowMs()` / `nowThaiIso()` / `todayIso()` เริ่ม 26/10/2569 11:30 แล้วเดินตามเวลาจริง, `mockAt(time)` เวลาอ้างอิงของ mock, `addDaysIso` · ห้ามใช้ `new Date()` / `Date.now()` หาวันเวลาปัจจุบัน · ปฏิทิน (`v-date-picker`) ใช้ "วันนี้" จากนาฬิกานี้ผ่าน date adapter ใน `plugins/vuetify.js`
- `src/utils/csv.js` — `downloadCsv(filename, headers, rows)` ส่งออก CSV (UTF-8 + BOM) ใช้ทุกหน้าที่มีปุ่มส่งออก
- `src/stores/session.js` — ผู้ใช้ที่แสดงบน Topbar ตาม Figma (`signInAs('prapaporn')` — ไม่มีผลเมื่อเลือกบัญชีแล้ว) และบัญชีที่ใช้ตรวจสิทธิ์ (`useAccount(username)` / `resetAccount()`) · `session.can(menuKey, action = 'view')` ใช้ซ่อนเมนู/ปุ่มตามสิทธิ์ (backend ตรวจจริง)
- `src/stores/users.js` — รายชื่อผู้ใช้งานและสิทธิ์ (B-16) แก้สิทธิ์แล้วมีผลกับ Sidebar ของบัญชีนั้นทันที · `statusOf(user)` = `active` / `pendingVerification` / `locked` / `disabled` (ป้ายใน `usersText.status`) · `unlock` / `resendVerification` เรียก `api/users.js` · สถานะระงับอ่านจาก `authAccounts` ใน `mocks/auth.js` ตัวเดียวกับที่ B-01 นับรหัสผิด
- `src/stores/review.js` — ผลพิจารณาคำขอ (B-06/B-07) · `statusOf(ref)` (อนุมัติในรอบนี้ = `awaitingPayment` ทันที) · `approve` / `reject` / `undoApproval` ตรวจเงื่อนไขซ้ำ (Checklist ครบ, ประเภทข้อความตอบกลับ, ภายใน 15 นาที) แล้วส่งต่อไป `payments` + `audit` · `setReplyType` กรองข้อความตอบกลับตามประเภท approve / reject
- `src/stores/payments.js` — คำสั่งชำระของ B-11 (`all` = ข้อมูลจำลอง + ที่เกิดจากการอนุมัติในรอบนี้, แถวสร้างด้วย `paymentRow()` ใน `mocks/payments.js` รูปเดียวกับ `decidedDetail().payment`) · ยกเลิกการอนุมัติ → สถานะ `cancelled`
- `src/stores/audit.js` — Audit Log ของ B-19 (`all` = ข้อมูลจำลอง + `record(menu, action, target, changes, as?)` ที่บันทึกในรอบนี้ — `as = { name, username }` เมื่อผู้กระทำไม่ใช่ผู้ใช้ที่เข้าสู่ระบบอยู่ เช่น กรอกรหัสผ่านผิดที่ B-01) · backend เป็นผู้บันทึกจริง
- สิทธิ์รายเมนู — `key` ของ `adminNav` (`content/navigation.js`) = แถวในตารางสิทธิ์ (`permissionMenus` ใน `mocks/users-roles.js`) = `meta.permission` ของ route · route ที่ไม่มีสิทธิ์ไปหน้า `admin-forbidden` · สลับบทบาทสาธิตได้จากเมนูผู้ใช้บน Topbar หรือ `?as=<username>`
- `src/api/auth.js` — ชั้น API การยืนยันตัวตน (เข้าสู่ระบบขั้นที่ 1, ยืนยันอีเมล + ตั้งรหัสผ่าน/PIN, ลืมรหัสผ่าน) คืน Promise / throw `AuthApiError { status, code, data }` · `VITE_API_MODE=mock` (ค่าเริ่มต้น) ใช้ `mocks/auth.js` · `http` เรียก endpoint ที่เสนอ · นโยบายรหัสผ่านอยู่ที่ `utils/password.js` (สมมติฐานรอ Q-20) · โหมด mock บันทึก Audit Log เข้าสู่ระบบไม่สำเร็จ / ระงับบัญชี / ตั้ง–รีเซ็ตรหัสผ่าน
- `src/api/users.js` — ชั้น API ผู้ใช้งาน (B-16): `unlock(username)` / `resendVerification(username)` throw `UsersApiError { status, code }`
- อีเมลแจ้งผู้ยื่นอัตโนมัติ (G-06) — `emailNotice()` / `emailEvent()` ใน `mocks/requests.js` (ข้อความใน `content/notifications.js`) ใช้ทั้ง `decidedDetail()` และ `review.reject()` · แสดงใน `StatusHistoryTable` (event `emailed` + `email`), กล่องผลการพิจารณา B-06 และ `PaymentDetailDialog` (B-11) · ผู้รับ = `operators[].email` (สมมติฐานรอ Q-18)
- `src/stores/epayment.js` — ตั้งค่า e-Payment และกระทบยอด (B-26): การเชื่อมต่อธนาคาร, เลขแคตตาล็อก, ไฟล์กระทบยอด, การตั้งค่ารับไฟล์, กติกา, ประวัติการแก้ไข · `perms` = กฎระดับแท็บตามกลุ่มงาน (BR-EP-02) · `alerts` = รายการบนกระดิ่ง Topbar · ทุก action บันทึก `audit.record("epayment", …)` · ข้อมูลตั้งต้น `mocks/epayment.js` ข้อความ `content/epayment.js`
- `src/router/screens.js` — ชื่อ route ของทุกหน้าจอ · `hint` = วิธีสาธิตกรณียกเว้นที่แสดงในหน้า /prototype
