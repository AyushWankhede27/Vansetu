import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { STATUS_LABELS } from '../../shared/rules';
import type { ApplicationRecord } from '../../shared/types';
import { daysRemainingLabel } from '../../lib/utils';
import { Button, Card, EmptyState, Skeleton, StatusText, statusToTone } from '../../components/ui/primitives';

export function InstituteWorkspace() {
  const { notify, user } = useApp();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['applications'],
    queryFn: () => apiRequest<{ applications: ApplicationRecord[] }>('/applications'),
  });

  async function confirmEnrolment(app: ApplicationRecord) {
    await apiRequest(`/applications/${app.id}/transition`, {
      method: 'POST',
      body: JSON.stringify({
        toStatus: 'submitted',
        expectedVersion: app.version,
        reason: `Enrolment and proposal verified by ${user?.fullName} for ${app.institutionName}.`,
      }),
    });
    await qc.invalidateQueries({ queryKey: ['applications'] });
    notify(`Confirmed ${app.referenceCode}`, 'success', 'Forwarded to document verification queue.');
  }

  async function sendReminder(app: ApplicationRecord) {
    await apiRequest(`/institute/${app.id}/remind`, { method: 'POST' });
    await qc.invalidateQueries({ queryKey: ['applications'] });
    notify(`Escalation reminder sent for ${app.referenceCode}`, 'info', 'Overdue checks never auto-reject students.');
  }

  if (isLoading) return <Skeleton className="h-72" />;
  const apps = data?.applications || [];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="font-display text-2xl font-bold">Assigned institution queue</h2>
        <p className="text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
          Strict server-side isolation: you can only view and confirm students belonging to your assigned institution. Overdue checks escalate and never auto-reject.
        </p>
      </div>

      {apps.length === 0 ? (
        <EmptyState title="No records for your institution" description="Assigned applications will appear here." />
      ) : (
        <div className="space-y-4">
          {apps.map((app) => (
            <Card key={app.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">
                  <span className="font-num font-bold text-[#102A43] dark:text-[#F1F5F4]">{app.referenceCode}</span>
                  <span aria-hidden="true">·</span>
                  <span>{app.schemeCode}</span>
                  <span aria-hidden="true">·</span>
                  <span>{app.institutionName}</span>
                  {app.deadlineAt && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-num">{daysRemainingLabel(app.deadlineAt)}</span>
                    </>
                  )}
                </div>
                <p className="font-semibold text-base">
                  {app.studentName} — {app.formData.targetProgramme}
                </p>
                <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">
                  Escalations sent: <strong className="font-num">{app.escalationCount}</strong> · Next: {app.nextActionLabel}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <StatusText tone={statusToTone(app.status)} label={STATUS_LABELS[app.status]} />
                {app.status === 'institution_pending' && (
                  <>
                    <Button variant="secondary" size="sm" onClick={() => void sendReminder(app)}>
                      <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                      Send reminder
                    </Button>
                    <Button size="sm" onClick={() => void confirmEnrolment(app)}>
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Confirm enrolment
                    </Button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
