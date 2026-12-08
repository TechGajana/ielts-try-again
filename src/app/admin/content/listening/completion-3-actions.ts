'use server';

import { revalidatePath } from 'next/cache';
import { getAdminContext } from '@/lib/admin-auth';
import { adminDb } from '@/lib/firebase-admin';
import {
  fromListeningCompletion3Doc,
  toListeningCompletion3Payload,
  validateCompletion3,
  type Completion3Exercise,
  type Completion3Type,
} from '@/lib/listening-completion-3';

export type Completion3ActionResult<T> =
  | ({ ok: true } & T)
  | { ok: false; error: string; authError?: boolean };

function revalidatePaths(type: Completion3Type) {
  const slug =
    type === 'Flow-Chart Completion'
      ? 'flow-chart-completion'
      : type === 'Summary Completion'
        ? 'summary-completion'
        : type === 'Short Answer Questions'
          ? 'short-answer-questions'
          : 'sentence-completion';
  revalidatePath('/admin/content/listening');
  revalidatePath(`/admin/content/listening/types/${slug}`);
  revalidatePath('/practice/listening');
}

export async function saveCompletion3Exercise(
  exercise: Completion3Exercise,
): Promise<Completion3ActionResult<{ id: string; exercise: Completion3Exercise }>> {
  try {
    const admin = await getAdminContext();
    if (!admin) {
      return { ok: false, authError: true, error: 'Your administrator session has expired. Please sign in again.' };
    }
    if (exercise.status === 'published') {
      const validation = validateCompletion3(exercise);
      if (!validation.validForPublish) {
        return { ok: false, error: validation.errors[0] ?? 'Fix validation errors before publishing.' };
      }
    }
    const normalized: Completion3Exercise = {
      ...exercise,
      title: exercise.title.trim() || `Untitled ${exercise.questionType} Draft`,
      exerciseCode: exercise.exerciseCode.trim() || 'DRAFT',
    };

    if (exercise.id) {
      const ref = adminDb.collection('listeningTasks').doc(exercise.id);
      const snap = await ref.get();
      if (!snap.exists) return { ok: false, error: 'Exercise not found.' };
      const existingNumber = Number(snap.get('taskNumber')) || 1;
      await ref.update(toListeningCompletion3Payload(normalized, existingNumber));
      revalidatePaths(normalized.questionType);
      const updated = await ref.get();
      return {
        ok: true,
        id: updated.id,
        exercise: fromListeningCompletion3Doc(updated.id, updated.data()!, normalized.questionType),
      };
    }

    const existing = await adminDb
      .collection('listeningTasks')
      .where('questionType', '==', normalized.questionType)
      .select('taskNumber')
      .get();
    const nextTaskNumber =
      existing.docs.reduce((max, doc) => Math.max(max, Number(doc.get('taskNumber')) || 0), 0) + 1;
    const created = await adminDb
      .collection('listeningTasks')
      .add(toListeningCompletion3Payload(normalized, nextTaskNumber));
    revalidatePaths(normalized.questionType);
    const snap = await created.get();
    return {
      ok: true,
      id: snap.id,
      exercise: fromListeningCompletion3Doc(snap.id, snap.data()!, normalized.questionType),
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to save exercise.' };
  }
}

export async function duplicateCompletion3Exercise(
  taskId: string,
  fallbackType: Completion3Type,
): Promise<Completion3ActionResult<{ exercise: Completion3Exercise }>> {
  try {
    const admin = await getAdminContext();
    if (!admin) {
      return { ok: false, authError: true, error: 'Your administrator session has expired. Please sign in again.' };
    }
    const source = await adminDb.collection('listeningTasks').doc(taskId).get();
    if (!source.exists) return { ok: false, error: 'Exercise not found.' };
    const hydrated = fromListeningCompletion3Doc(source.id, source.data()!, fallbackType);
    const existing = await adminDb
      .collection('listeningTasks')
      .where('questionType', '==', hydrated.questionType)
      .select('taskNumber')
      .get();
    const nextTaskNumber =
      existing.docs.reduce((max, doc) => Math.max(max, Number(doc.get('taskNumber')) || 0), 0) + 1;
    const copy: Completion3Exercise = {
      ...hydrated,
      id: undefined,
      title: hydrated.title ? `${hydrated.title} (Copy)` : 'Untitled (Copy)',
      exerciseCode: `${hydrated.exerciseCode}-COPY`,
      status: 'draft',
    };
    const created = await adminDb
      .collection('listeningTasks')
      .add(toListeningCompletion3Payload(copy, nextTaskNumber));
    revalidatePaths(hydrated.questionType);
    const snap = await created.get();
    return {
      ok: true,
      exercise: fromListeningCompletion3Doc(snap.id, snap.data()!, hydrated.questionType),
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to duplicate exercise.' };
  }
}

export async function deleteCompletion3Exercise(
  taskId: string,
  questionType: Completion3Type,
): Promise<Completion3ActionResult<object>> {
  try {
    const admin = await getAdminContext();
    if (!admin) {
      return { ok: false, authError: true, error: 'Your administrator session has expired. Please sign in again.' };
    }
    await adminDb.collection('listeningTasks').doc(taskId).delete();
    revalidatePaths(questionType);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to delete exercise.' };
  }
}
