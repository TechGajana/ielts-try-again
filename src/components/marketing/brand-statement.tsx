'use client';

import { Reveal, TextMaskReveal } from './motion-primitives';

export default function BrandStatement() {
  return (
    <section
      id="about"
      className="relative overflow-hidden bg-[#0C2144] py-28 text-white sm:py-36 lg:py-44"
      aria-labelledby="brand-story-heading"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -left-32 bottom-0 size-[480px] rounded-full bg-[radial-gradient(circle,rgba(224,0,42,0.22),transparent_70%)]"
      />

      <div className="relative mx-auto max-w-[1280px] px-5 sm:px-8">
        <span
          className="mb-8 block text-[12px] font-bold uppercase tracking-[0.2em] text-[#FF8CA0]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          01 — Brand Story
        </span>

        <h2
          id="brand-story-heading"
          className="max-w-[1100px] text-[clamp(2.35rem,5.8vw,4.9rem)] font-extrabold leading-[1.03] tracking-[-0.04em] text-white"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <TextMaskReveal>Practice isn&apos;t about taking more tests.</TextMaskReveal>
          <TextMaskReveal delay={0.1} className="mt-2">
            It&apos;s about{' '}
            <em
              className="font-normal italic text-[#FF6F89]"
              style={{ fontFamily: 'var(--font-serif)', letterSpacing: '-0.01em', fontSize: '1.08em' }}
            >
              knowing what to improve.
            </em>
          </TextMaskReveal>
        </h2>

        {/* Split Editorial Story Columns */}
        <div className="mt-16 grid gap-10 border-t border-white/15 pt-12 md:grid-cols-2 lg:gap-16">
          <Reveal>
            <p className="text-[1.12rem] leading-[1.72] text-[#C2CFE6]">
              Most practice platforms hand you a raw score and leave you guessing why your band didn&apos;t move.
              TryAgain recreates real IELTS exam conditions—exact timings, real question formats, and single-play audio
              —so test day holds zero surprises.
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="text-[1.12rem] leading-[1.72] text-[#C2CFE6]">
              The moment you finish, AI agents evaluate your Writing and Speaking against the public IELTS band
              descriptors, while Listening and Reading are marked automatically. Fix the exact weak spot and try again
              for a full year.
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
