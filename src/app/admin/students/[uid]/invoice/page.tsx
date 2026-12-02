import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { getStudentProfile } from '@/lib/student-management';
import { getEnrollmentPlan } from '@/lib/enrollment-plans';
import InvoicePrintButton from './InvoicePrintButton';

const inr = (amount: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(amount);

export default async function StudentInvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ uid: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const [{ uid }, query] = await Promise.all([params, searchParams]);
  const student = await getStudentProfile(uid);
  if (!student) notFound();

  const plan = getEnrollmentPlan(student.enrollmentPlanId);
  const invoiceDate = student.enrollmentDate || new Date().toISOString().slice(0, 10);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="invoice-no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="outline"><Link href={`/admin/students/${student.uid}`}>Back to student</Link></Button>
        <InvoicePrintButton autoPrint={query.autoprint === '1'} />
      </div>

      <article className="invoice-print rounded-2xl border bg-white p-8 text-slate-900 shadow-sm sm:p-12">
        <header className="flex items-start justify-between gap-6 border-b pb-8">
          <div className="flex min-w-0 items-center gap-4">
            {student.organizationLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- signed R2 URL
              <img src={student.organizationLogoUrl} alt={`${student.organizationName} logo`} className="max-h-20 max-w-44 object-contain" />
            ) : (
              <Image src="/try-again-logo.png" alt="Try Again IELTS" width={2170} height={720} className="h-auto w-40 object-contain" />
            )}
            {student.organizationName && <p className="text-sm font-semibold">{student.organizationName}</p>}
          </div>
          <div className="text-right">
            <h1 className="text-3xl font-bold tracking-tight">INVOICE</h1>
            <p className="mt-2 text-sm text-slate-500">Invoice #{student.studentId}</p>
            <p className="text-sm text-slate-500">Date: {invoiceDate}</p>
          </div>
        </header>

        <section className="grid gap-8 border-b py-8 sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Bill to</h2>
            <p className="mt-2 font-semibold">{student.fullName}</p>
            <p className="text-sm text-slate-600">{student.email}</p>
            {student.phone && <p className="text-sm text-slate-600">{student.phone}</p>}
          </div>
          <div className="sm:text-right">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Access term</h2>
            <p className="mt-2 font-semibold">{plan?.accessDuration ?? '1 year'}</p>
          </div>
        </section>

        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase tracking-wider text-slate-500">
              <th className="py-4 font-medium">Description</th>
              <th className="py-4 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b">
              <td className="py-5">
                <p className="font-semibold">{plan?.label ?? 'IELTS practice access'}</p>
                <p className="mt-1 text-slate-500">1 year access</p>
              </td>
              <td className="py-5 text-right font-semibold tabular-nums">{inr(student.totalFees)}</td>
            </tr>
          </tbody>
        </table>

        <section className="ml-auto mt-6 max-w-xs space-y-3 text-sm">
          <div className="flex justify-between gap-6">
            <span className="text-slate-500">Invoice total</span>
            <span className="font-semibold tabular-nums">{inr(student.totalFees)}</span>
          </div>
          <div className="flex justify-between gap-6">
            <span className="text-slate-500">Paid</span>
            <span className="tabular-nums">{inr(student.paidFees)}</span>
          </div>
          <div className="flex justify-between gap-6 border-t pt-3 text-base">
            <span className="font-semibold">Balance due</span>
            <span className="font-bold tabular-nums">{inr(student.pendingFees)}</span>
          </div>
        </section>

        <footer className="mt-16 border-t pt-5 text-center text-xs text-slate-500">
          Powered by IELTS Try Again · tryagainielts.in
        </footer>
      </article>
    </div>
  );
}
