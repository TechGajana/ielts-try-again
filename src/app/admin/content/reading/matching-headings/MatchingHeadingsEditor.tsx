'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  CircleAlert,
  Eye,
  FileText,
  LoaderCircle,
  Pencil,
  Plus,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import { Field, inputClass } from '@/components/admin/ui';
import type { ReadingDifficulty } from '@/lib/reading-content';
import {
  countWords,
  formatNumeral,
  makeId,
  paragraphLabelFromIndex,
  relabelHeadings,
  relabelParagraphsAndKey,
  validateMatchingHeadings,
  type MatchingHeadingsExercise,
  type NumberingStyle,
} from '@/lib/matching-headings';
import { saveMatchingHeadingsExercise } from '../matching-headings-actions';
import ImportFromTextModal from './ImportFromTextModal';
import StudentPreview from './StudentPreview';

const NUMBERING_OPTIONS: { value: NumberingStyle; label: string }[] = [
  { value: 'roman_lower', label: 'i, ii, iii' },
  { value: 'roman_upper', label: 'I, II, III' },
  { value: 'numeric', label: '1, 2, 3' },
];

export default function MatchingHeadingsEditor({
  initialExercise,
  onSaved,
  onBack,
  onNotify,
}: {
  initialExercise: MatchingHeadingsExercise;
  onSaved: (saved: MatchingHeadingsExercise) => void;
  onBack: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [exercise, setExercise] = useState<MatchingHeadingsExercise>(initialExercise);
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() => JSON.stringify(initialExercise));
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [importOpen, setImportOpen] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<'draft' | 'published' | null>(null);
  const [isPending, startTransition] = useTransition();

  const isDirty = useMemo(() => JSON.stringify(exercise) !== savedSnapshot, [exercise, savedSnapshot]);
  const validation = useMemo(() => validateMatchingHeadings(exercise), [exercise]);

  // Warn before browser tab close/refresh when unsaved changes exist
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  function handleAttemptBack() {
    if (isDirty) {
      setConfirmDiscardOpen(true);
    } else {
      onBack();
    }
  }

  function updateMeta<K extends keyof MatchingHeadingsExercise>(key: K, value: MatchingHeadingsExercise[K]) {
    setExercise((prev) => ({ ...prev, [key]: value }));
  }

  function handleNumberingStyleChange(style: NumberingStyle) {
    setExercise((prev) => ({
      ...prev,
      numberingStyle: style,
      headings: relabelHeadings(prev.headings, style),
    }));
  }

  // Paragraph actions
  function addParagraph() {
    setExercise((prev) => {
      const nextLabel = paragraphLabelFromIndex(prev.paragraphs.length);
      return {
        ...prev,
        paragraphs: [...prev.paragraphs, { id: makeId('p'), label: nextLabel, content: '' }],
      };
    });
  }

  function updateParagraphContent(id: string, content: string) {
    setExercise((prev) => ({
      ...prev,
      paragraphs: prev.paragraphs.map((p) => (p.id === id ? { ...p, content } : p)),
    }));
  }

  function moveParagraph(index: number, direction: -1 | 1) {
    setExercise((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.paragraphs.length) return prev;
      const reordered = [...prev.paragraphs];
      const [moved] = reordered.splice(index, 1);
      reordered.splice(target, 0, moved);
      const { paragraphs, answerKey } = relabelParagraphsAndKey(reordered, prev.answerKey);
      return { ...prev, paragraphs, answerKey };
    });
  }

  function deleteParagraph(index: number) {
    setExercise((prev) => {
      if (prev.paragraphs.length <= 1) return prev;
      const filtered = prev.paragraphs.filter((_, i) => i !== index);
      const { paragraphs, answerKey } = relabelParagraphsAndKey(filtered, prev.answerKey);
      return { ...prev, paragraphs, answerKey };
    });
  }

  // Heading actions
  function addHeading() {
    setExercise((prev) => {
      const numeral = formatNumeral(prev.headings.length + 1, prev.numberingStyle);
      return {
        ...prev,
        headings: [...prev.headings, { id: makeId('h'), numeral, text: '' }],
      };
    });
  }

  function updateHeadingText(id: string, text: string) {
    setExercise((prev) => ({
      ...prev,
      headings: prev.headings.map((h) => (h.id === id ? { ...h, text } : h)),
    }));
  }

  function deleteHeading(id: string) {
    setExercise((prev) => {
      const remaining = relabelHeadings(
        prev.headings.filter((h) => h.id !== id),
        prev.numberingStyle,
      );
      // Clean up any answerKey entry pointing to the deleted heading to prevent orphan answers
      const nextKey: Record<string, string> = {};
      for (const [label, hId] of Object.entries(prev.answerKey)) {
        if (hId !== id) nextKey[label] = hId;
      }
      return { ...prev, headings: remaining, answerKey: nextKey };
    });
  }

  function setAnswer(paragraphLabel: string, headingId: string) {
    setExercise((prev) => {
      const nextKey = { ...prev.answerKey };
      if (!headingId) {
        delete nextKey[paragraphLabel];
      } else {
        nextKey[paragraphLabel] = headingId;
      }
      return { ...prev, answerKey: nextKey };
    });
  }

  function handleSave(targetStatus: 'draft' | 'published') {
    if (targetStatus === 'published') {
      setShowValidation(true);
      if (!validation.validForPublish) {
        onNotify('error', `Cannot publish yet: ${validation.errors[0]?.message ?? 'Fix validation issues first.'}`);
        return;
      }
    }

    const payload: MatchingHeadingsExercise = { ...exercise, status: targetStatus };
    setPendingAction(targetStatus);
    startTransition(async () => {
      try {
        const result = await saveMatchingHeadingsExercise(payload);
        setExercise(result.exercise);
        setSavedSnapshot(JSON.stringify(result.exercise));
        setShowValidation(false);
        onSaved(result.exercise);
        onNotify(
          'success',
          targetStatus === 'published' ? 'Exercise published successfully.' : 'Draft saved.',
        );
      } catch (err) {
        onNotify('error', err instanceof Error ? err.message : 'Failed to save exercise.');
      } finally {
        setPendingAction(null);
      }
    });
  }

  const totalWords = useMemo(
    () => exercise.paragraphs.reduce((sum, p) => sum + countWords(p.content), 0),
    [exercise.paragraphs],
  );

  return (
    <div className="space-y-6 pb-16">
      {/* Sticky Action Bar */}
      <div className="sticky top-0 z-30 -mx-6 border-b bg-background/90 px-6 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/75 lg:-mx-10 lg:px-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={handleAttemptBack}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3 text-sm font-medium transition-colors hover:bg-muted"
            >
              <ArrowLeft className="size-4" aria-hidden />
              All exercises
            </button>

            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  exercise.status === 'published'
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                    : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                }`}
              >
                {exercise.status === 'published' ? 'Published' : 'Draft'}
              </span>
              {isDirty && (
                <span className="rounded-full bg-blue-500/10 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:text-blue-400">
                  Unsaved changes
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3 text-sm font-medium transition-colors hover:bg-muted"
            >
              <FileText className="size-4" aria-hidden />
              Import from Text
            </button>

            <button
              type="button"
              onClick={() => setMode((m) => (m === 'edit' ? 'preview' : 'edit'))}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors ${
                mode === 'preview'
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'bg-background hover:bg-muted'
              }`}
            >
              {mode === 'preview' ? (
                <>
                  <Pencil className="size-4" aria-hidden /> Back to Editor
                </>
              ) : (
                <>
                  <Eye className="size-4" aria-hidden /> Preview
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isPending}
              onClick={() => handleSave('draft')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3.5 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-60"
            >
              {isPending && pendingAction === 'draft' ? (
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
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              {isPending && pendingAction === 'published' ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <Send className="size-4" aria-hidden />
              )}
              Publish
            </button>
          </div>
        </div>
      </div>

      {/* Validation Error Banner (shown on Publish attempt if errors exist) */}
      {showValidation && !validation.validForPublish && (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <div className="flex items-start gap-2.5">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div>
              <p className="font-semibold">
                Please fix {validation.errors.length} {validation.errors.length === 1 ? 'issue' : 'issues'} before publishing:
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs">
                {validation.errors.map((err, i) => (
                  <li key={`${err.code}-${i}`}>{err.message}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {mode === 'preview' ? (
        <StudentPreview exercise={exercise} />
      ) : (
        <>
          {/* 1. Exercise Metadata Bar */}
          <section
            aria-label="Exercise metadata"
            className="rounded-2xl border bg-card p-5 text-card-foreground shadow-sm"
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.2fr)_auto]">
              <Field label="Passage Title" htmlFor="mh-title">
                <input
                  id="mh-title"
                  value={exercise.title}
                  onChange={(e) => updateMeta('title', e.target.value)}
                  placeholder="e.g. The Architecture of Urban Microclimates"
                  className={`${inputClass} ${showValidation && !exercise.title.trim() ? 'border-destructive' : ''}`}
                />
              </Field>

              <Field label="Exercise / Task Code" htmlFor="mh-code">
                <input
                  id="mh-code"
                  value={exercise.exerciseCode}
                  onChange={(e) => updateMeta('exerciseCode', e.target.value)}
                  placeholder="e.g. RQ5T1, Exercise 31"
                  className={inputClass}
                />
              </Field>

              <Field label="Source Attribution (optional)" htmlFor="mh-source">
                <input
                  id="mh-source"
                  value={exercise.source ?? ''}
                  onChange={(e) => updateMeta('source', e.target.value)}
                  placeholder="e.g. Cambridge 17 Test 2"
                  className={inputClass}
                />
              </Field>

              <div>
                <span className="mb-1.5 block text-sm font-medium">Heading Numbering</span>
                <div
                  role="group"
                  aria-label="Heading numbering style"
                  className="inline-flex h-11 items-center rounded-lg border bg-muted/40 p-1"
                >
                  {NUMBERING_OPTIONS.map((opt) => {
                    const active = exercise.numberingStyle === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleNumberingStyleChange(opt.value)}
                        className={`h-9 rounded-md px-2.5 text-xs font-medium transition-colors ${
                          active
                            ? 'bg-background text-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_8rem_9rem]">
              <Field label="Instructions" htmlFor="mh-instructions">
                <input
                  id="mh-instructions"
                  value={exercise.instructions}
                  onChange={(e) => updateMeta('instructions', e.target.value)}
                  className={`${inputClass} ${showValidation && !exercise.instructions.trim() ? 'border-destructive' : ''}`}
                />
              </Field>
              <Field label="Timer (mins)" htmlFor="mh-timer">
                <input
                  id="mh-timer"
                  type="number"
                  min={1}
                  max={120}
                  value={exercise.timerMinutes ?? 15}
                  onChange={(e) => updateMeta('timerMinutes', Math.max(1, Number(e.target.value) || 15))}
                  className={inputClass}
                />
              </Field>
              <Field label="Difficulty" htmlFor="mh-difficulty">
                <select
                  id="mh-difficulty"
                  value={exercise.difficulty ?? 'Medium'}
                  onChange={(e) => updateMeta('difficulty', e.target.value as ReadingDifficulty)}
                  className={inputClass}
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </Field>
            </div>
          </section>

          {/* 2. Two-Column Editor Layout */}
          <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr] lg:items-start">
            {/* Left Column: Passage & Paragraphs Builder */}
            <section
              aria-labelledby="paragraphs-builder-heading"
              className="rounded-2xl border bg-card p-5 text-card-foreground shadow-sm"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 id="paragraphs-builder-heading" className="text-base font-semibold">
                    Passage &amp; Paragraphs
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {exercise.paragraphs.length} paragraphs · {totalWords} words total
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addParagraph}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3 text-xs font-medium transition-colors hover:bg-muted"
                >
                  <Plus className="size-3.5" aria-hidden />
                  Add Paragraph
                </button>
              </div>

              <div className="space-y-4">
                {exercise.paragraphs.map((paragraph, index) => {
                  const words = countWords(paragraph.content);
                  const paraErrors = validation.paragraphErrors[paragraph.label] ?? [];
                  const hasContentError = showValidation && !paragraph.content.trim();

                  return (
                    <div
                      key={paragraph.id}
                      className={`rounded-xl border bg-background p-4 transition-colors ${
                        hasContentError ? 'border-destructive/60' : 'border-border'
                      }`}
                    >
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center rounded-md bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                            Paragraph {paragraph.label}
                          </span>
                          <span className="text-xs tabular-nums text-muted-foreground">
                            {words} {words === 1 ? 'word' : 'words'}
                          </span>
                          {showValidation && paraErrors.length > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-destructive">
                              <CircleAlert className="size-3" aria-hidden />
                              {paraErrors[0]}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveParagraph(index, -1)}
                            disabled={index === 0}
                            aria-label={`Move Paragraph ${paragraph.label} up`}
                            title="Move up"
                            className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-35"
                          >
                            <ArrowUp className="size-3.5" aria-hidden />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveParagraph(index, 1)}
                            disabled={index === exercise.paragraphs.length - 1}
                            aria-label={`Move Paragraph ${paragraph.label} down`}
                            title="Move down"
                            className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-35"
                          >
                            <ArrowDown className="size-3.5" aria-hidden />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteParagraph(index)}
                            disabled={exercise.paragraphs.length <= 1}
                            aria-label={`Delete Paragraph ${paragraph.label}`}
                            title="Delete paragraph"
                            className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-35"
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                          </button>
                        </div>
                      </div>

                      <textarea
                        aria-label={`Paragraph ${paragraph.label} content`}
                        rows={5}
                        value={paragraph.content}
                        onChange={(e) => updateParagraphContent(paragraph.id, e.target.value)}
                        placeholder={`Paste or write Paragraph ${paragraph.label} text here…`}
                        className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/70 outline-none transition-[color,box-shadow,border-color] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
                      />
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={addParagraph}
                className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-dashed text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:bg-muted/40 hover:text-foreground"
              >
                <Plus className="size-4" aria-hidden />
                Add Paragraph {paragraphLabelFromIndex(exercise.paragraphs.length)}
              </button>
            </section>

            {/* Right Column: List of Headings & Answer Key Mapper */}
            <div className="space-y-6">
              {/* Headings List */}
              <section
                aria-labelledby="headings-list-heading"
                className="rounded-2xl border bg-card p-5 text-card-foreground shadow-sm"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 id="headings-list-heading" className="text-base font-semibold">
                      List of Headings
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {exercise.headings.length} headings ·{' '}
                      {Math.max(0, exercise.headings.length - exercise.paragraphs.length)} distractors
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addHeading}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3 text-xs font-medium transition-colors hover:bg-muted"
                  >
                    <Plus className="size-3.5" aria-hidden />
                    Add Heading
                  </button>
                </div>

                {/* Distractor / count warnings */}
                {exercise.headings.length < exercise.paragraphs.length && (
                  <div className="mb-3 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                    <span>
                      Add at least {exercise.paragraphs.length - exercise.headings.length} more{' '}
                      {exercise.paragraphs.length - exercise.headings.length === 1 ? 'heading' : 'headings'} to cover all{' '}
                      {exercise.paragraphs.length} paragraphs.
                    </span>
                  </div>
                )}
                {exercise.headings.length === exercise.paragraphs.length && exercise.paragraphs.length > 0 && (
                  <div className="mb-3 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                    <span>
                      No distractor headings. Consider adding 1–3 extra unused headings as distractors.
                    </span>
                  </div>
                )}

                <div className="space-y-2.5">
                  {exercise.headings.map((heading) => {
                    const assignedLabels = validation.assignedByHeadingId[heading.id] ?? [];
                    const isDuplicate = assignedLabels.length > 1;
                    const isEmpty = showValidation && !heading.text.trim();

                    return (
                      <div
                        key={heading.id}
                        className={`flex items-center gap-2 rounded-xl border bg-background p-2 transition-colors ${
                          isEmpty || isDuplicate ? 'border-destructive/50' : 'border-border'
                        }`}
                      >
                        <span className="flex h-8 min-w-9 shrink-0 items-center justify-center rounded-md bg-muted px-2 text-xs font-semibold tabular-nums text-foreground">
                          {heading.numeral}
                        </span>
                        <input
                          aria-label={`Heading ${heading.numeral} text`}
                          value={heading.text}
                          onChange={(e) => updateHeadingText(heading.id, e.target.value)}
                          placeholder={`Heading ${heading.numeral} text…`}
                          className="h-8 min-w-0 flex-1 bg-transparent px-1.5 text-sm outline-none placeholder:text-muted-foreground/60"
                        />

                        {isDuplicate ? (
                          <span
                            title={`Assigned to multiple paragraphs: ${assignedLabels.join(', ')}`}
                            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-destructive"
                          >
                            <AlertTriangle className="size-3" aria-hidden />
                            Duplicate ({assignedLabels.join(', ')})
                          </span>
                        ) : assignedLabels.length === 1 ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="size-3" aria-hidden />
                            Para {assignedLabels[0]}
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                            Distractor
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => deleteHeading(heading.id)}
                          aria-label={`Delete heading ${heading.numeral}`}
                          title="Delete heading"
                          className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={addHeading}
                  className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:bg-muted/40 hover:text-foreground"
                >
                  <Plus className="size-3.5" aria-hidden />
                  Add Heading {formatNumeral(exercise.headings.length + 1, exercise.numberingStyle)}
                </button>
              </section>

              {/* Answer Key Mapper */}
              <section
                aria-labelledby="answer-key-heading"
                className="rounded-2xl border bg-card p-5 text-card-foreground shadow-sm"
              >
                <div className="mb-3">
                  <h2 id="answer-key-heading" className="text-base font-semibold">
                    Answer Key Mapper
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Assign a unique heading to each paragraph.
                  </p>
                </div>

                <div className="overflow-hidden rounded-xl border">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
                      <tr>
                        <th className="w-28 px-3 py-2.5 font-medium">Paragraph</th>
                        <th className="px-3 py-2.5 font-medium">Correct Heading</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {exercise.paragraphs.map((paragraph) => {
                        const selectedId = exercise.answerKey[paragraph.label] ?? '';
                        const isDuplicate = selectedId ? validation.duplicateHeadingIds.has(selectedId) : false;
                        const isMissing = showValidation && !selectedId;

                        return (
                          <tr key={paragraph.id} className="bg-background">
                            <td className="px-3 py-2.5 align-middle">
                              <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-xs font-semibold">
                                Para {paragraph.label}
                              </span>
                            </td>
                            <td className="px-3 py-2.5">
                              <select
                                aria-label={`Correct heading for Paragraph ${paragraph.label}`}
                                value={selectedId}
                                onChange={(e) => setAnswer(paragraph.label, e.target.value)}
                                className={`h-9 w-full rounded-lg border bg-background px-2.5 text-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 ${
                                  isDuplicate || isMissing ? 'border-destructive' : 'border-input'
                                }`}
                              >
                                <option value="">Select heading…</option>
                                {exercise.headings.map((h) => (
                                  <option key={h.id} value={h.id}>
                                    {h.numeral} — {h.text.trim() || '(Empty heading)'}
                                  </option>
                                ))}
                              </select>
                              {isDuplicate && (
                                <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-destructive">
                                  <AlertTriangle className="size-3" aria-hidden />
                                  Duplicate heading assigned to multiple paragraphs
                                </p>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </div>
        </>
      )}

      {/* Import from Text Modal */}
      <ImportFromTextModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onApply={(parsed) => {
          setExercise((prev) => ({
            ...parsed,
            id: prev.id,
            status: prev.status,
            exerciseCode: parsed.exerciseCode || prev.exerciseCode,
          }));
          setShowValidation(false);
          onNotify(
            'success',
            `Imported ${parsed.paragraphs.length} paragraphs and ${parsed.headings.length} headings.`,
          );
        }}
      />

      {/* Unsaved Changes Confirmation Modal */}
      {confirmDiscardOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="discard-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setConfirmDiscardOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border bg-card p-6 text-card-foreground shadow-xl"
          >
            <h3 id="discard-modal-title" className="text-base font-semibold">
              Discard unsaved changes?
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              You have unsaved edits in this Matching Headings exercise. Going back now will discard them.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDiscardOpen(false)}
                className="h-9 rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted"
              >
                Keep editing
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDiscardOpen(false);
                  onBack();
                }}
                className="h-9 rounded-lg bg-destructive px-4 text-sm font-medium text-white hover:bg-destructive/90"
              >
                Discard changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
