import { NextRequest, NextResponse } from 'next/server';
import { rateLimit } from '@/lib/public-rate-limit';
import { fetchTmdb } from '@/lib/tmdb-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ID = '[1-9]\\d{0,9}';
const routePattern = new RegExp(
  `^3/(?:search/(?:movie|tv|person|keyword)|discover/(?:movie|tv)|movie/(?:popular|now_playing|upcoming|${ID}(?:/videos)?)|tv/(?:airing_today|on_the_air|popular|top_rated|${ID}(?:/videos)?)|trending/movie/(?:day|week)|collection/${ID}|watch/providers/movie|person/(?:popular|${ID}))$`,
);
const locale = /^[a-z]{2,3}(?:-[A-Z]{2})?$/;
const idList = /^[1-9]\d{0,9}(?:[|,][1-9]\d{0,9}){0,7}$/;
const sorts = new Set([
  'popularity.desc', 'vote_average.desc', 'primary_release_date.desc', 'first_air_date.desc',
  'revenue.desc', 'vote_count.desc',
]);
const movieAppend = new Set(['credits', 'videos', 'keywords', 'reviews', 'watch/providers', 'similar']);
const tvAppend = new Set(['credits', 'videos', 'keywords', 'watch/providers', 'similar', 'external_ids']);
const peopleAppend = new Set(['movie_credits', 'images']);

interface CatalogResult { status: number; body: string; expires: number; staleUntil: number }
const cache = new Map<string, CatalogResult>();
const running = new Map<string, Promise<CatalogResult>>();
const MAX_CACHE_ENTRIES = 2_048;
const MAX_INFLIGHT = 128;

function validParam(path: string, name: string, value: string) {
  switch (name) {
    case 'query': return path.startsWith('3/search/') && value.trim().length > 0 && value.length <= 120;
    case 'language': return locale.test(value);
    case 'page': return /^\d{1,2}$/.test(value) && Number(value) >= 1 && Number(value) <= 20;
    case 'include_adult': return value === 'false';
    case 'region':
    case 'watch_region':
    case 'with_origin_country': return /^[A-Z]{2}$/.test(value);
    case 'with_original_language': return /^[a-z]{2,3}$/.test(value);
    case 'with_genres':
    case 'with_keywords':
    case 'with_watch_providers': return idList.test(value);
    case 'with_watch_monetization_types': return /^(?:flatrate|free|ads|rent|buy)(?:[|,](?:flatrate|free|ads|rent|buy)){0,4}$/.test(value);
    case 'primary_release_year':
    case 'first_air_date_year': return /^\d{4}$/.test(value) && Number(value) >= 1870 && Number(value) <= 2100;
    case 'vote_average.gte': return /^(?:[0-9](?:\.\d)?|10(?:\.0)?)$/.test(value);
    case 'sort_by': return sorts.has(value);
    case 'append_to_response': {
      const allowed = /^3\/movie\/\d+$/.test(path) ? movieAppend
        : /^3\/tv\/\d+$/.test(path) ? tvAppend
          : /^3\/person\/\d+$/.test(path) ? peopleAppend : undefined;
      const parts = value.split(',');
      return !!allowed && parts.length <= allowed.size && new Set(parts).size === parts.length && parts.every(part => allowed.has(part));
    }
    default: return false;
  }
}

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function load(path: string, params: URLSearchParams): Promise<CatalogResult> {
  const response = await fetchTmdb('/' + path, params);
  if (!response.ok) return {
    status: response.status === 404 ? 404 : 502,
    body: JSON.stringify({ error: response.status === 404 ? 'Title not found.' : 'Catalog temporarily unavailable.' }),
    expires: 0,
    staleUntil: 0,
  };
  const now = Date.now();
  const isSearch = path.startsWith('3/search/');
  const ttl = isSearch ? 120_000 : 300_000;
  const swr = isSearch ? 300_000 : 900_000;
  return {
    status: 200,
    body: JSON.stringify(await response.json()),
    expires: now + ttl,
    staleUntil: now + ttl + swr,
  };
}

function cacheControlFor(path: string, status: number) {
  if (status !== 200) return 'no-store';
  return path.startsWith('3/search/')
    ? 'public, s-maxage=120, stale-while-revalidate=300'
    : 'public, s-maxage=300, stale-while-revalidate=900';
}

export async function GET(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  if (request.headers.get('sec-fetch-site') === 'cross-site' || request.headers.get('sec-fetch-mode') === 'navigate') {
    return error('Use the Cinevexia catalog to browse titles.', 403);
  }
  const limit = rateLimit(request, 'catalog-requests', 12_000, 240);
  if (limit) return limit;

  const { path: segments } = await context.params;
  if (segments.some(segment => !/^[a-zA-Z0-9_]+$/.test(segment))) return error('Catalog route not found.', 404);
  const path = segments.join('/');
  if (!routePattern.test(path)) return error('Catalog route not found.', 404);
  if (request.nextUrl.search.length > 760) return error('Catalog query is too long.', 400);

  const params = new URLSearchParams();
  for (const [name, value] of request.nextUrl.searchParams) {
    if (params.has(name) || !validParam(path, name, value)) return error('Invalid catalog filter.', 400);
    params.set(name, name === 'query' ? value.trim() : value);
  }
  if (/^3\/(search\/(movie|tv)|discover\/(movie|tv))$/.test(path)) params.set('include_adult', 'false');
  if (params.has('append_to_response')) params.set('append_to_response', params.get('append_to_response')!.split(',').sort().join(','));
  params.sort();

  const now = Date.now();
  const key = path + '?' + params.toString();
  const cached = cache.get(key);
  let result = cached;
  let cacheHeader = 'HIT';

  if (!result || result.expires <= now) {
    cacheHeader = 'MISS';
    let task = running.get(key);
    if (!task) {
      if (running.size >= MAX_INFLIGHT) {
        if (cached && cached.staleUntil > now) {
          return new NextResponse(cached.body, {
            status: 200,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': cacheControlFor(path, 200),
              'X-Cache': 'STALE',
            },
          });
        }
        return NextResponse.json({ error: 'The catalog is busy.' }, {
          status: 429, headers: { 'Retry-After': '2', 'Cache-Control': 'no-store' },
        });
      }
      const upstreamLimit = rateLimit(request, 'catalog-upstream', 3_000, 120);
      if (upstreamLimit) {
        if (cached && cached.staleUntil > now) {
          return new NextResponse(cached.body, {
            status: 200,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': cacheControlFor(path, 200),
              'X-Cache': 'STALE',
            },
          });
        }
        return upstreamLimit;
      }
      task = load(path, params);
      running.set(key, task);
    }
    try {
      const fresh = await task;
      if (fresh.status === 200) {
        result = fresh;
        if (cache.size >= MAX_CACHE_ENTRIES) {
          for (const [entryKey, entry] of cache) {
            if (entry.staleUntil <= now) cache.delete(entryKey);
          }
          if (cache.size >= MAX_CACHE_ENTRIES) {
            const oldest = cache.keys().next().value;
            if (oldest !== undefined) cache.delete(oldest);
          }
        }
        cache.set(key, fresh);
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
        return error('Catalog temporarily unavailable.', 502);
      }
    } finally {
      running.delete(key);
    }
  } else {
    // Refresh insertion order for basic LRU behavior.
    cache.delete(key);
    cache.set(key, result);
  }
  return new NextResponse(result.body, {
    status: result.status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControlFor(path, result.status),
      'X-Cache': cacheHeader,
    },
  });
}
