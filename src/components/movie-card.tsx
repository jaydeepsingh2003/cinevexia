'use client';

import { memo, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Bookmark, Film, Play, Share2 } from 'lucide-react';
import { doc } from 'firebase/firestore';
import { useDocumentData } from 'react-firebase-hooks/firestore';
import { useVideoPlayer } from '@/context/video-provider';
import { useFirestore } from '@/firebase';
import { useUser } from '@/firebase/auth/auth-client';
import { saveMovieToPlaylist, removeMovieFromPlaylist } from '@/firebase/firestore/playlists';
import { toggleBrowserSave, useBrowserLibrary } from '@/lib/browser-library';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export interface PosterProps {
  id: number;
  title: string;
  posterUrl: string | null;
  overview?: string;
  poster_path?: string | null;
  className?: string;
  resumeAt?: number;
}

interface PosterCardProps extends Pick<PosterProps, 'title' | 'posterUrl' | 'className'> {
  href: string;
  isSaved: boolean;
  saveDisabled: boolean;
  onPlay: () => void;
  onSave: () => void;
  onShare?: () => void;
}

export function PosterCard({ href, title, posterUrl, className, isSaved, saveDisabled, onPlay, onSave, onShare }: PosterCardProps) {
  const [failedPoster, setFailedPoster] = useState<string | null>(null);
  return (
    <div className="cinema-poster-card">
      <div className={cn('cinema-poster-art', className)}>
        <Link href={href} prefetch={false} className="cinema-poster-link" aria-label={`Details for ${title}`}>
          {posterUrl && failedPoster !== posterUrl ? (
            <Image src={posterUrl} alt="" fill sizes="(max-width: 640px) 42vw, (max-width: 1024px) 23vw, 16vw"
              className="object-cover" unoptimized onError={() => setFailedPoster(posterUrl)} />
          ) : (
            <span className="cinema-poster-fallback"><Film size={26} aria-hidden="true" /><span>{title}</span></span>
          )}
        </Link>
        <div className="cinema-poster-tools">
          <button type="button" className="cinema-icon-button cinema-save-button" onClick={onSave} disabled={saveDisabled}
            aria-pressed={isSaved} aria-label={isSaved ? `Remove ${title} from your list` : `Save ${title} to your list`}>
            <Bookmark size={17} fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
          {onShare && (
            <button type="button" className="cinema-icon-button" onClick={onShare} aria-label={`Share ${title}`}>
              <Share2 size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        <button type="button" className="cinema-card-play" onClick={onPlay} aria-label={`Play ${title}`}>
          <Play size={18} fill="currentColor" aria-hidden="true" />
        </button>
      </div>
      <Link href={href} prefetch={false} className="cinema-poster-title" tabIndex={-1}>{title}</Link>
    </div>
  );
}

export const MovieCard = memo(function MovieCard({ id, title, posterUrl, overview, poster_path, className, resumeAt }: PosterProps) {
  const { setActiveMedia } = useVideoPlayer();
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const savedRef = useMemo(() => user && firestore ? doc(firestore, `users/${user.uid}/savedMovies/${id}`) : null, [firestore, user, id]);
  const [savedDoc, isSavedLoading] = useDocumentData(savedRef);
  const library = useBrowserLibrary();
  const isSaved = user && firestore ? !!savedDoc : library.movie.some(item => item.id === id);

  async function toggleSave() {
    if (!user || !firestore) {
      const saved = toggleBrowserSave('movie', { id, title, overview: overview ?? '', poster_path: poster_path ?? null });
      toast({ title: saved ? 'Saved to your list' : 'Removed from your list' });
      return;
    }
    setSaving(true);
    try {
      if (isSaved) {
        await removeMovieFromPlaylist(firestore, user.uid, id);
      } else {
        await saveMovieToPlaylist(firestore, user.uid, { id, title, overview: overview ?? '', poster_path: poster_path ?? null });
      }
      toast({ title: isSaved ? 'Removed from your list' : 'Saved to your list' });
    } catch (error) {
      console.error(error);
      toast({ variant: 'destructive', title: 'Could not update your list' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <PosterCard href={`/movie/${id}`} title={title} posterUrl={posterUrl} className={className}
      isSaved={isSaved} saveDisabled={isSavedLoading || saving} onSave={toggleSave}
      onPlay={() => setActiveMedia({ type: 'movie', id, title, posterPath: poster_path, resumeAt })} />
  );
});
