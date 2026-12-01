'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'hero', href: '#hero', label: 'Home' },
  { id: 'about', href: '#about', label: 'About' },
  { id: 'modules', href: '#modules', label: 'IELTS Modules' },
  { id: 'features', href: '#features', label: 'Features' },
  { id: 'pricing', href: '#pricing', label: 'Pricing' },
  { id: 'faq', href: '#faq', label: 'FAQ' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [navbarVisible, setNavbarVisible] = useState(true);
  const [activeId, setActiveId] = useState<string>('hero');
  const [mobileOpen, setMobileOpen] = useState(false);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    let lastScrollY = window.scrollY;
    const onScroll = () => {
      const currentScrollY = window.scrollY;
      const scrollDelta = currentScrollY - lastScrollY;

      setScrolled(currentScrollY > 24);
      if (currentScrollY <= 24) {
        setNavbarVisible(true);
        lastScrollY = currentScrollY;
        return;
      }

      if (scrollDelta > 5) {
        setNavbarVisible(false);
        lastScrollY = currentScrollY;
      } else if (scrollDelta < -5) {
        setNavbarVisible(true);
        lastScrollY = currentScrollY;
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    NAV_ITEMS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (!el) return;
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) setActiveId(id);
          });
        },
        { rootMargin: '-38% 0px -55% 0px' },
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const isNavbarVisible = navbarVisible || mobileOpen;

  return (
    <header
      inert={!isNavbarVisible}
      className={`fixed inset-x-0 top-0 z-50 px-3 pt-3 transition-transform duration-300 sm:px-6 sm:pt-4 ${
        isNavbarVisible ? 'translate-y-0' : '-translate-y-full pointer-events-none'
      }`}
    >
      <div
        className={`mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 rounded-full px-4 transition-all duration-300 sm:h-[68px] sm:px-6 ${
          scrolled
            ? 'border border-[#E2E8F1] bg-white/92 shadow-[0_14px_40px_-20px_rgba(12,33,68,0.28)] backdrop-blur-md'
            : 'border border-transparent bg-transparent'
        }`}
      >
        {/* Left: TryAgain Logo */}
        <Link
          href="/"
          aria-label="TryAgain IELTS — Your IELTS Partner"
          className="relative flex shrink-0 items-center"
        >
          <Image
            src="/try-again-logo.png"
            alt="TryAgain IELTS — Your IELTS Partner"
            width={156}
            height={39}
            priority
            className="h-8 w-auto object-contain sm:h-9"
          />
        </Link>

        {/* Center: Primary Navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-0.5 lg:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                className={`relative rounded-full px-3.5 py-2 text-[13.5px] font-semibold tracking-[-0.01em] transition-colors ${
                  isActive ? 'text-[#E0002A]' : 'text-[#0C2144]/75 hover:text-[#0C2144]'
                }`}
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {item.label}
                {isActive &&
                  (prefersReduced ? (
                    <span className="absolute inset-x-3.5 -bottom-0.5 h-[2px] rounded-full bg-[#E0002A]" />
                  ) : (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-x-3.5 -bottom-0.5 h-[2px] rounded-full bg-[#E0002A]"
                    />
                  ))}
              </a>
            );
          })}
        </nav>

        {/* Right: Login & Get Started */}
        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/login"
            className="rounded-full px-4 py-2 text-[13.5px] font-semibold text-[#0C2144] transition-colors hover:bg-[#F6F7FA]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Login
          </Link>
          <a
            href="#pricing"
            data-cursor="click"
            className="group inline-flex h-10 items-center gap-1.5 rounded-full bg-[#E0002A] px-5 text-[13.5px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(224,0,42,0.6)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#B80022]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Get Started
            <ArrowUpRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="flex size-10 items-center justify-center rounded-full border border-[#E2E8F1] bg-white text-[#0C2144] lg:hidden"
        >
          {mobileOpen ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
        </button>
      </div>

      {/* Animated Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -10 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto mt-2 max-w-[1280px] overflow-hidden rounded-3xl border border-[#E2E8F1] bg-white p-6 shadow-[0_24px_60px_-20px_rgba(12,33,68,0.28)] lg:hidden"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`border-b border-[#E2E8F1]/70 py-3.5 text-lg font-bold tracking-tight ${
                    activeId === item.id ? 'text-[#E0002A]' : 'text-[#0C2144]'
                  }`}
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {item.label}
                </a>
              ))}
              <div className="mt-5 grid grid-cols-2 gap-3">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-12 items-center justify-center rounded-full border border-[#0C2144]/20 text-[14.5px] font-semibold text-[#0C2144]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Login
                </Link>
                <a
                  href="#pricing"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-12 items-center justify-center gap-1.5 rounded-full bg-[#E0002A] text-[14.5px] font-semibold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Get Started
                  <ArrowUpRight className="size-4" />
                </a>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
