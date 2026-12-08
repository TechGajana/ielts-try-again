'use client';

import { useState, type ReactNode } from 'react';
import { Eye, EyeOff, Headphones, Volume2 } from 'lucide-react';
import type { FormCompletionExercise } from '@/lib/listening-form-completion';

function renderFormPrompt(
  prompt: string,
  n: number,
  value: string,
  onChange: (val: string) => void,
  reveal: boolean,
  answers: string[],
): ReactNode {
  const parts = prompt.split(/(_{2,}|\{\{\d+\}\})/g);
  if (parts.length === 1) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span>{prompt}</span>
        <span className="inline-flex items-center gap-1">
          <span className="text-xs font-bold text-primary">({n})</span>
          <input
            aria-label={`Question ${n}`}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="……"
            className="h-8 w-40 rounded-md border border-input bg-background px-2.5 text-sm outline-none focus:border-ring"
          />
        </span>
        {reveal && (
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            [{answers.join(' / ')}]
          </span>
        )}
      </div>
    );
  }

  let blankRendered = false;
  return (
    <div className="flex flex-wrap items-center gap-1.5 leading-loose">
      {parts.map((part, i) => {
        if (!blankRendered && /^(?:_{2,}|\{\{\d+\}\})$/.test(part)) {
          blankRendered = true;
          return (
            <span key={i} className="inline-flex items-center gap-1">
              <span className="text-xs font-bold text-primary">({n})</span>
              <input
                aria-label={`Question ${n}`}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="……"
                className="h-8 w-40 rounded-md border border-input bg-background px-2.5 text-sm outline-none focus:border-ring"
              />
              {reveal && (
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  [{answers.join(' / ')}]
                </span>
              )}
            </span>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </div>
  );
}

export default function FormStudentPreview({ exercise }: { exercise: FormCompletionExercise }) {
  const [studentAnswers, setStudentAnswers] = useState<Record<number, string>>({});
  const [revealKey, setRevealKey] = useState(false);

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
            <h2 className="text-sm font-semibold">{exercise.title || 'Untitled Form Completion'}</h2>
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
        {/* Audio Player Preview */}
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

        {/* Authentic Form Card */}
        <div className="overflow-hidden rounded-2xl border-2 border-border bg-card shadow-xs">
          <div className="border-b bg-muted/40 px-6 py-4">
            <h3 className="text-center text-sm font-bold uppercase tracking-wider">
              {exercise.stem || 'FORM COMPLETION'}
            </h3>
          </div>
          <div className="divide-y">
            {exercise.questions.map((q) => (
              <div key={q.id} className="flex items-start gap-3 px-6 py-3.5 text-sm">
                <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold tabular-nums">
                  {q.n}
                </span>
                <div className="min-w-0 flex-1">
                  {renderFormPrompt(
                    q.prompt,
                    q.n,
                    studentAnswers[q.n] ?? '',
                    (val) => setStudentAnswers((prev) => ({ ...prev, [q.n]: val })),
                    revealKey,
                    q.answers,
                  )}
                </div>
              </div>
            ))}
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
