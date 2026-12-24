import type { NextRequest } from 'next/server';
import { rateLimit, readLimitedJson } from '@/lib/public-rate-limit';
import { createParty, createPartySchema, ownerCookie, partyResponse, sameOrigin, setPartyCookie } from '@/lib/watch-party-store';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return partyResponse({ error: 'Open Cinevexia to create a party.' }, 403);
  const limit = rateLimit(request, 'party-create', 600, 12);
  if (limit) return limit;
  const data = createPartySchema.safeParse(await readLimitedJson(request, 6_144));
  if (!data.success) return partyResponse({ error: 'Enter a party name and choose two to six different movies.' }, 400);
  const party = await createParty(data.data);
  const response = partyResponse({ id: party.id }, 201);
  setPartyCookie(response, request, ownerCookie(party.id), party.owner);
  return response;
}
