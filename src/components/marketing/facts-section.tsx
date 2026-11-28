'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';

interface StatItem {
  target: number;
  suffix?: string;
  label: string;
}

const STATS: StatItem[] = [
  { target: 4, label: 'IELTS Modules' },
  { target: 40, label: 'Listening Questions' },
  { target: 40, label: 'Reading Questions' },
  { target: 1, suffix: ' Year', label: 'Platform Access' },
];

function AnimatedCounter({ target, suffix = '' }: { target: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const prefersReduced = useReducedMotion();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!inView || prefersReduced) return;
    let raf = 0;
    const start = performance.now();
    const duration = 850;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setCount(Math.round(eased * target));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, prefersReduced, target]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefersReduced ? target : count}
      {suffix}
    </span>
  );
}

export default function FactsSection() {
  return (
    <section className="border-b border-[#E2E8F1] bg-[#F6F7FA]" aria-label="Platform statistics">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        <div className="grid grid-cols-2 divide-y divide-[#E2E8F1] md:grid-cols-4 md:divide-x md:divide-y-0">
          {STATS.map((stat, idx) => (
            <div
              key={stat.label}
              className={`py-12 sm:px-8 sm:py-14 ${idx === 0 ? 'md:pl-0' : ''} ${
                idx === STATS.length - 1 ? 'md:pr-0' : ''
              } ${idx % 2 === 1 ? 'border-l border-[#E2E8F1] pl-6 md:pl-8' : 'pr-6'}`}
            >
              <div
                className="text-[clamp(2.8rem,5.2vw,4.4rem)] font-extrabold leading-none tracking-[-0.05em] text-[#0C2144]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                <AnimatedCounter target={stat.target} suffix={stat.suffix} />
              </div>
              <div
                className="mt-4 text-[13px] font-bold uppercase tracking-[0.14em] text-[#E0002A]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
