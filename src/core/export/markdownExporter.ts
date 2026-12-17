import type { NoteNode } from '../../types/note.ts';
import type { WorkflowAnalysis } from '../../types/graph.ts';

const CONTROL_AND_NEWLINE_PATTERN = /[\r\n\x00-\x1F\x7F]+/g;

function sanitizeMarkdownInline(value: string): string {
  return value.replace(CONTROL_AND_NEWLINE_PATTERN, ' ').trim();
}

/**
 * Converts a WorkflowAnalysis result into a clean, actionable TODO.md plan.
 */
export function exportWorkflowToMarkdown(
  boardTitle: string,
  notes: readonly NoteNode[],
  analysis: WorkflowAnalysis,
): string {
  const noteMap = new Map<string, NoteNode>(notes.map((n) => [n.id, n]));
  const lines: string[] = [];
  const safeBoardTitle = sanitizeMarkdownInline(boardTitle) || 'Workspace';

  const safeNoteLabel = (note: NoteNode): string =>
    sanitizeMarkdownInline(note.title) || note.id;

  lines.push(`# 🧭 Workflow Plan: ${safeBoardTitle}`);
  lines.push('');

  if (analysis.recommendedFirstId) {
    const first = noteMap.get(analysis.recommendedFirstId);
    const firstMeta = analysis.startCandidates[0];
    if (first && firstMeta) {
      lines.push(
        `> **Recommended #1 Start Here:** **${safeNoteLabel(first)}** (ปลดล็อกงานต่อได้ ${firstMeta.unlocksCount} รายการ)`,
      );
      lines.push('');
    }
  }

  lines.push('## 🚀 Start Here (เริ่มทำได้ทันที)');
  if (analysis.startCandidates.length === 0) {
    lines.push('- *ยังไม่มีงานที่พร้อมเริ่มในขณะนี้*');
  } else {
    for (const candidate of analysis.startCandidates) {
      const note = noteMap.get(candidate.noteId);
      if (!note) continue;
      const pinTag = candidate.isPinned ? ' 📌' : '';
      lines.push(
        `- [ ] **${safeNoteLabel(note)}**${pinTag} — ปลดล็อก ${candidate.unlocksCount} งานถัดไป`,
      );
    }
  }
  lines.push('');

  lines.push('## 📋 Execution Stages (ลำดับขั้นการทำงาน)');
  if (analysis.stages.length === 0) {
    lines.push('- *ไม่มีรายการงานที่ค้างอยู่*');
  } else {
    for (const stage of analysis.stages) {
      lines.push(`### Stage ${stage.stageIndex + 1}`);
      for (const noteId of stage.noteIds) {
        const note = noteMap.get(noteId);
        if (!note) continue;
        const blockers = analysis.blockedByMap[noteId] ?? [];
        const blockerText =
          blockers.length > 0
            ? ` *(รอ: ${blockers
                .map((b) => {
                  const blockerNote = noteMap.get(b);
                  return blockerNote ? safeNoteLabel(blockerNote) : b;
                })
                .join(', ')})*`
            : '';
        lines.push(`- [ ] ${safeNoteLabel(note)}${blockerText}`);
      }
      lines.push('');
    }
  }

  if (analysis.criticalPathIds.length > 0) {
    const pathNames = analysis.criticalPathIds
      .map((id) => {
        const note = noteMap.get(id);
        return note ? safeNoteLabel(note) : id;
      })
      .join(' → ');
    lines.push('## 🔥 Critical Path');
    lines.push(`- ${pathNames}`);
    lines.push('');
  }

  if (analysis.cycleNodeIds.length > 0) {
    const cycleNames = analysis.cycleNodeIds
      .map((id) => {
        const note = noteMap.get(id);
        return note ? safeNoteLabel(note) : id;
      })
      .join(', ');
    lines.push('## ⚠️ Circular Dependency Warnings');
    lines.push(`- โน้ตที่ติดเงื่อนไขวนซ้ำ: ${cycleNames}`);
    lines.push('');
  }

  if (analysis.isolatedIdeaIds.length > 0) {
    lines.push('## 💡 Unlinked Ideas (ยังไม่ได้เชื่อมเข้า Workflow)');
    for (const id of analysis.isolatedIdeaIds) {
      const note = noteMap.get(id);
      if (!note) continue;
      lines.push(`- ${safeNoteLabel(note)}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
