'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { getTvShowDetails, getPosterUrl, getBackdropUrl, getLogoUrl } from '@/lib/tmdb.client';
import type { TVShowDetails } from '@/lib/tmdb';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Play, Plus, Check, ChevronLeft, Share2, ThumbsUp, Tv, Film, X,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useUser } from '@/firebase/auth/auth-client';
import { useFirestore } from '@/firebase';
import { recordBrowserHistory, toggleBrowserSave, useBrowserLibrary } from '@/lib/browser-library';
import { addToHistory } from '@/firebase/firestore/history';
import { useToast } from '@/hooks/use-toast';
import { saveTvShowToPlaylist, removeTvShowFromPlaylist } from '@/firebase/firestore/tv-playlists';
import { doc } from 'firebase/firestore';
import { useDocumentData } from 'react-firebase-hooks/firestore';
import { TVShowCard } from '@/components/tv-show-card';
import { ExternalRatings } from '@/components/external-ratings';
import { TvShowRating } from '@/components/tv-show-rating';
import { CinevexiaLogo } from '@/components/icons/cinevexia-logo';
import { cn } from '@/lib/utils';

interface TVShowDetailsWithMedia extends TVShowDetails {
  posterUrl: string | null;
  backdropUrl: string | null;
}

const getDirectPlatformLink = (providerName: string, title: string) => {
  const query = encodeURIComponent(title);
  switch (providerName.toLowerCase()) {
    case 'netflix': return `https://www.netflix.com/search?q=${query}`;
    case 'amazon prime video':
    case 'amazon prime': return `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${query}`;
    case 'disney plus hotstar':
    case 'disney+':
    case 'hotstar': return `https://www.hotstar.com/in/search?q=${query}`;
    case 'jiocinema': return `https://www.jiocinema.com/search/${query}`;
    case 'sony liv': return `https://www.sonyliv.com/search?q=${query}`;
    case 'zee5': return `https://www.zee5.com/search?q=${query}`;
    default: return null;
  }
};

export default function TVShowDetailsPage(props: { params: Promise<{ id: string }> }) {
  const { id } = React.use(props.params);
  const router = useRouter();
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const trailerOverlayRef = useRef<HTMLDivElement | null>(null);

  const [show, setShow] = useState<TVShowDetailsWithMedia | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'episodes' | 'more' | 'cast'>('episodes');
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [playingEpisode, setPlayingEpisode] = useState<{ season: number; episode: number } | null>(null);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [showRating, setShowRating] = useState(false);

  const savedShowRef = useMemo(
    () => (user && firestore && id ? doc(firestore, `users/${user.uid}/savedTvShows/${id}`) : null),
    [firestore, user, id],
  );
  const [savedShowDoc, isSavedShowLoading] = useDocumentData(savedShowRef);

  const library = useBrowserLibrary();
  const isSaved = user && firestore ? !!savedShowDoc : library.tv.some(item => item.id === Number(id));

  useEffect(() => {
    let active = true;
    setPlayingEpisode(null);
    setTrailerOpen(false);
    setActiveTab('episodes');
    async function fetchData() {
      setIsLoading(true);
      window.scrollTo(0, 0);
      try {
        const showId = parseInt(id, 10);
        const showDetails = await getTvShowDetails(showId);
        if (!active) return;

        setShow({
          ...showDetails,
          posterUrl: getPosterUrl(showDetails.poster_path),
          backdropUrl: getBackdropUrl(showDetails.backdrop_path, 'original'),
        });
        const firstSeason = (showDetails.seasons ?? []).find(s => s.season_number > 0)?.season_number ?? 1;
        setSelectedSeason(firstSeason);
      } catch (error) {
        console.error('Failed to fetch tv show details', error);
      } finally {
        if (active) setIsLoading(false);
      }
    }
    fetchData();
    return () => { active = false; };
  }, [id]);

  // Fullscreen landscape trailer handling
  useEffect(() => {
    if (!trailerOpen) return;
    const el = trailerOverlayRef.current;
    const enterLandscape = async () => {
      try {
        if (el?.requestFullscreen && !document.fullscreenElement) {
          await el.requestFullscreen();
        }
        const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
        if (orientation?.lock) {
          await orientation.lock('landscape').catch(() => {});
        }
      } catch {
        // Fallback: fullscreen modal still fills the screen cleanly.
      }
    };
    void enterLandscape();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeTrailer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [trailerOpen]);

  const closeTrailer = () => {
    setTrailerOpen(false);
    try {
      const orientation = screen.orientation as ScreenOrientation & { unlock?: () => void };
      orientation?.unlock?.();
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Ignore unlock restrictions.
    }
  };

  const handleBack = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
      return;
    }
    if (window.history.length > 1) router.back();
    else router.push('/tv');
  };

  useEffect(() => {
    if (!playingEpisode) return;
    window.history.pushState({ cinevexiaPlayer: 'tv' }, '');
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.fullscreenElement) {
        setPlayingEpisode(null);
      }
    };
    const onPopState = () => {
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
      setPlayingEpisode(null);
    };
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== 'https://cinesrc.st') return;
      if (event.data?.type === 'cinesrc:close') {
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
        setPlayingEpisode(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('popstate', onPopState);
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('message', onMessage);
    };
  }, [playingEpisode]);

  const handlePlayEpisode = (season: number, episode: number) => {
    if (!show) return;
    closeTrailer();
    setPlayingEpisode({ season, episode });
    const entry = {
      id: show.id,
      type: 'tv' as const,
      title: show.name,
      poster_path: show.poster_path ?? null,
      season,
      episode,
    };
    if (firestore && user?.uid) void addToHistory(firestore, user.uid, entry).catch(() => {});
    else recordBrowserHistory(entry);
    playerContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handlePlayTrailer = () => {
    setPlayingEpisode(null);
    setTrailerOpen(true);
  };

  const handleSaveToggle = async () => {
    if (!show) return;
    if (!user || !firestore) {
      const saved = toggleBrowserSave('tv', { id: show.id, title: show.name, overview: show.overview ?? '', poster_path: show.poster_path });
      toast({ title: saved ? 'Added to My List' : 'Removed from My List' });
      return;
    }
    try {
      if (isSaved) {
        await removeTvShowFromPlaylist(firestore, user.uid, show.id);
        toast({ title: 'Removed from My List' });
      } else {
        await saveTvShowToPlaylist(firestore, user.uid, { id: show.id, name: show.name, overview: show.overview, poster_path: show.poster_path });
        toast({ title: 'Added to My List' });
      }
    } catch (error) {
      console.error('Error toggling save:', error);
    }
  };

  const handleShare = async () => {
    if (!show) return;
    const shareData = {
      title: show.name,
      text: `Watch ${show.name} on CINEVEXIA!`,
      url: typeof window !== 'undefined' ? window.location.href : '',
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast({ title: 'Link Copied', description: 'Show link copied to clipboard.' });
      }
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center h-svh gap-6 bg-black">
        <div className="relative size-10 md:size-12 animate-pulse">
          <CinevexiaLogo />
        </div>
        <p className="text-neutral-400 font-bold tracking-[0.25em] uppercase text-[10px] animate-pulse">Loading series…</p>
      </div>
    );
  }

  if (!show) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center bg-black px-4 text-center">
        <Tv className="mb-3 size-10 text-neutral-600" />
        <h1 className="font-headline text-2xl font-bold text-white">Series unavailable</h1>
        <Link href="/tv" className="cinema-button cinema-button-primary mt-5">Browse TV Shows</Link>
      </div>
    );
  }

  const trailer = show.videos?.results?.find(v =>
    v.site === 'YouTube' && v.type === 'Trailer' && v.official,
  ) ?? show.videos?.results?.find(v => v.site === 'YouTube');
  const trailerEmbedUrl = trailer
    ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(trailer.key)}?autoplay=1&rel=0&modestbranding=1&playsinline=0`
    : null;

  const seasons = (show.seasons ?? []).filter(s => s.season_number > 0);
  const activeSeason = seasons.find(s => s.season_number === selectedSeason) ?? seasons[0];
  const episodeCount = Math.max(0, Math.min(activeSeason?.episode_count ?? 0, 100));
  const providers = show['watch/providers']?.results?.IN?.flatrate ?? [];
  const watchLink = show['watch/providers']?.results?.IN?.link;
  const cast = show.credits?.cast?.slice(0, 12) ?? [];
  const starringNames = cast.slice(0, 3).map(p => p.name).join(', ');
  const similarShows = (show.similar?.results ?? []).filter(item => item.poster_path).slice(0, 12);
  const year = show.first_air_date?.slice(0, 4);

  const safeId = encodeURIComponent(String(show.id));
  const embedUrl = playingEpisode
    ? `https://cinesrc.st/embed/tv/${safeId}?s=${playingEpisode.season}&e=${playingEpisode.episode}&autoplay=true&color=%23e50914&back=close`
    : null;

  return (
    <div className="min-h-screen bg-black pb-20 text-white">
      {/* Fullscreen landscape trailer modal */}
      {trailerOpen && trailerEmbedUrl && (
        <div
          ref={trailerOverlayRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${show.name} trailer`}
          className="fixed inset-0 z-[9999] flex flex-col bg-black"
        >
          <div className="flex items-center justify-between bg-black/90 px-4 py-3">
            <p className="truncate text-sm font-bold text-white">{show.name} — Trailer</p>
            <button
              type="button"
              onClick={closeTrailer}
              aria-label="Close trailer"
              className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15 text-white transition hover:bg-[#e50914]"
            >
              <X className="size-5" />
            </button>
          </div>
          <div className="relative flex-1 bg-black">
            <iframe
              src={trailerEmbedUrl}
              title={`${show.name} trailer`}
              className="size-full border-0 bg-black"
              allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      )}

      <div className="relative mx-auto w-full max-w-5xl bg-black xl:max-w-6xl">
        {/* Top responsive banner / inline TV player */}
        <div
          ref={playerContainerRef}
          className={cn(
            'relative w-full overflow-hidden bg-black',
            playingEpisode
              ? 'h-[300px] sm:h-[400px] md:h-[480px] lg:h-[540px] xl:h-[600px]'
              : 'h-[280px] sm:h-[400px] md:h-[480px] lg:h-[540px] xl:h-[600px]',
          )}
        >
          {playingEpisode && embedUrl ? (
            <iframe
              key={`tv-${show.id}-${playingEpisode.season}-${playingEpisode.episode}`}
              src={embedUrl}
              title={`Watch ${show.name} S${playingEpisode.season}E${playingEpisode.episode}`}
              width="100%"
              height="100%"
              className="size-full border-0 bg-black"
              style={{ width: '100%', height: '100%', border: 0 }}
              allow="autoplay; encrypted-media; fullscreen *; picture-in-picture"
              allowFullScreen
              referrerPolicy="origin"
              sandbox="allow-forms allow-pointer-lock allow-same-origin allow-scripts allow-presentation"
            />
          ) : (
            <>
              {show.backdropUrl ? (
                <Image
                  src={show.backdropUrl}
                  alt={show.name}
                  fill
                  priority
                  unoptimized
                  sizes="(max-width: 1280px) 100vw, 1152px"
                  className="object-cover object-top brightness-105 contrast-105 saturate-115"
                />
              ) : (
                <div className="grid size-full place-items-center bg-[#141414] text-neutral-600">
                  <Tv className="size-14" />
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/15 to-black/35" />
              <button
                type="button"
                onClick={() => handlePlayEpisode(activeSeason?.season_number ?? 1, 1)}
                aria-label={`Play ${show.name}`}
                className="absolute inset-0 z-[1] flex items-center justify-center group"
              >
                <span className="grid size-14 place-items-center rounded-full border-2 border-white/85 bg-black/55 text-white transition group-hover:scale-110 group-hover:bg-[#e50914] group-hover:border-[#e50914] sm:size-16">
                  <Play className="ml-0.5 size-6 fill-current sm:size-7" />
                </span>
              </button>
              <button
                type="button"
                onClick={handleBack}
                aria-label="Go back"
                className="absolute left-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-black/70 text-white transition hover:bg-black sm:left-5 sm:top-5"
              >
                <ChevronLeft className="size-5" />
              </button>
            </>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-[#e50914]" />
        </div>

        {/* Netflix details stack */}
        <div className="px-4 pt-4 sm:px-6 sm:pt-5">
          <h1 className="font-headline text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
            {show.name}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-neutral-300 sm:text-sm">
            {year && <span>{year}</span>}
            {show.number_of_seasons > 0 && (
              <span>{show.number_of_seasons} {show.number_of_seasons === 1 ? 'Season' : 'Seasons'}</span>
            )}
            {show.genres?.length > 0 && (
              <span>{show.genres.slice(0, 2).map(g => g.name).join(' · ')}</span>
            )}
            <span className="rounded border border-white/35 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
              HD
            </span>
          </div>

          <ExternalRatings imdbId={show.external_ids?.imdb_id} className="mt-3" />

          {show.tagline && (
            <p className="mt-3 text-sm font-bold text-white sm:text-base">{show.tagline}</p>
          )}

          {/* Full-width Netflix Play & Trailer buttons */}
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() =>
                handlePlayEpisode(
                  playingEpisode?.season ?? activeSeason?.season_number ?? 1,
                  playingEpisode?.episode ?? 1,
                )
              }
              className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-white px-5 text-sm font-extrabold text-black transition hover:bg-neutral-200 sm:h-12 sm:text-base"
            >
              <Play className="size-4 fill-current sm:size-5" aria-hidden="true" />
              {playingEpisode ? `Playing S${playingEpisode.season}:E${playingEpisode.episode}` : 'Play S1:E1'}
            </button>
            {trailerEmbedUrl && (
              <button
                type="button"
                onClick={handlePlayTrailer}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#262626] px-5 text-sm font-bold text-white transition hover:bg-[#333333] sm:h-12 sm:text-base"
              >
                <Film className="size-4" aria-hidden="true" />
                Play Trailer
              </button>
            )}
          </div>

          {show.overview && (
            <p className="mt-4 text-sm leading-relaxed text-neutral-200 sm:text-[15px]">
              {show.overview}
            </p>
          )}

          {starringNames && (
            <p className="mt-3 text-xs leading-relaxed text-neutral-400 sm:text-sm">
              <span className="font-semibold text-neutral-300">Starring: </span>
              {starringNames}
            </p>
          )}

          {/* 4-icon action bar */}
          <div className="mt-5 grid grid-cols-4 gap-2 border-b border-white/10 pb-5 text-center sm:max-w-md">
            <button
              type="button"
              onClick={handleSaveToggle}
              disabled={isSavedShowLoading}
              aria-pressed={isSaved}
              className="flex flex-col items-center gap-1.5 text-[11px] font-medium text-neutral-300 transition hover:text-white"
            >
              {isSaved ? <Check className="size-6 text-[#e50914]" /> : <Plus className="size-6" />}
              <span>{isSaved ? 'Saved' : 'My List'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowRating(v => !v)}
              aria-expanded={showRating}
              className="flex flex-col items-center gap-1.5 text-[11px] font-medium text-neutral-300 transition hover:text-white"
            >
              <ThumbsUp className={cn('size-6', showRating && 'text-[#e50914]')} />
              <span>Rate</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="flex flex-col items-center gap-1.5 text-[11px] font-medium text-neutral-300 transition hover:text-white"
            >
              <Share2 className="size-6" />
              <span>Share</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cast')}
              className="flex flex-col items-center gap-1.5 text-[11px] font-medium text-neutral-300 transition hover:text-white"
            >
              <Tv className={cn('size-6', activeTab === 'cast' && 'text-[#e50914]')} />
              <span>Cast</span>
            </button>
          </div>

          {showRating && (
            <div className="mt-4 rounded-lg border border-white/10 bg-[#141414] p-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-neutral-300">Rate this series</p>
              <TvShowRating showId={show.id} />
            </div>
          )}

          {/* Netflix-style red-underline tabs */}
          <div className="mt-4 flex gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('episodes')}
              className={cn(
                'relative border-t-[3px] py-3 text-sm font-extrabold transition',
                activeTab === 'episodes' ? 'border-[#e50914] text-white' : 'border-transparent text-neutral-400 hover:text-white',
              )}
            >
              Episodes
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('more')}
              className={cn(
                'relative border-t-[3px] py-3 text-sm font-extrabold transition',
                activeTab === 'more' ? 'border-[#e50914] text-white' : 'border-transparent text-neutral-400 hover:text-white',
              )}
            >
              More Like This
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cast')}
              className={cn(
                'relative border-t-[3px] py-3 text-sm font-extrabold transition',
                activeTab === 'cast' ? 'border-[#e50914] text-white' : 'border-transparent text-neutral-400 hover:text-white',
              )}
            >
              Cast &amp; Details
            </button>
          </div>

          {activeTab === 'episodes' && (
            <div className="mt-2 space-y-4 pb-6">
              {seasons.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="season-select" className="sr-only">Select season</label>
                  <select
                    id="season-select"
                    value={activeSeason?.season_number ?? 1}
                    onChange={(e) => setSelectedSeason(Number(e.target.value))}
                    className="h-10 rounded-md border border-white/20 bg-[#141414] px-3 text-sm font-bold text-white focus:border-[#e50914] focus:outline-none"
                  >
                    {seasons.map(season => (
                      <option key={season.id} value={season.season_number}>
                        {season.name} ({season.episode_count} ep)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {activeSeason?.overview && (
                <p className="text-xs leading-relaxed text-neutral-400 sm:text-sm">{activeSeason.overview}</p>
              )}

              {episodeCount > 0 ? (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8">
                  {Array.from({ length: episodeCount }, (_, i) => i + 1).map(ep => {
                    const isPlaying = playingEpisode?.season === activeSeason?.season_number && playingEpisode?.episode === ep;
                    return (
                      <button
                        key={ep}
                        type="button"
                        onClick={() => handlePlayEpisode(activeSeason?.season_number ?? 1, ep)}
                        className={cn(
                          'flex h-11 items-center justify-center gap-1.5 rounded-md border text-xs font-bold transition sm:text-sm',
                          isPlaying
                            ? 'border-[#e50914] bg-[#e50914] text-white'
                            : 'border-white/15 bg-[#141414] text-neutral-200 hover:border-[#e50914] hover:text-white',
                        )}
                      >
                        <Play className="size-3 fill-current" aria-hidden="true" />
                        E{ep}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-neutral-400">No episodes available for this season yet.</p>
              )}
            </div>
          )}

          {activeTab === 'more' && (
            similarShows.length > 0 ? (
              <div className="catalog-grid mt-2 pb-6">
                {similarShows.map(item => (
                  <TVShowCard
                    key={item.id}
                    id={item.id}
                    title={item.name}
                    posterUrl={getPosterUrl(item.poster_path)}
                    overview={item.overview}
                    poster_path={item.poster_path}
                    release_date={item.first_air_date}
                  />
                ))}
              </div>
            ) : (
              <p className="py-10 text-center text-sm text-neutral-400">No similar shows found right now.</p>
            )
          )}

          {activeTab === 'cast' && (
            <div className="mt-2 space-y-6 pb-6">
              {providers.length > 0 && (
                <div>
                  <h2 className="mb-3 text-sm font-bold text-white">Streaming in India</h2>
                  <div className="flex flex-wrap gap-2">
                    {providers.map(provider => {
                      const href = getDirectPlatformLink(provider.provider_name, show.name) ?? watchLink;
                      const logo = getLogoUrl(provider.logo_path);
                      return (
                        <a
                          key={provider.provider_id}
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#141414] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:border-[#e50914]"
                        >
                          {logo && <Image src={logo} alt="" width={24} height={24} className="rounded" unoptimized />}
                          {provider.provider_name}
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {cast.length > 0 && (
                <div>
                  <h2 className="mb-3 text-sm font-bold text-white">Cast</h2>
                  <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                    {cast.map(person => (
                      <Link
                        key={person.credit_id}
                        href={`/person/${person.id}`}
                        prefetch={false}
                        className="group flex flex-col items-center text-center"
                      >
                        <Avatar className="size-16 border border-white/15 transition group-hover:border-[#e50914] sm:size-20">
                          <AvatarImage src={getPosterUrl(person.profile_path) ?? ''} alt={person.name} className="object-cover" />
                          <AvatarFallback className="bg-[#141414] text-sm font-bold text-white">
                            {person.name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="mt-2 line-clamp-1 text-xs font-semibold text-white group-hover:text-[#e50914]">
                          {person.name}
                        </span>
                        <span className="line-clamp-1 text-[10px] text-neutral-400">
                          {person.character}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
