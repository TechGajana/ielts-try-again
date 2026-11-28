'use client';

import { ArrowUpRight, Check } from 'lucide-react';
import { Reveal } from './motion-primitives';

const WORKBOOK_FEATURES = [
  'Full portal access.',
  'Recorded lessons.',
  'Workbook.',
  'AI-scored Writing and Speaking.',
  'Unlimited attempts.',
];

const LIVE_FEATURES = [
  'All Practice Workbook features.',
  'Live sessions.',
  'Session recordings.',
  'Session notes.',
  'Practice handbook.',
];

const INSTITUTE_FEATURES = [
  'Portal access.',
  'Student batches.',
  'Assignments.',
  'Progress reports.',
  'White-label branding.',
  'Custom test banks.',
  'Bulk student import.',
  'Dedicated onboarding.',
];

export default function PricingSection() {
  return (
    <section id="pricing" className="border-t border-[#E2E8F1] bg-[#F6F7FA] py-24 sm:py-32" aria-labelledby="pricing-heading">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <Reveal className="flex flex-col justify-between gap-6 border-b border-[#E2E8F1] pb-10 lg:flex-row lg:items-end">
          <div>
            <span
              className="block text-[12px] font-bold uppercase tracking-[0.18em] text-[#E0002A]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Pricing
            </span>
            <h2
              id="pricing-heading"
              className="mt-4 text-[clamp(2.2rem,4.6vw,3.7rem)] font-extrabold uppercase leading-[0.98] tracking-[-0.04em] text-[#0C2144]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              CHOOSE YOUR <span className="text-[#E0002A]">PLAN.</span>
            </h2>
          </div>
          <p className="max-w-[46ch] text-[1rem] leading-[1.68] text-[#51607A]">
            Both student plans include 1 year of full portal access across all four modules. Institute pricing is
            confirmed after a short demo call.
          </p>
        </Reveal>

        {/* Three Visually Distinct Plans */}
        <div className="mt-14 grid items-stretch gap-6 lg:grid-cols-12">
          {/* Plan 1: Practice Workbook — Crisp White Architectural Column */}
          <Reveal className="flex flex-col justify-between border-t-4 border-[#0C2144] bg-white p-8 shadow-[0_20px_50px_-34px_rgba(12,33,68,0.2)] sm:p-10 lg:col-span-4">
            <div>
              <span
                className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#51607A]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Self-Paced
              </span>
              <h3
                className="mt-2 text-[1.65rem] font-extrabold tracking-[-0.03em] text-[#0C2144]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Practice Workbook
              </h3>

              <div className="mt-7 flex items-baseline gap-2 border-b border-[#E2E8F1] pb-7">
                <span
                  className="text-[2.85rem] font-extrabold leading-none tracking-[-0.05em] text-[#0C2144] tabular-nums"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  ₹2,999
                </span>
                <span className="text-[14.5px] font-medium text-[#51607A]">/ 1 Year</span>
              </div>

              <ul className="mt-7 grid gap-3.5">
                {WORKBOOK_FEATURES.map((f) => (
                  <li key={f} className="flex items-start gap-3 text-[15px] text-[#0C2144]">
                    <Check className="mt-0.5 size-4 shrink-0 text-[#E0002A]" aria-hidden />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <a
              href="#faq"
              data-cursor="click"
              className="group mt-9 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#0C2144] text-[14.5px] font-semibold text-[#0C2144] transition-all duration-200 hover:bg-[#0C2144] hover:text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Choose Practice Workbook
              <ArrowUpRight className="size-4" />
            </a>
          </Reveal>

          {/* Plan 2: Live Sessions — Flagship Deep Navy Centerpiece */}
          <Reveal
            delay={0.08}
            className="relative flex flex-col justify-between rounded-[24px] bg-[#0C2144] p-8 text-white shadow-[0_36px_80px_-28px_rgba(12,33,68,0.65)] sm:p-10 lg:col-span-4 lg:-my-3 lg:py-12"
          >
            <div>
              <div className="flex items-center justify-between">
                <span
                  className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#FF8CA0]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Recommended
                </span>
                <span className="rounded-full bg-[#E0002A] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-white">
                  Best Value
                </span>
              </div>

              <h3
                className="mt-3 text-[1.75rem] font-extrabold tracking-[-0.03em] text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Live Sessions
              </h3>

              <div className="mt-7 flex items-baseline gap-2 border-b border-white/15 pb-7">
                <span
                  className="text-[3.1rem] font-extrabold leading-none tracking-[-0.05em] text-white tabular-nums"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  ₹9,999
                </span>
                <span className="text-[14.5px] font-medium text-[#B8C6E0]">/ 1 Year</span>
              </div>

              <ul className="mt-7 grid gap-3.5">
                {LIVE_FEATURES.map((f, i) => (
                  <li
                    key={f}
                    className={`flex items-start gap-3 text-[15px] ${i === 0 ? 'font-semibold text-white' : 'text-white/90'}`}
                  >
                    <Check className="mt-0.5 size-4 shrink-0 text-[#FF8CA0]" aria-hidden />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <a
              href="#faq"
              data-cursor="click"
              className="group mt-9 inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-[#E0002A] text-[15px] font-semibold text-white shadow-[0_14px_30px_-10px_rgba(224,0,42,0.7)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B80022]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Choose Live Sessions
              <ArrowUpRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </Reveal>

          {/* Plan 3: Institute — Enterprise Red-Accent Composition */}
          <Reveal
            delay={0.14}
            className="flex flex-col justify-between rounded-[24px] border border-[#E2E8F1] bg-white p-8 sm:p-10 lg:col-span-4"
          >
            <div>
              <span
                className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#E0002A]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Centres &amp; Consultancies
              </span>
              <h3
                className="mt-2 text-[1.65rem] font-extrabold tracking-[-0.03em] text-[#0C2144]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Institute
              </h3>

              <div className="mt-7 flex items-baseline gap-2 border-b border-[#E2E8F1] pb-7">
                <span
                  className="text-[2.6rem] font-extrabold leading-none tracking-[-0.045em] text-[#0C2144]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Let&apos;s Talk
                </span>
              </div>

              <ul className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                {INSTITUTE_FEATURES.map((f) => (
                  <li key={f} className="flex items-start gap-3 text-[14.5px] text-[#0C2144]">
                    <Check className="mt-0.5 size-4 shrink-0 text-[#0C2144]" aria-hidden />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <a
              href="#faq"
              data-cursor="click"
              className="group mt-9 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#F6F7FA] text-[14.5px] font-semibold text-[#0C2144] transition-all duration-200 hover:bg-[#0C2144] hover:text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Book a Demo
              <ArrowUpRight className="size-4" />
            </a>
          </Reveal>
        </div>

        <p className="mt-10 text-center text-[13.5px] text-[#51607A]">
          Prices shown in Indian rupees. Both student plans include 1 year of portal access. Institute pricing is
          confirmed after a short call.
        </p>
      </div>
    </section>
  );
}
