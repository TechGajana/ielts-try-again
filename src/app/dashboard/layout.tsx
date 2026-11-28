import { cookies } from 'next/headers';
import { adminAuth } from '@/lib/firebase-admin';
import { redirect } from 'next/navigation';
import StudentProtection from '@/components/student-protection';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const sessionCookie = (await cookies()).get('session')?.value;
  if (!sessionCookie) redirect('/login');

  try {
    await adminAuth.verifySessionCookie(sessionCookie, true);
  } catch {
    redirect('/login');
  }

  return (
    <div>
      <StudentProtection />
      {children}
    </div>
  );
}