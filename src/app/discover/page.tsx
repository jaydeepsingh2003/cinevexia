'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import DiscoverFilters, { EMPTY_FILTERS, type FilterState } from '@/components/discover-filters';
import { MovieCard, type PosterProps } from '@/components/movie-card';
import { TVShowCard } from '@/components/tv-show-card';
import { discoverMovies, discoverTvShows, getPosterUrl, resolveKeywordIds, searchMovies, searchTvShows } from '@/lib/tmdb.client';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import FavoriteArtistsSection from '@/components/sections/favorite-artists-section';
import LanguagePicksSection from '@/components/sections/language-picks-section';
import MovieMatchmakerSection from '@/components/movie-matchmaker-section';

type MediaType = 'movie' | 'tv';
const PRESETS = [
  { label: 'Popular', sortBy: 'popularity.desc' },
  { label: 'Top rated', sortBy: 'vote_average.desc' },
  { label: 'Newest', sortBy: 'newest' },
  { label: 'Blockbusters', sortBy: 'revenue.desc' },
];

export default function DiscoverPage() {
  const [results, setResults] = useState<PosterProps[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [activeTab, setActiveTab] = useState<MediaType>('movie');
  const [preset, setPreset] = useState<string | null>('popularity.desc');
  const [lastFilters, setLastFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [openTool, setOpenTool] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const requestId = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const search = useCallback(async (type: MediaType, filters: FilterState) => {
    const request = ++requestId.current;
    setLastFilters(filters);
    setLoading(true);
    setFailed(false);
    try {
      const keywords = filters.keywords.trim() ? await resolveKeywordIds(filters.keywords) : undefined;
      if (request !== requestId.current) return;
      if (filters.keywords.trim() && !keywords) {
        setResults([]);
        return;
      }
      const options = {
        genreId: filters.genre ? Number(filters.genre) : undefined,
        voteAverageGte: filters.rating || undefined,
        keywords,
        with_original_language: filters.language || undefined,
        with_watch_providers: filters.provider || undefined,
        watch_region: 'IN',
      };
      const sort = filters.sortBy === 'newest'
        ? (type === 'movie' ? 'primary_release_date.desc' : 'first_air_date.desc')
        : filters.sortBy;
      const items = type === 'movie'
        ? (await discoverMovies({ ...options, primaryReleaseYear: filters.releaseYear, sort_by: sort }))
          .map(movie => ({ ...movie, posterUrl: getPosterUrl(movie.poster_path) }))
        : (await discoverTvShows({ ...options, firstAirDateYear: filters.releaseYear, sortBy: sort }))
          .map(show => ({ ...show, title: show.name, posterUrl: getPosterUrl(show.poster_path) }));
      if (request === requestId.current) setResults(items);
    } catch (error) {
      console.error('Discover search failed:', error);
      if (request === requestId.current) setFailed(true);
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debouncedQuery) {
      const request = ++requestId.current;
      setLoading(true);
      setFailed(false);
      (async () => {
        try {
          const items = activeTab === 'movie'
            ? (await searchMovies(debouncedQuery)).map(movie => ({ ...movie, posterUrl: getPosterUrl(movie.poster_path) }))
            : (await searchTvShows(debouncedQuery)).map(show => ({ ...show, title: show.name, posterUrl: getPosterUrl(show.poster_path) }));
          if (request === requestId.current) setResults(items);
        } catch (error) {
          console.error('Search failed:', error);
          if (request === requestId.current) setFailed(true);
        } finally {
          if (request === requestId.current) setLoading(false);
        }
      })();
      return () => { requestId.current++; };
    }
    void search(activeTab, EMPTY_FILTERS);
    return () => { requestId.current++; };
  }, [activeTab, debouncedQuery, search]);

  const Card = activeTab === 'movie' ? MovieCard : TVShowCard;
  const tools = [
    { key: 'artists', label: 'Find movies by actor or director', Component: FavoriteArtistsSection },
    { key: 'languages', label: 'Browse picks by language', Component: LanguagePicksSection },
    { key: 'match', label: 'Get a recommendation from two favorites', Component: MovieMatchmakerSection },
  ];

  return (
    <div className="cinema-container catalog-page">
      <header className="catalog-header">
        <div>
          <h1 className="cinema-page-title">Search</h1>
          <p>Search or browse movies and TV shows by genre, language, or service.</p>
        </div>
        <Tabs value={activeTab} onValueChange={value => {
          setPreset('popularity.desc');
          setLoading(true);
          setActiveTab(value === 'tv' ? 'tv' : 'movie');
        }}>
          <TabsList className="catalog-tab-list" aria-label="Media type">
            <TabsTrigger value="movie">Movies</TabsTrigger>
            <TabsTrigger value="tv">TV shows</TabsTrigger>
          </TabsList>
        </Tabs>
      </header>

      <label className="catalog-search !w-full mb-4 !min-h-[48px] !rounded-xl">
        <Search size={19} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder={`Search ${activeTab === 'movie' ? 'movies' : 'TV shows'}…`}
          aria-label={`Search ${activeTab === 'movie' ? 'movies' : 'TV shows'}`}
          className="text-base"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="text-neutral-400 hover:text-white"
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </label>

      <div className="catalog-bar">
        <div className="cinema-filters !m-0" aria-label="Quick filters">
          {PRESETS.filter(item => activeTab === 'movie' || item.sortBy !== 'revenue.desc').map(item => (
            <button key={item.sortBy} type="button" className="cinema-filter" aria-pressed={preset === item.sortBy}
              onClick={() => { setPreset(item.sortBy); void search(activeTab, { ...EMPTY_FILTERS, sortBy: item.sortBy }); }}>
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <details className="catalog-disclosure catalog-panel mb-6">
        <summary><span className="inline-flex items-center gap-2"><SlidersHorizontal size={17} aria-hidden="true" /> All filters</span><ChevronDown size={18} aria-hidden="true" /></summary>
        <DiscoverFilters key={activeTab} searchType={activeTab} isLoading={loading}
          onSearch={filters => { setPreset(null); void search(activeTab, filters); }} />
      </details>

      {loading ? (
        <div className="catalog-grid" role="status" aria-label="Loading titles">
          {Array.from({ length: 6 }, (_, index) => <div key={index} className="cinema-poster-skeleton motion-safe:animate-pulse" />)}
        </div>
      ) : failed ? (
        <div className="catalog-empty"><h2>The catalog couldn’t be loaded</h2>
          <button type="button" className="cinema-button cinema-button-secondary" onClick={() => search(activeTab, lastFilters)}>Try again</button>
        </div>
      ) : results.length > 0 ? (
        <section aria-labelledby="discover-results">
          <h2 id="discover-results" className="catalog-section-title mb-3">
            {debouncedQuery
              ? `Results for “${debouncedQuery}”`
              : preset
                ? `${PRESETS.find(item => item.sortBy === preset)?.label} ${activeTab === 'movie' ? 'movies' : 'TV shows'}`
                : 'Search results'}
          </h2>
          <div className="catalog-grid">{results.map(item => <Card key={item.id} {...item} />)}</div>
        </section>
      ) : <p className="catalog-empty" role="status">No titles match these filters. Try broadening your search.</p>}

      <section className="mt-8 space-y-2" aria-labelledby="discovery-tools">
        <h2 id="discovery-tools" className="catalog-section-title mb-3">More ways to discover</h2>
        {tools.map(({ key, label, Component }) => (
          <details key={key} className="catalog-disclosure catalog-panel" open={openTool === key}
            onToggle={event => {
              if (event.currentTarget.open) setOpenTool(key);
              else setOpenTool(current => current === key ? null : current);
            }}>
            <summary>{label} <ChevronDown size={18} aria-hidden="true" /></summary>
            {openTool === key && <Component />}
          </details>
        ))}
      </section>
    </div>
  );
}
