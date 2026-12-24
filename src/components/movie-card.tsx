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
  release_date?: string;
  badge?: 'recently-added' | 'new-episode' | null;
  isTop10?: boolean;
}

export function isRecentlyAdded(dateStr?: string, maxAgeDays = 180): boolean {
  if (!dateStr) return false;
  const released = Date.parse(dateStr);
  if (Number.isNaN(released)) return false;
  const ageDays = (Date.now() - released) / 86_400_000;
  return ageDays >= -30 && ageDays <= maxAgeDays;
}

interface PosterCardProps extends Pick<PosterProps, 'title' | 'posterUrl' | 'className' | 'badge' | 'isTop10' | 'release_date'> {
  href: string;
  isSaved: boolean;
  saveDisabled: boolean;
  onPlay: () => void;
  onSave: () => void;
  onShare?: () => void;
}

export function PosterCard({ href, title, posterUrl, className, isSaved, saveDisabled, onPlay, onSave, onShare, badge, isTop10, release_date }: PosterCardProps) {
  const [failedPoster, setFailedPoster] = useState<string | null>(null);
  const year = release_date?.slice(0, 4);
  return (
    <div className="cinema-poster-card">
      <div className={cn('cinema-poster-art', className)}>
        {isTop10 && (
          <span className="cinema-badge-top10" aria-label="Top 10">
            TOP<span>10</span>
          </span>
        )}
        <Link href={href} prefetch={false} className="cinema-poster-link" aria-label={`Details for ${title}`}>
          {posterUrl && failedPoster !== posterUrl ? (
            <Image src={posterUrl} alt="" fill sizes="(max-width: 640px) 42vw, (max-width: 1024px) 23vw, 16vw"
              className="object-cover" unoptimized onError={() => setFailedPoster(posterUrl)} />
          ) : (
            <span className="cinema-poster-fallback"><Film size={26} aria-hidden="true" /><span>{title}</span></span>
          )}
        </Link>
        <div className="cinema-poster-hover-info" aria-hidden="true">
          <p className="cinema-poster-hover-title">{title}</p>
          {year && <span className="cinema-poster-hover-year">{year}</span>}
        </div>
        {badge === 'recently-added' && (
          <span className="cinema-badge-recent">Recently added</span>
        )}
        {badge === 'new-episode' && (
          <span className="cinema-badge-recent">New Episode</span>
        )}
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
    </div>
  );
}

export const MovieCard = memo(function MovieCard({ id, title, posterUrl, overview, poster_path, className, resumeAt, release_date, badge, isTop10 }: PosterProps) {
  const { setActiveMedia } = useVideoPlayer();
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const savedRef = useMemo(() => user && firestore ? doc(firestore, `users/${user.uid}/savedMovies/${id}`) : null, [firestore, user, id]);
  const [savedDoc, isSavedLoading] = useDocumentData(savedRef);
  const library = useBrowserLibrary();
  const isSaved = user && firestore ? !!savedDoc : library.movie.some(item => item.id === id);
  const computedBadge = badge === undefined ? (isRecentlyAdded(release_date) ? 'recently-added' : null) : badge;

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
      badge={computedBadge} isTop10={isTop10} release_date={release_date}
      isSaved={isSaved} saveDisabled={isSavedLoading || saving} onSave={toggleSave}
      onPlay={() => setActiveMedia({ type: 'movie', id, title, posterPath: poster_path, resumeAt })} />
  );
});
