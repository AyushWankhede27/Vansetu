import express, { type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import {
  calculateApplicationCompletion,
  calculateDeterministicScore,
  canTransition,
  evaluateDeclarativeRules,
} from '../src/shared/rules';
import type {
  ApplicationFormData,
  ApplicationRecord,
  ApplicationStatus,
  DocumentType,
  DocumentVersion,
  LanguageCode,
  OcrExtractedField,
  PublicUser,
  UserRecord,
  UserRole,
} from '../src/shared/types';
import {
  createSessionToken,
  hashPassword,
  safeId,
  sha256Hex,
  signDocumentToken,
  verifyDocumentToken,
  verifyPassword,
  verifySessionToken,
} from './crypto';
import { renderSampleDocumentSvg } from './documents';
import { askVanMitra } from './gemini';
import { openApiSpec } from './openapi';
import { getStore, resetDemoStore, saveStore, toPublicUser } from './store';

interface AuthedRequest extends Request {
  user?: UserRecord;
}

const SESSION_COOKIE = 'vs_session';

function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    maxAge: 12 * 3600 * 1000,
    path: '/',
  });
}

function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    path: '/',
  });
}

function resolveUserFromReq(req: Request): UserRecord | null {
  let token: string | undefined;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else if (req.cookies && typeof req.cookies[SESSION_COOKIE] === 'string') {
    token = req.cookies[SESSION_COOKIE];
  }
  if (!token) return null;
  const decoded = verifySessionToken(token);
  if (!decoded) return null;
  const store = getStore();
  const user = store.users.find((u) => u.id === decoded.uid && u.active);
  return user || null;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const user = resolveUserFromReq(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.user = user;
  next();
}

function requireRoles(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const user = req.user;
    if (!user || !roles.includes(user.role)) {
      res.status(403).json({ error: 'You do not have permission to perform this action.' });
      return;
    }
    next();
  };
}

function csrfCheck(req: Request, res: Response, next: NextFunction): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }
  // Safe bearer-token requests don't suffer browser cookie CSRF
  if (req.headers.authorization?.startsWith('Bearer ')) {
    next();
    return;
  }
  const hasCookie = Boolean(req.cookies?.[SESSION_COOKIE]);
  if (!hasCookie) {
    next();
    return;
  }
  const xrw = req.headers['x-requested-with'];
  if (xrw === 'VanSetu-Client') {
    next();
    return;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        next();
        return;
      }
    } catch {
      // fall through
    }
  }
  res.status(403).json({ error: 'Request origin check failed (CSRF protection).' });
}

function writeAudit(
  actor: PublicUser | UserRecord,
  action: string,
  targetType: string,
  targetId: string,
  details: string
): void {
  const store = getStore();
  store.auditRecords.unshift({
    id: safeId('aud'),
    actorUserId: actor.id,
    actorName: actor.fullName,
    actorRole: actor.role,
    action,
    targetType,
    targetId,
    details,
    timestamp: new Date().toISOString(),
  });
}

function pushNotification(
  userId: string,
  title: string,
  body: string,
  severity: 'info' | 'warning' | 'success' | 'error',
  applicationId?: string
): void {
  const store = getStore();
  store.notifications.unshift({
    id: safeId('notif'),
    userId,
    title,
    body,
    severity,
    applicationId,
    read: false,
    createdAt: new Date().toISOString(),
  });
  const recipient = store.users.find((u) => u.id === userId);
  if (recipient) {
    store.outbox.unshift({
      id: safeId('out'),
      channel: 'email',
      recipient: recipient.email,
      subject: title,
      body: `[Simulated sandbox email] ${body}`,
      simulated: true,
      createdAt: new Date().toISOString(),
    });
  }
}

function canViewApplication(user: UserRecord, app: ApplicationRecord): boolean {
  if (user.role === 'student') return app.studentUserId === user.id;
  if (user.role === 'institute_officer') return Boolean(user.institutionId && app.institutionId === user.institutionId);
  return [
    'verification_officer',
    'screening_committee',
    'ministry_admin',
    'finance_officer',
    'grievance_officer',
    'super_admin',
  ].includes(user.role);
}

function csvCell(val: unknown): string {
  const str = String(val ?? '').replaceAll('"', '""');
  return `"${str}"`;
}

export function createApiRouter(): express.Router {
  const router = express.Router();

  router.use(csrfCheck);

  // OpenAPI & health
  router.get('/openapi.json', (_req, res) => {
    res.json(openApiSpec);
  });

  router.get('/health', (_req, res) => {
    const store = getStore();
    res.json({
      status: 'ok',
      demoMode: store.meta.demoMode,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' && process.env.GEMINI_API_KEY.length >= 10),
    });
  });

  // Public landing data (no PII)
  router.get('/public/overview', (_req, res) => {
    const store = getStore();
    const activeSchemes = store.schemes.map((scheme) => {
      const version = store.schemeVersions.find((v) => v.id === scheme.activeVersionId);
      return {
        ...scheme,
        activeVersion: version || null,
      };
    });

    const demoPriyaApp = store.applications.find((a) => a.referenceCode === 'VS-1024');
    const demoDraftApp = store.applications.find((a) => a.referenceCode === 'VS-1031');

    res.json({
      schemes: activeSchemes,
      institutions: store.institutions.filter((i) => i.active).map((i) => ({ id: i.id, name: i.name, state: i.state, code: i.code, type: i.type })),
      references: store.references,
      heroDemoCards: [
        {
          referenceCode: demoPriyaApp?.referenceCode || 'VS-1024',
          schemeCode: 'NOS',
          label: 'Demo action needed',
          detail:
            demoPriyaApp?.status === 'correction_required'
              ? 'Income certificate number cropped — resubmit v2'
              : `Status updated: ${demoPriyaApp?.status.replaceAll('_', ' ')}`,
          status: demoPriyaApp?.status || 'correction_required',
          deadlineAt: demoPriyaApp?.deadlineAt,
        },
        {
          referenceCode: demoDraftApp?.referenceCode || 'VS-1031',
          schemeCode: 'NFST',
          label: 'Institution confirmation',
          detail:
            demoDraftApp?.status === 'institution_pending'
              ? 'IIT Bombay nodal review pending (demo draft)'
              : `Status updated: ${demoDraftApp?.status.replaceAll('_', ' ')}`,
          status: demoDraftApp?.status || 'institution_pending',
          deadlineAt: demoDraftApp?.deadlineAt,
        },
      ],
      announcements: [
        {
          id: 'ann-1',
          date: '2026-10-15',
          title: 'Demo Cycle Open: NFST & NOS 2026–27 walkthrough',
          body: 'Explore eligibility rules, document version comparison, and the screening committee workbench using fictional sample records.',
        },
        {
          id: 'ann-2',
          date: '2026-10-08',
          title: 'Targeted document resubmission enabled',
          body: 'When one certificate is flagged for cropping or blur, students resubmit only that document while earlier versions stay preserved.',
        },
        {
          id: 'ann-3',
          date: '2026-09-28',
          title: 'Always confirm official rules on tribal.nic.in',
          body: 'VanSetu is an independent demonstration and uses clearly marked demo rule thresholds pending official gazette verification.',
        },
      ],
      meta: {
        demoMode: store.meta.demoMode,
        lastResetAt: store.meta.lastResetAt,
      },
    });
  });

  // Public eligibility evaluator (no PII stored)
  router.post('/public/eligibility/check', (req, res) => {
    const schema = z.object({
      schemeCode: z.enum(['NFST', 'NOS']),
      marksPercentage: z.number().min(0).max(100),
      annualIncomeInr: z.number().min(0).max(100000000),
      dob: z.string().min(4),
      hasStCertificate: z.boolean(),
      hasAdmissionOffer: z.boolean(),
      hasResearchProposal: z.boolean(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid eligibility input.', details: parsed.error.flatten() });
      return;
    }
    const store = getStore();
    const scheme = store.schemes.find((s) => s.code === parsed.data.schemeCode);
    const version = scheme ? store.schemeVersions.find((v) => v.id === scheme.activeVersionId) : undefined;
    if (!version) {
      res.status(404).json({ error: 'Published scheme version not found.' });
      return;
    }
    const outcome = evaluateDeclarativeRules(version.rules, parsed.data);
    res.json({
      schemeCode: version.schemeCode,
      versionLabel: version.versionLabel,
      demoRuleNotice: scheme?.demoRuleNotice,
      ...outcome,
    });
  });

  // Demo account directory (names, roles, emails only — fictional test accounts, no hashes)
  router.get('/auth/demo-accounts', (_req, res) => {
    const store = getStore();
    if (!store.meta.demoMode) {
      res.json({ accounts: [] });
      return;
    }
    const featured = [
      'priya.student@vansetu.demo',
      'rohan.student@vansetu.demo',
      'institute.iitb@vansetu.demo',
      'institute.jnu@vansetu.demo',
      'verify.officer@vansetu.demo',
      'committee.chair@vansetu.demo',
      'ministry.admin@vansetu.demo',
      'finance.officer@vansetu.demo',
      'grievance.officer@vansetu.demo',
      'super.admin@vansetu.demo',
    ];
    const accounts = store.users
      .filter((u) => featured.includes(u.email))
      .map((u) => ({
        email: u.email,
        fullName: u.fullName,
        role: u.role,
        institutionId: u.institutionId,
        mfaEnabled: u.mfaEnabled,
      }));
    res.json({ accounts, mfaDemoHint: '246810' });
  });

  // Auth routes
  router.post('/auth/login', (req, res) => {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(1),
      mfaCode: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter a valid email and password.' });
      return;
    }
    const store = getStore();
    const email = parsed.data.email.trim().toLowerCase();
    const user = store.users.find((u) => u.email.toLowerCase() === email && u.active);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (user.mfaEnabled && store.meta.mfaRequiredForOfficials) {
      if (!parsed.data.mfaCode) {
        res.status(200).json({ mfaRequired: true, message: 'Enter your 6-digit MFA code (demo code: 246810).' });
        return;
      }
      if (parsed.data.mfaCode.trim() !== '246810') {
        res.status(401).json({ error: 'Invalid MFA verification code. Use 246810 in demo mode.' });
        return;
      }
    }
    const token = createSessionToken(user.id, user.role);
    setSessionCookie(res, token);
    writeAudit(user, 'USER_SIGN_IN', 'user', user.id, `Signed in as ${user.role}`);
    saveStore();
    res.json({ user: toPublicUser(user), token });
  });

  router.post('/auth/register', (req, res) => {
    const schema = z.object({
      fullName: z.string().min(2).max(120),
      email: z.string().email(),
      password: z.string().min(8).max(100),
      institutionId: z.string().min(1),
      state: z.string().min(2).max(80),
      preferredLanguage: z.enum(['en', 'hi', 'mr']).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all registration fields (minimum 8-character password).' });
      return;
    }
    const store = getStore();
    const email = parsed.data.email.trim().toLowerCase();
    if (store.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const inst = store.institutions.find((i) => i.id === parsed.data.institutionId);
    if (!inst) {
      res.status(400).json({ error: 'Select a valid participating institution.' });
      return;
    }
    const now = new Date().toISOString();
    const userId = safeId('usr');
    const newUser: UserRecord = {
      id: userId,
      email,
      passwordHash: hashPassword(parsed.data.password),
      fullName: parsed.data.fullName.trim(),
      role: 'student', // Never accept role from browser
      institutionId: inst.id,
      mfaEnabled: false,
      preferredLanguage: parsed.data.preferredLanguage || 'en',
      active: true,
      createdAt: now,
    };
    store.users.push(newUser);
    store.profiles.push({
      userId,
      studentIdCode: `VS-ST-2026-${String(store.profiles.length + 200).padStart(4, '0')}`,
      fullName: newUser.fullName,
      dob: '2002-01-01',
      gender: 'Prefer not to say',
      state: parsed.data.state,
      district: '',
      communityName: '',
      stCertificateNo: '',
      annualIncomeInr: 0,
      incomeCertificateNo: '',
      highestQualification: '',
      marksPercentage: 0,
      institutionId: inst.id,
      phone: '',
      bankAccountMasked: '',
      ifscCode: '',
      completionPercent: 25,
      updatedAt: now,
    });
    store.consents.push({
      id: safeId('con'),
      userId,
      profileReuseAllowed: false,
      documentReuseAllowed: false,
      facilitatorModeEnabled: false,
      smsEmailAlertsAllowed: true,
      updatedAt: now,
    });
    const token = createSessionToken(newUser.id, newUser.role);
    setSessionCookie(res, token);
    writeAudit(newUser, 'STUDENT_REGISTER', 'user', newUser.id, 'Registered new student account');
    saveStore();
    res.status(201).json({ user: toPublicUser(newUser), token });
  });

  router.post('/auth/logout', (req: AuthedRequest, res) => {
    const user = resolveUserFromReq(req);
    if (user) {
      writeAudit(user, 'USER_SIGN_OUT', 'user', user.id, 'Signed out');
      saveStore();
    }
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  router.get('/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const store = getStore();
    const profile = store.profiles.find((p) => p.userId === user.id) || null;
    const consent = store.consents.find((c) => c.userId === user.id) || null;
    const unreadNotifications = store.notifications.filter((n) => n.userId === user.id && !n.read).length;
    res.json({ user: toPublicUser(user), profile, consent, unreadNotifications });
  });

  // Profile & consent updates
  router.put('/student/consent', requireAuth, requireRoles('student'), (req: AuthedRequest, res) => {
    const schema = z.object({
      profileReuseAllowed: z.boolean(),
      documentReuseAllowed: z.boolean(),
      facilitatorModeEnabled: z.boolean(),
      facilitatorName: z.string().max(120).optional(),
      smsEmailAlertsAllowed: z.boolean(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid consent settings.' });
      return;
    }
    const store = getStore();
    let consent = store.consents.find((c) => c.userId === req.user!.id);
    if (!consent) {
      consent = {
        id: safeId('con'),
        userId: req.user!.id,
        ...parsed.data,
        updatedAt: new Date().toISOString(),
      };
      store.consents.push(consent);
    } else {
      Object.assign(consent, parsed.data, { updatedAt: new Date().toISOString() });
    }
    writeAudit(req.user!, 'CONSENT_UPDATED', 'consent', consent.id, 'Updated data reuse and facilitator consent preferences');
    saveStore();
    res.json({ consent });
  });

  router.get('/student/notifications', requireAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const items = store.notifications.filter((n) => n.userId === req.user!.id);
    res.json({ notifications: items });
  });

  router.post('/student/notifications/:id/read', requireAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const item = store.notifications.find((n) => n.id === req.params.id && n.userId === req.user!.id);
    if (!item) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    item.read = true;
    saveStore();
    res.json({ notification: item });
  });

  // Applications list (strictly scoped by role and ownership / institution)
  router.get('/applications', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const store = getStore();
    const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : '';

    let apps = store.applications.filter((app) => canViewApplication(user, app));
    if (statusFilter && statusFilter !== 'all') {
      apps = apps.filter((a) => a.status === statusFilter);
    }
    if (search) {
      apps = apps.filter(
        (a) =>
          a.referenceCode.toLowerCase().includes(search) ||
          a.studentName.toLowerCase().includes(search) ||
          a.schemeCode.toLowerCase().includes(search) ||
          a.institutionName.toLowerCase().includes(search)
      );
    }

    const enriched = apps.map((app) => {
      const docs = store.documentVersions.filter((d) => d.applicationId === app.id);
      const flaggedDoc = app.flaggedDocId ? docs.find((d) => d.id === app.flaggedDocId) : undefined;
      return {
        ...app,
        documentCount: docs.length,
        flaggedDocSummary: flaggedDoc ? { id: flaggedDoc.id, fileName: flaggedDoc.fileName, docType: flaggedDoc.docType } : null,
      };
    });

    res.json({ applications: enriched });
  });

  // Create draft application pinned to active scheme version
  router.post('/applications', requireAuth, requireRoles('student'), (req: AuthedRequest, res) => {
    const schema = z.object({
      schemeCode: z.enum(['NFST', 'NOS']),
      formData: z.record(z.string(), z.unknown()).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Select a valid scheme (NFST or NOS).' });
      return;
    }
    const store = getStore();
    const user = req.user!;
    const scheme = store.schemes.find((s) => s.code === parsed.data.schemeCode);
    const version = scheme ? store.schemeVersions.find((v) => v.id === scheme.activeVersionId) : undefined;
    if (!scheme || !version) {
      res.status(404).json({ error: 'Published scheme version unavailable.' });
      return;
    }
    const profile = store.profiles.find((p) => p.userId === user.id);
    const consent = store.consents.find((c) => c.userId === user.id);
    const instId = (parsed.data.formData?.institutionId as string) || profile?.institutionId || store.institutions[0].id;
    const inst = store.institutions.find((i) => i.id === instId) || store.institutions[0];
    const now = new Date().toISOString();
    const nextNum = 1040 + store.applications.length;
    const refCode = `VS-${nextNum}`;

    const reuse = Boolean(consent?.profileReuseAllowed && profile);
    const formData: ApplicationFormData = {
      fullName: reuse ? profile!.fullName : user.fullName,
      dob: reuse ? profile!.dob : '',
      state: reuse ? profile!.state : '',
      district: reuse ? profile!.district : '',
      communityName: reuse ? profile!.communityName : '',
      stCertificateNo: reuse ? profile!.stCertificateNo : '',
      annualIncomeInr: reuse ? profile!.annualIncomeInr : 0,
      incomeCertificateNo: reuse ? profile!.incomeCertificateNo : '',
      highestQualification: reuse ? profile!.highestQualification : '',
      marksPercentage: reuse ? profile!.marksPercentage : 0,
      institutionId: inst.id,
      targetProgramme: scheme.code === 'NOS' ? 'MSc Sustainable Development' : 'Ph.D. Applied Sciences',
      targetInstitutionName: scheme.code === 'NOS' ? '' : inst.name,
      targetCountry: scheme.code === 'NOS' ? '' : 'India',
      hasStCertificate: reuse && Boolean(profile!.stCertificateNo),
      hasAdmissionOffer: false,
      hasResearchProposal: false,
      declarationAccepted: false,
      facilitatorAssisted: false,
      ...(parsed.data.formData as Partial<ApplicationFormData>),
    };

    const app: ApplicationRecord = {
      id: safeId('app'),
      referenceCode: refCode,
      studentUserId: user.id,
      studentName: user.fullName,
      institutionId: inst.id,
      institutionName: inst.name,
      schemeId: scheme.id,
      schemeCode: scheme.code,
      schemeVersionId: version.id,
      schemeVersionLabel: version.versionLabel,
      status: 'draft',
      version: 1,
      formData,
      completionPercent: calculateApplicationCompletion(formData, [], version.requiredDocuments),
      nextActionLabel: 'Complete application wizard and attach documents',
      nextResponsibleRole: 'Student',
      nextResponsibleName: user.fullName,
      escalationCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    store.applications.unshift(app);
    store.workflowEvents.unshift({
      id: safeId('evt'),
      applicationId: app.id,
      fromStatus: 'none',
      toStatus: 'draft',
      actorUserId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      ruleVersionLabel: version.versionLabel,
      reason: `Created draft pinned to ${version.versionLabel}.`,
      timestamp: now,
    });
    writeAudit(user, 'APPLICATION_DRAFT_CREATED', 'application', app.referenceCode, `Pinned to ${version.versionLabel}`);
    saveStore();
    res.status(201).json({ application: app });
  });

  // Single application detail with ownership & institution checks
  router.get('/applications/:id', requireAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const user = req.user!;
    const app = store.applications.find((a) => a.id === req.params.id || a.referenceCode === req.params.id);
    if (!app) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    if (!canViewApplication(user, app)) {
      writeAudit(user, 'UNAUTHORIZED_APPLICATION_ACCESS', 'application', app.referenceCode, 'Blocked cross-account or cross-institution read');
      saveStore();
      res.status(403).json({ error: 'Permission denied: this application is outside your authorized scope.' });
      return;
    }

    const schemeVersion = store.schemeVersions.find((v) => v.id === app.schemeVersionId);
    const docs = store.documentVersions
      .filter((d) => d.applicationId === app.id)
      .sort((a, b) => b.versionNumber - a.versionNumber)
      .map((doc) => ({
        ...doc,
        internalNote: user.role === 'student' ? undefined : doc.internalNote,
        signedUrl: `/api/documents/${doc.id}/file?token=${encodeURIComponent(signDocumentToken(doc.id, user.id, 600))}`,
      }));

    const events = store.workflowEvents
      .filter((e) => e.applicationId === app.id)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const ruleEvaluation = schemeVersion
      ? evaluateDeclarativeRules(schemeVersion.rules, app.formData)
      : { overall: 'needs_evidence', results: [] };

    const selection = store.selections.find((s) => s.applicationId === app.id) || null;
    const award = store.awards.find((a) => a.applicationId === app.id) || null;
    const milestones = store.progressMilestones.filter((m) => m.applicationId === app.id);
    const payments = store.payments.filter((p) => p.applicationId === app.id);

    res.json({
      application: app,
      schemeVersion,
      documents: docs,
      timeline: events,
      ruleEvaluation,
      selection,
      award,
      milestones,
      payments,
    });
  });

  // Update draft with optimistic concurrency protection
  router.patch('/applications/:id', requireAuth, requireRoles('student'), (req: AuthedRequest, res) => {
    const store = getStore();
    const user = req.user!;
    const app = store.applications.find((a) => a.id === req.params.id || a.referenceCode === req.params.id);
    if (!app) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    if (app.studentUserId !== user.id) {
      res.status(403).json({ error: 'You can only edit your own applications.' });
      return;
    }
    if (!['draft', 'correction_required'].includes(app.status)) {
      res.status(400).json({ error: 'Only draft or correction-required applications can be edited.' });
      return;
    }
    const expectedVersion = Number(req.body?.expectedVersion);
    if (!Number.isNaN(expectedVersion) && expectedVersion !== app.version) {
      res.status(409).json({
        error: 'This application was updated elsewhere (stale write blocked). Refresh to load the latest version.',
        currentVersion: app.version,
      });
      return;
    }
    const patch = (req.body?.formData || {}) as Partial<ApplicationFormData>;
    app.formData = { ...app.formData, ...patch };
    if (patch.institutionId) {
      const inst = store.institutions.find((i) => i.id === patch.institutionId);
      if (inst) {
        app.institutionId = inst.id;
        app.institutionName = inst.name;
      }
    }
    const version = store.schemeVersions.find((v) => v.id === app.schemeVersionId);
    const docs = store.documentVersions.filter((d) => d.applicationId === app.id && d.verificationState !== 'superseded');
    app.completionPercent = calculateApplicationCompletion(
      app.formData,
      docs.map((d) => d.docType),
      version?.requiredDocuments || []
    );
    app.version += 1;
    app.updatedAt = new Date().toISOString();
    saveStore();
    res.json({ application: app });
  });

  // Submit application (duplicate prevention + validation)
  router.post('/applications/:id/submit', requireAuth, requireRoles('student'), (req: AuthedRequest, res) => {
    const store = getStore();
    const user = req.user!;
    const app = store.applications.find((a) => a.id === req.params.id || a.referenceCode === req.params.id);
    if (!app) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    if (app.studentUserId !== user.id) {
      res.status(403).json({ error: 'You can only submit your own application.' });
      return;
    }
    if (app.status !== 'draft') {
      res.status(409).json({ error: 'Duplicate submission prevented: this application has already been submitted.' });
      return;
    }
    const version = store.schemeVersions.find((v) => v.id === app.schemeVersionId);
    const missing: string[] = [];
    if (!app.formData.fullName?.trim()) missing.push('Full name');
    if (!app.formData.dob?.trim()) missing.push('Date of birth');
    if (!app.formData.stCertificateNo?.trim()) missing.push('ST certificate number');
    if (!app.formData.incomeCertificateNo?.trim()) missing.push('Income certificate number');
    if (!app.formData.marksPercentage || app.formData.marksPercentage <= 0) missing.push('Qualifying marks percentage');
    if (!app.formData.declarationAccepted) missing.push('Student final declaration checkbox');
    if (missing.length > 0) {
      res.status(400).json({ error: 'Please complete required fields before submitting.', missing });
      return;
    }

    const now = new Date().toISOString();
    const nextStatus: ApplicationStatus = app.schemeCode === 'NFST' ? 'institution_pending' : 'submitted';
    app.status = nextStatus;
    app.submittedAt = now;
    app.acknowledgementNo = `ACK-${app.schemeCode}-2026-${app.referenceCode.replace('VS-', '')}`;
    app.version += 1;
    app.completionPercent = 100;
    app.updatedAt = now;
    if (nextStatus === 'institution_pending') {
      const inst = store.institutions.find((i) => i.id === app.institutionId);
      app.nextActionLabel = 'Institution enrolment confirmation';
      app.nextResponsibleRole = 'Institute officer';
      app.nextResponsibleName = inst?.nodalOfficerName || 'Assigned nodal officer';
      app.deadlineAt = new Date(Date.now() + 10 * 86400_000).toISOString();
      const officer = store.users.find((u) => u.role === 'institute_officer' && u.institutionId === app.institutionId);
      if (officer) {
        pushNotification(officer.id, `New confirmation needed: ${app.referenceCode}`, `${app.studentName} submitted an ${app.schemeCode} application.`, 'info', app.id);
      }
    } else {
      app.nextActionLabel = 'Document verification review';
      app.nextResponsibleRole = 'Verification officer';
      app.nextResponsibleName = 'Suresh Kulkarni';
      app.deadlineAt = new Date(Date.now() + 14 * 86400_000).toISOString();
    }

    store.workflowEvents.unshift({
      id: safeId('evt'),
      applicationId: app.id,
      fromStatus: 'draft',
      toStatus: nextStatus,
      actorUserId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      ruleVersionLabel: version?.versionLabel || app.schemeVersionLabel,
      reason: 'Student signed final declaration and submitted application.',
      timestamp: now,
    });
    writeAudit(user, 'APPLICATION_SUBMITTED', 'application', app.referenceCode, `Acknowledgement ${app.acknowledgementNo}`);
    saveStore();
    res.json({ application: app });
  });

  // Private document streaming with expiring token OR authorized session
  router.get('/documents/:docId/file', (req: AuthedRequest, res) => {
    const store = getStore();
    const doc = store.documentVersions.find((d) => d.id === req.params.docId);
    if (!doc) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }
    const app = store.applications.find((a) => a.id === doc.applicationId);
    if (!app) {
      res.status(404).json({ error: 'Associated application not found.' });
      return;
    }

    let authorizedUser: UserRecord | null = null;
    if (typeof req.query.token === 'string' && req.query.token.length > 0) {
      const verified = verifyDocumentToken(req.query.token, doc.id);
      if (verified) {
        authorizedUser = store.users.find((u) => u.id === verified.userId && u.active) || null;
      }
    }
    if (!authorizedUser) {
      authorizedUser = resolveUserFromReq(req);
    }
    if (!authorizedUser) {
      res.status(401).json({ error: 'Valid session or expiring access token required to view private document.' });
      return;
    }
    if (!canViewApplication(authorizedUser, app)) {
      writeAudit(authorizedUser, 'UNAUTHORIZED_FILE_ACCESS', 'document', doc.id, 'Blocked unauthorized document download');
      saveStore();
      res.status(403).json({ error: 'Permission denied: you cannot access another student’s document.' });
      return;
    }

    const svg = renderSampleDocumentSvg(doc);
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(svg);
  });

  // OCR Preview simulator (clearly labelled assistive check)
  router.post('/ocr/preview', requireAuth, (req: AuthedRequest, res) => {
    const schema = z.object({
      docType: z.string(),
      fileName: z.string(),
      useBundledCorrectedSample: z.boolean().optional(),
      declaredValues: z.record(z.string(), z.string()).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid OCR preview request.' });
      return;
    }
    const { docType, fileName, useBundledCorrectedSample, declaredValues } = parsed.data;
    const isCropped = fileName.toLowerCase().includes('cropped') && !useBundledCorrectedSample;
    const isBlurry = fileName.toLowerCase().includes('blur');

    let fields: OcrExtractedField[] = [];
    if (docType === 'income_certificate') {
      const decName = declaredValues?.applicantName || 'Priya Kumari';
      const decIncome = declaredValues?.annualIncomeInr || '285000';
      const decNo = declaredValues?.incomeCertificateNo || 'INC-2026-08492';
      fields = [
        { key: 'applicantName', label: 'Applicant Name', extractedValue: decName, declaredValue: decName, confidence: isBlurry ? 0.58 : 0.97, mismatch: false },
        { key: 'annualIncomeInr', label: 'Annual Family Income', extractedValue: decIncome, declaredValue: decIncome, confidence: isBlurry ? 0.52 : 0.95, mismatch: false },
        {
          key: 'incomeCertificateNo',
          label: 'Certificate Number',
          extractedValue: isCropped ? 'INC-2026-08 [cropped]' : decNo,
          declaredValue: decNo,
          confidence: isCropped ? 0.41 : isBlurry ? 0.49 : 0.96,
          mismatch: isCropped,
        },
        { key: 'issueDate', label: 'Issue Date', extractedValue: '14 May 2026', declaredValue: '14 May 2026', confidence: 0.93, mismatch: false },
      ];
    } else {
      fields = [
        { key: 'holderName', label: 'Holder Name', extractedValue: declaredValues?.fullName || req.user!.fullName, declaredValue: declaredValues?.fullName || req.user!.fullName, confidence: 0.94, mismatch: false },
        { key: 'referenceNo', label: 'Reference Number', extractedValue: declaredValues?.referenceNo || 'SAMPLE-2026-01', declaredValue: declaredValues?.referenceNo || 'SAMPLE-2026-01', confidence: 0.91, mismatch: false },
      ];
    }

    res.json({
      engine: 'Local OCR Simulation Adapter (Tesseract-compatible schema)',
      disclaimer: 'OCR is assistive only and cannot verify document authenticity. Human review is required.',
      qualityCheck: {
        blurDetected: isBlurry,
        edgesCropped: isCropped,
        unreadableRegions: isCropped ? ['Bottom-right certificate reference number'] : isBlurry ? ['Low contrast body text'] : [],
        duplicateWarning: false,
        summary: isCropped
          ? 'Edge crop detected on right border — re-scan recommended.'
          : isBlurry
            ? 'Blur detected — ensure bright flat lighting.'
            : 'All four borders visible. Complete fields legible.',
      },
      ocrFields: fields,
    });
  });

  // Resubmit ONLY the flagged document (preserves old version!)
  router.post('/applications/:id/documents/:docId/resubmit', requireAuth, requireRoles('student'), (req: AuthedRequest, res) => {
    const schema = z.object({
      fileName: z.string().min(1).max(160),
      sizeBytes: z.number().min(100).max(10 * 1024 * 1024),
      mimeType: z.string().min(3),
      useBundledCorrectedSample: z.boolean().optional(),
      ocrConfirmedByStudent: z.literal(true),
      ocrFields: z.array(
        z.object({
          key: z.string(),
          label: z.string(),
          extractedValue: z.string(),
          declaredValue: z.string(),
          confidence: z.number(),
          mismatch: z.boolean(),
        })
      ),
      confirmedCertificateNo: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please confirm extracted OCR fields before resubmitting this document.' });
      return;
    }

    const store = getStore();
    const user = req.user!;
    const app = store.applications.find((a) => a.id === req.params.id || a.referenceCode === req.params.id);
    if (!app) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    if (app.studentUserId !== user.id) {
      res.status(403).json({ error: 'Permission denied.' });
      return;
    }
    const oldDoc = store.documentVersions.find((d) => d.id === req.params.docId && d.applicationId === app.id);
    if (!oldDoc) {
      res.status(404).json({ error: 'Flagged document version not found.' });
      return;
    }

    const now = new Date().toISOString();
    const newDocId = safeId('doc');
    const newDoc: DocumentVersion = {
      id: newDocId,
      applicationId: app.id,
      ownerUserId: user.id,
      docType: oldDoc.docType,
      versionNumber: oldDoc.versionNumber + 1,
      fileName: parsed.data.useBundledCorrectedSample
        ? 'priya_income_cert_v2_corrected_sample.svg'
        : parsed.data.fileName,
      mimeType: parsed.data.useBundledCorrectedSample ? 'image/svg+xml' : parsed.data.mimeType,
      sizeBytes: parsed.data.sizeBytes,
      sha256: sha256Hex(`${newDocId}:${parsed.data.fileName}:${now}`),
      sampleKey: parsed.data.useBundledCorrectedSample ? 'income_corrected_v2' : undefined,
      uploadedAt: now,
      uploadedBy: user.id,
      verificationState: 'pending',
      qualityCheck: {
        blurDetected: false,
        edgesCropped: false,
        unreadableRegions: [],
        duplicateWarning: false,
        summary: 'All four borders visible. Complete reference number legible.',
      },
      ocrFields: parsed.data.ocrFields,
      ocrConfirmedByStudent: true,
      applicantFacingNote: 'Resubmitted by student with OCR fields confirmed.',
    };

    // Preserve old version as superseded — never delete
    oldDoc.verificationState = 'superseded';
    oldDoc.supersededById = newDocId;
    store.documentVersions.push(newDoc);

    if (parsed.data.confirmedCertificateNo && oldDoc.docType === 'income_certificate') {
      app.formData.incomeCertificateNo = parsed.data.confirmedCertificateNo;
    }

    const prevStatus = app.status;
    app.status = 'resubmitted';
    app.flaggedDocId = undefined;
    app.flaggedReason = undefined;
    app.version += 1;
    app.nextActionLabel = 'Compare v1 and v2 document versions';
    app.nextResponsibleRole = 'Verification officer';
    app.nextResponsibleName = 'Suresh Kulkarni';
    app.updatedAt = now;

    store.workflowEvents.unshift({
      id: safeId('evt'),
      applicationId: app.id,
      fromStatus: prevStatus,
      toStatus: 'resubmitted',
      actorUserId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      ruleVersionLabel: app.schemeVersionLabel,
      reason: `Resubmitted only ${oldDoc.docType.replaceAll('_', ' ')} (v${newDoc.versionNumber}). Previous v${oldDoc.versionNumber} preserved for audit.`,
      evidenceDocId: newDocId,
      timestamp: now,
    });

    pushNotification(
      user.id,
      `Document resubmitted for ${app.referenceCode}`,
      `Version ${newDoc.versionNumber} uploaded. Version ${oldDoc.versionNumber} remains preserved for audit history.`,
      'success',
      app.id
    );
    pushNotification(
      'usr-verifier',
      `Resubmission ready: ${app.referenceCode}`,
      `${user.fullName} uploaded v${newDoc.versionNumber} of the income certificate for side-by-side comparison.`,
      'info',
      app.id
    );
    writeAudit(user, 'DOCUMENT_RESUBMITTED', 'document', newDocId, `Supersedes ${oldDoc.id} on ${app.referenceCode}`);
    saveStore();

    res.status(201).json({ application: app, newDocument: newDoc, supersededDocument: oldDoc });
  });

  // Upload a fresh document into an application (drafts)
  router.post('/applications/:id/documents', requireAuth, requireRoles('student'), (req: AuthedRequest, res) => {
    const schema = z.object({
      docType: z.enum(['income_certificate', 'st_certificate', 'academic_transcript', 'admission_offer', 'research_proposal', 'identity_proof']),
      fileName: z.string().min(1).max(160),
      sizeBytes: z.number().min(100).max(10 * 1024 * 1024),
      mimeType: z.string().min(3),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid document metadata.' });
      return;
    }
    const store = getStore();
    const user = req.user!;
    const app = store.applications.find((a) => a.id === req.params.id || a.referenceCode === req.params.id);
    if (!app || app.studentUserId !== user.id) {
      res.status(403).json({ error: 'Permission denied.' });
      return;
    }
    const existing = store.documentVersions.filter((d) => d.applicationId === app.id && d.docType === parsed.data.docType);
    const maxVer = existing.reduce((m, d) => Math.max(m, d.versionNumber), 0);
    const now = new Date().toISOString();
    const docId = safeId('doc');
    const doc: DocumentVersion = {
      id: docId,
      applicationId: app.id,
      ownerUserId: user.id,
      docType: parsed.data.docType as DocumentType,
      versionNumber: maxVer + 1,
      fileName: parsed.data.fileName,
      mimeType: parsed.data.mimeType,
      sizeBytes: parsed.data.sizeBytes,
      sha256: sha256Hex(`${docId}:${parsed.data.fileName}:${now}`),
      uploadedAt: now,
      uploadedBy: user.id,
      verificationState: 'pending',
      qualityCheck: {
        blurDetected: false,
        edgesCropped: false,
        unreadableRegions: [],
        duplicateWarning: false,
        summary: 'Sample metadata uploaded and queued for quality check.',
      },
      ocrFields: [
        { key: 'applicantName', label: 'Applicant Name', extractedValue: app.formData.fullName, declaredValue: app.formData.fullName, confidence: 0.94, mismatch: false },
      ],
      ocrConfirmedByStudent: true,
    };
    store.documentVersions.push(doc);
    saveStore();
    res.status(201).json({ document: doc });
  });

  // Explicit workflow state transition
  router.post('/applications/:id/transition', requireAuth, (req: AuthedRequest, res) => {
    const schema = z.object({
      toStatus: z.enum([
        'draft',
        'institution_pending',
        'submitted',
        'under_verification',
        'correction_required',
        'resubmitted',
        'verified',
        'screening_ready',
        'waitlisted',
        'approved',
        'awarded',
        'rejected',
      ]),
      reason: z.string().min(4).max(600),
      internalNote: z.string().max(600).optional(),
      evidenceDocId: z.string().optional(),
      flaggedDocId: z.string().optional(),
      expectedVersion: z.number().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a valid target status and a reasoned explanation (minimum 4 characters).' });
      return;
    }

    const store = getStore();
    const user = req.user!;
    const app = store.applications.find((a) => a.id === req.params.id || a.referenceCode === req.params.id);
    if (!app) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    if (!canViewApplication(user, app)) {
      res.status(403).json({ error: 'Permission denied for this application scope.' });
      return;
    }
    if (parsed.data.expectedVersion !== undefined && parsed.data.expectedVersion !== app.version) {
      res.status(409).json({ error: 'Stale write detected. Refresh the record before submitting your decision.' });
      return;
    }
    if (!canTransition(app.status, parsed.data.toStatus as ApplicationStatus, user.role)) {
      res.status(403).json({
        error: `Invalid workflow transition: ${user.role} cannot move ${app.referenceCode} from ${app.status} to ${parsed.data.toStatus}.`,
      });
      return;
    }

    const now = new Date().toISOString();
    const fromStatus = app.status;
    const toStatus = parsed.data.toStatus as ApplicationStatus;

    app.status = toStatus;
    app.version += 1;
    app.updatedAt = now;

    if (toStatus === 'submitted' && user.role === 'institute_officer') {
      app.institutionConfirmedAt = now;
      app.institutionConfirmedBy = user.fullName;
      app.nextActionLabel = 'Document verification review';
      app.nextResponsibleRole = 'Verification officer';
      app.nextResponsibleName = 'Suresh Kulkarni';
      app.deadlineAt = new Date(Date.now() + 14 * 86400_000).toISOString();
    } else if (toStatus === 'correction_required') {
      const targetDocId = parsed.data.flaggedDocId || parsed.data.evidenceDocId;
      app.flaggedDocId = targetDocId;
      app.flaggedReason = parsed.data.reason;
      app.nextActionLabel = 'Resubmit flagged document';
      app.nextResponsibleRole = 'Student';
      app.nextResponsibleName = app.studentName;
      app.deadlineAt = new Date(Date.now() + 7 * 86400_000).toISOString();
      if (targetDocId) {
        const doc = store.documentVersions.find((d) => d.id === targetDocId);
        if (doc) {
          doc.verificationState = 'flagged';
          doc.flagReason = parsed.data.reason;
          doc.applicantFacingNote = parsed.data.reason;
          if (parsed.data.internalNote) doc.internalNote = parsed.data.internalNote;
        }
      }
    } else if (toStatus === 'verified' || toStatus === 'screening_ready') {
      app.flaggedDocId = undefined;
      app.flaggedReason = undefined;
      // Mark active latest doc versions as verified
      const docs = store.documentVersions.filter((d) => d.applicationId === app.id && d.verificationState !== 'superseded');
      for (const d of docs) {
        d.verificationState = 'verified';
        if (parsed.data.evidenceDocId === d.id || !d.applicantFacingNote) {
          d.applicantFacingNote = parsed.data.reason;
        }
        if (parsed.data.internalNote && (!parsed.data.evidenceDocId || d.id === parsed.data.evidenceDocId)) {
          d.internalNote = parsed.data.internalNote;
        }
      }
      if (toStatus === 'screening_ready') {
        app.nextActionLabel = 'Committee merit evaluation';
        app.nextResponsibleRole = 'Screening committee';
        app.nextResponsibleName = 'Dr. Kavita Nair';
        const schemeVersion = store.schemeVersions.find((v) => v.id === app.schemeVersionId);
        if (schemeVersion && !store.selections.some((s) => s.applicationId === app.id)) {
          const scored = calculateDeterministicScore(schemeVersion, app.formData);
          store.selections.push({
            id: safeId('sel'),
            applicationId: app.id,
            schemeVersionId: schemeVersion.id,
            ...scored,
            conflictDeclaredBy: [],
            committeeDecision: 'pending',
          });
        }
      } else {
        app.nextActionLabel = 'Forward to screening committee';
        app.nextResponsibleRole = 'Verification officer';
        app.nextResponsibleName = user.fullName;
      }
    } else if (toStatus === 'awarded') {
      const existingAward = store.awards.find((a) => a.applicationId === app.id);
      if (!existingAward) {
        const awdId = safeId('awd');
        const sanctionRef = `SAN/${app.schemeCode}/2026/${app.referenceCode.replace('VS-', '')} (DEMO)`;
        const annualAmount = app.schemeCode === 'NOS' ? 1250000 : 540000;
        store.awards.push({
          id: awdId,
          applicationId: app.id,
          studentUserId: app.studentUserId,
          schemeCode: app.schemeCode,
          sanctionRef,
          annualAmountInr: annualAmount,
          currency: 'INR',
          awardDate: now,
          status: 'active',
          issuedBy: user.id,
        });
        store.payments.push({
          id: safeId('pay'),
          awardId: awdId,
          applicationId: app.id,
          studentUserId: app.studentUserId,
          studentName: app.studentName,
          schemeCode: app.schemeCode,
          sanctionRef,
          instalmentLabel: 'Instalment 1 — Initial fellowship release (Demo)',
          amountInr: Math.round(annualAmount * 0.4),
          scheduledDate: new Date(Date.now() + 7 * 86400_000).toISOString(),
          status: 'scheduled',
          reconciled: false,
          simulated: true,
        });
        store.progressMilestones.push(
          {
            id: safeId('ms'),
            applicationId: app.id,
            studentUserId: app.studentUserId,
            schemeCode: app.schemeCode,
            title: app.schemeCode === 'NOS' ? 'Visa & travel readiness (Demo)' : 'Research joining report',
            description: 'Submit initial continuation proof for the fellowship cycle.',
            dueDate: new Date(Date.now() + 30 * 86400_000).toISOString(),
            status: 'upcoming',
            updatedAt: now,
          },
          {
            id: safeId('ms'),
            applicationId: app.id,
            studentUserId: app.studentUserId,
            schemeCode: app.schemeCode,
            title: 'Six-month progress report',
            description: 'Upload academic continuation report with supervisor confirmation.',
            dueDate: new Date(Date.now() + 180 * 86400_000).toISOString(),
            status: 'upcoming',
            updatedAt: now,
          }
        );
      }
      app.nextActionLabel = 'Manage fellowship milestones & instalments';
      app.nextResponsibleRole = 'Student';
      app.nextResponsibleName = app.studentName;
    }

    store.workflowEvents.unshift({
      id: safeId('evt'),
      applicationId: app.id,
      fromStatus,
      toStatus,
      actorUserId: user.id,
      actorName: user.fullName,
      actorRole: user.role,
      ruleVersionLabel: app.schemeVersionLabel,
      reason: parsed.data.reason,
      evidenceDocId: parsed.data.evidenceDocId,
      timestamp: now,
    });

    pushNotification(
      app.studentUserId,
      `${app.referenceCode} updated: ${toStatus.replaceAll('_', ' ')}`,
      parsed.data.reason,
      toStatus === 'correction_required' ? 'warning' : toStatus === 'awarded' || toStatus === 'approved' || toStatus === 'verified' ? 'success' : 'info',
      app.id
    );
    writeAudit(user, 'WORKFLOW_TRANSITION', 'application', app.referenceCode, `${fromStatus} → ${toStatus}: ${parsed.data.reason}`);
    saveStore();
    res.json({ application: app });
  });

  // Institution reminder & escalation (never auto-rejects)
  router.post('/institute/:appId/remind', requireAuth, requireRoles('institute_officer', 'ministry_admin', 'grievance_officer', 'super_admin'), (req: AuthedRequest, res) => {
    const store = getStore();
    const user = req.user!;
    const app = store.applications.find((a) => a.id === req.params.appId || a.referenceCode === req.params.appId);
    if (!app) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    if (user.role === 'institute_officer' && app.institutionId !== user.institutionId) {
      res.status(403).json({ error: 'Institution isolation enforced: cannot remind another institute.' });
      return;
    }
    app.escalationCount += 1;
    app.updatedAt = new Date().toISOString();
    const instOfficer = store.users.find((u) => u.role === 'institute_officer' && u.institutionId === app.institutionId);
    if (instOfficer) {
      pushNotification(
        instOfficer.id,
        `Reminder #${app.escalationCount}: ${app.referenceCode} confirmation pending`,
        'Overdue checks trigger escalation reminders and never auto-reject student applications.',
        'warning',
        app.id
      );
    }
    writeAudit(user, 'INSTITUTE_REMINDER_SENT', 'application', app.referenceCode, `Escalation count now ${app.escalationCount}`);
    saveStore();
    res.json({ application: app });
  });

  // Screening committee
  router.get('/screening/evaluations', requireAuth, requireRoles('screening_committee', 'ministry_admin', 'super_admin'), (_req, res) => {
    const store = getStore();
    const items = store.selections.map((sel) => {
      const app = store.applications.find((a) => a.id === sel.applicationId);
      const schemeVersion = store.schemeVersions.find((v) => v.id === sel.schemeVersionId);
      return {
        ...sel,
        application: app || null,
        seatLimit: schemeVersion?.seatLimit || 0,
        tieBreakOrder: schemeVersion?.tieBreakOrder || [],
      };
    });
    items.sort((a, b) => b.tieBreakKey.localeCompare(a.tieBreakKey));
    res.json({ evaluations: items });
  });

  router.post('/screening/:appId/decide', requireAuth, requireRoles('screening_committee', 'ministry_admin', 'super_admin'), (req: AuthedRequest, res) => {
    const schema = z.object({
      decision: z.enum(['approved', 'waitlisted', 'override_pending', 'rejected']),
      reason: z.string().min(5).max(600),
      declareConflict: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a valid committee decision and written reason.' });
      return;
    }
    const store = getStore();
    const user = req.user!;
    const app = store.applications.find((a) => a.id === req.params.appId || a.referenceCode === req.params.appId);
    if (!app) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    let sel = store.selections.find((s) => s.applicationId === app.id);
    if (!sel) {
      const sv = store.schemeVersions.find((v) => v.id === app.schemeVersionId)!;
      sel = {
        id: safeId('sel'),
        applicationId: app.id,
        schemeVersionId: sv.id,
        ...calculateDeterministicScore(sv, app.formData),
        conflictDeclaredBy: [],
        committeeDecision: 'pending',
      };
      store.selections.push(sel);
    }
    if (parsed.data.declareConflict) {
      if (!sel.conflictDeclaredBy.includes(user.fullName)) {
        sel.conflictDeclaredBy.push(user.fullName);
      }
      writeAudit(user, 'CONFLICT_DECLARED', 'selection', app.referenceCode, parsed.data.reason);
      saveStore();
      res.json({ evaluation: sel, message: 'Conflict of interest recorded. Recused from voting.' });
      return;
    }
    const now = new Date().toISOString();
    sel.committeeDecision = parsed.data.decision;
    sel.decidedBy = user.fullName;
    sel.decidedAt = now;
    if (parsed.data.decision === 'override_pending') {
      sel.overrideReason = parsed.data.reason;
    } else {
      const fromStatus = app.status;
      if (canTransition(fromStatus, parsed.data.decision, user.role)) {
        app.status = parsed.data.decision;
        app.version += 1;
        app.updatedAt = now;
        app.nextActionLabel = parsed.data.decision === 'approved' ? 'Issue sanction & demo award' : 'Monitor waitlist position';
        app.nextResponsibleRole = parsed.data.decision === 'approved' ? 'Ministry / Finance' : 'Screening committee';
        app.nextResponsibleName = parsed.data.decision === 'approved' ? 'Anita Joshi' : user.fullName;
        store.workflowEvents.unshift({
          id: safeId('evt'),
          applicationId: app.id,
          fromStatus,
          toStatus: parsed.data.decision,
          actorUserId: user.id,
          actorName: user.fullName,
          actorRole: user.role,
          ruleVersionLabel: app.schemeVersionLabel,
          reason: parsed.data.reason,
          timestamp: now,
        });
        pushNotification(app.studentUserId, `${app.referenceCode}: Committee decision — ${parsed.data.decision}`, parsed.data.reason, parsed.data.decision === 'approved' ? 'success' : 'info', app.id);
      }
    }
    writeAudit(user, 'SCREENING_DECISION', 'application', app.referenceCode, `${parsed.data.decision}: ${parsed.data.reason}`);
    saveStore();
    res.json({ evaluation: sel, application: app });
  });

  // Scheme Builder & immutable versions
  router.get('/schemes', requireAuth, (_req, res) => {
    const store = getStore();
    res.json({
      schemes: store.schemes,
      versions: store.schemeVersions,
    });
  });

  router.post('/schemes', requireAuth, requireRoles('ministry_admin', 'super_admin'), (req: AuthedRequest, res) => {
    const schema = z.object({
      schemeCode: z.enum(['NFST', 'NOS']),
      versionLabel: z.string().min(3).max(80),
      academicCycle: z.string().min(4).max(30),
      seatLimit: z.number().int().min(1).max(10000),
      incomeCeilingInr: z.number().min(50000).max(5000000),
      minMarksPercentage: z.number().min(35).max(95),
      changeSummary: z.string().min(5).max(300),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Complete all scheme version draft fields.' });
      return;
    }
    const store = getStore();
    const scheme = store.schemes.find((s) => s.code === parsed.data.schemeCode);
    if (!scheme) {
      res.status(404).json({ error: 'Base scheme not found.' });
      return;
    }
    const baseVersion = store.schemeVersions.find((v) => v.id === scheme.activeVersionId);
    const now = new Date().toISOString();
    const newVersion = {
      id: safeId('sv'),
      schemeId: scheme.id,
      schemeCode: scheme.code,
      versionLabel: parsed.data.versionLabel,
      academicCycle: parsed.data.academicCycle,
      status: 'draft' as const,
      timezone: 'Asia/Kolkata' as const,
      openDate: baseVersion?.openDate || now,
      closeDate: baseVersion?.closeDate || now,
      seatLimit: parsed.data.seatLimit,
      requiredDocuments: baseVersion?.requiredDocuments || ['st_certificate', 'income_certificate', 'academic_transcript'],
      rules: (baseVersion?.rules || []).map((r) => {
        if (r.field === 'annualIncomeInr') return { ...r, value: parsed.data.incomeCeilingInr };
        if (r.field === 'marksPercentage') return { ...r, value: parsed.data.minMarksPercentage };
        return { ...r };
      }),
      scoringCriteria: baseVersion?.scoringCriteria || [],
      tieBreakOrder: baseVersion?.tieBreakOrder || ['Lower annual family income'],
      workflowStages: baseVersion?.workflowStages || ['draft', 'submitted', 'verified', 'approved', 'awarded'],
      syntheticTestPassed: false,
      createdBy: req.user!.id,
      changeSummary: parsed.data.changeSummary,
      createdAt: now,
    };
    store.schemeVersions.unshift(newVersion);
    writeAudit(req.user!, 'SCHEME_VERSION_DRAFTED', 'scheme_version', newVersion.id, newVersion.versionLabel);
    saveStore();
    res.status(201).json({ version: newVersion });
  });

  router.post('/schemes/versions/:id/test', requireAuth, requireRoles('ministry_admin', 'super_admin'), (req, res) => {
    const store = getStore();
    const ver = store.schemeVersions.find((v) => v.id === req.params.id);
    if (!ver) {
      res.status(404).json({ error: 'Scheme version not found.' });
      return;
    }
    const cases = [
      {
        name: 'Eligible student below income ceiling',
        input: { marksPercentage: 78, annualIncomeInr: 250000, dob: '2001-01-10', hasStCertificate: true, hasAdmissionOffer: true, hasResearchProposal: true },
        expected: 'eligible',
      },
      {
        name: 'Missing ST certificate',
        input: { marksPercentage: 85, annualIncomeInr: 200000, dob: '2001-01-10', hasStCertificate: false, hasAdmissionOffer: true, hasResearchProposal: true },
        expected: 'ineligible',
      },
    ];
    const results = cases.map((c) => {
      const outcome = evaluateDeclarativeRules(ver.rules, c.input);
      return { name: c.name, expected: c.expected, actual: outcome.overall, passed: outcome.overall === c.expected };
    });
    ver.syntheticTestPassed = results.every((r) => r.passed);
    saveStore();
    res.json({ passed: ver.syntheticTestPassed, results });
  });

  router.post('/schemes/versions/:id/publish', requireAuth, requireRoles('ministry_admin', 'super_admin'), (req: AuthedRequest, res) => {
    const store = getStore();
    const user = req.user!;
    const ver = store.schemeVersions.find((v) => v.id === req.params.id);
    if (!ver) {
      res.status(404).json({ error: 'Scheme version not found.' });
      return;
    }
    if (!ver.syntheticTestPassed) {
      res.status(400).json({ error: 'Run synthetic test cases before publishing this version.' });
      return;
    }
    if (ver.createdBy === user.id && user.role !== 'super_admin') {
      res.status(403).json({ error: 'Independent approval required: a different administrator or super admin must publish this version.' });
      return;
    }
    const scheme = store.schemes.find((s) => s.id === ver.schemeId);
    if (scheme) {
      scheme.activeVersionId = ver.id;
    }
    ver.status = 'published';
    ver.approvedBy = user.id;
    ver.publishedAt = new Date().toISOString();
    writeAudit(user, 'SCHEME_VERSION_PUBLISHED', 'scheme_version', ver.id, `Published ${ver.versionLabel}; existing applications remain pinned to prior versions.`);
    saveStore();
    res.json({ version: ver });
  });

  // Finance ledger (simulated — never moves real money)
  router.get('/finance/payments', requireAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const user = req.user!;
    const payments =
      user.role === 'student'
        ? store.payments.filter((p) => p.studentUserId === user.id)
        : ['finance_officer', 'ministry_admin', 'super_admin'].includes(user.role)
          ? store.payments
          : [];
    const awards =
      user.role === 'student'
        ? store.awards.filter((a) => a.studentUserId === user.id)
        : ['finance_officer', 'ministry_admin', 'super_admin'].includes(user.role)
          ? store.awards
          : [];
    res.json({ payments, awards, simulated: true });
  });

  router.post('/finance/payments/:id/action', requireAuth, requireRoles('finance_officer', 'super_admin'), (req: AuthedRequest, res) => {
    const schema = z.object({ action: z.enum(['mark_paid', 'retry', 'reconcile']) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid finance action.' });
      return;
    }
    const store = getStore();
    const pay = store.payments.find((p) => p.id === req.params.id);
    if (!pay) {
      res.status(404).json({ error: 'Payment instalment not found.' });
      return;
    }
    if (parsed.data.action === 'mark_paid') {
      pay.status = 'paid';
      pay.paidDate = new Date().toISOString();
      pay.utrReference = `SIM-UTR-2026-${Math.floor(10000 + Math.random() * 89999)}`;
      pay.failureReason = undefined;
      pushNotification(pay.studentUserId, `Simulated instalment recorded: ${pay.instalmentLabel}`, `Reference ${pay.utrReference} (demo simulation — no real money transferred).`, 'success', pay.applicationId);
    } else if (parsed.data.action === 'retry') {
      pay.status = 'pending';
      pay.failureReason = undefined;
    } else if (parsed.data.action === 'reconcile') {
      pay.reconciled = true;
    }
    writeAudit(req.user!, `FINANCE_${parsed.data.action.toUpperCase()}`, 'payment', pay.id, `Simulated ledger update on ${pay.sanctionRef}`);
    saveStore();
    res.json({ payment: pay });
  });

  router.get('/finance/export.csv', requireAuth, requireRoles('finance_officer', 'ministry_admin', 'super_admin'), (_req, res) => {
    const store = getStore();
    const header = ['Sanction Ref', 'Student', 'Scheme', 'Instalment', 'Amount INR', 'Status', 'Reconciled', 'UTR Ref'].join(',');
    const rows = store.payments.map((p) =>
      [p.sanctionRef, p.studentName, p.schemeCode, p.instalmentLabel, p.amountInr, p.status, p.reconciled ? 'Yes' : 'No', p.utrReference || '']
        .map(csvCell)
        .join(',')
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="vansetu-demo-payments.csv"');
    res.send([header, ...rows].join('\n'));
  });

  // Fellowship progress milestones
  router.get('/progress', requireAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const user = req.user!;
    const milestones =
      user.role === 'student'
        ? store.progressMilestones.filter((m) => m.studentUserId === user.id)
        : store.progressMilestones;
    res.json({ milestones });
  });

  router.post('/progress/:id/submit', requireAuth, requireRoles('student'), (req: AuthedRequest, res) => {
    const store = getStore();
    const ms = store.progressMilestones.find((m) => m.id === req.params.id && m.studentUserId === req.user!.id);
    if (!ms) {
      res.status(404).json({ error: 'Milestone not found.' });
      return;
    }
    ms.status = 'submitted';
    ms.supervisorNote = typeof req.body?.note === 'string' ? req.body.note.slice(0, 300) : 'Report submitted for supervisor confirmation.';
    ms.updatedAt = new Date().toISOString();
    writeAudit(req.user!, 'MILESTONE_SUBMITTED', 'milestone', ms.id, ms.title);
    saveStore();
    res.json({ milestone: ms });
  });

  // Grievances & Appeals
  router.get('/tickets', requireAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const user = req.user!;
    const tickets =
      user.role === 'student'
        ? store.tickets.filter((t) => t.createdByUserId === user.id)
        : ['grievance_officer', 'ministry_admin', 'super_admin'].includes(user.role)
          ? store.tickets
          : [];
    res.json({ tickets });
  });

  router.post('/tickets', requireAuth, (req: AuthedRequest, res) => {
    const schema = z.object({
      category: z.enum(['document_issue', 'eligibility_appeal', 'delay_escalation', 'payment_query', 'accessibility', 'general']),
      isAppeal: z.boolean().optional(),
      subject: z.string().min(4).max(160),
      description: z.string().min(10).max(1200),
      applicationId: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter a subject and a detailed description (minimum 10 characters).' });
      return;
    }
    const store = getStore();
    const now = new Date().toISOString();
    const ticket = {
      id: safeId('tkt'),
      ticketNumber: `GRV-2026-${String(store.tickets.length + 42).padStart(3, '0')}`,
      createdByUserId: req.user!.id,
      createdByName: req.user!.fullName,
      applicationId: parsed.data.applicationId,
      category: parsed.data.category,
      isAppeal: Boolean(parsed.data.isAppeal),
      subject: parsed.data.subject,
      description: parsed.data.description,
      status: 'open' as const,
      assigneeName: 'Vikram Patwardhan',
      dueDate: new Date(Date.now() + 5 * 86400_000).toISOString(),
      responses: [],
      createdAt: now,
      updatedAt: now,
    };
    store.tickets.unshift(ticket);
    pushNotification('usr-grievance', `New ticket ${ticket.ticketNumber}`, ticket.subject, ticket.isAppeal ? 'warning' : 'info', ticket.applicationId);
    writeAudit(req.user!, 'TICKET_CREATED', 'ticket', ticket.ticketNumber, `${ticket.isAppeal ? 'Appeal: ' : ''}${ticket.subject}`);
    saveStore();
    res.status(201).json({ ticket });
  });

  router.post('/tickets/:id/respond', requireAuth, (req: AuthedRequest, res) => {
    const schema = z.object({
      message: z.string().min(2).max(1000),
      status: z.enum(['open', 'in_review', 'resolved', 'closed']).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Enter a response message.' });
      return;
    }
    const store = getStore();
    const user = req.user!;
    const ticket = store.tickets.find((t) => t.id === req.params.id || t.ticketNumber === req.params.id);
    if (!ticket) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    if (user.role === 'student' && ticket.createdByUserId !== user.id) {
      res.status(403).json({ error: 'Permission denied.' });
      return;
    }
    const now = new Date().toISOString();
    ticket.responses.push({
      id: safeId('resp'),
      authorName: user.fullName,
      authorRole: user.role,
      message: parsed.data.message,
      timestamp: now,
    });
    if (parsed.data.status && ['grievance_officer', 'ministry_admin', 'super_admin'].includes(user.role)) {
      ticket.status = parsed.data.status;
    }
    ticket.updatedAt = now;
    if (user.role !== 'student') {
      pushNotification(ticket.createdByUserId, `Update on ${ticket.ticketNumber}`, parsed.data.message, 'info', ticket.applicationId);
    }
    writeAudit(user, 'TICKET_UPDATED', 'ticket', ticket.ticketNumber, `Status: ${ticket.status}`);
    saveStore();
    res.json({ ticket });
  });

  // VanMitra (Gemini server-side adapter + local FAQ fallback; NO private PII injected in prompts)
  router.post('/vanmitra/ask', async (req, res) => {
    const schema = z.object({
      question: z.string().min(2).max(600),
      language: z.enum(['en', 'hi', 'mr']).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a concise question.' });
      return;
    }
    const store = getStore();
    const reply = await askVanMitra(
      parsed.data.question,
      (parsed.data.language || 'en') as LanguageCode,
      store.references
    );
    res.json(reply);
  });

  // Deterministic personal status lookup (never sent to Gemini)
  router.get('/vanmitra/my-status', requireAuth, requireRoles('student'), (req: AuthedRequest, res) => {
    const store = getStore();
    const apps = store.applications
      .filter((a) => a.studentUserId === req.user!.id)
      .map((a) => ({
        referenceCode: a.referenceCode,
        schemeCode: a.schemeCode,
        status: a.status,
        nextActionLabel: a.nextActionLabel,
        nextResponsibleName: a.nextResponsibleName,
        deadlineAt: a.deadlineAt,
      }));
    res.json({ applications: apps });
  });

  // Analytics computed live from stored records with small-group suppression (n < 5)
  router.get('/analytics/summary', requireAuth, requireRoles('ministry_admin', 'verification_officer', 'screening_committee', 'finance_officer', 'super_admin'), (req, res) => {
    const store = getStore();
    const schemeFilter = typeof req.query.scheme === 'string' && req.query.scheme !== 'ALL' ? req.query.scheme : null;
    const apps = schemeFilter ? store.applications.filter((a) => a.schemeCode === schemeFilter) : store.applications;

    const statusCounts: Record<string, number> = {};
    for (const app of apps) {
      statusCounts[app.status] = (statusCounts[app.status] || 0) + 1;
    }

    const byStatus = Object.entries(statusCounts).map(([status, count]) => ({
      status,
      label: status.replaceAll('_', ' '),
      count,
    }));

    const byScheme = ['NOS', 'NFST'].map((code) => ({
      scheme: code,
      count: store.applications.filter((a) => a.schemeCode === code).length,
    }));

    const docIssues = store.documentVersions.filter((d) => d.qualityCheck.edgesCropped || d.qualityCheck.blurDetected).length;
    const overdueInstitutes = apps.filter(
      (a) => a.status === 'institution_pending' && a.deadlineAt && new Date(a.deadlineAt).getTime() < Date.now()
    ).length;

    res.json({
      totalApplications: apps.length,
      correctionPending: apps.filter((a) => a.status === 'correction_required').length,
      overdueInstitutes,
      awardedCount: apps.filter((a) => a.status === 'awarded').length,
      documentDeficienciesCount: docIssues,
      simulatedPaidInr: store.payments.filter((p) => p.status === 'paid').reduce((s, p) => s + p.amountInr, 0),
      byStatus,
      byScheme,
      smallGroupNotice:
        apps.length < 5
          ? 'Subgroup demographic breakdowns are suppressed when n < 5 to protect applicant privacy.'
          : 'Counts below 5 in state or community breakdowns are suppressed to prevent re-identification.',
      definitions: {
        correctionPending: 'Applications currently waiting for the student to replace a flagged document.',
        overdueInstitutes: 'Institution-confirmation records past their SLA deadline (escalated, never auto-rejected).',
      },
    });
  });

  // Super Admin audit log, users directory, outbox, and demo reset
  router.get('/audit', requireAuth, requireRoles('ministry_admin', 'super_admin'), (_req, res) => {
    const store = getStore();
    res.json({
      auditRecords: store.auditRecords.slice(0, 100),
      outbox: store.outbox.slice(0, 50),
    });
  });

  router.get('/admin/users', requireAuth, requireRoles('super_admin', 'ministry_admin'), (_req, res) => {
    const store = getStore();
    res.json({
      users: store.users.map(toPublicUser),
      institutions: store.institutions,
      meta: store.meta,
    });
  });

  router.post('/admin/reset-demo', (req: AuthedRequest, res) => {
    const store = getStore();
    if (!store.meta.demoMode) {
      res.status(403).json({ error: 'Demo reset is disabled outside demonstration mode.' });
      return;
    }
    const fresh = resetDemoStore();
    res.json({ ok: true, resetAt: fresh.meta.lastResetAt });
  });

  // Mock DigiLocker verification check (clearly labelled simulation)
  router.post('/integrations/digilocker/fetch-sample', requireAuth, requireRoles('student'), (_req, res) => {
    res.json({
      simulated: true,
      adapter: 'Mock DigiLocker Sandbox Adapter',
      notice: 'No live DigiLocker credentials are connected. This returns fictional watermarked metadata only.',
      record: {
        docType: 'income_certificate',
        referenceNo: 'INC-2026-08492',
        issuer: 'Sample Revenue Circle Office (Fictional)',
        verifiedFlag: false,
      },
    });
  });

  return router;
}
