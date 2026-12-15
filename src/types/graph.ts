export type EdgeRelation = 'depends_on' | 'relates_to' | 'evolves_into';

export interface NoteEdge {
  id: string;
  sourceId: string;
  targetId: string;
  relation: EdgeRelation;
  label?: string;
}

export interface StartCandidate {
  noteId: string;
  unlocksCount: number;
  isPinned: boolean;
}

export interface WorkflowStage {
  stageIndex: number;
  noteIds: string[];
}

export interface WorkflowAnalysis {
  /** All active (non-archived, non-trashed) incomplete notes with 0 incomplete prerequisites */
  startHereIds: string[];
  /** Ranked start candidates ordered by downstream unlock impact, pinned status, and creation time */
  startCandidates: StartCandidate[];
  /** Top recommended starting note ID, or null when no incomplete start nodes exist */
  recommendedFirstId: string | null;
  /** Kahn topological wave layers for active incomplete notes */
  stages: WorkflowStage[];
  /** Longest weighted dependency chain among acyclic active incomplete notes */
  criticalPathIds: string[];
  /** Map of incomplete noteId -> array of incomplete prerequisite noteIds */
  blockedByMap: Record<string, string[]>;
  /** Active incomplete noteIds stuck in or blocked by dependency cycles */
  cycleNodeIds: string[];
  /** depends_on edge IDs connecting cycleNodeIds */
  cycleEdgeIds: string[];
  /** Active notes with zero edges of any relation type */
  isolatedIdeaIds: string[];
}
