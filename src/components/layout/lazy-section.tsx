'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

export function LazySection({ children, minHeight = 280 }: { children: ReactNode; minHeight?: number }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '420px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div ref={ref} style={visible ? undefined : { minHeight }}>
      {visible ? children : (
        <div className="cinema-rail-placeholder" aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="cinema-poster-skeleton motion-safe:animate-pulse" />
          ))}
        </div>
      )}
    </div>
  );
}
