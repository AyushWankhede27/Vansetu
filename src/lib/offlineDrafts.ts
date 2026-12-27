import type { ApplicationFormData } from '../shared/types';

const PREFIX = 'vansetu_offline_draft_';
const OPT_IN_KEY = 'vansetu_offline_opt_in';

export interface OfflineDraftRecord {
  applicationId: string;
  baseVersion: number;
  savedAt: string;
  formData: Partial<ApplicationFormData>;
}

export function isOfflineDraftsEnabled(): boolean {
  try {
    return localStorage.getItem(OPT_IN_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setOfflineDraftsEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(OPT_IN_KEY, enabled ? 'true' : 'false');
    if (!enabled) {
      clearAllOfflineDrafts();
    }
  } catch {
    // ignore storage errors
  }
}

export function saveOfflineDraft(applicationId: string, baseVersion: number, formData: Partial<ApplicationFormData>): void {
  if (!isOfflineDraftsEnabled()) return;
  try {
    const record: OfflineDraftRecord = {
      applicationId,
      baseVersion,
      savedAt: new Date().toISOString(),
      formData,
    };
    localStorage.setItem(`${PREFIX}${applicationId}`, JSON.stringify(record));
  } catch {
    // ignore quota errors
  }
}

export function loadOfflineDraft(applicationId: string): OfflineDraftRecord | null {
  try {
    const raw = localStorage.getItem(`${PREFIX}${applicationId}`);
    if (!raw) return null;
    return JSON.parse(raw) as OfflineDraftRecord;
  } catch {
    return null;
  }
}

export function removeOfflineDraft(applicationId: string): void {
  try {
    localStorage.removeItem(`${PREFIX}${applicationId}`);
  } catch {
    // ignore
  }
}

export function clearAllOfflineDrafts(): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(PREFIX)) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore
  }
}
