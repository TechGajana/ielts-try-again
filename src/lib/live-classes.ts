import type { DocumentSnapshot } from 'firebase-admin/firestore';
import { adminDb } from './firebase-admin';
import { requirePrimaryAdmin } from './admin-auth';
import { fetchDocsByIds } from './student-access';

import { LIVE_PLATFORMS } from './live-platforms';

export type LiveClass = {
  id: string;
  title: string;
  platform: string;
  meetingUrl: string;
  details: string;
  scheduledAt: number;
  batchId: string;
  organizationId: string;
};

function toLiveClass(d: DocumentSnapshot): LiveClass {
  return {
    id: d.id,
    title: d.get('title') as string,
    platform: (d.get('platform') as string) ?? 'Other',
    meetingUrl: d.get('meetingUrl') as string,
    details: (d.get('details') as string) ?? '',
    scheduledAt: (d.get('scheduledAt') as number) ?? 0,
    batchId: (d.get('batchId') as string) ?? '',
    organizationId: (d.get('organizationId') as string) ?? '',
  };
}

export async function listLiveClasses(): Promise<LiveClass[]> {
  const snap = await adminDb.collection('liveClasses').orderBy('scheduledAt', 'desc').get();
  return snap.docs.map(toLiveClass);
}

export async function createLiveClass(input: {
  title: string;
  platform: string;
  meetingUrl: string;
  details: string;
  scheduledAt: number;
  batchId?: string;
  organizationId?: string;
}) {
  await requirePrimaryAdmin();
  const title = input.title.trim();
  if (!title) throw new Error('Title is required.');
  if (!Number.isFinite(input.scheduledAt) || input.scheduledAt <= 0) throw new Error('Pick a date and time.');

  let url: URL;
  try {
    url = new URL(input.meetingUrl.trim());
  } catch {
    throw new Error('Enter a valid meeting link.');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('The meeting link must start with https://');

  const platform = (LIVE_PLATFORMS as readonly string[]).includes(input.platform) ? input.platform : 'Other';
  const batchId = input.batchId?.trim() ?? '';
  const organizationId = input.organizationId?.trim() ?? '';
  const [batch, organization] = await Promise.all([
    batchId ? adminDb.collection('batches').doc(batchId).get() : Promise.resolve(null),
    organizationId ? adminDb.collection('organizations').doc(organizationId).get() : Promise.resolve(null),
  ]);
  if (batchId && !batch?.exists) throw new Error('Selected batch was not found.');
  if (organizationId && !organization?.exists) throw new Error('Selected institute was not found.');

  await adminDb.collection('liveClasses').add({
    title,
    platform,
    meetingUrl: url.toString(),
    details: input.details.trim(),
    scheduledAt: input.scheduledAt,
    batchId: batchId || null,
    organizationId: organizationId || null,
    createdAt: Date.now(),
  });
}

export async function deleteLiveClass(id: string) {
  await requirePrimaryAdmin();
  await adminDb.collection('liveClasses').doc(id).delete();
}

export async function listLiveClassesForStudent(
  allowedIds: string[],
  audience: { batchId: string; organizationId: string },
): Promise<LiveClass[]> {
  const [manualDocs, batchSnapshot, organizationSnapshot] = await Promise.all([
    fetchDocsByIds('liveClasses', allowedIds),
    audience.batchId
      ? adminDb.collection('liveClasses').where('batchId', '==', audience.batchId).get()
      : Promise.resolve(null),
    audience.organizationId
      ? adminDb.collection('liveClasses').where('organizationId', '==', audience.organizationId).get()
      : Promise.resolve(null),
  ]);
  const byId = new Map<string, DocumentSnapshot>();
  for (const doc of [...manualDocs, ...(batchSnapshot?.docs ?? []), ...(organizationSnapshot?.docs ?? [])]) {
    byId.set(doc.id, doc);
  }
  return [...byId.values()].map(toLiveClass).sort((a, b) => b.scheduledAt - a.scheduledAt);
}