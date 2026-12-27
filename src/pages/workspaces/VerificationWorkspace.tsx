import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Columns2, RotateCw, Search, ZoomIn, ZoomOut } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { DOCUMENT_LABELS, STATUS_LABELS } from '../../shared/rules';
import type { ApplicationRecord } from '../../shared/types';
import {
  Button,
  Card,
  Input,
  Label,
  Skeleton,
  StatusText,
  statusToTone,
  Textarea,
} from '../../components/ui/primitives';
import type { SignedDocument } from '../student/DocumentResolveDialog';

export function VerificationWorkspace() {
  const { notify } = useApp();
  const qc = useQueryClient();

  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>('app-vs-1024');
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [compareMode, setCompareMode] = useState(true);
  const [applicantReason, setApplicantReason] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { data: listData, isLoading: listLoading } = useQuery({
    queryKey: ['applications', search],
    queryFn: () =>
      apiRequest<{ applications: ApplicationRecord[] }>(
        `/applications${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ''}`
      ),
  });

  const activeId = selectedId || listData?.applications[0]?.id;

  const { data: detail, isLoading: detailLoading } = useQuery({
    queryKey: ['application-detail', activeId],
    queryFn: () =>
      apiRequest<{ application: ApplicationRecord; documents: SignedDocument[] }>(`/applications/${activeId}`),
    enabled: Boolean(activeId),
  });

  const apps = listData?.applications || [];
  const incomeDocs = (detail?.documents || [])
    .filter((d) => d.docType === 'income_certificate')
    .sort((a, b) => a.versionNumber - b.versionNumber);
  const latestDoc = incomeDocs[incomeDocs.length - 1] || detail?.documents[0];
  const previousDoc = incomeDocs.length > 1 ? incomeDocs[0] : null;

  async function decide(toStatus: 'verified' | 'screening_ready' | 'correction_required') {
    if (!detail) return;
    if (applicantReason.trim().length < 4) {
      notify('Enter an applicant-facing reason (minimum 4 characters).', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest(`/applications/${detail.application.id}/transition`, {
        method: 'POST',
        body: JSON.stringify({
          toStatus,
          expectedVersion: detail.application.version,
          reason: applicantReason.trim(),
          internalNote: internalNote.trim() || undefined,
          evidenceDocId: latestDoc?.id,
          flaggedDocId: toStatus === 'correction_required' ? latestDoc?.id : undefined,
        }),
      });
      setApplicantReason('');
      setInternalNote('');
      await qc.invalidateQueries({ queryKey: ['applications'] });
      await qc.invalidateQueries({ queryKey: ['application-detail', activeId] });
      notify(`Decision recorded: ${STATUS_LABELS[toStatus]}`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Transition blocked.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">Verification workbench</h2>
          <p className="text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">
            Side-by-side version comparison with separate internal notes and applicant-facing reasons.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#4B5D6B] absolute left-3 top-3" aria-hidden="true" />
          <Input
            placeholder="Search VS-1024, student, scheme..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Horizontal queue strip */}
      {listLoading ? (
        <Skeleton className="h-16" />
      ) : (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {apps.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => setSelectedId(app.id)}
              className={`shrink-0 text-left px-3.5 py-2.5 rounded-[10px] border text-xs transition-colors cursor-pointer ${
                activeId === app.id
                  ? 'border-[#0B5D46] bg-[#E6F2EE] dark:border-[#34D399] dark:bg-[#14362D]'
                  : 'border-[#D9E2DF] dark:border-[#253D38] bg-white dark:bg-[#12221F]'
              }`}
            >
              <p className="font-num font-bold">{app.referenceCode} · {app.schemeCode}</p>
              <p className="text-[#4B5D6B] dark:text-[#B0C2BE] mt-0.5">{app.studentName}</p>
            </button>
          ))}
        </div>
      )}

      {/* 3-pane desktop review workbench */}
      {detailLoading || !detail ? (
        <Skeleton className="h-[460px]" />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Student & declared details */}
          <Card className="xl:col-span-3 p-4 space-y-4">
            <div>
              <p className="text-xs font-num text-[#4B5D6B]">{detail.application.referenceCode} · v{detail.application.version}</p>
              <h3 className="font-display font-bold text-lg mt-0.5">{detail.application.studentName}</h3>
              <StatusText tone={statusToTone(detail.application.status)} label={STATUS_LABELS[detail.application.status]} />
            </div>
            <dl className="space-y-2.5 text-xs border-t border-[#E6ECEA] dark:border-[#1E332E] pt-3">
              <div>
                <dt className="text-[#4B5D6B]">Programme</dt>
                <dd className="font-medium mt-0.5">{detail.application.formData.targetProgramme}</dd>
              </div>
              <div>
                <dt className="text-[#4B5D6B]">Scheme version (pinned)</dt>
                <dd className="font-medium mt-0.5">{detail.application.schemeVersionLabel}</dd>
              </div>
              <div>
                <dt className="text-[#4B5D6B]">Declared annual income</dt>
                <dd className="font-num font-semibold mt-0.5">
                  INR {Number(detail.application.formData.annualIncomeInr).toLocaleString('en-IN')}
                </dd>
              </div>
              <div>
                <dt className="text-[#4B5D6B]">Income certificate no.</dt>
                <dd className="font-num font-semibold mt-0.5">{detail.application.formData.incomeCertificateNo}</dd>
              </div>
              <div>
                <dt className="text-[#4B5D6B]">ST certificate no.</dt>
                <dd className="font-num font-semibold mt-0.5">{detail.application.formData.stCertificateNo}</dd>
              </div>
              <div>
                <dt className="text-[#4B5D6B]">Qualifying marks</dt>
                <dd className="font-num font-semibold mt-0.5">{detail.application.formData.marksPercentage}%</dd>
              </div>
            </dl>
          </Card>

          {/* Middle: Zoomable / rotatable document viewer + version comparison */}
          <Card className="xl:col-span-5 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold">
                {latestDoc ? `${DOCUMENT_LABELS[latestDoc.docType]}` : 'Document viewer'}
              </p>
              <div className="flex items-center gap-1">
                {previousDoc && (
                  <Button
                    variant={compareMode ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => setCompareMode((c) => !c)}
                  >
                    <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Compare
                  </Button>
                )}
                <Button variant="secondary" size="sm" onClick={() => setZoom((z) => Math.max(0.7, z - 0.15))} aria-label="Zoom out">
                  <ZoomOut className="w-3.5 h-3.5" />
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setZoom((z) => Math.min(1.8, z + 0.15))} aria-label="Zoom in">
                  <ZoomIn className="w-3.5 h-3.5" />
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setRotation((r) => (r + 90) % 360)} aria-label="Rotate">
                  <RotateCw className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            <div className={`grid gap-3 ${previousDoc && compareMode ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
              {previousDoc && compareMode && (
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-[#8A4B00] dark:text-[#FCD34D]">
                    Previous v{previousDoc.versionNumber} (superseded)
                  </p>
                  <div className="rounded-[10px] border border-[#F59E0B] bg-[#EEF2F0] dark:bg-[#0B1614] h-[340px] overflow-auto flex items-center justify-center p-2">
                    <img
                      src={previousDoc.signedUrl}
                      alt={`Previous version ${previousDoc.versionNumber}`}
                      style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }}
                      className="max-h-full transition-transform bg-white rounded"
                    />
                  </div>
                </div>
              )}
              {latestDoc && (
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-[#066F4D] dark:text-[#5EEAD4]">
                    Latest v{latestDoc.versionNumber} ({latestDoc.verificationState})
                  </p>
                  <div className="rounded-[10px] border border-[#D9E2DF] dark:border-[#253D38] bg-[#EEF2F0] dark:bg-[#0B1614] h-[340px] overflow-auto flex items-center justify-center p-2">
                    <img
                      src={latestDoc.signedUrl}
                      alt={`Latest version ${latestDoc.versionNumber}`}
                      style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }}
                      className="max-h-full transition-transform bg-white rounded"
                    />
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Right: OCR evidence + separated notes + decision */}
          <Card className="xl:col-span-4 p-4 space-y-4">
            <div>
              <h3 className="text-sm font-semibold">OCR evidence & quality</h3>
              <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE] mt-0.5">
                {latestDoc?.qualityCheck.summary}
              </p>
              <div className="mt-2 space-y-1.5 text-xs">
                {(latestDoc?.ocrFields || []).map((f) => (
                  <div
                    key={f.key}
                    className="flex items-center justify-between gap-2 py-1 border-b border-[#EEF2F0] dark:border-[#1E332E]"
                  >
                    <span className="text-[#4B5D6B] dark:text-[#B0C2BE]">{f.label}</span>
                    <span className={`font-num font-medium text-right ${f.mismatch ? 'text-[#A61D1D] dark:text-[#FCA5A5]' : ''}`}>
                      {f.extractedValue} ({Math.round(f.confidence * 100)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-[#E6ECEA] dark:border-[#1E332E]">
              <div>
                <Label htmlFor="ver-public-reason">Applicant-facing reason (visible to student)</Label>
                <Textarea
                  id="ver-public-reason"
                  placeholder="e.g., Full income certificate v2 clearly shows INC-2026-08492 matching declared value."
                  value={applicantReason}
                  onChange={(e) => setApplicantReason(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="ver-internal-note">Internal officer note (hidden from student)</Label>
                <Textarea
                  id="ver-internal-note"
                  placeholder="Audit-only verification remarks..."
                  value={internalNote}
                  onChange={(e) => setInternalNote(e.target.value)}
                  className="min-h-[68px]"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  disabled={submitting}
                  onClick={() => void decide('screening_ready')}
                >
                  Verify & send to screening
                </Button>
                <Button
                  size="sm"
                  variant="amber"
                  disabled={submitting}
                  onClick={() => void decide('correction_required')}
                >
                  Request correction
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
