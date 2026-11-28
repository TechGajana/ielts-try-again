'use client';

import { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Reveal } from './motion-primitives';

const FEATURES = [
  {
    id: 'mocks',
    title: 'Full-length IELTS mock tests.',
    tag: 'Exam Simulation',
    detail:
      'Sit complete timed mock exams across all four modules—recreating the pacing, interface, and structure of test day.',
    metric: '4 Modules · Full Timed',
  },
  {
    id: 'real',
    title: 'Real exam-style practice.',
    tag: 'Authentic Format',
    detail:
      'Every passage, cue card, and listening section follows the public IELTS format across Academic and General Training.',
    metric: 'Academic & General Training',
  },
  {
    id: 'instant',
    title: 'Instant Listening and Reading scoring.',
    tag: 'Automatic Marking',
    detail:
      'See your band score and full answer review the second you submit—no waiting, no manual answer checking.',
    metric: '0-Second Wait',
  },
  {
    id: 'ai-writing',
    title: 'AI Writing evaluation.',
    tag: 'Task 1 & Task 2',
    detail:
      'AI agents check grammar, paraphrasing, vocabulary, coherence, and task completion against public IELTS descriptors.',
    metric: '150 + 250 Word Live Counter',
  },
  {
    id: 'ai-speaking',
    title: 'AI Speaking evaluation.',
    tag: 'Voice + Transcript',
    detail:
      '1 minute to prepare, 2 minutes to speak. Your response is recorded, converted to text, and scored with actionable feedback.',
    metric: 'Speech-to-Text + AI',
  },
  {
    id: 'progress',
    title: 'Progress tracking.',
    tag: 'Attempt History',
    detail:
      'Track your band scores attempt by attempt, identify the exact skill holding you back, and monitor batch readiness.',
    metric: 'Band 0–9 Scale',
  },
  {
    id: 'unlimited',
    title: 'Unlimited attempts for one year.',
    tag: '365 Days Access',
    detail:
      'Retake any module as many times as you need throughout your entire year of portal access.',
    metric: '1 Year Unlimited',
  },
];

export default function FeaturesSection() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const active = FEATURES[selectedIdx];

  return (
    <section id="features" className="bg-white py-24 sm:py-32" aria-labelledby="features-heading">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <Reveal className="max-w-[780px]">
          <span
            className="block text-[12px] font-bold uppercase tracking-[0.18em] text-[#E0002A]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Platform Features
          </span>
          <h2
            id="features-heading"
            className="mt-4 text-[clamp(2.2rem,4.8vw,3.8rem)] font-extrabold uppercase leading-[0.98] tracking-[-0.04em] text-[#0C2144]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            EVERYTHING YOU NEED TO{' '}
            <span className="text-[#E0002A]">PREPARE BETTER.</span>
          </h2>
        </Reveal>

        {/* Interactive Split Feature Stage */}
        <div className="mt-14 grid gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left: Interactive Feature List */}
          <div className="divide-y divide-[#E2E8F1] border-y border-[#E2E8F1] lg:col-span-7">
            {FEATURES.map((feat, idx) => {
              const isSelected = idx === selectedIdx;
              return (
                <button
                  key={feat.id}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  onMouseEnter={() => setSelectedIdx(idx)}
                  className={`flex w-full items-center justify-between gap-4 px-4 py-5 text-left transition-colors sm:px-6 ${
                    isSelected ? 'bg-[#F6F7FA]' : 'hover:bg-[#F6F7FA]/60'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <span
                      className={`text-[12px] font-bold tabular-nums ${
                        isSelected ? 'text-[#E0002A]' : 'text-[#51607A]'
                      }`}
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      0{idx + 1}
                    </span>
                    <span
                      className={`text-[1.08rem] font-bold tracking-[-0.02em] sm:text-[1.18rem] ${
                        isSelected ? 'text-[#0C2144]' : 'text-[#0C2144]/75'
                      }`}
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {feat.title}
                    </span>
                  </div>
                  <ArrowRight
                    className={`size-4 shrink-0 transition-transform ${
                      isSelected ? 'translate-x-1 text-[#E0002A]' : 'text-[#51607A]/50'
                    }`}
                    aria-hidden
                  />
                </button>
              );
            })}
          </div>

          {/* Right: Live Visual Demonstration Panel */}
          <div className="lg:col-span-5" data-cursor="view">
            <div className="flex h-full flex-col justify-between rounded-[28px] bg-[#0C2144] p-8 text-white shadow-[0_32px_70px_-30px_rgba(12,33,68,0.55)] sm:p-10">
              <div>
                <div className="flex items-center justify-between border-b border-white/15 pb-5">
                  <span
                    className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#FF8CA0]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {active.tag}
                  </span>
                  <span className="text-[12px] font-bold text-white/70">0{selectedIdx + 1} / 07</span>
                </div>

                <h3
                  className="mt-8 text-[clamp(1.65rem,2.6vw,2.15rem)] font-bold leading-[1.15] tracking-[-0.03em] text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {active.title}
                </h3>
                <p className="mt-4 text-[1rem] leading-[1.7] text-[#C2CFE6]">{active.detail}</p>
              </div>

              <div className="mt-10 rounded-2xl border border-white/15 bg-white/8 p-5">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="size-5 text-[#FF8CA0]" aria-hidden />
                  <span
                    className="text-[14px] font-bold uppercase tracking-[0.12em] text-white"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {active.metric}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
