import Dexie, { type Table } from 'dexie';
import type { Board } from '../../types/note.ts';
import type { NoteEdge } from '../../types/graph.ts';
import type {
  BoardSnapshot,
  BoardSummary,
  NoteStorageAdapter,
} from './storageAdapter.ts';
import { parseAndValidateSnapshotJson } from './snapshotValidator.ts';

interface StoredEdgeRecord extends NoteEdge {
  storageKey: string;
  boardId: string;
}

class NodesNotesDatabase extends Dexie {
  boards!: Table<Board, string>;
  edges!: Table<StoredEdgeRecord, string>;

  constructor(databaseName = 'nodes-notes-db') {
    super(databaseName);
    this.version(1).stores({
      boards: 'id, updatedAt',
      edges: 'storageKey, id, boardId',
    });
  }
}

function toNoteEdge(record: StoredEdgeRecord): NoteEdge {
  const edge: NoteEdge = {
    id: record.id,
    sourceId: record.sourceId,
    targetId: record.targetId,
    relation: record.relation,
  };
  if (record.label !== undefined) {
    edge.label = record.label;
  }
  return edge;
}

function generateImportedBoardId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `imported-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `imported-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * IndexedDB-backed NoteStorageAdapter powered by Dexie.
 */
export class DexieNoteStorageAdapter implements NoteStorageAdapter {
  private readonly db: NodesNotesDatabase;

  constructor(databaseName = 'nodes-notes-db') {
    this.db = new NodesNotesDatabase(databaseName);
  }

  async listBoards(): Promise<BoardSummary[]> {
    const boards = await this.db.boards.orderBy('updatedAt').reverse().toArray();
    return boards.map((board) => ({
      id: board.id,
      title: board.title,
      noteCount: board.notes.filter((note) => !note.trashed).length,
      updatedAt: board.updatedAt,
    }));
  }

  async loadBoardSnapshot(boardId: string): Promise<BoardSnapshot | null> {
    const board = await this.db.boards.get(boardId);
    if (!board) {
      return null;
    }

    const storedEdges = await this.db.edges
      .where('boardId')
      .equals(boardId)
      .toArray();

    return {
      board,
      edges: storedEdges.map(toNoteEdge),
      schemaVersion: 1,
    };
  }

  async saveBoardSnapshot(snapshot: BoardSnapshot): Promise<void> {
    const boardId = snapshot.board.id;
    const edgeRecords: StoredEdgeRecord[] = snapshot.edges.map((edge) => ({
      ...edge,
      boardId,
      storageKey: `${boardId}:${edge.id}`,
    }));

    await this.db.transaction('rw', this.db.boards, this.db.edges, async () => {
      await this.db.boards.put(snapshot.board);
      await this.db.edges.where('boardId').equals(boardId).delete();
      if (edgeRecords.length > 0) {
        await this.db.edges.bulkPut(edgeRecords);
      }
    });
  }

  async deleteBoard(boardId: string): Promise<void> {
    await this.db.transaction('rw', this.db.boards, this.db.edges, async () => {
      await this.db.edges.where('boardId').equals(boardId).delete();
      await this.db.boards.delete(boardId);
    });
  }

  async exportJson(boardId: string): Promise<string> {
    const snapshot = await this.loadBoardSnapshot(boardId);
    if (!snapshot) {
      throw new Error(`Board "${boardId}" was not found in local storage.`);
    }
    return JSON.stringify(snapshot, null, 2);
  }

  async importJson(rawJson: string): Promise<BoardSnapshot> {
    const validated = parseAndValidateSnapshotJson(rawJson);

    let targetBoardId = validated.board.id;
    const existing = await this.db.boards.get(targetBoardId);
    if (existing) {
      let candidateId = generateImportedBoardId();
      while (await this.db.boards.get(candidateId)) {
        candidateId = generateImportedBoardId();
      }
      targetBoardId = candidateId;
    }

    const snapshot: BoardSnapshot = {
      ...validated,
      board: {
        ...validated.board,
        id: targetBoardId,
      },
    };

    await this.saveBoardSnapshot(snapshot);
    return snapshot;
  }
}
