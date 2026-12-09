'use server';

import { cookies } from 'next/headers';
import { adminAuth } from '@/lib/firebase-admin';
import {
  retryAttemptEvaluation,
  saveDraftText,
  startAttempt,
  submitAttemptText,
} from '@/lib/writing';

async function getStudentId() {
  const sessionCookie = (await cookies()).get('session')?.value;
  if (!sessionCookie) throw new Error('You must be signed in to practice Writing.');
  const decoded = await adminAuth.verifySessionCookie(sessionCookie, true);
  return decoded.uid;
}

export async function startWritingAttempt(promptId: string) {
  try {
    const data = await startAttempt(await getStudentId(), promptId);
    return { ok: true as const, data };
  } catch (err) {
    return { ok: false as const, error: err instanceof Error ? err.message : 'Could not start the attempt.' };
  }
}

export async function saveDraft(attemptId: string, text: string) {
  try {
    await saveDraftText(await getStudentId(), attemptId, text);
    return { ok: true as const };
  } catch (err) {
    return { ok: false as const, error: err instanceof Error ? err.message : 'Could not save draft.' };
  }
}

export async function submitWritingAttempt(attemptId: string, text: string) {
  try {
    const data = await submitAttemptText(await getStudentId(), attemptId, text);
    return { ok: true as const, data };
  } catch (err) {
    return { ok: false as const, error: err instanceof Error ? err.message : 'Could not submit. Try again.' };
  }
}

export async function retryEvaluation(attemptId: string) {
  try {
    const data = await retryAttemptEvaluation(await getStudentId(), attemptId);
    return { ok: true as const, data };
  } catch (err) {
    return { ok: false as const, error: err instanceof Error ? err.message : 'Could not evaluate. Try again in a moment.' };
  }
}
