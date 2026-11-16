import { notFound, redirect } from 'next/navigation';
import { getSessionStudentId, loadMock } from '@/lib/mock';
import { getStudentOrganization } from '@/lib/organizations';
import MockClient from './MockClient';

export default async function MockPage({ params }: { params: Promise<{ mockId: string }> }) {
  const { mockId } = await params;
  const studentId = await getSessionStudentId();
  const load = await loadMock(studentId, mockId);
  const organization = await getStudentOrganization(studentId);

  if (load.kind === 'missing') notFound();
  if (load.kind === 'closed') redirect(`/mock-tests/${mockId}/results`);

  return (
    <MockClient
      mockId={mockId}
      load={load}
      instituteLogoUrl={organization?.logoUrl}
      instituteName={organization?.name}
    />
  );
}