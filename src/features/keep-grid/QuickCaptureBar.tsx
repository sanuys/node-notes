import { useMemo, useState, type KeyboardEvent } from 'react';
import { CheckSquare, Pin, Plus, Tag, Trash2, X } from 'lucide-react';
import type { ChecklistItem, NoteColor, NoteStatus } from '../../types/note.ts';
import { useWorkspaceStore } from '../../store/useWorkspaceStore.ts';
import { announceLive } from '../../lib/webPlatform.ts';
import { ColorPickerPopover } from './ColorPickerPopover.tsx';
import {
  NOTE_STATUS_OPTIONS,
  createChecklistItemId,
  getColorLabel,
} from './noteMeta.ts';

export function QuickCaptureBar() {
  const notes = useWorkspaceStore((state) => state.board.notes);
  const createNote = useWorkspaceStore((state) => state.createNote);
  const updateNote = useWorkspaceStore((state) => state.updateNote);

  const [isExpanded, setIsExpanded] = useState(false);
  const [checklistMode, setChecklistMode] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [newChecklistText, setNewChecklistText] = useState('');
  const [color, setColor] = useState<NoteColor>('default');
  const [labels, setLabels] = useState<string[]>([]);
  const [newLabel, setNewLabel] = useState('');
  const [pinned, setPinned] = useState(false);
  const [status, setStatus] = useState<NoteStatus>('idea');

  const existingLabels = useMemo(() => {
    const set = new Set<string>();
    for (const note of notes) {
      if (note.trashed) continue;
      for (const lbl of note.labels) {
        if (lbl.trim()) set.add(lbl.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [notes]);

  const resetForm = () => {
    setTitle('');
    setBody('');
    setChecklist([]);
    setNewChecklistText('');
    setColor('default');
    setLabels([]);
    setNewLabel('');
    setPinned(false);
    setStatus('idea');
    setChecklistMode(false);
    setIsExpanded(false);
  };

  const handleAddChecklistItem = () => {
    const trimmed = newChecklistText.trim();
    if (!trimmed) return;
    setChecklist((prev) => [
      ...prev,
      { id: createChecklistItemId(), text: trimmed, checked: false },
    ]);
    setNewChecklistText('');
  };

  const handleChecklistKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleAddChecklistItem();
    }
  };

  const handleToggleChecklistItem = (itemId: string) => {
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, checked: !item.checked } : item,
      ),
    );
  };

  const handleRemoveChecklistItem = (itemId: string) => {
    setChecklist((prev) => prev.filter((item) => item.id !== itemId));
  };

  const handleAddLabel = () => {
    const trimmed = newLabel.trim();
    if (!trimmed) return;
    if (!labels.includes(trimmed)) {
      setLabels((prev) => [...prev, trimmed]);
    }
    setNewLabel('');
  };

  const handleLabelKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleAddLabel();
    }
  };

  const handleToggleExistingLabel = (label: string) => {
    setLabels((prev) =>
      prev.includes(label)
        ? prev.filter((item) => item !== label)
        : [...prev, label],
    );
  };

  const handleSave = () => {
    const pendingItem = newChecklistText.trim();
    const finalChecklist = pendingItem
      ? [
          ...checklist,
          { id: createChecklistItemId(), text: pendingItem, checked: false },
        ]
      : checklist;

    const pendingLabel = newLabel.trim();
    const finalLabels =
      pendingLabel && !labels.includes(pendingLabel)
        ? [...labels, pendingLabel]
        : labels;

    const hasContent =
      title.trim().length > 0 ||
      body.trim().length > 0 ||
      finalChecklist.length > 0;

    if (!hasContent) {
      resetForm();
      return;
    }

    const created = createNote({
      title: title.trim(),
      body: body.trim(),
      color,
      labels: finalLabels,
      pinned,
      status,
    });

    if (finalChecklist.length > 0) {
      updateNote(created.id, { checklist: finalChecklist });
    }

    announceLive(
      `สร้างโน้ตใหม่${created.title ? ` "${created.title}"` : ''} แล้ว`,
    );
    resetForm();
  };

  if (!isExpanded) {
    return (
      <section className="quick-capture-shell" aria-label="จดโน้ตด่วน">
        <div className="quick-capture-collapsed">
          <button
            type="button"
            className="quick-capture-trigger"
            onClick={() => {
              setChecklistMode(false);
              setIsExpanded(true);
            }}
          >
            จดโน้ตด่วน หรือบันทึกไอเดีย…
          </button>
          <button
            type="button"
            className="quick-capture-mode-button"
            onClick={() => {
              setChecklistMode(true);
              setIsExpanded(true);
            }}
            aria-label="สร้างรายการเช็กลิสต์ใหม่"
            title="รายการเช็กลิสต์ใหม่"
          >
            <CheckSquare size={18} aria-hidden="true" />
            <span>เช็กลิสต์</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      className="quick-capture-shell"
      aria-label="แบบฟอร์มจดโน้ตด่วน"
    >
      <div className="quick-capture-card" data-color={color}>
        <div className="quick-capture-header">
          <input
            type="text"
            className="quick-capture-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="หัวข้อโน้ต"
            aria-label="หัวข้อโน้ต"
            autoFocus
          />
          <button
            type="button"
            className="card-icon-button"
            aria-pressed={pinned}
            data-active={pinned ? 'true' : 'false'}
            onClick={() => setPinned((prev) => !prev)}
            aria-label={pinned ? 'เลิกปักหมุดโน้ตใหม่' : 'ปักหมุดโน้ตใหม่'}
            title={pinned ? 'ปักหมุดอยู่' : 'ปักหมุด'}
          >
            <Pin size={16} aria-hidden="true" />
          </button>
        </div>

        <textarea
          className="quick-capture-body"
          rows={3}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="เขียนรายละเอียดหรือไอเดียที่ต้องการจำ…"
          aria-label="เนื้อหาโน้ต"
        />

        {(checklistMode || checklist.length > 0) && (
          <div className="quick-capture-checklist">
            {checklist.length > 0 && (
              <ul className="capture-checklist-items">
                {checklist.map((item) => (
                  <li key={item.id} className="capture-checklist-row">
                    <label className="checklist-item-label">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() => handleToggleChecklistItem(item.id)}
                      />
                      <span data-checked={item.checked ? 'true' : 'false'}>
                        {item.text}
                      </span>
                    </label>
                    <button
                      type="button"
                      className="card-icon-button"
                      onClick={() => handleRemoveChecklistItem(item.id)}
                      aria-label={`ลบรายการ ${item.text}`}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className="capture-inline-add">
              <input
                type="text"
                value={newChecklistText}
                onChange={(event) => setNewChecklistText(event.target.value)}
                onKeyDown={handleChecklistKeyDown}
                placeholder="+ เพิ่มรายการเช็กลิสต์…"
                aria-label="เพิ่มรายการเช็กลิสต์"
              />
              <button
                type="button"
                className="subtle-button"
                onClick={handleAddChecklistItem}
                disabled={newChecklistText.trim().length === 0}
              >
                <Plus size={14} aria-hidden="true" />
                <span>เพิ่ม</span>
              </button>
            </div>
          </div>
        )}

        <div className="quick-capture-labels">
          <div className="capture-label-chips">
            {labels.map((lbl) => (
              <span key={lbl} className="label-chip">
                <span>#{lbl}</span>
                <button
                  type="button"
                  className="chip-remove-button"
                  onClick={() =>
                    setLabels((prev) => prev.filter((item) => item !== lbl))
                  }
                  aria-label={`ลบป้ายกำกับ ${lbl}`}
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>

          <div className="capture-inline-add">
            <Tag size={14} className="muted-icon" aria-hidden="true" />
            <input
              type="text"
              value={newLabel}
              onChange={(event) => setNewLabel(event.target.value)}
              onKeyDown={handleLabelKeyDown}
              placeholder="เพิ่มป้ายกำกับ (เช่น UX, Release)…"
              aria-label="เพิ่มป้ายกำกับ"
            />
            <button
              type="button"
              className="subtle-button"
              onClick={handleAddLabel}
              disabled={newLabel.trim().length === 0}
            >
              เพิ่มป้าย
            </button>
          </div>

          {existingLabels.length > 0 && (
            <div className="capture-suggested-labels" aria-label="ป้ายกำกับที่มีอยู่">
              {existingLabels.map((lbl) => {
                const active = labels.includes(lbl);
                return (
                  <button
                    key={lbl}
                    type="button"
                    className="filter-pill"
                    aria-pressed={active}
                    data-active={active ? 'true' : 'false'}
                    onClick={() => handleToggleExistingLabel(lbl)}
                  >
                    #{lbl}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="quick-capture-footer">
          <div className="quick-capture-tools">
            <ColorPickerPopover
              popoverId="quick-capture-color-popover"
              anchorName="--anchor-capture-color"
              currentColor={color}
              onSelectColor={(nextColor) => {
                setColor(nextColor);
                announceLive(`เลือกสีโน้ตใหม่เป็น ${getColorLabel(nextColor)}`);
              }}
              triggerLabel="เลือกสีโน้ตใหม่"
              showLabel
            />

            <button
              type="button"
              className="subtle-button"
              aria-pressed={checklistMode}
              data-active={checklistMode ? 'true' : 'false'}
              onClick={() => setChecklistMode((prev) => !prev)}
            >
              <CheckSquare size={15} aria-hidden="true" />
              <span>เช็กลิสต์</span>
            </button>

            <label className="capture-status-select">
              <span className="visually-hidden">สถานะโน้ต</span>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as NoteStatus)}
                aria-label="สถานะโน้ต"
              >
                {NOTE_STATUS_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="quick-capture-actions">
            <button
              type="button"
              className="subtle-button"
              onClick={resetForm}
            >
              ยกเลิก
            </button>
            <button
              type="button"
              className="primary-button"
              onClick={handleSave}
            >
              บันทึกโน้ต
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
