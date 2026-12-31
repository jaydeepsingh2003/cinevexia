
'use client';

import { Movie, MovieDetails, Person, PersonDetails, TVShow, TVShowDetails, WatchProvider } from "./tmdb";

import { isReleaseDate, localDate, type WatchlistRelease } from './watchlist-calendar';

const TMDB_IMAGE_BASE_URL_POSTER = 'https://image.tmdb.org/t/p/w500'; 
const TMDB_IMAGE_BASE_URL_BACKDROP = 'https://image.tmdb.org/t/p/original'; 
const TMDB_IMAGE_BASE_URL_LOGO = 'https://image.tmdb.org/t/p/w500';
const OTT_WATCH_REGION = 'IN';
const OTT_MONETIZATION = 'flatrate|free|ads';

type CacheEntry = { data: unknown; expires: number };
const responseCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<unknown>>();
const MAX_CLIENT_CACHE = 256;

async function cachedFetch(url: string, ttlMs = 300_000): Promise<{ ok: boolean; status: number; data: any }> {
  const now = Date.now();
  const cached = responseCache.get(url);
  if (cached && cached.expires > now) {
    return { ok: true, status: 200, data: cached.data };
  }

  let pending = inFlightRequests.get(url) as Promise<{ ok: boolean; status: number; data: any }> | undefined;
  if (!pending) {
    pending = (async () => {
      const retryable = new Set([429, 500, 502, 503, 504]);
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const response = await fetch(url);
          if (response.ok) {
            const data = await response.json();
            if (responseCache.size >= MAX_CLIENT_CACHE) {
              const oldest = responseCache.keys().next().value;
              if (oldest !== undefined) responseCache.delete(oldest);
            }
            responseCache.set(url, { data, expires: Date.now() + ttlMs });
            return { ok: true, status: 200, data };
          }
          if (!retryable.has(response.status) || attempt === 2) {
            return { ok: false, status: response.status, data: null };
          }
        } catch {
          if (attempt === 2) {
            return { ok: false, status: 0, data: null };
          }
        }
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
      }
      return { ok: false, status: 0, data: null };
    })();
    inFlightRequests.set(url, pending);
  }

  try {
    return await pending;
  } finally {
    inFlightRequests.delete(url);
  }
}

interface TmdbVideo {
  id: string;
  iso_639_1: string;
  iso_3166_1: string;
  key: string;
  name: string;
  site: string;
  size: number;
  type: string;
  official: boolean;
}

export async function searchMovies(query: string): Promise<Movie[]> {
  const url = `/api/tmdb/3/search/movie?query=${encodeURIComponent(query)}&include_adult=false&language=en-US&page=1`;
  try {
    const response = await fetch(url);
    if (!response.ok) return [];
    const data = await response.json();
    return data.results;
  } catch (error) {
    return [];
  }
}

export async function searchTvShows(query: string): Promise<TVShow[]> {
  const url = `/api/tmdb/3/search/tv?query=${encodeURIComponent(query)}&include_adult=false&language=en-US&page=1`;
  try {
    const response = await fetch(url);
    if (!response.ok) return [];
    const data = await response.json();
    return data.results;
  } catch (error) {
    return [];
  }
}

export async function getMovieVideos(movieId: number): Promise<TmdbVideo[]> {
  const url = `/api/tmdb/3/movie/${movieId}/videos?language=en-US`;
  try {
    const response = await fetch(url);
    const data = await response.json();
    return data.results || [];
  } catch (error) {
    return [];
  }
}

export async function getTvShowVideos(tvId: number): Promise<TmdbVideo[]> {
  const url = `/api/tmdb/3/tv/${tvId}/videos?language=en-US`;
  try {
    const response = await fetch(url);
    const data = await response.json();
    return data.results || [];
  } catch (error) {
    return [];
  }
}

export async function getMovieDetails(movieId: number): Promise<MovieDetails> {
  const url = `/api/tmdb/3/movie/${movieId}?append_to_response=credits,videos,keywords,reviews,watch/providers,similar`;
  const result = await cachedFetch(url);
  return result.data;
}

export async function getTvShowDetails(tvId: number): Promise<TVShowDetails> {
  const url = `/api/tmdb/3/tv/${tvId}?append_to_response=credits,videos,keywords,watch/providers,similar,external_ids`;
  const result = await cachedFetch(url);
  return result.data;
}

export async function getPopularMovies(region?: string): Promise<Movie[]> {
  return discoverMovies({
    sort_by: 'popularity.desc',
    watch_region: region || OTT_WATCH_REGION,
    with_watch_monetization_types: OTT_MONETIZATION,
  });
}

export async function getTrendingMovies(_timeWindow: 'day' | 'week' = 'week'): Promise<Movie[]> {
  return discoverMovies({
    sort_by: 'popularity.desc',
    watch_region: OTT_WATCH_REGION,
    with_watch_monetization_types: OTT_MONETIZATION,
  });
}

export async function getNowPlayingMovies(language: string = 'en-US', region: string = 'IN'): Promise<Movie[]> {
  const params = new URLSearchParams({
    language,
    page: '1',
    sort_by: 'primary_release_date.desc',
    include_adult: 'false',
    watch_region: region || OTT_WATCH_REGION,
    with_watch_monetization_types: OTT_MONETIZATION,
  });
  const result = await cachedFetch(`/api/tmdb/3/discover/movie?${params.toString()}`);
  return result.data?.results || [];
}

export async function getUpcomingMovies(language: string = 'en-US'): Promise<Movie[]> {
  const params = new URLSearchParams({
    language,
    page: '1',
    sort_by: 'primary_release_date.desc',
    include_adult: 'false',
    watch_region: OTT_WATCH_REGION,
    with_watch_monetization_types: OTT_MONETIZATION,
  });
  const result = await cachedFetch(`/api/tmdb/3/discover/movie?${params.toString()}`);
  return result.data?.results || [];
}

export async function getAiringTodayTvShows(): Promise<TVShow[]> {
  try {
    return await discoverTvShows({
      sortBy: 'first_air_date.desc',
      watch_region: OTT_WATCH_REGION,
      with_watch_monetization_types: OTT_MONETIZATION,
    });
  } catch (error) {
    return [];
  }
}

export async function getOnTheAirTvShows(): Promise<TVShow[]> {
  try {
    return await discoverTvShows({
      sortBy: 'first_air_date.desc',
      watch_region: OTT_WATCH_REGION,
      with_watch_monetization_types: OTT_MONETIZATION,
    });
  } catch (error) {
    return [];
  }
}

export async function getPopularTvShows(): Promise<TVShow[]> {
  try {
    return await discoverTvShows({
      sortBy: 'popularity.desc',
      watch_region: OTT_WATCH_REGION,
      with_watch_monetization_types: OTT_MONETIZATION,
    });
  } catch (error) {
    return [];
  }
}

export async function getTopRatedTvShows(): Promise<TVShow[]> {
  try {
    return await discoverTvShows({
      sortBy: 'vote_average.desc',
      watch_region: OTT_WATCH_REGION,
      with_watch_monetization_types: OTT_MONETIZATION,
    });
  } catch (error) {
    return [];
  }
}

export async function resolveKeywordIds(input: string): Promise<string | undefined> {
  const keywords = input.trim();
  if (!keywords) return undefined;
  if (/^\d+(?:[,|]\d+)*$/.test(keywords)) return keywords;
  const terms = keywords.split(',').map(term => term.trim()).filter(Boolean).slice(0, 4);
  const matches = await Promise.all(terms.map(async term => {
    const params = new URLSearchParams({ query: term });
    const response = await fetch(`/api/tmdb/3/search/keyword?${params}`);
    if (!response.ok) throw new Error('Could not look up catalog keywords');
    const { results } = await response.json() as { results: { id: number; name: string }[] };
    return (results.find(keyword => keyword.name.toLowerCase() === term.toLowerCase()) ?? results[0])?.id;
  }));
  const ids = matches.filter(id => id !== undefined).join(',');
  return ids || undefined;
}

export async function discoverMovies(options: {
  genreId?: number;
  primaryReleaseYear?: number;
  voteAverageGte?: number;
  keywords?: string;
  with_watch_providers?: string;
  watch_region?: string;
  with_watch_monetization_types?: string;
  with_original_language?: string;
  with_origin_country?: string;
  sort_by?: string;
}, totalPages = 1, startPage = 1): Promise<Movie[]> {
  let allMovies: Movie[] = [];
  for (let page = startPage; page < startPage + totalPages; page++) {
    const params = new URLSearchParams({
      language: 'en-US',
      page: page.toString(),
      sort_by: options.sort_by || 'popularity.desc',
      include_adult: 'false',
    });
    if (options.genreId) params.append('with_genres', options.genreId.toString());
    if (options.primaryReleaseYear) params.append('primary_release_year', options.primaryReleaseYear.toString());
    if (options.voteAverageGte) params.append('vote_average.gte', options.voteAverageGte.toString());
    if (options.keywords) params.append('with_keywords', options.keywords);
    if (options.with_watch_providers) params.append('with_watch_providers', options.with_watch_providers);
    params.append('watch_region', options.watch_region || OTT_WATCH_REGION);
    params.append('with_watch_monetization_types', options.with_watch_monetization_types || OTT_MONETIZATION);
    if (options.with_original_language) params.append('with_original_language', options.with_original_language);
    if (options.with_origin_country) params.append('with_origin_country', options.with_origin_country);

    const url = `/api/tmdb/3/discover/movie?${params.toString()}`;
    const result = await cachedFetch(url);
    if (!result.ok) break;
    allMovies = allMovies.concat(result.data?.results || []);
  }
  return allMovies;
}

export async function discoverTvShows(options: { 
  language?: string; 
  sortBy?: string;
  genreId?: number;
  voteAverageGte?: number;
  firstAirDateYear?: number;
  keywords?: string;
  with_watch_providers?: string;
  watch_region?: string;
  with_watch_monetization_types?: string;
  with_original_language?: string;
  with_origin_country?: string;
}, totalPages = 1, startPage = 1): Promise<TVShow[]> {
  let allTvShows: TVShow[] = [];
  for (let page = startPage; page < startPage + totalPages; page++) {
    const params = new URLSearchParams({
      language: 'en-US',
      page: page.toString(),
      sort_by: options.sortBy || 'popularity.desc',
    });
    if (options.with_original_language) params.append('with_original_language', options.with_original_language);
    if (options.genreId) params.append('with_genres', options.genreId.toString());
    if (options.voteAverageGte) params.append('vote_average.gte', options.voteAverageGte.toString());
    if (options.firstAirDateYear) params.append('first_air_date_year', options.firstAirDateYear.toString());
    if (options.keywords) params.append('with_keywords', options.keywords);
    if (options.with_watch_providers) params.append('with_watch_providers', options.with_watch_providers);
    params.append('watch_region', options.watch_region || OTT_WATCH_REGION);
    params.append('with_watch_monetization_types', options.with_watch_monetization_types || OTT_MONETIZATION);
    if (options.with_origin_country) params.append('with_origin_country', options.with_origin_country);
  
    const url = `/api/tmdb/3/discover/tv?${params.toString()}`;
    const result = await cachedFetch(url);
    if (!result.ok) break;
    allTvShows = allTvShows.concat(result.data?.results || []);
  }
  return allTvShows;
}

export async function getCollection(collectionId: number): Promise<any> {
  const url = `/api/tmdb/3/collection/${collectionId}?language=en-US`;
  try {
    const result = await cachedFetch(url);
    if (!result.ok) return null;
    return result.data;
  } catch (error) {
    return null;
  }
}

export async function getWatchProviders(): Promise<WatchProvider[]> {
  const url = `/api/tmdb/3/watch/providers/movie?language=en-US&watch_region=IN`;
  try {
    const result = await cachedFetch(url);
    if (!result.ok) return [];
    return result.data?.results || [];
  } catch (error) {
    return [];
  }
}

export async function getPopularPeople(): Promise<Person[]> {
  const url = `/api/tmdb/3/person/popular?language=en-US&page=1`;
  try {
    const result = await cachedFetch(url);
    if (!result.ok) return [];
    return result.data?.results || [];
  } catch (error) {
    return [];
  }
}

export async function searchPeople(query: string): Promise<Person[]> {
  const url = `/api/tmdb/3/search/person?query=${encodeURIComponent(query)}&include_adult=false&language=en-US&page=1`;
  try {
    const response = await fetch(url);
    if (!response.ok) return [];
    const data = await response.json();
    return data.results || [];
  } catch (error) {
    return [];
  }
}

export async function getPersonDetails(personId: number): Promise<PersonDetails> {
  const url = `/api/tmdb/3/person/${personId}?append_to_response=movie_credits,images`;
  const response = await fetch(url);
  return response.json();
}

export type WatchlistTitle = Pick<WatchlistRelease, 'id' | 'title' | 'type'>;

export async function getWatchlistRelease(title: WatchlistTitle, signal?: AbortSignal): Promise<WatchlistRelease | null> {
  const params = new URLSearchParams({ language: 'en-US' });
  const url = `/api/tmdb/3/${title.type}/${title.id}?${params}`;
  const response = await fetch(url, { signal });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Could not check the release date');

  const data = await response.json() as {
    release_date?: string;
    first_air_date?: string;
    next_episode_to_air?: { air_date?: string; season_number?: number; episode_number?: number } | null;
  };
  const today = localDate();
  if (title.type === 'movie') {
    return isReleaseDate(data.release_date) && data.release_date >= today ? { ...title, date: data.release_date } : null;
  }
  const episode = data.next_episode_to_air;
  if (episode && isReleaseDate(episode.air_date) && episode.air_date >= today) {
    const label = episode.season_number !== undefined && episode.episode_number !== undefined
      ? `Season ${episode.season_number}, episode ${episode.episode_number}` : 'Next episode';
    return { ...title, date: episode.air_date, episode: label };
  }
  return isReleaseDate(data.first_air_date) && data.first_air_date >= today ? { ...title, date: data.first_air_date } : null;
}

export function getPosterUrl(path: string | null, size: 'w342' | 'w500' | 'w780' = 'w500') {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}

export function getBackdropUrl(path: string | null, size: 'w780' | 'w1280' | 'original' = 'original') {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}

export function getLogoUrl(path: string | null) {
  return path ? `${TMDB_IMAGE_BASE_URL_LOGO}${path}` : null;
}
