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
  sourceTitle: string;
  targetTitle: string;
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

export function TypedRelationEdge({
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

  const relation: EdgeRelation = data?.relation ?? 'depends_on';
  const isCycleEdge = Boolean(data?.isCycleEdge && relation === 'depends_on');
  const isCriticalEdge = Boolean(
    data?.highlightInsights && data?.isCriticalEdge && relation === 'depends_on',
  );

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 12,
  });

  const sourceTitle = data?.sourceTitle || 'โน้ตต้นทาง';
  const targetTitle = data?.targetTitle || 'โน้ตปลายทาง';

  let strokeColor = '#3b82f6';
  let strokeDasharray: string | undefined;
  let strokeWidth = selected ? 2.8 : 2;

  if (relation === 'depends_on') {
    if (isCycleEdge) {
      strokeColor = '#dc2626';
      strokeWidth = selected ? 3.2 : 2.6;
    } else if (isCriticalEdge) {
      strokeColor = '#eab308';
      strokeWidth = selected ? 3.4 : 2.8;
    }
  } else if (relation === 'relates_to') {
    strokeColor = 'var(--text-muted)';
    strokeDasharray = '6 4';
  } else {
    strokeColor = 'var(--color-accent)';
    strokeDasharray = '2 5';
    strokeWidth = selected ? 3 : 2.2;
  }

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
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          stroke: strokeColor,
          strokeWidth,
          strokeDasharray,
          strokeLinecap: relation === 'evolves_into' ? 'round' : undefined,
        }}
      />

      <EdgeLabelRenderer>
        <div
          className="nodrag nopan canvas-edge-pill"
          data-relation={relation}
          data-cycle={isCycleEdge ? 'true' : 'false'}
          data-critical={isCriticalEdge ? 'true' : 'false'}
          data-selected={selected ? 'true' : 'false'}
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
          }}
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
      </EdgeLabelRenderer>
    </>
  );
}
