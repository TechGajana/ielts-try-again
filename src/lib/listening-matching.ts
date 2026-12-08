import type {
  ListeningDifficulty,
  ListeningQuestion,
  ListeningSection,
} from './listening-content';

export interface MatchingTranscriptTurn {
  id: string;
  speaker: string;
  text: string;
}

export interface MatchingQuestionItem {
  id: string;
  n: number;
  prompt: string;
  answers: string[]; // e.g. ["E"]
}

export interface ListeningMatchingExercise {
  id?: string;
  exerciseCode: string;
  level: ListeningDifficulty;
  title: string;
  context: string;
  instructions: string;
  allowReuse: boolean;
  status: 'draft' | 'published';
  section: ListeningSection;
  timerMinutes: number;
  audioKey: string;
  audioUrl: string;
  audioFileName: string;
  transcriptVisibleToStudents: boolean;
  sharedOptions: Record<string, string>; // { A: "...", B: "...", ... }
  transcript: MatchingTranscriptTurn[];
  questions: MatchingQuestionItem[];
}

export const DEFAULT_MATCHING_INSTRUCTIONS =
  'Choose the correct letter, A to F, next to each question. You may use any letter more than once.';

export function uid(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function letterFromIndex(idx: number): string {
  return String.fromCharCode(65 + (idx % 26));
}

export function sortedOptionEntries(sharedOptions: Record<string, string>): [string, string][] {
  return Object.entries(sharedOptions).sort(([a], [b]) => a.localeCompare(b));
}

export function createEmptyListeningMatching(nextNumber = 1): ListeningMatchingExercise {
  return {
    exerciseCode: `MA_${nextNumber}`,
    level: 'Medium',
    title: '',
    context: 'You will hear a speaker describing different items or programmes.',
    instructions: DEFAULT_MATCHING_INSTRUCTIONS,
    allowReuse: true,
    status: 'draft',
    section: 'Part 3',
    timerMinutes: 10,
    audioKey: '',
    audioUrl: '',
    audioFileName: '',
    transcriptVisibleToStudents: false,
    sharedOptions: { A: '', B: '', C: '', D: '', E: '', F: '' },
    transcript: [{ id: uid('tr'), speaker: 'Speaker', text: '' }],
    questions: [1, 2, 3, 4, 5].map((n) => ({
      id: uid('maq'),
      n,
      prompt: '',
      answers: [],
    })),
  };
}

export function validateListeningMatching(ex: ListeningMatchingExercise) {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!ex.title.trim()) errors.push('Exercise title is required.');
  if (!ex.instructions.trim()) errors.push('Instructions are required.');

  const entries = sortedOptionEntries(ex.sharedOptions);
  const validLetters = new Set(entries.map(([l]) => l));
  if (entries.length < 2) {
    errors.push('Add at least 2 shared options (A, B, ...).');
  } else if (entries.some(([, txt]) => !txt.trim())) {
    errors.push('Every shared option letter must have text.');
  }

  if (ex.questions.length === 0) errors.push('Add at least one matching item.');

  const usage = new Map<string, number>();
  for (const q of ex.questions) {
    if (!q.prompt.trim()) errors.push(`Question ${q.n} prompt is empty.`);
    const letter = q.answers[0]?.trim().toUpperCase() ?? '';
    if (!letter) {
      errors.push(`Question ${q.n} is missing a matching letter.`);
    } else if (!validLetters.has(letter)) {
      errors.push(`Question ${q.n} answer "${letter}" is not in shared options.`);
    } else {
      usage.set(letter, (usage.get(letter) ?? 0) + 1);
    }
  }

  if (!ex.allowReuse) {
    for (const [letter, count] of usage) {
      if (count > 1) {
        warnings.push(`Option ${letter} is used ${count} times while "Allow reuse" is off.`);
      }
    }
  }

  if (!ex.audioKey && !ex.audioUrl) {
    warnings.push('No audio file uploaded yet (students will need an audio recording to attempt this task).');
  }

  return { validForPublish: errors.length === 0, errors, warnings };
}

export function parseListeningMatchingInput(raw: string): {
  exercise: ListeningMatchingExercise;
  summary: { format: 'json' | 'text'; optionsCount: number; questionsCount: number; transcriptCount: number };
} {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    const obj = JSON.parse(trimmed) as Record<string, unknown>;
    const levelRaw = String(obj.level ?? 'Medium');
    const level: ListeningDifficulty = levelRaw === 'Easy' || levelRaw === 'Hard' ? levelRaw : 'Medium';
    const instructions = String(obj.instructions ?? DEFAULT_MATCHING_INSTRUCTIONS);

    const sharedOptions: Record<string, string> = {};
    if (obj.shared_options && typeof obj.shared_options === 'object' && !Array.isArray(obj.shared_options)) {
      for (const [k, v] of Object.entries(obj.shared_options as Record<string, unknown>)) {
        sharedOptions[k.toUpperCase()] = String(v ?? '').trim();
      }
    }
    if (Object.keys(sharedOptions).length === 0) {
      sharedOptions.A = '';
      sharedOptions.B = '';
      sharedOptions.C = '';
    }

    const rawQuestions = Array.isArray(obj.questions) ? obj.questions : [];
    const questions: MatchingQuestionItem[] = rawQuestions.map((q, idx) => {
      const item = (q && typeof q === 'object' ? q : {}) as Record<string, unknown>;
      const answers = Array.isArray(item.answers)
        ? item.answers
            .filter((a): a is string => typeof a === 'string')
            .map((a) => a.trim().toUpperCase())
            .filter(Boolean)
        : [];
      return { id: uid('maq'), n: Number(item.n) || idx + 1, prompt: String(item.prompt ?? ''), answers };
    });

    const rawTranscript = Array.isArray(obj.transcript) ? obj.transcript : [];
    const transcript: MatchingTranscriptTurn[] = rawTranscript.map((t) => {
      const item = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
      return { id: uid('tr'), speaker: String(item.speaker ?? 'Speaker'), text: String(item.text ?? '') };
    });

    return {
      exercise: {
        exerciseCode: String(obj.id ?? 'MA_1'),
        level,
        title: String(obj.title ?? ''),
        context: String(obj.context ?? ''),
        instructions,
        allowReuse: /more\s+than\s+once/i.test(instructions) || true,
        status: 'draft',
        section: 'Part 3',
        timerMinutes: 10,
        audioKey: '',
        audioUrl: '',
        audioFileName: String(obj.audio_file ?? ''),
        transcriptVisibleToStudents: false,
        sharedOptions,
        transcript,
        questions,
      },
      summary: {
        format: 'json',
        optionsCount: Object.keys(sharedOptions).length,
        questionsCount: questions.length,
        transcriptCount: transcript.length,
      },
    };
  }

  // Plain text fallback
  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const sharedOptions: Record<string, string> = {};
  const questions: MatchingQuestionItem[] = [];
  const transcript: MatchingTranscriptTurn[] = [];
  let title = '';

  for (const line of lines) {
    const om = /^([A-Z])\s*[.):\-–—]\s*(.+)$/.exec(line);
    if (om) {
      sharedOptions[om[1]] = om[2].trim();
      continue;
    }
    const qm = /^(\d+)\s*[.):\-–—]\s*(.+)$/.exec(line);
    if (qm) {
      const [promptPart, ansPart] = qm[2].split('|').map((s) => s.trim());
      questions.push({
        id: uid('maq'),
        n: Number(qm[1]),
        prompt: promptPart,
        answers: ansPart ? [ansPart.toUpperCase()] : [],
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

  const ex = createEmptyListeningMatching(1);
  ex.title = title;
  if (Object.keys(sharedOptions).length) ex.sharedOptions = sharedOptions;
  if (questions.length) ex.questions = questions;
  if (transcript.length) ex.transcript = transcript;

  return {
    exercise: ex,
    summary: {
      format: 'text',
      optionsCount: Object.keys(ex.sharedOptions).length,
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

export function toListeningMatchingTaskPayload(ex: ListeningMatchingExercise, taskNumber: number) {
  const compiledTranscript = ex.transcript
    .filter((t) => t.text.trim())
    .map((t) => `${t.speaker.trim() || 'Speaker'}: ${t.text.trim()}`)
    .join('\n');

  const optionLabels = sortedOptionEntries(ex.sharedOptions).map(
    ([letter, text]) => `${letter} — ${text.trim()}`,
  );

  const questions: ListeningQuestion[] = ex.questions.map((q, idx) => ({
    id: `q${idx + 1}`,
    type: 'matching',
    text: q.prompt.trim(),
    options: optionLabels,
    matching: { item: q.prompt.trim(), choices: optionLabels },
  }));

  const correctAnswers: Record<string, string> = {};
  ex.questions.forEach((q, idx) => {
    const letter = q.answers[0]?.trim().toUpperCase();
    if (letter) {
      const text = ex.sharedOptions[letter]?.trim() ?? '';
      correctAnswers[`q${idx + 1}`] = text ? `${letter} — ${text}` : letter;
    }
  });

  return stripUndefined({
    questionType: 'Matching' as const,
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
    instructions: ex.instructions.trim() || DEFAULT_MATCHING_INSTRUCTIONS,
    timerMinutes: ex.timerMinutes || 10,
    questions,
    correctAnswers,
    listeningMatching: {
      exerciseCode: ex.exerciseCode.trim(),
      level: ex.level,
      title: ex.title.trim(),
      context: ex.context.trim(),
      instructions: ex.instructions.trim() || DEFAULT_MATCHING_INSTRUCTIONS,
      allowReuse: ex.allowReuse,
      status: ex.status,
      section: ex.section,
      timerMinutes: ex.timerMinutes || 10,
      audioKey: ex.audioKey,
      audioFileName: ex.audioFileName,
      transcriptVisibleToStudents: ex.transcriptVisibleToStudents,
      sharedOptions: ex.sharedOptions,
      transcript: ex.transcript,
      questions: ex.questions,
    },
  });
}

export function fromListeningMatchingTaskDoc(
  id: string,
  data: Record<string, unknown>,
): ListeningMatchingExercise {
  const safe = data && typeof data === 'object' ? data : {};
  const lm =
    safe.listeningMatching && typeof safe.listeningMatching === 'object'
      ? (safe.listeningMatching as Partial<ListeningMatchingExercise>)
      : undefined;

  if (lm && Array.isArray(lm.questions)) {
    return {
      id,
      exerciseCode: String(lm.exerciseCode ?? `Task ${Number(safe.taskNumber) || 1}`),
      level: (lm.level ?? (safe.difficulty as ListeningDifficulty) ?? 'Medium') as ListeningDifficulty,
      title: String(lm.title ?? safe.title ?? ''),
      context: String(lm.context ?? safe.description ?? ''),
      instructions: String(lm.instructions ?? safe.instructions ?? DEFAULT_MATCHING_INSTRUCTIONS),
      allowReuse: lm.allowReuse ?? true,
      status: safe.status === 'Draft' ? 'draft' : 'published',
      section: (lm.section ?? (safe.section as ListeningSection) ?? 'Part 3') as ListeningSection,
      timerMinutes: Number(lm.timerMinutes ?? safe.timerMinutes) || 10,
      audioKey: String(lm.audioKey ?? safe.audioKey ?? ''),
      audioUrl: '',
      audioFileName: String(lm.audioFileName ?? safe.audioTitle ?? ''),
      transcriptVisibleToStudents: Boolean(lm.transcriptVisibleToStudents ?? safe.transcriptVisibleToStudents),
      sharedOptions: lm.sharedOptions && typeof lm.sharedOptions === 'object' ? lm.sharedOptions : {},
      transcript: Array.isArray(lm.transcript) ? lm.transcript : [],
      questions: lm.questions,
    };
  }

  const rawQuestions = Array.isArray(safe.questions) ? (safe.questions as ListeningQuestion[]) : [];
  const rawCorrect =
    safe.correctAnswers && typeof safe.correctAnswers === 'object'
      ? (safe.correctAnswers as Record<string, string>)
      : {};
  const rawTranscript = typeof safe.transcript === 'string' ? safe.transcript : '';

  const sharedOptions: Record<string, string> = {};
  const firstOpts = rawQuestions[0]?.options ?? [];
  if (firstOpts.length) {
    firstOpts.forEach((opt, i) => {
      const m = /^([A-Z])\s*[—\-–.]\s*(.+)$/.exec(opt);
      if (m) sharedOptions[m[1]] = m[2].trim();
      else sharedOptions[letterFromIndex(i)] = opt;
    });
  } else {
    sharedOptions.A = '';
    sharedOptions.B = '';
    sharedOptions.C = '';
  }

  return {
    id,
    exerciseCode: `Task ${Number(safe.taskNumber) || 1}`,
    level: ((safe.difficulty as ListeningDifficulty) ?? 'Medium') as ListeningDifficulty,
    title: String(safe.title ?? ''),
    context: String(safe.description ?? ''),
    instructions: String(safe.instructions ?? DEFAULT_MATCHING_INSTRUCTIONS),
    allowReuse: true,
    status: safe.status === 'Draft' ? 'draft' : 'published',
    section: ((safe.section as ListeningSection) ?? 'Part 3') as ListeningSection,
    timerMinutes: Number(safe.timerMinutes) || 10,
    audioKey: String(safe.audioKey ?? ''),
    audioUrl: '',
    audioFileName: String(safe.audioTitle ?? ''),
    transcriptVisibleToStudents: Boolean(safe.transcriptVisibleToStudents),
    sharedOptions,
    transcript: rawTranscript
      ? rawTranscript.split('\n').filter(Boolean).map((line, i) => {
          const idx = line.indexOf(':');
          return idx > 0 && idx < 30
            ? { id: `${id}_tr_${i}`, speaker: line.slice(0, idx).trim(), text: line.slice(idx + 1).trim() }
            : { id: `${id}_tr_${i}`, speaker: 'Speaker', text: line.trim() };
        })
      : [],
    questions: rawQuestions.map((q, idx) => {
      const ans = rawCorrect[q.id]?.trim().charAt(0).toUpperCase();
      return {
        id: `${id}_maq_${idx}`,
        n: idx + 1,
        prompt: q.text || q.matching?.item || '',
        answers: ans && /^[A-Z]$/.test(ans) ? [ans] : [],
      };
    }),
  };
}
