# Review Round 1: p3-canvas-flicker-fix

- **Verdict:** APPROVED
- **Allowed Paths:** `src/features/node-canvas/`

## Gate 1 & Live Browser Verification
- `npm run typecheck`: exit `0`
- `npm run test:core`: exit `0` (`11/11` tests passing)
- `npm run build`: exit `0` (`vite build` `1704 modules transformed`, CSS `102.78 kB`, JS `723.25 kB`, built in `3.61s`, outside Windows sandbox)
- Live browser test (`http://localhost:5173/`):
  - Scrolled 220px + full hover sequence (`note-pain-points` -> right handle -> edge pill -> `note-local-schema` -> topbar): `8/8` `.react-flow__node` visible, `8/8` `.react-flow__minimap-node` intact.
  - Click `note-pain-points` (`11` rapid samples across `0ms–837ms`) + empty pane click: `allVisible: true`, `minimap-node` stayed `8` across every sample, zero `"ResizeObserver loop completed with undelivered notifications."` console errors.

## Verified Deliverables & Citations

1. **Preserve `measured` & Memoize Callbacks/Constants (`src/features/node-canvas/NodeCanvasView.tsx`)**
   - Hoisted module-level `CONNECTION_LINE_STYLE` and `FIT_VIEW_OPTIONS` (`src/features/node-canvas/NodeCanvasView.tsx:66-67`).
   - Replaced blind `setNodes(mappedNodes)` with `measured`- and drag/resize-preserving merge inside `setNodes((prevNodes) => ...)` (`src/features/node-canvas/NodeCanvasView.tsx:312-340`).
   - Memoized `handleNodeMouseEnter`, `handleNodeMouseLeave`, `handlePaneClick`, and `miniMapNodeColor` (`src/features/node-canvas/NodeCanvasView.tsx:569-605`) and wired them cleanly to `<ReactFlow>` & `<MiniMap>` (`src/features/node-canvas/NodeCanvasView.tsx:1041-1060`).

2. **Floating Role Pill & Memoization (`src/features/node-canvas/NoteFlowNode.tsx`)**
   - Wrapped `NoteFlowNode` in `memo(...)` (`src/features/node-canvas/NoteFlowNode.tsx:33-36`) and rendered `.canvas-node-role-float` outside `<footer className="canvas-node-links">` (`src/features/node-canvas/NoteFlowNode.tsx:119-133`, `src/features/node-canvas/NoteFlowNode.tsx:225-246`) so card height never changes on hover/focus.

3. **Group & Edge Component Memoization (`GroupFlowNode.tsx`, `TypedRelationEdge.tsx`)**
   - Wrapped `GroupFlowNode` in `memo(...)` (`src/features/node-canvas/GroupFlowNode.tsx:17-20`).
   - Wrapped `TypedRelationEdge` in `memo(...)` (`src/features/node-canvas/TypedRelationEdge.tsx:46-57`).

4. **CSS Layout-Stable Positioning & Handle `scale` (`src/features/node-canvas/node-canvas.css`)**
   - Added `position: relative` on `.canvas-node` (`src/features/node-canvas/node-canvas.css:348-350`) and `.canvas-node-role-float` (`src/features/node-canvas/node-canvas.css:435-443`).
   - Positioned `.canvas-edge-route-pill` absolutely above `.canvas-edge-pill` (`src/features/node-canvas/node-canvas.css:848-868`).
   - Switched `.react-flow__handle.canvas-handle` from `transform: scale(...)` to CSS `scale` so React Flow's `translate(-50%, -50%)` centering stays untouched (`src/features/node-canvas/node-canvas.css:997-1025`).
