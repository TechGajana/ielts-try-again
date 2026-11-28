'use client';

import { ArrowUpRight, Check } from 'lucide-react';
import { Reveal } from './motion-primitives';

const STUDENT_ITEMS = [
  'Practise all four IELTS modules.',
  'Complete full-length mock tests.',
  'Receive AI-powered feedback.',
  'Track your progress.',
];

const INSTITUTION_ITEMS = [
  'Manage student batches.',
  'Assign practice tests and deadlines.',
  'Monitor student progress.',
  'Use white-label branding.',
  'Access custom test banks.',
];

export default function AudienceSection() {
  return (
    <section className="grid lg:grid-cols-2" aria-label="Who we help">
      {/* Left Half: Crisp White — For IELTS Students */}
      <div className="border-b border-[#E2E8F1] bg-white px-6 py-20 sm:px-12 sm:py-28 lg:border-b-0 lg:border-r lg:px-16 xl:px-24">
        <Reveal className="mx-auto max-w-[520px]">
          <span
            className="inline-block text-[12px] font-bold uppercase tracking-[0.18em] text-[#E0002A]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            01 / Individual Learners
          </span>
          <h2
            className="mt-5 text-[clamp(2rem,3.6vw,2.85rem)] font-extrabold leading-[1.06] tracking-[-0.035em] text-[#0C2144]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            For IELTS Students
          </h2>
          <p className="mt-4 text-[1.05rem] leading-[1.68] text-[#51607A]">
            Walk into the exam having done it before. Real timings, real question types, and instant feedback on every
            attempt.
          </p>

          <ul className="mt-10 grid gap-5 border-t border-[#E2E8F1] pt-8">
            {STUDENT_ITEMS.map((item) => (
              <li key={item} className="flex items-start gap-4 text-[16px] font-medium text-[#0C2144]">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-[#FFF1F3] text-[#E0002A]">
                  <Check className="size-3.5 stroke-[2.5]" aria-hidden />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <a
            href="#pricing"
            data-cursor="click"
            className="group mt-10 inline-flex items-center gap-2 text-[14.5px] font-bold uppercase tracking-[0.1em] text-[#E0002A]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            See Student Plans
            <ArrowUpRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </Reveal>
      </div>

      {/* Right Half: Deep Navy — For Coaching Centres and Institutions */}
      <div className="relative overflow-hidden bg-[#0C2144] px-6 py-20 text-white sm:px-12 sm:py-28 lg:px-16 xl:px-24">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-[radial-gradient(circle,rgba(224,0,42,0.28),transparent_70%)]"
        />
        <Reveal delay={0.08} className="relative mx-auto max-w-[520px]">
          <span
            className="inline-block text-[12px] font-bold uppercase tracking-[0.18em] text-[#FF8CA0]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            02 / Centres &amp; Consultancies
          </span>
          <h2
            className="mt-5 text-[clamp(2rem,3.6vw,2.85rem)] font-extrabold leading-[1.06] tracking-[-0.035em] text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            For Coaching Centres and Institutions
          </h2>
          <p className="mt-4 text-[1.05rem] leading-[1.68] text-[#B8C6E0]">
            Know where every batch stands before test day. Run mock tests under your own brand with zero marking
            backlog.
          </p>

          <ul className="mt-10 grid gap-5 border-t border-white/15 pt-8">
            {INSTITUTION_ITEMS.map((item) => (
              <li key={item} className="flex items-start gap-4 text-[16px] font-medium text-white">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-white">
                  <Check className="size-3.5 stroke-[2.5]" aria-hidden />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <a
            href="#pricing"
            data-cursor="click"
            className="group mt-10 inline-flex items-center gap-2 text-[14.5px] font-bold uppercase tracking-[0.1em] text-[#FF8CA0]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Explore Institute Plan
            <ArrowUpRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </Reveal>
      </div>
    </section>
  );
}
