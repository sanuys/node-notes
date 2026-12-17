# Brief: p3-canvas-edge-clarity — Clear Edge Routing, Distinct Handles & Explicit Source -> Target Tracing

## Objective
Fix overlapping canvas cards, undersized React Flow handles, and hidden/ambiguous edge paths in **Node Canvas** so users immediately see:
1. Where each wire originates (**Source / OUT**, right handle) and terminates (**Target / IN**, left handle).
2. Clean, non-overlapping spacing in both default seeded boards and Dagre auto-layout (`LR` / `TB`) so edges and route pills are never buried under cards.
3. Explicit **Source → Target ("มาจาก node ไหน → เชื่อมกับ node ไหน")** tracing via origin dots, directional arrowheads, hovered/selected route pills, node `connectionRole` chips, live drag guidance, clickable **รับจาก (In)** / **เชื่อมต่อไป (Out)** chips in the selected-note bar, and a toolbar handle/edge legend.

## Tier & Allowed Paths
- **Tier:** Tier 2 (`flash`) — scoped feature UI + seed layout refactor
- **Allowed Paths:**
  - `src/features/node-canvas/`
  - `src/store/useWorkspaceStore.ts` (ONLY `createSeedSnapshot()` initial coordinates & group frame bounds — do NOT alter store actions/schema/other functions)
- **Forbidden Paths:** Do not touch `src/features/keep-view/`, `src/features/workflow-view/`, `src/features/note-editor/`, `src/features/idea-linker/`, `src/lib/`, `src/styles/`, or any config files.

## Deliverables

### 1. `src/features/node-canvas/layoutCanvas.ts`
- Increase node size estimate & Dagre separation so tall (~260px) cards never stack on top of edges or labels:
  - `DEFAULT_NODE_WIDTH = 288`
  - `DEFAULT_NODE_HEIGHT = 270`
  - Dagre `nodesep`: `direction === 'LR' ? 88 : 96`
  - Dagre `ranksep`: `direction === 'LR' ? 160 : 128`
  - `ranker: 'network-simplex'` (or equivalent tidy default in dagre) if helpful, keeping clean margins (`marginx: 40, marginy: 40`).
- Keep `computeGroupBounds` working in world coordinates so group frames expand cleanly around the wider layout without overlapping neighbor groups.

### 2. `src/store/useWorkspaceStore.ts` (`createSeedSnapshot()` only)
- Re-space the initial seeded nodes and cluster frames in `createSeedSnapshot()` so no cards overlap on initial render and every seeded edge travels cleanly in open whitespace between cards:
  - Suggested non-overlapping LR world coordinates (each card is ~272px wide and ~250-270px tall):
    - `grp-discovery`: `{ x: 40, y: 40 }`, `width: 780`, `height: 360`
      - `note-pain-points`: `{ x: 72, y: 100 }`
      - `note-local-schema`: `{ x: 472, y: 100 }`
    - `grp-delivery`: `{ x: 40, y: 440 }`, `width: 1180`, `height: 360`
      - `note-keep-grid`: `{ x: 72, y: 500 }`
      - `note-node-canvas`: `{ x: 472, y: 500 }`
      - `note-workflow-launch`: `{ x: 872, y: 500 }`
    - Ungrouped `note-voice-backlog`: `{ x: 880, y: 100 }`
- Do NOT change IDs, titles, colors, edges, labels, or any other function in `useWorkspaceStore.ts`.

### 3. `src/features/node-canvas/TypedRelationEdge.tsx`
- Extend `TypedEdgeData` (keep backward-compatible optional fields) to include:
  - `sourceTitle?: string`
  - `targetTitle?: string`
  - `isHighlighted?: boolean` (connected to hovered or selected node)
  - `isDimmed?: boolean` (another node/edge is actively focused and this edge is unrelated)
  - `isSelectedEdge?: boolean`
- Render enhancements:
  - Use `getSmoothStepPath` with generous offset/borderRadius (`borderRadius: 16, offset: 28`).
  - Render an SVG origin dot `<circle cx={sourceX} cy={sourceY} r={isHighlighted || selected ? 5 : 4} ... />` in `<g>` alongside `<BaseEdge>` so the exact start point is unmistakable.
  - Thicker strokes: `2.6px` normal, `3.5px` when `isHighlighted` or `selected`.
  - Apply edge visual state classes (e.g., `canvas-edge-path`, `is-highlighted`, `is-dimmed`) respecting `prefers-reduced-motion` for animated dash flow when active/highlighted.
  - Inside `<EdgeLabelRenderer>`:
    - Always show the compact relation pill (`relation`, label, critical badge, delete button).
    - When `isHighlighted`, `selected`, or hovered (local `isHovered` state), show a compact route line above or beside the pill: `{sourceTitle} → {targetTitle}` (truncated cleanly with `max-inline-size` / ellipsis so it stays legible and concise).

### 4. `src/features/node-canvas/NoteFlowNode.tsx`
- Extend `NoteFlowNodeData` cleanly with optional connection tracing props:
  - `incomingCount?: number`
  - `outgoingCount?: number`
  - `connectionRole?: 'selected' | 'source-of-selected' | 'target-of-selected' | 'connecting-origin' | 'dimmed' | 'neutral'`
  - `isConnectTargetCandidate?: boolean`
- Render Handle clarity:
  - Left target handle (`type="target"`, `Position.Left`): class `canvas-handle canvas-handle-target` with descriptive `title="จุดรับเส้นเชื่อมเข้า (IN — ปลายทาง)"` and subtle aria-label.
  - Right source handle (`type="source"`, `Position.Right`): class `canvas-handle canvas-handle-source` with descriptive `title="จุดลากเส้นเชื่อมออก (OUT — ต้นทาง)"` and subtle aria-label.
- Render node visual role & link counts:
  - Apply root classes on `<article className="canvas-node ...">` reflecting `connectionRole` (e.g. `is-role-selected`, `is-role-source`, `is-role-target`, `is-role-origin`, `is-role-dimmed`) and `is-connect-candidate`.
  - Inside the node footer/header badge strip, show compact connection counts/role badges when relevant:
    - E.g. if `connectionRole === 'source-of-selected'` show badge `📤 ต้นทางที่ส่งมา`; if `'target-of-selected'` show `📥 ปลายทางที่รับต่อ`; if `'connecting-origin'` show `🔗 กำลังลากออก`.
    - Compact link summary chip like `← {incomingCount}` / `{outgoingCount} →` when > 0.

### 5. `src/features/node-canvas/NodeCanvasView.tsx`
- Track:
  - `hoveredNodeId: string | null`
  - `selectedEdgeId: string | null`
  - `connectingFromNodeId: string | null` (set in `onConnectStart` using `params.nodeId`, cleared in `onConnectEnd` and `onConnect`)
  - Helper to focus/pan canvas to any linked note (`focusNote(noteId)` using `setSelectedNoteId(noteId)` + `reactFlow.setCenter(...)` smoothly when `prefers-reduced-motion` permits, plus `announceLive(...)`).
- Update `flowEdges` memo:
  - Pass `sourceTitle`, `targetTitle`, `isHighlighted` (matches `activeFocusNodeId` where `activeFocusNodeId = hoveredNodeId ?? selectedNoteId`), `isDimmed` (when `activeFocusNodeId` is set and edge touches neither end), `isSelectedEdge`.
  - Set `zIndex: isHighlighted || edge.id === selectedEdgeId ? 1000 : 10`.
  - Configure `markerEnd: { type: MarkerType.ArrowClosed, width: 18, height: 18, color: ... }` with strong contrast color based on relation/highlight state.
- Update `mappedNodes` memo:
  - Compute `incomingCount` and `outgoingCount` per note from `visibleEdges`.
  - Compute `connectionRole` relative to `activeFocusNodeId` or `connectingFromNodeId`, and mark other nodes as `isConnectTargetCandidate` during active connection drag.
- Configure `<ReactFlow>`:
  - `connectionLineType={ConnectionLineType.SmoothStep}`
  - `connectionLineStyle={{ strokeWidth: 3, stroke: '#5b8cff' }}`
  - `onConnectStart={(_, params) => ...}` and `onConnectEnd={() => ...}`
  - `onEdgeClick={(_, edge) => ...}` and clear `selectedEdgeId` on `onPaneClick`.
  - `onNodeMouseEnter` / `onNodeMouseLeave` to drive `hoveredNodeId` without stealing selection.
- Toolbar & Status UI:
  - Add a compact legend chip/row in the toolbar explaining: `● ซ้าย = รับเข้า (IN)` and `◆/● ขวา = ลากออก (OUT)` + `●───▶ ทิศทางเส้นเชื่อม`.
  - During `connectingFromNodeId !== null`, display a clear live status strip above/inside canvas: `กำลังลากเส้นจาก: "<Title>" — ปล่อยที่จุดรับ (ซ้าย) ของโหนดปลายทาง` and call `announceLive(...)` on start/complete.
  - In the selected-note bottom/top action bar (`selectedNote`), add clickable **รับจาก (In)** and **เชื่อมต่อไป (Out)** connection chips showing each connected neighbor note's title + relation pill so clicking a chip jumps focus directly to that linked node (plus an accessible shortcut/hint for deleting or editing).
- **Platform/Web Rules Check:**
  - Strictly NO `role="dialog"`, `aria-modal`, `role="menu"`, or `aria-haspopup`.
  - Use `type="button"` on all non-submit buttons.
  - Never set `parentId` on React Flow note nodes (keep world coordinates consistent).

### 6. `src/features/node-canvas/node-canvas.css`
- Keep all app-owned classes inside `@layer components`, using CSS logical properties (`inline-size`, `block-size`, `margin-inline`, `padding-block`, etc.) where refactoring/adding rules.
- At the **very bottom of `node-canvas.css` OUTSIDE `@layer`** (clearly commented as vendor override for unlayered `@xyflow/react/dist/style.css`):
  - Override `.react-flow__handle.canvas-handle`: larger hit/visual size (`14px` / `0.875rem`), high-contrast border, smooth hover scale (`scale(1.25)`), distinct visual coding for `.canvas-handle-target` (left/IN, cool cyan/sky ring) vs `.canvas-handle-source` (right/OUT, warm amber/accent fill), and pulsing/highlighted state when `.is-connect-candidate` is active on a target handle during drag.
  - Override `.react-flow__edge` / `.react-flow__edge.selected` z-index and pointer events so hovered/selected edges and labels always float cleanly on top.
  - Style SVG origin dot (`.canvas-edge-origin-dot`), `.canvas-edge-path.is-highlighted` animated dashed stroke (`@keyframes` disabled under `@media (prefers-reduced-motion: reduce)`), `.canvas-edge-route-pill` (`{sourceTitle} → {targetTitle}`), node connection role rings (`.canvas-node.is-role-selected`, `.is-role-source`, `.is-role-target`, `.is-role-dimmed`), connection-drag banner, toolbar handle legend, and clickable In/Out chips in the selected-note bar.

## Verification Gate (Required before claiming DONE)
1. Run `npm run typecheck` -> must exit `0`
2. Run `npm run test:core` -> must pass all 11 tests
3. Report exact `relative/path:line` citations for every deliverable touched.
4. Keep edits strictly within `src/features/node-canvas/` and `src/store/useWorkspaceStore.ts` (`createSeedSnapshot()` only).
