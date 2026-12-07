'use client';

import { useState } from 'react';
import { BookOpen, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import type { MatchingHeadingsExercise } from '@/lib/matching-headings';

export default function StudentPreview({ exercise }: { exercise: MatchingHeadingsExercise }) {
  const [studentAnswers, setStudentAnswers] = useState<Record<string, string>>({});
  const [showAnswerKey, setShowAnswerKey] = useState(false);

  const headingById = new Map(exercise.headings.map((h) => [h.id, h]));

  return (
    <div className="overflow-hidden rounded-2xl border bg-background shadow-sm">
      {/* Student preview header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/30 px-6 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BookOpen className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-xs text-muted-foreground">
              Student Preview · Matching Headings {exercise.exerciseCode ? `· ${exercise.exerciseCode}` : ''}
            </p>
            <h2 className="text-sm font-semibold leading-tight">
              {exercise.title || 'Untitled Reading Passage'}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAnswerKey((v) => !v)}
          className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors ${
            showAnswerKey
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
              : 'bg-background text-foreground hover:bg-muted'
          }`}
        >
          {showAnswerKey ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}
          {showAnswerKey ? 'Hide Answer Key' : 'Show Answer Key'}
        </button>
      </div>

      {/* Two-column student layout */}
      <div className="grid lg:grid-cols-2">
        {/* Left: Scrollable Passage */}
        <section
          aria-label="Reading passage preview"
          className="border-b p-6 lg:max-h-[70vh] lg:overflow-y-auto lg:border-b-0 lg:border-r lg:p-8"
        >
          <div className="mx-auto max-w-prose">
            <h3 className="font-serif text-2xl font-semibold tracking-tight">
              {exercise.title || 'Untitled Reading Passage'}
            </h3>
            {exercise.source && (
              <p className="mt-1 text-xs text-muted-foreground">Source: {exercise.source}</p>
            )}

            <div className="mt-6 space-y-6 font-serif text-[1.03rem] leading-relaxed">
              {exercise.paragraphs.map((paragraph) => (
                <div key={paragraph.id}>
                  <h4 className="mb-1.5 font-sans text-sm font-semibold uppercase tracking-wide text-primary">
                    Paragraph {paragraph.label}
                  </h4>
                  {paragraph.content.trim() ? (
                    <div className="whitespace-pre-wrap text-foreground/95">{paragraph.content}</div>
                  ) : (
                    <p className="italic text-muted-foreground">(No content yet)</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right: List of Headings & Answer Boxes */}
        <section
          aria-label="Headings and questions preview"
          className="p-6 lg:max-h-[70vh] lg:overflow-y-auto lg:p-8"
        >
          <div className="mx-auto max-w-xl space-y-6">
            {exercise.instructions && (
              <p className="rounded-xl bg-muted/60 p-4 text-sm leading-relaxed text-muted-foreground">
                {exercise.instructions}
              </p>
            )}

            {/* List of Headings box */}
            <div className="rounded-xl border bg-card p-5">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                List of Headings
              </h3>
              <ul className="mt-3 space-y-2">
                {exercise.headings.map((heading) => (
                  <li key={heading.id} className="flex gap-2.5 text-sm leading-snug">
                    <span className="w-7 shrink-0 font-semibold tabular-nums text-primary">
                      {heading.numeral}.
                    </span>
                    <span>{heading.text || <em className="text-muted-foreground">(Empty heading)</em>}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Paragraph Answer Selector */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold">Choose the correct heading for each paragraph</h3>
              {exercise.paragraphs.map((paragraph, index) => {
                const selectedId = studentAnswers[paragraph.label] ?? '';
                const correctId = exercise.answerKey[paragraph.label];
                const correctHeading = correctId ? headingById.get(correctId) : undefined;
                const isMatch = showAnswerKey && selectedId && selectedId === correctId;

                return (
                  <div
                    key={paragraph.id}
                    className="rounded-xl border bg-card p-4 transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor={`preview-select-${paragraph.id}`}
                        className="flex items-center gap-2.5 text-sm font-medium"
                      >
                        <span className="flex size-6 items-center justify-center rounded-full bg-muted text-xs font-semibold tabular-nums">
                          {index + 1}
                        </span>
                        Paragraph {paragraph.label}
                      </label>

                      {showAnswerKey && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            correctHeading
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                              : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          <CheckCircle2 className="size-3" aria-hidden />
                          {correctHeading
                            ? `Key: ${correctHeading.numeral} — ${correctHeading.text}`
                            : 'No answer set'}
                        </span>
                      )}
                    </div>

                    <select
                      id={`preview-select-${paragraph.id}`}
                      value={selectedId}
                      onChange={(e) =>
                        setStudentAnswers((prev) => ({ ...prev, [paragraph.label]: e.target.value }))
                      }
                      className={`mt-2.5 h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 ${
                        isMatch ? 'border-emerald-500' : 'border-input'
                      }`}
                    >
                      <option value="">Select a heading…</option>
                      {exercise.headings.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.numeral} — {h.text || '(Empty)'}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
