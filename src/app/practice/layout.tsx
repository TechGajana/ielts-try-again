import StudentFooter from '@/components/student-footer';

export default function PracticeLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <StudentFooter />
    </>
  );
}
