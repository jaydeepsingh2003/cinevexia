"use client";

import React, { useEffect } from 'react';
import { useVideoPlayer } from '@/context/video-provider';
import { X } from 'lucide-react';
import { useFirestore } from '@/firebase';
import { useUser } from '@/firebase/auth/auth-client';
import { addToHistory } from '@/firebase/firestore/history';

/**
 * PURE CINEMATIC ENGINE - CINESRC EDITION
 * This component renders ONLY the player iframe as requested, removing all custom designs.
 */
export function VideoPlayer() {
  const { activeMedia, setActiveMedia } = useVideoPlayer();
  const firestore = useFirestore();
  const { user } = useUser();

  useEffect(() => {
    if (activeMedia && user && firestore) {
      addToHistory(firestore, user.uid, {
        id: activeMedia.id,
        type: activeMedia.type as 'movie' | 'tv',
        title: activeMedia.title || 'Unknown Title',
        posterPath: activeMedia.posterPath || null,
        season: activeMedia.season,
        episode: activeMedia.episode,
      });
    }
  }, [activeMedia, user, firestore]);

  if (!activeMedia || activeMedia.type === 'youtube') return null;

  // Build the minimal transmission URL
  const streamUrl = activeMedia.type === 'movie' 
    ? `https://cinesrc.xyz/embed/movie/${activeMedia.id}?autoplay=1`
    : `https://cinesrc.xyz/embed/tv/${activeMedia.id}/${activeMedia.season || 1}/${activeMedia.episode || 1}?autoplay=1`;

  return (
    <div className="fixed inset-0 z-[9999] bg-black animate-in fade-in duration-500">
      <iframe
        src={streamUrl}
        className="w-full h-full border-none"
        allowFullScreen
        allow="autoplay; encrypted-media; fullscreen"
        referrerPolicy="origin"
        title="Pure Cinema Transmission"
      />
      
      {/* Minimal Close Control */}
      <button 
        onClick={() => setActiveMedia(null)} 
        className="absolute top-6 left-6 z-[10000] size-12 bg-black/40 hover:bg-primary rounded-full flex items-center justify-center text-white backdrop-blur-xl transition-all active:scale-90 border border-white/10 shadow-2xl"
        aria-label="Close Player"
      >
        <X className="size-6" />
      </button>
    </div>
  );
}
