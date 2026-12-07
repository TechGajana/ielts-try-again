'use client';

import { useState, type ReactNode } from 'react';
import { BookOpen, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import ReadingPassage from '@/components/practice/reading-passage';
import {
  compilePassageMarkdown,
  QUESTION_TYPE_META,
  type UnifiedReadingExercise,
} from '@/lib/reading-workspace';

function renderTextWithBlanks(
  text: string,
  answers: Record<number, string>,
  onAnswer: (num: number, val: string) => void,
  reveal: boolean,
  answerMap: Map<number, { acceptedAnswers: string[]; relevantSection?: string }>,
): ReactNode[] {
  const parts = text.split(/(\{\{\d+\}\})/g);
  return parts.map((part, i) => {
    const m = /^\{\{(\d+)\}\}$/.exec(part);
    if (!m) return <span key={i}>{part}</span>;
    const num = Number(m[1]);
    const key = answerMap.get(num);
    return (
      <span key={i} className="mx-1 inline-flex flex-col align-middle">
        <span className="inline-flex items-center gap-1">
          <span className="text-xs font-bold text-primary">({num})</span>
          <input
            aria-label={`Blank ${num}`}
            value={answers[num] ?? ''}
            onChange={(e) => onAnswer(num, e.target.value)}
            placeholder="……"
            className="h-7 w-28 rounded border border-input bg-background px-2 text-xs font-medium outline-none focus:border-ring"
          />
        </span>
        {reveal && key && (
          <span className="mt-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
            Key: {key.acceptedAnswers.join(' / ') || '—'}
          </span>
        )}
      </span>
    );
  });
}

export default function UnifiedStudentPreview({ exercise }: { exercise: UnifiedReadingExercise }) {
  const [revealKey, setRevealKey] = useState(false);
  const [textAnswers, setTextAnswers] = useState<Record<string, string>>({});
  const [blankAnswers, setBlankAnswers] = useState<Record<number, string>>({});

  const compiledPassage = compilePassageMarkdown(exercise.passage);
  const qs = exercise.questionSet;

  return (
    <div className="overflow-hidden rounded-2xl border bg-background shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/30 px-6 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BookOpen className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-xs text-muted-foreground">
              Student Preview · {QUESTION_TYPE_META[exercise.questionType].label}
              {exercise.exerciseCode ? ` · ${exercise.exerciseCode}` : ''}
            </p>
            <h2 className="text-sm font-semibold">{exercise.title || 'Untitled Reading Passage'}</h2>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setRevealKey((v) => !v)}
          className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors ${
            revealKey
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
              : 'bg-background hover:bg-muted'
          }`}
        >
          {revealKey ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}
          {revealKey ? 'Hide Answer Key & Sections' : 'Reveal Answer Key & Relevant Sections'}
        </button>
      </div>

      <div className="grid lg:grid-cols-2">
        {/* Left: Passage */}
        <section className="border-b p-6 lg:max-h-[72vh] lg:overflow-y-auto lg:border-b-0 lg:border-r lg:p-8">
          <div className="mx-auto max-w-prose font-serif text-[1.03rem] leading-relaxed">
            <h3 className="mb-1 text-2xl font-semibold tracking-tight">
              {exercise.title || 'Untitled Reading Passage'}
            </h3>
            {exercise.source && <p className="mb-5 font-sans text-xs text-muted-foreground">Source: {exercise.source}</p>}
            <ReadingPassage passage={compiledPassage} format="markdown" />
          </div>
        </section>

        {/* Right: Interactive Questions */}
        <section className="p-6 lg:max-h-[72vh] lg:overflow-y-auto lg:p-8">
          <div className="mx-auto max-w-xl space-y-5">
            {exercise.instructions && (
              <p className="rounded-xl bg-muted/60 p-4 text-sm leading-relaxed text-muted-foreground">
                {exercise.instructions}
              </p>
            )}

            {qs.type === 'mcq' && (
              <div className="space-y-3">
                {qs.questions.map((q) => (
                  <div key={q.id} className="rounded-xl border bg-card p-4 space-y-2.5">
                    <p className="text-sm font-medium">
                      <span className="text-primary">{q.number}.</span> {q.prompt}
                    </p>
                    <div className="space-y-1.5">
                      {q.options.map((opt) => {
                        const selected = (textAnswers[q.id] ?? '').split(',').includes(opt.letter);
                        return (
                          <button
                            key={opt.letter}
                            type="button"
                            onClick={() => {
                              if (qs.selectionMode === 'single') {
                                setTextAnswers((a) => ({ ...a, [q.id]: opt.letter }));
                              } else {
                                const curr = (textAnswers[q.id] ?? '').split(',').filter(Boolean);
                                const next = curr.includes(opt.letter)
                                  ? curr.filter((l) => l !== opt.letter)
                                  : [...curr, opt.letter];
                                setTextAnswers((a) => ({ ...a, [q.id]: next.join(',') }));
                              }
                            }}
                            className={`flex w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                              selected ? 'border-primary bg-primary/5' : 'bg-background hover:bg-muted/50'
                            }`}
                          >
                            <span className="font-bold text-primary">{opt.letter}.</span>
                            <span>{opt.text}</span>
                          </button>
                        );
                      })}
                    </div>
                    {revealKey && (
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        Key: {q.correctLetters.join(', ') || '—'}
                        {q.relevantSection ? ` (${q.relevantSection})` : ''}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {qs.type === 'diagram_labelling' && (
              <div className="space-y-4">
                <p className="text-xs font-bold uppercase tracking-wide text-primary">{qs.wordLimitRule}</p>
                {qs.imageUrl && (
                  <div className="relative inline-block overflow-hidden rounded-xl border bg-muted/20 p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element -- signed R2 URL */}
                    <img
                      src={qs.imageUrl}
                      alt={qs.imageAlt || 'Diagram'}
                      className="max-h-80 w-auto rounded-lg object-contain"
                    />
                    {qs.pinMode === 'interactive_pins' &&
                      qs.labels.map((lbl) =>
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
                )}
                <div className="space-y-2.5">
                  {qs.labels.map((lbl) => (
                    <div key={lbl.id} className="rounded-xl border bg-card p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-primary">
                          Label {lbl.number} {lbl.hint ? `— ${lbl.hint}` : ''}
                        </span>
                        {revealKey && (
                          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            Key: {lbl.acceptedAnswers.join(' / ') || '—'}
                          </span>
                        )}
                      </div>
                      <input
                        value={textAnswers[lbl.id] ?? ''}
                        onChange={(e) => setTextAnswers((a) => ({ ...a, [lbl.id]: e.target.value }))}
                        placeholder="Type your answer…"
                        className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {qs.type === 'matching_headings' && (
              <>
                <div className="rounded-xl border bg-card p-4">
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    List of Headings
                  </h4>
                  <ul className="space-y-1.5 text-sm">
                    {qs.headings.map((h) => (
                      <li key={h.id} className="flex gap-2">
                        <span className="w-6 shrink-0 font-semibold text-primary">{h.label}.</span>
                        <span>{h.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-2.5">
                  {exercise.passage.paragraphs.map((p) => {
                    const correct = qs.headings.find((h) => h.id === qs.answers[p.label]);
                    return (
                      <div key={p.id} className="rounded-xl border bg-card p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium">Paragraph {p.label}</span>
                          {revealKey && correct && (
                            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                              Key: {correct.label} — {correct.text}
                            </span>
                          )}
                        </div>
                        <select
                          value={textAnswers[p.label] ?? ''}
                          onChange={(e) => setTextAnswers((a) => ({ ...a, [p.label]: e.target.value }))}
                          className="mt-2 h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
                        >
                          <option value="">Select heading…</option>
                          {qs.headings.map((h) => (
                            <option key={h.id} value={h.id}>
                              {h.label} — {h.text}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {qs.type === 'matching_sentence_endings' && (
              <>
                <div className="rounded-xl border bg-card p-4">
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    List of Endings
                  </h4>
                  <ul className="space-y-1.5 text-sm">
                    {qs.endings.map((e) => (
                      <li key={e.id} className="flex gap-2">
                        <span className="w-5 shrink-0 font-bold text-primary">{e.letter}.</span>
                        <span>{e.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                {qs.stems.map((s) => {
                  const correct = qs.endings.find((e) => e.id === s.correctEndingId);
                  return (
                    <div key={s.id} className="rounded-xl border bg-card p-3.5 space-y-2">
                      <p className="text-sm font-medium">
                        {s.number}. {s.text}
                      </p>
                      <select
                        value={textAnswers[s.id] ?? ''}
                        onChange={(e) => setTextAnswers((a) => ({ ...a, [s.id]: e.target.value }))}
                        className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
                      >
                        <option value="">Select ending…</option>
                        {qs.endings.map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.letter} — {e.text}
                          </option>
                        ))}
                      </select>
                      {revealKey && (
                        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          Key: {correct ? `${correct.letter} — ${correct.text}` : '—'}
                          {s.relevantSection ? ` (${s.relevantSection})` : ''}
                        </p>
                      )}
                    </div>
                  );
                })}
              </>
            )}

            {qs.type === 'matching_features' && (
              <>
                <div className="rounded-xl border bg-card p-4">
                  <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {qs.featureListTitle || 'List of Features'}
                  </h4>
                  <ul className="space-y-1 text-sm">
                    {qs.features.map((f) => (
                      <li key={f.id} className="flex gap-2">
                        <span className="w-5 shrink-0 font-bold text-primary">{f.letter}.</span>
                        <span>{f.name}</span>
                      </li>
                    ))}
                  </ul>
                  {qs.allowReuse && (
                    <p className="mt-2 text-xs italic text-muted-foreground">
                      NB: You may use any letter more than once.
                    </p>
                  )}
                </div>
                {qs.statements.map((st) => {
                  const correct = qs.features.find((f) => f.id === st.correctFeatureId);
                  return (
                    <div key={st.id} className="rounded-xl border bg-card p-3.5 space-y-2">
                      <p className="text-sm">
                        <span className="font-semibold">{st.number}.</span> {st.text}
                      </p>
                      <select
                        value={textAnswers[st.id] ?? ''}
                        onChange={(e) => setTextAnswers((a) => ({ ...a, [st.id]: e.target.value }))}
                        className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
                      >
                        <option value="">Select letter…</option>
                        {qs.features.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.letter} — {f.name}
                          </option>
                        ))}
                      </select>
                      {revealKey && correct && (
                        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          Key: {correct.letter} — {correct.name}
                        </p>
                      )}
                    </div>
                  );
                })}
              </>
            )}

            {qs.type === 'matching_information' &&
              qs.statements.map((st) => (
                <div key={st.id} className="rounded-xl border bg-card p-3.5 space-y-2">
                  <p className="text-sm">
                    <span className="font-semibold">{st.number}.</span> {st.text}
                  </p>
                  <select
                    value={textAnswers[st.id] ?? ''}
                    onChange={(e) => setTextAnswers((a) => ({ ...a, [st.id]: e.target.value }))}
                    className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
                  >
                    <option value="">Select paragraph…</option>
                    {exercise.passage.paragraphs.map((p) => (
                      <option key={p.id} value={p.label}>
                        Paragraph {p.label}
                      </option>
                    ))}
                  </select>
                  {revealKey && (
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Key: Paragraph {st.correctParagraphLabel || '—'}
                      {st.keyInfoNote ? ` — ${st.keyInfoNote}` : ''}
                    </p>
                  )}
                </div>
              ))}

            {qs.type === 'true_false_not_given' &&
              qs.statements.map((st) => {
                const opts = qs.mode === 'TFNG' ? ['TRUE', 'FALSE', 'NOT GIVEN'] : ['YES', 'NO', 'NOT GIVEN'];
                return (
                  <div key={st.id} className="rounded-xl border bg-card p-3.5 space-y-2.5">
                    <p className="text-sm">
                      <span className="font-semibold">{st.number}.</span> {st.text}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {opts.map((o) => (
                        <button
                          key={o}
                          type="button"
                          onClick={() => setTextAnswers((a) => ({ ...a, [st.id]: o }))}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                            textAnswers[st.id] === o
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'bg-background hover:bg-muted'
                          }`}
                        >
                          {o}
                        </button>
                      ))}
                    </div>
                    {revealKey && (
                      <p className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="size-3.5" aria-hidden />
                        Key: {st.answer || '—'}
                        {st.relevantSection ? ` (${st.relevantSection})` : ''}
                      </p>
                    )}
                  </div>
                );
              })}

            {(qs.type === 'sentence_completion' || qs.type === 'short_answer') && (
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wide text-primary">{qs.wordLimitRule}</p>
                {qs.items.map((item) => (
                  <div key={item.id} className="rounded-xl border bg-card p-3.5 space-y-2">
                    <p className="text-sm">
                      <span className="font-semibold">{item.number}.</span> {item.prompt}
                    </p>
                    <input
                      value={textAnswers[item.id] ?? ''}
                      onChange={(e) => setTextAnswers((a) => ({ ...a, [item.id]: e.target.value }))}
                      placeholder="Type your answer…"
                      className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    />
                    {revealKey && (
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        Key: {item.acceptedAnswers.join(' / ') || '—'}
                        {item.relevantSection ? ` (${item.relevantSection})` : ''}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {qs.type === 'completion_structured' && (
              <div className="space-y-4">
                <p className="text-xs font-bold uppercase tracking-wide text-primary">{qs.wordLimitRule}</p>
                {(() => {
                  const ansMap = new Map(qs.answers.map((a) => [a.number, a]));
                  if (qs.subMode === 'summary' || qs.subMode === 'note') {
                    return (
                      <div className="rounded-xl border bg-card p-5 space-y-3">
                        {qs.summaryTitle && <h4 className="font-semibold">{qs.summaryTitle}</h4>}
                        <div className="whitespace-pre-wrap text-sm leading-loose">
                          {renderTextWithBlanks(
                            qs.summaryBody,
                            blankAnswers,
                            (n, v) => setBlankAnswers((b) => ({ ...b, [n]: v })),
                            revealKey,
                            ansMap,
                          )}
                        </div>
                      </div>
                    );
                  }
                  if (qs.subMode === 'table') {
                    return (
                      <div className="overflow-x-auto rounded-xl border bg-card p-4">
                        {qs.tableTitle && <h4 className="mb-3 font-semibold">{qs.tableTitle}</h4>}
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b bg-muted/40">
                              {qs.tableHeaders.map((h, i) => (
                                <th key={i} className="border px-3 py-2 font-semibold">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {qs.tableRows.map((row, ri) => (
                              <tr key={ri}>
                                {row.map((cell, ci) => (
                                  <td key={ci} className="border px-3 py-2.5 align-top whitespace-pre-wrap">
                                    {renderTextWithBlanks(
                                      cell,
                                      blankAnswers,
                                      (n, v) => setBlankAnswers((b) => ({ ...b, [n]: v })),
                                      revealKey,
                                      ansMap,
                                    )}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  }
                  return (
                    <div className="space-y-3">
                      {qs.flowchartTitle && <h4 className="font-semibold">{qs.flowchartTitle}</h4>}
                      {qs.flowchartSteps.map((step) => (
                        <div key={step.id} className="space-y-2">
                          {step.sectionDivider && (
                            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground pt-2">
                              {step.sectionDivider}
                            </p>
                          )}
                          <div className="rounded-xl border bg-card p-4 space-y-1.5">
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">
                                {step.stepLabel}
                              </span>
                              <span className="text-sm font-semibold">{step.stepTitle}</span>
                            </div>
                            <div className="text-sm leading-relaxed">
                              {renderTextWithBlanks(
                                step.body,
                                blankAnswers,
                                (n, v) => setBlankAnswers((b) => ({ ...b, [n]: v })),
                                revealKey,
                                ansMap,
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
