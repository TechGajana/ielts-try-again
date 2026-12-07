import type { ReadingDifficulty, ReadingQuestion, ReadingQuestionType } from './reading-content';

export type UnifiedQuestionType =
  | 'mcq'
  | 'true_false_not_given'
  | 'matching_information'
  | 'matching_headings'
  | 'matching_features'
  | 'matching_sentence_endings'
  | 'sentence_completion'
  | 'completion_structured'
  | 'diagram_labelling'
  | 'short_answer';

export type PassageMode = 'sectioned' | 'lettered' | 'plain';
export type NumberingStyle = 'roman_lower' | 'roman_upper' | 'numeric';
export type CompletionSubMode = 'summary' | 'note' | 'table' | 'flowchart';
export type ExerciseStatus = 'draft' | 'published';

export interface PassageSection {
  id: string;
  heading: string;
  body: string;
}

export interface LetteredParagraph {
  id: string;
  label: string;
  content: string;
}

export interface PassageData {
  mode: PassageMode;
  intro?: string;
  sections: PassageSection[];
  paragraphs: LetteredParagraph[];
  plainText: string;
}

export interface MatchingHeadingsPayload {
  type: 'matching_headings';
  numberingStyle: NumberingStyle;
  headings: { id: string; label: string; text: string }[];
  answers: Record<string, string>; // { [paragraphLabel]: headingId }
}

export interface MatchingSentenceEndingsPayload {
  type: 'matching_sentence_endings';
  stems: { id: string; number: number; text: string; correctEndingId: string; relevantSection?: string }[];
  endings: { id: string; letter: string; text: string }[];
}

export interface MatchingFeaturesPayload {
  type: 'matching_features';
  featureListTitle: string;
  allowReuse: boolean;
  features: { id: string; letter: string; name: string }[];
  statements: { id: string; number: number; text: string; correctFeatureId: string; relevantSection?: string }[];
}

export interface MatchingInformationPayload {
  type: 'matching_information';
  allowReuse: boolean;
  statements: { id: string; number: number; text: string; correctParagraphLabel: string; keyInfoNote?: string }[];
}

export interface TrueFalseNotGivenPayload {
  type: 'true_false_not_given';
  mode: 'TFNG' | 'YNNG';
  statements: {
    id: string;
    number: number;
    text: string;
    answer: 'TRUE' | 'FALSE' | 'NOT GIVEN' | 'YES' | 'NO' | '';
    relevantSection?: string;
  }[];
}

export interface CompletionItem {
  id: string;
  number: number;
  prompt: string;
  acceptedAnswers: string[];
  relevantSection?: string;
}

export interface SentenceCompletionPayload {
  type: 'sentence_completion';
  wordLimitRule: string;
  maxWords: number;
  allowNumbers: boolean;
  items: CompletionItem[];
}

export interface ShortAnswerPayload {
  type: 'short_answer';
  wordLimitRule: string;
  maxWords: number;
  allowNumbers: boolean;
  items: CompletionItem[];
}

export interface FlowchartStep {
  id: string;
  stepLabel: string;
  stepTitle: string;
  body: string;
  sectionDivider?: string;
}

export interface StructuredAnswerEntry {
  number: number;
  acceptedAnswers: string[];
  relevantSection?: string;
}

export interface CompletionStructuredPayload {
  type: 'completion_structured';
  subMode: CompletionSubMode;
  wordLimitRule: string;
  maxWords: number;
  allowNumbers: boolean;
  summaryTitle: string;
  summaryBody: string;
  tableTitle: string;
  tableHeaders: string[];
  tableRows: string[][];
  flowchartTitle: string;
  flowchartSteps: FlowchartStep[];
  answers: StructuredAnswerEntry[];
}

export interface McqOption {
  letter: string;
  text: string;
}

export interface McqQuestionItem {
  id: string;
  number: number;
  prompt: string;
  options: McqOption[];
  correctLetters: string[];
  relevantSection?: string;
}

export interface McqPayload {
  type: 'mcq';
  selectionMode: 'single' | 'multiple';
  questions: McqQuestionItem[];
}

export interface DiagramLabelItem {
  id: string;
  number: number;
  acceptedAnswers: string[];
  xPercent?: number;
  yPercent?: number;
  hint?: string;
  relevantSection?: string;
}

export interface DiagramLabellingPayload {
  type: 'diagram_labelling';
  diagramKey: string;
  imageUrl: string;
  imageAlt: string;
  diagramTitle: string;
  wordLimitRule: string;
  maxWords: number;
  allowNumbers: boolean;
  pinMode: 'static_list' | 'interactive_pins';
  labels: DiagramLabelItem[];
}

export type QuestionSetPayload =
  | McqPayload
  | MatchingHeadingsPayload
  | MatchingSentenceEndingsPayload
  | MatchingFeaturesPayload
  | MatchingInformationPayload
  | TrueFalseNotGivenPayload
  | SentenceCompletionPayload
  | ShortAnswerPayload
  | CompletionStructuredPayload
  | DiagramLabellingPayload;

export interface UnifiedReadingExercise {
  id?: string;
  title: string;
  exerciseCode: string;
  questionType: UnifiedQuestionType;
  instructions: string;
  source?: string;
  status: ExerciseStatus;
  timerMinutes: number;
  difficulty: ReadingDifficulty;
  passage: PassageData;
  questionSet: QuestionSetPayload;
}

export const QUESTION_TYPE_META: Record<
  UnifiedQuestionType,
  {
    label: string;
    shortLabel: string;
    firestoreType: ReadingQuestionType;
    defaultInstructions: string;
    defaultPassageMode: PassageMode;
  }
> = {
  mcq: {
    label: 'Multiple Choice Questions',
    shortLabel: 'MCQ',
    firestoreType: 'Multiple Choice',
    defaultInstructions: 'Choose the correct letter, A, B, C or D.',
    defaultPassageMode: 'sectioned',
  },
  matching_headings: {
    label: 'Matching Headings',
    shortLabel: 'Headings',
    firestoreType: 'Matching Headings',
    defaultInstructions:
      'The reading passage has several paragraphs. Choose the correct heading for each paragraph from the list of headings below.',
    defaultPassageMode: 'lettered',
  },
  matching_sentence_endings: {
    label: 'Matching Sentence Endings',
    shortLabel: 'Sentence Endings',
    firestoreType: 'Matching Sentence Endings',
    defaultInstructions: 'Complete each sentence with the correct ending, A–J, below.',
    defaultPassageMode: 'sectioned',
  },
  matching_features: {
    label: 'Matching Features',
    shortLabel: 'Features',
    firestoreType: 'Matching Features',
    defaultInstructions:
      'Look at the following statements and the list of items below. Match each statement with the correct item.',
    defaultPassageMode: 'sectioned',
  },
  matching_information: {
    label: 'Matching Information',
    shortLabel: 'Match Info',
    firestoreType: 'Matching Information',
    defaultInstructions:
      'The reading passage has several paragraphs. Which paragraph contains the following information?',
    defaultPassageMode: 'lettered',
  },
  true_false_not_given: {
    label: 'True / False / Not Given',
    shortLabel: 'TFNG / YNNG',
    firestoreType: 'Identifying Information',
    defaultInstructions:
      'Do the following statements agree with the information given in the reading passage? Write TRUE, FALSE, or NOT GIVEN.',
    defaultPassageMode: 'sectioned',
  },
  sentence_completion: {
    label: 'Sentence Completion',
    shortLabel: 'Sentence Comp.',
    firestoreType: 'Sentence Completion',
    defaultInstructions:
      'Complete the sentences below. Choose NO MORE THAN THREE WORDS from the passage for each answer.',
    defaultPassageMode: 'sectioned',
  },
  short_answer: {
    label: 'Short Answer Questions',
    shortLabel: 'Short Answer',
    firestoreType: 'Short Answer Questions',
    defaultInstructions:
      'Answer the questions below. Choose NO MORE THAN THREE WORDS AND/OR A NUMBER from the passage for each answer.',
    defaultPassageMode: 'sectioned',
  },
  completion_structured: {
    label: 'Summary / Note / Table / Flow-Chart',
    shortLabel: 'Structured Comp.',
    firestoreType: 'Summary/Note/Table/Flow-Chart Completion',
    defaultInstructions:
      'Complete the summary/notes/table/flow-chart below. Choose ONE WORD ONLY or NO MORE THAN TWO WORDS from the passage for each answer.',
    defaultPassageMode: 'sectioned',
  },
  diagram_labelling: {
    label: 'Diagram Labelling',
    shortLabel: 'Diagram',
    firestoreType: 'Diagram Label Completion',
    defaultInstructions:
      'Label the diagram below. Choose NO MORE THAN TWO WORDS from the passage for each answer.',
    defaultPassageMode: 'sectioned',
  },
};

export const WORD_LIMIT_PRESETS: { label: string; maxWords: number; allowNumbers: boolean }[] = [
  { label: 'ONE WORD ONLY', maxWords: 1, allowNumbers: false },
  { label: 'ONE WORD AND/OR A NUMBER', maxWords: 1, allowNumbers: true },
  { label: 'NO MORE THAN TWO WORDS', maxWords: 2, allowNumbers: false },
  { label: 'NO MORE THAN TWO WORDS AND/OR A NUMBER', maxWords: 2, allowNumbers: true },
  { label: 'NO MORE THAN THREE WORDS', maxWords: 3, allowNumbers: false },
  { label: 'NO MORE THAN THREE WORDS AND/OR A NUMBER', maxWords: 3, allowNumbers: true },
  { label: 'NO MORE THAN FOUR WORDS AND/OR A NUMBER', maxWords: 4, allowNumbers: true },
];

export function firestoreTypeToUnified(firestoreType: string): UnifiedQuestionType | null {
  switch (firestoreType) {
    case 'Multiple Choice':
      return 'mcq';
    case 'Matching Headings':
      return 'matching_headings';
    case 'Matching Sentence Endings':
      return 'matching_sentence_endings';
    case 'Matching Features':
      return 'matching_features';
    case 'Matching Information':
      return 'matching_information';
    case 'Identifying Information':
    case "Identifying Writer's Views":
      return 'true_false_not_given';
    case 'Sentence Completion':
      return 'sentence_completion';
    case 'Short Answer Questions':
      return 'short_answer';
    case 'Summary/Note/Table/Flow-Chart Completion':
      return 'completion_structured';
    case 'Diagram Label Completion':
      return 'diagram_labelling';
    default:
      return null;
  }
}

export function uid(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

const ROMAN_PAIRS: [number, string][] = [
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

export function formatHeadingNumeral(oneBased: number, style: NumberingStyle): string {
  if (style === 'numeric') return String(oneBased);
  let rem = Math.max(1, Math.floor(oneBased));
  let res = '';
  for (const [val, sym] of ROMAN_PAIRS) {
    while (rem >= val) {
      res += sym;
      rem -= val;
    }
  }
  return style === 'roman_upper' ? res.toUpperCase() : res;
}

export function letterFromIndex(index: number): string {
  let n = index;
  let s = '';
  do {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
}

/**
 * Counts words using IELTS rules:
 * - Hyphenated words (e.g. "well-known") count as 1 word
 * - Numbers/symbols count as 1 token if allowNumbers, or 1 word otherwise
 */
export function countIeltsWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function extractBlankTokens(text: string): number[] {
  const matches = text.matchAll(/\{\{(\d+)\}\}/g);
  const nums: number[] = [];
  for (const m of matches) {
    const n = Number(m[1]);
    if (Number.isInteger(n) && n > 0) nums.push(n);
  }
  return nums;
}

export function getStructuredBlankNumbers(payload: CompletionStructuredPayload): number[] {
  const all = new Set<number>();
  if (payload.subMode === 'summary' || payload.subMode === 'note') {
    extractBlankTokens(payload.summaryBody).forEach((n) => all.add(n));
  } else if (payload.subMode === 'table') {
    for (const row of payload.tableRows) {
      for (const cell of row) {
        extractBlankTokens(cell).forEach((n) => all.add(n));
      }
    }
  } else if (payload.subMode === 'flowchart') {
    for (const step of payload.flowchartSteps) {
      extractBlankTokens(step.body).forEach((n) => all.add(n));
    }
  }
  return Array.from(all).sort((a, b) => a - b);
}

export function createDefaultQuestionSet(type: UnifiedQuestionType): QuestionSetPayload {
  switch (type) {
    case 'mcq':
      return {
        type: 'mcq',
        selectionMode: 'single',
        questions: [1, 2, 3].map((n) => ({
          id: uid('mcq'),
          number: n,
          prompt: '',
          options: ['A', 'B', 'C', 'D'].map((letter) => ({ letter, text: '' })),
          correctLetters: [],
        })),
      };
    case 'diagram_labelling':
      return {
        type: 'diagram_labelling',
        diagramKey: '',
        imageUrl: '',
        imageAlt: '',
        diagramTitle: 'Diagram Labelling',
        wordLimitRule: 'NO MORE THAN TWO WORDS',
        maxWords: 2,
        allowNumbers: false,
        pinMode: 'static_list',
        labels: [1, 2, 3, 4].map((n) => ({
          id: uid('dl'),
          number: n,
          acceptedAnswers: [],
        })),
      };
    case 'matching_headings':
      return {
        type: 'matching_headings',
        numberingStyle: 'roman_lower',
        headings: Array.from({ length: 6 }, (_, i) => ({
          id: uid('hd'),
          label: formatHeadingNumeral(i + 1, 'roman_lower'),
          text: '',
        })),
        answers: {},
      };
    case 'matching_sentence_endings':
      return {
        type: 'matching_sentence_endings',
        stems: [1, 2, 3, 4].map((n) => ({ id: uid('st'), number: n, text: '', correctEndingId: '' })),
        endings: ['A', 'B', 'C', 'D', 'E', 'F'].map((letter) => ({ id: uid('en'), letter, text: '' })),
      };
    case 'matching_features':
      return {
        type: 'matching_features',
        featureListTitle: 'List of People / Features',
        allowReuse: true,
        features: ['A', 'B', 'C', 'D'].map((letter) => ({ id: uid('ft'), letter, name: '' })),
        statements: [1, 2, 3, 4].map((n) => ({ id: uid('ms'), number: n, text: '', correctFeatureId: '' })),
      };
    case 'matching_information':
      return {
        type: 'matching_information',
        allowReuse: true,
        statements: [1, 2, 3, 4].map((n) => ({
          id: uid('mi'),
          number: n,
          text: '',
          correctParagraphLabel: '',
          keyInfoNote: '',
        })),
      };
    case 'true_false_not_given':
      return {
        type: 'true_false_not_given',
        mode: 'TFNG',
        statements: [1, 2, 3, 4].map((n) => ({ id: uid('tf'), number: n, text: '', answer: '' })),
      };
    case 'sentence_completion':
      return {
        type: 'sentence_completion',
        wordLimitRule: 'NO MORE THAN THREE WORDS',
        maxWords: 3,
        allowNumbers: false,
        items: [1, 2, 3, 4].map((n) => ({ id: uid('sc'), number: n, prompt: '', acceptedAnswers: [] })),
      };
    case 'short_answer':
      return {
        type: 'short_answer',
        wordLimitRule: 'NO MORE THAN THREE WORDS AND/OR A NUMBER',
        maxWords: 3,
        allowNumbers: true,
        items: [1, 2, 3, 4].map((n) => ({ id: uid('sa'), number: n, prompt: '', acceptedAnswers: [] })),
      };
    case 'completion_structured':
      return {
        type: 'completion_structured',
        subMode: 'summary',
        wordLimitRule: 'NO MORE THAN TWO WORDS',
        maxWords: 2,
        allowNumbers: false,
        summaryTitle: 'Summary',
        summaryBody: 'Write your summary here and click Insert Blank to add {{1}} or {{2}}.',
        tableTitle: 'Complete the table below',
        tableHeaders: ['Category', 'Details', 'Outcome'],
        tableRows: [
          ['Item 1', 'Example {{1}}', 'Result {{2}}'],
          ['Item 2', 'Detail here', 'Outcome here'],
        ],
        flowchartTitle: 'Process Flow-Chart',
        flowchartSteps: [
          { id: uid('fc'), stepLabel: 'STEP 1', stepTitle: 'Initial Stage', body: 'Describe stage {{1}}.' },
          { id: uid('fc'), stepLabel: 'STEP 2', stepTitle: 'Next Stage', body: 'Describe stage {{2}}.' },
        ],
        answers: [
          { number: 1, acceptedAnswers: [] },
          { number: 2, acceptedAnswers: [] },
        ],
      };
  }
}

export function createEmptyUnifiedExercise(
  type: UnifiedQuestionType = 'matching_headings',
  nextNumber = 1,
): UnifiedReadingExercise {
  const meta = QUESTION_TYPE_META[type];
  return {
    title: '',
    exerciseCode: `Exercise ${nextNumber}`,
    questionType: type,
    instructions: meta.defaultInstructions,
    source: '',
    status: 'draft',
    timerMinutes: 15,
    difficulty: 'Medium',
    passage: {
      mode: meta.defaultPassageMode,
      intro: '',
      sections: [{ id: uid('sec'), heading: '', body: '' }],
      paragraphs: ['A', 'B', 'C', 'D'].map((label) => ({ id: uid('para'), label, content: '' })),
      plainText: '',
    },
    questionSet: createDefaultQuestionSet(type),
  };
}

export function getExerciseQuestionCount(exercise: UnifiedReadingExercise): number {
  const qs = exercise.questionSet;
  switch (qs.type) {
    case 'mcq':
      return qs.questions.length;
    case 'matching_headings':
      return exercise.passage.paragraphs.length;
    case 'matching_sentence_endings':
      return qs.stems.length;
    case 'matching_features':
    case 'matching_information':
    case 'true_false_not_given':
      return qs.statements.length;
    case 'sentence_completion':
    case 'short_answer':
      return qs.items.length;
    case 'completion_structured':
      return qs.answers.length;
    case 'diagram_labelling':
      return qs.labels.length;
  }
}

export function detectInstructionRangeMismatch(
  instructions: string,
  actualCount: number,
): { expectedCount: number; rangeText: string; suggestedInstructions: string } | null {
  if (actualCount <= 0) return null;
  const m = /\b(Questions?\s+(\d+)\s*[-–—]\s*(\d+))\b/i.exec(instructions);
  if (!m) return null;
  const start = Number(m[2]);
  const end = Number(m[3]);
  if (!Number.isInteger(start) || !Number.isInteger(end) || end < start) return null;
  const expectedCount = end - start + 1;
  if (expectedCount === actualCount) return null;
  const nextEnd = start + actualCount - 1;
  const nextRange = `Questions ${start}–${nextEnd}`;
  return {
    expectedCount,
    rangeText: m[1],
    suggestedInstructions: instructions.replace(m[1], nextRange),
  };
}

export interface UnifiedValidationIssue {
  code: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface UnifiedValidationResult {
  validForPublish: boolean;
  errors: UnifiedValidationIssue[];
  warnings: UnifiedValidationIssue[];
}

export function validateUnifiedExercise(exercise: UnifiedReadingExercise): UnifiedValidationResult {
  const errors: UnifiedValidationIssue[] = [];
  const warnings: UnifiedValidationIssue[] = [];

  if (!exercise.title.trim()) {
    errors.push({ code: 'MISSING_TITLE', message: 'Passage title is required.', severity: 'error' });
  }
  if (!exercise.instructions.trim()) {
    errors.push({ code: 'MISSING_INSTRUCTIONS', message: 'Instructions are required.', severity: 'error' });
  }

  // Passage check
  const { passage } = exercise;
  if (passage.mode === 'lettered') {
    if (passage.paragraphs.length === 0) {
      errors.push({ code: 'NO_PARAGRAPHS', message: 'Add at least one lettered paragraph.', severity: 'error' });
    } else if (passage.paragraphs.some((p) => !p.content.trim())) {
      errors.push({
        code: 'EMPTY_PARAGRAPH',
        message: 'Every lettered paragraph must have content.',
        severity: 'error',
      });
    }
  } else if (passage.mode === 'sectioned') {
    const hasContent =
      Boolean(passage.intro?.trim()) || passage.sections.some((s) => s.body.trim().length > 0);
    if (!hasContent) {
      errors.push({ code: 'EMPTY_PASSAGE', message: 'Add passage content to at least one section.', severity: 'error' });
    }
  } else if (!passage.plainText.trim()) {
    errors.push({ code: 'EMPTY_PASSAGE', message: 'Passage text is required.', severity: 'error' });
  }

  const qs = exercise.questionSet;
  const validParagraphLabels = new Set(passage.paragraphs.map((p) => p.label.trim().toUpperCase()));

  const rangeMismatch = detectInstructionRangeMismatch(exercise.instructions, getExerciseQuestionCount(exercise));
  if (rangeMismatch) {
    warnings.push({
      code: 'COUNT_MISMATCH',
      message: `Instructions say "${rangeMismatch.rangeText}" (${rangeMismatch.expectedCount} items), but this exercise has ${getExerciseQuestionCount(exercise)}.`,
      severity: 'warning',
    });
  }

  if (qs.type === 'mcq') {
    if (qs.questions.length === 0) {
      errors.push({ code: 'NO_QUESTIONS', message: 'Add at least one MCQ question.', severity: 'error' });
    }
    for (const q of qs.questions) {
      if (!q.prompt.trim()) {
        errors.push({ code: 'EMPTY_PROMPT', message: `Question ${q.number} prompt is empty.`, severity: 'error' });
      }
      if (q.options.length < 2) {
        errors.push({ code: 'FEW_OPTIONS', message: `Question ${q.number} needs at least 2 options.`, severity: 'error' });
      }
      if (q.options.some((o) => !o.text.trim())) {
        errors.push({ code: 'EMPTY_OPTION', message: `Question ${q.number} has an empty option.`, severity: 'error' });
      }
      const validLetters = new Set(q.options.map((o) => o.letter));
      const cleanCorrect = q.correctLetters.filter((l) => validLetters.has(l));
      if (cleanCorrect.length === 0) {
        errors.push({ code: 'MISSING_ANSWER', message: `Question ${q.number} has no correct option selected.`, severity: 'error' });
      } else if (qs.selectionMode === 'multiple' && cleanCorrect.length < 2) {
        warnings.push({
          code: 'MULTI_MCQ_ONE_SELECTED',
          message: `Question ${q.number} is in multi-select mode but only has 1 correct letter selected.`,
          severity: 'warning',
        });
      }
    }
  } else if (qs.type === 'diagram_labelling') {
    if (!qs.diagramKey && !qs.imageUrl) {
      errors.push({ code: 'MISSING_DIAGRAM_IMAGE', message: 'Upload a diagram image before publishing.', severity: 'error' });
    }
    if (qs.labels.length === 0) {
      errors.push({ code: 'NO_LABELS', message: 'Add at least one numbered diagram label.', severity: 'error' });
    }
    for (const lbl of qs.labels) {
      const clean = lbl.acceptedAnswers.map((a) => a.trim()).filter(Boolean);
      if (clean.length === 0) {
        errors.push({ code: 'MISSING_ANSWER', message: `Label ${lbl.number} needs at least one accepted answer.`, severity: 'error' });
      } else {
        for (const ans of clean) {
          if (countIeltsWords(ans) > qs.maxWords) {
            warnings.push({
              code: 'WORD_LIMIT_EXCEEDED',
              message: `Label ${lbl.number} answer "${ans}" (${countIeltsWords(ans)} words) exceeds limit (${qs.maxWords}).`,
              severity: 'warning',
            });
          }
        }
      }
    }
  } else if (qs.type === 'matching_headings') {
    if (passage.mode !== 'lettered') {
      errors.push({
        code: 'NEEDS_LETTERED_PASSAGE',
        message: 'Matching Headings requires Lettered Paragraphs mode in the passage.',
        severity: 'error',
      });
    }
    const headingIds = new Set(qs.headings.map((h) => h.id));
    if (qs.headings.length < passage.paragraphs.length) {
      errors.push({
        code: 'FEWER_HEADINGS',
        message: `Add at least ${passage.paragraphs.length} headings for ${passage.paragraphs.length} paragraphs.`,
        severity: 'error',
      });
    } else if (qs.headings.length === passage.paragraphs.length && passage.paragraphs.length > 0) {
      warnings.push({
        code: 'NO_DISTRACTORS',
        message: 'No distractor headings. IELTS Matching Headings usually includes 1–3 unused headings.',
        severity: 'warning',
      });
    }
    if (qs.headings.some((h) => !h.text.trim())) {
      errors.push({ code: 'EMPTY_HEADING', message: 'All headings must have text.', severity: 'error' });
    }
    const seen = new Map<string, string[]>();
    for (const p of passage.paragraphs) {
      const hId = qs.answers[p.label];
      if (!hId) {
        errors.push({
          code: 'MISSING_ANSWER',
          message: `Paragraph ${p.label} is missing an assigned heading.`,
          severity: 'error',
        });
      } else if (!headingIds.has(hId)) {
        errors.push({
          code: 'ORPHAN_ANSWER',
          message: `Paragraph ${p.label} references a missing heading.`,
          severity: 'error',
        });
      } else {
        seen.set(hId, [...(seen.get(hId) ?? []), p.label]);
      }
    }
    for (const [, labels] of seen) {
      if (labels.length > 1) {
        errors.push({
          code: 'DUPLICATE_HEADING',
          message: `Same heading assigned to multiple paragraphs (${labels.join(', ')}).`,
          severity: 'error',
        });
      }
    }
  } else if (qs.type === 'matching_sentence_endings') {
    if (qs.stems.length === 0) {
      errors.push({ code: 'NO_STEMS', message: 'Add at least one sentence stem.', severity: 'error' });
    }
    if (qs.endings.length < qs.stems.length) {
      errors.push({
        code: 'FEWER_ENDINGS',
        message: 'There must be at least as many endings as sentence stems.',
        severity: 'error',
      });
    } else if (qs.endings.length === qs.stems.length && qs.stems.length > 0) {
      warnings.push({
        code: 'NO_DISTRACTORS',
        message: 'Zero distractor endings. Consider adding extra unused endings.',
        severity: 'warning',
      });
    }
    const endingIds = new Set(qs.endings.map((e) => e.id));
    if (qs.endings.some((e) => !e.text.trim())) {
      errors.push({ code: 'EMPTY_ENDING', message: 'All sentence endings must have text.', severity: 'error' });
    }
    for (const s of qs.stems) {
      if (!s.text.trim()) {
        errors.push({ code: 'EMPTY_STEM', message: `Question ${s.number} stem is empty.`, severity: 'error' });
      }
      if (!s.correctEndingId || !endingIds.has(s.correctEndingId)) {
        errors.push({
          code: 'MISSING_ANSWER',
          message: `Question ${s.number} is missing a valid ending.`,
          severity: 'error',
        });
      }
    }
  } else if (qs.type === 'matching_features') {
    if (qs.features.length === 0) {
      errors.push({ code: 'NO_FEATURES', message: 'Add at least one feature/person.', severity: 'error' });
    }
    if (qs.statements.length === 0) {
      errors.push({ code: 'NO_STATEMENTS', message: 'Add at least one statement.', severity: 'error' });
    }
    const featureIds = new Set(qs.features.map((f) => f.id));
    if (qs.features.some((f) => !f.name.trim())) {
      errors.push({ code: 'EMPTY_FEATURE', message: 'All features must have a name.', severity: 'error' });
    }
    const usage = new Map<string, number>();
    for (const st of qs.statements) {
      if (!st.text.trim()) {
        errors.push({ code: 'EMPTY_STATEMENT', message: `Statement ${st.number} is empty.`, severity: 'error' });
      }
      if (!st.correctFeatureId || !featureIds.has(st.correctFeatureId)) {
        errors.push({
          code: 'MISSING_ANSWER',
          message: `Statement ${st.number} is missing a valid feature.`,
          severity: 'error',
        });
      } else {
        usage.set(st.correctFeatureId, (usage.get(st.correctFeatureId) ?? 0) + 1);
      }
    }
    if (!qs.allowReuse) {
      for (const [fId, count] of usage) {
        if (count > 1) {
          const f = qs.features.find((item) => item.id === fId);
          warnings.push({
            code: 'REUSE_DISABLED_DUPLICATE',
            message: `Feature ${f?.letter ?? '?'} is assigned ${count} times while "Allow reuse" is off.`,
            severity: 'warning',
          });
        }
      }
    }
  } else if (qs.type === 'matching_information') {
    if (passage.mode !== 'lettered') {
      errors.push({
        code: 'NEEDS_LETTERED_PASSAGE',
        message: 'Matching Information requires Lettered Paragraphs mode in the passage.',
        severity: 'error',
      });
    }
    if (qs.statements.length === 0) {
      errors.push({ code: 'NO_STATEMENTS', message: 'Add at least one statement.', severity: 'error' });
    }
    const usage = new Map<string, number>();
    for (const st of qs.statements) {
      if (!st.text.trim()) {
        errors.push({ code: 'EMPTY_STATEMENT', message: `Statement ${st.number} is empty.`, severity: 'error' });
      }
      const lbl = st.correctParagraphLabel.trim().toUpperCase();
      if (!lbl) {
        errors.push({
          code: 'MISSING_ANSWER',
          message: `Statement ${st.number} is missing a paragraph letter.`,
          severity: 'error',
        });
      } else if (!validParagraphLabels.has(lbl)) {
        errors.push({
          code: 'ORPHAN_PARAGRAPH',
          message: `Statement ${st.number} references paragraph "${lbl}" which does not exist in the passage.`,
          severity: 'error',
        });
      } else {
        usage.set(lbl, (usage.get(lbl) ?? 0) + 1);
      }
    }
    if (!qs.allowReuse) {
      for (const [lbl, count] of usage) {
        if (count > 1) {
          warnings.push({
            code: 'REUSE_DISABLED_DUPLICATE',
            message: `Paragraph ${lbl} is assigned ${count} times while "Allow reuse" is off.`,
            severity: 'warning',
          });
        }
      }
    }
  } else if (qs.type === 'true_false_not_given') {
    if (qs.statements.length === 0) {
      errors.push({ code: 'NO_STATEMENTS', message: 'Add at least one statement.', severity: 'error' });
    }
    const allowed = qs.mode === 'TFNG' ? ['TRUE', 'FALSE', 'NOT GIVEN'] : ['YES', 'NO', 'NOT GIVEN'];
    for (const st of qs.statements) {
      if (!st.text.trim()) {
        errors.push({ code: 'EMPTY_STATEMENT', message: `Statement ${st.number} is empty.`, severity: 'error' });
      }
      if (!allowed.includes(st.answer)) {
        errors.push({
          code: 'MISSING_ANSWER',
          message: `Statement ${st.number} needs an answer (${allowed.join(' / ')}).`,
          severity: 'error',
        });
      }
    }
  } else if (qs.type === 'sentence_completion' || qs.type === 'short_answer') {
    if (qs.items.length === 0) {
      errors.push({ code: 'NO_ITEMS', message: 'Add at least one question item.', severity: 'error' });
    }
    for (const item of qs.items) {
      if (!item.prompt.trim()) {
        errors.push({ code: 'EMPTY_PROMPT', message: `Question ${item.number} prompt is empty.`, severity: 'error' });
      }
      const cleanAnswers = item.acceptedAnswers.map((a) => a.trim()).filter(Boolean);
      if (cleanAnswers.length === 0) {
        errors.push({
          code: 'MISSING_ANSWER',
          message: `Question ${item.number} needs at least one accepted answer.`,
          severity: 'error',
        });
      } else {
        for (const ans of cleanAnswers) {
          if (countIeltsWords(ans) > qs.maxWords) {
            warnings.push({
              code: 'WORD_LIMIT_EXCEEDED',
              message: `Question ${item.number} answer "${ans}" (${countIeltsWords(ans)} words) exceeds limit (${qs.maxWords}).`,
              severity: 'warning',
            });
          }
        }
      }
    }
  } else if (qs.type === 'completion_structured') {
    const tokens = getStructuredBlankNumbers(qs);
    if (tokens.length === 0) {
      errors.push({
        code: 'NO_BLANKS',
        message: 'Insert at least one blank token (e.g. {{1}}) in the completion layout.',
        severity: 'error',
      });
    }
    const answerByNum = new Map(qs.answers.map((a) => [a.number, a]));
    for (const num of tokens) {
      const entry = answerByNum.get(num);
      const clean = entry?.acceptedAnswers.map((a) => a.trim()).filter(Boolean) ?? [];
      if (clean.length === 0) {
        errors.push({
          code: 'MISSING_BLANK_ANSWER',
          message: `Blank {{${num}}} is missing an accepted answer.`,
          severity: 'error',
        });
      } else {
        for (const ans of clean) {
          if (countIeltsWords(ans) > qs.maxWords) {
            warnings.push({
              code: 'WORD_LIMIT_EXCEEDED',
              message: `Blank {{${num}}} answer "${ans}" (${countIeltsWords(ans)} words) exceeds limit (${qs.maxWords}).`,
              severity: 'warning',
            });
          }
        }
      }
    }
    const tokenSet = new Set(tokens);
    for (const entry of qs.answers) {
      if (!tokenSet.has(entry.number)) {
        errors.push({
          code: 'ORPHAN_ANSWER_ROW',
          message: `Answer row #${entry.number} has no matching {{${entry.number}}} blank in the layout.`,
          severity: 'error',
        });
      }
    }
  }

  return {
    validForPublish: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Smart Bulk Import parser for raw IELTS Reading exercises across all 8 types.
 */
export interface ParsedUnifiedImport {
  exercise: UnifiedReadingExercise;
  summary: {
    detectedType: UnifiedQuestionType;
    passageCount: number;
    questionsCount: number;
    answersMatched: number;
    warnings: string[];
  };
}

export function parseUnifiedReadingText(
  rawText: string,
  fallbackType: UnifiedQuestionType = 'matching_headings',
): ParsedUnifiedImport {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const warnings: string[] = [];
  const lowerAll = rawText.toLowerCase();

  // 1. Detect question type
  let detectedType: UnifiedQuestionType = fallbackType;
  if (/label\s+the\s+diagram|diagram\s+below/i.test(rawText)) {
    detectedType = 'diagram_labelling';
  } else if (/choose\s+the\s+correct\s+letter|choose\s+(?:two|three)\s+letters/i.test(rawText)) {
    detectedType = 'mcq';
  } else if (/list\s+of\s+headings/i.test(rawText)) {
    detectedType = 'matching_headings';
  } else if (/list\s+of\s+(?:sentence\s+)?endings|complete\s+each\s+sentence\s+with\s+the\s+correct\s+ending/i.test(rawText)) {
    detectedType = 'matching_sentence_endings';
  } else if (/list\s+of\s+(?:people|researchers|scientists|features|names|places|countries)/i.test(rawText)) {
    detectedType = 'matching_features';
  } else if (/which\s+paragraph\s+contains\s+the\s+following\s+information/i.test(rawText)) {
    detectedType = 'matching_information';
  } else if (/\b(?:true\s*\/\s*false\s*\/\s*not\s*given|yes\s*\/\s*no\s*\/\s*not\s*given)\b/i.test(rawText)) {
    detectedType = 'true_false_not_given';
  } else if (/complete\s+the\s+(?:summary|notes?|table|flow[\s-]?chart)/i.test(rawText)) {
    detectedType = 'completion_structured';
  } else if (/complete\s+the\s+sentences/i.test(rawText)) {
    detectedType = 'sentence_completion';
  } else if (/answer\s+the\s+questions\s+below/i.test(rawText)) {
    detectedType = 'short_answer';
  }

  // 2. Detect word limit rule
  let wordLimitRule = 'NO MORE THAN THREE WORDS';
  let maxWords = 3;
  let allowNumbers = lowerAll.includes('and/or a number') || lowerAll.includes('or a number');
  if (/one\s+word\s+only/i.test(rawText)) {
    wordLimitRule = 'ONE WORD ONLY';
    maxWords = 1;
    allowNumbers = false;
  } else if (/one\s+word\s+and\/or\s+a\s+number/i.test(rawText)) {
    wordLimitRule = 'ONE WORD AND/OR A NUMBER';
    maxWords = 1;
    allowNumbers = true;
  } else if (/no\s+more\s+than\s+two\s+words/i.test(rawText)) {
    wordLimitRule = allowNumbers ? 'NO MORE THAN TWO WORDS AND/OR A NUMBER' : 'NO MORE THAN TWO WORDS';
    maxWords = 2;
  } else if (/no\s+more\s+than\s+four\s+words/i.test(rawText)) {
    wordLimitRule = allowNumbers ? 'NO MORE THAN FOUR WORDS AND/OR A NUMBER' : 'NO MORE THAN FOUR WORDS';
    maxWords = 4;
  } else if (/no\s+more\s+than\s+three\s+words/i.test(rawText)) {
    wordLimitRule = allowNumbers ? 'NO MORE THAN THREE WORDS AND/OR A NUMBER' : 'NO MORE THAN THREE WORDS';
    maxWords = 3;
  }

  // 3. Split into Passage vs Options vs Questions vs Answer Key
  const optionsHeaderRe = /^(?:#+\s*)?(?:\*\*)?(?:list\s+of\s+(?:headings|endings|sentence\s+endings|features|people|researchers|scientists|names))(?:\*\*)?[:\s]*$/i;
  const questionsHeaderRe = /^(?:#+\s*)?(?:\*\*)?(?:questions?(?:\s+\d+[-–]\d+)?|statements?)(?:\*\*)?[:\s]*$/i;
  const answersHeaderRe = /^(?:#+\s*)?(?:\*\*)?(?:answer\s*key|answers|key)(?:\*\*)?[:\s]*$/i;

  let zone: 'pre' | 'passage' | 'options' | 'questions' | 'answers' = 'pre';
  const preLines: string[] = [];
  const passageLines: string[] = [];
  const optionLines: string[] = [];
  const questionLines: string[] = [];
  const answerLines: string[] = [];

  const paraStartRe = /^(?:#+\s*)?(?:\*\*)?(?:paragraph\s+([A-Z])|\[([A-Z])\]|([A-Z])[.)])(?:\*\*)?(?:\s+(.*))?$/i;

  for (const line of lines) {
    const t = line.trim();
    if (optionsHeaderRe.test(t)) {
      zone = 'options';
      continue;
    }
    if (questionsHeaderRe.test(t)) {
      zone = 'questions';
      continue;
    }
    if (answersHeaderRe.test(t)) {
      zone = 'answers';
      continue;
    }

    if (zone === 'pre') {
      if (paraStartRe.test(t) || t.length > 140) {
        zone = 'passage';
        passageLines.push(line);
      } else if (t) {
        preLines.push(t);
      }
    } else if (zone === 'passage') {
      passageLines.push(line);
    } else if (zone === 'options') {
      if (t) optionLines.push(t);
    } else if (zone === 'questions') {
      if (t) questionLines.push(t);
    } else if (zone === 'answers') {
      if (t) answerLines.push(t);
    }
  }

  // Extract title & exerciseCode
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
    const srcLine = preLines.find((l) => /^source\s*:/i.test(l));
    if (srcLine) source = srcLine.replace(/^source\s*:/i, '').trim();
  }

  // Parse passage: detect lettered paragraphs
  const letteredParagraphs: LetteredParagraph[] = [];
  for (const line of passageLines) {
    const t = line.trim();
    const m = /^(?:#+\s*)?(?:\*\*)?(?:paragraph\s+([A-Z])|\[([A-Z])\]|([A-Z])[.)])(?:\*\*)?(?:\s+(.*))?$/i.exec(t);
    if (m) {
      const label = (m[1] || m[2] || m[3]).toUpperCase();
      const firstBody = (m[4] ?? '').trim();
      letteredParagraphs.push({ id: uid('para'), label, content: firstBody });
    } else if (letteredParagraphs.length > 0) {
      const last = letteredParagraphs[letteredParagraphs.length - 1];
      last.content = last.content ? `${last.content}\n${line.trimEnd()}` : line.trimEnd();
    }
  }

  const useLettered =
    letteredParagraphs.length >= 2 ||
    detectedType === 'matching_headings' ||
    detectedType === 'matching_information';

  const passage: PassageData = {
    mode: useLettered ? 'lettered' : 'sectioned',
    intro: '',
    sections: useLettered
      ? [{ id: uid('sec'), heading: '', body: '' }]
      : [{ id: uid('sec'), heading: title || 'Passage', body: passageLines.join('\n').trim() }],
    paragraphs: letteredParagraphs.length
      ? letteredParagraphs.map((p) => ({ ...p, content: p.content.trim() }))
      : [{ id: uid('para'), label: 'A', content: passageLines.join('\n').trim() }],
    plainText: passageLines.join('\n').trim(),
  };

  // Parse answers map: { key (e.g. "1" or "A"): value }
  const answerMap = new Map<string, { val: string; note?: string }>();
  for (const aLine of answerLines) {
    const m = /^(?:paragraph\s+)?([A-Z]|\d+)\s*[:=\-–—.]+\s*(.+)$/i.exec(aLine);
    if (m) {
      const key = m[1].toUpperCase();
      const rest = m[2].trim();
      const [valPart, ...noteParts] = rest.split(/\s+\|\s+|\s+—\s+/);
      answerMap.set(key, { val: valPart.trim(), note: noteParts.join(' ').trim() || undefined });
    }
  }

  const base = createEmptyUnifiedExercise(detectedType);
  base.title = title;
  if (exerciseCode) base.exerciseCode = exerciseCode;
  if (source) base.source = source;
  base.passage = passage;

  let questionsCount = 0;
  let answersMatched = 0;

  if (detectedType === 'mcq') {
    const parsedQuestions: {
      id: string;
      number: number;
      prompt: string;
      options: { letter: string; text: string }[];
      correctLetters: string[];
      relevantSection?: string;
    }[] = [];
    for (const line of questionLines) {
      const qMatch = /^(\d+)\s*[.):\-–—]\s*(.+)$/.exec(line);
      const optMatch = /^([A-F])\s*[.):\-–—]\s*(.+)$/i.exec(line);
      if (qMatch) {
        const num = Number(qMatch[1]);
        const ans = answerMap.get(String(num));
        const letters = ans?.val
          ? ans.val
              .toUpperCase()
              .split(/[\s,/&]+/)
              .filter((l) => /^[A-F]$/.test(l))
          : [];
        if (letters.length) answersMatched += 1;
        parsedQuestions.push({
          id: uid('mcq'),
          number: num,
          prompt: qMatch[2].trim(),
          options: [],
          correctLetters: letters,
          relevantSection: ans?.note,
        });
      } else if (optMatch && parsedQuestions.length > 0) {
        parsedQuestions[parsedQuestions.length - 1].options.push({
          letter: optMatch[1].toUpperCase(),
          text: optMatch[2].trim(),
        });
      }
    }
    const isMultiple = /choose\s+(?:two|three)\s+letters/i.test(rawText) ||
      parsedQuestions.some((q) => q.correctLetters.length > 1);
    questionsCount = parsedQuestions.length;
    base.questionSet = {
      type: 'mcq',
      selectionMode: isMultiple ? 'multiple' : 'single',
      questions: parsedQuestions,
    };
  } else if (detectedType === 'diagram_labelling') {
    const labelNums = Array.from(
      new Set([
        ...questionLines
          .map((l) => /^(\d+)/.exec(l)?.[1])
          .filter(Boolean)
          .map(Number),
        ...Array.from(answerMap.keys())
          .filter((k) => /^\d+$/.test(k))
          .map(Number),
      ]),
    ).sort((a, b) => a - b);

    const labels = (labelNums.length ? labelNums : [1, 2, 3, 4]).map((num) => {
      const ans = answerMap.get(String(num));
      const acceptedAnswers = ans?.val ? ans.val.split('/').map((s) => s.trim()).filter(Boolean) : [];
      if (acceptedAnswers.length) answersMatched += 1;
      return {
        id: uid('dl'),
        number: num,
        acceptedAnswers,
        relevantSection: ans?.note,
      };
    });
    questionsCount = labels.length;
    base.questionSet = {
      type: 'diagram_labelling',
      diagramKey: '',
      imageUrl: '',
      imageAlt: title || 'Reading diagram',
      diagramTitle: title || 'Diagram Labelling',
      wordLimitRule,
      maxWords,
      allowNumbers,
      pinMode: 'static_list',
      labels,
    };
  } else if (detectedType === 'matching_headings') {
    const headings = optionLines.map((line, i) => {
      const m = /^(?:\*\*)?([ivxlcdm]+|[IVXLCDM]+|\d+)(?:\*\*)?\s*[.):\-–—]\s*(.+)$/.exec(line);
      return {
        id: uid('hd'),
        label: m ? m[1] : formatHeadingNumeral(i + 1, 'roman_lower'),
        text: m ? m[2].trim() : line.trim(),
      };
    });
    const answers: Record<string, string> = {};
    passage.paragraphs.forEach((p, idx) => {
      const entry = answerMap.get(p.label) ?? answerMap.get(String(idx + 1));
      if (entry) {
        const found = headings.find((h) => h.label.toLowerCase() === entry.val.toLowerCase());
        if (found) {
          answers[p.label] = found.id;
          answersMatched += 1;
        }
      }
    });
    questionsCount = passage.paragraphs.length;
    base.questionSet = {
      type: 'matching_headings',
      numberingStyle: 'roman_lower',
      headings,
      answers,
    };
  } else if (detectedType === 'matching_sentence_endings') {
    const endings = optionLines.map((line, i) => {
      const m = /^([A-Z])\s*[.):\-–—]\s*(.+)$/i.exec(line);
      return {
        id: uid('en'),
        letter: m ? m[1].toUpperCase() : letterFromIndex(i),
        text: m ? m[2].trim() : line.trim(),
      };
    });
    const stems = questionLines.map((line, i) => {
      const m = /^(\d+)\s*[.):\-–—]\s*(.+)$/.exec(line);
      const num = m ? Number(m[1]) : i + 1;
      const ans = answerMap.get(String(num));
      const found = ans ? endings.find((e) => e.letter === ans.val.toUpperCase()) : undefined;
      if (found) answersMatched += 1;
      return {
        id: uid('st'),
        number: num,
        text: m ? m[2].trim() : line.trim(),
        correctEndingId: found?.id ?? '',
        relevantSection: ans?.note,
      };
    });
    questionsCount = stems.length;
    base.questionSet = { type: 'matching_sentence_endings', stems, endings };
  } else if (detectedType === 'matching_features') {
    const features = optionLines.map((line, i) => {
      const m = /^([A-Z])\s*[.):\-–—]\s*(.+)$/i.exec(line);
      return {
        id: uid('ft'),
        letter: m ? m[1].toUpperCase() : letterFromIndex(i),
        name: m ? m[2].trim() : line.trim(),
      };
    });
    const statements = questionLines.map((line, i) => {
      const m = /^(\d+)\s*[.):\-–—]\s*(.+)$/.exec(line);
      const num = m ? Number(m[1]) : i + 1;
      const ans = answerMap.get(String(num));
      const found = ans ? features.find((f) => f.letter === ans.val.toUpperCase()) : undefined;
      if (found) answersMatched += 1;
      return {
        id: uid('ms'),
        number: num,
        text: m ? m[2].trim() : line.trim(),
        correctFeatureId: found?.id ?? '',
        relevantSection: ans?.note,
      };
    });
    questionsCount = statements.length;
    base.questionSet = {
      type: 'matching_features',
      featureListTitle: 'List of Features',
      allowReuse: /more\s+than\s+once/i.test(rawText),
      features,
      statements,
    };
  } else if (detectedType === 'matching_information') {
    const statements = questionLines.map((line, i) => {
      const m = /^(\d+)\s*[.):\-–—]\s*(.+)$/.exec(line);
      const num = m ? Number(m[1]) : i + 1;
      const ans = answerMap.get(String(num));
      if (ans?.val) answersMatched += 1;
      return {
        id: uid('mi'),
        number: num,
        text: m ? m[2].trim() : line.trim(),
        correctParagraphLabel: ans?.val.toUpperCase() ?? '',
        keyInfoNote: ans?.note,
      };
    });
    questionsCount = statements.length;
    base.questionSet = {
      type: 'matching_information',
      allowReuse: /more\s+than\s+once/i.test(rawText),
      statements,
    };
  } else if (detectedType === 'true_false_not_given') {
    const isYNNG = /yes\s*\/\s*no/i.test(rawText);
    const statements = questionLines.map((line, i) => {
      const m = /^(\d+)\s*[.):\-–—]\s*(.+)$/.exec(line);
      const num = m ? Number(m[1]) : i + 1;
      const ans = answerMap.get(String(num));
      const upper = ans?.val.toUpperCase() ?? '';
      const validAns = (['TRUE', 'FALSE', 'NOT GIVEN', 'YES', 'NO'].includes(upper) ? upper : '') as
        | 'TRUE'
        | 'FALSE'
        | 'NOT GIVEN'
        | 'YES'
        | 'NO'
        | '';
      if (validAns) answersMatched += 1;
      return {
        id: uid('tf'),
        number: num,
        text: m ? m[2].trim() : line.trim(),
        answer: validAns,
        relevantSection: ans?.note,
      };
    });
    questionsCount = statements.length;
    base.questionSet = {
      type: 'true_false_not_given',
      mode: isYNNG ? 'YNNG' : 'TFNG',
      statements,
    };
  } else if (detectedType === 'sentence_completion' || detectedType === 'short_answer') {
    const items = questionLines.map((line, i) => {
      const m = /^(\d+)\s*[.):\-–—]\s*(.+)$/.exec(line);
      const num = m ? Number(m[1]) : i + 1;
      const ans = answerMap.get(String(num));
      const acceptedAnswers = ans?.val ? ans.val.split('/').map((s) => s.trim()).filter(Boolean) : [];
      if (acceptedAnswers.length) answersMatched += 1;
      return {
        id: uid(detectedType === 'sentence_completion' ? 'sc' : 'sa'),
        number: num,
        prompt: (m ? m[2].trim() : line.trim()).replace(/_{3,}/g, '_____'),
        acceptedAnswers,
        relevantSection: ans?.note,
      };
    });
    questionsCount = items.length;
    base.questionSet = {
      type: detectedType,
      wordLimitRule,
      maxWords,
      allowNumbers,
      items,
    };
  } else {
    // completion_structured
    const body = questionLines.join('\n').replace(/\((\d+)\)\s*_{2,}|_{2,}\s*\((\d+)\)/g, (_, a, b) => `{{${a || b}}}`);
    const tokens = extractBlankTokens(body);
    const answers = tokens.map((num) => {
      const ans = answerMap.get(String(num));
      const acceptedAnswers = ans?.val ? ans.val.split('/').map((s) => s.trim()).filter(Boolean) : [];
      if (acceptedAnswers.length) answersMatched += 1;
      return { number: num, acceptedAnswers, relevantSection: ans?.note };
    });
    questionsCount = tokens.length;
    base.questionSet = {
      type: 'completion_structured',
      subMode: 'summary',
      wordLimitRule,
      maxWords,
      allowNumbers,
      summaryTitle: 'Summary',
      summaryBody: body || 'Complete the summary {{1}}.',
      tableTitle: 'Table Completion',
      tableHeaders: ['Column 1', 'Column 2'],
      tableRows: [['Item', '{{1}}']],
      flowchartTitle: 'Flow-Chart Completion',
      flowchartSteps: [{ id: uid('fc'), stepLabel: 'STEP 1', stepTitle: 'Stage 1', body: '{{1}}' }],
      answers,
    };
  }

  if (questionsCount === 0) {
    warnings.push('No questions or statements were detected. Check that questions are numbered (e.g. "1. ...").');
  }
  if (questionsCount > 0 && answersMatched < questionsCount) {
    warnings.push(`Matched ${answersMatched} of ${questionsCount} answers from Answer Key.`);
  }

  return {
    exercise: base,
    summary: {
      detectedType,
      passageCount: useLettered ? passage.paragraphs.length : passage.sections.length,
      questionsCount,
      answersMatched,
      warnings,
    },
  };
}

/**
 * Compiles a UnifiedReadingExercise into the Firestore `readingTasks` document shape
 * so it remains compatible with `ReadingAttemptClient`, `submitAttempt`, and `mock-tests`.
 */
export function compilePassageMarkdown(passage: PassageData): string {
  if (passage.mode === 'lettered') {
    return passage.paragraphs
      .map((p) => `### Paragraph ${p.label}\n\n${p.content.trim()}`)
      .join('\n\n');
  }
  if (passage.mode === 'plain') {
    return passage.plainText.trim();
  }
  const parts: string[] = [];
  if (passage.intro?.trim()) parts.push(passage.intro.trim());
  for (const sec of passage.sections) {
    if (sec.heading.trim()) {
      parts.push(`### ${sec.heading.trim()}\n\n${sec.body.trim()}`);
    } else if (sec.body.trim()) {
      parts.push(sec.body.trim());
    }
  }
  return parts.join('\n\n');
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

export function toUnifiedReadingTaskPayload(exercise: UnifiedReadingExercise, taskNumber: number) {
  const meta = QUESTION_TYPE_META[exercise.questionType];
  let firestoreType: ReadingQuestionType = meta.firestoreType;
  if (exercise.questionSet.type === 'true_false_not_given' && exercise.questionSet.mode === 'YNNG') {
    firestoreType = "Identifying Writer's Views";
  }

  const questions: ReadingQuestion[] = [];
  const correctAnswers: Record<string, string> = {};
  const qs = exercise.questionSet;

  if (qs.type === 'mcq') {
    qs.questions.forEach((q, idx) => {
      const qid = `q${idx + 1}`;
      const opts = q.options.map((o) => `${o.letter}. ${o.text.trim()}`);
      questions.push({ id: qid, text: q.prompt, options: opts, explanation: q.relevantSection });
      const firstLetter = q.correctLetters[0];
      const matchedOpt = q.options.find((o) => o.letter === firstLetter);
      if (matchedOpt) correctAnswers[qid] = `${matchedOpt.letter}. ${matchedOpt.text.trim()}`;
    });
  } else if (qs.type === 'diagram_labelling') {
    qs.labels.forEach((lbl, idx) => {
      const qid = `q${idx + 1}`;
      const [primary, ...alts] = lbl.acceptedAnswers;
      questions.push({
        id: qid,
        text: lbl.hint ? `Label ${lbl.number}: ${lbl.hint}` : `Label ${lbl.number}`,
        wordLimit: qs.maxWords,
        alternativeAnswers: alts.length ? alts : undefined,
        explanation: lbl.relevantSection,
      });
      if (primary) correctAnswers[qid] = primary;
    });
  } else if (qs.type === 'matching_headings') {
    const opts = qs.headings.map((h) => `${h.label} — ${h.text.trim()}`);
    const byId = new Map(qs.headings.map((h) => [h.id, h]));
    exercise.passage.paragraphs.forEach((p, idx) => {
      const qid = `q${idx + 1}`;
      questions.push({ id: qid, text: `Paragraph ${p.label}`, options: opts });
      const h = qs.answers[p.label] ? byId.get(qs.answers[p.label]) : undefined;
      if (h) correctAnswers[qid] = `${h.label} — ${h.text.trim()}`;
    });
  } else if (qs.type === 'matching_sentence_endings') {
    const opts = qs.endings.map((e) => `${e.letter} — ${e.text.trim()}`);
    const byId = new Map(qs.endings.map((e) => [e.id, e]));
    qs.stems.forEach((s, idx) => {
      const qid = `q${idx + 1}`;
      questions.push({ id: qid, text: s.text, options: opts, explanation: s.relevantSection });
      const e = byId.get(s.correctEndingId);
      if (e) correctAnswers[qid] = `${e.letter} — ${e.text.trim()}`;
    });
  } else if (qs.type === 'matching_features') {
    const opts = qs.features.map((f) => `${f.letter} — ${f.name.trim()}`);
    const byId = new Map(qs.features.map((f) => [f.id, f]));
    qs.statements.forEach((s, idx) => {
      const qid = `q${idx + 1}`;
      questions.push({ id: qid, text: s.text, options: opts, explanation: s.relevantSection });
      const f = byId.get(s.correctFeatureId);
      if (f) correctAnswers[qid] = `${f.letter} — ${f.name.trim()}`;
    });
  } else if (qs.type === 'matching_information') {
    const opts = exercise.passage.paragraphs.map((p) => p.label);
    qs.statements.forEach((s, idx) => {
      const qid = `q${idx + 1}`;
      questions.push({ id: qid, text: s.text, options: opts, explanation: s.keyInfoNote });
      if (s.correctParagraphLabel) correctAnswers[qid] = s.correctParagraphLabel;
    });
  } else if (qs.type === 'true_false_not_given') {
    const opts = qs.mode === 'TFNG' ? ['TRUE', 'FALSE', 'NOT GIVEN'] : ['YES', 'NO', 'NOT GIVEN'];
    qs.statements.forEach((s, idx) => {
      const qid = `q${idx + 1}`;
      questions.push({ id: qid, text: s.text, options: opts, explanation: s.relevantSection });
      if (s.answer) correctAnswers[qid] = s.answer;
    });
  } else if (qs.type === 'sentence_completion' || qs.type === 'short_answer') {
    qs.items.forEach((item, idx) => {
      const qid = `q${idx + 1}`;
      const [primary, ...alts] = item.acceptedAnswers;
      questions.push({
        id: qid,
        text: item.prompt,
        wordLimit: qs.maxWords,
        alternativeAnswers: alts.length ? alts : undefined,
        explanation: item.relevantSection,
      });
      if (primary) correctAnswers[qid] = primary;
    });
  } else if (qs.type === 'completion_structured') {
    qs.answers.forEach((entry, idx) => {
      const qid = `q${idx + 1}`;
      const [primary, ...alts] = entry.acceptedAnswers;
      questions.push({
        id: qid,
        text: `Blank ${entry.number}`,
        wordLimit: qs.maxWords,
        alternativeAnswers: alts.length ? alts : undefined,
        explanation: entry.relevantSection,
      });
      if (primary) correctAnswers[qid] = primary;
    });
  }

  return stripUndefined({
    questionType: firestoreType,
    taskNumber,
    title: exercise.title.trim(),
    description: exercise.source?.trim() ? `Source: ${exercise.source.trim()}` : '',
    passage: compilePassageMarkdown(exercise.passage),
    passageFormat: 'markdown' as const,
    instructions: exercise.instructions.trim() || meta.defaultInstructions,
    timerMinutes: exercise.timerMinutes || 15,
    difficulty: exercise.difficulty || 'Medium',
    status: exercise.status === 'published' ? ('Published' as const) : ('Draft' as const),
    ...(qs.type === 'diagram_labelling' && qs.diagramKey ? { diagramKey: qs.diagramKey } : {}),
    questions,
    correctAnswers,
    unifiedReading: exercise,
  });
}

export function fromUnifiedReadingTaskDoc(
  id: string,
  data: Record<string, unknown>,
): UnifiedReadingExercise | null {
  const safe = data && typeof data === 'object' ? data : {};
  if (safe.unifiedReading && typeof safe.unifiedReading === 'object') {
    const ur = safe.unifiedReading as UnifiedReadingExercise;
    return {
      ...ur,
      id,
      status: safe.status === 'Draft' ? 'draft' : 'published',
    };
  }

  const firestoreType = typeof safe.questionType === 'string' ? safe.questionType : '';
  const unifiedType = firestoreTypeToUnified(firestoreType);
  if (!unifiedType) return null;

  const base = createEmptyUnifiedExercise(unifiedType, Number(safe.taskNumber) || 1);
  base.id = id;
  base.title = typeof safe.title === 'string' ? safe.title : '';
  base.instructions = typeof safe.instructions === 'string' ? safe.instructions : base.instructions;
  base.status = safe.status === 'Draft' ? 'draft' : 'published';
  base.timerMinutes = Number(safe.timerMinutes) || 15;
  base.difficulty = (safe.difficulty as ReadingDifficulty) ?? 'Medium';

  const rawPassage = typeof safe.passage === 'string' ? safe.passage : '';
  base.passage = {
    mode: unifiedType === 'matching_headings' || unifiedType === 'matching_information' ? 'lettered' : 'plain',
    intro: '',
    sections: [{ id: `${id}_sec_0`, heading: base.title, body: rawPassage }],
    paragraphs: [{ id: `${id}_para_0`, label: 'A', content: rawPassage }],
    plainText: rawPassage,
  };

  return base;
}
