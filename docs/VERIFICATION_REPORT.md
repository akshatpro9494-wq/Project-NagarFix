# NagarFix Verification & Readiness Report

**Date**: 2026-12-03  
**Project / Database**: `nimble-groove-w5v9p` / `ai-studio-9cb3016d-37e2-47a2-a83d-3aa590b766a6`  
**Runtime Target**: Node 22 + Express (`server.ts` / port `3000`) + Vercel Serverless (`/api/index.ts`) + Vite 8 PWA

---

## 1. Automated & Live Verification Summary

| Check | Command / Tool | Status | Notes |
| --- | --- | --- | --- |
| TypeScript Strict Check | `npx tsc --noEmit` | **PASS** | 0 type errors across `src/`, `server/`, `api/`, `tests/`, and `firestore.rules.test.ts`. |
| Rules & Code Linter | `npm run lint` (`tsc --noEmit && npx eslint firestore.rules`) + `lint_applet` | **PASS** | `@firebase/eslint-plugin-security-rules` exited 0 on updated `firestore.rules` (Eight-Pillars compliant). |
| Deployed Cloud Firestore Rules | `DeployRules` RPC + live REST probes | **PASS (Unauthenticated)** | Updated `firestore.rules` deployed to `nimble-groove-w5v9p`. Live REST checks confirm `/test/connection` (`404` reachable) & approved `publicIssues` `runQuery` (`200`, 0 docs), while unauthenticated `GET` on `complaints`, `users`, `staff`, `auditLogs`, unfiltered `publicIssues`, and unauthenticated `POST /complaints` all return `403 PERMISSION_DENIED`. |
| Unit, Multi-Instance & Isolation Suite | `npm test` (`npx tsx --test tests/unit/*.test.ts`) | **PASS** | Verified domain rules, routing, PII redaction, duplicate detection, SLA escalation, independent Express server instances without `GEMINI_API_KEY`, `firebase.json` / `firestore.indexes.json` integrity, and Demo vs Live data isolation. |
| Firestore Emulator Security-Rule Execution | `firebase.json` + `firebase emulators:exec --only firestore` / `firestore.rules.test.ts` | **NOT TESTED** | `firebase` CLI (`15.37.0`) and `/firebase.json` are configured, but `java` is not installed in the container (`Error: Could not spawn java -version`). Structural assertions in `firestore.rules.test.ts` pass; emulator Dirty Dozen runtime suite skips cleanly (`NOT TESTED`) with zero mocking. |
| Production Bundle & PWA | `compile_applet` (`npm run build`) | **PASS** | Production client + Workbox service worker + assets compiled cleanly to `dist/`. |
| Headless Browser Verification | `playwright-cli` (`1440x900` & `390x844`) | **PASS** | Verified landing, `/report` 5-step wizard (including clean operation & friendly non-blocking notice when optional AI assist is clicked without `GEMINI_API_KEY`), Hindi/English switching, Cantonment routing, complaint detail + reload persistence, `/officer`, `/admin`, `/explore`, `/drafts`, `/categories`, `/help`, and `404`. Zero console/page errors. |
| Live Authenticated Firestore Writes (Create, Assign, Transition, Confirm) | Firebase Web SDK + Google OAuth (`signInWithPopup`) | **NOT TESTED** | Repository code (`CivicContext.tsx`) inspected and fixed for genuine persistent Firestore batch/document writes (`writeBatch`, `setDoc`, `updateDoc`, `getDoc`, `getDocs`), but live authenticated citizen/officer/admin writes cannot be executed here because interactive Google OAuth login and Java-backed Firestore Emulator are unavailable in the headless environment. |
| Authenticated Cross-User & Cross-Jurisdiction Runtime Isolation | Multi-user Auth / Firestore Emulator | **NOT TESTED** | Enforced statically in deployed `firestore.rules` (`existing().citizenUid == request.auth.uid`, `isDepartmentStaff(existing().assignedDepartmentId)`), while unauthenticated REST denial is verified live (`403`); authenticated multi-account runtime execution remains `NOT TESTED` pending interactive Google Sign-In accounts or Java-enabled Emulator CI. |
| Live External Government Dispatch | `POST /api/integrations/dispatch` | **NOT TESTED (DISABLED BY DESIGN)** | Automated forwarding is intentionally disabled (`ENABLE_EXTERNAL_GOV_FORWARDING=false`) until formal government authorization. Unauthenticated dispatch returns `401`; manual official submission dossier export works end-to-end. |

---

## 2. Repository Inspection & P2 Fixes Applied
Inspection of `src/lib/firebase.ts`, `src/context/CivicContext.tsx`, `firestore.rules`, `firestore.indexes.json`, and `src/pages/AdminPortalPage.tsx` confirmed that Live Mode performs genuine persistent Cloud Firestore operations, and surfaced five synchronicity/serialization gaps fixed in P2:
1. **Atomic Complaint + Event Creation Rule (`firestore.rules`)**: Updated `/complaints/{complaintId}/events/{eventId}` `allow create` from `exists(...)` / `get(...)` to `existsAfter(...)` / `getAfter(...)` so `CivicContext.createComplaint()`'s atomic `writeBatch` creating the parent complaint and initial timeline event succeeds on Live Firestore.
2. **Citizen Projection Status Sync (`firestore.rules` + `CivicContext.tsx`)**: Added a strict citizen-owner branch to `/publicIssues/{issueId}` `allow update` (`hasOnly(['status', 'updatedAt'])`, restricted to `['under_verification', 'resolved', 'reopened']`) and trimmed `transitionComplaint()`'s `pubUpdate` payload to omit `departmentId` unless changed, preventing `PERMISSION_DENIED` when citizens confirm resolution or reopen complaints.
3. **Missing Composite Indexes (`firestore.indexes.json`)**: Added `(assignedDepartmentId ASC, createdAt DESC)` on `complaints` and `(moderationState ASC, createdAt DESC)` on `publicIssues` to match `CivicContext.refreshLiveData()` queries, plus `/firebase.json` wiring `firestore.rules`, `firestore.indexes.json`, and local emulator ports.
4. **Firestore `undefined` & Staff Update Guards (`CivicContext.tsx`)**: Stripped optional `undefined` fields (`email` in `users`, `wardPattern` in `routingRules`) prior to `setDoc`, and updated `upsertStaffMember()` to use `updateDoc` (preserving `createdAt` to satisfy `createdAt == existing().createdAt`) when the staff document already exists.
5. **Escalation Fallback Reference (`AdminPortalPage.tsx`)**: Added `e.referenceCode || e.complaintId` fallback so live Firestore escalation records render cleanly.

Earlier P1 fixes preserved:
- `OfficerPortalPage.tsx`: Derived `effectiveNextStatus` from `allowedTransitions` so initial/consecutive status transitions never hold stale selections.
- `ReportPage.tsx`: `grid-cols-2 sm:grid-cols-5` wizard stepper layout preventing mobile truncation at `390px`.

---

## 3. Firebase Auth & Deployment Readiness Summary
- **Auth Mode**: `signInWithPopup` with Google Provider (`authDomain: nimble-groove-w5v9p.firebaseapp.com`, `email_verified == true` enforced in `firestore.rules`).
- **Authorized Domains Requirement**: `localhost`, `nimble-groove-w5v9p.firebaseapp.com`, AI Studio hostnames (`ais-dev-*.run.app` / `ais-pre-*.run.app`), and all Vercel production/preview domains (`*.vercel.app` / custom domain) must be listed in Firebase Console -> Authentication -> Settings -> Authorized domains (documented in `docs/DEPLOYMENT.md`).
- **Demo vs Live Isolation**: Demo Sandbox operates strictly against `localStorage` (`nagarfix_isolated_demo_sandbox_v1`) with `isSimulated: true`, never mixing into Live Cloud Firestore collections; signing in automatically activates Live Mode and queries Firestore directly.
- **Zero-`GEMINI_API_KEY` Operation**: Verified at both HTTP API level (`503 AI_NOT_CONFIGURED` on `/api/ai/assist`, `200` on all core APIs) and full UI level.
