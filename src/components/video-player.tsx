
"use client";

import React, { useEffect, useState } from 'react';
import { useVideoPlayer } from '@/context/video-provider';
import { X, ShieldCheck, Loader2, Play } from 'lucide-react';
import { useFirestore } from '@/firebase';
import { useUser } from '@/firebase/auth/auth-client';
import { addToHistory } from '@/firebase/firestore/history';
import { cn } from '@/lib/utils';

/**
 * MASTER PLAYBACK ENGINE v3.8 - VIDCORE EXCLUSIVE
 * Rearchitected for documentation-standard Vidcore integration.
 * Implements Multi-Click Ad-Shield and Pop-up Blocking Sandbox.
 */
export function VideoPlayer() {
  const { activeMedia, setActiveMedia } = useVideoPlayer();
  const firestore = useFirestore();
  const { user } = useUser();
  const [isLoaded, setIsLoaded] = useState(false);
  const [clickCount, setClickCount] = useState(0);
  const [showShield, setShowShield] = useState(true);

  useEffect(() => {
    if (activeMedia && user && firestore) {
      addToHistory(firestore, user.uid, {
        id: activeMedia.id,
        type: activeMedia.type as 'movie' | 'tv',
        title: activeMedia.title || 'Unknown Title',
        poster_path: activeMedia.posterPath || null,
        season: activeMedia.season,
        episode: activeMedia.episode,
      });
    }
    
    if (activeMedia) {
      setIsLoaded(false);
      setClickCount(0);
      setShowShield(true);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [activeMedia, user, firestore]);

  if (!activeMedia || activeMedia.type === 'youtube') return null;

  // Vidcore Standard Parameters
  const queryParams = new URLSearchParams({
    autoplay: '1',
    color: 'e50914',
    sub: 'en',
    t: '120',
    controls: '0'
  }).toString();

  const streamUrl = activeMedia.type === 'movie' 
    ? `https://vidcore.org/embed/movie/${activeMedia.id}?${queryParams}`
    : `https://vidcore.org/embed/tv/${activeMedia.id}/${activeMedia.season || 1}/${activeMedia.episode || 1}?${queryParams}`;

  const handleShieldClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setClickCount(prev => {
      const next = prev + 1;
      // Capture first 2 ad-traps before dissolving shield
      if (next >= 2) setShowShield(false);
      return next;
    });
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black animate-in fade-in duration-500 overflow-hidden flex flex-col">
      {!isLoaded && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-[10003] bg-black gap-6">
          <div className="relative">
            <Loader2 className="size-14 text-primary animate-spin" />
            <div className="absolute inset-0 blur-2xl bg-primary/20 rounded-full animate-pulse -z-10" />
          </div>
          <div className="space-y-1 text-center">
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white animate-pulse">Initializing UHD Stream</p>
            <p className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest">Vidcore Master Protocol</p>
          </div>
        </div>
      )}
      
      <div className="flex-1 w-full relative overflow-hidden">
        <iframe
          src={streamUrl}
          className={cn(
            "w-full h-full border-none transition-opacity duration-1000",
            isLoaded ? "opacity-100" : "opacity-0"
          )}
          onLoad={() => setIsLoaded(true)}
          allowFullScreen
          webkitallowfullscreen="true"
          mozallowfullscreen="true"
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture;"
          referrerPolicy="origin"
          title="Master Cinema Transmission"
          // CRITICAL: Block Popups for Ads-Free Experience
          sandbox="allow-forms allow-pointer-lock allow-same-origin allow-scripts allow-presentation"
        />
        
        {showShield && (
            <div 
              onClick={handleShieldClick}
              className="absolute inset-0 z-[10001] bg-transparent cursor-pointer flex items-center justify-center"
            >
                {/* Visual Hint for Users on Mobile/Desktop that the environment is being sanitized */}
                <div className="p-4 rounded-full bg-primary/5 border border-primary/10 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play className="size-12 text-primary/20" />
                </div>
            </div>
        )}
      </div>

      <div className="absolute top-6 left-6 z-[10002] flex items-center gap-4 pointer-events-none">
          <button 
            onClick={() => setActiveMedia(null)} 
            className="size-12 bg-black/40 hover:bg-primary rounded-full flex items-center justify-center text-white backdrop-blur-xl transition-all active:scale-90 border border-white/10 shadow-2xl pointer-events-auto"
          >
            <X className="size-6" />
          </button>
          
          <div className="hidden sm:flex items-center gap-3 px-6 py-2.5 bg-green-500/10 backdrop-blur-2xl rounded-2xl border border-green-500/20 shadow-2xl">
              <ShieldCheck className="size-4 text-green-400" />
              <div className="flex flex-col">
                  <span className="text-[10px] font-black uppercase tracking-widest text-white leading-none">Perfect Ad-Shield</span>
                  <span className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest">Active // Vidcore Node</span>
              </div>
          </div>
      </div>
    </div>
  );
}
