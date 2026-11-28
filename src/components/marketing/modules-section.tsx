'use client';

import { useState, type KeyboardEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BookOpen, Check, Headphones, Mic, PenLine } from 'lucide-react';
import { Reveal } from './motion-primitives';

interface ModuleItem {
  id: 'listening' | 'reading' | 'writing' | 'speaking';
  num: string;
  name: string;
  headlineStat: string;
  subStat: string;
  accentBg: string;
  accentText: string;
  bullets: string[];
  description: string;
  icon: typeof Headphones;
}

const MODULES: ModuleItem[] = [
  {
    id: 'listening',
    num: '01',
    name: 'Listening',
    headlineStat: '30 min',
    subStat: '40 questions · 4 recorded sections',
    accentBg: 'bg-[#0C2144] text-white',
    accentText: 'text-[#FF8CA0]',
    description:
      'Put on your headphones and answer across four recorded sections. Audio plays once—just like test day—with automatic marking the moment you finish.',
    bullets: ['30 minutes', '40 questions', 'Four recorded sections', 'Audio plays once', 'Automatic marking'],
    icon: Headphones,
  },
  {
    id: 'reading',
    num: '02',
    name: 'Reading',
    headlineStat: '60 min',
    subStat: '40 questions · 3 passages',
    accentBg: 'bg-[#F6F7FA] text-[#0C2144] border border-[#E2E8F1]',
    accentText: 'text-[#E0002A]',
    description:
      'Three passages, forty questions, and one running clock. Practise with dedicated Academic and General Training tests and instant answer review.',
    bullets: ['60 minutes', '40 questions', 'Three passages', 'Academic and General Training'],
    icon: BookOpen,
  },
  {
    id: 'writing',
    num: '03',
    name: 'Writing',
    headlineStat: '60 min',
    subStat: '2 tasks · 150 + 250 min words',
    accentBg: 'bg-[#E0002A] text-white',
    accentText: 'text-white/90',
    description:
      'Complete Task 1 and Task 2 with a live word counter. AI agents evaluate grammar, paraphrasing, vocabulary, and coherence in seconds.',
    bullets: [
      '60 minutes',
      'Two tasks',
      'Minimum 150 and 250 words',
      'AI feedback for grammar, paraphrasing, vocabulary, and coherence',
    ],
    icon: PenLine,
  },
  {
    id: 'speaking',
    num: '04',
    name: 'Speaking',
    headlineStat: '3 min',
    subStat: '1 min prep + 2 min speaking',
    accentBg: 'bg-[#16315E] text-white',
    accentText: 'text-[#FF8CA0]',
    description:
      'Cue cards only: 1 minute to prepare, 2 minutes to speak. Your voice is recorded, converted via speech-to-text, and scored by AI agents.',
    bullets: ['Cue cards', '1 minute preparation', '2 minutes speaking', 'Voice recording', 'Speech-to-text and AI scoring'],
    icon: Mic,
  },
];

export default function ModulesSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const prefersReduced = useReducedMotion();
  const active = MODULES[activeIdx];
  const Icon = active.icon;

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = e.key === 'ArrowRight' ? (idx + 1) % MODULES.length : (idx - 1 + MODULES.length) % MODULES.length;
    setActiveIdx(next);
    document.getElementById(`mod-tab-${MODULES[next].id}`)?.focus();
  };

  return (
    <section id="modules" className="bg-white py-24 sm:py-32" aria-labelledby="modules-heading">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <Reveal className="flex flex-col justify-between gap-6 border-b border-[#E2E8F1] pb-10 lg:flex-row lg:items-end">
          <div>
            <span
              className="block text-[12px] font-bold uppercase tracking-[0.18em] text-[#E0002A]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              IELTS Modules
            </span>
            <h2
              id="modules-heading"
              className="mt-4 text-[clamp(2.3rem,5.2vw,4.1rem)] font-extrabold uppercase leading-[0.98] tracking-[-0.04em] text-[#0C2144]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              FOUR MODULES. <span className="text-[#E0002A]">ONE GOAL.</span>
            </h2>
          </div>
          <p className="max-w-[44ch] text-[1rem] leading-[1.68] text-[#51607A]">
            Select any module below to inspect its exact exam format, timing, and scoring mechanics.
          </p>
        </Reveal>

        {/* Numbered Interactive Selector */}
        <div role="tablist" aria-label="IELTS modules" className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {MODULES.map((mod, idx) => {
            const selected = idx === activeIdx;
            return (
              <button
                key={mod.id}
                type="button"
                role="tab"
                id={`mod-tab-${mod.id}`}
                aria-selected={selected}
                aria-controls={`mod-panel-${mod.id}`}
                tabIndex={selected ? 0 : -1}
                data-cursor="explore"
                onClick={() => setActiveIdx(idx)}
                onKeyDown={(e) => onKeyDown(e, idx)}
                className={`group flex items-center justify-between rounded-2xl border px-5 py-4 text-left transition-all duration-200 ${
                  selected
                    ? 'border-[#0C2144] bg-[#0C2144] text-white shadow-[0_18px_38px_-18px_rgba(12,33,68,0.55)]'
                    : 'border-[#E2E8F1] bg-[#F6F7FA] text-[#0C2144] hover:border-[#0C2144]/40 hover:bg-white'
                }`}
              >
                <div>
                  <span
                    className={`block text-[11px] font-bold tracking-[0.14em] ${
                      selected ? 'text-[#FF8CA0]' : 'text-[#E0002A]'
                    }`}
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {mod.num}
                  </span>
                  <span
                    className="mt-0.5 block text-[1.15rem] font-bold tracking-[-0.02em]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {mod.name}
                  </span>
                </div>
                <mod.icon
                  className={`size-5 transition-transform duration-200 group-hover:scale-110 ${
                    selected ? 'text-white' : 'text-[#51607A]'
                  }`}
                  aria-hidden
                />
              </button>
            );
          })}
        </div>

        {/* Unique Visual Panel Per Module */}
        <motion.div
          key={active.id}
          role="tabpanel"
          id={`mod-panel-${active.id}`}
          aria-labelledby={`mod-tab-${active.id}`}
          data-cursor="explore"
          initial={prefersReduced ? false : { opacity: 0.25, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 grid overflow-hidden rounded-[28px] border border-[#E2E8F1] lg:grid-cols-12"
        >
          {/* Left: Distinct Module Visual Identity */}
          <div className={`flex flex-col justify-between p-8 sm:p-12 lg:col-span-5 ${active.accentBg}`}>
            <div>
              <div className="flex items-center justify-between">
                <span
                  className={`text-[12px] font-bold uppercase tracking-[0.16em] ${active.accentText}`}
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Module {active.num}
                </span>
                <Icon className="size-6 opacity-80" aria-hidden />
              </div>

              <div
                className="mt-10 text-[clamp(3rem,6vw,4.5rem)] font-extrabold leading-none tracking-[-0.05em]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {active.headlineStat}
              </div>
              <div className="mt-3 text-[15px] font-medium opacity-85">{active.subStat}</div>
            </div>

            {/* Module-specific visual motif */}
            <div className="mt-10 border-t border-current/15 pt-6">
              {active.id === 'listening' && (
                <div className="flex items-end gap-1.5" aria-hidden>
                  {[28, 52, 36, 70, 44, 82, 58, 40, 68, 46, 30, 60].map((h, i) => (
                    <span
                      key={i}
                      className="w-2 rounded-full bg-[#E0002A]"
                      style={{ height: `${Math.round(h * 0.42)}px`, opacity: 0.55 + (i % 3) * 0.15 }}
                    />
                  ))}
                  <span className="ml-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#AFC0DD]">
                    1× Play Only
                  </span>
                </div>
              )}
              {active.id === 'reading' && (
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-[#0C2144] px-3.5 py-1.5 text-[12px] font-semibold text-white">
                    Academic Track
                  </span>
                  <span className="rounded-full border border-[#0C2144]/25 px-3.5 py-1.5 text-[12px] font-semibold text-[#0C2144]">
                    General Training Track
                  </span>
                </div>
              )}
              {active.id === 'writing' && (
                <div className="flex items-center justify-between text-[13px] font-semibold">
                  <span>Task 1 · 150+ words</span>
                  <span>Task 2 · 250+ words</span>
                </div>
              )}
              {active.id === 'speaking' && (
                <div className="grid grid-cols-2 gap-3 text-[12.5px] font-semibold">
                  <div className="rounded-xl bg-white/10 px-3.5 py-2.5">1 min preparation</div>
                  <div className="rounded-xl bg-[#E0002A] px-3.5 py-2.5">2 min speaking</div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Module Details */}
          <div className="flex flex-col justify-between bg-white p-8 sm:p-12 lg:col-span-7">
            <div>
              <h3
                className="text-[2rem] font-extrabold tracking-[-0.03em] text-[#0C2144]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {active.name}
              </h3>
              <p className="mt-4 max-w-[54ch] text-[1.06rem] leading-[1.7] text-[#51607A]">{active.description}</p>
            </div>

            <ul className="mt-9 grid gap-3.5 border-t border-[#E2E8F1] pt-8 sm:grid-cols-2">
              {active.bullets.map((b) => (
                <li key={b} className="flex items-start gap-3 text-[15px] font-medium text-[#0C2144]">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#FFF1F3] text-[#E0002A]">
                    <Check className="size-3 stroke-[2.5]" aria-hidden />
                  </span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
