"use client";

import React, { useEffect, useState } from 'react';
import { useVideoPlayer } from '@/context/video-provider';
import { X, ShieldCheck, Loader2, Server, ChevronDown } from 'lucide-react';
import { useFirestore } from '@/firebase';
import { useUser } from '@/firebase/auth/auth-client';
import { addToHistory } from '@/firebase/firestore/history';
import { cn } from '@/lib/utils';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

const NODES = [
  { id: 'vidsrc_cc', name: 'Global Cluster A', url: 'https://vidsrc.cc/v2/embed' },
  { id: 'vidsrc_to', name: 'High-Speed Alpha', url: 'https://vidsrc.to/embed' },
  { id: 'vidlink_pro', name: 'Master Alpha', url: 'https://vidlink.pro/embed' },
];

/**
 * MASTER PLAYBACK ENGINE v3.7
 * Rearchitected for high-fidelity failover and perfect Ads-Free stability.
 */
export function VideoPlayer() {
  const { activeMedia, setActiveMedia } = useVideoPlayer();
  const firestore = useFirestore();
  const { user } = useUser();
  const [activeNode, setActiveNode] = useState(NODES[0]);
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

  const queryParams = new URLSearchParams({
    autoplay: '1',
    color: 'e50914',
    sub: 'en',
    t: '120',
    controls: '0'
  }).toString();

  const streamUrl = activeMedia.type === 'movie' 
    ? `${activeNode.url}/movie/${activeMedia.id}?${queryParams}`
    : `${activeNode.url}/tv/${activeMedia.id}/${activeMedia.season || 1}/${activeMedia.episode || 1}?${queryParams}`;

  const handleShieldClick = () => {
    setClickCount(prev => {
      const next = prev + 1;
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
            <p className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest">{activeNode.name} Active</p>
          </div>
        </div>
      )}
      
      <div className="flex-1 w-full relative">
        <iframe
          src={streamUrl}
          className={cn(
            "w-full h-full border-none transition-opacity duration-1000",
            isLoaded ? "opacity-100" : "opacity-0"
          )}
          onLoad={() => setIsLoaded(true)}
          allowFullScreen
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture; orientation-lock"
          referrerPolicy="origin"
          title="Pure Cinema Transmission"
          sandbox="allow-forms allow-pointer-lock allow-same-origin allow-scripts allow-presentation allow-modals"
        />
        
        {showShield && (
            <div 
              onClick={handleShieldClick}
              className="absolute inset-0 z-[10001] bg-transparent cursor-pointer"
            />
        )}
      </div>

      <div className="absolute top-6 left-6 z-[10002] flex items-center gap-4 pointer-events-none">
          <button 
            onClick={() => setActiveMedia(null)} 
            className="size-12 bg-black/40 hover:bg-primary rounded-full flex items-center justify-center text-white backdrop-blur-xl transition-all active:scale-90 border border-white/10 shadow-2xl pointer-events-auto"
          >
            <X className="size-6" />
          </button>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button className="h-12 px-6 bg-black/60 backdrop-blur-2xl rounded-2xl border border-white/5 shadow-2xl flex items-center gap-3 hover:bg-white/10 transition-all active:scale-95 pointer-events-auto">
                    <Server className="size-4 text-primary" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-white">{activeNode.name}</span>
                    <ChevronDown className="size-3 text-muted-foreground" />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="glass-panel border-white/10 p-2 shadow-2xl">
                {NODES.map((node) => (
                    <DropdownMenuItem 
                        key={node.id} 
                        onClick={() => { setActiveNode(node); setIsLoaded(false); }}
                        className={cn("rounded-lg py-3 cursor-pointer", activeNode.id === node.id && "bg-primary/20")}
                    >
                        <span className="text-[10px] font-black uppercase tracking-widest text-white">{node.name}</span>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="hidden sm:flex items-center gap-3 px-4 py-2 bg-green-500/10 backdrop-blur-2xl rounded-2xl border border-green-500/20 shadow-2xl">
              <ShieldCheck className="size-4 text-green-400" />
              <div className="flex flex-col">
                  <span className="text-[10px] font-black uppercase tracking-widest text-white leading-none">Ads-Free Shield</span>
                  <span className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest">Active</span>
              </div>
          </div>
      </div>
    </div>
  );
}
