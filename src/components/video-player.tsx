"use client";

import React, { useEffect, useState } from 'react';
import { useVideoPlayer } from '@/context/video-provider';
import { X, ShieldCheck, Loader2 } from 'lucide-react';
import { useFirestore } from '@/firebase';
import { useUser } from '@/firebase/auth/auth-client';
import { addToHistory } from '@/firebase/firestore/history';
import { cn } from '@/lib/utils';

/**
 * MASTER PLAYBACK ENGINE - VIDCORE.ORG EXCLUSIVE NODE
 * Re-architected for stable Full-Screen support and 100% Mobile Parity.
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
      
      // Ensure the body doesn't scroll while playing
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [activeMedia, user, firestore]);

  if (!activeMedia || activeMedia.type === 'youtube') return null;

  /**
   * VIDCORE MASTER HANDSHAKE
   * Pointing to documentation-standard endpoints.
   */
  const baseUrl = `https://vidcore.org/embed/${activeMedia.type}/${activeMedia.id}`;
  const queryParams = new URLSearchParams({
    autoplay: '1',
    color: 'e50914',
    sub: 'en',
    t: '120',
    controls: '0'
  }).toString();

  const streamUrl = activeMedia.type === 'movie' 
    ? `${baseUrl}?${queryParams}`
    : `${baseUrl}/${activeMedia.season || 1}/${activeMedia.episode || 1}?${queryParams}`;

  /**
   * AD-SHIELD INTERCEPTOR
   * Sanitizes the environment by capturing initial ad-traps.
   */
  const handleShieldClick = (e: React.MouseEvent | React.TouchEvent) => {
    setClickCount(prev => {
      const next = prev + 1;
      // Usually 2 clicks are needed to exhaust the typical embed provider ad scripts
      if (next >= 2) {
        setShowShield(false);
      }
      return next;
    });
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black animate-in fade-in duration-500 overflow-hidden flex flex-col">
      {/* 1. LOADING CATALYST */}
      {!isLoaded && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-[10003] bg-black gap-6">
          <div className="relative">
            <Loader2 className="size-14 text-primary animate-spin" />
            <div className="absolute inset-0 blur-2xl bg-primary/20 rounded-full animate-pulse -z-10" />
          </div>
          <div className="space-y-1 text-center">
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-white animate-pulse">Initializing Pure Stream</p>
            <p className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest">Vidcore Master Node Transmission</p>
          </div>
        </div>
      )}
      
      {/* 2. MASTER TRANSMISSION LAYER */}
      <div className="flex-1 w-full relative">
        <iframe
          src={streamUrl}
          className={cn(
            "w-full h-full border-none transition-opacity duration-1000",
            isLoaded ? "opacity-100" : "opacity-0"
          )}
          onLoad={() => setIsLoaded(true)}
          allowFullScreen
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          referrerPolicy="origin"
          title="Pure Cinema Transmission"
          /* 
             REINFORCED ADS-FREE SANDBOX:
             - Omitted 'allow-popups' to physically kill ad windows.
             - Included 'allow-modals' for player settings compatibility.
          */
          sandbox="allow-forms allow-pointer-lock allow-same-origin allow-scripts allow-presentation allow-modals"
        />
        
        {/* 3. AD-SHIELD INTERCEPTOR */}
        {showShield && (
            <div 
              onClick={handleShieldClick}
              onTouchStart={handleShieldClick}
              className="absolute inset-0 z-[10001] bg-transparent cursor-pointer touch-none"
              title="Initialize Clean Stream"
            />
        )}
      </div>

      {/* 4. PREMIUM INTERFACE */}
      <div className="absolute top-6 left-6 z-[10002] flex items-center gap-4 pointer-events-none">
          <button 
            onClick={() => setActiveMedia(null)} 
            className="size-12 bg-black/40 hover:bg-primary rounded-full flex items-center justify-center text-white backdrop-blur-xl transition-all active:scale-90 border border-white/10 shadow-2xl pointer-events-auto"
            aria-label="Close Player"
          >
            <X className="size-6" />
          </button>
          
          <div className="flex items-center gap-3 px-4 py-2 bg-black/60 backdrop-blur-2xl rounded-2xl border border-white/5 shadow-2xl">
              <ShieldCheck className="size-4 text-green-400" />
              <div className="flex flex-col">
                  <span className="text-[10px] font-black uppercase tracking-widest text-white leading-none">Secure Link</span>
                  <span className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest">Vidcore Master Node</span>
              </div>
          </div>
      </div>
    </div>
  );
}
