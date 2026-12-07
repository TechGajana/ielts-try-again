'use client';

import Link from 'next/link';
import { CircleAlert, Home, RotateCcw } from 'lucide-react';

function describeError(error: Error & { digest?: string }): { title: string; detail: string } {
  const msg = error?.message || '';
  if (msg.includes('Minified React error #441') || (error?.digest && !msg)) {
    return {
      title: 'Server Render Error',
      detail:
        'A server component failed while loading or refreshing this page. Check the server logs with the reference digest below for the full stack trace.',
    };
  }
  if (/firestore|permission-denied|index/i.test(msg)) {
    return {
      title: 'Database Error',
      detail: msg,
    };
  }
  if (/unauthorized|admin|session|auth/i.test(msg)) {
    return {
      title: 'Authentication Error',
      detail: msg,
    };
  }
  return {
    title: 'Unexpected Application Error',
    detail: msg || 'An unexpected error occurred while rendering this page.',
  };
}

export default function ErrorFallback({
  error,
  reset,
  homeHref = '/dashboard',
  homeLabel = 'Back to Dashboard',
}: {
  error: Error & { digest?: string };
  reset: () => void;
  homeHref?: string;
  homeLabel?: string;
}) {
  const { title, detail } = describeError(error);

  return (
    <div className="flex min-h-[60svh] items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-2xl border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <CircleAlert className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-destructive">{title}</p>
            <h1 className="mt-1 text-lg font-semibold tracking-tight">Something went wrong</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{detail}</p>
            {error?.digest && (
              <p className="mt-3 rounded-lg bg-muted px-3 py-1.5 font-mono text-xs text-muted-foreground">
                Reference digest: {error.digest}
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <RotateCcw className="size-4" aria-hidden />
            Try again
          </button>
          <Link
            href={homeHref}
            className="inline-flex h-10 items-center gap-2 rounded-lg border bg-background px-4 text-sm font-medium hover:bg-muted"
          >
            <Home className="size-4" aria-hidden />
            {homeLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
