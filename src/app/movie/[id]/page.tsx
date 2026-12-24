'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { getMovieDetails, getPosterUrl, getBackdropUrl, getLogoUrl } from '@/lib/tmdb.client';
import type { MovieDetails } from '@/lib/tmdb';
import Image from 'next/image';
import {
  Play, Plus, Check, ChevronLeft, Share2, ThumbsUp, Film,
  Maximize2, Server, ShieldCheck, X,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useUser } from '@/firebase/auth/auth-client';
import { useFirestore } from '@/firebase';
import { recordBrowserHistory, toggleBrowserSave, useBrowserLibrary } from '@/lib/browser-library';
import { addToHistory } from '@/firebase/firestore/history';
import { useToast } from '@/hooks/use-toast';
import { saveMovieToPlaylist, removeMovieFromPlaylist } from '@/firebase/firestore/playlists';
import { doc } from 'firebase/firestore';
import { useDocumentData } from 'react-firebase-hooks/firestore';
import { MovieCard, type PosterProps } from '@/components/movie-card';
import { ExternalRatings } from '@/components/external-ratings';
import { MovieRating } from '@/components/movie-rating';
import { CinevexiaLogo } from '@/components/icons/cinevexia-logo';
import { cn } from '@/lib/utils';
import Link from 'next/link';

interface MovieDetailsWithMedia extends MovieDetails {
  imdb_id?: string | null;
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

export default function MovieDetailsPage(props: { params: Promise<{ id: string }> }) {
  const { id } = React.use(props.params);
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const trailerOverlayRef = useRef<HTMLDivElement | null>(null);

  const [movie, setMovie] = useState<MovieDetailsWithMedia | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [similarMovies, setSimilarMovies] = useState<PosterProps[]>([]);
  const [activeTab, setActiveTab] = useState<'more' | 'cast'>('more');
  const [showRating, setShowRating] = useState(false);

  // Explicit user-controlled states (NO autoplaying trailer)
  const [playingMovie, setPlayingMovie] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [server, setServer] = useState<1 | 2>(1);
  const [adShield, setAdShield] = useState(true);

  const savedMovieRef = useMemo(
    () => (user && firestore && id ? doc(firestore, `users/${user.uid}/savedMovies/${id}`) : null),
    [firestore, user, id],
  );
  const [savedMovieDoc, isSavedMovieLoading] = useDocumentData(savedMovieRef);

  const library = useBrowserLibrary();
  const isSaved = user && firestore ? !!savedMovieDoc : library.movie.some(item => item.id === Number(id));

  useEffect(() => {
    let active = true;
    setPlayingMovie(false);
    setTrailerOpen(false);
    setServer(1);
    setAdShield(true);
    async function fetchData() {
      setIsLoading(true);
      window.scrollTo(0, 0);
      try {
        const movieId = parseInt(id, 10);
        const movieDetails = await getMovieDetails(movieId);
        if (!active) return;

        setMovie({
          ...movieDetails,
          posterUrl: getPosterUrl(movieDetails.poster_path),
          backdropUrl: getBackdropUrl(movieDetails.backdrop_path, 'original'),
        });
        setSimilarMovies(
          (movieDetails.similar?.results ?? [])
            .filter(item => item.poster_path)
            .slice(0, 12)
            .map(item => ({
              id: item.id,
              title: item.title,
              overview: item.overview,
              poster_path: item.poster_path,
              release_date: item.release_date,
              posterUrl: getPosterUrl(item.poster_path),
            })),
        );
      } catch (error) {
        console.error('Failed to fetch movie details', error);
      } finally {
        if (active) setIsLoading(false);
      }
    }
    fetchData();
    return () => { active = false; };
  }, [id]);

  // Enter fullscreen + lock landscape when user taps Play Trailer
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
        // Fallback: fullscreen modal still fills the viewport cleanly.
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
      // Ignore browser unlock restrictions.
    }
  };

  const handlePlayMovie = () => {
    if (!movie) return;
    setTrailerOpen(false);
    setPlayingMovie(true);
    const entry = {
      id: movie.id,
      type: 'movie' as const,
      title: movie.title,
      poster_path: movie.poster_path ?? null,
    };
    if (firestore && user?.uid) void addToHistory(firestore, user.uid, entry).catch(() => {});
    else recordBrowserHistory(entry);
    playerContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleFullscreen = () => {
    const el = playerContainerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else if (el.requestFullscreen) {
      void el.requestFullscreen().catch(() => {});
    }
  };

  const handleSaveToggle = async () => {
    if (!movie) return;
    if (!user || !firestore) {
      const saved = toggleBrowserSave('movie', { id: movie.id, title: movie.title, overview: movie.overview ?? '', poster_path: movie.poster_path });
      toast({ title: saved ? 'Added to My List' : 'Removed from My List' });
      return;
    }
    try {
      if (isSaved) {
        await removeMovieFromPlaylist(firestore, user.uid, movie.id);
        toast({ title: 'Removed from My List' });
      } else {
        await saveMovieToPlaylist(firestore, user.uid, { id: movie.id, title: movie.title, overview: movie.overview, poster_path: movie.poster_path });
        toast({ title: 'Added to My List' });
      }
    } catch (error) {
      console.error('Error toggling save:', error);
    }
  };

  const handleShare = async () => {
    if (!movie) return;
    const shareData = {
      title: movie.title,
      text: `Watch ${movie.title} on CINEVEXIA!`,
      url: typeof window !== 'undefined' ? window.location.href : '',
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast({ title: 'Link Copied', description: 'Movie link copied to clipboard.' });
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
        <p className="text-neutral-400 font-bold tracking-[0.25em] uppercase text-[10px] animate-pulse">Loading movie…</p>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center bg-black px-4 text-center">
        <Film className="mb-3 size-10 text-neutral-600" />
        <h1 className="font-headline text-2xl font-bold text-white">Movie unavailable</h1>
        <Link href="/" className="cinema-button cinema-button-primary mt-5">Back to Home</Link>
      </div>
    );
  }

  const trailer = movie.videos?.results?.find(video =>
    video.site === 'YouTube' && video.type === 'Trailer' && video.official,
  ) ?? movie.videos?.results?.find(video => video.site === 'YouTube');
  const providers = movie['watch/providers']?.results?.IN?.flatrate ?? [];
  const watchLink = movie['watch/providers']?.results?.IN?.link;
  const directors = movie.credits?.crew?.filter(person => person.job === 'Director').slice(0, 2) ?? [];
  const cast = movie.credits?.cast?.slice(0, 12) ?? [];
  const starringNames = cast.slice(0, 3).map(person => person.name).join(', ');
  const year = movie.release_date?.slice(0, 4);

  const safeId = encodeURIComponent(String(movie.id));
  const movieEmbedUrl = server === 1
    ? `https://cinesrc.st/embed/movie/${safeId}?autoplay=true&color=%23e50914&back=close`
    : `https://vidsrc.sbs/embed/movie/${safeId}?autoplay=1&color=e50914`;

  const trailerEmbedUrl = trailer
    ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(trailer.key)}?autoplay=1&rel=0&modestbranding=1&playsinline=0`
    : null;

  return (
    <div className="min-h-screen bg-black pb-20 text-white">
      {/* Fullscreen landscape trailer modal */}
      {trailerOpen && trailerEmbedUrl && (
        <div
          ref={trailerOverlayRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${movie.title} trailer`}
          className="fixed inset-0 z-[9999] flex flex-col bg-black"
        >
          <div className="flex items-center justify-between bg-black/90 px-4 py-3">
            <p className="truncate text-sm font-bold text-white">{movie.title} — Trailer</p>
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
              title={`${movie.title} trailer`}
              className="size-full border-0 bg-black"
              allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      )}

      <div className="relative mx-auto w-full max-w-5xl bg-black">
        {/* Taller cinematic top banner / inline movie player */}
        <div
          ref={playerContainerRef}
          className="relative h-[270px] w-full overflow-hidden bg-black sm:h-[380px] md:h-[460px] lg:h-[520px]"
        >
          {playingMovie ? (
            <iframe
              key={`movie-${movie.id}-${server}-${adShield ? 'shield' : 'open'}`}
              src={movieEmbedUrl}
              title={`Watch ${movie.title}`}
              className="size-full border-0 bg-black"
              allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
              allowFullScreen
              referrerPolicy="no-referrer"
              sandbox={adShield ? 'allow-scripts allow-same-origin allow-forms allow-presentation' : undefined}
            />
          ) : (
            <>
              {movie.backdropUrl ? (
                <Image
                  src={movie.backdropUrl}
                  alt={movie.title}
                  fill
                  priority
                  unoptimized
                  sizes="(max-width: 1024px) 100vw, 1024px"
                  className="object-cover object-top brightness-105 contrast-105 saturate-115"
                />
              ) : (
                <div className="grid size-full place-items-center bg-[#141414] text-neutral-600">
                  <Film className="size-14" />
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/15 to-black/35" />
              <button
                type="button"
                onClick={handlePlayMovie}
                aria-label={`Play ${movie.title}`}
                className="absolute inset-0 z-[1] flex items-center justify-center group"
              >
                <span className="grid size-14 place-items-center rounded-full border-2 border-white/85 bg-black/55 text-white backdrop-blur-sm transition group-hover:scale-110 group-hover:bg-[#e50914] group-hover:border-[#e50914] sm:size-16">
                  <Play className="ml-0.5 size-6 fill-current sm:size-7" />
                </span>
              </button>
            </>
          )}

          <Link
            href="/"
            aria-label="Back to home"
            className="absolute left-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-black/70 text-white backdrop-blur-md transition hover:bg-black sm:left-5 sm:top-5"
          >
            <ChevronLeft className="size-5" />
          </Link>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-[#e50914]" />
        </div>

        {/* Inline player controls bar when watching full movie */}
        {playingMovie && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0d0d0d] px-4 py-2.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <Server className="size-3.5 text-[#e50914]" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setServer(1)}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-bold transition',
                  server === 1 ? 'bg-[#e50914] text-white' : 'bg-[#1f1f1f] text-neutral-300 hover:bg-[#2a2a2a]',
                )}
              >
                Server 1
              </button>
              <button
                type="button"
                onClick={() => setServer(2)}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-bold transition',
                  server === 2 ? 'bg-[#e50914] text-white' : 'bg-[#1f1f1f] text-neutral-300 hover:bg-[#2a2a2a]',
                )}
              >
                Server 2
              </button>
              <button
                type="button"
                onClick={() => setAdShield(v => !v)}
                aria-pressed={adShield}
                title="Blocks popup and redirect ads from embed players. Turn off only if a server refuses to load."
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition',
                  adShield ? 'bg-emerald-600/25 text-emerald-300 ring-1 ring-emerald-500/50' : 'bg-[#1f1f1f] text-neutral-400',
                )}
              >
                <ShieldCheck className="size-3.5" />
                {adShield ? 'Ad Shield ON' : 'Ad Shield OFF'}
              </button>
            </div>
            <button
              type="button"
              onClick={handleFullscreen}
              aria-label="Toggle fullscreen"
              className="inline-flex items-center gap-1 rounded-full bg-[#1f1f1f] px-3 py-1 text-xs font-semibold text-neutral-200 transition hover:bg-[#2a2a2a]"
            >
              <Maximize2 className="size-3" /> Fullscreen
            </button>
          </div>
        )}

        {/* Netflix details section */}
        <div className="px-4 pt-4 sm:px-6 sm:pt-5">
          <h1 id="movie-title" className="font-headline text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
            {movie.title}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-neutral-300 sm:text-sm">
            {year && <span>{year}</span>}
            {movie.runtime > 0 && <span>{Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m</span>}
            {movie.genres?.length > 0 && <span>{movie.genres.slice(0, 2).map(genre => genre.name).join(' · ')}</span>}
            <span className="rounded border border-white/35 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
              HD
            </span>
          </div>

          <ExternalRatings imdbId={movie.imdb_id} className="mt-3" />

          {movie.tagline && (
            <p className="mt-3 text-sm font-bold text-white sm:text-base">{movie.tagline}</p>
          )}

          {/* Stacked full-width Netflix action buttons */}
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={handlePlayMovie}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-white px-5 text-sm font-extrabold text-black transition hover:bg-neutral-200 sm:h-12 sm:text-base"
            >
              <Play className="size-4 fill-current sm:size-5" aria-hidden="true" />
              {playingMovie ? 'Playing Now' : 'Play'}
            </button>
            {trailerEmbedUrl && (
              <button
                type="button"
                onClick={() => setTrailerOpen(true)}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#262626] px-5 text-sm font-bold text-white transition hover:bg-[#333333] sm:h-12 sm:text-base"
              >
                <Film className="size-4" aria-hidden="true" />
                Play Trailer
              </button>
            )}
          </div>

          {movie.overview && (
            <p className="mt-4 text-sm leading-relaxed text-neutral-200 sm:text-[15px]">
              {movie.overview}
            </p>
          )}

          {(starringNames || directors.length > 0) && (
            <div className="mt-3 space-y-1 text-xs leading-relaxed text-neutral-400 sm:text-sm">
              {starringNames && (
                <p>
                  <span className="font-semibold text-neutral-300">Starring: </span>
                  {starringNames}
                </p>
              )}
              {directors.length > 0 && (
                <p>
                  <span className="font-semibold text-neutral-300">Director: </span>
                  {directors.map((director, idx) => (
                    <React.Fragment key={director.credit_id}>
                      {idx > 0 && ', '}
                      <Link href={`/person/${director.id}`} prefetch={false} className="hover:text-white hover:underline">
                        {director.name}
                      </Link>
                    </React.Fragment>
                  ))}
                </p>
              )}
            </div>
          )}

          {/* Netflix 4-icon action bar */}
          <div className="mt-5 grid grid-cols-4 gap-2 border-b border-white/10 pb-5 text-center sm:max-w-md">
            <button
              type="button"
              onClick={handleSaveToggle}
              disabled={isSavedMovieLoading}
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
              <Film className={cn('size-6', activeTab === 'cast' && 'text-[#e50914]')} />
              <span>Cast</span>
            </button>
          </div>

          {showRating && (
            <div className="mt-4 rounded-lg border border-white/10 bg-[#141414] p-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-neutral-300">Rate this movie</p>
              <MovieRating movieId={movie.id} />
            </div>
          )}

          {/* Netflix-style red-underline tabs */}
          <div className="mt-4 flex gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('more')}
              className={cn(
                'relative border-t-[3px] pt-3 pb-3 text-sm font-extrabold transition',
                activeTab === 'more'
                  ? 'border-[#e50914] text-white'
                  : 'border-transparent text-neutral-400 hover:text-white',
              )}
            >
              More Like This
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cast')}
              className={cn(
                'relative border-t-[3px] pt-3 pb-3 text-sm font-extrabold transition',
                activeTab === 'cast'
                  ? 'border-[#e50914] text-white'
                  : 'border-transparent text-neutral-400 hover:text-white',
              )}
            >
              Cast &amp; Details
            </button>
          </div>

          {activeTab === 'more' ? (
            similarMovies.length > 0 ? (
              <div className="catalog-grid mt-2 pb-4">
                {similarMovies.map(item => (
                  <MovieCard key={item.id} {...item} />
                ))}
              </div>
            ) : (
              <p className="py-10 text-center text-sm text-neutral-400">No similar titles found right now.</p>
            )
          ) : (
            <div className="mt-2 space-y-6 pb-4">
              {providers.length > 0 && (
                <div>
                  <h2 className="mb-3 text-sm font-bold text-white">Streaming in India</h2>
                  <div className="flex flex-wrap gap-2">
                    {providers.map(provider => {
                      const href = getDirectPlatformLink(provider.provider_name, movie.title) ?? watchLink;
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
