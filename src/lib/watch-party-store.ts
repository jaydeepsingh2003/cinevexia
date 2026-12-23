import 'server-only';
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { NextRequest, NextResponse } from 'next/server';

export const tokenPattern = /^[a-f0-9]{32}$/;
const directory = join(process.cwd(), '.cinevexia-data', 'watch-parties');
const cookiePath = '/api/watch-party';
const day = 86_400_000;

export const createPartySchema = z.object({
  title: z.string().trim().min(1).max(80),
  minutes: z.union([z.literal(15), z.literal(60), z.literal(1440)]),
  choices: z.array(z.object({
    id: z.number().int().positive().max(2_147_483_647),
    title: z.string().trim().min(1).max(240),
    posterPath: z.string().regex(/^\/[a-zA-Z0-9_-]+\.(?:jpg|png|webp)$/i).max(100).nullable(),
  })).min(2).max(6).refine(choices => new Set(choices.map(choice => choice.id)).size === choices.length, 'Choose different movies'),
});

type NewParty = z.infer<typeof createPartySchema>;
export type Party = Omit<NewParty, 'minutes'> & {
  id: string;
  owner: string;
  closesAt: number;
  votes: Record<string, number>;
};

const queueState = globalThis as typeof globalThis & { watchPartyWrites?: Map<string, Promise<unknown>> };
const writes = queueState.watchPartyWrites ??= new Map();

export function makeToken() {
  return randomBytes(16).toString('hex');
}

function partyFile(id: string) {
  return join(directory, `${id}.json`);
}

export async function readParty(id: string): Promise<Party | null> {
  if (!tokenPattern.test(id)) return null;
  try {
    const party = JSON.parse(await readFile(partyFile(id), 'utf8')) as Party;
    return party.closesAt + 7 * day < Date.now() ? null : party;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

async function writeParty(party: Party) {
  const file = partyFile(party.id);
  const temporary = `${file}.${makeToken()}.tmp`;
  await writeFile(temporary, JSON.stringify(party), { flag: 'wx' });
  await rename(temporary, file);
}

export async function createParty(input: NewParty) {
  await mkdir(directory, { recursive: true });
  const { minutes, ...details } = input;
  const party: Party = { ...details, id: makeToken(), owner: makeToken(), closesAt: Date.now() + minutes * 60_000, votes: {} };
  await writeParty(party);
  return party;
}

export async function changeParty(id: string, change: (party: Party) => NextResponse): Promise<NextResponse | null> {
  if (!tokenPattern.test(id)) return null;
  const next = (writes.get(id) ?? Promise.resolve()).catch(() => {}).then(async () => {
    const party = await readParty(id);
    if (!party) return null;
    const result = change(party);
    if (result.ok) await writeParty(party);
    return result;
  });
  writes.set(id, next);
  try {
    return await next;
  } finally {
    if (writes.get(id) === next) writes.delete(id);
  }
}

export function ownerCookie(id: string) {
  return `cinevexia-party-${id}`;
}

export const voterCookie = 'cinevexia-party-voter';

export function setPartyCookie(response: NextResponse, request: NextRequest, name: string, value: string) {
  response.cookies.set(name, value, {
    httpOnly: true, sameSite: 'lax', secure: request.nextUrl.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https', path: cookiePath, maxAge: 8 * 86400,
  });
}

export function voterFrom(request: NextRequest) {
  const value = request.cookies.get(voterCookie)?.value;
  return value && tokenPattern.test(value) ? value : undefined;
}

export function partyView(party: Party, request: NextRequest, voter = voterFrom(request)) {
  const votes = Object.values(party.votes);
  const closed = Date.now() >= party.closesAt;
  const tallies = closed ? party.choices.map(choice => ({ id: choice.id, votes: votes.filter(id => id === choice.id).length })) : null;
  return {
    id: party.id,
    title: party.title,
    choices: party.choices,
    closesAt: party.closesAt,
    closed,
    isHost: request.cookies.get(ownerCookie(party.id))?.value === party.owner,
    myVote: voter ? party.votes[voter] ?? null : null,
    totalVotes: votes.length,
    tallies,
  };
}

export function partyResponse(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' } });
}

export function sameOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (!origin || !host) return false;
  try {
    const url = new URL(origin);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.host === host;
  } catch {
    return false;
  }
}
