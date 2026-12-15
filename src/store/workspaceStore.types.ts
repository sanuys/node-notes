import type {
  Board,
  NoteColor,
  NoteGroup,
  NoteNode,
  NotePosition,
  NoteStatus,
  WorkspaceView,
} from '../types/note.ts';
import type {
  EdgeRelation,
  NoteEdge,
  WorkflowAnalysis,
} from '../types/graph.ts';

export interface WorkspaceFilters {
  query: string;
  label: string | null;
  color: NoteColor | null;
  status: NoteStatus | null;
  showArchived: boolean;
  showTrashed: boolean;
}

export interface WorkspaceState {
  board: Board;
  edges: NoteEdge[];
  analysis: WorkflowAnalysis;
  selectedNoteId: string | null;
  editingNoteId: string | null;
  filters: WorkspaceFilters;
  isHydrated: boolean;
}

export interface CreateNoteInput {
  title?: string;
  body?: string;
  color?: NoteColor;
  labels?: string[];
  pinned?: boolean;
  status?: NoteStatus;
  position?: NotePosition;
  groupId?: string;
}

export interface WorkspaceActions {
  setActiveView: (view: WorkspaceView) => void;
  setEditingNoteId: (noteId: string | null) => void;
  setSelectedNoteId: (noteId: string | null) => void;
  setFilters: (patch: Partial<WorkspaceFilters>) => void;

  createNote: (input: CreateNoteInput) => NoteNode;
  updateNote: (noteId: string, patch: Partial<NoteNode>) => void;
  moveNotePosition: (noteId: string, position: NotePosition) => void;
  togglePinNote: (noteId: string) => void;
  archiveNote: (noteId: string, archived: boolean) => void;
  trashNote: (noteId: string, trashed: boolean) => void;
  deleteNotePermanently: (noteId: string) => void;

  connectNotes: (
    sourceId: string,
    targetId: string,
    relation: EdgeRelation,
    label?: string,
  ) => NoteEdge;
  updateEdgeRelation: (edgeId: string, relation: EdgeRelation) => void;
  removeEdge: (edgeId: string) => void;

  createGroup: (group: Omit<NoteGroup, 'id'>) => NoteGroup;
  updateGroup: (groupId: string, patch: Partial<NoteGroup>) => void;
  removeGroup: (groupId: string) => void;

  recomputeWorkflow: () => void;
}

export type WorkspaceStore = WorkspaceState & WorkspaceActions;
