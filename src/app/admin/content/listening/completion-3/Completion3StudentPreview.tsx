'use client';

import { useState, type ReactNode } from 'react';
import { ArrowDown, Eye, EyeOff, Headphones, Volume2 } from 'lucide-react';
import type { Completion3Exercise } from '@/lib/listening-completion-3';

function renderInlineBlanks(
  text: string,
  answers: Record<number, string>,
  onAnswer: (n: number, val: string) => void,
  reveal: boolean,
  answerMap: Map<number, string[]>,
  fallbackNum?: number,
): ReactNode {
  const parts = text.split(/(\(\d+\)\s*_{2,}|\{\{\d+\}\}|_{2,})/g);
  if (parts.length === 1 && fallbackNum) {
    const key = answerMap.get(fallbackNum) ?? [];
    return (
      <span className="inline-flex flex-wrap items-center gap-1.5">
        <span>{text}</span>
        <input
          aria-label={`Blank ${fallbackNum}`}
          value={answers[fallbackNum] ?? ''}
          onChange={(e) => onAnswer(fallbackNum, e.target.value)}
          placeholder="……"
          className="h-7 w-32 rounded border border-input bg-background px-2 text-xs font-medium outline-none focus:border-ring"
        />
        {reveal && key.length > 0 && (
          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
            [{key.join(' / ')}]
          </span>
        )}
      </span>
    );
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {parts.map((part, i) => {
        const numbered = /^\((\d+)\)\s*_{2,}$|^\{\{(\d+)\}\}$/.exec(part);
        const plainBlank = /^_{2,}$/.test(part);
        if (!numbered && !plainBlank) return <span key={i}>{part}</span>;
        const n = numbered ? Number(numbered[1] || numbered[2]) : (fallbackNum ?? 1);
        const key = answerMap.get(n) ?? [];
        return (
          <span key={i} className="inline-flex items-center gap-1">
            {numbered && <span className="text-xs font-bold text-primary">({n})</span>}
            <input
              aria-label={`Blank ${n}`}
              value={answers[n] ?? ''}
              onChange={(e) => onAnswer(n, e.target.value)}
              placeholder="……"
              className="h-7 w-32 rounded border border-input bg-background px-2 text-xs font-medium outline-none focus:border-ring"
            />
            {reveal && key.length > 0 && (
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                [{key.join(' / ')}]
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

export default function Completion3StudentPreview({ exercise }: { exercise: Completion3Exercise }) {
  const [studentAnswers, setStudentAnswers] = useState<Record<number, string>>({});
  const [revealKey, setRevealKey] = useState(false);

  const answerMap = new Map(exercise.questions.map((q) => [q.n, q.answers]));

  return (
    <div className="overflow-hidden rounded-2xl border bg-background shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/30 px-6 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Headphones className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-xs text-muted-foreground">
              Student Preview · {exercise.questionType} · {exercise.exerciseCode}
            </p>
            <h2 className="text-sm font-semibold">{exercise.title || 'Untitled Exercise'}</h2>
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

        {exercise.questionType === 'Flow-Chart Completion' && (
          <div className="flex flex-col items-center space-y-2">
            {exercise.flow.map((step, idx) => (
              <div key={idx} className="flex w-full flex-col items-center">
                <div className="w-full rounded-xl border-2 border-border bg-card px-5 py-4 text-sm leading-relaxed shadow-xs">
                  {renderInlineBlanks(
                    step,
                    studentAnswers,
                    (n, val) => setStudentAnswers((prev) => ({ ...prev, [n]: val })),
                    revealKey,
                    answerMap,
                  )}
                </div>
                {idx < exercise.flow.length - 1 && (
                  <ArrowDown className="my-1.5 size-4 text-muted-foreground" aria-hidden />
                )}
              </div>
            ))}
          </div>
        )}

        {exercise.questionType === 'Summary Completion' && (
          <div className="rounded-2xl border bg-card p-6 text-sm leading-loose shadow-xs">
            {renderInlineBlanks(
              exercise.summaryText,
              studentAnswers,
              (n, val) => setStudentAnswers((prev) => ({ ...prev, [n]: val })),
              revealKey,
              answerMap,
            )}
          </div>
        )}

        {(exercise.questionType === 'Sentence Completion' ||
          exercise.questionType === 'Short Answer Questions') && (
          <ol className="space-y-3">
            {exercise.questions.map((q) => (
              <li key={q.id} className="flex items-start gap-3 rounded-xl border bg-card px-5 py-4 text-sm">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold tabular-nums">
                  {q.n}
                </span>
                <div className="min-w-0 flex-1 leading-relaxed">
                  {exercise.questionType === 'Short Answer Questions' ? (
                    <div className="space-y-2">
                      <p className="font-medium">{q.prompt}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          aria-label={`Answer for question ${q.n}`}
                          value={studentAnswers[q.n] ?? ''}
                          onChange={(e) => setStudentAnswers((prev) => ({ ...prev, [q.n]: e.target.value }))}
                          placeholder="Type your answer…"
                          className="h-9 w-full max-w-xs rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring"
                        />
                        {revealKey && q.answers.length > 0 && (
                          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            Key: {q.answers.join(' / ')}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    renderInlineBlanks(
                      q.prompt,
                      studentAnswers,
                      (n, val) => setStudentAnswers((prev) => ({ ...prev, [n]: val })),
                      revealKey,
                      answerMap,
                      q.n,
                    )
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}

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
