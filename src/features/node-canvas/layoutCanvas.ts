import dagre from '@dagrejs/dagre';
import type { NoteEdge } from '../../types/graph.ts';
import type { NoteNode, NotePosition } from '../../types/note.ts';

export type CanvasLayoutDirection = 'LR' | 'TB';

export interface LayoutResultItem {
  noteId: string;
  position: NotePosition;
}

const DEFAULT_NODE_WIDTH = 272;
const DEFAULT_NODE_HEIGHT = 176;

/**
 * Computes deterministic Dagre positions ('LR' or 'TB') for active notes.
 * Prioritizes `depends_on` edges first, then remaining edges (`relates_to`, `evolves_into`).
 */
export function layoutCanvas(
  notes: readonly NoteNode[],
  edges: readonly NoteEdge[],
  direction: CanvasLayoutDirection = 'LR',
): LayoutResultItem[] {
  const activeNotes = notes.filter((note) => !note.archived && !note.trashed);
  if (activeNotes.length === 0) {
    return [];
  }

  const graph = new dagre.graphlib.Graph({
    multigraph: false,
    compound: false,
  });

  graph.setDefaultEdgeLabel(() => ({}));
  graph.setGraph({
    rankdir: direction,
    nodesep: direction === 'LR' ? 48 : 56,
    ranksep: direction === 'LR' ? 96 : 84,
    marginx: 40,
    marginy: 40,
  });

  const activeIds = new Set<string>();
  for (const note of activeNotes) {
    activeIds.add(note.id);
    graph.setNode(note.id, {
      width: DEFAULT_NODE_WIDTH,
      height: DEFAULT_NODE_HEIGHT,
    });
  }

  const validEdges = edges.filter(
    (edge) =>
      edge.sourceId !== edge.targetId &&
      activeIds.has(edge.sourceId) &&
      activeIds.has(edge.targetId),
  );

  const dependsOnEdges = validEdges.filter(
    (edge) => edge.relation === 'depends_on',
  );
  const secondaryEdges = validEdges.filter(
    (edge) => edge.relation !== 'depends_on',
  );

  const seenPairs = new Set<string>();

  for (const edge of dependsOnEdges) {
    const pairKey = `${edge.sourceId}->${edge.targetId}`;
    if (seenPairs.has(pairKey)) continue;
    seenPairs.add(pairKey);
    graph.setEdge(edge.sourceId, edge.targetId, { weight: 2, minlen: 1 });
  }

  for (const edge of secondaryEdges) {
    const pairKey = `${edge.sourceId}->${edge.targetId}`;
    if (seenPairs.has(pairKey)) continue;
    seenPairs.add(pairKey);
    graph.setEdge(edge.sourceId, edge.targetId, { weight: 1, minlen: 1 });
  }

  dagre.layout(graph);

  return activeNotes.map((note) => {
    const layoutNode = graph.node(note.id);
    return {
      noteId: note.id,
      position: {
        x: Math.round(layoutNode.x - DEFAULT_NODE_WIDTH / 2),
        y: Math.round(layoutNode.y - DEFAULT_NODE_HEIGHT / 2),
      },
    };
  });
}
