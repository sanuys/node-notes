import { memo, useState } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';
import { RefreshCw, Trash2 } from 'lucide-react';
import type { EdgeRelation } from '../../types/graph.ts';
import { useWorkspaceStore } from '../../store/useWorkspaceStore.ts';
import { announceLive } from '../../lib/webPlatform.ts';

export interface TypedRelationEdgeData extends Record<string, unknown> {
  relation: EdgeRelation;
  label?: string;
  isCycleEdge: boolean;
  isCriticalEdge: boolean;
  highlightInsights: boolean;
  sourceTitle?: string;
  targetTitle?: string;
  isHighlighted?: boolean;
  isDimmed?: boolean;
  isSelectedEdge?: boolean;
}

export type TypedRelationEdgeType = Edge<TypedRelationEdgeData, 'typed'>;

const RELATION_CYCLE_ORDER: readonly EdgeRelation[] = [
  'depends_on',
  'relates_to',
  'evolves_into',
];

const RELATION_SHORT_LABELS: Record<EdgeRelation, string> = {
  depends_on: 'depends_on',
  relates_to: 'relates_to',
  evolves_into: 'evolves_into',
};

function getNextRelation(current: EdgeRelation): EdgeRelation {
  const index = RELATION_CYCLE_ORDER.indexOf(current);
  return RELATION_CYCLE_ORDER[(index + 1) % RELATION_CYCLE_ORDER.length];
}

export const TypedRelationEdge = memo(function TypedRelationEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  markerEnd,
  selected,
}: EdgeProps<TypedRelationEdgeType>) {
  const updateEdgeRelation = useWorkspaceStore(
    (state) => state.updateEdgeRelation,
  );
  const removeEdge = useWorkspaceStore((state) => state.removeEdge);

  const [isHovered, setIsHovered] = useState(false);

  const relation: EdgeRelation = data?.relation ?? 'depends_on';
  const isCycleEdge = Boolean(data?.isCycleEdge && relation === 'depends_on');
  const isCriticalEdge = Boolean(
    data?.highlightInsights && data?.isCriticalEdge && relation === 'depends_on',
  );
  const isSelected = Boolean(selected || data?.isSelectedEdge);
  const isHighlighted = Boolean(data?.isHighlighted || isSelected || isHovered);
  const isDimmed = Boolean(data?.isDimmed && !isHighlighted);

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 16,
    offset: 28,
  });

  const sourceTitle = data?.sourceTitle || 'โน้ตต้นทาง';
  const targetTitle = data?.targetTitle || 'โน้ตปลายทาง';

  let strokeColor = '#3b82f6';
  let strokeDasharray: string | undefined;
  const strokeWidth = isHighlighted ? 3.5 : 2.6;

  if (relation === 'depends_on') {
    if (isCycleEdge) {
      strokeColor = '#dc2626';
    } else if (isCriticalEdge) {
      strokeColor = '#eab308';
    } else if (isHighlighted) {
      strokeColor = '#2563eb';
    }
  } else if (relation === 'relates_to') {
    strokeColor = 'var(--text-muted)';
    strokeDasharray = '6 4';
  } else {
    strokeColor = 'var(--color-accent)';
    strokeDasharray = '2 5';
  }

  const pathClassName = [
    'canvas-edge-path',
    isHighlighted ? 'is-highlighted' : '',
    isDimmed ? 'is-dimmed' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const handleCycleRelation = () => {
    const nextRelation = getNextRelation(relation);
    updateEdgeRelation(id, nextRelation);
    announceLive(
      `เปลี่ยนชนิดเส้นเชื่อมระหว่าง "${sourceTitle}" และ "${targetTitle}" เป็น ${nextRelation}`,
    );
  };

  const handleRemoveEdge = () => {
    removeEdge(id);
    announceLive(
      `ลบเส้นเชื่อม ${relation} ระหว่าง "${sourceTitle}" และ "${targetTitle}" แล้ว`,
    );
  };

  return (
    <>
      <g
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <BaseEdge
          id={id}
          path={edgePath}
          markerEnd={markerEnd}
          className={pathClassName}
          style={{
            stroke: strokeColor,
            strokeWidth,
            strokeDasharray,
            strokeLinecap: relation === 'evolves_into' ? 'round' : undefined,
          }}
        />
        <circle
          cx={sourceX}
          cy={sourceY}
          r={isHighlighted ? 5 : 4}
          fill={strokeColor}
          className={`canvas-edge-origin-dot${isDimmed ? ' is-dimmed' : ''}`}
          aria-hidden="true"
        />
      </g>

      <EdgeLabelRenderer>
        <div
          className={`nodrag nopan canvas-edge-pill-container${isDimmed ? ' is-dimmed' : ''}`}
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            zIndex: isHighlighted ? 1001 : 20,
          }}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          {isHighlighted && (
            <div
              className="canvas-edge-route-pill"
              title={`${sourceTitle} → ${targetTitle}`}
            >
              <span className="canvas-edge-route-node">{sourceTitle}</span>
              <span className="canvas-edge-route-arrow" aria-hidden="true">
                →
              </span>
              <span className="canvas-edge-route-node">{targetTitle}</span>
            </div>
          )}

          <div
            className="canvas-edge-pill"
            data-relation={relation}
            data-cycle={isCycleEdge ? 'true' : 'false'}
            data-critical={isCriticalEdge ? 'true' : 'false'}
            data-selected={isSelected ? 'true' : 'false'}
            data-highlighted={isHighlighted ? 'true' : 'false'}
          >
            <button
              type="button"
              className="canvas-edge-relation-btn"
              onClick={handleCycleRelation}
              aria-label={`สลับชนิดเส้นเชื่อมระหว่าง ${sourceTitle} และ ${targetTitle} (ปัจจุบัน ${relation})`}
              title="คลิกเพื่อสลับชนิดความสัมพันธ์"
            >
              <RefreshCw size={11} aria-hidden="true" />
              <span>{RELATION_SHORT_LABELS[relation]}</span>
              {isCycleEdge && <span aria-label="Cycle">⚠️</span>}
              {!isCycleEdge && isCriticalEdge && (
                <span aria-label="Critical Path">🔥</span>
              )}
            </button>

            {data?.label && (
              <span className="canvas-edge-custom-label" title={data.label}>
                {data.label}
              </span>
            )}

            <button
              type="button"
              className="canvas-edge-delete-btn"
              onClick={handleRemoveEdge}
              aria-label={`ลบเส้นเชื่อม ${relation} ระหว่าง ${sourceTitle} และ ${targetTitle}`}
              title="ลบเส้นเชื่อม"
            >
              <Trash2 size={11} aria-hidden="true" />
            </button>
          </div>
        </div>
      </EdgeLabelRenderer>
    </>
  );
});
