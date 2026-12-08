'use client';

import { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Headphones, ImageIcon, Volume2 } from 'lucide-react';
import { sortedSharedOptionEntries, type ListeningMapExercise } from '@/lib/listening-map';

export default function MapStudentPreview({ exercise }: { exercise: ListeningMapExercise }) {
  const [selected, setSelected] = useState<Record<number, string>>({});
  const [revealKey, setRevealKey] = useState(false);

  const optionEntries = sortedSharedOptionEntries(exercise.sharedOptions);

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
            <h2 className="text-sm font-semibold">{exercise.title || 'Untitled Map Labelling'}</h2>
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

      <div className="mx-auto max-w-5xl space-y-6 p-6 sm:p-8">
        <div className="rounded-2xl border bg-card p-5">
          {exercise.context && (
            <p className="mb-3 text-sm text-muted-foreground">{exercise.context}</p>
          )}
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

        <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr] lg:items-start">
          {/* Map Image */}
          <div className="rounded-2xl border bg-card p-4">
            {exercise.imageUrl ? (
              <div className="relative inline-block w-full overflow-hidden rounded-xl border bg-background">
                {/* eslint-disable-next-line @next/next/no-img-element -- signed R2 URL */}
                <img
                  src={exercise.imageUrl}
                  alt={exercise.title || 'Map or diagram'}
                  className="block max-h-[28rem] w-full object-contain"
                />
                {exercise.questions.map((q) =>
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
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center text-xs text-muted-foreground">
                <ImageIcon className="mb-2 size-7 opacity-60" aria-hidden />
                {exercise.imageFileName
                  ? `Image referenced: ${exercise.imageFileName} (upload image in editor)`
                  : 'No map/diagram image uploaded yet'}
              </div>
            )}
          </div>

          {/* Numbered Question List */}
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
                    <span className="font-medium capitalize">{q.prompt}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {revealKey && correct && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="size-3" aria-hidden />
                        {correct}
                      </span>
                    )}
                    <select
                      aria-label={`Letter for ${q.prompt}`}
                      value={selected[q.n] ?? ''}
                      onChange={(e) => setSelected((prev) => ({ ...prev, [q.n]: e.target.value }))}
                      className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm font-medium outline-none focus-visible:border-ring"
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
