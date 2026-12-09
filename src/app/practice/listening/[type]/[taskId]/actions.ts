'use server';

import { adminDb, adminAuth } from '@/lib/firebase-admin';
import { cookies } from 'next/headers';
import { getPlaybackUrl } from '@/lib/r2-presign';
import { startAttemptShared, submitAutoScoredAttempt } from '@/lib/attempts';

async function getStudentId() {
  const sessionCookie = (await cookies()).get('session')?.value;
  if (!sessionCookie) throw new Error('You must be signed in to take a Listening practice set.');
  const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
  return decoded.uid;
}

function safeHttpUrl(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? value : '';
  } catch {
    return '';
  }
}

export async function startAttempt(taskId: string, questionType: string): Promise<
  | { ok: true; attemptId: string; startTime: string; attemptNumber: number; audioUrl: string }
  | { ok: false; error: string }
> {
  try {
    const studentId = await getStudentId();
    const taskDoc = await adminDb.collection('listeningTasks').doc(taskId).get();
    if (!taskDoc.exists) return { ok: false, error: 'Listening practice set not found.' };
    const data = taskDoc.data()!;
    if (data.status === 'Draft') return { ok: false, error: 'This Listening practice set is not published.' };
    if (data.questionType !== questionType) {
      return { ok: false, error: 'This Listening practice set does not match the selected question type.' };
    }
    const timerMinutes = Number(data.timerMinutes) || 8;

    const audioUrl = data.audioKey
      ? await getPlaybackUrl(data.audioKey as string)
      : safeHttpUrl(data.audioUrl);
    if (!audioUrl) {
      return { ok: false, error: 'This Listening practice set has no playable audio.' };
    }

    const { attemptId, startTime, attemptNumber } = await startAttemptShared({
      studentId,
      module: 'listening',
      taskId,
      questionType,
      timerSeconds: timerMinutes * 60,
      maxAttempts: 3,
    });

    return { ok: true, attemptId, startTime, attemptNumber, audioUrl };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not start this Listening task.',
    };
  }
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
      alternativeAnswers: Record<string, string[]>;
      explanations: Record<string, string>;
    }
  | { ok: false; error: string }
> {
  try {
    const studentId = await getStudentId();
    const taskDoc = await adminDb.collection('listeningTasks').doc(taskId).get();
    if (!taskDoc.exists || taskDoc.get('status') === 'Draft') {
      return { ok: false, error: 'Listening practice set not found.' };
    }
    const attemptDoc = await adminDb.collection('attempts').doc(attemptId).get();
    if (
      !attemptDoc.exists ||
      attemptDoc.get('studentId') !== studentId ||
      attemptDoc.get('taskId') !== taskId ||
      attemptDoc.get('module') !== 'listening' ||
      attemptDoc.get('status') === 'completed'
    ) {
      return { ok: false, error: 'This Listening attempt could not be found.' };
    }
    const data = taskDoc.data()!;
    const correctAnswers = data.correctAnswers as Record<string, string>;
    if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
      return { ok: false, error: 'Answers must be provided as a question map.' };
    }
    if (
      Object.entries(answers).some(
        ([id, answer]) =>
          !Object.hasOwn(correctAnswers, id) || typeof answer !== 'string' || answer.length > 2000,
      )
    ) {
      return { ok: false, error: 'One or more submitted answers are invalid.' };
    }
    const questions = (Array.isArray(data.questions) ? data.questions : []) as {
      id: string;
      answerMode?: 'single' | 'multiple';
      alternativeAnswers?: string[];
      explanation?: string;
      wordLimit?: number;
    }[];
    const alternatives = Object.fromEntries(
      questions
        .filter(
          (question): question is typeof question & { alternativeAnswers: string[] } =>
            Array.isArray(question.alternativeAnswers),
        )
        .map((question) => [question.id, question.alternativeAnswers ?? []]),
    );
    const explanations = Object.fromEntries(
      questions
        .filter(
          (question): question is typeof question & { explanation: string } =>
            typeof question.explanation === 'string' && Boolean(question.explanation),
        )
        .map((question) => [question.id, question.explanation]),
    );
    const multipleAnswerIds = questions
      .filter((question) => question.answerMode === 'multiple')
      .map((question) => question.id);
    const wordLimits = Object.fromEntries(
      questions
        .filter(
          (question): question is typeof question & { wordLimit: number } =>
            Number.isInteger(question.wordLimit) && Number(question.wordLimit) > 0,
        )
        .map((question) => [question.id, question.wordLimit]),
    );
    const result = await submitAutoScoredAttempt(
      attemptId,
      correctAnswers,
      answers,
      alternatives,
      multipleAnswerIds,
      wordLimits,
      explanations,
    );
    return { ok: true, ...result, explanations };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not submit your Listening answers.',
    };
  }
}
