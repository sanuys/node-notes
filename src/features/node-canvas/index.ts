/**
 * Canvas View Module (`src/features/node-canvas`)
 *
 * Phase 1/2 UI contract:
 * - IdeaCanvasBoard: React Flow canvas synced with `workspaceStore` notes & edges
 * - NoteFlowNode: Custom node rendering Keep color theme, Start-Here badge, and source/target handles
 * - TypedRelationEdge: Styled edge distinguishing `depends_on` (solid/blocking),
 *   `relates_to` (dashed/non-blocking), and `evolves_into` (accented evolution arrow)
 * - AutoLayoutAction: Dagre-powered layout helper for Phase 2
 */
export const NODE_CANVAS_MODULE_ID = 'node-canvas' as const;
