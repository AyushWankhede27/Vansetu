import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { formatIstDateTime, STATUS_LABELS } from '../../shared/rules';
import type { ApplicationRecord, WorkflowEvent } from '../../shared/types';
import { daysRemainingLabel } from '../../lib/utils';
import { Button, Card, ErrorState, Skeleton, StatusText, statusToTone } from '../../components/ui/primitives';
import { DocumentResolveDialog, type SignedDocument } from './DocumentResolveDialog';

interface AppListResponse {
  applications: (ApplicationRecord & { documentCount: number })[];
}

interface AppDetailResponse {
  application: ApplicationRecord;
  documents: SignedDocument[];
  timeline: WorkflowEvent[];
}

export function StudentOverview() {
  const { user, profile } = useApp();
  const navigate = useNavigate();
  const [resolveOpen, setResolveOpen] = useState(false);

  const { data: listData, isLoading, error, refetch } = useQuery({
    queryKey: ['applications'],
    queryFn: () => apiRequest<AppListResponse>('/applications'),
  });

  const flaggedApp = listData?.applications.find((a) => a.status === 'correction_required');
  const primaryAppId = flaggedApp?.id || listData?.applications[0]?.id;

  const { data: primaryDetail } = useQuery({
    queryKey: ['application-detail', primaryAppId],
    queryFn: () => apiRequest<AppDetailResponse>(`/applications/${primaryAppId}`),
    enabled: Boolean(primaryAppId),
  });

  const flaggedDoc = primaryDetail?.documents.find(
    (d) => d.id === flaggedApp?.flaggedDocId || d.verificationState === 'flagged'
  );

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error instanceof Error ? error.message : 'Unable to load your workspace.'} onRetry={() => void refetch()} />;
  }

  const apps = listData?.applications || [];
  const pendingInstApp = apps.find((a) => a.status === 'institution_pending');

  return (
    <div className="space-y-6">
      {/* Priority warm amber banner for flagged application (Priya Kumari VS-1024) */}
      {flaggedApp && (
        <section
          role="region"
          aria-label="Action required"
          className="rounded-[14px] border border-[#F59E0B] bg-[#FEF6E4] dark:bg-[#2E220D] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
        >
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#8A4B00] dark:text-[#FCD34D]">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Action required · {flaggedApp.referenceCode} ({flaggedApp.schemeCode})</span>
              <span aria-hidden="true">·</span>
              <span className="font-num">{daysRemainingLabel(flaggedApp.deadlineAt)}</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#102A43] dark:text-[#FEF3C7]">
              Income certificate number is cropped
            </h2>
            <p className="text-sm text-[#4D3208] dark:text-[#FDE68A] leading-relaxed">
              {flaggedApp.flaggedReason}
            </p>
            <p className="text-xs text-[#6B460B] dark:text-[#FCD34D]">
              Next responsible person: <strong>{flaggedApp.nextResponsibleName}</strong> · Only this single document needs resubmission.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="amber"
              size="lg"
              onClick={() => setResolveOpen(true)}
              disabled={!flaggedDoc}
            >
              Resolve now
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </section>
      )}

      {/* Key metrics (clean single-level cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">Profile completion</p>
          <p className="mt-1 font-num text-2xl font-bold">{profile?.completionPercent ?? 90}%</p>
          <div className="mt-2 h-2 rounded-full bg-[#E6ECEA] dark:bg-[#1E332E] overflow-hidden">
            <div
              className="h-full bg-[#0B5D46] dark:bg-[#10B981]"
              style={{ width: `${profile?.completionPercent ?? 90}%` }}
            />
          </div>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">Active applications</p>
          <p className="mt-1 font-num text-2xl font-bold">{apps.length}</p>
          <p className="mt-1 text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">
            Pinned to immutable scheme versions
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">Pending tasks</p>
          <p className="mt-1 font-num text-2xl font-bold">
            {(flaggedApp ? 1 : 0) + (pendingInstApp ? 1 : 0)}
          </p>
          <p className="mt-1 text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">
            {flaggedApp ? '1 document resubmission' : 'No student corrections due'}
          </p>
        </Card>
      </div>

      {/* Applications summary + recent timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="font-display text-lg font-bold">Your applications</h2>
            <Button size="sm" variant="secondary" onClick={() => navigate('/app/student/apply')}>
              New application
            </Button>
          </div>
          <div className="divide-y divide-[#E6ECEA] dark:divide-[#1E332E]">
            {apps.map((app) => (
              <div key={app.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">
                    <span className="font-num font-bold text-[#102A43] dark:text-[#F1F5F4]">{app.referenceCode}</span>
                    <span aria-hidden="true">·</span>
                    <span>{app.schemeCode}</span>
                    <span aria-hidden="true">·</span>
                    <span>{app.schemeVersionLabel}</span>
                  </div>
                  <p className="text-sm font-medium truncate">{app.formData.targetProgramme}</p>
                  <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">
                    Next: {app.nextActionLabel} ({app.nextResponsibleName})
                  </p>
                </div>
                <div className="flex flex-col sm:items-end gap-2 shrink-0">
                  <StatusText tone={statusToTone(app.status)} label={STATUS_LABELS[app.status]} />
                  {app.status === 'correction_required' && flaggedDoc ? (
                    <Button size="sm" variant="amber" onClick={() => setResolveOpen(true)}>
                      Resolve now
                    </Button>
                  ) : (
                    <Link
                      to={`/app/student/applications/${app.id}`}
                      className="text-xs font-semibold text-[#0B5D46] dark:text-[#5EEAD4] hover:underline"
                    >
                      View details
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-5 p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold mb-4">
            Timeline · {primaryDetail?.application.referenceCode || user?.fullName}
          </h2>
          <ol className="space-y-4">
            {(primaryDetail?.timeline || []).map((evt) => (
              <li key={evt.id} className="flex items-start gap-3 text-sm">
                {evt.toStatus === 'correction_required' ? (
                  <AlertCircle className="w-4 h-4 text-[#B45309] dark:text-[#FCD34D] shrink-0 mt-1" aria-hidden="true" />
                ) : ['verified', 'approved', 'awarded', 'resubmitted'].includes(evt.toStatus) ? (
                  <CheckCircle2 className="w-4 h-4 text-[#066F4D] dark:text-[#5EEAD4] shrink-0 mt-1" aria-hidden="true" />
                ) : (
                  <Clock className="w-4 h-4 text-[#4B5D6B] dark:text-[#B0C2BE] shrink-0 mt-1" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-[#102A43] dark:text-[#F1F5F4]">
                    {STATUS_LABELS[evt.toStatus]}
                  </p>
                  <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE] mt-0.5 leading-relaxed">
                    {evt.reason}
                  </p>
                  <p className="text-[11px] font-num text-[#4B5D6B] dark:text-[#9AB0AA] mt-1">
                    {evt.actorName} · {formatIstDateTime(evt.timestamp)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      {flaggedApp && flaggedDoc && (
        <DocumentResolveDialog
          open={resolveOpen}
          onClose={() => setResolveOpen(false)}
          applicationId={flaggedApp.id}
          applicationRef={flaggedApp.referenceCode}
          flaggedDoc={flaggedDoc}
          declaredCertificateNo={flaggedApp.formData.incomeCertificateNo}
          declaredIncome={flaggedApp.formData.annualIncomeInr}
          declaredName={flaggedApp.formData.fullName}
        />
      )}
    </div>
  );
}
