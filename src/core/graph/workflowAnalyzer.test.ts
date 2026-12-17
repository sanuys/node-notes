import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeWorkflow } from './workflowAnalyzer.ts';
import type { NoteNode, NoteStatus } from '../../types/note.ts';
import type { EdgeRelation, NoteEdge } from '../../types/graph.ts';

function makeNote(
  id: string,
  overrides: Partial<NoteNode> = {},
): NoteNode {
  return {
    id,
    title: `Note ${id}`,
    body: '',
    checklist: [],
    color: 'default',
    labels: [],
    pinned: false,
    archived: false,
    trashed: false,
    status: 'todo' as NoteStatus,
    position: { x: 0, y: 0 },
    createdAt: '2026-12-15T00:00:00.000Z',
    updatedAt: '2026-12-15T00:00:00.000Z',
    ...overrides,
  };
}

function makeEdge(
  id: string,
  sourceId: string,
  targetId: string,
  relation: EdgeRelation = 'depends_on',
): NoteEdge {
  return { id, sourceId, targetId, relation };
}

function nullProto<T extends Record<string, unknown>>(entries: T): T {
  return Object.assign(Object.create(null), entries) as T;
}

describe('analyzeWorkflow', () => {
  it('computes stages, start-here, and critical path for a linear chain (A -> B -> C)', () => {
    const notes = [makeNote('A'), makeNote('B'), makeNote('C')];
    const edges = [
      makeEdge('e1', 'A', 'B', 'depends_on'),
      makeEdge('e2', 'B', 'C', 'depends_on'),
    ];

    const result = analyzeWorkflow(notes, edges);

    assert.equal(result.recommendedFirstId, 'A');
    assert.deepEqual(result.startHereIds, ['A']);
    assert.deepEqual(result.stages, [
      { stageIndex: 0, noteIds: ['A'] },
      { stageIndex: 1, noteIds: ['B'] },
      { stageIndex: 2, noteIds: ['C'] },
    ]);
    assert.deepEqual(result.criticalPathIds, ['A', 'B', 'C']);
    assert.deepEqual(
      result.blockedByMap,
      nullProto({
        A: [],
        B: ['A'],
        C: ['B'],
      }),
    );
    assert.deepEqual(result.cycleNodeIds, []);
    assert.deepEqual(result.isolatedIdeaIds, []);
  });

  it('ranks Start Here candidates by downstream unlock impact on branching DAG', () => {
    // A unlocks B, C, D (3 nodes); X unlocks 0 nodes
    const notes = [
      makeNote('X', { pinned: true, createdAt: '2026-12-14T00:00:00.000Z' }),
      makeNote('A'),
      makeNote('B'),
      makeNote('C'),
      makeNote('D'),
    ];
    const edges = [
      makeEdge('e1', 'A', 'B', 'depends_on'),
      makeEdge('e2', 'B', 'C', 'depends_on'),
      makeEdge('e3', 'B', 'D', 'depends_on'),
    ];

    const result = analyzeWorkflow(notes, edges);

    assert.equal(result.recommendedFirstId, 'A');
    assert.deepEqual(result.startHereIds, ['A', 'X']);
    assert.deepEqual(result.startCandidates, [
      { noteId: 'A', unlocksCount: 3, isPinned: false },
      { noteId: 'X', unlocksCount: 0, isPinned: true },
    ]);
    assert.deepEqual(result.isolatedIdeaIds, ['X']);
  });

  it('promotes downstream note to Start Here when prerequisite is done', () => {
    const notes = [
      makeNote('A', { status: 'done' }),
      makeNote('B', { status: 'todo' }),
      makeNote('C', { status: 'idea' }),
    ];
    const edges = [
      makeEdge('e1', 'A', 'B', 'depends_on'),
      makeEdge('e2', 'B', 'C', 'depends_on'),
    ];

    const result = analyzeWorkflow(notes, edges);

    assert.equal(result.recommendedFirstId, 'B');
    assert.deepEqual(result.startHereIds, ['B']);
    assert.deepEqual(
      result.blockedByMap,
      nullProto({
        B: [],
        C: ['B'],
      }),
    );
    assert.deepEqual(result.stages, [
      { stageIndex: 0, noteIds: ['B'] },
      { stageIndex: 1, noteIds: ['C'] },
    ]);
  });

  it('detects circular dependencies while still scheduling independent tasks', () => {
    const notes = [makeNote('A'), makeNote('B'), makeNote('C')];
    const edges = [
      makeEdge('e1', 'A', 'B', 'depends_on'),
      makeEdge('e2', 'B', 'A', 'depends_on'),
    ];

    const result = analyzeWorkflow(notes, edges);

    assert.equal(result.recommendedFirstId, 'C');
    assert.deepEqual(result.startHereIds, ['C']);
    assert.deepEqual(result.stages, [{ stageIndex: 0, noteIds: ['C'] }]);
    assert.deepEqual(result.cycleNodeIds, ['A', 'B']);
    assert.deepEqual(result.cycleEdgeIds, ['e1', 'e2']);
    assert.deepEqual(result.isolatedIdeaIds, ['C']);
  });

  it('does not block on relates_to/evolves_into edges and excludes archived/trashed notes', () => {
    const notes = [
      makeNote('A'),
      makeNote('B'),
      makeNote('C', { archived: true }),
      makeNote('D', { trashed: true }),
    ];
    const edges = [
      makeEdge('e1', 'A', 'B', 'relates_to'),
      makeEdge('e2', 'C', 'B', 'depends_on'),
      makeEdge('e3', 'D', 'A', 'depends_on'),
    ];

    const result = analyzeWorkflow(notes, edges);

    assert.deepEqual(result.startHereIds, ['A', 'B']);
    assert.deepEqual(result.blockedByMap, nullProto({ A: [], B: [] }));
    assert.deepEqual(result.isolatedIdeaIds, []);
  });

  it('uses null-prototype blockedByMap to resist Object.prototype key collisions', () => {
    const notes = [makeNote('constructor'), makeNote('target-node')];
    const edges = [makeEdge('e1', 'constructor', 'target-node', 'depends_on')];

    const result = analyzeWorkflow(notes, edges);

    assert.equal(Object.getPrototypeOf(result.blockedByMap), null);
    assert.deepEqual(result.blockedByMap['constructor'], []);
    assert.deepEqual(result.blockedByMap['target-node'], ['constructor']);
  });
});
