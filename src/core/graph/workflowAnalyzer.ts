import type { NoteNode } from '../../types/note.ts';
import type {
  NoteEdge,
  StartCandidate,
  WorkflowAnalysis,
  WorkflowStage,
} from '../../types/graph.ts';

function compareNodesDeterministically(a: NoteNode, b: NoteNode): number {
  if (a.pinned !== b.pinned) {
    return a.pinned ? -1 : 1;
  }
  const timeCmp = a.createdAt.localeCompare(b.createdAt);
  if (timeCmp !== 0) {
    return timeCmp;
  }
  return a.id.localeCompare(b.id);
}

function countReachableDownstream(
  startId: string,
  adjacency: Map<string, Set<string>>,
): number {
  const visited = new Set<string>([startId]);
  const queue: string[] = [startId];
  let head = 0;

  while (head < queue.length) {
    const current = queue[head++];
    const neighbors = adjacency.get(current);
    if (!neighbors) continue;
    for (const nextId of neighbors) {
      if (!visited.has(nextId)) {
        visited.add(nextId);
        queue.push(nextId);
      }
    }
  }

  return visited.size - 1;
}

function computeCriticalPath(
  topoOrder: string[],
  incompleteNoteMap: Map<string, NoteNode>,
  prereqMap: Map<string, Set<string>>,
): string[] {
  if (topoOrder.length === 0) return [];

  const bestWeight = new Map<string, number>();
  const bestCount = new Map<string, number>();
  const prevNode = new Map<string, string | null>();

  let endNodeId = topoOrder[0];
  let maxWeight = -1;
  let maxCount = -1;

  for (const nodeId of topoOrder) {
    const note = incompleteNoteMap.get(nodeId)!;
    const ownWeight =
      typeof note.effortMinutes === 'number' && note.effortMinutes > 0
        ? note.effortMinutes
        : 1;

    let bestPrevWeight = 0;
    let bestPrevCount = 0;
    let bestPrevId: string | null = null;

    const prereqs = prereqMap.get(nodeId);
    if (prereqs) {
      for (const prereqId of prereqs) {
        const w = bestWeight.get(prereqId);
        const c = bestCount.get(prereqId);
        if (w === undefined || c === undefined) continue;
        if (w > bestPrevWeight || (w === bestPrevWeight && c > bestPrevCount)) {
          bestPrevWeight = w;
          bestPrevCount = c;
          bestPrevId = prereqId;
        }
      }
    }

    const totalWeight = bestPrevWeight + ownWeight;
    const totalCount = bestPrevCount + 1;
    bestWeight.set(nodeId, totalWeight);
    bestCount.set(nodeId, totalCount);
    prevNode.set(nodeId, bestPrevId);

    if (
      totalWeight > maxWeight ||
      (totalWeight === maxWeight && totalCount > maxCount)
    ) {
      maxWeight = totalWeight;
      maxCount = totalCount;
      endNodeId = nodeId;
    }
  }

  const path: string[] = [];
  let cursor: string | null = endNodeId;
  while (cursor !== null) {
    path.push(cursor);
    cursor = prevNode.get(cursor) ?? null;
  }
  path.reverse();
  return path;
}

/**
 * Analyzes notes and edges to compute execution stages, start-here recommendations,
 * downstream unlock impact, critical path, cycle warnings, and isolated ideas.
 */
export function analyzeWorkflow(
  notes: readonly NoteNode[],
  edges: readonly NoteEdge[],
): WorkflowAnalysis {
  const activeNotes = notes.filter((n) => !n.archived && !n.trashed);
  const activeNoteMap = new Map<string, NoteNode>(
    activeNotes.map((n) => [n.id, n]),
  );

  // Track active notes with at least one edge of any relation type
  const connectedIds = new Set<string>();
  for (const edge of edges) {
    if (activeNoteMap.has(edge.sourceId) && activeNoteMap.has(edge.targetId)) {
      connectedIds.add(edge.sourceId);
      connectedIds.add(edge.targetId);
    }
  }

  const isolatedIdeaIds = activeNotes
    .filter((n) => !connectedIds.has(n.id))
    .sort(compareNodesDeterministically)
    .map((n) => n.id);

  // Build incomplete subgraph using depends_on edges only
  const incompleteNotes = activeNotes.filter((n) => n.status !== 'done');
  const incompleteNoteMap = new Map<string, NoteNode>(
    incompleteNotes.map((n) => [n.id, n]),
  );

  const prereqMap = new Map<string, Set<string>>();
  const downstreamMap = new Map<string, Set<string>>();
  for (const note of incompleteNotes) {
    prereqMap.set(note.id, new Set());
    downstreamMap.set(note.id, new Set());
  }

  const activeDependsEdges: NoteEdge[] = [];
  for (const edge of edges) {
    if (edge.relation !== 'depends_on') continue;
    if (
      !incompleteNoteMap.has(edge.sourceId) ||
      !incompleteNoteMap.has(edge.targetId)
    ) {
      continue;
    }
    activeDependsEdges.push(edge);
    prereqMap.get(edge.targetId)!.add(edge.sourceId);
    downstreamMap.get(edge.sourceId)!.add(edge.targetId);
  }

  const blockedByMap = Object.create(null) as Record<string, string[]>;
  const inDegree = new Map<string, number>();

  for (const note of incompleteNotes) {
    const prereqs = Array.from(prereqMap.get(note.id)!);
    prereqs.sort();
    blockedByMap[note.id] = prereqs;
    inDegree.set(note.id, prereqs.length);
  }

  // Kahn's topological sort grouped into execution waves (stages)
  const stages: WorkflowStage[] = [];
  const visited = new Set<string>();
  const topoOrder: string[] = [];

  let currentWave = incompleteNotes
    .filter((n) => (inDegree.get(n.id) ?? 0) === 0)
    .sort(compareNodesDeterministically)
    .map((n) => n.id);

  let stageIndex = 0;
  while (currentWave.length > 0) {
    stages.push({ stageIndex, noteIds: currentWave });
    const nextWaveSet = new Set<string>();

    for (const nodeId of currentWave) {
      visited.add(nodeId);
      topoOrder.push(nodeId);

      const children = downstreamMap.get(nodeId);
      if (!children) continue;
      for (const childId of children) {
        const updatedDegree = (inDegree.get(childId) ?? 0) - 1;
        inDegree.set(childId, updatedDegree);
        if (updatedDegree === 0) {
          nextWaveSet.add(childId);
        }
      }
    }

    currentWave = Array.from(nextWaveSet).sort((a, b) =>
      compareNodesDeterministically(
        incompleteNoteMap.get(a)!,
        incompleteNoteMap.get(b)!,
      ),
    );
    stageIndex += 1;
  }

  // Any remaining incomplete nodes are part of or blocked by dependency cycles
  const cycleNodeSet = new Set<string>();
  for (const note of incompleteNotes) {
    if (!visited.has(note.id)) {
      cycleNodeSet.add(note.id);
    }
  }

  const cycleNodeIds = Array.from(cycleNodeSet).sort((a, b) =>
    compareNodesDeterministically(
      incompleteNoteMap.get(a)!,
      incompleteNoteMap.get(b)!,
    ),
  );

  const cycleEdgeIds = activeDependsEdges
    .filter((e) => cycleNodeSet.has(e.sourceId) && cycleNodeSet.has(e.targetId))
    .map((e) => e.id);

  // Rank Start Here candidates by downstream unlock impact
  const rawStartIds = stages[0]?.noteIds ?? [];
  const startCandidates: StartCandidate[] = rawStartIds
    .map((noteId) => ({
      noteId,
      unlocksCount: countReachableDownstream(noteId, downstreamMap),
      isPinned: incompleteNoteMap.get(noteId)!.pinned,
    }))
    .sort((a, b) => {
      if (b.unlocksCount !== a.unlocksCount) {
        return b.unlocksCount - a.unlocksCount;
      }
      if (a.isPinned !== b.isPinned) {
        return a.isPinned ? -1 : 1;
      }
      return compareNodesDeterministically(
        incompleteNoteMap.get(a.noteId)!,
        incompleteNoteMap.get(b.noteId)!,
      );
    });

  const startHereIds = startCandidates.map((c) => c.noteId);
  const recommendedFirstId = startHereIds[0] ?? null;

  const criticalPathIds = computeCriticalPath(
    topoOrder,
    incompleteNoteMap,
    prereqMap,
  );

  return {
    startHereIds,
    startCandidates,
    recommendedFirstId,
    stages,
    criticalPathIds,
    blockedByMap,
    cycleNodeIds,
    cycleEdgeIds,
    isolatedIdeaIds,
  };
}
