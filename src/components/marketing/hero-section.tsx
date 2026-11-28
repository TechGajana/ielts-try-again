'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Compass } from 'lucide-react';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const BAND_METRICS = [
  { module: 'Listening', score: '8.0', pct: 89, note: '30m · 40 Qs' },
  { module: 'Reading', score: '7.5', pct: 83, note: '60m · 40 Qs' },
  { module: 'Writing', score: '7.0', pct: 78, note: 'AI Examiner' },
  { module: 'Speaking', score: '7.5', pct: 83, note: 'Cue Card + AI' },
];

export default function HeroSection() {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="hero"
      className="relative overflow-hidden bg-white pt-24 pb-14 sm:pt-24 sm:pb-18 lg:pt-24 lg:pb-20"
    >
      {/* Subtle red & navy radial gradients */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(680px_460px_at_90%_12%,rgba(224,0,42,0.08),transparent_70%),radial-gradient(820px_520px_at_6%_88%,rgba(12,33,68,0.07),transparent_70%)]"
      />

      {/* Floating decorative typography watermark */}
      <div
        aria-hidden
        className="pointer-events-none absolute right-[-4%] top-20 select-none text-[clamp(7rem,20vw,18rem)] font-extrabold leading-none tracking-[-0.06em] text-[#0C2144]/[0.025]"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        BAND 9
      </div>

      <div className="relative mx-auto w-full max-w-[1280px] px-5 sm:px-8">
        {/* Top Tagline Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F1] pb-4">
          <span
            className="inline-flex items-center gap-2.5 text-[12px] font-bold uppercase tracking-[0.18em] text-[#0C2144]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <span className="size-2 rounded-full bg-[#E0002A]" />
            TryAgain IELTS · Your IELTS Partner
          </span>
          <span className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#51607A]">
            Academic &amp; General Training
          </span>
        </div>

        {/* Asymmetrical Split-Screen Hero */}
        <div className="mt-6 grid items-center gap-10 lg:mt-8 lg:grid-cols-12 lg:gap-10">
          {/* Left: Oversized Line-by-Line Animated Typography */}
          <div className="lg:col-span-7">
            <h1
              className="text-[clamp(2.8rem,7.2vw,6.1rem)] font-extrabold uppercase leading-[0.94] tracking-[-0.045em] text-[#0C2144]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <span className="block overflow-hidden">
                <motion.span
                  initial={prefersReduced ? false : { y: '100%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.75, ease: EASE }}
                  className="block"
                >
                  YOUR IELTS
                </motion.span>
              </span>
              <span className="block overflow-hidden">
                <motion.span
                  initial={prefersReduced ? false : { y: '100%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.75, delay: 0.08, ease: EASE }}
                  className="block"
                >
                  JOURNEY.
                </motion.span>
              </span>
              <span className="mt-1 block overflow-hidden">
                <motion.span
                  initial={prefersReduced ? false : { y: '100%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.8, delay: 0.16, ease: EASE }}
                  className="block text-[#E0002A]"
                >
                  YOUR NEXT BIG MOVE.
                </motion.span>
              </span>
            </h1>

            <motion.p
              initial={prefersReduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.26, ease: EASE }}
              className="mt-7 max-w-[48ch] text-[1.12rem] leading-[1.68] text-[#51607A] sm:text-[1.24rem]"
            >
              Prepare smarter, practise confidently, and achieve your target IELTS band score with TryAgain.
            </motion.p>

            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.34, ease: EASE }}
              className="mt-9 flex flex-wrap items-center gap-4"
            >
              <a
                href="#pricing"
                data-cursor="click"
                className="group inline-flex h-13 items-center gap-2.5 rounded-full bg-[#E0002A] px-8 text-[15px] font-semibold text-white shadow-[0_18px_36px_-12px_rgba(224,0,42,0.65)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B80022]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Start Practising
                <ArrowUpRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
              <a
                href="#modules"
                data-cursor="explore"
                className="group inline-flex h-13 items-center gap-2.5 rounded-full border border-[#0C2144]/25 bg-white px-8 text-[15px] font-semibold text-[#0C2144] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0C2144] hover:bg-[#0C2144] hover:text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Explore Our Platform
                <Compass className="size-4 transition-transform duration-300 group-hover:rotate-45" />
              </a>
            </motion.div>
          </div>

          {/* Right: Interactive Digital IELTS Environment Visual */}
          <div className="lg:col-span-5" data-cursor="view">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.22, ease: EASE }}
              className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#0C2144] to-[#16315E] p-7 text-white shadow-[0_40px_90px_-32px_rgba(12,33,68,0.58)] sm:p-9"
            >
              <div
                aria-hidden
                className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-[radial-gradient(circle,rgba(224,0,42,0.35),transparent_70%)]"
              />

              <div className="relative flex items-start justify-between border-b border-white/15 pb-6">
                <div>
                  <span
                    className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF8CA0]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Live Exam Simulation
                  </span>
                  <p className="mt-1.5 text-[14.5px] text-[#C2CFE6]">Instant band &amp; AI feedback</p>
                </div>
                <div className="text-right">
                  <span
                    className="block text-[3.5rem] font-extrabold leading-none tracking-[-0.05em] text-white tabular-nums"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    7.5
                  </span>
                  <span className="mt-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9EB2D4]">
                    Target Band
                  </span>
                </div>
              </div>

              <div className="relative mt-6 grid gap-4">
                {BAND_METRICS.map((item, idx) => (
                  <div key={item.module} className="grid grid-cols-[96px_1fr_34px] items-center gap-3.5">
                    <div>
                      <span
                        className="block text-[13.5px] font-semibold text-white"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {item.module}
                      </span>
                      <span className="block text-[11px] text-[#9EB2D4]">{item.note}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-white/12">
                      <motion.div
                        initial={prefersReduced ? { width: `${item.pct}%` } : { width: 0 }}
                        animate={{ width: `${item.pct}%` }}
                        transition={{ duration: 1, delay: 0.35 + idx * 0.1, ease: EASE }}
                        className={`h-full rounded-full ${idx >= 2 ? 'bg-[#E0002A]' : 'bg-white'}`}
                      />
                    </div>
                    <span
                      className="text-right text-[14.5px] font-bold tabular-nums text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {item.score}
                    </span>
                  </div>
                ))}
              </div>

              <div className="relative mt-7 flex items-center justify-between border-t border-white/15 pt-5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#AFC0DD]">
                <span>Real Exam Conditions</span>
                <span className="text-[#FF8CA0]">1 Year Access</span>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Scroll-Down Indicator */}
      <div className="relative mx-auto mt-10 flex w-full max-w-[1280px] items-center justify-between px-5 sm:px-8">
        <a
          href="#about"
          className="group inline-flex items-center gap-3 text-[12px] font-bold uppercase tracking-[0.16em] text-[#51607A] transition-colors hover:text-[#E0002A]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <span className="flex size-9 items-center justify-center rounded-full border border-[#E2E8F1] transition-colors group-hover:border-[#E0002A]">
            <ArrowDown className="size-4 animate-bounce" />
          </span>
          Scroll to explore
        </a>
        <span className="hidden text-[12px] font-medium text-[#51607A] sm:inline">
          Made for IELTS students, coaching centres &amp; consultancies
        </span>
      </div>
    </section>
  );
}
