"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useVideoPlayer } from "@/context/video-provider";
import { X, Maximize, Minimize2, Settings2, Check, MonitorPlay, ShieldCheck, Zap, ChevronRight, Loader2, Play, Info } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "./ui/badge";
import { Separator } from "./ui/separator";
import { useUser } from "@/firebase/auth/auth-client";
import { useFirestore } from "@/firebase";
import { addToHistory } from "@/firebase/firestore/history";
import { CinevexiaLogo } from "./icons/cinevexia-logo";

export function VideoPlayer() {
  const { activeMedia, setActiveMedia } = useVideoPlayer();
  const { user } = useUser();
  const firestore = useFirestore();
  const [server, setServer] = useState<1 | 2>(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isIframeLoading, setIsIframeLoading] = useState(true);
  const [isHubOpen, setIsHubOpen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const { toast } = useToast();
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const isOpen = !!activeMedia;
  
  const resetControlsTimeout = useCallback(() => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (!isHubOpen) setShowControls(false);
    }, 3000);
  }, [isHubOpen]);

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

    // Strictly Node 1 and Node 2 from vidsrc.wtf as requested
    const url = activeMedia.type === 'movie' 
      ? `https://vidsrc.wtf/api/${server}/movie/?id=${activeMedia.id}`
      : `https://vidsrc.wtf/api/${server}/tv/?id=${activeMedia.id}&s=${activeMedia.season || 1}&e=${activeMedia.episode || 1}`;

    return (
      <iframe
        src={url}
        width="100%"
        height="100%"
        frameBorder="0"
        onLoad={() => setIsIframeLoading(false)}
        allowFullScreen
        allow="autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        referrerPolicy="no-referrer"
        sandbox="allow-forms allow-pointer-lock allow-same-origin allow-scripts"
        className="w-full h-full bg-black"
      ></iframe>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent 
        className="max-w-[100vw] w-screen h-[100svh] p-0 border-none bg-black overflow-hidden rounded-none shadow-none gap-0 z-[100]"
        onPointerMove={handleInteraction}
        onClick={handleInteraction}
      >
        <DialogTitle className="sr-only">Studio Immersive Player</DialogTitle>
        
        <div ref={playerContainerRef} className="relative w-full h-full flex flex-col group/player overflow-hidden bg-black">
            
            <div className="absolute inset-0 z-10 bg-black">
                {renderContent()}
            </div>

            {/* High-Sensitivity Interaction Layer */}
            <div className={cn(
                "absolute inset-0 z-30 pointer-events-none transition-opacity duration-700",
                showControls ? "opacity-100" : "opacity-0"
            )}>
                
                {/* Top Control Suite */}
                <div className="absolute top-0 left-0 right-0 p-6 md:p-10 flex items-center justify-between pointer-events-auto bg-gradient-to-b from-black/80 to-transparent">
                    <div className="flex flex-col gap-4">
                        <div className="flex items-center gap-3">
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                onClick={onClose}
                                className="bg-black/60 border border-white/10 text-white rounded-full h-12 w-12 hover:bg-primary transition-all active:scale-90"
                            >
                                <X className="size-6" />
                            </Button>
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                onClick={toggleFullScreen}
                                className="bg-black/60 border border-white/10 text-white rounded-full h-12 w-12 hover:bg-primary transition-all active:scale-90"
                            >
                                {isFullscreen ? <Minimize2 className="size-6" /> : <Maximize className="size-6" />}
                            </Button>
                            <div className="hidden sm:flex items-center gap-2 bg-green-500/20 border border-green-500/30 px-4 py-2 rounded-full">
                                <ShieldCheck className="size-4 text-green-400" />
                                <span className="text-[10px] font-black text-green-400 uppercase tracking-widest">Secure Transmission</span>
                            </div>
                        </div>
                        
                        {activeMedia?.title && (
                            <div className="space-y-1 bg-black/40 p-4 rounded-2xl border border-white/5 max-w-md animate-in slide-in-from-left-4 duration-700">
                                <p className="text-[9px] font-black text-primary uppercase tracking-[0.4em]">Master Archive Stream</p>
                                <h3 className="text-xl md:text-3xl font-headline font-black text-white uppercase tracking-tighter truncate leading-none">{activeMedia.title}</h3>
                                {activeMedia.type === 'tv' && (
                                    <Badge className="bg-primary text-white font-black uppercase text-[8px] px-2 py-0.5 rounded-sm mt-1">
                                        Cycle S{activeMedia.season} // Sequence E{activeMedia.episode}
                                    </Badge>
                                )}
                            </div>
                        )}
                    </div>

                    <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => setIsHubOpen(true)}
                        className="bg-black/60 border border-white/10 text-white rounded-full h-14 w-14 hover:bg-primary transition-all active:scale-90 group/hub"
                    >
                        <Settings2 className="size-7 group-hover/hub:rotate-90 transition-transform duration-500" />
                    </Button>
                </div>

                {/* Bottom Technical Status */}
                <div className="absolute bottom-10 left-10 space-y-2 pointer-events-auto">
                    <div className="flex items-center gap-3">
                        <span className="text-[10px] font-black text-white/60 uppercase tracking-[0.3em]">Handshake: Node 0{server}</span>
                        <Separator orientation="vertical" className="h-3 bg-white/20" />
                        <span className="text-[10px] font-black text-primary uppercase tracking-[0.3em]">Multi-Audio Enabled</span>
                        <Separator orientation="vertical" className="h-3 bg-white/20" />
                        <Badge variant="outline" className="text-[8px] font-black border-white/20 text-muted-foreground uppercase">4K Ultra HD</Badge>
                    </div>
                </div>

                <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-40">
                    <div className="size-8"><CinevexiaLogo /></div>
                    <span className="text-[8px] font-black uppercase tracking-[0.6em] text-white">Transmission Active</span>
                </div>
            </div>

            {/* Archive Hub Panel */}
            <div className={cn(
                "absolute top-0 right-0 bottom-0 w-full sm:w-[400px] z-50 transition-all duration-700 ease-expo transform",
                isHubOpen ? "translate-x-0" : "translate-x-full"
            )}>
                <div className="h-full bg-black/95 border-l border-white/10 p-8 md:p-12 flex flex-col gap-12 overflow-y-auto no-scrollbar shadow-[-50px_0_100px_rgba(0,0,0,0.8)]">
                    
                    <header className="flex items-center justify-between">
                        <div className="space-y-1">
                            <div className="flex items-center gap-3 text-primary">
                                <MonitorPlay className="size-6" />
                                <h2 className="text-2xl font-headline font-black uppercase tracking-tighter text-white">Archive <span className="text-primary">Hub</span></h2>
                            </div>
                            <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Architectural Session Controls</p>
                        </div>
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => setIsHubOpen(false)}
                            className="bg-white/5 hover:bg-primary text-white rounded-xl h-12 w-12 transition-all"
                        >
                            <ChevronRight className="size-6" />
                        </Button>
                    </header>

                    <div className="space-y-10">
                        <div className="space-y-4">
                            <div className="flex items-center gap-2 text-primary">
                                <Zap className="size-4" />
                                <h4 className="text-[10px] font-black uppercase tracking-[0.3em]">Transmission Nodes</h4>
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
                                        Node 0{num} {num === 1 ? '(Primary)' : '(Backup)'}
                                        {server === num && <Check className="size-4" />}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center gap-2 text-muted-foreground">
                                <Info className="size-4" />
                                <h4 className="text-[10px] font-black uppercase tracking-[0.3em]">Audio Track Intel</h4>
                            </div>
                            <div className="p-6 bg-white/[0.02] border border-white/5 rounded-3xl space-y-3">
                                <p className="text-[10px] text-white/80 font-bold leading-relaxed">
                                    Access the <span className="text-primary font-black">Central Gear</span> icon in the main stream viewport to switch between Original and Regional audio tracks.
                                </p>
                            </div>
                        </div>
                    </div>

                    <footer className="mt-auto pt-10 border-t border-white/5 flex items-center justify-between opacity-40">
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="size-4 text-muted-foreground" />
                            <span className="text-[8px] font-black uppercase tracking-[0.4em] text-muted-foreground">Core v2.5 // Encrypted</span>
                        </div>
                        <div className="size-6 grayscale opacity-50"><CinevexiaLogo /></div>
                    </footer>
                </div>
            </div>

            {isIframeLoading && (
                <div className="absolute inset-0 z-[60] bg-black flex flex-col items-center justify-center gap-10">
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