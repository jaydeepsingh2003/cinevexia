'use client';

import { use, useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Check, Copy, Trophy } from 'lucide-react';
import { getPosterUrl } from '@/lib/tmdb.client';

interface PartyView {
  title: string;
  choices: { id: number; title: string; posterPath: string | null }[];
  closesAt: number;
  closed: boolean;
  isHost: boolean;
  myVote: number | null;
  totalVotes: number;
  tallies: { id: number; votes: number }[] | null;
}

export default function PartyRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <PartyRoom key={id} id={id} />;
}

function PartyRoom({ id }: { id: string }) {
  const [party, setParty] = useState<PartyView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [working, setWorking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [invite, setInvite] = useState('');
  const requestEpoch = useRef(0);
  const endpoint = `/api/watch-party/${encodeURIComponent(id)}`;

  const refresh = useCallback(async (signal?: AbortSignal) => {
    const epoch = requestEpoch.current;
    try {
      const response = await fetch(endpoint, { cache: 'no-store', signal });
      const data = await response.json();
      if (signal?.aborted || epoch !== requestEpoch.current) return;
      if (!response.ok) { setError(data.error || 'Could not load this party.'); return; }
      setParty(data);
    } catch {
      if (!signal?.aborted && epoch === requestEpoch.current) setError('Could not reach the party. Please try again.');
    } finally {
      if (!signal?.aborted && epoch === requestEpoch.current) setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    // Keep the private link out of referrers when the page requests poster art.
    setInvite(new URL(`/watch-party/${id}`, window.location.origin).href);
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, [id, refresh]);

  useEffect(() => {
    if (!party || party.closed || working) return;
    const controller = new AbortController();
    const timer = window.setInterval(() => {
      if (!document.hidden) void refresh(controller.signal);
    }, 5_000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [party?.closed, !!party, refresh, working]);

  async function change(action: { action: 'vote'; choice: number } | { action: 'close' }) {
    setWorking(true);
    setError('');
    requestEpoch.current++;
    try {
      const response = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(action),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Could not update the vote.');
        if (response.status === 409) void refresh();
        return;
      }
      setParty(data);
    } catch {
      setError('Could not reach the party. Please try again.');
    } finally {
      setWorking(false);
    }
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(invite);
      setCopied(true);
    } catch {
      setError('Copy the invite URL from the field below.');
    }
  }

  const highest = Math.max(0, ...(party?.tallies?.map(choice => choice.votes) ?? []));
  const winners = party?.closed && highest > 0
    ? party.choices.filter(choice => party.tallies?.some(tally => tally.id === choice.id && tally.votes === highest))
    : [];

  return (
    <div className="cinema-container catalog-page">
      <Link href="/watch-party" className="catalog-heading-link">Watch Party Vote</Link>
      <header className="catalog-header"><div><h1 className="cinema-page-title">{party?.title || 'Watch Party'}</h1>
        {party && <p>{party.closed ? 'Voting closed' : `Voting closes ${new Date(party.closesAt).toLocaleString()}`} · {party.totalVotes} {party.totalVotes === 1 ? 'vote' : 'votes'}</p>}
      </div></header>
      {error && <p role="alert" className="mb-4 text-sm text-red-300">{error}</p>}
      {loading && <p role="status" className="text-sm text-slate-300">Loading the shortlist…</p>}
      {party && (
        <div className="space-y-5">
          <div className="catalog-panel flex flex-wrap items-end gap-2">
            <label className="catalog-field min-w-0 flex-1">Private invite link<input className="catalog-input" readOnly value={invite}
              onFocus={event => event.target.select()} /></label>
            <button type="button" className="cinema-button cinema-button-secondary" onClick={copyInvite}>
              <Copy size={16} aria-hidden="true" /> {copied ? 'Copied' : 'Copy link'}
            </button>
            {party.isHost && !party.closed && <button type="button" disabled={working} onClick={() => change({ action: 'close' })}
              className="cinema-button cinema-button-primary">Close voting and reveal</button>}
          </div>
          {party.closed && (
            <div className="catalog-panel flex items-center gap-3" role="status"><Trophy size={22} className="text-[#ff6672]" aria-hidden="true" />
              {winners.length ? <div><p className="font-semibold">{winners.length === 1 ? 'Winning movie' : 'Tied for first'}</p>
                <p>{winners.map(movie => movie.title).join(' · ')}</p></div> : <p>No votes were cast.</p>}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {party.choices.map(choice => {
              const poster = getPosterUrl(choice.posterPath);
              const selected = party.myVote === choice.id;
              const votes = party.tallies?.find(item => item.id === choice.id)?.votes;
              return (
                <article key={choice.id} className="overflow-hidden rounded-lg border border-white/10 bg-[#19191d]">
                  <div className="relative aspect-[2/3] bg-white/5">
                    {poster && <Image src={poster} alt="" fill className="object-cover" sizes="(max-width: 639px) 44vw, 17vw" referrerPolicy="no-referrer" unoptimized />}
                  </div>
                  <div className="space-y-2 p-3">
                    <p className="text-sm font-semibold">{choice.title}</p>
                    {party.closed ? <p className="text-sm text-slate-300">{votes ?? 0} {votes === 1 ? 'vote' : 'votes'}</p>
                      : <button type="button" aria-pressed={selected} aria-label={`Vote for ${choice.title}`} disabled={working}
                        className="cinema-button cinema-button-secondary min-h-9 w-full px-2 py-1 aria-pressed:border-primary"
                        onClick={() => change({ action: 'vote', choice: choice.id })}>
                        {selected && <Check size={15} aria-hidden="true" />} {selected ? 'Voted' : 'Vote'}
                      </button>}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
