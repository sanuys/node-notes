# 📋 Work Order Brief: p1-keep-view-and-editor

- **Date:** 2026-12-15
- **Supervisor Model:** Gemini 4 Neon
- **Assigned Worker Tier:** `Tier 2: flash`
- **Workspace Mode:** `inherit`

## 🎯 Goal
Implement the full **Keep View** (`src/features/keep-grid/`) and **Native `<dialog>` Note Editor Modal** (`src/features/note-editor/`), and wire them into `src/App.tsx` while adhering strictly to `docs/MODERN_WEB_STANDARDS.md`.

## 🚫 Non-Goals
- Do NOT implement the React Flow Canvas View or full Workflow Timeline View yet (keep `canvas` and `workflow` placeholders in `src/App.tsx`).
- Do NOT edit `src/store/*`, `src/types/*`, `src/styles/layers.css`, `src/styles/tokens.css`, `src/styles/overlays.css`, `src/main.tsx`, `package.json`, or `tsconfig.json`.
- Do NOT use BEM class names or global `*` resets; wrap all feature styles in `@layer components`.
- Do NOT add `role="dialog"` or `aria-modal` to `<dialog>`, and do NOT add `role="menu"` or `aria-haspopup` to button-group `[popover]` triggers.

## 🔒 Allowed Paths (Strict Write Guardrail)
Worker must ONLY create or modify files inside these paths:
- `src/features/keep-grid/`
- `src/features/note-editor/`
- `src/App.tsx`

## Reference Files to Read First
- `docs/MODERN_WEB_STANDARDS.md`
- `src/styles/tokens.css`
- `src/styles/overlays.css`
- `src/styles/app.css`
- `src/store/workspaceStore.types.ts`
- `src/store/useWorkspaceStore.ts`
- `src/lib/webPlatform.ts`
- `src/App.tsx`

## Implementation Notes
- `CreateNoteInput` accepts `title`, `body`, `color`, `labels`, `pinned`, `status`, `position`, `groupId`. When `QuickCaptureBar` creates a note that includes checklist items, call `createNote(...)` and then `updateNote(newNote.id, { checklist })`.
- Import `./keep-grid.css` from `src/features/keep-grid/KeepGridView.tsx` and `./note-editor.css` from `src/features/note-editor/NoteEditorDialog.tsx` so Vite bundles them without editing `src/main.tsx`.
- For React 19 TypeScript compatibility on `<dialog>` / `[popover]`, spread/cast new HTML attributes cleanly (e.g., `{...({ closedby: 'any' } as Record<string, unknown>)}`, `popover="auto"`, `popoverTarget`, `popoverTargetAction`).

## ✅ Acceptance Criteria & Upfront Verification
1. [ ] `src/features/keep-grid/QuickCaptureBar.tsx` creates notes (both text & checklist items, color, labels, pin toggle) into `useWorkspaceStore`. — Verified by: `npm run typecheck` + `read_file`
2. [ ] `src/features/keep-grid/NoteCard.tsx` and `src/features/keep-grid/KeepGridView.tsx` render Pinned + Other sections in a responsive grid, filter by `filters.query`, status, label, and Active/Archived/Trash views, allow interactive checklist toggling and quick pin/archive/restore/delete, display **"🚀 Start Here"** (`analysis.startHereIds`) and **"#1 Recommended"** (`analysis.recommendedFirstId`) badges plus connection counts, and keep `<h1 id="keep-view-heading" tabIndex={-1}>`. — Verified by: `npm run typecheck` + `read_file`
3. [ ] `src/features/note-editor/NoteEditorDialog.tsx` uses native `<dialog>` (`showModal()`, `closedby="any"` + `attachDialogLightDismissFallback()`, visible Close button inside `<form method="dialog">`, resetting `returnValue`, NO `role="dialog"` / `aria-modal`) to edit title, body, checklist (add/toggle/remove), status, `effortMinutes`, labels, pin, archive, and trash. — Verified by: `npm run typecheck` + `read_file`
4. [ ] Color Picker (10 Keep colors) and **"Connect to…"** (WCAG 2.5.7 non-drag edge linker supporting `depends_on`, `relates_to`, `evolves_into` creation & removal) use native `popover="auto"` + `anchored-overlay` class (NO `role="menu"` / `aria-haspopup`) and call `announceLive()` on link/pin/archive updates. — Verified by: `npm run typecheck` + `read_file`
5. [ ] `src/App.tsx` wires `<KeepGridView />` and `<NoteEditorDialog />` cleanly, and `npm run typecheck` + `npm run test:core` pass with exit code `0` (also note `npm run build` result; supervisor will run final `BypassSandbox: true` build check if Windows sandbox hits `realpath` EPERM). — Verified by: command output + `check-scope.mjs`

## 🧪 Upfront Check Command(s)
```powershell
npm run typecheck; npm run test:core
```

## 📌 Required Worker Output Format
When finished, reply with:
1. Changed/created files list.
2. Exact command outputs observed (exit code + summary).
3. Evidence table mapping **each** Acceptance Criterion (1–5) to exact `relative/path:line` citations in the current files.
