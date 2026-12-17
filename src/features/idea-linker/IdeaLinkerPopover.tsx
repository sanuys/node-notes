import { useMemo, useState, type CSSProperties } from 'react';
import { ArrowRight, EyeOff, Link2, RotateCcw, Sparkles, X } from 'lucide-react';
import type { EdgeRelation } from '../../types/graph.ts';
import { suggestIdeaLinks } from '../../core/graph/ideaLinker.ts';
import { useWorkspaceStore } from '../../store/useWorkspaceStore.ts';
import { EDGE_RELATION_OPTIONS, getRelationLabel } from '../keep-grid/noteMeta.ts';
import { announceLive } from '../../lib/webPlatform.ts';
import './idea-linker.css';

export interface IdeaLinkerPopoverProps {
  className?: string;
}

const IDEA_LINKER_POPOVER_ID = 'idea-linker-popover';
const IDEA_LINKER_ANCHOR_NAME = '--idea-linker-anchor';

export function IdeaLinkerPopover({ className }: IdeaLinkerPopoverProps) {
  const notes = useWorkspaceStore((state) => state.board.notes);
  const edges = useWorkspaceStore((state) => state.edges);
  const connectNotes = useWorkspaceStore((state) => state.connectNotes);

  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [relationOverrides, setRelationOverrides] = useState<
    Record<string, EdgeRelation>
  >({});

  const suggestions = useMemo(
    () => suggestIdeaLinks(notes, edges),
    [notes, edges],
  );

  const noteTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const note of notes) {
      map.set(note.id, note.title.trim() || '(ไม่มีหัวข้อ)');
    }
    return map;
  }, [notes]);

  const dismissedSet = useMemo(() => new Set(dismissedIds), [dismissedIds]);

  const visibleSuggestions = useMemo(
    () => suggestions.filter((item) => !dismissedSet.has(item.id)),
    [suggestions, dismissedSet],
  );

  const hiddenCount = suggestions.length - visibleSuggestions.length;

  const handleRelationChange = (suggestionId: string, relation: EdgeRelation) => {
    setRelationOverrides((prev) => ({
      ...prev,
      [suggestionId]: relation,
    }));
  };

  const handleConnect = (
    suggestionId: string,
    sourceId: string,
    targetId: string,
    defaultRelation: EdgeRelation,
  ) => {
    const chosenRelation = relationOverrides[suggestionId] ?? defaultRelation;
    connectNotes(sourceId, targetId, chosenRelation);

    const sourceTitle = noteTitleMap.get(sourceId) ?? sourceId;
    const targetTitle = noteTitleMap.get(targetId) ?? targetId;
    announceLive(
      `เชื่อม "${sourceTitle}" ไปยัง "${targetTitle}" แบบ ${getRelationLabel(chosenRelation)} แล้ว`,
    );
  };

  const handleDismiss = (suggestionId: string) => {
    setDismissedIds((prev) =>
      prev.includes(suggestionId) ? prev : [...prev, suggestionId],
    );
    announceLive('ซ่อนคำแนะนำการเชื่อมโยงนี้แล้ว');
  };

  const handleResetDismissed = () => {
    setDismissedIds([]);
    announceLive('แสดงคำแนะนำการเชื่อมโยงที่ซ่อนไว้ทั้งหมดแล้ว');
  };

  return (
    <div className="idea-linker-wrap">
      <button
        type="button"
        className={
          className
            ? `${className} idea-linker-trigger`
            : 'action-button idea-linker-trigger'
        }
        popoverTarget={IDEA_LINKER_POPOVER_ID}
        style={{ anchorName: IDEA_LINKER_ANCHOR_NAME } as CSSProperties}
        aria-label={`เชื่อมไอเดียอัตโนมัติ (${visibleSuggestions.length} คำแนะนำ)`}
        title="แนะนำการเชื่อมโยงโน้ตที่เกี่ยวข้อง"
      >
        <Sparkles size={16} aria-hidden="true" />
        <span>เชื่อมไอเดีย</span>
        <span
          className="idea-linker-badge"
          data-empty={visibleSuggestions.length === 0 ? 'true' : 'false'}
        >
          {visibleSuggestions.length}
        </span>
      </button>

      <div
        id={IDEA_LINKER_POPOVER_ID}
        popover="auto"
        className="anchored-overlay idea-linker-popover"
        style={{ positionAnchor: IDEA_LINKER_ANCHOR_NAME } as CSSProperties}
        aria-label="คำแนะนำการเชื่อมโยงไอเดีย"
      >
        <header className="idea-linker-header">
          <div className="idea-linker-title-group">
            <Sparkles size={16} aria-hidden="true" />
            <span className="idea-linker-title">เชื่อมไอเดียอัตโนมัติ</span>
          </div>
          <button
            type="button"
            className="idea-linker-close-button"
            popoverTarget={IDEA_LINKER_POPOVER_ID}
            popoverTargetAction="hide"
            aria-label="ปิดหน้าต่างแนะนำการเชื่อมไอเดีย"
          >
            <X size={14} aria-hidden="true" />
            <span>ปิด</span>
          </button>
        </header>

        <p className="idea-linker-desc">
          วิเคราะห์โน้ตที่ยังไม่เชื่อมกันจากคำสำคัญภาษาไทย/อังกฤษ ป้ายกำกับ
          และกลุ่มเดียวกันแบบ Local-First
        </p>

        {visibleSuggestions.length === 0 ? (
          <p className="idea-linker-empty">
            {hiddenCount > 0
              ? 'ซ่อนคำแนะนำทั้งหมดไว้ชั่วคราว กดรีเซ็ตเพื่อดูรายการเดิมอีกครั้ง'
              : 'ยังไม่พบคู่โน้ตที่ยังไม่เชื่อมโยงและมีหัวข้อสอดคล้องกันเพิ่มเติม'}
          </p>
        ) : (
          <ul className="idea-linker-list scroller">
            {visibleSuggestions.map((suggestion) => {
              const sourceTitle =
                noteTitleMap.get(suggestion.sourceId) ?? suggestion.sourceId;
              const targetTitle =
                noteTitleMap.get(suggestion.targetId) ?? suggestion.targetId;
              const chosenRelation =
                relationOverrides[suggestion.id] ?? suggestion.relation;

              return (
                <li key={suggestion.id} className="idea-linker-item">
                  <div className="idea-linker-pair">
                    <span className="idea-linker-node-title">{sourceTitle}</span>
                    <ArrowRight
                      size={14}
                      className="idea-linker-arrow"
                      aria-hidden="true"
                    />
                    <span className="idea-linker-node-title">{targetTitle}</span>
                  </div>

                  {suggestion.reasons.length > 0 ? (
                    <ul className="idea-linker-reasons" aria-label="เหตุผลที่แนะนำ">
                      {suggestion.reasons.map((reason) => (
                        <li key={reason} className="idea-linker-reason-chip">
                          {reason}
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  <div className="idea-linker-controls">
                    <select
                      className="idea-linker-select"
                      aria-label={`ประเภทความสัมพันธ์ระหว่าง ${sourceTitle} และ ${targetTitle}`}
                      value={chosenRelation}
                      onChange={(event) =>
                        handleRelationChange(
                          suggestion.id,
                          event.target.value as EdgeRelation,
                        )
                      }
                    >
                      {EDGE_RELATION_OPTIONS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      className="idea-linker-connect-button"
                      onClick={() =>
                        handleConnect(
                          suggestion.id,
                          suggestion.sourceId,
                          suggestion.targetId,
                          suggestion.relation,
                        )
                      }
                    >
                      <Link2 size={14} aria-hidden="true" />
                      <span>เชื่อมเลย</span>
                    </button>

                    <button
                      type="button"
                      className="idea-linker-dismiss-button"
                      onClick={() => handleDismiss(suggestion.id)}
                      aria-label={`ซ่อนคำแนะนำเชื่อม ${sourceTitle} กับ ${targetTitle}`}
                    >
                      <EyeOff size={14} aria-hidden="true" />
                      <span>ซ่อน</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {hiddenCount > 0 ? (
          <footer className="idea-linker-footer">
            <button
              type="button"
              className="idea-linker-reset-button"
              onClick={handleResetDismissed}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>แสดงที่ซ่อนไว้ ({hiddenCount})</span>
            </button>
          </footer>
        ) : null}
      </div>
    </div>
  );
}
