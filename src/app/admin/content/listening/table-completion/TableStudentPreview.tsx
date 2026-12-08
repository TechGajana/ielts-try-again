'use client';

import { useState, type ReactNode } from 'react';
import { Eye, EyeOff, Headphones, Volume2 } from 'lucide-react';
import type { TableCompletionExercise } from '@/lib/listening-table-completion';

function renderTableCell(
  cell: string,
  answers: Record<number, string>,
  onAnswer: (n: number, val: string) => void,
  reveal: boolean,
  answerMap: Map<number, string[]>,
): ReactNode {
  const parts = cell.split(/(\(\d+\)\s*_{2,}|\{\{\d+\}\})/g);
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {parts.map((part, i) => {
        const m = /^\((\d+)\)\s*_{2,}$|^\{\{(\d+)\}\}$/.exec(part);
        if (!m) return <span key={i}>{part}</span>;
        const n = Number(m[1] || m[2]);
        const key = answerMap.get(n) ?? [];
        return (
          <span key={i} className="inline-flex items-center gap-1">
            <span className="text-xs font-bold text-primary">({n})</span>
            <input
              aria-label={`Blank ${n}`}
              value={answers[n] ?? ''}
              onChange={(e) => onAnswer(n, e.target.value)}
              placeholder="……"
              className="h-7 w-28 rounded border border-input bg-background px-2 text-xs font-medium outline-none focus:border-ring"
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

export default function TableStudentPreview({ exercise }: { exercise: TableCompletionExercise }) {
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
              Student Preview · {exercise.section} · {exercise.exerciseCode}
            </p>
            <h2 className="text-sm font-semibold">{exercise.title || 'Untitled Table Completion'}</h2>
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

        <div className="overflow-x-auto rounded-2xl border bg-card shadow-xs">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b bg-muted/40">
                {exercise.table.columns.map((col, idx) => (
                  <th key={idx} className="border-r last:border-r-0 px-4 py-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {exercise.table.rows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="border-r last:border-r-0 px-4 py-3 align-middle">
                      {renderTableCell(
                        cell,
                        studentAnswers,
                        (n, val) => setStudentAnswers((prev) => ({ ...prev, [n]: val })),
                        revealKey,
                        answerMap,
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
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
