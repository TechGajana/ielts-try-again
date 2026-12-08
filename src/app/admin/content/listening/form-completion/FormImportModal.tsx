'use client';

import { useMemo, useState } from 'react';
import { CircleAlert, FileJson, Sparkles, X } from 'lucide-react';
import {
  parseFormCompletionInput,
  type FormCompletionExercise,
} from '@/lib/listening-form-completion';

const SAMPLE_JSON = JSON.stringify(
  {
    id: 'FC_M4',
    level: 'Medium',
    title: 'Conference Room Booking',
    context: 'You will hear a man booking a room at a hotel for a business event.',
    instructions: 'Complete the form below. Write ONE OR TWO WORDS AND/OR A NUMBER for each answer.',
    stem: 'RIVERVIEW HOTEL: EVENT BOOKING FORM',
    questions: [
      { n: 1, prompt: 'Company name: ______ Solutions', answers: ['Brightwater'] },
      { n: 2, prompt: 'Type of event: ______', answers: ['training day'] },
      { n: 3, prompt: 'Number of guests: ______', answers: ['35', 'thirty five'] },
      { n: 4, prompt: 'Room: the ______ Room', answers: ['Garden'] },
      { n: 5, prompt: 'Seating: in ______', answers: ['groups'] },
      { n: 6, prompt: 'Equipment: projector and ______', answers: ['microphone'] },
      { n: 7, prompt: 'Lunch: a ______', answers: ['buffet'] },
      { n: 8, prompt: 'Dietary needs: ______ vegetarian guests', answers: ['6', 'six'] },
      { n: 9, prompt: 'Finish time: ______ pm', answers: ['4.30', '4:30', 'four thirty'] },
      { n: 10, prompt: 'Deposit required: ______ percent', answers: ['20', 'twenty'] },
    ],
    category: 'Form Completion',
    audio_file: 'FC_M4.mp3',
    transcript: [
      { speaker: 'Events coordinator', text: 'Riverview Hotel events office, Claire speaking.' },
      { speaker: 'Mr Clarke', text: "Good morning. I'd like to book a room for a company event in May." },
      { speaker: 'Events coordinator', text: "Certainly. What's the name of the company?" },
      { speaker: 'Mr Clarke', text: 'Brightwater Solutions. Brightwater is one word.' },
    ],
  },
  null,
  2,
);

export default function FormImportModal({
  open,
  onClose,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  onApply: (ex: FormCompletionExercise) => void;
}) {
  const [raw, setRaw] = useState('');

  const parsed = useMemo(() => {
    if (!raw.trim()) return null;
    try {
      return { ok: true as const, ...parseFormCompletionInput(raw) };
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
      aria-labelledby="fc-import-title"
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
              <h2 id="fc-import-title" className="text-base font-semibold">
                Import Form Completion (JSON or Text)
              </h2>
              <p className="text-xs text-muted-foreground">
                Paste a structured JSON object or numbered lines to populate the form &amp; transcript.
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
            <label htmlFor="fc-import-textarea" className="text-sm font-medium">
              JSON or plain text
            </label>
            <button
              type="button"
              onClick={() => setRaw(SAMPLE_JSON)}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Sparkles className="size-3.5" aria-hidden /> Load FC_M4 sample
            </button>
          </div>

          <textarea
            id="fc-import-textarea"
            rows={12}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder='{ "id": "FC_M4", "title": "...", "stem": "...", "questions": [...], "transcript": [...] }'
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
