import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Background,
  ConnectionLineType,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useReactFlow,
  type Connection,
  type EdgeMouseHandler,
  type EdgeTypes,
  type NodeMouseHandler,
  type NodeTypes,
  type OnConnectStart,
  type OnNodeDrag,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  FolderPlus,
  LayoutGrid,
  Pencil,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import type { EdgeRelation, NoteEdge } from '../../types/graph.ts';
import type { NoteNode, NotePosition } from '../../types/note.ts';
import { useWorkspaceStore } from '../../store/useWorkspaceStore.ts';
import { announceLive } from '../../lib/webPlatform.ts';
import { EDGE_RELATION_OPTIONS } from '../keep-grid/noteMeta.ts';
import {
  computeGroupBounds,
  layoutCanvas,
  type CanvasLayoutDirection,
} from './layoutCanvas.ts';
import { GroupFlowNode, type GroupFlowNodeType } from './GroupFlowNode.tsx';
import {
  NoteFlowNode,
  type NodeConnectionRole,
  type NoteFlowNodeType,
} from './NoteFlowNode.tsx';
import {
  TypedRelationEdge,
  type TypedRelationEdgeType,
} from './TypedRelationEdge.tsx';
import './node-canvas.css';

type CanvasFlowNodeType = GroupFlowNodeType | NoteFlowNodeType;

const nodeTypes: NodeTypes = {
  groupFrame: GroupFlowNode,
  note: NoteFlowNode,
};

const edgeTypes: EdgeTypes = {
  typed: TypedRelationEdge,
};

const CONNECTION_LINE_STYLE = { strokeWidth: 3, stroke: '#5b8cff' } as const;
const FIT_VIEW_OPTIONS = { padding: 0.16 } as const;

const NUDGE_STEP = 40;

function matchesSearchQuery(note: NoteNode, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  if (note.title.toLowerCase().includes(normalizedQuery)) return true;
  if (note.body.toLowerCase().includes(normalizedQuery)) return true;
  if (note.labels.some((lbl) => lbl.toLowerCase().includes(normalizedQuery))) {
    return true;
  }
  return note.checklist.some((item) =>
    item.text.toLowerCase().includes(normalizedQuery),
  );
}

function NodeCanvasInner() {
  const notes = useWorkspaceStore((state) => state.board.notes);
  const groups = useWorkspaceStore((state) => state.board.groups);
  const storeEdges = useWorkspaceStore((state) => state.edges);
  const analysis = useWorkspaceStore((state) => state.analysis);
  const filters = useWorkspaceStore((state) => state.filters);
  const selectedNoteId = useWorkspaceStore((state) => state.selectedNoteId);

  const setSelectedNoteId = useWorkspaceStore((state) => state.setSelectedNoteId);
  const setEditingNoteId = useWorkspaceStore((state) => state.setEditingNoteId);
  const createNote = useWorkspaceStore((state) => state.createNote);
  const updateNote = useWorkspaceStore((state) => state.updateNote);
  const moveNotePosition = useWorkspaceStore((state) => state.moveNotePosition);
  const connectNotes = useWorkspaceStore((state) => state.connectNotes);
  const createGroup = useWorkspaceStore((state) => state.createGroup);
  const updateGroup = useWorkspaceStore((state) => state.updateGroup);

  const { fitView, getZoom, setCenter } = useReactFlow();

  const [activeRelation, setActiveRelation] =
    useState<EdgeRelation>('depends_on');
  const [highlightInsights, setHighlightInsights] = useState<boolean>(true);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [connectingFromNodeId, setConnectingFromNodeId] = useState<
    string | null
  >(null);

  const activeNotes = useMemo(
    () => notes.filter((note) => !note.archived && !note.trashed),
    [notes],
  );

  const activeNoteMap = useMemo(
    () => new Map<string, NoteNode>(activeNotes.map((n) => [n.id, n])),
    [activeNotes],
  );

  const stageByNoteId = useMemo(() => {
    const map = new Map<string, number>();
    for (const stage of analysis.stages) {
      for (const noteId of stage.noteIds) {
        map.set(noteId, stage.stageIndex);
      }
    }
    return map;
  }, [analysis.stages]);

  const startHereSet = useMemo(
    () => new Set(analysis.startHereIds),
    [analysis.startHereIds],
  );

  const criticalPathSet = useMemo(
    () => new Set(analysis.criticalPathIds),
    [analysis.criticalPathIds],
  );

  const cycleNodeSet = useMemo(
    () => new Set(analysis.cycleNodeIds),
    [analysis.cycleNodeIds],
  );

  const cycleEdgeSet = useMemo(
    () => new Set(analysis.cycleEdgeIds),
    [analysis.cycleEdgeIds],
  );

  const criticalEdgePairs = useMemo(() => {
    const pairs = new Set<string>();
    for (let i = 0; i < analysis.criticalPathIds.length - 1; i += 1) {
      pairs.add(
        `${analysis.criticalPathIds[i]}->${analysis.criticalPathIds[i + 1]}`,
      );
    }
    return pairs;
  }, [analysis.criticalPathIds]);

  const normalizedQuery = filters.query.trim().toLowerCase();

  const memberNotesByGroupId = useMemo(() => {
    const map = new Map<string, NoteNode[]>();
    for (const note of activeNotes) {
      if (!note.groupId) continue;
      const list = map.get(note.groupId);
      if (list) {
        list.push(note);
      } else {
        map.set(note.groupId, [note]);
      }
    }
    return map;
  }, [activeNotes]);

  const visibleEdges = useMemo(() => {
    const list: NoteEdge[] = [];
    for (const edge of storeEdges) {
      if (
        activeNoteMap.has(edge.sourceId) &&
        activeNoteMap.has(edge.targetId)
      ) {
        list.push(edge);
      }
    }
    return list;
  }, [storeEdges, activeNoteMap]);

  const activeFocusNodeId = hoveredNodeId ?? selectedNoteId;

  const {
    incomingCountByNoteId,
    outgoingCountByNoteId,
    incomingToFocusSet,
    outgoingFromFocusSet,
  } = useMemo(() => {
    const inCounts = new Map<string, number>();
    const outCounts = new Map<string, number>();
    const inToFocus = new Set<string>();
    const outFromFocus = new Set<string>();

    for (const edge of visibleEdges) {
      outCounts.set(edge.sourceId, (outCounts.get(edge.sourceId) ?? 0) + 1);
      inCounts.set(edge.targetId, (inCounts.get(edge.targetId) ?? 0) + 1);

      if (activeFocusNodeId) {
        if (edge.targetId === activeFocusNodeId) {
          inToFocus.add(edge.sourceId);
        }
        if (edge.sourceId === activeFocusNodeId) {
          outFromFocus.add(edge.targetId);
        }
      }
    }

    return {
      incomingCountByNoteId: inCounts,
      outgoingCountByNoteId: outCounts,
      incomingToFocusSet: inToFocus,
      outgoingFromFocusSet: outFromFocus,
    };
  }, [visibleEdges, activeFocusNodeId]);

  const mappedNodes: CanvasFlowNodeType[] = useMemo(() => {
    const groupNodes: GroupFlowNodeType[] = groups.map((group) => ({
      id: group.id,
      type: 'groupFrame',
      position: group.position,
      zIndex: -1,
      selected: selectedNoteId === null && group.id === selectedGroupId,
      style: {
        width: group.width,
        height: group.height,
      },
      data: {
        group,
        memberNotes: memberNotesByGroupId.get(group.id) ?? [],
      },
    }));

    const noteNodes: NoteFlowNodeType[] = activeNotes.map((note) => {
      let connectionRole: NodeConnectionRole = 'neutral';
      if (connectingFromNodeId !== null) {
        connectionRole =
          note.id === connectingFromNodeId ? 'connecting-origin' : 'neutral';
      } else if (activeFocusNodeId !== null) {
        if (note.id === activeFocusNodeId) {
          connectionRole = 'selected';
        } else if (incomingToFocusSet.has(note.id)) {
          connectionRole = 'source-of-selected';
        } else if (outgoingFromFocusSet.has(note.id)) {
          connectionRole = 'target-of-selected';
        } else {
          connectionRole = 'dimmed';
        }
      }

      const isConnectTargetCandidate =
        connectingFromNodeId !== null && note.id !== connectingFromNodeId;

      return {
        id: note.id,
        type: 'note',
        position: note.position,
        selected: note.id === selectedNoteId,
        data: {
          note,
          stageIndex: stageByNoteId.get(note.id) ?? null,
          isStartHere: startHereSet.has(note.id),
          isRecommendedFirst: analysis.recommendedFirstId === note.id,
          isCriticalPath: criticalPathSet.has(note.id),
          isCycleNode: cycleNodeSet.has(note.id),
          highlightInsights,
          isDimmed:
            normalizedQuery.length > 0 &&
            !matchesSearchQuery(note, normalizedQuery),
          incomingCount: incomingCountByNoteId.get(note.id) ?? 0,
          outgoingCount: outgoingCountByNoteId.get(note.id) ?? 0,
          connectionRole,
          isConnectTargetCandidate,
        },
      };
    });

    return [...groupNodes, ...noteNodes];
  }, [
    groups,
    memberNotesByGroupId,
    selectedGroupId,
    activeNotes,
    selectedNoteId,
    stageByNoteId,
    startHereSet,
    analysis.recommendedFirstId,
    criticalPathSet,
    cycleNodeSet,
    highlightInsights,
    normalizedQuery,
    connectingFromNodeId,
    activeFocusNodeId,
    incomingToFocusSet,
    outgoingFromFocusSet,
    incomingCountByNoteId,
    outgoingCountByNoteId,
  ]);

  const [nodes, setNodes, onNodesChange] =
    useNodesState<CanvasFlowNodeType>(mappedNodes);

  useEffect(() => {
    setNodes((prevNodes) => {
      const prevById = new Map(prevNodes.map((n) => [n.id, n]));
      return mappedNodes.map((nextNode) => {
        const prev = prevById.get(nextNode.id);
        if (!prev || prev.type !== nextNode.type) {
          return nextNode;
        }
        if (nextNode.type === 'groupFrame' && prev.type === 'groupFrame') {
          return {
            ...prev,
            ...nextNode,
            position:
              prev.dragging || prev.resizing ? prev.position : nextNode.position,
            style: prev.resizing ? prev.style : nextNode.style,
            width: prev.resizing ? prev.width : undefined,
            height: prev.resizing ? prev.height : undefined,
            measured: prev.measured,
          };
        }
        return {
          ...prev,
          ...nextNode,
          position: prev.dragging ? prev.position : nextNode.position,
          measured: prev.measured,
        } as CanvasFlowNodeType;
      });
    });
  }, [mappedNodes, setNodes]);

  const flowEdges: TypedRelationEdgeType[] = useMemo(() => {
    const list: TypedRelationEdgeType[] = [];

    for (const edge of visibleEdges) {
      const sourceNote = activeNoteMap.get(edge.sourceId);
      const targetNote = activeNoteMap.get(edge.targetId);
      if (!sourceNote || !targetNote) continue;

      const isCycleEdge =
        edge.relation === 'depends_on' && cycleEdgeSet.has(edge.id);
      const isCriticalEdge =
        edge.relation === 'depends_on' &&
        criticalEdgePairs.has(`${edge.sourceId}->${edge.targetId}`);
      const isSelectedEdge = edge.id === selectedEdgeId;

      const touchesFocus =
        activeFocusNodeId !== null &&
        (edge.sourceId === activeFocusNodeId ||
          edge.targetId === activeFocusNodeId);

      const isHighlighted = touchesFocus || isSelectedEdge;
      const isDimmed =
        (activeFocusNodeId !== null || selectedEdgeId !== null) &&
        !isHighlighted;

      const markerColor =
        edge.relation === 'depends_on'
          ? isCycleEdge
            ? '#dc2626'
            : highlightInsights && isCriticalEdge
              ? '#eab308'
              : isHighlighted
                ? '#2563eb'
                : '#3b82f6'
          : edge.relation === 'relates_to'
            ? 'var(--text-muted)'
            : 'var(--color-accent)';

      list.push({
        id: edge.id,
        source: edge.sourceId,
        target: edge.targetId,
        type: 'typed',
        selected: isSelectedEdge,
        zIndex: isHighlighted ? 1000 : 10,
        animated:
          edge.relation === 'evolves_into' ||
          (highlightInsights && isCriticalEdge),
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 18,
          height: 18,
          color: markerColor,
        },
        data: {
          relation: edge.relation,
          label: edge.label,
          isCycleEdge,
          isCriticalEdge,
          highlightInsights,
          sourceTitle: sourceNote.title.trim() || '(ไม่มีหัวข้อ)',
          targetTitle: targetNote.title.trim() || '(ไม่มีหัวข้อ)',
          isHighlighted,
          isDimmed,
          isSelectedEdge,
        },
      });
    }

    return list;
  }, [
    visibleEdges,
    activeNoteMap,
    cycleEdgeSet,
    criticalEdgePairs,
    highlightInsights,
    activeFocusNodeId,
    selectedEdgeId,
  ]);

  const selectedNote = useMemo(
    () =>
      selectedNoteId ? activeNoteMap.get(selectedNoteId) ?? null : null,
    [selectedNoteId, activeNoteMap],
  );

  const selectedNoteConnections = useMemo(() => {
    if (!selectedNote) {
      return {
        incoming: [] as Array<{
          edgeId: string;
          noteId: string;
          title: string;
          relation: EdgeRelation;
        }>,
        outgoing: [] as Array<{
          edgeId: string;
          noteId: string;
          title: string;
          relation: EdgeRelation;
        }>,
      };
    }

    const incoming: Array<{
      edgeId: string;
      noteId: string;
      title: string;
      relation: EdgeRelation;
    }> = [];
    const outgoing: Array<{
      edgeId: string;
      noteId: string;
      title: string;
      relation: EdgeRelation;
    }> = [];

    for (const edge of visibleEdges) {
      if (edge.targetId === selectedNote.id) {
        const source = activeNoteMap.get(edge.sourceId);
        if (source) {
          incoming.push({
            edgeId: edge.id,
            noteId: source.id,
            title: source.title.trim() || '(ไม่มีหัวข้อ)',
            relation: edge.relation,
          });
        }
      }
      if (edge.sourceId === selectedNote.id) {
        const target = activeNoteMap.get(edge.targetId);
        if (target) {
          outgoing.push({
            edgeId: edge.id,
            noteId: target.id,
            title: target.title.trim() || '(ไม่มีหัวข้อ)',
            relation: edge.relation,
          });
        }
      }
    }

    return { incoming, outgoing };
  }, [selectedNote, visibleEdges, activeNoteMap]);

  const connectingSourceTitle = useMemo(() => {
    if (!connectingFromNodeId) return '';
    return (
      activeNoteMap.get(connectingFromNodeId)?.title.trim() || '(ไม่มีหัวข้อ)'
    );
  }, [connectingFromNodeId, activeNoteMap]);

  const focusNote = (noteId: string) => {
    const target = activeNoteMap.get(noteId);
    if (!target) return;

    setSelectedGroupId(null);
    setSelectedEdgeId(null);
    setSelectedNoteId(noteId);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    void setCenter(target.position.x + 144, target.position.y + 135, {
      zoom: getZoom(),
      duration: prefersReducedMotion ? 0 : 280,
    });

    const title = target.title.trim() || '(ไม่มีหัวข้อ)';
    announceLive(`โฟกัสที่โน้ต "${title}" แล้ว`);
  };

  const handleNodeDragStop: OnNodeDrag<CanvasFlowNodeType> = (_event, node) => {
    const rounded = {
      x: Math.round(node.position.x),
      y: Math.round(node.position.y),
    };

    if (node.type === 'groupFrame') {
      const prevGroup = groups.find((g) => g.id === node.id) ?? node.data.group;
      const dx = rounded.x - prevGroup.position.x;
      const dy = rounded.y - prevGroup.position.y;

      updateGroup(prevGroup.id, { position: rounded });
      if (dx !== 0 || dy !== 0) {
        for (const memberNote of activeNotes) {
          if (memberNote.groupId === prevGroup.id) {
            moveNotePosition(memberNote.id, {
              x: Math.round(memberNote.position.x + dx),
              y: Math.round(memberNote.position.y + dy),
            });
          }
        }
      }

      const groupTitle = prevGroup.title.trim() || 'กลุ่มไอเดียใหม่';
      announceLive(`ย้ายกลุ่ม "${groupTitle}" แล้ว`);
      return;
    }

    moveNotePosition(node.id, rounded);
    const title = node.data.note.title.trim() || '(ไม่มีหัวข้อ)';
    announceLive(`ย้ายตำแหน่งโน้ต "${title}" แล้ว`);
  };

  const handleNodeClick: NodeMouseHandler<CanvasFlowNodeType> = (
    _event,
    node,
  ) => {
    setSelectedEdgeId(null);
    if (node.type === 'groupFrame') {
      setSelectedNoteId(null);
      setSelectedGroupId(node.id);
      return;
    }
    setSelectedGroupId(null);
    setSelectedNoteId(node.id);
  };

  const handleEdgeClick: EdgeMouseHandler<TypedRelationEdgeType> = (
    _event,
    edge,
  ) => {
    setSelectedEdgeId(edge.id);
  };

  const handleNodeMouseEnter: NodeMouseHandler<CanvasFlowNodeType> = useCallback(
    (_event, node) => {
      if (connectingFromNodeId !== null || node.type !== 'note') return;
      setHoveredNodeId((prev) => (prev === node.id ? prev : node.id));
    },
    [connectingFromNodeId],
  );

  const handleNodeMouseLeave: NodeMouseHandler<CanvasFlowNodeType> = useCallback(
    (_event, node) => {
      if (node.type !== 'note') return;
      setHoveredNodeId((prev) => (prev === node.id ? null : prev));
    },
    [],
  );

  const handlePaneClick = useCallback(() => {
    setSelectedNoteId(null);
    setSelectedGroupId(null);
    setSelectedEdgeId(null);
    setHoveredNodeId(null);
  }, [setSelectedNoteId]);

  const miniMapNodeColor = useCallback(
    (node: CanvasFlowNodeType) => {
      if (node.type === 'groupFrame') {
        return 'rgb(128 128 128 / 0.22)';
      }
      if (node.data?.isCycleNode) return '#dc2626';
      if (highlightInsights && node.data?.isCriticalPath) {
        return '#eab308';
      }
      return 'var(--color-accent)';
    },
    [highlightInsights],
  );

  const handleConnectStart: OnConnectStart = (_event, params) => {
    if (!params.nodeId) return;
    setConnectingFromNodeId(params.nodeId);
    const sourceTitle =
      activeNoteMap.get(params.nodeId)?.title.trim() || '(ไม่มีหัวข้อ)';
    announceLive(
      `เริ่มลากเส้นเชื่อมจาก "${sourceTitle}" — ปล่อยที่จุดรับ (ซ้าย) ของโหนดปลายทาง`,
    );
  };

  const handleConnectEnd = () => {
    setConnectingFromNodeId(null);
  };

  const handleConnect = (connection: Connection) => {
    setConnectingFromNodeId(null);
    if (!connection.source || !connection.target) return;
    if (connection.source === connection.target) return;

    connectNotes(connection.source, connection.target, activeRelation);
    const sourceTitle =
      activeNoteMap.get(connection.source)?.title.trim() || '(ไม่มีหัวข้อ)';
    const targetTitle =
      activeNoteMap.get(connection.target)?.title.trim() || '(ไม่มีหัวข้อ)';
    announceLive(
      `เชื่อมโยง "${sourceTitle}" ไปยัง "${targetTitle}" ด้วยความสัมพันธ์ ${activeRelation}`,
    );
  };

  const handleCreateCanvasNote = () => {
    const index = activeNotes.length;
    setSelectedGroupId(null);
    const created = createNote({
      title: 'โน้ตใหม่บน Canvas',
      position: {
        x: 120 + (index % 4) * 300,
        y: 120 + Math.floor(index / 4) * 210,
      },
    });
    setEditingNoteId(created.id);
    announceLive('สร้างโน้ตใหม่บน Canvas แล้ว');
  };

  const handleCreateGroup = () => {
    const created = createGroup({
      title: 'กลุ่มไอเดียใหม่',
      color: 'fog',
      position: {
        x: 80 + groups.length * 40,
        y: 80 + groups.length * 40,
      },
      width: 420,
      height: 280,
    });
    setSelectedNoteId(null);
    setSelectedGroupId(created.id);
    announceLive('สร้างกลุ่มไอเดียใหม่บน Canvas แล้ว');
  };

  const handleAutoLayout = (direction: CanvasLayoutDirection) => {
    if (activeNotes.length === 0) return;
    const layoutItems = layoutCanvas(activeNotes, storeEdges, direction);
    const nextPositionById = new Map<string, NotePosition>();

    for (const item of layoutItems) {
      nextPositionById.set(item.noteId, item.position);
      moveNotePosition(item.noteId, item.position);
    }

    const updatedActiveNotes = activeNotes.map((note) => {
      const nextPos = nextPositionById.get(note.id);
      return nextPos ? { ...note, position: nextPos } : note;
    });

    for (const group of groups) {
      const members = updatedActiveNotes.filter(
        (note) => note.groupId === group.id,
      );
      const bounds = computeGroupBounds(members);
      if (bounds) {
        updateGroup(group.id, bounds);
      }
    }

    requestAnimationFrame(() => {
      void fitView({ padding: 0.16, duration: 240 });
    });
    announceLive(
      direction === 'LR'
        ? 'จัดเรียงโน้ตแบบซ้ายไปขวาแล้ว'
        : 'จัดเรียงโน้ตแบบบนลงล่างแล้ว',
    );
  };

  const handleNudgeSelected = (
    dx: number,
    dy: number,
    directionText: string,
  ) => {
    if (!selectedNote) return;
    moveNotePosition(selectedNote.id, {
      x: Math.round(selectedNote.position.x + dx),
      y: Math.round(selectedNote.position.y + dy),
    });
    const title = selectedNote.title.trim() || '(ไม่มีหัวข้อ)';
    announceLive(`ขยับโน้ต "${title}" ไปทาง${directionText}แล้ว`);
  };

  const handleClearSelection = () => {
    setSelectedNoteId(null);
    setSelectedEdgeId(null);
    announceLive('ยกเลิกการเลือกโน้ตแล้ว');
  };

  return (
    <section
      className="view-panel canvas-view"
      aria-labelledby="canvas-view-heading"
    >
      <div className="view-header">
        <h1 id="canvas-view-heading" tabIndex={-1}>
          Node Canvas
        </h1>
        <p className="view-lead">
          จัดวางไอเดียบนกระดาน 2 มิติ ลากเชื่อมเส้นความสัมพันธ์ และดูจุดเริ่มต้นหรือเส้นทางวิกฤตแบบเรียลไทม์
        </p>
      </div>

      <div className="canvas-toolbar" role="toolbar" aria-label="เครื่องมือจัดการ Canvas">
        <div className="canvas-toolbar-group">
          <label className="canvas-relation-control">
            <span className="canvas-control-label">ชนิดเส้นใหม่:</span>
            <select
              value={activeRelation}
              onChange={(event) =>
                setActiveRelation(event.target.value as EdgeRelation)
              }
              aria-label="เลือกชนิดเส้นความสัมพันธ์สำหรับการเชื่อมต่อใหม่"
            >
              {EDGE_RELATION_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="canvas-primary-button"
            onClick={handleCreateCanvasNote}
          >
            <Plus size={15} aria-hidden="true" />
            <span>+ สร้างโน้ตบน Canvas</span>
          </button>

          <button
            type="button"
            className="canvas-tool-button"
            onClick={handleCreateGroup}
          >
            <FolderPlus size={15} aria-hidden="true" />
            <span>+ สร้างกลุ่ม</span>
          </button>
        </div>

        <div className="canvas-toolbar-group">
          <button
            type="button"
            className="canvas-tool-button"
            onClick={() => handleAutoLayout('LR')}
            disabled={activeNotes.length === 0}
          >
            <LayoutGrid size={15} aria-hidden="true" />
            <span>จัดเรียง LR</span>
          </button>

          <button
            type="button"
            className="canvas-tool-button"
            onClick={() => handleAutoLayout('TB')}
            disabled={activeNotes.length === 0}
          >
            <LayoutGrid size={15} aria-hidden="true" />
            <span>จัดเรียง TB</span>
          </button>

          <button
            type="button"
            className="canvas-tool-button"
            aria-pressed={highlightInsights}
            data-active={highlightInsights ? 'true' : 'false'}
            onClick={() => {
              setHighlightInsights((prev) => {
                const next = !prev;
                announceLive(
                  next
                    ? 'เปิดการเน้น Start Here และ Critical Path แล้ว'
                    : 'ปิดการเน้น Start Here และ Critical Path แล้ว',
                );
                return next;
              });
            }}
          >
            <Sparkles size={15} aria-hidden="true" />
            <span>Highlight Start Here &amp; Critical Path</span>
          </button>
        </div>

        <div
          className="canvas-toolbar-legend"
          aria-label="คำอธิบายจุดเชื่อมต่อและทิศทางเส้นเชื่อม"
        >
          <span className="canvas-legend-item">
            <span
              className="canvas-legend-dot canvas-legend-dot-in"
              aria-hidden="true"
            />
            <span>ซ้าย = รับเข้า (IN)</span>
          </span>
          <span className="canvas-legend-item">
            <span
              className="canvas-legend-dot canvas-legend-dot-out"
              aria-hidden="true"
            />
            <span>ขวา = ลากออก (OUT)</span>
          </span>
          <span className="canvas-legend-item">
            <span className="canvas-legend-wire" aria-hidden="true">
              ●───▶
            </span>
            <span>ทิศทางเส้นเชื่อม</span>
          </span>
        </div>
      </div>

      {connectingFromNodeId !== null && (
        <div className="canvas-connect-banner" role="status">
          <span>
            กำลังลากเส้นจาก:{' '}
            <strong>&ldquo;{connectingSourceTitle}&rdquo;</strong> —
            ปล่อยที่จุดรับ (ซ้าย) ของโหนดปลายทาง
          </span>
        </div>
      )}

      {selectedNote && (
        <div
          className="canvas-selection-bar"
          role="region"
          aria-label="ควบคุมโน้ตที่เลือก"
        >
          <div className="canvas-selection-main">
            <div className="canvas-selection-info">
              <span className="canvas-selection-kicker">โน้ตที่เลือก:</span>
              <strong className="canvas-selection-title">
                {selectedNote.title.trim() || '(ไม่มีหัวข้อ)'}
              </strong>
            </div>

            <div className="canvas-selection-controls">
              <label className="canvas-relation-control">
                <span className="canvas-control-label">กลุ่ม:</span>
                <select
                  aria-label="กลุ่มของโน้ต"
                  value={
                    selectedNote.groupId &&
                    groups.some((group) => group.id === selectedNote.groupId)
                      ? selectedNote.groupId
                      : ''
                  }
                  onChange={(event) => {
                    const nextGroupId = event.target.value || undefined;
                    updateNote(selectedNote.id, { groupId: nextGroupId });
                    const noteTitle =
                      selectedNote.title.trim() || '(ไม่มีหัวข้อ)';
                    if (nextGroupId) {
                      const targetGroup = groups.find(
                        (g) => g.id === nextGroupId,
                      );
                      const groupTitle =
                        targetGroup?.title.trim() || 'กลุ่มไอเดียใหม่';
                      announceLive(
                        `ย้ายโน้ต "${noteTitle}" เข้ากลุ่ม "${groupTitle}" แล้ว`,
                      );
                    } else {
                      announceLive(`นำโน้ต "${noteTitle}" ออกจากกลุ่มแล้ว`);
                    }
                  }}
                >
                  <option value="">ไม่อยู่ในกลุ่ม</option>
                  {groups.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.title.trim() || '(ไม่มีชื่อกลุ่ม)'}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                className="canvas-tool-button"
                onClick={() => setEditingNoteId(selectedNote.id)}
              >
                <Pencil size={14} aria-hidden="true" />
                <span>แก้ไขโน้ต</span>
              </button>

              <div
                className="canvas-nudge-group"
                role="group"
                aria-label="ขยับตำแหน่งโน้ตทีละ 40 พิกเซล"
              >
                <button
                  type="button"
                  className="canvas-nudge-button"
                  onClick={() =>
                    handleNudgeSelected(0, -NUDGE_STEP, 'ด้านบน')
                  }
                  aria-label="ขยับโน้ตขึ้น 40 พิกเซล"
                  title="ขยับขึ้น"
                >
                  <ArrowUp size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="canvas-nudge-button"
                  onClick={() =>
                    handleNudgeSelected(0, NUDGE_STEP, 'ด้านล่าง')
                  }
                  aria-label="ขยับโน้ตลง 40 พิกเซล"
                  title="ขยับลง"
                >
                  <ArrowDown size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="canvas-nudge-button"
                  onClick={() => handleNudgeSelected(-NUDGE_STEP, 0, 'ซ้าย')}
                  aria-label="ขยับโน้ตไปทางซ้าย 40 พิกเซล"
                  title="ขยับซ้าย"
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="canvas-nudge-button"
                  onClick={() => handleNudgeSelected(NUDGE_STEP, 0, 'ขวา')}
                  aria-label="ขยับโน้ตไปทางขวา 40 พิกเซล"
                  title="ขยับขวา"
                >
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                className="canvas-tool-button"
                onClick={handleClearSelection}
              >
                <X size={14} aria-hidden="true" />
                <span>ยกเลิกการเลือก</span>
              </button>
            </div>
          </div>

          <div className="canvas-selection-links">
            <div className="canvas-connection-group">
              <span className="canvas-connection-label">รับจาก (In):</span>
              {selectedNoteConnections.incoming.length === 0 ? (
                <span className="canvas-connection-empty">ไม่มีเส้นเข้า</span>
              ) : (
                selectedNoteConnections.incoming.map((item) => (
                  <button
                    key={item.edgeId}
                    type="button"
                    className="canvas-connection-chip canvas-connection-chip-in"
                    onClick={() => focusNote(item.noteId)}
                    title={`คลิกเพื่อไปยังโน้ตต้นทาง "${item.title}" (${item.relation})`}
                  >
                    <span aria-hidden="true">←</span>
                    <span className="canvas-connection-chip-title">
                      {item.title}
                    </span>
                    <span className="canvas-connection-chip-rel">
                      {item.relation}
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="canvas-connection-group">
              <span className="canvas-connection-label">
                เชื่อมต่อไป (Out):
              </span>
              {selectedNoteConnections.outgoing.length === 0 ? (
                <span className="canvas-connection-empty">ไม่มีเส้นออก</span>
              ) : (
                selectedNoteConnections.outgoing.map((item) => (
                  <button
                    key={item.edgeId}
                    type="button"
                    className="canvas-connection-chip canvas-connection-chip-out"
                    onClick={() => focusNote(item.noteId)}
                    title={`คลิกเพื่อไปยังโน้ตปลายทาง "${item.title}" (${item.relation})`}
                  >
                    <span className="canvas-connection-chip-title">
                      {item.title}
                    </span>
                    <span className="canvas-connection-chip-rel">
                      {item.relation}
                    </span>
                    <span aria-hidden="true">→</span>
                  </button>
                ))
              )}
            </div>

            <span className="canvas-connection-hint">
              คลิกป้ายบนเส้นเชื่อมเพื่อเปลี่ยนชนิดหรือลบเส้น
            </span>
          </div>
        </div>
      )}

      <div className="canvas-stage">
        <ReactFlow
          nodes={nodes}
          edges={flowEdges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onNodeDragStop={handleNodeDragStop}
          onNodeClick={handleNodeClick}
          onNodeMouseEnter={handleNodeMouseEnter}
          onNodeMouseLeave={handleNodeMouseLeave}
          onEdgeClick={handleEdgeClick}
          onPaneClick={handlePaneClick}
          connectionLineType={ConnectionLineType.SmoothStep}
          connectionLineStyle={CONNECTION_LINE_STYLE}
          onConnectStart={handleConnectStart}
          onConnectEnd={handleConnectEnd}
          onConnect={handleConnect}
          colorMode="system"
          fitView
          fitViewOptions={FIT_VIEW_OPTIONS}
          minZoom={0.25}
          maxZoom={1.75}
          deleteKeyCode={null}
        >
          <Background gap={20} size={1.2} />
          <Controls showInteractive={false} />
          <MiniMap pannable zoomable nodeColor={miniMapNodeColor} />
        </ReactFlow>
      </div>
    </section>
  );
}

export function NodeCanvasView() {
  return (
    <ReactFlowProvider>
      <NodeCanvasInner />
    </ReactFlowProvider>
  );
}
