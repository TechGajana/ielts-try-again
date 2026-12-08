'use client';

import { useMemo, useState } from 'react';
import { CircleAlert, FileJson, Sparkles, X } from 'lucide-react';
import {
  parseCompletion3Input,
  type Completion3Exercise,
  type Completion3Type,
} from '@/lib/listening-completion-3';

const SAMPLES: Record<Completion3Type, string> = {
  'Flow-Chart Completion': JSON.stringify(
    {
      id: 'FL_M4',
      level: 'Medium',
      title: 'Harvesting Honey',
      context: 'You will hear a beekeeper explaining how honey is harvested.',
      instructions: 'Complete the flow chart below. Write ONE OR TWO WORDS for each answer.',
      flow: [
        'Check that most cells are sealed with (1) ______',
        'Use a (2) ______ to calm the bees',
        'Place a (3) ______ under the honey boxes overnight',
      ],
      questions: [
        { n: 1, prompt: 'sealed with ______', answers: ['wax'] },
        { n: 2, prompt: 'Use a ______', answers: ['smoker'] },
        { n: 3, prompt: 'Place a ______ under the honey boxes', answers: ['clearer board'] },
      ],
      category: 'Flow-Chart Completion',
      audio_file: 'FL_M4.mp3',
      transcript: [
        { speaker: 'Beekeeper', text: 'Let me explain how I harvest honey. Bees seal each cell with wax when the honey is ready.' },
      ],
    },
    null,
    2,
  ),
  'Summary Completion': JSON.stringify(
    {
      id: 'SU_M4',
      level: 'Medium',
      title: 'Benefits of Learning a Second Language',
      context: 'You will hear part of a lecture on bilingualism.',
      instructions: 'Complete the summary below. Write ONE OR TWO WORDS for each answer.',
      summary_text:
        'Until the 1960s, bilingualism was thought to cause (1) ______ in children. Later research reversed this view. Bilingual people constantly control which language to use, which may strengthen (2) ______.',
      questions: [
        { n: 1, prompt: 'cause ______', answers: ['confusion'] },
        { n: 2, prompt: 'strengthen ______', answers: ['attention'] },
      ],
      category: 'Summary Completion',
      audio_file: 'SU_M4.mp3',
      transcript: [
        { speaker: 'Lecturer', text: 'Until the nineteen sixties, many experts believed that bilingualism caused confusion in children.' },
      ],
    },
    null,
    2,
  ),
  'Sentence Completion': JSON.stringify(
    {
      id: 'SC_M4',
      level: 'Medium',
      title: 'Rooftop Farming',
      context: 'You will hear the founder of a rooftop farm talking at a community event.',
      instructions: 'Complete the sentences below. Write ONE OR TWO WORDS for each answer.',
      questions: [
        { n: 1, prompt: 'The farm is on the roof of a former ______.', answers: ['car factory'] },
        { n: 2, prompt: 'Before starting, engineers checked the roof could support the ______.', answers: ['weight'] },
      ],
      category: 'Sentence Completion',
      audio_file: 'SC_M4.mp3',
      transcript: [
        { speaker: 'Founder', text: 'Our farm is on the roof of a former car factory, which is now offices.' },
      ],
    },
    null,
    2,
  ),
  'Short Answer Questions': JSON.stringify(
    {
      id: 'SA_M4',
      level: 'Medium',
      title: 'The City Metro Turns 100',
      context: "You will hear a museum curator talking about the history of a city's underground railway.",
      instructions: 'Answer the questions below. Write NO MORE THAN THREE WORDS AND/OR A NUMBER for each answer.',
      questions: [
        { n: 1, prompt: 'What was the main reason for building the metro?', answers: ['traffic congestion'] },
        { n: 2, prompt: 'How long was the first line in kilometres?', answers: ['6', 'six'] },
        { n: 3, prompt: 'What powered the first trains?', answers: ['steam'] },
      ],
      category: 'Short Answer Questions',
      audio_file: 'SA_M4.mp3',
      transcript: [
        { speaker: 'Curator', text: 'This year our city metro celebrates its hundredth birthday. The main reason was traffic congestion.' },
      ],
    },
    null,
    2,
  ),
};

export default function Completion3ImportModal({
  open,
  questionType,
  onClose,
  onApply,
}: {
  open: boolean;
  questionType: Completion3Type;
  onClose: () => void;
  onApply: (ex: Completion3Exercise) => void;
}) {
  const [raw, setRaw] = useState('');

  const parsed = useMemo(() => {
    if (!raw.trim()) return null;
    try {
      return { ok: true as const, ...parseCompletion3Input(raw, questionType) };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : 'Could not parse input.' };
    }
  }, [raw, questionType]);

  if (!open) return null;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="c3-import-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FileJson className="size-4" aria-hidden />
            </span>
            <div>
              <h2 id="c3-import-title" className="text-base font-semibold">Import {questionType} (JSON or Text)</h2>
              <p className="text-xs text-muted-foreground">Paste a structured JSON object or numbered lines to populate the editor.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6">
          <div className="flex items-center justify-between">
            <label htmlFor="c3-import-textarea" className="text-sm font-medium">JSON or plain text</label>
            <button type="button" onClick={() => setRaw(SAMPLES[questionType])} className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
              <Sparkles className="size-3.5" aria-hidden /> Load sample
            </button>
          </div>

          <textarea
            id="c3-import-textarea"
            rows={12}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder="Paste JSON or numbered text lines…"
            className="w-full rounded-xl border border-input bg-background p-3 font-mono text-xs leading-relaxed outline-none focus-visible:border-ring"
          />

          {parsed && (
            <div className="rounded-xl border bg-muted/40 p-4">
              {parsed.ok ? (
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full border bg-background px-3 py-1 font-medium">Type: {parsed.exercise.questionType}</span>
                  <span className="rounded-full bg-emerald-500/10 px-3 py-1 font-medium text-emerald-700 dark:text-emerald-400">{parsed.summary.questionsCount} questions</span>
                  <span className="rounded-full bg-blue-500/10 px-3 py-1 font-medium text-blue-700 dark:text-blue-400">{parsed.summary.transcriptCount} transcript turns</span>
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
