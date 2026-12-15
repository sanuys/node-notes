# 📋 Work Order Brief: p1-store-shell

- **Date:** 2026-12-15
- **Supervisor Model:** Gemini 4 Neon
- **Assigned Worker Tier:** `Tier 2: flash`
- **Workspace Mode:** `inherit`

## 🎯 Goal
Implement the Local-First persistence adapter (`DexieNoteStorageAdapter`), the unified Zustand + Zundo store (`useWorkspaceStore`) with automatic `analyzeWorkflow()` recomputation and seed data, and the semantic App Shell (`src/main.tsx`, `src/App.tsx`, `src/styles/app.css`) with Top Navbar, `<search>` bar, Undo/Redo controls, and `withViewTransition()` View Switcher (`Keep` / `Canvas` / `Workflow`).

## 🚫 Non-Goals
- Do NOT implement full KeepGrid components, NoteEditorDialog, React Flow canvas, or full Workflow timeline yet (use clean placeholder sections in `App.tsx` that read live counts from `useWorkspaceStore`).
- Do NOT edit `src/core/graph/*`, `src/types/*`, `src/styles/layers.css`, `src/styles/tokens.css`, `src/styles/overlays.css`, or `package.json`.
- Do NOT use BEM naming or global `*` resets in `src/styles/app.css`.

## 🔒 Allowed Paths (Strict Write Guardrail)
Worker must ONLY create or modify files inside these paths:
- `src/core/storage/dexieStorageAdapter.ts`
- `src/store/useWorkspaceStore.ts`
- `src/main.tsx`
- `src/App.tsx`
- `src/styles/app.css`

## Reference Files to Read First
- `src/store/workspaceStore.types.ts`
- `src/core/storage/storageAdapter.ts`
- `src/core/graph/workflowAnalyzer.ts`
- `src/lib/webPlatform.ts`
- `src/styles/tokens.css`
- `src/styles/overlays.css`
- `docs/MODERN_WEB_STANDARDS.md`
- `tsconfig.json`

## ✅ Acceptance Criteria & Upfront Verification
1. [ ] `src/core/storage/dexieStorageAdapter.ts` exports `DexieNoteStorageAdapter` implementing all 5 methods (`listBoards`, `loadBoardSnapshot`, `saveBoardSnapshot`, `exportJson`, `importJson`) of `NoteStorageAdapter` using `dexie`. — Verified by: `npm run typecheck` + `read_file`
2. [ ] `src/store/useWorkspaceStore.ts` exports `useWorkspaceStore` implementing `WorkspaceStore` (`WorkspaceState & WorkspaceActions`), wraps state with `temporal` (`zundo`) for Undo/Redo (exporting a helper or `useWorkspaceStore.temporal` access), hydrates from `DexieNoteStorageAdapter` (seeding a realistic Thai/English Nodes-Notes sample board with connected notes/edges on empty DB), debounces saves, and recomputes `analysis` via `analyzeWorkflow()` on every note/edge mutation. — Verified by: `npm run typecheck` + `read_file`
3. [ ] `src/main.tsx` imports `./styles/layers.css`, `./styles/tokens.css`, `./styles/overlays.css`, `./styles/app.css` in order, hydrates store on mount or via `App`, and renders `<App />` into `#root`. — Verified by: `npm run build`
4. [ ] `src/App.tsx` (and `src/styles/app.css` inside `@layer components`) uses semantic `<header>`, `<nav>`, `<search>`, `<main>`, switches views (`keep` / `canvas` / `workflow`) via `withViewTransition()` with focus target IDs (`keep-view-heading`, `canvas-view-heading`, `workflow-view-heading` with `tabIndex={-1}`), includes live Undo/Redo buttons wired to `zundo`, and renders live-count placeholders for the 3 views. — Verified by: `npm run typecheck` + `npm run build`
5. [ ] `npm run typecheck`, `npm run test:core`, and `npm run build` all pass with exit code `0`, and no files outside Allowed Paths are touched. — Verified by: command output + `check-scope.mjs`

## 🧪 Upfront Check Command(s)
```powershell
npm run typecheck; npm run test:core; npm run build
```

## 📌 Required Worker Output Format
When finished, reply with:
1. Changed/created files list.
2. Exact command outputs observed (exit code + summary).
3. Evidence table mapping **each** Acceptance Criterion (1–5) to exact `relative/path:line` citations in the current files.
