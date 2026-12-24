'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { getMovieDetails, getPosterUrl, getBackdropUrl, getLogoUrl } from '@/lib/tmdb.client';
import type { MovieDetails } from '@/lib/tmdb';
import Image from 'next/image';
import {
  Play, Plus, Check, ChevronLeft, Share2, ThumbsUp, Film,
  Volume2, VolumeX, Maximize2, Server,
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

  const [movie, setMovie] = useState<MovieDetailsWithMedia | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [similarMovies, setSimilarMovies] = useState<PosterProps[]>([]);
  const [activeTab, setActiveTab] = useState<'more' | 'cast'>('more');
  const [showRating, setShowRating] = useState(false);

  // Netflix inline player state: trailer autoplays muted, Play switches to full movie inside the app
  const [mode, setMode] = useState<'trailer' | 'movie'>('trailer');
  const [muted, setMuted] = useState(true);
  const [server, setServer] = useState<1 | 2>(1);

  const savedMovieRef = useMemo(
    () => (user && firestore && id ? doc(firestore, `users/${user.uid}/savedMovies/${id}`) : null),
    [firestore, user, id],
  );
  const [savedMovieDoc, isSavedMovieLoading] = useDocumentData(savedMovieRef);

  const library = useBrowserLibrary();
  const isSaved = user && firestore ? !!savedMovieDoc : library.movie.some(item => item.id === Number(id));

  useEffect(() => {
    let active = true;
    setMode('trailer');
    setMuted(true);
    setServer(1);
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

  const handlePlayMovie = () => {
    if (!movie) return;
    setMode('movie');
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
    ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(trailer.key)}?autoplay=1&mute=${muted ? 1 : 0}&controls=0&modestbranding=1&rel=0&playsinline=1&loop=1&playlist=${encodeURIComponent(trailer.key)}`
    : null;

  return (
    <div className="min-h-screen bg-black pb-20 text-white">
      <div className="relative mx-auto w-full max-w-5xl bg-black">
        {/* Top 16:9 In-App Trailer / Full Movie Player */}
        <div
          ref={playerContainerRef}
          className="relative aspect-video w-full overflow-hidden bg-black"
        >
          {mode === 'movie' ? (
            <iframe
              key={`movie-${movie.id}-${server}`}
              src={movieEmbedUrl}
              title={`Watch ${movie.title}`}
              className="size-full border-0 bg-black"
              allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
              allowFullScreen
              referrerPolicy="no-referrer"
            />
          ) : trailerEmbedUrl ? (
            <>
              <iframe
                key={`trailer-${trailer!.key}-${muted ? 'm' : 'u'}`}
                src={trailerEmbedUrl}
                title={`${movie.title} trailer`}
                className="pointer-events-none size-full scale-[1.03] border-0 bg-black"
                allow="autoplay; encrypted-media; picture-in-picture"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/35" />
              <button
                type="button"
                onClick={() => setMuted(m => !m)}
                aria-label={muted ? 'Unmute trailer' : 'Mute trailer'}
                className="absolute bottom-3 right-3 z-10 grid size-9 place-items-center rounded-full border border-white/25 bg-black/70 text-white backdrop-blur-md transition hover:border-white hover:bg-black sm:bottom-4 sm:right-4"
              >
                {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
              </button>
            </>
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
                  className="object-cover brightness-105 contrast-105 saturate-115"
                />
              ) : (
                <div className="grid size-full place-items-center bg-[#141414] text-neutral-600">
                  <Film className="size-14" />
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/15 to-black/40" />
              <button
                type="button"
                onClick={handlePlayMovie}
                aria-label={`Play ${movie.title}`}
                className="absolute inset-0 z-[1] flex items-center justify-center group"
              >
                <span className="grid size-14 place-items-center rounded-full border-2 border-white/80 bg-black/55 text-white backdrop-blur-sm transition group-hover:scale-110 group-hover:bg-[#e50914] group-hover:border-[#e50914] sm:size-16">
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
        {mode === 'movie' && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0d0d0d] px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-2">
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
            </div>
            <div className="flex items-center gap-2">
              {trailerEmbedUrl && (
                <button
                  type="button"
                  onClick={() => setMode('trailer')}
                  className="rounded-full bg-[#1f1f1f] px-3 py-1 text-xs font-semibold text-neutral-200 transition hover:bg-[#2a2a2a]"
                >
                  Watch Trailer
                </button>
              )}
              <button
                type="button"
                onClick={handleFullscreen}
                aria-label="Toggle fullscreen"
                className="inline-flex items-center gap-1 rounded-full bg-[#1f1f1f] px-3 py-1 text-xs font-semibold text-neutral-200 transition hover:bg-[#2a2a2a]"
              >
                <Maximize2 className="size-3" /> Fullscreen
              </button>
            </div>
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
              {mode === 'movie' ? 'Playing Now' : 'Play'}
            </button>
            {trailerEmbedUrl && (
              <button
                type="button"
                onClick={() => {
                  setMode('trailer');
                  setMuted(false);
                  playerContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#262626] px-5 text-sm font-bold text-white transition hover:bg-[#333333] sm:h-12 sm:text-base"
              >
                <Film className="size-4" aria-hidden="true" />
                {mode === 'trailer' && !muted ? 'Playing Trailer' : 'Play Trailer'}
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
