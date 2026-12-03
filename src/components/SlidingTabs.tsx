import React, { useLayoutEffect, useRef, useState } from 'react';

export interface SlidingTabOption<T extends string> {
  id: T;
  label: React.ReactNode;
}

interface SlidingTabsProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<SlidingTabOption<T>>;
  ariaLabel: string;
  className?: string;
}

/**
 * Accessible horizontal segmented tab bar with a measured GPU-translated sliding indicator.
 * Falls back gracefully without clipping if narrow viewports force multi-row wrapping.
 */
export function SlidingTabs<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  className = '',
}: SlidingTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [indicator, setIndicator] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  useLayoutEffect(() => {
    const syncIndicator = () => {
      const el = tabRefs.current.get(value);
      if (!el) return;
      setIndicator({
        left: el.offsetLeft,
        top: el.offsetTop,
        width: el.offsetWidth,
        height: el.offsetHeight,
      });
    };

    syncIndicator();
    if (typeof ResizeObserver === 'undefined' || !containerRef.current) return;
    const ro = new ResizeObserver(syncIndicator);
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [value, options]);

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 ${className}`}
    >
      {indicator && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 rounded-md bg-white shadow-sm"
          style={{
            width: indicator.width,
            height: indicator.height,
            transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
            transition:
              'transform var(--nf-dur-nav) var(--nf-ease-enter), width var(--nf-dur-nav) var(--nf-ease-enter)',
          }}
        />
      )}
      {options.map((opt) => {
        const selected = opt.id === value;
        return (
          <button
            key={opt.id}
            ref={(node) => {
              if (node) tabRefs.current.set(opt.id, node);
              else tabRefs.current.delete(opt.id);
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(opt.id)}
            className={`nf-tactile-subtle relative z-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              selected ? 'text-[#14283F]' : 'text-slate-600 hover:text-[#14283F]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
