# ✅ TODO: Nodes-Notes

> ไฟล์ติดตามงานกลางของโปรเจกต์ `d:\Projects\node-notes` — ใช้ร่วมกับ [ARCHITECTURE_AND_PRD.md](./ARCHITECTURE_AND_PRD.md) และ [docs/MODERN_WEB_STANDARDS.md](./docs/MODERN_WEB_STANDARDS.md)

---

## 🟦 Phase 0: Project Architecture & Core Foundation (Completed)
- [x] กำหนดขอบเขตผลิตภัณฑ์ 3 มุมมอง (Keep Grid + Node Canvas + Workflow Planner) ใน `ARCHITECTURE_AND_PRD.md`
- [x] สรุปมาตรฐาน Web Platform & Accessibility Checklist ใน `docs/MODERN_WEB_STANDARDS.md`
- [x] วางโครงสร้าง Config (`package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`)
- [x] วาง CSS Foundation (`src/styles/layers.css`, `tokens.css`, `overlays.css`)
- [x] สร้าง Domain Types (`src/types/note.ts`, `src/types/graph.ts`)
- [x] พัฒนา Core Workflow Analyzer (`src/core/graph/workflowAnalyzer.ts`) + Unit Tests (`workflowAnalyzer.test.ts`)
- [x] สร้าง Markdown Exporter (`src/core/export/markdownExporter.ts`) และ Storage Contract (`src/core/storage/storageAdapter.ts`)
- [x] สร้าง Web Platform Helpers (`src/lib/webPlatform.ts`) และ Feature Module Skeletons
- [x] ลงทะเบียนโปรเจกต์ใน `D:\Projects\00_Projects_Hub.md` และ `D:\Year3_Study\00_Profile_and_Memory.md`

---

## 🟨 Phase 1: Core MVP (3 Synchronized Views)
- [x] รัน `npm install` เพื่อติดตั้ง React 19, React Flow, Zustand, Zundo, Dexie, Dagre, Lucide (เพิ่ม `@rollup/wasm-node` override สำหรับ Windows App Control)
- [x] สร้าง `DexieNoteStorageAdapter` (`src/core/storage/dexieStorageAdapter.ts`) สำหรับบันทึกลง IndexedDB แบบ Local-First
- [x] พัฒนา `src/store/useWorkspaceStore.ts` (Zustand + Zundo Undo/Redo + auto-recompute `WorkflowAnalysis`)
- [x] สร้าง App Shell & Top Navigation Bar พร้อม View Switcher (`Keep` / `Canvas` / `Workflow`) ผ่าน `withViewTransition()`
- [x] พัฒนา **Keep View (`src/features/keep-grid/`)**:
  - [x] แถบ Quick Capture ("จดโน้ต...") ขยายเมื่อโฟกัส + รองรับ Checklist/สี/Label
  - [x] Pinned Section & Masonry Grid รองรับ Archive/Trash และการสลับสถานะ (`idea` / `todo` / `in_progress` / `done`)
- [x] พัฒนา **Note Editor Modal (`src/features/note-editor/`)**:
  - [x] ใช้ `<dialog>` + `showModal()` + `attachDialogLightDismissFallback()`
  - [x] Popover เลือกสี 10 เฉด, Labels, และเมนู "Connect to…" (WCAG 2.5.7 non-drag alternative)
- [x] พัฒนา **Canvas View (`src/features/node-canvas/`)**:
  - [x] Custom Note Node แสดง Title, Status badge, Start-Here badge, และ Handles
  - [x] Typed Edges (`depends_on`, `relates_to`, `evolves_into`) พร้อม Edge Label และเมนูเปลี่ยนประเภทเส้น
- [x] พัฒนา **Workflow View (`src/features/workflow-planner/`)**:
  - [x] แสดง Recommended #1 First Step + Start Here cards + Execution Stages
  - [x] Highlight Critical Path, แจ้งเตือน Circular Dependency, และปุ่ม Export `TODO.md`

---

## 🟩 Phase 2: UX, Auto-Layout & Clusters
- [x] เชื่อม `@dagrejs/dagre` สำหรับจัดเรียง Node อัตโนมัติ (Left-to-Right / Top-to-Bottom)
- [x] รองรับ `NoteGroup` (Cluster Frame) สำหรับจัดกลุ่มโน้ตบน Canvas (`GroupFlowNode`, Resize, Fit-to-Notes, ย้ายสมาชิกตามกลุ่ม)
- [x] Search & Filter Bar (`<search>`) กรองตามคำค้น, สี, Label และสถานะ
- [x] Keyboard Navigation & Shortcuts (`N` สร้างโน้ตใหม่, `1/2/3` สลับมุมมอง, `/` ค้นหา, `?` คีย์ลัด, `Ctrl+Z`/`Ctrl+Shift+Z` Undo/Redo)
- [x] Import / Export Board JSON สำหรับสำรองและย้ายเครื่อง (`BackupPopover` + `exportCurrentBoardJson` / `importBoardJson`)

---

## 🟪 Phase 3: Multi-Board, PWA & Minimal Redesign (Completed)
- [x] ระบบหลาย Board (แยกโปรเจกต์/วิชา) พร้อม Board Switcher (`BoardSwitcherPopover`, `deleteBoard`, `localStorage` persistence)
- [x] PWA Offline Manifest & Service Worker (`public/manifest.webmanifest`, `public/icon.svg`, `public/sw.js`)
- [x] Local-First Smart Idea Linker (`suggestIdeaLinks` + `ideaLinker.test.ts` + `IdeaLinkerPopover`)
- [x] Minimalist & Swiss UI Redesign ด้วยสกิล `ui-ux-pro-max` + `modern-web-guidance` (ปรับ Palette 4.5:1+, Surface โปร่ง, `tabular-nums`, Hover/Focus-revealed actions)
