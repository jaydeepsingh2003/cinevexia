'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import {
  discoverTvShows, getPopularTvShows, getBackdropUrl, getPosterUrl,
} from '@/lib/tmdb.client';
import type { TVShow } from '@/lib/tmdb';
import { CatalogRail } from '@/components/movie-carousel';
import { TVShowCard } from '@/components/tv-show-card';
import { LazySection } from '@/components/layout/lazy-section';
import { useVideoPlayer } from '@/context/video-provider';
import { cn } from '@/lib/utils';

type TvRowConfig = {
  id: string;
  title: string;
  options: Parameters<typeof discoverTvShows>[0];
};

const TV_ROW_POOL: TvRowConfig[] = [
  { id: 'action-adv', title: 'Action & Adventure Series', options: { genreId: 10759, sortBy: 'popularity.desc' } },
  { id: 'scifi-fantasy', title: 'Sci-Fi & Fantasy Shows', options: { genreId: 10765, sortBy: 'popularity.desc' } },
  { id: 'crime-tv', title: 'Crime & Detective Dramas', options: { genreId: 80, sortBy: 'popularity.desc' } },
  { id: 'comedy-tv', title: 'Binge-Worthy Comedies', options: { genreId: 35, sortBy: 'popularity.desc' } },
  { id: 'drama-tv', title: 'Critically Acclaimed Dramas', options: { genreId: 18, voteAverageGte: 7.5, sortBy: 'popularity.desc' } },
  { id: 'mystery-tv', title: 'Gripping Mysteries', options: { genreId: 9648, sortBy: 'popularity.desc' } },
  { id: 'animation-tv', title: 'Animation & Anime', options: { genreId: 16, sortBy: 'popularity.desc' } },
  { id: 'documentary-tv', title: 'Docuseries & Real Stories', options: { genreId: 99, sortBy: 'popularity.desc' } },
  { id: 'family-tv', title: 'Family Favorites', options: { genreId: 10751, sortBy: 'popularity.desc' } },
  { id: 'hindi-tv', title: 'Popular Hindi Web Series', options: { with_original_language: 'hi', sortBy: 'popularity.desc' } },
  { id: 'english-tv', title: 'Hit English Series', options: { with_original_language: 'en', sortBy: 'popularity.desc' } },
  { id: 'korean-tv', title: 'Trending K-Dramas', options: { with_original_language: 'ko', sortBy: 'popularity.desc' } },
  { id: 'japanese-tv', title: 'Japanese Shows & Anime', options: { with_original_language: 'ja', sortBy: 'popularity.desc' } },
  { id: 'kannada-tv', title: 'Kannada TV Shows', options: { with_original_language: 'kn', sortBy: 'popularity.desc' } },
  { id: 'newest-tv', title: 'Recently Added Shows', options: { sortBy: 'first_air_date.desc' } },
  { id: 'top-rated-tv', title: 'Highest Rated on OTT', options: { voteAverageGte: 7.8, sortBy: 'popularity.desc' } },
];

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function DynamicTvRow({ config }: { config: TvRowConfig }) {
  const [shows, setShows] = useState<TVShow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    discoverTvShows(config.options, 1)
      .then((results) => {
        if (!active) return;
        setShows(
          results.filter(
            (show) => show.poster_path && show.name.toLowerCase() !== 'charmsukh',
          ),
        );
      })
      .catch((error) => console.error(`TV row "${config.title}" failed:`, error))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [config]);

  if (!loading && shows.length === 0) return null;
  return (
    <CatalogRail title={config.title} loading={loading}>
      {shows.map((show) => (
        <TVShowCard
          key={show.id}
          id={show.id}
          title={show.name}
          posterUrl={getPosterUrl(show.poster_path)}
          poster_path={show.poster_path}
          overview={show.overview}
          release_date={show.first_air_date}
        />
      ))}
    </CatalogRail>
  );
}

const SLIDE_DURATION = 5_500;

export default function TVPage() {
  const [popular, setPopular] = useState<TVShow[]>([]);
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [dynamicRows, setDynamicRows] = useState<TvRowConfig[]>([]);
  const touchStartX = useRef<number | null>(null);
  const { activeMedia, setActiveMedia } = useVideoPlayer();

  useEffect(() => {
    let active = true;
    setDynamicRows(shuffle(TV_ROW_POOL).slice(0, 10));
    getPopularTvShows()
      .then((results) => {
        if (active) setPopular((results ?? []).filter((s) => s.backdrop_path && s.overview));
      })
      .catch((error) => console.error('Popular TV shows failed:', error));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (hovered || activeMedia || popular.length <= 1) return;
    const timer = window.setTimeout(
      () => setFeaturedIndex((curr) => (curr + 1) % popular.length),
      SLIDE_DURATION,
    );
    return () => window.clearTimeout(timer);
  }, [featuredIndex, popular.length, hovered, activeMedia]);

  const featured = popular[featuredIndex];
  const backdrop = featured ? getBackdropUrl(featured.backdrop_path, 'original') : null;

  return (
    <div className="cinema-container cinema-home">
      {featured && backdrop ? (
        <section
          className="cinema-hero"
          aria-label="Featured TV series"
          onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHovered(true); }}
          onPointerLeave={(e) => { if (e.pointerType === 'mouse') setHovered(false); }}
          onTouchStart={(e) => { touchStartX.current = e.touches[0]?.clientX ?? null; }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null || popular.length <= 1) return;
            const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
            touchStartX.current = null;
            if (Math.abs(dx) > 45) {
              setFeaturedIndex((curr) => (dx < 0 ? (curr + 1) % popular.length : (curr + popular.length - 1) % popular.length));
            }
          }}
        >
          <div className="cinema-hero-art cinema-hero-art-rotating" key={featured.id}>
            <Image src={backdrop} alt="" fill sizes="(max-width: 700px) 100vw, 100vw" unoptimized priority={featuredIndex === 0} />
          </div>
          <div className="cinema-hero-copy">
            <p className="cinema-eyebrow"><span /> Featured series</p>
            <h1>{featured.name}</h1>
            <div className="cinema-hero-meta">
              {featured.first_air_date && <span>{featured.first_air_date.slice(0, 4)}</span>}
              <span>TV Series</span>
            </div>
            <p className="cinema-hero-description">{featured.overview}</p>
            <div className="cinema-hero-actions">
              <button
                type="button"
                className="cinema-button cinema-hero-play"
                onClick={() =>
                  setActiveMedia({
                    type: 'tv',
                    id: featured.id,
                    title: featured.name,
                    posterPath: featured.poster_path,
                    season: 1,
                    episode: 1,
                  })
                }
              >
                <Play size={18} fill="currentColor" aria-hidden="true" /> Play S1:E1
              </button>
              <Link href={`/tv/${featured.id}`} prefetch={false} className="cinema-button cinema-hero-info">
                More Info
              </Link>
            </div>
          </div>
          {popular.length > 1 && (
            <div className="cinema-hero-controls">
              <button
                type="button"
                className="cinema-icon-button"
                aria-label="Previous series"
                onClick={() => setFeaturedIndex((c) => (c + popular.length - 1) % popular.length)}
              >
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="cinema-icon-button"
                aria-label="Next series"
                onClick={() => setFeaturedIndex((c) => (c + 1) % popular.length)}
              >
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          )}
        </section>
      ) : (
        <div className="cinema-hero motion-safe:animate-pulse" role="status" aria-label="Loading TV shows" />
      )}

      <div className="cinema-rows">
        <CatalogRail title="Top 10 Shows Today" loading={popular.length === 0} ranked>
          {popular.slice(0, 10).map((show, index) => (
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
                  posterUrl={getPosterUrl(show.poster_path)}
                  overview={show.overview}
                  poster_path={show.poster_path}
                  release_date={show.first_air_date}
                  badge={index % 2 === 0 ? 'new-episode' : 'recently-added'}
                />
              </div>
            </div>
          ))}
        </CatalogRail>

        {dynamicRows.map((row, index) => (
          <LazySection key={row.id} fallbackDelay={1_400 + index * 350}>
            <DynamicTvRow config={row} />
          </LazySection>
        ))}
      </div>
    </div>
  );
}
