import type {
  ListeningDifficulty,
  ListeningQuestion,
  ListeningSection,
} from './listening-content';

export interface NoteTranscriptTurn {
  id: string;
  speaker: string;
  text: string;
}

export interface NoteCompletionQuestion {
  id: string;
  n: number;
  prompt: string;
  answers: string[];
}

export interface NoteCompletionExercise {
  id?: string;
  exerciseCode: string;
  level: ListeningDifficulty;
  title: string;
  context: string;
  instructions: string;
  stem: string; // e.g. "GREENPORT PLASTIC RECYCLING"
  status: 'draft' | 'published';
  section: ListeningSection;
  timerMinutes: number;
  wordLimit: number;
  audioKey: string;
  audioUrl: string;
  audioFileName: string;
  transcriptVisibleToStudents: boolean;
  transcript: NoteTranscriptTurn[];
  questions: NoteCompletionQuestion[];
}

export const DEFAULT_NOTE_INSTRUCTIONS =
  'Complete the notes below. Write ONE OR TWO WORDS AND/OR A NUMBER for each answer.';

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

export function createEmptyNoteCompletion(nextNumber = 1): NoteCompletionExercise {
  return {
    exerciseCode: `NC_${nextNumber}`,
    level: 'Medium',
    title: '',
    context: 'You will hear a speaker talking about a topic.',
    instructions: DEFAULT_NOTE_INSTRUCTIONS,
    stem: '',
    status: 'draft',
    section: 'Part 4',
    timerMinutes: 10,
    wordLimit: 2,
    audioKey: '',
    audioUrl: '',
    audioFileName: '',
    transcriptVisibleToStudents: false,
    transcript: [{ id: uid('tr'), speaker: 'Speaker', text: '' }],
    questions: [1, 2, 3, 4, 5].map((n) => ({
      id: uid('nq'),
      n,
      prompt: '',
      answers: [],
    })),
  };
}

export function validateNoteCompletion(ex: NoteCompletionExercise) {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!ex.title.trim()) errors.push('Exercise title is required.');
  if (!ex.stem.trim()) errors.push('Notes heading (stem) is required.');
  if (!ex.instructions.trim()) errors.push('Instructions are required.');
  if (ex.questions.length === 0) errors.push('Add at least one note item.');

  for (const q of ex.questions) {
    if (!q.prompt.trim()) {
      errors.push(`Question ${q.n} prompt is empty.`);
    } else if (!/_{2,}|\{\{\d+\}\}/.test(q.prompt)) {
      warnings.push(`Question ${q.n} prompt has no blank (______).`);
    }
    const clean = q.answers.map((a) => a.trim()).filter(Boolean);
    if (clean.length === 0) {
      errors.push(`Question ${q.n} needs at least one accepted answer.`);
    } else {
      for (const ans of clean) {
        if (countWords(ans) > ex.wordLimit) {
          warnings.push(`Question ${q.n} answer "${ans}" (${countWords(ans)} words) exceeds limit (${ex.wordLimit}).`);
        }
      }
    }
  }

  if (!ex.audioKey && !ex.audioUrl) {
    warnings.push('No audio file uploaded yet (students will need an audio recording to attempt this task).');
  }

  return { validForPublish: errors.length === 0, errors, warnings };
}

export function parseNoteCompletionInput(raw: string): {
  exercise: NoteCompletionExercise;
  summary: { format: 'json' | 'text'; questionsCount: number; transcriptCount: number };
} {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    const obj = JSON.parse(trimmed) as Record<string, unknown>;
    const levelRaw = String(obj.level ?? 'Medium');
    const level: ListeningDifficulty = levelRaw === 'Easy' || levelRaw === 'Hard' ? levelRaw : 'Medium';
    const instructions = String(obj.instructions ?? DEFAULT_NOTE_INSTRUCTIONS);
    const rawQuestions = Array.isArray(obj.questions) ? obj.questions : [];
    const rawTranscript = Array.isArray(obj.transcript) ? obj.transcript : [];

    const questions: NoteCompletionQuestion[] = rawQuestions.map((q, idx) => {
      const item = (q && typeof q === 'object' ? q : {}) as Record<string, unknown>;
      const answers = Array.isArray(item.answers)
        ? item.answers.filter((a): a is string => typeof a === 'string').map((a) => a.trim()).filter(Boolean)
        : [];
      return {
        id: uid('nq'),
        n: Number(item.n) || idx + 1,
        prompt: String(item.prompt ?? ''),
        answers,
      };
    });

    const transcript: NoteTranscriptTurn[] = rawTranscript.map((t) => {
      const item = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
      return {
        id: uid('tr'),
        speaker: String(item.speaker ?? 'Speaker'),
        text: String(item.text ?? ''),
      };
    });

    return {
      exercise: {
        exerciseCode: String(obj.id ?? 'NC_1'),
        level,
        title: String(obj.title ?? ''),
        context: String(obj.context ?? ''),
        instructions,
        stem: String(obj.stem ?? ''),
        status: 'draft',
        section: 'Part 4',
        timerMinutes: 10,
        wordLimit: inferWordLimit(instructions),
        audioKey: '',
        audioUrl: '',
        audioFileName: String(obj.audio_file ?? ''),
        transcriptVisibleToStudents: false,
        transcript,
        questions,
      },
      summary: { format: 'json', questionsCount: questions.length, transcriptCount: transcript.length },
    };
  }

  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const questions: NoteCompletionQuestion[] = [];
  const transcript: NoteTranscriptTurn[] = [];
  let title = '';
  let stem = '';

  for (const line of lines) {
    const qm = /^(\d+)\s*[.):\-–—]\s*(.+)$/.exec(line);
    if (qm) {
      const [promptPart, ansPart] = qm[2].split('|').map((s) => s.trim());
      questions.push({
        id: uid('nq'),
        n: Number(qm[1]),
        prompt: promptPart,
        answers: ansPart ? ansPart.split('/').map((s) => s.trim()).filter(Boolean) : [],
      });
      continue;
    }
    const tm = /^([A-Za-z][A-Za-z0-9\s]{1,28}):\s+(.+)$/.exec(line);
    if (tm && !/^title|stem|context$/i.test(tm[1])) {
      transcript.push({ id: uid('tr'), speaker: tm[1].trim(), text: tm[2].trim() });
      continue;
    }
    if (!title) title = line;
    else if (!stem) stem = line;
  }

  const ex = createEmptyNoteCompletion(1);
  ex.title = title;
  ex.stem = stem || title.toUpperCase();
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

export function toListeningNoteTaskPayload(ex: NoteCompletionExercise, taskNumber: number) {
  const compiledTranscript = ex.transcript
    .filter((t) => t.text.trim())
    .map((t) => `${t.speaker.trim() || 'Speaker'}: ${t.text.trim()}`)
    .join('\n');

  const questions: ListeningQuestion[] = ex.questions.map((q, idx) => {
    const cleanAnswers = q.answers.map((a) => a.trim()).filter(Boolean);
    const [, ...alts] = cleanAnswers;
    return {
      id: `q${idx + 1}`,
      type: 'note-completion',
      text: q.prompt.trim(),
      wordLimit: ex.wordLimit,
      ...(alts.length ? { alternativeAnswers: alts } : {}),
      completion: {
        ...(idx === 0 && ex.stem.trim() ? { heading: ex.stem.trim() } : {}),
        fieldLabel: q.prompt.trim(),
      },
    };
  });

  const correctAnswers: Record<string, string> = {};
  ex.questions.forEach((q, idx) => {
    const primary = q.answers.map((a) => a.trim()).find(Boolean);
    if (primary) correctAnswers[`q${idx + 1}`] = primary;
  });

  return stripUndefined({
    questionType: 'Note Completion' as const,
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
    instructions: ex.instructions.trim() || DEFAULT_NOTE_INSTRUCTIONS,
    timerMinutes: ex.timerMinutes || 10,
    questions,
    correctAnswers,
    noteCompletion: {
      exerciseCode: ex.exerciseCode.trim(),
      level: ex.level,
      title: ex.title.trim(),
      context: ex.context.trim(),
      instructions: ex.instructions.trim() || DEFAULT_NOTE_INSTRUCTIONS,
      stem: ex.stem.trim(),
      status: ex.status,
      section: ex.section,
      timerMinutes: ex.timerMinutes || 10,
      wordLimit: ex.wordLimit,
      audioKey: ex.audioKey,
      audioFileName: ex.audioFileName,
      transcriptVisibleToStudents: ex.transcriptVisibleToStudents,
      transcript: ex.transcript,
      questions: ex.questions,
    },
  });
}

export function fromListeningNoteTaskDoc(id: string, data: Record<string, unknown>): NoteCompletionExercise {
  const safe = data && typeof data === 'object' ? data : {};
  const nc =
    safe.noteCompletion && typeof safe.noteCompletion === 'object'
      ? (safe.noteCompletion as Partial<NoteCompletionExercise>)
      : undefined;

  if (nc && Array.isArray(nc.questions)) {
    return {
      id,
      exerciseCode: String(nc.exerciseCode ?? `Task ${Number(safe.taskNumber) || 1}`),
      level: (nc.level ?? (safe.difficulty as ListeningDifficulty) ?? 'Medium') as ListeningDifficulty,
      title: String(nc.title ?? safe.title ?? ''),
      context: String(nc.context ?? safe.description ?? ''),
      instructions: String(nc.instructions ?? safe.instructions ?? DEFAULT_NOTE_INSTRUCTIONS),
      stem: String(nc.stem ?? ''),
      status: safe.status === 'Draft' ? 'draft' : 'published',
      section: (nc.section ?? (safe.section as ListeningSection) ?? 'Part 4') as ListeningSection,
      timerMinutes: Number(nc.timerMinutes ?? safe.timerMinutes) || 10,
      wordLimit: Number(nc.wordLimit) || inferWordLimit(String(safe.instructions ?? '')),
      audioKey: String(nc.audioKey ?? safe.audioKey ?? ''),
      audioUrl: '',
      audioFileName: String(nc.audioFileName ?? safe.audioTitle ?? ''),
      transcriptVisibleToStudents: Boolean(nc.transcriptVisibleToStudents ?? safe.transcriptVisibleToStudents),
      transcript: Array.isArray(nc.transcript) ? nc.transcript : [],
      questions: nc.questions,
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
    instructions: String(safe.instructions ?? DEFAULT_NOTE_INSTRUCTIONS),
    stem: String(rawQuestions[0]?.completion?.heading ?? safe.title ?? ''),
    status: safe.status === 'Draft' ? 'draft' : 'published',
    section: ((safe.section as ListeningSection) ?? 'Part 4') as ListeningSection,
    timerMinutes: Number(safe.timerMinutes) || 10,
    wordLimit: Number(rawQuestions[0]?.wordLimit) || 2,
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
    questions: rawQuestions.map((q, idx) => ({
      id: `${id}_nq_${idx}`,
      n: idx + 1,
      prompt: q.text || q.completion?.fieldLabel || '',
      answers: [rawCorrect[q.id], ...(q.alternativeAnswers ?? [])].filter(
        (a): a is string => typeof a === 'string' && a.trim().length > 0,
      ),
    })),
  };
}
