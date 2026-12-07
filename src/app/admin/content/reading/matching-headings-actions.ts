'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import {
  fromReadingTaskDoc,
  toReadingTaskPayload,
  validateMatchingHeadings,
  type MatchingHeadingsExercise,
} from '@/lib/matching-headings';

async function requireAdmin() {
  const session = (await cookies()).get('session')?.value;
  if (!session) throw new Error('You must be signed in as an administrator.');
  const decoded = await adminAuth.verifySessionCookie(session, true);
  if (decoded.role !== 'admin') throw new Error('Administrator access is required.');
}

function revalidateReadingPaths() {
  revalidatePath('/admin/content/reading');
  revalidatePath('/admin/content/reading/types/matching-headings');
  revalidatePath('/practice/reading');
}

export async function saveMatchingHeadingsExercise(
  exercise: MatchingHeadingsExercise,
): Promise<{ id: string; exercise: MatchingHeadingsExercise }> {
  await requireAdmin();

  if (exercise.status === 'published') {
    const validation = validateMatchingHeadings(exercise);
    if (!validation.validForPublish) {
      throw new Error(validation.errors[0]?.message ?? 'Please resolve all validation errors before publishing.');
    }
  } else {
    if (!exercise.title.trim() && exercise.paragraphs.every((p) => !p.content.trim())) {
      throw new Error('Add a passage title or at least one paragraph before saving a draft.');
    }
  }

  const normalized: MatchingHeadingsExercise = {
    ...exercise,
    title: exercise.title.trim() || 'Untitled Matching Headings Draft',
    exerciseCode: exercise.exerciseCode.trim() || 'Draft',
  };

  if (exercise.id) {
    const ref = adminDb.collection('readingTasks').doc(exercise.id);
    const snap = await ref.get();
    if (!snap.exists) throw new Error('Exercise not found.');

    const existingNumber = Number(snap.get('taskNumber')) || 1;
    const payload = toReadingTaskPayload(normalized, existingNumber);
    await ref.update(payload);
    revalidateReadingPaths();

    const updatedSnap = await ref.get();
    return {
      id: updatedSnap.id,
      exercise: fromReadingTaskDoc(updatedSnap.id, updatedSnap.data()!),
    };
  }

  const existing = await adminDb
    .collection('readingTasks')
    .where('questionType', '==', 'Matching Headings')
    .select('taskNumber')
    .get();

  const nextTaskNumber =
    existing.docs.reduce((max, doc) => Math.max(max, Number(doc.get('taskNumber')) || 0), 0) + 1;

  const payload = toReadingTaskPayload(normalized, nextTaskNumber);
  const created = await adminDb.collection('readingTasks').add(payload);
  revalidateReadingPaths();

  const createdSnap = await created.get();
  return {
    id: createdSnap.id,
    exercise: fromReadingTaskDoc(createdSnap.id, createdSnap.data()!),
  };
}

export async function duplicateMatchingHeadingsExercise(
  taskId: string,
): Promise<MatchingHeadingsExercise> {
  await requireAdmin();

  const source = await adminDb.collection('readingTasks').doc(taskId).get();
  if (!source.exists) throw new Error('Exercise not found.');

  const data = source.data()!;
  const existing = await adminDb
    .collection('readingTasks')
    .where('questionType', '==', 'Matching Headings')
    .select('taskNumber')
    .get();

  const nextTaskNumber =
    existing.docs.reduce((max, doc) => Math.max(max, Number(doc.get('taskNumber')) || 0), 0) + 1;

  const hydrated = fromReadingTaskDoc(source.id, data);
  const duplicated: MatchingHeadingsExercise = {
    ...hydrated,
    id: undefined,
    title: hydrated.title ? `${hydrated.title} (Copy)` : 'Untitled (Copy)',
    exerciseCode: hydrated.exerciseCode ? `${hydrated.exerciseCode}-COPY` : `Exercise ${nextTaskNumber}`,
    status: 'draft',
  };

  const payload = toReadingTaskPayload(duplicated, nextTaskNumber);
  const created = await adminDb.collection('readingTasks').add(payload);
  revalidateReadingPaths();

  const createdSnap = await created.get();
  return fromReadingTaskDoc(createdSnap.id, createdSnap.data()!);
}

export async function deleteMatchingHeadingsExercise(taskId: string): Promise<void> {
  await requireAdmin();
  await adminDb.collection('readingTasks').doc(taskId).delete();
  revalidateReadingPaths();
}
