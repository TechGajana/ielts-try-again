'use client';

import { useMemo, useState } from 'react';
import { CircleAlert, FileJson, Sparkles, X } from 'lucide-react';
import {
  parseListeningMatchingInput,
  type ListeningMatchingExercise,
} from '@/lib/listening-matching';

const SAMPLE_JSON = JSON.stringify(
  {
    id: 'MA_M4',
    level: 'Medium',
    title: 'Volunteering Abroad Programmes',
    context: 'You will hear an adviser describing volunteering programmes in different countries.',
    instructions:
      'What is required for each programme? Choose the correct letter, A to F, next to questions 1 to 10. You may use any letter more than once.',
    shared_options: {
      A: 'a teaching qualification',
      B: 'a minimum stay of six months',
      C: 'the ability to speak the local language',
      D: 'a driving licence',
      E: 'experience with animals',
      F: 'a medical check',
    },
    questions: [
      { n: 1, prompt: 'Wildlife centre in Costa Rica', answers: ['E'] },
      { n: 2, prompt: 'English school in Vietnam', answers: ['A'] },
      { n: 3, prompt: 'Farm project in New Zealand', answers: ['D'] },
      { n: 4, prompt: 'Community health project in Ghana', answers: ['F'] },
      { n: 5, prompt: 'Building project in Peru', answers: ['B'] },
    ],
    category: 'Matching',
    audio_file: 'MA_M4.mp3',
    transcript: [
      {
        speaker: 'Adviser',
        text: "Let me go through our programmes and what each one requires. The wildlife centre in Costa Rica doesn't need Spanish, but they do ask for experience with animals.",
      },
    ],
  },
  null,
  2,
);

export default function MatchingImportModal({
  open,
  onClose,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  onApply: (ex: ListeningMatchingExercise) => void;
}) {
  const [raw, setRaw] = useState('');

  const parsed = useMemo(() => {
    if (!raw.trim()) return null;
    try {
      return { ok: true as const, ...parseListeningMatchingInput(raw) };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : 'Could not parse input.' };
    }
  }, [raw]);

  if (!open) return null;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="ma-import-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary"><FileJson className="size-4" aria-hidden /></span>
            <div>
              <h2 id="ma-import-title" className="text-base font-semibold">Import Matching (JSON or Text)</h2>
              <p className="text-xs text-muted-foreground">Paste a structured JSON object (with <code>shared_options</code>, <code>questions</code>, and <code>transcript</code>) or plain text.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6">
          <div className="flex items-center justify-between">
            <label htmlFor="ma-import-textarea" className="text-sm font-medium">JSON or plain text</label>
            <button type="button" onClick={() => setRaw(SAMPLE_JSON)} className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
              <Sparkles className="size-3.5" aria-hidden /> Load MA_M4 sample
            </button>
          </div>

          <textarea
            id="ma-import-textarea"
            rows={12}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder='{ "id": "MA_M4", "title": "...", "shared_options": { "A": "..." }, "questions": [...] }'
            className="w-full rounded-xl border border-input bg-background p-3 font-mono text-xs leading-relaxed outline-none focus-visible:border-ring"
          />

          {parsed && (
            <div className="rounded-xl border bg-muted/40 p-4">
              {parsed.ok ? (
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full border bg-background px-3 py-1 font-medium">Format: {parsed.summary.format.toUpperCase()}</span>
                  <span className="rounded-full bg-emerald-500/10 px-3 py-1 font-medium text-emerald-700 dark:text-emerald-400">{parsed.summary.optionsCount} shared options</span>
                  <span className="rounded-full bg-blue-500/10 px-3 py-1 font-medium text-blue-700 dark:text-blue-400">{parsed.summary.questionsCount} items</span>
                  <span className="rounded-full bg-violet-500/10 px-3 py-1 font-medium text-violet-700 dark:text-violet-400">{parsed.summary.transcriptCount} transcript turns</span>
                </div>
              ) : (
                <p className="flex items-center gap-1.5 text-xs text-destructive"><CircleAlert className="size-4 shrink-0" aria-hidden />{parsed.error}</p>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t bg-muted/20 px-6 py-4">
          <button type="button" onClick={onClose} className="h-10 rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted">Cancel</button>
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
