import type { EdgeRelation } from '../../types/graph.ts';
import type { NoteColor, NoteStatus } from '../../types/note.ts';

export interface NoteColorOption {
  id: NoteColor;
  label: string;
  token: string;
}

export const NOTE_COLORS: readonly NoteColorOption[] = [
  { id: 'default', label: 'ค่าเริ่มต้น', token: 'var(--note-bg-default)' },
  { id: 'coral', label: 'คอรัล', token: 'var(--note-bg-coral)' },
  { id: 'peach', label: 'พีช', token: 'var(--note-bg-peach)' },
  { id: 'sand', label: 'ทราย', token: 'var(--note-bg-sand)' },
  { id: 'mint', label: 'มินต์', token: 'var(--note-bg-mint)' },
  { id: 'sage', label: 'เซจ', token: 'var(--note-bg-sage)' },
  { id: 'fog', label: 'หมอก', token: 'var(--note-bg-fog)' },
  { id: 'storm', label: 'พายุ', token: 'var(--note-bg-storm)' },
  { id: 'dusk', label: 'พลบค่ำ', token: 'var(--note-bg-dusk)' },
  { id: 'blossom', label: 'บลอสซัม', token: 'var(--note-bg-blossom)' },
];

export interface NoteStatusOption {
  id: NoteStatus;
  label: string;
}

export const NOTE_STATUS_OPTIONS: readonly NoteStatusOption[] = [
  { id: 'idea', label: 'ไอเดีย' },
  { id: 'todo', label: 'ต้องทำ' },
  { id: 'in_progress', label: 'กำลังทำ' },
  { id: 'done', label: 'เสร็จแล้ว' },
];

export interface EdgeRelationOption {
  id: EdgeRelation;
  label: string;
  description: string;
}

export const EDGE_RELATION_OPTIONS: readonly EdgeRelationOption[] = [
  {
    id: 'depends_on',
    label: 'ต้องทำก่อน (depends_on)',
    description: 'โน้ตนี้เป็นงานต้นทางที่ปลดล็อกโน้ตเป้าหมาย',
  },
  {
    id: 'relates_to',
    label: 'เกี่ยวข้องกับ (relates_to)',
    description: 'เชื่อมโยงบริบทหรืออ้างอิงระหว่างโน้ต',
  },
  {
    id: 'evolves_into',
    label: 'พัฒนาต่อเป็น (evolves_into)',
    description: 'ต่อยอดไอเดียจากโน้ตนี้ไปยังโน้ตเป้าหมาย',
  },
];

export function getStatusLabel(status: NoteStatus): string {
  return NOTE_STATUS_OPTIONS.find((item) => item.id === status)?.label ?? status;
}

export function getColorLabel(color: NoteColor): string {
  return NOTE_COLORS.find((item) => item.id === color)?.label ?? color;
}

export function getRelationLabel(relation: EdgeRelation): string {
  return (
    EDGE_RELATION_OPTIONS.find((item) => item.id === relation)?.label ?? relation
  );
}

export function createChecklistItemId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `chk-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `chk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function toAnchorIdent(raw: string): string {
  return `--anchor-${raw.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
}
