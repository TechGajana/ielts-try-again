'use server';

import { revalidatePath } from 'next/cache';
import { getAdminContext } from '@/lib/admin-auth';
import { adminDb } from '@/lib/firebase-admin';
import {
  fromListeningFormTaskDoc,
  toListeningFormTaskPayload,
  validateFormCompletion,
  type FormCompletionExercise,
} from '@/lib/listening-form-completion';

export type FormActionResult<T> =
  | ({ ok: true } & T)
  | { ok: false; error: string; authError?: boolean };

function revalidateListeningPaths() {
  revalidatePath('/admin/content/listening');
  revalidatePath('/admin/content/listening/types/form-completion');
  revalidatePath('/practice/listening');
}

export async function saveFormCompletionExercise(
  exercise: FormCompletionExercise,
): Promise<FormActionResult<{ id: string; exercise: FormCompletionExercise }>> {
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
      const validation = validateFormCompletion(exercise);
      if (!validation.validForPublish) {
        return { ok: false, error: validation.errors[0] ?? 'Fix validation errors before publishing.' };
      }
    }

    const normalized: FormCompletionExercise = {
      ...exercise,
      title: exercise.title.trim() || 'Untitled Form Completion Draft',
      exerciseCode: exercise.exerciseCode.trim() || 'FC_DRAFT',
    };

    if (exercise.id) {
      const ref = adminDb.collection('listeningTasks').doc(exercise.id);
      const snap = await ref.get();
      if (!snap.exists) return { ok: false, error: 'Exercise not found.' };

      const existingNumber = Number(snap.get('taskNumber')) || 1;
      const payload = toListeningFormTaskPayload(normalized, existingNumber);
      await ref.update(payload);
      revalidateListeningPaths();

      const updated = await ref.get();
      return {
        ok: true,
        id: updated.id,
        exercise: fromListeningFormTaskDoc(updated.id, updated.data()!),
      };
    }

    const existing = await adminDb
      .collection('listeningTasks')
      .where('questionType', '==', 'Form Completion')
      .select('taskNumber')
      .get();
    const nextTaskNumber =
      existing.docs.reduce((max, doc) => Math.max(max, Number(doc.get('taskNumber')) || 0), 0) + 1;

    const payload = toListeningFormTaskPayload(normalized, nextTaskNumber);
    const created = await adminDb.collection('listeningTasks').add(payload);
    revalidateListeningPaths();

    const snap = await created.get();
    return {
      ok: true,
      id: snap.id,
      exercise: fromListeningFormTaskDoc(snap.id, snap.data()!),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to save exercise.',
    };
  }
}

export async function duplicateFormCompletionExercise(
  taskId: string,
): Promise<FormActionResult<{ exercise: FormCompletionExercise }>> {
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

    const hydrated = fromListeningFormTaskDoc(source.id, source.data()!);
    const existing = await adminDb
      .collection('listeningTasks')
      .where('questionType', '==', 'Form Completion')
      .select('taskNumber')
      .get();
    const nextTaskNumber =
      existing.docs.reduce((max, doc) => Math.max(max, Number(doc.get('taskNumber')) || 0), 0) + 1;

    const copy: FormCompletionExercise = {
      ...hydrated,
      id: undefined,
      title: hydrated.title ? `${hydrated.title} (Copy)` : 'Untitled (Copy)',
      exerciseCode: `${hydrated.exerciseCode}-COPY`,
      status: 'draft',
    };

    const payload = toListeningFormTaskPayload(copy, nextTaskNumber);
    const created = await adminDb.collection('listeningTasks').add(payload);
    revalidateListeningPaths();

    const snap = await created.get();
    return {
      ok: true,
      exercise: fromListeningFormTaskDoc(snap.id, snap.data()!),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to duplicate exercise.',
    };
  }
}

export async function deleteFormCompletionExercise(taskId: string): Promise<FormActionResult<object>> {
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
    revalidateListeningPaths();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to delete exercise.',
    };
  }
}
