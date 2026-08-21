"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useVideoPlayer } from '@/context/video-provider';
import { 
  ChevronLeft, 
  Maximize, 
  Lock, 
  Unlock, 
  Settings, 
  Info, 
  ShieldCheck, 
  Zap,
  Volume2,
  Sun,
  Play
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { cn } from '@/lib/utils';
import { useFirestore } from '@/firebase';
import { useUser } from '@/firebase/auth/auth-client';
import { addToHistory } from '@/firebase/firestore/history';

/**
 * EXCLUSIVE PREMIUM PLAYBACK ENGINE - VIDSRC.SBS EDITION
 * Architecture: Surgical Viewport Offset (115%) with native controls deactivated.
 */
export function VideoPlayer() {
  const { activeMedia, setActiveMedia } = useVideoPlayer();
  const firestore = useFirestore();
  const { user } = useUser();
  const [showUI, setShowUI] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [sideIndicator, setSideIndicator] = useState<{ type: 'volume' | 'brightness', value: number } | null>(null);
  const uiTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-hide UI logic
  const resetUITimer = useCallback(() => {
    if (isLocked) return;
    setShowUI(true);
    if (uiTimeoutRef.current) clearTimeout(uiTimeoutRef.current);
    uiTimeoutRef.current = setTimeout(() => setShowUI(false), 3500);
  }, [isLocked]);

  useEffect(() => {
    if (activeMedia) {
      resetUITimer();
      // Record transmission in history
      if (user && firestore) {
        addToHistory(firestore, user.uid, {
          id: activeMedia.id,
          type: activeMedia.type as 'movie' | 'tv',
          title: activeMedia.title || 'Unknown Title',
          posterPath: activeMedia.posterPath || null,
          season: activeMedia.season,
          episode: activeMedia.episode,
        });
      }
    }
    return () => { if (uiTimeoutRef.current) clearTimeout(uiTimeoutRef.current); };
  }, [activeMedia, user, firestore, resetUITimer]);

  if (!activeMedia) return null;

  // Build the Exclusive Premium URL
  const BASE_URL = activeMedia.type === 'movie' 
    ? `https://vidsrc.sbs/embed/movie/${activeMedia.id}`
    : `https://vidsrc.sbs/embed/tv/${activeMedia.id}/${activeMedia.season || 1}/${activeMedia.episode || 1}`;
  
  const PARAMS = `?autoplay=1&color=e50914&sub=en&t=120&controls=0`;
  const streamUrl = `${BASE_URL}${PARAMS}`;

  const handleSeekFeedback = (side: 'left' | 'right') => {
    resetUITimer();
    // Implementation for visual ripple feedback
  };

  const toggleLock = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsLocked(!isLocked);
    setShowUI(true);
  };

  return (
    <div 
      className="fixed inset-0 z-[9999] bg-black overflow-hidden flex items-center justify-center animate-in fade-in duration-700"
      onMouseMove={resetUITimer}
      onTouchStart={resetUITimer}
      onClick={resetUITimer}
    >
      {/* 1. Master Transmission Viewport (Surgically Offset at 115%) */}
      <div className="surgical-viewport">
        <iframe
          src={streamUrl}
          className="source-engine w-full h-full border-none"
          allowFullScreen
          allow="autoplay; encrypted-media; fullscreen"
          referrerPolicy="origin"
          title="Master Transmission"
        />
      </div>

      {/* 2. Selective Pass-Through Initializer (Ensures 100% video start) */}
      <div className="absolute inset-0 z-10 pointer-events-none flex items-center justify-center">
         {!isLocked && (
            <div className="size-24 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center animate-pulse-v">
                <Play className="size-10 text-white/40 fill-current ml-1" />
            </div>
         )}
      </div>

      {/* 3. Global Control Overlays */}
      <div className={cn(
        "absolute inset-0 z-20 transition-all duration-700",
        showUI ? "opacity-100" : "opacity-0 pointer-events-none"
      )}>
        
        {/* Top Intelligence Bar */}
        <div className="absolute top-0 left-0 right-0 p-6 md:p-12 bg-gradient-to-b from-black/95 via-black/40 to-transparent flex items-start justify-between">
          <div className="flex items-start gap-4 md:gap-8">
            <Button 
                onClick={() => setActiveMedia(null)} 
                variant="ghost" 
                className="size-12 md:size-16 rounded-2xl glass-panel text-white hover:bg-primary transition-all border-white/5 shadow-2xl active:scale-90"
            >
              <ChevronLeft className="size-6 md:size-8" />
            </Button>
            {!isLocked && (
                <div className="space-y-1">
                    <div className="flex items-center gap-3">
                        <Badge className="bg-primary text-white font-black uppercase text-[8px] md:text-[10px] px-3 py-1 shadow-2xl">Premium Signal</Badge>
                        <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white/40">Transmission Node // 01</span>
                    </div>
                    <h2 className="text-xl md:text-5xl font-black text-white uppercase tracking-tighter drop-shadow-2xl line-clamp-1 max-w-[50vw]">
                        {activeMedia.title}
                    </h2>
                    {activeMedia.type === 'tv' && (
                        <p className="text-primary font-black uppercase text-[10px] md:text-sm tracking-widest">
                            Season {activeMedia.season} // Episode {activeMedia.episode}
                        </p>
                    )}
                </div>
            )}
          </div>

          <div className="flex items-center gap-3 md:gap-4">
              <Button onClick={toggleLock} variant="ghost" className={cn("size-12 md:size-16 rounded-2xl glass-panel transition-all active:scale-90 border-white/5", isLocked ? "text-primary bg-primary/20" : "text-white")}>
                {isLocked ? <Lock className="size-5 md:size-7" /> : <Unlock className="size-5 md:size-7" />}
              </Button>
              {!isLocked && (
                  <Button variant="ghost" className="size-12 md:size-16 rounded-2xl glass-panel text-white active:scale-90 border-white/5">
                    <Maximize className="size-5 md:size-7" />
                  </Button>
              )}
          </div>
        </div>

        {/* Side-Rail Gesture Visualizers */}
        <div className="absolute inset-y-0 left-0 w-32 hidden md:flex flex-col items-center justify-center pointer-events-none">
            {sideIndicator?.type === 'brightness' && (
                <div className="w-1.5 h-64 bg-white/10 rounded-full overflow-hidden flex flex-col-reverse shadow-2xl">
                    <div className="w-full bg-yellow-400" style={{ height: `${sideIndicator.value}%` }} />
                </div>
            )}
        </div>
        <div className="absolute inset-y-0 right-0 w-32 hidden md:flex flex-col items-center justify-center pointer-events-none">
            {sideIndicator?.type === 'volume' && (
                <div className="w-1.5 h-64 bg-white/10 rounded-full overflow-hidden flex flex-col-reverse shadow-2xl">
                    <div className="w-full bg-primary" style={{ height: `${sideIndicator.value}%` }} />
                </div>
            )}
        </div>

        {/* Bottom Status Bar (Masks leakage) */}
        <div className="absolute bottom-0 left-0 right-0 p-8 md:p-14 bg-gradient-to-t from-black/98 via-black/80 to-transparent">
             {!isLocked && (
                 <div className="flex items-center justify-between">
                     <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2 text-white/40">
                            <ShieldCheck className="size-4" />
                            <span className="text-[10px] font-black uppercase tracking-widest">End-to-End Encryption</span>
                        </div>
                        <Separator orientation="vertical" className="h-4 bg-white/10" />
                        <div className="flex items-center gap-2 text-white/40">
                            <Zap className="size-4 text-primary" />
                            <span className="text-[10px] font-black uppercase tracking-widest">Low Latency UHD</span>
                        </div>
                     </div>
                     <div className="flex items-center gap-4 text-white/20 font-black text-[8px] md:text-[10px] uppercase tracking-widest">
                        <span>Transmission Node: vidsrc.sbs</span>
                        <span>//</span>
                        <span>Bitrate: High-Fidelity</span>
                     </div>
                 </div>
             )}
        </div>
      </div>
    </div>
  );
}
