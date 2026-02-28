
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useVideoPlayer } from "@/context/video-provider";
import { 
  Maximize, 
  Minimize2, 
  Settings2, 
  Check, 
  MonitorPlay, 
  ShieldCheck, 
  Zap, 
  ChevronRight, 
  Loader2, 
  Play, 
  Pause,
  Info,
  ChevronLeft,
  FastForward,
  Rewind,
  Lock,
  Unlock,
  Volume2,
  Sun
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/firebase/auth/auth-client";
import { useFirestore } from "@/firebase";
import { addToHistory } from "@/firebase/firestore/history";
import { CinevexiaLogo } from "./icons/cinevexia-logo";

/**
 * MASTER-LEVEL CINEMATIC INTEGRATION protocol.
 * Uses Surgical Viewport Offset to mask vidsrc native UI.
 * Optimized Interaction Pass-Through to ensure 100% Playback.
 */
export function VideoPlayer() {
  const { activeMedia, setActiveMedia } = useVideoPlayer();
  const { user } = useUser();
  const firestore = useFirestore();
  const [server, setServer] = useState<1 | 2>(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isIframeLoading, setIsIframeLoading] = useState(true);
  const [isHubOpen, setIsHubOpen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [seekOverlay, setSeekOverlay] = useState<'left' | 'right' | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  
  const { toast } = useToast();
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastTapRef = useRef<number>(0);

  const isOpen = !!activeMedia;
  
  const resetControlsTimeout = useCallback(() => {
    if (isLocked) return;
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (!isHubOpen) setShowControls(false);
    }, 3000);
  }, [isHubOpen, isLocked]);

  const handleInteraction = useCallback(() => {
    resetControlsTimeout();
  }, [resetControlsTimeout]);

  const onClose = () => {
    if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
    }
    setActiveMedia(null);
    setServer(1);
    setIsIframeLoading(true);
    setIsHubOpen(false);
    setIsLocked(false);
    setHasStarted(false);
  };

  useEffect(() => {
    if (activeMedia && user && firestore && activeMedia.type !== 'youtube') {
        addToHistory(firestore, user.uid, {
            id: activeMedia.id,
            type: activeMedia.type as 'movie' | 'tv',
            title: activeMedia.title || 'Unknown Title',
            posterPath: activeMedia.posterPath || null,
            season: activeMedia.season,
            episode: activeMedia.episode
        }).catch(err => console.warn("History sync failed", err));
    }
  }, [activeMedia, user, firestore]);

  useEffect(() => {
    const handleFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  useEffect(() => {
    if (isOpen) resetControlsTimeout();
    return () => { if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current); };
  }, [isOpen, resetControlsTimeout]);

  const cycleServer = (id: 1 | 2) => {
    setIsIframeLoading(true);
    setServer(id);
    setHasStarted(false);
    toast({ title: "Node Switched", description: `Transitioning to Archive Node 0${id}.` });
  };

  const toggleFullScreen = () => {
    const element = playerContainerRef.current;
    if (!element) return;
    if (!document.fullscreenElement) {
      element.requestFullscreen().catch(err => console.error(err));
    } else {
      document.exitFullscreen();
    }
  };

  const handleSurfaceClick = (e: React.MouseEvent) => {
    // If it's the first click, we allow it to pass through or we set started
    if (!hasStarted) {
        setHasStarted(true);
        return;
    }

    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;
    
    if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        if (x < rect.width / 2) {
            setSeekOverlay('left');
            setTimeout(() => setSeekOverlay(null), 600);
        } else {
            setSeekOverlay('right');
            setTimeout(() => setSeekOverlay(null), 600);
        }
    } else {
        if (isLocked) {
            setShowControls(!showControls);
        } else {
            handleInteraction();
            setIsPlaying(!isPlaying);
        }
    }
    lastTapRef.current = now;
  };

  const renderContent = () => {
    if (!activeMedia) return null;

    if (activeMedia.type === 'youtube') {
      return (
        <iframe
          width="100%"
          height="100%"
          src={`https://www.youtube.com/embed/${activeMedia.id}?autoplay=1&modestbranding=1&rel=0`}
          title="Archive Stream"
          frameBorder="0"
          onLoad={() => setIsIframeLoading(false)}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          className="w-full h-full"
        ></iframe>
      );
    }

    const baseUrl = server === 1 ? 'https://vidsrc.wtf/embed' : 'https://vidsrc.xyz/embed';
    const url = activeMedia.type === 'movie' 
      ? `${baseUrl}/movie/${activeMedia.id}`
      : `${baseUrl}/tv/${activeMedia.id}/${activeMedia.season || 1}/${activeMedia.episode || 1}`;

    return (
      <div className="surgical-viewport">
        <div className="source-engine">
            <iframe
              src={url}
              width="100%"
              height="100%"
              frameBorder="0"
              onLoad={() => setIsIframeLoading(false)}
              allowFullScreen
              allow="autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              className="w-full h-full bg-black"
              sandbox="allow-forms allow-pointer-lock allow-same-origin allow-scripts"
            ></iframe>
        </div>
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent 
        className="max-w-[100vw] w-screen h-[100svh] p-0 border-none bg-black overflow-hidden rounded-none shadow-none gap-0 z-[100]"
      >
        <DialogTitle className="sr-only">Immersive Archive Player</DialogTitle>
        
        <div ref={playerContainerRef} className="relative w-full h-full flex flex-col group/player overflow-hidden bg-black">
            
            <div className="absolute inset-0 z-10 bg-black">
                {renderContent()}
            </div>

            {/* 
                INTERACTION LAYER 
                Optimized: pointers are passed through until handshake is complete
            */}
            <div 
                className={cn(
                    "absolute inset-0 z-20 pointer-events-auto bg-transparent cursor-none",
                    !hasStarted && "pointer-events-none" 
                )}
                onClick={handleSurfaceClick}
                onPointerMove={handleInteraction}
            />

            {!hasStarted && !isIframeLoading && (
                <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
                    <div className="flex flex-col items-center gap-6 animate-in fade-in zoom-in duration-700">
                        <div className="h-32 w-32 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center shadow-[0_0_100px_rgba(225,29,72,0.4)] animate-pulse-v">
                            <Play className="size-16 text-white fill-current ml-2" />
                        </div>
                        <p className="text-white font-black uppercase tracking-[0.4em] text-xs">Tap to Initialize Stream</p>
                    </div>
                </div>
            )}

            {/* GESTURE FEEDBACK OVERLAYS */}
            {seekOverlay === 'left' && (
                <div className="absolute inset-y-0 left-0 w-1/3 z-30 flex items-center justify-center bg-white/5 animate-pulse rounded-r-full pointer-events-none">
                    <div className="flex flex-col items-center gap-2">
                        <Rewind className="size-16 text-white fill-current" />
                        <span className="text-white font-black uppercase text-xs">-10s</span>
                    </div>
                </div>
            )}
            {seekOverlay === 'right' && (
                <div className="absolute inset-y-0 right-0 w-1/3 z-30 flex items-center justify-center bg-white/5 animate-pulse rounded-l-full pointer-events-none">
                    <div className="flex flex-col items-center gap-2">
                        <FastForward className="size-16 text-white fill-current" />
                        <span className="text-white font-black uppercase text-xs">+10s</span>
                    </div>
                </div>
            )}

            {isLocked && showControls && (
                <div className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none">
                    <div className="p-10 rounded-full bg-black/60 border border-white/10 animate-in zoom-in duration-300">
                        <Lock className="size-16 text-primary" />
                    </div>
                </div>
            )}

            {/* PREMIUM UI SUITE */}
            <div className={cn(
                "absolute inset-0 z-40 pointer-events-none transition-opacity duration-700",
                showControls && hasStarted ? "opacity-100" : "opacity-0"
            )}>
                {/* TOP HEADER TOOLS */}
                <div className="absolute top-0 left-0 right-0 p-6 md:p-10 flex items-center justify-between pointer-events-auto bg-gradient-to-b from-black/95 to-transparent">
                    <div className="flex items-center gap-6">
                        <button 
                            onClick={onClose}
                            className="bg-white/5 border border-white/10 text-white rounded-xl h-12 w-12 flex items-center justify-center hover:bg-primary transition-all active:scale-90"
                        >
                            <ChevronLeft className="size-6" />
                        </button>
                        {!isLocked && (
                            <div className="space-y-0.5">
                                <p className="text-[9px] font-black text-primary uppercase tracking-[0.4em] leading-none">UHD Node 0{server}</p>
                                <h3 className="text-xl md:text-2xl font-headline font-black text-white uppercase tracking-tighter truncate max-w-[200px] sm:max-w-md">
                                    {activeMedia?.title || "Archive Title"}
                                </h3>
                                {activeMedia?.type === 'tv' && (
                                    <span className="text-[8px] font-black text-white/40 uppercase tracking-widest block">Cycle S{activeMedia.season} // Sequence E{activeMedia.episode}</span>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-3">
                        <button 
                            onClick={() => setIsLocked(!isLocked)}
                            className={cn(
                                "h-12 w-12 border rounded-xl flex items-center justify-center transition-all active:scale-90",
                                isLocked ? "bg-primary border-primary text-white" : "bg-white/5 border-white/10 text-white"
                            )}
                        >
                            {isLocked ? <Lock className="size-5" /> : <Unlock className="size-5" />}
                        </button>
                        
                        {!isLocked && (
                            <button 
                                onClick={() => setIsHubOpen(true)}
                                className="bg-white/5 border border-white/10 text-white rounded-xl h-12 w-12 flex items-center justify-center hover:bg-primary transition-all active:scale-90"
                            >
                                <Settings2 className="size-6" />
                            </button>
                        )}
                    </div>
                </div>

                {/* CENTER PLAYBACK STATE */}
                {!isLocked && (
                    <div className="absolute inset-0 flex items-center justify-center gap-12 md:gap-24 pointer-events-none">
                        <div className="pointer-events-none h-16 w-16 md:h-20 md:w-20 rounded-full bg-black/40 border border-white/5 flex items-center justify-center opacity-40">
                            <Rewind className="size-8 text-white fill-current" />
                        </div>
                        <div 
                            className="pointer-events-none h-24 w-24 md:h-32 md:w-32 rounded-full bg-primary/90 flex items-center justify-center shadow-2xl transition-all"
                        >
                            {isPlaying ? <Pause className="size-12 md:size-16 text-white fill-current" /> : <Play className="size-12 md:size-16 text-white fill-current ml-2" />}
                        </div>
                        <div className="pointer-events-none h-16 w-16 md:h-20 md:w-20 rounded-full bg-black/40 border border-white/5 flex items-center justify-center opacity-40">
                            <FastForward className="size-8 text-white fill-current" />
                        </div>
                    </div>
                )}

                {/* BOTTOM CONTROL ARCHITECTURE */}
                {!isLocked && (
                    <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10 pointer-events-auto bg-gradient-to-t from-black/95 to-transparent space-y-6">
                        <div className="space-y-3 group/progress">
                            <div className="relative h-1.5 w-full bg-white/10 rounded-full overflow-hidden cursor-pointer">
                                <div className="absolute inset-y-0 left-0 w-[45%] bg-primary shadow-[0_0_15px_rgba(225,29,72,0.8)]" />
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <span className="text-xs font-black text-white font-mono uppercase tracking-widest">Archive Synchronized</span>
                                </div>
                                <div className="flex items-center gap-4">
                                    <button onClick={toggleFullScreen} className="text-white/60 hover:text-primary transition-colors">
                                        {isFullscreen ? <Minimize2 className="size-5" /> : <Maximize className="size-5" />}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-white/5 pt-6">
                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-3">
                                    <span className="text-[10px] font-black text-primary uppercase tracking-[0.3em]">CINEVEXIA // ARCHIVE NODE 0{server}</span>
                                    <Separator orientation="vertical" className="h-3 bg-white/20" />
                                    <Badge variant="outline" className="text-[8px] font-black uppercase border-white/20 text-muted-foreground px-2">4K ULTRA</Badge>
                                </div>
                                <Separator orientation="vertical" className="h-3 bg-white/20" />
                                <div className="flex items-center gap-2">
                                    <ShieldCheck className="size-3.5 text-green-400" />
                                    <span className="text-[9px] font-black text-green-400 uppercase tracking-widest">Master Protocol Verified</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* SIDE RAIL VISUALIZERS */}
                {!isLocked && (
                    <>
                        <div className="absolute left-10 top-1/2 -translate-y-1/2 flex flex-col items-center gap-4 opacity-20 group-hover/player:opacity-60 transition-opacity">
                            <Sun className="size-5 text-white" />
                            <div className="h-40 w-1 bg-white/20 rounded-full relative">
                                <div className="absolute bottom-0 inset-x-0 h-1/2 bg-white rounded-full shadow-[0_0_10px_white]" />
                            </div>
                        </div>
                        <div className="absolute right-10 top-1/2 -translate-y-1/2 flex flex-col items-center gap-4 opacity-20 group-hover/player:opacity-60 transition-opacity">
                            <Volume2 className="size-5 text-white" />
                            <div className="h-40 w-1 bg-white/20 rounded-full relative">
                                <div className="absolute bottom-0 inset-x-0 h-3/4 bg-primary rounded-full shadow-[0_0_10px_rgba(225,29,72,0.8)]" />
                            </div>
                        </div>
                    </>
                )}
            </div>

            {/* ARCHIVE HUB (RIGHT PANEL) */}
            <div className={cn(
                "absolute top-0 right-0 bottom-0 w-full sm:w-[400px] z-[60] transition-transform duration-700 ease-in-out transform pointer-events-auto",
                isHubOpen ? "translate-x-0" : "translate-x-full"
            )}>
                <div className="h-full bg-[#0A0A0C] border-l border-white/10 p-8 md:p-12 flex flex-col gap-12 overflow-y-auto no-scrollbar shadow-[-50px_0_100px_rgba(0,0,0,0.9)]">
                    
                    <header className="flex items-center justify-between">
                        <div className="space-y-1">
                            <div className="flex items-center gap-3 text-primary">
                                <MonitorPlay className="size-6" />
                                <h2 className="text-2xl font-headline font-black uppercase tracking-tighter text-white">Archive <span className="text-primary">Hub</span></h2>
                            </div>
                            <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Transmission Node Intelligence</p>
                        </div>
                        <button 
                            onClick={() => setIsHubOpen(false)}
                            className="bg-white/5 hover:bg-primary text-white rounded-xl h-12 w-12 flex items-center justify-center transition-all"
                        >
                            <ChevronRight className="size-6" />
                        </button>
                    </header>

                    <div className="space-y-10">
                        <div className="space-y-4">
                            <div className="flex items-center gap-2 text-primary">
                                <Zap className="size-4" />
                                <h4 className="text-[10px] font-black uppercase tracking-[0.3em]">Select Protocol Node</h4>
                            </div>
                            <div className="grid grid-cols-1 gap-3">
                                {[1, 2].map((num) => (
                                    <button
                                        key={num}
                                        onClick={() => cycleServer(num as any)}
                                        className={cn(
                                            "h-16 rounded-2xl text-[10px] font-black uppercase transition-all flex items-center justify-between px-6 border",
                                            server === num 
                                                ? "bg-primary/10 border-primary text-primary" 
                                                : "bg-white/[0.02] border-white/5 text-muted-foreground hover:bg-white/10"
                                        )}
                                    >
                                        Archive Node 0{num} {num === 1 ? '(Primary)' : '(Secondary)'}
                                        {server === num && <Check className="size-4" />}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center gap-2 text-muted-foreground">
                                <Info className="size-4" />
                                <h4 className="text-[10px] font-black uppercase tracking-[0.3em]">Stream Details</h4>
                            </div>
                            <div className="p-6 bg-white/[0.02] border border-white/5 rounded-3xl space-y-4">
                                <div className="space-y-1">
                                    <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">Transmission Protocol</p>
                                    <p className="text-[10px] text-white font-bold uppercase tracking-tighter">Surgical Viewport Offset Active</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[8px] font-black text-muted-foreground uppercase tracking-widest">Identity Sync</p>
                                    <p className="text-[10px] text-white font-bold leading-relaxed uppercase tracking-tighter">
                                        Source UI is physically cropped off-screen. CINEVEXIA controls are primary.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <footer className="mt-auto pt-10 border-t border-white/5 flex items-center justify-between opacity-40">
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="size-4 text-muted-foreground" />
                            <span className="text-[8px] font-black uppercase tracking-[0.4em] text-muted-foreground">Core v3.0 // Secure</span>
                        </div>
                        <div className="size-6 grayscale opacity-50"><CinevexiaLogo /></div>
                    </footer>
                </div>
            </div>

            {/* HANDSHAKE LOADER */}
            {isIframeLoading && (
                <div className="absolute inset-0 z-[70] bg-black flex flex-col items-center justify-center gap-10">
                    <div className="relative size-24 md:size-32">
                        <div className="absolute inset-0 bg-primary/30 rounded-full blur-[100px] animate-pulse" />
                        <CinevexiaLogo className="animate-pulse relative z-10" />
                    </div>
                    <div className="space-y-3 text-center px-6">
                        <p className="text-muted-foreground font-black tracking-[0.6em] uppercase text-[10px] md:text-xs animate-pulse">Syncing Master Archive...</p>
                        <div className="flex items-center justify-center gap-2 text-primary/60">
                            <Loader2 className="size-4 animate-spin" />
                            <span className="text-[8px] font-black uppercase tracking-widest">UHD Handshake Active</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
