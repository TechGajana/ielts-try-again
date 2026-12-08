'use server';

import { revalidatePath } from 'next/cache';
import { getAdminContext } from '@/lib/admin-auth';
import { adminDb } from '@/lib/firebase-admin';
import {
  fromListeningNoteTaskDoc,
  toListeningNoteTaskPayload,
  validateNoteCompletion,
  type NoteCompletionExercise,
} from '@/lib/listening-note-completion';

export type NoteActionResult<T> =
  | ({ ok: true } & T)
  | { ok: false; error: string; authError?: boolean };

function revalidateNotePaths() {
  revalidatePath('/admin/content/listening');
  revalidatePath('/admin/content/listening/types/note-completion');
  revalidatePath('/practice/listening');
}

export async function saveNoteCompletionExercise(
  exercise: NoteCompletionExercise,
): Promise<NoteActionResult<{ id: string; exercise: NoteCompletionExercise }>> {
  try {
    const admin = await getAdminContext();
    if (!admin) {
      return { ok: false, authError: true, error: 'Your administrator session has expired. Please sign in again.' };
    }
    if (exercise.status === 'published') {
      const validation = validateNoteCompletion(exercise);
      if (!validation.validForPublish) {
        return { ok: false, error: validation.errors[0] ?? 'Fix validation errors before publishing.' };
      }
    }
    const normalized: NoteCompletionExercise = {
      ...exercise,
      title: exercise.title.trim() || 'Untitled Note Completion Draft',
      exerciseCode: exercise.exerciseCode.trim() || 'NC_DRAFT',
    };

    if (exercise.id) {
      const ref = adminDb.collection('listeningTasks').doc(exercise.id);
      const snap = await ref.get();
      if (!snap.exists) return { ok: false, error: 'Exercise not found.' };
      const existingNumber = Number(snap.get('taskNumber')) || 1;
      await ref.update(toListeningNoteTaskPayload(normalized, existingNumber));
      revalidateNotePaths();
      const updated = await ref.get();
      return { ok: true, id: updated.id, exercise: fromListeningNoteTaskDoc(updated.id, updated.data()!) };
    }

    const existing = await adminDb
      .collection('listeningTasks')
      .where('questionType', '==', 'Note Completion')
      .select('taskNumber')
      .get();
    const nextTaskNumber =
      existing.docs.reduce((max, doc) => Math.max(max, Number(doc.get('taskNumber')) || 0), 0) + 1;
    const created = await adminDb.collection('listeningTasks').add(toListeningNoteTaskPayload(normalized, nextTaskNumber));
    revalidateNotePaths();
    const snap = await created.get();
    return { ok: true, id: snap.id, exercise: fromListeningNoteTaskDoc(snap.id, snap.data()!) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to save exercise.' };
  }
}

export async function duplicateNoteCompletionExercise(
  taskId: string,
): Promise<NoteActionResult<{ exercise: NoteCompletionExercise }>> {
  try {
    const admin = await getAdminContext();
    if (!admin) {
      return { ok: false, authError: true, error: 'Your administrator session has expired. Please sign in again.' };
    }
    const source = await adminDb.collection('listeningTasks').doc(taskId).get();
    if (!source.exists) return { ok: false, error: 'Exercise not found.' };
    const hydrated = fromListeningNoteTaskDoc(source.id, source.data()!);
    const existing = await adminDb
      .collection('listeningTasks')
      .where('questionType', '==', 'Note Completion')
      .select('taskNumber')
      .get();
    const nextTaskNumber =
      existing.docs.reduce((max, doc) => Math.max(max, Number(doc.get('taskNumber')) || 0), 0) + 1;
    const copy: NoteCompletionExercise = {
      ...hydrated,
      id: undefined,
      title: hydrated.title ? `${hydrated.title} (Copy)` : 'Untitled (Copy)',
      exerciseCode: `${hydrated.exerciseCode}-COPY`,
      status: 'draft',
    };
    const created = await adminDb.collection('listeningTasks').add(toListeningNoteTaskPayload(copy, nextTaskNumber));
    revalidateNotePaths();
    const snap = await created.get();
    return { ok: true, exercise: fromListeningNoteTaskDoc(snap.id, snap.data()!) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to duplicate exercise.' };
  }
}

export async function deleteNoteCompletionExercise(taskId: string): Promise<NoteActionResult<object>> {
  try {
    const admin = await getAdminContext();
    if (!admin) {
      return { ok: false, authError: true, error: 'Your administrator session has expired. Please sign in again.' };
    }
    await adminDb.collection('listeningTasks').doc(taskId).delete();
    revalidateNotePaths();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to delete exercise.' };
  }
}
