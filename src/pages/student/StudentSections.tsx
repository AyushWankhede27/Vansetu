import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import {
  clearAllOfflineDrafts,
  isOfflineDraftsEnabled,
  setOfflineDraftsEnabled,
} from '../../lib/offlineDrafts';
import { DOCUMENT_LABELS, formatIstDate, formatIstDateTime, STATUS_LABELS } from '../../shared/rules';
import type {
  ApplicationRecord,
  GrievanceTicket,
  NotificationItem,
  PaymentInstalment,
  ProgressMilestone,
  RuleCheckResult,
  WorkflowEvent,
} from '../../shared/types';
import { formatInr } from '../../lib/utils';
import {
  Button,
  Card,
  EmptyState,
  Input,
  Label,
  Select,
  Skeleton,
  StatusText,
  statusToTone,
  Textarea,
} from '../../components/ui/primitives';
import { DocumentResolveDialog, type SignedDocument } from './DocumentResolveDialog';

export function StudentApplicationsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['applications'],
    queryFn: () => apiRequest<{ applications: ApplicationRecord[] }>('/applications'),
  });

  if (isLoading) return <Skeleton className="h-64" />;
  const apps = data?.applications || [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold">My applications</h2>
        <Link
          to="/app/student/apply"
          className="h-10 px-4 inline-flex items-center rounded-[10px] bg-[#0B5D46] text-white text-sm font-medium hover:bg-[#084937]"
        >
          New application
        </Link>
      </div>
      {apps.length === 0 ? (
        <EmptyState title="No applications yet" description="Start a draft for NFST or NOS to see it tracked here." />
      ) : (
        <div className="space-y-3">
          {apps.map((app) => (
            <Card key={app.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-num text-[#4B5D6B] dark:text-[#B0C2BE]">
                  {app.referenceCode} · {app.schemeCode} · {app.schemeVersionLabel}
                </p>
                <p className="font-semibold">{app.formData.targetProgramme}</p>
                <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">
                  Next: {app.nextActionLabel} · Responsible: {app.nextResponsibleName}
                </p>
              </div>
              <div className="flex flex-col sm:items-end gap-2">
                <StatusText tone={statusToTone(app.status)} label={STATUS_LABELS[app.status]} />
                <Link
                  to={`/app/student/applications/${app.id}`}
                  className="text-xs font-semibold text-[#0B5D46] dark:text-[#5EEAD4] hover:underline"
                >
                  Open record
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function StudentApplicationDetailPage() {
  const { id } = useParams();
  const [resolveOpen, setResolveOpen] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['application-detail', id],
    queryFn: () =>
      apiRequest<{
        application: ApplicationRecord;
        documents: SignedDocument[];
        timeline: WorkflowEvent[];
        ruleEvaluation: { overall: string; results: RuleCheckResult[] };
      }>(`/applications/${id}`),
    enabled: Boolean(id),
  });

  if (isLoading) return <Skeleton className="h-96" />;
  if (error || !data) {
    return (
      <Card className="p-6 text-sm text-[#A61D1D] dark:text-[#FCA5A5]">
        {error instanceof Error ? error.message : 'Application not found or permission denied.'}
      </Card>
    );
  }

  const { application, documents, timeline, ruleEvaluation } = data;
  const flaggedDoc = documents.find((d) => d.id === application.flaggedDocId || d.verificationState === 'flagged');

  return (
    <div className="space-y-6">
      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-num text-[#4B5D6B] dark:text-[#B0C2BE]">
            {application.referenceCode} · Pinned to {application.schemeVersionLabel}
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold">{application.formData.targetProgramme}</h2>
          <p className="text-sm text-[#4B5D6B] dark:text-[#B0C2BE] mt-0.5">
            {application.institutionName} · {application.nextActionLabel}
          </p>
        </div>
        <div className="flex flex-col sm:items-end gap-2">
          <StatusText tone={statusToTone(application.status)} label={STATUS_LABELS[application.status]} />
          {application.status === 'correction_required' && flaggedDoc && (
            <Button variant="amber" size="sm" onClick={() => setResolveOpen(true)}>
              Resolve now
            </Button>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-5 space-y-4">
          <h3 className="font-display text-lg font-bold">Document versions</h3>
          <div className="space-y-3">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="rounded-[12px] border border-[#E0E8E5] dark:border-[#203530] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold">
                    {DOCUMENT_LABELS[doc.docType]} · v{doc.versionNumber}
                  </p>
                  <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">{doc.fileName}</p>
                  <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">{doc.qualityCheck.summary}</p>
                </div>
                <div className="flex flex-col sm:items-end gap-2 shrink-0">
                  <StatusText tone={statusToTone(doc.verificationState)} label={doc.verificationState} />
                  {doc.signedUrl && (
                    <a
                      href={doc.signedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-[#0B5D46] dark:text-[#5EEAD4] hover:underline"
                    >
                      Open private view
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-5 p-5 space-y-4">
          <h3 className="font-display text-lg font-bold">Rule evaluation trace</h3>
          <ul className="space-y-3 text-xs">
            {ruleEvaluation.results.map((r) => (
              <li key={r.ruleId} className="pb-3 border-b border-[#E6ECEA] dark:border-[#1E332E] last:border-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm">{r.label}</span>
                  <StatusText tone={statusToTone(r.status)} label={r.status.replaceAll('_', ' ')} />
                </div>
                <p className="text-[#4B5D6B] dark:text-[#B0C2BE] mt-1">
                  {r.observed} · {r.clause}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="p-5 space-y-3">
        <h3 className="font-display text-lg font-bold">Audit timeline</h3>
        <div className="space-y-3">
          {timeline.map((evt) => (
            <div key={evt.id} className="text-sm border-b border-[#E6ECEA] dark:border-[#1E332E] pb-3 last:border-0">
              <p className="font-semibold">{STATUS_LABELS[evt.toStatus]}</p>
              <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE] mt-0.5">{evt.reason}</p>
              <p className="text-[11px] font-num text-[#4B5D6B] mt-1">
                {evt.actorName} ({evt.actorRole}) · {evt.ruleVersionLabel} · {formatIstDateTime(evt.timestamp)}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {flaggedDoc && (
        <DocumentResolveDialog
          open={resolveOpen}
          onClose={() => setResolveOpen(false)}
          applicationId={application.id}
          applicationRef={application.referenceCode}
          flaggedDoc={flaggedDoc}
          declaredCertificateNo={application.formData.incomeCertificateNo}
          declaredIncome={application.formData.annualIncomeInr}
          declaredName={application.formData.fullName}
        />
      )}
    </div>
  );
}

export function StudentDocumentsPage() {
  const { notify } = useApp();
  const { data } = useQuery({
    queryKey: ['applications'],
    queryFn: () => apiRequest<{ applications: ApplicationRecord[] }>('/applications'),
  });
  const [digiResult, setDigiResult] = useState<string | null>(null);

  async function tryDigiLockerMock() {
    const res = await apiRequest<{ notice: string; record: { referenceNo: string; issuer: string } }>(
      '/integrations/digilocker/fetch-sample',
      { method: 'POST' }
    );
    setDigiResult(`${res.notice} Sample ref: ${res.record.referenceNo} (${res.record.issuer})`);
    notify('Mock DigiLocker metadata fetched', 'info');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Document vault</h2>
          <p className="text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
            Private expiring view links. Previous versions remain preserved for audit traceability.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void tryDigiLockerMock()}>
          Try mock DigiLocker fetch
        </Button>
      </div>
      {digiResult && (
        <Card className="p-4 text-xs bg-[#FEF6E4] dark:bg-[#2E220D] border-[#F59E0B] text-[#8A4B00] dark:text-[#FCD34D]">
          {digiResult}
        </Card>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(data?.applications || []).map((app) => (
          <Card key={app.id} className="p-5 space-y-2">
            <p className="text-xs font-num text-[#4B5D6B]">{app.referenceCode} · {app.schemeCode}</p>
            <p className="font-semibold">{app.formData.targetProgramme}</p>
            <StatusText tone={statusToTone(app.status)} label={STATUS_LABELS[app.status]} />
            <div className="pt-2">
              <Link
                to={`/app/student/applications/${app.id}`}
                className="text-xs font-semibold text-[#0B5D46] dark:text-[#5EEAD4] hover:underline"
              >
                Inspect document versions
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function StudentNotificationsPage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => apiRequest<{ notifications: NotificationItem[] }>('/student/notifications'),
  });

  async function markRead(id: string) {
    await apiRequest(`/student/notifications/${id}/read`, { method: 'POST' });
    await qc.invalidateQueries({ queryKey: ['notifications'] });
  }

  const items = data?.notifications || [];
  return (
    <div className="space-y-4">
      <h2 className="font-display text-2xl font-bold">Notifications</h2>
      {items.length === 0 ? (
        <EmptyState title="You are all caught up" description="Updates from reviewers and institutions will appear here." />
      ) : (
        items.map((n) => (
          <Card key={n.id} className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${!n.read ? 'border-[#0B5D46]' : ''}`}>
            <div>
              <StatusText tone={n.severity === 'warning' ? 'warning' : n.severity === 'success' ? 'success' : 'info'} label={n.read ? 'Read' : 'New'} />
              <h3 className="mt-1 font-semibold text-sm">{n.title}</h3>
              <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE] mt-0.5">{n.body}</p>
              <p className="text-[11px] font-num text-[#4B5D6B] mt-1">{formatIstDateTime(n.createdAt)}</p>
            </div>
            {!n.read && (
              <Button size="sm" variant="secondary" onClick={() => void markRead(n.id)}>
                Mark read
              </Button>
            )}
          </Card>
        ))
      )}
    </div>
  );
}

export function StudentPaymentsPage() {
  const { data } = useQuery({
    queryKey: ['student-payments'],
    queryFn: () => apiRequest<{ payments: PaymentInstalment[] }>('/finance/payments'),
  });
  const payments = data?.payments || [];
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-bold">Simulated fellowship instalments</h2>
        <p className="text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
          All sanction references and instalment statuses are simulated demonstrations. No real funds are transferred.
        </p>
      </div>
      {payments.length === 0 ? (
        <EmptyState
          title="No fellowship instalments yet"
          description="Once an application is approved and awarded, scheduled demo instalments appear here."
        />
      ) : (
        <div className="space-y-3">
          {payments.map((p) => (
            <Card key={p.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-num text-[#4B5D6B]">{p.sanctionRef}</p>
                <p className="font-semibold text-sm mt-0.5">{p.instalmentLabel}</p>
                <p className="text-xs font-num text-[#4B5D6B] mt-0.5">Scheduled: {formatIstDate(p.scheduledDate)}</p>
              </div>
              <div className="sm:text-right">
                <p className="font-num font-bold text-base">{formatInr(p.amountInr)}</p>
                <StatusText tone={statusToTone(p.status)} label={p.status} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function StudentProgressPage() {
  const { notify } = useApp();
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['progress'],
    queryFn: () => apiRequest<{ milestones: ProgressMilestone[] }>('/progress'),
  });

  async function submitMilestone(id: string) {
    await apiRequest(`/progress/${id}/submit`, {
      method: 'POST',
      body: JSON.stringify({ note: 'Sample continuation report uploaded for demo review.' }),
    });
    await qc.invalidateQueries({ queryKey: ['progress'] });
    notify('Progress report submitted', 'success');
  }

  const milestones = data?.milestones || [];
  return (
    <div className="space-y-5">
      <h2 className="font-display text-2xl font-bold">Fellowship progress milestones</h2>
      {milestones.length === 0 ? (
        <EmptyState title="No active award milestones" description="Milestones appear after an NFST or NOS award is recorded." />
      ) : (
        milestones.map((m) => (
          <Card key={m.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-num text-[#4B5D6B]">{m.schemeCode} · Due {formatIstDate(m.dueDate)}</p>
              <p className="font-semibold text-sm mt-0.5">{m.title}</p>
              <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE] mt-0.5">{m.description}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <StatusText tone={statusToTone(m.status)} label={m.status.replaceAll('_', ' ')} />
              {m.status === 'upcoming' && (
                <Button size="sm" onClick={() => void submitMilestone(m.id)}>
                  Submit demo report
                </Button>
              )}
            </div>
          </Card>
        ))
      )}
    </div>
  );
}

export function StudentGrievancesPage() {
  const { notify } = useApp();
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['tickets'],
    queryFn: () => apiRequest<{ tickets: GrievanceTicket[] }>('/tickets'),
  });
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('eligibility_appeal');
  const [isAppeal, setIsAppeal] = useState(true);

  async function createTicket(e: React.FormEvent) {
    e.preventDefault();
    await apiRequest('/tickets', {
      method: 'POST',
      body: JSON.stringify({ subject, description, category, isAppeal }),
    });
    setSubject('');
    setDescription('');
    await qc.invalidateQueries({ queryKey: ['tickets'] });
    notify('Ticket recorded', 'success');
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <Card className="lg:col-span-5 p-5">
        <h2 className="font-display text-lg font-bold mb-4">Raise grievance or appeal</h2>
        <form onSubmit={createTicket} className="space-y-3">
          <div>
            <Label htmlFor="grv-cat">Category</Label>
            <Select id="grv-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="eligibility_appeal">Eligibility appeal</option>
              <option value="document_issue">Document issue</option>
              <option value="delay_escalation">Delay escalation</option>
              <option value="payment_query">Payment query</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="grv-sub">Subject</Label>
            <Input id="grv-sub" value={subject} onChange={(e) => setSubject(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="grv-desc">Details</Label>
            <Textarea id="grv-desc" value={description} onChange={(e) => setDescription(e.target.value)} required />
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={isAppeal} onChange={(e) => setIsAppeal(e.target.checked)} className="accent-[#0B5D46]" />
            <span>Mark as formal appeal</span>
          </label>
          <Button type="submit" className="w-full">Submit ticket</Button>
        </form>
      </Card>

      <div className="lg:col-span-7 space-y-3">
        <h2 className="font-display text-lg font-bold">Your tickets</h2>
        {(data?.tickets || []).length === 0 ? (
          <EmptyState title="No tickets raised" description="Any grievances or appeals you submit appear here with SLA dates." />
        ) : (
          (data?.tickets || []).map((t) => (
            <Card key={t.id} className="p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-num font-bold">{t.ticketNumber}{t.isAppeal ? ' · Appeal' : ''}</span>
                <StatusText tone={statusToTone(t.status)} label={t.status.replaceAll('_', ' ')} />
              </div>
              <p className="font-semibold text-sm">{t.subject}</p>
              <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">{t.description}</p>
              <p className="text-[11px] font-num text-[#4B5D6B]">Due: {formatIstDate(t.dueDate)} · Assignee: {t.assigneeName}</p>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

export function StudentSettingsPage() {
  const { consent, refreshSession, notify, lowDataMode, setLowDataMode } = useApp();
  const [profileReuse, setProfileReuse] = useState(consent?.profileReuseAllowed ?? true);
  const [docReuse, setDocReuse] = useState(consent?.documentReuseAllowed ?? true);
  const [facilitator, setFacilitator] = useState(consent?.facilitatorModeEnabled ?? false);
  const [alerts, setAlerts] = useState(consent?.smsEmailAlertsAllowed ?? true);
  const [offlineOptIn, setOfflineOptIn] = useState(isOfflineDraftsEnabled());

  async function saveConsent() {
    await apiRequest('/student/consent', {
      method: 'PUT',
      body: JSON.stringify({
        profileReuseAllowed: profileReuse,
        documentReuseAllowed: docReuse,
        facilitatorModeEnabled: facilitator,
        smsEmailAlertsAllowed: alerts,
      }),
    });
    await refreshSession();
    notify('Consent preferences saved', 'success');
  }

  return (
    <div className="max-w-2xl space-y-6">
      <h2 className="font-display text-2xl font-bold">Scholarship passport & consent</h2>
      <Card className="p-6 space-y-4">
        <label className="flex items-start gap-3 text-sm cursor-pointer">
          <input type="checkbox" checked={profileReuse} onChange={(e) => setProfileReuse(e.target.checked)} className="mt-1 h-4 w-4 accent-[#0B5D46]" />
          <span>Allow profile reuse to prefill future scholarship drafts (revocable anytime).</span>
        </label>
        <label className="flex items-start gap-3 text-sm cursor-pointer">
          <input type="checkbox" checked={docReuse} onChange={(e) => setDocReuse(e.target.checked)} className="mt-1 h-4 w-4 accent-[#0B5D46]" />
          <span>Allow verified certificate reuse across NFST and NOS applications.</span>
        </label>
        <label className="flex items-start gap-3 text-sm cursor-pointer">
          <input type="checkbox" checked={facilitator} onChange={(e) => setFacilitator(e.target.checked)} className="mt-1 h-4 w-4 accent-[#0B5D46]" />
          <span>Enable consent-based facilitator drafting mode (I retain final submission).</span>
        </label>
        <label className="flex items-start gap-3 text-sm cursor-pointer">
          <input type="checkbox" checked={alerts} onChange={(e) => setAlerts(e.target.checked)} className="mt-1 h-4 w-4 accent-[#0B5D46]" />
          <span>Receive sandbox email/SMS deadline reminders.</span>
        </label>
        <Button onClick={() => void saveConsent()}>Save consent settings</Button>
      </Card>

      <Card className="p-6 space-y-4">
        <h3 className="font-display text-lg font-bold">Low-data & shared device privacy</h3>
        <label className="flex items-start gap-3 text-sm cursor-pointer">
          <input type="checkbox" checked={lowDataMode} onChange={(e) => setLowDataMode(e.target.checked)} className="mt-1 h-4 w-4 accent-[#0B5D46]" />
          <span>Low-data mode (pauses decorative illustrations).</span>
        </label>
        <label className="flex items-start gap-3 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={offlineOptIn}
            onChange={(e) => {
              setOfflineOptIn(e.target.checked);
              setOfflineDraftsEnabled(e.target.checked);
            }}
            className="mt-1 h-4 w-4 accent-[#0B5D46]"
          />
          <span>Opt-in to save form drafts offline in this browser (private documents are never cached).</span>
        </label>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            clearAllOfflineDrafts();
            notify('Local offline drafts cleared from this device', 'info');
          }}
        >
          Delete local drafts on this device
        </Button>
      </Card>
    </div>
  );
}
