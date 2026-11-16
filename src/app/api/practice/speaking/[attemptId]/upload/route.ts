import { cookies } from 'next/headers';
import { adminAuth } from '@/lib/firebase-admin';
import { MAX_SPEAKING_RECORDING_BYTES } from '@/lib/speaking-config';
import { uploadSpeakingRecording } from '@/lib/speaking';

export const runtime = 'nodejs';

const allowedContentTypes = new Set(['audio/webm', 'audio/mp4']);

function errorResponse(error: string, status: number) {
  return Response.json({ error }, { status });
}

function isRequestFromSameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;

  let originUrl: URL;
  try {
    originUrl = new URL(origin);
  } catch {
    return false;
  }

  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwardedHost || request.headers.get('host');
  const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  const requestUrl = new URL(request.url);
  const fetchSite = request.headers.get('sec-fetch-site');
  if (forwardedProto) {
    if (
      (forwardedProto !== 'http' && forwardedProto !== 'https') ||
      originUrl.protocol !== `${forwardedProto}:`
    ) {
      return false;
    }
  } else if (fetchSite ? fetchSite !== 'same-origin' : originUrl.protocol !== requestUrl.protocol) {
    return false;
  }
  if (!host) return false;

  try {
    return originUrl.origin === new URL(`${originUrl.protocol}//${host}`).origin;
  } catch {
    return false;
  }
}

async function readRecording(request: Request): Promise<Buffer | null> {
  const reader = request.body?.getReader();
  if (!reader) return Buffer.alloc(0);

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    totalBytes += value.byteLength;
    if (totalBytes > MAX_SPEAKING_RECORDING_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }

  return Buffer.concat(chunks, totalBytes);
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ attemptId: string }> },
) {
  if (!isRequestFromSameOrigin(request)) {
    return errorResponse('Invalid request origin.', 403);
  }

  const sessionCookie = (await cookies()).get('session')?.value;
  if (!sessionCookie) return errorResponse('Authentication required.', 401);

  let studentId: string;
  try {
    studentId = (await adminAuth.verifySessionCookie(sessionCookie, true)).uid;
  } catch {
    return errorResponse('Authentication required.', 401);
  }

  const contentType = request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (!contentType || !allowedContentTypes.has(contentType)) {
    return errorResponse('Unsupported recording format.', 415);
  }

  const contentLength = request.headers.get('content-length');
  if (contentLength && Number(contentLength) > MAX_SPEAKING_RECORDING_BYTES) {
    return errorResponse('Recording is too large.', 413);
  }

  const { attemptId } = await params;
  if (!attemptId || attemptId.includes('/')) return errorResponse('Invalid attempt ID.', 400);

  let recording: Buffer | null;
  try {
    recording = await readRecording(request);
  } catch (error) {
    console.error('Could not read speaking recording request:', error);
    return errorResponse('Could not read recording.', 500);
  }
  if (recording === null) return errorResponse('Recording is too large.', 413);
  if (!recording.length) return errorResponse('Recording is empty.', 400);

  try {
    await uploadSpeakingRecording(studentId, attemptId, contentType, recording);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === 'Attempt not found.') return errorResponse(error.message, 404);
      if (error.message === 'This attempt has already been submitted.') return errorResponse(error.message, 409);
      if (error.message === 'Unsupported recording format.') return errorResponse(error.message, 415);
      if (error.message === 'Recording is too large.') return errorResponse(error.message, 413);
      if (error.message === 'Recording is empty.') return errorResponse(error.message, 400);
    }
    console.error('Speaking recording upload failed:', error);
    return errorResponse('Could not upload recording.', 500);
  }

  return Response.json({ uploaded: true });
}
