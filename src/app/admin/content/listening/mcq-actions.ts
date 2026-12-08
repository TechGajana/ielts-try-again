'use server';

import { revalidatePath } from 'next/cache';
import { getAdminContext } from '@/lib/admin-auth';
import { adminDb } from '@/lib/firebase-admin';
import {
  fromListeningMcqTaskDoc,
  toListeningMcqTaskPayload,
  validateListeningMcq,
  type ListeningMcqExercise,
} from '@/lib/listening-mcq';

export type McqActionResult<T> =
  | ({ ok: true } & T)
  | { ok: false; error: string; authError?: boolean };

function revalidateMcqPaths() {
  revalidatePath('/admin/content/listening');
  revalidatePath('/admin/content/listening/types/multiple-choice');
  revalidatePath('/practice/listening');
}

export async function saveListeningMcqExercise(
  exercise: ListeningMcqExercise,
): Promise<McqActionResult<{ id: string; exercise: ListeningMcqExercise }>> {
  try {
    const admin = await getAdminContext();
    if (!admin) {
      return {
        ok: false,
        authError: true,
        error: 'Your administrator session has expired. Please sign in again.',
      };
    }

    if (exercise.status === 'published') {
      const validation = validateListeningMcq(exercise);
      if (!validation.validForPublish) {
        return { ok: false, error: validation.errors[0] ?? 'Fix validation errors before publishing.' };
      }
    }

    const normalized: ListeningMcqExercise = {
      ...exercise,
      title: exercise.title.trim() || 'Untitled Multiple Choice Draft',
      exerciseCode: exercise.exerciseCode.trim() || 'MC_DRAFT',
    };

    if (exercise.id) {
      const ref = adminDb.collection('listeningTasks').doc(exercise.id);
      const snap = await ref.get();
      if (!snap.exists) return { ok: false, error: 'Exercise not found.' };

      const existingNumber = Number(snap.get('taskNumber')) || 1;
      const payload = toListeningMcqTaskPayload(normalized, existingNumber);
      await ref.update(payload);
      revalidateMcqPaths();

      const updated = await ref.get();
      return {
        ok: true,
        id: updated.id,
        exercise: fromListeningMcqTaskDoc(updated.id, updated.data()!),
      };
    }

    const existing = await adminDb
      .collection('listeningTasks')
      .where('questionType', '==', 'Multiple Choice')
      .select('taskNumber')
      .get();
    const nextTaskNumber =
      existing.docs.reduce((max, doc) => Math.max(max, Number(doc.get('taskNumber')) || 0), 0) + 1;

    const payload = toListeningMcqTaskPayload(normalized, nextTaskNumber);
    const created = await adminDb.collection('listeningTasks').add(payload);
    revalidateMcqPaths();

    const snap = await created.get();
    return {
      ok: true,
      id: snap.id,
      exercise: fromListeningMcqTaskDoc(snap.id, snap.data()!),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to save exercise.',
    };
  }
}

export async function duplicateListeningMcqExercise(
  taskId: string,
): Promise<McqActionResult<{ exercise: ListeningMcqExercise }>> {
  try {
    const admin = await getAdminContext();
    if (!admin) {
      return {
        ok: false,
        authError: true,
        error: 'Your administrator session has expired. Please sign in again.',
      };
    }

    const source = await adminDb.collection('listeningTasks').doc(taskId).get();
    if (!source.exists) return { ok: false, error: 'Exercise not found.' };

    const hydrated = fromListeningMcqTaskDoc(source.id, source.data()!);
    const existing = await adminDb
      .collection('listeningTasks')
      .where('questionType', '==', 'Multiple Choice')
      .select('taskNumber')
      .get();
    const nextTaskNumber =
      existing.docs.reduce((max, doc) => Math.max(max, Number(doc.get('taskNumber')) || 0), 0) + 1;

    const copy: ListeningMcqExercise = {
      ...hydrated,
      id: undefined,
      title: hydrated.title ? `${hydrated.title} (Copy)` : 'Untitled (Copy)',
      exerciseCode: `${hydrated.exerciseCode}-COPY`,
      status: 'draft',
    };

    const payload = toListeningMcqTaskPayload(copy, nextTaskNumber);
    const created = await adminDb.collection('listeningTasks').add(payload);
    revalidateMcqPaths();

    const snap = await created.get();
    return {
      ok: true,
      exercise: fromListeningMcqTaskDoc(snap.id, snap.data()!),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to duplicate exercise.',
    };
  }
}

export async function deleteListeningMcqExercise(taskId: string): Promise<McqActionResult<object>> {
  try {
    const admin = await getAdminContext();
    if (!admin) {
      return {
        ok: false,
        authError: true,
        error: 'Your administrator session has expired. Please sign in again.',
      };
    }
    await adminDb.collection('listeningTasks').doc(taskId).delete();
    revalidateMcqPaths();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to delete exercise.',
    };
  }
}
