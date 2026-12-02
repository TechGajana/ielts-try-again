import { cookies } from 'next/headers';
import { adminAuth } from '@/lib/firebase-admin';
import { MAX_SPEAKING_RECORDING_BYTES } from '@/lib/speaking-config';
import { uploadMockSpeakingRecording } from '@/lib/mock';

export const runtime = 'nodejs';

const allowedContentTypes = new Set(['audio/webm', 'audio/mp4']);

function isRequestFromSameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;

  let originUrl: URL;
  try {
    originUrl = new URL(origin);
  } catch {
    return false;
  }

  const host = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() || request.headers.get('host');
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
  { params }: { params: Promise<{ mockId: string }> },
) {
  if (!isRequestFromSameOrigin(request)) return Response.json({ error: 'Invalid request origin.' }, { status: 403 });

  const sessionCookie = (await cookies()).get('session')?.value;
  if (!sessionCookie) return Response.json({ error: 'Authentication required.' }, { status: 401 });

  let studentId: string;
  try {
    studentId = (await adminAuth.verifySessionCookie(sessionCookie, true)).uid;
  } catch {
    return Response.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const contentType = request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (!contentType || !allowedContentTypes.has(contentType)) {
    return Response.json({ error: 'Unsupported recording format.' }, { status: 415 });
  }
  const contentLength = request.headers.get('content-length');
  if (contentLength && Number(contentLength) > MAX_SPEAKING_RECORDING_BYTES) {
    return Response.json({ error: 'Recording is too large.' }, { status: 413 });
  }

  const { mockId } = await params;
  if (!mockId || mockId.includes('/')) return Response.json({ error: 'Invalid mock test ID.' }, { status: 400 });

  let recording: Buffer | null;
  try {
    recording = await readRecording(request);
  } catch (error) {
    console.error('Could not read mock Speaking recording:', error);
    return Response.json({ error: 'Could not read recording.' }, { status: 500 });
  }
  if (!recording) return Response.json({ error: 'Recording is too large.' }, { status: 413 });
  if (!recording.length) return Response.json({ error: 'Recording is empty.' }, { status: 400 });

  try {
    await uploadMockSpeakingRecording(studentId, mockId, contentType, recording);
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'Mock attempt not found.') return Response.json({ error: message }, { status: 404 });
    if (message === 'The Speaking section is no longer active.') return Response.json({ error: message }, { status: 409 });
    if (message === 'Unsupported recording format.') return Response.json({ error: message }, { status: 415 });
    if (message === 'Recording is too large.') return Response.json({ error: message }, { status: 413 });
    if (message === 'Recording is empty.') return Response.json({ error: message }, { status: 400 });
    console.error('Mock Speaking recording upload failed:', error);
    return Response.json({ error: 'Could not upload recording.' }, { status: 500 });
  }

  return Response.json({ uploaded: true });
}
