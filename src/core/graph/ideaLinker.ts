import type { EdgeRelation, NoteEdge } from '../../types/graph.ts';
import type { NoteNode, NoteStatus } from '../../types/note.ts';

export interface IdeaLinkSuggestion {
  id: string;
  sourceId: string;
  targetId: string;
  relation: EdgeRelation;
  score: number;
  reasons: string[];
}

const MIN_SUGGESTION_SCORE = 0.2;
const SAME_GROUP_BONUS = 0.14;
export const MAX_SUGGESTION_CANDIDATE_NOTES = 250;

const STOP_WORDS = new Set<string>([
  // English stop words
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'are', 'was',
  'were', 'has', 'have', 'had', 'can', 'will', 'not', 'but', 'use', 'using',
  'via', 'you', 'your', 'our', 'out', 'all', 'any', 'new', 'one', 'two',
  'per', 'off', 'etc', 'how', 'why', 'what', 'when', 'where', 'who',
  // Thai common function words
  'และ', 'หรือ', 'ที่', 'ใน', 'ของ', 'จาก', 'กับ', 'ให้', 'ได้', 'เป็น',
  'ไม่', 'มี', 'การ', 'ความ', 'นี้', 'นั้น', 'เพื่อ', 'สำหรับ', 'แบบ', 'แล้ว',
  'ยัง', 'จะ', 'ต้อง', 'ควร', 'อยู่', 'ด้วย', 'แต่', 'ก็', 'คือ', 'ถ้า',
  'เมื่อ', 'โดย', 'ตาม', 'บน', 'ลง', 'ขึ้น', 'เข้า', 'ออก', 'มา', 'ไป',
  'ทำ', 'ใช้', 'แค่', 'ส่วน', 'ยังไม่ได้', 'ผ่าน', 'ต่อ', 'กัน', 'เอา', 'ไว้',
]);

const PREREQ_THAI_KEYWORDS = [
  'ออกแบบ',
  'สเปก',
  'วิจัย',
  'โครงสร้าง',
  'วางแผน',
  'วิเคราะห์',
  'สำรวจ',
] as const;

const PREREQ_EN_KEYWORDS = [
  'schema',
  'design',
  'spec',
  'research',
  'plan',
  'setup',
  'api',
  'database',
  'architecture',
] as const;

const DOWNSTREAM_THAI_KEYWORDS = [
  'พัฒนา',
  'สร้าง',
  'ทดสอบ',
  'ปล่อย',
  'เชื่อมต่อ',
  'ส่งออก',
  'เปิดตัว',
] as const;

const DOWNSTREAM_EN_KEYWORDS = [
  'ui',
  'build',
  'implement',
  'test',
  'deploy',
  'export',
  'release',
  'launch',
] as const;

type WordSegmenter = {
  segment(input: string): Iterable<{ segment: string; isWordLike?: boolean }>;
};

let cachedSegmenter: WordSegmenter | null | undefined;

function getWordSegmenter(): WordSegmenter | null {
  if (cachedSegmenter !== undefined) {
    return cachedSegmenter;
  }
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    try {
      cachedSegmenter = new Intl.Segmenter('th', { granularity: 'word' });
      return cachedSegmenter;
    } catch {
      cachedSegmenter = null;
      return null;
    }
  }
  cachedSegmenter = null;
  return null;
}

function collectNoteText(note: NoteNode): string {
  const parts: string[] = [note.title, note.body];
  for (const item of note.checklist) {
    if (item.text) {
      parts.push(item.text);
    }
  }
  return parts.join(' ');
}

function tokenizeText(rawText: string): Set<string> {
  const tokens = new Set<string>();
  const normalized = rawText.trim().toLowerCase();
  if (!normalized) {
    return tokens;
  }

  const segmenter = getWordSegmenter();
  if (segmenter) {
    for (const part of segmenter.segment(normalized)) {
      if (part.isWordLike === false) continue;
      const token = part.segment.trim();
      if (token.length < 2) continue;
      if (!/[\p{L}\p{N}]/u.test(token)) continue;
      if (STOP_WORDS.has(token)) continue;
      tokens.add(token);
    }
  } else {
    const matches = normalized.match(/[\p{L}\p{N}_-]+/gu);
    if (matches) {
      for (const raw of matches) {
        const token = raw.trim();
        if (token.length < 2 || STOP_WORDS.has(token)) continue;
        tokens.add(token);
      }
    }
  }

  // Ensure underscore/hyphen English compounds also retain whole word parts
  const asciiMatches = normalized.match(/[a-z0-9]{2,}/g);
  if (asciiMatches) {
    for (const word of asciiMatches) {
      if (!STOP_WORDS.has(word)) {
        tokens.add(word);
      }
    }
  }

  return tokens;
}

interface NormalizedLabel {
  key: string;
  display: string;
}

function normalizeLabels(labels: readonly string[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const raw of labels) {
    const trimmed = raw.trim().replace(/^#+/, '');
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!map.has(key)) {
      map.set(key, trimmed);
    }
  }
  return map;
}

function makeUndirectedPairKey(aId: string, bId: string): string {
  return aId < bId ? `${aId}::${bId}` : `${bId}::${aId}`;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function countStageKeywords(rawText: string, tokens: Set<string>): {
  prereqHits: number;
  downstreamHits: number;
} {
  const lowerText = rawText.toLowerCase();
  let prereqHits = 0;
  let downstreamHits = 0;

  for (const kw of PREREQ_THAI_KEYWORDS) {
    if (lowerText.includes(kw)) {
      prereqHits += 1;
    }
  }
  for (const kw of PREREQ_EN_KEYWORDS) {
    const wordRegex = new RegExp(`\\b${escapeRegExp(kw)}\\b`, 'i');
    if (tokens.has(kw) || wordRegex.test(lowerText)) {
      prereqHits += 1;
    }
  }

  for (const kw of DOWNSTREAM_THAI_KEYWORDS) {
    if (lowerText.includes(kw)) {
      downstreamHits += 1;
    }
  }
  for (const kw of DOWNSTREAM_EN_KEYWORDS) {
    const wordRegex = new RegExp(`\\b${escapeRegExp(kw)}\\b`, 'i');
    if (tokens.has(kw) || wordRegex.test(lowerText)) {
      downstreamHits += 1;
    }
  }

  return { prereqHits, downstreamHits };
}

function statusStageRank(status: NoteStatus): number {
  switch (status) {
    case 'done':
      return 3;
    case 'in_progress':
      return 2;
    case 'todo':
      return 1;
    case 'idea':
      return 0;
  }
}

function compareDefaultOrder(a: NoteNode, b: NoteNode): number {
  if (a.pinned !== b.pinned) {
    return a.pinned ? -1 : 1;
  }
  const timeCmp = a.createdAt.localeCompare(b.createdAt);
  if (timeCmp !== 0) {
    return timeCmp;
  }
  return a.id.localeCompare(b.id);
}

interface NoteFeatures {
  note: NoteNode;
  rawText: string;
  tokens: Set<string>;
  labels: Map<string, string>;
  prereqHits: number;
  downstreamHits: number;
}

function inferRelationAndDirection(
  a: NoteFeatures,
  b: NoteFeatures,
  hasStrongTopicOverlap: boolean,
): { sourceId: string; targetId: string; relation: EdgeRelation } {
  // Net early-stage bias: positive means note leans prerequisite/design; negative means downstream/build
  const biasA = a.prereqHits - a.downstreamHits;
  const biasB = b.prereqHits - b.downstreamHits;

  const aIsPrereq = biasA > biasB && (a.prereqHits > 0 || b.downstreamHits > 0);
  const bIsPrereq = biasB > biasA && (b.prereqHits > 0 || a.downstreamHits > 0);

  if (aIsPrereq) {
    return { sourceId: a.note.id, targetId: b.note.id, relation: 'depends_on' };
  }
  if (bIsPrereq) {
    return { sourceId: b.note.id, targetId: a.note.id, relation: 'depends_on' };
  }

  const statusA = a.note.status;
  const statusB = b.note.status;

  // Completed or active execution work feeding into upcoming idea/todo tasks
  const aDoneToUpcoming =
    (statusA === 'done' && (statusB === 'idea' || statusB === 'todo')) ||
    (statusA === 'in_progress' && statusB === 'todo');
  const bDoneToUpcoming =
    (statusB === 'done' && (statusA === 'idea' || statusA === 'todo')) ||
    (statusB === 'in_progress' && statusA === 'todo');

  if (aDoneToUpcoming && !bDoneToUpcoming) {
    return { sourceId: a.note.id, targetId: b.note.id, relation: 'depends_on' };
  }
  if (bDoneToUpcoming && !aDoneToUpcoming) {
    return { sourceId: b.note.id, targetId: a.note.id, relation: 'depends_on' };
  }

  // Idea maturing into todo / in_progress with strong topic overlap
  if (hasStrongTopicOverlap) {
    const aEvolvesToB =
      statusA === 'idea' && (statusB === 'todo' || statusB === 'in_progress');
    const bEvolvesToA =
      statusB === 'idea' && (statusA === 'todo' || statusA === 'in_progress');

    if (aEvolvesToB && !bEvolvesToA) {
      return {
        sourceId: a.note.id,
        targetId: b.note.id,
        relation: 'evolves_into',
      };
    }
    if (bEvolvesToA && !aEvolvesToB) {
      return {
        sourceId: b.note.id,
        targetId: a.note.id,
        relation: 'evolves_into',
      };
    }
  }

  // Fallback status progression (done/in_progress -> idea/todo)
  const rankA = statusStageRank(statusA);
  const rankB = statusStageRank(statusB);
  if (rankA >= 2 && rankB <= 1 && rankA > rankB) {
    return { sourceId: a.note.id, targetId: b.note.id, relation: 'depends_on' };
  }
  if (rankB >= 2 && rankA <= 1 && rankB > rankA) {
    return { sourceId: b.note.id, targetId: a.note.id, relation: 'depends_on' };
  }

  const [first, second] =
    compareDefaultOrder(a.note, b.note) <= 0 ? [a.note, b.note] : [b.note, a.note];
  return {
    sourceId: first.id,
    targetId: second.id,
    relation: 'relates_to',
  };
}

function insertTopSuggestion(
  top: IdeaLinkSuggestion[],
  candidate: IdeaLinkSuggestion,
  limit: number,
): void {
  top.push(candidate);
  top.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.id.localeCompare(b.id);
  });
  if (top.length > limit) {
    top.pop();
  }
}

/**
 * Discovers unlinked active note pairs with overlapping Thai/English topics,
 * shared labels, or shared cluster groups, and infers the best relation.
 */
export function suggestIdeaLinks(
  notes: readonly NoteNode[],
  edges: readonly NoteEdge[],
  limit = 8,
): IdeaLinkSuggestion[] {
  if (limit <= 0) return [];

  const filteredActive = notes.filter((note) => !note.archived && !note.trashed);
  if (filteredActive.length < 2) return [];

  const activeNotes =
    filteredActive.length > MAX_SUGGESTION_CANDIDATE_NOTES
      ? [...filteredActive]
          .sort((a, b) => {
            const timeCmp = b.updatedAt.localeCompare(a.updatedAt);
            if (timeCmp !== 0) return timeCmp;
            return a.id.localeCompare(b.id);
          })
          .slice(0, MAX_SUGGESTION_CANDIDATE_NOTES)
      : filteredActive;

  const connectedPairs = new Set<string>();
  for (const edge of edges) {
    if (edge.sourceId !== edge.targetId) {
      connectedPairs.add(makeUndirectedPairKey(edge.sourceId, edge.targetId));
    }
  }

  const features: NoteFeatures[] = activeNotes.map((note) => {
    const rawText = collectNoteText(note);
    const tokens = tokenizeText(rawText);
    const { prereqHits, downstreamHits } = countStageKeywords(rawText, tokens);
    return {
      note,
      rawText,
      tokens,
      labels: normalizeLabels(note.labels),
      prereqHits,
      downstreamHits,
    };
  });

  // Document frequency across active notes for IDF weighting
  const docFreq = new Map<string, number>();
  for (const item of features) {
    for (const token of item.tokens) {
      docFreq.set(token, (docFreq.get(token) ?? 0) + 1);
    }
  }

  const idfMap = new Map<string, number>();
  const totalDocs = features.length;
  for (const [token, df] of docFreq.entries()) {
    idfMap.set(token, Math.log((totalDocs + 1) / (df + 1)) + 1);
  }

  const normMap = new Map<string, number>();
  for (const item of features) {
    let sumSq = 0;
    for (const token of item.tokens) {
      const w = idfMap.get(token) ?? 1;
      sumSq += w * w;
    }
    normMap.set(item.note.id, Math.sqrt(sumSq));
  }

  const suggestions: IdeaLinkSuggestion[] = [];

  for (let i = 0; i < features.length; i += 1) {
    const a = features[i];
    for (let j = i + 1; j < features.length; j += 1) {
      const b = features[j];

      if (connectedPairs.has(makeUndirectedPairKey(a.note.id, b.note.id))) {
        continue;
      }

      // 1. Shared labels intersection
      const sharedLabels: NormalizedLabel[] = [];
      for (const [key, display] of a.labels.entries()) {
        if (b.labels.has(key)) {
          sharedLabels.push({ key, display });
        }
      }
      sharedLabels.sort((x, y) => x.key.localeCompare(y.key));

      // 2. Token overlap with IDF-weighted cosine similarity
      const sharedTokens: Array<{ token: string; idf: number }> = [];
      let dotProduct = 0;
      for (const token of a.tokens) {
        if (b.tokens.has(token)) {
          const idf = idfMap.get(token) ?? 1;
          dotProduct += idf * idf;
          sharedTokens.push({ token, idf });
        }
      }
      sharedTokens.sort((x, y) => {
        if (y.idf !== x.idf) return y.idf - x.idf;
        return x.token.localeCompare(y.token);
      });

      const normA = normMap.get(a.note.id) ?? 0;
      const normB = normMap.get(b.note.id) ?? 0;
      const tokenCosine =
        normA > 0 && normB > 0 ? dotProduct / (normA * normB) : 0;

      // 3. Shared cluster group bonus
      const sameGroup =
        Boolean(a.note.groupId) && a.note.groupId === b.note.groupId;

      const labelScore =
        sharedLabels.length > 0
          ? Math.min(0.85, 0.45 + (sharedLabels.length - 1) * 0.25)
          : 0;
      const tokenScore = tokenCosine * 0.75;
      const groupScore = sameGroup ? SAME_GROUP_BONUS : 0;

      const totalScore = Math.round((labelScore + tokenScore + groupScore) * 1000) / 1000;

      if (totalScore < MIN_SUGGESTION_SCORE) {
        continue;
      }

      const reasons: string[] = [];
      if (sharedLabels.length > 0) {
        const labelList = sharedLabels
          .slice(0, 3)
          .map((item) => `#${item.display}`)
          .join(', ');
        reasons.push(`ป้ายกำกับตรงกัน: ${labelList}`);
      }
      if (sharedTokens.length > 0) {
        const topKeywords = sharedTokens
          .slice(0, 4)
          .map((item) => item.token)
          .join(', ');
        reasons.push(`คำสำคัญร่วม: ${topKeywords}`);
      }
      if (sameGroup) {
        reasons.push('อยู่ในกลุ่มเดียวกัน');
      }

      const hasStrongTopicOverlap =
        sharedLabels.length > 0 || sharedTokens.length >= 2 || tokenCosine >= 0.25;

      const { sourceId, targetId, relation } = inferRelationAndDirection(
        a,
        b,
        hasStrongTopicOverlap,
      );

      insertTopSuggestion(
        suggestions,
        {
          id: `suggest:${sourceId}->${targetId}`,
          sourceId,
          targetId,
          relation,
          score: totalScore,
          reasons,
        },
        limit,
      );
    }
  }

  return suggestions;
}
