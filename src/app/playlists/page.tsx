'use client';

import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Link from 'next/link';
import { Bookmark, ChevronDown, Download, Loader2, Search, Upload } from 'lucide-react';
import { collection, type DocumentData, type QuerySnapshot } from 'firebase/firestore';
import { useCollection } from 'react-firebase-hooks/firestore';
import { exportBrowserLibrary, importBrowserLibrary, useBrowserLibrary } from '@/lib/browser-library';
import { useToast } from '@/hooks/use-toast';
import { WatchlistCalendar } from '@/components/watchlist-calendar';
import { MovieCard, type PosterProps } from '@/components/movie-card';
import { TVShowCard } from '@/components/tv-show-card';
import { MovieCarousel, type MovieWithPoster } from '@/components/movie-carousel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useFirestore } from '@/firebase';
import { useUser } from '@/firebase/auth/auth-client';
import { discoverMovies, getPosterUrl, resolveKeywordIds } from '@/lib/tmdb.client';

function readSavedTitles(snapshot?: QuerySnapshot<DocumentData>): PosterProps[] {
  return snapshot?.docs.flatMap(record => {
    const item = record.data();
    const id = Number(item.id ?? record.id);
    const title = item.title || item.name;
    const poster = item.poster_path ?? item.posterPath ?? null;
    return Number.isSafeInteger(id) && id > 0 && typeof title === 'string'
      ? [{ id, title, posterUrl: getPosterUrl(poster), poster_path: poster, overview: item.overview }]
      : [];
  }).sort((a, b) => a.title.localeCompare(b.title)) ?? [];
}

function SavedTitles({ titles, query, loading, failed, type }: {
  titles: PosterProps[];
  query: string;
  loading: boolean;
  failed: boolean;
  type: 'movies' | 'tv';
}) {
  const filtered = titles.filter(item => item.title.toLowerCase().includes(query));
  const Card = type === 'movies' ? MovieCard : TVShowCard;

  if (loading) {
    return (
      <div className="catalog-grid" role="status" aria-label="Loading saved titles">
        {Array.from({ length: 6 }, (_, index) => <div key={index} className="cinema-poster-skeleton motion-safe:animate-pulse" />)}
      </div>
    );
  }
  if (failed) return <p role="alert" className="catalog-empty">Your saved titles couldn’t be loaded. Refresh to try again.</p>;
  if (!titles.length) {
    return (
      <div className="catalog-empty">
        <Bookmark size={22} aria-hidden="true" />
        <h2>{type === 'movies' ? 'No saved movies yet' : 'No saved TV shows yet'}</h2>
        <p>Use the bookmark on a title to add it here.</p>
        <Link href={type === 'movies' ? '/discover' : '/tv'} className="cinema-button cinema-button-secondary">
          {type === 'movies' ? 'Browse movies' : 'Browse TV shows'}
        </Link>
      </div>
    );
  }
  if (!filtered.length) return <p className="catalog-empty" role="status">No saved titles match your search.</p>;
  return <div className="catalog-grid">{filtered.map(item => <Card key={item.id} {...item} />)}</div>;
}

export default function PlaylistsPage() {
  const { user, isLoading: userLoading } = useUser();
  const firestore = useFirestore();
  const userId = user?.uid;
  const movieCollection = useMemo(() => userId && firestore
    ? collection(firestore, 'users', userId, 'savedMovies') : null, [firestore, userId]);
  const tvCollection = useMemo(() => userId && firestore
    ? collection(firestore, 'users', userId, 'savedTvShows') : null, [firestore, userId]);
  const [movieSnapshot, moviesLoading, movieError] = useCollection(movieCollection);
  const [tvSnapshot, tvLoading, tvError] = useCollection(tvCollection);
  const guest = useBrowserLibrary();
  const savedMovies = useMemo(() => userId ? readSavedTitles(movieSnapshot) : guest.movie.map(movie => ({
    ...movie, posterUrl: getPosterUrl(movie.poster_path),
  })), [userId, movieSnapshot, guest.movie]);
  const savedShows = useMemo(() => userId ? readSavedTitles(tvSnapshot) : guest.tv.map(show => ({
    ...show, posterUrl: getPosterUrl(show.poster_path),
  })), [userId, tvSnapshot, guest.tv]);

  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('movies');
  const [topic, setTopic] = useState('');
  const [picks, setPicks] = useState<MovieWithPoster[]>([]);
  const [generating, setGenerating] = useState(false);
  const [searched, setSearched] = useState(false);
  const [pickError, setPickError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { toast } = useToast();

  function handleExportBackup() {
    const blob = new Blob([exportBrowserLibrary()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cinevexia-watchlist-backup.json';
    link.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Backup downloaded', description: 'Saved your watchlist, ratings, and history.' });
  }

  async function handleImportBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 2_000_000) {
      toast({ variant: 'destructive', title: 'File too large', description: 'Choose a backup file under 2 MB.' });
      return;
    }
    const ok = importBrowserLibrary(await file.text());
    toast(
      ok
        ? { title: 'Watchlist restored', description: 'Your backup has been imported to this browser.' }
        : { variant: 'destructive', title: 'Invalid backup file' },
    );
  }

  async function findPicks(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (generating) return;
    setGenerating(true);
    setPickError(false);
    setSearched(true);
    setPicks([]);
    try {
      const term = topic.trim();
      const ids = term ? await resolveKeywordIds(term) : undefined;
      if (term && !ids) return;
      const result = await discoverMovies({ keywords: ids });
      setPicks(result.slice(0, 12).map(movie => ({ ...movie, posterUrl: getPosterUrl(movie.poster_path) })));
    } catch (error) {
      console.error('Movie suggestions failed:', error);
      setPickError(true);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="cinema-container catalog-page">
      <header className="catalog-header">
        <div>
          <h1 className="cinema-page-title">Playlists</h1>
          <p>{userId ? "Your saved movies and TV shows." : "Your saved titles stay in this browser."}</p>
        </div>
        {!userId && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleExportBackup} className="cinema-button cinema-button-secondary">
              <Download size={16} aria-hidden="true" /> Export backup
            </button>
            <button type="button" onClick={() => fileInputRef.current?.click()} className="cinema-button cinema-button-secondary">
              <Upload size={16} aria-hidden="true" /> Import backup
            </button>
            <input ref={fileInputRef} type="file" accept="application/json,.json" onChange={handleImportBackup} className="hidden" aria-label="Import watchlist backup JSON" />
          </div>
        )}
      </header>
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="catalog-bar">
          <TabsList className="catalog-tab-list" aria-label="Saved title type">
            <TabsTrigger value="movies">Movies{!moviesLoading && !movieError && ` (${savedMovies.length})`}</TabsTrigger>
            <TabsTrigger value="tv">TV shows{!tvLoading && !tvError && ` (${savedShows.length})`}</TabsTrigger>
            <TabsTrigger value="calendar">Calendar</TabsTrigger>
          </TabsList>
          {activeTab !== "calendar" && (savedMovies.length > 0 || savedShows.length > 0) && (
            <label className="catalog-search">
              <Search size={17} aria-hidden="true" />
              <input type="search" aria-label="Search saved titles" placeholder="Search your list" value={query} onChange={event => setQuery(event.target.value)} />
            </label>
          )}
        </div>
        <TabsContent value="movies">
          <SavedTitles type="movies" titles={savedMovies} query={query.trim().toLowerCase()}
            loading={userLoading || moviesLoading} failed={!!movieError} />
        </TabsContent>
        <TabsContent value="tv">
          <SavedTitles type="tv" titles={savedShows} query={query.trim().toLowerCase()}
            loading={userLoading || tvLoading} failed={!!tvError} />
        </TabsContent>
        <TabsContent value="calendar">
          <WatchlistCalendar movies={savedMovies} shows={savedShows}
            waiting={userLoading || moviesLoading || tvLoading} unavailable={!!movieError || !!tvError} />
        </TabsContent>
      </Tabs>

      <details className="catalog-disclosure catalog-panel mt-8">
        <summary>Find movies for a themed watchlist <ChevronDown size={18} aria-hidden="true" /></summary>
        <form onSubmit={findPicks} className="flex flex-wrap items-end gap-3">
          <label className="catalog-field w-full sm:max-w-sm">
            Topic
            <input className="catalog-input" placeholder="e.g. time travel" value={topic} onChange={event => setTopic(event.target.value)} maxLength={120} />
          </label>
          <button type="submit" className="cinema-button cinema-button-primary" disabled={generating}>
            {generating && <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" />}
            Find movies
          </button>
        </form>
        {pickError ? <p className="mt-4 text-sm text-slate-300" role="alert">Suggestions are unavailable. Try again.</p>
          : searched && <div className="mt-5"><MovieCarousel title="Suggested movies" movies={picks} loading={generating} /></div>}
      </details>
    </div>
  );
}
