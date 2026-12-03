import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MOTION_EASINGS,
  MOTION_TIMINGS,
  SPRING_PRESETS,
  applySheetDragOffset,
  clearSharedTransitionElement,
  evaluateSheetDismiss,
  getActiveSharedTransitionKey,
  markSharedTransitionElement,
  resolveMotionTier,
  runWithViewTransition,
} from '../../src/lib/motion';

test('centralized motion timings adhere strictly to spec bounds', () => {
  assert.ok(MOTION_TIMINGS.press >= 70 && MOTION_TIMINGS.press <= 110);
  assert.ok(MOTION_TIMINGS.hover >= 120 && MOTION_TIMINGS.hover <= 180);
  assert.ok(MOTION_TIMINGS.focus >= 120 && MOTION_TIMINGS.focus <= 160);
  assert.ok(MOTION_TIMINGS.toggle >= 150 && MOTION_TIMINGS.toggle <= 220);
  assert.ok(MOTION_TIMINGS.category >= 160 && MOTION_TIMINGS.category <= 240);
  assert.ok(MOTION_TIMINGS.nav >= 180 && MOTION_TIMINGS.nav <= 250);
  assert.ok(MOTION_TIMINGS.dropdown >= 150 && MOTION_TIMINGS.dropdown <= 220);
  assert.ok(MOTION_TIMINGS.dialog >= 180 && MOTION_TIMINGS.dialog <= 260);
  assert.ok(MOTION_TIMINGS.sheet >= 220 && MOTION_TIMINGS.sheet <= 320);
  assert.ok(MOTION_TIMINGS.page >= 160 && MOTION_TIMINGS.page <= 240);
  assert.ok(MOTION_TIMINGS.enter >= 220 && MOTION_TIMINGS.enter <= 350);

  // Asymmetric easing curves rather than flat ease-in-out everywhere
  assert.notEqual(MOTION_EASINGS.enter, MOTION_EASINGS.exit);
  assert.ok(SPRING_PRESETS.tactileControl.scaleDown >= 0.96 && SPRING_PRESETS.tactileControl.scaleDown <= 0.99);
});

test('adaptive motion tier prioritizes reduced-motion over hardware signals', () => {
  assert.equal(
    resolveMotionTier({ prefersReducedMotion: true, hardwareConcurrency: 16, deviceMemory: 16, saveData: false }),
    'reduced'
  );
  assert.equal(
    resolveMotionTier({ prefersReducedMotion: false, saveData: true, hardwareConcurrency: 8, deviceMemory: 8 }),
    'balanced'
  );
  assert.equal(
    resolveMotionTier({ prefersReducedMotion: false, hardwareConcurrency: 2, deviceMemory: 8, saveData: false }),
    'balanced'
  );
  assert.equal(
    resolveMotionTier({ prefersReducedMotion: false, hardwareConcurrency: 8, deviceMemory: 2, saveData: false }),
    'balanced'
  );
  assert.equal(
    resolveMotionTier({ prefersReducedMotion: false, hardwareConcurrency: 8, deviceMemory: 8, saveData: false }),
    'full'
  );
});

test('bottom sheet rubber-band resistance and velocity/distance dismiss thresholds', () => {
  assert.equal(applySheetDragOffset(42), 42);
  const upwardDamped = applySheetDragOffset(-100);
  assert.ok(upwardDamped < 0 && upwardDamped >= -28);

  // Quick downward flick dismisses even with modest travel
  assert.equal(
    evaluateSheetDismiss({ offsetY: 28, velocityY: 0.72, sheetHeight: 400 }),
    'dismiss'
  );
  // Slow drag past 34% height dismisses
  assert.equal(
    evaluateSheetDismiss({ offsetY: 150, velocityY: 0.1, sheetHeight: 360 }),
    'dismiss'
  );
  // Small accidental drag snaps smoothly back open
  assert.equal(
    evaluateSheetDismiss({ offsetY: 32, velocityY: 0.15, sheetHeight: 400 }),
    'snap_open'
  );
});

test('shared transition registry and runWithViewTransition graceful fallback', () => {
  clearSharedTransitionElement();
  assert.equal(getActiveSharedTransitionKey(), null);

  markSharedTransitionElement('cmp-123');
  assert.equal(getActiveSharedTransitionKey(), 'cmp-123');
  clearSharedTransitionElement();
  assert.equal(getActiveSharedTransitionKey(), null);

  let updated = false;
  runWithViewTransition(() => {
    updated = true;
  }, 'reduced');
  assert.equal(updated, true);
});
