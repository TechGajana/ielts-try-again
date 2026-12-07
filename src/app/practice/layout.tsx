import StudentFooter from '@/components/student-footer';
import StudentProtection from '@/components/student-protection';

export default function PracticeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <StudentProtection />
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      <StudentFooter />
    </div>
  );
}
