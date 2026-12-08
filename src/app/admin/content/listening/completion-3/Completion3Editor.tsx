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
  countWords,
  extractBlankNumbersFromStrings,
  uid,
  validateCompletion3,
  type Completion3Exercise,
} from '@/lib/listening-completion-3';
import { getAudioUploadUrl, getListeningPreviewUrl } from '../actions';
import { saveCompletion3Exercise } from '../completion-3-actions';
import Completion3ImportModal from './Completion3ImportModal';
import Completion3StudentPreview from './Completion3StudentPreview';

const smallInput =
  'h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40';

export default function Completion3Editor({
  initialExercise,
  onSaved,
  onBack,
  onNotify,
}: {
  initialExercise: Completion3Exercise;
  onSaved: (saved: Completion3Exercise) => void;
  onBack: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [ex, setEx] = useState<Completion3Exercise>(initialExercise);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(initialExercise));
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [importOpen, setImportOpen] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [quickSentenceOpen, setQuickSentenceOpen] = useState(false);
  const [quickSentenceText, setQuickSentenceText] = useState('');
  const [quickTranscriptOpen, setQuickTranscriptOpen] = useState(false);
  const [quickTranscriptText, setQuickTranscriptText] = useState('');
  const [pendingStatus, setPendingStatus] = useState<'draft' | 'published' | null>(null);
  const [isPending, startTransition] = useTransition();

  const isDirty = useMemo(() => JSON.stringify(ex) !== savedSnapshot, [ex, savedSnapshot]);
  const validation = useMemo(() => validateCompletion3(ex), [ex]);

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

  function syncQuestionsFromTokens(sources: string[], prevQuestions: Completion3Exercise['questions']) {
    const nums = extractBlankNumbersFromStrings(sources);
    const byNum = new Map(prevQuestions.map((q) => [q.n, q]));
    return nums.map((n) => byNum.get(n) ?? { id: uid('c3q'), n, prompt: `Blank ${n}`, answers: [] });
  }

  function nextBlankNum(sources: string[]): number {
    const nums = extractBlankNumbersFromStrings(sources);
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
    const payload: Completion3Exercise = { ...ex, status: targetStatus };
    startTransition(async () => {
      try {
        const res = await saveCompletion3Exercise(payload);
        if (!res.ok) {
          onNotify('error', res.error);
          return;
        }
        const saved = { ...res.exercise, audioUrl: ex.audioUrl };
        setEx(saved);
        setSavedSnapshot(JSON.stringify(saved));
        setShowValidation(false);
        onSaved(saved);
        onNotify('success', targetStatus === 'published' ? `${ex.questionType} published.` : 'Draft saved.');
      } catch (err) {
        onNotify('error', err instanceof Error ? err.message : 'Failed to save.');
      } finally {
        setPendingStatus(null);
      }
    });
  }

  function applyQuickSentences(action: 'append' | 'replace') {
    const lines = quickSentenceText.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return;
    const start = action === 'replace' ? 1 : ex.questions.length + 1;
    const added = lines.map((line, i) => {
      const cleaned = line.replace(/^\d+\s*[.):\-–—]\s+/, '');
      const [promptPart, ansPart] = cleaned.split('|').map((s) => s.trim());
      return {
        id: uid('c3q'),
        n: start + i,
        prompt: promptPart,
        answers: ansPart ? ansPart.split('/').map((s) => s.trim()).filter(Boolean) : [],
      };
    });
    setEx((prev) => ({
      ...prev,
      questions: action === 'replace' ? added : [...prev.questions, ...added],
    }));
    setQuickSentenceText('');
    setQuickSentenceOpen(false);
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
      {/* Sticky Top Bar */}
      <div className="sticky top-0 z-30 -mx-6 border-b bg-background/90 px-6 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/75 lg:-mx-10 lg:px-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" onClick={() => (isDirty ? setConfirmDiscard(true) : onBack())} className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3 text-sm font-medium hover:bg-muted">
              <ArrowLeft className="size-4" aria-hidden /> Exercises
            </button>
            <span className="rounded-md bg-muted px-2.5 py-1 font-mono text-xs font-semibold">{ex.exerciseCode}</span>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">{ex.questionType}</span>
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${ex.status === 'published' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'}`}>
              {ex.status === 'published' ? 'Published' : 'Draft'}
            </span>
            {isDirty && <span className="rounded-full bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-700 dark:text-blue-400">Unsaved</span>}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setImportOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3 text-sm font-medium hover:bg-muted">
              <FileJson className="size-4" aria-hidden /> Import JSON / Text
            </button>
            <button type="button" onClick={() => setMode((m) => (m === 'edit' ? 'preview' : 'edit'))} className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium ${mode === 'preview' ? 'border-primary bg-primary/10 text-primary' : 'bg-background hover:bg-muted'}`}>
              {mode === 'preview' ? <><Pencil className="size-4" aria-hidden /> Editor</> : <><Eye className="size-4" aria-hidden /> Live Preview</>}
            </button>
            <button type="button" disabled={isPending} onClick={() => handleSave('draft')} className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-3.5 text-sm font-medium hover:bg-muted disabled:opacity-60">
              {isPending && pendingStatus === 'draft' ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />} Save Draft
            </button>
            <button type="button" disabled={isPending} onClick={() => handleSave('published')} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
              {isPending && pendingStatus === 'published' ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />} Publish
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
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs">{validation.errors.map((err, i) => <li key={i}>{err}</li>)}</ul>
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
        <Completion3StudentPreview exercise={ex} />
      ) : (
        <>
          <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_9rem_8rem_8rem_7rem]">
              <Field label="Exercise Title" htmlFor="c3-title">
                <input id="c3-title" value={ex.title} onChange={(e) => setEx((p) => ({ ...p, title: e.target.value }))} className={inputClass} />
              </Field>
              <Field label="Code / ID" htmlFor="c3-code">
                <input id="c3-code" value={ex.exerciseCode} onChange={(e) => setEx((p) => ({ ...p, exerciseCode: e.target.value }))} className={inputClass} />
              </Field>
              <Field label="Level" htmlFor="c3-level">
                <select id="c3-level" value={ex.level} onChange={(e) => setEx((p) => ({ ...p, level: e.target.value as ListeningDifficulty }))} className={inputClass}>
                  <option value="Easy">Easy</option><option value="Medium">Medium</option><option value="Hard">Hard</option>
                </select>
              </Field>
              <Field label="Section" htmlFor="c3-section">
                <select id="c3-section" value={ex.section} onChange={(e) => setEx((p) => ({ ...p, section: e.target.value as ListeningSection }))} className={inputClass}>
                  <option value="Part 1">Part 1</option><option value="Part 2">Part 2</option><option value="Part 3">Part 3</option><option value="Part 4">Part 4</option>
                </select>
              </Field>
              <Field label="Max Words" htmlFor="c3-wordlimit">
                <select id="c3-wordlimit" value={ex.wordLimit} onChange={(e) => setEx((p) => ({ ...p, wordLimit: Number(e.target.value) || 2 }))} className={inputClass}>
                  <option value={1}>1 word</option><option value={2}>2 words</option><option value={3}>3 words</option><option value={4}>4 words</option>
                </select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Context" htmlFor="c3-context">
                <input id="c3-context" value={ex.context} onChange={(e) => setEx((p) => ({ ...p, context: e.target.value }))} className={inputClass} />
              </Field>
              <Field label="Instructions" htmlFor="c3-instructions">
                <input id="c3-instructions" value={ex.instructions} onChange={(e) => setEx((p) => ({ ...p, instructions: e.target.value }))} className={inputClass} />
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

          <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:items-start">
            {/* Left Column: Type-specific Builder */}
            <div className="space-y-6">
              {ex.questionType === 'Flow-Chart Completion' && (
                <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold">Flow-Chart Steps</h2>
                      <p className="text-xs text-muted-foreground">{ex.flow.length} sequential steps</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const n = nextBlankNum(ex.flow);
                        const nextFlow = [...ex.flow, `New step with (${n}) ______`];
                        setEx((p) => ({ ...p, flow: nextFlow, questions: syncQuestionsFromTokens(nextFlow, p.questions) }));
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium hover:bg-muted"
                    >
                      <Plus className="size-3.5" aria-hidden /> Add Step
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {ex.flow.map((step, idx) => (
                      <div key={idx} className="rounded-xl border bg-background p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">Step {idx + 1}</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                const n = nextBlankNum(ex.flow);
                                const nextFlow = ex.flow.map((s, i) => (i === idx ? `${s.trimEnd()} (${n}) ______`.trim() : s));
                                setEx((p) => ({ ...p, flow: nextFlow, questions: syncQuestionsFromTokens(nextFlow, p.questions) }));
                              }}
                              className="rounded border px-2 py-0.5 text-[11px] font-medium hover:bg-muted"
                            >
                              + Insert ({nextBlankNum(ex.flow)}) ______
                            </button>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => {
                                const nextFlow = [...ex.flow];
                                [nextFlow[idx - 1], nextFlow[idx]] = [nextFlow[idx], nextFlow[idx - 1]];
                                setEx((p) => ({ ...p, flow: nextFlow }));
                              }}
                              className="flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-muted disabled:opacity-35"
                            >
                              <ArrowUp className="size-3.5" aria-hidden />
                            </button>
                            <button
                              type="button"
                              disabled={idx === ex.flow.length - 1}
                              onClick={() => {
                                const nextFlow = [...ex.flow];
                                [nextFlow[idx + 1], nextFlow[idx]] = [nextFlow[idx], nextFlow[idx + 1]];
                                setEx((p) => ({ ...p, flow: nextFlow }));
                              }}
                              className="flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-muted disabled:opacity-35"
                            >
                              <ArrowDown className="size-3.5" aria-hidden />
                            </button>
                            <button
                              type="button"
                              disabled={ex.flow.length <= 1}
                              onClick={() => {
                                const nextFlow = ex.flow.filter((_, i) => i !== idx);
                                setEx((p) => ({ ...p, flow: nextFlow, questions: syncQuestionsFromTokens(nextFlow, p.questions) }));
                              }}
                              className="flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-35"
                            >
                              <Trash2 className="size-3.5" aria-hidden />
                            </button>
                          </div>
                        </div>
                        <input
                          value={step}
                          onChange={(e) => {
                            const nextFlow = ex.flow.map((s, i) => (i === idx ? e.target.value : s));
                            setEx((p) => ({ ...p, flow: nextFlow, questions: syncQuestionsFromTokens(nextFlow, p.questions) }));
                          }}
                          className={smallInput}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {ex.questionType === 'Summary Completion' && (
                <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold">Summary Passage</h2>
                      <p className="text-xs text-muted-foreground">Use <code>(1) ______</code>, <code>(2) ______</code> for blanks.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const n = nextBlankNum([ex.summaryText]);
                        const nextSummary = `${ex.summaryText.trimEnd()} (${n}) ______`.trim();
                        setEx((p) => ({ ...p, summaryText: nextSummary, questions: syncQuestionsFromTokens([nextSummary], p.questions) }));
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium text-primary hover:bg-muted"
                    >
                      + Insert ({nextBlankNum([ex.summaryText])}) ______
                    </button>
                  </div>
                  <textarea
                    rows={8}
                    value={ex.summaryText}
                    onChange={(e) => {
                      const nextSummary = e.target.value;
                      setEx((p) => ({ ...p, summaryText: nextSummary, questions: syncQuestionsFromTokens([nextSummary], p.questions) }));
                    }}
                    className="w-full rounded-xl border border-input bg-background p-3 text-sm leading-relaxed outline-none focus-visible:border-ring"
                  />
                </section>
              )}

              {/* Questions & Answer Key */}
              <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold">
                      {ex.questionType === 'Sentence Completion'
                        ? 'Sentences & Answers'
                        : ex.questionType === 'Short Answer Questions'
                          ? 'Questions & Answers'
                          : 'Blank Answer Key'}{' '}
                      ({ex.questions.length})
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {ex.questionType === 'Sentence Completion'
                        ? 'Each sentence has a ______ blank and accepted answers.'
                        : ex.questionType === 'Short Answer Questions'
                          ? 'Direct questions with accepted short-answer variants.'
                          : 'Auto-synced with numbered blanks above.'}
                    </p>
                  </div>
                  {(ex.questionType === 'Sentence Completion' ||
                    ex.questionType === 'Short Answer Questions') && (
                    <button
                      type="button"
                      onClick={() => setQuickSentenceOpen((v) => !v)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border bg-background px-2.5 text-xs font-medium text-primary hover:bg-muted"
                    >
                      <Zap className="size-3.5" aria-hidden /> Quick Feed
                    </button>
                  )}
                </div>

                {quickSentenceOpen &&
                  (ex.questionType === 'Sentence Completion' ||
                    ex.questionType === 'Short Answer Questions') && (
                  <div className="rounded-xl border bg-muted/30 p-3.5 space-y-2.5">
                    <p className="text-xs text-muted-foreground">
                      Paste one item per line: <code>Question or sentence | answer1 / answer2</code>
                    </p>
                    <textarea
                      rows={4}
                      value={quickSentenceText}
                      onChange={(e) => setQuickSentenceText(e.target.value)}
                      placeholder={
                        ex.questionType === 'Short Answer Questions'
                          ? '1. What was the main reason for building the metro? | traffic congestion\n2. How long was the first line? | 6 / six'
                          : '1. The farm is on the roof of a former ______. | car factory\n2. Most crops grow in ______. | coconut fibre'
                      }
                      className="w-full rounded-lg border border-input bg-background p-2.5 font-mono text-xs outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => applyQuickSentences('append')} className="h-8 rounded-lg border bg-background px-3 text-xs font-medium hover:bg-muted">Append</button>
                      <button type="button" onClick={() => applyQuickSentences('replace')} className="h-8 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90">Replace All</button>
                    </div>
                  </div>
                )}

                <div className="space-y-2.5">
                  {ex.questions.map((q, idx) => {
                    const cleanAns = q.answers.map((a) => a.trim()).filter(Boolean);
                    const maxWordsFound = cleanAns.length ? Math.max(...cleanAns.map(countWords)) : 0;
                    const exceeds = maxWordsFound > ex.wordLimit;
                    return (
                      <div key={q.id} className="rounded-xl border bg-background p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="flex h-6 min-w-6 items-center justify-center rounded-md bg-primary/10 px-1.5 text-xs font-bold text-primary">
                              {q.n}
                            </span>
                            {cleanAns.length > 0 && (
                              <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${exceeds ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300' : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'}`}>
                                {maxWordsFound} {maxWordsFound === 1 ? 'word' : 'words'}
                              </span>
                            )}
                          </div>
                          {(ex.questionType === 'Sentence Completion' ||
                            ex.questionType === 'Short Answer Questions') && (
                            <div className="flex items-center gap-1">
                              {ex.questionType === 'Sentence Completion' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEx((p) => ({
                                      ...p,
                                      questions: p.questions.map((item, i) =>
                                        i === idx ? { ...item, prompt: `${item.prompt.trimEnd()} ______`.trim() } : item,
                                      ),
                                    }))
                                  }
                                  className="rounded border px-2 py-0.5 text-[11px] font-medium hover:bg-muted"
                                >
                                  + Blank
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={ex.questions.length <= 1}
                                onClick={() =>
                                  setEx((p) => ({
                                    ...p,
                                    questions: p.questions.filter((_, i) => i !== idx).map((it, i) => ({ ...it, n: i + 1 })),
                                  }))
                                }
                                className="text-muted-foreground hover:text-destructive disabled:opacity-35"
                              >
                                <Trash2 className="size-3.5" aria-hidden />
                              </button>
                            </div>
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
                          placeholder={
                            ex.questionType === 'Sentence Completion'
                              ? 'Sentence with ______…'
                              : ex.questionType === 'Short Answer Questions'
                                ? 'Question prompt…'
                                : 'Short prompt hint'
                          }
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
                          placeholder="Accepted answers (comma-separated)"
                          className={smallInput}
                        />
                      </div>
                    );
                  })}
                </div>

                {(ex.questionType === 'Sentence Completion' ||
                  ex.questionType === 'Short Answer Questions') && (
                  <button
                    type="button"
                    onClick={() =>
                      setEx((p) => ({
                        ...p,
                        questions: [...p.questions, { id: uid('c3q'), n: p.questions.length + 1, prompt: '', answers: [] }],
                      }))
                    }
                    className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed text-xs font-medium text-muted-foreground hover:bg-muted/40"
                  >
                    <Plus className="size-3.5" aria-hidden /> Add{' '}
                    {ex.questionType === 'Short Answer Questions' ? 'Question' : 'Sentence'} {ex.questions.length + 1}
                  </button>
                )}
              </section>
            </div>

            {/* Right Column: Transcript */}
            <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold">Audio Transcript</h2>
                  <p className="text-xs text-muted-foreground">{ex.transcript.length} turns</p>
                </div>
                <button type="button" onClick={() => setQuickTranscriptOpen((v) => !v)} className="inline-flex h-8 items-center gap-1 rounded-lg border bg-background px-2.5 text-xs font-medium text-primary hover:bg-muted">
                  <Zap className="size-3.5" aria-hidden /> Quick Paste
                </button>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium">
                <input type="checkbox" checked={ex.transcriptVisibleToStudents} onChange={(e) => setEx((p) => ({ ...p, transcriptVisibleToStudents: e.target.checked }))} className="size-4 rounded border-input" />
                Allow students to view transcript during practice
              </label>

              {quickTranscriptOpen && (
                <div className="rounded-xl border bg-muted/30 p-3.5 space-y-2.5">
                  <textarea rows={4} value={quickTranscriptText} onChange={(e) => setQuickTranscriptText(e.target.value)} placeholder="Speaker: Dialogue text" className="w-full rounded-lg border border-input bg-background p-2.5 font-mono text-xs outline-none" />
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
                        onChange={(e) => setEx((p) => ({ ...p, transcript: p.transcript.map((t, i) => (i === idx ? { ...t, speaker: e.target.value } : t)) }))}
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
                      onChange={(e) => setEx((p) => ({ ...p, transcript: p.transcript.map((t, i) => (i === idx ? { ...t, text: e.target.value } : t)) }))}
                      placeholder="Spoken line…"
                      className="w-full rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring"
                    />
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setEx((p) => ({ ...p, transcript: [...p.transcript, { id: uid('tr'), speaker: p.transcript[p.transcript.length - 1]?.speaker || 'Speaker', text: '' }] }))}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed text-xs font-medium text-muted-foreground hover:bg-muted/40"
              >
                <Plus className="size-3.5" aria-hidden /> Add Transcript Turn
              </button>
            </section>
          </div>
        </>
      )}

      <Completion3ImportModal
        open={importOpen}
        questionType={ex.questionType}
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
