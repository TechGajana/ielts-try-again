'use client';

import { ArrowDown, ArrowUp, List, Plus, Table2, Trash2 } from 'lucide-react';
import {
  countIeltsWords,
  letterFromIndex,
  uid,
  type PassageData,
  type PassageMode,
} from '@/lib/reading-workspace';

const MODE_OPTIONS: { value: PassageMode; label: string }[] = [
  { value: 'sectioned', label: 'Sectioned' },
  { value: 'lettered', label: 'Lettered Paragraphs' },
  { value: 'plain', label: 'Plain Text' },
];

export default function PassageEditorPane({
  passage,
  onChange,
}: {
  passage: PassageData;
  onChange: (next: PassageData) => void;
}) {
  const totalWords =
    passage.mode === 'lettered'
      ? passage.paragraphs.reduce((sum, p) => sum + countIeltsWords(p.content), 0)
      : passage.mode === 'sectioned'
        ? countIeltsWords(passage.intro ?? '') +
          passage.sections.reduce((sum, s) => sum + countIeltsWords(s.heading) + countIeltsWords(s.body), 0)
        : countIeltsWords(passage.plainText);

  function addSection() {
    onChange({
      ...passage,
      sections: [...passage.sections, { id: uid('sec'), heading: '', body: '' }],
    });
  }

  function moveSection(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= passage.sections.length) return;
    const next = [...passage.sections];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChange({ ...passage, sections: next });
  }

  function insertIntoSection(idx: number, snippet: string) {
    const sec = passage.sections[idx];
    if (!sec) return;
    const nextBody = sec.body.trim() ? `${sec.body.trimEnd()}\n\n${snippet}` : snippet;
    onChange({
      ...passage,
      sections: passage.sections.map((s, i) => (i === idx ? { ...s, body: nextBody } : s)),
    });
  }

  function addParagraph() {
    const nextLabel = letterFromIndex(passage.paragraphs.length);
    onChange({
      ...passage,
      paragraphs: [...passage.paragraphs, { id: uid('para'), label: nextLabel, content: '' }],
    });
  }

  function moveParagraph(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= passage.paragraphs.length) return;
    const next = [...passage.paragraphs];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChange({ ...passage, paragraphs: next });
  }

  return (
    <section
      aria-label="Passage Editor"
      className="flex flex-col rounded-2xl border bg-card p-5 text-card-foreground shadow-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Passage Editor</h2>
          <p className="text-xs text-muted-foreground">{totalWords} words total</p>
        </div>

        <div
          role="group"
          aria-label="Passage mode"
          className="inline-flex rounded-lg border bg-muted/40 p-1"
        >
          {MODE_OPTIONS.map((opt) => {
            const active = passage.mode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange({ ...passage, mode: opt.value })}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {passage.mode === 'sectioned' && (
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Introductory Lead-in (optional)
            </label>
            <textarea
              rows={2}
              value={passage.intro ?? ''}
              onChange={(e) => onChange({ ...passage, intro: e.target.value })}
              placeholder="Optional subtitle or introductory paragraph before sections…"
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
            />
          </div>

          {passage.sections.map((sec, idx) => (
            <div key={sec.id} className="rounded-xl border bg-background p-4">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold">
                  Section {idx + 1} · {countIeltsWords(sec.body)} words
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => insertIntoSection(idx, '- Item 1\n- Item 2\n- Item 3')}
                    title="Insert bullet list"
                    className="inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <List className="size-3" aria-hidden /> List
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      insertIntoSection(idx, '| Column 1 | Column 2 |\n| --- | --- |\n| Data 1 | Data 2 |')
                    }
                    title="Insert data table"
                    className="inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <Table2 className="size-3" aria-hidden /> Table
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move section up"
                    className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-35"
                  >
                    <ArrowUp className="size-3.5" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(idx, 1)}
                    disabled={idx === passage.sections.length - 1}
                    aria-label="Move section down"
                    className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-35"
                  >
                    <ArrowDown className="size-3.5" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      passage.sections.length > 1 &&
                      onChange({ ...passage, sections: passage.sections.filter((_, i) => i !== idx) })
                    }
                    disabled={passage.sections.length <= 1}
                    aria-label="Delete section"
                    className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-35"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </div>
              </div>

              <input
                value={sec.heading}
                onChange={(e) =>
                  onChange({
                    ...passage,
                    sections: passage.sections.map((s, i) => (i === idx ? { ...s, heading: e.target.value } : s)),
                  })
                }
                placeholder="Section heading (optional)"
                className="mb-2 h-9 w-full rounded-lg border border-input bg-background px-3 text-sm font-medium outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
              />
              <textarea
                rows={5}
                value={sec.body}
                onChange={(e) =>
                  onChange({
                    ...passage,
                    sections: passage.sections.map((s, i) => (i === idx ? { ...s, body: e.target.value } : s)),
                  })
                }
                placeholder="Section body (supports multi-paragraph text, bullet lists, and tables)…"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm leading-relaxed outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
              />
            </div>
          ))}

          <button
            type="button"
            onClick={addSection}
            className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed text-xs font-medium text-muted-foreground hover:border-foreground/30 hover:bg-muted/40 hover:text-foreground"
          >
            <Plus className="size-3.5" aria-hidden /> Add Section
          </button>
        </div>
      )}

      {passage.mode === 'lettered' && (
        <div className="space-y-3.5">
          <p className="text-xs text-muted-foreground">
            Paragraph labels sync automatically with Matching Headings &amp; Matching Information. You can edit a label manually if a letter (e.g., O or W) is intentionally skipped.
          </p>
          {passage.paragraphs.map((p, idx) => (
            <div key={p.id} className="rounded-xl border bg-background p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground">Paragraph</span>
                  <input
                    aria-label={`Paragraph ${idx + 1} label`}
                    value={p.label}
                    maxLength={3}
                    onChange={(e) =>
                      onChange({
                        ...passage,
                        paragraphs: passage.paragraphs.map((item, i) =>
                          i === idx ? { ...item, label: e.target.value.toUpperCase() } : item,
                        ),
                      })
                    }
                    className="h-7 w-12 rounded-md border border-input bg-primary/10 text-center text-xs font-bold text-primary outline-none focus-visible:border-ring"
                  />
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {countIeltsWords(p.content)} words
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveParagraph(idx, -1)}
                    disabled={idx === 0}
                    aria-label={`Move Paragraph ${p.label} up`}
                    className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-35"
                  >
                    <ArrowUp className="size-3.5" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveParagraph(idx, 1)}
                    disabled={idx === passage.paragraphs.length - 1}
                    aria-label={`Move Paragraph ${p.label} down`}
                    className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-35"
                  >
                    <ArrowDown className="size-3.5" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      passage.paragraphs.length > 1 &&
                      onChange({ ...passage, paragraphs: passage.paragraphs.filter((_, i) => i !== idx) })
                    }
                    disabled={passage.paragraphs.length <= 1}
                    aria-label={`Delete Paragraph ${p.label}`}
                    className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-35"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </div>
              </div>

              <textarea
                rows={4}
                value={p.content}
                onChange={(e) =>
                  onChange({
                    ...passage,
                    paragraphs: passage.paragraphs.map((item, i) =>
                      i === idx ? { ...item, content: e.target.value } : item,
                    ),
                  })
                }
                placeholder={`Paragraph ${p.label} text…`}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm leading-relaxed outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
              />
            </div>
          ))}

          <button
            type="button"
            onClick={addParagraph}
            className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed text-xs font-medium text-muted-foreground hover:border-foreground/30 hover:bg-muted/40 hover:text-foreground"
          >
            <Plus className="size-3.5" aria-hidden /> Add Paragraph {letterFromIndex(passage.paragraphs.length)}
          </button>
        </div>
      )}

      {passage.mode === 'plain' && (
        <div>
          <textarea
            rows={18}
            value={passage.plainText}
            onChange={(e) => onChange({ ...passage, plainText: e.target.value })}
            placeholder="Paste or write the full reading passage here. Line breaks are preserved."
            className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm leading-relaxed outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
          />
        </div>
      )}
    </section>
  );
}
