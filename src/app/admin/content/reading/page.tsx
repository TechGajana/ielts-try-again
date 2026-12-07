import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { adminDb } from '@/lib/firebase-admin';
import { READING_QUESTION_TYPES } from '@/lib/question-types';
import { READING_TYPE_DESCRIPTIONS, readingTypeSlug } from '@/lib/reading-content';
import { fromUnifiedReadingTaskDoc, type UnifiedReadingExercise } from '@/lib/reading-workspace';
import { PageHeader } from '@/components/admin/ui';
import ReadingTypeGrid from './ReadingTypeGrid';
import UnifiedReadingManager from './workspace/UnifiedReadingManager';

export default async function AdminReadingContentPage() {
  const tasks = await adminDb.collection('readingTasks').get();
  const unifiedExercises: UnifiedReadingExercise[] = tasks.docs
    .map((doc) => fromUnifiedReadingTaskDoc(doc.id, doc.data()))
    .filter((ex): ex is UnifiedReadingExercise => ex !== null);

  const summaries = READING_QUESTION_TYPES.map((name) => {
    const typedTasks = tasks.docs.filter((doc) => doc.get('questionType') === name);
    return {
      name,
      slug: readingTypeSlug(name),
      description: READING_TYPE_DESCRIPTIONS[name],
      practiceSets: typedTasks.length,
      questions: typedTasks.reduce((total, doc) => total + (Array.isArray(doc.get('questions')) ? doc.get('questions').length : 0), 0),
      published: typedTasks.filter((doc) => doc.get('status') !== 'Draft').length,
      drafts: typedTasks.filter((doc) => doc.get('status') === 'Draft').length,
    };
  });

  return (
    <>
      <Link href="/admin" className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Admin dashboard
      </Link>
      <PageHeader title="IELTS Reading Practice" description="Unified workspace for creating, bulk-importing, validating, and managing all IELTS Reading exercises." />

      <section aria-labelledby="unified-workspace-heading" className="mb-10">
        <div className="mb-4">
          <h2 id="unified-workspace-heading" className="text-lg font-semibold tracking-tight">Reading Exercises</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {tasks.size} practice {tasks.size === 1 ? 'set' : 'sets'} across {READING_QUESTION_TYPES.length} question types
          </p>
        </div>
        <UnifiedReadingManager initialExercises={unifiedExercises} />
      </section>

      <section id="question-types" aria-labelledby="reading-question-types">
        <div className="mb-4">
          <h2 id="reading-question-types" className="text-lg font-semibold tracking-tight">Browse by question type</h2>
          <p className="mt-1 text-sm text-muted-foreground">Choose a question type to manage its practice sets.</p>
        </div>
        <ReadingTypeGrid types={summaries} />
      </section>
    </>
  );
}
