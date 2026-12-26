'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { useVideoPlayer, type MediaState } from '@/context/video-provider';
import { useFirestore } from '@/firebase';
import { useUser } from '@/firebase/auth/auth-client';
import { addToHistory, getMovieProgress, saveMovieProgress } from '@/firebase/firestore/history';
import { readBrowserLibrary, recordBrowserHistory, saveBrowserProgress } from '@/lib/browser-library';
import { readMovieProgress, resumePosition, type MovieProgress } from '@/lib/movie-progress';

const CINESRC_ORIGIN = 'https://cinesrc.st';
const SAVE_INTERVAL = 15_000;
type PlayableMedia = NonNullable<MediaState>;

export function VideoPlayer() {
  const { activeMedia, setActiveMedia } = useVideoPlayer();
  const closePlayer = useCallback(() => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
    setActiveMedia(null);
  }, [setActiveMedia]);

  if (!activeMedia || activeMedia.type === 'youtube') return null;
  return <PlaybackSession key={`${activeMedia.type}-${activeMedia.id}-${activeMedia.season}-${activeMedia.episode}`}
    media={activeMedia} onClose={closePlayer} />;
}

function PlaybackSession({ media, onClose }: { media: PlayableMedia; onClose: () => void }) {
  const firestore = useFirestore();
  const { user } = useUser();
  const userId = user?.uid;
  const isMovie = media.type === 'movie';
  const [startTime, setStartTime] = useState<number | null>(() => {
    if (!isMovie) return 0;
    if (media.resumeAt !== undefined) return media.resumeAt;
    if (firestore && userId) return null;
    const history = readBrowserLibrary().history.find(item => item.type === 'movie' && String(item.id) === String(media.id));
    return resumePosition(history?.movieProgress);
  });

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  useEffect(() => {
    const entry = {
      id: media.id,
      type: isMovie ? 'movie' as const : 'tv' as const,
      title: media.title || 'Unknown Title',
      poster_path: media.posterPath ?? null,
      season: media.season,
      episode: media.episode,
    };
    if (firestore && userId) void addToHistory(firestore, userId, entry).catch(() => {});
    else recordBrowserHistory(entry);
  }, [firestore, userId, media, isMovie]);

  useEffect(() => {
    if (!isMovie || !firestore || !userId || media.resumeAt !== undefined) return;
    let active = true;
    const timeout = window.setTimeout(() => setStartTime(current => current ?? 0), 1_800);
    getMovieProgress(firestore, userId, media.id)
      .then(progress => { if (active) setStartTime(current => current ?? resumePosition(progress)); })
      .catch(() => { if (active) setStartTime(current => current ?? 0); })
      .finally(() => window.clearTimeout(timeout));
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [isMovie, firestore, userId, media.id, media.resumeAt]);

  const storeProgress = useCallback((progress: MovieProgress) => {
    if (!isMovie) return;
    if (firestore && userId) void saveMovieProgress(firestore, userId, media.id, progress).catch(() => {});
    else saveBrowserProgress(media.id, progress);
  }, [isMovie, firestore, userId, media.id]);

  const id = encodeURIComponent(String(media.id));
  const movieOptions = new URLSearchParams({ autoplay: 'true', color: '#e50914', back: 'close' });
  if (startTime && startTime > 0) {
    movieOptions.set('t', String(startTime));
    movieOptions.set('continueprompt', 'false');
  }
  const url = isMovie
    ? `${CINESRC_ORIGIN}/embed/movie/${id}?${movieOptions}`
    : `https://vidsrc.sbs/embed/tv/${id}/${media.season || 1}/${media.episode || 1}?autoplay=1&color=e50914&sub=en&t=120&controls=0`;

  return (
    <div role="dialog" aria-label="Video player" aria-modal="true" className="fixed inset-0 z-[9999] flex flex-col overflow-hidden bg-black">
      {startTime === null
        ? <p role="status" className="m-auto text-sm text-white">Checking your watch progress…</p>
        : <StreamFrame url={url} title={media.title || 'Video player'} isCineSrc={isMovie}
            onClose={onClose} saveProgress={storeProgress} />}
      <button type="button" aria-label="Close player" onClick={onClose}
        className="absolute right-6 top-6 z-10 flex size-12 items-center justify-center rounded-full border border-white/10 bg-black/60 text-white backdrop-blur-xl transition-colors hover:bg-primary">
        <X className="size-6" />
      </button>
    </div>
  );
}

function StreamFrame({ url, title, isCineSrc, onClose, saveProgress }: {
  url: string;
  title: string;
  isCineSrc: boolean;
  onClose: () => void;
  saveProgress: (progress: MovieProgress) => void;
}) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [streamUrl, setStreamUrl] = useState(url);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const latest = useRef<MovieProgress | null>(null);
  const lastSaved = useRef<MovieProgress | null>(null);
  const lastWriteAt = useRef(Date.now());

  useEffect(() => {
    if (!isCineSrc) return;

    function flush() {
      const progress = latest.current;
      const previous = lastSaved.current;
      if (!progress || (previous?.position === progress.position && previous?.duration === progress.duration &&
        previous?.completed === progress.completed)) return;
      lastSaved.current = progress;
      lastWriteAt.current = Date.now();
      saveProgress(progress);
    }

    function handleMessage(event: MessageEvent) {
      if (event.origin !== CINESRC_ORIGIN || event.source !== frameRef.current?.contentWindow) return;
      switch (event.data?.type) {
        case 'cinesrc:ready':
        case 'cinesrc:play':
          setStatus('ready');
          break;
        case 'cinesrc:timeupdate':
        case 'cinesrc:seeked': {
          const position = readMovieProgress(event.data.currentTime, event.data.duration);
          if (!position || (position.position === 0 && !latest.current)) break;
          latest.current = position;
          if (event.data.type === 'cinesrc:seeked' || Date.now() - lastWriteAt.current >= SAVE_INTERVAL) flush();
          break;
        }
        case 'cinesrc:pause':
          flush();
          break;
        case 'cinesrc:ended':
          if (latest.current) {
            latest.current = { ...latest.current, position: latest.current.duration, completed: true };
            flush();
          }
          break;
        case 'cinesrc:error':
          flush();
          setStatus('error');
          break;
        case 'cinesrc:close':
          flush();
          onClose();
          break;
      }
    }

    function onVisibilityChange() {
      if (document.hidden) flush();
    }
    window.addEventListener('message', handleMessage);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      flush();
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [isCineSrc, onClose, saveProgress]);

  useEffect(() => {
    if (status !== 'loading') return;
    const timeout = window.setTimeout(() => setStatus('error'), 20_000);
    return () => window.clearTimeout(timeout);
  }, [attempt, status]);

  function retry() {
    if (isCineSrc && latest.current) {
      const next = new URL(url);
      const position = resumePosition(latest.current);
      if (position > 0) {
        next.searchParams.set('t', String(position));
        next.searchParams.set('continueprompt', 'false');
      } else {
        next.searchParams.delete('t');
      }
      setStreamUrl(next.href);
    }
    setStatus('loading');
    setAttempt(current => current + 1);
  }

  return (
    <div className="relative min-h-0 flex-1">
      <iframe key={attempt} ref={frameRef} src={streamUrl} title={title} className="size-full border-0"
        onLoad={isCineSrc ? undefined : () => setStatus('ready')} onError={() => setStatus('error')}
        allowFullScreen allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerPolicy="origin"
        sandbox="allow-forms allow-pointer-lock allow-same-origin allow-scripts allow-presentation" />
      {status === 'loading' && (
        <div role="status" className="pointer-events-none absolute bottom-8 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-lg bg-black/80 px-4 py-2 text-sm text-white">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading stream…
        </div>
      )}
      {status === 'error' && (
        <div role="status" className="absolute bottom-8 left-1/2 flex max-w-[90%] -translate-x-1/2 items-center gap-4 rounded-lg bg-black/90 px-4 py-3 text-sm text-white">
          <span>The stream is unavailable or took too long to load.</span>
          <button type="button" className="rounded bg-primary px-3 py-1.5 font-semibold" onClick={retry}>Retry</button>
        </div>
      )}
    </div>
  );
}
