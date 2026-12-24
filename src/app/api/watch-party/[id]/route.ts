import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { rateLimit, readLimitedJson } from '@/lib/public-rate-limit';
import {
  changeParty, makeToken, ownerCookie, partyResponse, partyView, readParty, sameOrigin, setPartyCookie, voterCookie, voterFrom,
} from '@/lib/watch-party-store';

export const runtime = 'nodejs';
type RoomParams = { params: Promise<{ id: string }> };
const changeSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('vote'), choice: z.number().int().positive() }),
  z.object({ action: z.literal('close') }),
]);

export async function GET(request: NextRequest, context: RoomParams) {
  const { id } = await context.params;
  const limit = rateLimit(request, 'party-read', 6_000, 120);
  if (limit) return limit;
  if (request.headers.get('sec-fetch-site') === 'cross-site') return partyResponse({ error: 'Use the party page to view the vote.' }, 403);
  const party = await readParty(id);
  if (!party) return partyResponse({ error: 'This party link is no longer available.' }, 404);
  const existingVoter = voterFrom(request);
  const voter = existingVoter ?? makeToken();
  const response = partyResponse(partyView(party, request, voter));
  if (!existingVoter) setPartyCookie(response, request, voterCookie, voter);
  return response;
}

export async function POST(request: NextRequest, context: RoomParams) {
  const { id } = await context.params;
  if (!sameOrigin(request)) return partyResponse({ error: 'Use the party page to vote.' }, 403);
  const limit = rateLimit(request, 'party-vote', 3_000, 60);
  if (limit) return limit;
  const input = changeSchema.safeParse(await readLimitedJson(request, 512));
  if (!input.success) return partyResponse({ error: 'Choose a movie from the shortlist.' }, 400);
  const voter = voterFrom(request);
  const action = input.data;
  if (action.action === 'vote' && !voter) return partyResponse({ error: 'Refresh the party page before voting.' }, 409);

  const result = await changeParty(id, party => {
    if (action.action === 'close') {
      if (request.cookies.get(ownerCookie(id))?.value !== party.owner) {
        return partyResponse({ error: 'Only the host can close voting.' }, 403);
      }
      party.closesAt = Math.min(party.closesAt, Date.now());
    } else {
      if (Date.now() >= party.closesAt) return partyResponse({ error: 'Voting has already closed.' }, 409);
      if (!party.choices.some(choice => choice.id === action.choice)) return partyResponse({ error: 'Choose a movie from this party.' }, 400);
      party.votes[voter!] = action.choice;
    }
    return partyResponse(partyView(party, request, voter));
  });
  return result ?? partyResponse({ error: 'This party link is no longer available.' }, 404);
}
