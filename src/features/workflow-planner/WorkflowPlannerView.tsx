import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileText,
  FilterX,
  Flame,
  Lightbulb,
  Network,
  Pencil,
  Pin,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { NoteNode, NoteStatus } from '../../types/note.ts';
import type { NoteEdge } from '../../types/graph.ts';
import { useWorkspaceStore } from '../../store/useWorkspaceStore.ts';
import { exportWorkflowToMarkdown } from '../../core/export/markdownExporter.ts';
import { announceLive, withViewTransition } from '../../lib/webPlatform.ts';
import {
  NOTE_STATUS_OPTIONS,
  getRelationLabel,
  getStatusLabel,
} from '../keep-grid/noteMeta.ts';
import './workflow-planner.css';

function getNoteDisplayTitle(note: NoteNode): string {
  return note.title.trim() || '(ไม่มีหัวข้อ)';
}

function matchesSearchQuery(note: NoteNode, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  if (note.title.toLowerCase().includes(normalizedQuery)) return true;
  if (note.body.toLowerCase().includes(normalizedQuery)) return true;
  if (note.labels.some((lbl) => lbl.toLowerCase().includes(normalizedQuery))) {
    return true;
  }
  return note.checklist.some((item) =>
    item.text.toLowerCase().includes(normalizedQuery),
  );
}

function buildTodoFilename(boardTitle: string): string {
  const slug = boardTitle
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || 'workspace'}-TODO.md`;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  if (typeof document === 'undefined') return false;

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.insetBlockStart = '-9999px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return copied;
}

export function WorkflowPlannerView() {
  const board = useWorkspaceStore((state) => state.board);
  const edges = useWorkspaceStore((state) => state.edges);
  const analysis = useWorkspaceStore((state) => state.analysis);
  const filters = useWorkspaceStore((state) => state.filters);

  const setActiveView = useWorkspaceStore((state) => state.setActiveView);
  const setEditingNoteId = useWorkspaceStore((state) => state.setEditingNoteId);
  const setSelectedNoteId = useWorkspaceStore((state) => state.setSelectedNoteId);
  const setFilters = useWorkspaceStore((state) => state.setFilters);
  const updateNote = useWorkspaceStore((state) => state.updateNote);
  const removeEdge = useWorkspaceStore((state) => state.removeEdge);

  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== undefined) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const normalizedQuery = filters.query.trim().toLowerCase();

  const noteMap = useMemo(
    () => new Map<string, NoteNode>(board.notes.map((n) => [n.id, n])),
    [board.notes],
  );

  const edgeMap = useMemo(
    () => new Map<string, NoteEdge>(edges.map((e) => [e.id, e])),
    [edges],
  );

  const criticalPathSet = useMemo(
    () => new Set<string>(analysis.criticalPathIds),
    [analysis.criticalPathIds],
  );

  const startHereSet = useMemo(
    () => new Set<string>(analysis.startHereIds),
    [analysis.startHereIds],
  );

  const markdown = useMemo(
    () => exportWorkflowToMarkdown(board.title, board.notes, analysis),
    [board.title, board.notes, analysis],
  );

  const recommendedMeta = analysis.startCandidates[0] ?? null;
  const recommendedNote =
    analysis.recommendedFirstId !== null
      ? noteMap.get(analysis.recommendedFirstId) ?? null
      : null;

  const showRecommendedHero =
    recommendedNote !== null &&
    recommendedMeta !== null &&
    matchesSearchQuery(recommendedNote, normalizedQuery);

  const otherStartCandidates = useMemo(() => {
    return analysis.startCandidates
      .slice(1)
      .map((candidate) => {
        const note = noteMap.get(candidate.noteId);
        if (!note) return null;
        if (!matchesSearchQuery(note, normalizedQuery)) return null;
        return { candidate, note };
      })
      .filter(
        (
          entry,
        ): entry is {
          candidate: (typeof analysis.startCandidates)[number];
          note: NoteNode;
        } => entry !== null,
      );
  }, [analysis.startCandidates, noteMap, normalizedQuery]);

  const criticalPathDetails = useMemo(() => {
    const nodes = analysis.criticalPathIds
      .map((id) => noteMap.get(id))
      .filter((n): n is NoteNode => n !== undefined);
    const totalMinutes = nodes.reduce((sum, n) => {
      return (
        sum +
        (typeof n.effortMinutes === 'number' && n.effortMinutes > 0
          ? n.effortMinutes
          : 0)
      );
    }, 0);
    return { nodes, totalMinutes };
  }, [analysis.criticalPathIds, noteMap]);

  const visibleStages = useMemo(() => {
    return analysis.stages
      .map((stage) => {
        const notesInStage = stage.noteIds
          .map((id) => noteMap.get(id))
          .filter((n): n is NoteNode => n !== undefined)
          .filter((n) => matchesSearchQuery(n, normalizedQuery));
        return {
          stageIndex: stage.stageIndex,
          totalInStage: stage.noteIds.length,
          notes: notesInStage,
        };
      })
      .filter((stage) =>
        normalizedQuery ? stage.notes.length > 0 : stage.notes.length > 0,
      );
  }, [analysis.stages, noteMap, normalizedQuery]);

  const isolatedIdeas = useMemo(() => {
    return analysis.isolatedIdeaIds
      .map((id) => noteMap.get(id))
      .filter((n): n is NoteNode => n !== undefined)
      .filter((n) => matchesSearchQuery(n, normalizedQuery));
  }, [analysis.isolatedIdeaIds, noteMap, normalizedQuery]);

  const doneNotes = useMemo(() => {
    return board.notes
      .filter((n) => !n.archived && !n.trashed && n.status === 'done')
      .filter((n) => matchesSearchQuery(n, normalizedQuery));
  }, [board.notes, normalizedQuery]);

  const cycleNodes = useMemo(() => {
    return analysis.cycleNodeIds
      .map((id) => noteMap.get(id))
      .filter((n): n is NoteNode => n !== undefined);
  }, [analysis.cycleNodeIds, noteMap]);

  const cycleEdges = useMemo(() => {
    return analysis.cycleEdgeIds
      .map((id) => edgeMap.get(id))
      .filter((e): e is NoteEdge => e !== undefined);
  }, [analysis.cycleEdgeIds, edgeMap]);

  const handleOpenEditor = (noteId: string) => {
    setSelectedNoteId(noteId);
    setEditingNoteId(noteId);
  };

  const handleJumpToCanvas = (noteId?: string) => {
    if (noteId) {
      setSelectedNoteId(noteId);
    }
    withViewTransition(() => {
      setActiveView('canvas');
    }, 'canvas-view-heading');
    announceLive('สลับไปยังมุมมอง Node Canvas');
  };

  const handleChangeStatus = (note: NoteNode, nextStatus: NoteStatus) => {
    if (note.status === nextStatus) return;
    updateNote(note.id, { status: nextStatus });
    announceLive(
      `อัปเดตสถานะ "${getNoteDisplayTitle(note)}" เป็น ${getStatusLabel(nextStatus)}`,
    );
  };

  const handleRemoveCycleEdge = (edge: NoteEdge) => {
    const sourceTitle =
      noteMap.get(edge.sourceId)?.title.trim() || edge.sourceId;
    const targetTitle =
      noteMap.get(edge.targetId)?.title.trim() || edge.targetId;
    removeEdge(edge.id);
    announceLive(`ลบเส้นเชื่อมวนซ้ำระหว่าง "${sourceTitle}" กับ "${targetTitle}" แล้ว`);
  };

  const handleCopyMarkdown = async () => {
    const ok = await copyTextToClipboard(markdown);
    if (copyTimerRef.current !== undefined) {
      clearTimeout(copyTimerRef.current);
    }
    setCopyState(ok ? 'copied' : 'error');
    announceLive(
      ok
        ? 'คัดลอกแผน TODO.md ไปยังคลิปบอร์ดแล้ว'
        : 'ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาคัดลอกจากตัวอย่าง Markdown',
    );
    copyTimerRef.current = setTimeout(() => {
      setCopyState('idle');
      copyTimerRef.current = undefined;
    }, 2200);
  };

  const handleDownloadMarkdown = () => {
    const filename = buildTodoFilename(board.title);
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    announceLive(`ดาวน์โหลดไฟล์ ${filename} แล้ว`);
  };

  const hasAnySearchMatch =
    showRecommendedHero ||
    otherStartCandidates.length > 0 ||
    visibleStages.length > 0 ||
    isolatedIdeas.length > 0 ||
    doneNotes.length > 0;

  return (
    <section
      className="view-panel workflow-planner-view"
      aria-labelledby="workflow-view-heading"
    >
      <div className="workflow-top-bar">
        <div className="view-header">
          <h1 id="workflow-view-heading" tabIndex={-1}>
            Workflow Planner
          </h1>
          <p className="view-lead">
            จัดลำดับงานที่พร้อมเริ่มก่อน-หลัง คำนวณ Critical Path และส่งออกแผนงาน TODO.md
          </p>
        </div>

        <div className="workflow-export-toolbar" role="group" aria-label="ส่งออก TODO.md">
          <button
            type="button"
            className="workflow-btn-primary"
            onClick={() => {
              void handleCopyMarkdown();
            }}
          >
            {copyState === 'copied' ? (
              <Check size={16} aria-hidden="true" />
            ) : (
              <Copy size={16} aria-hidden="true" />
            )}
            <span>
              {copyState === 'copied'
                ? 'คัดลอก TODO.md แล้ว'
                : copyState === 'error'
                  ? 'คัดลอกไม่สำเร็จ'
                  : 'Copy TODO.md'}
            </span>
          </button>

          <button
            type="button"
            className="workflow-btn"
            onClick={handleDownloadMarkdown}
          >
            <Download size={16} aria-hidden="true" />
            <span>Download TODO.md</span>
          </button>
        </div>
      </div>

      <details className="workflow-markdown-details">
        <summary className="workflow-markdown-summary">
          <span className="workflow-summary-label">
            <FileText size={16} aria-hidden="true" />
            <span>Markdown Preview (TODO.md)</span>
          </span>
          <span className="workflow-summary-hint">คลิกเพื่อเปิด/ซ่อนตัวอย่าง</span>
        </summary>
        <div className="workflow-markdown-body">
          <pre
            className="workflow-markdown-pre scroller"
            role="region"
            aria-label="ตัวอย่าง Markdown TODO.md"
            tabIndex={0}
          >
            <code>{markdown}</code>
          </pre>
        </div>
      </details>

      {normalizedQuery.length > 0 && (
        <div className="workflow-filter-notice" role="status">
          <span>กำลังกรองรายการด้วยคำค้นหา: &ldquo;{filters.query.trim()}&rdquo;</span>
          <button
            type="button"
            className="workflow-btn"
            onClick={() => setFilters({ query: '' })}
          >
            <FilterX size={14} aria-hidden="true" />
            <span>ล้างคำค้นหา</span>
          </button>
        </div>
      )}

      {/* Circular Dependency Warning Banner */}
      {analysis.cycleNodeIds.length > 0 && (
        <section
          className="workflow-cycle-banner"
          role="alert"
          aria-labelledby="cycle-warning-heading"
        >
          <div className="workflow-cycle-header">
            <AlertTriangle size={20} aria-hidden="true" />
            <h2 id="cycle-warning-heading">
              ⚠️ พบเงื่อนไขงานวนซ้ำ (Circular Dependency) จำนวน{' '}
              {analysis.cycleNodeIds.length} รายการ
            </h2>
          </div>
          <p className="view-lead">
            โน้ตเหล่านี้พึ่งพากันเป็นวงกลมหรือรอโน้ตที่ติดวงจร ทำให้ยังไม่สามารถจัดลำดับ Stage ได้
          </p>

          <div className="workflow-cycle-grid">
            <div className="workflow-cycle-panel">
              <h3>โน้ตที่ได้รับผลกระทบ ({cycleNodes.length})</h3>
              <ul className="workflow-cycle-list">
                {cycleNodes.map((note) => (
                  <li key={note.id} className="workflow-cycle-item">
                    <span>{getNoteDisplayTitle(note)}</span>
                    <button
                      type="button"
                      className="workflow-btn"
                      onClick={() => handleOpenEditor(note.id)}
                    >
                      <Pencil size={14} aria-hidden="true" />
                      <span>แก้ไขโน้ต</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {cycleEdges.length > 0 && (
              <div className="workflow-cycle-panel">
                <h3>เส้นเชื่อมที่วนซ้ำ ({cycleEdges.length})</h3>
                <ul className="workflow-cycle-list">
                  {cycleEdges.map((edge) => {
                    const sourceNote = noteMap.get(edge.sourceId);
                    const targetNote = noteMap.get(edge.targetId);
                    const sourceTitle = sourceNote
                      ? getNoteDisplayTitle(sourceNote)
                      : edge.sourceId;
                    const targetTitle = targetNote
                      ? getNoteDisplayTitle(targetNote)
                      : edge.targetId;
                    return (
                      <li key={edge.id} className="workflow-cycle-item">
                        <div className="workflow-cycle-edge-info">
                          <span className="workflow-cycle-edge-route">
                            {sourceTitle} → {targetTitle}
                          </span>
                          <span className="workflow-cycle-edge-meta">
                            {getRelationLabel(edge.relation)}
                            {edge.label ? ` · ${edge.label}` : ''}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="workflow-btn-danger"
                          onClick={() => handleRemoveCycleEdge(edge)}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          <span>ลบเส้นที่วนซ้ำ</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Hero Banner: Recommended #1 Start Here + Other Start Candidates */}
      <section className="workflow-hero-section" aria-labelledby="recommended-start-heading">
        {showRecommendedHero && recommendedNote && recommendedMeta ? (
          <article
            className="workflow-hero-card"
            data-color={recommendedNote.color}
            aria-labelledby="recommended-start-heading"
          >
            <div className="workflow-hero-eyebrow">
              <span className="workflow-hero-tag">
                <Sparkles size={14} aria-hidden="true" />
                <span>Recommended #1 Start Here</span>
              </span>

              <div className="workflow-card-badges">
                <span className="workflow-badge workflow-badge-unlock">
                  ปลดล็อกงานต่อได้ {recommendedMeta.unlocksCount} รายการ
                </span>
                {typeof recommendedNote.effortMinutes === 'number' &&
                  recommendedNote.effortMinutes > 0 && (
                    <span className="workflow-badge">
                      <Clock size={12} aria-hidden="true" />
                      <span>{recommendedNote.effortMinutes} นาที</span>
                    </span>
                  )}
                <span className="workflow-badge">
                  {getStatusLabel(recommendedNote.status)}
                </span>
                {recommendedNote.pinned && (
                  <span className="workflow-badge">
                    <Pin size={12} aria-hidden="true" />
                    <span>ปักหมุด</span>
                  </span>
                )}
              </div>
            </div>

            <h2 id="recommended-start-heading" className="workflow-hero-title">
              {getNoteDisplayTitle(recommendedNote)}
            </h2>

            {recommendedNote.body.trim().length > 0 && (
              <p className="workflow-hero-body">{recommendedNote.body}</p>
            )}

            <div className="workflow-hero-actions">
              <button
                type="button"
                className="workflow-btn-primary"
                disabled={recommendedNote.status === 'in_progress'}
                onClick={() => handleChangeStatus(recommendedNote, 'in_progress')}
              >
                <Play size={15} aria-hidden="true" />
                <span>
                  {recommendedNote.status === 'in_progress'
                    ? 'กำลังทำอยู่'
                    : 'เริ่มทำ'}
                </span>
              </button>

              <button
                type="button"
                className="workflow-btn-success"
                onClick={() => handleChangeStatus(recommendedNote, 'done')}
              >
                <CheckCircle2 size={15} aria-hidden="true" />
                <span>ทำเสร็จแล้ว</span>
              </button>

              <button
                type="button"
                className="workflow-btn"
                onClick={() => handleOpenEditor(recommendedNote.id)}
              >
                <Pencil size={15} aria-hidden="true" />
                <span>แก้ไขโน้ต</span>
              </button>

              <button
                type="button"
                className="workflow-btn"
                onClick={() => handleJumpToCanvas(recommendedNote.id)}
              >
                <Network size={15} aria-hidden="true" />
                <span>ดูบน Canvas</span>
              </button>
            </div>
          </article>
        ) : (
          !normalizedQuery && (
            <div className="workflow-empty-box" role="status">
              <h2 id="recommended-start-heading" className="workflow-empty-title">
                {analysis.cycleNodeIds.length > 0
                  ? 'ยังไม่มีงานที่เริ่มได้ทันที เนื่องจากติดเงื่อนไขวนซ้ำ'
                  : '🎉 ไม่มีงานค้างที่ต้องเริ่มแล้วในขณะนี้'}
              </h2>
              <p className="view-lead">
                {analysis.cycleNodeIds.length > 0
                  ? 'ลบเส้นเชื่อมที่วนซ้ำด้านบนเพื่อปลดล็อกลำดับงาน'
                  : 'สร้างโน้ตใหม่ในหน้า Keep หรือเชื่อมโยงงานเพิ่มบน Canvas ได้เลย'}
              </p>
            </div>
          )
        )}

        {otherStartCandidates.length > 0 && (
          <div className="workflow-candidates-box">
            <h3 className="workflow-sub-heading">
              🚀 งานอื่นที่พร้อมเริ่มได้ทันที ({otherStartCandidates.length})
            </h3>
            <div className="workflow-candidates-grid">
              {otherStartCandidates.map(({ candidate, note }) => (
                <article
                  key={note.id}
                  className="workflow-candidate-item"
                  data-color={note.color}
                >
                  <div className="workflow-candidate-top">
                    <button
                      type="button"
                      className="workflow-card-title-btn"
                      onClick={() => handleOpenEditor(note.id)}
                    >
                      <span className="workflow-candidate-title">
                        {getNoteDisplayTitle(note)}
                      </span>
                    </button>
                    {note.pinned && (
                      <Pin size={14} aria-label="ปักหมุด" />
                    )}
                  </div>

                  <div className="workflow-card-badges">
                    <span className="workflow-badge workflow-badge-unlock">
                      ปลดล็อก {candidate.unlocksCount} งาน
                    </span>
                    {typeof note.effortMinutes === 'number' &&
                      note.effortMinutes > 0 && (
                        <span className="workflow-badge">
                          <Clock size={12} aria-hidden="true" />
                          <span>{note.effortMinutes} นาที</span>
                        </span>
                      )}
                    <span className="workflow-badge">
                      {getStatusLabel(note.status)}
                    </span>
                  </div>

                  <div className="workflow-candidate-actions">
                    <button
                      type="button"
                      className="workflow-btn"
                      disabled={note.status === 'in_progress'}
                      onClick={() => handleChangeStatus(note, 'in_progress')}
                    >
                      <Play size={13} aria-hidden="true" />
                      <span>เริ่มทำ</span>
                    </button>
                    <button
                      type="button"
                      className="workflow-btn-success"
                      onClick={() => handleChangeStatus(note, 'done')}
                    >
                      <CheckCircle2 size={13} aria-hidden="true" />
                      <span>เสร็จแล้ว</span>
                    </button>
                    <button
                      type="button"
                      className="workflow-btn"
                      onClick={() => handleOpenEditor(note.id)}
                    >
                      <Pencil size={13} aria-hidden="true" />
                      <span>แก้ไข</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Critical Path Strip */}
      {criticalPathDetails.nodes.length > 0 && (
        <section
          className="workflow-critical-strip"
          aria-labelledby="critical-path-heading"
        >
          <div className="workflow-section-header">
            <h2 id="critical-path-heading" className="workflow-section-title">
              <Flame size={18} aria-hidden="true" />
              <span>🔥 Critical Path (สายงานหลักที่ยาวที่สุด)</span>
            </h2>
            <span className="workflow-section-meta">
              {criticalPathDetails.nodes.length} งาน
              {criticalPathDetails.totalMinutes > 0
                ? ` · รวมประมาณ ${criticalPathDetails.totalMinutes} นาที`
                : ''}
            </span>
          </div>

          <div className="workflow-critical-chain" role="list">
            {criticalPathDetails.nodes.map((note, index) => (
              <Fragment key={note.id}>
                <div className="workflow-critical-node" role="listitem">
                  <button
                    type="button"
                    className="workflow-path-pill"
                    data-color={note.color}
                    onClick={() => handleOpenEditor(note.id)}
                    aria-label={`เปิดโน้ตใน Critical Path ลำดับที่ ${index + 1}: ${getNoteDisplayTitle(note)}`}
                  >
                    <span className="workflow-path-pill-title">
                      {index + 1}. {getNoteDisplayTitle(note)}
                    </span>
                    <span className="workflow-path-pill-meta">
                      {getStatusLabel(note.status)}
                      {typeof note.effortMinutes === 'number' &&
                      note.effortMinutes > 0
                        ? ` · ${note.effortMinutes} นาที`
                        : ''}
                    </span>
                  </button>
                </div>
                {index < criticalPathDetails.nodes.length - 1 && (
                  <ArrowRight
                    size={16}
                    className="workflow-chain-arrow"
                    aria-hidden="true"
                  />
                )}
              </Fragment>
            ))}
          </div>
        </section>
      )}

      {/* Search empty state if query matches nothing */}
      {normalizedQuery.length > 0 && !hasAnySearchMatch && (
        <div className="workflow-empty-box" role="status">
          <p className="workflow-empty-title">ไม่พบงานที่ตรงกับคำค้นหา</p>
          <p className="view-lead">
            ลองเปลี่ยนคำค้นหาหรือกดปุ่มล้างคำค้นหาเพื่อดูลำดับงานทั้งหมด
          </p>
          <button
            type="button"
            className="workflow-btn"
            onClick={() => setFilters({ query: '' })}
          >
            <FilterX size={14} aria-hidden="true" />
            <span>แสดงงานทั้งหมด</span>
          </button>
        </div>
      )}

      {/* Execution Stages */}
      <section
        className="workflow-stages-section"
        aria-labelledby="execution-stages-heading"
      >
        <div className="workflow-section-header">
          <h2 id="execution-stages-heading" className="workflow-section-title">
            <span>📋 Execution Stages (ลำดับขั้นการทำงาน)</span>
          </h2>
          <span className="workflow-section-meta">
            {visibleStages.length} ขั้นตอน
          </span>
        </div>

        {visibleStages.length === 0 && normalizedQuery.length === 0 ? (
          <div className="workflow-empty-box" role="status">
            <p className="workflow-empty-title">ไม่มีงานค้างอยู่ใน Stage</p>
            <p className="view-lead">
              งานทั้งหมดเสร็จสมบูรณ์แล้ว หรือยังไม่มีโน้ตที่ใช้งานอยู่ในบอร์ดนี้
            </p>
          </div>
        ) : (
          <div className="workflow-stages-list">
            {visibleStages.map((stage) => (
              <section
                key={stage.stageIndex}
                className="workflow-stage-block"
                aria-labelledby={`stage-heading-${stage.stageIndex}`}
              >
                <div className="workflow-stage-header">
                  <h3
                    id={`stage-heading-${stage.stageIndex}`}
                    className="workflow-stage-title"
                  >
                    <span>Stage {stage.stageIndex + 1}</span>
                    {stage.stageIndex === 0 ? (
                      <span className="workflow-badge workflow-badge-start">
                        Start Here — พร้อมเริ่มทันที
                      </span>
                    ) : (
                      <span className="workflow-badge">รอปลดล็อกจากขั้นก่อนหน้า</span>
                    )}
                  </h3>
                  <span className="workflow-section-meta">
                    {stage.notes.length}
                    {normalizedQuery && stage.notes.length !== stage.totalInStage
                      ? ` / ${stage.totalInStage}`
                      : ''}{' '}
                    รายการ
                  </span>
                </div>

                <div className="workflow-stage-grid">
                  {stage.notes.map((note) => {
                    const blockers = analysis.blockedByMap[note.id] ?? [];
                    const isCritical = criticalPathSet.has(note.id);
                    const isRecommended = analysis.recommendedFirstId === note.id;
                    const isStartHere = startHereSet.has(note.id);
                    const displayTitle = getNoteDisplayTitle(note);

                    return (
                      <article
                        key={note.id}
                        className="workflow-stage-card"
                        data-color={note.color}
                        aria-label={displayTitle}
                      >
                        <button
                          type="button"
                          className="workflow-card-title-btn"
                          onClick={() => handleOpenEditor(note.id)}
                          aria-label={`แก้ไขโน้ต ${displayTitle}`}
                        >
                          <h4 className="workflow-card-title">{displayTitle}</h4>
                        </button>

                        {note.body.trim().length > 0 && (
                          <p className="workflow-card-body">{note.body}</p>
                        )}

                        <div className="workflow-card-badges">
                          {isRecommended && (
                            <span className="workflow-badge workflow-badge-start">
                              #1 Recommended
                            </span>
                          )}
                          {!isRecommended && isStartHere && (
                            <span className="workflow-badge workflow-badge-unlock">
                              พร้อมเริ่ม
                            </span>
                          )}
                          {isCritical && (
                            <span className="workflow-badge workflow-badge-critical">
                              <Flame size={12} aria-hidden="true" />
                              <span>Critical Path</span>
                            </span>
                          )}
                          {typeof note.effortMinutes === 'number' &&
                            note.effortMinutes > 0 && (
                              <span className="workflow-badge">
                                <Clock size={12} aria-hidden="true" />
                                <span>{note.effortMinutes} นาที</span>
                              </span>
                            )}
                          {note.pinned && (
                            <span className="workflow-badge">
                              <Pin size={12} aria-hidden="true" />
                              <span>ปักหมุด</span>
                            </span>
                          )}
                        </div>

                        {blockers.length > 0 && (
                          <div
                            className="workflow-blockers"
                            aria-label="งานที่ต้องทำก่อนหน้า"
                          >
                            <span className="workflow-blockers-label">รอ:</span>
                            {blockers.map((blockerId) => {
                              const blockerNote = noteMap.get(blockerId);
                              const blockerTitle = blockerNote
                                ? getNoteDisplayTitle(blockerNote)
                                : blockerId;
                              return (
                                <button
                                  key={blockerId}
                                  type="button"
                                  className="workflow-blocker-chip"
                                  onClick={() => handleOpenEditor(blockerId)}
                                  title={`เปิดดูงานต้นทาง: ${blockerTitle}`}
                                >
                                  {blockerTitle}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="workflow-card-controls">
                          <select
                            className="workflow-status-select"
                            value={note.status}
                            aria-label={`สถานะของ ${displayTitle}`}
                            onChange={(event) =>
                              handleChangeStatus(
                                note,
                                event.target.value as NoteStatus,
                              )
                            }
                          >
                            {NOTE_STATUS_OPTIONS.map((option) => (
                              <option key={option.id} value={option.id}>
                                {option.label}
                              </option>
                            ))}
                          </select>

                          <div className="workflow-card-action-group">
                            <button
                              type="button"
                              className="workflow-btn-success"
                              onClick={() => handleChangeStatus(note, 'done')}
                              aria-label={`ทำเครื่องหมายเสร็จแล้ว: ${displayTitle}`}
                            >
                              <CheckCircle2 size={14} aria-hidden="true" />
                              <span>เสร็จแล้ว</span>
                            </button>

                            <button
                              type="button"
                              className="workflow-btn"
                              onClick={() => handleOpenEditor(note.id)}
                              aria-label={`แก้ไขโน้ต ${displayTitle}`}
                            >
                              <Pencil size={14} aria-hidden="true" />
                              <span>แก้ไข</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </section>

      {/* Collapsible: Unlinked Ideas */}
      <details className="workflow-collapsible">
        <summary className="workflow-collapsible-summary">
          <span className="workflow-summary-label">
            <Lightbulb size={16} aria-hidden="true" />
            <span>💡 ไอเดียที่ยังไม่ได้เชื่อมเข้า Workflow ({isolatedIdeas.length})</span>
          </span>
          <span className="workflow-summary-hint">คลิกเพื่อดูรายการ</span>
        </summary>
        <div className="workflow-collapsible-content">
          {isolatedIdeas.length === 0 ? (
            <p className="view-lead">
              {normalizedQuery
                ? 'ไม่พบไอเดียอิสระที่ตรงกับคำค้นหา'
                : 'โน้ตทุกใบถูกเชื่อมโยงเข้ากับเวิร์กโฟลว์แล้ว'}
            </p>
          ) : (
            <div className="workflow-compact-grid">
              {isolatedIdeas.map((note) => (
                <article
                  key={note.id}
                  className="workflow-compact-card"
                  data-color={note.color}
                >
                  <button
                    type="button"
                    className="workflow-card-title-btn"
                    onClick={() => handleOpenEditor(note.id)}
                  >
                    <h3 className="workflow-card-title">
                      {getNoteDisplayTitle(note)}
                    </h3>
                  </button>
                  {note.body.trim().length > 0 && (
                    <p className="workflow-card-body">{note.body}</p>
                  )}
                  <div className="workflow-card-badges">
                    <span className="workflow-badge">
                      {getStatusLabel(note.status)}
                    </span>
                  </div>
                  <div className="workflow-candidate-actions">
                    <button
                      type="button"
                      className="workflow-btn"
                      onClick={() => handleOpenEditor(note.id)}
                    >
                      <Pencil size={13} aria-hidden="true" />
                      <span>แก้ไขโน้ต</span>
                    </button>
                    <button
                      type="button"
                      className="workflow-btn"
                      onClick={() => handleJumpToCanvas(note.id)}
                    >
                      <Network size={13} aria-hidden="true" />
                      <span>เชื่อมบน Canvas</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </details>

      {/* Collapsible: Done Notes */}
      <details className="workflow-collapsible">
        <summary className="workflow-collapsible-summary">
          <span className="workflow-summary-label">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>✅ งานที่ทำเสร็จแล้ว ({doneNotes.length})</span>
          </span>
          <span className="workflow-summary-hint">คลิกเพื่อดูหรือเปิดทำใหม่</span>
        </summary>
        <div className="workflow-collapsible-content">
          {doneNotes.length === 0 ? (
            <p className="view-lead">
              {normalizedQuery
                ? 'ไม่พบงานที่เสร็จแล้วซึ่งตรงกับคำค้นหา'
                : 'ยังไม่มีงานที่ทำเสร็จแล้ว'}
            </p>
          ) : (
            <div className="workflow-compact-grid">
              {doneNotes.map((note) => (
                <article
                  key={note.id}
                  className="workflow-compact-card"
                  data-color={note.color}
                >
                  <button
                    type="button"
                    className="workflow-card-title-btn"
                    onClick={() => handleOpenEditor(note.id)}
                  >
                    <h3 className="workflow-card-title">
                      {getNoteDisplayTitle(note)}
                    </h3>
                  </button>
                  <div className="workflow-card-badges">
                    <span className="workflow-badge workflow-badge-unlock">
                      เสร็จแล้ว
                    </span>
                    {typeof note.effortMinutes === 'number' &&
                      note.effortMinutes > 0 && (
                        <span className="workflow-badge">
                          <Clock size={12} aria-hidden="true" />
                          <span>{note.effortMinutes} นาที</span>
                        </span>
                      )}
                  </div>
                  <div className="workflow-candidate-actions">
                    <button
                      type="button"
                      className="workflow-btn"
                      onClick={() => handleChangeStatus(note, 'todo')}
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      <span>เปิดทำใหม่</span>
                    </button>
                    <button
                      type="button"
                      className="workflow-btn"
                      onClick={() => handleOpenEditor(note.id)}
                    >
                      <Pencil size={13} aria-hidden="true" />
                      <span>แก้ไข</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </details>
    </section>
  );
}
