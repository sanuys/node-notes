# 📋 Work Order Brief: p3-idea-linker

- **Date:** 2026-12-17
- **Supervisor Model:** Gemini 4 Neon
- **Assigned Worker Tier:** `Tier 2: flash`
- **Workspace Mode:** `inherit`

## 🎯 Goal
Implement a **100% Local-First Smart Idea Linker** (`src/core/graph/ideaLinker.ts` + `src/core/graph/ideaLinker.test.ts` + `src/features/idea-linker/IdeaLinkerPopover.tsx`) that discovers unlinked note pairs with overlapping Thai/English topics, shared labels, or shared cluster groups, infers the best relation (`depends_on`, `relates_to`, `evolves_into`), and lets the user connect them in 1 click.

## 🚫 Non-Goals
- Do NOT edit `src/App.tsx` (Supervisor will wire `<IdeaLinkerPopover />` into `src/App.tsx` after parallel workers complete).
- Do NOT edit `src/store/*`, `src/core/storage/*`, `src/core/graph/workflowAnalyzer.ts`, `src/types/*`, or `package.json`.
- Do NOT make any external API calls or add dependencies — `ideaLinker.ts` MUST be zero-dependency TypeScript runnable directly by `node --test` (Node v26 `--experimental-strip-types`).
- Do NOT add `role="menu"` or `aria-haspopup` to `[popover]` triggers.

## 🔒 Allowed Paths (Strict Write Guardrail)
Worker must ONLY create or modify files inside:
- `src/core/graph/ideaLinker.ts`
- `src/core/graph/ideaLinker.test.ts`
- `src/features/idea-linker/`

## Reference Files to Read First
- `src/types/note.ts`
- `src/types/graph.ts`
- `src/core/graph/workflowAnalyzer.ts`
- `src/core/graph/workflowAnalyzer.test.ts`
- `src/store/useWorkspaceStore.ts`
- `src/features/keep-grid/noteMeta.ts`
- `src/lib/webPlatform.ts`
- `src/styles/tokens.css`
- `src/styles/overlays.css`
- `docs/MODERN_WEB_STANDARDS.md`

## Implementation Details
1. `src/core/graph/ideaLinker.ts` (Zero-dependency, Node v26 native TS compatible — use `import type` and `.ts` extensions, NO TS `enum`):
   - Export `IdeaLinkSuggestion`:
     ```ts
     export interface IdeaLinkSuggestion {
       id: string;
       sourceId: string;
       targetId: string;
       relation: EdgeRelation;
       score: number;
       reasons: string[];
     }
     ```
   - Export `suggestIdeaLinks(notes: readonly NoteNode[], edges: readonly NoteEdge[], limit = 8): IdeaLinkSuggestion[]`:
     - Filter to active notes (`!archived && !trashed`).
     - Skip any pair `(a, b)` that already shares an edge in EITHER direction (`a -> b` or `b -> a`).
     - Tokenize `title + body + checklist` using `Intl.Segmenter('th', { granularity: 'word' })` (guarded for runtime support + alphanumeric regex fallback), lowercasing, keeping meaningful tokens (`length >= 2`, filtering common Thai/English stop words).
     - Compute pair similarity score from:
       - Shared labels (`labels` intersection — high weight)
       - Token overlap (Jaccard / cosine-like overlap with IDF weighting across active notes)
       - Shared `groupId` bonus
       - Filter out weak pairs below a sensible minimum score threshold so unrelated notes aren't suggested.
     - Infer relation + direction (`sourceId -> targetId`):
       - Check prerequisite/early-stage keywords (`ออกแบบ`, `สเปก`, `วิจัย`, `โครงสร้าง`, `schema`, `design`, `spec`, `research`, `plan`, `setup`, `api`, `database`) vs implementation/downstream keywords (`พัฒนา`, `สร้าง`, `ทดสอบ`, `ปล่อย`, `ui`, `build`, `implement`, `test`, `deploy`, `export`) OR status progression (`done`/`in_progress` → `idea`/`todo`): suggest `depends_on` from prerequisite → downstream.
       - If one note is `idea` and the other is `todo`/`in_progress` with strong topic overlap: suggest `evolves_into` (`idea` → `todo`/`in_progress`).
       - Otherwise suggest `relates_to`.
     - Include concise Thai/English `reasons` strings (e.g. `ป้ายกำกับตรงกัน: #UX`, `คำสำคัญร่วม: schema, dexie`, `อยู่ในกลุ่มเดียวกัน`), sort by `score` desc (tie-break deterministically by `id`), and slice to `limit`.
2. `src/core/graph/ideaLinker.test.ts`:
   - Using `node:test` and `node:assert/strict`:
     1. Suggests connection for notes sharing labels and Thai/English keywords.
     2. Skips pairs that already have an existing edge (in either direction).
     3. Excludes archived and trashed notes.
     4. Infers `depends_on` direction from design/schema note toward build/test note.
3. `src/features/idea-linker/` (`IdeaLinkerPopover.tsx`, `idea-linker.css`, `index.ts`):
   - Native `popover="auto"` + `anchored-overlay` (`popoverTarget="idea-linker-popover"`, `anchorName: '--idea-linker-anchor'`, NO `role="menu"` / `aria-haspopup`).
   - Trigger button shows Sparkles icon + label `"เชื่อมไอเดีย"` + suggestion count badge.
   - Displays each non-dismissed suggestion with:
     - Source title → Target title
     - Editable relation `<select>` (`depends_on` / `relates_to` / `evolves_into`, initialized to `suggestion.relation`)
     - Reason chips (`suggestion.reasons`)
     - 1-click **"เชื่อมเลย"** button calling `connectNotes(sourceId, targetId, chosenRelation)` + `announceLive()`
     - **"ซ่อน"** button to dismiss locally + Reset dismissed button when needed
   - CSS inside `@layer components`, logical properties, no BEM/no `*` reset.

## ✅ Acceptance Criteria & Upfront Verification
1. [ ] `src/core/graph/ideaLinker.ts` exports `suggestIdeaLinks` and `IdeaLinkSuggestion` with zero external dependencies and Node v26 native TS compatibility. — Verified by: `npm run typecheck` + `npm run test:core`
2. [ ] `src/core/graph/ideaLinker.test.ts` passes all unit tests covering Thai/English matching, connected-pair skipping, archive/trash exclusion, and `depends_on` direction inference. — Verified by: `npm run test:core`
3. [ ] `src/features/idea-linker/IdeaLinkerPopover.tsx` uses native `popover="auto"` + `anchored-overlay` (no `role="menu"` / `aria-haspopup`) with relation selector, reason chips, 1-click `connectNotes`, dismiss, and `announceLive()`. — Verified by: `npm run typecheck` + `read_file`
4. [ ] `idea-linker.css` wraps styles inside `@layer components` using `tokens.css` variables & logical properties. — Verified by: `read_file`
5. [ ] `npm run typecheck; npm run test:core` pass with exit code `0`, strictly inside Allowed Paths. — Verified by: command output

## 🧪 Upfront Check Command(s)
```powershell
npm run typecheck; npm run test:core
```

## 📌 Required Worker Output Format
1. Created/modified files list.
2. Exact command outputs observed (`typecheck` and `test:core`).
3. Evidence table mapping Acceptance Criteria (1–5) to exact `relative/path:line` citations verified via `read_file`.
