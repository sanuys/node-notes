# Review Round 1: p3-canvas-edge-clarity

- **Verdict:** APPROVED
- **Worker:** `Canvas Edge Clarity Worker` (`flash`)
- **Allowed Paths:** `src/features/node-canvas/`, `src/store/useWorkspaceStore.ts`

## Gate 1 Verification
- `npm run typecheck`: exit `0`
- `npm run test:core`: exit `0` (`11/11` tests passing)
- `npm run build`: exit `0` (`vite build` `1704 modules transformed`, `3.81s`, outside Windows sandbox)

## Verified Deliverables & Citations

1. **Dagre & Group Bounds Spacing (`src/features/node-canvas/layoutCanvas.ts`)**
   - Updated node bounds to `DEFAULT_NODE_WIDTH = 288` and `DEFAULT_NODE_HEIGHT = 270` (`src/features/node-canvas/layoutCanvas.ts:18-19`), applied in `computeGroupBounds` (`src/features/node-canvas/layoutCanvas.ts:46-47`).
   - Updated `layoutCanvas` Dagre spacing to `ranker: 'network-simplex'`, `nodesep: direction === 'LR' ? 88 : 96`, `ranksep: direction === 'LR' ? 160 : 128`, `marginx: 40`, `marginy: 40` (`src/features/node-canvas/layoutCanvas.ts:83-90`).

2. **Seed Snapshot World Coordinates (`src/store/useWorkspaceStore.ts`)**
   - Updated `grp-discovery` (`780x360`, `{ x: 40, y: 40 }`, `src/store/useWorkspaceStore.ts:80-86`) and `grp-delivery` (`1180x360`, `{ x: 40, y: 440 }`, `src/store/useWorkspaceStore.ts:88-94`) plus spaced note coordinates (`src/store/useWorkspaceStore.ts:114`, `src/store/useWorkspaceStore.ts:134`, `src/store/useWorkspaceStore.ts:151`, `src/store/useWorkspaceStore.ts:168`, `src/store/useWorkspaceStore.ts:185`, `src/store/useWorkspaceStore.ts:202`) without modifying store actions or schemas.

3. **Edge Origin Dot, Thicker Strokes & Source → Target Route Pill (`src/features/node-canvas/TypedRelationEdge.tsx`)**
   - Added stroke scaling (`isHighlighted ? 3.5 : 2.6`, `src/features/node-canvas/TypedRelationEdge.tsx:90`), `.canvas-edge-path` / `is-highlighted` / `is-dimmed` classes (`src/features/node-canvas/TypedRelationEdge.tsx:108-114`), SVG origin `<circle>` (`src/features/node-canvas/TypedRelationEdge.tsx:149-156`), and compact `{sourceTitle} → {targetTitle}` route pill (`src/features/node-canvas/TypedRelationEdge.tsx:169-180`).

4. **Distinct IN/OUT Handles & Connection Role Badges (`src/features/node-canvas/NoteFlowNode.tsx`)**
   - Added role badges (`📤 ต้นทางที่ส่งมา`, `📥 ปลายทางที่รับต่อ`, `🔗 กำลังลากออก`) and `← {incomingCount}` / `{outgoingCount} →` footer counters (`src/features/node-canvas/NoteFlowNode.tsx:210-246`), with descriptive `canvas-handle-source` right handle (`src/features/node-canvas/NoteFlowNode.tsx:248-254`).

5. **Interactive Tracing, Drag Banner, Legend & Selection Chips (`src/features/node-canvas/NodeCanvasView.tsx`)**
   - Computed `flowEdges` with `isHighlighted`, `isDimmed`, `zIndex: isHighlighted ? 1000 : 10`, and `MarkerType.ArrowClosed` (`18x18`, `src/features/node-canvas/NodeCanvasView.tsx:313-382`).
   - Added toolbar handle/edge legend (`src/features/node-canvas/NodeCanvasView.tsx:749-773`), live connection-drag status banner (`src/features/node-canvas/NodeCanvasView.tsx:776-784`), clickable **รับจาก (In)** / **เชื่อมต่อไป (Out)** chips (`src/features/node-canvas/NodeCanvasView.tsx:906-962`), and `<ReactFlow>` smooth-step connection line & hover/edge handlers (`src/features/node-canvas/NodeCanvasView.tsx:967-996`).

6. **Layered CSS & Unlayered Vendor Handle/Edge Overrides (`src/features/node-canvas/node-canvas.css`)**
   - Preserved `@media (prefers-reduced-motion: reduce)` (`src/features/node-canvas/node-canvas.css:944-964`) inside `@layer components`, and placed unlayered vendor overrides for `.react-flow__handle.canvas-handle` (`0.875rem` IN/OUT color coding + drag pulse) and `.react-flow__edge` z-index outside `@layer` at `src/features/node-canvas/node-canvas.css:970-1028`.
