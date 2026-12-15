import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, Link2, Trash2 } from 'lucide-react';
import type { EdgeRelation, NoteEdge } from '../../types/graph.ts';
import type { NoteNode } from '../../types/note.ts';
import { EDGE_RELATION_OPTIONS, getRelationLabel } from './noteMeta.ts';

interface ConnectNotePopoverProps {
  note: NoteNode;
  allNotes: readonly NoteNode[];
  edges: readonly NoteEdge[];
  popoverId: string;
  anchorName: string;
  onConnect: (targetId: string, relation: EdgeRelation) => void;
  onRemoveEdge: (edgeId: string) => void;
  showLabel?: boolean;
  className?: string;
}

export function ConnectNotePopover({
  note,
  allNotes,
  edges,
  popoverId,
  anchorName,
  onConnect,
  onRemoveEdge,
  showLabel = false,
  className,
}: ConnectNotePopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const [relation, setRelation] = useState<EdgeRelation>('depends_on');
  const [selectedTargetId, setSelectedTargetId] = useState<string>('');

  const candidateTargets = useMemo(
    () =>
      allNotes.filter(
        (candidate) =>
          candidate.id !== note.id && !candidate.archived && !candidate.trashed,
      ),
    [allNotes, note.id],
  );

  const noteTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of allNotes) {
      map.set(item.id, item.title.trim() || '(ไม่มีหัวข้อ)');
    }
    return map;
  }, [allNotes]);

  const relatedEdges = useMemo(
    () =>
      edges.filter(
        (edge) => edge.sourceId === note.id || edge.targetId === note.id,
      ),
    [edges, note.id],
  );

  const effectiveTargetId = candidateTargets.some((t) => t.id === selectedTargetId)
    ? selectedTargetId
    : (candidateTargets[0]?.id ?? '');

  const handleCreateConnection = () => {
    if (!effectiveTargetId) return;
    onConnect(effectiveTargetId, relation);
  };

  return (
    <div className="popover-trigger-wrap">
      <button
        type="button"
        className={className ?? 'card-icon-button'}
        popoverTarget={popoverId}
        aria-label={`เชื่อมโยงโน้ต (Connect to…) — เชื่อมอยู่ ${relatedEdges.length} เส้น`}
        title="Connect to…"
        style={{ anchorName } as CSSProperties}
      >
        <Link2 size={16} aria-hidden="true" />
        {showLabel ? <span>Connect to…</span> : null}
      </button>

      <div
        ref={popoverRef}
        id={popoverId}
        popover="auto"
        className="anchored-overlay connect-popover"
        style={{ positionAnchor: anchorName } as CSSProperties}
        aria-label="Connect to… เชื่อมโยงโน้ต"
      >
        <div className="popover-header">
          <span className="popover-title">Connect to…</span>
          <button
            type="button"
            className="popover-close-button"
            popoverTarget={popoverId}
            popoverTargetAction="hide"
            aria-label="ปิดหน้าต่างเชื่อมโน้ต"
          >
            ปิด
          </button>
        </div>

        {candidateTargets.length === 0 ? (
          <p className="popover-empty">
            ยังไม่มีโน้ตอื่นที่ใช้งานอยู่สำหรับเชื่อมโยง
          </p>
        ) : (
          <div className="connect-form">
            <label className="connect-field">
              <span className="connect-field-label">ประเภทความสัมพันธ์</span>
              <select
                value={relation}
                onChange={(event) => setRelation(event.target.value as EdgeRelation)}
              >
                {EDGE_RELATION_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="connect-field">
              <span className="connect-field-label">เชื่อมไปยังโน้ต</span>
              <select
                value={effectiveTargetId}
                onChange={(event) => setSelectedTargetId(event.target.value)}
              >
                {candidateTargets.map((target) => (
                  <option key={target.id} value={target.id}>
                    {target.title.trim() || '(ไม่มีหัวข้อ)'}
                  </option>
                ))}
              </select>
            </label>

            <p className="connect-hint">
              {EDGE_RELATION_OPTIONS.find((item) => item.id === relation)?.description}
            </p>

            <button
              type="button"
              className="connect-submit-button"
              onClick={handleCreateConnection}
              disabled={!effectiveTargetId}
            >
              <ArrowRight size={15} aria-hidden="true" />
              <span>สร้างเส้นเชื่อม</span>
            </button>
          </div>
        )}

        <div className="connect-existing">
          <span className="connect-field-label">
            เส้นเชื่อมปัจจุบัน ({relatedEdges.length})
          </span>
          {relatedEdges.length === 0 ? (
            <p className="popover-empty">ยังไม่มีเส้นเชื่อมกับโน้ตอื่น</p>
          ) : (
            <ul className="connect-edge-list">
              {relatedEdges.map((edge) => {
                const isOutgoing = edge.sourceId === note.id;
                const peerId = isOutgoing ? edge.targetId : edge.sourceId;
                const peerTitle = noteTitleMap.get(peerId) ?? peerId;
                return (
                  <li key={edge.id} className="connect-edge-item">
                    <div className="connect-edge-info">
                      <span className="connect-edge-relation">
                        {isOutgoing ? '→' : '←'} {getRelationLabel(edge.relation)}
                      </span>
                      <span className="connect-edge-peer">{peerTitle}</span>
                    </div>
                    <button
                      type="button"
                      className="card-icon-button"
                      onClick={() => onRemoveEdge(edge.id)}
                      aria-label={`ลบเส้นเชื่อมกับ ${peerTitle}`}
                      title="ลบเส้นเชื่อม"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
