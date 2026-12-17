import type {
  Board,
  ChecklistItem,
  NoteColor,
  NoteGroup,
  NoteNode,
  NotePosition,
  NoteStatus,
  WorkspaceView,
} from '../../types/note.ts';
import type { EdgeRelation, NoteEdge } from '../../types/graph.ts';
import type { BoardSnapshot } from './storageAdapter.ts';

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const MAX_BOARD_NOTES = 2000;
export const MAX_BOARD_GROUPS = 200;
export const MAX_BOARD_EDGES = 5000;
export const MAX_CHECKLIST_ITEMS = 200;
export const MAX_LABELS_PER_NOTE = 50;
export const MAX_ID_LENGTH = 128;
export const MAX_TITLE_LENGTH = 300;
export const MAX_BODY_LENGTH = 50_000;

const VALID_COLORS = new Set<NoteColor>([
  'default',
  'coral',
  'peach',
  'sand',
  'mint',
  'sage',
  'fog',
  'storm',
  'dusk',
  'blossom',
]);

const VALID_STATUSES = new Set<NoteStatus>([
  'idea',
  'todo',
  'in_progress',
  'done',
]);

const VALID_VIEWS = new Set<WorkspaceView>(['keep', 'canvas', 'workflow']);

const VALID_RELATIONS = new Set<EdgeRelation>([
  'depends_on',
  'relates_to',
  'evolves_into',
]);

const DISALLOWED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const CONTROL_CHAR_PATTERN = /[\x00-\x1F\x7F]/;
const UTF8_ENCODER = new TextEncoder();

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Checks that an entity identifier is a non-empty bounded string free of
 * `:` composite-key delimiters, control characters, and prototype-pollution keys.
 */
export function isSafeIdentifier(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed.length === 0 || value.length > MAX_ID_LENGTH) return false;
  if (value.includes(':')) return false;
  if (CONTROL_CHAR_PATTERN.test(value)) return false;
  if (DISALLOWED_KEYS.has(value) || DISALLOWED_KEYS.has(trimmed)) return false;
  return true;
}

function assertBoundedString(
  value: unknown,
  field: string,
  maxLength: number,
): string {
  if (typeof value !== 'string') {
    throw new Error(`Invalid snapshot: "${field}" must be a string.`);
  }
  if (value.length > maxLength) {
    throw new Error(`Invalid snapshot: "${field}" exceeds ${maxLength} chars.`);
  }
  return value;
}

function validatePosition(raw: unknown, context: string): NotePosition {
  if (!isPlainRecord(raw)) {
    throw new Error(`Invalid snapshot: ${context}.position must be an object.`);
  }
  if (
    typeof raw.x !== 'number' ||
    !Number.isFinite(raw.x) ||
    typeof raw.y !== 'number' ||
    !Number.isFinite(raw.y)
  ) {
    throw new Error(
      `Invalid snapshot: ${context}.position coordinates must be finite numbers.`,
    );
  }
  return { x: raw.x, y: raw.y };
}

function validateColor(value: unknown, context: string): NoteColor {
  if (typeof value !== 'string' || !VALID_COLORS.has(value as NoteColor)) {
    throw new Error(`Invalid snapshot: ${context} has unsupported color.`);
  }
  return value as NoteColor;
}

function validateGroup(
  raw: unknown,
  index: number,
  seenGroupIds: Set<string>,
): NoteGroup {
  const ctx = `groups[${index}]`;
  if (!isPlainRecord(raw)) {
    throw new Error(`Invalid snapshot: ${ctx} must be an object.`);
  }
  if (!isSafeIdentifier(raw.id)) {
    throw new Error(`Invalid snapshot: ${ctx}.id is missing or unsafe.`);
  }
  if (seenGroupIds.has(raw.id)) {
    throw new Error(`Invalid snapshot: duplicate group id "${raw.id}".`);
  }
  seenGroupIds.add(raw.id);

  if (
    typeof raw.width !== 'number' ||
    !Number.isFinite(raw.width) ||
    raw.width <= 0 ||
    raw.width > 20_000 ||
    typeof raw.height !== 'number' ||
    !Number.isFinite(raw.height) ||
    raw.height <= 0 ||
    raw.height > 20_000
  ) {
    throw new Error(`Invalid snapshot: ${ctx} dimensions out of range.`);
  }

  return {
    id: raw.id,
    title: assertBoundedString(raw.title, `${ctx}.title`, MAX_TITLE_LENGTH),
    color: validateColor(raw.color, ctx),
    position: validatePosition(raw.position, ctx),
    width: raw.width,
    height: raw.height,
  };
}

function validateChecklistItem(
  raw: unknown,
  noteContext: string,
  index: number,
  seenItemIds: Set<string>,
): ChecklistItem {
  const ctx = `${noteContext}.checklist[${index}]`;
  if (!isPlainRecord(raw)) {
    throw new Error(`Invalid snapshot: ${ctx} must be an object.`);
  }
  if (!isSafeIdentifier(raw.id)) {
    throw new Error(`Invalid snapshot: ${ctx}.id is missing or unsafe.`);
  }
  if (seenItemIds.has(raw.id)) {
    throw new Error(`Invalid snapshot: duplicate checklist id "${raw.id}".`);
  }
  seenItemIds.add(raw.id);

  if (typeof raw.checked !== 'boolean') {
    throw new Error(`Invalid snapshot: ${ctx}.checked must be boolean.`);
  }

  return {
    id: raw.id,
    text: assertBoundedString(raw.text, `${ctx}.text`, MAX_TITLE_LENGTH),
    checked: raw.checked,
  };
}

function validateNote(
  raw: unknown,
  index: number,
  seenNoteIds: Set<string>,
  validGroupIds: ReadonlySet<string>,
): NoteNode {
  const ctx = `notes[${index}]`;
  if (!isPlainRecord(raw)) {
    throw new Error(`Invalid snapshot: ${ctx} must be an object.`);
  }
  if (!isSafeIdentifier(raw.id)) {
    throw new Error(`Invalid snapshot: ${ctx}.id is missing or unsafe.`);
  }
  if (seenNoteIds.has(raw.id)) {
    throw new Error(`Invalid snapshot: duplicate note id "${raw.id}".`);
  }
  seenNoteIds.add(raw.id);

  if (typeof raw.status !== 'string' || !VALID_STATUSES.has(raw.status as NoteStatus)) {
    throw new Error(`Invalid snapshot: ${ctx}.status is invalid.`);
  }

  if (
    typeof raw.pinned !== 'boolean' ||
    typeof raw.archived !== 'boolean' ||
    typeof raw.trashed !== 'boolean'
  ) {
    throw new Error(`Invalid snapshot: ${ctx} boolean flags are malformed.`);
  }

  if (!Array.isArray(raw.labels) || raw.labels.length > MAX_LABELS_PER_NOTE) {
    throw new Error(`Invalid snapshot: ${ctx}.labels is malformed or too large.`);
  }
  const labels = raw.labels.map((lbl, lblIdx) =>
    assertBoundedString(lbl, `${ctx}.labels[${lblIdx}]`, MAX_ID_LENGTH),
  );

  if (
    !Array.isArray(raw.checklist) ||
    raw.checklist.length > MAX_CHECKLIST_ITEMS
  ) {
    throw new Error(
      `Invalid snapshot: ${ctx}.checklist is malformed or too large.`,
    );
  }
  const seenItemIds = new Set<string>();
  const checklist = raw.checklist.map((item, itemIdx) =>
    validateChecklistItem(item, ctx, itemIdx, seenItemIds),
  );

  let effortMinutes: number | undefined;
  if (raw.effortMinutes !== undefined) {
    if (
      typeof raw.effortMinutes !== 'number' ||
      !Number.isFinite(raw.effortMinutes) ||
      raw.effortMinutes < 0 ||
      raw.effortMinutes > 1_000_000
    ) {
      throw new Error(`Invalid snapshot: ${ctx}.effortMinutes is invalid.`);
    }
    effortMinutes = raw.effortMinutes;
  }

  let groupId: string | undefined;
  if (raw.groupId !== undefined) {
    if (!isSafeIdentifier(raw.groupId)) {
      throw new Error(`Invalid snapshot: ${ctx}.groupId is unsafe.`);
    }
    if (validGroupIds.has(raw.groupId)) {
      groupId = raw.groupId;
    }
  }

  const note: NoteNode = {
    id: raw.id,
    title: assertBoundedString(raw.title, `${ctx}.title`, MAX_TITLE_LENGTH),
    body: assertBoundedString(raw.body, `${ctx}.body`, MAX_BODY_LENGTH),
    checklist,
    color: validateColor(raw.color, ctx),
    labels,
    pinned: raw.pinned,
    archived: raw.archived,
    trashed: raw.trashed,
    status: raw.status as NoteStatus,
    position: validatePosition(raw.position, ctx),
    createdAt: assertBoundedString(raw.createdAt, `${ctx}.createdAt`, MAX_ID_LENGTH),
    updatedAt: assertBoundedString(raw.updatedAt, `${ctx}.updatedAt`, MAX_ID_LENGTH),
  };
  if (effortMinutes !== undefined) {
    note.effortMinutes = effortMinutes;
  }
  if (groupId !== undefined) {
    note.groupId = groupId;
  }
  return note;
}

function validateEdge(
  raw: unknown,
  index: number,
  seenEdgeIds: Set<string>,
  validNoteIds: ReadonlySet<string>,
): NoteEdge {
  const ctx = `edges[${index}]`;
  if (!isPlainRecord(raw)) {
    throw new Error(`Invalid snapshot: ${ctx} must be an object.`);
  }
  if (!isSafeIdentifier(raw.id)) {
    throw new Error(`Invalid snapshot: ${ctx}.id is missing or unsafe.`);
  }
  if (seenEdgeIds.has(raw.id)) {
    throw new Error(`Invalid snapshot: duplicate edge id "${raw.id}".`);
  }
  seenEdgeIds.add(raw.id);

  if (
    !isSafeIdentifier(raw.sourceId) ||
    !isSafeIdentifier(raw.targetId) ||
    !validNoteIds.has(raw.sourceId) ||
    !validNoteIds.has(raw.targetId)
  ) {
    throw new Error(`Invalid snapshot: ${ctx} references unknown note IDs.`);
  }
  if (raw.sourceId === raw.targetId) {
    throw new Error(`Invalid snapshot: ${ctx} cannot reference itself.`);
  }
  if (
    typeof raw.relation !== 'string' ||
    !VALID_RELATIONS.has(raw.relation as EdgeRelation)
  ) {
    throw new Error(`Invalid snapshot: ${ctx}.relation is invalid.`);
  }

  const edge: NoteEdge = {
    id: raw.id,
    sourceId: raw.sourceId,
    targetId: raw.targetId,
    relation: raw.relation as EdgeRelation,
  };
  if (raw.label !== undefined) {
    edge.label = assertBoundedString(raw.label, `${ctx}.label`, MAX_TITLE_LENGTH);
  }
  return edge;
}

/**
 * Deeply validates an untrusted parsed snapshot object and returns a clean,
 * allowlisted `BoardSnapshot` free of unknown keys, malformed types, or unbounded collections.
 */
export function validateImportedSnapshot(raw: unknown): BoardSnapshot {
  if (!isPlainRecord(raw) || raw.schemaVersion !== 1) {
    throw new Error('Invalid snapshot: expected schemaVersion 1.');
  }
  if (!isPlainRecord(raw.board)) {
    throw new Error('Invalid snapshot: missing board object.');
  }

  const rawBoard = raw.board;
  if (!isSafeIdentifier(rawBoard.id)) {
    throw new Error('Invalid snapshot: board.id is missing or unsafe.');
  }

  const title = assertBoundedString(rawBoard.title, 'board.title', MAX_TITLE_LENGTH);
  const description =
    rawBoard.description !== undefined
      ? assertBoundedString(
          rawBoard.description,
          'board.description',
          MAX_BODY_LENGTH,
        )
      : undefined;

  if (
    typeof rawBoard.activeView !== 'string' ||
    !VALID_VIEWS.has(rawBoard.activeView as WorkspaceView)
  ) {
    throw new Error('Invalid snapshot: board.activeView is invalid.');
  }

  const createdAt = assertBoundedString(
    rawBoard.createdAt,
    'board.createdAt',
    MAX_ID_LENGTH,
  );
  const updatedAt = assertBoundedString(
    rawBoard.updatedAt,
    'board.updatedAt',
    MAX_ID_LENGTH,
  );

  if (!Array.isArray(rawBoard.groups) || rawBoard.groups.length > MAX_BOARD_GROUPS) {
    throw new Error('Invalid snapshot: board.groups is malformed or exceeds limit.');
  }
  if (!Array.isArray(rawBoard.notes) || rawBoard.notes.length > MAX_BOARD_NOTES) {
    throw new Error('Invalid snapshot: board.notes is malformed or exceeds limit.');
  }
  if (!Array.isArray(raw.edges) || raw.edges.length > MAX_BOARD_EDGES) {
    throw new Error('Invalid snapshot: edges is malformed or exceeds limit.');
  }

  const seenGroupIds = new Set<string>();
  const groups = rawBoard.groups.map((grp, idx) =>
    validateGroup(grp, idx, seenGroupIds),
  );

  const seenNoteIds = new Set<string>();
  const notes = rawBoard.notes.map((note, idx) =>
    validateNote(note, idx, seenNoteIds, seenGroupIds),
  );

  const seenEdgeIds = new Set<string>();
  const edges = raw.edges.map((edge, idx) =>
    validateEdge(edge, idx, seenEdgeIds, seenNoteIds),
  );

  const cleanBoard: Board = {
    id: rawBoard.id,
    title,
    notes,
    groups,
    activeView: rawBoard.activeView as WorkspaceView,
    createdAt,
    updatedAt,
  };
  if (description !== undefined) {
    cleanBoard.description = description;
  }

  return {
    board: cleanBoard,
    edges,
    schemaVersion: 1,
  };
}

/**
 * Enforces byte limits before JSON.parse and runs deep schema validation.
 */
export function parseAndValidateSnapshotJson(rawJson: string): BoardSnapshot {
  if (UTF8_ENCODER.encode(rawJson).byteLength > MAX_IMPORT_BYTES) {
    throw new Error('Snapshot JSON exceeds maximum allowed size (5 MB).');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Invalid JSON format.');
  }

  return validateImportedSnapshot(parsed);
}
