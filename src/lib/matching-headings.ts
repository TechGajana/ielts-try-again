import type { ReadingDifficulty, ReadingQuestion } from './reading-content';

export type NumberingStyle = 'roman_lower' | 'roman_upper' | 'numeric';
export type ExerciseStatus = 'draft' | 'published';

export interface MatchingHeadingParagraph {
  id: string;
  label: string; // "A", "B", "C"...
  content: string;
}

export interface MatchingHeadingItem {
  id: string;
  numeral: string; // "i", "ii", "iii"... | "I", "II"... | "1", "2"...
  text: string;
}

export interface MatchingHeadingsExercise {
  id?: string;
  title: string;
  exerciseCode: string;
  source?: string;
  instructions: string;
  numberingStyle: NumberingStyle;
  status: ExerciseStatus;
  timerMinutes?: number;
  difficulty?: ReadingDifficulty;
  paragraphs: MatchingHeadingParagraph[];
  headings: MatchingHeadingItem[];
  answerKey: Record<string, string>; // { [paragraphLabel]: headingId }
}

export const DEFAULT_MATCHING_HEADINGS_INSTRUCTIONS =
  'The reading passage has several paragraphs. Choose the correct heading for each paragraph from the list of headings below.';

const ROMAN_VALUES: [number, string][] = [
  [1000, 'm'],
  [900, 'cm'],
  [500, 'd'],
  [400, 'cd'],
  [100, 'c'],
  [90, 'xc'],
  [50, 'l'],
  [40, 'xl'],
  [10, 'x'],
  [9, 'ix'],
  [5, 'v'],
  [4, 'iv'],
  [1, 'i'],
];

export function toRoman(num: number): string {
  if (!Number.isFinite(num) || num < 1) return String(num);
  let remaining = Math.floor(num);
  let result = '';
  for (const [value, symbol] of ROMAN_VALUES) {
    while (remaining >= value) {
      result += symbol;
      remaining -= value;
    }
  }
  return result;
}

export function formatNumeral(oneBasedIndex: number, style: NumberingStyle): string {
  if (style === 'numeric') return String(oneBasedIndex);
  const roman = toRoman(oneBasedIndex);
  return style === 'roman_upper' ? roman.toUpperCase() : roman;
}

export function paragraphLabelFromIndex(index: number): string {
  // Supports A-Z, then AA, AB...
  let n = index;
  let label = '';
  do {
    label = String.fromCharCode(65 + (n % 26)) + label;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return label;
}

export function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/**
 * Relabels paragraphs sequentially (A, B, C...) and remaps answerKey
 * so each paragraph preserves its assigned headingId across moves/deletions.
 */
export function relabelParagraphsAndKey(
  paragraphs: MatchingHeadingParagraph[],
  answerKey: Record<string, string>,
): { paragraphs: MatchingHeadingParagraph[]; answerKey: Record<string, string> } {
  const nextKey: Record<string, string> = {};
  const nextParagraphs = paragraphs.map((p, index) => {
    const nextLabel = paragraphLabelFromIndex(index);
    const assigned = answerKey[p.label];
    if (assigned) {
      nextKey[nextLabel] = assigned;
    }
    return { ...p, label: nextLabel };
  });
  return { paragraphs: nextParagraphs, answerKey: nextKey };
}

export function relabelHeadings(
  headings: MatchingHeadingItem[],
  style: NumberingStyle,
): MatchingHeadingItem[] {
  return headings.map((h, index) => ({
    ...h,
    numeral: formatNumeral(index + 1, style),
  }));
}

export function createEmptyExercise(nextNumber = 1): MatchingHeadingsExercise {
  const paragraphs: MatchingHeadingParagraph[] = [
    { id: makeId('p'), label: 'A', content: '' },
    { id: makeId('p'), label: 'B', content: '' },
    { id: makeId('p'), label: 'C', content: '' },
    { id: makeId('p'), label: 'D', content: '' },
  ];
  const headings: MatchingHeadingItem[] = Array.from({ length: 6 }, (_, i) => ({
    id: makeId('h'),
    numeral: formatNumeral(i + 1, 'roman_lower'),
    text: '',
  }));
  return {
    title: '',
    exerciseCode: `Exercise ${nextNumber}`,
    source: '',
    instructions: DEFAULT_MATCHING_HEADINGS_INSTRUCTIONS,
    numberingStyle: 'roman_lower',
    status: 'draft',
    timerMinutes: 15,
    difficulty: 'Medium',
    paragraphs,
    headings,
    answerKey: {},
  };
}

export interface ValidationIssue {
  code: string;
  message: string;
  severity: 'error' | 'warning';
  target?: string; // e.g. 'title', 'paragraph:A', 'heading:h_1', 'headings'
}

export interface ValidationResult {
  validForPublish: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  paragraphErrors: Record<string, string[]>;
  duplicateHeadingIds: Set<string>;
  assignedByHeadingId: Record<string, string[]>; // headingId -> paragraph labels
}

export function validateMatchingHeadings(exercise: MatchingHeadingsExercise): ValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const paragraphErrors: Record<string, string[]> = {};
  const assignedByHeadingId: Record<string, string[]> = {};

  const pushParaError = (label: string, msg: string) => {
    if (!paragraphErrors[label]) paragraphErrors[label] = [];
    paragraphErrors[label].push(msg);
  };

  if (!exercise.title.trim()) {
    errors.push({ code: 'MISSING_TITLE', message: 'Passage title is required.', severity: 'error', target: 'title' });
  }
  if (!exercise.instructions.trim()) {
    errors.push({
      code: 'MISSING_INSTRUCTIONS',
      message: 'Instructions are required.',
      severity: 'error',
      target: 'instructions',
    });
  }
  if (exercise.paragraphs.length === 0) {
    errors.push({
      code: 'NO_PARAGRAPHS',
      message: 'Add at least one paragraph.',
      severity: 'error',
      target: 'paragraphs',
    });
  }

  const headingIds = new Set(exercise.headings.map((h) => h.id));

  // Validate headings
  if (exercise.headings.length === 0) {
    errors.push({
      code: 'NO_HEADINGS',
      message: 'Add headings to match against the paragraphs.',
      severity: 'error',
      target: 'headings',
    });
  } else if (exercise.headings.length < exercise.paragraphs.length) {
    errors.push({
      code: 'FEWER_HEADINGS_THAN_PARAGRAPHS',
      message: `You have ${exercise.headings.length} headings for ${exercise.paragraphs.length} paragraphs. Total headings must be at least equal to total paragraphs.`,
      severity: 'error',
      target: 'headings',
    });
  } else if (exercise.headings.length === exercise.paragraphs.length && exercise.paragraphs.length > 0) {
    warnings.push({
      code: 'NO_DISTRACTORS',
      message: 'No distractor headings. IELTS Matching Headings typically includes 1–3 extra unused headings.',
      severity: 'warning',
      target: 'headings',
    });
  }

  for (const heading of exercise.headings) {
    if (!heading.text.trim()) {
      errors.push({
        code: 'EMPTY_HEADING',
        message: `Heading ${heading.numeral} cannot be empty.`,
        severity: 'error',
        target: `heading:${heading.id}`,
      });
    }
  }

  // Validate paragraphs & answer key
  for (const paragraph of exercise.paragraphs) {
    if (!paragraph.content.trim()) {
      const msg = `Paragraph ${paragraph.label} has no text.`;
      errors.push({ code: 'EMPTY_PARAGRAPH', message: msg, severity: 'error', target: `paragraph:${paragraph.label}` });
      pushParaError(paragraph.label, 'Content is required');
    }

    const assignedHeadingId = exercise.answerKey[paragraph.label];
    if (!assignedHeadingId) {
      const msg = `Paragraph ${paragraph.label} is missing an assigned heading.`;
      errors.push({ code: 'MISSING_ANSWER', message: msg, severity: 'error', target: `answer:${paragraph.label}` });
      pushParaError(paragraph.label, 'Assign a heading');
    } else if (!headingIds.has(assignedHeadingId)) {
      const msg = `Paragraph ${paragraph.label} references a deleted or missing heading.`;
      errors.push({ code: 'ORPHAN_ANSWER', message: msg, severity: 'error', target: `answer:${paragraph.label}` });
      pushParaError(paragraph.label, 'Orphan heading reference');
    } else {
      if (!assignedByHeadingId[assignedHeadingId]) assignedByHeadingId[assignedHeadingId] = [];
      assignedByHeadingId[assignedHeadingId].push(paragraph.label);
    }
  }

  const duplicateHeadingIds = new Set<string>();
  for (const [headingId, labels] of Object.entries(assignedByHeadingId)) {
    if (labels.length > 1) {
      duplicateHeadingIds.add(headingId);
      const heading = exercise.headings.find((h) => h.id === headingId);
      const numeral = heading?.numeral ?? '?';
      errors.push({
        code: 'DUPLICATE_HEADING_ASSIGNMENT',
        message: `Heading ${numeral} is assigned to multiple paragraphs (${labels.join(', ')}).`,
        severity: 'error',
        target: `heading:${headingId}`,
      });
    }
  }

  return {
    validForPublish: errors.length === 0,
    errors,
    warnings,
    paragraphErrors,
    duplicateHeadingIds,
    assignedByHeadingId,
  };
}

/**
 * Smart Bulk Import parser for raw IELTS Matching Headings text.
 * Supports:
 * - Optional title & exercise code at top
 * - Paragraphs marked as "Paragraph A", "A.", "A)", "[A]", "**Paragraph A**", or standalone "A"
 * - "List of Headings" / "Headings" section with Roman (i, ii, I, II) or numeric (1, 2) prefixes
 * - "Answer Key" / "Answers" section with "A: v", "Paragraph A - iv", "1. v", etc.
 */
export interface ParsedImportResult {
  exercise: MatchingHeadingsExercise;
  summary: {
    paragraphsCount: number;
    headingsCount: number;
    answersCount: number;
    detectedStyle: NumberingStyle;
  };
}

const ROMAN_NUMERAL_RE = /^(?:[ivxlcdm]+|[IVXLCDM]+)$/;

function parseRomanValue(token: string): number | null {
  const upper = token.toUpperCase();
  if (!/^[IVXLCDM]+$/.test(upper)) return null;
  const map: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0;
  for (let i = 0; i < upper.length; i++) {
    const curr = map[upper[i]];
    const next = map[upper[i + 1]] ?? 0;
    if (!curr) return null;
    total += curr < next ? -curr : curr;
  }
  return total;
}

export function parseMatchingHeadingsText(rawText: string): ParsedImportResult {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');

  const headingsSectionRe = /^(?:#+\s*)?(?:\*\*)?(?:list\s+of\s+headings|headings)(?:\*\*)?[:\s]*$/i;
  const answerSectionRe = /^(?:#+\s*)?(?:\*\*)?(?:answer\s*key|answers|key)(?:\*\*)?[:\s]*$/i;

  let section: 'pre' | 'paragraphs' | 'headings' | 'answers' = 'pre';
  const preLines: string[] = [];
  const rawParagraphs: { label: string; lines: string[] }[] = [];
  const rawHeadings: { token: string; text: string }[] = [];
  const rawAnswerLines: string[] = [];

  // Paragraph start patterns:
  // "Paragraph A", "**Paragraph A**", "Paragraph A: text...", "A. text...", "A) text...", "[A] text...", or standalone "A"
  const paraHeaderOnlyRe = /^(?:#+\s*)?(?:\*\*)?(?:paragraph\s+([A-Z])|\[([A-Z])\]|([A-Z]))(?:\*\*)?[:.)]?\s*$/i;
  const paraInlineRe = /^(?:\*\*)?(?:paragraph\s+([A-Z])|\[([A-Z])\]|([A-Z])[.)])(?:\*\*)?\s+(.+)$/;

  // Heading line pattern: "i. Text", "i) Text", "i - Text", "i — Text", "1. Text", "I. Text"
  const headingLineRe = /^\s*(?:\*\*)?([ivxlcdm]+|[IVXLCDM]+|\d{1,2})(?:\*\*)?\s*[.):\-–—]\s+(.+)$/;
  const headingSpaceRe = /^\s*([ivxlcdm]{1,5}|[IVXLCDM]{1,5})\s{1,4}([A-Z“"'].+)$/;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (headingsSectionRe.test(trimmed)) {
      section = 'headings';
      continue;
    }
    if (answerSectionRe.test(trimmed)) {
      section = 'answers';
      continue;
    }

    if (section === 'pre' || section === 'paragraphs') {
      const headerOnly = paraHeaderOnlyRe.exec(trimmed);
      const inlineMatch = !headerOnly ? paraInlineRe.exec(trimmed) : null;

      if (headerOnly) {
        const label = (headerOnly[1] || headerOnly[2] || headerOnly[3]).toUpperCase();
        section = 'paragraphs';
        rawParagraphs.push({ label, lines: [] });
        continue;
      }
      if (inlineMatch) {
        const label = (inlineMatch[1] || inlineMatch[2] || inlineMatch[3]).toUpperCase();
        const content = inlineMatch[4].trim();
        section = 'paragraphs';
        rawParagraphs.push({ label, lines: [content] });
        continue;
      }

      if (section === 'pre') {
        if (trimmed) preLines.push(trimmed);
      } else if (rawParagraphs.length > 0) {
        // Preserve blank lines inside paragraphs only if paragraph already has content
        if (trimmed || rawParagraphs[rawParagraphs.length - 1].lines.length > 0) {
          rawParagraphs[rawParagraphs.length - 1].lines.push(rawLine.trimEnd());
        }
      }
      continue;
    }

    if (section === 'headings') {
      if (!trimmed) continue;
      const m = headingLineRe.exec(trimmed) ?? headingSpaceRe.exec(trimmed);
      if (m) {
        rawHeadings.push({ token: m[1].trim(), text: m[2].trim() });
      } else if (rawHeadings.length > 0) {
        // Continuation of previous heading
        rawHeadings[rawHeadings.length - 1].text += ` ${trimmed}`;
      }
      continue;
    }

    if (section === 'answers') {
      if (trimmed) rawAnswerLines.push(trimmed);
    }
  }

  // Extract title & exerciseCode from preLines
  let title = '';
  let exerciseCode = '';
  let source = '';
  if (preLines.length > 0) {
    const first = preLines[0].replace(/^#+\s*/, '').replace(/^\*\*|\*\*$/g, '').trim();
    const codeMatch = /^((?:RQ\d+T\d+|Exercise\s+\d+|[A-Z]{1,4}\d+[A-Z0-9]*))\s*[:\-–—]\s*(.+)$/i.exec(first);
    if (codeMatch) {
      exerciseCode = codeMatch[1].trim();
      title = codeMatch[2].trim();
    } else {
      title = first;
    }
    if (preLines.length > 1 && /^source\s*:/i.test(preLines[1])) {
      source = preLines[1].replace(/^source\s*:/i, '').trim();
    }
  }

  // Detect numberingStyle from rawHeadings
  let detectedStyle: NumberingStyle = 'roman_lower';
  if (rawHeadings.length > 0) {
    const firstToken = rawHeadings[0].token;
    if (/^\d+$/.test(firstToken)) {
      detectedStyle = 'numeric';
    } else if (/^[IVXLCDM]+$/.test(firstToken) && firstToken === firstToken.toUpperCase() && !/^[ivxlcdm]+$/.test(firstToken)) {
      detectedStyle = 'roman_upper';
    } else {
      detectedStyle = 'roman_lower';
    }
  }

  // Build paragraphs
  const paragraphs: MatchingHeadingParagraph[] = rawParagraphs.map((rp, index) => ({
    id: makeId('p'),
    label: paragraphLabelFromIndex(index),
    content: rp.lines.join('\n').trim(),
  }));

  // Map original paragraph labels (e.g. if pasted started at B) to normalized labels
  const originalLabelToNormalized = new Map<string, string>();
  rawParagraphs.forEach((rp, idx) => {
    originalLabelToNormalized.set(rp.label.toUpperCase(), paragraphLabelFromIndex(idx));
  });

  // Build headings
  const headings: MatchingHeadingItem[] = rawHeadings.map((rh, index) => ({
    id: makeId('h'),
    numeral: formatNumeral(index + 1, detectedStyle),
    text: rh.text.trim(),
  }));

  // Helper to resolve an answer token (e.g. "v", "V", "5") to heading.id
  const resolveHeadingId = (token: string): string | undefined => {
    const clean = token.trim().replace(/[.)]/g, '');
    // Match exact token from rawHeadings first
    const rawIdx = rawHeadings.findIndex((h) => h.token.toLowerCase() === clean.toLowerCase());
    if (rawIdx !== -1 && headings[rawIdx]) return headings[rawIdx].id;

    // Match numeric index
    if (/^\d+$/.test(clean)) {
      const idx = Number(clean) - 1;
      if (headings[idx]) return headings[idx].id;
    }

    // Match Roman value
    if (ROMAN_NUMERAL_RE.test(clean)) {
      const val = parseRomanValue(clean);
      if (val && headings[val - 1]) return headings[val - 1].id;
    }

    return undefined;
  };

  // Parse answers
  const answerKey: Record<string, string> = {};
  const joinedAnswers = rawAnswerLines.join('\n');
  // Split by newlines or commas/semicolons if inline (e.g. "A: v, B: ii, C: i")
  const answerTokens = joinedAnswers.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);

  for (let i = 0; i < answerTokens.length; i++) {
    const item = answerTokens[i];
    // e.g. "Paragraph A: v", "A: v", "A - v", "A = v", "A -> v", "1. Paragraph A: v"
    const kv = /^(?:\d+\.\s*)?(?:paragraph\s+)?([A-Z])\s*[:=\-–—>]+\s*([ivxlcdm]+|\d+)/i.exec(item);
    if (kv) {
      const rawLabel = kv[1].toUpperCase();
      const targetLabel = originalLabelToNormalized.get(rawLabel) ?? rawLabel;
      const headingId = resolveHeadingId(kv[2]);
      if (headingId) answerKey[targetLabel] = headingId;
      continue;
    }

    // Positional fallback: "1. v" or "1) v" -> maps to i-th paragraph
    const pos = /^(\d+)\s*[.):\-–—]\s*([ivxlcdm]+|\d+)$/i.exec(item);
    if (pos) {
      const pIdx = Number(pos[1]) - 1;
      const targetPara = paragraphs[pIdx];
      const headingId = resolveHeadingId(pos[2]);
      if (targetPara && headingId) answerKey[targetPara.label] = headingId;
    }
  }

  return {
    exercise: {
      title,
      exerciseCode,
      source,
      instructions: DEFAULT_MATCHING_HEADINGS_INSTRUCTIONS,
      numberingStyle: detectedStyle,
      status: 'draft',
      timerMinutes: 15,
      difficulty: 'Medium',
      paragraphs,
      headings,
      answerKey,
    },
    summary: {
      paragraphsCount: paragraphs.length,
      headingsCount: headings.length,
      answersCount: Object.keys(answerKey).length,
      detectedStyle,
    },
  };
}

/**
 * Compiles a MatchingHeadingsExercise into the Firestore `readingTasks` document shape
 * so it remains 100% compatible with the student practice engine (`ReadingAttemptClient`),
 * auto-scoring (`submitAttempt`), and Mock Tests, while preserving the full structured schema.
 */
export function toReadingTaskPayload(exercise: MatchingHeadingsExercise, taskNumber: number) {
  const passage = exercise.paragraphs
    .map((p) => `### Paragraph ${p.label}\n\n${p.content.trim()}`)
    .join('\n\n');

  const optionLabels = exercise.headings.map((h) => `${h.numeral} — ${h.text.trim()}`);
  const headingById = new Map(exercise.headings.map((h) => [h.id, h]));

  const questions: ReadingQuestion[] = exercise.paragraphs.map((p, index) => ({
    id: `q${index + 1}`,
    text: `Paragraph ${p.label}`,
    options: optionLabels,
  }));

  const correctAnswers: Record<string, string> = {};
  exercise.paragraphs.forEach((p, index) => {
    const hId = exercise.answerKey[p.label];
    const h = hId ? headingById.get(hId) : undefined;
    if (h) {
      correctAnswers[`q${index + 1}`] = `${h.numeral} — ${h.text.trim()}`;
    }
  });

  return {
    questionType: 'Matching Headings' as const,
    taskNumber,
    title: exercise.title.trim(),
    description: exercise.source?.trim() ? `Source: ${exercise.source.trim()}` : '',
    passage,
    passageFormat: 'markdown' as const,
    instructions: exercise.instructions.trim() || DEFAULT_MATCHING_HEADINGS_INSTRUCTIONS,
    timerMinutes: exercise.timerMinutes ?? 15,
    difficulty: exercise.difficulty ?? ('Medium' as const),
    status: exercise.status === 'published' ? ('Published' as const) : ('Draft' as const),
    questions,
    correctAnswers,
    matchingHeadings: {
      title: exercise.title.trim(),
      exerciseCode: exercise.exerciseCode.trim(),
      source: exercise.source?.trim() ?? '',
      instructions: exercise.instructions.trim() || DEFAULT_MATCHING_HEADINGS_INSTRUCTIONS,
      numberingStyle: exercise.numberingStyle,
      status: exercise.status,
      paragraphs: exercise.paragraphs,
      headings: exercise.headings,
      answerKey: exercise.answerKey,
    },
  };
}

/**
 * Hydrates a MatchingHeadingsExercise from a Firestore `readingTasks` document.
 * Falls back gracefully for legacy Matching Headings tasks created before the redesign.
 */
export function fromReadingTaskDoc(id: string, data: Record<string, unknown>): MatchingHeadingsExercise {
  const safeData = data && typeof data === 'object' ? data : {};
  const structured =
    safeData.matchingHeadings && typeof safeData.matchingHeadings === 'object'
      ? (safeData.matchingHeadings as Partial<MatchingHeadingsExercise>)
      : undefined;

  if (structured && Array.isArray(structured.paragraphs) && Array.isArray(structured.headings)) {
    const numberingStyle: NumberingStyle =
      structured.numberingStyle === 'roman_upper' || structured.numberingStyle === 'numeric'
        ? structured.numberingStyle
        : 'roman_lower';

    const paragraphs: MatchingHeadingParagraph[] = structured.paragraphs
      .filter((p): p is MatchingHeadingParagraph => Boolean(p && typeof p === 'object'))
      .map((p, idx) => ({
        id: typeof p.id === 'string' && p.id ? p.id : `${id}_p_${idx}`,
        label: typeof p.label === 'string' && p.label ? p.label : paragraphLabelFromIndex(idx),
        content: typeof p.content === 'string' ? p.content : '',
      }));

    const headings: MatchingHeadingItem[] = structured.headings
      .filter((h): h is MatchingHeadingItem => Boolean(h && typeof h === 'object'))
      .map((h, idx) => ({
        id: typeof h.id === 'string' && h.id ? h.id : `${id}_h_${idx}`,
        numeral: typeof h.numeral === 'string' && h.numeral ? h.numeral : formatNumeral(idx + 1, numberingStyle),
        text: typeof h.text === 'string' ? h.text : '',
      }));

    const rawKey =
      structured.answerKey && typeof structured.answerKey === 'object' && !Array.isArray(structured.answerKey)
        ? structured.answerKey
        : {};
    const answerKey: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawKey)) {
      if (typeof k === 'string' && typeof v === 'string') answerKey[k] = v;
    }

    return {
      id,
      title: String(structured.title ?? safeData.title ?? '').trim(),
      exerciseCode: String(structured.exerciseCode ?? `Task ${Number(safeData.taskNumber) || 1}`),
      source: typeof structured.source === 'string' ? structured.source : '',
      instructions: String(structured.instructions ?? safeData.instructions ?? DEFAULT_MATCHING_HEADINGS_INSTRUCTIONS),
      numberingStyle,
      status: safeData.status === 'Draft' ? 'draft' : 'published',
      timerMinutes: Number(safeData.timerMinutes) || 15,
      difficulty: (safeData.difficulty as ReadingDifficulty) ?? 'Medium',
      paragraphs,
      headings,
      answerKey,
    };
  }

  // Legacy fallback conversion
  const rawPassage = typeof safeData.passage === 'string' ? safeData.passage : '';
  const rawQuestions = Array.isArray(safeData.questions)
    ? (safeData.questions.filter((q): q is ReadingQuestion => Boolean(q && typeof q === 'object')) as ReadingQuestion[])
    : [];
  const rawCorrect =
    safeData.correctAnswers && typeof safeData.correctAnswers === 'object' && !Array.isArray(safeData.correctAnswers)
      ? (safeData.correctAnswers as Record<string, unknown>)
      : {};

  const paragraphs: MatchingHeadingParagraph[] = rawQuestions.length
    ? rawQuestions.map((_, idx) => ({
        id: `${id}_p_${idx}`,
        label: paragraphLabelFromIndex(idx),
        content: idx === 0 ? rawPassage : '',
      }))
    : [{ id: `${id}_p_0`, label: 'A', content: rawPassage }];

  const optionSet = Array.from(
    new Set(
      rawQuestions.flatMap((q) =>
        Array.isArray(q.options) ? q.options.filter((opt): opt is string => typeof opt === 'string') : [],
      ),
    ),
  );
  const headings: MatchingHeadingItem[] = optionSet.map((opt, idx) => ({
    id: `${id}_h_${idx}`,
    numeral: formatNumeral(idx + 1, 'roman_lower'),
    text: opt.replace(/^(?:[ivxlcdm]+|[IVXLCDM]+|\d+)\s*[.)\-–—]\s*/, '').trim() || opt,
  }));

  const answerKey: Record<string, string> = {};
  rawQuestions.forEach((q, idx) => {
    const ans = typeof q.id === 'string' ? rawCorrect[q.id] : undefined;
    if (typeof ans === 'string') {
      const optIdx = optionSet.indexOf(ans);
      if (optIdx !== -1 && headings[optIdx]) {
        answerKey[paragraphLabelFromIndex(idx)] = headings[optIdx].id;
      }
    }
  });

  return {
    id,
    title: typeof safeData.title === 'string' ? safeData.title : '',
    exerciseCode: `Task ${Number(safeData.taskNumber) || 1}`,
    source: '',
    instructions: typeof safeData.instructions === 'string' ? safeData.instructions : DEFAULT_MATCHING_HEADINGS_INSTRUCTIONS,
    numberingStyle: 'roman_lower',
    status: safeData.status === 'Draft' ? 'draft' : 'published',
    timerMinutes: Number(safeData.timerMinutes) || 15,
    difficulty: (safeData.difficulty as ReadingDifficulty) ?? 'Medium',
    paragraphs,
    headings,
    answerKey,
  };
}
