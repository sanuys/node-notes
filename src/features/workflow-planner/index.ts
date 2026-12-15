/**
 * Workflow Planner View Module (`src/features/workflow-planner`)
 *
 * Phase 1 UI contract:
 * - RecommendedStartBanner: Highlights `analysis.recommendedFirstId` and `unlocksCount`
 * - StageColumns: Renders `analysis.stages` (Stage 1, Stage 2, ...) with blocked-by chips
 * - CriticalPathSummary & CycleWarningBanner: Surfaces bottlenecks & dependency loops
 * - ExportMarkdownAction: Calls `exportWorkflowToMarkdown()` for 1-click TODO.md download/copy
 */
export const WORKFLOW_PLANNER_MODULE_ID = 'workflow-planner' as const;
export { WorkflowPlannerView } from './WorkflowPlannerView.tsx';
