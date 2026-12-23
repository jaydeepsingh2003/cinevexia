
// src/lib/tmdb.ts

const TMDB_IMAGE_BASE_URL_POSTER = 'https://image.tmdb.org/t/p/w500';
const TMDB_IMAGE_BASE_URL_BACKDROP = 'https://image.tmdb.org/t/p/w1280';

export interface Movie {
  id: number;
  popularity?: number;
  vote_count?: number;
  title: string;
  poster_path: string | null;
  overview: string;
  backdrop_path: string | null;
  trailerUrl?: string;
  release_date: string;
  vote_average: number;
  status: string;
}

export interface TVShow {
  id: number;
  popularity?: number;
  name: string;
  poster_path: string | null;
  overview: string;
  backdrop_path: string | null;
  trailerUrl?: string;
  first_air_date: string;
  vote_average: number;
}

export interface Person {
    id: number;
    name: string;
    profile_path: string | null;
    known_for_department: string;
    popularity: number;
}

export interface CastMember {
    id: number;
    name: string;
    character: string;
    profile_path: string | null;
    credit_id: string;
}

export interface CrewMember {
    id: number;
    name: string;
    job: string;
    profile_path: string | null;
    credit_id: string;
}

export interface Review {
    author: string;
    content: string;
    id: string;
    author_details: {
        avatar_path: string | null;
        rating: number | null;
    };
}

export interface WatchProvider {
    logo_path: string;
    provider_id: number;
    provider_name: string;
}

export interface MovieDetails extends Movie {
    genres: { id: number; name: string }[];
    runtime: number;
    tagline: string;
    vote_average: number;
    credits: {
        cast: CastMember[];
        crew: CrewMember[];
    };
    videos: {
        results: TmdbVideo[];
    };
    reviews: {
        results: Review[];
    };
    'watch/providers': {
        results: {
            [countryCode: string]: {
                link: string;
                flatrate?: WatchProvider[];
                rent?: WatchProvider[];
                buy?: WatchProvider[];
            }
        }
    };
    similar: {
        results: Movie[];
    };
}

export interface TVShowDetails extends TVShow {
    genres: { id: number; name: string }[];
    number_of_seasons: number;
    number_of_episodes: number;
    tagline: string;
    in_production: boolean;
    last_air_date: string | null;
    created_by: {
        id: number;
        credit_id: string;
        name: string;
        profile_path: string | null;
    }[];
    networks: {
        id: number;
        name: string;
        logo_path: string | null;
        origin_country: string;
    }[];
    credits: {
        cast: CastMember[];
        crew: CrewMember[];
    };
    videos: {
        results: TmdbVideo[];
    };
    'watch/providers': {
        results: {
            [countryCode: string]: {
                link: string;
                flatrate?: WatchProvider[];
            }
        }
    };
    similar: {
        results: TVShow[];
    };
    seasons: TVSeason[];
    external_ids: {
        imdb_id: string | null;
        tvdb_id: number | null;
        facebook_id: string | null;
        instagram_id: string | null;
        twitter_id: string | null;
    };
}

export interface TVSeason {
    id: number;
    name: string;
    overview: string;
    air_date: string;
    season_number: number;
    episode_count: number;
    poster_path: string | null;
}

export interface PersonDetails {
    id: number;
    name: string;
    biography: string;
    profile_path: string | null;
    birthday: string | null;
    deathday: string | null;
    place_of_birth: string | null;
    known_for_department: string;
    images: {
        profiles: { file_path: string }[];
    };
    movie_credits: {
        cast: (Movie & { credit_id: string })[];
        crew: (Movie & { credit_id: string })[];
    };
}


export interface TmdbVideo {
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
  const { fetchTmdb } = await import('./tmdb-server');
  try {
    const response = await fetchTmdb('/3/search/movie', new URLSearchParams({
      query: query.slice(0, 120), include_adult: 'false', language: 'en-US', page: '1',
    }));
    return response.ok ? (await response.json()).results ?? [] : [];
  } catch {
    return [];
  }
}

export async function getMovieVideos(movieId: number): Promise<TmdbVideo[]> {
  if (!Number.isSafeInteger(movieId) || movieId < 1) return [];
  const { fetchTmdb } = await import('./tmdb-server');
  try {
    const response = await fetchTmdb(`/3/movie/${movieId}/videos`, new URLSearchParams({ language: 'en-US' }));
    return response.ok ? (await response.json()).results ?? [] : [];
  } catch {
    return [];
  }
}

export function getPosterUrl(path: string | null) {
  return path ? `${TMDB_IMAGE_BASE_URL_POSTER}${path}` : null;
}

export function getBackdropUrl(path: string | null) {
    return path ? `${TMDB_IMAGE_BASE_URL_BACKDROP}${path}` : null;
}
