import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Printer, Save } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { isOfflineDraftsEnabled, loadOfflineDraft, removeOfflineDraft, saveOfflineDraft } from '../../lib/offlineDrafts';
import type { ApplicationFormData, ApplicationRecord, SchemeCode } from '../../shared/types';
import { Button, Card, Input, Label, Select } from '../../components/ui/primitives';

const STEPS = ['Scheme & personal', 'Academic & income', 'Institution / offer', 'Review & declare'];

export function ApplicationWizard() {
  const { profile, notify, isOnline } = useApp();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: overview } = useQuery({
    queryKey: ['public-overview'],
    queryFn: () => apiRequest<{ institutions: { id: string; name: string; state: string }[] }>('/public/overview'),
  });

  const [step, setStep] = useState(0);
  const [schemeCode, setSchemeCode] = useState<SchemeCode>('NOS');
  const [draftId, setDraftId] = useState<string | null>(null);
  const [draftVersion, setDraftVersion] = useState<number>(1);
  const [errors, setErrors] = useState<string[]>([]);
  const [submittedAck, setSubmittedAck] = useState<ApplicationRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<ApplicationFormData>({
    fullName: profile?.fullName || '',
    dob: profile?.dob || '2001-05-10',
    state: profile?.state || 'Jharkhand',
    district: profile?.district || 'Ranchi',
    communityName: profile?.communityName || 'Oraon (ST)',
    stCertificateNo: profile?.stCertificateNo || '',
    annualIncomeInr: profile?.annualIncomeInr || 285000,
    incomeCertificateNo: profile?.incomeCertificateNo || '',
    highestQualification: profile?.highestQualification || 'B.Tech',
    marksPercentage: profile?.marksPercentage || 78,
    institutionId: profile?.institutionId || 'inst-iitb',
    targetProgramme: 'MSc Sustainable Energy Systems',
    targetInstitutionName: '',
    targetCountry: 'United Kingdom',
    hasStCertificate: Boolean(profile?.stCertificateNo),
    hasAdmissionOffer: false,
    hasResearchProposal: false,
    declarationAccepted: false,
    facilitatorAssisted: false,
    facilitatorName: '',
  });

  useEffect(() => {
    if (draftId && isOfflineDraftsEnabled()) {
      saveOfflineDraft(draftId, draftVersion, form);
    }
  }, [draftId, draftVersion, form]);

  async function ensureDraftAndSave() {
    setSaving(true);
    try {
      if (!draftId) {
        const res = await apiRequest<{ application: ApplicationRecord }>('/applications', {
          method: 'POST',
          body: JSON.stringify({ schemeCode, formData: form }),
        });
        setDraftId(res.application.id);
        setDraftVersion(res.application.version);
        notify(`Draft ${res.application.referenceCode} saved`, 'success', `Pinned to ${res.application.schemeVersionLabel}`);
      } else {
        const res = await apiRequest<{ application: ApplicationRecord }>(`/applications/${draftId}`, {
          method: 'PATCH',
          body: JSON.stringify({ expectedVersion: draftVersion, formData: form }),
        });
        setDraftVersion(res.application.version);
        removeOfflineDraft(draftId);
        notify('Draft autosaved', 'info');
      }
    } catch (err) {
      if (!isOnline && draftId && isOfflineDraftsEnabled()) {
        saveOfflineDraft(draftId, draftVersion, form);
        notify('Offline: draft stored locally on this device', 'warning');
      } else {
        notify(err instanceof Error ? err.message : 'Unable to save draft.', 'error');
      }
    } finally {
      setSaving(false);
    }
  }

  function checkOfflineConflictHint(): string | null {
    if (!draftId) return null;
    const local = loadOfflineDraft(draftId);
    if (local && local.baseVersion !== draftVersion) {
      return 'An older offline copy exists on this device. Please review before submitting.';
    }
    return null;
  }

  async function handleSubmit() {
    const missing: string[] = [];
    if (!form.fullName.trim()) missing.push('Full name is required.');
    if (!form.stCertificateNo.trim()) missing.push('ST certificate number is required.');
    if (!form.incomeCertificateNo.trim()) missing.push('Income certificate number is required.');
    if (!form.marksPercentage || form.marksPercentage <= 0) missing.push('Qualifying marks percentage must be greater than zero.');
    if (!form.declarationAccepted) missing.push('You must check the student final declaration box.');
    setErrors(missing);
    if (missing.length > 0) return;

    setSaving(true);
    try {
      let id = draftId;
      if (!id) {
        const created = await apiRequest<{ application: ApplicationRecord }>('/applications', {
          method: 'POST',
          body: JSON.stringify({ schemeCode, formData: form }),
        });
        id = created.application.id;
        setDraftId(id);
        setDraftVersion(created.application.version);
      } else {
        await apiRequest(`/applications/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({ expectedVersion: draftVersion, formData: form }),
        });
      }
      const res = await apiRequest<{ application: ApplicationRecord }>(`/applications/${id}/submit`, {
        method: 'POST',
      });
      removeOfflineDraft(id);
      setSubmittedAck(res.application);
      await qc.invalidateQueries({ queryKey: ['applications'] });
      notify(`Application ${res.application.referenceCode} submitted`, 'success');
    } catch (err) {
      setErrors([err instanceof Error ? err.message : 'Submission failed.']);
    } finally {
      setSaving(false);
    }
  }

  if (submittedAck) {
    return (
      <Card className="p-6 sm:p-8 max-w-2xl mx-auto space-y-5">
        <div className="flex items-center gap-2 text-[#066F4D] dark:text-[#5EEAD4]">
          <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
          <h2 className="font-display text-2xl font-bold">Application submitted</h2>
        </div>
        <p className="text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
          Your application is pinned to <strong>{submittedAck.schemeVersionLabel}</strong>. Duplicate submissions are automatically blocked.
        </p>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border-t border-b border-[#E6ECEA] dark:border-[#1E332E] py-4">
          <div>
            <dt className="text-xs text-[#4B5D6B]">Reference code</dt>
            <dd className="font-num font-bold">{submittedAck.referenceCode}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#4B5D6B]">Acknowledgement</dt>
            <dd className="font-num font-bold">{submittedAck.acknowledgementNo}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#4B5D6B]">Next stage</dt>
            <dd className="font-medium">{submittedAck.nextActionLabel}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#4B5D6B]">Responsible person</dt>
            <dd className="font-medium">{submittedAck.nextResponsibleName}</dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer className="w-4 h-4" aria-hidden="true" />
            Print acknowledgement
          </Button>
          <Button onClick={() => navigate('/app/student')}>Back to overview</Button>
        </div>
      </Card>
    );
  }

  const offlineHint = checkOfflineConflictHint();

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight">Conditional application wizard</h2>
          <p className="text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
            Completion is tracked separately from merit. Students always retain final submission control.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void ensureDraftAndSave()} disabled={saving}>
          <Save className="w-4 h-4" aria-hidden="true" />
          {saving ? 'Saving...' : 'Save draft'}
        </Button>
      </div>

      {/* Stepper */}
      <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2" aria-label="Application steps">
        {STEPS.map((label, idx) => (
          <li key={label}>
            <button
              type="button"
              onClick={() => setStep(idx)}
              className={`w-full text-left px-3 py-2.5 rounded-[10px] border text-xs font-medium transition-colors cursor-pointer ${
                step === idx
                  ? 'border-[#0B5D46] bg-[#E6F2EE] text-[#0B5D46] dark:border-[#34D399] dark:bg-[#14362D] dark:text-[#5EEAD4]'
                  : 'border-[#D9E2DF] dark:border-[#253D38] bg-white dark:bg-[#12221F] text-[#4B5D6B] dark:text-[#B0C2BE]'
              }`}
            >
              <span className="font-num font-bold mr-1">0{idx + 1}.</span>
              {label}
            </button>
          </li>
        ))}
      </ol>

      {offlineHint && (
        <div className="rounded-[12px] border border-[#F59E0B] bg-[#FEF6E4] dark:bg-[#2E220D] p-3 text-xs text-[#8A4B00] dark:text-[#FCD34D]">
          {offlineHint}
        </div>
      )}

      {errors.length > 0 && (
        <div
          role="alert"
          className="rounded-[12px] border border-[#DC4545] bg-[#FDECEC] dark:bg-[#311515] p-4 space-y-1 text-sm text-[#7A1717] dark:text-[#FECACA]"
        >
          <p className="font-semibold flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4" aria-hidden="true" />
            Please review these items before submitting:
          </p>
          <ul className="list-disc pl-5 text-xs space-y-0.5">
            {errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      <Card className="p-6 space-y-5">
        {step === 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Label htmlFor="wiz-scheme">Scholarship programme</Label>
              <Select
                id="wiz-scheme"
                value={schemeCode}
                disabled={Boolean(draftId)}
                onChange={(e) => setSchemeCode(e.target.value as SchemeCode)}
              >
                <option value="NOS">NOS — National Overseas Scholarship (Demo)</option>
                <option value="NFST">NFST — National Fellowship for ST Students (Demo)</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="wiz-name">Full name</Label>
              <Input id="wiz-name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="wiz-dob">Date of birth</Label>
              <Input id="wiz-dob" type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="wiz-state">State</Label>
              <Input id="wiz-state" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="wiz-district">District</Label>
              <Input id="wiz-district" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="wiz-comm">ST community name</Label>
              <Input id="wiz-comm" value={form.communityName} onChange={(e) => setForm({ ...form, communityName: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="wiz-stno">ST certificate number</Label>
              <Input id="wiz-stno" value={form.stCertificateNo} onChange={(e) => setForm({ ...form, stCertificateNo: e.target.value })} />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="wiz-qual">Highest qualification</Label>
              <Input id="wiz-qual" value={form.highestQualification} onChange={(e) => setForm({ ...form, highestQualification: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="wiz-marks">Qualifying marks (%)</Label>
              <Input
                id="wiz-marks"
                type="number"
                step="0.1"
                value={form.marksPercentage}
                onChange={(e) => setForm({ ...form, marksPercentage: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label htmlFor="wiz-income">Annual family income (INR)</Label>
              <Input
                id="wiz-income"
                type="number"
                value={form.annualIncomeInr}
                onChange={(e) => setForm({ ...form, annualIncomeInr: Number(e.target.value) })}
              />
            </div>
            <div>
              <Label htmlFor="wiz-incno">Income certificate number</Label>
              <Input
                id="wiz-incno"
                value={form.incomeCertificateNo}
                onChange={(e) => setForm({ ...form, incomeCertificateNo: e.target.value })}
              />
            </div>
            <label className="sm:col-span-2 flex items-center gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.hasStCertificate}
                onChange={(e) => setForm({ ...form, hasStCertificate: e.target.checked })}
                className="h-4 w-4 accent-[#0B5D46]"
              />
              <span>ST community certificate ready for verification</span>
            </label>
          </div>
        )}

        {step === 2 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Label htmlFor="wiz-inst">Home / enrolling institution</Label>
              <Select
                id="wiz-inst"
                value={form.institutionId}
                onChange={(e) => setForm({ ...form, institutionId: e.target.value })}
              >
                {(overview?.institutions || [{ id: 'inst-iitb', name: 'IIT Bombay', state: 'Maharashtra' }]).map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.state})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="wiz-prog">Target programme</Label>
              <Input id="wiz-prog" value={form.targetProgramme} onChange={(e) => setForm({ ...form, targetProgramme: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="wiz-country">{schemeCode === 'NOS' ? 'Target country' : 'Country'}</Label>
              <Input id="wiz-country" value={form.targetCountry} onChange={(e) => setForm({ ...form, targetCountry: e.target.value })} />
            </div>
            {schemeCode === 'NOS' ? (
              <label className="sm:col-span-2 flex items-center gap-2.5 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.hasAdmissionOffer}
                  onChange={(e) => setForm({ ...form, hasAdmissionOffer: e.target.checked })}
                  className="h-4 w-4 accent-[#0B5D46]"
                />
                <span>I hold an unconditional overseas admission offer letter</span>
              </label>
            ) : (
              <>
                <div className="sm:col-span-2">
                  <Label htmlFor="wiz-topic">Research topic summary</Label>
                  <Input id="wiz-topic" value={form.researchTopic || ''} onChange={(e) => setForm({ ...form, researchTopic: e.target.value })} />
                </div>
                <label className="sm:col-span-2 flex items-center gap-2.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.hasResearchProposal}
                    onChange={(e) => setForm({ ...form, hasResearchProposal: e.target.checked })}
                    className="h-4 w-4 accent-[#0B5D46]"
                  />
                  <span>Research proposal prepared for institute confirmation</span>
                </label>
              </>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h3 className="font-semibold text-base">Readiness checklist & student declaration</h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-[#F7F9F8] dark:bg-[#0F1D1A] rounded-[12px] p-4 border border-[#E6ECEA] dark:border-[#1E332E]">
              <div>
                <dt className="text-xs text-[#4B5D6B]">Programme</dt>
                <dd className="font-semibold">{schemeCode}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#4B5D6B]">Applicant</dt>
                <dd className="font-semibold">{form.fullName || 'Missing'}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#4B5D6B]">Annual family income</dt>
                <dd className="font-num font-semibold">INR {Number(form.annualIncomeInr).toLocaleString('en-IN')}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#4B5D6B]">Qualifying marks</dt>
                <dd className="font-num font-semibold">{form.marksPercentage}%</dd>
              </div>
            </dl>

            <label className="flex items-start gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.facilitatorAssisted}
                onChange={(e) => setForm({ ...form, facilitatorAssisted: e.target.checked })}
                className="mt-1 h-4 w-4 accent-[#0B5D46]"
              />
              <span>Draft was prepared with consent-based facilitator assistance (student still retains final submission).</span>
            </label>

            <label className="flex items-start gap-2.5 text-sm font-medium cursor-pointer pt-2 border-t border-[#E6ECEA] dark:border-[#1E332E]">
              <input
                type="checkbox"
                checked={form.declarationAccepted}
                onChange={(e) => setForm({ ...form, declarationAccepted: e.target.checked })}
                className="mt-1 h-4 w-4 accent-[#0B5D46]"
              />
              <span>
                I declare that these fictional demonstration entries are accurate to my knowledge and I consent to final submission.
              </span>
            </label>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#E6ECEA] dark:border-[#1E332E]">
          <Button variant="secondary" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
            Previous
          </Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={() => setStep((s) => s + 1)}>Continue</Button>
          ) : (
            <Button onClick={() => void handleSubmit()} disabled={saving}>
              {saving ? 'Submitting...' : 'Submit application'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
