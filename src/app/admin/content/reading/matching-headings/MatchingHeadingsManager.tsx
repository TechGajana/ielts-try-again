'use client';

import { useMemo, useRef, useState, useTransition } from 'react';
import {
  CheckCircle2,
  CircleAlert,
  Copy,
  FileText,
  ListChecks,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { inputClass } from '@/components/admin/ui';
import {
  createEmptyExercise,
  type MatchingHeadingsExercise,
  type NumberingStyle,
} from '@/lib/matching-headings';
import {
  deleteMatchingHeadingsExercise,
  duplicateMatchingHeadingsExercise,
} from '../matching-headings-actions';
import MatchingHeadingsEditor from './MatchingHeadingsEditor';

const NUMBERING_LABELS: Record<NumberingStyle, string> = {
  roman_lower: 'i, ii, iii',
  roman_upper: 'I, II, III',
  numeric: '1, 2, 3',
};

interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  message: string;
}

export default function MatchingHeadingsManager({
  initialExercises,
}: {
  initialExercises: MatchingHeadingsExercise[];
}) {
  const [exercises, setExercises] = useState<MatchingHeadingsExercise[]>(initialExercises);
  const [activeExercise, setActiveExercise] = useState<MatchingHeadingsExercise | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [deleteTarget, setDeleteTarget] = useState<MatchingHeadingsExercise | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const nextToastId = useRef(0);
  const [, startTransition] = useTransition();

  function notify(type: 'success' | 'error', message: string) {
    nextToastId.current += 1;
    const id = nextToastId.current;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }

  const filteredExercises = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (statusFilter !== 'all' && ex.status !== statusFilter) return false;
      if (!needle) return true;
      const hay = [
        ex.title,
        ex.exerciseCode,
        ex.source,
        ...ex.paragraphs.map((p) => p.content),
        ...ex.headings.map((h) => h.text),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(needle);
    });
  }, [exercises, search, statusFilter]);

  const stats = useMemo(() => {
    const published = exercises.filter((e) => e.status === 'published').length;
    const totalParagraphs = exercises.reduce((sum, e) => sum + e.paragraphs.length, 0);
    return {
      total: exercises.length,
      published,
      drafts: exercises.length - published,
      totalParagraphs,
    };
  }, [exercises]);

  function handleSaved(saved: MatchingHeadingsExercise) {
    setExercises((prev) => {
      const exists = prev.some((item) => item.id === saved.id);
      if (exists) return prev.map((item) => (item.id === saved.id ? saved : item));
      return [saved, ...prev];
    });
  }

  function handleDuplicate(ex: MatchingHeadingsExercise) {
    if (!ex.id) return;
    setBusyId(ex.id);
    startTransition(async () => {
      try {
        const copy = await duplicateMatchingHeadingsExercise(ex.id!);
        setExercises((prev) => [copy, ...prev]);
        notify('success', `Duplicated "${ex.title}" as a draft.`);
      } catch (err) {
        notify('error', err instanceof Error ? err.message : 'Failed to duplicate exercise.');
      } finally {
        setBusyId(null);
      }
    });
  }

  function handleConfirmDelete() {
    if (!deleteTarget?.id) return;
    const target = deleteTarget;
    setBusyId(target.id!);
    startTransition(async () => {
      try {
        await deleteMatchingHeadingsExercise(target.id!);
        setExercises((prev) => prev.filter((item) => item.id !== target.id));
        setDeleteTarget(null);
        notify('success', `Deleted "${target.title}".`);
      } catch (err) {
        notify('error', err instanceof Error ? err.message : 'Failed to delete exercise.');
      } finally {
        setBusyId(null);
      }
    });
  }

  return (
    <>
      {activeExercise ? (
        <MatchingHeadingsEditor
          key={activeExercise.id ?? 'new'}
          initialExercise={activeExercise}
          onSaved={handleSaved}
          onBack={() => setActiveExercise(null)}
          onNotify={notify}
        />
      ) : (
        <div className="space-y-6">
          {/* Stats */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs text-muted-foreground">Exercises</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{stats.total}</p>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs text-muted-foreground">Paragraphs / Questions</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{stats.totalParagraphs}</p>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs text-muted-foreground">Published</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {stats.published}{' '}
                <span className="text-sm font-normal text-muted-foreground">of {stats.total}</span>
              </p>
            </div>
          </div>

          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <label className="relative min-w-[14rem] flex-1 sm:max-w-xs">
                <span className="sr-only">Search Matching Headings exercises</span>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title, code, source…"
                  className={`${inputClass} pl-9`}
                />
              </label>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
                aria-label="Filter by status"
                className={`${inputClass} w-auto min-w-36`}
              >
                <option value="all">All statuses</option>
                <option value="published">Published ({stats.published})</option>
                <option value="draft">Drafts ({stats.drafts})</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setActiveExercise(createEmptyExercise(exercises.length + 1))}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
            >
              <Plus className="size-4" aria-hidden />
              New Exercise
            </button>
          </div>

          {/* Exercise List */}
          {filteredExercises.length === 0 ? (
            <div className="rounded-2xl border border-dashed bg-muted/40 p-12 text-center">
              <FileText className="mx-auto size-8 text-muted-foreground/60" aria-hidden />
              <p className="mt-3 font-medium">
                {exercises.length === 0 ? 'No Matching Headings exercises yet.' : 'No exercises match your filters.'}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {exercises.length === 0
                  ? 'Create your first exercise or paste an existing one using Import from Text.'
                  : 'Try adjusting your search or status filter.'}
              </p>
              {exercises.length === 0 && (
                <button
                  type="button"
                  onClick={() => setActiveExercise(createEmptyExercise(1))}
                  className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  <Plus className="size-4" aria-hidden />
                  Create Exercise
                </button>
              )}
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredExercises.map((ex) => {
                const distractors = Math.max(0, ex.headings.length - ex.paragraphs.length);
                const isBusy = busyId === ex.id;
                return (
                  <li
                    key={ex.id}
                    className="rounded-2xl border bg-card p-5 text-card-foreground shadow-sm transition-colors hover:border-foreground/20"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {ex.exerciseCode && (
                            <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs font-semibold">
                              {ex.exerciseCode}
                            </span>
                          )}
                          <h3 className="font-semibold">{ex.title || 'Untitled Exercise'}</h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              ex.status === 'published'
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {ex.status === 'published' ? 'Published' : 'Draft'}
                          </span>
                        </div>

                        {ex.source && (
                          <p className="mt-1 text-xs text-muted-foreground">Source: {ex.source}</p>
                        )}

                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <ListChecks className="size-3.5" aria-hidden />
                            {ex.paragraphs.length} paragraphs
                          </span>
                          <span>
                            {ex.headings.length} headings ({distractors} {distractors === 1 ? 'distractor' : 'distractors'})
                          </span>
                          <span>Style: {NUMBERING_LABELS[ex.numberingStyle]}</span>
                          <span>{ex.timerMinutes ?? 15} min</span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setActiveExercise(ex)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3 text-xs font-medium transition-colors hover:bg-muted"
                        >
                          <Pencil className="size-3.5" aria-hidden />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDuplicate(ex)}
                          aria-label={`Duplicate ${ex.title}`}
                          title="Duplicate as draft"
                          className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
                        >
                          {isBusy ? (
                            <LoaderCircle className="size-4 animate-spin" aria-hidden />
                          ) : (
                            <Copy className="size-4" aria-hidden />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setDeleteTarget(ex)}
                          aria-label={`Delete ${ex.title}`}
                          title="Delete exercise"
                          className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-mh-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => busyId === null && setDeleteTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border bg-card p-6 text-card-foreground shadow-xl"
          >
            <h3 id="delete-mh-modal-title" className="text-base font-semibold">
              Delete Matching Headings exercise?
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              This will permanently delete{' '}
              <span className="font-medium text-foreground">
                {deleteTarget.title || deleteTarget.exerciseCode}
              </span>
              . This action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={busyId !== null}
                onClick={() => setDeleteTarget(null)}
                className="h-9 rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId !== null}
                onClick={handleConfirmDelete}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-destructive px-4 text-sm font-medium text-white hover:bg-destructive/90 disabled:opacity-50"
              >
                {busyId !== null && <LoaderCircle className="size-3.5 animate-spin" aria-hidden />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex max-w-sm flex-col gap-2"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-lg ${
                toast.type === 'success'
                  ? 'border-emerald-500/30 bg-card text-foreground'
                  : 'border-destructive/30 bg-card text-destructive'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
              ) : (
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
              )}
              <p className="flex-1 leading-snug">{toast.message}</p>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                aria-label="Dismiss notification"
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
