/**
 * Optional MongoDB / Mongoose Architecture Reference
 *
 * Inside the hosted preview container, VanSetu runs against its persistent
 * file-backed transactional repository (`data/vansetu-store.json`) so every
 * workflow works immediately without an external database daemon.
 *
 * When deploying with Docker Compose (`docker-compose.yml`), set `MONGODB_URI`
 * and install `mongoose` to map each of the 17 VanSetu collections directly:
 *
 * - users              (unique index: email; scrypt passwordHash)
 * - institutions       (unique index: code)
 * - profiles           (unique index: userId)
 * - consents           (unique index: userId)
 * - schemes            (unique index: code)
 * - schemeVersions     (index: schemeId, status)
 * - applications       (unique index: referenceCode; indexes: studentUserId, institutionId, status)
 * - documentVersions   (index: applicationId, docType, versionNumber)
 * - workflowEvents     (index: applicationId, timestamp)
 * - selections         (unique index: applicationId)
 * - awards             (unique index: sanctionRef)
 * - progressMilestones (index: applicationId, studentUserId)
 * - payments           (index: awardId, status)
 * - tickets            (unique index: ticketNumber; index: createdByUserId, status)
 * - notifications      (index: userId, read, createdAt)
 * - references         (index: schemeCode, version)
 * - auditRecords       (append-only; index: timestamp, targetId)
 */

export const MONGO_COLLECTIONS = [
  'users',
  'institutions',
  'profiles',
  'consents',
  'schemes',
  'schemeVersions',
  'applications',
  'documentVersions',
  'workflowEvents',
  'selections',
  'awards',
  'progressMilestones',
  'payments',
  'tickets',
  'notifications',
  'references',
  'auditRecords',
  'outbox',
] as const;
