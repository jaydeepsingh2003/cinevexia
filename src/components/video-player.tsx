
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
  ChevronLeft,
  Lock,
  Unlock,
  Info,
  Server,
  Volume2,
  Sun
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/firebase/auth/auth-client";
import { useFirestore } from "@/firebase";
import { addToHistory } from "@/firebase/firestore/history";
import { CinevexiaLogo } from "./icons/cinevexia-logo";

export function VideoPlayer() {
  const { activeMedia, setActiveMedia } = useVideoPlayer();
  const { user } = useUser();
  const firestore = useFirestore();
  const [server, setServer] = useState<1 | 2 | 3 | 4>(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isIframeLoading, setIsIframeLoading] = useState(true);
  const [isHubOpen, setIsHubOpen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [showSeekRipple, setShowSeekRipple] = useState<'forward' | 'backward' | null>(null);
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

  const cycleServer = (id: 1 | 2 | 3 | 4) => {
    setIsIframeLoading(true);
    setServer(id);
    toast({ 
        title: "Viduki Sync", 
        description: `Signal re-routed to Master Node 0${id}.` 
    });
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

  const handleSeekGesture = (e: React.MouseEvent | React.TouchEvent) => {
    if (isLocked) return;
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;
    
    if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
        const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
        const width = window.innerWidth;
        if (clientX < width / 2) {
            setShowSeekRipple('backward');
            setTimeout(() => setShowSeekRipple(null), 600);
        } else {
            setShowSeekRipple('forward');
            setTimeout(() => setShowSeekRipple(null), 600);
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
          src={`https://www.youtube.com/embed/${activeMedia.id}?autoplay=1&modestbranding=1&rel=0&showinfo=0`}
          title="Archive Stream"
          frameBorder="0"
          onLoad={() => setIsIframeLoading(false)}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          className="w-full h-full"
        ></iframe>
      );
    }

    // Master Viduki API Logic (Nodes 1-4)
    // Synchronized with specific parameters provided
    const colorHex = "FF2A2A";
    const baseUrl = `https://viduki.net/${server}`;
    const url = activeMedia.type === 'movie' 
      ? `${baseUrl}/movie/${activeMedia.id}?color=${colorHex}`
      : `${baseUrl}/tv/${activeMedia.id}/${activeMedia.season || 1}/${activeMedia.episode || 1}?color=${colorHex}`;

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
              referrerPolicy="origin"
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
        <DialogTitle className="sr-only">CINEVEXIA Production Player</DialogTitle>
        
        <div 
          ref={playerContainerRef} 
          className="relative w-full h-full flex flex-col group/player overflow-hidden bg-black"
          onPointerMove={handleInteraction}
          onPointerDown={handleInteraction}
          onClick={handleSeekGesture}
        >
            {/* Playback Layer */}
            <div className="absolute inset-0 z-10 bg-black pointer-events-auto">
                {renderContent()}
            </div>

            {/* Gesture Feedback Ripples */}
            {showSeekRipple && (
                <div className={cn(
                    "absolute inset-y-0 w-1/2 z-50 flex items-center justify-center pointer-events-none transition-all duration-500",
                    showSeekRipple === 'backward' ? "left-0 bg-white/5" : "right-0 bg-white/5"
                )}>
                    <div className="flex flex-col items-center gap-4 animate-pulse">
                        <div className="size-20 rounded-full bg-white/10 flex items-center justify-center backdrop-blur-xl">
                            <span className="text-white font-black text-xl">{showSeekRipple === 'backward' ? '-10s' : '+10s'}</span>
                        </div>
                    </div>
                </div>
            )}

            {/* Premium Control Overlay */}
            <div className={cn(
                "absolute inset-0 z-40 transition-opacity duration-700 pointer-events-none",
                showControls ? "opacity-100" : "opacity-0"
            )}>
                {/* Top Interface */}
                <div className="absolute top-0 left-0 right-0 p-6 md:p-10 flex items-center justify-between pointer-events-auto bg-gradient-to-b from-black/95 via-black/40 to-transparent">
                    <div className="flex items-center gap-6">
                        <button 
                            onClick={onClose}
                            className="bg-white/5 border border-white/10 text-white rounded-xl h-12 w-12 flex items-center justify-center hover:bg-primary transition-all active:scale-90"
                        >
                            <ChevronLeft className="size-6" />
                        </button>
                        {!isLocked && (
                            <div className="space-y-0.5">
                                <p className="text-[9px] font-black text-primary uppercase tracking-[0.4em] leading-none">Transmission Node 0{server}</p>
                                <h3 className="text-xl md:text-2xl font-headline font-black text-white uppercase tracking-tighter truncate max-w-[180px] sm:max-w-md">
                                    {activeMedia?.title || "Transmission"}
                                </h3>
                                {activeMedia?.type === 'tv' && (
                                    <span className="text-[8px] font-black text-white/40 uppercase tracking-widest block">Season {activeMedia.season} // Episode {activeMedia.episode}</span>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-3">
                        <button 
                            onClick={(e) => { e.stopPropagation(); setIsLocked(!isLocked); }}
                            className={cn(
                                "h-12 w-12 border rounded-xl flex items-center justify-center transition-all active:scale-90",
                                isLocked ? "bg-primary border-primary text-white" : "bg-white/5 border-white/10 text-white"
                            )}
                        >
                            {isLocked ? <Lock className="size-5" /> : <Unlock className="size-5" />}
                        </button>
                        
                        {!isLocked && (
                            <button 
                                onClick={(e) => { e.stopPropagation(); setIsHubOpen(true); }}
                                className="bg-white/5 border border-white/10 text-white rounded-xl h-12 w-12 flex items-center justify-center hover:bg-primary transition-all active:scale-90"
                            >
                                <Settings2 className="size-6" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Side Rails (MX Pro Style) */}
                {!isLocked && (
                    <>
                        <div className="absolute left-6 top-1/2 -translate-y-1/2 h-48 w-1.5 bg-white/5 rounded-full overflow-hidden hidden md:block">
                            <div className="absolute bottom-0 inset-x-0 bg-blue-500 h-1/2 shadow-[0_0_10px_rgba(59,130,246,0.8)]" />
                            <Sun className="absolute top-2 left-1/2 -translate-x-1/2 size-3 text-white/40" />
                        </div>
                        <div className="absolute right-6 top-1/2 -translate-y-1/2 h-48 w-1.5 bg-white/5 rounded-full overflow-hidden hidden md:block">
                            <div className="absolute bottom-0 inset-x-0 bg-primary h-2/3 shadow-[0_0_10px_rgba(225,29,72,0.8)]" />
                            <Volume2 className="absolute top-2 left-1/2 -translate-x-1/2 size-3 text-white/40" />
                        </div>
                    </>
                )}

                {/* Bottom Interface */}
                {!isLocked && (
                    <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10 pointer-events-auto bg-gradient-to-t from-black/95 via-black/40 to-transparent space-y-6">
                        <div className="space-y-3">
                            <div className="relative h-1.5 w-full bg-white/10 rounded-full overflow-hidden cursor-pointer hover:h-2 transition-all">
                                <div className="absolute inset-y-0 left-0 w-[45%] bg-primary shadow-[0_0_15px_rgba(225,29,72,0.8)] animate-pulse" />
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <span className="text-[10px] font-black text-white/40 font-mono uppercase tracking-[0.2em]">Transmission Sync // 4K ULTRA</span>
                                </div>
                                <div className="flex items-center gap-6">
                                    <button onClick={(e) => { e.stopPropagation(); toggleFullScreen(); }} className="text-white/60 hover:text-primary transition-all">
                                        {isFullscreen ? <Minimize2 className="size-5" /> : <Maximize className="size-5" />}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-white/5 pt-6">
                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-3">
                                    <span className="text-[10px] font-black text-primary uppercase tracking-[0.3em]">CINEVEXIA // NODE 0{server}</span>
                                    <Separator orientation="vertical" className="h-3 bg-white/20" />
                                    <Badge variant="outline" className="text-[8px] font-black uppercase border-white/20 text-muted-foreground px-2">MASTER FEED</Badge>
                                </div>
                                <Separator orientation="vertical" className="h-3 bg-white/20" />
                                <div className="flex items-center gap-2">
                                    <ShieldCheck className="size-3.5 text-green-400" />
                                    <span className="text-[9px] font-black text-green-400 uppercase tracking-widest">Viduki Secure Link</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Archive Hub Panel */}
            <div className={cn(
                "absolute top-0 right-0 bottom-0 w-full sm:w-[400px] z-[60] transition-transform duration-700 ease-in-out transform pointer-events-auto",
                isHubOpen ? "translate-x-0" : "translate-x-full"
            )}>
                <div className="h-full bg-[#050507] border-l border-white/5 p-8 flex flex-col gap-12 shadow-[-40px_0_80px_rgba(0,0,0,0.9)] overflow-y-auto no-scrollbar">
                    <header className="flex items-center justify-between">
                        <div className="space-y-1">
                            <div className="flex items-center gap-3 text-primary">
                                <Server className="size-6" />
                                <h2 className="text-xl font-headline font-black uppercase tracking-tighter text-white">Archive <span className="text-primary">Hub</span></h2>
                            </div>
                            <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-widest">Viduki Node Controller</p>
                        </div>
                        <button 
                            onClick={() => setIsHubOpen(false)}
                            className="bg-white/5 hover:bg-primary text-white rounded-xl h-11 w-11 flex items-center justify-center transition-all"
                        >
                            <ChevronRight className="size-5" />
                        </button>
                    </header>

                    <div className="space-y-10">
                        <div className="space-y-4">
                            <div className="flex items-center gap-2 text-primary ml-1">
                                <Zap className="size-4" />
                                <h4 className="text-[10px] font-black uppercase tracking-[0.3em]">Viduki Nodes</h4>
                            </div>
                            <div className="grid grid-cols-1 gap-3">
                                {[
                                    { id: 1, name: "Node 01: Multi Server", quality: "UHD Optimized" },
                                    { id: 2, name: "Node 02: Multi Language", quality: "Global Selection" },
                                    { id: 3, name: "Node 03: Multi Embeds", quality: "Redundant Relay" },
                                    { id: 4, name: "Node 04: Premium", quality: "4K Cinema" }
                                ].map((n) => (
                                    <button
                                        key={n.id}
                                        onClick={() => cycleServer(n.id as 1|2|3|4)}
                                        className={cn(
                                            "h-16 rounded-2xl text-[10px] font-black uppercase transition-all flex items-center justify-between px-6 border group/node",
                                            server === n.id 
                                                ? "bg-primary/10 border-primary text-primary" 
                                                : "bg-white/[0.02] border-white/5 text-muted-foreground hover:bg-white/10"
                                        )}
                                    >
                                        <div className="flex flex-col items-start gap-1">
                                            <span>{n.name}</span>
                                            <span className="text-[8px] opacity-40 group-hover/node:opacity-100">{n.quality} Signal</span>
                                        </div>
                                        {server === n.id && <Check className="size-4" />}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="p-6 bg-white/[0.02] border border-white/5 rounded-3xl space-y-4">
                            <div className="flex items-center gap-2">
                                <Info className="size-4 text-muted-foreground" />
                                <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground">Master Dossier</h4>
                            </div>
                            <p className="text-[9px] text-white/60 font-bold leading-relaxed uppercase tracking-tighter">
                                DIRECT VIDUKI HANDSHAKE ACTIVE: PROTOCOL SYNCHRONIZED WITH {server === 1 ? 'MULTI-SERVER' : server === 2 ? 'MULTI-LANGUAGE' : server === 3 ? 'MULTI-EMBEDS' : 'PREMIUM'} NODE. UNRESTRICTED UHD TRANSMISSION ENABLED.
                            </p>
                        </div>
                    </div>

                    <footer className="mt-auto pt-8 border-t border-white/5 flex items-center justify-between opacity-30">
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="size-4 text-muted-foreground" />
                            <span className="text-[8px] font-black uppercase tracking-[0.4em] text-muted-foreground">Transmission Ver 4.9</span>
                        </div>
                        <div className="size-5 grayscale opacity-50"><CinevexiaLogo /></div>
                    </footer>
                </div>
            </div>

            {/* Universal Loading Catalyst */}
            {isIframeLoading && (
                <div className="absolute inset-0 z-[70] bg-black flex flex-col items-center justify-center gap-10">
                    <div className="relative size-20 md:size-28">
                        <div className="absolute inset-0 bg-primary/20 rounded-full blur-[80px] animate-pulse" />
                        <CinevexiaLogo className="animate-pulse relative z-10" />
                    </div>
                    <div className="space-y-2 text-center">
                        <p className="text-muted-foreground font-black tracking-[0.6em] uppercase text-[9px] md:text-[10px] animate-pulse">Establishing Node 0{server} Link...</p>
                        <div className="flex items-center justify-center gap-2 text-primary/40">
                            <Loader2 className="size-3.5 animate-spin" />
                            <span className="text-[8px] font-black uppercase tracking-widest">Viduki Protocol Handshake</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
