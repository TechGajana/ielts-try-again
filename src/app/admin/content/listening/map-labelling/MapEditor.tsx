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
  ImageIcon,
  LoaderCircle,
  MapPin,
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
  sortedSharedOptionEntries,
  uid,
  validateListeningMap,
  type ListeningMapExercise,
} from '@/lib/listening-map';
import { getAudioUploadUrl, getListeningPreviewUrl, getMapUploadUrl } from '../actions';
import { saveListeningMapExercise } from '../map-actions';
import MapImportModal from './MapImportModal';
import MapStudentPreview from './MapStudentPreview';

const smallInput =
  'h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40';

export default function MapEditor({
  initialExercise,
  onSaved,
  onBack,
  onNotify,
}: {
  initialExercise: ListeningMapExercise;
  onSaved: (saved: ListeningMapExercise) => void;
  onBack: () => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}) {
  const [ex, setEx] = useState<ListeningMapExercise>(initialExercise);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(initialExercise));
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [importOpen, setImportOpen] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [uploadingAudio, setUploadingAudio] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [uploadingMap, setUploadingMap] = useState(false);
  const [mapError, setMapError] = useState('');
  const [activePinQ, setActivePinQ] = useState<number | null>(null);
  const [quickQuestionsOpen, setQuickQuestionsOpen] = useState(false);
  const [quickQuestionsText, setQuickQuestionsText] = useState('');
  const [quickTranscriptOpen, setQuickTranscriptOpen] = useState(false);
  const [quickTranscriptText, setQuickTranscriptText] = useState('');
  const [pendingStatus, setPendingStatus] = useState<'draft' | 'published' | null>(null);
  const [isPending, startTransition] = useTransition();

  const isDirty = useMemo(() => JSON.stringify(ex) !== savedSnapshot, [ex, savedSnapshot]);
  const validation = useMemo(() => validateListeningMap(ex), [ex]);
  const optionEntries = useMemo(() => sortedSharedOptionEntries(ex.sharedOptions), [ex.sharedOptions]);

  const usageByLetter = useMemo(() => {
    const map = new Map<string, number[]>();
    for (const q of ex.questions) {
      for (const l of q.answers) {
        map.set(l, [...(map.get(l) ?? []), q.n]);
      }
    }
    return map;
  }, [ex.questions]);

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
    if (ex.mapKey && !ex.imageUrl) {
      let active = true;
      getListeningPreviewUrl(ex.mapKey)
        .then((url) => {
          if (active) setEx((prev) => ({ ...prev, imageUrl: url }));
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }
  }, [ex.mapKey, ex.imageUrl]);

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
      setEx((prev) => ({ ...prev, audioKey: key, audioUrl: signedUrl, audioFileName: file.name }));
      onNotify('success', `Uploaded "${file.name}".`);
    } catch (err) {
      setAudioError(err instanceof Error ? err.message : 'Audio upload failed.');
    } finally {
      setUploadingAudio(false);
    }
  }

  async function handleMapUpload(file: File) {
    setUploadingMap(true);
    setMapError('');
    try {
      const contentType = file.type || 'image/png';
      const { uploadUrl, key } = await getMapUploadUrl(file.name, contentType);
      const putRes = await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': contentType },
        body: file,
      });
      if (!putRes.ok) throw new Error(`Upload failed (${putRes.status}).`);
      const signedUrl = await getListeningPreviewUrl(key);
      setEx((prev) => ({ ...prev, mapKey: key, imageUrl: signedUrl, imageFileName: file.name }));
      onNotify('success', `Uploaded map "${file.name}".`);
    } catch (err) {
      setMapError(err instanceof Error ? err.message : 'Map upload failed.');
    } finally {
      setUploadingMap(false);
    }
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
    const payload: ListeningMapExercise = { ...ex, status: targetStatus };
    startTransition(async () => {
      try {
        const res = await saveListeningMapExercise(payload);
        if (!res.ok) {
          onNotify('error', res.error);
          return;
        }
        const saved = { ...res.exercise, audioUrl: ex.audioUrl, imageUrl: ex.imageUrl };
        setEx(saved);
        setSavedSnapshot(JSON.stringify(saved));
        setShowValidation(false);
        onSaved(saved);
        onNotify('success', targetStatus === 'published' ? 'Map Labelling published.' : 'Draft saved.');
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
      const cleaned = line.replace(/^\d+\s*[.):\-–—]\s+/, '');
      const [promptPart, ansPart] = cleaned.split('|').map((s) => s.trim());
      return {
        id: uid('mp'),
        n: start + i,
        prompt: promptPart,
        answers: ansPart ? [ansPart.toUpperCase()] : [],
      };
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
              {ex.exerciseCode || 'MP'}
            </span>
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              Plan / Map / Diagram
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
        <MapStudentPreview exercise={ex} />
      ) : (
        <>
          {/* Metadata & Audio */}
          <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_9rem_8rem_8rem]">
              <Field label="Exercise Title" htmlFor="mp-title">
                <input
                  id="mp-title"
                  value={ex.title}
                  onChange={(e) => setEx((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g. Pinewood Campsite"
                  className={inputClass}
                />
              </Field>
              <Field label="Code / ID" htmlFor="mp-code">
                <input
                  id="mp-code"
                  value={ex.exerciseCode}
                  onChange={(e) => setEx((p) => ({ ...p, exerciseCode: e.target.value }))}
                  placeholder="MP_M4"
                  className={inputClass}
                />
              </Field>
              <Field label="Level" htmlFor="mp-level">
                <select
                  id="mp-level"
                  value={ex.level}
                  onChange={(e) => setEx((p) => ({ ...p, level: e.target.value as ListeningDifficulty }))}
                  className={inputClass}
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </Field>
              <Field label="Section" htmlFor="mp-section">
                <select
                  id="mp-section"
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
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Context" htmlFor="mp-context">
                <input
                  id="mp-context"
                  value={ex.context}
                  onChange={(e) => setEx((p) => ({ ...p, context: e.target.value }))}
                  placeholder="You will hear a campsite owner giving information..."
                  className={inputClass}
                />
              </Field>
              <Field label="Instructions" htmlFor="mp-instructions">
                <input
                  id="mp-instructions"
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
          <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr] lg:items-start">
            {/* Left: Map Image + Shared Options Bank */}
            <div className="space-y-6">
              <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold">Plan / Map / Diagram Image</h2>
                    <p className="text-xs text-muted-foreground">
                      {ex.imageFileName ? `File: ${ex.imageFileName}` : 'PNG, JPG, or WEBP'}
                    </p>
                  </div>
                  {ex.imageUrl && (
                    <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border bg-background px-2.5 text-xs font-medium hover:bg-muted">
                      <Upload className="size-3" aria-hidden /> Replace
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleMapUpload(f);
                        }}
                      />
                    </label>
                  )}
                </div>

                {ex.imageUrl ? (
                  <div className="space-y-2">
                    {activePinQ && (
                      <p className="text-xs font-medium text-primary">
                        Click anywhere on the map to place optional pin for Question {activePinQ}.
                      </p>
                    )}
                    <div
                      className="relative inline-block w-full overflow-hidden rounded-xl border bg-background"
                      onClick={(e) => {
                        if (!activePinQ) return;
                        const rect = e.currentTarget.getBoundingClientRect();
                        const x = +(((e.clientX - rect.left) / rect.width) * 100).toFixed(1);
                        const y = +(((e.clientY - rect.top) / rect.height) * 100).toFixed(1);
                        setEx((prev) => ({
                          ...prev,
                          questions: prev.questions.map((q) =>
                            q.n === activePinQ ? { ...q, x, y } : q,
                          ),
                        }));
                        setActivePinQ(null);
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- signed R2 URL */}
                      <img
                        src={ex.imageUrl}
                        alt={ex.title || 'Plan or map'}
                        className="block max-h-96 w-full object-contain"
                      />
                      {ex.questions.map((q) =>
                        typeof q.x === 'number' && typeof q.y === 'number' ? (
                          <span
                            key={q.id}
                            style={{ left: `${q.x}%`, top: `${q.y}%` }}
                            className="absolute flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-primary text-[11px] font-bold text-primary-foreground shadow"
                          >
                            {q.n}
                          </span>
                        ) : null,
                      )}
                    </div>
                  </div>
                ) : (
                  <label
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const f = e.dataTransfer.files?.[0];
                      if (f) void handleMapUpload(f);
                    }}
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed bg-muted/20 p-8 text-center transition-colors hover:border-primary/50 hover:bg-muted/40"
                  >
                    {uploadingMap ? (
                      <LoaderCircle className="size-7 animate-spin text-primary" aria-hidden />
                    ) : (
                      <ImageIcon className="size-7 text-muted-foreground" aria-hidden />
                    )}
                    <span className="mt-2 text-sm font-medium">
                      {uploadingMap ? 'Uploading map…' : 'Drop map/diagram image or click to upload'}
                    </span>
                    <span className="mt-1 text-xs text-muted-foreground">PNG, JPG, WEBP</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleMapUpload(f);
                      }}
                    />
                  </label>
                )}
                {mapError && <p className="text-xs text-destructive">{mapError}</p>}
              </section>

              {/* Shared Options Bank (A-L) */}
              <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold">Shared Map Letters ({optionEntries.length})</h3>
                    <p className="text-xs text-muted-foreground">
                      Optional descriptions for letters printed on the map (leave blank if letters are on the image).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setEx((p) => {
                        const nextLetter = letterFromIndex(optionEntries.length);
                        return { ...p, sharedOptions: { ...p.sharedOptions, [nextLetter]: '' } };
                      })
                    }
                    className="inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium hover:bg-muted"
                  >
                    <Plus className="size-3.5" aria-hidden /> Add {letterFromIndex(optionEntries.length)}
                  </button>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {optionEntries.map(([letter, text]) => {
                    const usedIn = usageByLetter.get(letter) ?? [];
                    return (
                      <div key={letter} className="flex items-center gap-2 rounded-xl border bg-background p-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold">
                          {letter}
                        </span>
                        <input
                          value={text}
                          onChange={(e) =>
                            setEx((p) => ({
                              ...p,
                              sharedOptions: { ...p.sharedOptions, [letter]: e.target.value },
                            }))
                          }
                          placeholder="Optional label"
                          className="h-7 min-w-0 flex-1 bg-transparent px-1 text-xs outline-none"
                        />
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            usedIn.length
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {usedIn.length ? usedIn.map((n) => `Q${n}`).join(',') : 'Unused'}
                        </span>
                        {optionEntries.length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              setEx((p) => {
                                const next = { ...p.sharedOptions };
                                delete next[letter];
                                return {
                                  ...p,
                                  sharedOptions: next,
                                  questions: p.questions.map((q) => ({
                                    ...q,
                                    answers: q.answers.filter((a) => a !== letter),
                                  })),
                                };
                              })
                            }
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-3" aria-hidden />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Right: Questions + Transcript */}
            <div className="space-y-6">
              <section className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold">Labelling Questions</h2>
                    <p className="text-xs text-muted-foreground">{ex.questions.length} items</p>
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
                      Paste one item per line: <code>1. reception | G</code>
                    </p>
                    <textarea
                      rows={4}
                      value={quickQuestionsText}
                      onChange={(e) => setQuickQuestionsText(e.target.value)}
                      placeholder={'1. reception | G\n2. shop | H\n3. shower block | I'}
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

                <div className="space-y-2.5">
                  {ex.questions.map((q, idx) => (
                    <div key={q.id} className="rounded-xl border bg-background p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex h-6 min-w-6 items-center justify-center rounded-md bg-primary/10 px-1.5 text-xs font-bold text-primary">
                          {q.n}
                        </span>
                        <div className="flex items-center gap-1">
                          {ex.imageUrl && (
                            <button
                              type="button"
                              onClick={() => setActivePinQ((curr) => (curr === q.n ? null : q.n))}
                              className={`inline-flex h-7 items-center gap-1 rounded border px-2 text-[11px] font-medium ${
                                activePinQ === q.n
                                  ? 'border-primary bg-primary text-primary-foreground'
                                  : 'hover:bg-muted'
                              }`}
                            >
                              <MapPin className="size-3" aria-hidden />
                              {typeof q.x === 'number' ? 'Reposition' : 'Pin'}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                              setEx((p) => {
                                const next = [...p.questions];
                                [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                return { ...p, questions: next.map((it, i) => ({ ...it, n: i + 1 })) };
                              })
                            }
                            className="flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-muted disabled:opacity-35"
                          >
                            <ArrowUp className="size-3.5" aria-hidden />
                          </button>
                          <button
                            type="button"
                            disabled={idx === ex.questions.length - 1}
                            onClick={() =>
                              setEx((p) => {
                                const next = [...p.questions];
                                [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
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
                                  .filter((_, i) => i !== idx)
                                  .map((it, i) => ({ ...it, n: i + 1 })),
                              }))
                            }
                            className="flex size-7 items-center justify-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-35"
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-2 sm:grid-cols-[1fr_8rem]">
                        <input
                          value={q.prompt}
                          onChange={(e) =>
                            setEx((p) => ({
                              ...p,
                              questions: p.questions.map((item, i) =>
                                i === idx ? { ...item, prompt: e.target.value } : item,
                              ),
                            }))
                          }
                          placeholder="Location / feature name…"
                          className={smallInput}
                        />
                        <select
                          value={q.answers[0] ?? ''}
                          onChange={(e) =>
                            setEx((p) => ({
                              ...p,
                              questions: p.questions.map((item, i) =>
                                i === idx ? { ...item, answers: e.target.value ? [e.target.value] : [] } : item,
                              ),
                            }))
                          }
                          className={smallInput}
                        >
                          <option value="">Letter…</option>
                          {optionEntries.map(([letter, text]) => (
                            <option key={letter} value={letter}>
                              {text ? `${letter} — ${text}` : letter}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setEx((p) => ({
                      ...p,
                      questions: [
                        ...p.questions,
                        { id: uid('mp'), n: p.questions.length + 1, prompt: '', answers: [] },
                      ],
                    }))
                  }
                  className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed text-xs font-medium text-muted-foreground hover:bg-muted/40"
                >
                  <Plus className="size-3.5" aria-hidden /> Add Label Question {ex.questions.length + 1}
                </button>
              </section>

              {/* Transcript */}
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
                    <textarea
                      rows={4}
                      value={quickTranscriptText}
                      onChange={(e) => setQuickTranscriptText(e.target.value)}
                      placeholder={'Camper: Hi, we just arrived.\nOwner: Reception is on your right.'}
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
          </div>
        </>
      )}

      <MapImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onApply={(imported) => {
          setEx((prev) => ({
            ...imported,
            id: prev.id,
            status: prev.status,
            mapKey: prev.mapKey || imported.mapKey,
            imageUrl: prev.imageUrl || imported.imageUrl,
            audioKey: prev.audioKey || imported.audioKey,
            audioUrl: prev.audioUrl || imported.audioUrl,
          }));
          setShowValidation(false);
          onNotify('success', `Imported "${imported.title || imported.exerciseCode}" with ${imported.questions.length} labels.`);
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
