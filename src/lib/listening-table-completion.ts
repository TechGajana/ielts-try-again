import type {
  ListeningDifficulty,
  ListeningQuestion,
  ListeningSection,
} from './listening-content';

export interface TableTranscriptTurn {
  id: string;
  speaker: string;
  text: string;
}

export interface TableQuestionItem {
  id: string;
  n: number;
  prompt: string;
  answers: string[];
}

export interface TableGridData {
  columns: string[];
  rows: string[][];
}

export interface TableCompletionExercise {
  id?: string;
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
  table: TableGridData;
  transcript: TableTranscriptTurn[];
  questions: TableQuestionItem[];
}

export const DEFAULT_TABLE_INSTRUCTIONS =
  'Complete the table below. Write ONE OR TWO WORDS AND/OR A NUMBER for each answer.';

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

/**
 * Extracts blank numbers from table cells formatted as "(1) ______" or "{{1}}".
 */
export function extractTableBlankNumbers(table: TableGridData): number[] {
  const found = new Set<number>();
  for (const row of table.rows) {
    for (const cell of row) {
      for (const m of cell.matchAll(/\((\d+)\)\s*_{2,}|\{\{(\d+)\}\}/g)) {
        const n = Number(m[1] || m[2]);
        if (Number.isInteger(n) && n > 0) found.add(n);
      }
    }
  }
  return Array.from(found).sort((a, b) => a - b);
}

export function createEmptyTableCompletion(nextNumber = 1): TableCompletionExercise {
  return {
    exerciseCode: `TC_${nextNumber}`,
    level: 'Medium',
    title: '',
    context: 'You will hear a speaker explaining information in a table.',
    instructions: DEFAULT_TABLE_INSTRUCTIONS,
    status: 'draft',
    section: 'Part 2',
    timerMinutes: 10,
    wordLimit: 2,
    audioKey: '',
    audioUrl: '',
    audioFileName: '',
    transcriptVisibleToStudents: false,
    table: {
      columns: ['Category', 'Details', 'Time'],
      rows: [
        ['Item 1', 'Example (1) ______', '9 am'],
        ['Item 2', 'Detail here', '(2) ______'],
      ],
    },
    transcript: [{ id: uid('tr'), speaker: 'Speaker', text: '' }],
    questions: [
      { id: uid('tq'), n: 1, prompt: 'Item 1: details', answers: [] },
      { id: uid('tq'), n: 2, prompt: 'Item 2: time', answers: [] },
    ],
  };
}

export function validateTableCompletion(ex: TableCompletionExercise) {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!ex.title.trim()) errors.push('Exercise title is required.');
  if (!ex.instructions.trim()) errors.push('Instructions are required.');
  if (ex.table.columns.length === 0 || ex.table.rows.length === 0) {
    errors.push('Table must have at least one column and one row.');
  }

  const blankNums = extractTableBlankNumbers(ex.table);
  if (blankNums.length === 0) {
    errors.push('Insert at least one blank like "(1) ______" in a table cell.');
  }

  const byNum = new Map(ex.questions.map((q) => [q.n, q]));
  for (const n of blankNums) {
    const q = byNum.get(n);
    if (!q) {
      errors.push(`Table blank (${n}) ______ has no matching question/answer row.`);
    } else {
      const clean = q.answers.map((a) => a.trim()).filter(Boolean);
      if (clean.length === 0) {
        errors.push(`Question ${n} needs at least one accepted answer.`);
      } else {
        for (const ans of clean) {
          if (countWords(ans) > ex.wordLimit) {
            warnings.push(`Question ${n} answer "${ans}" (${countWords(ans)} words) exceeds limit (${ex.wordLimit}).`);
          }
        }
      }
    }
  }

  if (!ex.audioKey && !ex.audioUrl) {
    warnings.push('No audio file uploaded yet (students will need an audio recording to attempt this task).');
  }

  return { validForPublish: errors.length === 0, errors, warnings };
}

export function parseTableCompletionInput(raw: string): {
  exercise: TableCompletionExercise;
  summary: { format: 'json' | 'text'; rowsCount: number; questionsCount: number; transcriptCount: number };
} {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    const obj = JSON.parse(trimmed) as Record<string, unknown>;
    const levelRaw = String(obj.level ?? 'Medium');
    const level: ListeningDifficulty = levelRaw === 'Easy' || levelRaw === 'Hard' ? levelRaw : 'Medium';
    const instructions = String(obj.instructions ?? DEFAULT_TABLE_INSTRUCTIONS);

    const rawTable = (obj.table && typeof obj.table === 'object' ? obj.table : {}) as Record<string, unknown>;
    const columns = Array.isArray(rawTable.columns)
      ? rawTable.columns.map((c) => String(c ?? ''))
      : ['Column 1', 'Column 2'];
    const rows = Array.isArray(rawTable.rows)
      ? rawTable.rows.map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '')) : []))
      : [['', '']];

    const rawQuestions = Array.isArray(obj.questions) ? obj.questions : [];
    const questions: TableQuestionItem[] = rawQuestions.map((q, idx) => {
      const item = (q && typeof q === 'object' ? q : {}) as Record<string, unknown>;
      const answers = Array.isArray(item.answers)
        ? item.answers.filter((a): a is string => typeof a === 'string').map((a) => a.trim()).filter(Boolean)
        : [];
      return {
        id: uid('tq'),
        n: Number(item.n) || idx + 1,
        prompt: String(item.prompt ?? ''),
        answers,
      };
    });

    const rawTranscript = Array.isArray(obj.transcript) ? obj.transcript : [];
    const transcript: TableTranscriptTurn[] = rawTranscript.map((t) => {
      const item = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
      return {
        id: uid('tr'),
        speaker: String(item.speaker ?? 'Speaker'),
        text: String(item.text ?? ''),
      };
    });

    return {
      exercise: {
        exerciseCode: String(obj.id ?? 'TC_1'),
        level,
        title: String(obj.title ?? ''),
        context: String(obj.context ?? ''),
        instructions,
        status: 'draft',
        section: 'Part 2',
        timerMinutes: 10,
        wordLimit: inferWordLimit(instructions),
        audioKey: '',
        audioUrl: '',
        audioFileName: String(obj.audio_file ?? ''),
        transcriptVisibleToStudents: false,
        table: { columns, rows },
        transcript,
        questions,
      },
      summary: {
        format: 'json',
        rowsCount: rows.length,
        questionsCount: questions.length,
        transcriptCount: transcript.length,
      },
    };
  }

  // Plain-text fallback
  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const questions: TableQuestionItem[] = [];
  const transcript: TableTranscriptTurn[] = [];
  let title = '';

  for (const line of lines) {
    const qm = /^(\d+)\s*[.):\-–—]\s*(.+)$/.exec(line);
    if (qm) {
      const [promptPart, ansPart] = qm[2].split('|').map((s) => s.trim());
      questions.push({
        id: uid('tq'),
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

  const ex = createEmptyTableCompletion(1);
  ex.title = title;
  if (questions.length) ex.questions = questions;
  if (transcript.length) ex.transcript = transcript;

  return {
    exercise: ex,
    summary: {
      format: 'text',
      rowsCount: ex.table.rows.length,
      questionsCount: ex.questions.length,
      transcriptCount: ex.transcript.length,
    },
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

export function toListeningTableTaskPayload(ex: TableCompletionExercise, taskNumber: number) {
  const compiledTranscript = ex.transcript
    .filter((t) => t.text.trim())
    .map((t) => `${t.speaker.trim() || 'Speaker'}: ${t.text.trim()}`)
    .join('\n');

  const questions: ListeningQuestion[] = ex.questions.map((q, idx) => {
    const cleanAnswers = q.answers.map((a) => a.trim()).filter(Boolean);
    const [, ...alts] = cleanAnswers;
    return {
      id: `q${idx + 1}`,
      type: 'table-completion',
      text: q.prompt.trim() || `Blank ${q.n}`,
      wordLimit: ex.wordLimit,
      ...(alts.length ? { alternativeAnswers: alts } : {}),
    };
  });

  const correctAnswers: Record<string, string> = {};
  ex.questions.forEach((q, idx) => {
    const primary = q.answers.map((a) => a.trim()).find(Boolean);
    if (primary) correctAnswers[`q${idx + 1}`] = primary;
  });

  return stripUndefined({
    questionType: 'Table Completion' as const,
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
    instructions: ex.instructions.trim() || DEFAULT_TABLE_INSTRUCTIONS,
    timerMinutes: ex.timerMinutes || 10,
    questions,
    correctAnswers,
    tableCompletion: {
      exerciseCode: ex.exerciseCode.trim(),
      level: ex.level,
      title: ex.title.trim(),
      context: ex.context.trim(),
      instructions: ex.instructions.trim() || DEFAULT_TABLE_INSTRUCTIONS,
      status: ex.status,
      section: ex.section,
      timerMinutes: ex.timerMinutes || 10,
      wordLimit: ex.wordLimit,
      audioKey: ex.audioKey,
      audioFileName: ex.audioFileName,
      transcriptVisibleToStudents: ex.transcriptVisibleToStudents,
      table: ex.table,
      transcript: ex.transcript,
      questions: ex.questions,
    },
  });
}

export function fromListeningTableTaskDoc(id: string, data: Record<string, unknown>): TableCompletionExercise {
  const safe = data && typeof data === 'object' ? data : {};
  const tc =
    safe.tableCompletion && typeof safe.tableCompletion === 'object'
      ? (safe.tableCompletion as Partial<TableCompletionExercise>)
      : undefined;

  if (tc && tc.table && Array.isArray(tc.questions)) {
    return {
      id,
      exerciseCode: String(tc.exerciseCode ?? `Task ${Number(safe.taskNumber) || 1}`),
      level: (tc.level ?? (safe.difficulty as ListeningDifficulty) ?? 'Medium') as ListeningDifficulty,
      title: String(tc.title ?? safe.title ?? ''),
      context: String(tc.context ?? safe.description ?? ''),
      instructions: String(tc.instructions ?? safe.instructions ?? DEFAULT_TABLE_INSTRUCTIONS),
      status: safe.status === 'Draft' ? 'draft' : 'published',
      section: (tc.section ?? (safe.section as ListeningSection) ?? 'Part 2') as ListeningSection,
      timerMinutes: Number(tc.timerMinutes ?? safe.timerMinutes) || 10,
      wordLimit: Number(tc.wordLimit) || inferWordLimit(String(safe.instructions ?? '')),
      audioKey: String(tc.audioKey ?? safe.audioKey ?? ''),
      audioUrl: '',
      audioFileName: String(tc.audioFileName ?? safe.audioTitle ?? ''),
      transcriptVisibleToStudents: Boolean(tc.transcriptVisibleToStudents ?? safe.transcriptVisibleToStudents),
      table: {
        columns: Array.isArray(tc.table.columns) ? tc.table.columns : ['Column 1', 'Column 2'],
        rows: Array.isArray(tc.table.rows) ? tc.table.rows : [['', '']],
      },
      transcript: Array.isArray(tc.transcript) ? tc.transcript : [],
      questions: tc.questions,
    };
  }

  const rawQuestions = Array.isArray(safe.questions) ? (safe.questions as ListeningQuestion[]) : [];
  const rawCorrect =
    safe.correctAnswers && typeof safe.correctAnswers === 'object'
      ? (safe.correctAnswers as Record<string, string>)
      : {};
  const rawTranscript = typeof safe.transcript === 'string' ? safe.transcript : '';

  return {
    id,
    exerciseCode: `Task ${Number(safe.taskNumber) || 1}`,
    level: ((safe.difficulty as ListeningDifficulty) ?? 'Medium') as ListeningDifficulty,
    title: String(safe.title ?? ''),
    context: String(safe.description ?? ''),
    instructions: String(safe.instructions ?? DEFAULT_TABLE_INSTRUCTIONS),
    status: safe.status === 'Draft' ? 'draft' : 'published',
    section: ((safe.section as ListeningSection) ?? 'Part 2') as ListeningSection,
    timerMinutes: Number(safe.timerMinutes) || 10,
    wordLimit: Number(rawQuestions[0]?.wordLimit) || 2,
    audioKey: String(safe.audioKey ?? ''),
    audioUrl: '',
    audioFileName: String(safe.audioTitle ?? ''),
    transcriptVisibleToStudents: Boolean(safe.transcriptVisibleToStudents),
    table: {
      columns: ['Item', 'Blank'],
      rows: rawQuestions.map((q, idx) => [q.text || `Row ${idx + 1}`, `(${idx + 1}) ______`]),
    },
    transcript: rawTranscript
      ? rawTranscript.split('\n').filter(Boolean).map((line, i) => {
          const idx = line.indexOf(':');
          return idx > 0 && idx < 30
            ? { id: `${id}_tr_${i}`, speaker: line.slice(0, idx).trim(), text: line.slice(idx + 1).trim() }
            : { id: `${id}_tr_${i}`, speaker: 'Speaker', text: line.trim() };
        })
      : [],
    questions: rawQuestions.map((q, idx) => ({
      id: `${id}_tq_${idx}`,
      n: idx + 1,
      prompt: q.text || `Blank ${idx + 1}`,
      answers: [rawCorrect[q.id], ...(q.alternativeAnswers ?? [])].filter(
        (a): a is string => typeof a === 'string' && a.trim().length > 0,
      ),
    })),
  };
}
