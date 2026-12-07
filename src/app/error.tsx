'use client';

import ErrorFallback from '@/components/error-fallback';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorFallback error={error} reset={reset} homeHref="/" homeLabel="Back to Home" />;
}
