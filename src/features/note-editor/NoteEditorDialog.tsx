import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  Archive,
  ArchiveRestore,
  Clock,
  Pin,
  Plus,
  RotateCcw,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type { NoteStatus } from '../../types/note.ts';
import { useWorkspaceStore } from '../../store/useWorkspaceStore.ts';
import {
  announceLive,
  attachDialogLightDismissFallback,
} from '../../lib/webPlatform.ts';
import {
  ColorPickerPopover,
  ConnectNotePopover,
  NOTE_STATUS_OPTIONS,
  createChecklistItemId,
  getColorLabel,
  getRelationLabel,
  toAnchorIdent,
} from '../keep-grid/index.ts';
import './note-editor.css';

export function NoteEditorDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const editingNoteId = useWorkspaceStore((state) => state.editingNoteId);
  const notes = useWorkspaceStore((state) => state.board.notes);
  const edges = useWorkspaceStore((state) => state.edges);
  const analysis = useWorkspaceStore((state) => state.analysis);

  const setEditingNoteId = useWorkspaceStore((state) => state.setEditingNoteId);
  const updateNote = useWorkspaceStore((state) => state.updateNote);
  const togglePinNote = useWorkspaceStore((state) => state.togglePinNote);
  const archiveNote = useWorkspaceStore((state) => state.archiveNote);
  const trashNote = useWorkspaceStore((state) => state.trashNote);
  const deleteNotePermanently = useWorkspaceStore(
    (state) => state.deleteNotePermanently,
  );
  const connectNotes = useWorkspaceStore((state) => state.connectNotes);
  const removeEdge = useWorkspaceStore((state) => state.removeEdge);

  const editingNote = useMemo(
    () =>
      editingNoteId
        ? notes.find((note) => note.id === editingNoteId) ?? null
        : null,
    [editingNoteId, notes],
  );

  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [draftEffort, setDraftEffort] = useState('');
  const [newChecklistText, setNewChecklistText] = useState('');
  const [newLabelText, setNewLabelText] = useState('');

  // Sync draft inputs whenever a different note is opened for editing
  useEffect(() => {
    if (!editingNote) return;
    setDraftTitle(editingNote.title);
    setDraftBody(editingNote.body);
    setDraftEffort(
      typeof editingNote.effortMinutes === 'number'
        ? String(editingNote.effortMinutes)
        : '',
    );
    setNewChecklistText('');
    setNewLabelText('');
  }, [editingNote?.id]);

  // Attach Safari / legacy pointer light-dismiss fallback once
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    return attachDialogLightDismissFallback(dialog);
  }, []);

  // Open or close native top-layer <dialog> when editingNote changes
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (editingNote) {
      if (!dialog.open) {
        dialog.returnValue = '';
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [editingNote]);

  const commitDraftFields = useCallback(() => {
    if (!editingNote) return;

    const trimmedEffort = draftEffort.trim();
    let parsedEffort: number | undefined;
    if (trimmedEffort.length > 0) {
      const num = Number(trimmedEffort);
      if (Number.isFinite(num) && num >= 0) {
        parsedEffort = Math.round(num);
      }
    }

    const hasTitleChange = draftTitle !== editingNote.title;
    const hasBodyChange = draftBody !== editingNote.body;
    const hasEffortChange = parsedEffort !== editingNote.effortMinutes;

    if (hasTitleChange || hasBodyChange || hasEffortChange) {
      updateNote(editingNote.id, {
        title: draftTitle,
        body: draftBody,
        effortMinutes: parsedEffort,
      });
    }
  }, [draftBody, draftEffort, draftTitle, editingNote, updateNote]);

  const handleDialogClose = () => {
    const dialog = dialogRef.current;
    const returnValue = dialog?.returnValue ?? '';
    if (dialog) {
      dialog.returnValue = '';
    }

    if (editingNote && returnValue !== 'deleted') {
      commitDraftFields();
    }
    setEditingNoteId(null);
  };

  const boardLabels = useMemo(() => {
    const set = new Set<string>();
    for (const note of notes) {
      if (note.trashed) continue;
      for (const lbl of note.labels) {
        if (lbl.trim()) set.add(lbl.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [notes]);

  const handleAddChecklistItem = () => {
    if (!editingNote) return;
    const trimmed = newChecklistText.trim();
    if (!trimmed) return;
    updateNote(editingNote.id, {
      checklist: [
        ...editingNote.checklist,
        { id: createChecklistItemId(), text: trimmed, checked: false },
      ],
    });
    setNewChecklistText('');
    announceLive(`เพิ่มรายการ "${trimmed}" แล้ว`);
  };

  const handleChecklistKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleAddChecklistItem();
    }
  };

  const handleToggleChecklistItem = (itemId: string) => {
    if (!editingNote) return;
    updateNote(editingNote.id, {
      checklist: editingNote.checklist.map((item) =>
        item.id === itemId ? { ...item, checked: !item.checked } : item,
      ),
    });
  };

  const handleUpdateChecklistText = (itemId: string, text: string) => {
    if (!editingNote) return;
    updateNote(editingNote.id, {
      checklist: editingNote.checklist.map((item) =>
        item.id === itemId ? { ...item, text } : item,
      ),
    });
  };

  const handleRemoveChecklistItem = (itemId: string) => {
    if (!editingNote) return;
    updateNote(editingNote.id, {
      checklist: editingNote.checklist.filter((item) => item.id !== itemId),
    });
  };

  const handleAddLabel = () => {
    if (!editingNote) return;
    const trimmed = newLabelText.trim();
    if (!trimmed) return;
    if (!editingNote.labels.includes(trimmed)) {
      updateNote(editingNote.id, {
        labels: [...editingNote.labels, trimmed],
      });
    }
    setNewLabelText('');
  };

  const handleLabelKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleAddLabel();
    }
  };

  const handleToggleBoardLabel = (label: string) => {
    if (!editingNote) return;
    const exists = editingNote.labels.includes(label);
    updateNote(editingNote.id, {
      labels: exists
        ? editingNote.labels.filter((item) => item !== label)
        : [...editingNote.labels, label],
    });
  };

  const displayTitle = editingNote?.title.trim() || '(ไม่มีหัวข้อ)';
  const isStartHere = editingNote
    ? analysis.startHereIds.includes(editingNote.id)
    : false;
  const isRecommendedFirst = editingNote
    ? analysis.recommendedFirstId === editingNote.id
    : false;

  return (
    <dialog
      ref={dialogRef}
      className="note-editor-dialog"
      data-color={editingNote?.color ?? 'default'}
      aria-labelledby="note-editor-heading"
      onClose={handleDialogClose}
      {...({ closedby: 'any' } as Record<string, unknown>)}
    >
      <h2 id="note-editor-heading" className="visually-hidden">
        แก้ไขโน้ต {editingNote ? displayTitle : ''}
      </h2>

      {editingNote ? (
        <>
          <header className="editor-header">
            <div className="editor-badges">
              {isRecommendedFirst && (
                <span className="note-badge badge-recommended">
                  #1 Recommended
                </span>
              )}
              {isStartHere && (
                <span className="note-badge badge-start-here">
                  🚀 Start Here
                </span>
              )}
              {editingNote.archived && !editingNote.trashed && (
                <span className="note-badge badge-meta">ในคลังเก็บ</span>
              )}
              {editingNote.trashed && (
                <span className="note-badge badge-meta">ในถังขยะ</span>
              )}
            </div>

            <div className="editor-header-actions">
              {!editingNote.trashed && (
                <button
                  type="button"
                  className="card-icon-button"
                  aria-pressed={editingNote.pinned}
                  data-active={editingNote.pinned ? 'true' : 'false'}
                  onClick={() => {
                    togglePinNote(editingNote.id);
                    announceLive(
                      editingNote.pinned
                        ? `เลิกปักหมุด "${displayTitle}" แล้ว`
                        : `ปักหมุด "${displayTitle}" แล้ว`,
                    );
                  }}
                  aria-label={
                    editingNote.pinned ? 'เลิกปักหมุดโน้ต' : 'ปักหมุดโน้ต'
                  }
                  title={editingNote.pinned ? 'เลิกปักหมุด' : 'ปักหมุด'}
                >
                  <Pin size={16} aria-hidden="true" />
                </button>
              )}

              <form method="dialog" className="editor-dialog-form">
                <button
                  type="submit"
                  value="close"
                  className="editor-close-button"
                  aria-label="ปิดหน้าต่างแก้ไขโน้ต"
                >
                  <X size={16} aria-hidden="true" />
                  <span>ปิด</span>
                </button>
              </form>
            </div>
          </header>

          <div className="editor-body-scroll">
            <div className="editor-field-group">
              <label className="visually-hidden" htmlFor="editor-note-title">
                หัวข้อโน้ต
              </label>
              <input
                id="editor-note-title"
                type="text"
                className="editor-title-input"
                value={draftTitle}
                onChange={(event) => setDraftTitle(event.target.value)}
                onBlur={commitDraftFields}
                placeholder="หัวข้อโน้ต"
              />

              <label className="visually-hidden" htmlFor="editor-note-body">
                เนื้อหาโน้ต
              </label>
              <textarea
                id="editor-note-body"
                className="editor-body-textarea"
                rows={4}
                value={draftBody}
                onChange={(event) => setDraftBody(event.target.value)}
                onBlur={commitDraftFields}
                placeholder="จดรายละเอียดเพิ่มเติม…"
              />
            </div>

            <section className="editor-section" aria-label="เช็กลิสต์">
              <h3 className="editor-section-title">เช็กลิสต์</h3>
              {editingNote.checklist.length > 0 && (
                <ul className="editor-checklist">
                  {editingNote.checklist.map((item) => (
                    <li key={item.id} className="editor-checklist-row">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() => handleToggleChecklistItem(item.id)}
                        aria-label={`ทำเครื่องหมาย ${item.text}`}
                      />
                      <input
                        type="text"
                        className="editor-checklist-input"
                        data-checked={item.checked ? 'true' : 'false'}
                        value={item.text}
                        onChange={(event) =>
                          handleUpdateChecklistText(item.id, event.target.value)
                        }
                        aria-label="แก้ไขข้อความเช็กลิสต์"
                      />
                      <button
                        type="button"
                        className="card-icon-button"
                        onClick={() => handleRemoveChecklistItem(item.id)}
                        aria-label={`ลบรายการ ${item.text}`}
                        title="ลบรายการ"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="editor-inline-add">
                <input
                  type="text"
                  value={newChecklistText}
                  onChange={(event) => setNewChecklistText(event.target.value)}
                  onKeyDown={handleChecklistKeyDown}
                  placeholder="+ เพิ่มรายการเช็กลิสต์…"
                  aria-label="เพิ่มรายการเช็กลิสต์ใหม่"
                />
                <button
                  type="button"
                  className="subtle-button"
                  onClick={handleAddChecklistItem}
                  disabled={newChecklistText.trim().length === 0}
                >
                  <Plus size={14} aria-hidden="true" />
                  <span>เพิ่มรายการ</span>
                </button>
              </div>
            </section>

            <section className="editor-meta-grid" aria-label="สถานะและเวลาที่ใช้">
              <label className="editor-meta-field">
                <span className="editor-section-title">สถานะงาน</span>
                <select
                  value={editingNote.status}
                  onChange={(event) =>
                    updateNote(editingNote.id, {
                      status: event.target.value as NoteStatus,
                    })
                  }
                >
                  {NOTE_STATUS_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="editor-meta-field">
                <span className="editor-section-title">
                  <Clock size={13} aria-hidden="true" />
                  <span>เวลาโดยประมาณ (นาที)</span>
                </span>
                <input
                  type="number"
                  min={0}
                  step={5}
                  value={draftEffort}
                  onChange={(event) => setDraftEffort(event.target.value)}
                  onBlur={commitDraftFields}
                  placeholder="เช่น 45"
                />
              </label>
            </section>

            <section className="editor-section" aria-label="ป้ายกำกับ">
              <h3 className="editor-section-title">ป้ายกำกับ (Labels)</h3>
              {editingNote.labels.length > 0 && (
                <div className="editor-label-list">
                  {editingNote.labels.map((lbl) => (
                    <span key={lbl} className="label-chip">
                      <span>#{lbl}</span>
                      <button
                        type="button"
                        className="chip-remove-button"
                        onClick={() => handleToggleBoardLabel(lbl)}
                        aria-label={`ลบป้ายกำกับ ${lbl}`}
                      >
                        <X size={12} aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="editor-inline-add">
                <Tag size={14} className="muted-icon" aria-hidden="true" />
                <input
                  type="text"
                  value={newLabelText}
                  onChange={(event) => setNewLabelText(event.target.value)}
                  onKeyDown={handleLabelKeyDown}
                  placeholder="เพิ่มป้ายกำกับ…"
                  aria-label="เพิ่มป้ายกำกับ"
                />
                <button
                  type="button"
                  className="subtle-button"
                  onClick={handleAddLabel}
                  disabled={newLabelText.trim().length === 0}
                >
                  เพิ่มป้าย
                </button>
              </div>

              {boardLabels.length > 0 && (
                <div
                  className="editor-suggested-labels"
                  aria-label="ป้ายกำกับในบอร์ด"
                >
                  {boardLabels.map((lbl) => {
                    const active = editingNote.labels.includes(lbl);
                    return (
                      <button
                        key={lbl}
                        type="button"
                        className="filter-pill"
                        aria-pressed={active}
                        data-active={active ? 'true' : 'false'}
                        onClick={() => handleToggleBoardLabel(lbl)}
                      >
                        #{lbl}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          <footer className="editor-footer">
            <div className="editor-footer-tools">
              {!editingNote.trashed ? (
                <>
                  <ColorPickerPopover
                    popoverId={`editor-color-${editingNote.id}`}
                    anchorName={toAnchorIdent(`editor-color-${editingNote.id}`)}
                    currentColor={editingNote.color}
                    onSelectColor={(color) => {
                      updateNote(editingNote.id, { color });
                      announceLive(
                        `เปลี่ยนสี "${displayTitle}" เป็น ${getColorLabel(color)}`,
                      );
                    }}
                    showLabel
                    className="subtle-button"
                  />

                  <ConnectNotePopover
                    note={editingNote}
                    allNotes={notes}
                    edges={edges}
                    popoverId={`editor-connect-${editingNote.id}`}
                    anchorName={toAnchorIdent(`editor-connect-${editingNote.id}`)}
                    onConnect={(targetId, relation) => {
                      connectNotes(editingNote.id, targetId, relation);
                      const targetTitle =
                        notes.find((n) => n.id === targetId)?.title.trim() ||
                        targetId;
                      announceLive(
                        `เชื่อม "${displayTitle}" (${getRelationLabel(relation)}) ไปยัง "${targetTitle}" แล้ว`,
                      );
                    }}
                    onRemoveEdge={(edgeId) => {
                      removeEdge(edgeId);
                      announceLive(`ลบเส้นเชื่อมของ "${displayTitle}" แล้ว`);
                    }}
                    showLabel
                    className="subtle-button"
                  />

                  <button
                    type="button"
                    className="subtle-button"
                    onClick={() => {
                      archiveNote(editingNote.id, !editingNote.archived);
                      announceLive(
                        editingNote.archived
                          ? `นำ "${displayTitle}" ออกจากคลังเก็บแล้ว`
                          : `เก็บ "${displayTitle}" เข้าคลังแล้ว`,
                      );
                    }}
                  >
                    {editingNote.archived ? (
                      <>
                        <ArchiveRestore size={15} aria-hidden="true" />
                        <span>นำออกจากคลัง</span>
                      </>
                    ) : (
                      <>
                        <Archive size={15} aria-hidden="true" />
                        <span>เก็บเข้าคลัง</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="subtle-button danger-text-button"
                    onClick={() => {
                      commitDraftFields();
                      trashNote(editingNote.id, true);
                      announceLive(`ย้าย "${displayTitle}" ลงถังขยะแล้ว`);
                      dialogRef.current?.close('trashed');
                    }}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    <span>ย้ายลงถังขยะ</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="subtle-button"
                    onClick={() => {
                      trashNote(editingNote.id, false);
                      announceLive(`กู้คืน "${displayTitle}" แล้ว`);
                    }}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>กู้คืนโน้ต</span>
                  </button>

                  <button
                    type="button"
                    className="subtle-button danger-text-button"
                    onClick={() => {
                      const deletedTitle = displayTitle;
                      deleteNotePermanently(editingNote.id);
                      announceLive(`ลบ "${deletedTitle}" ถาวรแล้ว`);
                      dialogRef.current?.close('deleted');
                    }}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    <span>ลบถาวร</span>
                  </button>
                </>
              )}
            </div>

            <form method="dialog" className="editor-dialog-form">
              <button type="submit" value="close" className="primary-button">
                เสร็จสิ้น
              </button>
            </form>
          </footer>
        </>
      ) : null}
    </dialog>
  );
}
