import type { ReactNode } from 'react';
import Link from 'next/link';
import { ChevronRight, LayoutDashboard } from 'lucide-react';
import InstituteLogo from './institute-logo';

export type Crumb = { label: string; href?: string };

export function PracticeShell({
  crumbs,
  children,
  instituteLogoUrl,
  instituteName,
}: {
  crumbs: Crumb[];
  children: ReactNode;
  instituteLogoUrl?: string | null;
  instituteName?: string | null;
}) {
  return (
    <div className="student-brand flex min-h-svh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/85 shadow-[0_1px_0_rgba(14,34,50,0.04)] backdrop-blur-xl">
        <div className="mx-auto flex h-[4.25rem] w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-5">
          <Link
            href="/dashboard"
            className="flex shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            <InstituteLogo logoUrl={instituteLogoUrl} instituteName={instituteName} />
          </Link>

          <nav aria-label="Breadcrumb" className="min-w-0 border-l border-black/10 pl-4">
            <ol className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
              {crumbs.map((crumb, i) => {
                const isLast = i === crumbs.length - 1;
                return (
                  <li key={crumb.label} className="flex min-w-0 items-center gap-1.5">
                    <ChevronRight className="size-4 shrink-0" aria-hidden />
                    {crumb.href && !isLast ? (
                      <Link
                        href={crumb.href}
                        className="truncate rounded-sm transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span aria-current={isLast ? 'page' : undefined} className="truncate text-foreground">
                        {crumb.label}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-black/[0.08] bg-white px-3 text-xs font-medium text-muted-foreground shadow-sm transition-colors hover:border-primary/20 hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            <LayoutDashboard className="size-3.5" aria-hidden />
            <span className="hidden sm:inline">Workspace</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">{children}</main>
    </div>
  );
}