'use server';

import { cookies } from 'next/headers';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { startAttemptShared } from '@/lib/attempts';

async function getStudentId() {
  const session = (await cookies()).get('session')?.value;
  if (!session) throw new Error('Your session has expired. Please sign in again.');
  const decoded = await adminAuth.verifySessionCookie(session, true);
  return decoded.uid;
}

export async function startAttempt(taskId: string): Promise<
  | { ok: true; attemptId: string; startTime: string; attemptNumber: number }
  | { ok: false; error: string }
> {
  try {
    const studentId = await getStudentId();
    const taskDoc = await adminDb.collection('readingTasks').doc(taskId).get();
    if (!taskDoc.exists || taskDoc.get('status') === 'Draft') {
      return { ok: false, error: 'This reading task is not available.' };
    }

    const started = await startAttemptShared({
      studentId,
      module: 'reading',
      taskId,
      questionType: taskDoc.get('questionType') as string,
      timerSeconds: (Number(taskDoc.get('timerMinutes')) || 10) * 60,
      maxAttempts: 3,
    });
    return { ok: true, ...started };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not start this Reading task.',
    };
  }
}

function normalizeAnswer(value: string) {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

export async function submitAttempt(
  attemptId: string,
  taskId: string,
  answers: Record<string, string>,
): Promise<
  | {
      ok: true;
      score: number;
      total: number;
      correctAnswers: Record<string, string>;
      acceptedAnswers: Record<string, string[]>;
      explanations: Record<string, string>;
    }
  | { ok: false; error: string }
> {
  try {
    const studentId = await getStudentId();
    const [taskDoc, attemptRef] = await Promise.all([
      adminDb.collection('readingTasks').doc(taskId).get(),
      adminDb.collection('attempts').doc(attemptId).get(),
    ]);
    if (!taskDoc.exists) return { ok: false, error: 'Reading task not found.' };
    if (!attemptRef.exists) return { ok: false, error: 'Attempt not found.' };

    const attempt = attemptRef.data()!;
    if (attempt.studentId !== studentId || attempt.taskId !== taskId || attempt.module !== 'reading') {
      return { ok: false, error: 'This attempt does not belong to your account.' };
    }
    if (attempt.status !== 'in_progress') {
      return { ok: false, error: 'This attempt has already been submitted.' };
    }

    const task = taskDoc.data()!;
    const correctAnswers = (task.correctAnswers ?? {}) as Record<string, string>;
    const questions = (task.questions ?? []) as { id: string; alternativeAnswers?: string[]; explanation?: string }[];
    const acceptedAnswers: Record<string, string[]> = {};
    const explanations: Record<string, string> = {};

    for (const question of questions) {
      const correct = correctAnswers[question.id];
      acceptedAnswers[question.id] = [correct, ...(question.alternativeAnswers ?? [])].filter(Boolean);
      if (question.explanation) explanations[question.id] = question.explanation;
    }

    let score = 0;
    for (const [questionId, correct] of Object.entries(correctAnswers)) {
      const accepted = acceptedAnswers[questionId] ?? [correct];
      if (accepted.some((answer) => normalizeAnswer(answer) === normalizeAnswer(answers[questionId] ?? ''))) {
        score += 1;
      }
    }

    await adminDb.collection('attempts').doc(attemptId).update({
      status: 'completed',
      submissionTime: new Date().toISOString(),
      studentAnswers: answers,
      correctAnswers,
      acceptedAnswers,
      explanations,
      total: Object.keys(correctAnswers).length,
      score,
    });

    return {
      ok: true,
      score,
      total: Object.keys(correctAnswers).length,
      correctAnswers,
      acceptedAnswers,
      explanations,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not submit your Reading answers.',
    };
  }
}
