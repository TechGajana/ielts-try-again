'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import {
  fromUnifiedReadingTaskDoc,
  QUESTION_TYPE_META,
  toUnifiedReadingTaskPayload,
  validateUnifiedExercise,
  type UnifiedReadingExercise,
} from '@/lib/reading-workspace';

async function requireAdmin() {
  const session = (await cookies()).get('session')?.value;
  if (!session) throw new Error('You must be signed in as an administrator.');
  const decoded = await adminAuth.verifySessionCookie(session, true);
  if (decoded.role !== 'admin') throw new Error('Administrator access is required.');
}

function revalidateAllReadingPaths() {
  revalidatePath('/admin/content/reading');
  revalidatePath('/practice/reading');
}

export async function saveUnifiedReadingExercise(
  exercise: UnifiedReadingExercise,
): Promise<{ id: string; exercise: UnifiedReadingExercise }> {
  await requireAdmin();

  if (exercise.status === 'published') {
    const validation = validateUnifiedExercise(exercise);
    if (!validation.validForPublish) {
      throw new Error(validation.errors[0]?.message ?? 'Please fix validation errors before publishing.');
    }
  } else if (!exercise.title.trim()) {
    // Allow draft save with fallback title
    exercise = { ...exercise, title: 'Untitled Reading Draft' };
  }

  const normalized: UnifiedReadingExercise = {
    ...exercise,
    title: exercise.title.trim() || 'Untitled Reading Draft',
    exerciseCode: exercise.exerciseCode.trim() || 'Draft',
  };

  if (exercise.id) {
    const ref = adminDb.collection('readingTasks').doc(exercise.id);
    const snap = await ref.get();
    if (!snap.exists) throw new Error('Exercise not found.');

    const existingNumber = Number(snap.get('taskNumber')) || 1;
    const payload = toUnifiedReadingTaskPayload(normalized, existingNumber);
    await ref.update(payload);
    revalidateAllReadingPaths();

    const updated = await ref.get();
    return {
      id: updated.id,
      exercise: fromUnifiedReadingTaskDoc(updated.id, updated.data()!) ?? { ...normalized, id: updated.id },
    };
  }

  const firestoreType = QUESTION_TYPE_META[normalized.questionType].firestoreType;
  const existing = await adminDb
    .collection('readingTasks')
    .where('questionType', '==', firestoreType)
    .select('taskNumber')
    .get();

  const nextTaskNumber =
    existing.docs.reduce((max, doc) => Math.max(max, Number(doc.get('taskNumber')) || 0), 0) + 1;

  const payload = toUnifiedReadingTaskPayload(normalized, nextTaskNumber);
  const created = await adminDb.collection('readingTasks').add(payload);
  revalidateAllReadingPaths();

  const createdSnap = await created.get();
  return {
    id: createdSnap.id,
    exercise: fromUnifiedReadingTaskDoc(createdSnap.id, createdSnap.data()!) ?? { ...normalized, id: createdSnap.id },
  };
}

export async function duplicateUnifiedReadingExercise(taskId: string): Promise<UnifiedReadingExercise> {
  await requireAdmin();

  const source = await adminDb.collection('readingTasks').doc(taskId).get();
  if (!source.exists) throw new Error('Exercise not found.');

  const hydrated = fromUnifiedReadingTaskDoc(source.id, source.data()!);
  if (!hydrated) throw new Error('This task format cannot be duplicated from the unified workspace.');

  const firestoreType = QUESTION_TYPE_META[hydrated.questionType].firestoreType;
  const existing = await adminDb
    .collection('readingTasks')
    .where('questionType', '==', firestoreType)
    .select('taskNumber')
    .get();

  const nextTaskNumber =
    existing.docs.reduce((max, doc) => Math.max(max, Number(doc.get('taskNumber')) || 0), 0) + 1;

  const copy: UnifiedReadingExercise = {
    ...hydrated,
    id: undefined,
    title: hydrated.title ? `${hydrated.title} (Copy)` : 'Untitled (Copy)',
    exerciseCode: hydrated.exerciseCode ? `${hydrated.exerciseCode}-COPY` : `Exercise ${nextTaskNumber}`,
    status: 'draft',
  };

  const payload = toUnifiedReadingTaskPayload(copy, nextTaskNumber);
  const created = await adminDb.collection('readingTasks').add(payload);
  revalidateAllReadingPaths();

  const snap = await created.get();
  return fromUnifiedReadingTaskDoc(snap.id, snap.data()!) ?? { ...copy, id: snap.id };
}

export async function deleteUnifiedReadingExercise(taskId: string): Promise<void> {
  await requireAdmin();
  await adminDb.collection('readingTasks').doc(taskId).delete();
  revalidateAllReadingPaths();
}
