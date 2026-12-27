export type UserRole =
  | 'student'
  | 'institute_officer'
  | 'verification_officer'
  | 'screening_committee'
  | 'ministry_admin'
  | 'finance_officer'
  | 'grievance_officer'
  | 'super_admin';

export type LanguageCode = 'en' | 'hi' | 'mr';

export type SchemeCode = 'NFST' | 'NOS';

export type ApplicationStatus =
  | 'draft'
  | 'institution_pending'
  | 'submitted'
  | 'under_verification'
  | 'correction_required'
  | 'resubmitted'
  | 'verified'
  | 'screening_ready'
  | 'waitlisted'
  | 'approved'
  | 'awarded'
  | 'rejected';

export type DocumentType =
  | 'income_certificate'
  | 'st_certificate'
  | 'academic_transcript'
  | 'admission_offer'
  | 'research_proposal'
  | 'identity_proof';

export type DocumentVerificationState =
  | 'pending'
  | 'verified'
  | 'flagged'
  | 'superseded';

export type RuleEvaluationStatus = 'met' | 'unmet' | 'pending_evidence';

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  role: UserRole;
  institutionId?: string;
  mfaEnabled: boolean;
  preferredLanguage: LanguageCode;
  active: boolean;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  institutionId?: string;
  mfaEnabled: boolean;
  preferredLanguage: LanguageCode;
  active: boolean;
}

export interface Institution {
  id: string;
  code: string;
  name: string;
  state: string;
  type: 'IIT' | 'Central University' | 'NIT' | 'State University' | 'Institute of National Importance';
  nodalOfficerName: string;
  contactEmail: string;
  active: boolean;
}

export interface StudentProfile {
  userId: string;
  studentIdCode: string;
  fullName: string;
  dob: string;
  gender: string;
  state: string;
  district: string;
  communityName: string;
  stCertificateNo: string;
  annualIncomeInr: number;
  incomeCertificateNo: string;
  highestQualification: string;
  marksPercentage: number;
  institutionId: string;
  phone: string;
  bankAccountMasked: string;
  ifscCode: string;
  completionPercent: number;
  updatedAt: string;
}

export interface ConsentRecord {
  id: string;
  userId: string;
  profileReuseAllowed: boolean;
  documentReuseAllowed: boolean;
  facilitatorModeEnabled: boolean;
  facilitatorName?: string;
  smsEmailAlertsAllowed: boolean;
  updatedAt: string;
}

export interface DeclarativeRule {
  id: string;
  field: 'marksPercentage' | 'annualIncomeInr' | 'hasStCertificate' | 'hasAdmissionOffer' | 'hasResearchProposal' | 'ageYears';
  operator: '>=' | '<=' | '==' | '!=';
  value: number | boolean;
  label: string;
  source: string;
  clause: string;
  correctiveAction: string;
  mandatory: boolean;
}

export interface ScoringCriterion {
  id: string;
  label: string;
  field: 'marksPercentage' | 'annualIncomeInr' | 'hasAdmissionOffer';
  maxPoints: number;
  formulaDescription: string;
}

export interface Scheme {
  id: string;
  code: SchemeCode;
  title: string;
  shortDescription: string;
  programme: string;
  destination: string;
  activeVersionId: string;
  officialPortalUrl: string;
  demoRuleNotice: string;
}

export interface SchemeVersion {
  id: string;
  schemeId: string;
  schemeCode: SchemeCode;
  versionLabel: string;
  academicCycle: string;
  status: 'draft' | 'pending_approval' | 'published' | 'archived';
  timezone: 'Asia/Kolkata';
  openDate: string;
  closeDate: string;
  seatLimit: number;
  requiredDocuments: DocumentType[];
  rules: DeclarativeRule[];
  scoringCriteria: ScoringCriterion[];
  tieBreakOrder: string[];
  workflowStages: ApplicationStatus[];
  syntheticTestPassed: boolean;
  createdBy: string;
  approvedBy?: string;
  publishedAt?: string;
  changeSummary: string;
  createdAt: string;
}

export interface OcrExtractedField {
  key: string;
  label: string;
  extractedValue: string;
  declaredValue: string;
  confidence: number;
  mismatch: boolean;
}

export interface DocumentQualityCheck {
  blurDetected: boolean;
  edgesCropped: boolean;
  unreadableRegions: string[];
  duplicateWarning: boolean;
  summary: string;
}

export interface DocumentVersion {
  id: string;
  applicationId: string;
  ownerUserId: string;
  docType: DocumentType;
  versionNumber: number;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  sampleKey?: string;
  uploadedAt: string;
  uploadedBy: string;
  verificationState: DocumentVerificationState;
  qualityCheck: DocumentQualityCheck;
  ocrFields: OcrExtractedField[];
  ocrConfirmedByStudent: boolean;
  flagReason?: string;
  applicantFacingNote?: string;
  internalNote?: string;
  supersededById?: string;
}

export interface ApplicationFormData {
  fullName: string;
  dob: string;
  state: string;
  district: string;
  communityName: string;
  stCertificateNo: string;
  annualIncomeInr: number;
  incomeCertificateNo: string;
  highestQualification: string;
  marksPercentage: number;
  institutionId: string;
  targetProgramme: string;
  targetInstitutionName: string;
  targetCountry: string;
  researchTopic?: string;
  hasStCertificate: boolean;
  hasAdmissionOffer: boolean;
  hasResearchProposal: boolean;
  declarationAccepted: boolean;
  facilitatorAssisted: boolean;
  facilitatorName?: string;
}

export interface ApplicationRecord {
  id: string;
  referenceCode: string;
  studentUserId: string;
  studentName: string;
  institutionId: string;
  institutionName: string;
  schemeId: string;
  schemeCode: SchemeCode;
  schemeVersionId: string;
  schemeVersionLabel: string;
  status: ApplicationStatus;
  version: number;
  formData: ApplicationFormData;
  completionPercent: number;
  nextActionLabel: string;
  nextResponsibleRole: string;
  nextResponsibleName: string;
  deadlineAt?: string;
  flaggedDocId?: string;
  flaggedReason?: string;
  assignedVerifierId?: string;
  institutionConfirmedAt?: string;
  institutionConfirmedBy?: string;
  escalationCount: number;
  acknowledgementNo?: string;
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowEvent {
  id: string;
  applicationId: string;
  fromStatus: ApplicationStatus | 'none';
  toStatus: ApplicationStatus;
  actorUserId: string;
  actorName: string;
  actorRole: UserRole;
  ruleVersionLabel: string;
  reason: string;
  evidenceDocId?: string;
  timestamp: string;
}

export interface ScreeningEvaluation {
  id: string;
  applicationId: string;
  schemeVersionId: string;
  totalScore: number;
  breakdown: { criterionId: string; label: string; points: number; maxPoints: number; trace: string }[];
  tieBreakKey: string;
  conflictDeclaredBy: string[];
  committeeDecision: 'pending' | 'approved' | 'waitlisted' | 'override_pending' | 'rejected';
  overrideReason?: string;
  secondReviewerId?: string;
  secondReviewerApproved?: boolean;
  decidedBy?: string;
  decidedAt?: string;
}

export interface AwardRecord {
  id: string;
  applicationId: string;
  studentUserId: string;
  schemeCode: SchemeCode;
  sanctionRef: string;
  annualAmountInr: number;
  currency: 'INR';
  awardDate: string;
  status: 'active' | 'completed' | 'paused';
  issuedBy: string;
}

export interface ProgressMilestone {
  id: string;
  applicationId: string;
  studentUserId: string;
  schemeCode: SchemeCode;
  title: string;
  description: string;
  dueDate: string;
  status: 'upcoming' | 'submitted' | 'approved' | 'revision_needed';
  supervisorNote?: string;
  updatedAt: string;
}

export interface PaymentInstalment {
  id: string;
  awardId: string;
  applicationId: string;
  studentUserId: string;
  studentName: string;
  schemeCode: SchemeCode;
  sanctionRef: string;
  instalmentLabel: string;
  amountInr: number;
  scheduledDate: string;
  paidDate?: string;
  status: 'scheduled' | 'pending' | 'paid' | 'failed';
  failureReason?: string;
  utrReference?: string;
  reconciled: boolean;
  simulated: true;
}

export interface GrievanceTicket {
  id: string;
  ticketNumber: string;
  createdByUserId: string;
  createdByName: string;
  applicationId?: string;
  category: 'document_issue' | 'eligibility_appeal' | 'delay_escalation' | 'payment_query' | 'accessibility' | 'general';
  isAppeal: boolean;
  subject: string;
  description: string;
  status: 'open' | 'in_review' | 'resolved' | 'closed';
  assigneeName: string;
  dueDate: string;
  responses: { id: string; authorName: string; authorRole: UserRole; message: string; timestamp: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  body: string;
  severity: 'info' | 'warning' | 'success' | 'error';
  applicationId?: string;
  read: boolean;
  createdAt: string;
}

export interface ReferenceDocument {
  id: string;
  title: string;
  schemeCode: SchemeCode | 'GENERAL';
  version: string;
  date: string;
  clause: string;
  sourceUrl: string;
  summary: string;
  content: string;
}

export interface AuditRecord {
  id: string;
  actorUserId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  timestamp: string;
}

export interface OutboxMessage {
  id: string;
  channel: 'email' | 'sms';
  recipient: string;
  subject: string;
  body: string;
  simulated: true;
  createdAt: string;
}

export interface RuleCheckResult {
  ruleId: string;
  label: string;
  status: RuleEvaluationStatus;
  observed: string;
  expected: string;
  source: string;
  clause: string;
  correctiveAction: string;
  mandatory: boolean;
}

export interface DatabaseState {
  meta: {
    seededAt: string;
    lastResetAt: string;
    demoMode: boolean;
    mfaRequiredForOfficials: boolean;
    retentionDays: number;
  };
  users: UserRecord[];
  institutions: Institution[];
  profiles: StudentProfile[];
  consents: ConsentRecord[];
  schemes: Scheme[];
  schemeVersions: SchemeVersion[];
  applications: ApplicationRecord[];
  documentVersions: DocumentVersion[];
  workflowEvents: WorkflowEvent[];
  selections: ScreeningEvaluation[];
  awards: AwardRecord[];
  progressMilestones: ProgressMilestone[];
  payments: PaymentInstalment[];
  tickets: GrievanceTicket[];
  notifications: NotificationItem[];
  references: ReferenceDocument[];
  auditRecords: AuditRecord[];
  outbox: OutboxMessage[];
}
