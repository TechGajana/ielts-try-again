'use client';

import { useMemo, useState } from 'react';
import { CircleAlert, FileJson, Sparkles, X } from 'lucide-react';
import {
  parseTableCompletionInput,
  type TableCompletionExercise,
} from '@/lib/listening-table-completion';

const SAMPLE_JSON = JSON.stringify(
  {
    id: 'TC_M4',
    level: 'Medium',
    title: 'Volunteer Roles at the City Marathon',
    context: 'You will hear a volunteer coordinator explaining roles at a marathon.',
    instructions: 'Complete the table below. Write ONE OR TWO WORDS AND/OR A NUMBER for each answer.',
    table: {
      columns: ['Role', 'Location', 'Start time', 'Main duty'],
      rows: [
        ['Marshal', 'along the route', '(1) ______', 'keep (2) ______ off the road'],
        ['Water station', 'every (3) ______ km', '8 am', 'hand out cups and (4) ______'],
        ['(5) ______', 'the start area', '6.30 am', "store runners' (6) ______"],
        ['Medal team', 'the (7) ______', '10 am', 'give medals and (8) ______'],
        ['Information', 'the (9) ______ tent', '7 am', 'help with lost (10) ______'],
      ],
    },
    questions: [
      { n: 1, prompt: 'Marshal: start time', answers: ['7.30', '7:30', 'seven thirty'] },
      { n: 2, prompt: 'Marshal: keep ______ off the road', answers: ['spectators'] },
      { n: 3, prompt: 'Water station: every ______ km', answers: ['5', 'five'] },
      { n: 4, prompt: 'Water station: hand out cups and', answers: ['energy gels'] },
      { n: 5, prompt: 'Start area role', answers: ['bag drop'] },
      { n: 6, prompt: "Start area: store runners'", answers: ['belongings'] },
      { n: 7, prompt: 'Medal team: location', answers: ['finish line'] },
      { n: 8, prompt: 'Medal team: give medals and', answers: ['foil blankets'] },
      { n: 9, prompt: 'Information: tent', answers: ['white'] },
      { n: 10, prompt: 'Information: help with lost', answers: ['children'] },
    ],
    category: 'Table Completion',
    audio_file: 'TC_M4.mp3',
    transcript: [
      { speaker: 'Coordinator', text: "Thanks for volunteering! Let me run through the roles. Most of you will be marshals along the route. You'll start at seven thirty, before the race begins at nine." },
    ],
  },
  null,
  2,
);

export default function TableImportModal({
  open,
  onClose,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  onApply: (ex: TableCompletionExercise) => void;
}) {
  const [raw, setRaw] = useState('');

  const parsed = useMemo(() => {
    if (!raw.trim()) return null;
    try {
      return { ok: true as const, ...parseTableCompletionInput(raw) };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : 'Could not parse input.' };
    }
  }, [raw]);

  if (!open) return null;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="tc-import-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileJson className="size-4" aria-hidden />
            </span>
            <div>
              <h2 id="tc-import-title" className="text-base font-semibold">Import Table Completion (JSON or Text)</h2>
              <p className="text-xs text-muted-foreground">Paste a structured JSON object (with <code>table</code>, <code>questions</code>, and <code>transcript</code>).</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6">
          <div className="flex items-center justify-between">
            <label htmlFor="tc-import-textarea" className="text-sm font-medium">JSON or plain text</label>
            <button type="button" onClick={() => setRaw(SAMPLE_JSON)} className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
              <Sparkles className="size-3.5" aria-hidden /> Load TC_M4 sample
            </button>
          </div>

          <textarea
            id="tc-import-textarea"
            rows={12}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder='{ "id": "TC_M4", "title": "...", "table": { "columns": [...], "rows": [...] }, "questions": [...] }'
            className="w-full rounded-xl border border-input bg-background p-3 font-mono text-xs leading-relaxed outline-none focus-visible:border-ring"
          />

          {parsed && (
            <div className="rounded-xl border bg-muted/40 p-4">
              {parsed.ok ? (
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full border bg-background px-3 py-1 font-medium">Format: {parsed.summary.format.toUpperCase()}</span>
                  <span className="rounded-full bg-emerald-500/10 px-3 py-1 font-medium text-emerald-700 dark:text-emerald-400">{parsed.summary.rowsCount} table rows</span>
                  <span className="rounded-full bg-blue-500/10 px-3 py-1 font-medium text-blue-700 dark:text-blue-400">{parsed.summary.questionsCount} blanks</span>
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
