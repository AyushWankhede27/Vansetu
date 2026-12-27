import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiRequest } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import type { SchemeVersion } from '../../shared/types';
import { formatInr } from '../../lib/utils';
import { Button, Card, Input, Label, Select, Skeleton, StatusText, statusToTone } from '../../components/ui/primitives';

interface AnalyticsSummary {
  totalApplications: number;
  correctionPending: number;
  overdueInstitutes: number;
  awardedCount: number;
  documentDeficienciesCount: number;
  simulatedPaidInr: number;
  byStatus: { status: string; label: string; count: number }[];
  smallGroupNotice: string;
}

export function MinistryWorkspace() {
  const { notify } = useApp();
  const qc = useQueryClient();
  const [schemeFilter, setSchemeFilter] = useState('ALL');
  const [draftScheme, setDraftScheme] = useState<'NOS' | 'NFST'>('NOS');
  const [versionLabel, setVersionLabel] = useState('NOS-2027-28 v2.0 (Draft)');
  const [incomeCeiling, setIncomeCeiling] = useState('700000');
  const [minMarks, setMinMarks] = useState('55');
  const [seatLimit, setSeatLimit] = useState('25');
  const [summaryText, setSummaryText] = useState('Demo rule update for next academic cycle.');

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics', schemeFilter],
    queryFn: () => apiRequest<AnalyticsSummary>(`/analytics/summary?scheme=${schemeFilter}`),
  });

  const { data: schemeData } = useQuery({
    queryKey: ['schemes'],
    queryFn: () => apiRequest<{ versions: SchemeVersion[] }>('/schemes'),
  });

  async function createDraft(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiRequest('/schemes', {
        method: 'POST',
        body: JSON.stringify({
          schemeCode: draftScheme,
          versionLabel,
          academicCycle: '2027–28',
          seatLimit: Number(seatLimit),
          incomeCeilingInr: Number(incomeCeiling),
          minMarksPercentage: Number(minMarks),
          changeSummary: summaryText,
        }),
      });
      await qc.invalidateQueries({ queryKey: ['schemes'] });
      notify('Draft scheme version created', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to create draft.', 'error');
    }
  }

  async function runSyntheticTest(id: string) {
    const res = await apiRequest<{ passed: boolean }>(`/schemes/versions/${id}/test`, { method: 'POST' });
    await qc.invalidateQueries({ queryKey: ['schemes'] });
    notify(res.passed ? 'Synthetic rule tests passed' : 'Tests failed', res.passed ? 'success' : 'error');
  }

  async function publishVersion(id: string) {
    try {
      await apiRequest(`/schemes/versions/${id}/publish`, { method: 'POST' });
      await qc.invalidateQueries({ queryKey: ['schemes'] });
      notify('Scheme version published', 'success', 'Existing applications stay pinned to older versions.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Independent approval required.', 'warning');
    }
  }

  if (isLoading || !analytics) return <Skeleton className="h-96" />;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Ministry administration & analytics</h2>
          <p className="text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
            Live metrics calculated from stored demo records with privacy suppression for small subgroups.
          </p>
        </div>
        <Select value={schemeFilter} onChange={(e) => setSchemeFilter(e.target.value)} className="w-40" aria-label="Filter by scheme">
          <option value="ALL">All schemes</option>
          <option value="NOS">NOS only</option>
          <option value="NFST">NFST only</option>
        </Select>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <p className="text-xs text-[#4B5D6B]">Applications</p>
          <p className="font-num text-2xl font-bold mt-1">{analytics.totalApplications}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#4B5D6B]">Corrections pending</p>
          <p className="font-num text-2xl font-bold mt-1 text-[#8A4B00] dark:text-[#FCD34D]">{analytics.correctionPending}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#4B5D6B]">Overdue institute checks</p>
          <p className="font-num text-2xl font-bold mt-1 text-[#A61D1D] dark:text-[#FCA5A5]">{analytics.overdueInstitutes}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[#4B5D6B]">Simulated paid (demo)</p>
          <p className="font-num text-2xl font-bold mt-1 text-[#066F4D] dark:text-[#5EEAD4]">{formatInr(analytics.simulatedPaidInr)}</p>
        </Card>
      </div>

      {/* Chart + accessible table alternative */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 p-5">
          <h3 className="font-display text-lg font-bold mb-1">Pipeline distribution</h3>
          <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE] mb-4">{analytics.smallGroupNotice}</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.byStatus}>
                <CartesianGrid strokeDasharray="3 3" stroke="#D9E2DF" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0B5D46" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5 p-5">
          <h3 className="font-display text-lg font-bold mb-3">Accessible data table</h3>
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#D9E2DF] dark:border-[#253D38] text-left text-xs text-[#4B5D6B]">
                <th className="py-2 font-medium">Workflow stage</th>
                <th className="py-2 font-medium text-right">Records</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F0] dark:divide-[#1E332E]">
              {analytics.byStatus.map((row) => (
                <tr key={row.status}>
                  <td className="py-2 capitalize">{row.label}</td>
                  <td className="py-2 font-num text-right font-semibold">{row.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      {/* No-code declarative scheme builder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 p-5">
          <h3 className="font-display text-lg font-bold mb-1">Scheme builder (draft version)</h3>
          <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE] mb-4">
            Safe declarative rules only — no arbitrary code execution. Drafts require synthetic tests and independent approval before publishing.
          </p>
          <form onSubmit={createDraft} className="space-y-3">
            <div>
              <Label htmlFor="sb-scheme">Base scheme</Label>
              <Select id="sb-scheme" value={draftScheme} onChange={(e) => setDraftScheme(e.target.value as 'NOS' | 'NFST')}>
                <option value="NOS">NOS</option>
                <option value="NFST">NFST</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="sb-label">Version label</Label>
              <Input id="sb-label" value={versionLabel} onChange={(e) => setVersionLabel(e.target.value)} required />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label htmlFor="sb-seats">Seats</Label>
                <Input id="sb-seats" type="number" value={seatLimit} onChange={(e) => setSeatLimit(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="sb-income">Income max</Label>
                <Input id="sb-income" type="number" value={incomeCeiling} onChange={(e) => setIncomeCeiling(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="sb-marks">Min %</Label>
                <Input id="sb-marks" type="number" value={minMarks} onChange={(e) => setMinMarks(e.target.value)} />
              </div>
            </div>
            <div>
              <Label htmlFor="sb-sum">Change summary</Label>
              <Input id="sb-sum" value={summaryText} onChange={(e) => setSummaryText(e.target.value)} required />
            </div>
            <Button type="submit" className="w-full">Create draft version</Button>
          </form>
        </Card>

        <Card className="lg:col-span-7 p-5 space-y-3">
          <h3 className="font-display text-lg font-bold">Immutable version history</h3>
          {(schemeData?.versions || []).map((v) => (
            <div key={v.id} className="rounded-[12px] border border-[#E0E8E5] dark:border-[#203530] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-sm">{v.versionLabel}</p>
                <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE] mt-0.5">{v.changeSummary}</p>
                <p className="text-[11px] font-num text-[#4B5D6B] mt-1">
                  Seats: {v.seatLimit} · Tests: {v.syntheticTestPassed ? 'Passed' : 'Pending'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <StatusText tone={statusToTone(v.status)} label={v.status} />
                {v.status === 'draft' && (
                  <>
                    <Button size="sm" variant="secondary" onClick={() => void runSyntheticTest(v.id)}>
                      Run tests
                    </Button>
                    <Button size="sm" onClick={() => void publishVersion(v.id)}>
                      Publish
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
