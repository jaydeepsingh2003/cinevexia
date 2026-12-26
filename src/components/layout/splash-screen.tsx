'use client';

import { useEffect, useState } from 'react';
import { CinevexiaLogo } from '@/components/icons/cinevexia-logo';
import { cn } from '@/lib/utils';

const SESSION_KEY = 'cinevexia-splash-seen';

export function SplashScreen() {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1' || reduced) return;
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      return;
    }

    setVisible(true);
    const fadeTimer = window.setTimeout(() => setFading(true), 700);
    const hideTimer = window.setTimeout(() => setVisible(false), 1_050);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={cn(
        'fixed inset-0 z-[10000] flex flex-col items-center justify-center gap-4 bg-black transition-opacity duration-300',
        fading ? 'pointer-events-none opacity-0' : 'opacity-100',
      )}
    >
      <div className="size-24 sm:size-28 md:size-32 motion-safe:animate-pulse">
        <CinevexiaLogo />
      </div>
      <p className="font-headline text-2xl font-black uppercase tracking-[0.2em] text-white sm:text-3xl">
        CINE<span className="text-[#e50914]">V</span>EXIA
      </p>
    </div>
  );
}
