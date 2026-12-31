'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { discoverMovies, discoverTvShows, getPosterUrl } from '@/lib/tmdb.client';
import { useBrowserLibrary } from '@/lib/browser-library';
import { CatalogRail, MovieCarousel, type MovieWithPoster } from '@/components/movie-carousel';
import { TVShowCard } from '@/components/tv-show-card';
import { MovieCard } from '@/components/movie-card';
import { LazySection } from '@/components/layout/lazy-section';
import type { TVShow } from '@/lib/tmdb';

type DynamicRowConfig =
  | { id: string; title: string; kind: 'movie'; options: Parameters<typeof discoverMovies>[0] }
  | { id: string; title: string; kind: 'tv'; options: Parameters<typeof discoverTvShows>[0] };

const ROW_POOL: DynamicRowConfig[] = [
  { id: 'love-these', title: "We Think You'll Love These", kind: 'movie', options: { sort_by: 'popularity.desc', voteAverageGte: 7 } },
  { id: 'exciting-movies', title: 'Exciting Movies', kind: 'movie', options: { genreId: 28, sort_by: 'popularity.desc' } },
  { id: 'romantic-tv', title: 'Romantic TV Shows', kind: 'tv', options: { genreId: 10749, sortBy: 'popularity.desc' } },
  { id: 'gems-for-you', title: 'Gems for You', kind: 'movie', options: { voteAverageGte: 7.5, sort_by: 'popularity.desc' } },
  { id: 'new-on-ott', title: 'New on OTT', kind: 'movie', options: { sort_by: 'primary_release_date.desc' } },
  { id: 'acclaimed-tv', title: 'Critically Acclaimed TV Shows', kind: 'tv', options: { genreId: 18, voteAverageGte: 7.5, sortBy: 'popularity.desc' } },
  { id: 'based-on-books', title: 'Movies Based on Books', kind: 'movie', options: { genreId: 18, sort_by: 'popularity.desc' } },
  { id: 'watch-weekend', title: 'Watch in One Weekend', kind: 'tv', options: { genreId: 9648, sortBy: 'popularity.desc' } },
  { id: 'rousing-bollywood', title: 'Rousing Bollywood Films', kind: 'movie', options: { with_original_language: 'hi', sort_by: 'popularity.desc' } },
  { id: 'casual-viewing', title: 'Casual Viewing', kind: 'movie', options: { genreId: 35, sort_by: 'popularity.desc' } },
  { id: 'top-picks-today', title: "Today's Top Picks for You", kind: 'movie', options: { sort_by: 'vote_count.desc' } },
  { id: 'indian-comedy', title: 'Indian Comedy Movies', kind: 'movie', options: { with_original_language: 'hi', genreId: 35, sort_by: 'popularity.desc' } },
  { id: 'rugged-reality', title: 'Rugged Reality TV', kind: 'tv', options: { genreId: 10764, sortBy: 'popularity.desc' } },
  { id: 'funny-stories', title: 'Funny People, Funny Stories', kind: 'tv', options: { genreId: 35, sortBy: 'popularity.desc' } },
  { id: 'series-in-india', title: 'Series Set in India', kind: 'tv', options: { with_original_language: 'hi', sortBy: 'popularity.desc' } },
  { id: 'k-dramas', title: 'K-Dramas', kind: 'tv', options: { with_original_language: 'ko', sortBy: 'popularity.desc' } },
  { id: 'teen-tv', title: 'Teen TV Shows', kind: 'tv', options: { genreId: 10765, sortBy: 'popularity.desc' } },
  { id: 'exciting-indian', title: 'Exciting Indian Movies', kind: 'movie', options: { with_origin_country: 'IN', genreId: 28, sort_by: 'popularity.desc' } },
  { id: 'fan-fav-indian', title: 'Fan Favorite Indian Stars', kind: 'movie', options: { with_origin_country: 'IN', sort_by: 'vote_count.desc' } },
  { id: 'docs-reality', title: 'Docs & Reality TV', kind: 'tv', options: { genreId: 99, sortBy: 'popularity.desc' } },
  { id: 'violent-movies', title: 'Violent Action Movies', kind: 'movie', options: { genreId: 53, sort_by: 'popularity.desc' } },
  { id: 'witty-tv', title: 'Witty TV Shows', kind: 'tv', options: { genreId: 80, sortBy: 'popularity.desc' } },
  { id: 'indian-tv-comedy', title: 'Indian TV Comedies', kind: 'tv', options: { with_original_language: 'hi', genreId: 35, sortBy: 'popularity.desc' } },
  { id: 'tv-serials', title: 'TV Serials', kind: 'tv', options: { sortBy: 'popularity.desc' } },
  { id: 'tamil-blockbusters', title: 'Blockbuster Tamil Cinema', kind: 'movie', options: { with_original_language: 'ta', sort_by: 'popularity.desc' } },
  { id: 'telugu-hits', title: 'Trending Telugu Hits', kind: 'movie', options: { with_original_language: 'te', sort_by: 'popularity.desc' } },
  { id: 'kannada-hits', title: 'Must-Watch Kannada Movies', kind: 'movie', options: { with_original_language: 'kn', sort_by: 'popularity.desc' } },
  { id: 'malayalam-gems', title: 'Malayalam Cinema Gems', kind: 'movie', options: { with_original_language: 'ml', sort_by: 'popularity.desc' } },
  { id: 'horror-nights', title: 'Late-Night Horror Picks', kind: 'movie', options: { genreId: 27, sort_by: 'popularity.desc' } },
  { id: 'scifi-worlds', title: 'Sci-Fi & Futuristic Worlds', kind: 'movie', options: { genreId: 878, sort_by: 'popularity.desc' } },
];

function shuffleRows(rows: DynamicRowConfig[]): DynamicRowConfig[] {
  const copy = [...rows];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function DynamicMovieRow({ config }: { config: Extract<DynamicRowConfig, { kind: 'movie' }> }) {
  const [movies, setMovies] = useState<MovieWithPoster[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    discoverMovies(config.options, 1)
      .then((results) => {
        if (!active) return;
        setMovies(
          results
            .filter((movie) => movie.poster_path)
            .map((movie) => ({ ...movie, posterUrl: getPosterUrl(movie.poster_path) })),
        );
      })
      .catch((error) => console.error(`Dynamic row "${config.title}" failed:`, error))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [config]);

  if (!loading && movies.length === 0) return null;
  return <MovieCarousel title={config.title} movies={movies} loading={loading} />;
}

function DynamicTvRow({ config }: { config: Extract<DynamicRowConfig, { kind: 'tv' }> }) {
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
      .catch((error) => console.error(`Dynamic TV row "${config.title}" failed:`, error))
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

function MyListHomeRow() {
  const library = useBrowserLibrary();
  const savedMovies = library.movie ?? [];
  const savedShows = library.tv ?? [];
  if (!savedMovies.length && !savedShows.length) return null;

  return (
    <section className="cinema-rail" aria-label="My List">
      <div className="cinema-rail-heading">
        <h2>My List</h2>
        <Link href="/playlists" className="inline-flex items-center gap-0.5 text-xs font-bold text-neutral-300 hover:text-[#e50914]">
          See All <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      <div className="flex gap-2.5 overflow-x-auto pb-2 no-scrollbar sm:gap-3">
        {savedMovies.slice(0, 12).map((movie) => (
          <div key={`m-${movie.id}`} className="w-[33%] shrink-0 sm:w-[24%] md:w-[19%] lg:w-[16%]">
            <MovieCard
              id={movie.id}
              title={movie.title}
              overview={movie.overview}
              poster_path={movie.poster_path}
              posterUrl={getPosterUrl(movie.poster_path)}
            />
          </div>
        ))}
        {savedShows.slice(0, 12).map((show) => (
          <div key={`t-${show.id}`} className="w-[33%] shrink-0 sm:w-[24%] md:w-[19%] lg:w-[16%]">
            <TVShowCard
              id={show.id}
              title={show.title}
              overview={show.overview}
              poster_path={show.poster_path}
              posterUrl={getPosterUrl(show.poster_path)}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

export default function DynamicHomeRows() {
  const [rows, setRows] = useState<DynamicRowConfig[]>([]);

  useEffect(() => {
    setRows(shuffleRows(ROW_POOL).slice(0, 14));
  }, []);

  if (!rows.length) return null;

  return (
    <>
      {rows.map((row, index) => (
        <LazySection key={row.id} fallbackDelay={1_400 + index * 350}>
          {row.kind === 'movie' ? (
            <DynamicMovieRow config={row} />
          ) : (
            <DynamicTvRow config={row} />
          )}
        </LazySection>
      ))}
      <MyListHomeRow />
    </>
  );
}
