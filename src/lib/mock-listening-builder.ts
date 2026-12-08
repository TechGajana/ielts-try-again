import type { ListeningQuestion } from './listening-content';

export type MockGroupType =
  | 'form'
  | 'note'
  | 'mcq'
  | 'matching'
  | 'sentence'
  | 'short_answer';

export interface MockListeningItem {
  id: string;
  n: number;
  prompt: string;
  options?: string[]; // e.g. ["A. Friday.", "B. Saturday.", "C. Sunday."]
  answers: string[];
  wordLimit?: number;
}

export interface MockListeningGroup {
  id: string;
  rangeLabel: string; // e.g. "Questions 1 to 5"
  groupType: MockGroupType;
  instructions: string;
  stem?: string; // e.g. "BRIDGEWAY COMMUNITY CENTRE: CLASS REGISTRATION"
  sharedOptions?: Record<string, string>; // e.g. { A: "ground floor", B: "first floor" }
  items: MockListeningItem[];
}

export interface MockListeningPartDraft {
  partNumber: 1 | 2 | 3 | 4;
  title: string;
  sourceTaskId?: string;
  audioKey: string;
  audioUrl: string;
  audioFileName: string;
  groups: MockListeningGroup[];
}

export function uid(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function inferWordLimit(instructions: string): number {
  const lower = instructions.toLowerCase();
  if (/one\s+word\s+only|one\s+word\s+and\/or\s+a\s+number|write\s+one\s+word\b/.test(lower)) return 1;
  if (/one\s+or\s+two\s+words|two\s+words/.test(lower)) return 2;
  if (/three\s+words/.test(lower)) return 3;
  if (/four\s+words/.test(lower)) return 4;
  return 2;
}

export function createDefaultMockListeningParts(): MockListeningPartDraft[] {
  return ([1, 2, 3, 4] as const).map((partNumber) => ({
    partNumber,
    title: `Part ${partNumber}`,
    audioKey: '',
    audioUrl: '',
    audioFileName: '',
    groups: [
      {
        id: uid('grp'),
        rangeLabel: `Questions ${(partNumber - 1) * 10 + 1} to ${partNumber * 10}`,
        groupType: partNumber === 1 ? 'form' : partNumber === 2 ? 'mcq' : partNumber === 3 ? 'mcq' : 'note',
        instructions:
          partNumber === 1 || partNumber === 4
            ? 'Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.'
            : 'Choose the correct letter, A, B or C.',
        stem: '',
        items: [],
      },
    ],
  }));
}

/**
 * Parses a full 4-part IELTS Listening Mock Test pasted from PDF/Word/OCR.
 * Supports:
 * - PART 1..4 headers
 * - "Questions X to Y" (or X-Y)
 * - Instructions ("Complete the form/notes/sentences...", "Choose the correct letter...", "Which floor...")
 * - Optional uppercase form/note stem header
 * - Numbered items (1. ...), MCQ options (A. ... B. ... C. ...), Matching shared options (A ground floor)
 * - Optional "Answer Key" section at the end (1. Smith, 11. B, etc.)
 */
export function parseListeningMockText(raw: string): {
  title: string;
  parts: MockListeningPartDraft[];
  totalQuestions: number;
  answersMatched: number;
} {
  const lines = raw.replace(/\r\n/g, '\n').split('\n').map((l) => l.trim());

  let title = '';
  const partsMap = new Map<1 | 2 | 3 | 4, MockListeningPartDraft>();
  for (const n of [1, 2, 3, 4] as const) {
    partsMap.set(n, {
      partNumber: n,
      title: `Part ${n}`,
      audioKey: '',
      audioUrl: '',
      audioFileName: '',
      groups: [],
    });
  }

  let currentPart: 1 | 2 | 3 | 4 | null = null;
  let currentGroup: MockListeningGroup | null = null;
  let inAnswerKey = false;
  const answerMap = new Map<number, string[]>();

  const flushGroup = () => {
    if (currentPart && currentGroup) {
      partsMap.get(currentPart)!.groups.push(currentGroup);
    }
    currentGroup = null;
  };

  for (const line of lines) {
    if (!line) continue;

    if (/^(?:answer\s*key|answers)$/i.test(line)) {
      flushGroup();
      inAnswerKey = true;
      continue;
    }

    if (inAnswerKey) {
      const am = /^(\d+)\s*[.):\-–—]\s*(.+)$/.exec(line);
      if (am) {
        const num = Number(am[1]);
        const vals = am[2].split('/').map((s) => s.trim()).filter(Boolean);
        answerMap.set(num, vals);
      }
      continue;
    }

    const partMatch = /^PART\s+([1-4])\b/i.exec(line);
    if (partMatch) {
      flushGroup();
      currentPart = Number(partMatch[1]) as 1 | 2 | 3 | 4;
      continue;
    }

    if (!currentPart) {
      if (!title && !/^level:/i.test(line)) title = line;
      continue;
    }

    const qRangeMatch = /^Questions?\s+(\d+\s*(?:to|[-–—])\s*\d+)/i.exec(line);
    if (qRangeMatch) {
      flushGroup();
      currentGroup = {
        id: uid('grp'),
        rangeLabel: `Questions ${qRangeMatch[1]}`,
        groupType: 'note',
        instructions: '',
        items: [],
      };
      continue;
    }

    if (!currentGroup) {
      currentGroup = {
        id: uid('grp'),
        rangeLabel: `Part ${currentPart}`,
        groupType: 'note',
        instructions: '',
        items: [],
      };
    }

    // Detect instructions line
    if (
      !currentGroup.instructions &&
      (/^(?:complete|choose|answer|which|write|label)\b/i.test(line) || /\bfor each answer\b/i.test(line))
    ) {
      currentGroup.instructions = line;
      if (/complete\s+the\s+form/i.test(line)) currentGroup.groupType = 'form';
      else if (/complete\s+the\s+notes/i.test(line)) currentGroup.groupType = 'note';
      else if (/complete\s+the\s+sentences/i.test(line)) currentGroup.groupType = 'sentence';
      else if (/choose\s+the\s+correct\s+letter.*next\s+to/i.test(line)) currentGroup.groupType = 'matching';
      else if (/choose\s+the\s+correct\s+letter/i.test(line)) currentGroup.groupType = 'mcq';
      else if (/answer\s+the\s+questions/i.test(line)) currentGroup.groupType = 'short_answer';
      continue;
    }

    // Numbered question item: "1. Name: Lucy ______"
    const itemMatch = /^(\d+)\s*[.)]\s*(.+)$/.exec(line);
    if (itemMatch) {
      const n = Number(itemMatch[1]);
      const prompt = itemMatch[2].trim();
      const wordLimit =
        currentGroup.groupType === 'form' ||
        currentGroup.groupType === 'note' ||
        currentGroup.groupType === 'sentence' ||
        currentGroup.groupType === 'short_answer'
          ? inferWordLimit(currentGroup.instructions)
          : undefined;
      currentGroup.items.push({
        id: uid('mi'),
        n,
        prompt,
        answers: [],
        ...(wordLimit ? { wordLimit } : {}),
      });
      continue;
    }

    // Option line: "A. Friday." or "A ground floor"
    const optMatch = /^([A-Z])(?:\s*[.)]\s*|\s+)(.+)$/.exec(line);
    if (optMatch) {
      const letter = optMatch[1];
      const text = optMatch[2].trim();
      if (currentGroup.items.length > 0 && currentGroup.groupType === 'mcq') {
        const last = currentGroup.items[currentGroup.items.length - 1];
        last.options = [...(last.options ?? []), `${letter}. ${text}`];
      } else {
        currentGroup.groupType = 'matching';
        currentGroup.sharedOptions = { ...(currentGroup.sharedOptions ?? {}), [letter]: text };
      }
      continue;
    }

    // Otherwise, if no items yet and looks like an uppercase stem header
    if (currentGroup.items.length === 0 && !currentGroup.stem && line === line.toUpperCase() && line.length > 3) {
      currentGroup.stem = line;
    }
  }

  flushGroup();

  // Apply parsed answers & sharedOptions to matching items
  let totalQuestions = 0;
  let answersMatched = 0;
  const parts = ([1, 2, 3, 4] as const).map((n) => {
    const part = partsMap.get(n)!;
    for (const grp of part.groups) {
      const sharedList = grp.sharedOptions
        ? Object.entries(grp.sharedOptions)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([l, t]) => `${l} — ${t}`)
        : undefined;

      for (const item of grp.items) {
        totalQuestions += 1;
        if (grp.groupType === 'matching' && sharedList?.length) {
          item.options = sharedList;
        }
        const ans = answerMap.get(item.n);
        if (ans?.length) {
          answersMatched += 1;
          if (grp.groupType === 'mcq' && item.options?.length) {
            const letter = ans[0].toUpperCase();
            const found = item.options.find((o) => o.startsWith(`${letter}.`));
            item.answers = [found ?? ans[0]];
          } else if (grp.groupType === 'matching' && grp.sharedOptions) {
            const letter = ans[0].toUpperCase();
            const txt = grp.sharedOptions[letter];
            item.answers = [txt ? `${letter} — ${txt}` : letter];
          } else {
            item.answers = ans;
          }
        }
      }
    }
    return part;
  });

  return {
    title: title || 'IELTS Listening Mock Test',
    parts,
    totalQuestions,
    answersMatched,
  };
}

/**
 * Compiles 4 MockListeningPartDrafts into the Firestore `mockTests.listening` array
 * compatible with `MockRunner.tsx` and `gradeObjective()` in `src/lib/mock.ts`.
 */
export function compileMockListeningParts(parts: MockListeningPartDraft[]) {
  return parts
    .filter((p) => p.audioKey || p.groups.some((g) => g.items.length > 0))
    .map((part) => {
      const questions: (ListeningQuestion & { kind?: string })[] = [];
      const correctAnswers: Record<string, string> = {};
      const instructionLines: string[] = [];

      for (const grp of part.groups) {
        if (grp.instructions) {
          instructionLines.push(`${grp.rangeLabel}: ${grp.instructions}${grp.stem ? ` (${grp.stem})` : ''}`);
        }
        const kind =
          grp.groupType === 'mcq'
            ? 'multiple_choice'
            : grp.groupType === 'matching'
              ? 'matching'
              : 'completion';

        for (const item of grp.items) {
          const qid = `q${item.n}`;
          const cleanAnswers = item.answers.map((a) => a.trim()).filter(Boolean);
          const [primary, ...alts] = cleanAnswers;
          questions.push({
            id: qid,
            kind,
            text: item.prompt,
            ...(item.options?.length ? { options: item.options } : {}),
            ...(item.wordLimit ? { wordLimit: item.wordLimit } : {}),
            ...(alts.length ? { alternativeAnswers: alts } : {}),
          });
          if (primary) correctAnswers[qid] = primary;
        }
      }

      return {
        title: part.title || `Part ${part.partNumber}`,
        ...(part.sourceTaskId ? { sourceId: part.sourceTaskId } : {}),
        questionType: 'Mixed Mock Part',
        audioKey: part.audioKey,
        instructions: instructionLines.join(' · '),
        questions,
        correctAnswers,
      };
    });
}
