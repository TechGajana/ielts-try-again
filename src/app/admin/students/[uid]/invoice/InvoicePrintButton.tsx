'use client';

import { useEffect } from 'react';
import { Printer } from 'lucide-react';

export default function InvoicePrintButton({ autoPrint = false }: { autoPrint?: boolean }) {
  useEffect(() => {
    if (!autoPrint) return;
    let cancelled = false;

    async function printInvoice() {
      await document.fonts.ready;
      const images = Array.from(document.querySelectorAll<HTMLImageElement>('.invoice-print img'));
      await Promise.all(
        images.map((image) => (
          typeof image.decode === 'function' ? image.decode().catch(() => undefined) : Promise.resolve()
        )),
      );
      if (cancelled) return;

      const url = new URL(window.location.href);
      url.searchParams.delete('autoprint');
      window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
      window.print();
    }

    void printInvoice();
    return () => {
      cancelled = true;
    };
  }, [autoPrint]);

  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="invoice-no-print inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <Printer className="size-4" aria-hidden />
      Download invoice
    </button>
  );
}
