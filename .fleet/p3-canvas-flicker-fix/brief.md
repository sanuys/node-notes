# Brief: p3-canvas-flicker-fix — Preserve React Flow Node Measurements & Stabilize Canvas

## Root Cause
1. `NodeCanvasView.tsx` calls `setNodes(mappedNodes)` whenever hover/selection/connection state changes. `mappedNodes` omits React Flow v12's internal `measured` dimensions, causing `@xyflow/system`'s `adoptUserNodes` & `parseHandles` to mark all nodes as unmeasured (`visibility: hidden`, minimap nodes drop `8 -> 0`, edges disappear) and trigger a continuous `"ResizeObserver loop completed with undelivered notifications"` flicker loop.
2. `NoteFlowNode.tsx` mounts `📤 ต้นทางที่ส่งมา` / `📥 ปลายทางที่รับต่อ` inline inside `<footer className="canvas-node-links">`, shifting card height on hover.
3. `.canvas-edge-route-pill` sits in normal flex flow inside the centered pill container, shifting the relation pill on hover.
4. `.react-flow__handle.canvas-handle:hover` uses `transform: scale(...)`, overwriting React Flow's centering `transform: translate(-50%, -50%)`.
5. Inline `<ReactFlow>` props (`connectionLineStyle`, `fitViewOptions`, `onNodeMouseEnter`, `onNodeMouseLeave`, `onPaneClick`, `MiniMap nodeColor`) and unmemoized node/edge components trigger unnecessary work.

## Tier & Allowed Paths
- **Tier:** Direct Supervisor / Scoped Fix (`src/features/node-canvas/` ONLY)
- **Allowed Paths:**
  - `src/features/node-canvas/NodeCanvasView.tsx`
  - `src/features/node-canvas/NoteFlowNode.tsx`
  - `src/features/node-canvas/GroupFlowNode.tsx`
  - `src/features/node-canvas/TypedRelationEdge.tsx`
  - `src/features/node-canvas/node-canvas.css`
- **Forbidden Paths:** Everything outside `src/features/node-canvas/` and `.fleet/`.

## Deliverables
1. **`src/features/node-canvas/NodeCanvasView.tsx`**:
   - Merge `mappedNodes` with `prevNodes` in `setNodes((prevNodes) => ...)` to preserve `prev.measured` and active `dragging`/`resizing` positions/sizes.
   - Hoist `CONNECTION_LINE_STYLE` and `FIT_VIEW_OPTIONS` constants to module level.
   - Memoize `handleNodeMouseEnter`, `handleNodeMouseLeave`, `handlePaneClick`, and `miniMapNodeColor` with `useCallback`.
2. **`src/features/node-canvas/NoteFlowNode.tsx`**:
   - Wrap `NoteFlowNode` with `memo`.
   - Render the `connectionRole` badge using absolute `.canvas-node-role-float` instead of inside `<footer className="canvas-node-links">` so card height never changes on hover/select.
   - Keep `hasConnectionMeta = incomingCount > 0 || outgoingCount > 0`.
3. **`src/features/node-canvas/GroupFlowNode.tsx`**:
   - Wrap `GroupFlowNode` with `memo`.
4. **`src/features/node-canvas/TypedRelationEdge.tsx`**:
   - Wrap `TypedRelationEdge` with `memo`.
5. **`src/features/node-canvas/node-canvas.css`**:
   - Add `position: relative` on `.canvas-node` and `.canvas-node-role-float` inside `@layer components`.
   - Position `.canvas-edge-route-pill` absolutely above `.canvas-edge-pill` (`inset-block-end: calc(100% + 0.3rem)`).
   - Switch `.react-flow__handle.canvas-handle` hover/candidate scaling from `transform: scale(...)` to CSS `scale: ...` and transition `scale` instead of `transform`.
