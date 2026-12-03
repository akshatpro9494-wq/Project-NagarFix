import { useEffect, useState } from 'react';
import { detectDeviceMotionTier, type MotionTier } from '../lib/motion';

/**
 * Tracks adaptive motion tier (prefers-reduced-motion live listener + device capability)
 * and syncs `data-motion` and `data-page-hidden` attributes on <html> cleanly without polling.
 */
export function useAdaptiveMotion(): MotionTier {
  const [tier, setTier] = useState<MotionTier>(() => detectDeviceMotionTier());

  useEffect(() => {
    const syncTier = () => {
      const next = detectDeviceMotionTier();
      setTier(next);
      document.documentElement.dataset.motion = next;
    };
    syncTier();

    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (mq) {
      mq.addEventListener('change', syncTier);
    }

    const handleVisibility = () => {
      document.documentElement.dataset.pageHidden = document.hidden ? 'true' : 'false';
    };
    handleVisibility();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (mq) mq.removeEventListener('change', syncTier);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return tier;
}
