'use client';

import { useEffect, useState } from 'react';
import { getPopularTvShows, getPosterUrl } from '@/lib/tmdb.client';
import type { TVShow } from '@/lib/tmdb';
import { CatalogRail } from '../movie-carousel';
import { TVShowCard } from '../tv-show-card';
import { cn } from '@/lib/utils';

type ShowWithPoster = TVShow & { posterUrl: string | null };

export default function Top10ShowsSection() {
  const [shows, setShows] = useState<ShowWithPoster[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchShows = async () => {
      setIsLoading(true);
      try {
        const results = await getPopularTvShows();
        if (active) {
          setShows(
            results.slice(0, 10).map((show) => ({
              ...show,
              posterUrl: getPosterUrl(show.poster_path),
            })),
          );
        }
      } catch (error) {
        console.error('Top 10 shows fetch failed:', error);
      } finally {
        if (active) setIsLoading(false);
      }
    };
    fetchShows();
    return () => { active = false; };
  }, []);

  return (
    <CatalogRail title="Top 10 Shows Today" loading={isLoading} ranked>
      {shows.map((show, index) => (
        <div key={show.id} className="cinema-ranked-card">
          <span
            className={cn('cinema-rank-giant', index + 1 >= 10 && 'cinema-rank-giant-double')}
            aria-label={`Rank ${index + 1}`}
          >
            {index + 1}
          </span>
          <div className="cinema-ranked-poster">
            <TVShowCard
              id={show.id}
              title={show.name}
              posterUrl={show.posterUrl}
              overview={show.overview}
              poster_path={show.poster_path}
              release_date={show.first_air_date}
              badge={index % 2 === 0 ? 'new-episode' : 'recently-added'}
            />
          </div>
        </div>
      ))}
    </CatalogRail>
  );
}
