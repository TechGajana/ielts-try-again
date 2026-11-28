'use client';

import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Reveal } from './motion-primitives';

const STEPS = [
  {
    num: '01',
    title: 'Create your account.',
    body: 'Choose Practice Workbook, Live Sessions, or an Institute plan and log in to your dedicated IELTS exam portal.',
  },
  {
    num: '02',
    title: 'Choose your IELTS module.',
    body: 'Pick Listening, Reading, Writing, Speaking, or a full-length mock test in Academic or General Training.',
  },
  {
    num: '03',
    title: 'Practise with realistic questions.',
    body: 'Sit the test under real exam timings, single-play audio, live word counts, and timed cue-card voice recording.',
  },
  {
    num: '04',
    title: 'Receive instant feedback.',
    body: 'Listening and Reading are marked automatically; AI agents score Writing and Speaking against public IELTS descriptors.',
  },
  {
    num: '05',
    title: 'Track your progress.',
    body: 'Review every answer, replay your Speaking recording, fix your weak spots, and retake as often as you like for a full year.',
  },
];

export default function HowItWorks() {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 75%', 'end 65%'],
  });

  const lineScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section id="how" className="border-t border-[#E2E8F1] bg-[#F6F7FA] py-24 sm:py-32" aria-labelledby="how-heading">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
          {/* Left Sticky Editorial Header */}
          <Reveal className="lg:col-span-5 lg:sticky lg:top-28 lg:self-start">
            <span
              className="block text-[12px] font-bold uppercase tracking-[0.18em] text-[#E0002A]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              How It Works
            </span>
            <h2
              id="how-heading"
              className="mt-4 text-[clamp(2.2rem,4.6vw,3.7rem)] font-extrabold uppercase leading-[0.98] tracking-[-0.04em] text-[#0C2144]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              YOUR PREPARATION.{' '}
              <span className="block text-[#E0002A]">YOUR PROGRESS.</span>
            </h2>
            <p className="mt-5 max-w-[40ch] text-[1.06rem] leading-[1.68] text-[#51607A]">
              Five clear steps from your first login to your target band score—designed to turn every practice session
              into measurable improvement.
            </p>
          </Reveal>

          {/* Right Vertical Scrolling Timeline */}
          <div ref={containerRef} className="relative pl-10 sm:pl-14 lg:col-span-7">
            {/* Background track */}
            <div aria-hidden className="absolute bottom-4 left-[15px] top-4 w-[2px] bg-[#E2E8F1] sm:left-[19px]" />
            {/* Scroll-animated red progress line */}
            {!prefersReduced && (
              <motion.div
                aria-hidden
                style={{ scaleY: lineScale, transformOrigin: 'top' }}
                className="absolute bottom-4 left-[15px] top-4 w-[2px] bg-[#E0002A] sm:left-[19px]"
              />
            )}

            <ol className="grid gap-10">
              {STEPS.map((step, idx) => (
                <Reveal key={step.num} delay={idx * 0.05}>
                  <li className="relative rounded-2xl border border-[#E2E8F1] bg-white p-7 shadow-[0_12px_32px_-24px_rgba(12,33,68,0.2)] sm:p-8">
                    <span
                      className="absolute -left-10 top-7 flex size-8 items-center justify-center rounded-full border-2 border-[#E0002A] bg-white text-[11px] font-extrabold text-[#E0002A] sm:-left-14 sm:size-10 sm:text-[12px]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {step.num}
                    </span>

                    <h3
                      className="text-[1.35rem] font-bold tracking-[-0.025em] text-[#0C2144]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-[15.5px] leading-[1.68] text-[#51607A]">{step.body}</p>
                  </li>
                </Reveal>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
