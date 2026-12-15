# 🌐 Modern Web Standards & Engineering Checklist (Nodes-Notes)

เอกสารนี้สรุปมาตรฐาน HTML, CSS, Overlay, Motion และ Accessibility สำหรับพัฒนา Frontend ของ **Nodes-Notes** เพื่อให้ UI ทันสมัย ทำงานลื่นไหลบนเบราว์เซอร์ยุคใหม่ และมี Fallback ที่ปลอดภัยสำหรับเบราว์เซอร์ที่ยังไม่รองรับฟีเจอร์ล่าสุด

---

## 1. Color Scheme & Dark Mode
- **HTML Meta:** ใส่ `<meta name="color-scheme" content="light dark">` ใน `<head>` ของ `index.html` เสมอ เพื่อลด Flash of Un-themed Content (FOUC)
- **Root Color Scheme:** กำหนด `color-scheme: light dark;` บน `:root` (ห้ามกำหนดแค่ `body`)
- **Tokens Strategy:**
  - เก็บ Raw palette เป็น Custom Properties ใน `src/styles/tokens.css`
  - กำหนดค่า Default เป็น Light แล้วใส่ Fallback ด้วย `@media (prefers-color-scheme: dark)` สำหรับเบราว์เซอร์ที่ยังไม่รองรับ `light-dark()`
  - เปิดใช้ `light-dark(...)` ภายใน `@supports (color: light-dark(white, black))`
- **Custom Scrollbars:** ใช้ `scrollbar-color` ร่วมกับ `light-dark()`, และห้าม animate `scrollbar-color` (ป้องกัน flicker บน WebKit); ใส่ fallback `::-webkit-scrollbar` ภายใน `@supports not (scrollbar-color: auto)`

---

## 2. CSS Cascade & Selector Architecture
- **Cascade Layers (`src/styles/layers.css`):** ประกาศลำดับชั้นล่วงหน้า `@layer reset, base, theme, components, utilities;`
- **ห้ามใช้ Global `*` Reset:** Reset เฉพาะ Element ที่จำเป็นภายใน `@layer reset` เพื่อไม่ให้ทับซ้อนกับ Shadow DOM หรือ Cascade Layers อื่น
- **หลีกเลี่ยง BEM:** ใช้ Cascade Layers, `:where()`, `:not()`, `:has()` และ `@scope` แทนการตั้งชื่อ BEM ที่ยาวและจัดการ Specificity ยาก
- **Logical Properties:** ใช้ `margin-inline`, `padding-block`, `inset-inline-start` เพื่อรองรับการปรับทิศทาง/แปลภาษาอัตโนมัติ (ยกเว้นตำแหน่ง 2D บน Node Canvas ที่เป็นพิกัดเชิงกายภาพ `x, y`)
- **State-driven Styling:** ใช้ `:has()` เช่น `article:has(:checked)` หรือ `button:hover:not(:disabled)` แทนการสลับ class ซ้ำซ้อนใน JS

---

## 3. Native Modal Dialogs (`<dialog>`) — สำหรับ Note Editor & Confirmations
- **ใช้ `<dialog>` แบบ Native เท่านั้น:** เปิดด้วย `dialog.showModal()` — **ห้าม** ใส่ `role="dialog"`, `aria-modal="true"`, custom focus trap, หรือ custom `Esc` handler เอง
- **การปิดและ Unsaved Changes:**
  - ใช้ `closedby="any"` เพื่อรองรับการคลิกนอกกล่องในเบราว์เซอร์ที่รองรับ และแนบ `attachDialogLightDismissFallback()` (`pointerdown` + `pointerup` นอก `getBoundingClientRect()`) สำหรับ Safari
  - ปุ่มปิด/ยืนยันใช้ `<form method="dialog">` หรือ `dialog.close(value)` และรีเซ็ต `dialog.returnValue = ''` ทุกครั้งหลังอ่านค่าใน event `close`
  - มีปุ่ม Close ที่มองเห็นได้ชัดเจนเสมอเพื่อรองรับผู้ใช้ Voice Control
- **ป้องกันการเลื่อนหน้าหลัง Modal:**
  - บังคับใส่ทั้ง `dialog:modal { overscroll-behavior: contain; }` และ `dialog::backdrop { overflow: hidden; overscroll-behavior: contain; }`
  - **ห้าม** ล็อกการเลื่อนด้วย `overflow: hidden` หรือ `position: fixed` บน `html` / `body`
- **การแสดงผล:** ห้ามตั้ง `display: flex/grid` บน `dialog` โดยตรง ให้ครอบด้วย `dialog[open]` เสมอ

---

## 4. Popovers & Viewport-Aware Dropdowns — สำหรับ Color Picker, Labels, "Connect to…"
- **Semantic Role Separation:**
  - ปุ่มเปิดแผงตัวเลือก (เช่น แผงสี 10 สี หรือ Label checklist) ใช้ `popover="auto"` และ `popovertarget="..."`
  - **ห้าม** ใส่ `role="menu"`, `role="menuitem"` หรือ `aria-haspopup` หากไม่ได้เขียน Arrow-key Menu Keyboard Navigation เต็มรูปแบบ
- **CSS Anchor Positioning + Fallback (`src/styles/overlays.css`):**
  - **ห้าม** ตั้ง `inset: auto; margin: 0;` นอก `@supports` เพราะเบราว์เซอร์ที่ยังไม่รองรับ Anchor Positioning (เช่น Firefox) จะดัน popover ไปติดมุมซ้ายบน `(0, 0)`
  - ครอบ `position-area: block-end span-inline-end;` และ `position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;` ไว้ใน `@supports (position-area: block-end)`
  - กำหนด Fallback ที่ปลอดภัยใน `@supports not (position-area: block-end)` (เช่น anchored bottom sheet หรือ centered popover)
  - รองรับ Polyfill selector ด้วย `:where(:popover-open, .\:popover-open)`

---

## 5. Same-Document View Transitions — สำหรับสลับ Keep ↔ Canvas ↔ Workflow
- **Progressive Enhancement:** เรียกผ่าน `withViewTransition(updateDom, focusTargetId)` ใน `src/lib/webPlatform.ts` ซึ่งตรวจ `document.startViewTransition` ก่อนเสมอ
- **Unique Names:** อย่ากำหนด `view-transition-name` ซ้ำกันเกิน 1 element ในหน้าเดียว และกำหนด `width: fit-content` ให้ข้อความหัวข้อที่ morph ข้ามมุมมองเพื่อป้องกันภาพยืด
- **Reduced Motion:** ปิด animation ของ `::view-transition-group(*)`, `::view-transition-old(*)`, `::view-transition-new(*)` ภายใน `@media (prefers-reduced-motion: reduce)`
- **Mandatory Focus Routing:** View Transition ไม่ย้าย Focus ให้เอง ต้องย้าย focus ไปที่ Heading หลักของมุมมองใหม่ (`tabindex="-1"`) หลัง `transition.finished` เสร็จสิ้น

---

## 6. Accessible Dragging & Node Linking (WCAG 2.5.7)
- **Pointer Events:** ใช้ `pointerdown` / `pointermove` / `pointerup` + `setPointerCapture(pointerId)`
- **Prevent Browser Interference:** กำหนด `touch-action: none; -webkit-user-select: none; user-select: none;` บนองค์ประกอบที่ลากได้
- **Single-Pointer Non-Drag Alternative:** ทุกการกระทำที่ต้องลาก (การย้ายตำแหน่ง Node, การลากเส้นเชื่อม Node, การจัดลำดับใน Keep) ต้องมีทางเลือกแบบคลิก/คีย์บอร์ดเสมอ เช่น:
  - ปุ่มย้ายตำแหน่ง / Arrow keys เมื่อโฟกัสที่ Drag Handle (native `<button>`)
  - Popover เมนู **"Connect to…"** ในการ์ดโน้ตเพื่อสร้างเส้นเชื่อม `depends_on` / `relates_to` / `evolves_into` โดยไม่ต้องลากเมาส์
- **Screen Reader Live Feedback:** ประกาศผลการย้ายหรือเชื่อมโน้ตผ่าน `#a11y-announcer` (`aria-live="polite"`) โดยไม่แสดงพิกัดตัวเลขดิบ (ใช้คำอธิบายเชิงความหมายแทน)
