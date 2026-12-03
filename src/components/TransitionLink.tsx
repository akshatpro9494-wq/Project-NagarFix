import React, { useCallback } from 'react';
import { Link, useNavigate, type LinkProps, type To } from 'react-router-dom';
import { useAdaptiveMotion } from '../hooks/useAdaptiveMotion';
import {
  markSharedTransitionElement,
  prefetchRouteChunk,
  runWithViewTransition,
} from '../lib/motion';

function resolvePathString(to: To): string {
  if (typeof to === 'string') return to;
  return to.pathname || '/';
}

export function useTransitionNavigate() {
  const navigate = useNavigate();
  const tier = useAdaptiveMotion();

  return useCallback(
    (to: To, options?: { sharedKey?: string; replace?: boolean }) => {
      if (options?.sharedKey) {
        markSharedTransitionElement(options.sharedKey);
      }
      runWithViewTransition(() => {
        navigate(to, options?.replace ? { replace: true } : undefined);
      }, tier);
    },
    [navigate, tier]
  );
}

interface TransitionLinkProps extends LinkProps {
  sharedKey?: string;
}

export const TransitionLink = React.forwardRef<HTMLAnchorElement, TransitionLinkProps>(
  function TransitionLink(
    { to, sharedKey, onClick, onMouseEnter, onFocus, onTouchStart, target, ...rest },
    ref
  ) {
    const transitionNavigate = useTransitionNavigate();
    const pathStr = resolvePathString(to);

    const triggerPrefetch = () => {
      prefetchRouteChunk(pathStr);
    };

    return (
      <Link
        ref={ref}
        to={to}
        target={target}
        onMouseEnter={(e) => {
          triggerPrefetch();
          onMouseEnter?.(e);
        }}
        onFocus={(e) => {
          triggerPrefetch();
          onFocus?.(e);
        }}
        onTouchStart={(e) => {
          triggerPrefetch();
          onTouchStart?.(e);
        }}
        onClick={(e) => {
          onClick?.(e);
          if (
            e.defaultPrevented ||
            e.button !== 0 ||
            e.metaKey ||
            e.ctrlKey ||
            e.shiftKey ||
            e.altKey ||
            (target && target !== '_self')
          ) {
            return;
          }
          e.preventDefault();
          transitionNavigate(to, { sharedKey });
        }}
        {...rest}
      />
    );
  }
);
