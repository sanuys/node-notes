import { useMemo } from 'react';
import { Archive, FilterX, Inbox, Trash2 } from 'lucide-react';
import type { NoteColor, NoteNode, NoteStatus } from '../../types/note.ts';
import { useWorkspaceStore } from '../../store/useWorkspaceStore.ts';
import { QuickCaptureBar } from './QuickCaptureBar.tsx';
import { NoteCard } from './NoteCard.tsx';
import { NOTE_COLORS, NOTE_STATUS_OPTIONS } from './noteMeta.ts';
import './keep-grid.css';

type BucketView = 'active' | 'archived' | 'trashed';

export function KeepGridView() {
  const notes = useWorkspaceStore((state) => state.board.notes);
  const edges = useWorkspaceStore((state) => state.edges);
  const analysis = useWorkspaceStore((state) => state.analysis);
  const filters = useWorkspaceStore((state) => state.filters);
  const selectedNoteId = useWorkspaceStore((state) => state.selectedNoteId);

  const setFilters = useWorkspaceStore((state) => state.setFilters);
  const setEditingNoteId = useWorkspaceStore((state) => state.setEditingNoteId);
  const setSelectedNoteId = useWorkspaceStore((state) => state.setSelectedNoteId);
  const updateNote = useWorkspaceStore((state) => state.updateNote);
  const togglePinNote = useWorkspaceStore((state) => state.togglePinNote);
  const archiveNote = useWorkspaceStore((state) => state.archiveNote);
  const trashNote = useWorkspaceStore((state) => state.trashNote);
  const deleteNotePermanently = useWorkspaceStore(
    (state) => state.deleteNotePermanently,
  );
  const connectNotes = useWorkspaceStore((state) => state.connectNotes);
  const removeEdge = useWorkspaceStore((state) => state.removeEdge);

  const currentBucket: BucketView = filters.showTrashed
    ? 'trashed'
    : filters.showArchived
      ? 'archived'
      : 'active';

  const bucketCounts = useMemo(() => {
    let active = 0;
    let archived = 0;
    let trashed = 0;
    for (const note of notes) {
      if (note.trashed) {
        trashed += 1;
      } else if (note.archived) {
        archived += 1;
      } else {
        active += 1;
      }
    }
    return { active, archived, trashed };
  }, [notes]);

  const availableLabels = useMemo(() => {
    const labelSet = new Set<string>();
    for (const note of notes) {
      for (const lbl of note.labels) {
        if (lbl.trim()) labelSet.add(lbl.trim());
      }
    }
    return Array.from(labelSet).sort((a, b) => a.localeCompare(b));
  }, [notes]);

  const startHereSet = useMemo(
    () => new Set(analysis.startHereIds),
    [analysis.startHereIds],
  );

  const filteredNotes = useMemo(() => {
    const normalizedQuery = filters.query.trim().toLowerCase();

    return notes.filter((note) => {
      if (currentBucket === 'trashed') {
        if (!note.trashed) return false;
      } else if (currentBucket === 'archived') {
        if (!note.archived || note.trashed) return false;
      } else {
        if (note.archived || note.trashed) return false;
      }

      if (filters.status && note.status !== filters.status) {
        return false;
      }
      if (filters.label && !note.labels.includes(filters.label)) {
        return false;
      }
      if (filters.color && note.color !== filters.color) {
        return false;
      }

      if (normalizedQuery) {
        const matchesTitle = note.title.toLowerCase().includes(normalizedQuery);
        const matchesBody = note.body.toLowerCase().includes(normalizedQuery);
        const matchesLabel = note.labels.some((lbl) =>
          lbl.toLowerCase().includes(normalizedQuery),
        );
        const matchesChecklist = note.checklist.some((item) =>
          item.text.toLowerCase().includes(normalizedQuery),
        );
        if (!matchesTitle && !matchesBody && !matchesLabel && !matchesChecklist) {
          return false;
        }
      }

      return true;
    });
  }, [
    notes,
    currentBucket,
    filters.query,
    filters.status,
    filters.label,
    filters.color,
  ]);

  const pinnedNotes = useMemo(
    () => (currentBucket === 'active' ? filteredNotes.filter((n) => n.pinned) : []),
    [currentBucket, filteredNotes],
  );

  const otherNotes = useMemo(
    () =>
      currentBucket === 'active'
        ? filteredNotes.filter((n) => !n.pinned)
        : filteredNotes,
    [currentBucket, filteredNotes],
  );

  const hasFacetFilters =
    filters.query.trim().length > 0 ||
    filters.status !== null ||
    filters.label !== null ||
    filters.color !== null;

  const handleOpenEditor = (noteId: string) => {
    setSelectedNoteId(noteId);
    setEditingNoteId(noteId);
  };

  const handleToggleChecklistItem = (noteId: string, itemId: string) => {
    const target = notes.find((n) => n.id === noteId);
    if (!target) return;
    const nextChecklist = target.checklist.map((item) =>
      item.id === itemId ? { ...item, checked: !item.checked } : item,
    );
    updateNote(noteId, { checklist: nextChecklist });
  };

  const handleSelectBucket = (bucket: BucketView) => {
    if (bucket === 'active') {
      setFilters({ showArchived: false, showTrashed: false });
    } else if (bucket === 'archived') {
      setFilters({ showArchived: true, showTrashed: false });
    } else {
      setFilters({ showArchived: false, showTrashed: true });
    }
  };

  const handleClearFacets = () => {
    setFilters({
      query: '',
      status: null,
      label: null,
      color: null,
    });
  };

  const renderCard = (note: NoteNode) => (
    <NoteCard
      key={note.id}
      note={note}
      allNotes={notes}
      edges={edges}
      isSelected={selectedNoteId === note.id}
      isStartHere={startHereSet.has(note.id)}
      isRecommendedFirst={analysis.recommendedFirstId === note.id}
      onOpenEditor={handleOpenEditor}
      onToggleChecklistItem={handleToggleChecklistItem}
      onChangeColor={(noteId, color) => updateNote(noteId, { color })}
      onTogglePin={togglePinNote}
      onArchive={archiveNote}
      onTrash={trashNote}
      onDeletePermanently={deleteNotePermanently}
      onConnect={(sourceId, targetId, relation) => {
        connectNotes(sourceId, targetId, relation);
      }}
      onRemoveEdge={removeEdge}
    />
  );

  return (
    <section
      className="view-panel keep-grid-view"
      aria-labelledby="keep-view-heading"
    >
      <div className="view-header">
        <h1 id="keep-view-heading" tabIndex={-1}>
          Keep Notes
        </h1>
        <p className="view-lead">
          จดบันทึกด่วน ปักหมุด เช็กลิสต์ เชื่อมโยงไอเดีย และจัดการงานที่พร้อมเริ่มก่อนใคร
        </p>
      </div>

      <div className="keep-toolbar" aria-label="ตัวกรองโน้ต">
        <div className="bucket-tabs" role="group" aria-label="หมวดหมู่พื้นที่เก็บโน้ต">
          <button
            type="button"
            className="bucket-tab"
            aria-pressed={currentBucket === 'active'}
            data-active={currentBucket === 'active' ? 'true' : 'false'}
            onClick={() => handleSelectBucket('active')}
          >
            <Inbox size={15} aria-hidden="true" />
            <span>โน้ตหลัก ({bucketCounts.active})</span>
          </button>
          <button
            type="button"
            className="bucket-tab"
            aria-pressed={currentBucket === 'archived'}
            data-active={currentBucket === 'archived' ? 'true' : 'false'}
            onClick={() => handleSelectBucket('archived')}
          >
            <Archive size={15} aria-hidden="true" />
            <span>คลังเก็บ ({bucketCounts.archived})</span>
          </button>
          <button
            type="button"
            className="bucket-tab"
            aria-pressed={currentBucket === 'trashed'}
            data-active={currentBucket === 'trashed' ? 'true' : 'false'}
            onClick={() => handleSelectBucket('trashed')}
          >
            <Trash2 size={15} aria-hidden="true" />
            <span>ถังขยะ ({bucketCounts.trashed})</span>
          </button>
        </div>

        <div className="facet-filters">
          <div className="status-filter-pills" role="group" aria-label="กรองตามสถานะ">
            <button
              type="button"
              className="filter-pill"
              aria-pressed={filters.status === null}
              data-active={filters.status === null ? 'true' : 'false'}
              onClick={() => setFilters({ status: null })}
            >
              ทุกสถานะ
            </button>
            {NOTE_STATUS_OPTIONS.map((option) => {
              const active = filters.status === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  className="filter-pill"
                  aria-pressed={active}
                  data-active={active ? 'true' : 'false'}
                  onClick={() =>
                    setFilters({
                      status: active ? null : (option.id as NoteStatus),
                    })
                  }
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="select-filters">
            <label className="compact-select">
              <span className="visually-hidden">กรองตามป้ายกำกับ</span>
              <select
                value={filters.label ?? ''}
                onChange={(event) =>
                  setFilters({
                    label: event.target.value ? event.target.value : null,
                  })
                }
                aria-label="กรองตามป้ายกำกับ"
              >
                <option value="">ทุกป้ายกำกับ</option>
                {availableLabels.map((lbl) => (
                  <option key={lbl} value={lbl}>
                    #{lbl}
                  </option>
                ))}
              </select>
            </label>

            <label className="compact-select">
              <span className="visually-hidden">กรองตามสี</span>
              <select
                value={filters.color ?? ''}
                onChange={(event) =>
                  setFilters({
                    color: event.target.value
                      ? (event.target.value as NoteColor)
                      : null,
                  })
                }
                aria-label="กรองตามสี"
              >
                <option value="">ทุกสี</option>
                {NOTE_COLORS.map((colorOption) => (
                  <option key={colorOption.id} value={colorOption.id}>
                    สี: {colorOption.label}
                  </option>
                ))}
              </select>
            </label>

            {hasFacetFilters && (
              <button
                type="button"
                className="subtle-button"
                onClick={handleClearFacets}
              >
                <FilterX size={14} aria-hidden="true" />
                <span>ล้างตัวกรอง</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {currentBucket === 'active' && <QuickCaptureBar />}

      {filteredNotes.length === 0 ? (
        <div className="keep-empty-state" role="status">
          <p className="keep-empty-title">
            {currentBucket === 'trashed'
              ? 'ไม่มีโน้ตในถังขยะ'
              : currentBucket === 'archived'
                ? 'ยังไม่มีโน้ตในคลังเก็บ'
                : 'ไม่พบโน้ตที่ตรงกับตัวกรอง'}
          </p>
          <p className="view-lead">
            {hasFacetFilters
              ? 'ลองล้างคำค้นหาหรือเปลี่ยนตัวกรองสถานะและป้ายกำกับ'
              : currentBucket === 'active'
                ? 'เริ่มจดไอเดียแรกของคุณผ่านแถบจดโน้ตด่วนด้านบนได้เลย'
                : 'โน้ตที่คุณจัดเก็บหรือย้ายลงถังขยะจะแสดงที่นี่'}
          </p>
          {hasFacetFilters && (
            <button
              type="button"
              className="subtle-button"
              onClick={handleClearFacets}
            >
              <FilterX size={14} aria-hidden="true" />
              <span>แสดงโน้ตทั้งหมด</span>
            </button>
          )}
        </div>
      ) : (
        <div className="keep-sections">
          {pinnedNotes.length > 0 && (
            <section
              className="keep-section"
              aria-labelledby="pinned-notes-heading"
            >
              <h2 id="pinned-notes-heading" className="keep-section-heading">
                ปักหมุด ({pinnedNotes.length})
              </h2>
              <div className="notes-grid">{pinnedNotes.map(renderCard)}</div>
            </section>
          )}

          {otherNotes.length > 0 && (
            <section
              className="keep-section"
              aria-labelledby="other-notes-heading"
            >
              <h2 id="other-notes-heading" className="keep-section-heading">
                {currentBucket === 'archived'
                  ? `คลังเก็บ (${otherNotes.length})`
                  : currentBucket === 'trashed'
                    ? `ถังขยะ (${otherNotes.length})`
                    : pinnedNotes.length > 0
                      ? `โน้ตอื่นๆ (${otherNotes.length})`
                      : `โน้ตทั้งหมด (${otherNotes.length})`}
              </h2>
              <div className="notes-grid">{otherNotes.map(renderCard)}</div>
            </section>
          )}
        </div>
      )}
    </section>
  );
}
