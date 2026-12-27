import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseState, PublicUser, UserRecord } from '../src/shared/types';
import { buildSeedState } from './seed';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'vansetu-store.json');

let memoryState: DatabaseState | null = null;

function ensureDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function persistState(state: DatabaseState): void {
  ensureDir();
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function getStore(): DatabaseState {
  if (memoryState) return memoryState;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      memoryState = JSON.parse(raw) as DatabaseState;
      return memoryState;
    }
  } catch (err) {
    console.warn('[VanSetu store] Could not load persisted store, reseeding demo data:', err instanceof Error ? err.message : err);
  }
  memoryState = buildSeedState();
  persistState(memoryState);
  return memoryState;
}

export function saveStore(): void {
  if (!memoryState) return;
  persistState(memoryState);
}

export function resetDemoStore(): DatabaseState {
  memoryState = buildSeedState();
  persistState(memoryState);
  return memoryState;
}

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    institutionId: user.institutionId,
    mfaEnabled: user.mfaEnabled,
    preferredLanguage: user.preferredLanguage,
    active: user.active,
  };
}
