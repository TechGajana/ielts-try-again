'use client';

import { ArrowUpRight } from 'lucide-react';
import { Reveal } from './motion-primitives';

export default function FinalCTA() {
  return (
    <section
      className="relative overflow-hidden bg-gradient-to-br from-[#0C2144] via-[#16315E] to-[#0C2144] py-28 text-white sm:py-36"
      aria-labelledby="final-cta-heading"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 -top-40 size-[560px] rounded-full bg-[radial-gradient(circle,rgba(224,0,42,0.42),transparent_70%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-32 -bottom-40 size-[460px] rounded-full bg-[radial-gradient(circle,rgba(224,0,42,0.22),transparent_70%)]"
      />

      <div className="relative mx-auto max-w-[1280px] px-5 text-center sm:px-8">
        <Reveal>
          <span
            className="mb-6 inline-block text-[12px] font-bold uppercase tracking-[0.2em] text-[#FF8CA0]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Your IELTS Partner
          </span>
          <h2
            id="final-cta-heading"
            className="mx-auto max-w-[16ch] text-[clamp(2.5rem,6vw,4.8rem)] font-extrabold uppercase leading-[0.98] tracking-[-0.045em] text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            YOUR NEXT BAND SCORE{' '}
            <span className="text-[#FF6F89]">STARTS HERE.</span>
          </h2>
          <p className="mx-auto mt-6 max-w-[46ch] text-[1.15rem] leading-[1.68] text-[#C2CFE6]">
            Stop guessing. Start practising. Make every attempt count.
          </p>

          <div className="mt-10 flex justify-center">
            <a
              href="#pricing"
              data-cursor="click"
              className="group inline-flex h-14 items-center gap-2.5 rounded-full bg-[#E0002A] px-9 text-[15.5px] font-semibold text-white shadow-[0_18px_40px_-10px_rgba(224,0,42,0.75)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B80022]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Start Your IELTS Journey
              <ArrowUpRight className="size-4.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
