'use client';

import { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Headphones, Volume2 } from 'lucide-react';
import { sortedOptionEntries, type ListeningMatchingExercise } from '@/lib/listening-matching';

export default function MatchingStudentPreview({ exercise }: { exercise: ListeningMatchingExercise }) {
  const [selected, setSelected] = useState<Record<number, string>>({});
  const [revealKey, setRevealKey] = useState(false);

  const optionEntries = sortedOptionEntries(exercise.sharedOptions);

  return (
    <div className="overflow-hidden rounded-2xl border bg-background shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/30 px-6 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Headphones className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-xs text-muted-foreground">
              Student Preview · {exercise.section} · {exercise.exerciseCode}
            </p>
            <h2 className="text-sm font-semibold">{exercise.title || 'Untitled Matching'}</h2>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setRevealKey((v) => !v)}
          className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium ${
            revealKey
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
              : 'bg-background hover:bg-muted'
          }`}
        >
          {revealKey ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}
          {revealKey ? 'Hide Answer Key & Transcript' : 'Reveal Answer Key & Transcript'}
        </button>
      </div>

      <div className="mx-auto max-w-4xl space-y-6 p-6 sm:p-8">
        <div className="rounded-2xl border bg-card p-5">
          {exercise.context && <p className="mb-3 text-sm text-muted-foreground">{exercise.context}</p>}
          {exercise.audioUrl ? (
            <audio controls src={exercise.audioUrl} className="w-full" />
          ) : (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Volume2 className="size-4" aria-hidden />
              <span>
                {exercise.audioFileName
                  ? `Audio file referenced: ${exercise.audioFileName} (upload MP3/WAV to preview playback)`
                  : 'No audio uploaded yet'}
              </span>
            </div>
          )}
        </div>

        {exercise.instructions && (
          <p className="rounded-xl bg-muted/60 p-4 text-sm leading-relaxed text-muted-foreground">
            {exercise.instructions}
          </p>
        )}

        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          {/* Shared Options Box */}
          <div className="rounded-2xl border bg-card p-5 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Options
            </h3>
            <ul className="space-y-2 text-sm">
              {optionEntries.map(([letter, text]) => (
                <li key={letter} className="flex gap-2.5">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-bold text-primary">
                    {letter}
                  </span>
                  <span className="leading-snug">{text}</span>
                </li>
              ))}
            </ul>
            {exercise.allowReuse && (
              <p className="pt-1 text-xs italic text-muted-foreground">
                NB: You may use any letter more than once.
              </p>
            )}
          </div>

          {/* Matching Items */}
          <div className="space-y-2.5">
            {exercise.questions.map((q) => {
              const correct = q.answers[0] ?? '';
              return (
                <div
                  key={q.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3"
                >
                  <div className="flex items-center gap-2.5 text-sm">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold tabular-nums">
                      {q.n}
                    </span>
                    <span className="font-medium">{q.prompt}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {revealKey && correct && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="size-3" aria-hidden />
                        {correct}
                      </span>
                    )}
                    <select
                      aria-label={`Option for ${q.prompt}`}
                      value={selected[q.n] ?? ''}
                      onChange={(e) => setSelected((prev) => ({ ...prev, [q.n]: e.target.value }))}
                      className="h-9 max-w-52 rounded-lg border border-input bg-background px-2.5 text-sm font-medium outline-none focus-visible:border-ring"
                    >
                      <option value="">Select…</option>
                      {optionEntries.map(([letter, text]) => (
                        <option key={letter} value={letter}>
                          {letter} — {text}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {revealKey && exercise.transcript.length > 0 && (
          <div className="rounded-2xl border bg-card p-5 space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Audio Transcript
            </h4>
            <div className="space-y-2 text-sm">
              {exercise.transcript.map((turn) => (
                <p key={turn.id}>
                  <span className="font-semibold text-primary">{turn.speaker}:</span> {turn.text}
                </p>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
