import type {
  ApplicationFormData,
  ApplicationStatus,
  DeclarativeRule,
  DocumentType,
  RuleCheckResult,
  SchemeVersion,
  UserRole,
} from './types';

export const ALLOWED_TRANSITIONS: Record<
  ApplicationStatus,
  { to: ApplicationStatus; roles: UserRole[] }[]
> = {
  draft: [
    { to: 'institution_pending', roles: ['student'] },
    { to: 'submitted', roles: ['student'] },
  ],
  institution_pending: [
    { to: 'submitted', roles: ['institute_officer', 'ministry_admin', 'super_admin'] },
    { to: 'draft', roles: ['institute_officer', 'student'] },
  ],
  submitted: [
    { to: 'under_verification', roles: ['verification_officer', 'ministry_admin', 'super_admin'] },
  ],
  under_verification: [
    { to: 'correction_required', roles: ['verification_officer', 'super_admin'] },
    { to: 'verified', roles: ['verification_officer', 'super_admin'] },
    { to: 'screening_ready', roles: ['verification_officer', 'ministry_admin', 'super_admin'] },
    { to: 'rejected', roles: ['verification_officer', 'ministry_admin', 'super_admin'] },
  ],
  correction_required: [
    { to: 'resubmitted', roles: ['student'] },
  ],
  resubmitted: [
    { to: 'under_verification', roles: ['verification_officer', 'super_admin'] },
    { to: 'correction_required', roles: ['verification_officer', 'super_admin'] },
    { to: 'verified', roles: ['verification_officer', 'super_admin'] },
    { to: 'screening_ready', roles: ['verification_officer', 'ministry_admin', 'super_admin'] },
  ],
  verified: [
    { to: 'screening_ready', roles: ['verification_officer', 'ministry_admin', 'super_admin'] },
  ],
  screening_ready: [
    { to: 'approved', roles: ['screening_committee', 'ministry_admin', 'super_admin'] },
    { to: 'waitlisted', roles: ['screening_committee', 'ministry_admin', 'super_admin'] },
    { to: 'rejected', roles: ['screening_committee', 'ministry_admin', 'super_admin'] },
  ],
  waitlisted: [
    { to: 'approved', roles: ['screening_committee', 'ministry_admin', 'super_admin'] },
    { to: 'rejected', roles: ['screening_committee', 'ministry_admin', 'super_admin'] },
  ],
  approved: [
    { to: 'awarded', roles: ['ministry_admin', 'finance_officer', 'super_admin'] },
  ],
  awarded: [],
  rejected: [],
};

export function canTransition(
  from: ApplicationStatus,
  to: ApplicationStatus,
  role: UserRole
): boolean {
  const allowed = ALLOWED_TRANSITIONS[from] || [];
  return allowed.some((entry) => entry.to === to && entry.roles.includes(role));
}

export function calculateAgeYears(dobIso: string, referenceDate = new Date('2026-07-01T00:00:00Z')): number {
  const dob = new Date(dobIso);
  if (Number.isNaN(dob.getTime())) return -1;
  let age = referenceDate.getUTCFullYear() - dob.getUTCFullYear();
  const monthDiff = referenceDate.getUTCMonth() - dob.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getUTCDate() < dob.getUTCDate())) {
    age--;
  }
  return age;
}

function compare(actual: number | boolean, operator: DeclarativeRule['operator'], target: number | boolean): boolean {
  switch (operator) {
    case '>=':
      return Number(actual) >= Number(target);
    case '<=':
      return Number(actual) <= Number(target);
    case '==':
      return actual === target;
    case '!=':
      return actual !== target;
    default:
      return false;
  }
}

export function evaluateDeclarativeRules(
  rules: DeclarativeRule[],
  input: Partial<{
    marksPercentage: number;
    annualIncomeInr: number;
    hasStCertificate: boolean;
    hasAdmissionOffer: boolean;
    hasResearchProposal: boolean;
    dob: string;
    ageYears: number;
  }>
): { overall: 'eligible' | 'needs_evidence' | 'ineligible'; results: RuleCheckResult[] } {
  const results: RuleCheckResult[] = rules.map((rule) => {
    let rawValue: number | boolean | undefined;

    if (rule.field === 'ageYears') {
      if (typeof input.ageYears === 'number' && !Number.isNaN(input.ageYears)) {
        rawValue = input.ageYears;
      } else if (input.dob) {
        const computed = calculateAgeYears(input.dob);
        rawValue = computed >= 0 ? computed : undefined;
      }
    } else {
      rawValue = input[rule.field];
    }

    if (rawValue === undefined || rawValue === null || (typeof rawValue === 'number' && Number.isNaN(rawValue))) {
      return {
        ruleId: rule.id,
        label: rule.label,
        status: 'pending_evidence',
        observed: 'Not provided yet',
        expected: `${rule.operator} ${String(rule.value)}`,
        source: rule.source,
        clause: rule.clause,
        correctiveAction: rule.correctiveAction,
        mandatory: rule.mandatory,
      };
    }

    const met = compare(rawValue, rule.operator, rule.value);
    return {
      ruleId: rule.id,
      label: rule.label,
      status: met ? 'met' : 'unmet',
      observed:
        rule.field === 'annualIncomeInr'
          ? `INR ${Number(rawValue).toLocaleString('en-IN')}`
          : rule.field === 'marksPercentage'
            ? `${rawValue}%`
            : rule.field === 'ageYears'
              ? `${rawValue} yrs`
              : rawValue
                ? 'Yes'
                : 'No',
      expected:
        rule.field === 'annualIncomeInr'
          ? `${rule.operator} INR ${Number(rule.value).toLocaleString('en-IN')}`
          : rule.field === 'marksPercentage'
            ? `${rule.operator} ${rule.value}%`
            : rule.field === 'ageYears'
              ? `${rule.operator} ${rule.value} yrs`
              : `${rule.value ? 'Required' : 'Not required'}`,
      source: rule.source,
      clause: rule.clause,
      correctiveAction: met ? 'Requirement met.' : rule.correctiveAction,
      mandatory: rule.mandatory,
    };
  });

  const hasMandatoryUnmet = results.some((r) => r.mandatory && r.status === 'unmet');
  const hasPending = results.some((r) => r.mandatory && r.status === 'pending_evidence');

  return {
    overall: hasMandatoryUnmet ? 'ineligible' : hasPending ? 'needs_evidence' : 'eligible',
    results,
  };
}

export function calculateDeterministicScore(
  schemeVersion: SchemeVersion,
  formData: ApplicationFormData
): {
  totalScore: number;
  breakdown: { criterionId: string; label: string; points: number; maxPoints: number; trace: string }[];
  tieBreakKey: string;
} {
  const breakdown = schemeVersion.scoringCriteria.map((criterion) => {
    let points = 0;
    let trace = '';

    if (criterion.field === 'marksPercentage') {
      const clamped = Math.max(0, Math.min(100, Number(formData.marksPercentage) || 0));
      points = Math.round(((clamped / 100) * criterion.maxPoints) * 10) / 10;
      trace = `(${clamped}% / 100) × ${criterion.maxPoints}`;
    } else if (criterion.field === 'annualIncomeInr') {
      const income = Math.max(0, Number(formData.annualIncomeInr) || 0);
      const ceiling = 600000;
      const ratio = Math.max(0, Math.min(1, (ceiling - income) / ceiling));
      points = Math.round(ratio * criterion.maxPoints * 10) / 10;
      trace = `max(0, (6,00,000 − ${income.toLocaleString('en-IN')}) / 6,00,000) × ${criterion.maxPoints}`;
    } else if (criterion.field === 'hasAdmissionOffer') {
      points = formData.hasAdmissionOffer ? criterion.maxPoints : 0;
      trace = formData.hasAdmissionOffer ? `Verified offer present (${criterion.maxPoints})` : 'Offer pending (0)';
    }

    return {
      criterionId: criterion.id,
      label: criterion.label,
      points,
      maxPoints: criterion.maxPoints,
      trace,
    };
  });

  const totalScore = Math.round(breakdown.reduce((acc, item) => acc + item.points, 0) * 10) / 10;
  const ageTie = formData.dob || '9999-12-31';
  const tieBreakKey = `${String(Math.round(totalScore * 10)).padStart(4, '0')}|${String(9999999 - Math.min(9999999, Math.round(formData.annualIncomeInr || 0))).padStart(7, '0')}|${ageTie}`;

  return { totalScore, breakdown, tieBreakKey };
}

export function calculateApplicationCompletion(
  formData: Partial<ApplicationFormData>,
  uploadedDocTypes: DocumentType[],
  requiredDocs: DocumentType[]
): number {
  const fields: (keyof ApplicationFormData)[] = [
    'fullName',
    'dob',
    'state',
    'district',
    'communityName',
    'stCertificateNo',
    'annualIncomeInr',
    'incomeCertificateNo',
    'highestQualification',
    'marksPercentage',
    'institutionId',
    'targetProgramme',
  ];
  const filledFields = fields.filter((key) => {
    const val = formData[key];
    return val !== undefined && val !== null && String(val).trim() !== '' && Number(val) !== 0 ? true : typeof val === 'number' && val > 0;
  }).length;
  const uniqueDocs = new Set(uploadedDocTypes);
  const coveredDocs = requiredDocs.filter((d) => uniqueDocs.has(d)).length;
  const fieldScore = (filledFields / fields.length) * 65;
  const docScore = requiredDocs.length > 0 ? (coveredDocs / requiredDocs.length) * 35 : 35;
  return Math.min(100, Math.round(fieldScore + docScore));
}

export function formatIstDate(iso?: string): string {
  if (!iso) return 'Not scheduled';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatIstDateTime(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date) + ' IST';
}

export const DOCUMENT_LABELS: Record<DocumentType, string> = {
  income_certificate: 'Annual Family Income Certificate',
  st_certificate: 'Scheduled Tribe Community Certificate',
  academic_transcript: 'Academic Marksheet / Transcript',
  admission_offer: 'Admission Offer / Enrolment Letter',
  research_proposal: 'Research Proposal Summary',
  identity_proof: 'Identity Proof (Masked)',
};

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  draft: 'Draft',
  institution_pending: 'Institution confirmation pending',
  submitted: 'Submitted',
  under_verification: 'Under verification',
  correction_required: 'Correction required',
  resubmitted: 'Resubmitted for review',
  verified: 'Verified',
  screening_ready: 'Ready for screening',
  waitlisted: 'Waitlisted',
  approved: 'Approved',
  awarded: 'Fellowship awarded',
  rejected: 'Not selected',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  institute_officer: 'Institute officer',
  verification_officer: 'Verification officer',
  screening_committee: 'Screening committee',
  ministry_admin: 'Ministry administrator',
  finance_officer: 'Finance officer',
  grievance_officer: 'Grievance officer',
  super_admin: 'Super administrator',
};
