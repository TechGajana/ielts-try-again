'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-svh items-center justify-center bg-slate-50 p-6 text-slate-900 antialiased">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-red-600">Application Error</p>
          <h1 className="mt-1 text-lg font-semibold">Something went wrong</h1>
          <p className="mt-2 text-sm text-slate-600">
            {error?.message?.includes('Minified React error #441')
              ? 'A server component failed while rendering this page. Check the server logs with the reference digest below.'
              : error?.message || 'An unexpected error occurred.'}
          </p>
          {error?.digest && (
            <p className="mt-3 rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-xs text-slate-600">
              Reference digest: {error.digest}
            </p>
          )}
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 inline-flex h-10 items-center rounded-lg bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
