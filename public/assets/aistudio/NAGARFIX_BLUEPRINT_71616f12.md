# NAGARFIX — Architecture & Requirements Blueprint (Jabalpur)

## 1. Vision & Scope

NagarFix is a modern, independent civic infrastructure reporting and resolution platform designed for **Jabalpur, Madhya Pradesh, India**. It connects citizens with municipal departments and district administration through a fast, mobile-first web experience that feels like a native UPI-era application while maintaining institutional credibility.

NagarFix is **not** a government portal and does not impersonate official municipal or state emblems. All external government dispatching remains strictly gated behind verified, authorized integration channels.

---

## 2. Core Civic Categories & Reporting Workflow

### 2.1 Issue Categories
NagarFix provides eight dedicated, searchable civic categories, each mapped to a default routing suggestion:
1. **Roads & Potholes** — carriageway damage, cave-ins, uneven resurfacing.
2. **Water Supply** — pipeline leaks, low pressure, contaminated supply, broken valves.
3. **Pollution** — open waste burning, industrial/construction dust, noise or water contamination.
4. **Garbage & Sanitation** — uncollected waste, overflowing bins, dead animal removal, public toilet upkeep.
5. **Infrastructure Degradation** — damaged footpaths, broken railings, unsafe public structures, parks.
6. **Streetlights** — non-functional poles, exposed wiring, dark stretches.
7. **Drainage & Sewerage** — clogged storm drains, overflowing manholes, waterlogging.
8. **Other Civic Issues** — general municipal hazards not covered above.

### 2.2 Streamlined Reporting Flow
Citizens can submit a report in under a minute via a lightweight, accessible stepper:
- **Category Selection**: Visual grid with English/Hindi labels and icons.
- **Details**: Subject, concise description, and optional photograph upload (client-side compression before storage).
- **Location Selection**: Three interoperable modes—**GPS** (with explicit permission and error handling), **interactive map pin** (lazy-loaded), or **manual ward/locality entry** so mapping failures never block reporting.
- **Review & Submit**: Server-validated submission with idempotency keys to prevent duplicate records, returning a verified reference ID only after Firestore confirmation.

---

## 3. Portals & Role-Based Workflows

### 3.1 Citizen Portal
- **Homepage**: Hero (*"Your City. Your Voice. Your Future."*), independent-platform disclosure, quick report CTA, reference tracking, category grid, and moderated local activity summary.
- **Complaint Tracking**: Public/authorized detail view with reference number, generalized locality, assigned department, status timeline (distinguishing internal registration, external forwarding, and verified acknowledgement), and accessible before/after resolution evidence comparison.
- **Personal Dashboard**: Active complaints, clarification requests, resolved history, saved offline drafts, and notification summaries.
- **Verification & Reopening**: Citizens can confirm satisfactory resolution or reopen unresolved cases with evidence.

### 3.2 Officer Portal
- Operational workspace for municipal department officers scoped strictly to their assigned jurisdiction and department.
- Filterable, searchable, and paginated queues for assigned work, urgent/overdue cases, clarification threads, and resolution evidence submission.
- Confirmation dialogs for state transitions and immutable audit logging on every action.

### 3.3 District Administration Portal
- Oversight interface for Jabalpur district leadership (e.g., Collectorate/ADM/Smart City review).
- Department performance summaries, category distributions, resolution-time analytics, ward-level comparisons, generalized issue clusters, escalation queues, moderation controls, and full audit history.
- Analytics charts are lazy-loaded and strictly computed from real Firestore records without fabricated metrics.

---

## 4. Technical Architecture

| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| **Frontend** | React + TypeScript + Tailwind CSS | Modular SPA with route-level code splitting, responsive mobile bottom navigation, and accessible WCAG 2.2 AA UI. |
| **Authentication** | Firebase Authentication | Citizen sign-in (phone/email) and role-verified officer/admin sessions via custom claims and server-verified ID tokens. |
| **Persistence** | Cloud Firestore | Durable storage for `complaints`, `drafts` (local + synced), `users`, `staffRoles`, `notifications`, and append-only `auditLogs`. |
| **API Layer** | Vercel Serverless Functions (`/api/*`) | Node.js ESM handlers enforcing server-side authorization, jurisdiction checks, input validation, rate limiting, and idempotent writes. |
| **Media Storage** | Object Storage (Firebase/Cloud Storage) | Private-by-default complaint and resolution photographs served via authorized signed URLs. |
| **Offline & PWA** | Service Worker + IndexedDB/LocalStorage | App-shell caching, offline draft creation/recovery, connectivity indicators, and safe post-reconnect submission without caching private API responses. |

### 4.1 API & Persistence Integrity
- **No In-Memory Fallbacks in Production**: Live endpoints read and write directly to Firestore using transactions and bounded, indexed queries.
- **Health Endpoint**: `/api/health` distinguishes between environment configuration presence and verified Firestore read/write connectivity.
- **Demo Isolation**: Any public demonstration mode runs in an isolated sandbox/dataset that cannot contaminate live civic records.

---

## 5. Design System, Localization & Performance

- **Visual Identity ("Civic Dawn")**: Midnight Navy (`#14283F`) for high-contrast headers/analytics, Civic Teal (`#087F8C`) for primary actions, Saffron Accent (`#F4A340`) for civic highlights, Cloud White (`#F8FAFC`), Soft Aqua (`#E5F3F4`), and Slate (`#475569`), paired with distinct semantic status colors and non-color indicators (icons/labels).
- **Typography**: Locally hosted or optimized Manrope (Latin) and Noto Sans Devanagari (Hindi) with tabular numerals for metrics.
- **Bilingual Support (English & Hindi)**: Natural, citizen-friendly Hindi across all labels, validation messages, statuses, and notifications; language switching preserves active form state without altering the original language of submitted reports.
- **Motion & Performance**: Compositor-friendly CSS transforms and opacity transitions (80–300 ms) respecting `prefers-reduced-motion`, deferred loading for maps and analytics libraries, and strict bundle budgets targeting 95+ Lighthouse mobile performance, LCP ≤ 1.8 s, INP ≤ 100 ms, and CLS ≤ 0.05.

---

## 6. Security, Privacy & Government Integration Boundaries

- **Authorization**: Independent server-side verification of Firebase ID tokens, role claims, and ward/department jurisdiction on every privileged API call, reinforced by strict Firestore security rules.
- **Privacy Protection**: Public maps and feeds generalize coordinates to ward/locality clusters and strip citizen PII; private attachments are never exposed publicly.
- **Abuse Prevention**: Server-side schema validation, file-type/size checks, duplicate-submission guards, and request rate limiting.
- **Government Integration Integrity**:
  - Routing suggestions are clearly labeled as platform recommendations, not official municipal assignments.
  - External forwarding adapters (e.g., municipal grievance portals or CM Helpline bridges) remain **disabled by default** until formal institutional authorization and API credentials are provisioned.
  - External reference IDs, acknowledgements, and escalation deadlines are recorded only upon verified delivery or official evidence—never fabricated.
