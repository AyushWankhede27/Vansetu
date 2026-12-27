export const openApiSpec = {
  openapi: '3.1.0',
  info: {
    title: 'VanSetu Demo API',
    version: '1.0.0',
    description:
      'Independent Indian GovTech demonstration API for NFST and NOS scholarship workflows, RBAC, document versioning, deterministic rules, and VanMitra retrieval.',
  },
  servers: [{ url: '/api' }],
  paths: {
    '/public/overview': { get: { summary: 'Public schemes, deadlines, announcements, and non-PII demo summary counts' } },
    '/public/eligibility/check': { post: { summary: 'Evaluate declarative rules for NFST or NOS without storing personal data' } },
    '/auth/login': { post: { summary: 'Authenticate with email/password (scrypt) and optional MFA code for official roles' } },
    '/auth/register': { post: { summary: 'Register a new student account' } },
    '/auth/logout': { post: { summary: 'Clear HTTP-only session cookie' } },
    '/auth/me': { get: { summary: 'Return authenticated user profile and consent preferences' } },
    '/applications': {
      get: { summary: 'List role-scoped applications (owner for students, institution for institute officers)' },
      post: { summary: 'Create a new draft application pinned to the active published scheme version' },
    },
    '/applications/{id}': {
      get: { summary: 'Get application detail, documents, rule checks, timeline, and award state (ownership enforced)' },
      patch: { summary: 'Update draft application with optimistic concurrency (expectedVersion)' },
    },
    '/applications/{id}/submit': { post: { summary: 'Validate readiness and submit draft (prevents duplicate submissions)' } },
    '/applications/{id}/documents/{docId}/resubmit': {
      post: { summary: 'Upload replacement document version, preserve old version, record OCR confirmation, resubmit' },
    },
    '/applications/{id}/transition': {
      post: { summary: 'Execute explicit role-authorized state transition with reason and evidence' },
    },
    '/documents/{docId}/file': {
      get: { summary: 'Serve private watermarked document with expiring signed token and ownership check' },
    },
    '/ocr/preview': { post: { summary: 'Run simulated local OCR quality check and side-by-side extraction preview' } },
    '/institute/queue': { get: { summary: 'Institution-isolated queue of pending enrolment confirmations' } },
    '/institute/{appId}/remind': { post: { summary: 'Send overdue reminder and increment escalation count' } },
    '/screening/evaluations': { get: { summary: 'List deterministic merit evaluations and tie-break keys' } },
    '/screening/{appId}/decide': { post: { summary: 'Approve, waitlist, or request two-person override with reason' } },
    '/schemes': { get: { summary: 'List schemes and immutable versions' }, post: { summary: 'Create draft scheme version' } },
    '/schemes/versions/{id}/test': { post: { summary: 'Run synthetic test suite against declarative rules' } },
    '/schemes/versions/{id}/publish': { post: { summary: 'Publish tested version (requires independent approver)' } },
    '/finance/payments': { get: { summary: 'List simulated instalment ledger' } },
    '/finance/payments/{id}/action': { post: { summary: 'Mark simulated paid/retry/reconcile (never transfers real money)' } },
    '/tickets': { get: { summary: 'List role-scoped grievances and appeals' }, post: { summary: 'Raise grievance or appeal ticket' } },
    '/tickets/{id}/respond': { post: { summary: 'Add response or resolve grievance ticket' } },
    '/vanmitra/ask': { post: { summary: 'Ask VanMitra grounded in versioned demo circulars (Gemini or local FAQ fallback)' } },
    '/vanmitra/my-status': { get: { summary: 'Deterministic authorized personal status lookup (never passed inside AI prompt)' } },
    '/analytics/summary': { get: { summary: 'Calculated operational metrics with small-group suppression (n < 5)' } },
    '/audit': { get: { summary: 'Protected immutable audit trail (admin/super_admin)' } },
    '/admin/reset-demo': { post: { summary: 'Reset local fictional demo database to baseline seed state' } },
  },
};
