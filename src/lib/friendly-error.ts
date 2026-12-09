/**
 * Normalizes caught errors on the client so React/Next.js production error
 * placeholders (such as "Minified React error #441...") are never shown
 * directly to users.
 */
export function friendlyErrorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  const msg = err.message.trim();
  if (
    !msg ||
    /Minified React error/i.test(msg) ||
    /An error occurred in the Server Components render/i.test(msg) ||
    /NEXT_NOT_FOUND|NEXT_REDIRECT/i.test(msg)
  ) {
    return fallback;
  }
  return msg;
}
