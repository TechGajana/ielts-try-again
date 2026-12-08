import { PageHeader } from '@/components/admin/ui';
import { adminDb } from '@/lib/firebase-admin';
import { MockTestWorkspace, type MockListItem } from './MockTestWorkspace';

export default async function AdminMockTestsPage() {
  const [mocksSnap, listeningSnap, readingSnap, writingSnap] = await Promise.all([
    adminDb.collection('mockTests').orderBy('mockNumber').get(),
    adminDb.collection('listeningTasks').select('questionType', 'taskNumber').get(),
    adminDb.collection('readingTasks').select('questionType', 'taskNumber', 'status').get(),
    adminDb.collection('writingPrompts').select('taskPart', 'category', 'questionNumber', 'prompt').get(),
  ]);

  const byLabel = (a: { label: string }, b: { label: string }) =>
    a.label.localeCompare(b.label, undefined, { numeric: true });

  const taskOptions = (docs: typeof listeningSnap.docs) =>
    docs
      .map((d) => ({
        id: d.id,
        label: `${d.get('questionType')} · Task ${d.get('taskNumber')}`,
      }))
      .sort(byLabel);

  const promptOptions = (part: string) =>
    writingSnap.docs
      .filter((d) => d.get('taskPart') === part)
      .map((d) => ({
        id: d.id,
        label: `${d.get('category')} · Q${d.get('questionNumber')} · ${String(d.get('prompt')).slice(0, 50)}`,
      }))
      .sort(byLabel);

  const mocks: MockListItem[] = mocksSnap.docs.map((d) => {
    const listeningArr = (d.get('listening') ?? []) as { questions?: unknown[] }[];
    const readingArr = (d.get('reading') ?? []) as { questions?: unknown[] }[];
    const listeningQuestionCount = listeningArr.reduce(
      (sum, p) => sum + (p.questions?.length ?? 0),
      0,
    );
    const savedMode = d.get('listeningMode') as 'custom' | 'library' | undefined;
    const listeningMode: 'custom' | 'library' =
      savedMode ?? (Array.isArray(d.get('listeningDraft')) ? 'custom' : 'library');
    const status = d.get('status') === 'Draft' ? 'Draft' : 'Published';

    return {
      id: d.id,
      mockNumber: d.get('mockNumber') as number,
      title: d.get('title') as string,
      status,
      listeningCount: listeningArr.length,
      readingCount: readingArr.length,
      listeningQuestionCount,
      listeningMode,
    };
  });

  return (
    <>
      <PageHeader
        title="Mock tests"
        description="Build full-length mock tests with the 4-Part Listening Mock Builder or your existing Listening, Reading and Writing content."
      />

      <MockTestWorkspace
        mocks={mocks}
        listeningOptions={taskOptions(listeningSnap.docs)}
        readingOptions={taskOptions(readingSnap.docs.filter((doc) => doc.get('status') !== 'Draft'))}
        task1Options={promptOptions('task1')}
        task2Options={promptOptions('task2')}
      />
    </>
  );
}
