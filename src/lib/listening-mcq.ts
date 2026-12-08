import type {
  ListeningDifficulty,
  ListeningQuestion,
  ListeningSection,
} from './listening-content';

export interface McqTranscriptTurn {
  id: string;
  speaker: string;
  text: string;
}

export interface ListeningMcqQuestion {
  id: string;
  n: number;
  prompt: string;
  options: Record<string, string>; // { A: "...", B: "...", C: "..." }
  answers: string[]; // ["B"] or ["A", "C"]
}

export interface ListeningMcqExercise {
  id?: string;
  exerciseCode: string;
  level: ListeningDifficulty;
  title: string;
  context: string;
  instructions: string;
  selectionMode: 'single' | 'multiple';
  status: 'draft' | 'published';
  section: ListeningSection;
  timerMinutes: number;
  audioKey: string;
  audioUrl: string;
  audioFileName: string;
  transcriptVisibleToStudents: boolean;
  transcript: McqTranscriptTurn[];
  questions: ListeningMcqQuestion[];
}

export const DEFAULT_LISTENING_MCQ_INSTRUCTIONS = 'Choose the correct letter, A, B or C.';

export function uid(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function letterFromIndex(idx: number): string {
  return String.fromCharCode(65 + (idx % 26));
}

export function sortedOptionEntries(options: Record<string, string>): [string, string][] {
  return Object.entries(options).sort(([a], [b]) => a.localeCompare(b));
}

export function createEmptyListeningMcq(nextNumber = 1): ListeningMcqExercise {
  return {
    exerciseCode: `MC_${nextNumber}`,
    level: 'Medium',
    title: '',
    context: 'You will hear a conversation or interview.',
    instructions: DEFAULT_LISTENING_MCQ_INSTRUCTIONS,
    selectionMode: 'single',
    status: 'draft',
    section: 'Part 2',
    timerMinutes: 10,
    audioKey: '',
    audioUrl: '',
    audioFileName: '',
    transcriptVisibleToStudents: false,
    transcript: [
      { id: uid('tr'), speaker: 'Host', text: '' },
      { id: uid('tr'), speaker: 'Guest', text: '' },
    ],
    questions: [1, 2, 3].map((n) => ({
      id: uid('mq'),
      n,
      prompt: '',
      options: { A: '', B: '', C: '' },
      answers: [],
    })),
  };
}

export interface McqValidationResult {
  validForPublish: boolean;
  errors: string[];
  warnings: string[];
}

export function validateListeningMcq(ex: ListeningMcqExercise): McqValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!ex.title.trim()) errors.push('Exercise title is required.');
  if (!ex.instructions.trim()) errors.push('Instructions are required.');
  if (ex.questions.length === 0) errors.push('Add at least one multiple choice question.');

  for (const q of ex.questions) {
    if (!q.prompt.trim()) errors.push(`Question ${q.n} prompt is empty.`);
    const entries = sortedOptionEntries(q.options);
    if (entries.length < 2) {
      errors.push(`Question ${q.n} needs at least 2 options.`);
    } else if (entries.some(([, txt]) => !txt.trim())) {
      errors.push(`Question ${q.n} has an empty option.`);
    }
    const validLetters = new Set(entries.map(([l]) => l));
    const cleanAnswers = q.answers.filter((a) => validLetters.has(a));
    if (cleanAnswers.length === 0) {
      errors.push(`Question ${q.n} has no correct letter selected.`);
    } else if (ex.selectionMode === 'multiple' && cleanAnswers.length < 2) {
      warnings.push(`Question ${q.n} is in multi-select mode but only has 1 answer selected.`);
    }
  }

  if (!ex.audioKey && !ex.audioUrl) {
    warnings.push('No audio file uploaded yet (students will need an audio recording to attempt this task).');
  }

  return {
    validForPublish: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Parses either a JSON Multiple Choice payload (matching { id, level, title, context, instructions, questions: [{ n, prompt, options: { A, B, C }, answers }], audio_file, transcript })
 * or plain text lines into a ListeningMcqExercise.
 */
export function parseListeningMcqInput(raw: string): {
  exercise: ListeningMcqExercise;
  summary: { format: 'json' | 'text'; questionsCount: number; transcriptCount: number };
} {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    const obj = JSON.parse(trimmed) as Record<string, unknown>;
    const levelRaw = String(obj.level ?? 'Medium');
    const level: ListeningDifficulty =
      levelRaw === 'Easy' || levelRaw === 'Hard' ? levelRaw : 'Medium';
    const instructions = String(obj.instructions ?? DEFAULT_LISTENING_MCQ_INSTRUCTIONS);
    const rawQuestions = Array.isArray(obj.questions) ? obj.questions : [];
    const rawTranscript = Array.isArray(obj.transcript) ? obj.transcript : [];

    const questions: ListeningMcqQuestion[] = rawQuestions.map((q, idx) => {
      const item = (q && typeof q === 'object' ? q : {}) as Record<string, unknown>;
      const rawOpts = item.options;
      const options: Record<string, string> = {};
      if (Array.isArray(rawOpts)) {
        rawOpts.forEach((opt, i) => {
          options[letterFromIndex(i)] = String(opt ?? '').trim();
        });
      } else if (rawOpts && typeof rawOpts === 'object') {
        for (const [k, v] of Object.entries(rawOpts as Record<string, unknown>)) {
          options[k.toUpperCase()] = String(v ?? '').trim();
        }
      }
      if (Object.keys(options).length === 0) {
        options.A = '';
        options.B = '';
        options.C = '';
      }

      const answers = Array.isArray(item.answers)
        ? item.answers
            .filter((a): a is string => typeof a === 'string')
            .map((a) => a.trim().toUpperCase())
            .filter((a) => /^[A-Z]$/.test(a))
        : [];

      return {
        id: uid('mq'),
        n: Number(item.n) || idx + 1,
        prompt: String(item.prompt ?? ''),
        options,
        answers,
      };
    });

    const isMultiple =
      /choose\s+(?:two|three)\s+letters/i.test(instructions) ||
      questions.some((q) => q.answers.length > 1);

    const transcript: McqTranscriptTurn[] = rawTranscript.map((t) => {
      const item = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
      return {
        id: uid('tr'),
        speaker: String(item.speaker ?? 'Speaker'),
        text: String(item.text ?? ''),
      };
    });

    const ex: ListeningMcqExercise = {
      exerciseCode: String(obj.id ?? 'MC_1'),
      level,
      title: String(obj.title ?? ''),
      context: String(obj.context ?? ''),
      instructions,
      selectionMode: isMultiple ? 'multiple' : 'single',
      status: 'draft',
      section: 'Part 2',
      timerMinutes: 10,
      audioKey: '',
      audioUrl: '',
      audioFileName: String(obj.audio_file ?? ''),
      transcriptVisibleToStudents: false,
      transcript,
      questions,
    };

    return {
      exercise: ex,
      summary: {
        format: 'json',
        questionsCount: questions.length,
        transcriptCount: transcript.length,
      },
    };
  }

  // Plain-text fallback
  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const questions: ListeningMcqQuestion[] = [];
  const transcript: McqTranscriptTurn[] = [];
  let title = '';

  for (const line of lines) {
    if (line.includes('|')) {
      const parts = line.split('|').map((s) => s.trim());
      const prompt = parts[0].replace(/^\d+\s*[.):\-–—]\s*/, '');
      const optTexts = parts.slice(1, parts.length > 2 ? -1 : undefined);
      const last = parts.length > 2 ? parts[parts.length - 1].toUpperCase() : '';
      const options: Record<string, string> = {};
      (optTexts.length >= 2 ? optTexts : ['', '', '']).forEach((t, i) => {
        options[letterFromIndex(i)] = t;
      });
      const answers = last.split(/[\s,/]+/).filter((l) => /^[A-Z]$/.test(l));
      questions.push({ id: uid('mq'), n: questions.length + 1, prompt, options, answers });
      continue;
    }

    const qm = /^(\d+)\s*[.):\-–—]\s*(.+)$/.exec(line);
    if (qm) {
      questions.push({
        id: uid('mq'),
        n: Number(qm[1]),
        prompt: qm[2].trim(),
        options: {},
        answers: [],
      });
      continue;
    }

    const om = /^([A-F])\s*[.):\-–—]\s*(.+)$/i.exec(line);
    if (om && questions.length > 0) {
      questions[questions.length - 1].options[om[1].toUpperCase()] = om[2].trim();
      continue;
    }

    const am = /^answers?\s*[:\-–—]\s*([A-F,\s]+)$/i.exec(line);
    if (am && questions.length > 0) {
      questions[questions.length - 1].answers = am[1]
        .toUpperCase()
        .split(/[\s,]+/)
        .filter((l) => /^[A-F]$/.test(l));
      continue;
    }

    const tm = /^([A-Za-z][A-Za-z0-9\s]{1,28}):\s+(.+)$/.exec(line);
    if (tm && !/^title|context$/i.test(tm[1])) {
      transcript.push({ id: uid('tr'), speaker: tm[1].trim(), text: tm[2].trim() });
      continue;
    }

    if (!title) title = line;
  }

  const ex = createEmptyListeningMcq(1);
  ex.title = title;
  if (questions.length) ex.questions = questions;
  if (transcript.length) ex.transcript = transcript;

  return {
    exercise: ex,
    summary: {
      format: 'text',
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

export function toListeningMcqTaskPayload(ex: ListeningMcqExercise, taskNumber: number) {
  const compiledTranscript = ex.transcript
    .filter((t) => t.text.trim())
    .map((t) => `${t.speaker.trim() || 'Speaker'}: ${t.text.trim()}`)
    .join('\n');

  const questions: ListeningQuestion[] = ex.questions.map((q, idx) => {
    const opts = sortedOptionEntries(q.options).map(([letter, text]) => `${letter}. ${text.trim()}`);
    return {
      id: `q${idx + 1}`,
      type: 'multiple-choice',
      text: q.prompt.trim(),
      answerMode: ex.selectionMode,
      options: opts,
    };
  });

  const correctAnswers: Record<string, string> = {};
  ex.questions.forEach((q, idx) => {
    const matched = q.answers
      .map((letter) => {
        const text = q.options[letter];
        return text ? `${letter}. ${text.trim()}` : '';
      })
      .filter(Boolean);
    if (matched.length > 0) {
      correctAnswers[`q${idx + 1}`] = ex.selectionMode === 'multiple' ? matched.join(', ') : matched[0];
    }
  });

  return stripUndefined({
    questionType: 'Multiple Choice' as const,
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
    instructions: ex.instructions.trim() || DEFAULT_LISTENING_MCQ_INSTRUCTIONS,
    timerMinutes: ex.timerMinutes || 10,
    questions,
    correctAnswers,
    listeningMcq: {
      exerciseCode: ex.exerciseCode.trim(),
      level: ex.level,
      title: ex.title.trim(),
      context: ex.context.trim(),
      instructions: ex.instructions.trim() || DEFAULT_LISTENING_MCQ_INSTRUCTIONS,
      selectionMode: ex.selectionMode,
      status: ex.status,
      section: ex.section,
      timerMinutes: ex.timerMinutes || 10,
      audioKey: ex.audioKey,
      audioFileName: ex.audioFileName,
      transcriptVisibleToStudents: ex.transcriptVisibleToStudents,
      transcript: ex.transcript,
      questions: ex.questions,
    },
  });
}

export function fromListeningMcqTaskDoc(
  id: string,
  data: Record<string, unknown>,
): ListeningMcqExercise {
  const safe = data && typeof data === 'object' ? data : {};
  const mcq =
    safe.listeningMcq && typeof safe.listeningMcq === 'object'
      ? (safe.listeningMcq as Partial<ListeningMcqExercise>)
      : undefined;

  if (mcq && Array.isArray(mcq.questions)) {
    return {
      id,
      exerciseCode: String(mcq.exerciseCode ?? `Task ${Number(safe.taskNumber) || 1}`),
      level: (mcq.level ?? (safe.difficulty as ListeningDifficulty) ?? 'Medium') as ListeningDifficulty,
      title: String(mcq.title ?? safe.title ?? ''),
      context: String(mcq.context ?? safe.description ?? ''),
      instructions: String(mcq.instructions ?? safe.instructions ?? DEFAULT_LISTENING_MCQ_INSTRUCTIONS),
      selectionMode: mcq.selectionMode === 'multiple' ? 'multiple' : 'single',
      status: safe.status === 'Draft' ? 'draft' : 'published',
      section: (mcq.section ?? (safe.section as ListeningSection) ?? 'Part 2') as ListeningSection,
      timerMinutes: Number(mcq.timerMinutes ?? safe.timerMinutes) || 10,
      audioKey: String(mcq.audioKey ?? safe.audioKey ?? ''),
      audioUrl: '',
      audioFileName: String(mcq.audioFileName ?? safe.audioTitle ?? ''),
      transcriptVisibleToStudents: Boolean(mcq.transcriptVisibleToStudents ?? safe.transcriptVisibleToStudents),
      transcript: Array.isArray(mcq.transcript) ? mcq.transcript : [],
      questions: mcq.questions,
    };
  }

  // Legacy fallback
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
    instructions: String(safe.instructions ?? DEFAULT_LISTENING_MCQ_INSTRUCTIONS),
    selectionMode: rawQuestions.some((q) => q.answerMode === 'multiple') ? 'multiple' : 'single',
    status: safe.status === 'Draft' ? 'draft' : 'published',
    section: ((safe.section as ListeningSection) ?? 'Part 2') as ListeningSection,
    timerMinutes: Number(safe.timerMinutes) || 10,
    audioKey: String(safe.audioKey ?? ''),
    audioUrl: '',
    audioFileName: String(safe.audioTitle ?? ''),
    transcriptVisibleToStudents: Boolean(safe.transcriptVisibleToStudents),
    transcript: rawTranscript
      ? rawTranscript.split('\n').filter(Boolean).map((line, i) => {
          const idx = line.indexOf(':');
          return idx > 0 && idx < 30
            ? { id: `${id}_tr_${i}`, speaker: line.slice(0, idx).trim(), text: line.slice(idx + 1).trim() }
            : { id: `${id}_tr_${i}`, speaker: 'Speaker', text: line.trim() };
        })
      : [],
    questions: rawQuestions.map((q, idx) => {
      const options: Record<string, string> = {};
      (q.options ?? []).forEach((opt, i) => {
        const letter = letterFromIndex(i);
        options[letter] = opt.replace(/^[A-Z]\s*[.):\-–—]\s*/, '').trim();
      });
      const rawAns = rawCorrect[q.id] ?? '';
      const answers = rawAns
        ? rawAns
            .split(',')
            .map((s) => s.trim().charAt(0).toUpperCase())
            .filter((l) => /^[A-Z]$/.test(l))
        : [];
      return {
        id: `${id}_mq_${idx}`,
        n: idx + 1,
        prompt: q.text || '',
        options: Object.keys(options).length ? options : { A: '', B: '', C: '' },
        answers,
      };
    }),
  };
}
