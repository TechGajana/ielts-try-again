import Link from 'next/link';
import { redirect } from 'next/navigation';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import AdminNav from '@/components/admin/admin-nav';
import { getAdminContext } from '@/lib/admin-auth';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdminContext();
  if (!admin) redirect('/login');

  return (
    <div className="admin-theme min-h-svh bg-muted/30 text-foreground lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="flex flex-col border-b bg-background lg:sticky lg:top-0 lg:h-svh lg:border-b-0 lg:border-r">
        <div className="border-b px-5 py-4">
          <Link href="/admin" className="inline-flex rounded-md focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40">
            <Image
              src="/try-again-logo.png"
              alt="Try Again — Yours IELTS Partner"
              width={2172}
              height={724}
              className="h-auto w-40"
            />
          </Link>
          <div className="mt-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-foreground">Admin dashboard</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {admin.role === 'PRIMARY_ADMIN' ? 'Primary admin' : 'Secondary admin'}
            </p>
          </div>
        </div>

        <AdminNav role={admin.role} />

        <div className="hidden border-t p-3 lg:block">
          <Link
            href="/dashboard"
            className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            View student site
            <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        </div>
      </aside>

      <main className="min-w-0 px-6 py-8 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}