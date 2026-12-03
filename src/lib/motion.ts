export type MotionTier = 'full' | 'balanced' | 'reduced';

export interface DeviceMotionSignals {
  prefersReducedMotion: boolean;
  hardwareConcurrency?: number;
  deviceMemory?: number;
  saveData?: boolean;
}

export const MOTION_TIMINGS = {
  press: 90, // 70–110 ms
  hover: 150, // 120–180 ms
  focus: 140, // 120–160 ms
  toggle: 180, // 150–220 ms
  category: 200, // 160–240 ms
  nav: 210, // 180–250 ms
  dropdown: 180, // 150–220 ms
  dialog: 220, // 180–260 ms
  sheet: 270, // 220–320 ms
  page: 190, // 160–240 ms
  enter: 260, // 220–350 ms
} as const;

export const MOTION_EASINGS = {
  enter: 'cubic-bezier(0.16, 1, 0.3, 1)',
  exit: 'cubic-bezier(0.4, 0, 1, 1)',
  standard: 'cubic-bezier(0.22, 1, 0.36, 1)',
  spring: 'cubic-bezier(0.2, 0.9, 0.25, 1.02)',
} as const;

export const SPRING_PRESETS = {
  tactileControl: { scaleDown: 0.98, durationMs: MOTION_TIMINGS.press },
  sheetSettle: { durationMs: MOTION_TIMINGS.sheet, easing: MOTION_EASINGS.spring },
  sheetDismiss: { durationMs: 210, easing: MOTION_EASINGS.exit },
  indicatorSlide: { durationMs: MOTION_TIMINGS.nav, easing: MOTION_EASINGS.enter },
} as const;

/**
 * Resolves the adaptive motion quality tier without running continuous timers.
 */
export function resolveMotionTier(signals: DeviceMotionSignals): MotionTier {
  if (signals.prefersReducedMotion) {
    return 'reduced';
  }
  const lowCores =
    typeof signals.hardwareConcurrency === 'number' && signals.hardwareConcurrency <= 2;
  const lowMemory =
    typeof signals.deviceMemory === 'number' && signals.deviceMemory <= 2;
  if (signals.saveData || lowCores || lowMemory) {
    return 'balanced';
  }
  return 'full';
}

export function detectDeviceMotionTier(): MotionTier {
  if (typeof window === 'undefined') return 'full';
  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  return resolveMotionTier({
    prefersReducedMotion,
    hardwareConcurrency: nav.hardwareConcurrency,
    deviceMemory: nav.deviceMemory,
    saveData: nav.connection?.saveData,
  });
}

/**
 * Rubber-band resistance when dragging upward past sheet rest position (deltaY < 0).
 */
export function applySheetDragOffset(deltaY: number): number {
  if (deltaY >= 0) return deltaY;
  // Softly resist upward pull so drag feels physically grounded without jarring stops
  const damped = -Math.pow(Math.abs(deltaY), 0.72);
  return Math.max(-28, Math.round(damped * 10) / 10);
}

/**
 * Velocity-aware snap/dismiss evaluator for mobile bottom sheets.
 */
export function evaluateSheetDismiss(params: {
  offsetY: number;
  velocityY: number; // px/ms downward positive
  sheetHeight: number;
}): 'dismiss' | 'snap_open' {
  const { offsetY, velocityY, sheetHeight } = params;
  if (velocityY >= 0.55 && offsetY > 18) return 'dismiss';
  const distanceThreshold = Math.min(180, Math.max(72, sheetHeight * 0.34));
  if (offsetY >= distanceThreshold) return 'dismiss';
  return 'snap_open';
}

// Route preloading registry — triggers dynamic chunk download on hover/focus/touchStart
const prefetchedRoutes = new Set<string>();

const ROUTE_LOADERS: Array<{ match: (path: string) => boolean; key: string; load: () => Promise<unknown> }> = [
  { match: (p) => p.startsWith('/report'), key: 'report', load: () => import('../pages/ReportPage') },
  { match: (p) => p.startsWith('/explore'), key: 'explore', load: () => import('../pages/ExplorePage') },
  { match: (p) => p.startsWith('/categories'), key: 'categories', load: () => import('../pages/CategoriesPage') },
  { match: (p) => p.startsWith('/track'), key: 'track', load: () => import('../pages/TrackPage') },
  { match: (p) => p.startsWith('/complaints'), key: 'complaint', load: () => import('../pages/ComplaintDetailPage') },
  {
    match: (p) =>
      p.startsWith('/dashboard') ||
      p.startsWith('/drafts') ||
      p.startsWith('/notifications') ||
      p.startsWith('/profile') ||
      p.startsWith('/settings') ||
      p.startsWith('/login'),
    key: 'citizen',
    load: () => import('../pages/CitizenPortalPages'),
  },
  { match: (p) => p.startsWith('/officer'), key: 'officer', load: () => import('../pages/OfficerPortalPage') },
  { match: (p) => p.startsWith('/admin'), key: 'admin', load: () => import('../pages/AdminPortalPage') },
  {
    match: (p) =>
      p.startsWith('/help') || p.startsWith('/about') || p.startsWith('/privacy') || p.startsWith('/terms'),
    key: 'info',
    load: () => import('../pages/InfoPages'),
  },
];

export function prefetchRouteChunk(path: string): void {
  if (typeof window === 'undefined') return;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return;

  const entry = ROUTE_LOADERS.find((r) => r.match(path));
  if (!entry || prefetchedRoutes.has(entry.key)) return;
  prefetchedRoutes.add(entry.key);
  void entry.load().catch(() => {
    prefetchedRoutes.delete(entry.key);
  });
}

// Active single-element View Transition key to guarantee unique view-transition-name at all times
let activeSharedKey: { key: string; expiresAt: number } | null = null;

export function markSharedTransitionElement(key: string): void {
  activeSharedKey = { key, expiresAt: Date.now() + 1400 };
}

export function getActiveSharedTransitionKey(): string | null {
  if (!activeSharedKey) return null;
  if (Date.now() > activeSharedKey.expiresAt) {
    activeSharedKey = null;
    return null;
  }
  return activeSharedKey.key;
}

export function clearSharedTransitionElement(): void {
  activeSharedKey = null;
}

let inFlightTransition: { skipTransition?: () => void } | null = null;

/**
 * Executes a state/route change using the View Transition API when supported and adaptive tier allows.
 * Immediately cancels any prior in-flight transition so rapid user navigation is never queued or delayed.
 */
export function runWithViewTransition(
  update: () => void,
  tier: MotionTier
): void {
  if (typeof document === 'undefined' || tier !== 'full') {
    update();
    return;
  }
  const docWithVT = document as Document & {
    startViewTransition?: (cb: () => void) => {
      finished: Promise<void>;
      skipTransition?: () => void;
    };
  };
  if (typeof docWithVT.startViewTransition !== 'function') {
    update();
    return;
  }

  if (inFlightTransition && typeof inFlightTransition.skipTransition === 'function') {
    try {
      inFlightTransition.skipTransition();
    } catch {
      // Ignore if already finished
    }
    inFlightTransition = null;
  }

  const transition = docWithVT.startViewTransition(() => {
    update();
  });
  inFlightTransition = transition;
  void transition.finished.finally(() => {
    if (inFlightTransition === transition) {
      inFlightTransition = null;
    }
    clearSharedTransitionElement();
  });
}
