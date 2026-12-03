# NagarFix — Civic Infrastructure Reporting & Resolution Platform

> **Your City. Your Voice. Your Future.**  
> Independent bilingual (English & Hindi) civic infrastructure reporting, departmental routing, resolution evidence tracking, and district SLA oversight tailored for **Jabalpur, Madhya Pradesh**.

---

## Independent Civic Notice
NagarFix is an independent civic technology platform. It is **not** an official municipal, police, electricity board, or Madhya Pradesh government portal. Automated forwarding to external government portals is **disabled by default** unless formally authorized. For active emergencies, citizens must contact **112** (Emergency Response), **1912** (Electricity Fault), or **181** (MP CM Helpline).

---

## Core Architecture
- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7, Leaflet + OpenStreetMap (lazy-loaded), Zod validation, IndexedDB/localStorage offline draft queue, and VitePWA offline shell.
- **Persistence & Auth**:
  - **Public Demonstration Sandbox** (explicitly labeled): Isolated `localStorage` store (`nagarfix_isolated_demo_sandbox_v1`) with fictional Jabalpur sample data (`isSimulated: true`) so citizens, officers, and district admins can explore every workflow without touching live records.
  - **Live Cloud Firestore Mode**: Firebase v13 Web SDK (`src/lib/firebase.ts`, `src/context/CivicContext.tsx`) + Google Sign-In (`signInWithPopup`, `email_verified == true` enforced), protected by hardened Eight-Pillars `firestore.rules` (deployed to project `nimble-groove-w5v9p`, database `ai-studio-9cb3016d-37e2-47a2-a83d-3aa590b766a6`).
- **Backend / Serverless API (`/api/*`)**: Stateless Express router mounted both in `server.ts` (port `3000`) and Vercel serverless entry `api/index.ts`. Handles `/api/health`, `/api/categories`, `/api/departments`, `/api/routing/preview`, `/api/complaints/validate`, optional `/api/ai/assist` (Gemini `@google/genai` with explicit consent; gracefully disabled when `GEMINI_API_KEY` is omitted), and `/api/integrations/*` (manual dossier generation + auth-gated stub disabled by default).

---

## Local Setup & Scripts
```bash
npm install
npm run dev          # Express + Vite middleware on http://localhost:3000
npm run typecheck    # tsc --noEmit
npm run lint         # tsc --noEmit && eslint firestore.rules
npm test             # node:test suite via tsx
npm run build        # Production client + PWA bundle in dist/
```

### Environment Variables (`.env.example`)
- `GEMINI_API_KEY`: Optional server-side key enabling `/api/ai/assist` triage suggestions. All core workflows operate fully without it. Never exposed to the browser.
- `ENABLE_EXTERNAL_GOV_FORWARDING`: Must remain `false` unless an official government integration is formally authorized.
- `VITE_ENABLE_LIVE_COLLECTION`: Toggle live Firebase collection mode (`true` by default when `firebase-applet-config.json` is present).

---

## Vercel & Firebase Deployment
1. Push repository to GitHub (`.github/workflows/ci.yml` verifies `typecheck`, `lint`, `test`, and `build`).
2. Import into Vercel using `vercel.json` (SPA rewrite + `/api/(.*)` -> `api/index.ts`).
3. Add your production and preview Vercel domains (plus AI Studio preview hostnames) to **Firebase Console -> Authentication -> Settings -> Authorized domains** — see [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).
4. Deploy Firestore composite indexes (`firebase deploy --only firestore:indexes --project nimble-groove-w5v9p`) when setting up a fresh project.
5. Set `GEMINI_API_KEY` (optional) in Vercel Environment Variables only if enabling `/api/ai/assist`.
