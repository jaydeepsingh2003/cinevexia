'use client';

import { useEffect, useState } from 'react';
import { discoverMovies, getPosterUrl } from '@/lib/tmdb.client';
import { MovieCarousel, type MovieWithPoster } from '@/components/movie-carousel';
import { LazySection } from '@/components/layout/lazy-section';

type DynamicRowConfig = {
  id: string;
  title: string;
  options: Parameters<typeof discoverMovies>[0];
};

const ROW_POOL: DynamicRowConfig[] = [
  { id: 'action-thrills', title: 'High-Octane Action', options: { genreId: 28, sort_by: 'popularity.desc' } },
  { id: 'scifi-worlds', title: 'Sci-Fi & Futuristic Worlds', options: { genreId: 878, sort_by: 'popularity.desc' } },
  { id: 'gripping-thrillers', title: 'Edge-of-Your-Seat Thrillers', options: { genreId: 53, sort_by: 'popularity.desc' } },
  { id: 'laugh-out-loud', title: 'Comedies to Lift Your Mood', options: { genreId: 35, sort_by: 'popularity.desc' } },
  { id: 'acclaimed-drama', title: 'Critically Acclaimed Dramas', options: { genreId: 18, voteAverageGte: 7.5, sort_by: 'vote_average.desc' } },
  { id: 'crime-stories', title: 'Crime & Underworld Stories', options: { genreId: 80, sort_by: 'popularity.desc' } },
  { id: 'horror-nights', title: 'Late-Night Horror Picks', options: { genreId: 27, sort_by: 'popularity.desc' } },
  { id: 'mystery-picks', title: 'Mind-Bending Mysteries', options: { genreId: 9648, sort_by: 'popularity.desc' } },
  { id: 'romance-favorites', title: 'Romantic Favorites', options: { genreId: 10749, sort_by: 'popularity.desc' } },
  { id: 'adventure-epics', title: 'Epic Adventures', options: { genreId: 12, sort_by: 'popularity.desc' } },
  { id: 'animation-family', title: 'Animation & Family Fun', options: { genreId: 16, sort_by: 'popularity.desc' } },
  { id: 'fantasy-realms', title: 'Fantasy & Magic', options: { genreId: 14, sort_by: 'popularity.desc' } },
  { id: 'hindi-hits', title: 'Popular Hindi Movies', options: { with_original_language: 'hi', sort_by: 'popularity.desc' } },
  { id: 'tamil-hits', title: 'Blockbuster Tamil Cinema', options: { with_original_language: 'ta', sort_by: 'popularity.desc' } },
  { id: 'telugu-hits', title: 'Trending Telugu Hits', options: { with_original_language: 'te', sort_by: 'popularity.desc' } },
  { id: 'kannada-hits', title: 'Must-Watch Kannada Movies', options: { with_original_language: 'kn', sort_by: 'popularity.desc' } },
  { id: 'malayalam-gems', title: 'Malayalam Cinema Gems', options: { with_original_language: 'ml', sort_by: 'popularity.desc' } },
  { id: 'korean-cinema', title: 'Korean & Asian Cinema', options: { with_original_language: 'ko', sort_by: 'popularity.desc' } },
  { id: 'fresh-releases', title: 'Recently Added on OTT', options: { sort_by: 'primary_release_date.desc' } },
  { id: 'top-rated-ott', title: 'Highest Rated on OTT', options: { voteAverageGte: 8, sort_by: 'vote_average.desc' } },
];

function shuffleRows(rows: DynamicRowConfig[]): DynamicRowConfig[] {
  const copy = [...rows];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function DynamicMovieRow({ config }: { config: DynamicRowConfig }) {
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

export default function DynamicHomeRows() {
  const [rows, setRows] = useState<DynamicRowConfig[]>([]);

  useEffect(() => {
    // Dynamically shuffle Netflix-style category rows on every visit
    setRows(shuffleRows(ROW_POOL).slice(0, 10));
  }, []);

  if (!rows.length) return null;

  return (
    <>
      {rows.map((row) => (
        <LazySection key={row.id}>
          <DynamicMovieRow config={row} />
        </LazySection>
      ))}
    </>
  );
}
