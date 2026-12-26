'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useVideoPlayer } from '@/context/video-provider';
import { discoverMovies, getBackdropUrl, getMovieDetails } from '@/lib/tmdb.client';
import { ExternalRatings } from '@/components/external-ratings';
import type { Movie } from '@/lib/tmdb';

const SLIDE_DURATION = 5_500;

export default function HeroSection() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [motionAllowed, setMotionAllowed] = useState(false);
  const [rotationChoice, setRotationChoice] = useState<boolean | null>(null);
  const [hovered, setHovered] = useState(false);
  const [pageVisible, setPageVisible] = useState(false);
  const [heroImdbId, setHeroImdbId] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);
  const { activeMedia, setActiveMedia } = useVideoPlayer();
  const rotationEnabled = rotationChoice ?? motionAllowed;
  const rotating = rotationEnabled && !hovered && pageVisible && !activeMedia && movies.length > 1;

  useEffect(() => {
    let active = true;
    Promise.all([
      discoverMovies({ sort_by: 'popularity.desc' }, 2),
      discoverMovies({ sort_by: 'primary_release_date.desc' }, 1),
    ])
      .then(([popular, newest]) => {
        if (!active) return;
        const seen = new Set<number>();
        const combined: Movie[] = [];
        for (const item of [...popular, ...newest]) {
          if (item?.id && item.backdrop_path && !seen.has(item.id)) {
            seen.add(item.id);
            combined.push(item);
          }
        }
        setMovies(combined);
      })
      .catch((error) => console.error('Featured movies could not be loaded:', error))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setMotionAllowed(!motionPreference.matches);
    const updateVisibility = () => setPageVisible(!document.hidden);
    updateMotion();
    updateVisibility();
    motionPreference.addEventListener('change', updateMotion);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      motionPreference.removeEventListener('change', updateMotion);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setTimeout(() => setIndex(current => (current + 1) % movies.length), SLIDE_DURATION);
    return () => window.clearTimeout(timer);
  }, [index, movies.length, rotating]);

  const movie = movies[index];
  const backdrop = movie ? getBackdropUrl(movie.backdrop_path, 'original') : null;

  useEffect(() => {
    if (!movie?.id) {
      setHeroImdbId(null);
      return;
    }
    let active = true;
    getMovieDetails(movie.id)
      .then((details) => {
        if (!active) return;
        const imdbId = (details as { imdb_id?: string | null } | null)?.imdb_id ?? null;
        setHeroImdbId(imdbId);
      })
      .catch(() => {
        if (active) setHeroImdbId(null);
      });
    return () => { active = false; };
  }, [movie?.id]);

  if (loading) {
    return <div className="cinema-hero cinema-hero-loading motion-safe:animate-pulse" role="status" aria-label="Loading featured movies" />;
  }

  if (!movie) {
    return (
      <section className="cinema-hero cinema-hero-empty">
        <div className="cinema-hero-copy">
          <h1>Find your next movie</h1>
          <Link href="/discover" className="cinema-button cinema-button-primary mt-5">Browse the catalog</Link>
        </div>
      </section>
    );
  }

  const year = movie.release_date?.slice(0, 4);

  return (
    <section
      className="cinema-hero"
      aria-label="Featured movies"
      onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovered(true); }}
      onPointerLeave={(event) => { if (event.pointerType === 'mouse') setHovered(false); }}
      onTouchStart={(event) => { touchStartX.current = event.touches[0]?.clientX ?? null; }}
      onTouchEnd={(event) => {
        if (touchStartX.current === null || movies.length <= 1) return;
        const deltaX = (event.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(deltaX) > 45) {
          setIndex(current => deltaX < 0
            ? (current + 1) % movies.length
            : (current + movies.length - 1) % movies.length);
        }
      }}
      onFocusCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget) && event.target.matches(':focus-visible')) {
          setRotationChoice(false);
        }
      }}
    >
      {backdrop && (
        <div className="cinema-hero-art cinema-hero-art-rotating" key={movie.id}>
          <Image src={backdrop} alt="" fill sizes="(max-width: 700px) 100vw, 70vw" priority={index === 0} unoptimized />
        </div>
      )}
      <div className="cinema-hero-copy">
        <p className="cinema-eyebrow"><span /> Featured today</p>
        <div aria-live={rotating ? "off" : "polite"} aria-atomic="true">
          <h1>{movie.title}</h1>
          <div className="cinema-hero-meta">
            {year && <span>{year}</span>}
            <span>Movie</span>
          </div>
          <ExternalRatings imdbId={heroImdbId} className="mt-3" />
        </div>
        {movie.overview && <p className="cinema-hero-description">{movie.overview}</p>}
        <div className="cinema-hero-actions">
          <button
            type="button"
            className="cinema-button cinema-hero-play"
            onClick={() => {
              if (typeof window !== 'undefined' && window.innerWidth >= 768 && document.documentElement.requestFullscreen && !document.fullscreenElement) {
                void document.documentElement.requestFullscreen().catch(() => {});
              }
              setActiveMedia({ type: 'movie', id: movie.id, title: movie.title, posterPath: movie.poster_path });
            }}
          >
            <Play size={18} fill="currentColor" aria-hidden="true" /> Play Now
          </button>
          <Link href={`/movie/${movie.id}`} prefetch={false} className="cinema-button cinema-hero-info">
            More Info
          </Link>
        </div>
      </div>
      {movies.length > 1 && (
        <div className="cinema-hero-controls" aria-label="Featured movie controls">
          <span aria-label={`Movie ${index + 1} of ${movies.length}`}>{String(index + 1).padStart(2, '0')} <span>/</span> {String(movies.length).padStart(2, '0')}</span>
          <button type="button" className="cinema-icon-button"
            aria-label={rotationEnabled ? 'Pause featured rotation' : 'Resume featured rotation'}
            onClick={() => setRotationChoice(current => !(current ?? motionAllowed))}>
            {rotationEnabled ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
          </button>
          <button type="button" className="cinema-icon-button" aria-label="Previous featured movie"
            onClick={() => setIndex(current => (current + movies.length - 1) % movies.length)}>
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button type="button" className="cinema-icon-button" aria-label="Next featured movie"
            onClick={() => setIndex(current => (current + 1) % movies.length)}>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
