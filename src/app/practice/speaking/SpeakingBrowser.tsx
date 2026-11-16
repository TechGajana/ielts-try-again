'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, CircleCheck, LayoutDashboard, Mic, Play, Search } from 'lucide-react';
import InstituteLogo from '@/components/practice/institute-logo';
import { MAX_SPEAKING_ATTEMPTS } from '@/lib/speaking-config';

interface CardItem {
  id: string;
  cardNumber: number;
  topic: string;
}
interface Stat {
  used: number;
  best: number | null;
}

function ProgressRing({ done, total }: { done: number; total: number }) {
  if (total > 0 && done >= total) {
    return <CircleCheck className="size-9 shrink-0 text-emerald-500" strokeWidth={1.5} aria-hidden />;
  }
  const r = 15;
  const c = 2 * Math.PI * r;
  const fraction = total ? done / total : 0;
  return (
    <svg viewBox="0 0 36 36" className="size-9 shrink-0 -rotate-90" aria-hidden>
      <circle cx="18" cy="18" r={r} fill="none" strokeWidth="3" className="stroke-border" />
      <circle
        cx="18"
        cy="18"
        r={r}
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        className="stroke-foreground transition-[stroke-dashoffset] duration-500"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - fraction)}
      />
    </svg>
  );
}

function CardRow({
  prompt,
  stat,
}: {
  prompt: CardItem;
  stat: Stat;
}) {
  const used = stat?.used ?? 0;
  const total = MAX_SPEAKING_ATTEMPTS;

  return (
    <li>
      <Link
        href={`/practice/speaking/${prompt.id}`}
        className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-[#0f172a]/20"
      >
        <ProgressRing done={used} total={total} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="text-base font-semibold leading-snug">{prompt.topic}</span>
            <span className="rounded-full border border-black/[0.08] bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              Card {prompt.cardNumber}
            </span>
          </div>
          <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
            {used > 0 ? `${used} / ${total} attempts used` : 'No attempts yet'}
            {stat.best !== null && stat.best !== undefined ? ` • Best band ${stat.best.toFixed(1)}` : ''}
          </p>
        </div>
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-xs transition-colors group-hover:border-[#e3001b] group-hover:bg-[#e3001b] group-hover:text-white`}
        >
          <Play className="size-3.5 fill-current" aria-hidden />
        </span>
      </Link>
    </li>
  );
}

export default function SpeakingBrowser({
  prompts,
  stats,
  instituteLogoUrl,
  instituteName,
}: {
  prompts: CardItem[];
  stats: { [taskId: string]: Stat };
  instituteLogoUrl?: string | null;
  instituteName?: string | null;
}) {
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  // Ctrl/⌘ + K focuses the search box
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const total = prompts.length;
  const done = prompts.filter((p) => (stats[p.id]?.used ?? 0) > 0).length;
  const percent = total ? Math.round((done / total) * 100) : 0;

  // "Resume" goes to a card with one attempt left, else the next untouched card
  const target =
    prompts.find((p) => (stats[p.id]?.used ?? 0) === 1) ?? prompts.find((p) => (stats[p.id]?.used ?? 0) === 0) ?? prompts[0];
  const ctaLabel = done === 0 ? 'Start Training' : done >= total ? 'Practice Again' : 'Resume Training';

  const q = query.trim().toLowerCase();
  const visible = prompts.filter((p) => p.topic.toLowerCase().includes(q) || String(p.cardNumber) === q);

  return (
    <div className="min-h-svh bg-slate-50 text-foreground">
      <header className="border-b border-black/[0.06] bg-white/85 shadow-[0_1px_0_rgba(15,23,42,0.04)] backdrop-blur-xl">
        <div className="mx-auto flex h-[4.25rem] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/dashboard" className="flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40">
            <InstituteLogo logoUrl={instituteLogoUrl} instituteName={instituteName} />
          </Link>
          <Link href="/dashboard" className="inline-flex h-9 items-center gap-2 rounded-lg border border-black/[0.08] bg-white px-3 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40">
            <LayoutDashboard className="size-3.5" aria-hidden />
            Workspace
          </Link>
        </div>
      </header>
      
      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)] lg:gap-12 lg:px-8">
        {/* ───────── Sidebar ───────── */}
        <aside className="lg:sticky lg:top-10 lg:self-start">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-full border border-black/[0.07] bg-white py-1 pl-1 pr-3.5 text-sm text-slate-600 shadow-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-background shadow-xs">
              <ChevronLeft className="size-4" aria-hidden />
            </span>
            Dashboard
          </Link>

          <div className="mt-8 flex size-12 items-center justify-center rounded-2xl bg-[#0f172a] text-white shadow-[0_8px_18px_rgba(15,23,42,0.18)]">
            <Mic className="size-5" aria-hidden />
          </div>

          <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e3001b]">Practice studio</p>
          <h1 className="mt-2 font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-[#0f172a] sm:text-5xl">
            Speaking
            <br />
            Module
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Practice the Part 2 long turn. Take one minute to prepare, speak for up to two minutes, then read your
            feedback and try again.
          </p>

          <div className="mt-8 rounded-2xl border border-black/[0.07] bg-white p-5 text-card-foreground shadow-[0_8px_24px_rgba(15,23,42,0.06)]">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-medium">Speaking Mastery</h2>
              <span className="text-2xl font-bold tabular-nums text-[#0f172a]">{percent}%</span>
            </div>
            <div
              className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Speaking mastery"
            >
              <div
                className="h-full rounded-full bg-[#e3001b] transition-[width] duration-500"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-3 text-xs tabular-nums text-muted-foreground">
              {done} of {total} cue cards practised
            </p>

            {target ? (
              <Link
                href={`/practice/speaking/${target.id}`}
                className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#e3001b] text-sm font-semibold text-white shadow-sm transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-[#c20017] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#e3001b]/50"
              >
                <Play className="size-3.5 fill-current" aria-hidden />
                {ctaLabel}
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-xl bg-muted text-sm text-muted-foreground"
              >
                No cue cards yet
              </span>
            )}
          </div>
        </aside>

        {/* ───────── Cue cards ───────── */}
        <div className="min-w-0">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              ref={searchRef}
              type="text"
              aria-label="Search cue cards"
              placeholder="Find a specific cue card…"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
              className="h-12 w-full rounded-xl border border-black/[0.08] bg-white pl-11 pr-16 text-base shadow-[0_4px_14px_rgba(15,23,42,0.03)] outline-none transition-[box-shadow,border-color] placeholder:text-muted-foreground/70 focus-visible:border-[#e3001b] focus-visible:ring-[3px] focus-visible:ring-[#e3001b]/20 md:text-sm"
            />
            <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border bg-background px-1.5 py-0.5 font-sans text-[11px] text-muted-foreground shadow-xs sm:block">
              ⌘ K
            </kbd>
          </div>

          <div aria-live="polite">
            {total === 0 ? (
              <div className="mt-8 rounded-2xl border border-dashed bg-slate-50 p-10 text-center">
                <p className="font-medium text-slate-700">No cue cards yet</p>
                <p className="mt-1 text-sm text-muted-foreground">Check back soon.</p>
              </div>
            ) : visible.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-dashed bg-slate-50 p-10 text-center">
                <p className="font-medium text-slate-700">No cue cards match &ldquo;{query}&rdquo;</p>
                <button
                  onClick={() => setQuery('')}
                  className="mt-4 inline-flex h-10 items-center rounded-lg border bg-white px-4 text-sm font-medium transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
                >
                  Clear search
                </button>
              </div>
            ) : (
              <ul className="mt-8 divide-y divide-black/[0.05] overflow-hidden rounded-2xl border border-black/[0.07] bg-white text-card-foreground shadow-[0_8px_24px_rgba(15,23,42,0.04)]">
                {visible.map((p) => (
                  <CardRow key={p.id} prompt={p} stat={stats[p.id] ?? { used: 0, best: null }} />
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}