'use server';

import { revalidatePath } from 'next/cache';
import { getAdminContext } from '@/lib/admin-auth';
import { adminDb } from '@/lib/firebase-admin';
import {
  fromListeningTableTaskDoc,
  toListeningTableTaskPayload,
  validateTableCompletion,
  type TableCompletionExercise,
} from '@/lib/listening-table-completion';

export type TableActionResult<T> =
  | ({ ok: true } & T)
  | { ok: false; error: string; authError?: boolean };

function revalidateTablePaths() {
  revalidatePath('/admin/content/listening');
  revalidatePath('/admin/content/listening/types/table-completion');
  revalidatePath('/practice/listening');
}

export async function saveTableCompletionExercise(
  exercise: TableCompletionExercise,
): Promise<TableActionResult<{ id: string; exercise: TableCompletionExercise }>> {
  try {
    const admin = await getAdminContext();
    if (!admin) {
      return { ok: false, authError: true, error: 'Your administrator session has expired. Please sign in again.' };
    }
    if (exercise.status === 'published') {
      const validation = validateTableCompletion(exercise);
      if (!validation.validForPublish) {
        return { ok: false, error: validation.errors[0] ?? 'Fix validation errors before publishing.' };
      }
    }
    const normalized: TableCompletionExercise = {
      ...exercise,
      title: exercise.title.trim() || 'Untitled Table Completion Draft',
      exerciseCode: exercise.exerciseCode.trim() || 'TC_DRAFT',
    };

    if (exercise.id) {
      const ref = adminDb.collection('listeningTasks').doc(exercise.id);
      const snap = await ref.get();
      if (!snap.exists) return { ok: false, error: 'Exercise not found.' };
      const existingNumber = Number(snap.get('taskNumber')) || 1;
      await ref.update(toListeningTableTaskPayload(normalized, existingNumber));
      revalidateTablePaths();
      const updated = await ref.get();
      return { ok: true, id: updated.id, exercise: fromListeningTableTaskDoc(updated.id, updated.data()!) };
    }

    const existing = await adminDb
      .collection('listeningTasks')
      .where('questionType', '==', 'Table Completion')
      .select('taskNumber')
      .get();
    const nextTaskNumber =
      existing.docs.reduce((max, doc) => Math.max(max, Number(doc.get('taskNumber')) || 0), 0) + 1;
    const created = await adminDb.collection('listeningTasks').add(toListeningTableTaskPayload(normalized, nextTaskNumber));
    revalidateTablePaths();
    const snap = await created.get();
    return { ok: true, id: snap.id, exercise: fromListeningTableTaskDoc(snap.id, snap.data()!) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to save exercise.' };
  }
}

export async function duplicateTableCompletionExercise(
  taskId: string,
): Promise<TableActionResult<{ exercise: TableCompletionExercise }>> {
  try {
    const admin = await getAdminContext();
    if (!admin) {
      return { ok: false, authError: true, error: 'Your administrator session has expired. Please sign in again.' };
    }
    const source = await adminDb.collection('listeningTasks').doc(taskId).get();
    if (!source.exists) return { ok: false, error: 'Exercise not found.' };
    const hydrated = fromListeningTableTaskDoc(source.id, source.data()!);
    const existing = await adminDb
      .collection('listeningTasks')
      .where('questionType', '==', 'Table Completion')
      .select('taskNumber')
      .get();
    const nextTaskNumber =
      existing.docs.reduce((max, doc) => Math.max(max, Number(doc.get('taskNumber')) || 0), 0) + 1;
    const copy: TableCompletionExercise = {
      ...hydrated,
      id: undefined,
      title: hydrated.title ? `${hydrated.title} (Copy)` : 'Untitled (Copy)',
      exerciseCode: `${hydrated.exerciseCode}-COPY`,
      status: 'draft',
    };
    const created = await adminDb.collection('listeningTasks').add(toListeningTableTaskPayload(copy, nextTaskNumber));
    revalidateTablePaths();
    const snap = await created.get();
    return { ok: true, exercise: fromListeningTableTaskDoc(snap.id, snap.data()!) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to duplicate exercise.' };
  }
}

export async function deleteTableCompletionExercise(taskId: string): Promise<TableActionResult<object>> {
  try {
    const admin = await getAdminContext();
    if (!admin) {
      return { ok: false, authError: true, error: 'Your administrator session has expired. Please sign in again.' };
    }
    await adminDb.collection('listeningTasks').doc(taskId).delete();
    revalidateTablePaths();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to delete exercise.' };
  }
}
