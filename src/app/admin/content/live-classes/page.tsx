import { AddTaskPanel, PageHeader } from '@/components/admin/ui';
import DeleteTaskButton from '@/components/admin/delete-task-button';
import LocalTime from '@/components/local-time';
import { listLiveClasses } from '@/lib/live-classes';
import { listBatches } from '@/lib/student-management';
import { listOrganizations } from '@/lib/organizations';
import LiveClassForm from './LiveClassForm';
import { deleteLiveClassAction } from './actions';

export default async function AdminLiveClassesPage() {
  const [classes, batches, organizations] = await Promise.all([
    listLiveClasses(),
    listBatches(),
    listOrganizations(),
  ]);

  return (
    <>
      <PageHeader
        title="Live classes"
        description="Schedule classes for selected batches or institutes, or grant access individually from the Students page."
      />

      <AddTaskPanel title="Schedule a class">
        <LiveClassForm
          batches={batches.filter((batch) => batch.status === 'active').map(({ id, name }) => ({ id, name }))}
          organizations={organizations.map(({ id, name }) => ({ id, name }))}
        />
      </AddTaskPanel>

      <h2 className="mb-5 text-lg font-semibold tracking-tight">Scheduled classes ({classes.length})</h2>

      {classes.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-muted/40 p-10 text-center">
          <p className="font-medium">No live classes yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Schedule the first one above.</p>
        </div>
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm">
          {classes.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{c.title}</p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {c.platform} · <LocalTime ms={c.scheduledAt} />
                </p>
                {(c.batchId || c.organizationId) && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Audience: {[
                      c.batchId ? batches.find((batch) => batch.id === c.batchId)?.name ?? 'Batch' : '',
                      c.organizationId ? organizations.find((organization) => organization.id === c.organizationId)?.name ?? 'Institute' : '',
                    ].filter(Boolean).join(' or ')}
                  </p>
                )}
              </div>
              <DeleteTaskButton action={deleteLiveClassAction.bind(null, c.id)} label={c.title} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}