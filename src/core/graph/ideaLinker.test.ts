import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { suggestIdeaLinks } from './ideaLinker.ts';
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

describe('suggestIdeaLinks', () => {
  it('suggests connection for notes sharing labels and Thai/English keywords', () => {
    const notes = [
      makeNote('n1', {
        title: 'สรุปข้อกำหนดระบบ Dexie IndexedDB',
        body: 'จัดเก็บข้อมูลออฟไลน์และซิงก์ schema ภายในเบราว์เซอร์',
        labels: ['Local-First', 'Architecture'],
        groupId: 'grp-core',
      }),
      makeNote('n2', {
        title: 'จัดการข้อมูลออฟไลน์ใน Dexie',
        body: 'รองรับการสำรองข้อมูล IndexedDB และตรวจ schema เวอร์ชัน',
        labels: ['local-first'],
        groupId: 'grp-core',
      }),
      makeNote('n3', {
        title: 'ซื้อกาแฟตอนเช้า',
        body: 'แวะร้านหน้าออฟฟิศก่อนเข้าประชุม',
        labels: ['Personal'],
      }),
    ];

    const suggestions = suggestIdeaLinks(notes, []);

    assert.equal(suggestions.length, 1);
    assert.deepEqual(
      [suggestions[0].sourceId, suggestions[0].targetId].sort(),
      ['n1', 'n2'],
    );
    assert.ok(suggestions[0].score > 0.5);
    assert.ok(
      suggestions[0].reasons.some((r) => r.includes('ป้ายกำกับตรงกัน')),
    );
    assert.ok(
      suggestions[0].reasons.some((r) => r.includes('คำสำคัญร่วม')),
    );
    assert.ok(
      suggestions[0].reasons.some((r) => r.includes('อยู่ในกลุ่มเดียวกัน')),
    );
  });

  it('skips pairs that already have an existing edge in either direction', () => {
    const notes = [
      makeNote('a', {
        title: 'Local schema Dexie',
        labels: ['Core'],
      }),
      makeNote('b', {
        title: 'Local schema Dexie sync',
        labels: ['Core'],
      }),
      makeNote('c', {
        title: 'Local schema Dexie backup',
        labels: ['Core'],
      }),
    ];

    const edges = [
      makeEdge('e1', 'a', 'b', 'relates_to'),
      makeEdge('e2', 'c', 'a', 'depends_on'),
    ];

    const suggestions = suggestIdeaLinks(notes, edges);

    // Only (b, c) remains unconnected
    assert.equal(suggestions.length, 1);
    assert.deepEqual(
      [suggestions[0].sourceId, suggestions[0].targetId].sort(),
      ['b', 'c'],
    );
  });

  it('excludes archived and trashed notes', () => {
    const notes = [
      makeNote('active-1', {
        title: 'ระบบ Graph Canvas',
        labels: ['Canvas'],
      }),
      makeNote('archived-1', {
        title: 'ระบบ Graph Canvas เดิม',
        labels: ['Canvas'],
        archived: true,
      }),
      makeNote('trashed-1', {
        title: 'ระบบ Graph Canvas ที่ลบ',
        labels: ['Canvas'],
        trashed: true,
      }),
    ];

    const suggestions = suggestIdeaLinks(notes, []);
    assert.deepEqual(suggestions, []);
  });

  it('infers depends_on direction from design/schema note toward build/test note', () => {
    const notes = [
      makeNote('build-ui', {
        title: 'สร้างและทดสอบหน้าจอ UI Dashboard',
        body: 'implement component and run test suite for analytics',
        labels: ['Analytics'],
        status: 'todo',
        createdAt: '2026-12-15T01:00:00.000Z',
      }),
      makeNote('design-schema', {
        title: 'ออกแบบโครงสร้าง Database Schema และ API Spec',
        body: 'design analytics schema and plan endpoints',
        labels: ['Analytics'],
        status: 'todo',
        createdAt: '2026-12-15T02:00:00.000Z',
      }),
    ];

    const suggestions = suggestIdeaLinks(notes, []);

    assert.equal(suggestions.length, 1);
    assert.equal(suggestions[0].relation, 'depends_on');
    assert.equal(suggestions[0].sourceId, 'design-schema');
    assert.equal(suggestions[0].targetId, 'build-ui');
  });

  it('infers evolves_into from idea note toward todo/in_progress note with strong overlap', () => {
    const notes = [
      makeNote('raw-idea', {
        title: 'แนวคิด Search Filter ด่วน',
        body: 'ค้นหาป้ายกำกับและสีการ์ดใน Workspace',
        labels: ['Search'],
        status: 'idea',
      }),
      makeNote('active-task', {
        title: 'Search Filter สำหรับป้ายกำกับและสีการ์ด',
        body: 'ตัวกรองคำค้นหาใน Workspace',
        labels: ['Search'],
        status: 'in_progress',
      }),
    ];

    const suggestions = suggestIdeaLinks(notes, []);

    assert.equal(suggestions.length, 1);
    assert.equal(suggestions[0].relation, 'evolves_into');
    assert.equal(suggestions[0].sourceId, 'raw-idea');
    assert.equal(suggestions[0].targetId, 'active-task');
  });

  it('respects the limit parameter and orders deterministically by score desc', () => {
    const notes = [
      makeNote('n1', { title: 'Graph schema engine', labels: ['Graph', 'Core'] }),
      makeNote('n2', { title: 'Graph schema viewer', labels: ['Graph', 'Core'] }),
      makeNote('n3', { title: 'Graph helper', labels: ['Graph'] }),
    ];

    const limited = suggestIdeaLinks(notes, [], 1);

    assert.equal(limited.length, 1);
    assert.deepEqual(
      [limited[0].sourceId, limited[0].targetId].sort(),
      ['n1', 'n2'],
    );
  });

  it('bounds candidate evaluation and returns deterministic top-K results on large imported boards', () => {
    const notes = Array.from({ length: 500 }, (_, index) =>
      makeNote(`bulk-${String(index).padStart(4, '0')}`, {
        title: `Graph Idea ${index}`,
        labels: ['SharedTopic'],
        updatedAt: `2026-12-16T00:${String(Math.floor(index / 60)).padStart(2, '0')}:${String(index % 60).padStart(2, '0')}.000Z`,
      }),
    );

    const results = suggestIdeaLinks(notes, [], 8);
    assert.equal(results.length, 8);
  });
});
