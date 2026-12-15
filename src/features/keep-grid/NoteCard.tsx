import {
  Archive,
  ArchiveRestore,
  Clock,
  Link2,
  Pencil,
  Pin,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { EdgeRelation, NoteEdge } from '../../types/graph.ts';
import type { NoteColor, NoteNode } from '../../types/note.ts';
import { announceLive } from '../../lib/webPlatform.ts';
import { ColorPickerPopover } from './ColorPickerPopover.tsx';
import { ConnectNotePopover } from './ConnectNotePopover.tsx';
import {
  getColorLabel,
  getRelationLabel,
  getStatusLabel,
  toAnchorIdent,
} from './noteMeta.ts';

interface NoteCardProps {
  note: NoteNode;
  allNotes: readonly NoteNode[];
  edges: readonly NoteEdge[];
  isSelected: boolean;
  isStartHere: boolean;
  isRecommendedFirst: boolean;
  onOpenEditor: (noteId: string) => void;
  onToggleChecklistItem: (noteId: string, itemId: string) => void;
  onChangeColor: (noteId: string, color: NoteColor) => void;
  onTogglePin: (noteId: string) => void;
  onArchive: (noteId: string, archived: boolean) => void;
  onTrash: (noteId: string, trashed: boolean) => void;
  onDeletePermanently: (noteId: string) => void;
  onConnect: (sourceId: string, targetId: string, relation: EdgeRelation) => void;
  onRemoveEdge: (edgeId: string) => void;
}

const MAX_CARD_CHECKLIST = 6;

export function NoteCard({
  note,
  allNotes,
  edges,
  isSelected,
  isStartHere,
  isRecommendedFirst,
  onOpenEditor,
  onToggleChecklistItem,
  onChangeColor,
  onTogglePin,
  onArchive,
  onTrash,
  onDeletePermanently,
  onConnect,
  onRemoveEdge,
}: NoteCardProps) {
  const noteEdges = edges.filter(
    (edge) => edge.sourceId === note.id || edge.targetId === note.id,
  );
  const visibleChecklist = note.checklist.slice(0, MAX_CARD_CHECKLIST);
  const hiddenChecklistCount = Math.max(
    0,
    note.checklist.length - visibleChecklist.length,
  );

  const noteDisplayTitle = note.title.trim() || '(ไม่มีหัวข้อ)';
  const colorPopoverId = `card-color-${note.id}`;
  const connectPopoverId = `card-connect-${note.id}`;

  return (
    <article
      className="note-card"
      data-color={note.color}
      data-selected={isSelected ? 'true' : 'false'}
      data-pinned={note.pinned ? 'true' : 'false'}
      aria-label={noteDisplayTitle}
    >
      <div className="note-card-header">
        <button
          type="button"
          className="note-card-title-button"
          onClick={() => onOpenEditor(note.id)}
          aria-label={`เปิดแก้ไขโน้ต ${noteDisplayTitle}`}
        >
          <h3 className="note-card-title">{noteDisplayTitle}</h3>
        </button>

        {!note.trashed && (
          <button
            type="button"
            className="card-icon-button"
            aria-pressed={note.pinned}
            data-active={note.pinned ? 'true' : 'false'}
            onClick={() => {
              onTogglePin(note.id);
              announceLive(
                note.pinned
                  ? `เลิกปักหมุด "${noteDisplayTitle}" แล้ว`
                  : `ปักหมุด "${noteDisplayTitle}" แล้ว`,
              );
            }}
            aria-label={note.pinned ? 'เลิกปักหมุด' : 'ปักหมุด'}
            title={note.pinned ? 'เลิกปักหมุด' : 'ปักหมุด'}
          >
            <Pin size={15} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="note-card-badges">
        {isRecommendedFirst && (
          <span className="note-badge badge-recommended">#1 Recommended</span>
        )}
        {isStartHere && (
          <span className="note-badge badge-start-here">🚀 Start Here</span>
        )}
        <span className="note-badge badge-status" data-status={note.status}>
          {getStatusLabel(note.status)}
        </span>
        {typeof note.effortMinutes === 'number' && note.effortMinutes > 0 && (
          <span className="note-badge badge-meta">
            <Clock size={12} aria-hidden="true" />
            <span>{note.effortMinutes} นาที</span>
          </span>
        )}
        {noteEdges.length > 0 && (
          <span
            className="note-badge badge-meta"
            title={`เชื่อมโยง ${noteEdges.length} เส้น`}
          >
            <Link2 size={12} aria-hidden="true" />
            <span>{noteEdges.length} เชื่อมโยง</span>
          </span>
        )}
      </div>

      {note.body.trim().length > 0 && (
        <button
          type="button"
          className="note-card-body-button"
          onClick={() => onOpenEditor(note.id)}
          aria-label={`อ่านและแก้ไขเนื้อหา ${noteDisplayTitle}`}
        >
          <p className="note-card-body">{note.body}</p>
        </button>
      )}

      {visibleChecklist.length > 0 && (
        <ul className="note-card-checklist" aria-label="เช็กลิสต์">
          {visibleChecklist.map((item) => (
            <li key={item.id} className="note-card-checklist-item">
              <label className="checklist-item-label">
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => {
                    onToggleChecklistItem(note.id, item.id);
                    announceLive(
                      `${item.checked ? 'ยกเลิกติ๊ก' : 'ติ๊กถูก'} "${item.text}"`,
                    );
                  }}
                />
                <span data-checked={item.checked ? 'true' : 'false'}>
                  {item.text}
                </span>
              </label>
            </li>
          ))}
          {hiddenChecklistCount > 0 && (
            <li className="note-card-checklist-more">
              <button
                type="button"
                className="inline-link-button"
                onClick={() => onOpenEditor(note.id)}
              >
                + อีก {hiddenChecklistCount} รายการ
              </button>
            </li>
          )}
        </ul>
      )}

      {note.labels.length > 0 && (
        <ul className="note-card-labels" aria-label="ป้ายกำกับ">
          {note.labels.map((lbl) => (
            <li key={lbl} className="label-chip">
              #{lbl}
            </li>
          ))}
        </ul>
      )}

      <footer className="note-card-actions" aria-label="การจัดการโน้ต">
        <button
          type="button"
          className="card-icon-button"
          onClick={() => onOpenEditor(note.id)}
          aria-label={`แก้ไข "${noteDisplayTitle}"`}
          title="แก้ไขโน้ต"
        >
          <Pencil size={15} aria-hidden="true" />
        </button>

        {!note.trashed ? (
          <>
            <ColorPickerPopover
              popoverId={colorPopoverId}
              anchorName={toAnchorIdent(`card-color-${note.id}`)}
              currentColor={note.color}
              onSelectColor={(color) => {
                onChangeColor(note.id, color);
                announceLive(
                  `เปลี่ยนสี "${noteDisplayTitle}" เป็น ${getColorLabel(color)}`,
                );
              }}
            />

            <ConnectNotePopover
              note={note}
              allNotes={allNotes}
              edges={edges}
              popoverId={connectPopoverId}
              anchorName={toAnchorIdent(`card-connect-${note.id}`)}
              onConnect={(targetId, relation) => {
                onConnect(note.id, targetId, relation);
                const targetTitle =
                  allNotes.find((n) => n.id === targetId)?.title.trim() ||
                  targetId;
                announceLive(
                  `เชื่อม "${noteDisplayTitle}" (${getRelationLabel(relation)}) ไปยัง "${targetTitle}" แล้ว`,
                );
              }}
              onRemoveEdge={(edgeId) => {
                onRemoveEdge(edgeId);
                announceLive(`ลบเส้นเชื่อมของ "${noteDisplayTitle}" แล้ว`);
              }}
            />

            <button
              type="button"
              className="card-icon-button"
              onClick={() => {
                onArchive(note.id, !note.archived);
                announceLive(
                  note.archived
                    ? `นำ "${noteDisplayTitle}" ออกจากคลังเก็บแล้ว`
                    : `เก็บ "${noteDisplayTitle}" เข้าคลังแล้ว`,
                );
              }}
              aria-label={note.archived ? 'นำออกจากคลังเก็บ' : 'เก็บเข้าคลัง'}
              title={note.archived ? 'นำออกจากคลังเก็บ' : 'เก็บเข้าคลัง'}
            >
              {note.archived ? (
                <ArchiveRestore size={15} aria-hidden="true" />
              ) : (
                <Archive size={15} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              className="card-icon-button"
              onClick={() => {
                onTrash(note.id, true);
                announceLive(`ย้าย "${noteDisplayTitle}" ลงถังขยะแล้ว`);
              }}
              aria-label={`ย้าย "${noteDisplayTitle}" ลงถังขยะ`}
              title="ย้ายลงถังขยะ"
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="card-icon-button"
              onClick={() => {
                onTrash(note.id, false);
                announceLive(`กู้คืน "${noteDisplayTitle}" แล้ว`);
              }}
              aria-label={`กู้คืน "${noteDisplayTitle}"`}
              title="กู้คืนโน้ต"
            >
              <RotateCcw size={15} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="card-icon-button danger-icon-button"
              onClick={() => {
                onDeletePermanently(note.id);
                announceLive(`ลบ "${noteDisplayTitle}" ถาวรแล้ว`);
              }}
              aria-label={`ลบ "${noteDisplayTitle}" ถาวร`}
              title="ลบถาวร"
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </>
        )}
      </footer>
    </article>
  );
}
