'use server';

import { revalidatePath } from 'next/cache';
import { getAdminContext } from '@/lib/admin-auth';
import { adminDb } from '@/lib/firebase-admin';
import {
  compileMockListeningParts,
  createDefaultMockListeningParts,
  type MockListeningGroup,
  type MockListeningPartDraft,
  uid,
} from '@/lib/mock-listening-builder';
import { MAX_LISTENING_PARTS, MAX_READING_PARTS, TOTAL_MOCKS } from '@/lib/mock-config';
import { getPlaybackUrl } from '@/lib/r2-presign';

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(stripUndefined) as unknown as T;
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

export type MockTestStatus = 'Draft' | 'Published';

export interface SaveMockTestInput {
  mockId?: string;
  mockNumber: number;
  title: string;
  status?: MockTestStatus;
  listeningMode: 'custom' | 'library';
  listeningIds: string[];
  customListeningParts: MockListeningPartDraft[];
  readingIds: string[];
  writingTask1Id: string;
  writingTask2Id: string;
}

export interface EditableMockTest {
  mockId: string;
  mockNumber: number;
  title: string;
  status: MockTestStatus;
  listeningMode: 'custom' | 'library';
  listeningIds: string[];
  customListeningParts: MockListeningPartDraft[];
  readingIds: string[];
  writingTask1Id: string;
  writingTask2Id: string;
}

export async function saveMockTestAction(
  input: SaveMockTestInput,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    const admin = await getAdminContext();
    if (!admin) {
      return { ok: false, error: 'Administrator access is required.' };
    }

    const mockNumber = Number(input.mockNumber);
    if (!Number.isInteger(mockNumber) || mockNumber < 1 || mockNumber > TOTAL_MOCKS) {
      return { ok: false, error: `Mock number must be between 1 and ${TOTAL_MOCKS}.` };
    }
    const title = String(input.title ?? '').trim() || `Mock Test ${mockNumber}`;

    const status: MockTestStatus = input.status === 'Draft' ? 'Draft' : 'Published';
    const isDraft = status === 'Draft';

    const dupe = await adminDb.collection('mockTests').where('mockNumber', '==', mockNumber).limit(2).get();
    const conflict = dupe.docs.find((d) => d.id !== input.mockId);
    if (conflict) {
      return { ok: false, error: `Mock Test ${mockNumber} already exists.` };
    }

    const readingIds = input.readingIds.filter(Boolean).slice(0, MAX_READING_PARTS);
    if (!isDraft && readingIds.length === 0) {
      return { ok: false, error: 'Pick at least one reading passage.' };
    }
    if (!isDraft && (!input.writingTask1Id || !input.writingTask2Id)) {
      return { ok: false, error: 'Pick a Writing Task 1 prompt and a Task 2 prompt.' };
    }

    let listening: Record<string, unknown>[] = [];
    let persistedDraft: MockListeningPartDraft[] | undefined;

    if (input.listeningMode === 'custom') {
      const activeParts = input.customListeningParts.filter(
        (p) => p.audioKey || p.groups.some((g) => g.items.length > 0),
      );
      if (!isDraft && activeParts.length === 0) {
        return { ok: false, error: 'Add at least one listening part with questions and audio.' };
      }
      if (!isDraft) {
        for (const part of activeParts) {
          if (!part.audioKey) {
            return { ok: false, error: `Part ${part.partNumber} is missing an audio file.` };
          }
          const totalItems = part.groups.reduce((acc, g) => acc + g.items.length, 0);
          if (totalItems === 0) {
            return { ok: false, error: `Part ${part.partNumber} has no questions yet.` };
          }
        }
      }
      listening = compileMockListeningParts(activeParts);
      // Persist draft without ephemeral signed playback URLs
      persistedDraft = input.customListeningParts.map((p) => ({
        ...p,
        audioUrl: '',
      }));
    } else {
      const listeningIds = input.listeningIds.filter(Boolean).slice(0, MAX_LISTENING_PARTS);
      if (!isDraft && listeningIds.length === 0) {
        return { ok: false, error: 'Pick at least one listening task.' };
      }
      listening = await Promise.all(
        listeningIds.map(async (id, i) => {
          const d = await adminDb.collection('listeningTasks').doc(id).get();
          if (!d.exists) throw new Error('A selected listening task no longer exists.');
          const x = d.data()!;
          if (!isDraft && !x.audioKey) throw new Error('A selected listening task has no audio.');
          return {
            title: `Part ${i + 1}`,
            sourceId: id,
            questionType: x.questionType as string,
            audioKey: (x.audioKey ?? '') as string,
            ...(x.diagramKey ? { diagramKey: x.diagramKey as string } : {}),
            instructions: (x.instructions ?? '') as string,
            questions: x.questions ?? [],
            correctAnswers: x.correctAnswers ?? {},
          };
        }),
      );
    }

    const reading = await Promise.all(
      readingIds.map(async (id, i) => {
        const d = await adminDb.collection('readingTasks').doc(id).get();
        if (!d.exists) throw new Error('A selected reading task no longer exists.');
        const x = d.data()!;
        if (!isDraft && x.status === 'Draft') throw new Error('A selected reading task is still a draft.');
        return {
          title: (x.title as string) || `Passage ${i + 1}`,
          sourceId: id,
          questionType: x.questionType as string,
          passage: x.passage as string,
          ...(x.description ? { description: x.description as string } : {}),
          ...(x.diagramKey ? { diagramKey: x.diagramKey as string } : {}),
          ...(x.passageFormat ? { passageFormat: x.passageFormat as 'markdown' } : {}),
          instructions: (x.instructions ?? '') as string,
          questions: x.questions ?? [],
          correctAnswers: x.correctAnswers ?? {},
        };
      }),
    );

    const [p1, p2] = await Promise.all([
      input.writingTask1Id ? adminDb.collection('writingPrompts').doc(input.writingTask1Id).get() : Promise.resolve(null),
      input.writingTask2Id ? adminDb.collection('writingPrompts').doc(input.writingTask2Id).get() : Promise.resolve(null),
    ]);
    if (!isDraft && (!p1?.exists || p1.get('taskPart') !== 'task1')) {
      return { ok: false, error: 'Choose a Task 1 prompt for Writing Task 1.' };
    }
    if (!isDraft && (!p2?.exists || p2.get('taskPart') !== 'task2')) {
      return { ok: false, error: 'Choose a Task 2 prompt for Writing Task 2.' };
    }

    const payload = stripUndefined({
      mockNumber,
      title,
      status,
      listeningMode: input.listeningMode,
      ...(persistedDraft ? { listeningDraft: persistedDraft } : {}),
      listening,
      reading,
      writing: {
        task1: p1?.exists
          ? {
              sourceId: input.writingTask1Id,
              category: p1.get('category') as string,
              prompt: p1.get('prompt') as string,
              ...(p1.get('imageKey') ? { imageKey: p1.get('imageKey') as string } : {}),
            }
          : { sourceId: '', category: '', prompt: '' },
        task2: p2?.exists
          ? {
              sourceId: input.writingTask2Id,
              category: p2.get('category') as string,
              prompt: p2.get('prompt') as string,
            }
          : { sourceId: '', category: '', prompt: '' },
      },
      updatedAt: Date.now(),
    });

    let docId = input.mockId;
    if (docId) {
      await adminDb.collection('mockTests').doc(docId).update(payload);
    } else {
      const ref = await adminDb.collection('mockTests').add({
        ...payload,
        createdAt: Date.now(),
      });
      docId = ref.id;
    }

    revalidatePath('/admin/content/mock-tests');
    revalidatePath('/mock-tests');
    return { ok: true, id: docId };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not save the mock test.' };
  }
}

export async function getMockTestForEdit(
  mockId: string,
): Promise<{ ok: true; data: EditableMockTest } | { ok: false; error: string }> {
  try {
    const admin = await getAdminContext();
    if (!admin) {
      return { ok: false, error: 'Administrator access is required.' };
    }

    const snap = await adminDb.collection('mockTests').doc(mockId).get();
    if (!snap.exists) {
      return { ok: false, error: 'Mock test not found.' };
    }
    const d = snap.data()!;

    const rawListening = Array.isArray(d.listening) ? (d.listening as Record<string, unknown>[]) : [];
    const savedMode = d.listeningMode as 'custom' | 'library' | undefined;
    const listeningMode: 'custom' | 'library' =
      savedMode ?? (Array.isArray(d.listeningDraft) ? 'custom' : 'library');

    let customListeningParts: MockListeningPartDraft[];
    if (Array.isArray(d.listeningDraft) && d.listeningDraft.length > 0) {
      customListeningParts = await Promise.all(
        (d.listeningDraft as MockListeningPartDraft[]).map(async (part) => ({
          ...part,
          audioUrl: part.audioKey ? await getPlaybackUrl(part.audioKey).catch(() => '') : '',
        })),
      );
    } else {
      const defaults = createDefaultMockListeningParts();
      customListeningParts = await Promise.all(
        defaults.map(async (def, idx) => {
          const src = rawListening[idx];
          if (!src) return def;
          const audioKey = String(src.audioKey ?? '');
          const audioUrl = audioKey ? await getPlaybackUrl(audioKey).catch(() => '') : '';
          const qs = Array.isArray(src.questions) ? (src.questions as Record<string, unknown>[]) : [];
          const ca = (src.correctAnswers ?? {}) as Record<string, string>;

          const items = qs.map((q, qi) => {
            const qid = String(q.id ?? `q${idx * 10 + qi + 1}`);
            const numMatch = /\d+/.exec(qid);
            const n = numMatch ? Number(numMatch[0]) : idx * 10 + qi + 1;
            const alts = Array.isArray(q.alternativeAnswers) ? (q.alternativeAnswers as string[]) : [];
            const primary = ca[qid] ?? '';
            return {
              id: qid,
              n,
              prompt: String(q.text ?? ''),
              ...(Array.isArray(q.options) ? { options: q.options as string[] } : {}),
              answers: [primary, ...alts].filter(Boolean),
              ...(typeof q.wordLimit === 'number' ? { wordLimit: q.wordLimit } : {}),
            };
          });

          const firstKind = qs[0]?.kind;
          const groupType: MockListeningGroup['groupType'] =
            firstKind === 'multiple_choice'
              ? 'mcq'
              : firstKind === 'matching'
                ? 'matching'
                : idx === 0
                  ? 'form'
                  : 'note';

          return {
            partNumber: def.partNumber,
            title: String(src.title ?? def.title),
            ...(src.sourceId ? { sourceTaskId: String(src.sourceId) } : {}),
            audioKey,
            audioUrl,
            audioFileName: audioKey ? audioKey.split('/').pop() ?? 'audio' : '',
            groups: [
              {
                id: uid('grp'),
                rangeLabel: items.length
                  ? `Questions ${items[0].n} to ${items[items.length - 1].n}`
                  : def.groups[0].rangeLabel,
                groupType,
                instructions: String(src.instructions ?? ''),
                stem: '',
                items,
              },
            ],
          };
        }),
      );
    }

    const listeningIds = rawListening.map((l) => String(l.sourceId ?? '')).filter(Boolean);
    const rawReading = Array.isArray(d.reading) ? (d.reading as Record<string, unknown>[]) : [];
    const readingIds = rawReading.map((r) => String(r.sourceId ?? '')).filter(Boolean);
    const writing = (d.writing ?? {}) as {
      task1?: { sourceId?: string };
      task2?: { sourceId?: string };
    };

    return {
      ok: true,
      data: {
        mockId: snap.id,
        mockNumber: Number(d.mockNumber ?? 1),
        title: String(d.title ?? ''),
        status: (d.status === 'Draft' ? 'Draft' : 'Published') as MockTestStatus,
        listeningMode,
        listeningIds,
        customListeningParts,
        readingIds,
        writingTask1Id: String(writing.task1?.sourceId ?? ''),
        writingTask2Id: String(writing.task2?.sourceId ?? ''),
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not load mock test.' };
  }
}

// Legacy FormData helper retained for backwards compatibility
export async function createMockTest(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const mockNumber = Number(formData.get('mockNumber'));
  const title = String(formData.get('title') ?? '');
  const pick = (prefix: string, count: number) =>
    Array.from({ length: count }, (_, i) => String(formData.get(`${prefix}${i}`) ?? '')).filter(Boolean);
  return saveMockTestAction({
    mockNumber,
    title,
    listeningMode: 'library',
    listeningIds: pick('l', MAX_LISTENING_PARTS),
    customListeningParts: [],
    readingIds: pick('r', MAX_READING_PARTS),
    writingTask1Id: String(formData.get('w1') ?? ''),
    writingTask2Id: String(formData.get('w2') ?? ''),
  });
}

export async function deleteMockTest(mockId: string) {
  const admin = await getAdminContext();
  if (!admin) {
    throw new Error('Administrator access is required.');
  }
  await adminDb.collection('mockTests').doc(mockId).delete();
  revalidatePath('/admin/content/mock-tests');
  revalidatePath('/mock-tests');
}
