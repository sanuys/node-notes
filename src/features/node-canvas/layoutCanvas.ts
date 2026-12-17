import dagre from '@dagrejs/dagre';
import type { NoteEdge } from '../../types/graph.ts';
import type { NoteNode, NotePosition } from '../../types/note.ts';

export type CanvasLayoutDirection = 'LR' | 'TB';

export interface LayoutResultItem {
  noteId: string;
  position: NotePosition;
}

export interface GroupBounds {
  position: NotePosition;
  width: number;
  height: number;
}

const DEFAULT_NODE_WIDTH = 288;
const DEFAULT_NODE_HEIGHT = 270;

const GROUP_PADDING_X = 36;
const GROUP_PADDING_TOP = 58;
const GROUP_PADDING_BOTTOM = 36;
const GROUP_MIN_WIDTH = 300;
const GROUP_MIN_HEIGHT = 200;

/**
 * Computes a padded bounding box in world coordinates around a group's member notes.
 * Returns `null` when `memberNotes` is empty.
 */
export function computeGroupBounds(
  memberNotes: readonly NoteNode[],
): GroupBounds | null {
  if (memberNotes.length === 0) {
    return null;
  }

  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const note of memberNotes) {
    minX = Math.min(minX, note.position.x);
    minY = Math.min(minY, note.position.y);
    maxX = Math.max(maxX, note.position.x + DEFAULT_NODE_WIDTH);
    maxY = Math.max(maxY, note.position.y + DEFAULT_NODE_HEIGHT);
  }

  const rawWidth = maxX - minX + GROUP_PADDING_X * 2;
  const rawHeight = maxY - minY + GROUP_PADDING_TOP + GROUP_PADDING_BOTTOM;

  return {
    position: {
      x: Math.round(minX - GROUP_PADDING_X),
      y: Math.round(minY - GROUP_PADDING_TOP),
    },
    width: Math.max(GROUP_MIN_WIDTH, Math.round(rawWidth)),
    height: Math.max(GROUP_MIN_HEIGHT, Math.round(rawHeight)),
  };
}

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
    ranker: 'network-simplex',
    nodesep: direction === 'LR' ? 88 : 96,
    ranksep: direction === 'LR' ? 160 : 128,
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
