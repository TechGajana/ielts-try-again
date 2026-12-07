'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ImageIcon,
  LoaderCircle,
  MapPin,
  Plus,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getDiagramKeyUploadUrl, getDiagramPreviewUrl } from '../actions';
import {
  countIeltsWords,
  formatHeadingNumeral,
  getStructuredBlankNumbers,
  letterFromIndex,
  uid,
  WORD_LIMIT_PRESETS,
  type CompletionItem,
  type CompletionStructuredPayload,
  type CompletionSubMode,
  type NumberingStyle,
  type PassageData,
  type QuestionSetPayload,
} from '@/lib/reading-workspace';

const smallInput =
  'h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40';

function WordCountBadge({ answers, maxWords }: { answers: string[]; maxWords: number }) {
  const clean = answers.map((a) => a.trim()).filter(Boolean);
  if (clean.length === 0) return null;
  const maxFound = Math.max(...clean.map(countIeltsWords));
  const exceeds = maxFound > maxWords;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums ${
        exceeds
          ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
          : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
      }`}
    >
      {exceeds && <AlertTriangle className="size-3" aria-hidden />}
      {maxFound} {maxFound === 1 ? 'word' : 'words'} {exceeds ? `(limit ${maxWords})` : 'OK'}
    </span>
  );
}

function syncStructuredAnswers(
  payload: CompletionStructuredPayload,
): CompletionStructuredPayload['answers'] {
  const nums = getStructuredBlankNumbers(payload);
  const existing = new Map(payload.answers.map((a) => [a.number, a]));
  return nums.map((n) => existing.get(n) ?? { number: n, acceptedAnswers: [] });
}

export default function QuestionBuilderPane({
  passage,
  questionSet,
  onChange,
}: {
  passage: PassageData;
  questionSet: QuestionSetPayload;
  onChange: (next: QuestionSetPayload) => void;
}) {
  const [activeCell, setActiveCell] = useState<{ r: number; c: number } | null>(null);
  const [uploadingDiagram, setUploadingDiagram] = useState(false);
  const [diagramError, setDiagramError] = useState('');
  const [diagramZoom, setDiagramZoom] = useState(1);
  const [activePinNumber, setActivePinNumber] = useState<number | null>(null);
  const paragraphLabels = useMemo(
    () => passage.paragraphs.map((p) => p.label.trim().toUpperCase()).filter(Boolean),
    [passage.paragraphs],
  );

  /* ───────────────────────────── 0. MCQ BUILDER ───────────────────────────── */
  if (questionSet.type === 'mcq') {
    const toggleCorrect = (qIdx: number, letter: string) => {
      onChange({
        ...questionSet,
        questions: questionSet.questions.map((q, i) => {
          if (i !== qIdx) return q;
          if (questionSet.selectionMode === 'single') {
            return { ...q, correctLetters: [letter] };
          }
          const exists = q.correctLetters.includes(letter);
          return {
            ...q,
            correctLetters: exists
              ? q.correctLetters.filter((l) => l !== letter)
              : [...q.correctLetters, letter].sort(),
          };
        }),
      });
    };

    return (
      <div className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Multiple Choice Questions</h2>
            <p className="text-xs text-muted-foreground">
              Click an option letter badge to mark the correct answer{questionSet.selectionMode === 'multiple' ? 's' : ''}.
            </p>
          </div>
          <div className="inline-flex rounded-lg border bg-muted/40 p-0.5 text-xs">
            {(
              [
                ['single', 'Single (A–D)'],
                ['multiple', 'Multi-Select'],
              ] as const
            ).map(([modeVal, lbl]) => (
              <button
                key={modeVal}
                type="button"
                onClick={() => onChange({ ...questionSet, selectionMode: modeVal })}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  questionSet.selectionMode === modeVal
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {questionSet.questions.map((q, qIdx) => (
            <div key={q.id} className="rounded-xl border bg-background p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-primary">Question {q.number}</span>
                <button
                  type="button"
                  onClick={() =>
                    questionSet.questions.length > 1 &&
                    onChange({
                      ...questionSet,
                      questions: questionSet.questions
                        .filter((_, i) => i !== qIdx)
                        .map((item, i) => ({ ...item, number: i + 1 })),
                    })
                  }
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-3.5" aria-hidden />
                </button>
              </div>

              <input
                value={q.prompt}
                onChange={(e) =>
                  onChange({
                    ...questionSet,
                    questions: questionSet.questions.map((item, i) =>
                      i === qIdx ? { ...item, prompt: e.target.value } : item,
                    ),
                  })
                }
                placeholder="Question prompt or incomplete sentence stem…"
                className={smallInput}
              />

              <div className="space-y-2">
                {q.options.map((opt, oIdx) => {
                  const isCorrect = q.correctLetters.includes(opt.letter);
                  return (
                    <div key={opt.letter} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleCorrect(qIdx, opt.letter)}
                        title={isCorrect ? 'Correct answer' : 'Mark as correct'}
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition-colors ${
                          isCorrect
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : 'bg-muted/50 text-foreground hover:bg-muted'
                        }`}
                      >
                        {opt.letter}
                      </button>
                      <input
                        value={opt.text}
                        onChange={(e) =>
                          onChange({
                            ...questionSet,
                            questions: questionSet.questions.map((item, i) =>
                              i === qIdx
                                ? {
                                    ...item,
                                    options: item.options.map((o, j) =>
                                      j === oIdx ? { ...o, text: e.target.value } : o,
                                    ),
                                  }
                                : item,
                            ),
                          })
                        }
                        placeholder={`Option ${opt.letter}…`}
                        className={smallInput}
                      />
                      {q.options.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              ...questionSet,
                              questions: questionSet.questions.map((item, i) =>
                                i === qIdx
                                  ? {
                                      ...item,
                                      options: item.options
                                        .filter((_, j) => j !== oIdx)
                                        .map((o, j) => ({ ...o, letter: letterFromIndex(j) })),
                                    }
                                  : item,
                              ),
                            })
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

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...questionSet,
                      questions: questionSet.questions.map((item, i) =>
                        i === qIdx
                          ? {
                              ...item,
                              options: [
                                ...item.options,
                                { letter: letterFromIndex(item.options.length), text: '' },
                              ],
                            }
                          : item,
                      ),
                    })
                  }
                  className="inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium hover:bg-muted"
                >
                  <Plus className="size-3" aria-hidden /> Add Option
                </button>
                <input
                  value={q.relevantSection ?? ''}
                  onChange={(e) =>
                    onChange({
                      ...questionSet,
                      questions: questionSet.questions.map((item, i) =>
                        i === qIdx ? { ...item, relevantSection: e.target.value } : item,
                      ),
                    })
                  }
                  placeholder="Relevant section (opt.)"
                  className="h-7 w-44 rounded-md border border-input bg-background px-2 text-xs outline-none"
                />
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            onChange({
              ...questionSet,
              questions: [
                ...questionSet.questions,
                {
                  id: uid('mcq'),
                  number: questionSet.questions.length + 1,
                  prompt: '',
                  options: ['A', 'B', 'C', 'D'].map((letter) => ({ letter, text: '' })),
                  correctLetters: [],
                },
              ],
            })
          }
          className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed text-xs font-medium text-muted-foreground hover:bg-muted/40"
        >
          <Plus className="size-3.5" aria-hidden /> Add Question
        </button>
      </div>
    );
  }

  /* ───────────────────────── 0B. DIAGRAM LABELLING ───────────────────────── */
  if (questionSet.type === 'diagram_labelling') {
    const handleDiagramUpload = async (file: File) => {
      setUploadingDiagram(true);
      setDiagramError('');
      try {
        const contentType = file.type || 'image/png';
        const { uploadUrl, key } = await getDiagramKeyUploadUrl(file.name, contentType);
        const putRes = await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': contentType },
          body: file,
        });
        if (!putRes.ok) throw new Error(`Upload failed (${putRes.status}).`);
        const previewUrl = await getDiagramPreviewUrl(key);
        onChange({ ...questionSet, diagramKey: key, imageUrl: previewUrl, imageAlt: file.name });
      } catch (err) {
        setDiagramError(err instanceof Error ? err.message : 'Diagram upload failed.');
      } finally {
        setUploadingDiagram(false);
      }
    };

    return (
      <div className="space-y-5">
        {/* Image Upload & Pin Canvas */}
        <div className="rounded-2xl border bg-card p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold">Diagram Image</h2>
              <p className="text-xs text-muted-foreground">PNG, JPG, WEBP, or SVG.</p>
            </div>
            <div className="inline-flex rounded-lg border bg-muted/40 p-0.5 text-xs">
              {(
                [
                  ['static_list', 'Numbered List'],
                  ['interactive_pins', 'Interactive Pins'],
                ] as const
              ).map(([pm, lbl]) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => onChange({ ...questionSet, pinMode: pm })}
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    questionSet.pinMode === pm ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {questionSet.imageUrl ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDiagramZoom((z) => Math.max(0.75, +(z - 0.25).toFixed(2)))}
                    className="inline-flex h-7 items-center gap-1 rounded border px-2 hover:bg-muted"
                  >
                    <ZoomOut className="size-3.5" aria-hidden />
                  </button>
                  <span className="tabular-nums">{Math.round(diagramZoom * 100)}%</span>
                  <button
                    type="button"
                    onClick={() => setDiagramZoom((z) => Math.min(2, +(z + 0.25).toFixed(2)))}
                    className="inline-flex h-7 items-center gap-1 rounded border px-2 hover:bg-muted"
                  >
                    <ZoomIn className="size-3.5" aria-hidden />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border px-2.5 font-medium hover:bg-muted">
                    <Upload className="size-3" aria-hidden /> Replace
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleDiagramUpload(f);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => onChange({ ...questionSet, diagramKey: '', imageUrl: '' })}
                    className="inline-flex h-7 items-center gap-1 rounded border px-2.5 text-destructive hover:bg-destructive/10"
                  >
                    Remove
                  </button>
                </div>
              </div>

              {questionSet.pinMode === 'interactive_pins' && (
                <p className="text-xs text-primary">
                  {activePinNumber
                    ? `Click anywhere on the diagram to place Pin #${activePinNumber}.`
                    : 'Select a label below, then click the diagram to place its numbered pin.'}
                </p>
              )}

              <div className="overflow-auto rounded-xl border bg-muted/20 p-2">
                <div
                  className="relative inline-block origin-top-left"
                  style={{ transform: `scale(${diagramZoom})` }}
                  onClick={(e) => {
                    if (questionSet.pinMode !== 'interactive_pins' || !activePinNumber) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    const xPercent = +(((e.clientX - rect.left) / rect.width) * 100).toFixed(1);
                    const yPercent = +(((e.clientY - rect.top) / rect.height) * 100).toFixed(1);
                    onChange({
                      ...questionSet,
                      labels: questionSet.labels.map((l) =>
                        l.number === activePinNumber ? { ...l, xPercent, yPercent } : l,
                      ),
                    });
                    setActivePinNumber(null);
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- signed R2 URL */}
                  <img
                    src={questionSet.imageUrl}
                    alt={questionSet.imageAlt || 'Uploaded diagram'}
                    className="max-h-80 w-auto rounded-lg object-contain"
                  />
                  {questionSet.pinMode === 'interactive_pins' &&
                    questionSet.labels.map((lbl) =>
                      typeof lbl.xPercent === 'number' && typeof lbl.yPercent === 'number' ? (
                        <span
                          key={lbl.id}
                          style={{ left: `${lbl.xPercent}%`, top: `${lbl.yPercent}%` }}
                          className="absolute -translate-x-1/2 -translate-y-1/2 flex size-6 items-center justify-center rounded-full border-2 border-white bg-primary text-[11px] font-bold text-primary-foreground shadow"
                        >
                          {lbl.number}
                        </span>
                      ) : null,
                    )}
                </div>
              </div>
            </div>
          ) : (
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) void handleDiagramUpload(f);
              }}
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed bg-muted/20 p-8 text-center transition-colors hover:border-primary/50 hover:bg-muted/40"
            >
              {uploadingDiagram ? (
                <LoaderCircle className="size-7 animate-spin text-primary" aria-hidden />
              ) : (
                <ImageIcon className="size-7 text-muted-foreground" aria-hidden />
              )}
              <span className="mt-2 text-sm font-medium">
                {uploadingDiagram ? 'Uploading diagram…' : 'Drop diagram image here or click to upload'}
              </span>
              <span className="mt-1 text-xs text-muted-foreground">PNG, JPG, WEBP, SVG</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleDiagramUpload(f);
                }}
              />
            </label>
          )}

          {diagramError && <p className="text-xs text-destructive">{diagramError}</p>}
        </div>

        {/* Diagram Labels & Answers */}
        <div className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground">Word Limit Rule</label>
            <select
              value={questionSet.wordLimitRule}
              onChange={(e) => {
                const preset = WORD_LIMIT_PRESETS.find((p) => p.label === e.target.value);
                if (preset) {
                  onChange({
                    ...questionSet,
                    wordLimitRule: preset.label,
                    maxWords: preset.maxWords,
                    allowNumbers: preset.allowNumbers,
                  });
                }
              }}
              className={smallInput}
            >
              {WORD_LIMIT_PRESETS.map((p) => (
                <option key={p.label} value={p.label}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2.5">
            {questionSet.labels.map((lbl, idx) => (
              <div key={lbl.id} className="rounded-xl border bg-background p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 min-w-6 items-center justify-center rounded-md bg-primary/10 px-1.5 text-xs font-bold text-primary">
                      {lbl.number}
                    </span>
                    <WordCountBadge answers={lbl.acceptedAnswers} maxWords={questionSet.maxWords} />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {questionSet.pinMode === 'interactive_pins' && (
                      <button
                        type="button"
                        onClick={() =>
                          setActivePinNumber((curr) => (curr === lbl.number ? null : lbl.number))
                        }
                        className={`inline-flex h-7 items-center gap-1 rounded border px-2 text-[11px] font-medium ${
                          activePinNumber === lbl.number
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'hover:bg-muted'
                        }`}
                      >
                        <MapPin className="size-3" aria-hidden />
                        {typeof lbl.xPercent === 'number' ? `Pin (${lbl.xPercent}%, ${lbl.yPercent}%)` : 'Place Pin'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        questionSet.labels.length > 1 &&
                        onChange({
                          ...questionSet,
                          labels: questionSet.labels
                            .filter((_, i) => i !== idx)
                            .map((item, i) => ({ ...item, number: i + 1 })),
                        })
                      }
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                    </button>
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-[1fr_10rem]">
                  <input
                    value={lbl.acceptedAnswers.join(', ')}
                    onChange={(e) =>
                      onChange({
                        ...questionSet,
                        labels: questionSet.labels.map((item, i) =>
                          i === idx
                            ? { ...item, acceptedAnswers: e.target.value.split(',').map((s) => s.trimStart()) }
                            : item,
                        ),
                      })
                    }
                    placeholder="Accepted answer(s), comma-separated"
                    className={smallInput}
                  />
                  <input
                    value={lbl.hint ?? ''}
                    onChange={(e) =>
                      onChange({
                        ...questionSet,
                        labels: questionSet.labels.map((item, i) =>
                          i === idx ? { ...item, hint: e.target.value } : item,
                        ),
                      })
                    }
                    placeholder="Label hint (opt.)"
                    className={smallInput}
                  />
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              onChange({
                ...questionSet,
                labels: [
                  ...questionSet.labels,
                  { id: uid('dl'), number: questionSet.labels.length + 1, acceptedAnswers: [] },
                ],
              })
            }
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed text-xs font-medium text-muted-foreground hover:bg-muted/40"
          >
            <Plus className="size-3.5" aria-hidden /> Add Label {questionSet.labels.length + 1}
          </button>
        </div>
      </div>
    );
  }

  /* ───────────────────────── 1. MATCHING HEADINGS ───────────────────────── */
  if (questionSet.type === 'matching_headings') {
    const usage = new Map<string, string[]>();
    for (const p of passage.paragraphs) {
      const hId = questionSet.answers[p.label];
      if (hId) usage.set(hId, [...(usage.get(hId) ?? []), p.label]);
    }

    const changeStyle = (style: NumberingStyle) => {
      onChange({
        ...questionSet,
        numberingStyle: style,
        headings: questionSet.headings.map((h, i) => ({
          ...h,
          label: formatHeadingNumeral(i + 1, style),
        })),
      });
    };

    return (
      <div className="space-y-5">
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold">Headings Bank</h2>
              <p className="text-xs text-muted-foreground">
                {questionSet.headings.length} headings ·{' '}
                {Math.max(0, questionSet.headings.length - passage.paragraphs.length)} distractors
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border bg-muted/40 p-0.5 text-xs">
                {(
                  [
                    ['roman_lower', 'i, ii'],
                    ['roman_upper', 'I, II'],
                    ['numeric', '1, 2'],
                  ] as [NumberingStyle, string][]
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => changeStyle(val)}
                    className={`rounded-md px-2 py-1 font-medium ${
                      questionSet.numberingStyle === val
                        ? 'bg-background text-foreground shadow-xs'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...questionSet,
                    headings: [
                      ...questionSet.headings,
                      {
                        id: uid('hd'),
                        label: formatHeadingNumeral(questionSet.headings.length + 1, questionSet.numberingStyle),
                        text: '',
                      },
                    ],
                  })
                }
                className="inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium hover:bg-muted"
              >
                <Plus className="size-3.5" aria-hidden /> Add
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {questionSet.headings.map((h) => {
              const usedIn = usage.get(h.id) ?? [];
              const isDup = usedIn.length > 1;
              return (
                <div key={h.id} className="flex items-center gap-2 rounded-xl border bg-background p-2">
                  <span className="flex h-7 min-w-8 items-center justify-center rounded-md bg-muted px-2 text-xs font-semibold">
                    {h.label}
                  </span>
                  <input
                    value={h.text}
                    onChange={(e) =>
                      onChange({
                        ...questionSet,
                        headings: questionSet.headings.map((item) =>
                          item.id === h.id ? { ...item, text: e.target.value } : item,
                        ),
                      })
                    }
                    placeholder={`Heading ${h.label}…`}
                    className="h-8 min-w-0 flex-1 bg-transparent px-1 text-sm outline-none"
                  />
                  {isDup ? (
                    <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-destructive">
                      Dup ({usedIn.join(', ')})
                    </span>
                  ) : usedIn.length === 1 ? (
                    <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      Used (Para {usedIn[0]})
                    </span>
                  ) : (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                      Distractor
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const remaining = questionSet.headings
                        .filter((item) => item.id !== h.id)
                        .map((item, idx) => ({
                          ...item,
                          label: formatHeadingNumeral(idx + 1, questionSet.numberingStyle),
                        }));
                      const nextAns = { ...questionSet.answers };
                      for (const [k, v] of Object.entries(nextAns)) {
                        if (v === h.id) delete nextAns[k];
                      }
                      onChange({ ...questionSet, headings: remaining, answers: nextAns });
                    }}
                    aria-label={`Delete heading ${h.label}`}
                    className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold">Paragraph Answer Mapping</h3>
          <div className="space-y-2">
            {passage.paragraphs.map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-xl border bg-background px-3 py-2">
                <span className="w-20 shrink-0 text-xs font-semibold">Para {p.label}</span>
                <select
                  value={questionSet.answers[p.label] ?? ''}
                  onChange={(e) =>
                    onChange({
                      ...questionSet,
                      answers: { ...questionSet.answers, [p.label]: e.target.value },
                    })
                  }
                  className={smallInput}
                >
                  <option value="">Select heading…</option>
                  {questionSet.headings.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.label} — {h.text || '(Empty)'}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* ─────────────────────── 2. MATCHING SENTENCE ENDINGS ─────────────────────── */
  if (questionSet.type === 'matching_sentence_endings') {
    const usage = new Map<string, number[]>();
    for (const s of questionSet.stems) {
      if (s.correctEndingId) {
        usage.set(s.correctEndingId, [...(usage.get(s.correctEndingId) ?? []), s.number]);
      }
    }

    return (
      <div className="space-y-5">
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold">Sentence Endings Bank</h2>
              <p className="text-xs text-muted-foreground">
                {questionSet.endings.length} endings ·{' '}
                {Math.max(0, questionSet.endings.length - questionSet.stems.length)} distractors
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...questionSet,
                  endings: [
                    ...questionSet.endings,
                    { id: uid('en'), letter: letterFromIndex(questionSet.endings.length), text: '' },
                  ],
                })
              }
              className="inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium hover:bg-muted"
            >
              <Plus className="size-3.5" aria-hidden /> Add Ending
            </button>
          </div>
          <div className="space-y-2">
            {questionSet.endings.map((end) => {
              const used = usage.get(end.id) ?? [];
              return (
                <div key={end.id} className="flex items-center gap-2 rounded-xl border bg-background p-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold">
                    {end.letter}
                  </span>
                  <input
                    value={end.text}
                    onChange={(e) =>
                      onChange({
                        ...questionSet,
                        endings: questionSet.endings.map((item) =>
                          item.id === end.id ? { ...item, text: e.target.value } : item,
                        ),
                      })
                    }
                    placeholder={`Ending ${end.letter}…`}
                    className="h-8 min-w-0 flex-1 bg-transparent px-1 text-sm outline-none"
                  />
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      used.length
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {used.length ? `Used (${used.map((n) => `Q${n}`).join(', ')})` : 'Distractor'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const remaining = questionSet.endings
                        .filter((item) => item.id !== end.id)
                        .map((item, idx) => ({ ...item, letter: letterFromIndex(idx) }));
                      onChange({
                        ...questionSet,
                        endings: remaining,
                        stems: questionSet.stems.map((s) =>
                          s.correctEndingId === end.id ? { ...s, correctEndingId: '' } : s,
                        ),
                      });
                    }}
                    className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Sentence Stems &amp; Answers</h3>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...questionSet,
                  stems: [
                    ...questionSet.stems,
                    { id: uid('st'), number: questionSet.stems.length + 1, text: '', correctEndingId: '' },
                  ],
                })
              }
              className="inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium hover:bg-muted"
            >
              <Plus className="size-3.5" aria-hidden /> Add Stem
            </button>
          </div>
          <div className="space-y-3">
            {questionSet.stems.map((stem, idx) => (
              <div key={stem.id} className="rounded-xl border bg-background p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-primary">Question {stem.number}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...questionSet,
                        stems: questionSet.stems
                          .filter((_, i) => i !== idx)
                          .map((s, i) => ({ ...s, number: i + 1 })),
                      })
                    }
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </div>
                <input
                  value={stem.text}
                  onChange={(e) =>
                    onChange({
                      ...questionSet,
                      stems: questionSet.stems.map((s, i) => (i === idx ? { ...s, text: e.target.value } : s)),
                    })
                  }
                  placeholder="Sentence beginning…"
                  className={smallInput}
                />
                <div className="grid gap-2 sm:grid-cols-[1fr_10rem]">
                  <select
                    value={stem.correctEndingId}
                    onChange={(e) =>
                      onChange({
                        ...questionSet,
                        stems: questionSet.stems.map((s, i) =>
                          i === idx ? { ...s, correctEndingId: e.target.value } : s,
                        ),
                      })
                    }
                    className={smallInput}
                  >
                    <option value="">Select correct ending…</option>
                    {questionSet.endings.map((end) => (
                      <option key={end.id} value={end.id}>
                        {end.letter} — {end.text || '(Empty)'}
                      </option>
                    ))}
                  </select>
                  <input
                    value={stem.relevantSection ?? ''}
                    onChange={(e) =>
                      onChange({
                        ...questionSet,
                        stems: questionSet.stems.map((s, i) =>
                          i === idx ? { ...s, relevantSection: e.target.value } : s,
                        ),
                      })
                    }
                    placeholder="Section / note (opt.)"
                    className={smallInput}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* ───────────────────────── 3. MATCHING FEATURES ───────────────────────── */
  if (questionSet.type === 'matching_features') {
    const usage = new Map<string, number[]>();
    for (const s of questionSet.statements) {
      if (s.correctFeatureId) {
        usage.set(s.correctFeatureId, [...(usage.get(s.correctFeatureId) ?? []), s.number]);
      }
    }

    return (
      <div className="space-y-5">
        <div className="rounded-2xl border bg-card p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Features Bank</h2>
            <label className="inline-flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={questionSet.allowReuse}
                onChange={(e) => onChange({ ...questionSet, allowReuse: e.target.checked })}
                className="size-4 rounded border-input"
              />
              Allow reuse (NB: may use any letter more than once)
            </label>
          </div>

          <input
            value={questionSet.featureListTitle}
            onChange={(e) => onChange({ ...questionSet, featureListTitle: e.target.value })}
            placeholder="List title (e.g. List of Scientists)"
            className={smallInput}
          />

          <div className="space-y-2">
            {questionSet.features.map((ft) => {
              const used = usage.get(ft.id) ?? [];
              return (
                <div key={ft.id} className="flex items-center gap-2 rounded-xl border bg-background p-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold">
                    {ft.letter}
                  </span>
                  <input
                    value={ft.name}
                    onChange={(e) =>
                      onChange({
                        ...questionSet,
                        features: questionSet.features.map((item) =>
                          item.id === ft.id ? { ...item, name: e.target.value } : item,
                        ),
                      })
                    }
                    placeholder={`Feature ${ft.letter}…`}
                    className="h-8 min-w-0 flex-1 bg-transparent px-1 text-sm outline-none"
                  />
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      used.length
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {used.length ? `Used (${used.map((n) => `Q${n}`).join(', ')})` : 'Unused'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const remaining = questionSet.features
                        .filter((item) => item.id !== ft.id)
                        .map((item, idx) => ({ ...item, letter: letterFromIndex(idx) }));
                      onChange({
                        ...questionSet,
                        features: remaining,
                        statements: questionSet.statements.map((s) =>
                          s.correctFeatureId === ft.id ? { ...s, correctFeatureId: '' } : s,
                        ),
                      });
                    }}
                    className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </div>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...questionSet,
                features: [
                  ...questionSet.features,
                  { id: uid('ft'), letter: letterFromIndex(questionSet.features.length), name: '' },
                ],
              })
            }
            className="inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium hover:bg-muted"
          >
            <Plus className="size-3.5" aria-hidden /> Add Feature
          </button>
        </div>

        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Statements</h3>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...questionSet,
                  statements: [
                    ...questionSet.statements,
                    { id: uid('ms'), number: questionSet.statements.length + 1, text: '', correctFeatureId: '' },
                  ],
                })
              }
              className="inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium hover:bg-muted"
            >
              <Plus className="size-3.5" aria-hidden /> Add Statement
            </button>
          </div>
          <div className="space-y-3">
            {questionSet.statements.map((st, idx) => (
              <div key={st.id} className="rounded-xl border bg-background p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-primary">Statement {st.number}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...questionSet,
                        statements: questionSet.statements
                          .filter((_, i) => i !== idx)
                          .map((s, i) => ({ ...s, number: i + 1 })),
                      })
                    }
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </div>
                <input
                  value={st.text}
                  onChange={(e) =>
                    onChange({
                      ...questionSet,
                      statements: questionSet.statements.map((s, i) =>
                        i === idx ? { ...s, text: e.target.value } : s,
                      ),
                    })
                  }
                  placeholder="Statement text…"
                  className={smallInput}
                />
                <select
                  value={st.correctFeatureId}
                  onChange={(e) =>
                    onChange({
                      ...questionSet,
                      statements: questionSet.statements.map((s, i) =>
                        i === idx ? { ...s, correctFeatureId: e.target.value } : s,
                      ),
                    })
                  }
                  className={smallInput}
                >
                  <option value="">Select feature…</option>
                  {questionSet.features.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.letter} — {f.name || '(Empty)'}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* ──────────────────────── 4. MATCHING INFORMATION ──────────────────────── */
  if (questionSet.type === 'matching_information') {
    return (
      <div className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Information Statements</h2>
            <p className="text-xs text-muted-foreground">
              Synced paragraph labels: {paragraphLabels.join(', ') || 'None'}
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={questionSet.allowReuse}
              onChange={(e) => onChange({ ...questionSet, allowReuse: e.target.checked })}
              className="size-4 rounded border-input"
            />
            Allow reuse
          </label>
        </div>

        <div className="space-y-3">
          {questionSet.statements.map((st, idx) => (
            <div key={st.id} className="rounded-xl border bg-background p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-primary">Question {st.number}</span>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...questionSet,
                      statements: questionSet.statements
                        .filter((_, i) => i !== idx)
                        .map((s, i) => ({ ...s, number: i + 1 })),
                    })
                  }
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-3.5" aria-hidden />
                </button>
              </div>

              <input
                value={st.text}
                onChange={(e) =>
                  onChange({
                    ...questionSet,
                    statements: questionSet.statements.map((s, i) =>
                      i === idx ? { ...s, text: e.target.value } : s,
                    ),
                  })
                }
                placeholder="Information statement…"
                className={smallInput}
              />

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs text-muted-foreground">Paragraph:</span>
                {paragraphLabels.map((lbl) => {
                  const active = st.correctParagraphLabel === lbl;
                  return (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...questionSet,
                          statements: questionSet.statements.map((s, i) =>
                            i === idx ? { ...s, correctParagraphLabel: lbl } : s,
                          ),
                        })
                      }
                      className={`h-7 min-w-7 rounded-md px-2 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-primary text-primary-foreground'
                          : 'border bg-muted/40 text-foreground hover:bg-muted'
                      }`}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>

              <input
                value={st.keyInfoNote ?? ''}
                onChange={(e) =>
                  onChange({
                    ...questionSet,
                    statements: questionSet.statements.map((s, i) =>
                      i === idx ? { ...s, keyInfoNote: e.target.value } : s,
                    ),
                  })
                }
                placeholder="Key information / explanation note (optional)"
                className={smallInput}
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            onChange({
              ...questionSet,
              statements: [
                ...questionSet.statements,
                {
                  id: uid('mi'),
                  number: questionSet.statements.length + 1,
                  text: '',
                  correctParagraphLabel: '',
                  keyInfoNote: '',
                },
              ],
            })
          }
          className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed text-xs font-medium text-muted-foreground hover:bg-muted/40"
        >
          <Plus className="size-3.5" aria-hidden /> Add Statement
        </button>
      </div>
    );
  }

  /* ─────────────────────── 5. TRUE / FALSE / NOT GIVEN ─────────────────────── */
  if (questionSet.type === 'true_false_not_given') {
    const choices =
      questionSet.mode === 'TFNG' ? (['TRUE', 'FALSE', 'NOT GIVEN'] as const) : (['YES', 'NO', 'NOT GIVEN'] as const);

    return (
      <div className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Statements</h2>
          <div className="inline-flex rounded-lg border bg-muted/40 p-0.5 text-xs">
            {(
              [
                ['TFNG', 'TRUE / FALSE / NG'],
                ['YNNG', 'YES / NO / NG'],
              ] as const
            ).map(([m, lbl]) => (
              <button
                key={m}
                type="button"
                onClick={() =>
                  onChange({
                    ...questionSet,
                    mode: m,
                    statements: questionSet.statements.map((s) => ({ ...s, answer: '' as const })),
                  })
                }
                className={`rounded-md px-2.5 py-1 font-medium ${
                  questionSet.mode === m ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {questionSet.statements.map((st, idx) => (
            <div key={st.id} className="rounded-xl border bg-background p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-primary">Statement {st.number}</span>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...questionSet,
                      statements: questionSet.statements
                        .filter((_, i) => i !== idx)
                        .map((s, i) => ({ ...s, number: i + 1 })),
                    })
                  }
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="size-3.5" aria-hidden />
                </button>
              </div>
              <input
                value={st.text}
                onChange={(e) =>
                  onChange({
                    ...questionSet,
                    statements: questionSet.statements.map((s, i) =>
                      i === idx ? { ...s, text: e.target.value } : s,
                    ),
                  })
                }
                placeholder="Statement text…"
                className={smallInput}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-lg border bg-muted/40 p-0.5">
                  {choices.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...questionSet,
                          statements: questionSet.statements.map((s, i) =>
                            i === idx ? { ...s, answer: c } : s,
                          ),
                        })
                      }
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                        st.answer === c
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <input
                  value={st.relevantSection ?? ''}
                  onChange={(e) =>
                    onChange({
                      ...questionSet,
                      statements: questionSet.statements.map((s, i) =>
                        i === idx ? { ...s, relevantSection: e.target.value } : s,
                      ),
                    })
                  }
                  placeholder="Relevant section (opt.)"
                  className="h-8 w-44 rounded-lg border border-input bg-background px-2.5 text-xs outline-none"
                />
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            onChange({
              ...questionSet,
              statements: [
                ...questionSet.statements,
                { id: uid('tf'), number: questionSet.statements.length + 1, text: '', answer: '' },
              ],
            })
          }
          className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed text-xs font-medium text-muted-foreground hover:bg-muted/40"
        >
          <Plus className="size-3.5" aria-hidden /> Add Statement
        </button>
      </div>
    );
  }

  /* ──────────────── 6 & 7. SENTENCE COMPLETION & SHORT ANSWER ──────────────── */
  if (questionSet.type === 'sentence_completion' || questionSet.type === 'short_answer') {
    const updateItem = (idx: number, patch: Partial<CompletionItem>) => {
      onChange({
        ...questionSet,
        items: questionSet.items.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
      });
    };

    return (
      <div className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-muted-foreground">Word Limit Rule</label>
          <select
            value={questionSet.wordLimitRule}
            onChange={(e) => {
              const preset = WORD_LIMIT_PRESETS.find((p) => p.label === e.target.value);
              if (preset) {
                onChange({
                  ...questionSet,
                  wordLimitRule: preset.label,
                  maxWords: preset.maxWords,
                  allowNumbers: preset.allowNumbers,
                });
              }
            }}
            className={smallInput}
          >
            {WORD_LIMIT_PRESETS.map((p) => (
              <option key={p.label} value={p.label}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-3">
          {questionSet.items.map((item, idx) => (
            <div key={item.id} className="rounded-xl border bg-background p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-primary">Question {item.number}</span>
                  <WordCountBadge answers={item.acceptedAnswers} maxWords={questionSet.maxWords} />
                </div>
                <div className="flex items-center gap-2">
                  {questionSet.type === 'sentence_completion' && (
                    <button
                      type="button"
                      onClick={() =>
                        updateItem(idx, {
                          prompt: item.prompt ? `${item.prompt.trimEnd()} _____` : '_____',
                        })
                      }
                      className="rounded-md border px-2 py-0.5 text-[11px] font-medium hover:bg-muted"
                    >
                      + Insert Blank
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...questionSet,
                        items: questionSet.items
                          .filter((_, i) => i !== idx)
                          .map((it, i) => ({ ...it, number: i + 1 })),
                      })
                    }
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </div>
              </div>

              <input
                value={item.prompt}
                onChange={(e) => updateItem(idx, { prompt: e.target.value })}
                placeholder={
                  questionSet.type === 'sentence_completion'
                    ? 'Sentence with _____ blank…'
                    : 'Question prompt…'
                }
                className={smallInput}
              />

              <div className="grid gap-2 sm:grid-cols-[1fr_10rem]">
                <input
                  value={item.acceptedAnswers.join(', ')}
                  onChange={(e) =>
                    updateItem(idx, {
                      acceptedAnswers: e.target.value.split(',').map((s) => s.trimStart()),
                    })
                  }
                  placeholder="Accepted answers (comma-separated variants)"
                  className={smallInput}
                />
                <input
                  value={item.relevantSection ?? ''}
                  onChange={(e) => updateItem(idx, { relevantSection: e.target.value })}
                  placeholder="Relevant section"
                  className={smallInput}
                />
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            onChange({
              ...questionSet,
              items: [
                ...questionSet.items,
                {
                  id: uid(questionSet.type === 'sentence_completion' ? 'sc' : 'sa'),
                  number: questionSet.items.length + 1,
                  prompt: '',
                  acceptedAnswers: [],
                },
              ],
            })
          }
          className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed text-xs font-medium text-muted-foreground hover:bg-muted/40"
        >
          <Plus className="size-3.5" aria-hidden /> Add Question
        </button>
      </div>
    );
  }

  /* ─────────────── 8. SUMMARY / NOTE / TABLE / FLOW-CHART ─────────────── */
  const cs = questionSet;
  const nextBlankNumber = () => {
    const existing = getStructuredBlankNumbers(cs);
    return existing.length ? Math.max(...existing) + 1 : 1;
  };

  const updateStructured = (patch: Partial<CompletionStructuredPayload>) => {
    const updated = { ...cs, ...patch };
    updated.answers = syncStructuredAnswers(updated);
    onChange(updated);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border bg-card p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-lg border bg-muted/40 p-1 text-xs">
            {(
              [
                ['summary', 'Summary'],
                ['note', 'Note'],
                ['table', 'Table'],
                ['flowchart', 'Flow-Chart'],
              ] as [CompletionSubMode, string][]
            ).map(([sub, lbl]) => (
              <button
                key={sub}
                type="button"
                onClick={() => updateStructured({ subMode: sub })}
                className={`rounded-md px-2.5 py-1.5 font-medium ${
                  cs.subMode === sub ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <select
            value={cs.wordLimitRule}
            onChange={(e) => {
              const preset = WORD_LIMIT_PRESETS.find((p) => p.label === e.target.value);
              if (preset) {
                updateStructured({
                  wordLimitRule: preset.label,
                  maxWords: preset.maxWords,
                  allowNumbers: preset.allowNumbers,
                });
              }
            }}
            className="h-8 rounded-lg border border-input bg-background px-2 text-xs outline-none"
          >
            {WORD_LIMIT_PRESETS.map((p) => (
              <option key={p.label} value={p.label}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {(cs.subMode === 'summary' || cs.subMode === 'note') && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <input
                value={cs.summaryTitle}
                onChange={(e) => updateStructured({ summaryTitle: e.target.value })}
                placeholder={cs.subMode === 'summary' ? 'Summary title…' : 'Notes title…'}
                className={smallInput}
              />
              <button
                type="button"
                onClick={() => {
                  const n = nextBlankNumber();
                  updateStructured({ summaryBody: `${cs.summaryBody.trimEnd()} {{${n}}}` });
                }}
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border bg-background px-3 text-xs font-medium hover:bg-muted"
              >
                <Plus className="size-3.5" aria-hidden /> Insert Blank ({`{{${nextBlankNumber()}}}`})
              </button>
            </div>
            <textarea
              rows={7}
              value={cs.summaryBody}
              onChange={(e) => updateStructured({ summaryBody: e.target.value })}
              placeholder="Write summary or bulleted notes. Use {{1}}, {{2}} for blanks…"
              className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm leading-relaxed outline-none focus-visible:border-ring"
            />
          </div>
        )}

        {cs.subMode === 'table' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                value={cs.tableTitle}
                onChange={(e) => updateStructured({ tableTitle: e.target.value })}
                placeholder="Table title…"
                className={`${smallInput} max-w-xs`}
              />
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const n = nextBlankNumber();
                    const r = activeCell?.r ?? cs.tableRows.length - 1;
                    const c = activeCell?.c ?? cs.tableHeaders.length - 1;
                    const nextRows = cs.tableRows.map((row, ri) =>
                      ri === r ? row.map((cell, ci) => (ci === c ? `${cell} {{${n}}}`.trim() : cell)) : row,
                    );
                    updateStructured({ tableRows: nextRows });
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium hover:bg-muted"
                >
                  + Insert {`{{${nextBlankNumber()}}}`}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateStructured({
                      tableRows: [...cs.tableRows, cs.tableHeaders.map(() => '')],
                    })
                  }
                  className="inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium hover:bg-muted"
                >
                  + Row
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateStructured({
                      tableHeaders: [...cs.tableHeaders, `Col ${cs.tableHeaders.length + 1}`],
                      tableRows: cs.tableRows.map((r) => [...r, '']),
                    })
                  }
                  className="inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium hover:bg-muted"
                >
                  + Col
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full text-xs">
                <thead className="border-b bg-muted/40">
                  <tr>
                    {cs.tableHeaders.map((h, ci) => (
                      <th key={ci} className="p-1.5">
                        <input
                          value={h}
                          onChange={(e) =>
                            updateStructured({
                              tableHeaders: cs.tableHeaders.map((hdr, idx) =>
                                idx === ci ? e.target.value : hdr,
                              ),
                            })
                          }
                          className="h-7 w-full rounded border border-transparent bg-transparent px-1.5 font-semibold outline-none focus:border-input focus:bg-background"
                        />
                      </th>
                    ))}
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {cs.tableRows.map((row, ri) => (
                    <tr key={ri}>
                      {row.map((cell, ci) => (
                        <td key={ci} className="p-1.5 align-top">
                          <textarea
                            rows={2}
                            value={cell}
                            onFocus={() => setActiveCell({ r: ri, c: ci })}
                            onChange={(e) =>
                              updateStructured({
                                tableRows: cs.tableRows.map((rw, rIdx) =>
                                  rIdx === ri ? rw.map((cl, cIdx) => (cIdx === ci ? e.target.value : cl)) : rw,
                                ),
                              })
                            }
                            className="w-full min-w-28 rounded border border-input bg-background px-2 py-1 text-xs outline-none focus-visible:border-ring"
                          />
                        </td>
                      ))}
                      <td className="p-1.5 align-middle">
                        <button
                          type="button"
                          onClick={() =>
                            cs.tableRows.length > 1 &&
                            updateStructured({ tableRows: cs.tableRows.filter((_, rIdx) => rIdx !== ri) })
                          }
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {cs.subMode === 'flowchart' && (
          <div className="space-y-3">
            <input
              value={cs.flowchartTitle}
              onChange={(e) => updateStructured({ flowchartTitle: e.target.value })}
              placeholder="Flow-chart title…"
              className={smallInput}
            />
            {cs.flowchartSteps.map((step, idx) => (
              <div key={step.id} className="rounded-xl border bg-background p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
                    {step.stepLabel}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const n = nextBlankNumber();
                        updateStructured({
                          flowchartSteps: cs.flowchartSteps.map((s, i) =>
                            i === idx ? { ...s, body: `${s.body.trimEnd()} {{${n}}}` } : s,
                          ),
                        });
                      }}
                      className="rounded border px-2 py-0.5 text-[11px] font-medium hover:bg-muted"
                    >
                      + Insert {`{{${nextBlankNumber()}}}`}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        cs.flowchartSteps.length > 1 &&
                        updateStructured({
                          flowchartSteps: cs.flowchartSteps
                            .filter((_, i) => i !== idx)
                            .map((s, i) => ({ ...s, stepLabel: `STEP ${i + 1}` })),
                        })
                      }
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                    </button>
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    value={step.stepTitle}
                    onChange={(e) =>
                      updateStructured({
                        flowchartSteps: cs.flowchartSteps.map((s, i) =>
                          i === idx ? { ...s, stepTitle: e.target.value } : s,
                        ),
                      })
                    }
                    placeholder="Step title…"
                    className={smallInput}
                  />
                  <input
                    value={step.sectionDivider ?? ''}
                    onChange={(e) =>
                      updateStructured({
                        flowchartSteps: cs.flowchartSteps.map((s, i) =>
                          i === idx ? { ...s, sectionDivider: e.target.value } : s,
                        ),
                      })
                    }
                    placeholder="Optional group divider (e.g. Additional Functions)"
                    className={smallInput}
                  />
                </div>
                <textarea
                  rows={2}
                  value={step.body}
                  onChange={(e) =>
                    updateStructured({
                      flowchartSteps: cs.flowchartSteps.map((s, i) =>
                        i === idx ? { ...s, body: e.target.value } : s,
                      ),
                    })
                  }
                  placeholder="Step description with {{1}} blanks…"
                  className="w-full rounded-lg border border-input bg-background px-2.5 py-2 text-sm outline-none focus-visible:border-ring"
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                updateStructured({
                  flowchartSteps: [
                    ...cs.flowchartSteps,
                    {
                      id: uid('fc'),
                      stepLabel: `STEP ${cs.flowchartSteps.length + 1}`,
                      stepTitle: '',
                      body: '',
                    },
                  ],
                })
              }
              className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed text-xs font-medium text-muted-foreground hover:bg-muted/40"
            >
              <Plus className="size-3.5" aria-hidden /> Add Step
            </button>
          </div>
        )}
      </div>

      {/* Synced Answer Key Table */}
      <div className="rounded-2xl border bg-card p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">Blank Answer Key</h3>
            <p className="text-xs text-muted-foreground">
              Auto-synced from {`{{n}}`} tokens in your layout above.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <CheckCircle2 className="size-3.5 text-emerald-600" aria-hidden />
            {cs.answers.length} blanks
          </span>
        </div>

        {cs.answers.length === 0 ? (
          <p className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
            Insert a blank token like {`{{1}}`} above to create its answer row here.
          </p>
        ) : (
          <div className="space-y-2">
            {cs.answers.map((entry, idx) => (
              <div key={entry.number} className="grid items-center gap-2 sm:grid-cols-[4.5rem_1fr_auto_8rem]">
                <span className="flex h-9 items-center justify-center rounded-lg bg-muted text-xs font-bold tabular-nums">
                  {`{{${entry.number}}}`}
                </span>
                <input
                  value={entry.acceptedAnswers.join(', ')}
                  onChange={(e) =>
                    onChange({
                      ...cs,
                      answers: cs.answers.map((a, i) =>
                        i === idx
                          ? { ...a, acceptedAnswers: e.target.value.split(',').map((s) => s.trimStart()) }
                          : a,
                      ),
                    })
                  }
                  placeholder="Accepted answer(s), comma-separated"
                  className={smallInput}
                />
                <WordCountBadge answers={entry.acceptedAnswers} maxWords={cs.maxWords} />
                <input
                  value={entry.relevantSection ?? ''}
                  onChange={(e) =>
                    onChange({
                      ...cs,
                      answers: cs.answers.map((a, i) =>
                        i === idx ? { ...a, relevantSection: e.target.value } : a,
                      ),
                    })
                  }
                  placeholder="Section (opt.)"
                  className={smallInput}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
