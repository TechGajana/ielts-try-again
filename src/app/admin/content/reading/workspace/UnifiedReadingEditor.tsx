'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CircleAlert,
  Eye,
  FileText,
  LoaderCircle,
  Pencil,
  Save,
  Send,
} from 'lucide-react';
import { Field, inputClass } from '@/components/admin/ui';
import type { ReadingDifficulty } from '@/lib/reading-content';
import {
  createDefaultQuestionSet,
  detectInstructionRangeMismatch,
  getExerciseQuestionCount,
  QUESTION_TYPE_META,
  validateUnifiedExercise,
  type UnifiedQuestionType,
  type UnifiedReadingExercise,
} from '@/lib/reading-workspace';
import { getDiagramPreviewUrl } from '../actions';
import { saveUnifiedReadingExercise } from '../unified-actions';
import BulkImportModal from './BulkImportModal';
import PassageEditorPane from './PassageEditorPane';
import QuestionBuilderPane from './QuestionBuilderPane';
import UnifiedStudentPreview from './UnifiedStudentPreview';

export default function UnifiedReadingEditor({
  initialExercise,
  onSaved,
  onBack,
  onNotify,
}: {
  initialExercise: UnifiedReadingExercise;
  onSaved: (saved: UnifiedReadingExercise) => void;
  onBack: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [exercise, setExercise] = useState<UnifiedReadingExercise>(initialExercise);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(initialExercise));
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [importOpen, setImportOpen] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<'draft' | 'published' | null>(null);
  const [isPending, startTransition] = useTransition();

  const isDirty = useMemo(() => JSON.stringify(exercise) !== savedSnapshot, [exercise, savedSnapshot]);
  const validation = useMemo(() => validateUnifiedExercise(exercise), [exercise]);
  const rangeMismatch = useMemo(
    () => detectInstructionRangeMismatch(exercise.instructions, getExerciseQuestionCount(exercise)),
    [exercise],
  );

  // Hydrate signed diagram preview URL on load if diagramKey exists without imageUrl
  useEffect(() => {
    if (
      exercise.questionSet.type === 'diagram_labelling' &&
      exercise.questionSet.diagramKey &&
      !exercise.questionSet.imageUrl
    ) {
      let active = true;
      getDiagramPreviewUrl(exercise.questionSet.diagramKey)
        .then((url) => {
          if (!active) return;
          setExercise((prev) =>
            prev.questionSet.type === 'diagram_labelling'
              ? { ...prev, questionSet: { ...prev.questionSet, imageUrl: url } }
              : prev,
          );
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }
  }, [exercise.questionSet]);

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  function handleQuestionTypeChange(nextType: UnifiedQuestionType) {
    if (nextType === exercise.questionType) return;
    const meta = QUESTION_TYPE_META[nextType];
    setExercise((prev) => ({
      ...prev,
      questionType: nextType,
      instructions: meta.defaultInstructions,
      passage: {
        ...prev.passage,
        mode: meta.defaultPassageMode,
      },
      questionSet: createDefaultQuestionSet(nextType),
    }));
    setShowValidation(false);
  }

  function handleSave(targetStatus: 'draft' | 'published') {
    if (targetStatus === 'published') {
      setShowValidation(true);
      if (!validation.validForPublish) {
        onNotify('error', validation.errors[0]?.message ?? 'Fix validation errors before publishing.');
        return;
      }
    }

    setPendingStatus(targetStatus);
    const payload: UnifiedReadingExercise = { ...exercise, status: targetStatus };
    startTransition(async () => {
      try {
        const res = await saveUnifiedReadingExercise(payload);
        setExercise(res.exercise);
        setSavedSnapshot(JSON.stringify(res.exercise));
        setShowValidation(false);
        onSaved(res.exercise);
        onNotify(
          'success',
          targetStatus === 'published' ? 'Exercise published successfully.' : 'Draft saved.',
        );
      } catch (err) {
        onNotify('error', err instanceof Error ? err.message : 'Failed to save exercise.');
      } finally {
        setPendingStatus(null);
      }
    });
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Sticky Top Bar */}
      <div className="sticky top-0 z-30 -mx-6 border-b bg-background/90 px-6 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/75 lg:-mx-10 lg:px-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => (isDirty ? setConfirmDiscard(true) : onBack())}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3 text-sm font-medium hover:bg-muted"
            >
              <ArrowLeft className="size-4" aria-hidden />
              Exercises
            </button>

            {exercise.exerciseCode && (
              <span className="rounded-md bg-muted px-2.5 py-1 font-mono text-xs font-semibold">
                {exercise.exerciseCode}
              </span>
            )}
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              {QUESTION_TYPE_META[exercise.questionType].label}
            </span>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                exercise.status === 'published'
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
              }`}
            >
              {exercise.status === 'published' ? 'Published' : 'Draft'}
            </span>
            {isDirty && (
              <span className="rounded-full bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-700 dark:text-blue-400">
                Unsaved
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3 text-sm font-medium hover:bg-muted"
            >
              <FileText className="size-4" aria-hidden />
              Import from Text
            </button>
            <button
              type="button"
              onClick={() => setMode((m) => (m === 'edit' ? 'preview' : 'edit'))}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium ${
                mode === 'preview' ? 'border-primary bg-primary/10 text-primary' : 'bg-background hover:bg-muted'
              }`}
            >
              {mode === 'preview' ? (
                <>
                  <Pencil className="size-4" aria-hidden /> Editor
                </>
              ) : (
                <>
                  <Eye className="size-4" aria-hidden /> Live Preview
                </>
              )}
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleSave('draft')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3.5 text-sm font-medium hover:bg-muted disabled:opacity-60"
            >
              {isPending && pendingStatus === 'draft' ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <Save className="size-4" aria-hidden />
              )}
              Save Draft
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleSave('published')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {isPending && pendingStatus === 'published' ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <Send className="size-4" aria-hidden />
              )}
              Publish
            </button>
          </div>
        </div>
      </div>

      {/* Validation Checklist Banner */}
      {showValidation && !validation.validForPublish && (
        <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <div className="flex items-start gap-2.5">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div>
              <p className="font-semibold">
                Resolve {validation.errors.length} {validation.errors.length === 1 ? 'issue' : 'issues'} before publishing:
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs">
                {validation.errors.map((err, i) => (
                  <li key={i}>{err.message}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {validation.warnings.length > 0 && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <ul className="space-y-0.5">
                {validation.warnings.map((w, i) => (
                  <li key={i}>{w.message}</li>
                ))}
              </ul>
            </div>
            {rangeMismatch && (
              <button
                type="button"
                onClick={() =>
                  setExercise((prev) => ({ ...prev, instructions: rangeMismatch.suggestedInstructions }))
                }
                className="rounded-lg border border-amber-600/30 bg-background px-2.5 py-1 text-[11px] font-semibold text-foreground hover:bg-muted"
              >
                Sync question range
              </button>
            )}
          </div>
        </div>
      )}

      {mode === 'preview' ? (
        <UnifiedStudentPreview exercise={exercise} />
      ) : (
        <>
          {/* Step 1 / Top Metadata Bar */}
          <section className="rounded-2xl border bg-card p-5 text-card-foreground shadow-sm space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]">
              <Field label="Question Type" htmlFor="ur-qtype">
                <select
                  id="ur-qtype"
                  value={exercise.questionType}
                  onChange={(e) => handleQuestionTypeChange(e.target.value as UnifiedQuestionType)}
                  className={inputClass}
                >
                  {(Object.keys(QUESTION_TYPE_META) as UnifiedQuestionType[]).map((key) => (
                    <option key={key} value={key}>
                      {QUESTION_TYPE_META[key].label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Passage Title" htmlFor="ur-title">
                <input
                  id="ur-title"
                  value={exercise.title}
                  onChange={(e) => setExercise((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g. The Notorious Dutch Pirates"
                  className={inputClass}
                />
              </Field>

              <Field label="Exercise Code" htmlFor="ur-code">
                <input
                  id="ur-code"
                  value={exercise.exerciseCode}
                  onChange={(e) => setExercise((p) => ({ ...p, exerciseCode: e.target.value }))}
                  placeholder="e.g. RQ7T10"
                  className={inputClass}
                />
              </Field>

              <Field label="Source (optional)" htmlFor="ur-source">
                <input
                  id="ur-source"
                  value={exercise.source ?? ''}
                  onChange={(e) => setExercise((p) => ({ ...p, source: e.target.value }))}
                  placeholder="e.g. Cambridge 18"
                  className={inputClass}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem_9rem]">
              <Field label="Instructions" htmlFor="ur-instructions">
                <input
                  id="ur-instructions"
                  value={exercise.instructions}
                  onChange={(e) => setExercise((p) => ({ ...p, instructions: e.target.value }))}
                  className={inputClass}
                />
              </Field>
              <Field label="Timer (min)" htmlFor="ur-timer">
                <input
                  id="ur-timer"
                  type="number"
                  min={1}
                  max={120}
                  value={exercise.timerMinutes}
                  onChange={(e) =>
                    setExercise((p) => ({ ...p, timerMinutes: Math.max(1, Number(e.target.value) || 15) }))
                  }
                  className={inputClass}
                />
              </Field>
              <Field label="Difficulty" htmlFor="ur-difficulty">
                <select
                  id="ur-difficulty"
                  value={exercise.difficulty}
                  onChange={(e) =>
                    setExercise((p) => ({ ...p, difficulty: e.target.value as ReadingDifficulty }))
                  }
                  className={inputClass}
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </Field>
            </div>
          </section>

          {/* Split-Screen Workspace */}
          <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr] lg:items-start">
            <PassageEditorPane
              passage={exercise.passage}
              onChange={(passage) => setExercise((prev) => ({ ...prev, passage }))}
            />
            <QuestionBuilderPane
              passage={exercise.passage}
              questionSet={exercise.questionSet}
              onChange={(questionSet) => setExercise((prev) => ({ ...prev, questionSet }))}
            />
          </div>
        </>
      )}

      <BulkImportModal
        open={importOpen}
        defaultType={exercise.questionType}
        onClose={() => setImportOpen(false)}
        onApply={(parsed) => {
          setExercise((prev) => ({
            ...parsed,
            id: prev.id,
            status: prev.status,
            exerciseCode: parsed.exerciseCode || prev.exerciseCode,
          }));
          setShowValidation(false);
          onNotify('success', `Imported ${QUESTION_TYPE_META[parsed.questionType].label} exercise into editor.`);
        }}
      />

      {confirmDiscard && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setConfirmDiscard(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border bg-card p-6 text-card-foreground shadow-xl"
          >
            <h3 className="text-base font-semibold">Discard unsaved changes?</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              You have unsaved edits. Returning to the list will discard them.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDiscard(false)}
                className="h-9 rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted"
              >
                Keep editing
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDiscard(false);
                  onBack();
                }}
                className="h-9 rounded-lg bg-destructive px-4 text-sm font-medium text-white hover:bg-destructive/90"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
