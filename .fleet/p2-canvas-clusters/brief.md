# 📋 Work Order Brief: p2-canvas-clusters

- **Date:** 2026-12-17
- **Supervisor Model:** Gemini 4 Neon
- **Assigned Worker Tier:** `Tier 2: flash`
- **Workspace Mode:** `inherit`

## 🎯 Goal
Add **Cluster Frames (`NoteGroup`)** to the Canvas View inside `src/features/node-canvas/`: resizable group background frames (`NodeResizer`), inline title editing, color cycling, Fit-to-Notes bounds calculation, dragging a group moves all member notes with it, Auto-Layout re-fits groups, and an accessible group assignment `<select>` in the selected-note bar.

## 🚫 Non-Goals
- Do NOT edit `src/App.tsx`, `src/store/*`, `src/types/*`, `src/features/keep-grid/*`, `src/features/workflow-planner/*`, or `package.json`.
- Do NOT set React Flow's `parentId` on note nodes! All `note.position` values in `board.notes` MUST remain in **world coordinates** so `layoutCanvas.ts` and seed positions continue working seamlessly.
- Do NOT use BEM class names or global `*` resets; keep all CSS inside `@layer components` using logical properties and `tokens.css` variables.

## 🔒 Allowed Paths (Strict Write Guardrail)
Worker must ONLY create or modify files inside:
- `src/features/node-canvas/`

## Reference Files to Read First
- `src/features/node-canvas/NodeCanvasView.tsx`
- `src/features/node-canvas/layoutCanvas.ts`
- `src/features/node-canvas/NoteFlowNode.tsx`
- `src/features/node-canvas/node-canvas.css`
- `src/store/useWorkspaceStore.ts`
- `src/features/keep-grid/noteMeta.ts`
- `src/lib/webPlatform.ts`
- `src/styles/tokens.css`
- `docs/MODERN_WEB_STANDARDS.md`

## Implementation Details
1. `src/features/node-canvas/layoutCanvas.ts`:
   - Keep `layoutCanvas()` intact.
   - Export `computeGroupBounds(memberNotes: readonly NoteNode[]): { position: NotePosition; width: number; height: number } | null` returning `null` when `memberNotes.length === 0`, otherwise computing a padded bounding box (`paddingX = 36`, `paddingTop = 58`, `paddingBottom = 36`, `minWidth = 300`, `minHeight = 200`, using `DEFAULT_NODE_WIDTH = 272`, `DEFAULT_NODE_HEIGHT = 176`).
2. `src/features/node-canvas/GroupFlowNode.tsx`:
   - Define `GroupFlowNodeData` (`group: NoteGroup`, `memberNotes: NoteNode[]`) and `GroupFlowNodeType = Node<GroupFlowNodeData, 'groupFrame'>`.
   - Render `<NodeResizer minWidth={260} minHeight={180} isVisible={selected} onResizeEnd={(_event, params) => ...} />` from `@xyflow/react` to update `{ position: { x: Math.round(params.x), y: Math.round(params.y) }, width: Math.round(params.width), height: Math.round(params.height) }` via `updateGroup`.
   - Header bar (`nodrag nopan`) with:
     - Inline editable title `<input>` (committed on blur / Enter via `updateGroup` + `announceLive`)
     - Member count chip (`{memberNotes.length} โน้ต`)
     - Color cycle button (cycles `NOTE_COLORS` via `updateGroup` + `announceLive`)
     - `"จัดกรอบพอดีโน้ต"` (Fit) button calling `computeGroupBounds(memberNotes)` → `updateGroup` + `announceLive` (disabled when `memberNotes.length === 0`)
     - Delete Group button calling `removeGroup(group.id)` + `announceLive` (notes remain ungrouped, not deleted)
3. `src/features/node-canvas/NodeCanvasView.tsx`:
   - Register `groupFrame: GroupFlowNode` in module-level `nodeTypes`.
   - Build `CanvasFlowNodeType = GroupFlowNodeType | NoteFlowNodeType` placing `groupFrame` nodes (`zIndex: -1`, `style: { width: group.width, height: group.height }`) **before** `note` nodes in the `nodes` array (`useNodesState<CanvasFlowNodeType>`).
   - Add **`+ สร้างกลุ่ม`** toolbar button (`createGroup` with `{ title: 'กลุ่มไอเดียใหม่', color: 'fog', position: { x: 80 + groups.length * 40, y: 80 + groups.length * 40 }, width: 420, height: 280 }` + `announceLive`).
   - Update `onNodeDragStop`:
     - If `node.type === 'note'`: `moveNotePosition(node.id, rounded)`.
     - If `node.type === 'groupFrame'`: compute delta `dx = rounded.x - prevGroup.position.x`, `dy = rounded.y - prevGroup.position.y`, call `updateGroup(group.id, { position: rounded })`, and shift every active note with `note.groupId === group.id` by `(dx, dy)` via `moveNotePosition`.
   - Update `handleAutoLayout`: after moving laid-out notes, recompute bounds via `computeGroupBounds` for every `NoteGroup` with ≥1 active member note (using the newly computed note positions!) and call `updateGroup` so frames wrap cleanly around the new layout.
   - In the WCAG 2.5.7 selected-note bar: add `<select aria-label="กลุ่มของโน้ต">` to assign/unassign `groupId` (`updateNote(selectedNote.id, { groupId: value || undefined })` + `announceLive()`).
   - Update `<MiniMap nodeColor={...} />` to handle both `groupFrame` and `note` nodes cleanly.
4. `src/features/node-canvas/node-canvas.css`:
   - Add `.canvas-group-node` styles inside `@layer components` with Keep color tints (`color-mix(in srgb, var(--note-bg-...) 28%, transparent)` with safe `var(--bg-elevated)` fallback), dashed border, header controls, and selected highlight.

## ✅ Acceptance Criteria & Upfront Verification
1. [ ] `computeGroupBounds` in `layoutCanvas.ts` computes valid padded bounds for member notes (or `null` when empty). — Verified by: `npm run typecheck` + `read_file`
2. [ ] `GroupFlowNode.tsx` renders resizable Cluster Frames (`NodeResizer`) with inline title edit, color cycling, Fit-to-Notes, and Delete group actions. — Verified by: `npm run typecheck` + `read_file`
3. [ ] `NodeCanvasView.tsx` renders `groupFrame` + `note` nodes in world coordinates (no `parentId`), creates groups via toolbar, moves member notes with their group on drag, and re-fits groups on Auto-Layout. — Verified by: `npm run typecheck` + `read_file`
4. [ ] Canvas selection bar includes accessible `<select aria-label="กลุ่มของโน้ต">` to assign/unassign `groupId` with `announceLive()`. — Verified by: `npm run typecheck` + `read_file`
5. [ ] `npm run typecheck; npm run test:core` pass with exit code `0`, strictly inside `src/features/node-canvas/`. — Verified by: command output

## 🧪 Upfront Check Command(s)
```powershell
npm run typecheck; npm run test:core
```

## 📌 Required Worker Output Format
1. Created/modified files list.
2. Exact command outputs observed (`typecheck` and `test:core`).
3. Evidence table mapping Acceptance Criteria (1–5) to exact `relative/path:line` citations verified via `read_file`.
