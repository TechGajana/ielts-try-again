'use client';

import { useMemo, useState } from 'react';
import { CircleAlert, FileJson, Sparkles, X } from 'lucide-react';
import {
  parseListeningMcqInput,
  type ListeningMcqExercise,
} from '@/lib/listening-mcq';

const SAMPLE_JSON = JSON.stringify(
  {
    id: 'MC_M4',
    level: 'Medium',
    title: 'Sleep and Study',
    context: "You will hear a podcast host interviewing a sleep researcher about students' sleep habits.",
    instructions: 'Choose the correct letter, A, B or C.',
    questions: [
      {
        n: 1,
        prompt: 'Dr Hale became interested in sleep research because',
        options: {
          A: 'she had sleep problems herself.',
          B: 'her students often fell asleep in class.',
          C: 'she read a famous study.',
        },
        answers: ['B'],
      },
      {
        n: 2,
        prompt: 'According to Dr Hale, most students need',
        options: {
          A: '6 to 7 hours of sleep.',
          B: '7 to 9 hours of sleep.',
          C: '9 to 10 hours of sleep.',
        },
        answers: ['B'],
      },
      {
        n: 3,
        prompt: 'Her study found that students who slept less',
        options: {
          A: 'got lower exam results.',
          B: 'missed more classes.',
          C: 'felt more stressed.',
        },
        answers: ['A'],
      },
    ],
    category: 'Multiple Choice',
    audio_file: 'MC_M4.mp3',
    transcript: [
      {
        speaker: 'Host',
        text: "Welcome back to Study Smart. Today I'm talking to Dr Rachel Hale, who researches sleep. Rachel, how did you get into this field?",
      },
      {
        speaker: 'Dr Hale',
        text: "Well, I've always slept well myself, so it wasn't personal. I used to teach first year students, and every morning half the class looked half asleep. Some actually fell asleep. I wanted to know why.",
      },
    ],
  },
  null,
  2,
);

export default function McqImportModal({
  open,
  onClose,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  onApply: (ex: ListeningMcqExercise) => void;
}) {
  const [raw, setRaw] = useState('');

  const parsed = useMemo(() => {
    if (!raw.trim()) return null;
    try {
      return { ok: true as const, ...parseListeningMcqInput(raw) };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : 'Could not parse input.',
      };
    }
  }, [raw]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mcq-import-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xl"
      >
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileJson className="size-4" aria-hidden />
            </span>
            <div>
              <h2 id="mcq-import-title" className="text-base font-semibold">
                Import Multiple Choice (JSON or Text)
              </h2>
              <p className="text-xs text-muted-foreground">
                Paste a structured JSON object or numbered questions with A/B/C options.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6">
          <div className="flex items-center justify-between">
            <label htmlFor="mcq-import-textarea" className="text-sm font-medium">
              JSON or plain text
            </label>
            <button
              type="button"
              onClick={() => setRaw(SAMPLE_JSON)}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Sparkles className="size-3.5" aria-hidden /> Load MC_M4 sample
            </button>
          </div>

          <textarea
            id="mcq-import-textarea"
            rows={12}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder='{ "id": "MC_M4", "title": "...", "questions": [{ "n": 1, "prompt": "...", "options": { "A": "...", "B": "...", "C": "..." }, "answers": ["B"] }], "transcript": [...] }'
            className="w-full rounded-xl border border-input bg-background p-3 font-mono text-xs leading-relaxed outline-none focus-visible:border-ring"
          />

          {parsed && (
            <div className="rounded-xl border bg-muted/40 p-4">
              {parsed.ok ? (
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full border bg-background px-3 py-1 font-medium">
                    Format: {parsed.summary.format.toUpperCase()}
                  </span>
                  <span className="rounded-full bg-emerald-500/10 px-3 py-1 font-medium text-emerald-700 dark:text-emerald-400">
                    {parsed.summary.questionsCount} questions
                  </span>
                  <span className="rounded-full bg-blue-500/10 px-3 py-1 font-medium text-blue-700 dark:text-blue-400">
                    {parsed.summary.transcriptCount} transcript turns
                  </span>
                  {parsed.exercise.audioFileName && (
                    <span className="rounded-full bg-violet-500/10 px-3 py-1 font-medium text-violet-700 dark:text-violet-400">
                      Audio ref: {parsed.exercise.audioFileName}
                    </span>
                  )}
                </div>
              ) : (
                <p className="flex items-center gap-1.5 text-xs text-destructive">
                  <CircleAlert className="size-4 shrink-0" aria-hidden />
                  {parsed.error}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t bg-muted/20 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!parsed || !parsed.ok}
            onClick={() => {
              if (!parsed || !parsed.ok) return;
              onApply(parsed.exercise);
              setRaw('');
              onClose();
            }}
            className="h-10 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            Apply to Editor
          </button>
        </div>
      </div>
    </div>
  );
}
