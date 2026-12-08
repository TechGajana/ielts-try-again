import type {
  ListeningDifficulty,
  ListeningQuestion,
  ListeningSection,
} from './listening-content';

export interface MapTranscriptTurn {
  id: string;
  speaker: string;
  text: string;
}

export interface MapQuestionItem {
  id: string;
  n: number;
  prompt: string;
  answers: string[]; // e.g. ["G"]
  x?: number;
  y?: number;
}

export interface ListeningMapExercise {
  id?: string;
  exerciseCode: string;
  level: ListeningDifficulty;
  title: string;
  context: string;
  instructions: string;
  status: 'draft' | 'published';
  section: ListeningSection;
  timerMinutes: number;
  mapKey: string;
  imageUrl: string;
  imageFileName: string;
  audioKey: string;
  audioUrl: string;
  audioFileName: string;
  transcriptVisibleToStudents: boolean;
  sharedOptions: Record<string, string>; // { A: "", B: "", ... L: "" }
  transcript: MapTranscriptTurn[];
  questions: MapQuestionItem[];
}

export const DEFAULT_MAP_INSTRUCTIONS =
  'Label the map. Write the correct letter, A to L, next to questions 1 to 10.';

export function uid(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function letterFromIndex(idx: number): string {
  return String.fromCharCode(65 + (idx % 26));
}

export function sortedSharedOptionEntries(sharedOptions: Record<string, string>): [string, string][] {
  return Object.entries(sharedOptions).sort(([a], [b]) => a.localeCompare(b));
}

export function createEmptyListeningMap(nextNumber = 1): ListeningMapExercise {
  const sharedOptions: Record<string, string> = {};
  for (let i = 0; i < 8; i++) {
    sharedOptions[letterFromIndex(i)] = '';
  }
  return {
    exerciseCode: `MP_${nextNumber}`,
    level: 'Medium',
    title: '',
    context: 'You will hear a speaker describing locations on a plan or map.',
    instructions: DEFAULT_MAP_INSTRUCTIONS,
    status: 'draft',
    section: 'Part 2',
    timerMinutes: 10,
    mapKey: '',
    imageUrl: '',
    imageFileName: '',
    audioKey: '',
    audioUrl: '',
    audioFileName: '',
    transcriptVisibleToStudents: false,
    sharedOptions,
    transcript: [
      { id: uid('tr'), speaker: 'Speaker 1', text: '' },
      { id: uid('tr'), speaker: 'Speaker 2', text: '' },
    ],
    questions: [1, 2, 3, 4, 5].map((n) => ({
      id: uid('mp'),
      n,
      prompt: '',
      answers: [],
    })),
  };
}

export interface MapValidationResult {
  validForPublish: boolean;
  errors: string[];
  warnings: string[];
}

export function validateListeningMap(ex: ListeningMapExercise): MapValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!ex.title.trim()) errors.push('Exercise title is required.');
  if (!ex.instructions.trim()) errors.push('Instructions are required.');
  if (!ex.mapKey && !ex.imageUrl) {
    errors.push('Upload a plan, map, or diagram image before publishing.');
  }

  const validLetters = new Set(Object.keys(ex.sharedOptions));
  if (validLetters.size < 2) {
    errors.push('Define at least 2 shared option letters (e.g. A, B, C...).');
  }
  if (ex.questions.length === 0) {
    errors.push('Add at least one labelling question.');
  }

  const usedCounts = new Map<string, number>();
  for (const q of ex.questions) {
    if (!q.prompt.trim()) errors.push(`Question ${q.n} location/feature prompt is empty.`);
    const cleanAns = q.answers.map((a) => a.trim().toUpperCase()).filter(Boolean);
    if (cleanAns.length === 0) {
      errors.push(`Question ${q.n} is missing an answer letter.`);
    } else {
      for (const letter of cleanAns) {
        if (!validLetters.has(letter)) {
          errors.push(`Question ${q.n} answer "${letter}" is not in shared options.`);
        } else {
          usedCounts.set(letter, (usedCounts.get(letter) ?? 0) + 1);
        }
      }
    }
  }

  for (const [letter, count] of usedCounts) {
    if (count > 1) {
      warnings.push(`Letter ${letter} is assigned to ${count} questions.`);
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
 * Parses either a JSON Plan/Map/Diagram payload (matching { id, level, title, image, context, instructions, shared_options, questions, audio_file, transcript })
 * or plain text lines into a ListeningMapExercise.
 */
export function parseListeningMapInput(raw: string): {
  exercise: ListeningMapExercise;
  summary: { format: 'json' | 'text'; questionsCount: number; optionsCount: number; transcriptCount: number };
} {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    const obj = JSON.parse(trimmed) as Record<string, unknown>;
    const levelRaw = String(obj.level ?? 'Medium');
    const level: ListeningDifficulty =
      levelRaw === 'Easy' || levelRaw === 'Hard' ? levelRaw : 'Medium';
    const instructions = String(obj.instructions ?? DEFAULT_MAP_INSTRUCTIONS);

    const sharedOptions: Record<string, string> = {};
    if (obj.shared_options && typeof obj.shared_options === 'object' && !Array.isArray(obj.shared_options)) {
      for (const [k, v] of Object.entries(obj.shared_options as Record<string, unknown>)) {
        sharedOptions[k.toUpperCase()] = String(v ?? '').trim();
      }
    }
    if (Object.keys(sharedOptions).length === 0) {
      for (let i = 0; i < 8; i++) sharedOptions[letterFromIndex(i)] = '';
    }

    const rawQuestions = Array.isArray(obj.questions) ? obj.questions : [];
    const questions: MapQuestionItem[] = rawQuestions.map((q, idx) => {
      const item = (q && typeof q === 'object' ? q : {}) as Record<string, unknown>;
      const answers = Array.isArray(item.answers)
        ? item.answers
            .filter((a): a is string => typeof a === 'string')
            .map((a) => a.trim().toUpperCase())
            .filter(Boolean)
        : [];
      return {
        id: uid('mp'),
        n: Number(item.n) || idx + 1,
        prompt: String(item.prompt ?? ''),
        answers,
      };
    });

    const rawTranscript = Array.isArray(obj.transcript) ? obj.transcript : [];
    const transcript: MapTranscriptTurn[] = rawTranscript.map((t) => {
      const item = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
      return {
        id: uid('tr'),
        speaker: String(item.speaker ?? 'Speaker'),
        text: String(item.text ?? ''),
      };
    });

    const ex: ListeningMapExercise = {
      exerciseCode: String(obj.id ?? 'MP_1'),
      level,
      title: String(obj.title ?? ''),
      context: String(obj.context ?? ''),
      instructions,
      status: 'draft',
      section: 'Part 2',
      timerMinutes: 10,
      mapKey: '',
      imageUrl: '',
      imageFileName: String(obj.image ?? ''),
      audioKey: '',
      audioUrl: '',
      audioFileName: String(obj.audio_file ?? ''),
      transcriptVisibleToStudents: false,
      sharedOptions,
      transcript,
      questions,
    };

    return {
      exercise: ex,
      summary: {
        format: 'json',
        questionsCount: questions.length,
        optionsCount: Object.keys(sharedOptions).length,
        transcriptCount: transcript.length,
      },
    };
  }

  // Plain-text fallback
  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const questions: MapQuestionItem[] = [];
  const transcript: MapTranscriptTurn[] = [];
  let title = '';

  for (const line of lines) {
    const qm = /^(\d+)\s*[.):\-–—]\s*(.+)$/.exec(line);
    if (qm) {
      const [promptPart, ansPart] = qm[2].split('|').map((s) => s.trim());
      questions.push({
        id: uid('mp'),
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

  const ex = createEmptyListeningMap(1);
  ex.title = title;
  if (questions.length) ex.questions = questions;
  if (transcript.length) ex.transcript = transcript;

  return {
    exercise: ex,
    summary: {
      format: 'text',
      questionsCount: ex.questions.length,
      optionsCount: Object.keys(ex.sharedOptions).length,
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

export function toListeningMapTaskPayload(ex: ListeningMapExercise, taskNumber: number) {
  const compiledTranscript = ex.transcript
    .filter((t) => t.text.trim())
    .map((t) => `${t.speaker.trim() || 'Speaker'}: ${t.text.trim()}`)
    .join('\n');

  const optionLabels = sortedSharedOptionEntries(ex.sharedOptions).map(([letter, text]) =>
    text.trim() ? `${letter} — ${text.trim()}` : letter,
  );

  const questions: ListeningQuestion[] = ex.questions.map((q, idx) => ({
    id: `q${idx + 1}`,
    type: 'plan-map-diagram-labelling',
    text: q.prompt.trim(),
    options: optionLabels,
    mapLabel: {
      label: q.prompt.trim(),
      ...(typeof q.x === 'number' ? { x: q.x } : {}),
      ...(typeof q.y === 'number' ? { y: q.y } : {}),
    },
  }));

  const correctAnswers: Record<string, string> = {};
  ex.questions.forEach((q, idx) => {
    const letter = q.answers[0]?.trim().toUpperCase();
    if (letter) {
      const optText = ex.sharedOptions[letter]?.trim();
      correctAnswers[`q${idx + 1}`] = optText ? `${letter} — ${optText}` : letter;
    }
  });

  return stripUndefined({
    questionType: 'Plan/Map/Diagram Labelling' as const,
    taskNumber,
    title: ex.title.trim(),
    description: ex.context.trim(),
    difficulty: ex.level,
    section: ex.section,
    status: ex.status === 'published' ? ('Published' as const) : ('Draft' as const),
    mapKey: ex.mapKey,
    audioKey: ex.audioKey,
    audioTitle: ex.audioFileName || ex.title.trim(),
    transcript: compiledTranscript,
    transcriptVisibleToStudents: ex.transcriptVisibleToStudents,
    instructions: ex.instructions.trim() || DEFAULT_MAP_INSTRUCTIONS,
    timerMinutes: ex.timerMinutes || 10,
    questions,
    correctAnswers,
    listeningMap: {
      exerciseCode: ex.exerciseCode.trim(),
      level: ex.level,
      title: ex.title.trim(),
      context: ex.context.trim(),
      instructions: ex.instructions.trim() || DEFAULT_MAP_INSTRUCTIONS,
      status: ex.status,
      section: ex.section,
      timerMinutes: ex.timerMinutes || 10,
      mapKey: ex.mapKey,
      imageFileName: ex.imageFileName,
      audioKey: ex.audioKey,
      audioFileName: ex.audioFileName,
      transcriptVisibleToStudents: ex.transcriptVisibleToStudents,
      sharedOptions: ex.sharedOptions,
      transcript: ex.transcript,
      questions: ex.questions,
    },
  });
}

export function fromListeningMapTaskDoc(
  id: string,
  data: Record<string, unknown>,
): ListeningMapExercise {
  const safe = data && typeof data === 'object' ? data : {};
  const lm =
    safe.listeningMap && typeof safe.listeningMap === 'object'
      ? (safe.listeningMap as Partial<ListeningMapExercise>)
      : undefined;

  if (lm && Array.isArray(lm.questions)) {
    return {
      id,
      exerciseCode: String(lm.exerciseCode ?? `Task ${Number(safe.taskNumber) || 1}`),
      level: (lm.level ?? (safe.difficulty as ListeningDifficulty) ?? 'Medium') as ListeningDifficulty,
      title: String(lm.title ?? safe.title ?? ''),
      context: String(lm.context ?? safe.description ?? ''),
      instructions: String(lm.instructions ?? safe.instructions ?? DEFAULT_MAP_INSTRUCTIONS),
      status: safe.status === 'Draft' ? 'draft' : 'published',
      section: (lm.section ?? (safe.section as ListeningSection) ?? 'Part 2') as ListeningSection,
      timerMinutes: Number(lm.timerMinutes ?? safe.timerMinutes) || 10,
      mapKey: String(lm.mapKey ?? safe.mapKey ?? ''),
      imageUrl: '',
      imageFileName: String(lm.imageFileName ?? ''),
      audioKey: String(lm.audioKey ?? safe.audioKey ?? ''),
      audioUrl: '',
      audioFileName: String(lm.audioFileName ?? safe.audioTitle ?? ''),
      transcriptVisibleToStudents: Boolean(lm.transcriptVisibleToStudents ?? safe.transcriptVisibleToStudents),
      sharedOptions: lm.sharedOptions && typeof lm.sharedOptions === 'object' ? lm.sharedOptions : {},
      transcript: Array.isArray(lm.transcript) ? lm.transcript : [],
      questions: lm.questions,
    };
  }

  // Legacy fallback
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
      const m = /^([A-Z])\s*[—\-–]\s*(.+)$/.exec(opt);
      if (m) sharedOptions[m[1]] = m[2].trim();
      else sharedOptions[letterFromIndex(i)] = opt.length > 1 ? opt : '';
    });
  } else {
    for (let i = 0; i < 8; i++) sharedOptions[letterFromIndex(i)] = '';
  }

  return {
    id,
    exerciseCode: `Task ${Number(safe.taskNumber) || 1}`,
    level: ((safe.difficulty as ListeningDifficulty) ?? 'Medium') as ListeningDifficulty,
    title: String(safe.title ?? ''),
    context: String(safe.description ?? ''),
    instructions: String(safe.instructions ?? DEFAULT_MAP_INSTRUCTIONS),
    status: safe.status === 'Draft' ? 'draft' : 'published',
    section: ((safe.section as ListeningSection) ?? 'Part 2') as ListeningSection,
    timerMinutes: Number(safe.timerMinutes) || 10,
    mapKey: String(safe.mapKey ?? ''),
    imageUrl: '',
    imageFileName: '',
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
        id: `${id}_mp_${idx}`,
        n: idx + 1,
        prompt: q.text || q.mapLabel?.label || '',
        answers: ans && /^[A-Z]$/.test(ans) ? [ans] : [],
        x: q.mapLabel?.x,
        y: q.mapLabel?.y,
      };
    }),
  };
}
