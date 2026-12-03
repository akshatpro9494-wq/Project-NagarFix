# NagarFix v1.2 — Motion Design & Responsiveness Engineering Report

**Release Scope:** Dedicated motion-design, interaction-fluidity, and rendering-responsiveness refinement preserving the Civic Dawn visual identity (`#14283F`, `#087F8C`, `#F4A340`, `#F8FAFC`, `#E5F3F4`), layouts, Express + Vercel backend (`/api/*`), Cloud Firestore persistence and Eight-Pillars `firestore.rules`, Google Authentication, and `npm ci` lockfile parity.

---

## 1. Motion Architecture & Design System

### 1.1 Centralized Tokens (`src/lib/motion.ts` & `src/index.css`)
All interaction timings, curves, and adaptive controls are standardized across CSS custom properties (`--nf-dur-*`, `--nf-ease-*`, `--nf-press-scale`) and typed TypeScript presets (`MOTION_TIMINGS`, `MOTION_EASINGS`, `SPRING_PRESETS`):

| Interaction Class | Timing | Curve / Physics | Implementation |
|---|---|---|---|
| Button press feedback | `90 ms` (`70–110 ms`) | `--nf-ease-exit` | `.nf-tactile`, `.nf-tactile-subtle` (`scale3d(0.97, 0.97, 1)`) |
| Card hover elevation | `160 ms` (`120–180 ms`) | `--nf-ease-enter` | `.nf-card-lift` (GPU `translate3d`, `box-shadow` swap) |
| Input focus ring | `140 ms` (`120–160 ms`) | `--nf-ease-enter` | `.nf-input` |
| Toggles & language switcher | `180 ms` (`150–220 ms`) | `--nf-ease-standard` | `SlidingTabs` + instant client `localStorage` toggle |
| Navigation indicators | `220 ms` (`180–250 ms`) | `--nf-ease-spring` | GPU `translate3d` + `scaleX` indicator in desktop & mobile nav |
| Dialogs & image lightbox | `220 ms` enter / `170 ms` exit | Decelerate / Accelerate | `BottomSheetModal` + `ImagePreviewModal` |
| Mobile bottom sheets | `270 ms` enter / `200 ms` exit | Velocity-driven WAAPI spring | Pointer drag + rubber-band resistance + `anim.cancel()` |
| Route & status transitions | `190 ms` | `--nf-ease-enter` | `TransitionLink`, `runWithViewTransition`, `.nf-route-enter`, `.nf-status-enter` |

### 1.2 Shared-Element & Page Continuity
- **Non-Blocking View Transitions (`src/lib/motion.ts`, `src/index.css`)**: Single-key `view-transition-name` assignment (`markSharedTransitionElement`) connects category cards, complaint rows, map markers, and evidence thumbnails without `view-transition-name` collisions or frame-blocking root animations (`::view-transition-old(root)` / `::view-transition-new(root)` run at `180 ms`).
- **Scroll Restoration (`src/App.tsx`)**: Preserves cached scroll offsets on `POP` history navigation while snapping to `(0, 0)` on `PUSH`/`REPLACE`.
- **Prefetching (`src/components/TransitionLink.tsx`)**: Preloads lazy route chunks on `pointerenter`/`focus` so navigations resolve immediately without route waterfalls.
- **Interruptible WAAPI (`src/components/BottomSheetModal.tsx`, `src/components/LeafletMapPicker.tsx`)**: Active sheet snap/dismiss animations cancel immediately on subsequent pointer drag; Leaflet map animations call `map.stop()` on `dragstart zoomstart` and preserve a single map instance per mode instead of tearing down and recreating `L.map()` on every tap.

### 1.3 Adaptive Motion & Battery Stewardship (`src/hooks/useAdaptiveMotion.ts`)
`<html>` continuously reflects `data-motion="full | balanced | reduced"` and `data-page-hidden="true | false"`:
- **`reduced`**: Activated automatically when `prefers-reduced-motion: reduce` is enabled. Disables transforms/slides and resolves transitions in `< 10 ms`.
- **`balanced`**: Activated on low-core devices (`hardwareConcurrency <= 2`), low-memory devices (`deviceMemory <= 2`), or `navigator.connection.saveData`. Disables expensive `.nf-backdrop-blur` compositing passes while keeping light feedback crisp.
- **`full`**: Full compositor motion on capable viewports.
- **Visibility Pausing**: `[data-page-hidden="true"]` pauses non-essential animations when the tab is backgrounded.

---

## 2. Performance, Bundle Splitting & Re-render Reduction

### 2.1 Production Bundle Comparison (`npm run build`)

| Metric | Baseline (v1.1) | Refined (v1.2) | Delta |
|---|---|---|---|
| Initial `/` JS (gzip, `index.html` scripts + preloads) | **380.80 kB** | **192.61 kB** | **-188.19 kB (-49.4%)** |
| Entry `index` chunk (gzip) | 80.81 kB | **23.52 kB** | -57.29 kB (-70.9%) |
| `firebase` SDK on `/` | Eagerly preloaded (`170.27 kB`) | **Deferred** (`220.81 kB`, excluded from `/`) | **0 B loaded on `/`** |
| `complaint` (Zod validation) on `/` | Bundled inside entry | **Deferred** (`25.17 kB`, excluded from `/`) | **0 B loaded on `/`** |
| `LeafletMapPicker` on `/` | Lazy | **Deferred** (`45.39 kB` JS + `6.36 kB` CSS) | **0 B loaded on `/`** |
| Secondary routes (`Track`, `Explore`, `Categories`, `Report`, `Detail`, `Officer`, `Admin`, `Citizen`, `Info`) | Mixed in bundle | **9 independent lazy chunks** (`2.17–10.42 kB` gzip) | Preloaded on hover/focus |

#### Initial `/` Chunks Loaded in Production Preview (`dist/`)
- `index-yMlttSa_.js` (`23.52 kB` gzip)
- `rolldown-runtime-BLXQ4ufn.js` (`0.44 kB` gzip)
- `chunk-Z7SQORRT-CNWoPOvm.js` (`13.92 kB` gzip)
- `jabalpur-B21Ps6k3.js` (`2.76 kB` gzip)
- `CivicContext-DXMUUf8B.js` (`22.60 kB` gzip)
- `vendor-BVR2H3Ge.js` (`129.37 kB` gzip — React 19 + `react-dom` + `react-router-dom` framework floor)

**Engineering Notes:**
1. Application + context code on `/` totals **63.24 kB gzip**; the remaining **129.37 kB gzip** is the React 19 + React Router v7 vendor runtime (`vendor-*.js`), which establishes the minimum baseline below which a full React SPA cannot shrink without changing UI frameworks.
2. `firebase` (`220.81 kB` gzip) initializes lazily via `warmFirebaseClient()` when cached auth hints exist, on Sign-In hover/focus, or when live auth/database actions execute.
3. `motion` remains listed in `package.json` / `package-lock.json` with zero imports in `src/`, preserving `npm ci` lockfile parity for Vercel/GitHub Actions while contributing **0 B** to Vite production bundles.

### 2.2 Context & State Isolation
- Split lightweight UI preferences/actions (`CivicUiContext` via `useCivicUi()`) from the complaint list & notification store (`useCivic()`), preventing `AppLayout` navigation bars and language controls from re-rendering when complaint records update.
- Replaced per-card `Date.now()` / re-sorting loops with indexed ward/category helpers and zoom-aware spatial marker clustering in `LeafletMapPicker` explorer mode.

---

## 3. Verified Measurements & Test Results

### 3.1 Automated Tests & Static Checks
- **Unit & Integration Suite (`npm test`)**: **23 / 23 passing** (`apiIntegration.test.ts`, `civicLogic.test.ts`, `motionSystem.test.ts`, `p2Verification.test.ts`), covering spring/drag physics math, adaptive motion tier resolution, route prefetcher deduplication, Civic logic, and Express API boundaries.
- **Type Check & Security Rules Lint (`tsc --noEmit` + `eslint firestore.rules`)**: Clean exit `0` across all client, server, and test files.

### 3.2 Headless Chromium Measurements (Playwright CLI)

| Check | Measured Value | Target / Status |
|---|---|---|
| Production Preview `/` First Contentful Paint (`1440x900`) | **680 ms** (`DCL: 125 ms`, `Load: 126 ms`) | Pass (`< 1000 ms`) |
| Production Preview `/` Lazy Splitting (`firebase`, `leaflet`, `zod`) | **0 lazy chunks fetched on `/`** | Verified |
| Desktop Home DOM Node Count (`1440x900`) | **497 nodes** | Pass (`< 1,500`) |
| Desktop Cumulative Layout Shift (CLS) | **0.0004** | Pass (`<= 0.05`) |
| Language Switch Response (`EN <-> HI`) | **157 ms** | Pass |
| Mobile Bottom Navigation (`Home -> Explore`, `390x844`) | **131 ms** | Pass |
| Mobile Sticky Chrome Height (`390x844`) | **14.5%** | Pass (`<= 15%`) |
| Mobile Horizontal Overflow (`390x844`) | **false (`0 px`)** | Pass |
| Report Form Draft Stage Latency | **600 ms** | Pass |
| Reduced Motion Simulation (`prefers-reduced-motion: reduce`) | **`data-motion="reduced"`** | Verified |
| Category Navigation (`ArrowRight` + Swipe), Map Bottom Sheet, Lightbox, Admin Scale Bars | All functional & visually verified | Verified |
| Browser Console Errors / Uncaught Page Errors | **0 / 0** | Pass |

---

## 4. Explicit `NOT TESTED` Items

Consistent with repository verification policy, metrics that require physical user hardware, live production field traffic, or external emulators unavailable inside the build container were **not** fabricated and remain explicitly unmeasured:

1. **Physical High-Refresh Display Frame Pacing (`120 Hz / 144 Hz / 165 Hz`)** — **NOT TESTED** (container runs software-composited headless Chromium; GPU compositor pacing on physical iOS ProMotion and Android LTPO displays requires on-device profiling).
2. **Real-World CrUX Field Telemetry (INP / LCP / CLS p75 across cellular networks)** — **NOT TESTED** (requires production traffic post-deployment).
3. **Physical Mobile Device Thermal & Battery Draw During Continuous Map Panning** — **NOT TESTED** (CPU/GPU power metrics unavailable in virtual container).
4. **Live Authenticated Cloud Firestore Writes & Firestore Emulator Rule Execution** — **NOT TESTED** inside container (code paths and rules remain intact per P2 verification; requires project Firebase Auth domain + Emulator runtime).
