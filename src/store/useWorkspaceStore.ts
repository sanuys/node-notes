import { create, useStore } from 'zustand';
import { temporal, type TemporalState } from 'zundo';
import type {
  Board,
  NoteGroup,
  NoteNode,
  NotePosition,
  WorkspaceView,
} from '../types/note.ts';
import type {
  EdgeRelation,
  NoteEdge,
  WorkflowAnalysis,
} from '../types/graph.ts';
import type {
  CreateNoteInput,
  WorkspaceFilters,
  WorkspaceStore,
} from './workspaceStore.types.ts';
import { analyzeWorkflow } from '../core/graph/workflowAnalyzer.ts';
import { DexieNoteStorageAdapter } from '../core/storage/dexieStorageAdapter.ts';
import type {
  BoardSnapshot,
  BoardSummary,
} from '../core/storage/storageAdapter.ts';

export const DEFAULT_BOARD_ID = 'default-board';
export const ACTIVE_BOARD_STORAGE_KEY = 'nodes-notes:active-board-id';

const SAVE_DEBOUNCE_MS = 300;
const storageAdapter = new DexieNoteStorageAdapter();

export interface TemporalWorkspaceSlice {
  board: Board;
  edges: NoteEdge[];
  analysis: WorkflowAnalysis;
}

function nowIso(): string {
  return new Date().toISOString();
}

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

const DEFAULT_FILTERS: WorkspaceFilters = {
  query: '',
  label: null,
  color: null,
  status: null,
  showArchived: false,
  showTrashed: false,
};

function createEmptyBoard(): Board {
  const timestamp = nowIso();
  return {
    id: DEFAULT_BOARD_ID,
    title: 'Nodes-Notes Workspace',
    description: '',
    notes: [],
    groups: [],
    activeView: 'keep',
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function createSeedSnapshot(): BoardSnapshot {
  const baseTime = new Date('2026-12-15T08:00:00.000Z').getTime();
  const ts = (offsetMinutes: number): string =>
    new Date(baseTime + offsetMinutes * 60_000).toISOString();

  const groups: NoteGroup[] = [
    {
      id: 'grp-discovery',
      title: 'Discovery & Architecture',
      color: 'fog',
      position: { x: 40, y: 40 },
      width: 780,
      height: 360,
    },
    {
      id: 'grp-delivery',
      title: 'Build & Release',
      color: 'mint',
      position: { x: 40, y: 440 },
      width: 1180,
      height: 360,
    },
  ];

  const notes: NoteNode[] = [
    {
      id: 'note-pain-points',
      title: 'สรุป Pain Points การจดโน้ตและเชื่อมไอเดีย',
      body: 'Keep จดได้เร็วแต่ไม่เห็นลำดับก่อน-หลัง ส่วนกระดานกราฟอย่างเดียวเริ่มช้าเมื่อแค่ต้องการจดบันทึกสั้นๆ',
      checklist: [
        { id: 'chk-1', text: 'สัมภาษณ์ผู้ใช้สาย Product & Dev 5 คน', checked: true },
        { id: 'chk-2', text: 'สรุป 3 มุมมองหลัก (Keep / Canvas / Workflow)', checked: true },
        { id: 'chk-3', text: 'กำหนดตัวชี้วัดเวลาในการสร้างโน้ต < 3 วินาที', checked: false },
      ],
      color: 'sand',
      labels: ['UX', 'Research'],
      pinned: true,
      archived: false,
      trashed: false,
      status: 'in_progress',
      effortMinutes: 45,
      position: { x: 72, y: 100 },
      groupId: 'grp-discovery',
      createdAt: ts(0),
      updatedAt: ts(5),
    },
    {
      id: 'note-local-schema',
      title: 'ออกแบบ Local-First Schema (NoteNode & NoteEdge)',
      body: 'เก็บข้อมูลลง IndexedDB ผ่าน Dexie พร้อมรองรับ export/import JSON และสถานะ depends_on / relates_to / evolves_into',
      checklist: [
        { id: 'chk-4', text: 'นิยาม TypeScript interfaces กลาง', checked: true },
        { id: 'chk-5', text: 'ทดสอบบันทึกและกู้คืนข้อมูลหลังรีเฟรช', checked: false },
      ],
      color: 'fog',
      labels: ['Architecture', 'Local-First'],
      pinned: false,
      archived: false,
      trashed: false,
      status: 'todo',
      effortMinutes: 60,
      position: { x: 472, y: 100 },
      groupId: 'grp-discovery',
      createdAt: ts(10),
      updatedAt: ts(12),
    },
    {
      id: 'note-keep-grid',
      title: 'สร้าง Keep Grid & Quick Capture Bar',
      body: 'รองรับการ์ดโน้ต 10 สี ปักหมุด ค้นหาทันที และเปิด Note Editor ผ่าน Native <dialog>',
      checklist: [],
      color: 'mint',
      labels: ['UI', 'Keep'],
      pinned: false,
      archived: false,
      trashed: false,
      status: 'todo',
      effortMinutes: 90,
      position: { x: 72, y: 500 },
      groupId: 'grp-delivery',
      createdAt: ts(20),
      updatedAt: ts(20),
    },
    {
      id: 'note-node-canvas',
      title: 'เชื่อมต่อ Node Canvas ด้วย React Flow',
      body: 'จัดวางโน้ตแบบ 2 มิติ ลากเชื่อมเส้นความสัมพันธ์ และมีเมนู Connect to... สำหรับผู้ใช้คีย์บอร์ด (WCAG 2.5.7)',
      checklist: [],
      color: 'sage',
      labels: ['UI', 'Canvas'],
      pinned: false,
      archived: false,
      trashed: false,
      status: 'idea',
      effortMinutes: 120,
      position: { x: 472, y: 500 },
      groupId: 'grp-delivery',
      createdAt: ts(30),
      updatedAt: ts(30),
    },
    {
      id: 'note-workflow-launch',
      title: 'Workflow Planner & Export TODO.md',
      body: 'คำนวณ Start Here, Critical Path, Stage Waves และส่งออกรายการงานเป็น Markdown เพื่อใช้งานต่อทันที',
      checklist: [],
      color: 'peach',
      labels: ['Workflow', 'Release'],
      pinned: true,
      archived: false,
      trashed: false,
      status: 'todo',
      effortMinutes: 50,
      position: { x: 872, y: 500 },
      groupId: 'grp-delivery',
      createdAt: ts(40),
      updatedAt: ts(40),
    },
    {
      id: 'note-voice-backlog',
      title: 'ไอเดียสำรอง: Voice-to-Note แบบออฟไลน์',
      body: 'ทดลองถอดเสียงภาษาไทยและอังกฤษเป็นโน้ตอัตโนมัติในเฟสถัดไป (ยังไม่ได้เชื่อมเข้า Workflow หลัก)',
      checklist: [],
      color: 'dusk',
      labels: ['Backlog', 'Idea'],
      pinned: false,
      archived: false,
      trashed: false,
      status: 'idea',
      effortMinutes: 30,
      position: { x: 880, y: 100 },
      createdAt: ts(50),
      updatedAt: ts(50),
    },
  ];

  const edges: NoteEdge[] = [
    {
      id: 'edge-pain-schema',
      sourceId: 'note-pain-points',
      targetId: 'note-local-schema',
      relation: 'depends_on',
      label: 'สรุปโจทย์ก่อนวางโครงสร้าง',
    },
    {
      id: 'edge-schema-keep',
      sourceId: 'note-local-schema',
      targetId: 'note-keep-grid',
      relation: 'depends_on',
    },
    {
      id: 'edge-schema-canvas',
      sourceId: 'note-local-schema',
      targetId: 'note-node-canvas',
      relation: 'depends_on',
    },
    {
      id: 'edge-keep-workflow',
      sourceId: 'note-keep-grid',
      targetId: 'note-workflow-launch',
      relation: 'depends_on',
    },
    {
      id: 'edge-canvas-workflow',
      sourceId: 'note-node-canvas',
      targetId: 'note-workflow-launch',
      relation: 'depends_on',
    },
    {
      id: 'edge-pain-keep',
      sourceId: 'note-pain-points',
      targetId: 'note-keep-grid',
      relation: 'relates_to',
      label: 'อ้างอิงฟีดแบ็ก UX',
    },
  ];

  return {
    board: {
      id: DEFAULT_BOARD_ID,
      title: 'แผนเปิดตัว Nodes-Notes (Launch Workspace)',
      description: 'ตัวอย่างบอร์ดไอเดียแบบ Local-First เชื่อมโยงโน้ตและคำนวณลำดับงานอัตโนมัติ',
      notes,
      groups,
      activeView: 'keep',
      createdAt: ts(0),
      updatedAt: ts(50),
    },
    edges,
    schemaVersion: 1,
  };
}

let saveTimer: ReturnType<typeof setTimeout> | undefined;
let pendingSaveSnapshot: BoardSnapshot | null = null;
let suppressNextPersist = false;

function readStoredActiveBoardId(): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(ACTIVE_BOARD_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredActiveBoardId(boardId: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(ACTIVE_BOARD_STORAGE_KEY, boardId);
  } catch {
    // Ignore storage access errors in SSR or private browsing modes
  }
}

function cancelPendingBoardSave(boardId?: string): void {
  if (saveTimer === undefined && pendingSaveSnapshot === null) {
    return;
  }
  if (boardId && pendingSaveSnapshot && pendingSaveSnapshot.board.id !== boardId) {
    return;
  }
  if (saveTimer !== undefined) {
    clearTimeout(saveTimer);
    saveTimer = undefined;
  }
  pendingSaveSnapshot = null;
}

async function flushPendingBoardSave(): Promise<void> {
  const snapshot = pendingSaveSnapshot;
  if (!snapshot) return;
  cancelPendingBoardSave();
  try {
    await storageAdapter.saveBoardSnapshot(snapshot);
  } catch (error: unknown) {
    console.error('Failed to flush pending board snapshot:', error);
  }
}

function scheduleBoardSave(board: Board, edges: NoteEdge[]): void {
  if (saveTimer !== undefined) {
    clearTimeout(saveTimer);
  }
  pendingSaveSnapshot = {
    board,
    edges,
    schemaVersion: 1,
  };
  saveTimer = setTimeout(() => {
    saveTimer = undefined;
    const snapshot = pendingSaveSnapshot;
    pendingSaveSnapshot = null;
    if (!snapshot) return;

    void storageAdapter
      .saveBoardSnapshot(snapshot)
      .then(() => refreshBoardsList())
      .catch((error: unknown) => {
        console.error('Failed to persist board snapshot:', error);
      });
  }, SAVE_DEBOUNCE_MS);
}

export const useWorkspaceStore = create<WorkspaceStore>()(
  temporal(
    (set, get) => ({
      board: createEmptyBoard(),
      edges: [],
      analysis: analyzeWorkflow([], []),
      selectedNoteId: null,
      editingNoteId: null,
      filters: DEFAULT_FILTERS,
      isHydrated: false,

      setActiveView: (view: WorkspaceView) => {
        set((state) => {
          if (state.board.activeView === view) return state;
          return {
            board: {
              ...state.board,
              activeView: view,
              updatedAt: nowIso(),
            },
          };
        });
      },

      setEditingNoteId: (noteId: string | null) => {
        set({ editingNoteId: noteId });
      },

      setSelectedNoteId: (noteId: string | null) => {
        set({ selectedNoteId: noteId });
      },

      setFilters: (patch: Partial<WorkspaceFilters>) => {
        set((state) => ({
          filters: { ...state.filters, ...patch },
        }));
      },

      createNote: (input: CreateNoteInput): NoteNode => {
        const current = get();
        const timestamp = nowIso();
        const index = current.board.notes.length;
        const newNote: NoteNode = {
          id: createId('note'),
          title: input.title ?? '',
          body: input.body ?? '',
          checklist: [],
          color: input.color ?? 'default',
          labels: input.labels ? [...input.labels] : [],
          pinned: input.pinned ?? false,
          archived: false,
          trashed: false,
          status: input.status ?? 'idea',
          position: input.position ?? {
            x: 100 + (index % 4) * 280,
            y: 120 + Math.floor(index / 4) * 220,
          },
          groupId: input.groupId,
          createdAt: timestamp,
          updatedAt: timestamp,
        };

        const nextNotes = [...current.board.notes, newNote];
        set({
          board: {
            ...current.board,
            notes: nextNotes,
            updatedAt: timestamp,
          },
          analysis: analyzeWorkflow(nextNotes, current.edges),
          selectedNoteId: newNote.id,
        });

        return newNote;
      },

      updateNote: (noteId: string, patch: Partial<NoteNode>) => {
        set((state) => {
          const exists = state.board.notes.some((n) => n.id === noteId);
          if (!exists) return state;

          const timestamp = nowIso();
          const nextNotes = state.board.notes.map((note) =>
            note.id === noteId
              ? {
                  ...note,
                  ...patch,
                  id: note.id,
                  updatedAt: timestamp,
                }
              : note,
          );

          return {
            board: {
              ...state.board,
              notes: nextNotes,
              updatedAt: timestamp,
            },
            analysis: analyzeWorkflow(nextNotes, state.edges),
          };
        });
      },

      moveNotePosition: (noteId: string, position: NotePosition) => {
        set((state) => {
          const exists = state.board.notes.some((n) => n.id === noteId);
          if (!exists) return state;

          const timestamp = nowIso();
          const nextNotes = state.board.notes.map((note) =>
            note.id === noteId
              ? {
                  ...note,
                  position,
                  updatedAt: timestamp,
                }
              : note,
          );

          return {
            board: {
              ...state.board,
              notes: nextNotes,
              updatedAt: timestamp,
            },
            analysis: analyzeWorkflow(nextNotes, state.edges),
          };
        });
      },

      togglePinNote: (noteId: string) => {
        set((state) => {
          const target = state.board.notes.find((n) => n.id === noteId);
          if (!target) return state;

          const timestamp = nowIso();
          const nextNotes = state.board.notes.map((note) =>
            note.id === noteId
              ? {
                  ...note,
                  pinned: !note.pinned,
                  updatedAt: timestamp,
                }
              : note,
          );

          return {
            board: {
              ...state.board,
              notes: nextNotes,
              updatedAt: timestamp,
            },
            analysis: analyzeWorkflow(nextNotes, state.edges),
          };
        });
      },

      archiveNote: (noteId: string, archived: boolean) => {
        set((state) => {
          const target = state.board.notes.find((n) => n.id === noteId);
          if (!target) return state;

          const timestamp = nowIso();
          const nextNotes = state.board.notes.map((note) =>
            note.id === noteId
              ? {
                  ...note,
                  archived,
                  pinned: archived ? false : note.pinned,
                  trashed: archived ? false : note.trashed,
                  updatedAt: timestamp,
                }
              : note,
          );

          return {
            board: {
              ...state.board,
              notes: nextNotes,
              updatedAt: timestamp,
            },
            analysis: analyzeWorkflow(nextNotes, state.edges),
          };
        });
      },

      trashNote: (noteId: string, trashed: boolean) => {
        set((state) => {
          const target = state.board.notes.find((n) => n.id === noteId);
          if (!target) return state;

          const timestamp = nowIso();
          const nextNotes = state.board.notes.map((note) =>
            note.id === noteId
              ? {
                  ...note,
                  trashed,
                  pinned: trashed ? false : note.pinned,
                  archived: trashed ? false : note.archived,
                  updatedAt: timestamp,
                }
              : note,
          );

          return {
            board: {
              ...state.board,
              notes: nextNotes,
              updatedAt: timestamp,
            },
            analysis: analyzeWorkflow(nextNotes, state.edges),
          };
        });
      },

      deleteNotePermanently: (noteId: string) => {
        set((state) => {
          const exists = state.board.notes.some((n) => n.id === noteId);
          if (!exists) return state;

          const timestamp = nowIso();
          const nextNotes = state.board.notes.filter((note) => note.id !== noteId);
          const nextEdges = state.edges.filter(
            (edge) => edge.sourceId !== noteId && edge.targetId !== noteId,
          );

          return {
            board: {
              ...state.board,
              notes: nextNotes,
              updatedAt: timestamp,
            },
            edges: nextEdges,
            analysis: analyzeWorkflow(nextNotes, nextEdges),
            selectedNoteId: state.selectedNoteId === noteId ? null : state.selectedNoteId,
            editingNoteId: state.editingNoteId === noteId ? null : state.editingNoteId,
          };
        });
      },

      connectNotes: (
        sourceId: string,
        targetId: string,
        relation: EdgeRelation,
        label?: string,
      ): NoteEdge => {
        const current = get();
        const existing = current.edges.find(
          (edge) =>
            edge.sourceId === sourceId &&
            edge.targetId === targetId &&
            edge.relation === relation,
        );

        if (existing) {
          if (label !== undefined && label !== existing.label) {
            const updatedEdge: NoteEdge = { ...existing, label };
            const nextEdges = current.edges.map((edge) =>
              edge.id === existing.id ? updatedEdge : edge,
            );
            set({
              edges: nextEdges,
              analysis: analyzeWorkflow(current.board.notes, nextEdges),
            });
            return updatedEdge;
          }
          return existing;
        }

        const newEdge: NoteEdge = {
          id: createId('edge'),
          sourceId,
          targetId,
          relation,
          ...(label !== undefined ? { label } : {}),
        };

        const nextEdges = [...current.edges, newEdge];
        set({
          edges: nextEdges,
          analysis: analyzeWorkflow(current.board.notes, nextEdges),
        });

        return newEdge;
      },

      updateEdgeRelation: (edgeId: string, relation: EdgeRelation) => {
        set((state) => {
          const exists = state.edges.some((edge) => edge.id === edgeId);
          if (!exists) return state;

          const nextEdges = state.edges.map((edge) =>
            edge.id === edgeId ? { ...edge, relation } : edge,
          );

          return {
            edges: nextEdges,
            analysis: analyzeWorkflow(state.board.notes, nextEdges),
          };
        });
      },

      removeEdge: (edgeId: string) => {
        set((state) => {
          const nextEdges = state.edges.filter((edge) => edge.id !== edgeId);
          if (nextEdges.length === state.edges.length) return state;

          return {
            edges: nextEdges,
            analysis: analyzeWorkflow(state.board.notes, nextEdges),
          };
        });
      },

      createGroup: (group: Omit<NoteGroup, 'id'>): NoteGroup => {
        const current = get();
        const newGroup: NoteGroup = {
          ...group,
          id: createId('grp'),
        };
        const timestamp = nowIso();
        set({
          board: {
            ...current.board,
            groups: [...current.board.groups, newGroup],
            updatedAt: timestamp,
          },
        });
        return newGroup;
      },

      updateGroup: (groupId: string, patch: Partial<NoteGroup>) => {
        set((state) => {
          const exists = state.board.groups.some((g) => g.id === groupId);
          if (!exists) return state;

          const timestamp = nowIso();
          const nextGroups = state.board.groups.map((group) =>
            group.id === groupId ? { ...group, ...patch, id: group.id } : group,
          );

          return {
            board: {
              ...state.board,
              groups: nextGroups,
              updatedAt: timestamp,
            },
          };
        });
      },

      removeGroup: (groupId: string) => {
        set((state) => {
          const exists = state.board.groups.some((g) => g.id === groupId);
          if (!exists) return state;

          const timestamp = nowIso();
          const nextGroups = state.board.groups.filter((g) => g.id !== groupId);
          const nextNotes = state.board.notes.map((note) =>
            note.groupId === groupId ? { ...note, groupId: undefined } : note,
          );

          return {
            board: {
              ...state.board,
              groups: nextGroups,
              notes: nextNotes,
              updatedAt: timestamp,
            },
            analysis: analyzeWorkflow(nextNotes, state.edges),
          };
        });
      },

      recomputeWorkflow: () => {
        set((state) => ({
          analysis: analyzeWorkflow(state.board.notes, state.edges),
        }));
      },
    }),
    {
      limit: 50,
      partialize: (state): TemporalWorkspaceSlice => ({
        board: state.board,
        edges: state.edges,
        analysis: state.analysis,
      }),
      equality: (past, current) =>
        past.board.notes === current.board.notes &&
        past.board.groups === current.board.groups &&
        past.board.title === current.board.title &&
        past.board.description === current.board.description &&
        past.edges === current.edges,
    },
  ),
);

// Persist board & edge changes after hydration (covers normal actions as well as undo/redo)
useWorkspaceStore.subscribe((state, prevState) => {
  if (!state.isHydrated || suppressNextPersist) return;
  if (state.board !== prevState.board || state.edges !== prevState.edges) {
    scheduleBoardSave(state.board, state.edges);
  }
});

export interface BoardsRegistryState {
  boards: BoardSummary[];
  setBoards: (boards: BoardSummary[]) => void;
}

/**
 * Lightweight registry of persisted boards for the board switcher UI.
 */
export const useBoardsStore = create<BoardsRegistryState>((set) => ({
  boards: [],
  setBoards: (boards: BoardSummary[]) => set({ boards }),
}));

/**
 * Reloads board summaries from IndexedDB into `useBoardsStore`.
 */
export async function refreshBoardsList(): Promise<void> {
  try {
    const boards = await storageAdapter.listBoards();
    useBoardsStore.getState().setBoards(boards);
  } catch (error: unknown) {
    console.error('Failed to refresh boards list:', error);
  }
}

function applyLoadedSnapshot(snapshot: BoardSnapshot): void {
  suppressNextPersist = true;
  try {
    useWorkspaceStore.setState({
      board: snapshot.board,
      edges: snapshot.edges,
      analysis: analyzeWorkflow(snapshot.board.notes, snapshot.edges),
      selectedNoteId: null,
      editingNoteId: null,
      isHydrated: true,
    });
  } finally {
    suppressNextPersist = false;
  }
}

/**
 * Reactive hook for Zundo temporal Undo/Redo state.
 */
export function useTemporalStore<T>(
  selector: (state: TemporalState<TemporalWorkspaceSlice>) => T,
): T {
  return useStore(useWorkspaceStore.temporal, selector);
}

let hydrationPromise: Promise<void> | null = null;

/**
 * Hydrates the workspace store from IndexedDB, respecting persisted active board ID
 * and seeding sample Thai/English data on an empty database.
 */
export function hydrateWorkspaceStore(): Promise<void> {
  if (hydrationPromise) {
    return hydrationPromise;
  }

  hydrationPromise = (async () => {
    const temporalApi = useWorkspaceStore.temporal.getState();
    temporalApi.pause();

    try {
      const storedBoardId = readStoredActiveBoardId();
      let snapshot = storedBoardId
        ? await storageAdapter.loadBoardSnapshot(storedBoardId)
        : null;

      if (!snapshot && storedBoardId !== DEFAULT_BOARD_ID) {
        snapshot = await storageAdapter.loadBoardSnapshot(DEFAULT_BOARD_ID);
      }

      if (!snapshot) {
        const boards = await storageAdapter.listBoards();
        if (boards.length > 0) {
          snapshot = await storageAdapter.loadBoardSnapshot(boards[0].id);
        }
      }

      if (!snapshot) {
        snapshot = createSeedSnapshot();
        await storageAdapter.saveBoardSnapshot(snapshot);
      }

      applyLoadedSnapshot(snapshot);
      writeStoredActiveBoardId(snapshot.board.id);
      await refreshBoardsList();
    } catch (error) {
      console.error('Failed to hydrate workspace from IndexedDB; falling back to seed:', error);
      const fallback = createSeedSnapshot();
      applyLoadedSnapshot(fallback);
      writeStoredActiveBoardId(fallback.board.id);

      let restoredBoards: BoardSummary[] = [];
      try {
        restoredBoards = await storageAdapter.listBoards();
      } catch {
        restoredBoards = [];
      }

      if (restoredBoards.length > 0) {
        useBoardsStore.getState().setBoards(restoredBoards);
      } else {
        useBoardsStore.getState().setBoards([
          {
            id: fallback.board.id,
            title: fallback.board.title,
            noteCount: fallback.board.notes.filter((note) => !note.trashed).length,
            updatedAt: fallback.board.updatedAt,
          },
        ]);
      }
    } finally {
      temporalApi.clear();
      temporalApi.resume();
    }
  })();

  return hydrationPromise;
}

/**
 * Switches the active workspace board and resets temporal Undo/Redo history.
 */
export async function switchBoard(boardId: string): Promise<void> {
  await flushPendingBoardSave();
  const snapshot = await storageAdapter.loadBoardSnapshot(boardId);
  if (!snapshot) {
    throw new Error(`Board "${boardId}" was not found.`);
  }

  const temporalApi = useWorkspaceStore.temporal.getState();
  temporalApi.pause();

  try {
    applyLoadedSnapshot(snapshot);
    writeStoredActiveBoardId(snapshot.board.id);
    await refreshBoardsList();
  } finally {
    temporalApi.clear();
    temporalApi.resume();
  }
}

/**
 * Creates a new empty board, persists it immediately, and switches to it.
 */
export async function createNewBoard(
  title: string,
  description?: string,
): Promise<Board> {
  await flushPendingBoardSave();
  const timestamp = nowIso();
  const trimmedTitle = title.trim() || 'บอร์ดใหม่';
  const newBoard: Board = {
    id: createId('board'),
    title: trimmedTitle,
    description: description?.trim() ?? '',
    notes: [],
    groups: [],
    activeView: 'keep',
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  const snapshot: BoardSnapshot = {
    board: newBoard,
    edges: [],
    schemaVersion: 1,
  };

  await storageAdapter.saveBoardSnapshot(snapshot);

  const temporalApi = useWorkspaceStore.temporal.getState();
  temporalApi.pause();

  try {
    applyLoadedSnapshot(snapshot);
    writeStoredActiveBoardId(newBoard.id);
    await refreshBoardsList();
  } finally {
    temporalApi.clear();
    temporalApi.resume();
  }

  return newBoard;
}

/**
 * Renames the active board and updates both IndexedDB and the boards registry.
 */
export function renameCurrentBoard(title: string): void {
  const trimmed = title.trim();
  if (!trimmed) return;

  const current = useWorkspaceStore.getState();
  if (current.board.title === trimmed) return;

  const timestamp = nowIso();
  const nextBoard: Board = {
    ...current.board,
    title: trimmed,
    updatedAt: timestamp,
  };

  cancelPendingBoardSave(nextBoard.id);
  suppressNextPersist = true;
  try {
    useWorkspaceStore.setState({ board: nextBoard });
  } finally {
    suppressNextPersist = false;
  }

  const existingBoards = useBoardsStore.getState().boards;
  if (existingBoards.some((item) => item.id === nextBoard.id)) {
    useBoardsStore.getState().setBoards(
      existingBoards.map((item) =>
        item.id === nextBoard.id
          ? { ...item, title: trimmed, updatedAt: timestamp }
          : item,
      ),
    );
  }

  void storageAdapter
    .saveBoardSnapshot({
      board: nextBoard,
      edges: current.edges,
      schemaVersion: 1,
    })
    .then(() => refreshBoardsList())
    .catch((error: unknown) => {
      console.error('Failed to persist renamed board:', error);
    });
}

/**
 * Deletes a board by ID. If deleting the active board, switches to the next available
 * board or creates a fresh default board so the workspace remains valid.
 */
export async function deleteBoardById(boardId: string): Promise<void> {
  cancelPendingBoardSave(boardId);
  const isDeletingActive = useWorkspaceStore.getState().board.id === boardId;

  await storageAdapter.deleteBoard(boardId);

  if (!isDeletingActive) {
    await refreshBoardsList();
    return;
  }

  const remaining = await storageAdapter.listBoards();
  let nextSnapshot: BoardSnapshot | null = null;
  if (remaining.length > 0) {
    nextSnapshot = await storageAdapter.loadBoardSnapshot(remaining[0].id);
  }

  if (!nextSnapshot) {
    nextSnapshot = {
      board: createEmptyBoard(),
      edges: [],
      schemaVersion: 1,
    };
    await storageAdapter.saveBoardSnapshot(nextSnapshot);
  }

  const temporalApi = useWorkspaceStore.temporal.getState();
  temporalApi.pause();

  try {
    applyLoadedSnapshot(nextSnapshot);
    writeStoredActiveBoardId(nextSnapshot.board.id);
    await refreshBoardsList();
  } finally {
    temporalApi.clear();
    temporalApi.resume();
  }
}

/**
 * Serializes the current workspace board and edges as a schemaVersion 1 JSON snapshot.
 * Attempts to persist the snapshot to IndexedDB first, ignoring storage errors so export still succeeds.
 */
export async function exportCurrentBoardJson(): Promise<string> {
  const { board, edges } = useWorkspaceStore.getState();
  const snapshot: BoardSnapshot = {
    board,
    edges,
    schemaVersion: 1,
  };

  try {
    await storageAdapter.saveBoardSnapshot(snapshot);
  } catch (error: unknown) {
    console.warn('Failed to persist snapshot before JSON export:', error);
  }

  return JSON.stringify(snapshot, null, 2);
}

/**
 * Validates and imports a schemaVersion 1 JSON snapshot, replacing the active board
 * and resetting Zundo temporal undo/redo history cleanly.
 */
export async function importBoardJson(rawJson: string): Promise<BoardSnapshot> {
  await flushPendingBoardSave();
  const snapshot = await storageAdapter.importJson(rawJson);
  const temporalApi = useWorkspaceStore.temporal.getState();
  temporalApi.pause();

  try {
    applyLoadedSnapshot(snapshot);
    writeStoredActiveBoardId(snapshot.board.id);
    await refreshBoardsList();
  } finally {
    temporalApi.clear();
    temporalApi.resume();
  }

  return snapshot;
}
