# 📋 Work Order Brief: p1-workflow-view

- **Date:** 2026-12-15
- **Supervisor Model:** Gemini 4 Neon
- **Assigned Worker Tier:** `Tier 2: flash`
- **Workspace Mode:** `inherit`

## 🎯 Goal
Build the complete **Workflow Planner View** inside `src/features/workflow-planner/` displaying Recommended #1 Start Here, Execution Stages, Critical Path, Circular Dependency Warnings, Unlinked Ideas, Done Notes, and 1-click `TODO.md` Copy/Download/Preview via `exportWorkflowToMarkdown()`.

## 🚫 Non-Goals
- Do NOT edit `src/App.tsx` (the Supervisor will wire `<WorkflowPlannerView />` into `src/App.tsx` after both parallel workers finish).
- Do NOT edit `src/features/keep-grid/`, `src/features/node-canvas/`, `src/store/*`, `src/types/*`, `src/styles/*`, `src/core/export/*`, or `package.json`.
- Do NOT use BEM class names or global `*` resets; wrap all CSS in `@layer components` using logical properties and `tokens.css` variables.

## 🔒 Allowed Paths (Strict Write Guardrail)
Worker must ONLY create or modify files inside:
- `src/features/workflow-planner/`

## Reference Files to Read First
- `src/store/useWorkspaceStore.ts`
- `src/core/export/markdownExporter.ts`
- `src/types/note.ts`
- `src/types/graph.ts`
- `src/features/keep-grid/noteMeta.ts`
- `src/lib/webPlatform.ts`
- `src/styles/tokens.css`
- `docs/MODERN_WEB_STANDARDS.md`

## Implementation Details
1. `src/features/workflow-planner/WorkflowPlannerView.tsx`:
   - Import `./workflow-planner.css`.
   - Header `<h1 id="workflow-view-heading" tabIndex={-1}>Workflow Planner</h1>` + Export toolbar:
     - **Copy `TODO.md`** button (`navigator.clipboard.writeText(markdown)` with safe fallback + `announceLive()` + copied status feedback).
     - **Download `TODO.md`** button (Blob download `<board-slug>-TODO.md` + `announceLive()`).
     - Native `<details><summary>` **Markdown Preview** wrapping `<pre role="region" aria-label="ตัวอย่าง Markdown TODO.md" tabIndex={0}><code>{markdown}</code></pre>`.
   - **Hero Banner — Recommended #1 Start Here:**
     - Shows `analysis.recommendedFirstId` (title, body snippet, `effortMinutes`, `ปลดล็อกงานต่อได้ X รายการ`, quick buttons: `เริ่มทำ (in_progress)`, `ทำเสร็จแล้ว (done)`, `แก้ไขโน้ต`, `ดูบน Canvas` using `withViewTransition(() => setActiveView('canvas'), 'canvas-view-heading')`), plus other `startCandidates` ready to start.
   - **⚠️ Circular Dependency Warning Banner** (rendered when `analysis.cycleNodeIds.length > 0`):
     - Lists affected notes & conflicting `cycleEdgeIds` with one-click `"ลบเส้นที่วนซ้ำ"` (`removeEdge`) or `"แก้ไขโน้ต"` (`setEditingNoteId`).
   - **🔥 Critical Path Strip** (`analysis.criticalPathIds`):
     - Ordered chain `A → B → C` with total estimated effort minutes and clickable pills to open each note in `NoteEditorDialog`.
   - **📋 Execution Stages (`analysis.stages`)**:
     - Stage 1 (Start Here), Stage 2, Stage 3… Each card displays Keep color accent, title, quick status `<select>` (`idea` / `todo` / `in_progress` / `done`) + Done toggle button (updating `useWorkspaceStore` immediately re-runs `analyzeWorkflow()` and promotes newly unlocked notes!), `blockedByMap` waiting-on chips, Critical Path tag, and open-editor button.
   - Collapsible `<details>` sections for **💡 Unlinked Ideas (`analysis.isolatedIdeaIds`)** and **✅ Done Notes** (with reopen button).
   - Respect `filters.query` cleanly across stages/ideas/done lists.
2. `src/features/workflow-planner/workflow-planner.css` & `src/features/workflow-planner/index.ts` (export `WorkflowPlannerView`).

## ✅ Acceptance Criteria & Upfront Verification
1. [ ] Hero Recommended #1 Start Here banner & Start Candidates list render live unlock counts, quick status actions, edit trigger, and `withViewTransition` jump to Canvas. — Verified by: `npm run typecheck` + `read_file`
2. [ ] Execution Stages render `analysis.stages` with live status/Done toggling, `blockedByMap` prerequisite chips, Critical Path badge, and search filtering. — Verified by: `npm run typecheck` + `read_file`
3. [ ] Critical Path strip & Circular Dependency warning banner (with 1-click `removeEdge`) plus collapsible `<details>` for Unlinked Ideas & Done Notes work cleanly. — Verified by: `npm run typecheck` + `read_file`
4. [ ] Export toolbar provides Copy `TODO.md`, Download `TODO.md`, and accessible `<details>`/`<pre role="region" tabIndex={0}>` Markdown Preview powered by `exportWorkflowToMarkdown()`. — Verified by: `npm run typecheck` + `read_file`
5. [ ] `npm run typecheck; npm run test:core` pass with exit code `0`, and only `src/features/workflow-planner/` is modified. — Verified by: command output

## 🧪 Upfront Check Command(s)
```powershell
npm run typecheck; npm run test:core
```

## 📌 Required Worker Output Format
1. Created/modified files list.
2. Exact command outputs observed (`typecheck` and `test:core`).
3. Evidence table mapping Acceptance Criteria (1–5) to exact `relative/path:line` citations verified via `read_file`.
