# 📋 Work Order Brief: p1-canvas-view

- **Date:** 2026-12-15
- **Supervisor Model:** Gemini 4 Neon
- **Assigned Worker Tier:** `Tier 2: flash`
- **Workspace Mode:** `inherit`

## 🎯 Goal
Build the complete **Canvas View** inside `src/features/node-canvas/` powered by `@xyflow/react` and `@dagrejs/dagre`, synchronized with `useWorkspaceStore`, supporting typed edges (`depends_on`, `relates_to`, `evolves_into`), Start-Here / Critical Path highlights, search dimming, and WCAG 2.5.7 non-drag positioning controls.

## 🚫 Non-Goals
- Do NOT edit `src/App.tsx` (the Supervisor will wire `<NodeCanvasView />` into `src/App.tsx` after both parallel workers finish).
- Do NOT edit `src/features/keep-grid/`, `src/features/workflow-planner/`, `src/store/*`, `src/types/*`, `src/styles/*`, or `package.json`.
- Do NOT use BEM class names or global `*` resets; wrap all CSS in `@layer components` using logical properties and `tokens.css` variables.

## 🔒 Allowed Paths (Strict Write Guardrail)
Worker must ONLY create or modify files inside:
- `src/features/node-canvas/`

## Reference Files to Read First
- `src/store/useWorkspaceStore.ts`
- `src/store/workspaceStore.types.ts`
- `src/types/note.ts`
- `src/types/graph.ts`
- `src/features/keep-grid/noteMeta.ts`
- `src/lib/webPlatform.ts`
- `src/styles/tokens.css`
- `docs/MODERN_WEB_STANDARDS.md`

## Implementation Details
1. `src/features/node-canvas/layoutCanvas.ts`:
   - Use `@dagrejs/dagre` (`new dagre.graphlib.Graph()`) to compute `'LR'` and `'TB'` layouts for active notes & edges (prioritize `depends_on` edges, then remaining edges), returning `Array<{ noteId: string; position: NotePosition }>`.
2. `src/features/node-canvas/NoteFlowNode.tsx`:
   - Custom `@xyflow/react` node (`NodeProps<Node<...>>`) displaying Keep color (`data-color`), `<Handle type="target" position={Position.Left} />` & `<Handle type="source" position={Position.Right} />`, title, body/checklist progress, status pill (`getStatusLabel`), Stage badge (`Stage N`), **`#1 Recommended`** / **`🚀 Start Here`** badges, **`🔥 Critical Path`** highlight when enabled, **`⚠️ Cycle`** warning border when in `analysis.cycleNodeIds`, and quick buttons (`nodrag` class so clicks don't trigger node drag) to open `NoteEditorDialog` (`setEditingNoteId`) or toggle `done` status (`updateNote`).
3. `src/features/node-canvas/TypedRelationEdge.tsx`:
   - Custom `@xyflow/react` edge using `getSmoothStepPath` and `EdgeLabelRenderer`:
     - `depends_on`: solid + arrowhead (red if in `cycleEdgeIds`, gold if consecutive on `criticalPathIds`).
     - `relates_to`: dashed neutral.
     - `evolves_into`: dotted accent.
   - Edge label pill lets user cycle relation type (`updateEdgeRelation`) or delete edge (`removeEdge`) with `announceLive()`.
4. `src/features/node-canvas/NodeCanvasView.tsx`:
   - Import `@xyflow/react/dist/style.css` and `./node-canvas.css`.
   - Define `nodeTypes` and `edgeTypes` at **module level** (outside component).
   - Wrap in `<ReactFlowProvider>` with `<ReactFlow>`, `<Background />`, `<Controls />`, `<MiniMap />` inside a container with explicit height (`block-size: clamp(32rem, 72dvb, 56rem)`).
   - Header `<h1 id="canvas-view-heading" tabIndex={-1}>Node Canvas</h1>`, toolbar with: New-Edge Relation selector (`depends_on` / `relates_to` / `evolves_into`), `+ สร้างโน้ตบน Canvas` button (`createNote` + `setEditingNoteId`), `จัดเรียง LR` & `จัดเรียง TB` Auto-Layout buttons (`layoutCanvas` → `moveNotePosition` + `fitView` + `announceLive`), and toggle for "Highlight Start Here & Critical Path".
   - Local `useNodesState` synced from active `board.notes` (`!archived && !trashed`); commits final position on `onNodeDragStop` via `moveNotePosition`.
   - `onConnect` calls `connectNotes(source, target, activeRelation)` + `announceLive()`.
   - Respect `filters.query` (dim non-matching nodes when query is non-empty).
   - WCAG 2.5.7 non-drag controls: when a node is selected, display an accessible selection bar with buttons to open editor, nudge position (↑/↓/←/→ by 40px via `moveNotePosition`), and clear selection, calling `announceLive()`.
5. `src/features/node-canvas/node-canvas.css` & `src/features/node-canvas/index.ts` (export `NodeCanvasView`).

## ✅ Acceptance Criteria & Upfront Verification
1. [ ] `layoutCanvas.ts` computes `'LR'` and `'TB'` Dagre layouts for active notes & edges. — Verified by: `npm run typecheck` + `read_file`
2. [ ] `NoteFlowNode.tsx` renders Keep color, handles, status/stage/Start-Here/Critical-Path/Cycle indicators, and `nodrag` quick actions (edit + toggle done). — Verified by: `npm run typecheck` + `read_file`
3. [ ] `TypedRelationEdge.tsx` renders distinct styles for `depends_on`, `relates_to`, `evolves_into` plus inline relation cycling and deletion with `announceLive()`. — Verified by: `npm run typecheck` + `read_file`
4. [ ] `NodeCanvasView.tsx` syncs with `useWorkspaceStore`, defines `nodeTypes`/`edgeTypes` at module level, supports search dimming, Auto-Layout LR/TB, and WCAG 2.5.7 selection nudge bar. — Verified by: `npm run typecheck` + `read_file`
5. [ ] `npm run typecheck; npm run test:core` pass with exit code `0`, and only `src/features/node-canvas/` is modified. — Verified by: command output

## 🧪 Upfront Check Command(s)
```powershell
npm run typecheck; npm run test:core
```

## 📌 Required Worker Output Format
1. Created/modified files list.
2. Exact command outputs observed (`typecheck` and `test:core`).
3. Evidence table mapping Acceptance Criteria (1–5) to exact `relative/path:line` citations verified via `read_file`.
