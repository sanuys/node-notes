import { memo, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { NodeResizer, type Node, type NodeProps } from '@xyflow/react';
import { Maximize2, Palette, Trash2 } from 'lucide-react';
import type { NoteGroup, NoteNode } from '../../types/note.ts';
import { useWorkspaceStore } from '../../store/useWorkspaceStore.ts';
import { announceLive } from '../../lib/webPlatform.ts';
import { NOTE_COLORS } from '../keep-grid/noteMeta.ts';
import { computeGroupBounds } from './layoutCanvas.ts';

export interface GroupFlowNodeData extends Record<string, unknown> {
  group: NoteGroup;
  memberNotes: NoteNode[];
}

export type GroupFlowNodeType = Node<GroupFlowNodeData, 'groupFrame'>;

export const GroupFlowNode = memo(function GroupFlowNode({
  data,
  selected,
}: NodeProps<GroupFlowNodeType>) {
  const updateGroup = useWorkspaceStore((state) => state.updateGroup);
  const removeGroup = useWorkspaceStore((state) => state.removeGroup);

  const { group, memberNotes } = data;
  const [draftTitle, setDraftTitle] = useState<string>(group.title);
  const cancelEditRef = useRef<boolean>(false);

  useEffect(() => {
    setDraftTitle(group.title);
  }, [group.title]);

  const displayTitle = group.title.trim() || 'กลุ่มไอเดียใหม่';

  const commitTitle = (rawTitle: string) => {
    if (cancelEditRef.current) {
      cancelEditRef.current = false;
      return;
    }

    const nextTitle = rawTitle.trim() || displayTitle;
    setDraftTitle(nextTitle);
    if (nextTitle !== group.title) {
      updateGroup(group.id, { title: nextTitle });
      announceLive(`เปลี่ยนชื่อกลุ่มเป็น "${nextTitle}" แล้ว`);
    }
  };

  const handleTitleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.currentTarget.blur();
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      cancelEditRef.current = true;
      setDraftTitle(group.title);
      event.currentTarget.blur();
    }
  };

  const handleCycleColor = () => {
    const currentIndex = NOTE_COLORS.findIndex((c) => c.id === group.color);
    const nextColor =
      NOTE_COLORS[(currentIndex + 1) % NOTE_COLORS.length] ?? NOTE_COLORS[0];
    updateGroup(group.id, { color: nextColor.id });
    announceLive(
      `เปลี่ยนสีกลุ่ม "${displayTitle}" เป็นสี${nextColor.label}แล้ว`,
    );
  };

  const handleFitToNotes = () => {
    const bounds = computeGroupBounds(memberNotes);
    if (!bounds) return;
    updateGroup(group.id, bounds);
    announceLive(`จัดขนาดกรอบกลุ่ม "${displayTitle}" พอดีโน้ตแล้ว`);
  };

  const handleDeleteGroup = () => {
    removeGroup(group.id);
    announceLive(`ลบกลุ่ม "${displayTitle}" แล้ว โน้ตภายในยังคงอยู่`);
  };

  return (
    <>
      <NodeResizer
        minWidth={260}
        minHeight={180}
        isVisible={selected}
        onResizeEnd={(_event, params) => {
          updateGroup(group.id, {
            position: {
              x: Math.round(params.x),
              y: Math.round(params.y),
            },
            width: Math.round(params.width),
            height: Math.round(params.height),
          });
          announceLive(`ปรับขนาดกรอบกลุ่ม "${displayTitle}" แล้ว`);
        }}
      />

      <section
        className="canvas-group-node"
        data-color={group.color}
        data-selected={selected ? 'true' : 'false'}
        aria-label={`กลุ่ม ${displayTitle} มี ${memberNotes.length} โน้ต`}
      >
        <header className="nodrag nopan canvas-group-header">
          <input
            type="text"
            className="nodrag nopan canvas-group-title-input"
            value={draftTitle}
            onChange={(event) => setDraftTitle(event.target.value)}
            onBlur={(event) => commitTitle(event.currentTarget.value)}
            onKeyDown={handleTitleKeyDown}
            aria-label={`ชื่อกลุ่ม ${displayTitle}`}
            placeholder="ชื่อกลุ่ม..."
          />

          <div className="canvas-group-controls">
            <span className="canvas-group-count">{memberNotes.length} โน้ต</span>

            <button
              type="button"
              className="nodrag nopan canvas-group-btn"
              onClick={handleCycleColor}
              aria-label={`เปลี่ยนสีกลุ่ม ${displayTitle}`}
              title="เปลี่ยนสีกลุ่ม"
            >
              <Palette size={13} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="nodrag nopan canvas-group-btn"
              onClick={handleFitToNotes}
              disabled={memberNotes.length === 0}
              aria-label={`จัดกรอบพอดีโน้ต ${displayTitle}`}
              title="จัดกรอบพอดีโน้ต"
            >
              <Maximize2 size={13} aria-hidden="true" />
              <span>จัดกรอบพอดีโน้ต</span>
            </button>

            <button
              type="button"
              className="nodrag nopan canvas-group-btn"
              data-danger="true"
              onClick={handleDeleteGroup}
              aria-label={`ลบกลุ่ม ${displayTitle}`}
              title="ลบกลุ่ม (โน้ตยังคงอยู่)"
            >
              <Trash2 size={13} aria-hidden="true" />
            </button>
          </div>
        </header>
      </section>
    </>
  );
});
