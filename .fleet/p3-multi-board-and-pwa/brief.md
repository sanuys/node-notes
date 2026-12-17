# 📋 Work Order Brief: p3-multi-board-and-pwa

- **Date:** 2026-12-17
- **Supervisor Model:** Gemini 4 Neon
- **Assigned Worker Tier:** `Tier 2: flash`
- **Workspace Mode:** `inherit`

## 🎯 Goal
Implement **Multi-Board Management** (`deleteBoard`, `boardsList`, `switchBoard`, `createNewBoard`, `renameCurrentBoard`, `deleteBoardById`, and `BoardSwitcherPopover`) plus **PWA Offline Support** (`public/manifest.webmanifest`, `public/icon.svg`, `public/sw.js`, `index.html`, `src/main.tsx`).

## 🚫 Non-Goals
- Do NOT edit `src/App.tsx` (Supervisor will wire `<BoardSwitcherPopover />` into `src/App.tsx` after parallel workers complete).
- Do NOT edit `src/core/graph/*`, `src/features/idea-linker/*`, `src/features/keep-grid/*`, `src/features/node-canvas/*`, `src/features/workflow-planner/*`, or `package.json`.
- Do NOT break existing exports (`exportCurrentBoardJson`, `importBoardJson`, `hydrateWorkspaceStore`, `useTemporalStore`, `useWorkspaceStore`, `DEFAULT_BOARD_ID`) in `src/store/useWorkspaceStore.ts`.
- Do NOT add `role="menu"` or `aria-haspopup` to `[popover]` triggers.

## 🔒 Allowed Paths (Strict Write Guardrail)
Worker must ONLY create or modify files inside:
- `src/core/storage/storageAdapter.ts`
- `src/core/storage/dexieStorageAdapter.ts`
- `src/store/useWorkspaceStore.ts`
- `src/features/boards/`
- `public/`
- `index.html`
- `src/main.tsx`

## Reference Files to Read First
- `src/core/storage/storageAdapter.ts`
- `src/core/storage/dexieStorageAdapter.ts`
- `src/store/useWorkspaceStore.ts`
- `src/store/workspaceStore.types.ts`
- `src/lib/webPlatform.ts`
- `src/styles/tokens.css`
- `src/styles/overlays.css`
- `index.html`
- `src/main.tsx`
- `docs/MODERN_WEB_STANDARDS.md`

## Implementation Details
1. `src/core/storage/storageAdapter.ts` & `src/core/storage/dexieStorageAdapter.ts`:
   - Add `deleteBoard(boardId: string): Promise<void>` to `NoteStorageAdapter` and implement it in `DexieNoteStorageAdapter` inside `this.db.transaction('rw', this.db.boards, this.db.edges, ...)` deleting both the board and all edges with `boardId`.
2. `src/store/useWorkspaceStore.ts`:
   - Persist active board ID in `localStorage` (`ACTIVE_BOARD_STORAGE_KEY = 'nodes-notes:active-board-id'`, wrapped in try/catch for SSR/private-mode safety).
   - Add `boardsList: BoardSummary[]` and `refreshBoardsList(): Promise<void>` (exported helper + synced automatically inside `hydrateWorkspaceStore`, `switchBoard`, `createNewBoard`, `renameCurrentBoard`, `deleteBoardById`, `importBoardJson`, and debounced saves).
   - Export clean helper functions (so `workspaceStore.types.ts` stays untouched!):
     - `useBoardsList()` or export `boardsList` via a dedicated lightweight selector or store property? Wait: `useWorkspaceStore` implements `WorkspaceStore` — adding extra fields to `useWorkspaceStore` or a companion Zustand store `useBoardRegistryStore` (`boards: BoardSummary[]`) works cleanly without breaking `WorkspaceStore`! Using a small `useBoardsStore` (or `boardsList` inside `useWorkspaceStore` if compatible) — wait: keep `WorkspaceStore` type strictly valid (`create<WorkspaceStore>()`), so creating a clean companion `useBoardsStore` (`boards`, `setBoards`) in `src/store/useWorkspaceStore.ts` (and exporting `useBoardsStore`, `switchBoard`, `createNewBoard`, `renameCurrentBoard`, `deleteBoardById`) keeps `WorkspaceStore` 100% strictly typed with zero type casts!
     - `switchBoard(boardId: string): Promise<void>`: pauses `temporal`, loads snapshot from `storageAdapter`, updates `useWorkspaceStore` (`board`, `edges`, `analysis`, `selectedNoteId: null`, `editingNoteId: null`), clears & resumes `temporal`, updates `localStorage` + `boards`, and announces via caller.
     - `createNewBoard(title: string, description?: string): Promise<Board>`: creates a fresh empty `Board` with unique `board-<id>`, saves snapshot immediately, switches active board to it, updates `boards`, clears & resumes `temporal`.
     - `renameCurrentBoard(title: string): void`: updates `board.title` & `updatedAt`, saves & updates `useBoardsStore`.
     - `deleteBoardById(boardId: string): Promise<void>`: deletes via `storageAdapter.deleteBoard(boardId)`. If deleting the currently active board: switches to the next available board, or if none remain, creates a fresh default board (`createEmptyBoard()`) and saves it so the workspace is never empty/broken!
     - Also update `hydrateWorkspaceStore` to check `localStorage` for `ACTIVE_BOARD_STORAGE_KEY` first before falling back to `DEFAULT_BOARD_ID` or `listBoards()[0]`, and populate `useBoardsStore`.
3. `src/features/boards/` (`BoardSwitcherPopover.tsx`, `board-switcher.css`, `index.ts`):
   - Native `popover="auto"` + `anchored-overlay` (`popoverTarget="board-switcher-popover"`, `anchorName: '--board-switcher-anchor'`, NO `role="menu"` / `aria-haspopup`).
   - Trigger button shows current `board.title` + chevron/folder icon.
   - Lists all boards (`boards` from `useBoardsStore`) with note count & active check indicator; click switches board + `announceLive()`.
   - Inline rename form for current board (`renameCurrentBoard`).
   - `"+ สร้างบอร์ดใหม่"` input + button (`createNewBoard`).
   - Delete board button with inline 2-click confirm (`"ยืนยันลบ"` / `"ยกเลิก"`) calling `deleteBoardById` + `announceLive()`.
   - CSS inside `@layer components`, logical properties, no BEM/no `*` reset.
4. PWA Offline Support (`public/icon.svg`, `public/manifest.webmanifest`, `public/sw.js`, `index.html`, `src/main.tsx`):
   - `public/icon.svg`: minimal clean node-link vector icon (`viewBox="0 0 64 64"`).
   - `public/manifest.webmanifest`: `name: "Nodes-Notes"`, `short_name: "Nodes-Notes"`, `start_url: "/"`, `display: "standalone"`, `theme_color: "#141517"`, `background_color: "#141517"`, icons pointing to `/icon.svg`.
   - `public/sw.js`: caches app shell (`/`, `/index.html`, `/manifest.webmanifest`, `/icon.svg`), network-first for navigation requests with cached `/` fallback, cache-first for `/assets/*` (skips `/@vite`, `/src/`, non-GET, and cross-origin).
   - `index.html`: add `<link rel="manifest" href="/manifest.webmanifest" />`, `<link rel="icon" type="image/svg+xml" href="/icon.svg" />`, `<meta name="theme-color" content="#141517" />`.
   - `src/main.tsx`: register `/sw.js` inside `if (import.meta.env.PROD && 'serviceWorker' in navigator)`.

## ✅ Acceptance Criteria & Upfront Verification
1. [ ] `NoteStorageAdapter` & `DexieNoteStorageAdapter` implement transactional `deleteBoard(boardId)`. — Verified by: `npm run typecheck` + `read_file`
2. [ ] `useWorkspaceStore.ts` exports `useBoardsStore`, `switchBoard`, `createNewBoard`, `renameCurrentBoard`, `deleteBoardById` with `localStorage` active board persistence & safe Zundo temporal reset. — Verified by: `npm run typecheck` + `read_file`
3. [ ] `src/features/boards/BoardSwitcherPopover.tsx` uses native `popover="auto"` + `anchored-overlay` (no `role="menu"` / `aria-haspopup`) for switching, creating, renaming, and 2-step delete confirmation with `announceLive()`. — Verified by: `npm run typecheck` + `read_file`
4. [ ] PWA files (`public/manifest.webmanifest`, `public/icon.svg`, `public/sw.js`), `index.html` tags, and production-only SW registration in `src/main.tsx` are complete. — Verified by: `read_file`
5. [ ] `npm run typecheck; npm run test:core` pass with exit code `0`, strictly inside Allowed Paths. — Verified by: command output

## 🧪 Upfront Check Command(s)
```powershell
npm run typecheck; npm run test:core
```

## 📌 Required Worker Output Format
1. Created/modified files list.
2. Exact command outputs observed (`typecheck` and `test:core`).
3. Evidence table mapping Acceptance Criteria (1–5) to exact `relative/path:line` citations verified via `read_file`.
