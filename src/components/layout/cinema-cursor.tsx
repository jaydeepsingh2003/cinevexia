'use client';

import { useEffect, useRef } from 'react';

export function CinemaCursor() {
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring) return;

    const motion = window.matchMedia('(any-pointer: fine) and (prefers-reduced-motion: no-preference)');
    const hide = () => ring.removeAttribute('data-visible');
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !motion.matches) return;

      ring.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
      ring.dataset.visible = 'true';
      ring.dataset.interactive = String(event.target instanceof Element &&
        !!event.target.closest('button, a, input, [role="button"], .cursor-pointer'));
    };

    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('blur', hide);
    document.documentElement.addEventListener('pointerleave', hide);
    motion.addEventListener('change', hide);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('blur', hide);
      document.documentElement.removeEventListener('pointerleave', hide);
      motion.removeEventListener('change', hide);
    };
  }, []);

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      className="group pointer-events-none fixed left-0 top-0 z-[9998] opacity-0 data-[visible=true]:opacity-100 motion-reduce:hidden"
    >
      <div className="size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary/50 transition-transform group-data-[interactive=true]:scale-150 group-data-[interactive=true]:opacity-50" />
    </div>
  );
}
