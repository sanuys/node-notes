import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react';
import {
  Check,
  ChevronDown,
  FolderKanban,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import {
  createNewBoard,
  deleteBoardById,
  renameCurrentBoard,
  switchBoard,
  useBoardsStore,
  useWorkspaceStore,
} from '../../store/useWorkspaceStore.ts';
import { announceLive } from '../../lib/webPlatform.ts';
import './board-switcher.css';

export interface BoardSwitcherPopoverProps {
  className?: string;
}

const BOARD_SWITCHER_POPOVER_ID = 'board-switcher-popover';
const BOARD_SWITCHER_ANCHOR_NAME = '--board-switcher-anchor';

export function BoardSwitcherPopover({ className }: BoardSwitcherPopoverProps) {
  const board = useWorkspaceStore((state) => state.board);
  const isHydrated = useWorkspaceStore((state) => state.isHydrated);
  const boards = useBoardsStore((state) => state.boards);

  const popoverRef = useRef<HTMLDivElement>(null);

  const [isRenaming, setIsRenaming] = useState(false);
  const [renameTitle, setRenameTitle] = useState(board.title);
  const [newBoardTitle, setNewBoardTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setRenameTitle(board.title);
    setIsRenaming(false);
  }, [board.id, board.title]);

  const closePopover = () => {
    const el = popoverRef.current;
    if (el && typeof el.hidePopover === 'function') {
      try {
        el.hidePopover();
      } catch {
        // Ignore if popover is already hidden
      }
    }
  };

  const handleSwitchBoard = async (targetId: string, targetTitle: string) => {
    if (isBusy) return;
    if (targetId === board.id) {
      closePopover();
      return;
    }

    setIsBusy(true);
    setErrorMessage(null);
    setConfirmDeleteId(null);

    try {
      await switchBoard(targetId);
      closePopover();
      announceLive(`สลับไปยังบอร์ด "${targetTitle}" แล้ว`);
    } catch (error: unknown) {
      const detail =
        error instanceof Error ? error.message : 'ไม่สามารถสลับบอร์ดได้';
      setErrorMessage(detail);
      announceLive(`สลับบอร์ดไม่สำเร็จ: ${detail}`);
    } finally {
      setIsBusy(false);
    }
  };

  const handleRenameSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = renameTitle.trim();
    if (!trimmed) return;

    renameCurrentBoard(trimmed);
    setIsRenaming(false);
    setErrorMessage(null);
    announceLive(`เปลี่ยนชื่อบอร์ดเป็น "${trimmed}" แล้ว`);
  };

  const handleCreateBoard = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;

    const trimmed = newBoardTitle.trim();
    if (!trimmed) return;

    setIsBusy(true);
    setErrorMessage(null);
    setConfirmDeleteId(null);

    try {
      const created = await createNewBoard(trimmed);
      setNewBoardTitle('');
      closePopover();
      announceLive(`สร้างบอร์ด "${created.title}" แล้ว`);
    } catch (error: unknown) {
      const detail =
        error instanceof Error ? error.message : 'ไม่สามารถสร้างบอร์ดใหม่ได้';
      setErrorMessage(detail);
      announceLive(`สร้างบอร์ดไม่สำเร็จ: ${detail}`);
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmDelete = async (targetId: string, targetTitle: string) => {
    if (isBusy) return;

    setIsBusy(true);
    setErrorMessage(null);

    try {
      await deleteBoardById(targetId);
      setConfirmDeleteId(null);
      announceLive(`ลบบอร์ด "${targetTitle}" แล้ว`);
    } catch (error: unknown) {
      const detail =
        error instanceof Error ? error.message : 'ไม่สามารถลบบอร์ดได้';
      setErrorMessage(detail);
      announceLive(`ลบบอร์ดไม่สำเร็จ: ${detail}`);
    } finally {
      setIsBusy(false);
    }
  };

  const displayBoards =
    boards.length > 0
      ? boards
      : [
          {
            id: board.id,
            title: board.title,
            noteCount: board.notes.filter((note) => !note.trashed).length,
            updatedAt: board.updatedAt,
          },
        ];

  return (
    <div className="board-switcher-wrap">
      <button
        type="button"
        className={className ?? 'action-button board-switcher-trigger'}
        popoverTarget={BOARD_SWITCHER_POPOVER_ID}
        style={{ anchorName: BOARD_SWITCHER_ANCHOR_NAME } as CSSProperties}
        aria-label={`บอร์ดปัจจุบัน: ${board.title} — คลิกเพื่อสลับหรือจัดการบอร์ด`}
        title={board.title}
      >
        <FolderKanban size={15} aria-hidden="true" />
        <span className="board-switcher-trigger-label">
          {isHydrated ? board.title : 'กำลังโหลดเวิร์กสเปซ…'}
        </span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>

      <div
        ref={popoverRef}
        id={BOARD_SWITCHER_POPOVER_ID}
        popover="auto"
        className="anchored-overlay board-switcher-popover"
        style={{ positionAnchor: BOARD_SWITCHER_ANCHOR_NAME } as CSSProperties}
        aria-label="จัดการและสลับบอร์ด"
      >
        <header className="board-switcher-header">
          <span className="board-switcher-title">เวิร์กสเปซบอร์ด</span>
          <button
            type="button"
            className="board-switcher-close"
            popoverTarget={BOARD_SWITCHER_POPOVER_ID}
            popoverTargetAction="hide"
            aria-label="ปิดหน้าต่างจัดการบอร์ด"
          >
            <X size={14} aria-hidden="true" />
            <span>ปิด</span>
          </button>
        </header>

        <section className="board-rename-section" aria-label="เปลี่ยนชื่อบอร์ดปัจจุบัน">
          {isRenaming ? (
            <form className="board-rename-form" onSubmit={handleRenameSubmit}>
              <label className="visually-hidden" htmlFor="rename-current-board-input">
                ชื่อบอร์ดปัจจุบัน
              </label>
              <input
                id="rename-current-board-input"
                type="text"
                value={renameTitle}
                onChange={(event) => setRenameTitle(event.target.value)}
                placeholder="ชื่อบอร์ด…"
                autoFocus
              />
              <button
                type="submit"
                className="board-inline-save-btn"
                disabled={renameTitle.trim().length === 0}
              >
                บันทึก
              </button>
              <button
                type="button"
                className="board-inline-cancel-btn"
                onClick={() => {
                  setRenameTitle(board.title);
                  setIsRenaming(false);
                }}
              >
                ยกเลิก
              </button>
            </form>
          ) : (
            <div className="board-current-bar">
              <span className="board-current-label" title={board.title}>
                บอร์ดนี้: <strong>{board.title}</strong>
              </span>
              <button
                type="button"
                className="board-rename-trigger"
                onClick={() => {
                  setRenameTitle(board.title);
                  setIsRenaming(true);
                }}
                aria-label="เปลี่ยนชื่อบอร์ดปัจจุบัน"
              >
                <Pencil size={13} aria-hidden="true" />
                <span>เปลี่ยนชื่อ</span>
              </button>
            </div>
          )}
        </section>

        <ul className="board-switcher-list" aria-label="รายการบอร์ดทั้งหมด">
          {displayBoards.map((item) => {
            const isActive = item.id === board.id;
            const isConfirming = confirmDeleteId === item.id;

            return (
              <li
                key={item.id}
                className="board-switcher-item"
                data-active={isActive ? 'true' : undefined}
              >
                <button
                  type="button"
                  className="board-select-btn"
                  onClick={() => void handleSwitchBoard(item.id, item.title)}
                  disabled={isBusy}
                  aria-current={isActive ? 'true' : undefined}
                >
                  <span className="board-select-check" aria-hidden="true">
                    {isActive ? <Check size={14} /> : null}
                  </span>
                  <span className="board-select-copy">
                    <span className="board-select-title">{item.title}</span>
                    <span className="board-select-meta">{item.noteCount} โน้ต</span>
                  </span>
                </button>

                {isConfirming ? (
                  <div className="board-delete-confirm">
                    <button
                      type="button"
                      className="board-confirm-delete-btn"
                      onClick={() => void handleConfirmDelete(item.id, item.title)}
                      disabled={isBusy}
                    >
                      ยืนยันลบ
                    </button>
                    <button
                      type="button"
                      className="board-inline-cancel-btn"
                      onClick={() => setConfirmDeleteId(null)}
                      disabled={isBusy}
                    >
                      ยกเลิก
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="board-delete-btn"
                    onClick={() => setConfirmDeleteId(item.id)}
                    disabled={isBusy}
                    aria-label={`ลบบอร์ด ${item.title}`}
                    title="ลบบอร์ด"
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>

        <form
          className="board-create-form"
          onSubmit={(event) => void handleCreateBoard(event)}
        >
          <label className="visually-hidden" htmlFor="new-board-title-input">
            ชื่อบอร์ดใหม่
          </label>
          <input
            id="new-board-title-input"
            type="text"
            value={newBoardTitle}
            onChange={(event) => setNewBoardTitle(event.target.value)}
            placeholder="ชื่อบอร์ดใหม่…"
            disabled={isBusy}
          />
          <button
            type="submit"
            className="board-create-btn"
            disabled={isBusy || newBoardTitle.trim().length === 0}
          >
            + สร้างบอร์ดใหม่
          </button>
        </form>

        {errorMessage ? (
          <p role="alert" className="board-switcher-error">
            {errorMessage}
          </p>
        ) : null}
      </div>
    </div>
  );
}
