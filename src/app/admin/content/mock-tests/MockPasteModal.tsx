'use client';

import { useMemo, useState } from 'react';
import { parseListeningMockText, type MockListeningPartDraft } from '@/lib/mock-listening-builder';

const MOCK_TEST_1_PDF_SAMPLE = `IELTS Listening Mock Test 1
Level: Easy. Time: approximately 30 minutes plus 2 minutes to check answers. 40 questions.

PART 1
Questions 1 to 5
Complete the form below. Write ONE WORD AND/OR A NUMBER for each answer.
BRIDGEWAY COMMUNITY CENTRE: CLASS REGISTRATION
1. Name: Lucy ______
2. Address: 15 ______ Street
3. Phone: 07946 ______
4. Class chosen: ______ dance
5. Level: ______

Questions 6 to 10
Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.
SALSA CLASS INFORMATION
6. Day: ______ evening
7. Room: the ______ room
8. Cost for ten weeks: £______
9. Wear: comfortable ______
10. Bring: a bottle of ______

PART 2
Questions 11 to 15
Choose the correct letter, A, B or C.
11. The shopping centre will open on
A. Friday.
B. Saturday.
C. Sunday.
12. The building was previously
A. a factory.
B. a hospital.
C. a train station.
13. On the first day, the first 100 visitors will receive
A. a free coffee.
B. a shopping bag.
C. a discount voucher.
14. The car park has spaces for
A. 500 cars.
B. 800 cars.
C. 1,000 cars.
15. The centre will close at 9 pm on
A. weekdays.
B. Saturdays.
C. Sundays.

Questions 16 to 20
Which floor is each shop or facility on? Choose the correct letter, A, B or C, next to questions 16 to 20.
A ground floor
B first floor
C second floor
16. supermarket
17. bookshop
18. cinema
19. pharmacy
20. food court

PART 3
Questions 21 to 25
Choose the correct letter, A, B or C.
21. Who is the poster for?
A. university students
B. school children
C. parents
22. What will be the main topic of the poster?
A. drinking enough water
B. eating breakfast
C. eating less sugar
23. Where did they find most of their information?
A. in a government report
B. on a health website
C. in a textbook
24. What will they use as the main picture?
A. a photograph of a lunch box
B. a drawing of teeth
C. a chart of sugar in drinks
25. What colour will the background be?
A. green
B. yellow
C. white

Questions 26 to 30
Complete the sentences below. Write ONE WORD AND/OR A NUMBER for each answer.
26. The poster must be finished by ______.
27. Leo will write the ______.
28. Amy will print the poster in the ______.
29. Their presentation should last ______ minutes.
30. At the end, they will give the children a short ______.

PART 4
Questions 31 to 40
Complete the notes below. Write ONE WORD for each answer.
THE HISTORY OF THE UMBRELLA
31. Early history: first used to give protection from the ______
32. Early history: in Egypt, only used by ______ people
33. Early history: in China, made waterproof using ______
34. Europe: at first, umbrellas were mainly carried by ______
35. Europe: Jonas Hanway carried one in London despite people ______ at him
36. Europe: taxi drivers disliked umbrellas because they lost ______
37. Design: frames were made of whale ______
38. Design: in 1852, frames made of ______ were introduced
39. Today: the folding umbrella fits in a ______
40. Today: a large number are left on ______ every year`;

interface Props {
  open: boolean;
  onClose: () => void;
  onApply: (result: { title: string; parts: MockListeningPartDraft[] }) => void;
}

export function MockPasteModal({ open, onClose, onApply }: Props) {
  const [rawText, setRawText] = useState('');

  const parsed = useMemo(() => {
    if (!rawText.trim()) return null;
    return parseListeningMockText(rawText);
  }, [rawText]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mock-paste-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <div>
            <h2 id="mock-paste-title" className="text-lg font-semibold text-zinc-900">
              Paste Full 4-Part Listening Mock Test
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Paste copied PDF/Word text with PART 1–4, Questions ranges, and an optional Answer Key at the bottom.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2.5 py-1 text-sm text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
          >
            ✕
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-6 lg:grid-cols-5">
          <div className="flex flex-col gap-2 lg:col-span-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-700">Raw Question Paper Text</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRawText(MOCK_TEST_1_PDF_SAMPLE)}
                  className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
                >
                  Load Mock Test 1 PDF sample
                </button>
                {rawText && (
                  <button
                    type="button"
                    onClick={() => setRawText('')}
                    className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs text-zinc-600 hover:bg-zinc-50"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`Paste your IELTS Listening Mock Test here...\n\nExample:\nPART 1\nQuestions 1 to 5\nComplete the form below...\n1. Name: Lucy ______\n...\n\nAnswer Key\n1. Taylor`}
              rows={18}
              className="w-full flex-1 rounded-xl border border-zinc-200 bg-zinc-50 p-3 font-mono text-xs text-zinc-800 focus:border-zinc-400 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Live Parse Preview
            </h3>
            {!parsed ? (
              <p className="text-xs text-zinc-500">
                Paste text on the left or click <strong>Load Mock Test 1 PDF sample</strong> to preview how Parts 1–4 are detected.
              </p>
            ) : (
              <>
                <div className="rounded-lg border border-zinc-200 bg-white p-3">
                  <div className="text-xs text-zinc-500">Detected Title</div>
                  <div className="mt-0.5 text-sm font-semibold text-zinc-900">
                    {parsed.title || 'Untitled Listening Mock Test'}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700">
                      {parsed.totalQuestions} questions detected
                    </span>
                    <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 font-medium text-zinc-700">
                      {parsed.answersMatched} answers matched
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  {parsed.parts.map((part) => {
                    const count = part.groups.reduce((acc, g) => acc + g.items.length, 0);
                    return (
                      <div key={part.partNumber} className="rounded-lg border border-zinc-200 bg-white p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-zinc-900">Part {part.partNumber}</span>
                          <span className="text-xs text-zinc-500">{count} questions</span>
                        </div>
                        {part.groups.length === 0 ? (
                          <div className="mt-1 text-[11px] text-zinc-400">No questions detected</div>
                        ) : (
                          <ul className="mt-1.5 space-y-1">
                            {part.groups.map((g) => (
                              <li key={g.id} className="flex items-center justify-between text-[11px] text-zinc-600">
                                <span className="truncate">{g.rangeLabel}</span>
                                <span className="ml-2 shrink-0 rounded bg-zinc-100 px-1.5 py-0.5 font-medium text-zinc-700">
                                  {g.groupType} ({g.items.length})
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-zinc-200 bg-zinc-50 px-6 py-3">
          <p className="text-xs text-zinc-500">
            Existing Part 1–4 audio files already uploaded in the builder will be preserved.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!parsed || parsed.totalQuestions === 0}
              onClick={() => {
                if (!parsed) return;
                onApply({ title: parsed.title, parts: parsed.parts });
                onClose();
              }}
              className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Apply to Builder
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
