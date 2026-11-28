import StudentFooter from '@/components/student-footer';
import StudentProtection from '@/components/student-protection';

export default function MockTestsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StudentProtection />
      {children}
      <StudentFooter />
    </>
  );
}
