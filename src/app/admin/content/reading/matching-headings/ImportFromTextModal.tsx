'use client';

import { useMemo, useState } from 'react';
import { FileText, Sparkles, X } from 'lucide-react';
import { inputClass } from '@/components/admin/ui';
import { parseMatchingHeadingsText, type MatchingHeadingsExercise } from '@/lib/matching-headings';

const SAMPLE_TEXT = `RQ5T1: The Architecture of Urban Microclimates
Source: Cambridge Academic Reading Archive

Paragraph A
Modern cities generate their own distinct atmospheric conditions, often trapping heat in concrete and asphalt surfaces long after sunset. This phenomenon, known as the urban heat island effect, can raise nighttime temperatures by several degrees compared with surrounding rural areas.

Paragraph B
While reflective roofing materials have been widely promoted as a cost-effective mitigation strategy, recent field studies suggest their effectiveness varies sharply depending on local humidity and street canyon geometry.

Paragraph C
Increasingly, municipal planners are turning to interconnected networks of pocket parks and shaded pedestrian corridors. These green arteries cool adjacent buildings through evapotranspiration while simultaneously reducing stormwater runoff.

List of Headings
i. Limits of a popular cooling material
ii. Why rural agriculture suffers from urban smog
iii. How city surfaces alter local temperatures
iv. Integrating vegetation into street-level design
v. Financial barriers to municipal zoning reform

Answer Key
A: iii
B: i
C: iv`;

export default function ImportFromTextModal({
  open,
  onClose,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  onApply: (parsed: MatchingHeadingsExercise) => void;
}) {
  const [rawText, setRawText] = useState('');

  const parsed = useMemo(() => {
    if (!rawText.trim()) return null;
    return parseMatchingHeadingsText(rawText);
  }, [rawText]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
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
              <FileText className="size-4" aria-hidden />
            </span>
            <div>
              <h2 id="import-modal-title" className="text-base font-semibold">
                Import from Text
              </h2>
              <p className="text-xs text-muted-foreground">
                Paste a raw exercise with Paragraphs (A, B, C…), List of Headings, and Answer Key.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import modal"
            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="bulk-import-textarea" className="text-sm font-medium">
              Raw exercise document
            </label>
            <button
              type="button"
              onClick={() => setRawText(SAMPLE_TEXT)}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Sparkles className="size-3.5" aria-hidden />
              Load sample format
            </button>
          </div>

          <textarea
            id="bulk-import-textarea"
            rows={12}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={`Title or Code: Passage Title\n\nParagraph A\n...\n\nParagraph B\n...\n\nList of Headings\ni. First heading\nii. Second heading\n\nAnswer Key\nA: ii\nB: i`}
            className={`${inputClass} min-h-64 py-3 font-mono text-xs leading-relaxed`}
          />

          {parsed && (
            <div className="rounded-xl border bg-muted/40 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Detected structure
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-background px-3 py-1 font-medium border">
                  Title: {parsed.exercise.title || <em className="text-muted-foreground">None detected</em>}
                </span>
                {parsed.exercise.exerciseCode && (
                  <span className="rounded-full bg-background px-3 py-1 font-medium border">
                    Code: {parsed.exercise.exerciseCode}
                  </span>
                )}
                <span className="rounded-full bg-emerald-500/10 px-3 py-1 font-medium text-emerald-700 dark:text-emerald-400">
                  {parsed.summary.paragraphsCount} paragraphs
                </span>
                <span className="rounded-full bg-blue-500/10 px-3 py-1 font-medium text-blue-700 dark:text-blue-400">
                  {parsed.summary.headingsCount} headings ({parsed.summary.detectedStyle.replace('_', ' ')})
                </span>
                <span className="rounded-full bg-violet-500/10 px-3 py-1 font-medium text-violet-700 dark:text-violet-400">
                  {parsed.summary.answersCount} answers mapped
                </span>
              </div>
              {parsed.summary.paragraphsCount === 0 && parsed.summary.headingsCount === 0 && (
                <p className="mt-2.5 text-xs text-amber-700 dark:text-amber-400">
                  Could not detect paragraphs or headings. Make sure paragraphs start with &ldquo;Paragraph A&rdquo; or &ldquo;A.&rdquo; and headings are under &ldquo;List of Headings&rdquo;.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t bg-muted/20 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!parsed || (parsed.summary.paragraphsCount === 0 && parsed.summary.headingsCount === 0)}
            onClick={() => {
              if (!parsed) return;
              onApply(parsed.exercise);
              setRawText('');
              onClose();
            }}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Populate Editor
          </button>
        </div>
      </div>
    </div>
  );
}
