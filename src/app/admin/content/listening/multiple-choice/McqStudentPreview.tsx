'use client';

import { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Headphones, Volume2 } from 'lucide-react';
import { sortedOptionEntries, type ListeningMcqExercise } from '@/lib/listening-mcq';

export default function McqStudentPreview({ exercise }: { exercise: ListeningMcqExercise }) {
  const [selected, setSelected] = useState<Record<number, string[]>>({});
  const [revealKey, setRevealKey] = useState(false);

  function toggleOption(qNum: number, letter: string) {
    setSelected((prev) => {
      if (exercise.selectionMode === 'single') {
        return { ...prev, [qNum]: [letter] };
      }
      const curr = prev[qNum] ?? [];
      return {
        ...prev,
        [qNum]: curr.includes(letter) ? curr.filter((l) => l !== letter) : [...curr, letter],
      };
    });
  }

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
            <h2 className="text-sm font-semibold">{exercise.title || 'Untitled Multiple Choice'}</h2>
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

      <div className="mx-auto max-w-3xl space-y-6 p-6 sm:p-8">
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

        <div className="space-y-4">
          {exercise.questions.map((q) => {
            const chosen = selected[q.n] ?? [];
            const entries = sortedOptionEntries(q.options);
            return (
              <div key={q.id} className="rounded-2xl border bg-card p-5 space-y-3">
                <p className="text-sm font-medium leading-relaxed">
                  <span className="mr-2 font-bold text-primary">{q.n}.</span>
                  {q.prompt}
                </p>

                <div className="space-y-2">
                  {entries.map(([letter, text]) => {
                    const isSelected = chosen.includes(letter);
                    const isAnswer = revealKey && q.answers.includes(letter);
                    return (
                      <button
                        key={letter}
                        type="button"
                        onClick={() => toggleOption(q.n, letter)}
                        className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors ${
                          isAnswer
                            ? 'border-emerald-500 bg-emerald-500/10'
                            : isSelected
                              ? 'border-primary bg-primary/5'
                              : 'bg-background hover:bg-muted/50'
                        }`}
                      >
                        <span
                          className={`flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                            isAnswer
                              ? 'bg-emerald-600 text-white'
                              : isSelected
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-muted text-foreground'
                          }`}
                        >
                          {letter}
                        </span>
                        <span className="flex-1 leading-snug">{text}</span>
                        {isAnswer && (
                          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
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
