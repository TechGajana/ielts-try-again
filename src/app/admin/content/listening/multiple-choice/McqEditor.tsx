'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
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
  letterFromIndex,
  sortedOptionEntries,
  uid,
  validateListeningMcq,
  type ListeningMcqExercise,
} from '@/lib/listening-mcq';
import { getAudioUploadUrl, getListeningPreviewUrl } from '../actions';
import { saveListeningMcqExercise } from '../mcq-actions';
import McqImportModal from './McqImportModal';
import McqStudentPreview from './McqStudentPreview';

const smallInput =
  'h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40';

export default function McqEditor({
  initialExercise,
  onSaved,
  onBack,
  onNotify,
}: {
  initialExercise: ListeningMcqExercise;
  onSaved: (saved: ListeningMcqExercise) => void;
  onBack: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [ex, setEx] = useState<ListeningMcqExercise>(initialExercise);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(initialExercise));
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [importOpen, setImportOpen] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [quickQuestionsOpen, setQuickQuestionsOpen] = useState(false);
  const [quickQuestionsText, setQuickQuestionsText] = useState('');
  const [quickTranscriptOpen, setQuickTranscriptOpen] = useState(false);
  const [quickTranscriptText, setQuickTranscriptText] = useState('');
  const [pendingStatus, setPendingStatus] = useState<'draft' | 'published' | null>(null);
  const [isPending, startTransition] = useTransition();

  const isDirty = useMemo(() => JSON.stringify(ex) !== savedSnapshot, [ex, savedSnapshot]);
  const validation = useMemo(() => validateListeningMcq(ex), [ex]);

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
      const putRes = await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': contentType },
        body: file,
      });
      if (!putRes.ok) throw new Error(`Upload failed (${putRes.status}).`);
      const signedUrl = await getListeningPreviewUrl(key);
      setEx((prev) => ({
        ...prev,
        audioKey: key,
        audioUrl: signedUrl,
        audioFileName: file.name,
      }));
      onNotify('success', `Uploaded "${file.name}".`);
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'Audio upload failed.');
    } finally {
      setUploadingAudio(false);
    }
  }

  function toggleAnswer(qIdx: number, letter: string) {
    setEx((prev) => ({
      ...prev,
      questions: prev.questions.map((q, i) => {
        if (i !== qIdx) return q;
        if (prev.selectionMode === 'single') {
          return { ...q, answers: [letter] };
        }
        const exists = q.answers.includes(letter);
        return {
          ...q,
          answers: exists ? q.answers.filter((l) => l !== letter) : [...q.answers, letter].sort(),
        };
      }),
    }));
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
    const payload: ListeningMcqExercise = { ...ex, status: targetStatus };
    startTransition(async () => {
      try {
        const res = await saveListeningMcqExercise(payload);
        if (!res.ok) {
          onNotify('error', res.error);
          return;
        }
        const savedWithUrl = { ...res.exercise, audioUrl: ex.audioUrl };
        setEx(savedWithUrl);
        setSavedSnapshot(JSON.stringify(savedWithUrl));
        setShowValidation(false);
        onSaved(savedWithUrl);
        onNotify('success', targetStatus === 'published' ? 'Multiple Choice published.' : 'Draft saved.');
      } catch (err) {
        onNotify('error', err instanceof Error ? err.message : 'Failed to save.');
      } finally {
        setPendingStatus(null);
      }
    });
  }

  function applyQuickQuestions(action: 'append' | 'replace') {
    const lines = quickQuestionsText.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return;
    const start = action === 'replace' ? 1 : ex.questions.length + 1;
    const added = lines.map((line, i) => {
      const parts = line.split('|').map((s) => s.trim());
      const prompt = (parts[0] ?? '').replace(/^\d+\s*[.):\-–—]\s+/, '');
      const optTexts = parts.slice(1, parts.length > 2 ? -1 : undefined);
      const last = parts.length > 2 ? parts[parts.length - 1].toUpperCase() : '';
      const options: Record<string, string> = {};
      (optTexts.length >= 2 ? optTexts : ['', '', '']).forEach((t, idx) => {
        options[letterFromIndex(idx)] = t;
      });
      const answers = last.split(/[\s,/]+/).filter((l) => /^[A-Z]$/.test(l));
      return { id: uid('mq'), n: start + i, prompt, options, answers };
    });
    setEx((prev) => ({
      ...prev,
      questions: action === 'replace' ? added : [...prev.questions, ...added],
    }));
    setQuickQuestionsText('');
    setQuickQuestionsOpen(false);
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
    setEx((prev) => ({
      ...prev,
      transcript: action === 'replace' ? added : [...prev.transcript, ...added],
    }));
    setQuickTranscriptText('');
    setQuickTranscriptOpen(false);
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
              <ArrowLeft className="size-4" aria-hidden /> Exercises
            </button>
            <span className="rounded-md bg-muted px-2.5 py-1 font-mono text-xs font-semibold">
              {ex.exerciseCode || 'MC'}
            </span>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              Multiple Choice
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

      {/* Validation */}
      {showValidation && !validation.validForPublish && (
        <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <div className="flex items-start gap-2.5">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div>
              <p className="font-semibold">Fix these issues before publishing:</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs">
                {validation.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {validation.warnings.length > 0 && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <ul className="space-y-0.5">
              {validation.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {mode === 'preview' ? (
        <McqStudentPreview exercise={ex} />
      ) : (
        <>
          {/* Metadata & Audio */}
          <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_9rem_8rem_8rem_auto]">
              <Field label="Exercise Title" htmlFor="mc-title">
                <input
                  id="mc-title"
                  value={ex.title}
                  onChange={(e) => setEx((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g. Sleep and Study"
                  className={inputClass}
                />
              </Field>
              <Field label="Code / ID" htmlFor="mc-code">
                <input
                  id="mc-code"
                  value={ex.exerciseCode}
                  onChange={(e) => setEx((p) => ({ ...p, exerciseCode: e.target.value }))}
                  placeholder="MC_M4"
                  className={inputClass}
                />
              </Field>
              <Field label="Level" htmlFor="mc-level">
                <select
                  id="mc-level"
                  value={ex.level}
                  onChange={(e) => setEx((p) => ({ ...p, level: e.target.value as ListeningDifficulty }))}
                  className={inputClass}
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </Field>
              <Field label="Section" htmlFor="mc-section">
                <select
                  id="mc-section"
                  value={ex.section}
                  onChange={(e) => setEx((p) => ({ ...p, section: e.target.value as ListeningSection }))}
                  className={inputClass}
                >
                  <option value="Part 1">Part 1</option>
                  <option value="Part 2">Part 2</option>
                  <option value="Part 3">Part 3</option>
                  <option value="Part 4">Part 4</option>
                </select>
              </Field>
              <div>
                <span className="mb-1.5 block text-sm font-medium">Selection</span>
                <div className="inline-flex h-11 items-center rounded-lg border bg-muted/40 p-1 text-xs">
                  {(
                    [
                      ['single', 'Single'],
                      ['multiple', 'Multi'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setEx((p) => ({ ...p, selectionMode: val }))}
                      className={`h-9 rounded-md px-2.5 font-medium ${
                        ex.selectionMode === val ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Context" htmlFor="mc-context">
                <input
                  id="mc-context"
                  value={ex.context}
                  onChange={(e) => setEx((p) => ({ ...p, context: e.target.value }))}
                  placeholder="You will hear a podcast host interviewing a sleep researcher..."
                  className={inputClass}
                />
              </Field>
              <Field label="Instructions" htmlFor="mc-instructions">
                <input
                  id="mc-instructions"
                  value={ex.instructions}
                  onChange={(e) => setEx((p) => ({ ...p, instructions: e.target.value }))}
                  className={inputClass}
                />
              </Field>
            </div>

            {/* Audio Uploader */}
            <div className="rounded-xl border bg-background p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Volume2 className="size-4" aria-hidden />
                  </span>
                  <div>
                    <p className="text-sm font-medium">Audio Recording</p>
                    <p className="text-xs text-muted-foreground">
                      {ex.audioFileName ? `File: ${ex.audioFileName}` : 'MP3, WAV, M4A, or OGG'}
                    </p>
                  </div>
                </div>
                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border bg-card px-3 text-xs font-medium hover:bg-muted">
                  {uploadingAudio ? (
                    <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
                  ) : (
                    <Upload className="size-3.5" aria-hidden />
                  )}
                  {uploadingAudio ? 'Uploading…' : ex.audioKey ? 'Replace Audio' : 'Upload Audio'}
                  <input
                    type="file"
                    accept="audio/mpeg,audio/mp3,audio/wav,audio/mp4,audio/ogg,.mp3,.wav,.m4a,.ogg"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleAudioUpload(f);
                    }}
                  />
                </label>
              </div>
              {ex.audioUrl && <audio controls src={ex.audioUrl} className="mt-3 w-full" />}
              {audioError && <p className="mt-2 text-xs text-destructive">{audioError}</p>}
            </div>
          </section>

          {/* Split Workspace */}
          <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr] lg:items-start">
            {/* Left: MCQ Question Cards */}
            <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold">Questions &amp; Options</h2>
                  <p className="text-xs text-muted-foreground">
                    Click an option letter badge (A, B, C…) to mark the correct answer.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickQuestionsOpen((v) => !v)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border bg-background px-2.5 text-xs font-medium text-primary hover:bg-muted"
                >
                  <Zap className="size-3.5" aria-hidden /> Quick Feed
                </button>
              </div>

              {quickQuestionsOpen && (
                <div className="rounded-xl border bg-muted/30 p-3.5 space-y-2.5">
                  <p className="text-xs text-muted-foreground">
                    Paste one question per line: <code>Prompt | Opt A | Opt B | Opt C | B</code>
                  </p>
                  <textarea
                    rows={4}
                    value={quickQuestionsText}
                    onChange={(e) => setQuickQuestionsText(e.target.value)}
                    placeholder="Dr Hale became interested because | sleep problems | students fell asleep | famous study | B"
                    className="w-full rounded-lg border border-input bg-background p-2.5 font-mono text-xs outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => applyQuickQuestions('append')}
                      className="h-8 rounded-lg border bg-background px-3 text-xs font-medium hover:bg-muted"
                    >
                      Append
                    </button>
                    <button
                      type="button"
                      onClick={() => applyQuickQuestions('replace')}
                      className="h-8 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                    >
                      Replace All
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {ex.questions.map((q, qIdx) => {
                  const entries = sortedOptionEntries(q.options);
                  return (
                    <div key={q.id} className="rounded-xl border bg-background p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex h-6 min-w-6 items-center justify-center rounded-md bg-primary/10 px-1.5 text-xs font-bold text-primary">
                          Question {q.n}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={qIdx === 0}
                            onClick={() =>
                              setEx((p) => {
                                const next = [...p.questions];
                                [next[qIdx - 1], next[qIdx]] = [next[qIdx], next[qIdx - 1]];
                                return { ...p, questions: next.map((it, i) => ({ ...it, n: i + 1 })) };
                              })
                            }
                            className="flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-muted disabled:opacity-35"
                          >
                            <ArrowUp className="size-3.5" aria-hidden />
                          </button>
                          <button
                            type="button"
                            disabled={qIdx === ex.questions.length - 1}
                            onClick={() =>
                              setEx((p) => {
                                const next = [...p.questions];
                                [next[qIdx + 1], next[qIdx]] = [next[qIdx], next[qIdx + 1]];
                                return { ...p, questions: next.map((it, i) => ({ ...it, n: i + 1 })) };
                              })
                            }
                            className="flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-muted disabled:opacity-35"
                          >
                            <ArrowDown className="size-3.5" aria-hidden />
                          </button>
                          <button
                            type="button"
                            disabled={ex.questions.length <= 1}
                            onClick={() =>
                              setEx((p) => ({
                                ...p,
                                questions: p.questions
                                  .filter((_, i) => i !== qIdx)
                                  .map((it, i) => ({ ...it, n: i + 1 })),
                              }))
                            }
                            className="flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-35"
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                          </button>
                        </div>
                      </div>

                      <input
                        value={q.prompt}
                        onChange={(e) =>
                          setEx((p) => ({
                            ...p,
                            questions: p.questions.map((item, i) =>
                              i === qIdx ? { ...item, prompt: e.target.value } : item,
                            ),
                          }))
                        }
                        placeholder="Question prompt or sentence stem…"
                        className={smallInput}
                      />

                      <div className="space-y-2">
                        {entries.map(([letter, text]) => {
                          const isCorrect = q.answers.includes(letter);
                          return (
                            <div key={letter} className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => toggleAnswer(qIdx, letter)}
                                title={isCorrect ? 'Correct answer' : 'Mark as correct'}
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition-colors ${
                                  isCorrect
                                    ? 'border-emerald-500 bg-emerald-500 text-white'
                                    : 'bg-muted/50 text-foreground hover:bg-muted'
                                }`}
                              >
                                {letter}
                              </button>
                              <input
                                value={text}
                                onChange={(e) =>
                                  setEx((p) => ({
                                    ...p,
                                    questions: p.questions.map((item, i) =>
                                      i === qIdx
                                        ? { ...item, options: { ...item.options, [letter]: e.target.value } }
                                        : item,
                                    ),
                                  }))
                                }
                                placeholder={`Option ${letter}…`}
                                className={smallInput}
                              />
                              {entries.length > 2 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEx((p) => ({
                                      ...p,
                                      questions: p.questions.map((item, i) => {
                                        if (i !== qIdx) return item;
                                        const remaining = entries
                                          .filter(([l]) => l !== letter)
                                          .map(([, txt]) => txt);
                                        const nextOpts: Record<string, string> = {};
                                        remaining.forEach((txt, idx) => {
                                          nextOpts[letterFromIndex(idx)] = txt;
                                        });
                                        return {
                                          ...item,
                                          options: nextOpts,
                                          answers: item.answers.filter((a) => a !== letter),
                                        };
                                      }),
                                    }))
                                  }
                                  className="text-muted-foreground hover:text-destructive"
                                >
                                  <Trash2 className="size-3.5" aria-hidden />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setEx((p) => ({
                            ...p,
                            questions: p.questions.map((item, i) =>
                              i === qIdx
                                ? {
                                    ...item,
                                    options: {
                                      ...item.options,
                                      [letterFromIndex(entries.length)]: '',
                                    },
                                  }
                                : item,
                            ),
                          }))
                        }
                        className="inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium hover:bg-muted"
                      >
                        <Plus className="size-3" aria-hidden /> Add Option {letterFromIndex(entries.length)}
                      </button>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() =>
                  setEx((p) => ({
                    ...p,
                    questions: [
                      ...p.questions,
                      { id: uid('mq'), n: p.questions.length + 1, prompt: '', options: { A: '', B: '', C: '' }, answers: [] },
                    ],
                  }))
                }
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed text-xs font-medium text-muted-foreground hover:bg-muted/40"
              >
                <Plus className="size-3.5" aria-hidden /> Add Question {ex.questions.length + 1}
              </button>
            </section>

            {/* Right: Dialogue Transcript */}
            <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold">Dialogue Transcript</h2>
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
                  <p className="text-xs text-muted-foreground">
                    Paste dialogue lines formatted as <code>Speaker: Dialogue text</code>
                  </p>
                  <textarea
                    rows={5}
                    value={quickTranscriptText}
                    onChange={(e) => setQuickTranscriptText(e.target.value)}
                    placeholder={'Host: Welcome back to Study Smart.\nDr Hale: Thanks for having me.'}
                    className="w-full rounded-lg border border-input bg-background p-2.5 font-mono text-xs outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => applyQuickTranscript('append')}
                      className="h-8 rounded-lg border bg-background px-3 text-xs font-medium hover:bg-muted"
                    >
                      Append
                    </button>
                    <button
                      type="button"
                      onClick={() => applyQuickTranscript('replace')}
                      className="h-8 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                    >
                      Replace All
                    </button>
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
                            transcript: p.transcript.map((t, i) =>
                              i === idx ? { ...t, speaker: e.target.value } : t,
                            ),
                          }))
                        }
                        placeholder="Speaker"
                        className="h-7 w-44 rounded border border-input bg-muted/40 px-2 text-xs font-semibold outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setEx((p) => ({
                            ...p,
                            transcript: p.transcript.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={turn.text}
                      onChange={(e) =>
                        setEx((p) => ({
                          ...p,
                          transcript: p.transcript.map((t, i) =>
                            i === idx ? { ...t, text: e.target.value } : t,
                          ),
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
                    transcript: [
                      ...p.transcript,
                      {
                        id: uid('tr'),
                        speaker:
                          p.transcript.length >= 2
                            ? p.transcript[p.transcript.length - 2].speaker
                            : `Speaker ${p.transcript.length + 1}`,
                        text: '',
                      },
                    ],
                  }))
                }
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed text-xs font-medium text-muted-foreground hover:bg-muted/40"
              >
                <Plus className="size-3.5" aria-hidden /> Add Dialogue Turn
              </button>
            </section>
          </div>
        </>
      )}

      <McqImportModal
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
          onNotify('success', `Imported "${imported.title || imported.exerciseCode}" with ${imported.questions.length} questions.`);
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
              You have unsaved edits. Going back now will discard them.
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
