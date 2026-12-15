export type NoteColor =
  | 'default'
  | 'coral'
  | 'peach'
  | 'sand'
  | 'mint'
  | 'sage'
  | 'fog'
  | 'storm'
  | 'dusk'
  | 'blossom';

export type NoteStatus = 'idea' | 'todo' | 'in_progress' | 'done';

export type WorkspaceView = 'keep' | 'canvas' | 'workflow';

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface NotePosition {
  x: number;
  y: number;
}

export interface NoteNode {
  id: string;
  title: string;
  body: string;
  checklist: ChecklistItem[];
  color: NoteColor;
  labels: string[];
  pinned: boolean;
  archived: boolean;
  trashed: boolean;
  status: NoteStatus;
  effortMinutes?: number;
  position: NotePosition;
  groupId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NoteGroup {
  id: string;
  title: string;
  color: NoteColor;
  position: NotePosition;
  width: number;
  height: number;
}

export interface Board {
  id: string;
  title: string;
  description?: string;
  notes: NoteNode[];
  groups: NoteGroup[];
  activeView: WorkspaceView;
  createdAt: string;
  updatedAt: string;
}
