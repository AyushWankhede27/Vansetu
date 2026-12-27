import assert from 'node:assert/strict';
import http from 'node:http';
import { describe, it, before, after } from 'node:test';
import express from 'express';
import cookieParser from 'cookie-parser';
import { createApiRouter } from '../routes';
import { resetDemoStore } from '../store';

let server: http.Server;
let baseUrl = '';

async function req(
  path: string,
  options: { method?: string; body?: unknown; token?: string } = {}
): Promise<{ status: number; data: Record<string, unknown>; text: string }> {
  const headers: Record<string, string> = { 'X-Requested-With': 'VanSetu-Client' };
  if (options.body) headers['Content-Type'] = 'application/json';
  if (options.token) headers['Authorization'] = `Bearer ${options.token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(text) as Record<string, unknown>;
  } catch {
    data = {};
  }
  return { status: res.status, data, text };
}

async function login(email: string, mfaCode?: string): Promise<string> {
  const res = await req('/api/auth/login', {
    method: 'POST',
    body: { email, password: 'VanSetu#2026', mfaCode },
  });
  assert.equal(res.status, 200);
  assert.ok(typeof res.data.token === 'string');
  return res.data.token as string;
}

describe('VanSetu API integration & isolation suite', () => {
  before(async () => {
    resetDemoStore();
    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use('/api', createApiRouter());
    server = app.listen(0);
    const addr = server.address() as { port: number };
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(() => {
    server?.close();
  });

  it('blocks unauthorized access to another student application and file', async () => {
    const priyaToken = await login('priya.student@vansetu.demo');
    const crossApp = await req('/api/applications/app-vs-1029', { token: priyaToken });
    assert.equal(crossApp.status, 403);

    const crossFile = await req('/api/documents/doc-1029-st-v1/file', { token: priyaToken });
    assert.equal(crossFile.status, 403);
  });

  it('enforces institution isolation between IITB and JNU officers', async () => {
    const iitbToken = await login('institute.iitb@vansetu.demo', '246810');
    const listRes = await req('/api/applications', { token: iitbToken });
    assert.equal(listRes.status, 200);
    const apps = listRes.data.applications as { institutionId: string }[];
    assert.ok(apps.length > 0);
    assert.ok(apps.every((a) => a.institutionId === 'inst-iitb'));

    const jnuRecord = await req('/api/applications/app-vs-1033', { token: iitbToken });
    assert.equal(jnuRecord.status, 403);
  });

  it('blocks incomplete draft submission and stale writes (409)', async () => {
    const priyaToken = await login('priya.student@vansetu.demo');
    const draft = await req('/api/applications', {
      method: 'POST',
      token: priyaToken,
      body: { schemeCode: 'NOS', formData: { stCertificateNo: '', declarationAccepted: false } },
    });
    assert.equal(draft.status, 201);
    const id = (draft.data.application as { id: string }).id;

    const incompleteSubmit = await req(`/api/applications/${id}/submit`, {
      method: 'POST',
      token: priyaToken,
    });
    assert.equal(incompleteSubmit.status, 400);

    const stalePatch = await req(`/api/applications/${id}`, {
      method: 'PATCH',
      token: priyaToken,
      body: { expectedVersion: 99, formData: { marksPercentage: 90 } },
    });
    assert.equal(stalePatch.status, 409);
  });

  it('preserves v1 document when Priya resubmits corrected v2 and allows verifier comparison', async () => {
    const priyaToken = await login('priya.student@vansetu.demo');
    const resub = await req('/api/applications/app-vs-1024/documents/doc-1024-inc-v1/resubmit', {
      method: 'POST',
      token: priyaToken,
      body: {
        fileName: 'priya_income_cert_v2_corrected_sample.svg',
        mimeType: 'image/svg+xml',
        sizeBytes: 48200,
        useBundledCorrectedSample: true,
        ocrConfirmedByStudent: true,
        confirmedCertificateNo: 'INC-2026-08492',
        ocrFields: [
          {
            key: 'incomeCertificateNo',
            label: 'Certificate Number',
            extractedValue: 'INC-2026-08492',
            declaredValue: 'INC-2026-08492',
            confidence: 0.96,
            mismatch: false,
          },
        ],
      },
    });
    assert.equal(resub.status, 201);

    const verifierToken = await login('verify.officer@vansetu.demo', '246810');
    const detail = await req('/api/applications/app-vs-1024', { token: verifierToken });
    const docs = detail.data.documents as { docType: string; versionNumber: number; verificationState: string }[];
    const incDocs = docs.filter((d) => d.docType === 'income_certificate');
    assert.equal(incDocs.length, 2);
    assert.ok(incDocs.some((d) => d.versionNumber === 1 && d.verificationState === 'superseded'));
    assert.ok(incDocs.some((d) => d.versionNumber === 2 && d.verificationState === 'pending'));
  });

  it('prevents duplicate submission of already-submitted applications', async () => {
    const rohanToken = await login('rohan.student@vansetu.demo');
    const dup = await req('/api/applications/app-vs-1029/submit', {
      method: 'POST',
      token: rohanToken,
    });
    assert.equal(dup.status, 409);
  });
});
