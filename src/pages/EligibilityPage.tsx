import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { RuleCheckResult, SchemeCode } from '../shared/types';
import { Button, Card, Input, Label, Select } from '../components/ui/primitives';

interface EligibilityResponse {
  schemeCode: SchemeCode;
  versionLabel: string;
  demoRuleNotice?: string;
  overall: 'eligible' | 'needs_evidence' | 'ineligible';
  results: RuleCheckResult[];
}

export function EligibilityPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useApp();
  const initialScheme = params.get('scheme') === 'NFST' ? 'NFST' : 'NOS';

  const [schemeCode, setSchemeCode] = useState<SchemeCode>(initialScheme);
  const [marksPercentage, setMarksPercentage] = useState('78');
  const [annualIncomeInr, setAnnualIncomeInr] = useState('285000');
  const [dob, setDob] = useState('2001-04-18');
  const [hasStCertificate, setHasStCertificate] = useState(true);
  const [hasAdmissionOffer, setHasAdmissionOffer] = useState(true);
  const [hasResearchProposal, setHasResearchProposal] = useState(true);
  const [result, setResult] = useState<EligibilityResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<EligibilityResponse>('/public/eligibility/check', {
        method: 'POST',
        body: JSON.stringify({
          schemeCode,
          marksPercentage: Number(marksPercentage),
          annualIncomeInr: Number(annualIncomeInr),
          dob,
          hasStCertificate,
          hasAdmissionOffer,
          hasResearchProposal,
        }),
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate eligibility.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="max-w-2xl mb-8">
        <h1 className="font-display text-3xl font-bold tracking-tight">Check my eligibility</h1>
        <p className="mt-2 text-sm sm:text-base text-[#4B5D6B] dark:text-[#B0C2BE]">
          Deterministic rule check evaluated on the server against our published demo versions. No personal details are saved.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <Card className="lg:col-span-5 p-6">
          <form onSubmit={handleCheck} className="space-y-4">
            <div>
              <Label htmlFor="elig-scheme">Programme</Label>
              <Select
                id="elig-scheme"
                value={schemeCode}
                onChange={(e) => setSchemeCode(e.target.value as SchemeCode)}
              >
                <option value="NOS">NOS — National Overseas Scholarship (Demo)</option>
                <option value="NFST">NFST — National Fellowship for ST Students (Demo)</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="elig-marks">Qualifying academic marks (%)</Label>
              <Input
                id="elig-marks"
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={marksPercentage}
                onChange={(e) => setMarksPercentage(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="elig-income">Annual family income (INR)</Label>
              <Input
                id="elig-income"
                type="number"
                min="0"
                value={annualIncomeInr}
                onChange={(e) => setAnnualIncomeInr(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="elig-dob">Date of birth</Label>
              <Input
                id="elig-dob"
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2.5 pt-2 border-t border-[#E6ECEA] dark:border-[#1E332E]">
              <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasStCertificate}
                  onChange={(e) => setHasStCertificate(e.target.checked)}
                  className="h-4 w-4 accent-[#0B5D46]"
                />
                <span>I hold a valid Scheduled Tribe community certificate</span>
              </label>
              {schemeCode === 'NOS' ? (
                <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasAdmissionOffer}
                    onChange={(e) => setHasAdmissionOffer(e.target.checked)}
                    className="h-4 w-4 accent-[#0B5D46]"
                  />
                  <span>I have an unconditional overseas admission offer</span>
                </label>
              ) : (
                <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasResearchProposal}
                    onChange={(e) => setHasResearchProposal(e.target.checked)}
                    className="h-4 w-4 accent-[#0B5D46]"
                  />
                  <span>I have a research proposal ready for institute review</span>
                </label>
              )}
            </div>

            {error && (
              <p role="alert" className="text-sm text-[#A61D1D] dark:text-[#FCA5A5]">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Evaluating rules...' : 'Evaluate eligibility'}
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-7">
          {!result ? (
            <Card className="p-8 text-center">
              <p className="font-semibold text-[#102A43] dark:text-[#F1F5F4]">
                Enter sample details to inspect every rule clause
              </p>
              <p className="mt-1.5 text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
                Each condition will be reported as Met, Unmet, or Pending evidence with its demo source and corrective step.
              </p>
            </Card>
          ) : (
            <div className="space-y-5">
              <Card
                className={`p-5 ${
                  result.overall === 'eligible'
                    ? 'bg-[#ECFDF5] dark:bg-[#102F26] border-[#10B981]'
                    : result.overall === 'ineligible'
                      ? 'bg-[#FDECEC] dark:bg-[#311515] border-[#DC4545]'
                      : 'bg-[#FEF6E4] dark:bg-[#2E220D] border-[#F59E0B]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
                      {result.versionLabel}
                    </p>
                    <h2 className="mt-1 font-display text-xl font-bold">
                      {result.overall === 'eligible'
                        ? 'Appears eligible under demo rules'
                        : result.overall === 'ineligible'
                          ? 'One or more mandatory demo rules are unmet'
                          : 'Evidence pending for review'}
                    </h2>
                    <p className="mt-1 text-xs opacity-90">{result.demoRuleNotice}</p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => navigate(user?.role === 'student' ? '/app/student/apply' : '/register')}
                  >
                    {user?.role === 'student' ? 'Start draft' : 'Register to apply'}
                  </Button>
                </div>
              </Card>

              <div className="space-y-3">
                {result.results.map((r) => {
                  const Icon =
                    r.status === 'met' ? CheckCircle2 : r.status === 'unmet' ? XCircle : Clock;
                  const toneColor =
                    r.status === 'met'
                      ? 'text-[#066F4D] dark:text-[#5EEAD4]'
                      : r.status === 'unmet'
                        ? 'text-[#A61D1D] dark:text-[#FCA5A5]'
                        : 'text-[#8A4B00] dark:text-[#FCD34D]';
                  return (
                    <Card key={r.ruleId} className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${toneColor}`} aria-hidden="true" />
                          <div>
                            <p className="font-semibold text-sm">{r.label}</p>
                            <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE] mt-1">
                              Observed: <strong className="font-num">{r.observed}</strong> · Required:{' '}
                              <span className="font-num">{r.expected}</span>
                            </p>
                            <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE] mt-1">
                              Source: {r.source} · {r.clause} {!r.mandatory && '· Advisory'}
                            </p>
                            {r.status !== 'met' && (
                              <p className="mt-2 text-xs text-[#8A4B00] dark:text-[#FCD34D] flex items-start gap-1.5">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                                <span>{r.correctiveAction}</span>
                              </p>
                            )}
                          </div>
                        </div>
                        <span className={`text-xs font-semibold whitespace-nowrap ${toneColor}`}>
                          {r.status === 'met' ? 'Met' : r.status === 'unmet' ? 'Unmet' : 'Pending'}
                        </span>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
