import Image from 'next/image';
import Link from 'next/link';

const QUICK_LINKS = [
  { href: '#hero', label: 'Home' },
  { href: '#about', label: 'About' },
  { href: '#features', label: 'Features' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
];

const MODULE_LINKS = [
  { href: '#modules', label: 'Listening' },
  { href: '#modules', label: 'Reading' },
  { href: '#modules', label: 'Writing' },
  { href: '#modules', label: 'Speaking' },
];

export default function Footer() {
  return (
    <footer className="border-t border-[#E2E8F1] bg-white pt-20 pb-12">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
        {/* Large Typography Brand Banner */}
        <div className="border-b border-[#E2E8F1] pb-14">
          <div
            className="text-[clamp(2.5rem,7.5vw,6.2rem)] font-extrabold uppercase leading-[0.92] tracking-[-0.05em] text-[#0C2144]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            TRYAGAIN <span className="text-[#E0002A]">IELTS.</span>
          </div>
        </div>

        <div className="grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Link href="/" aria-label="TryAgain IELTS — Your IELTS Partner" className="inline-flex items-center">
              <Image
                src="/try-again-logo.png"
                alt="TryAgain IELTS — Your IELTS Partner"
                width={156}
                height={39}
                className="h-9 w-auto object-contain"
              />
            </Link>
            <p className="mt-4 max-w-[36ch] text-[15px] leading-[1.68] text-[#51607A]">
              Your IELTS Partner. Full-length timed mock tests with AI-scored Writing and Speaking for students,
              coaching centres, and education consultancies.
            </p>
          </div>

          <div className="lg:col-span-2">
            <h3
              className="text-[12px] font-bold uppercase tracking-[0.16em] text-[#0C2144]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Navigation
            </h3>
            <ul className="mt-4 grid gap-2.5">
              {QUICK_LINKS.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="text-[14.5px] text-[#51607A] transition-colors hover:text-[#E0002A]">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3
              className="text-[12px] font-bold uppercase tracking-[0.16em] text-[#0C2144]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              IELTS Modules
            </h3>
            <ul className="mt-4 grid gap-2.5">
              {MODULE_LINKS.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="text-[14.5px] text-[#51607A] transition-colors hover:text-[#E0002A]">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3
              className="text-[12px] font-bold uppercase tracking-[0.16em] text-[#0C2144]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Portal &amp; Contact
            </h3>
            <ul className="mt-4 grid gap-2.5">
              <li>
                <a
                  href="https://www.ieltstryagain.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[14.5px] text-[#51607A] transition-colors hover:text-[#E0002A]"
                >
                  ieltstryagain.com
                </a>
              </li>
              <li>
                <Link href="/login" className="text-[14.5px] text-[#51607A] transition-colors hover:text-[#E0002A]">
                  Student &amp; Centre Login
                </Link>
              </li>
              <li>
                <a href="#pricing" className="text-[14.5px] text-[#51607A] transition-colors hover:text-[#E0002A]">
                  Book an Institute Demo
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 border-t border-[#E2E8F1] pt-8 text-[13px] text-[#51607A] sm:flex-row sm:items-center">
          <span>© {new Date().getFullYear()} TryAgain IELTS · Your IELTS Partner.</span>
          <span>IELTS is a registered trademark of its owners. TryAgain is an independent practice platform.</span>
        </div>
      </div>
    </footer>
  );
}
