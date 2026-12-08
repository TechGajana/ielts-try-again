'use server';

import { revalidatePath } from 'next/cache';
import { getAdminContext } from '@/lib/admin-auth';
import { adminDb } from '@/lib/firebase-admin';
import {
  fromListeningMatchingTaskDoc,
  toListeningMatchingTaskPayload,
  validateListeningMatching,
  type ListeningMatchingExercise,
} from '@/lib/listening-matching';

export type MatchingActionResult<T> =
  | ({ ok: true } & T)
  | { ok: false; error: string; authError?: boolean };

function revalidateMatchingPaths() {
  revalidatePath('/admin/content/listening');
  revalidatePath('/admin/content/listening/types/matching');
  revalidatePath('/practice/listening');
}

export async function saveListeningMatchingExercise(
  exercise: ListeningMatchingExercise,
): Promise<MatchingActionResult<{ id: string; exercise: ListeningMatchingExercise }>> {
  try {
    const admin = await getAdminContext();
    if (!admin) {
      return { ok: false, authError: true, error: 'Your administrator session has expired. Please sign in again.' };
    }
    if (exercise.status === 'published') {
      const validation = validateListeningMatching(exercise);
      if (!validation.validForPublish) {
        return { ok: false, error: validation.errors[0] ?? 'Fix validation errors before publishing.' };
      }
    }
    const normalized: ListeningMatchingExercise = {
      ...exercise,
      title: exercise.title.trim() || 'Untitled Matching Draft',
      exerciseCode: exercise.exerciseCode.trim() || 'MA_DRAFT',
    };

    if (exercise.id) {
      const ref = adminDb.collection('listeningTasks').doc(exercise.id);
      const snap = await ref.get();
      if (!snap.exists) return { ok: false, error: 'Exercise not found.' };
      const existingNumber = Number(snap.get('taskNumber')) || 1;
      await ref.update(toListeningMatchingTaskPayload(normalized, existingNumber));
      revalidateMatchingPaths();
      const updated = await ref.get();
      return { ok: true, id: updated.id, exercise: fromListeningMatchingTaskDoc(updated.id, updated.data()!) };
    }

    const existing = await adminDb
      .collection('listeningTasks')
      .where('questionType', '==', 'Matching')
      .select('taskNumber')
      .get();
    const nextTaskNumber =
      existing.docs.reduce((max, doc) => Math.max(max, Number(doc.get('taskNumber')) || 0), 0) + 1;
    const created = await adminDb
      .collection('listeningTasks')
      .add(toListeningMatchingTaskPayload(normalized, nextTaskNumber));
    revalidateMatchingPaths();
    const snap = await created.get();
    return { ok: true, id: snap.id, exercise: fromListeningMatchingTaskDoc(snap.id, snap.data()!) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to save exercise.' };
  }
}

export async function duplicateListeningMatchingExercise(
  taskId: string,
): Promise<MatchingActionResult<{ exercise: ListeningMatchingExercise }>> {
  try {
    const admin = await getAdminContext();
    if (!admin) {
      return { ok: false, authError: true, error: 'Your administrator session has expired. Please sign in again.' };
    }
    const source = await adminDb.collection('listeningTasks').doc(taskId).get();
    if (!source.exists) return { ok: false, error: 'Exercise not found.' };
    const hydrated = fromListeningMatchingTaskDoc(source.id, source.data()!);
    const existing = await adminDb
      .collection('listeningTasks')
      .where('questionType', '==', 'Matching')
      .select('taskNumber')
      .get();
    const nextTaskNumber =
      existing.docs.reduce((max, doc) => Math.max(max, Number(doc.get('taskNumber')) || 0), 0) + 1;
    const copy: ListeningMatchingExercise = {
      ...hydrated,
      id: undefined,
      title: hydrated.title ? `${hydrated.title} (Copy)` : 'Untitled (Copy)',
      exerciseCode: `${hydrated.exerciseCode}-COPY`,
      status: 'draft',
    };
    const created = await adminDb.collection('listeningTasks').add(toListeningMatchingTaskPayload(copy, nextTaskNumber));
    revalidateMatchingPaths();
    const snap = await created.get();
    return { ok: true, exercise: fromListeningMatchingTaskDoc(snap.id, snap.data()!) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to duplicate exercise.' };
  }
}

export async function deleteListeningMatchingExercise(taskId: string): Promise<MatchingActionResult<object>> {
  try {
    const admin = await getAdminContext();
    if (!admin) {
      return { ok: false, authError: true, error: 'Your administrator session has expired. Please sign in again.' };
    }
    await adminDb.collection('listeningTasks').doc(taskId).delete();
    revalidateMatchingPaths();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to delete exercise.' };
  }
}
