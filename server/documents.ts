import type { DocumentVersion } from '../src/shared/types';

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function watermarkLayer(): string {
  return `
  <g opacity="0.16" transform="rotate(-24 380 500)">
    <text x="60" y="180" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="700" fill="#0B5D46" letter-spacing="4">SAMPLE ONLY · NOT VALID</text>
    <text x="-20" y="420" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="700" fill="#0B5D46" letter-spacing="4">VANSETU DEMO DOCUMENT</text>
    <text x="80" y="660" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="700" fill="#0B5D46" letter-spacing="4">FICTIONAL RECORD · NO SEAL</text>
    <text x="10" y="900" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="700" fill="#0B5D46" letter-spacing="4">SAMPLE ONLY · NOT VALID</text>
  </g>`;
}

export function renderSampleDocumentSvg(doc: DocumentVersion): string {
  if (doc.sampleKey === 'income_cropped_v1') {
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 980" width="760" height="980">
  <rect width="760" height="980" fill="#F2F0EA"/>
  <g transform="translate(24,24)">
    <rect width="740" height="932" rx="6" fill="#FFFEFA" stroke="#D1D5DB" stroke-width="2"/>
    <rect x="0" y="0" width="740" height="104" fill="#F4F6F5"/>
    <text x="44" y="48" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="600" fill="#4B5D6B">FICTIONAL STATE REVENUE OFFICE (DEMONSTRATION)</text>
    <text x="44" y="80" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="28" font-weight="700" fill="#102A43">Annual Family Income Certificate</text>
    <line x1="44" y1="126" x2="696" y2="126" stroke="#CBD5E1" stroke-width="1"/>
    <text x="44" y="168" font-family="Inter, Arial, sans-serif" font-size="15" fill="#4B5D6B">Applicant Name</text>
    <text x="270" y="168" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="600" fill="#102A43">Priya Kumari</text>
    <text x="44" y="216" font-family="Inter, Arial, sans-serif" font-size="15" fill="#4B5D6B">Parent / Guardian</text>
    <text x="270" y="216" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="600" fill="#102A43">Rameshwar Prasad (Fictional)</text>
    <text x="44" y="264" font-family="Inter, Arial, sans-serif" font-size="15" fill="#4B5D6B">District &amp; State</text>
    <text x="270" y="264" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="600" fill="#102A43">Ranchi, Jharkhand</text>
    <text x="44" y="312" font-family="Inter, Arial, sans-serif" font-size="15" fill="#4B5D6B">Declared Annual Income</text>
    <text x="270" y="312" font-family="Manrope, Arial, sans-serif" font-size="18" font-weight="700" fill="#102A43">INR 2,85,000 / year</text>
    <text x="44" y="360" font-family="Inter, Arial, sans-serif" font-size="15" fill="#4B5D6B">Assessment Year</text>
    <text x="270" y="360" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="600" fill="#102A43">FY 2025–2026</text>
    <text x="44" y="408" font-family="Inter, Arial, sans-serif" font-size="15" fill="#4B5D6B">Issue Date</text>
    <text x="270" y="408" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="600" fill="#102A43">14 May 2026</text>
    <rect x="44" y="468" width="652" height="142" rx="8" fill="#F8FAFC" stroke="#CBD5E1"/>
    <text x="64" y="508" font-family="Inter, Arial, sans-serif" font-size="14" fill="#334155">This fictional sample certifies that the declared household</text>
    <text x="64" y="534" font-family="Inter, Arial, sans-serif" font-size="14" fill="#334155">annual income from all sources is INR 2,85,000 for demo</text>
    <text x="64" y="560" font-family="Inter, Arial, sans-serif" font-size="14" fill="#334155">purposes inside the VanSetu verification workbench.</text>
    <text x="44" y="688" font-family="Inter, Arial, sans-serif" font-size="14" fill="#4B5D6B">Issued by (Fictional)</text>
    <text x="44" y="714" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="600" fill="#102A43">Sample Revenue Circle Office</text>
    <rect x="462" y="672" width="280" height="84" rx="6" fill="#FEF6E4" stroke="#F59E0B" stroke-width="2" stroke-dasharray="6 4"/>
    <text x="478" y="704" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="600" fill="#8A4B00">Certificate Reference No.</text>
    <text x="478" y="736" font-family="Manrope, monospace" font-size="22" font-weight="700" fill="#A61D1D">INC-2026-08</text>
    <rect x="708" y="0" width="60" height="940" fill="#D6D3CD" opacity="0.92"/>
    <text x="44" y="838" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="600" fill="#A61D1D">SCAN QUALITY NOTE: Right margin cropped — final digits cut off.</text>
  </g>
  <rect x="702" y="0" width="58" height="980" fill="#334155" opacity="0.22"/>
  <rect x="716" y="690" width="44" height="92" fill="#991B1B" opacity="0.18"/>
  ${watermarkLayer()}
</svg>`;
  }

  if (doc.sampleKey === 'income_corrected_v2') {
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 980" width="760" height="980">
  <rect width="760" height="980" fill="#EEF2F0"/>
  <g transform="translate(24,24)">
    <rect width="712" height="932" rx="8" fill="#FFFFFF" stroke="#0B5D46" stroke-width="2"/>
    <rect x="0" y="0" width="712" height="110" rx="8" fill="#E6F2EE"/>
    <text x="40" y="48" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="600" fill="#0B5D46">FICTIONAL STATE REVENUE OFFICE (DEMONSTRATION · RESCANNED v2)</text>
    <text x="40" y="84" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="28" font-weight="700" fill="#102A43">Annual Family Income Certificate</text>
    <line x1="40" y1="134" x2="672" y2="134" stroke="#CBD5E1" stroke-width="1"/>
    <text x="40" y="178" font-family="Inter, Arial, sans-serif" font-size="15" fill="#4B5D6B">Applicant Name</text>
    <text x="260" y="178" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="600" fill="#102A43">Priya Kumari</text>
    <text x="40" y="226" font-family="Inter, Arial, sans-serif" font-size="15" fill="#4B5D6B">Parent / Guardian</text>
    <text x="260" y="226" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="600" fill="#102A43">Rameshwar Prasad (Fictional)</text>
    <text x="40" y="274" font-family="Inter, Arial, sans-serif" font-size="15" fill="#4B5D6B">District &amp; State</text>
    <text x="260" y="274" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="600" fill="#102A43">Ranchi, Jharkhand</text>
    <text x="40" y="322" font-family="Inter, Arial, sans-serif" font-size="15" fill="#4B5D6B">Declared Annual Income</text>
    <text x="260" y="322" font-family="Manrope, Arial, sans-serif" font-size="18" font-weight="700" fill="#102A43">INR 2,85,000 / year</text>
    <text x="40" y="370" font-family="Inter, Arial, sans-serif" font-size="15" fill="#4B5D6B">Assessment Year</text>
    <text x="260" y="370" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="600" fill="#102A43">FY 2025–2026</text>
    <text x="40" y="418" font-family="Inter, Arial, sans-serif" font-size="15" fill="#4B5D6B">Issue Date</text>
    <text x="260" y="418" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="600" fill="#102A43">14 May 2026</text>
    <rect x="40" y="476" width="632" height="142" rx="8" fill="#F8FAFC" stroke="#CBD5E1"/>
    <text x="60" y="516" font-family="Inter, Arial, sans-serif" font-size="14" fill="#334155">This fictional sample certifies that the declared household</text>
    <text x="60" y="542" font-family="Inter, Arial, sans-serif" font-size="14" fill="#334155">annual income from all sources is INR 2,85,000 for demo</text>
    <text x="60" y="568" font-family="Inter, Arial, sans-serif" font-size="14" fill="#334155">purposes inside the VanSetu verification workbench.</text>
    <text x="40" y="692" font-family="Inter, Arial, sans-serif" font-size="14" fill="#4B5D6B">Issued by (Fictional)</text>
    <text x="40" y="718" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="600" fill="#102A43">Sample Revenue Circle Office</text>
    <rect x="380" y="666" width="292" height="90" rx="8" fill="#ECFDF5" stroke="#10B981" stroke-width="2"/>
    <text x="400" y="698" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="600" fill="#066F4D">Certificate Reference No.</text>
    <text x="400" y="734" font-family="Manrope, monospace" font-size="24" font-weight="700" fill="#066F4D">INC-2026-08492</text>
    <text x="40" y="838" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="600" fill="#066F4D">All four borders visible · Complete reference number readable.</text>
    <text x="40" y="870" font-family="Inter, Arial, sans-serif" font-size="12" fill="#4B5D6B">Watermark notice: Fictional demonstration document only. Not an official certificate.</text>
  </g>
  ${watermarkLayer()}
</svg>`;
  }

  const titleMap: Record<string, string> = {
    st_certificate: 'Scheduled Tribe Community Certificate',
    academic_transcript: 'Academic Marksheet / Transcript',
    admission_offer: 'Overseas Admission Offer Letter',
    research_proposal: 'Doctoral Research Proposal Summary',
    identity_proof: 'Masked Identity Reference',
    income_certificate: 'Annual Family Income Certificate',
  };
  const title = titleMap[doc.docType] || 'Sample Document';
  const rows = doc.ocrFields
    .map(
      (field, idx) => `
    <text x="44" y="${210 + idx * 54}" font-family="Inter, Arial, sans-serif" font-size="14" fill="#4B5D6B">${escapeXml(field.label)}</text>
    <text x="270" y="${210 + idx * 54}" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="600" fill="#102A43">${escapeXml(field.extractedValue || field.declaredValue)}</text>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 980" width="760" height="980">
  <rect width="760" height="980" fill="#EEF2F0"/>
  <g transform="translate(24,24)">
    <rect width="712" height="932" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
    <rect x="0" y="0" width="712" height="106" rx="8" fill="#F0F4F2"/>
    <text x="44" y="46" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="600" fill="#0B5D46">VANSETU WATERMARKED SAMPLE RECORD · VERSION ${doc.versionNumber}</text>
    <text x="44" y="80" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="25" font-weight="700" fill="#102A43">${escapeXml(title)}</text>
    <line x1="44" y1="130" x2="668" y2="130" stroke="#CBD5E1" stroke-width="1"/>
    <text x="44" y="164" font-family="Inter, Arial, sans-serif" font-size="13" fill="#4B5D6B">File: ${escapeXml(doc.fileName)} · SHA-256 prefix: ${escapeXml(doc.sha256.slice(0, 12))}</text>
    ${rows}
    <rect x="44" y="760" width="624" height="96" rx="8" fill="#F8FAFC" stroke="#CBD5E1"/>
    <text x="64" y="798" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="600" fill="#102A43">Demonstration Disclaimer</text>
    <text x="64" y="824" font-family="Inter, Arial, sans-serif" font-size="12" fill="#4B5D6B">No real government seal, signature, or personal identification is contained in this file.</text>
  </g>
  ${watermarkLayer()}
</svg>`;
}
