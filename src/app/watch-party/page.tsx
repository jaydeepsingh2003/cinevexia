'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Check, Search, Users } from 'lucide-react';
import { getPosterUrl, getTrendingMovies, searchMovies } from '@/lib/tmdb.client';
import type { Movie } from '@/lib/tmdb';

export default function WatchPartyPage() {
  const router = useRouter();
  const [title, setTitle] = useState('Movie night');
  const [minutes, setMinutes] = useState(60);
  const [query, setQuery] = useState('');
  const [movies, setMovies] = useState<Movie[]>([]);
  const [choices, setChoices] = useState<Movie[]>([]);
  const [searching, setSearching] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getTrendingMovies('week')
      .then(results => { if (active) setMovies((results ?? []).slice(0, 12)); })
      .catch(() => { if (active) setError('Trending movies couldn’t load. Search for a title to get started.'); })
      .finally(() => { if (active) setSearching(false); });
    return () => { active = false; };
  }, []);

  async function findMovies(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!query.trim() || searching) return;
    setSearching(true);
    setError('');
    try {
      setMovies((await searchMovies(query.trim())).slice(0, 12));
    } catch {
      setError('Movie search is unavailable. Try again.');
    } finally {
      setSearching(false);
    }
  }

  async function create() {
    if (choices.length < 2 || !title.trim() || creating) return;
    setCreating(true);
    setError('');
    try {
      const response = await fetch('/api/watch-party', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, minutes, choices: choices.map(movie => ({
          id: movie.id, title: movie.title, posterPath: movie.poster_path,
        })) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not create the party.');
      router.push(`/watch-party/${result.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the party.');
      setCreating(false);
    }
  }

  return (
    <div className="cinema-container catalog-page">
      <header className="catalog-header"><div><h1 className="cinema-page-title">Watch Party Vote</h1>
        <p>Pick two to six movies, then share a private link so friends can vote.</p></div></header>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
        <section className="catalog-panel" aria-label="Choose movies">
          <form className="mb-4 flex flex-wrap items-end gap-2" onSubmit={findMovies}>
            <label className="catalog-field min-w-0 flex-1">Search for movies
              <input className="catalog-input" value={query} onChange={event => setQuery(event.target.value)} maxLength={120} placeholder="Search by title" />
            </label>
            <button type="submit" className="cinema-button cinema-button-secondary" disabled={searching || !query.trim()}>
              <Search size={16} aria-hidden="true" /> Search
            </button>
          </form>
          {searching ? <p role="status" className="text-sm text-slate-300">Loading movies…</p>
            : <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {movies.map(movie => {
                const selected = choices.some(choice => choice.id === movie.id);
                const poster = getPosterUrl(movie.poster_path);
                return (
                  <button key={movie.id} type="button" aria-pressed={selected} disabled={!selected && choices.length >= 6}
                    className="flex min-w-0 items-center gap-2 rounded-lg border border-white/10 bg-black/20 p-2 text-left text-sm hover:border-primary disabled:opacity-40 aria-pressed:border-primary aria-pressed:bg-primary/10"
                    onClick={() => setChoices(previous => selected ? previous.filter(choice => choice.id !== movie.id) : [...previous, movie])}>
                    {poster && <Image src={poster} alt="" width={31} height={47} className="rounded" unoptimized />}
                    <span className="min-w-0 flex-1 break-words">{movie.title}</span>
                    {selected && <Check size={16} className="shrink-0 text-primary" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>}
          {!searching && movies.length === 0 && <p className="text-sm text-slate-300">No matching movies.</p>}
        </section>
        <section className="catalog-panel space-y-4" aria-label="Party settings">
          <label className="catalog-field">Party name<input className="catalog-input" value={title} maxLength={80} onChange={event => setTitle(event.target.value)} /></label>
          <label className="catalog-field">Voting closes
            <select className="catalog-input" value={minutes} onChange={event => setMinutes(Number(event.target.value))}>
              <option value="15">In 15 minutes</option><option value="60">In one hour</option><option value="1440">In 24 hours</option>
            </select>
          </label>
          <div className="space-y-2">
            <p className="text-sm font-semibold">Shortlist ({choices.length}/6)</p>
            {choices.length === 0 && <p className="text-sm text-slate-300">Choose movies to put to a vote.</p>}
            {choices.map(movie => <button key={movie.id} type="button" className="cinema-filter mr-1"
              aria-label={`Remove ${movie.title} from shortlist`} onClick={() => setChoices(previous => previous.filter(choice => choice.id !== movie.id))}>{movie.title} ×</button>)}
          </div>
          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
          <button type="button" className="cinema-button cinema-button-primary" onClick={create} disabled={creating || choices.length < 2 || !title.trim()}>
            <Users size={17} aria-hidden="true" /> {creating ? 'Creating…' : 'Create party'}
          </button>
        </section>
      </div>
    </div>
  );
}
