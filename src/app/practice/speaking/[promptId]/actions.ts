'use server';

import { cookies } from 'next/headers';
import { adminAuth } from '@/lib/firebase-admin';
import { retryAttemptEvaluation, startAttempt, submitAttempt } from '@/lib/speaking';

async function getStudentId() {
  const sessionCookie = (await cookies()).get('session')?.value;
  if (!sessionCookie) throw new Error('Authentication required.');
  const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
  return decoded.uid;
}

export async function startSpeakingAttempt(promptId: string) {
  try {
    const data = await startAttempt(await getStudentId(), promptId);
    return { ok: true as const, data };
  } catch (err) {
    return { ok: false as const, error: err instanceof Error ? err.message : 'Could not start the attempt.' };
  }
}

export async function submitSpeakingAttempt(attemptId: string, durationSeconds: number) {
  try {
    const data = await submitAttempt(await getStudentId(), attemptId, durationSeconds);
    return { ok: true as const, data };
  } catch (err) {
    return { ok: false as const, error: err instanceof Error ? err.message : 'Could not submit your recording.' };
  }
}

export async function retrySpeakingEvaluation(attemptId: string) {
  try {
    const data = await retryAttemptEvaluation(await getStudentId(), attemptId);
    return { ok: true as const, data };
  } catch (err) {
    return { ok: false as const, error: err instanceof Error ? err.message : 'Could not evaluate. Try again in a moment.' };
  }
}
