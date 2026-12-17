import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_BOARD_NOTES,
  MAX_IMPORT_BYTES,
  isSafeIdentifier,
  parseAndValidateSnapshotJson,
  validateImportedSnapshot,
} from './snapshotValidator.ts';

function makeValidSnapshot() {
  return {
    schemaVersion: 1,
    board: {
      id: 'board-sample',
      title: 'Sample Board',
      description: 'desc',
      activeView: 'canvas',
      createdAt: '2026-12-17T00:00:00.000Z',
      updatedAt: '2026-12-17T00:05:00.000Z',
      groups: [
        {
          id: 'grp-1',
          title: 'Discovery',
          color: 'fog',
          position: { x: 20, y: 20 },
          width: 400,
          height: 300,
        },
      ],
      notes: [
        {
          id: 'note-a',
          title: 'Alpha',
          body: 'First',
          checklist: [{ id: 'chk-1', text: 'Step 1', checked: true }],
          color: 'mint',
          labels: ['UX'],
          pinned: true,
          archived: false,
          trashed: false,
          status: 'todo',
          effortMinutes: 30,
          position: { x: 40, y: 60 },
          groupId: 'grp-1',
          createdAt: '2026-12-17T00:00:00.000Z',
          updatedAt: '2026-12-17T00:01:00.000Z',
        },
        {
          id: 'note-b',
          title: 'Beta',
          body: 'Second',
          checklist: [],
          color: 'default',
          labels: [],
          pinned: false,
          archived: false,
          trashed: false,
          status: 'idea',
          position: { x: 380, y: 60 },
          createdAt: '2026-12-17T00:02:00.000Z',
          updatedAt: '2026-12-17T00:03:00.000Z',
        },
      ],
    },
    edges: [
      {
        id: 'edge-1',
        sourceId: 'note-a',
        targetId: 'note-b',
        relation: 'depends_on',
        label: 'unlocks',
      },
    ],
  };
}

describe('snapshotValidator', () => {
  it('accepts a valid snapshot and strips unexpected extra properties', () => {
    const raw = JSON.parse(
      JSON.stringify(makeValidSnapshot()).replace(
        '"title": "Alpha"',
        '"title": "Alpha", "extraInjected": "bad"',
      ),
    );
    const clean = validateImportedSnapshot(raw);
    assert.equal(clean.board.id, 'board-sample');
    assert.equal(clean.board.notes.length, 2);
    assert.equal('extraInjected' in clean.board.notes[0], false);
  });

  it('rejects identifiers containing ":", control chars, or prototype-polluting names', () => {
    assert.equal(isSafeIdentifier('valid-id_1'), true);
    assert.equal(isSafeIdentifier('a:b'), false);
    assert.equal(isSafeIdentifier(''), false);
    assert.equal(isSafeIdentifier('   '), false);
    assert.equal(isSafeIdentifier('__proto__'), false);
    assert.equal(isSafeIdentifier('constructor'), false);
    assert.equal(isSafeIdentifier('prototype'), false);

    const badBoardId = makeValidSnapshot();
    badBoardId.board.id = 'board:colon';
    assert.throws(() => validateImportedSnapshot(badBoardId), /unsafe/);
  });

  it('rejects oversized JSON payloads before parsing and rejects invalid JSON syntax', () => {
    const oversized = ' '.repeat(MAX_IMPORT_BYTES + 1);
    assert.throws(
      () => parseAndValidateSnapshotJson(oversized),
      /maximum allowed size/,
    );
    assert.throws(() => parseAndValidateSnapshotJson('{bad'), /Invalid JSON/);
  });

  it('rejects malformed nested notes, non-finite positions, invalid enums, and over-limit note arrays', () => {
    const nullNote = makeValidSnapshot();
    (nullNote.board.notes as unknown[]).push(null);
    assert.throws(() => validateImportedSnapshot(nullNote), /must be an object/);

    const badCoord = makeValidSnapshot();
    badCoord.board.notes[0].position.x = Number.NaN;
    assert.throws(() => validateImportedSnapshot(badCoord), /finite numbers/);

    const badView = makeValidSnapshot();
    (badView.board as Record<string, unknown>).activeView = 'evil';
    assert.throws(() => validateImportedSnapshot(badView), /activeView/);

    const dupNote = makeValidSnapshot();
    dupNote.board.notes[1].id = 'note-a';
    assert.throws(() => validateImportedSnapshot(dupNote), /duplicate note id/);

    const tooMany = makeValidSnapshot();
    const templateNote = tooMany.board.notes[1];
    tooMany.board.notes = Array.from({ length: MAX_BOARD_NOTES + 1 }, (_, i) => ({
      ...templateNote,
      id: `n-${i}`,
    }));
    assert.throws(() => validateImportedSnapshot(tooMany), /exceeds limit/);
  });

  it('rejects self-loop edges and dangling edge endpoints', () => {
    const selfLoop = makeValidSnapshot();
    selfLoop.edges[0].targetId = 'note-a';
    assert.throws(() => validateImportedSnapshot(selfLoop), /reference itself/);

    const dangling = makeValidSnapshot();
    dangling.edges[0].targetId = 'missing-note';
    assert.throws(() => validateImportedSnapshot(dangling), /unknown note IDs/);
  });
});
