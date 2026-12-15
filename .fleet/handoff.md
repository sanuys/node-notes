# 🤝 Fleet Protocol Handoff

- **Updated:** 2026-12-15 16:05
- **Workspace:** `d:\Projects\node-notes`
- **Branch / Latest Commit:** `master @ e961d7c`
- **Active Task ID:** `p1-keep-view-and-editor` (Completed)

## ✓ Done (ทำอะไรไปแล้ว)
- **Phase 0 (`eef5090`):** โครงสร้างโปรเจกต์, PRD, มาตรฐานเว็บ, CSS Foundation, Domain Types และ Core DAG Engine (`workflowAnalyzer.ts`, `markdownExporter.ts`, `storageAdapter.ts`) พร้อม Unit Tests (`5/5 pass`).
- **Infra Fix (`fbc2f44` · Ticket `001-wdac-rollup-and-typecheck`):** แยก `src/**/*.test.ts` ออกจาก browser `tsconfig.json` และเพิ่ม `rollup` → `@rollup/wasm-node` override เพื่อหลีกเลี่ยงบล็อก native `.node` บน Windows Application Control.
- **Task 1 (`p1-store-shell` @ `6d09837`):** `DexieNoteStorageAdapter` (`src/core/storage/dexieStorageAdapter.ts`), `useWorkspaceStore` + Zundo `temporal` (`src/store/useWorkspaceStore.ts`), `src/main.tsx`, `src/App.tsx`, `src/styles/app.css` (ผ่าน Gate 1 & Gate 2: `Verdict: APPROVED`).
- **Task 2 (`p1-keep-view-and-editor` @ `e961d7c`):** Keep View ครบชุด (`QuickCaptureBar.tsx`, `NoteCard.tsx`, `KeepGridView.tsx`, `ColorPickerPopover.tsx`, `ConnectNotePopover.tsx`, `noteMeta.ts`, `keep-grid.css`) และ Native `<dialog>` Editor (`NoteEditorDialog.tsx`, `note-editor.css`) เชื่อมใน `src/App.tsx` (ผ่าน Gate 1 & Gate 2: `Verdict: APPROVED`, `typecheck=0`, `test:core=5/5`, `build=0`).

## ... Pending (ค้างอะไรอยู่ — จุดที่หยุดไว้)
- **Phase 1 — Canvas View (`p1-canvas-view`):** สร้าง `src/features/node-canvas/` ด้วย `@xyflow/react` (Custom Note Node, Typed Edges `depends_on` / `relates_to` / `evolves_into`, ปุ่มเปิด NoteEditorDialog, ซิงก์ตำแหน่งลง `useWorkspaceStore`).
- **Phase 1 — Workflow Planner View (`p1-workflow-view`):** สร้าง `src/features/workflow-planner/` (แสดง `#1 Recommended`, `Start Here`, Execution Stages, Critical Path highlight, Cycle warnings, และปุ่ม Export `TODO.md` ผ่าน `exportWorkflowToMarkdown()`).

## → Commitments & Deadlines (สัญญาอะไรกับใคร / เดดไลน์)
- ใช้โปรโตคอล `fleet-dev` (`Tier 2: flash` สำหรับ UI/Component ทั่วไป และ Auto-Escalation เมื่อไม่ผ่าน Gate 2) พร้อมตรวจ `check-scope.mjs` และ `docs/MODERN_WEB_STANDARDS.md` ก่อน commit ทุกงาน.
- หมายเหตุสภาพแวดล้อม: ใน Windows sandbox `vite build` จะติด `realpath` EPERM — ให้รัน `npm run build` แบบ `BypassSandbox: true` ตอนตรวจ Gate 1.

## ▶ First Step for Next Session (เริ่มต่อตรงนี้ทันที)
1. อ่าน `.fleet/handoff.md` และ `TODO.md`
2. ทดลองพรีวิว Keep View ด้วย `npm run dev` หรือเริ่มเขียน `.fleet/p1-canvas-view/brief.md` เพื่อพัฒนา Canvas View (`src/features/node-canvas/`)
