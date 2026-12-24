'use client';

import { memo, useMemo, useState } from 'react';
import { doc } from 'firebase/firestore';
import { useDocumentData } from 'react-firebase-hooks/firestore';
import { useVideoPlayer } from '@/context/video-provider';
import { useFirestore } from '@/firebase';
import { useUser } from '@/firebase/auth/auth-client';
import { saveTvShowToPlaylist, removeTvShowFromPlaylist } from '@/firebase/firestore/tv-playlists';
import { toggleBrowserSave, useBrowserLibrary } from '@/lib/browser-library';
import { useToast } from '@/hooks/use-toast';
import { isRecentlyAdded, PosterCard, type PosterProps } from './movie-card';

interface TVShowCardProps extends PosterProps {
  season?: number;
  episode?: number;
}

export const TVShowCard = memo(function TVShowCard({ id, title, posterUrl, overview, poster_path, className, season = 1, episode = 1, release_date, badge, isTop10 }: TVShowCardProps) {
  const { setActiveMedia } = useVideoPlayer();
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const savedRef = useMemo(() => user && firestore ? doc(firestore, `users/${user.uid}/savedTvShows/${id}`) : null, [firestore, user, id]);
  const [savedDoc, isSavedLoading] = useDocumentData(savedRef);
  const library = useBrowserLibrary();
  const isSaved = user && firestore ? !!savedDoc : library.tv.some(item => item.id === id);
  const computedBadge = badge === undefined ? (isRecentlyAdded(release_date) ? 'recently-added' : null) : badge;
  const href = `/tv/${id}`;

  async function toggleSave() {
    if (!user || !firestore) {
      const saved = toggleBrowserSave('tv', { id, title, overview: overview ?? '', poster_path: poster_path ?? null });
      toast({ title: saved ? 'Saved to your list' : 'Removed from your list' });
      return;
    }
    setSaving(true);
    try {
      if (isSaved) {
        await removeTvShowFromPlaylist(firestore, user.uid, id);
      } else {
        await saveTvShowToPlaylist(firestore, user.uid, { id, name: title, overview: overview ?? '', poster_path: poster_path ?? null });
      }
      toast({ title: isSaved ? 'Removed from your list' : 'Saved to your list' });
    } catch (error) {
      console.error(error);
      toast({ variant: 'destructive', title: 'Could not update your list' });
    } finally {
      setSaving(false);
    }
  }

  async function shareShow() {
    const url = new URL(href, window.location.origin).href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast({ title: 'Link copied' });
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      toast({ variant: 'destructive', title: 'Could not share this show' });
    }
  }

  return (
    <PosterCard href={href} title={title} posterUrl={posterUrl} className={className}
      badge={computedBadge} isTop10={isTop10} release_date={release_date}
      isSaved={isSaved} saveDisabled={isSavedLoading || saving} onSave={toggleSave} onShare={shareShow}
      onPlay={() => setActiveMedia({ type: 'tv', id, title, posterPath: poster_path, season, episode })} />
  );
});
