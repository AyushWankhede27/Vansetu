# VanSetu — Bridging Aspirations with Opportunities

An independent Indian GovTech demonstration illustrating transparent NFST and NOS scholarship workflows for Scheduled Tribe students, institutions, verification officers, screening committees, finance teams, grievance officers, and ministry administrators.

> **Disclaimer:** VanSetu is an independent demonstration. It is not affiliated with or endorsed by the Government of India or any ministry. All people, certificates, sanctions, and payments are fictional and watermarked **SAMPLE ONLY · NOT VALID**. Always verify live rules on official portals (`tribal.nic.in`, `dbttribal.gov.in`, `fellowship.tribal.gov.in`, `overseas.tribal.gov.in`).

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Useful Commands

- `npm run dev` — Start Express API + Vite middleware server on port 3000
- `npm run build` — Build production client bundle to `dist/`
- `npm run start` — Serve production Express app + built frontend
- `npm run lint` — TypeScript typecheck (`tsc --noEmit`)
- `npm run seed` — Reset local demo store to baseline seed state
- `npm test` — Run API integration & isolation tests (`node:test`)
- `docker compose up --build` — Run VanSetu alongside MongoDB 7 and Redis 7

## Architecture

```
Browser (React 19 + Vite + Tailwind v4 + TanStack Query + Recharts)
   │  HTTP-only Cookie / in-memory Bearer + CSRF Header (X-Requested-With)
   ▼
Express REST API (server.ts / server/routes.ts)
   ├── Auth & RBAC (scrypt password hashes, simulated MFA for officials)
   ├── Workflow Engine (src/shared/rules.ts — explicit transition table)
   ├── Declarative Rules Engine (NFST / NOS version pinning, deterministic scoring)
   ├── Private Document Streamer (server/documents.ts — expiring signed tokens)
   ├── OCR Preview Adapter (simulated Tesseract-compatible schema)
   ├── VanMitra Adapter (server/gemini.ts — @google/genai + local FAQ fallback)
   └── Transactional Store (data/vansetu-store.json; optional MongoDB/Redis via Docker)
```

## Fictional Demo Accounts

Shared local demo password: **`VanSetu#2026`** (official roles use simulated MFA code **`246810`**)

| Role | Name | Email |
| --- | --- | --- |
| Student | Priya Kumari (`VS-1024` NOS flagged, `VS-1031` NFST draft) | `priya.student@vansetu.demo` |
| Student (isolation check) | Rohan Munda (`VS-1029` NFST) | `rohan.student@vansetu.demo` |
| Institute Officer (IITB) | Dr. Meera Deshmukh | `institute.iitb@vansetu.demo` |
| Institute Officer (JNU) | Prof. Arvind Rao | `institute.jnu@vansetu.demo` |
| Verification Officer | Suresh Kulkarni | `verify.officer@vansetu.demo` |
| Screening Committee | Dr. Kavita Nair | `committee.chair@vansetu.demo` |
| Ministry Administrator | Rajeshwar Verma | `ministry.admin@vansetu.demo` |
| Finance Officer | Anita Joshi | `finance.officer@vansetu.demo` |
| Grievance Officer | Vikram Patwardhan | `grievance.officer@vansetu.demo` |
| Super Administrator | Deepa Menon | `super.admin@vansetu.demo` |

## 5-Minute Judge Walkthrough

1. **Public Portal**: Inspect hero (`hero_student_bridge`), live demo progress cards, searchable NFST & NOS cards, 5-step journey, language switcher (`English / हिन्दी / मराठी`), and Display controls (light/dark, text size, reduced motion, low-data mode).
2. **Eligibility Checker**: Click **Check my eligibility**, test unmet vs met rules, and note the clause source and corrective step.
3. **Priya Kumari Correction Journey**: Sign in as `priya.student@vansetu.demo`. Notice the warm amber banner for **VS-1024 (NOS)** naming the cropped income certificate, deadline, and reviewer. Click **Resolve now**, inspect cropped v1, click **Load corrected sample (v2)**, confirm the OCR comparison table, and resubmit ONLY that document.
4. **Verification Comparison**: Sign in as `verify.officer@vansetu.demo` (MFA `246810`), open **VS-1024**, toggle **Compare** to inspect cropped v1 beside complete v2, add separate applicant-facing reason and internal note, and click **Verify & send to screening**.
5. **Committee, Finance, Ministry & VanMitra**: Review deterministic merit scoring in **Screening**, inspect **Ministry** live analytics & no-code scheme builder, export simulated **Finance** CSV, ask **VanMitra** a question with cited circulars, and reset anytime from **Super Admin → Reset demo data**.

## Honest Status Summary

- **Implemented & runnable:** Public portal, EN/HI/MR localization, accessibility controls, light/dark themes, all 8 role workspaces, scrypt auth, simulated MFA, RBAC & institution isolation, optimistic concurrency (`409`), duplicate-submission guard, explicit workflow transitions, watermarked SVG document versioning, side-by-side comparison, deterministic rules & scoring, no-code scheme builder drafts/tests/publishing, grievances & appeals, live Recharts analytics with small-group privacy suppression, CSV export, OpenAPI spec (`/api/openapi.json`), and resettable local store.
- **Simulated / local adapters:** File-backed repository (instead of live MongoDB daemon in container), OCR preview engine (Tesseract-compatible schema without native Tesseract binary), DigiLocker sample lookup, sandbox email/SMS outbox, payment instalment ledger (no real money transfers), and VanMitra local FAQ fallback when `GEMINI_API_KEY` is unset.
- **Pending for production:** Live MongoDB/Mongoose migration adapter hookup, Redis/BullMQ background queue workers, Socket.IO push channel, ClamAV upload malware scanning, real SMS/email SMTP providers, official gazette rule confirmation, and third-party WCAG/security audit.
