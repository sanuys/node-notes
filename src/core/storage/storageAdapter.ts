import type { Board } from '../../types/note.ts';
import type { NoteEdge } from '../../types/graph.ts';

export interface BoardSnapshot {
  board: Board;
  edges: NoteEdge[];
  schemaVersion: 1;
}

export interface BoardSummary {
  id: string;
  title: string;
  noteCount: number;
  updatedAt: string;
}

/**
 * Local-First storage contract allowing IndexedDB (Dexie) in Phase 1
 * and optional cloud sync providers in Phase 3 without changing store logic.
 */
export interface NoteStorageAdapter {
  listBoards(): Promise<BoardSummary[]>;
  loadBoardSnapshot(boardId: string): Promise<BoardSnapshot | null>;
  saveBoardSnapshot(snapshot: BoardSnapshot): Promise<void>;
  deleteBoard(boardId: string): Promise<void>;
  exportJson(boardId: string): Promise<string>;
  importJson(rawJson: string): Promise<BoardSnapshot>;
}
