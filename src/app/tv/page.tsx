'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Play, Star } from 'lucide-react';
import {
  discoverTvShows, getAiringTodayTvShows, getOnTheAirTvShows, getPopularTvShows,
  getTopRatedTvShows, getBackdropUrl, getPosterUrl,
} from '@/lib/tmdb.client';
import type { TVShow } from '@/lib/tmdb';
import { CatalogRail } from '@/components/movie-carousel';
import { TVShowCard } from '@/components/tv-show-card';
import { useVideoPlayer } from '@/context/video-provider';

const TV_ROWS = [
  { key: 'popular', title: 'Popular now', load: getPopularTvShows },
  { key: 'airingToday', title: 'Airing today', load: getAiringTodayTvShows },
  { key: 'topRated', title: 'Top-rated shows', load: getTopRatedTvShows },
  { key: 'onTheAir', title: 'Currently airing', load: getOnTheAirTvShows },
  { key: 'en', title: 'English-language TV', load: () => discoverTvShows({ with_original_language: 'en' }) },
  { key: 'hi', title: 'Hindi TV', load: async () => (await discoverTvShows({ with_original_language: 'hi' }))
    .filter(show => show.name.toLowerCase() !== 'charmsukh') },
  { key: 'kn', title: 'Kannada TV', load: () => discoverTvShows({ with_original_language: 'kn' }) },
] as const;

type RowKey = typeof TV_ROWS[number]['key'];

export default function TVPage() {
  const [rows, setRows] = useState<Partial<Record<RowKey, TVShow[]>>>({});
  const { setActiveMedia } = useVideoPlayer();

  useEffect(() => {
    let active = true;
    for (const row of TV_ROWS) {
      row.load()
        .then(shows => { if (active) setRows(previous => ({ ...previous, [row.key]: shows })); })
        .catch(error => {
          console.error(`Could not load ${row.title}:`, error);
          if (active) setRows(previous => ({ ...previous, [row.key]: [] }));
        });
    }
    return () => { active = false; };
  }, []);

  const featured = rows.popular?.find(show => show.backdrop_path && show.overview);
  const backdrop = featured ? getBackdropUrl(featured.backdrop_path, 'w1280') : null;

  return (
    <div className="cinema-container catalog-page">
      <header className="catalog-header"><h1 className="cinema-page-title">TV shows</h1></header>
      {featured && backdrop && (
        <section className="cinema-hero catalog-feature" aria-labelledby="featured-show">
          <div className="cinema-hero-art"><Image src={backdrop} alt="" fill sizes="(max-width: 700px) 100vw, 70vw" unoptimized priority /></div>
          <div className="cinema-hero-copy">
            <p className="cinema-eyebrow"><span /> Featured series</p>
            <h2 id="featured-show">{featured.name}</h2>
            <div className="cinema-hero-meta">
              {featured.first_air_date && <span>{featured.first_air_date.slice(0, 4)}</span>}
              {featured.vote_average > 0 && <span className="cinema-score"><Star size={14} fill="currentColor" aria-hidden="true" /> {featured.vote_average.toFixed(1)}</span>}
            </div>
            <p className="cinema-hero-description">{featured.overview}</p>
            <div className="cinema-hero-actions">
              <button type="button" className="cinema-button cinema-button-primary" onClick={() => setActiveMedia({
                type: 'tv', id: featured.id, title: featured.name, posterPath: featured.poster_path, season: 1, episode: 1,
              })}><Play size={17} fill="currentColor" aria-hidden="true" /> Play series</button>
              <Link href={`/tv/${featured.id}`} prefetch={false} className="cinema-button cinema-button-secondary">Details</Link>
            </div>
          </div>
        </section>
      )}
      <div className="cinema-rows">
        {TV_ROWS.map(row => (
          <CatalogRail key={row.key} title={row.title} loading={!rows[row.key]}>
            {rows[row.key]?.map(show => <TVShowCard key={show.id} id={show.id} title={show.name}
              posterUrl={getPosterUrl(show.poster_path)} poster_path={show.poster_path} overview={show.overview} />)}
          </CatalogRail>
        ))}
      </div>
    </div>
  );
}
