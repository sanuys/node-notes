import { useCallback, useEffect, useState } from 'react';
import {
  GitBranch,
  Keyboard,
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
import { useKeyboardShortcuts } from './lib/useKeyboardShortcuts.ts';
import { BackupPopover } from './features/data-transfer/index.ts';
import { BoardSwitcherPopover } from './features/boards/index.ts';
import { IdeaLinkerPopover } from './features/idea-linker/index.ts';
import { KeepGridView } from './features/keep-grid/index.ts';
import { NodeCanvasView } from './features/node-canvas/index.ts';
import { NoteEditorDialog } from './features/note-editor/index.ts';
import { ShortcutsDialog } from './features/shortcuts/index.ts';
import { WorkflowPlannerView } from './features/workflow-planner/index.ts';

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
  const filters = useWorkspaceStore((state) => state.filters);
  const isHydrated = useWorkspaceStore((state) => state.isHydrated);
  const setActiveView = useWorkspaceStore((state) => state.setActiveView);
  const setFilters = useWorkspaceStore((state) => state.setFilters);
  const createNote = useWorkspaceStore((state) => state.createNote);
  const setEditingNoteId = useWorkspaceStore((state) => state.setEditingNoteId);

  const pastCount = useTemporalStore((state) => state.pastStates.length);
  const futureCount = useTemporalStore((state) => state.futureStates.length);
  const undo = useTemporalStore((state) => state.undo);
  const redo = useTemporalStore((state) => state.redo);

  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useEffect(() => {
    void hydrateWorkspaceStore();
  }, []);

  const handleSwitchView = useCallback(
    (option: ViewOption) => {
      if (board.activeView === option.id) return;
      withViewTransition(() => {
        setActiveView(option.id);
      }, option.headingId);
      announceLive(`สลับไปยังมุมมอง ${option.label}`);
    },
    [board.activeView, setActiveView],
  );

  const handleUndo = useCallback(() => {
    if (pastCount === 0) return;
    undo();
    announceLive('ย้อนกลับการแก้ไขล่าสุด');
  }, [pastCount, undo]);

  const handleRedo = useCallback(() => {
    if (futureCount === 0) return;
    redo();
    announceLive('ทำซ้ำการแก้ไข');
  }, [futureCount, redo]);

  useKeyboardShortcuts({
    onCreateNote: () => {
      const created = createNote({ title: '' });
      setEditingNoteId(created.id);
      announceLive('สร้างโน้ตใหม่ด้วยคีย์ลัดแล้ว');
    },
    onSwitchView: (view) => {
      const match = VIEW_OPTIONS.find((opt) => opt.id === view);
      if (match) {
        handleSwitchView(match);
      }
    },
    onFocusSearch: () => {
      const searchInput = document.getElementById('workspace-search');
      if (searchInput instanceof HTMLInputElement) {
        searchInput.focus();
        searchInput.select();
      }
    },
    onOpenShortcuts: () => setShortcutsOpen(true),
    onUndo: handleUndo,
    onRedo: handleRedo,
  });

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-brand">
          <span className="brand-mark" aria-hidden="true">
            <StickyNote size={18} />
          </span>
          <div className="brand-copy">
            <span className="brand-name">Nodes-Notes</span>
            <BoardSwitcherPopover />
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

          <IdeaLinkerPopover />
          <BackupPopover />

          <button
            type="button"
            className="action-button"
            onClick={() => setShortcutsOpen(true)}
            aria-label="คีย์ลัดการใช้งาน (?)"
            title="คีย์ลัด (?)"
          >
            <Keyboard size={16} aria-hidden="true" />
            <span>?</span>
          </button>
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

        {isHydrated && board.activeView === 'keep' && <KeepGridView />}

        {isHydrated && board.activeView === 'canvas' && <NodeCanvasView />}

        {isHydrated && board.activeView === 'workflow' && <WorkflowPlannerView />}
      </main>

      <NoteEditorDialog />
      <ShortcutsDialog
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />
    </div>
  );
}
