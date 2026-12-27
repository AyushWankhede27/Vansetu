import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, RotateCcw } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { formatIstDate, formatIstDateTime, ROLE_LABELS } from '../../shared/rules';
import type { AuditRecord, GrievanceTicket, PaymentInstalment, PublicUser } from '../../shared/types';
import { formatInr } from '../../lib/utils';
import { Button, Card, Skeleton, StatusText, statusToTone, Textarea } from '../../components/ui/primitives';

export function FinanceWorkspace() {
  const { notify } = useApp();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['finance-payments'],
    queryFn: () => apiRequest<{ payments: PaymentInstalment[] }>('/finance/payments'),
  });

  async function runAction(id: string, action: 'mark_paid' | 'retry' | 'reconcile') {
    await apiRequest(`/finance/payments/${id}/action`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
    await qc.invalidateQueries({ queryKey: ['finance-payments'] });
    notify(`Simulated ledger updated: ${action.replace('_', ' ')}`, 'success');
  }

  if (isLoading) return <Skeleton className="h-72" />;
  const payments = data?.payments || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Finance sanctions & simulated ledger</h2>
          <p className="text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
            Demonstration ledger only. No real bank rails or money transfers occur.
          </p>
        </div>
        <a
          href="/api/finance/export.csv"
          className="h-10 px-4 inline-flex items-center gap-2 rounded-[10px] border border-[#D9E2DF] dark:border-[#253D38] bg-white dark:bg-[#12221F] text-sm font-medium hover:bg-[#F0F4F2]"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Export CSV
        </a>
      </div>

      <div className="space-y-3">
        {payments.map((p) => (
          <Card key={p.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-num text-[#4B5D6B]">{p.sanctionRef} · {p.studentName} ({p.schemeCode})</p>
              <p className="font-semibold text-sm">{p.instalmentLabel}</p>
              <p className="text-xs font-num text-[#4B5D6B]">
                Scheduled: {formatIstDate(p.scheduledDate)} · Reconciled: {p.reconciled ? 'Yes' : 'No'}
                {p.utrReference ? ` · Ref: ${p.utrReference}` : ''}
              </p>
              {p.failureReason && (
                <p className="text-xs text-[#A61D1D] dark:text-[#FCA5A5]">{p.failureReason}</p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="text-right">
                <p className="font-num font-bold text-base">{formatInr(p.amountInr)}</p>
                <StatusText tone={statusToTone(p.status)} label={p.status} />
              </div>
              {p.status === 'failed' && (
                <Button size="sm" variant="amber" onClick={() => void runAction(p.id, 'retry')}>
                  Retry simulated
                </Button>
              )}
              {(p.status === 'scheduled' || p.status === 'pending') && (
                <Button size="sm" onClick={() => void runAction(p.id, 'mark_paid')}>
                  Record paid (demo)
                </Button>
              )}
              {p.status === 'paid' && !p.reconciled && (
                <Button size="sm" variant="secondary" onClick={() => void runAction(p.id, 'reconcile')}>
                  Reconcile
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function GrievanceWorkspace() {
  const { notify } = useApp();
  const qc = useQueryClient();
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['tickets'],
    queryFn: () => apiRequest<{ tickets: GrievanceTicket[] }>('/tickets'),
  });

  async function respond(ticketId: string, status: 'in_review' | 'resolved') {
    const msg = (replyText[ticketId] || '').trim();
    if (msg.length < 2) {
      notify('Enter a response message first.', 'warning');
      return;
    }
    await apiRequest(`/tickets/${ticketId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ message: msg, status }),
    });
    setReplyText({ ...replyText, [ticketId]: '' });
    await qc.invalidateQueries({ queryKey: ['tickets'] });
    notify(`Ticket updated: ${status.replace('_', ' ')}`, 'success');
  }

  if (isLoading) return <Skeleton className="h-72" />;
  const tickets = data?.tickets || [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">Grievances & appeals queue</h2>
        <p className="text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
          Track ticket SLA dates, respond with recorded history, and resolve student appeals.
        </p>
      </div>
      <div className="space-y-4">
        {tickets.map((t) => (
          <Card key={t.id} className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-num font-bold">
                {t.ticketNumber} · {t.createdByName} · Due {formatIstDate(t.dueDate)}
              </p>
              <StatusText tone={statusToTone(t.status)} label={t.status.replace('_', ' ')} />
            </div>
            <h3 className="font-semibold text-base">{t.subject}</h3>
            <p className="text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">{t.description}</p>
            {t.responses.length > 0 && (
              <div className="space-y-2 border-t border-[#E6ECEA] dark:border-[#1E332E] pt-3">
                {t.responses.map((r) => (
                  <div key={r.id} className="text-xs bg-[#F7F9F8] dark:bg-[#0F1D1A] rounded-[10px] p-3">
                    <p className="font-semibold">{r.authorName} ({ROLE_LABELS[r.authorRole]})</p>
                    <p className="mt-0.5 text-[#4B5D6B] dark:text-[#B0C2BE]">{r.message}</p>
                  </div>
                ))}
              </div>
            )}
            <Textarea
              placeholder="Write official response..."
              value={replyText[t.id] || ''}
              onChange={(e) => setReplyText({ ...replyText, [t.id]: e.target.value })}
              className="min-h-[64px]"
            />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => void respond(t.id, 'in_review')}>
                Post update
              </Button>
              <Button size="sm" onClick={() => void respond(t.id, 'resolved')}>
                Resolve ticket
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function SuperAdminWorkspace() {
  const { notify } = useApp();
  const qc = useQueryClient();
  const [resetting, setResetting] = useState(false);

  const { data: adminData } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => apiRequest<{ users: PublicUser[]; meta: { lastResetAt: string; retentionDays: number } }>('/admin/users'),
  });

  const { data: auditData } = useQuery({
    queryKey: ['audit'],
    queryFn: () => apiRequest<{ auditRecords: AuditRecord[] }>('/audit'),
  });

  async function resetDemo() {
    setResetting(true);
    try {
      await apiRequest('/admin/reset-demo', { method: 'POST' });
      await qc.invalidateQueries();
      notify('Local demo data restored to initial baseline', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to reset demo.', 'error');
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">System governance & audit log</h2>
          <p className="text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
            Protected immutable audit trail, role permissions directory, and resettable demo state.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void resetDemo()} disabled={resetting}>
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          {resetting ? 'Resetting...' : 'Reset demo data'}
        </Button>
      </div>

      <Card className="p-5 overflow-x-auto">
        <h3 className="font-display text-lg font-bold mb-3">Role permissions directory</h3>
        <table className="w-full text-sm border-collapse min-w-[560px]">
          <thead>
            <tr className="border-b border-[#D9E2DF] dark:border-[#253D38] text-left text-xs text-[#4B5D6B]">
              <th className="py-2 pr-3 font-medium">Name</th>
              <th className="py-2 pr-3 font-medium">Email</th>
              <th className="py-2 pr-3 font-medium">Role</th>
              <th className="py-2 font-medium">MFA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF2F0] dark:divide-[#1E332E]">
            {(adminData?.users || []).map((u) => (
              <tr key={u.id}>
                <td className="py-2 pr-3 font-medium">{u.fullName}</td>
                <td className="py-2 pr-3 text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">{u.email}</td>
                <td className="py-2 pr-3 text-xs">{ROLE_LABELS[u.role]}</td>
                <td className="py-2 text-xs">{u.mfaEnabled ? 'Required (demo)' : 'Optional'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="p-5">
        <h3 className="font-display text-lg font-bold mb-3">Protected audit events</h3>
        <div className="divide-y divide-[#EEF2F0] dark:divide-[#1E332E] max-h-96 overflow-y-auto">
          {(auditData?.auditRecords || []).map((ev) => (
            <div key={ev.id} className="py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-[#102A43] dark:text-[#F1F5F4]">
                  {ev.action} · {ev.targetId}
                </p>
                <p className="text-[#4B5D6B] dark:text-[#B0C2BE] mt-0.5">
                  {ev.details} (by {ev.actorName} — {ROLE_LABELS[ev.actorRole]})
                </p>
              </div>
              <span className="font-num text-[#4B5D6B] shrink-0">{formatIstDateTime(ev.timestamp)}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
