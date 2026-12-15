import { useRef, type CSSProperties } from 'react';
import { Check, Palette } from 'lucide-react';
import type { NoteColor } from '../../types/note.ts';
import { NOTE_COLORS, getColorLabel } from './noteMeta.ts';

interface ColorPickerPopoverProps {
  popoverId: string;
  anchorName: string;
  currentColor: NoteColor;
  onSelectColor: (color: NoteColor) => void;
  triggerLabel?: string;
  showLabel?: boolean;
  className?: string;
}

export function ColorPickerPopover({
  popoverId,
  anchorName,
  currentColor,
  onSelectColor,
  triggerLabel = 'เปลี่ยนสีโน้ต',
  showLabel = false,
  className,
}: ColorPickerPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);

  const handleChoose = (color: NoteColor) => {
    onSelectColor(color);
    const el = popoverRef.current as (HTMLDivElement & { hidePopover?: () => void }) | null;
    if (el && typeof el.hidePopover === 'function') {
      try {
        el.hidePopover();
      } catch {
        // Ignore if popover is already closed
      }
    }
  };

  return (
    <div className="popover-trigger-wrap">
      <button
        type="button"
        className={className ?? 'card-icon-button'}
        popoverTarget={popoverId}
        aria-label={`${triggerLabel} (ปัจจุบัน: ${getColorLabel(currentColor)})`}
        title={`${triggerLabel} (${getColorLabel(currentColor)})`}
        style={{ anchorName } as CSSProperties}
      >
        <Palette size={16} aria-hidden="true" />
        {showLabel ? <span>สี</span> : null}
      </button>

      <div
        ref={popoverRef}
        id={popoverId}
        popover="auto"
        className="anchored-overlay color-picker-popover"
        style={{ positionAnchor: anchorName } as CSSProperties}
        aria-label="เลือกสีโน้ต 10 สี"
      >
        <div className="popover-header">
          <span className="popover-title">เลือกสีโน้ต</span>
          <button
            type="button"
            className="popover-close-button"
            popoverTarget={popoverId}
            popoverTargetAction="hide"
            aria-label="ปิดตัวเลือกสี"
          >
            ปิด
          </button>
        </div>

        <div className="color-swatches">
          {NOTE_COLORS.map((option) => {
            const isSelected = option.id === currentColor;
            return (
              <button
                key={option.id}
                type="button"
                className="color-swatch"
                data-color={option.id}
                aria-pressed={isSelected}
                aria-label={`สี${option.label}`}
                title={option.label}
                onClick={() => handleChoose(option.id)}
              >
                {isSelected ? <Check size={14} aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
