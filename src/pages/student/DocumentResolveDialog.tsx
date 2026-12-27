import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, FileUp, RotateCw, ScanText, ZoomIn, ZoomOut } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useApp } from '../../context/AppContext';
import { DOCUMENT_LABELS } from '../../shared/rules';
import type { DocumentVersion, OcrExtractedField } from '../../shared/types';
import { Button, Card, Dialog, Input, Label } from '../../components/ui/primitives';

export interface SignedDocument extends DocumentVersion {
  signedUrl?: string;
}

export function DocumentResolveDialog({
  open,
  onClose,
  applicationId,
  applicationRef,
  flaggedDoc,
  declaredCertificateNo,
  declaredIncome,
  declaredName,
}: {
  open: boolean;
  onClose: () => void;
  applicationId: string;
  applicationRef: string;
  flaggedDoc: SignedDocument;
  declaredCertificateNo: string;
  declaredIncome: number;
  declaredName: string;
}) {
  const { notify } = useApp();
  const qc = useQueryClient();

  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [selectedMime, setSelectedMime] = useState<string>('image/svg+xml');
  const [selectedSize, setSelectedSize] = useState<number>(48200);
  const [usingCorrectedSample, setUsingCorrectedSample] = useState(false);

  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrResult, setOcrResult] = useState<{
    engine: string;
    disclaimer: string;
    qualityCheck: { summary: string; edgesCropped: boolean; blurDetected: boolean };
    ocrFields: OcrExtractedField[];
  } | null>(null);

  const [confirmedCertNo, setConfirmedCertNo] = useState(declaredCertificateNo || 'INC-2026-08492');
  const [confirmedCheck, setConfirmedCheck] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runOcrPreview(fileName: string, useSample: boolean) {
    setOcrLoading(true);
    setError(null);
    setConfirmedCheck(false);
    try {
      const data = await apiRequest<{
        engine: string;
        disclaimer: string;
        qualityCheck: { summary: string; edgesCropped: boolean; blurDetected: boolean };
        ocrFields: OcrExtractedField[];
      }>('/ocr/preview', {
        method: 'POST',
        body: JSON.stringify({
          docType: flaggedDoc.docType,
          fileName,
          useBundledCorrectedSample: useSample,
          declaredValues: {
            applicantName: declaredName,
            annualIncomeInr: String(declaredIncome),
            incomeCertificateNo: declaredCertificateNo,
          },
        }),
      });
      setOcrResult(data);
      const certField = data.ocrFields.find((f) => f.key === 'incomeCertificateNo');
      if (certField && !certField.mismatch) {
        setConfirmedCertNo(certField.extractedValue);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OCR preview failed.');
    } finally {
      setOcrLoading(false);
    }
  }

  function handleLoadBundledSample() {
    setUsingCorrectedSample(true);
    setSelectedFileName('priya_income_cert_v2_corrected_sample.svg');
    setSelectedMime('image/svg+xml');
    setSelectedSize(48210);
    void runOcrPreview('priya_income_cert_v2_corrected_sample.svg', true);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError('File exceeds 10 MB limit.');
      return;
    }
    setUsingCorrectedSample(false);
    setSelectedFileName(file.name);
    setSelectedMime(file.type || 'application/octet-stream');
    setSelectedSize(Math.max(100, file.size));
    void runOcrPreview(file.name, false);
  }

  async function handleResubmit() {
    if (!ocrResult) return;
    setSubmitting(true);
    setError(null);
    try {
      await apiRequest(`/applications/${applicationId}/documents/${flaggedDoc.id}/resubmit`, {
        method: 'POST',
        body: JSON.stringify({
          fileName: selectedFileName,
          mimeType: selectedMime,
          sizeBytes: selectedSize,
          useBundledCorrectedSample: usingCorrectedSample,
          ocrConfirmedByStudent: true,
          ocrFields: ocrResult.ocrFields,
          confirmedCertificateNo: confirmedCertNo,
        }),
      });
      await qc.invalidateQueries({ queryKey: ['applications'] });
      await qc.invalidateQueries({ queryKey: ['application-detail', applicationId] });
      await qc.invalidateQueries({ queryKey: ['notifications'] });
      await qc.invalidateQueries({ queryKey: ['public-overview'] });
      notify(
        `Resubmitted v${flaggedDoc.versionNumber + 1} for ${applicationRef}`,
        'success',
        `Previous v${flaggedDoc.versionNumber} remains preserved for audit review.`
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resubmit document.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Resolve flagged document — ${applicationRef}`}
      description={`${DOCUMENT_LABELS[flaggedDoc.docType]} · Only this document will be resubmitted; previous version v${flaggedDoc.versionNumber} is preserved.`}
      maxWidth="max-w-5xl"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Current flagged document viewer */}
        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold">
              Current version (v{flaggedDoc.versionNumber} — flagged)
            </p>
            <div className="flex items-center gap-1">
              <Button variant="secondary" size="sm" onClick={() => setZoom((z) => Math.max(0.7, z - 0.15))} aria-label="Zoom out">
                <ZoomOut className="w-3.5 h-3.5" />
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setZoom((z) => Math.min(1.8, z + 0.15))} aria-label="Zoom in">
                <ZoomIn className="w-3.5 h-3.5" />
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setRotation((r) => (r + 90) % 360)} aria-label="Rotate document">
                <RotateCw className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          <div className="rounded-[12px] border border-[#F59E0B] bg-[#FEF6E4] dark:bg-[#2E220D] p-3 text-xs text-[#8A4B00] dark:text-[#FCD34D] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{flaggedDoc.applicantFacingNote || flaggedDoc.flagReason || 'Please upload a legible full-page scan.'}</span>
          </div>

          <div className="rounded-[12px] border border-[#D9E2DF] dark:border-[#253D38] bg-[#EEF2F0] dark:bg-[#0B1614] overflow-auto h-[340px] flex items-center justify-center p-2">
            {flaggedDoc.signedUrl ? (
              <img
                src={flaggedDoc.signedUrl}
                alt={`Flagged version ${flaggedDoc.versionNumber} of ${DOCUMENT_LABELS[flaggedDoc.docType]}`}
                style={{ transform: `scale(${zoom}) rotate(${rotation}deg)`, transformOrigin: 'center center' }}
                className="max-h-full transition-transform rounded shadow-sm bg-white"
              />
            ) : (
              <p className="text-xs text-[#4B5D6B]">Preview unavailable</p>
            )}
          </div>
        </div>

        {/* Right: Replacement upload + OCR preview & confirmation */}
        <div className="lg:col-span-6 space-y-4">
          <Card className="p-4 space-y-3 bg-[#F7F9F8] dark:bg-[#0F1D1A]">
            <p className="text-sm font-semibold">1. Upload replacement scan</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={handleLoadBundledSample}>
                <ScanText className="w-4 h-4" aria-hidden="true" />
                Load corrected sample (v2)
              </Button>
              <label className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-[10px] border border-[#D9E2DF] dark:border-[#253D38] bg-white dark:bg-[#12221F] text-sm font-medium cursor-pointer hover:bg-[#F0F4F2]">
                <FileUp className="w-4 h-4" aria-hidden="true" />
                <span>Choose file</span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.svg"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            </div>
            {selectedFileName && (
              <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">
                Selected: <strong className="text-[#102A43] dark:text-[#F1F5F4]">{selectedFileName}</strong> ({Math.round(selectedSize / 1024)} KB)
              </p>
            )}
          </Card>

          {ocrLoading && (
            <p className="text-sm text-[#4B5D6B] dark:text-[#B0C2BE]">Running OCR quality check...</p>
          )}

          {ocrResult && (
            <Card className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold">2. OCR preview & field confirmation</p>
                  <p className="text-[11px] text-[#4B5D6B] dark:text-[#B0C2BE] mt-0.5">{ocrResult.engine}</p>
                </div>
                {ocrResult.qualityCheck.edgesCropped || ocrResult.qualityCheck.blurDetected ? (
                  <span className="text-xs font-semibold text-[#8A4B00] dark:text-[#FCD34D]">Quality warning</span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#066F4D] dark:text-[#5EEAD4]">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Clear scan
                  </span>
                )}
              </div>
              <p className="text-xs text-[#4B5D6B] dark:text-[#B0C2BE]">{ocrResult.qualityCheck.summary}</p>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#D9E2DF] dark:border-[#253D38] text-left text-[#4B5D6B] dark:text-[#B0C2BE]">
                      <th className="py-1.5 pr-2 font-medium">Field</th>
                      <th className="py-1.5 pr-2 font-medium">Extracted</th>
                      <th className="py-1.5 pr-2 font-medium">Declared</th>
                      <th className="py-1.5 font-medium text-right">Conf.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F0] dark:divide-[#1E332E]">
                    {ocrResult.ocrFields.map((f) => (
                      <tr key={f.key}>
                        <td className="py-2 pr-2 font-medium">{f.label}</td>
                        <td className={`py-2 pr-2 font-num ${f.mismatch ? 'text-[#A61D1D] dark:text-[#FCA5A5] font-semibold' : ''}`}>
                          {f.extractedValue}
                        </td>
                        <td className="py-2 pr-2 font-num text-[#4B5D6B] dark:text-[#B0C2BE]">{f.declaredValue}</td>
                        <td className="py-2 font-num text-right">{Math.round(f.confidence * 100)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div>
                <Label htmlFor="confirm-cert-no">Confirm Certificate Number</Label>
                <Input
                  id="confirm-cert-no"
                  value={confirmedCertNo}
                  onChange={(e) => setConfirmedCertNo(e.target.value)}
                  className="font-num"
                />
              </div>

              <p className="text-[11px] text-[#4B5D6B] dark:text-[#B0C2BE]">{ocrResult.disclaimer}</p>

              <label className="flex items-start gap-2.5 text-xs font-medium cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={confirmedCheck}
                  onChange={(e) => setConfirmedCheck(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0B5D46]"
                />
                <span>
                  I have reviewed the extracted values beside my declared form and confirm they match my full watermarked sample document.
                </span>
              </label>
            </Card>
          )}

          {error && (
            <p role="alert" className="text-sm text-[#A61D1D] dark:text-[#FCA5A5]">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleResubmit}
              disabled={!ocrResult || !confirmedCheck || submitting}
            >
              {submitting ? 'Resubmitting...' : 'Resubmit this document only'}
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
