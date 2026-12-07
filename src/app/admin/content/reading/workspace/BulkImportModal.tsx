'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, FileText, Sparkles, X } from 'lucide-react';
import {
  parseUnifiedReadingText,
  QUESTION_TYPE_META,
  type UnifiedQuestionType,
  type UnifiedReadingExercise,
} from '@/lib/reading-workspace';

const SAMPLE_TFNG = `RQ4T10: The Notorious Dutch Pirates
Source: IELTS Academic Reading Bank

Paragraph A
During the seventeenth century, maritime trade across the North Sea was frequently disrupted by privateers operating with letters of marque. Unlike common brigands, these captains were legally authorized by rival crowns to seize enemy merchant vessels.

Paragraph B
Archaeological surveys along the Frisian coast have uncovered timber hulls and navigational instruments dating back to 1642, suggesting that several crews wintered in shallow tidal estuaries to evade larger naval frigates.

Questions 1-3
Do the following statements agree with the information given in the reading passage? Write TRUE, FALSE, or NOT GIVEN.
1. Privateers in the seventeenth century operated completely outside any legal authority.
2. Evidence from 1642 shows that some crews sheltered in shallow coastal waters.
3. Every Dutch privateer captain was born in Amsterdam.

Answer Key
1. FALSE | Paragraph A — legally authorized by rival crowns
2. TRUE | Paragraph B — shallow tidal estuaries
3. NOT GIVEN | No birthplace information given`;

export default function BulkImportModal({
  open,
  defaultType,
  onClose,
  onApply,
}: {
  open: boolean;
  defaultType: UnifiedQuestionType;
  onClose: () => void;
  onApply: (parsed: UnifiedReadingExercise) => void;
}) {
  const [rawText, setRawText] = useState('');

  const parsed = useMemo(() => {
    if (!rawText.trim()) return null;
    return parseUnifiedReadingText(rawText, defaultType);
  }, [rawText, defaultType]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="unified-import-title"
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
              <h2 id="unified-import-title" className="text-base font-semibold">
                Import from Text
              </h2>
              <p className="text-xs text-muted-foreground">
                Paste a raw IELTS Reading exercise from Word/Google Docs to auto-populate passage, questions &amp; answers.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import modal"
            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6">
          <div className="flex items-center justify-between">
            <label htmlFor="unified-bulk-textarea" className="text-sm font-medium">
              Raw exercise document
            </label>
            <button
              type="button"
              onClick={() => setRawText(SAMPLE_TFNG)}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Sparkles className="size-3.5" aria-hidden /> Load sample
            </button>
          </div>

          <textarea
            id="unified-bulk-textarea"
            rows={12}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste title, passage paragraphs/sections, List of Headings/Endings/Features, Questions, and Answer Key…"
            className="w-full rounded-xl border border-input bg-background p-3 font-mono text-xs leading-relaxed outline-none focus-visible:border-ring"
          />

          {parsed && (
            <div className="rounded-xl border bg-muted/40 p-4 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Parsed Preview Summary
              </p>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-full border bg-background px-3 py-1 font-medium">
                  Type: {QUESTION_TYPE_META[parsed.summary.detectedType].label}
                </span>
                <span className="rounded-full bg-emerald-500/10 px-3 py-1 font-medium text-emerald-700 dark:text-emerald-400">
                  {parsed.summary.passageCount} passage {parsed.summary.passageCount === 1 ? 'block' : 'blocks'}
                </span>
                <span className="rounded-full bg-blue-500/10 px-3 py-1 font-medium text-blue-700 dark:text-blue-400">
                  {parsed.summary.questionsCount} questions
                </span>
                <span className="rounded-full bg-violet-500/10 px-3 py-1 font-medium text-violet-700 dark:text-violet-400">
                  {parsed.summary.answersMatched} answers matched
                </span>
              </div>
              {parsed.summary.detectedType === 'diagram_labelling' && (
                <p className="text-xs font-medium text-primary">
                  Diagram Labelling detected: after applying, drop your diagram image into the upload zone on the right pane.
                </p>
              )}
              {parsed.summary.warnings.map((w, i) => (
                <p key={i} className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
                  {w}
                </p>
              ))}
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
            disabled={!parsed}
            onClick={() => {
              if (!parsed) return;
              onApply(parsed.exercise);
              setRawText('');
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
