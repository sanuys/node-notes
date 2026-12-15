# 🤝 Fleet Protocol Handoff

- **Updated:** 2026-12-15 16:32
- **Workspace:** `d:\Projects\node-notes`
- **Branch / Latest Commit:** `master @ 15f4552`
- **Active Task ID:** `p1-canvas-view` & `p1-workflow-view` (Phase 1 MVP Complete)

## ✓ Done (ทำอะไรไปแล้ว)
- **Phase 0 (`eef5090`):** โครงสร้างโปรเจกต์, PRD, มาตรฐานเว็บ, CSS Foundation, Domain Types และ Core DAG Engine (`workflowAnalyzer.ts`, `markdownExporter.ts`, `storageAdapter.ts`) พร้อม Unit Tests (`5/5 pass`).
- **Infra Fix (`fbc2f44` · Ticket `001-wdac-rollup-and-typecheck`):** แยก `src/**/*.test.ts` ออกจาก `tsconfig.json` และใช้ `@rollup/wasm-node` สำหรับ Windows Application Control.
- **Task 1 (`p1-store-shell` @ `6d09837`):** `DexieNoteStorageAdapter`, `useWorkspaceStore` (Zustand + Zundo Undo/Redo + Thai/English seed), `src/main.tsx`, `src/App.tsx`, `src/styles/app.css`.
- **Task 2 (`p1-keep-view-and-editor` @ `e961d7c`):** Keep View (`QuickCaptureBar`, `KeepGridView`, `NoteCard`, `ColorPickerPopover`, `ConnectNotePopover`) และ Native `<dialog>` Editor (`NoteEditorDialog`).
- **Task 3 & 4 (`p1-canvas-view` & `p1-workflow-view` @ `15f4552`):**
  - **Canvas View (`src/features/node-canvas/`):** `@xyflow/react` + `@dagrejs/dagre` Auto-Layout (`LR`/`TB`), `NoteFlowNode`, `TypedRelationEdge` (`depends_on` / `relates_to` / `evolves_into`), Search dimming, และ WCAG 2.5.7 selection nudge bar.
  - **Workflow View (`src/features/workflow-planner/`):** `Recommended #1 Start Here` Hero, `Start Candidates`, `Execution Stages`, `Critical Path` strip, `Circular Dependency` warning + 1-click `removeEdge`, Unlinked Ideas, Done Notes และ Copy/Download/Preview `TODO.md`.
  - **Verification:** `npm run typecheck` (`0`), `npm run test:core` (`5/5 pass`), `npm run build` (`0`, `1689 modules`, `dist/` built in `4.58s`).

## ... Pending (ค้างอะไรอยู่ — จุดที่หยุดไว้)
- **Phase 2 Remaining Polish:**
  - `NoteGroup` (Cluster Frame) บน Node Canvas (`src/features/node-canvas/`)
  - Keyboard Shortcuts (`N` สร้างโน้ตใหม่, `1/2/3` สลับมุมมอง, `Ctrl+Z` Undo)
  - Import / Export Board JSON UI (adapter `exportJson` / `importJson` พร้อมใช้งานแล้วใน `DexieNoteStorageAdapter`)
- **Phase 3 Future:** Multi-board switcher, PWA Offline, Optional AI Idea Linker.

## → Commitments & Deadlines (สัญญาอะไรกับใคร / เดดไลน์)
- ใช้โปรโตคอล `fleet-dev` (`Tier 2: flash` สำหรับ UI/Component ทั่วไป) + `check-scope.mjs` + `docs/MODERN_WEB_STANDARDS.md` ก่อน commit ทุกงาน.
- หมายเหตุสภาพแวดล้อม: ใน Windows sandbox `vite build` ติด `realpath` EPERM — ให้รัน `npm run build` แบบ `BypassSandbox: true` ตอนตรวจ Gate 1.

## ▶ First Step for Next Session (เริ่มต่อตรงนี้ทันที)
1. ทดลองรัน `npm run dev` ใน `d:\Projects\node-notes` เพื่อทดสอบใช้งานทั้ง 3 มุมมอง (Keep / Canvas / Workflow)
2. หากต่อยอด Phase 2: อ่าน `TODO.md` และเริ่มสร้าง `p2-groups-shortcuts-json` (Cluster Frames, Keyboard Shortcuts, Import/Export JSON UI)
