import { useEffect, useMemo } from 'react';
import {
  GitBranch,
  Network,
  Redo2,
  Search,
  StickyNote,
  Undo2,
  X,
} from 'lucide-react';
import type { WorkspaceView } from './types/note.ts';
import {
  hydrateWorkspaceStore,
  useTemporalStore,
  useWorkspaceStore,
} from './store/useWorkspaceStore.ts';
import { announceLive, withViewTransition } from './lib/webPlatform.ts';

interface ViewOption {
  id: WorkspaceView;
  label: string;
  headingId: string;
  Icon: typeof StickyNote;
}

const VIEW_OPTIONS: readonly ViewOption[] = [
  {
    id: 'keep',
    label: 'Keep',
    headingId: 'keep-view-heading',
    Icon: StickyNote,
  },
  {
    id: 'canvas',
    label: 'Canvas',
    headingId: 'canvas-view-heading',
    Icon: Network,
  },
  {
    id: 'workflow',
    label: 'Workflow',
    headingId: 'workflow-view-heading',
    Icon: GitBranch,
  },
];

export function App() {
  const board = useWorkspaceStore((state) => state.board);
  const edges = useWorkspaceStore((state) => state.edges);
  const analysis = useWorkspaceStore((state) => state.analysis);
  const filters = useWorkspaceStore((state) => state.filters);
  const isHydrated = useWorkspaceStore((state) => state.isHydrated);
  const setActiveView = useWorkspaceStore((state) => state.setActiveView);
  const setFilters = useWorkspaceStore((state) => state.setFilters);

  const pastCount = useTemporalStore((state) => state.pastStates.length);
  const futureCount = useTemporalStore((state) => state.futureStates.length);
  const undo = useTemporalStore((state) => state.undo);
  const redo = useTemporalStore((state) => state.redo);

  useEffect(() => {
    void hydrateWorkspaceStore();
  }, []);

  const metrics = useMemo(() => {
    const activeNotes = board.notes.filter((n) => !n.archived && !n.trashed);
    const pinnedNotes = activeNotes.filter((n) => n.pinned);
    const archivedCount = board.notes.filter((n) => n.archived && !n.trashed).length;
    const trashedCount = board.notes.filter((n) => n.trashed).length;

    const normalizedQuery = filters.query.trim().toLowerCase();
    const matchedNotes = normalizedQuery
      ? activeNotes.filter(
          (note) =>
            note.title.toLowerCase().includes(normalizedQuery) ||
            note.body.toLowerCase().includes(normalizedQuery) ||
            note.labels.some((lbl) => lbl.toLowerCase().includes(normalizedQuery)),
        )
      : activeNotes;

    const dependsEdges = edges.filter((e) => e.relation === 'depends_on').length;
    const relatesEdges = edges.filter((e) => e.relation === 'relates_to').length;
    const evolvesEdges = edges.filter((e) => e.relation === 'evolves_into').length;

    const recommendedNote = analysis.recommendedFirstId
      ? board.notes.find((n) => n.id === analysis.recommendedFirstId) ?? null
      : null;

    return {
      activeNotes,
      pinnedNotes,
      archivedCount,
      trashedCount,
      matchedNotes,
      dependsEdges,
      relatesEdges,
      evolvesEdges,
      recommendedNote,
    };
  }, [board.notes, edges, filters.query, analysis.recommendedFirstId]);

  const handleSwitchView = (option: ViewOption) => {
    if (board.activeView === option.id) return;
    withViewTransition(() => {
      setActiveView(option.id);
    }, option.headingId);
    announceLive(`สลับไปยังมุมมอง ${option.label}`);
  };

  const handleUndo = () => {
    if (pastCount === 0) return;
    undo();
    announceLive('ย้อนกลับการแก้ไขล่าสุด');
  };

  const handleRedo = () => {
    if (futureCount === 0) return;
    redo();
    announceLive('ทำซ้ำการแก้ไข');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-brand">
          <span className="brand-mark" aria-hidden="true">
            <StickyNote size={18} />
          </span>
          <div className="brand-copy">
            <span className="brand-name">Nodes-Notes</span>
            <span className="board-subtitle" title={board.title}>
              {isHydrated ? board.title : 'กำลังโหลดเวิร์กสเปซ…'}
            </span>
          </div>
        </div>

        <search className="topbar-search" aria-label="ค้นหาโน้ตและป้ายกำกับ">
          <label className="visually-hidden" htmlFor="workspace-search">
            ค้นหาโน้ต
          </label>
          <Search className="search-icon" size={16} aria-hidden="true" />
          <input
            id="workspace-search"
            type="search"
            value={filters.query}
            onChange={(event) => setFilters({ query: event.target.value })}
            placeholder="ค้นหาโน้ต, เนื้อหา หรือป้ายกำกับ…"
          />
          {filters.query.length > 0 && (
            <button
              type="button"
              className="icon-button"
              onClick={() => setFilters({ query: '' })}
              aria-label="ล้างคำค้นหา"
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </search>

        <div className="topbar-controls">
          <div className="history-group" role="group" aria-label="ประวัติการแก้ไข">
            <button
              type="button"
              className="action-button"
              onClick={handleUndo}
              disabled={pastCount === 0}
              aria-label="ย้อนกลับ (Undo)"
              title={`Undo (${pastCount})`}
            >
              <Undo2 size={16} aria-hidden="true" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              className="action-button"
              onClick={handleRedo}
              disabled={futureCount === 0}
              aria-label="ทำซ้ำ (Redo)"
              title={`Redo (${futureCount})`}
            >
              <Redo2 size={16} aria-hidden="true" />
              <span>Redo</span>
            </button>
          </div>

          <nav className="view-switcher" aria-label="มุมมองเวิร์กสเปซ">
            {VIEW_OPTIONS.map((option) => {
              const isActive = board.activeView === option.id;
              const Icon = option.Icon;
              return (
                <button
                  key={option.id}
                  type="button"
                  className="view-tab"
                  aria-pressed={isActive}
                  data-active={isActive ? 'true' : 'false'}
                  onClick={() => handleSwitchView(option)}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{option.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="workspace-main">
        {!isHydrated ? (
          <section className="view-panel" aria-live="polite">
            <h1 id={`${board.activeView}-view-heading`} tabIndex={-1}>
              กำลังเตรียมข้อมูลเวิร์กสเปซ Local-First…
            </h1>
            <p className="view-lead">
              กำลังซิงก์ข้อมูลโน้ตและกราฟความสัมพันธ์จาก IndexedDB
            </p>
          </section>
        ) : null}

        {isHydrated && board.activeView === 'keep' && (
          <section className="view-panel" aria-labelledby="keep-view-heading">
            <div className="view-header">
              <h1 id="keep-view-heading" tabIndex={-1}>
                Keep Notes
              </h1>
              <p className="view-lead">
                มุมมองจดบันทึกเร็วแบบการ์ด ปักหมุด ค้นหา และจัดหมวดหมู่ด้วยสี
              </p>
            </div>

            <div className="metrics-grid">
              <article className="metric-card">
                <span className="metric-label">โน้ตที่ใช้งานอยู่</span>
                <strong className="metric-value">{metrics.activeNotes.length}</strong>
              </article>
              <article className="metric-card">
                <span className="metric-label">ปักหมุด (Pinned)</span>
                <strong className="metric-value">{metrics.pinnedNotes.length}</strong>
              </article>
              <article className="metric-card">
                <span className="metric-label">ตรงกับคำค้นหา</span>
                <strong className="metric-value">{metrics.matchedNotes.length}</strong>
              </article>
              <article className="metric-card">
                <span className="metric-label">คลังเก็บ / ถังขยะ</span>
                <strong className="metric-value">
                  {metrics.archivedCount} / {metrics.trashedCount}
                </strong>
              </article>
            </div>

            <div className="placeholder-box">
              <h2>รายการโน้ตล่าสุด ({metrics.matchedNotes.length})</h2>
              <ul className="preview-list">
                {metrics.matchedNotes.map((note) => (
                  <li key={note.id} className="preview-item" data-color={note.color}>
                    <strong>{note.title || '(ไม่มีหัวข้อ)'}</strong>
                    <span className="preview-meta">
                      {note.pinned ? '📌 Pinned · ' : ''}
                      {note.status} · {note.labels.join(', ') || 'ไม่มีป้ายกำกับ'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {isHydrated && board.activeView === 'canvas' && (
          <section className="view-panel" aria-labelledby="canvas-view-heading">
            <div className="view-header">
              <h1 id="canvas-view-heading" tabIndex={-1}>
                Node Canvas
              </h1>
              <p className="view-lead">
                มุมมองกระดานเชื่อมโยงไอเดียแบบ 2 มิติ จัดกลุ่ม และลากเส้นความสัมพันธ์
              </p>
            </div>

            <div className="metrics-grid">
              <article className="metric-card">
                <span className="metric-label">โหนดบน Canvas</span>
                <strong className="metric-value">{metrics.activeNotes.length}</strong>
              </article>
              <article className="metric-card">
                <span className="metric-label">เส้นเชื่อมทั้งหมด</span>
                <strong className="metric-value">{edges.length}</strong>
              </article>
              <article className="metric-card">
                <span className="metric-label">กลุ่มโหนด (Groups)</span>
                <strong className="metric-value">{board.groups.length}</strong>
              </article>
              <article className="metric-card">
                <span className="metric-label">ไอเดียที่ยังไม่เชื่อม</span>
                <strong className="metric-value">
                  {analysis.isolatedIdeaIds.length}
                </strong>
              </article>
            </div>

            <div className="placeholder-box">
              <h2>สรุปความสัมพันธ์ของกราฟ</h2>
              <p className="view-lead">
                depends_on: {metrics.dependsEdges} · relates_to:{' '}
                {metrics.relatesEdges} · evolves_into: {metrics.evolvesEdges}
              </p>
            </div>
          </section>
        )}

        {isHydrated && board.activeView === 'workflow' && (
          <section className="view-panel" aria-labelledby="workflow-view-heading">
            <div className="view-header">
              <h1 id="workflow-view-heading" tabIndex={-1}>
                Workflow Planner
              </h1>
              <p className="view-lead">
                จัดลำดับสิ่งที่ควรเริ่มก่อน-หลัง คำนวณ Critical Path และตรวจจับวงจรติดขัด
              </p>
            </div>

            <div className="metrics-grid">
              <article className="metric-card">
                <span className="metric-label">Start Here พร้อมเริ่ม</span>
                <strong className="metric-value">
                  {analysis.startHereIds.length}
                </strong>
              </article>
              <article className="metric-card">
                <span className="metric-label">ลำดับขั้น (Stages)</span>
                <strong className="metric-value">{analysis.stages.length}</strong>
              </article>
              <article className="metric-card">
                <span className="metric-label">Critical Path</span>
                <strong className="metric-value">
                  {analysis.criticalPathIds.length} งาน
                </strong>
              </article>
              <article className="metric-card">
                <span className="metric-label">Cycle Warnings</span>
                <strong className="metric-value">
                  {analysis.cycleNodeIds.length}
                </strong>
              </article>
            </div>

            <div className="placeholder-box">
              <h2>แนะนำให้เริ่มทำอันดับแรก (Recommended #1)</h2>
              <p className="view-lead">
                {metrics.recommendedNote
                  ? `${metrics.recommendedNote.title} — ปลดล็อกงานถัดไปได้ ${analysis.startCandidates[0]?.unlocksCount ?? 0} รายการ`
                  : 'ยังไม่มีงานที่พร้อมเริ่มในขณะนี้'}
              </p>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
