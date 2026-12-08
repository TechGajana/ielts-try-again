'use server';

import { revalidatePath } from 'next/cache';
import { getAdminContext } from '@/lib/admin-auth';
import { adminDb } from '@/lib/firebase-admin';
import {
  fromListeningMapTaskDoc,
  toListeningMapTaskPayload,
  validateListeningMap,
  type ListeningMapExercise,
} from '@/lib/listening-map';

export type MapActionResult<T> =
  | ({ ok: true } & T)
  | { ok: false; error: string; authError?: boolean };

function revalidateMapPaths() {
  revalidatePath('/admin/content/listening');
  revalidatePath('/admin/content/listening/types/plan-map-diagram-labelling');
  revalidatePath('/practice/listening');
}

export async function saveListeningMapExercise(
  exercise: ListeningMapExercise,
): Promise<MapActionResult<{ id: string; exercise: ListeningMapExercise }>> {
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
      const validation = validateListeningMap(exercise);
      if (!validation.validForPublish) {
        return { ok: false, error: validation.errors[0] ?? 'Fix validation errors before publishing.' };
      }
    }

    const normalized: ListeningMapExercise = {
      ...exercise,
      title: exercise.title.trim() || 'Untitled Map Labelling Draft',
      exerciseCode: exercise.exerciseCode.trim() || 'MP_DRAFT',
    };

    if (exercise.id) {
      const ref = adminDb.collection('listeningTasks').doc(exercise.id);
      const snap = await ref.get();
      if (!snap.exists) return { ok: false, error: 'Exercise not found.' };

      const existingNumber = Number(snap.get('taskNumber')) || 1;
      const payload = toListeningMapTaskPayload(normalized, existingNumber);
      await ref.update(payload);
      revalidateMapPaths();

      const updated = await ref.get();
      return {
        ok: true,
        id: updated.id,
        exercise: fromListeningMapTaskDoc(updated.id, updated.data()!),
      };
    }

    const existing = await adminDb
      .collection('listeningTasks')
      .where('questionType', '==', 'Plan/Map/Diagram Labelling')
      .select('taskNumber')
      .get();
    const nextTaskNumber =
      existing.docs.reduce((max, doc) => Math.max(max, Number(doc.get('taskNumber')) || 0), 0) + 1;

    const payload = toListeningMapTaskPayload(normalized, nextTaskNumber);
    const created = await adminDb.collection('listeningTasks').add(payload);
    revalidateMapPaths();

    const snap = await created.get();
    return {
      ok: true,
      id: snap.id,
      exercise: fromListeningMapTaskDoc(snap.id, snap.data()!),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to save exercise.',
    };
  }
}

export async function duplicateListeningMapExercise(
  taskId: string,
): Promise<MapActionResult<{ exercise: ListeningMapExercise }>> {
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

    const hydrated = fromListeningMapTaskDoc(source.id, source.data()!);
    const existing = await adminDb
      .collection('listeningTasks')
      .where('questionType', '==', 'Plan/Map/Diagram Labelling')
      .select('taskNumber')
      .get();
    const nextTaskNumber =
      existing.docs.reduce((max, doc) => Math.max(max, Number(doc.get('taskNumber')) || 0), 0) + 1;

    const copy: ListeningMapExercise = {
      ...hydrated,
      id: undefined,
      title: hydrated.title ? `${hydrated.title} (Copy)` : 'Untitled (Copy)',
      exerciseCode: `${hydrated.exerciseCode}-COPY`,
      status: 'draft',
    };

    const payload = toListeningMapTaskPayload(copy, nextTaskNumber);
    const created = await adminDb.collection('listeningTasks').add(payload);
    revalidateMapPaths();

    const snap = await created.get();
    return {
      ok: true,
      exercise: fromListeningMapTaskDoc(snap.id, snap.data()!),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to duplicate exercise.',
    };
  }
}

export async function deleteListeningMapExercise(taskId: string): Promise<MapActionResult<object>> {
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
    revalidateMapPaths();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to delete exercise.',
    };
  }
}
