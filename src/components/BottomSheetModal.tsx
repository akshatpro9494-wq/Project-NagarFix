import React, { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useAdaptiveMotion } from '../hooks/useAdaptiveMotion';
import {
  SPRING_PRESETS,
  applySheetDragOffset,
  evaluateSheetDismiss,
} from '../lib/motion';

export interface BottomSheetModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  ariaLabel?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export const BottomSheetModal: React.FC<BottomSheetModalProps> = ({
  open,
  onClose,
  title,
  ariaLabel,
  maxWidthClass = 'md:max-w-lg',
  children,
}) => {
  const tier = useAdaptiveMotion();
  const titleId = useId();
  const [rendered, setRendered] = useState(open);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const activeAnimRef = useRef<Animation | null>(null);
  const prevFocusedRef = useRef<HTMLElement | null>(null);

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startY: number;
    lastY: number;
    lastTime: number;
    offsetY: number;
    velocityY: number;
  }>({
    active: false,
    pointerId: -1,
    startY: 0,
    lastY: 0,
    lastTime: 0,
    offsetY: 0,
    velocityY: 0,
  });

  // Manage mount/unmount lifecycle with interruptible enter/exit WAAPI motion
  useEffect(() => {
    if (open) {
      if (!prevFocusedRef.current && document.activeElement instanceof HTMLElement) {
        prevFocusedRef.current = document.activeElement;
      }
      setRendered(true);
      return;
    }

    if (!rendered) return;

    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    if (tier === 'reduced' || !sheet || typeof sheet.animate !== 'function') {
      setRendered(false);
      return;
    }

    activeAnimRef.current?.cancel();
    backdrop?.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: SPRING_PRESETS.sheetDismiss.durationMs,
      easing: SPRING_PRESETS.sheetDismiss.easing,
      fill: 'forwards',
    });
    const isDesktop = window.matchMedia('(min-width: 768px)').matches;
    const endTransform = isDesktop ? 'translate3d(0, 14px, 0) scale(0.98)' : 'translate3d(0, 100%, 0)';
    const anim = sheet.animate(
      [
        { opacity: 1, transform: sheet.style.transform || 'translate3d(0, 0, 0)' },
        { opacity: isDesktop ? 0.15 : 1, transform: endTransform },
      ],
      {
        duration: SPRING_PRESETS.sheetDismiss.durationMs,
        easing: SPRING_PRESETS.sheetDismiss.easing,
        fill: 'forwards',
      }
    );
    activeAnimRef.current = anim;
    anim.onfinish = () => {
      if (activeAnimRef.current === anim) {
        activeAnimRef.current = null;
      }
      setRendered(false);
    };
    anim.oncancel = () => {
      if (activeAnimRef.current === anim) {
        activeAnimRef.current = null;
      }
    };
  }, [open, rendered, tier]);

  // Entrance animation + body scroll lock + focus restore
  useEffect(() => {
    if (!rendered) {
      if (!open && prevFocusedRef.current) {
        prevFocusedRef.current.focus();
        prevFocusedRef.current = null;
      }
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;

    if (open && sheet) {
      sheet.style.transform = '';
      if (tier !== 'reduced' && typeof sheet.animate === 'function') {
        activeAnimRef.current?.cancel();
        backdrop?.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 180,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          fill: 'forwards',
        });
        const isDesktop = window.matchMedia('(min-width: 768px)').matches;
        const startTransform = isDesktop
          ? 'translate3d(0, 14px, 0) scale(0.98)'
          : 'translate3d(0, 36px, 0)';
        const anim = sheet.animate(
          [
            { opacity: 0.96, transform: startTransform },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
          ],
          {
            duration: SPRING_PRESETS.sheetSettle.durationMs,
            easing: SPRING_PRESETS.sheetSettle.easing,
          }
        );
        activeAnimRef.current = anim;
      }

      // Focus dialog cleanly after mount
      requestAnimationFrame(() => {
        const focusable = sheet.querySelector<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        (focusable ?? sheet).focus();
      });
    }

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open, rendered, tier]);

  // Keyboard Escape + Tab focus trap
  useEffect(() => {
    if (!rendered || !open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && sheetRef.current) {
        const nodes = Array.from(
          sheetRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (nodes.length === 0) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, open, rendered]);

  if (!rendered) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || tier === 'reduced') return;
    // Only drag from mobile bottom sheet handle/header area, not interactive buttons inside header
    if ((e.target as HTMLElement).closest('button, a, input, select, textarea')) return;

    activeAnimRef.current?.cancel();
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      lastY: e.clientY,
      lastTime: performance.now(),
      offsetY: 0,
      velocityY: 0,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const now = performance.now();
    const dt = Math.max(8, now - drag.lastTime);
    const instVel = (e.clientY - drag.lastY) / dt;
    drag.velocityY = drag.velocityY * 0.65 + instVel * 0.35;
    drag.lastY = e.clientY;
    drag.lastTime = now;

    const rawDelta = e.clientY - drag.startY;
    const damped = applySheetDragOffset(rawDelta);
    drag.offsetY = damped;

    if (sheetRef.current) {
      sheetRef.current.style.transform = `translate3d(0, ${damped}px, 0)`;
    }
    if (backdropRef.current && damped > 0) {
      const fade = Math.max(0.25, 1 - damped / 360);
      backdropRef.current.style.opacity = String(fade);
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    drag.active = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);

    const sheet = sheetRef.current;
    if (!sheet) return;
    const decision = evaluateSheetDismiss({
      offsetY: drag.offsetY,
      velocityY: drag.velocityY,
      sheetHeight: sheet.offsetHeight || 320,
    });

    if (decision === 'dismiss') {
      if (backdropRef.current) backdropRef.current.style.opacity = '';
      onClose();
      return;
    }

    // Spring settle back to rest
    if (typeof sheet.animate === 'function') {
      const currentTransform = sheet.style.transform || 'translate3d(0, 0, 0)';
      sheet.style.transform = '';
      if (backdropRef.current) backdropRef.current.style.opacity = '';
      activeAnimRef.current = sheet.animate(
        [{ transform: currentTransform }, { transform: 'translate3d(0, 0, 0)' }],
        {
          duration: SPRING_PRESETS.sheetSettle.durationMs,
          easing: SPRING_PRESETS.sheetSettle.easing,
        }
      );
    } else {
      sheet.style.transform = '';
      if (backdropRef.current) backdropRef.current.style.opacity = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      aria-label={!title ? ariaLabel : undefined}
    >
      <div
        ref={backdropRef}
        onClick={onClose}
        className="fixed inset-0 bg-[#14283F]/50 nf-backdrop-blur"
        aria-hidden="true"
      />

      <div
        ref={sheetRef}
        tabIndex={-1}
        className={`relative z-10 w-full ${maxWidthClass} bg-white border border-slate-200 shadow-2xl rounded-t-3xl md:rounded-2xl max-h-[88dvh] flex flex-col overflow-hidden focus:outline-none pb-safe md:pb-0`}
      >
        {/* Drag handle & Header */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          className="touch-none select-none shrink-0 border-b border-slate-100 px-5 pt-2.5 pb-3.5"
        >
          <div className="md:hidden mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-300" aria-hidden="true" />
          <div className="flex items-center justify-between gap-3">
            {title ? (
              <h2 id={titleId} className="text-base font-bold text-[#14283F] truncate">
                {title}
              </h2>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="nf-tactile inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-[#14283F] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-5 py-4 flex-1">{children}</div>
      </div>
    </div>
  );
};
