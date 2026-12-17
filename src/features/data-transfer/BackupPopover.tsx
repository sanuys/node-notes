import { useRef, useState, type ChangeEvent, type CSSProperties } from 'react';
import { DatabaseBackup, Download, Upload, X } from 'lucide-react';
import {
  exportCurrentBoardJson,
  importBoardJson,
  useWorkspaceStore,
} from '../../store/useWorkspaceStore.ts';
import { MAX_IMPORT_BYTES } from '../../core/storage/snapshotValidator.ts';
import { announceLive } from '../../lib/webPlatform.ts';
import './backup-popover.css';

interface BackupFeedback {
  kind: 'status' | 'alert';
  message: string;
}

export interface BackupPopoverProps {
  className?: string;
}

const BACKUP_POPOVER_ID = 'board-backup-popover';
const BACKUP_ANCHOR_NAME = '--board-backup-anchor';

function buildBackupFilename(boardTitle: string): string {
  const slug =
    boardTitle
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'board';
  const datePart = new Date().toISOString().slice(0, 10);
  return `nodes-notes-${slug}-${datePart}.json`;
}

export function BackupPopover({ className }: BackupPopoverProps) {
  const boardTitle = useWorkspaceStore((state) => state.board.title);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isBusy, setIsBusy] = useState(false);
  const [feedback, setFeedback] = useState<BackupFeedback | null>(null);

  const handleExportJson = async () => {
    if (isBusy) return;
    setIsBusy(true);
    setFeedback(null);

    try {
      const json = await exportCurrentBoardJson();
      const filename = buildBackupFilename(boardTitle);
      const blob = new Blob([json], {
        type: 'application/json;charset=utf-8',
      });
      const objectUrl = URL.createObjectURL(blob);

      try {
        const anchor = document.createElement('a');
        anchor.href = objectUrl;
        anchor.download = filename;
        document.body.append(anchor);
        anchor.click();
        anchor.remove();
      } finally {
        URL.revokeObjectURL(objectUrl);
      }

      const message = `ส่งออกไฟล์สำรอง ${filename} แล้ว`;
      setFeedback({ kind: 'status', message });
      announceLive(message);
    } catch (error: unknown) {
      const detail =
        error instanceof Error ? error.message : 'ไม่สามารถส่งออกข้อมูลได้';
      const message = `ส่งออกไม่สำเร็จ: ${detail}`;
      setFeedback({ kind: 'alert', message });
      announceLive(message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleTriggerImport = () => {
    if (isBusy) return;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    setIsBusy(true);
    setFeedback(null);

    try {
      if (file.size > MAX_IMPORT_BYTES) {
        throw new Error('ไฟล์สำรองมีขนาดใหญ่เกิน 5 MB');
      }
      const rawText = await file.text();
      const snapshot = await importBoardJson(rawText);
      const message = `นำเข้าบอร์ด "${snapshot.board.title}" (${snapshot.board.notes.length} โน้ต) สำเร็จ`;
      setFeedback({ kind: 'status', message });
      announceLive(message);
    } catch (error: unknown) {
      const detail =
        error instanceof Error ? error.message : 'รูปแบบไฟล์ไม่ถูกต้อง';
      const message = `นำเข้าไม่สำเร็จ: ${detail}`;
      setFeedback({ kind: 'alert', message });
      announceLive(message);
    } finally {
      input.value = '';
      setIsBusy(false);
    }
  };

  return (
    <div className="backup-popover-wrap">
      <button
        type="button"
        className={className ?? 'action-button'}
        popoverTarget={BACKUP_POPOVER_ID}
        style={{ anchorName: BACKUP_ANCHOR_NAME } as CSSProperties}
        aria-label="สำรองและกู้คืนข้อมูลบอร์ด (JSON)"
        title="สำรอง / กู้คืนข้อมูล JSON"
      >
        <DatabaseBackup size={16} aria-hidden="true" />
        <span>Backup</span>
      </button>

      <div
        id={BACKUP_POPOVER_ID}
        popover="auto"
        className="anchored-overlay backup-popover"
        style={{ positionAnchor: BACKUP_ANCHOR_NAME } as CSSProperties}
        aria-label="สำรองและกู้คืนข้อมูลบอร์ด"
      >
        <header className="backup-popover-header">
          <span className="backup-popover-title">สำรอง &amp; กู้คืนบอร์ด</span>
          <button
            type="button"
            className="backup-close-button"
            popoverTarget={BACKUP_POPOVER_ID}
            popoverTargetAction="hide"
            aria-label="ปิดเมนูสำรองข้อมูล"
          >
            <X size={14} aria-hidden="true" />
            <span>ปิด</span>
          </button>
        </header>

        <p className="backup-popover-desc">
          บันทึกโน้ตและเส้นเชื่อมทั้งหมดเป็นไฟล์ JSON (schema v1)
          หรือนำเข้าจากไฟล์สำรองเดิม
        </p>

        <div className="backup-actions">
          <button
            type="button"
            className="backup-action-button"
            onClick={() => void handleExportJson()}
            disabled={isBusy}
          >
            <Download size={15} aria-hidden="true" />
            <span>ส่งออก JSON (.json)</span>
          </button>

          <button
            type="button"
            className="backup-action-button"
            onClick={handleTriggerImport}
            disabled={isBusy}
          >
            <Upload size={15} aria-hidden="true" />
            <span>นำเข้า JSON (.json)</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="visually-hidden"
            onChange={(event) => void handleFileChange(event)}
            aria-label="เลือกไฟล์ JSON เพื่อนำเข้าบอร์ด"
          />
        </div>

        {feedback ? (
          <p
            role={feedback.kind}
            className="backup-feedback"
            data-kind={feedback.kind}
          >
            {feedback.message}
          </p>
        ) : null}
      </div>
    </div>
  );
}
