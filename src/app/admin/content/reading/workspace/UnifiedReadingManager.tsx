'use client';

import { useMemo, useRef, useState, useTransition } from 'react';
import {
  CheckCircle2,
  CircleAlert,
  Copy,
  FileText,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { inputClass } from '@/components/admin/ui';
import {
  createEmptyUnifiedExercise,
  QUESTION_TYPE_META,
  type UnifiedQuestionType,
  type UnifiedReadingExercise,
} from '@/lib/reading-workspace';
import {
  deleteUnifiedReadingExercise,
  duplicateUnifiedReadingExercise,
} from '../unified-actions';
import UnifiedReadingEditor from './UnifiedReadingEditor';

interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  message: string;
}

export default function UnifiedReadingManager({
  initialExercises,
  defaultQuestionType,
}: {
  initialExercises: UnifiedReadingExercise[];
  defaultQuestionType?: UnifiedQuestionType;
}) {
  const [exercises, setExercises] = useState<UnifiedReadingExercise[]>(initialExercises);
  const [active, setActive] = useState<UnifiedReadingExercise | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | UnifiedQuestionType>(defaultQuestionType ?? 'all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [deleteTarget, setDeleteTarget] = useState<UnifiedReadingExercise | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastSeq = useRef(0);
  const [, startTransition] = useTransition();

  function notify(type: 'success' | 'error', message: string) {
    toastSeq.current += 1;
    const id = toastSeq.current;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (typeFilter !== 'all' && ex.questionType !== typeFilter) return false;
      if (statusFilter !== 'all' && ex.status !== statusFilter) return false;
      if (!q) return true;
      return `${ex.title} ${ex.exerciseCode} ${ex.source ?? ''}`.toLowerCase().includes(q);
    });
  }, [exercises, search, typeFilter, statusFilter]);

  function handleSaved(saved: UnifiedReadingExercise) {
    setExercises((prev) => {
      const exists = prev.some((item) => item.id === saved.id);
      if (exists) return prev.map((item) => (item.id === saved.id ? saved : item));
      return [saved, ...prev];
    });
  }

  function handleDuplicate(ex: UnifiedReadingExercise) {
    if (!ex.id) return;
    setBusyId(ex.id);
    startTransition(async () => {
      try {
        const copy = await duplicateUnifiedReadingExercise(ex.id!);
        setExercises((prev) => [copy, ...prev]);
        notify('success', `Duplicated "${ex.title}" as draft.`);
      } catch (err) {
        notify('error', err instanceof Error ? err.message : 'Failed to duplicate.');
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
        await deleteUnifiedReadingExercise(target.id!);
        setExercises((prev) => prev.filter((item) => item.id !== target.id));
        setDeleteTarget(null);
        notify('success', `Deleted "${target.title}".`);
      } catch (err) {
        notify('error', err instanceof Error ? err.message : 'Failed to delete.');
      } finally {
        setBusyId(null);
      }
    });
  }

  return (
    <>
      {active ? (
        <UnifiedReadingEditor
          key={active.id ?? active.questionType}
          initialExercise={active}
          onSaved={handleSaved}
          onBack={() => setActive(null)}
          onNotify={notify}
        />
      ) : (
        <div className="space-y-5">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4 shadow-sm">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <label className="relative min-w-[13rem] flex-1 sm:max-w-xs">
                <span className="sr-only">Search exercises</span>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title or code…"
                  className={`${inputClass} pl-9`}
                />
              </label>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | UnifiedQuestionType)}
                aria-label="Filter by question type"
                className={`${inputClass} w-auto min-w-44`}
              >
                <option value="all">All question types</option>
                {(Object.keys(QUESTION_TYPE_META) as UnifiedQuestionType[]).map((key) => (
                  <option key={key} value={key}>
                    {QUESTION_TYPE_META[key].label}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
                aria-label="Filter by status"
                className={`${inputClass} w-auto min-w-32`}
              >
                <option value="all">All statuses</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() =>
                setActive(
                  createEmptyUnifiedExercise(
                    typeFilter !== 'all' ? typeFilter : defaultQuestionType ?? 'matching_headings',
                    exercises.length + 1,
                  ),
                )
              }
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs hover:bg-primary/90"
            >
              <Plus className="size-4" aria-hidden />
              New Exercise
            </button>
          </div>

          {/* Exercise List */}
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed bg-muted/40 p-10 text-center">
              <FileText className="mx-auto size-8 text-muted-foreground/60" aria-hidden />
              <p className="mt-3 font-medium">No exercises match your current view.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Create a new exercise or paste raw text using Import from Text inside the editor.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {filtered.map((ex) => {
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
                          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                            {QUESTION_TYPE_META[ex.questionType].shortLabel}
                          </span>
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
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setActive(ex)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3 text-xs font-medium hover:bg-muted"
                        >
                          <Pencil className="size-3.5" aria-hidden />
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDuplicate(ex)}
                          aria-label={`Duplicate ${ex.title}`}
                          className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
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
                          className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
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

      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => busyId === null && setDeleteTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border bg-card p-6 text-card-foreground shadow-xl"
          >
            <h3 className="text-base font-semibold">Delete Reading exercise?</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              This will permanently delete{' '}
              <span className="font-medium text-foreground">
                {deleteTarget.title || deleteTarget.exerciseCode}
              </span>
              .
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={busyId !== null}
                onClick={() => setDeleteTarget(null)}
                className="h-9 rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId !== null}
                onClick={handleConfirmDelete}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-destructive px-4 text-sm font-medium text-white hover:bg-destructive/90"
              >
                {busyId !== null && <LoaderCircle className="size-3.5 animate-spin" aria-hidden />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {toasts.length > 0 && (
        <div aria-live="polite" className="fixed bottom-5 right-5 z-50 flex max-w-sm flex-col gap-2">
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
                aria-label="Dismiss"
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
