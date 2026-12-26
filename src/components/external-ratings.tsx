'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface RatingsPayload {
  imdbId: string;
  imdbRating: string | null;
  imdbVotes: string | null;
  rottenTomatoes: string | null;
  metascore: string | null;
}

const clientCache = new Map<string, RatingsPayload | null>();

export function ExternalRatings({ imdbId, className }: { imdbId?: string | null; className?: string }) {
  const [ratings, setRatings] = useState<RatingsPayload | null>(() =>
    imdbId && clientCache.has(imdbId) ? (clientCache.get(imdbId) ?? null) : null,
  );

  useEffect(() => {
    if (!imdbId || !/^tt\d{6,10}$/.test(imdbId)) {
      setRatings(null);
      return;
    }
    if (clientCache.has(imdbId)) {
      setRatings(clientCache.get(imdbId) ?? null);
      return;
    }
    let active = true;
    fetch(`/api/ratings?imdbId=${encodeURIComponent(imdbId)}`)
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as RatingsPayload;
      })
      .then((data) => {
        clientCache.set(imdbId, data);
        if (active) setRatings(data);
      })
      .catch(() => {
        if (active) setRatings(null);
      });
    return () => {
      active = false;
    };
  }, [imdbId]);

  if (!ratings || (!ratings.imdbRating && !ratings.rottenTomatoes && !ratings.metascore)) {
    return null;
  }

  const rtScore = ratings.rottenTomatoes ? Number.parseInt(ratings.rottenTomatoes, 10) : null;
  const rtFresh = rtScore !== null && !Number.isNaN(rtScore) && rtScore >= 60;

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)} aria-label="External ratings">
      {ratings.imdbRating && (
        <span
          className="inline-flex items-center gap-1.5 rounded-md border border-[#f5c518]/60 bg-black/70 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-md"
          title={ratings.imdbVotes ? `${ratings.imdbVotes} IMDb votes` : 'IMDb rating'}
        >
          <span className="rounded bg-[#f5c518] px-1.5 py-0.5 text-[10px] font-black leading-none text-black">
            IMDb
          </span>
          <span>{ratings.imdbRating}</span>
          <span className="text-[10px] font-medium text-white/60">/10</span>
        </span>
      )}
      {ratings.rottenTomatoes && (
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-bold text-white backdrop-blur-md',
            rtFresh
              ? 'border-[#fa320a]/60 bg-black/70'
              : 'border-emerald-400/50 bg-black/70',
          )}
          title={rtFresh ? 'Rotten Tomatoes: Fresh' : 'Rotten Tomatoes: Rotten'}
        >
          <span
            className={cn(
              'size-2.5 rounded-full',
              rtFresh ? 'bg-[#fa320a]' : 'bg-emerald-400',
            )}
            aria-hidden="true"
          />
          <span className="text-[10px] font-extrabold uppercase tracking-wide text-white/80">
            RT
          </span>
          <span>{ratings.rottenTomatoes}</span>
        </span>
      )}
      {ratings.metascore && (
        <span
          className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-black/70 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-md"
          title="Metacritic score"
        >
          <span className="rounded bg-[#66cc33] px-1.5 py-0.5 text-[10px] font-black leading-none text-black">
            {ratings.metascore}
          </span>
          <span className="text-[10px] font-medium text-white/70">Metascore</span>
        </span>
      )}
    </div>
  );
}
