import 'server-only';

const ORIGIN = 'https://api.tmdb.org';

export async function fetchTmdb(path: string, params: URLSearchParams) {
  const key = process.env.TMDB_API_KEY;
  const token = process.env.TMDB_ACCESS_TOKEN;
  if (!key && !token) throw new Error('TMDB credentials are not configured');
  const url = new URL(path, ORIGIN);
  if (url.origin !== ORIGIN || !url.pathname.startsWith('/3/')) throw new Error('Invalid TMDB path');
  url.search = params.toString();
  const headers = new Headers({ Accept: 'application/json' });
  if (key) url.searchParams.set('api_key', key);
  else headers.set('Authorization', `Bearer ${token}`);
  return fetch(url, { headers, redirect: 'error', signal: AbortSignal.timeout(15_000), cache: 'no-store' });
}
