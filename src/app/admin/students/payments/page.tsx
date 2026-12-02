import Link from 'next/link';
import { PageHeader } from '@/components/admin/ui';
import { listPaymentLedger } from '@/lib/student-management';

export default async function StudentPaymentsPage() {
  const payments = await listPaymentLedger();
  const total = payments.reduce((sum, payment) => sum + payment.amount, 0);

  return (
    <>
      <PageHeader title="Payment history" description="Review student fee payments and their references." />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">All payments</p>
          <p className="mt-1 font-semibold tabular-nums">
            <span>{payments.length} payment{payments.length === 1 ? '' : 's'}</span>
            <span className="mx-2 text-muted-foreground">·</span>
            <span className="text-muted-foreground">Total</span>{' '}
            <span className="text-lg font-bold text-primary">₹{total.toLocaleString('en-IN')}</span>
          </p>
        </div>
      </div>
      {payments.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-muted/40 p-10 text-center">
          <p className="font-medium">No payments found</p>
          <p className="mt-1 text-sm text-muted-foreground">Recorded payments will appear here.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs uppercase tracking-wider text-muted-foreground">
                  <th scope="col" className="px-5 py-3 font-medium">Date</th>
                  <th scope="col" className="px-5 py-3 font-medium">Student</th>
                  <th scope="col" className="px-5 py-3 font-medium">Amount</th>
                  <th scope="col" className="px-5 py-3 font-medium">Method</th>
                  <th scope="col" className="px-5 py-3 font-medium">Reference / note</th>
                  <th scope="col" className="px-5 py-3 font-medium">Recorded by</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {payments.map((payment) => (
                  <tr key={`${payment.studentId}-${payment.id}`}>
                    <td className="px-5 py-3.5 whitespace-nowrap text-muted-foreground">
                      {payment.paidAt ? new Date(payment.paidAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      {payment.studentName === '(deleted student)' ? (
                        <span>{payment.studentName}</span>
                      ) : (
                        <Link href={`/admin/students/${payment.studentId}`} className="font-medium hover:underline">
                          {payment.studentName}
                        </Link>
                      )}
                      <p className="text-xs text-muted-foreground">{payment.email}</p>
                    </td>
                    <td className="px-5 py-3.5 font-medium tabular-nums">₹{payment.amount.toLocaleString('en-IN')}</td>
                    <td className="px-5 py-3.5">{payment.method}</td>
                    <td className="px-5 py-3.5">
                      <p>{payment.reference || '—'}</p>
                      {payment.note && <p className="max-w-xs truncate text-xs text-muted-foreground">{payment.note}</p>}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">{payment.recordedBy || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
