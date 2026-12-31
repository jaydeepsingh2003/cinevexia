'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

export function LazySection({
  children,
  minHeight = 260,
  fallbackDelay = 2_000,
}: {
  children: ReactNode;
  minHeight?: number;
  fallbackDelay?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    // Staggered fallback ensures older Smart TV browsers always load every row
    // without firing all API calls in a single burst.
    const fallbackTimer = window.setTimeout(() => setVisible(true), fallbackDelay);

    if (!node || typeof IntersectionObserver === 'undefined') {
      return () => window.clearTimeout(fallbackTimer);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '500px 0px' },
    );
    observer.observe(node);
    return () => {
      window.clearTimeout(fallbackTimer);
      observer.disconnect();
    };
  }, [visible, fallbackDelay]);

  return (
    <div ref={ref} style={visible ? undefined : { minHeight }}>
      {visible ? children : (
        <div className="cinema-rail-placeholder" aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="cinema-poster-skeleton" />
          ))}
        </div>
      )}
    </div>
  );
}
