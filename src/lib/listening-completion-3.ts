import type {
  ListeningDifficulty,
  ListeningQuestion,
  ListeningSection,
} from './listening-content';

export type Completion3Type =
  | 'Flow-Chart Completion'
  | 'Summary Completion'
  | 'Sentence Completion'
  | 'Short Answer Questions';

export interface Completion3TranscriptTurn {
  id: string;
  speaker: string;
  text: string;
}

export interface Completion3Question {
  id: string;
  n: number;
  prompt: string;
  answers: string[];
  nocheck?: boolean;
}

export interface Completion3Exercise {
  id?: string;
  questionType: Completion3Type;
  exerciseCode: string;
  level: ListeningDifficulty;
  title: string;
  context: string;
  instructions: string;
  status: 'draft' | 'published';
  section: ListeningSection;
  timerMinutes: number;
  wordLimit: number;
  audioKey: string;
  audioUrl: string;
  audioFileName: string;
  transcriptVisibleToStudents: boolean;
  flow: string[]; // Flow-Chart Completion steps
  summaryText: string; // Summary Completion paragraph
  transcript: Completion3TranscriptTurn[];
  questions: Completion3Question[];
}

export const COMPLETION3_DEFAULTS: Record<
  Completion3Type,
  { codePrefix: string; section: ListeningSection; instructions: string }
> = {
  'Flow-Chart Completion': {
    codePrefix: 'FL',
    section: 'Part 2',
    instructions: 'Complete the flow chart below. Write ONE OR TWO WORDS for each answer.',
  },
  'Summary Completion': {
    codePrefix: 'SU',
    section: 'Part 4',
    instructions: 'Complete the summary below. Write ONE OR TWO WORDS for each answer.',
  },
  'Sentence Completion': {
    codePrefix: 'SC',
    section: 'Part 2',
    instructions: 'Complete the sentences below. Write ONE OR TWO WORDS for each answer.',
  },
  'Short Answer Questions': {
    codePrefix: 'SA',
    section: 'Part 2',
    instructions: 'Answer the questions below. Write NO MORE THAN THREE WORDS AND/OR A NUMBER for each answer.',
  },
};

export function uid(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function inferWordLimit(instructions: string): number {
  const lower = instructions.toLowerCase();
  if (/one\s+word\s+only|one\s+word\s+and\/or\s+a\s+number/.test(lower)) return 1;
  if (/one\s+or\s+two\s+words|two\s+words/.test(lower)) return 2;
  if (/three\s+words/.test(lower)) return 3;
  if (/four\s+words/.test(lower)) return 4;
  return 2;
}

export function extractBlankNumbersFromStrings(strings: string[]): number[] {
  const nums = new Set<number>();
  for (const s of strings) {
    for (const m of s.matchAll(/\((\d+)\)\s*_{2,}|\{\{(\d+)\}\}/g)) {
      const n = Number(m[1] || m[2]);
      if (Number.isInteger(n) && n > 0) nums.add(n);
    }
  }
  return Array.from(nums).sort((a, b) => a - b);
}

export function createEmptyCompletion3(type: Completion3Type, nextNumber = 1): Completion3Exercise {
  const meta = COMPLETION3_DEFAULTS[type];
  return {
    questionType: type,
    exerciseCode: `${meta.codePrefix}_${nextNumber}`,
    level: 'Medium',
    title: '',
    context: 'You will hear a speaker explaining a topic.',
    instructions: meta.instructions,
    status: 'draft',
    section: meta.section,
    timerMinutes: 10,
    wordLimit: type === 'Short Answer Questions' ? 3 : 2,
    audioKey: '',
    audioUrl: '',
    audioFileName: '',
    transcriptVisibleToStudents: false,
    flow:
      type === 'Flow-Chart Completion'
        ? ['First step with (1) ______', 'Second step with (2) ______']
        : [],
    summaryText:
      type === 'Summary Completion'
        ? 'Write your summary paragraph here with (1) ______ and (2) ______ blanks.'
        : '',
    transcript: [{ id: uid('tr'), speaker: 'Speaker', text: '' }],
    questions:
      type === 'Sentence Completion' || type === 'Short Answer Questions'
        ? [1, 2, 3, 4].map((n) => ({ id: uid('c3q'), n, prompt: '', answers: [] }))
        : [1, 2].map((n) => ({ id: uid('c3q'), n, prompt: `Blank ${n}`, answers: [] })),
  };
}

export function validateCompletion3(ex: Completion3Exercise) {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!ex.title.trim()) errors.push('Exercise title is required.');
  if (!ex.instructions.trim()) errors.push('Instructions are required.');

  if (ex.questionType === 'Flow-Chart Completion') {
    if (ex.flow.length === 0) errors.push('Add at least one flow-chart step.');
    const nums = extractBlankNumbersFromStrings(ex.flow);
    if (nums.length === 0) errors.push('Insert at least one blank like "(1) ______" in a flow-chart step.');
    const byNum = new Map(ex.questions.map((q) => [q.n, q]));
    for (const n of nums) {
      const q = byNum.get(n);
      if (!q || q.answers.map((a) => a.trim()).filter(Boolean).length === 0) {
        errors.push(`Flow-chart blank (${n}) is missing an accepted answer.`);
      }
    }
  } else if (ex.questionType === 'Summary Completion') {
    if (!ex.summaryText.trim()) errors.push('Summary text is required.');
    const nums = extractBlankNumbersFromStrings([ex.summaryText]);
    if (nums.length === 0) errors.push('Insert at least one blank like "(1) ______" in the summary.');
    const byNum = new Map(ex.questions.map((q) => [q.n, q]));
    for (const n of nums) {
      const q = byNum.get(n);
      if (!q || q.answers.map((a) => a.trim()).filter(Boolean).length === 0) {
        errors.push(`Summary blank (${n}) is missing an accepted answer.`);
      }
    }
  } else {
    if (ex.questions.length === 0) errors.push('Add at least one question.');
    for (const q of ex.questions) {
      if (!q.prompt.trim()) errors.push(`Question ${q.n} prompt is empty.`);
      else if (ex.questionType === 'Sentence Completion' && !/_{2,}|\{\{\d+\}\}/.test(q.prompt)) {
        warnings.push(`Question ${q.n} sentence has no blank (______).`);
      }
      if (q.answers.map((a) => a.trim()).filter(Boolean).length === 0) {
        errors.push(`Question ${q.n} needs at least one accepted answer.`);
      }
    }
  }

  for (const q of ex.questions) {
    for (const ans of q.answers.map((a) => a.trim()).filter(Boolean)) {
      if (countWords(ans) > ex.wordLimit) {
        warnings.push(`Question ${q.n} answer "${ans}" (${countWords(ans)} words) exceeds limit (${ex.wordLimit}).`);
      }
    }
  }

  if (!ex.audioKey && !ex.audioUrl) {
    warnings.push('No audio file uploaded yet (students will need an audio recording to attempt this task).');
  }

  return { validForPublish: errors.length === 0, errors, warnings };
}

export function parseCompletion3Input(
  raw: string,
  fallbackType: Completion3Type,
): {
  exercise: Completion3Exercise;
  summary: { format: 'json' | 'text'; questionsCount: number; transcriptCount: number };
} {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    const obj = JSON.parse(trimmed) as Record<string, unknown>;
    const cat = String(obj.category ?? '');
    let questionType: Completion3Type = fallbackType;
    if (/flow/i.test(cat) || Array.isArray(obj.flow)) questionType = 'Flow-Chart Completion';
    else if (/summary/i.test(cat) || typeof obj.summary_text === 'string') questionType = 'Summary Completion';
    else if (/short\s*answer/i.test(cat)) questionType = 'Short Answer Questions';
    else if (/sentence/i.test(cat)) questionType = 'Sentence Completion';

    const meta = COMPLETION3_DEFAULTS[questionType];
    const levelRaw = String(obj.level ?? 'Medium');
    const level: ListeningDifficulty = levelRaw === 'Easy' || levelRaw === 'Hard' ? levelRaw : 'Medium';
    const instructions = String(obj.instructions ?? meta.instructions);

    const flow = Array.isArray(obj.flow) ? obj.flow.map((s) => String(s ?? '')) : [];
    const summaryText = typeof obj.summary_text === 'string' ? obj.summary_text : '';

    const rawQuestions = Array.isArray(obj.questions) ? obj.questions : [];
    const questions: Completion3Question[] = rawQuestions.map((q, idx) => {
      const item = (q && typeof q === 'object' ? q : {}) as Record<string, unknown>;
      const answers = Array.isArray(item.answers)
        ? item.answers.filter((a): a is string => typeof a === 'string').map((a) => a.trim()).filter(Boolean)
        : [];
      return {
        id: uid('c3q'),
        n: Number(item.n) || idx + 1,
        prompt: String(item.prompt ?? ''),
        answers,
        ...(typeof item.nocheck === 'boolean' ? { nocheck: item.nocheck } : {}),
      };
    });

    const rawTranscript = Array.isArray(obj.transcript) ? obj.transcript : [];
    const transcript: Completion3TranscriptTurn[] = rawTranscript.map((t) => {
      const item = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
      return { id: uid('tr'), speaker: String(item.speaker ?? 'Speaker'), text: String(item.text ?? '') };
    });

    return {
      exercise: {
        questionType,
        exerciseCode: String(obj.id ?? `${meta.codePrefix}_1`),
        level,
        title: String(obj.title ?? ''),
        context: String(obj.context ?? ''),
        instructions,
        status: 'draft',
        section: meta.section,
        timerMinutes: 10,
        wordLimit: inferWordLimit(instructions),
        audioKey: '',
        audioUrl: '',
        audioFileName: String(obj.audio_file ?? ''),
        transcriptVisibleToStudents: false,
        flow,
        summaryText,
        transcript,
        questions,
      },
      summary: { format: 'json', questionsCount: questions.length, transcriptCount: transcript.length },
    };
  }

  // Plain text fallback
  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const questions: Completion3Question[] = [];
  const transcript: Completion3TranscriptTurn[] = [];
  let title = '';

  for (const line of lines) {
    const qm = /^(\d+)\s*[.):\-–—]\s*(.+)$/.exec(line);
    if (qm) {
      const [promptPart, ansPart] = qm[2].split('|').map((s) => s.trim());
      questions.push({
        id: uid('c3q'),
        n: Number(qm[1]),
        prompt: promptPart,
        answers: ansPart ? ansPart.split('/').map((s) => s.trim()).filter(Boolean) : [],
      });
      continue;
    }
    const tm = /^([A-Za-z][A-Za-z0-9\s]{1,28}):\s+(.+)$/.exec(line);
    if (tm && !/^title|context$/i.test(tm[1])) {
      transcript.push({ id: uid('tr'), speaker: tm[1].trim(), text: tm[2].trim() });
      continue;
    }
    if (!title) title = line;
  }

  const ex = createEmptyCompletion3(fallbackType, 1);
  ex.title = title;
  if (questions.length) ex.questions = questions;
  if (transcript.length) ex.transcript = transcript;
  return {
    exercise: ex,
    summary: { format: 'text', questionsCount: ex.questions.length, transcriptCount: ex.transcript.length },
  };
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => stripUndefined(item)) as unknown as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) out[k] = stripUndefined(v);
    }
    return out as T;
  }
  return value;
}

export function toListeningCompletion3Payload(ex: Completion3Exercise, taskNumber: number) {
  const compiledTranscript = ex.transcript
    .filter((t) => t.text.trim())
    .map((t) => `${t.speaker.trim() || 'Speaker'}: ${t.text.trim()}`)
    .join('\n');

  const slug =
    ex.questionType === 'Flow-Chart Completion'
      ? 'flow-chart-completion'
      : ex.questionType === 'Summary Completion'
        ? 'summary-completion'
        : ex.questionType === 'Short Answer Questions'
          ? 'short-answer-questions'
          : 'sentence-completion';

  const questions: ListeningQuestion[] = ex.questions.map((q, idx) => {
    const clean = q.answers.map((a) => a.trim()).filter(Boolean);
    const [, ...alts] = clean;
    return {
      id: `q${idx + 1}`,
      type: slug,
      text: q.prompt.trim() || `Blank ${q.n}`,
      wordLimit: ex.wordLimit,
      ...(alts.length ? { alternativeAnswers: alts } : {}),
      ...(ex.questionType === 'Flow-Chart Completion' && ex.flow[idx]
        ? { flowStep: { stepText: ex.flow[idx], position: idx + 1 } }
        : {}),
    };
  });

  const correctAnswers: Record<string, string> = {};
  ex.questions.forEach((q, idx) => {
    const primary = q.answers.map((a) => a.trim()).find(Boolean);
    if (primary) correctAnswers[`q${idx + 1}`] = primary;
  });

  return stripUndefined({
    questionType: ex.questionType,
    taskNumber,
    title: ex.title.trim(),
    description: ex.context.trim(),
    difficulty: ex.level,
    section: ex.section,
    status: ex.status === 'published' ? ('Published' as const) : ('Draft' as const),
    audioKey: ex.audioKey,
    audioTitle: ex.audioFileName || ex.title.trim(),
    transcript: compiledTranscript,
    transcriptVisibleToStudents: ex.transcriptVisibleToStudents,
    instructions: ex.instructions.trim() || COMPLETION3_DEFAULTS[ex.questionType].instructions,
    timerMinutes: ex.timerMinutes || 10,
    questions,
    correctAnswers,
    completion3Data: {
      questionType: ex.questionType,
      exerciseCode: ex.exerciseCode.trim(),
      level: ex.level,
      title: ex.title.trim(),
      context: ex.context.trim(),
      instructions: ex.instructions.trim() || COMPLETION3_DEFAULTS[ex.questionType].instructions,
      status: ex.status,
      section: ex.section,
      timerMinutes: ex.timerMinutes || 10,
      wordLimit: ex.wordLimit,
      audioKey: ex.audioKey,
      audioFileName: ex.audioFileName,
      transcriptVisibleToStudents: ex.transcriptVisibleToStudents,
      flow: ex.flow,
      summaryText: ex.summaryText,
      transcript: ex.transcript,
      questions: ex.questions,
    },
  });
}

export function fromListeningCompletion3Doc(
  id: string,
  data: Record<string, unknown>,
  fallbackType: Completion3Type,
): Completion3Exercise {
  const safe = data && typeof data === 'object' ? data : {};
  const c3 =
    safe.completion3Data && typeof safe.completion3Data === 'object'
      ? (safe.completion3Data as Partial<Completion3Exercise>)
      : undefined;

  if (c3 && Array.isArray(c3.questions)) {
    const qt = (c3.questionType ?? safe.questionType ?? fallbackType) as Completion3Type;
    const meta = COMPLETION3_DEFAULTS[qt];
    return {
      id,
      questionType: qt,
      exerciseCode: String(c3.exerciseCode ?? `Task ${Number(safe.taskNumber) || 1}`),
      level: (c3.level ?? (safe.difficulty as ListeningDifficulty) ?? 'Medium') as ListeningDifficulty,
      title: String(c3.title ?? safe.title ?? ''),
      context: String(c3.context ?? safe.description ?? ''),
      instructions: String(c3.instructions ?? safe.instructions ?? meta.instructions),
      status: safe.status === 'Draft' ? 'draft' : 'published',
      section: (c3.section ?? (safe.section as ListeningSection) ?? meta.section) as ListeningSection,
      timerMinutes: Number(c3.timerMinutes ?? safe.timerMinutes) || 10,
      wordLimit: Number(c3.wordLimit) || inferWordLimit(String(safe.instructions ?? '')),
      audioKey: String(c3.audioKey ?? safe.audioKey ?? ''),
      audioUrl: '',
      audioFileName: String(c3.audioFileName ?? safe.audioTitle ?? ''),
      transcriptVisibleToStudents: Boolean(c3.transcriptVisibleToStudents ?? safe.transcriptVisibleToStudents),
      flow: Array.isArray(c3.flow) ? c3.flow : [],
      summaryText: typeof c3.summaryText === 'string' ? c3.summaryText : '',
      transcript: Array.isArray(c3.transcript) ? c3.transcript : [],
      questions: c3.questions,
    };
  }

  const qt = (typeof safe.questionType === 'string' ? safe.questionType : fallbackType) as Completion3Type;
  const meta = COMPLETION3_DEFAULTS[qt];
  const rawQuestions = Array.isArray(safe.questions) ? (safe.questions as ListeningQuestion[]) : [];
  const rawCorrect =
    safe.correctAnswers && typeof safe.correctAnswers === 'object'
      ? (safe.correctAnswers as Record<string, string>)
      : {};
  const rawTranscript = typeof safe.transcript === 'string' ? safe.transcript : '';

  return {
    id,
    questionType: qt,
    exerciseCode: `Task ${Number(safe.taskNumber) || 1}`,
    level: ((safe.difficulty as ListeningDifficulty) ?? 'Medium') as ListeningDifficulty,
    title: String(safe.title ?? ''),
    context: String(safe.description ?? ''),
    instructions: String(safe.instructions ?? meta.instructions),
    status: safe.status === 'Draft' ? 'draft' : 'published',
    section: ((safe.section as ListeningSection) ?? meta.section) as ListeningSection,
    timerMinutes: Number(safe.timerMinutes) || 10,
    wordLimit: Number(rawQuestions[0]?.wordLimit) || 2,
    audioKey: String(safe.audioKey ?? ''),
    audioUrl: '',
    audioFileName: String(safe.audioTitle ?? ''),
    transcriptVisibleToStudents: Boolean(safe.transcriptVisibleToStudents),
    flow:
      qt === 'Flow-Chart Completion'
        ? rawQuestions.map((q, i) => q.flowStep?.stepText || q.text || `Step ${i + 1} (${i + 1}) ______`)
        : [],
    summaryText: qt === 'Summary Completion' ? rawQuestions.map((q, i) => `${q.text} (${i + 1}) ______`).join(' ') : '',
    transcript: rawTranscript
      ? rawTranscript.split('\n').filter(Boolean).map((line, i) => {
          const idx = line.indexOf(':');
          return idx > 0 && idx < 30
            ? { id: `${id}_tr_${i}`, speaker: line.slice(0, idx).trim(), text: line.slice(idx + 1).trim() }
            : { id: `${id}_tr_${i}`, speaker: 'Speaker', text: line.trim() };
        })
      : [],
    questions: rawQuestions.map((q, idx) => ({
      id: `${id}_c3q_${idx}`,
      n: idx + 1,
      prompt: q.text || `Blank ${idx + 1}`,
      answers: [rawCorrect[q.id], ...(q.alternativeAnswers ?? [])].filter(
        (a): a is string => typeof a === 'string' && a.trim().length > 0,
      ),
    })),
  };
}
