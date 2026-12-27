import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import type { ApplicationRecord, ScreeningEvaluation } from '../../shared/types';
import { Button, Card, EmptyState, Label, Skeleton, StatusText, statusToTone, Textarea } from '../../components/ui/primitives';

interface EnrichedEval extends ScreeningEvaluation {
  application: ApplicationRecord | null;
  seatLimit: number;
  tieBreakOrder: string[];
}

export function ScreeningWorkspace() {
  const { notify } = useApp();
  const qc = useQueryClient();
  const [reasonMap, setReasonMap] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['screening'],
    queryFn: () => apiRequest<{ evaluations: EnrichedEval[] }>('/screening/evaluations'),
  });

  async function decide(
    appId: string,
    decision: 'approved' | 'waitlisted' | 'override_pending',
    declareConflict = false
  ) {
    const reason = (reasonMap[appId] || '').trim();
    if (reason.length < 5) {
      notify('Enter a written committee reason (minimum 5 characters).', 'warning');
      return;
    }
    try {
      await apiRequest(`/screening/${appId}/decide`, {
        method: 'POST',
        body: JSON.stringify({ decision, reason, declareConflict }),
      });
      await qc.invalidateQueries({ queryKey: ['screening'] });
      await qc.invalidateQueries({ queryKey: ['applications'] });
      notify(declareConflict ? 'Conflict recusal recorded' : `Committee decision: ${decision}`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save decision.', 'error');
    }
  }

  async function issueDemoAward(app: ApplicationRecord) {
    await apiRequest(`/applications/${app.id}/transition`, {
      method: 'POST',
      body: JSON.stringify({
        toStatus: 'awarded',
        expectedVersion: app.version,
        reason: 'Sanction issued and demo instalment scheduled after committee approval.',
      }),
    });
    await qc.invalidateQueries({ queryKey: ['screening'] });
    await qc.invalidateQueries({ queryKey: ['applications'] });
    notify(`Award issued for ${app.referenceCode}`, 'success');
  }

  if (isLoading) return <Skeleton className="h-72" />;
  const evals = data?.evaluations || [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">Screening committee merit board</h2>
        <p className="text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
          Traceable deterministic rule scores only. Overrides require written justification and second-reviewer confirmation.
        </p>
      </div>

      {evals.length === 0 ? (
        <EmptyState
          title="No applications in screening queue"
          description="Verify an application in the Verification workbench to populate deterministic merit breakdowns."
        />
      ) : (
        <div className="space-y-4">
          {evals.map((item) => (
            <Card key={item.id} className="p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-num text-[#4B5D6B] dark:text-[#B0C2BE]">
                    {item.application?.referenceCode} · {item.application?.schemeCode} · Seat limit: {item.seatLimit}
                  </p>
                  <h3 className="font-display text-xl font-bold mt-0.5">{item.application?.studentName}</h3>
                  <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">
                    Tie-break order: {item.tieBreakOrder.join(' → ')}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-xs text-[#4B5D6B]">Total deterministic score</p>
                  <p className="font-num text-3xl font-bold text-[#0B5D46] dark:text-[#5EEAD4]">
                    {item.totalScore} / 100
                  </p>
                  <StatusText tone={statusToTone(item.committeeDecision)} label={item.committeeDecision.replaceAll('_', ' ')} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 border-t border-b border-[#E6ECEA] dark:border-[#1E332E] py-3 text-xs">
                {item.breakdown.map((b) => (
                  <div key={b.criterionId}>
                    <p className="font-semibold">{b.label}</p>
                    <p className="font-num text-base font-bold mt-0.5">
                      {b.points} / {b.maxPoints}
                    </p>
                    <p className="text-[#4B5D6B] dark:text-[#B0C2BE]">{b.trace}</p>
                  </div>
                ))}
              </div>

              {item.application && (
                <div className="space-y-3">
                  <div>
                    <Label htmlFor={`scr-reason-${item.application.id}`}>Committee decision reason</Label>
                    <Textarea
                      id={`scr-reason-${item.application.id}`}
                      placeholder="Document the policy basis for approval, waitlist, override, or conflict recusal..."
                      value={reasonMap[item.application.id] || ''}
                      onChange={(e) => setReasonMap({ ...reasonMap, [item.application!.id]: e.target.value })}
                      className="min-h-[68px]"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => void decide(item.application!.id, 'approved')}>
                      Approve
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => void decide(item.application!.id, 'waitlisted')}>
                      Waitlist
                    </Button>
                    <Button size="sm" variant="amber" onClick={() => void decide(item.application!.id, 'override_pending')}>
                      Flag override (2nd review)
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => void decide(item.application!.id, 'waitlisted', true)}>
                      Declare conflict
                    </Button>
                    {item.application.status === 'approved' && (
                      <Button size="sm" onClick={() => void issueDemoAward(item.application!)}>
                        Issue demo award
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
