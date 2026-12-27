'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

export function LazySection({ children, minHeight = 260 }: { children: ReactNode; minHeight?: number }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    // Always reveal after a short fallback so Smart TV browsers that throttle
    // IntersectionObserver never leave sections stuck on skeletons.
    const fallbackTimer = window.setTimeout(() => setVisible(true), 1_500);

    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return () => window.clearTimeout(fallbackTimer);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '600px 0px' },
    );
    observer.observe(node);
    return () => {
      window.clearTimeout(fallbackTimer);
      observer.disconnect();
    };
  }, [visible]);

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
