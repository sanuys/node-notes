import { Fragment, useEffect, useRef } from 'react';
import { Keyboard, X } from 'lucide-react';
import { attachDialogLightDismissFallback } from '../../lib/webPlatform.ts';
import './shortcuts-dialog.css';

export interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

interface ShortcutEntry {
  id: string;
  keys: readonly string[];
  separator?: string;
  description: string;
}

const SHORTCUT_ENTRIES: readonly ShortcutEntry[] = [
  {
    id: 'create-note',
    keys: ['N'],
    description: 'สร้างโน้ตใหม่ทันที',
  },
  {
    id: 'switch-keep',
    keys: ['1'],
    description: 'สลับไปยังมุมมอง Keep Grid',
  },
  {
    id: 'switch-canvas',
    keys: ['2'],
    description: 'สลับไปยังมุมมอง Node Canvas',
  },
  {
    id: 'switch-workflow',
    keys: ['3'],
    description: 'สลับไปยังมุมมอง Workflow Planner',
  },
  {
    id: 'focus-search',
    keys: ['/'],
    description: 'โฟกัสช่องค้นหาโน้ตและป้ายกำกับ',
  },
  {
    id: 'undo',
    keys: ['Ctrl/Cmd', 'Z'],
    separator: '+',
    description: 'ย้อนกลับการแก้ไขล่าสุด (Undo)',
  },
  {
    id: 'redo',
    keys: ['Ctrl/Cmd + Shift + Z', 'Ctrl + Y'],
    separator: 'หรือ',
    description: 'ทำซ้ำการแก้ไข (Redo)',
  },
  {
    id: 'open-help',
    keys: ['?'],
    description: 'เปิดหน้าต่างคีย์ลัดนี้',
  },
  {
    id: 'close-overlay',
    keys: ['Esc'],
    description: 'ปิดหน้าต่างหรือ Popover ที่เปิดอยู่',
  },
];

export function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Attach Safari / legacy pointer light-dismiss fallback once
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    return attachDialogLightDismissFallback(dialog);
  }, []);

  // Synchronize native top-layer <dialog> state with the `open` prop
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.returnValue = '';
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="shortcuts-dialog"
      aria-labelledby="shortcuts-dialog-heading"
      onClose={handleClose}
      {...({ closedby: 'any' } as Record<string, unknown>)}
    >
      <header className="shortcuts-header">
        <div className="shortcuts-title-group">
          <Keyboard size={18} aria-hidden="true" />
          <h2 id="shortcuts-dialog-heading" className="shortcuts-heading">
            คีย์ลัดการใช้งาน (Keyboard Shortcuts)
          </h2>
        </div>

        <form method="dialog" className="shortcuts-dialog-form">
          <button
            type="submit"
            value="close"
            className="shortcuts-close-button"
            aria-label="ปิดหน้าต่างคีย์ลัด"
          >
            <X size={16} aria-hidden="true" />
            <span>ปิด</span>
          </button>
        </form>
      </header>

      <p className="shortcuts-note">
        คีย์ลัดจะทำงานเมื่อไม่ได้พิมพ์อยู่ในช่องข้อความ และไม่มีหน้าต่างแก้ไขเปิดอยู่
      </p>

      <dl className="shortcuts-list">
        {SHORTCUT_ENTRIES.map((entry) => (
          <div key={entry.id} className="shortcut-row">
            <dt className="shortcut-keys">
              {entry.keys.map((combo, index) => (
                <Fragment key={combo}>
                  {index > 0 && entry.separator ? (
                    <span className="shortcut-separator">{entry.separator}</span>
                  ) : null}
                  <kbd className="shortcut-kbd">{combo}</kbd>
                </Fragment>
              ))}
            </dt>
            <dd className="shortcut-description">{entry.description}</dd>
          </div>
        ))}
      </dl>

      <footer className="shortcuts-footer">
        <form method="dialog" className="shortcuts-dialog-form">
          <button type="submit" value="close" className="shortcuts-done-button">
            ปิดหน้าต่าง
          </button>
        </form>
      </footer>
    </dialog>
  );
}
