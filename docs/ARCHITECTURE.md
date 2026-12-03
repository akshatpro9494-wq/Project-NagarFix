# NagarFix Architecture

## 1. Dual-Mode Isolation
- **Live Cloud Mode**: Authenticated citizens/staff (`email_verified == true`) read/write directly through Firebase Client SDK to Cloud Firestore (`nimble-groove-w5v9p` / `ai-studio-9cb3016d-37e2-47a2-a83d-3aa590b766a6`), strictly governed by `/firestore.rules`.
- **Demonstration Sandbox**: Unauthenticated exploration or sandbox persona switching (`citizen`, `officer`, `district_admin`) runs exclusively in browser `localStorage` (`src/lib/demoStore.ts`) with clear UI banners separating demo records from live records.

## 2. Server & Serverless Boundary
- `server/routes/apiRouter.ts` exports a portable Express Router mounted by:
  - `server.ts` (AI Studio / Node runtime on port `3000` with `vite.middlewares` in dev and `dist/` static serving in prod).
  - `api/index.ts` (Vercel Serverless Function entry configured via `vercel.json`).
- `server/auth/verifyToken.ts` initializes `firebase-admin` strictly with `{ projectId }` to verify Bearer ID tokens (`verifyIdToken`) without IAM service account keys.

## 3. Domain Modules (`src/lib/` & `src/schemas/`)
- `categories.ts`: 16 bilingual civic categories with subcategories, prompts, and default department mapping.
- `jabalpur.ts`: 14 localities/wards, 11 departments, SLA defaults, and verified emergency helplines.
- `routing.ts`: Jurisdiction-aware routing (`Cantonment` uncertainty queue, `MP PWD` highways/bridges, active priority rules).
- `stateMachine.ts`: 17-status transition validator with role-based permissions, mandatory notes, resolution summary requirements, and external forwarding guard.
- `redaction.ts`: ~300m coordinate grid generalization (`generalizeCoordinates`), PII-free `toPublicIssue`, duplicate similarity scoring, and Canvas EXIF stripping (`compressAndStripExif`).
- `escalation.ts`: Idempotent SLA breach detector (`evaluateOverdueComplaints`).
