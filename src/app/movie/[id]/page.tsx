
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { getMovieDetails, getPosterUrl, getBackdropUrl, getLogoUrl } from '@/lib/tmdb.client';
import type { MovieDetails } from '@/lib/tmdb';
import Image from 'next/image';
import { Play, Star, Bookmark, ChevronLeft, Share2, ExternalLink } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useVideoPlayer } from '@/context/video-provider';
import { useUser } from '@/firebase/auth/auth-client';
import { useFirestore } from '@/firebase';
import { toggleBrowserSave, useBrowserLibrary } from '@/lib/browser-library';
import { useToast } from '@/hooks/use-toast';
import { saveMovieToPlaylist, removeMovieFromPlaylist } from '@/firebase/firestore/playlists';
import { doc } from 'firebase/firestore';
import { useDocumentData } from 'react-firebase-hooks/firestore';
import { MovieCarousel, type MovieWithPoster } from '@/components/movie-carousel';
import { ExternalRatings } from '@/components/external-ratings';
import { CinevexiaLogo } from '@/components/icons/cinevexia-logo';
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
  const [movie, setMovie] = useState<MovieDetailsWithMedia | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { setActiveMedia } = useVideoPlayer();
  const [similarMovies, setSimilarMovies] = useState<MovieWithPoster[]>([]);

  const savedMovieRef = useMemo(() => 
    user && firestore && id ? doc(firestore, `users/${user.uid}/savedMovies/${id}`) : null
  , [firestore, user, id]);
  
  const [savedMovieDoc, isSavedMovieLoading] = useDocumentData(savedMovieRef);
  
  const library = useBrowserLibrary();
  const isSaved = user && firestore ? !!savedMovieDoc : library.movie.some(item => item.id === Number(id));

  useEffect(() => {
    async function fetchData() {
      setIsLoading(true);
      window.scrollTo(0, 0);
      try {
        const movieId = parseInt(id, 10);
        const movieDetails = await getMovieDetails(movieId);
        
        const movieWithMedia = {
          ...movieDetails,
          posterUrl: getPosterUrl(movieDetails.poster_path),
          backdropUrl: getBackdropUrl(movieDetails.backdrop_path, 'w1280'),
        };
        setMovie(movieWithMedia);

        setSimilarMovies(movieDetails.similar.results.slice(0, 12)
          .filter(item => item.poster_path)
          .map(item => ({ ...item, posterUrl: getPosterUrl(item.poster_path) })));

      } catch (error) {
        console.error("Failed to fetch movie details", error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, [id]);

  
  const handlePlayNow = () => {
    if (movie) {
      setActiveMedia({ type: 'movie', id: movie.id, title: movie.title, posterPath: movie.poster_path });
    }
  };

  const handleSaveToggle = async () => {
    if (!movie) return;
    if (!user || !firestore) {
      const saved = toggleBrowserSave('movie', { id: movie.id, title: movie.title, overview: movie.overview ?? '', poster_path: movie.poster_path });
      toast({ title: saved ? 'Saved to your list' : 'Removed from your list' });
      return;
    }
    try {
        if (isSaved) {
            await removeMovieFromPlaylist(firestore, user.uid, movie.id);
            toast({ title: "Removed from Playlist" });
        } else {
            await saveMovieToPlaylist(firestore, user.uid, { id: movie.id, title: movie.title, overview: movie.overview, poster_path: movie.poster_path });
            toast({ title: "Added to Playlist" });
        }
    } catch (error) {
        console.error("Error toggling save:", error);
    }
  };

  const handleShare = async () => {
    if (!movie) return;
    const shareData = {
      title: movie.title,
      text: `Check out ${movie.title} on CINEVEXIA!`,
      url: typeof window !== 'undefined' ? window.location.href : '',
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast({ title: "Link Copied", description: "Movie link copied to clipboard." });
      }
    } catch (error) {
      console.error("Error sharing:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center h-svh gap-6 bg-transparent">
        <div className="relative size-10 md:size-12 animate-pulse">
            <CinevexiaLogo />
            <div className="absolute inset-0 blur-2xl bg-primary/20 rounded-full animate-pulse -z-10" />
        </div>
        <p className="text-muted-foreground font-black tracking-[0.4em] uppercase text-[10px] animate-pulse">Loading movie…</p>
      </div>
    );
  }

  if (!movie) return <div className="text-center py-20 font-headline text-2xl font-black uppercase text-white">Movie unavailable</div>;

  const trailer = movie.videos.results.find(video =>
    video.site === 'YouTube' && video.type === 'Trailer' && video.official
  ) ?? movie.videos.results.find(video => video.site === 'YouTube');
  const providers = movie['watch/providers']?.results?.IN?.flatrate ?? [];
  const watchLink = movie['watch/providers']?.results?.IN?.link;
  const directors = movie.credits.crew.filter(person => person.job === 'Director').slice(0, 2);
  const cast = movie.credits.cast.slice(0, 9);

  return (
    <div className="cinema-container pb-14">
      <section className="cinema-hero cinema-detail-hero" aria-labelledby="movie-title">
        {movie.backdropUrl && (
          <div className="cinema-hero-art">
            <Image src={movie.backdropUrl} alt="" fill priority unoptimized sizes="(max-width: 700px) 100vw, 70vw" />
          </div>
        )}
        <Link href="/discover" className="cinema-icon-button absolute left-4 top-4 sm:left-6 sm:top-6" aria-label="Browse more movies">
          <ChevronLeft size={18} aria-hidden="true" />
        </Link>
        <div className="cinema-hero-copy">
          <h1 id="movie-title">{movie.title}</h1>
          <div className="cinema-hero-meta">
            {movie.release_date && <span>{movie.release_date.slice(0, 4)}</span>}
            {movie.runtime > 0 && <span>{Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m</span>}
            {movie.genres.length > 0 && <span>{movie.genres.slice(0, 2).map(genre => genre.name).join(' · ')}</span>}
            {movie.vote_average > 0 && (
              <span className="cinema-score" aria-label={`${movie.vote_average.toFixed(1)} out of 10`}>
                <Star size={14} fill="currentColor" aria-hidden="true" /> {movie.vote_average.toFixed(1)}
              </span>
            )}
          </div>
          <ExternalRatings imdbId={movie.imdb_id} className="mt-3" />
          {movie.overview && <p className="cinema-hero-description">{movie.overview}</p>}
          <div className="cinema-hero-actions">
            <button type="button" className="cinema-button cinema-button-primary" onClick={handlePlayNow}>
              <Play size={18} fill="currentColor" aria-hidden="true" /> Play movie
            </button>
            {trailer && (
              <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(trailer.key)}`} target="_blank" rel="noopener noreferrer"
                className="cinema-button cinema-button-secondary">
                Trailer <ExternalLink size={14} aria-hidden="true" />
              </a>
            )}
            <button type="button" className="cinema-button cinema-button-secondary" onClick={handleSaveToggle}
              disabled={isSavedMovieLoading} aria-pressed={isSaved}>
              <Bookmark size={17} fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" /> {isSaved ? 'Saved' : 'Save'}
            </button>
            <button type="button" className="cinema-button cinema-button-secondary" onClick={handleShare} aria-label="Share movie">
              <Share2 size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <div className="cinema-rows">
        {(movie.overview || providers.length > 0 || directors.length > 0) && (
          <section className="grid gap-6 rounded-xl border border-white/10 bg-[#19191d] p-5 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] md:p-7">
            <div>
              <h2 className="font-headline text-xl font-semibold">About the movie</h2>
              {movie.tagline && <p className="mt-2 text-[#ff6672]">{movie.tagline}</p>}
              {movie.overview && <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">{movie.overview}</p>}
              {directors.length > 0 && (
                <p className="mt-4 text-sm text-slate-300">
                  Directed by{' '}
                  {directors.map((director, index) => (
                    <React.Fragment key={director.credit_id}>
                      {index > 0 && ', '}
                      <Link href={`/person/${director.id}`} prefetch={false} className="font-semibold text-white hover:text-[#ff6672]">{director.name}</Link>
                    </React.Fragment>
                  ))}
                </p>
              )}
            </div>
            {providers.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-slate-200">Streaming in India</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {providers.map(provider => {
                    const href = getDirectPlatformLink(provider.provider_name, movie.title) ?? watchLink;
                    const logo = getLogoUrl(provider.logo_path);
                    return (
                      <a key={provider.provider_id} href={href} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-xs hover:bg-white/10">
                        {logo && <Image src={logo} alt="" width={24} height={24} className="rounded" unoptimized />}
                        {provider.provider_name}
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}
        {cast.length > 0 && (
          <section aria-labelledby="movie-cast">
            <div className="cinema-rail-heading"><h2 id="movie-cast">Cast</h2></div>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
              {cast.map(person => (
                <Link key={person.credit_id} href={`/person/${person.id}`} prefetch={false}
                  className="flex min-w-0 items-center gap-2 rounded-lg border border-white/10 bg-[#19191d] p-2 hover:bg-[#26262d] sm:gap-3 sm:p-3">
                  <Avatar className="size-8 shrink-0 sm:size-10">
                    <AvatarImage src={getPosterUrl(person.profile_path) ?? undefined} className="object-cover" />
                    <AvatarFallback>{person.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{person.name}</div>
                    <div className="truncate text-xs text-slate-400">{person.character}</div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
        {similarMovies.length > 0 && <MovieCarousel title="More like this" movies={similarMovies} />}
      </div>
    </div>
  );
}
