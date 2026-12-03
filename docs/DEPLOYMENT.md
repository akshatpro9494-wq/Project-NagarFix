# Deployment Guide (Vercel, Firebase & AI Studio)

## 1. Environment Configuration
Copy `.env.example` and configure optional runtime variables:
- `GEMINI_API_KEY` (optional, server-only): Enables `/api/ai/assist`. When omitted, all civic reporting, routing, tracking, officer, admin, and dossier workflows remain 100% functional and `/api/ai/assist` returns HTTP `503 AI_NOT_CONFIGURED`.
- `ENABLE_EXTERNAL_GOV_FORWARDING=false` (keep disabled unless formally authorized).
- `VITE_ENABLE_LIVE_COLLECTION=true` (enables Live Cloud Firestore mode alongside the isolated Demo Sandbox).

## 2. Firebase Authentication & Authorized Domains (CRITICAL for Vercel)
NagarFix uses Google Sign-In via `signInWithPopup(auth, googleProvider)` (`src/context/CivicContext.tsx`) with `firebase-applet-config.json`:
- **Project ID**: `nimble-groove-w5v9p`
- **Auth Domain**: `nimble-groove-w5v9p.firebaseapp.com`
- **Firestore Database ID**: `ai-studio-9cb3016d-37e2-47a2-a83d-3aa590b766a6`
- **Provider Policy**: Google Login only; `firestore.rules` enforces `request.auth.token.email_verified == true` for all citizen and staff mutations.

Before users can sign in with Google on Vercel or AI Studio URLs, open **Firebase Console -> Authentication -> Settings -> Authorized domains** and ensure every hosting origin is listed:
1. `localhost` (local development)
2. `nimble-groove-w5v9p.firebaseapp.com` (default Firebase auth domain)
3. **Production Vercel Domain** (e.g., `your-project.vercel.app` and any custom domain such as `nagarfix.org`)
4. **Vercel Preview Domains** (each preview deployment hostname or wildcard/preview URL used for QA)
5. **AI Studio Preview / Shared Hostnames** (e.g., `ais-dev-s7yugdub7c25ahvvdm647n-976396142865.asia-southeast1.run.app` and `ais-pre-s7yugdub7c25ahvvdm647n-976396142865.asia-southeast1.run.app`)

> Note: If an origin is missing from Firebase **Authorized domains**, Google Sign-In via `signInWithPopup` will fail with `auth/unauthorized-domain`.

## 3. Firestore Rules, Indexes & Emulator Setup
- `firebase.json` binds `/firestore.rules` and `/firestore.indexes.json` plus local Auth (`9099`) and Firestore (`8080`) emulator ports.
- `firestore.rules` is deployed to project `nimble-groove-w5v9p`.
- Deploy composite indexes from any workstation with Firebase CLI authenticated:
  ```bash
  firebase deploy --only firestore:indexes --project nimble-groove-w5v9p
  ```
- Run security rules tests with Firestore Emulator (requires Java 11+):
  ```bash
  firebase emulators:exec --only firestore "FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npx tsx --test firestore.rules.test.ts"
  ```

## 4. Vercel Hosting (`vercel.json`)
- Build Command: `npm run build`
- Output Directory: `dist`
- API Routing: `/api/(.*)` -> `/api/index.ts`
- SPA Fallback: `/(.*)` -> `/index.html`
