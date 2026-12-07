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

## ขนาด control

ใช้ token เดิม (`size.control-*`) ความสูงมาจากค่า default ของระบบ (`plugins/vuetify.js` + `assets/styles/main.css`) — **หน้าไม่ต้องและห้ามกำหนดเอง**

| ระดับ | ความสูง | ใช้กับ |
| --- | --- | --- |
| มาตรฐานหลังบ้าน | `control-md` 40 px | ช่องกรอก (text-field, select, autocomplete, combobox, textarea บรรทัดแรก, file input, `DateField`), ปุ่มข้อความทุกตำแหน่ง (แถบค้นหา, หัวหน้า, แถบเครื่องมือ, dialog), กรอบนอก `SegmentedControl` |
| เล็ก | `control-sm` 32 px | ปุ่มไอคอนในตาราง (`TableIconButton`), ตัวเลือกใน `SegmentedControl`, chip กรอง, ปุ่มลิงก์รองในการ์ดที่แน่น (ส่ง `size="small"` หรือ `height="control-sm"`) — ห้ามใช้ในแถบค้นหาหรือฟอร์ม |
| หน้าสัมผัส (Portal / Auth) | `control-lg` 48 px | ทุกช่องกรอกและปุ่มข้อความใน `PortalLayout portal` และ `AuthLayout` (layout ใส่ class `.pf-touch` และ `v-defaults-provider` density comfortable ให้แล้ว) · ตัวเลือก `SegmentedControl` 40 / กรอบนอก 48 |
| ข้อยกเว้น | 56 px | แป้น PIN (`PinKeypad`) และช่อง PIN (`PinCells`) |
| ข้อยกเว้น | ตามเนื้อหา | `v-textarea` หลายบรรทัด, `RatingScale`, แท็บ `StatusTabs` (44), ความสูงแถวตาราง / select ของ pagination |

- **ห้าม** ใส่ `density`, `:height="size['control-…']"` หรือ `size` ให้ช่องกรอกและปุ่มข้อความในฟอร์ม / แถบเครื่องมือ / หัวหน้า (ยกเว้นตารางข้างบน) — ค่าที่เคยใส่ไว้ให้ลบออกเมื่อแตะไฟล์นั้น
- ช่องกรอกใช้ label ภายนอก (`FieldLabel` เหนือช่อง) ไม่ส่ง prop `label` ให้ช่องกรอก (ยกเว้น `v-checkbox` / `v-radio` / `v-switch`)
- ข้อความ error / hint ใต้ช่อง: ค่า default คือ `hideDetails: "auto"` (ไม่จองพื้นที่เมื่อไม่มีข้อความ) · ใน `FilterCard` ไม่แสดงข้อความใต้ช่อง ถ้าเงื่อนไขค้นหาผิดให้ใช้ `AlertBox` เหนือแถบ
- ตัวอักษรในช่อง `body-sm` (Portal / Auth `body-md` กัน iOS ซูม) · placeholder สี `text-tertiary` · ไอคอนในช่องและในปุ่ม 16 px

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
| `SecondaryButton`  | ปุ่มรอง พื้นขาว ขอบเทา ตัวอักษรเข้ม (Button/Secondary) | `icon` · ความสูงตามมาตรฐาน (หลังบ้าน 40 · Portal / Auth 48) ไม่ต้องส่ง `height` — ส่งเฉพาะกรณียกเว้น (ชื่อ size เช่น `control-sm`) · props อื่นส่งต่อให้ v-btn |
| `AlertBox`         | กล่องแจ้งเตือน / ข้อมูล                     | `tone`, `title`, `icon` · slot `aside` (ปุ่ม/ตัวเลขด้านขวา)                                   |
| `FilterCard`       | แผงตัวกรอง + ปุ่ม ค้นหา / ล้าง               | `showReset` · emit `search`, `reset` · ใส่ `<v-col>` + `FieldLabel` + field ใน slot · ช่องในแผงไม่แสดงข้อความใต้ช่อง (ไม่ต้องใส่ `hide-details` / `density` เอง) · ช่องและปุ่มสูง 40 ขอบบน–ล่างตรงกัน · จอ < md ปุ่มค้นหา / ล้างกว้างเท่ากันคนละครึ่ง |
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

- `components/auth/` — `PinCells` (ช่อง PIN 6 หลัก), `PinKeypad` (แป้นสุ่ม), `PinRuleList` (checklist เงื่อนไข `rules: [{ label, state }]` ใช้กับนโยบายรหัสผ่านด้วย), `PasswordField` (ช่องรหัสผ่าน + ปุ่มแสดง/ซ่อน · `v-model`, `icon` · props อื่นส่งต่อ v-text-field), `QrCode` (รูป QR แบบ SVG ของ ThaID B-01.6: `value`, `label` · กว้างตามกล่องที่วาง · ยังไม่เข้ารหัส QR จริง สแกนไม่ได้ จนกว่า backend ส่งรูป QR หรือเปลี่ยนไส้ในเป็นตัวเข้ารหัส)

- `components/epayment/` (B-26 ตั้งค่า e-Payment) — `ChangeConfirmDialog` (ยืนยันค่าที่กระทบการเงิน: `title`, `message`, `changes: [{ field, before, after }]`, `warnings`, `confirmText`, `danger` · emit `confirm(reason)` เหตุผล ≥ 10 ตัวอักษร), `SecretField` (ค่าลับ write-only: `id`, `setAt`, `readonly`, `required` · `v-model` = ค่าใหม่ ไม่มีปุ่มดูค่า), `ConnectionTestDialog` (ทดสอบการเชื่อมต่อทีละขั้น: `steps`, `outcome`, `successText`, `failText` · emit `result`), แท็บ `BankTab` / `CatalogTab` / `ReconcileTab` / `RulesTab` และ dialog ของแต่ละแท็บ · `recon-utils.js` ตรวจ / เทียบไฟล์กระทบยอด และ `downloadReconFile(name, text)` (ดาวน์โหลดไฟล์กระทบยอด mime ตามนามสกุล `.csv` / `.txt` ผ่าน `downloadText`) · สถานะและสิทธิ์รายแท็บอยู่ที่ `stores/epayment.js` (`perms`)

- `components/cpa/` (B-23 ตั้งค่า CPA) — `CpaFormDialog` (เพิ่ม / แก้ไข CPA), `ConnectionTestDialog`, `CpaImportDialog` (นำเข้าไฟล์ CPA `.xml` ≤ 1 MB: `cpas` = รายการปัจจุบัน (บอกว่าเป็นรายการใหม่หรือเวอร์ชันใหม่), `ownPartyId` · `v-model` · emit `import({ data, fileName })` หน้าเพิ่มแถว / เวอร์ชันใหม่สถานะ "ทดสอบ" · ไฟล์ผิดรูปแบบแสดง error ในช่อง) · `cpa-utils.js` = `nextVersion`, `importedVersion`, `isCpaFile` / `MAX_CPA_BYTES`, `parseCpaXml(text, ownPartyId)`, `linesToText`, `importPatch(data)` (ฟิลด์ที่ไฟล์กำหนด), `importError(data, isNew)` (กฎเดียวกับ `CpaFormDialog` เช่น Endpoint ต้อง https://), `importChanges(existing, data)` → `[{ key, before, after }]`, `weakenedSecurity(changes)` (ปิดลายมือชื่อ / การเข้ารหัส) · `cpa-format.js` = `formatValue(v)` แสดงค่าเดิม → ค่าใหม่ในสรุปนำเข้าและ Audit

- `components/api/` (B-24 ติดตาม API) — `ClientFormDialog`, `KeyRevealDialog` · `openapi-spec.js` = `buildOpenApiSpec(logs, scopes)` สร้าง OpenAPI 3.0 (ดาวน์โหลดเป็น JSON) และ `toTemplatePath(endpoint)`

- `components/certificates/` (B-10) — `CertificateViewDialog` · `certificate-xml.js` = `certificateFileBase(certNo)` (ชื่อไฟล์ `ใบรับรอง_<เลขที่>`), `certificateXml(cert)`, `downloadCertificateXml(cert)`

## ข้อมูลที่ใช้ร่วมกัน

- `src/mocks/requests.js` — คำขอ, สถานะคำขอ (`requestStatuses` → label + tone), ขั้นตอน 9 ขั้น, ค่าบริการ (`serviceFee`), รายละเอียดคำขอทุกรายการ (`requestDetails` — PF6910260003 เขียนครบตาม Figma D10 ส่วนรายการอื่นสร้างจาก `requests` — คำขอที่มี `outcome` ได้ประวัติสถานะ / Stepper / ผลการพิจารณา และ `payment` / `receipt` / `issued` ตามขั้นที่ไปถึง) · สถานะปัจจุบันของคำขออ่านจาก `useReviewStore().statusOf(ref)`
- `src/mocks/payments.js`, `receipts.js`, `certificates.js` — สร้างจาก `requestDetails` ทั้งหมด (แหล่งความจริงเดียว: สถานะคำขอกำหนดว่ามีรายการชำระ / ใบเสร็จ / ใบรับรองฯ หรือไม่) · KPI ของ B-02 / B-10 / B-11 / B-12 คำนวณจากรายการในหน้า ห้ามใส่ตัวเลขคงที่
- `src/mocks/users.js` — เจ้าหน้าที่ตัวอย่าง, badge sidebar, ตัวนับผู้เข้าชม
- `src/utils/focus-return.js` — `useFocusReturn(openRef, { fallback })` คืน focus ให้ element ที่ focus อยู่ก่อนเปิด Dialog / เมนูที่เปิดด้วย v-model (ใช้ใน AppDialog, ConfirmDialog, DateField และ v-dialog ที่เขียนเองทุกตัว) · element เดิมถูกลบ (เช่น ลบแถว) → focus กล่องที่ใกล้ที่สุด (ตาราง / การ์ด / แผงแท็บ) หรือหัวข้อหลักของหน้า · Enter / Space ที่ตามมาเร็ว ๆ หลังคืน focus (กดซ้ำ) ไม่เปิด Dialog ซ้ำ
- `src/utils/submit-on-enter.js` — `submitOnEnter(event)` ใส่ที่ `<v-card @keydown>` ของ Dialog: Enter ในช่องข้อความบรรทัดเดียว = ส่ง `<form>` (ใช้ใน AppDialog และ v-dialog ที่เขียนเองที่มีฟอร์ม)
- `src/utils/clock.js` — นาฬิกาของ Prototype แหล่งเดียว: `MOCK_TODAY` (26/10/2569), `nowMs()` / `nowThaiIso()` / `todayIso()` เริ่ม 26/10/2569 11:30 แล้วเดินตามเวลาจริง, `mockAt(time)` เวลาอ้างอิงของ mock, `addDaysIso` · ห้ามใช้ `new Date()` / `Date.now()` หาวันเวลาปัจจุบัน · ปฏิทิน (`v-date-picker`) ใช้ "วันนี้" จากนาฬิกานี้ผ่าน date adapter ใน `plugins/vuetify.js`
- `src/utils/csv.js` — `downloadCsv(filename, headers, rows)` ส่งออก CSV (UTF-8 + BOM) ใช้ทุกหน้าที่มีปุ่มส่งออก · กันสูตร (CSV injection): ข้อความที่ขึ้นต้นด้วย `= + - @` Tab หรือ CR และไม่ใช่ตัวเลขทั้งค่า ถูกเติม `'` นำหน้า (ค่าทุกชนิดที่ไม่ใช่ number ผ่านการกันนี้) · ค่าที่มี `" , ;` Tab หรือขึ้นบรรทัดถูกครอบด้วย `"` · เงินส่งเป็นทศนิยม 2 ตำแหน่งไม่มีจุลภาค
- `src/utils/download.js` — ตัวช่วยสร้างไฟล์ให้ผู้ใช้ดาวน์โหลด / พิมพ์ (ชื่อไฟล์ `<ชื่อชุดข้อมูล>_<พ.ศ.-MM-DD>.<ext>`) ทุกครั้งที่ส่งออก / ดาวน์โหลด / พิมพ์ ให้บันทึก `audit.record(<menu>, "export" | "download", <ชื่อไฟล์>)` · `safeFileName` ตัดอักขระควบคุมและอักขระกำหนดทิศทาง (U+202A–U+202E, U+2066–U+2069) · `escapeXml` ตัดอักขระที่ XML 1.0 ไม่อนุญาต (ควบคุม, surrogate ไม่มีคู่, U+FFFE/U+FFFF) · `printElement` คืนสภาพเองเมื่อเปลี่ยนหน้า (`cancelPrint()` ใน router `afterEach`)
- `src/utils/api-mode.js` — `MOCK` (`VITE_API_MODE !== "http"`) ค่าคงที่ตอน build: โค้ด / ข้อความที่มีไว้สาธิตเท่านั้น (เมนูสลับบัญชี `accountSwitchText`, `?as=`, รหัสผ่านทดสอบ `mockCredentials`, demo hint) ต้องอยู่หลัง `MOCK` เพื่อให้ build โหมด http ตัดทิ้ง
  - `fileStamp(iso = todayIso())` → `"2569-10-26"` · `safeFileName(s)` แทน `/ \ : * ? " < > |` ด้วย `-`
  - `downloadBlob(filename, blob)` · `downloadText(filename, text, mime = "text/plain;charset=utf-8")` · `downloadXml(filename, xmlString)` (เติม XML declaration ให้) · `downloadJson(filename, obj)` (ย่อหน้า 2 ช่อง)
  - `downloadStatic(url, filename)` + `docUrl(folder, name)` = ไฟล์ใน `public/docs/<folder>/` (`attachments` = เอกสารแนบคำขอ `inv.pdf` / `pkl.pdf` / `src.jpg` · `portal` = ไฟล์แนบข่าวและเอกสารกฎหมาย ชื่อตรงกับ mock) — สร้างไฟล์ใหม่ด้วย `node scripts/build-docs.mjs` เมื่อเปลี่ยนชื่อใน mock
  - `escapeXml(s)` ใช้กับค่าทุกตัวที่ใส่ใน XML ที่สร้างเอง
  - `printElement(el, { title })` พิมพ์ / บันทึก PDF เฉพาะเอกสารชิ้นเดียว (element หรือ component ref): ตั้ง `document.title` = ชื่อไฟล์ PDF, คัดลอกเอกสารไปไว้ใน `.pf-print-root` (ติด `data-print-target`) ใส่ class `pf-printing` ที่ `<body>` แล้วคืนค่าทั้งหมดเมื่อ `afterprint` (คืนฟังก์ชัน restore ไว้ใช้ทดสอบ) · ป้ายปุ่ม `common.actions.printPdf` ไม่มี toast
- Print CSS (`assets/styles/main.css`) — ตอนพิมพ์ `body.pf-printing` ซ่อนทุกอย่างยกเว้น `[data-print-target]` · `.pf-print-only` = แม่แบบเอกสารที่ซ่อนบนจอแต่พิมพ์ได้ (เช่น ใบรับรองฯ ทุกฉบับใน `CertificateViewDialog`, ใบเสร็จใน `TrackingView`) — วาง `<div ref="doc" class="pf-print-only">…</div>` แล้วเรียก `printElement(doc)` · ห้ามใส่สี / px ใน print CSS (ใช้ token)
- `src/utils/safe-redirect.js` — `safeRedirect(value)` ตรวจ `?redirect=` ก่อนพากลับหลังเข้าสู่ระบบ (LoginView ส่งต่อไปหน้า PIN, PinView พากลับ) รับเฉพาะ path ใน `/admin` ที่ไม่ใช่หน้าเข้าสู่ระบบ / ลืม PIN / ลืมรหัสผ่าน / ตั้ง PIN ไม่รับ `//host`, `\\host` หรือ URL เต็ม → `null` = ไปหน้าหลัก (backend ต้องตรวจซ้ำถ้ารับ redirect ฝั่ง server)
- Login guard (`router/index.js` `beforeEach`) — 1) `?as=<username>` (โหมด mock) = `useAccount` แล้วลบ `as` ออกจาก URL ใช้จากหน้าเสริม `/prototype`, `/tor-trace` · 2) route ที่ `meta.requiresAuth` (ทุกหน้ากลุ่ม `admin` รวมหน้า 404 หลังบ้าน) และยังไม่ `isLoggedIn` → `admin-login?redirect=<fullPath>` (+ `notice=logout` ถ้าเพิ่งออกจากระบบ) · 3) ไม่มีสิทธิ์ `meta.permission` → `admin-forbidden?menu=` · `document.title` = `meta.title · DDC e-Pinkforms` (`docTitle` ใน screens.js)
- หน้าไม่พบหน้าที่ต้องการ (404) — `/admin/*` → `views/admin/AdminNotFoundView.vue` (ใน AdminLayout ต้องเข้าสู่ระบบก่อน) · `/portal/*` → `views/portal/PortalNotFoundView.vue` (ใน PortalLayout) · path อื่นนอกกลุ่มระบบ → `/` · ข้อความใน `content/not-found.js`
- `src/stores/session.js` — การเข้าสู่ระบบของเจ้าหน้าที่และบัญชีที่ใช้ตรวจสิทธิ์ (TOR 4.1.10, 4.4.7) · `useAccount(username)` = เข้าสู่ระบบ (PinView เรียกหลังยืนยัน PIN, user card ใช้สลับบัญชี, guard ใช้กับ `?as=` โหมด mock) คืน `false` ถ้าไม่มีบัญชีนั้น · `logout()` = ออกจากระบบ (นำทางไปหน้าเข้าสู่ระบบก่อนแล้วจึงเรียก) · getter `isLoggedIn` (บัญชีที่ถูกระงับไม่นับ), `account`, `user` (`{ name, username, initials, role }` เป็นค่าว่างเมื่อยังไม่เข้าสู่ระบบ) · `startLogin(username)` / `pinAttemptsLeft` ระหว่างขั้น PIN · โหมด mock เก็บเฉพาะ username ใน sessionStorage `pf.session.username` และป้ายออกจากระบบ `pf.session.signedOut` (ไม่เก็บ token / รหัสผ่าน / PIN และไม่ใช้ localStorage) · `session.can(menuKey, action = 'view')` ใช้ซ่อนเมนู/ปุ่มตามสิทธิ์ (backend ตรวจจริง)
- `src/stores/users.js` — รายชื่อผู้ใช้งานและสิทธิ์ (B-16) แก้สิทธิ์แล้วมีผลกับ Sidebar ของบัญชีนั้นทันที · `statusOf(user)` = `active` / `pendingVerification` / `locked` / `disabled` (ป้ายใน `usersText.status`) · `unlock` / `resendVerification` เรียก `api/users.js` · สถานะระงับอ่านจาก `authAccounts` ใน `mocks/auth.js` ตัวเดียวกับที่ B-01 นับรหัสผิด
- `src/stores/review.js` — ผลพิจารณาคำขอ (B-06/B-07) · `statusOf(ref)` (อนุมัติในรอบนี้ = `awaitingPayment` ทันที) · `approve` / `reject` / `undoApproval` ตรวจเงื่อนไขซ้ำ (Checklist ครบ, ประเภทข้อความตอบกลับ, ภายใน 15 นาที) แล้วส่งต่อไป `payments` + `audit` · `setReplyType` กรองข้อความตอบกลับตามประเภท approve / reject
- `src/stores/payments.js` — คำสั่งชำระของ B-11 (`all` = ข้อมูลจำลอง + ที่เกิดจากการอนุมัติในรอบนี้, แถวสร้างด้วย `paymentRow()` ใน `mocks/payments.js` รูปเดียวกับ `decidedDetail().payment`) · ยกเลิกการอนุมัติ → สถานะ `cancelled`
- `src/stores/audit.js` — Audit Log ของ B-19 (`all` = ข้อมูลจำลอง + `record(menu, action, target, changes, as?)` ที่บันทึกในรอบนี้ — `as = { name, username }` เมื่อผู้กระทำไม่ใช่ผู้ใช้ที่เข้าสู่ระบบอยู่ เช่น กรอกรหัสผ่านผิดที่ B-01) · backend เป็นผู้บันทึกจริง
- สิทธิ์รายเมนู — `key` ของ `adminNav` (`content/navigation.js`) = แถวในตารางสิทธิ์ (`permissionMenus` ใน `mocks/users-roles.js`) = `meta.permission` ของ route · route ที่ไม่มีสิทธิ์ไปหน้า `admin-forbidden` · สลับบัญชีได้จาก user card บน Topbar หรือ `?as=<username>` (โหมด mock)
- `src/api/auth.js` — ชั้น API การยืนยันตัวตน (เข้าสู่ระบบขั้นที่ 1, ยืนยันอีเมล + ตั้งรหัสผ่าน/PIN, ลืมรหัสผ่าน) คืน Promise / throw `AuthApiError { status, code, data }` · `VITE_API_MODE=mock` (ค่าเริ่มต้น) ใช้ `mocks/auth.js` · `http` เรียก endpoint ที่เสนอ · นโยบายรหัสผ่านอยู่ที่ `utils/password.js` (สมมติฐานรอ Q-20) · `prefilledPassword()` = รหัสผ่านที่เติมให้ในหน้าเข้าสู่ระบบ (โหมด mock เท่านั้น, http = ว่าง) · ThaID: บัญชีที่ถูกระงับได้ `{ status: "locked" }` ไม่ปลดล็อก · โหมด mock บันทึก Audit Log เข้าสู่ระบบไม่สำเร็จ / ระงับบัญชี / ตั้ง–รีเซ็ตรหัสผ่าน
- `src/api/users.js` — ชั้น API ผู้ใช้งาน (B-16): `unlock(username)` / `resendVerification(username)` throw `UsersApiError { status, code }`
- อีเมลแจ้งผู้ยื่นอัตโนมัติ (G-06) — `emailNotice()` / `emailEvent()` ใน `mocks/requests.js` (ข้อความใน `content/notifications.js`) ใช้ทั้ง `decidedDetail()` และ `review.reject()` · แสดงใน `StatusHistoryTable` (event `emailed` + `email`), กล่องผลการพิจารณา B-06 และ `PaymentDetailDialog` (B-11) · ผู้รับ = `operators[].email` (สมมติฐานรอ Q-18)
- `src/stores/epayment.js` — ตั้งค่า e-Payment และกระทบยอด (B-26): การเชื่อมต่อธนาคาร, เลขแคตตาล็อก, ไฟล์กระทบยอด, การตั้งค่ารับไฟล์, กติกา, ประวัติการแก้ไข · `perms` = กฎระดับแท็บตามกลุ่มงาน (BR-EP-02) · `alerts` = รายการบนกระดิ่ง Topbar · ทุก action บันทึก `audit.record("epayment", …)` · ข้อมูลตั้งต้น `mocks/epayment.js` ข้อความ `content/epayment.js`
- `src/router/screens.js` — ชื่อ route ของทุกหน้าจอ · `hint` = วิธีสาธิตกรณียกเว้นที่แสดงในหน้า /prototype
