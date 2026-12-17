# 📋 Work Order Brief: p2-shortcuts-and-backup

- **Date:** 2026-12-17
- **Supervisor Model:** Gemini 4 Neon
- **Assigned Worker Tier:** `Tier 2: flash`
- **Workspace Mode:** `inherit`

## 🎯 Goal
Implement **JSON Board Backup Export/Import** in `useWorkspaceStore.ts` + `src/features/data-transfer/`, **Global Keyboard Shortcuts** in `src/lib/useKeyboardShortcuts.ts`, and a **Native `<dialog>` Keyboard Shortcuts Cheat Sheet** in `src/features/shortcuts/`, adhering strictly to `docs/MODERN_WEB_STANDARDS.md`.

## 🚫 Non-Goals
- Do NOT edit `src/App.tsx` (Supervisor will wire `BackupPopover`, `ShortcutsDialog`, and `useKeyboardShortcuts` into `src/App.tsx` after parallel workers complete).
- Do NOT edit `src/features/node-canvas/*`, `src/features/keep-grid/*`, `src/features/workflow-planner/*`, `src/styles/layers.css`, `src/styles/tokens.css`, `src/styles/overlays.css`, or `package.json`.
- Do NOT add `role="dialog"` or `aria-modal` to `<dialog>`, and do NOT add `role="menu"` or `aria-haspopup` to `[popover]` triggers.
- Do NOT use BEM class names or global `*` resets; wrap CSS inside `@layer components` using logical properties.

## 🔒 Allowed Paths (Strict Write Guardrail)
Worker must ONLY create or modify files inside:
- `src/store/useWorkspaceStore.ts`
- `src/lib/useKeyboardShortcuts.ts`
- `src/features/data-transfer/`
- `src/features/shortcuts/`

## Reference Files to Read First
- `src/store/useWorkspaceStore.ts`
- `src/core/storage/dexieStorageAdapter.ts`
- `src/core/storage/storageAdapter.ts`
- `src/lib/webPlatform.ts`
- `src/styles/tokens.css`
- `src/styles/overlays.css`
- `docs/MODERN_WEB_STANDARDS.md`
- `src/features/note-editor/NoteEditorDialog.tsx` (for React 19 `<dialog>` pattern)

## Implementation Details
1. `src/store/useWorkspaceStore.ts`:
   - Export `exportCurrentBoardJson(): Promise<string>`: builds `{ board, edges, schemaVersion: 1 }` from `useWorkspaceStore.getState()`, attempts `storageAdapter.saveBoardSnapshot(snapshot)` (catching errors gracefully so export never fails if IndexedDB is unavailable), and returns `JSON.stringify(snapshot, null, 2)`.
   - Export `importBoardJson(rawJson: string): Promise<BoardSnapshot>`: calls `storageAdapter.importJson(rawJson)` (which validates `schemaVersion === 1`, `board`, `edges` and persists), pauses `useWorkspaceStore.temporal.getState()`, updates `useWorkspaceStore.setState({ board: snapshot.board, edges: snapshot.edges, analysis: analyzeWorkflow(snapshot.board.notes, snapshot.edges), selectedNoteId: null, editingNoteId: null, isHydrated: true })`, clears & resumes temporal history.
2. `src/lib/useKeyboardShortcuts.ts`:
   - Export `isEditableTarget(target: EventTarget | null): boolean` (checks `<input>`, `<textarea>`, `<select>`, `isContentEditable`).
   - Export `useKeyboardShortcuts(handlers: { onCreateNote: () => void; onSwitchView: (view: WorkspaceView) => void; onFocusSearch: () => void; onOpenShortcuts: () => void; onUndo: () => void; onRedo: () => void })`:
     - Ignores events when `event.defaultPrevented`, `isEditableTarget(event.target)`, or any modal `<dialog[open]>` is open (`Boolean(document.querySelector('dialog[open]'))`).
     - Handles:
       - `n` / `N` (no Ctrl/Meta/Alt) → `onCreateNote()`
       - `1` / `2` / `3` (no Ctrl/Meta/Alt) → `onSwitchView('keep' | 'canvas' | 'workflow')`
       - `/` (no Ctrl/Meta/Alt) → `event.preventDefault()` + `onFocusSearch()`
       - `?` (no Ctrl/Meta/Alt) → `event.preventDefault()` + `onOpenShortcuts()`
       - `(Ctrl|Meta)+Z` (no Shift, no Alt) → `event.preventDefault()` + `onUndo()`
       - `(Ctrl|Meta)+Shift+Z` or `Ctrl+Y` (no Alt) → `event.preventDefault()` + `onRedo()`
3. `src/features/data-transfer/` (`BackupPopover.tsx`, `backup-popover.css`, `index.ts`):
   - Trigger `<button popoverTarget="board-backup-popover" style={{ anchorName: '--board-backup-anchor' } as CSSProperties}>` (NO `role="menu"` / `aria-haspopup`).
   - `<div id="board-backup-popover" popover="auto" className="anchored-overlay backup-popover" style={{ positionAnchor: '--board-backup-anchor' } as CSSProperties}>`.
   - Export JSON button (`nodes-notes-<slug>-YYYY-MM-DD.json` Blob download + `announceLive()`).
   - Import JSON button triggering hidden `<input type="file" accept=".json,application/json">` → reads file text → `importBoardJson(text)` → inline status (`role="status"`) or error (`role="alert"`), resets `input.value = ''`, and calls `announceLive()`.
4. `src/features/shortcuts/` (`ShortcutsDialog.tsx`, `shortcuts-dialog.css`, `index.ts`):
   - Props `{ open: boolean; onClose: () => void }`.
   - Native `<dialog className="shortcuts-dialog" {...({ closedby: 'any' } as Record<string, unknown>)}>` using `showModal()`, `attachDialogLightDismissFallback()`, visible Close button inside `<form method="dialog">`, resetting `dialog.returnValue = ''` on close (NO `role="dialog"` / `aria-modal`).
   - Clean `<dl>` + `<kbd>` cheat sheet listing `N`, `1`, `2`, `3`, `/`, `Ctrl/Cmd + Z`, `Ctrl/Cmd + Shift + Z` / `Ctrl + Y`, `?`, `Esc`.
   - Layout in `shortcuts-dialog.css` scoped strictly to `dialog.shortcuts-dialog[open]` inside `@layer components`.

## ✅ Acceptance Criteria & Upfront Verification
1. [ ] `exportCurrentBoardJson()` and `importBoardJson()` exported from `src/store/useWorkspaceStore.ts`, validating schema and resetting Zundo temporal history cleanly. — Verified by: `npm run typecheck` + `read_file`
2. [ ] `src/lib/useKeyboardShortcuts.ts` handles `N`, `1`/`2`/`3`, `/`, `?`, Undo/Redo while ignoring editable inputs and open `<dialog[open]>`. — Verified by: `npm run typecheck` + `read_file`
3. [ ] `src/features/data-transfer/BackupPopover.tsx` uses native `popover="auto"` + `anchored-overlay` (no `role="menu"` / `aria-haspopup`) for JSON download & validated file import with error feedback + `announceLive()`. — Verified by: `npm run typecheck` + `read_file`
4. [ ] `src/features/shortcuts/ShortcutsDialog.tsx` uses native `<dialog>` (`showModal()`, `closedby="any"`, Safari fallback, `<form method="dialog">`, no redundant modal ARIA roles, `[open]` scoped CSS). — Verified by: `npm run typecheck` + `read_file`
5. [ ] `npm run typecheck; npm run test:core` pass with exit code `0`, strictly inside Allowed Paths. — Verified by: command output

## 🧪 Upfront Check Command(s)
```powershell
npm run typecheck; npm run test:core
```

## 📌 Required Worker Output Format
1. Created/modified files list.
2. Exact command outputs observed (`typecheck` and `test:core`).
3. Evidence table mapping Acceptance Criteria (1–5) to exact `relative/path:line` citations verified via `read_file`.
