import StudentFooter from '@/components/student-footer';

export default function MockTestsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <StudentFooter />
    </>
  );
}
