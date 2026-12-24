import 'server-only';
import type { NextRequest } from 'next/server';
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { isIP } from 'node:net';

interface Bucket { count: number; expires: number }
const state = globalThis as typeof globalThis & { cinevexiaRateBuckets?: Map<string, Bucket> };
const buckets = state.cinevexiaRateBuckets ??= new Map();
const WINDOW_MS = 60_000;
const MAX_BUCKETS = 20_000;

function pruneExpired(now: number) {
  for (const [id, bucket] of buckets) {
    if (bucket.expires <= now) buckets.delete(id);
  }
}

function spend(key: string, limit: number, now: number) {
  const active = buckets.get(key);
  if (active && active.expires > now) {
    if (active.count >= limit) return Math.ceil((active.expires - now) / 1_000);
    active.count++;
    return 0;
  }
  if (buckets.size >= MAX_BUCKETS) {
    pruneExpired(now);
    // Evict oldest entries rather than locking out legitimate new visitors.
    if (buckets.size >= MAX_BUCKETS) {
      const oldest = buckets.keys().next().value;
      if (oldest !== undefined) buckets.delete(oldest);
    }
  }
  buckets.set(key, { count: 1, expires: now + WINDOW_MS });
  return 0;
}

export function rateLimit(request: { headers: Pick<Headers, 'get'> }, scope: string, globalLimit: number, clientLimit?: number) {
  const now = Date.now();
  let retryAfter = spend(scope, globalLimit, now);
  // Only use a client IP when the operator's proxy overwrites this header and is the sole ingress.
  if (!retryAfter && clientLimit && process.env.CINEVEXIA_TRUST_PROXY === '1') {
    const ip = request.headers.get('x-real-ip')?.trim();
    if (ip && isIP(ip)) retryAfter = spend(`${scope}:ip:${ip}`, clientLimit, now);
  }
  return retryAfter ? NextResponse.json({ error: 'Too many requests. Please try again shortly.' }, {
    status: 429,
    headers: { 'Retry-After': String(retryAfter), 'Cache-Control': 'no-store' },
  }) : null;
}

export async function readLimitedJson(request: NextRequest, maxBytes: number): Promise<unknown> {
  if (request.headers.get('content-type')?.split(';')[0]?.trim() !== 'application/json') return null;
  const length = Number(request.headers.get('content-length'));
  if (length > maxBytes || !request.body) return null;

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let bytes = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > maxBytes) {
        void reader.cancel().catch(() => {});
        return null;
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function assertPublicAiBudget() {
  const response = rateLimit({ headers: await headers() }, 'public-ai', 120, 12);
  if (response) throw new Error('Suggestions are busy. Try again in a minute.');
}
