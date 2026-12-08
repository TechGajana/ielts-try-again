'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CircleAlert,
  Eye,
  FileJson,
  LoaderCircle,
  Pencil,
  Plus,
  Save,
  Send,
  Trash2,
  Upload,
  Volume2,
  Zap,
} from 'lucide-react';
import { Field, inputClass } from '@/components/admin/ui';
import type { ListeningDifficulty, ListeningSection } from '@/lib/listening-content';
import {
  countWords,
  extractTableBlankNumbers,
  uid,
  validateTableCompletion,
  type TableCompletionExercise,
  type TableGridData,
} from '@/lib/listening-table-completion';
import { getAudioUploadUrl, getListeningPreviewUrl } from '../actions';
import { saveTableCompletionExercise } from '../table-completion-actions';
import TableImportModal from './TableImportModal';
import TableStudentPreview from './TableStudentPreview';

const smallInput =
  'h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40';

function syncQuestionsWithTable(
  table: TableGridData,
  existing: TableCompletionExercise['questions'],
): TableCompletionExercise['questions'] {
  const nums = extractTableBlankNumbers(table);
  const byNum = new Map(existing.map((q) => [q.n, q]));
  return nums.map((n) => byNum.get(n) ?? { id: uid('tq'), n, prompt: `Blank ${n}`, answers: [] });
}

export default function TableCompletionEditor({
  initialExercise,
  onSaved,
  onBack,
  onNotify,
}: {
  initialExercise: TableCompletionExercise;
  onSaved: (saved: TableCompletionExercise) => void;
  onBack: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [ex, setEx] = useState<TableCompletionExercise>(initialExercise);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(initialExercise));
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [importOpen, setImportOpen] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [activeCell, setActiveCell] = useState<{ r: number; c: number } | null>(null);
  const [quickTranscriptOpen, setQuickTranscriptOpen] = useState(false);
  const [quickTranscriptText, setQuickTranscriptText] = useState('');
  const [pendingStatus, setPendingStatus] = useState<'draft' | 'published' | null>(null);
  const [isPending, startTransition] = useTransition();

  const isDirty = useMemo(() => JSON.stringify(ex) !== savedSnapshot, [ex, savedSnapshot]);
  const validation = useMemo(() => validateTableCompletion(ex), [ex]);

  useEffect(() => {
    if (ex.audioKey && !ex.audioUrl) {
      let active = true;
      getListeningPreviewUrl(ex.audioKey)
        .then((url) => {
          if (active) setEx((prev) => ({ ...prev, audioUrl: url }));
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }
  }, [ex.audioKey, ex.audioUrl]);

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  async function handleAudioUpload(file: File) {
    setUploadingAudio(true);
    setAudioError('');
    try {
      const contentType = file.type || 'audio/mpeg';
      const { uploadUrl, key } = await getAudioUploadUrl(file.name, contentType);
      const putRes = await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': contentType }, body: file });
      if (!putRes.ok) throw new Error(`Upload failed (${putRes.status}).`);
      const signedUrl = await getListeningPreviewUrl(key);
      setEx((prev) => ({ ...prev, audioKey: key, audioUrl: signedUrl, audioFileName: file.name }));
      onNotify('success', `Uploaded "${file.name}".`);
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'Audio upload failed.');
    } finally {
      setUploadingAudio(false);
    }
  }

  function updateTable(nextTable: TableGridData) {
    setEx((prev) => ({
      ...prev,
      table: nextTable,
      questions: syncQuestionsWithTable(nextTable, prev.questions),
    }));
  }

  function nextBlankNumber(): number {
    const nums = extractTableBlankNumbers(ex.table);
    return nums.length ? Math.max(...nums) + 1 : 1;
  }

  function handleSave(targetStatus: 'draft' | 'published') {
    if (targetStatus === 'published') {
      setShowValidation(true);
      if (!validation.validForPublish) {
        onNotify('error', validation.errors[0] ?? 'Fix validation errors before publishing.');
        return;
      }
    }
    setPendingStatus(targetStatus);
    const payload: TableCompletionExercise = { ...ex, status: targetStatus };
    startTransition(async () => {
      try {
        const res = await saveTableCompletionExercise(payload);
        if (!res.ok) {
          onNotify('error', res.error);
          return;
        }
        const saved = { ...res.exercise, audioUrl: ex.audioUrl };
        setEx(saved);
        setSavedSnapshot(JSON.stringify(saved));
        setShowValidation(false);
        onSaved(saved);
        onNotify('success', targetStatus === 'published' ? 'Table Completion published.' : 'Draft saved.');
      } catch (err) {
        onNotify('error', err instanceof Error ? err.message : 'Failed to save.');
      } finally {
        setPendingStatus(null);
      }
    });
  }

  function applyQuickTranscript(action: 'append' | 'replace') {
    const lines = quickTranscriptText.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return;
    const added = lines.map((line) => {
      const idx = line.indexOf(':');
      if (idx > 0 && idx < 32) {
        return { id: uid('tr'), speaker: line.slice(0, idx).trim(), text: line.slice(idx + 1).trim() };
      }
      return { id: uid('tr'), speaker: 'Speaker', text: line };
    });
    setEx((prev) => ({ ...prev, transcript: action === 'replace' ? added : [...prev.transcript, ...added] }));
    setQuickTranscriptText('');
    setQuickTranscriptOpen(false);
  }

  return (
    <div className="space-y-6 pb-16">
      <div className="sticky top-0 z-30 -mx-6 border-b bg-background/90 px-6 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/75 lg:-mx-10 lg:px-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => (isDirty ? setConfirmDiscard(true) : onBack())}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3 text-sm font-medium hover:bg-muted"
            >
              <ArrowLeft className="size-4" aria-hidden /> Exercises
            </button>
            <span className="rounded-md bg-muted px-2.5 py-1 font-mono text-xs font-semibold">
              {ex.exerciseCode || 'TC'}
            </span>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              Table Completion
            </span>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                ex.status === 'published'
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
              }`}
            >
              {ex.status === 'published' ? 'Published' : 'Draft'}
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
              <FileJson className="size-4" aria-hidden /> Import JSON / Text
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
              {isPending && pendingStatus === 'draft' ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
              Save Draft
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleSave('published')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {isPending && pendingStatus === 'published' ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
              Publish
            </button>
          </div>
        </div>
      </div>

      {showValidation && !validation.validForPublish && (
        <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <div className="flex items-start gap-2.5">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div>
              <p className="font-semibold">Fix these issues before publishing:</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs">
                {validation.errors.map((err, i) => <li key={i}>{err}</li>)}
              </ul>
            </div>
          </div>
        </div>
      )}

      {validation.warnings.length > 0 && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <ul className="space-y-0.5">{validation.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
          </div>
        </div>
      )}

      {mode === 'preview' ? (
        <TableStudentPreview exercise={ex} />
      ) : (
        <>
          <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_9rem_8rem_8rem_7rem]">
              <Field label="Exercise Title" htmlFor="tc-title">
                <input id="tc-title" value={ex.title} onChange={(e) => setEx((p) => ({ ...p, title: e.target.value }))} placeholder="e.g. Volunteer Roles at the City Marathon" className={inputClass} />
              </Field>
              <Field label="Code / ID" htmlFor="tc-code">
                <input id="tc-code" value={ex.exerciseCode} onChange={(e) => setEx((p) => ({ ...p, exerciseCode: e.target.value }))} placeholder="TC_M4" className={inputClass} />
              </Field>
              <Field label="Level" htmlFor="tc-level">
                <select id="tc-level" value={ex.level} onChange={(e) => setEx((p) => ({ ...p, level: e.target.value as ListeningDifficulty }))} className={inputClass}>
                  <option value="Easy">Easy</option><option value="Medium">Medium</option><option value="Hard">Hard</option>
                </select>
              </Field>
              <Field label="Section" htmlFor="tc-section">
                <select id="tc-section" value={ex.section} onChange={(e) => setEx((p) => ({ ...p, section: e.target.value as ListeningSection }))} className={inputClass}>
                  <option value="Part 1">Part 1</option><option value="Part 2">Part 2</option><option value="Part 3">Part 3</option><option value="Part 4">Part 4</option>
                </select>
              </Field>
              <Field label="Max Words" htmlFor="tc-wordlimit">
                <select id="tc-wordlimit" value={ex.wordLimit} onChange={(e) => setEx((p) => ({ ...p, wordLimit: Number(e.target.value) || 2 }))} className={inputClass}>
                  <option value={1}>1 word</option><option value={2}>2 words</option><option value={3}>3 words</option><option value={4}>4 words</option>
                </select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Context" htmlFor="tc-context">
                <input id="tc-context" value={ex.context} onChange={(e) => setEx((p) => ({ ...p, context: e.target.value }))} className={inputClass} />
              </Field>
              <Field label="Instructions" htmlFor="tc-instructions">
                <input id="tc-instructions" value={ex.instructions} onChange={(e) => setEx((p) => ({ ...p, instructions: e.target.value }))} className={inputClass} />
              </Field>
            </div>

            <div className="rounded-xl border bg-background p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary"><Volume2 className="size-4" aria-hidden /></span>
                  <div>
                    <p className="text-sm font-medium">Audio Recording</p>
                    <p className="text-xs text-muted-foreground">{ex.audioFileName ? `File: ${ex.audioFileName}` : 'MP3, WAV, M4A, or OGG'}</p>
                  </div>
                </div>
                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border bg-card px-3 text-xs font-medium hover:bg-muted">
                  {uploadingAudio ? <LoaderCircle className="size-3.5 animate-spin" aria-hidden /> : <Upload className="size-3.5" aria-hidden />}
                  {uploadingAudio ? 'Uploading…' : ex.audioKey ? 'Replace Audio' : 'Upload Audio'}
                  <input type="file" accept="audio/mpeg,audio/mp3,audio/wav,audio/mp4,audio/ogg,.mp3,.wav,.m4a,.ogg" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleAudioUpload(f); }} />
                </label>
              </div>
              {ex.audioUrl && <audio controls src={ex.audioUrl} className="mt-3 w-full" />}
              {audioError && <p className="mt-2 text-xs text-destructive">{audioError}</p>}
            </div>
          </section>

          {/* Table Grid Builder */}
          <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold">Table Grid Editor</h2>
                <p className="text-xs text-muted-foreground">
                  Click any cell and press <strong>+ Insert ({nextBlankNumber()}) ______</strong> to add a numbered blank.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const n = nextBlankNumber();
                    const r = activeCell?.r ?? ex.table.rows.length - 1;
                    const c = activeCell?.c ?? ex.table.columns.length - 1;
                    const nextRows = ex.table.rows.map((row, ri) =>
                      ri === r ? row.map((cell, ci) => (ci === c ? `${cell} (${n}) ______`.trim() : cell)) : row,
                    );
                    updateTable({ ...ex.table, rows: nextRows });
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border bg-background px-2.5 text-xs font-medium text-primary hover:bg-muted"
                >
                  + Insert ({nextBlankNumber()}) ______
                </button>
                <button
                  type="button"
                  onClick={() => updateTable({ ...ex.table, rows: [...ex.table.rows, ex.table.columns.map(() => '')] })}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border bg-background px-2.5 text-xs font-medium hover:bg-muted"
                >
                  <Plus className="size-3.5" aria-hidden /> Row
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateTable({
                      columns: [...ex.table.columns, `Column ${ex.table.columns.length + 1}`],
                      rows: ex.table.rows.map((r) => [...r, '']),
                    })
                  }
                  className="inline-flex h-8 items-center gap-1 rounded-lg border bg-background px-2.5 text-xs font-medium hover:bg-muted"
                >
                  <Plus className="size-3.5" aria-hidden /> Column
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full text-xs">
                <thead className="border-b bg-muted/40">
                  <tr>
                    {ex.table.columns.map((col, ci) => (
                      <th key={ci} className="p-2">
                        <div className="flex items-center gap-1">
                          <input
                            value={col}
                            onChange={(e) =>
                              updateTable({
                                ...ex.table,
                                columns: ex.table.columns.map((c, idx) => (idx === ci ? e.target.value : c)),
                              })
                            }
                            className="h-8 w-full rounded border border-transparent bg-transparent px-2 font-semibold outline-none focus:border-input focus:bg-background"
                          />
                          {ex.table.columns.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                updateTable({
                                  columns: ex.table.columns.filter((_, idx) => idx !== ci),
                                  rows: ex.table.rows.map((r) => r.filter((_, idx) => idx !== ci)),
                                })
                              }
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="size-3" aria-hidden />
                            </button>
                          )}
                        </div>
                      </th>
                    ))}
                    <th className="w-9" />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {ex.table.rows.map((row, ri) => (
                    <tr key={ri}>
                      {row.map((cell, ci) => (
                        <td key={ci} className="p-2 align-top">
                          <input
                            value={cell}
                            onFocus={() => setActiveCell({ r: ri, c: ci })}
                            onChange={(e) =>
                              updateTable({
                                ...ex.table,
                                rows: ex.table.rows.map((rw, rIdx) =>
                                  rIdx === ri ? rw.map((cl, cIdx) => (cIdx === ci ? e.target.value : cl)) : rw,
                                ),
                              })
                            }
                            placeholder="Cell text or (1) ______"
                            className="h-8 w-full min-w-32 rounded border border-input bg-background px-2 text-xs outline-none focus-visible:border-ring"
                          />
                        </td>
                      ))}
                      <td className="p-2 align-middle">
                        <button
                          type="button"
                          disabled={ex.table.rows.length <= 1}
                          onClick={() =>
                            updateTable({ ...ex.table, rows: ex.table.rows.filter((_, rIdx) => rIdx !== ri) })
                          }
                          className="text-muted-foreground hover:text-destructive disabled:opacity-35"
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
            {/* Answer Key */}
            <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-3">
              <div>
                <h2 className="text-base font-semibold">Blank Answer Key ({ex.questions.length})</h2>
                <p className="text-xs text-muted-foreground">Auto-synced with numbered blanks in your table.</p>
              </div>
              <div className="space-y-2.5">
                {ex.questions.map((q, idx) => {
                  const cleanAns = q.answers.map((a) => a.trim()).filter(Boolean);
                  const maxWordsFound = cleanAns.length ? Math.max(...cleanAns.map(countWords)) : 0;
                  const exceeds = maxWordsFound > ex.wordLimit;
                  return (
                    <div key={q.id} className="rounded-xl border bg-background p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex h-6 min-w-6 items-center justify-center rounded-md bg-primary/10 px-1.5 text-xs font-bold text-primary">
                          ({q.n})
                        </span>
                        {cleanAns.length > 0 && (
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${exceeds ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300' : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'}`}>
                            {maxWordsFound} {maxWordsFound === 1 ? 'word' : 'words'}
                          </span>
                        )}
                      </div>
                      <input
                        value={q.prompt}
                        onChange={(e) =>
                          setEx((p) => ({
                            ...p,
                            questions: p.questions.map((item, i) => (i === idx ? { ...item, prompt: e.target.value } : item)),
                          }))
                        }
                        placeholder="Prompt description (e.g. Marshal: start time)"
                        className={smallInput}
                      />
                      <input
                        value={q.answers.join(', ')}
                        onChange={(e) =>
                          setEx((p) => ({
                            ...p,
                            questions: p.questions.map((item, i) =>
                              i === idx ? { ...item, answers: e.target.value.split(',').map((s) => s.trimStart()) } : item,
                            ),
                          }))
                        }
                        placeholder="Accepted answers (comma-separated, e.g. 7.30, 7:30)"
                        className={smallInput}
                      />
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Transcript */}
            <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold">Audio Transcript</h2>
                  <p className="text-xs text-muted-foreground">{ex.transcript.length} turns</p>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickTranscriptOpen((v) => !v)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border bg-background px-2.5 text-xs font-medium text-primary hover:bg-muted"
                >
                  <Zap className="size-3.5" aria-hidden /> Quick Paste
                </button>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={ex.transcriptVisibleToStudents}
                  onChange={(e) => setEx((p) => ({ ...p, transcriptVisibleToStudents: e.target.checked }))}
                  className="size-4 rounded border-input"
                />
                Allow students to view transcript during practice
              </label>

              {quickTranscriptOpen && (
                <div className="rounded-xl border bg-muted/30 p-3.5 space-y-2.5">
                  <textarea
                    rows={4}
                    value={quickTranscriptText}
                    onChange={(e) => setQuickTranscriptText(e.target.value)}
                    placeholder="Coordinator: Thanks for volunteering!"
                    className="w-full rounded-lg border border-input bg-background p-2.5 font-mono text-xs outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => applyQuickTranscript('append')} className="h-8 rounded-lg border bg-background px-3 text-xs font-medium hover:bg-muted">Append</button>
                    <button type="button" onClick={() => applyQuickTranscript('replace')} className="h-8 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90">Replace All</button>
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                {ex.transcript.map((turn, idx) => (
                  <div key={turn.id} className="rounded-xl border bg-background p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        value={turn.speaker}
                        onChange={(e) =>
                          setEx((p) => ({
                            ...p,
                            transcript: p.transcript.map((t, i) => (i === idx ? { ...t, speaker: e.target.value } : t)),
                          }))
                        }
                        placeholder="Speaker"
                        className="h-7 w-44 rounded border border-input bg-muted/40 px-2 text-xs font-semibold outline-none"
                      />
                      <button type="button" onClick={() => setEx((p) => ({ ...p, transcript: p.transcript.filter((_, i) => i !== idx) }))} className="text-muted-foreground hover:text-destructive">
                        <Trash2 className="size-3.5" aria-hidden />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={turn.text}
                      onChange={(e) =>
                        setEx((p) => ({
                          ...p,
                          transcript: p.transcript.map((t, i) => (i === idx ? { ...t, text: e.target.value } : t)),
                        }))
                      }
                      placeholder="Spoken line…"
                      className="w-full rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring"
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  setEx((p) => ({
                    ...p,
                    transcript: [...p.transcript, { id: uid('tr'), speaker: p.transcript[p.transcript.length - 1]?.speaker || 'Speaker', text: '' }],
                  }))
                }
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed text-xs font-medium text-muted-foreground hover:bg-muted/40"
              >
                <Plus className="size-3.5" aria-hidden /> Add Transcript Turn
              </button>
            </section>
          </div>
        </>
      )}

      <TableImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onApply={(imported) => {
          setEx((prev) => ({
            ...imported,
            id: prev.id,
            status: prev.status,
            audioKey: prev.audioKey || imported.audioKey,
            audioUrl: prev.audioUrl || imported.audioUrl,
          }));
          setShowValidation(false);
          onNotify('success', `Imported "${imported.title || imported.exerciseCode}" with ${imported.questions.length} blanks.`);
        }}
      />

      {confirmDiscard && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setConfirmDiscard(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl border bg-card p-6 text-card-foreground shadow-xl">
            <h3 className="text-base font-semibold">Discard unsaved changes?</h3>
            <p className="mt-2 text-sm text-muted-foreground">You have unsaved edits. Going back now will discard them.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDiscard(false)} className="h-9 rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted">Keep editing</button>
              <button type="button" onClick={() => { setConfirmDiscard(false); onBack(); }} className="h-9 rounded-lg bg-destructive px-4 text-sm font-medium text-white hover:bg-destructive/90">Discard</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
