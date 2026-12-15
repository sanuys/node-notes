import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { Check, CheckSquare, Pencil, RotateCcw } from 'lucide-react';
import type { NoteNode } from '../../types/note.ts';
import { useWorkspaceStore } from '../../store/useWorkspaceStore.ts';
import { announceLive } from '../../lib/webPlatform.ts';
import { getStatusLabel } from '../keep-grid/noteMeta.ts';

export interface NoteFlowNodeData extends Record<string, unknown> {
  note: NoteNode;
  stageIndex: number | null;
  isStartHere: boolean;
  isRecommendedFirst: boolean;
  isCriticalPath: boolean;
  isCycleNode: boolean;
  highlightInsights: boolean;
  isDimmed: boolean;
}

export type NoteFlowNodeType = Node<NoteFlowNodeData, 'note'>;

export function NoteFlowNode({ data, selected }: NodeProps<NoteFlowNodeType>) {
  const setEditingNoteId = useWorkspaceStore((state) => state.setEditingNoteId);
  const setSelectedNoteId = useWorkspaceStore((state) => state.setSelectedNoteId);
  const updateNote = useWorkspaceStore((state) => state.updateNote);

  const {
    note,
    stageIndex,
    isStartHere,
    isRecommendedFirst,
    isCriticalPath,
    isCycleNode,
    highlightInsights,
    isDimmed,
  } = data;

  const displayTitle = note.title.trim() || '(ไม่มีหัวข้อ)';
  const totalChecklist = note.checklist.length;
  const doneChecklist = note.checklist.filter((item) => item.checked).length;
  const isDone = note.status === 'done';

  const handleOpenEditor = () => {
    setSelectedNoteId(note.id);
    setEditingNoteId(note.id);
  };

  const handleToggleDone = () => {
    const nextStatus = isDone ? 'todo' : 'done';
    updateNote(note.id, { status: nextStatus });
    announceLive(
      nextStatus === 'done'
        ? `ทำเครื่องหมายโน้ต "${displayTitle}" ว่าเสร็จแล้ว`
        : `เปลี่ยนสถานะโน้ต "${displayTitle}" กลับเป็นต้องทำ`,
    );
  };

  return (
    <article
      className="canvas-node"
      data-color={note.color}
      data-selected={selected ? 'true' : 'false'}
      data-critical={highlightInsights && isCriticalPath ? 'true' : 'false'}
      data-cycle={isCycleNode ? 'true' : 'false'}
      data-dimmed={isDimmed ? 'true' : 'false'}
      data-done={isDone ? 'true' : 'false'}
      aria-label={`โน้ต ${displayTitle} สถานะ ${getStatusLabel(note.status)}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="canvas-handle"
        aria-label={`จุดรับเส้นเชื่อมเข้า ${displayTitle}`}
      />

      <header className="canvas-node-header">
        <h2 className="canvas-node-title">{displayTitle}</h2>
        <div className="canvas-node-actions">
          <button
            type="button"
            className="nodrag nopan canvas-node-btn"
            onClick={handleToggleDone}
            aria-pressed={isDone}
            aria-label={
              isDone
                ? `เปลี่ยนสถานะ ${displayTitle} เป็นต้องทำ`
                : `ทำเครื่องหมาย ${displayTitle} ว่าเสร็จแล้ว`
            }
            title={isDone ? 'ย้อนกลับเป็นต้องทำ' : 'ทำเครื่องหมายว่าเสร็จแล้ว'}
          >
            {isDone ? (
              <RotateCcw size={13} aria-hidden="true" />
            ) : (
              <Check size={13} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            className="nodrag nopan canvas-node-btn"
            onClick={handleOpenEditor}
            aria-label={`แก้ไขโน้ต ${displayTitle}`}
            title="แก้ไขโน้ต"
          >
            <Pencil size={13} aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="canvas-node-badges">
        <span className="canvas-badge canvas-badge-status" data-status={note.status}>
          {getStatusLabel(note.status)}
        </span>
        {stageIndex !== null && (
          <span className="canvas-badge canvas-badge-stage">
            Stage {stageIndex + 1}
          </span>
        )}
        {isRecommendedFirst && (
          <span className="canvas-badge canvas-badge-recommended">
            #1 Recommended
          </span>
        )}
        {isStartHere && (
          <span className="canvas-badge canvas-badge-start">
            🚀 Start Here
          </span>
        )}
        {highlightInsights && isCriticalPath && (
          <span className="canvas-badge canvas-badge-critical">
            🔥 Critical Path
          </span>
        )}
        {isCycleNode && (
          <span className="canvas-badge canvas-badge-cycle">
            ⚠️ Cycle
          </span>
        )}
      </div>

      {note.body.trim().length > 0 && (
        <p className="canvas-node-body">{note.body}</p>
      )}

      {totalChecklist > 0 && (
        <div className="canvas-node-checklist">
          <CheckSquare size={13} aria-hidden="true" />
          <span>
            เช็กลิสต์ {doneChecklist}/{totalChecklist}
          </span>
        </div>
      )}

      {note.labels.length > 0 && (
        <div className="canvas-node-labels">
          {note.labels.slice(0, 3).map((label) => (
            <span key={label} className="canvas-label-chip">
              #{label}
            </span>
          ))}
          {note.labels.length > 3 && (
            <span className="canvas-label-chip">+{note.labels.length - 3}</span>
          )}
        </div>
      )}

      <Handle
        type="source"
        position={Position.Right}
        className="canvas-handle"
        aria-label={`จุดลากเส้นเชื่อมออก ${displayTitle}`}
      />
    </article>
  );
}
