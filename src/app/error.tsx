'use client';

import Link from 'next/link';
import { RotateCcw } from 'lucide-react';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="cinema-container flex min-h-[70vh] flex-col items-center justify-center text-center">
      <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#e50914]">Something went wrong</p>
      <h1 className="mt-3 font-headline text-3xl font-black text-white sm:text-5xl">
        Could not load this page
      </h1>
      <p className="mt-3 max-w-md text-sm text-slate-300">
        The catalog had a temporary hiccup. Try refreshing, or jump back to the home screen.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => reset()} className="cinema-button cinema-button-primary">
          <RotateCcw size={16} aria-hidden="true" /> Try again
        </button>
        <Link href="/" className="cinema-button cinema-button-secondary">Back to Home</Link>
      </div>
    </div>
  );
}
