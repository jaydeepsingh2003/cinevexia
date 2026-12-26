import { NextRequest, NextResponse } from 'next/server';
import { rateLimit } from '@/lib/public-rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const IMDB_ID_PATTERN = /^tt\d{6,10}$/;

export interface ExternalRatingsData {
  imdbId: string;
  imdbRating: string | null;
  imdbVotes: string | null;
  rottenTomatoes: string | null;
  metascore: string | null;
  awards: string | null;
  rated: string | null;
}

interface CacheEntry {
  status: number;
  body: string;
  expires: number;
  staleUntil: number;
}

const cache = new Map<string, CacheEntry>();
const running = new Map<string, Promise<CacheEntry>>();
const MAX_CACHE = 2_048;
const TTL_MS = 24 * 60 * 60 * 1_000; // 24 hours
const SWR_MS = 7 * 24 * 60 * 60 * 1_000; // 7 days

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

function cleanValue(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return !trimmed || trimmed === 'N/A' ? null : trimmed;
}

async function fetchOmdb(imdbId: string, apiKey: string): Promise<CacheEntry> {
  const url = new URL('https://www.omdbapi.com/');
  url.searchParams.set('i', imdbId);
  url.searchParams.set('apikey', apiKey);

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(8_000),
    cache: 'no-store',
  });

  if (!response.ok) {
    return {
      status: 502,
      body: JSON.stringify({ error: 'Ratings temporarily unavailable.' }),
      expires: 0,
      staleUntil: 0,
    };
  }

  const raw = await response.json() as {
    Response?: string;
    imdbRating?: string;
    imdbVotes?: string;
    Metascore?: string;
    Awards?: string;
    Rated?: string;
    Ratings?: Array<{ Source?: string; Value?: string }>;
  };

  if (raw.Response === 'False') {
    return {
      status: 404,
      body: JSON.stringify({ error: 'Ratings not found for this title.' }),
      expires: Date.now() + 6 * 60 * 60 * 1_000,
      staleUntil: 0,
    };
  }

  const rtEntry = Array.isArray(raw.Ratings)
    ? raw.Ratings.find(item => item?.Source === 'Rotten Tomatoes')
    : undefined;

  const data: ExternalRatingsData = {
    imdbId,
    imdbRating: cleanValue(raw.imdbRating),
    imdbVotes: cleanValue(raw.imdbVotes),
    rottenTomatoes: cleanValue(rtEntry?.Value),
    metascore: cleanValue(raw.Metascore),
    awards: cleanValue(raw.Awards),
    rated: cleanValue(raw.Rated),
  };

  const now = Date.now();
  return {
    status: 200,
    body: JSON.stringify(data),
    expires: now + TTL_MS,
    staleUntil: now + TTL_MS + SWR_MS,
  };
}

export async function GET(request: NextRequest) {
  if (request.headers.get('sec-fetch-site') === 'cross-site' || request.headers.get('sec-fetch-mode') === 'navigate') {
    return error('Use Cinevexia to view ratings.', 403);
  }

  const limit = rateLimit(request, 'ratings-requests', 12_000, 180);
  if (limit) return limit;

  const apiKey = process.env.OMDB_API_KEY;
  if (!apiKey) return error('Ratings service is not configured.', 503);

  const imdbId = request.nextUrl.searchParams.get('imdbId')?.trim() ?? '';
  if (!IMDB_ID_PATTERN.test(imdbId)) {
    return error('Invalid IMDb identifier.', 400);
  }

  const now = Date.now();
  const cached = cache.get(imdbId);
  let result = cached;
  let cacheHeader = 'HIT';

  if (!result || result.expires <= now) {
    cacheHeader = 'MISS';
    let task = running.get(imdbId);
    if (!task) {
      task = fetchOmdb(imdbId, apiKey);
      running.set(imdbId, task);
    }
    try {
      const fresh = await task;
      if (fresh.status === 200 || fresh.status === 404) {
        result = fresh;
        if (cache.size >= MAX_CACHE) {
          for (const [key, entry] of cache) {
            if (entry.staleUntil <= now && entry.expires <= now) cache.delete(key);
          }
          if (cache.size >= MAX_CACHE) {
            const oldest = cache.keys().next().value;
            if (oldest !== undefined) cache.delete(oldest);
          }
        }
        cache.set(imdbId, fresh);
      } else if (cached && cached.staleUntil > now) {
        result = cached;
        cacheHeader = 'STALE';
      } else {
        result = fresh;
      }
    } catch {
      if (cached && cached.staleUntil > now) {
        result = cached;
        cacheHeader = 'STALE';
      } else {
        return error('Ratings temporarily unavailable.', 502);
      }
    } finally {
      running.delete(imdbId);
    }
  }

  return new NextResponse(result.body, {
    status: result.status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': result.status === 200
        ? 'public, s-maxage=86400, stale-while-revalidate=604800'
        : 'public, s-maxage=3600',
      'X-Cache': cacheHeader,
    },
  });
}
