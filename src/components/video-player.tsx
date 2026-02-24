
"use client";

import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useVideoPlayer } from "@/context/video-provider";
import { X, Maximize, Minimize2, Settings2, Check, Languages, MonitorPlay, ShieldCheck, Zap, Loader2, Play, Info, ChevronRight, Menu } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "./ui/badge";
import { useUser } from "@/firebase/auth/auth-client";
import { useFirestore } from "@/firebase";
import { addToHistory } from "@/firebase/firestore/history";
import { CinevexiaLogo } from "./icons/cinevexia-logo";

type QualityTier = '720p' | '1080p' | '2k' | '4k';

export function VideoPlayer() {
  const { activeMedia, setActiveMedia } = useVideoPlayer();
  const { user } = useUser();
  const firestore = useFirestore();
  const [server, setServer] = useState<1 | 2 | 3 | 4>(1);
  const [quality, setQuality] = useState<QualityTier>('1080p');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isIframeLoading, setIsIframeLoading] = useState(true);
  const [isHubOpen, setIsHubOpen] = useState(false);
  const { toast } = useToast();
  const playerContainerRef = useRef<HTMLDivElement>(null);

  const isOpen = !!activeMedia;
  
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
        }).catch(err => console.warn("Failed to update watch history:", err));
    }
  }, [activeMedia, user, firestore]);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const cycleServer = (id: 1 | 2 | 3 | 4) => {
    setIsIframeLoading(true);
    setServer(id);
    toast({ title: "Node Switched", description: `Transitioning to Archive Node ${id}.` });
  };

  const handleQualityChange = (q: QualityTier) => {
    setQuality(q);
    toast({ title: `Quality Target: ${q}`, description: "Resolution lock initiated." });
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
          src={`https://www.youtube.com/embed/${activeMedia.id}?autoplay=1&modestbranding=1&rel=0&showinfo=0`}
          title="Studio Playback"
          frameBorder="0"
          onLoad={() => setIsIframeLoading(false)}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          sandbox="allow-scripts allow-same-origin allow-presentation"
          className="w-full h-full"
        ></iframe>
      );
    }

    const studioColor = "e11d48";
    let url = "";
    if (activeMedia.type === 'movie') {
      url = `https://vidsrc.wtf/api/${server}/movie/?id=${activeMedia.id}${server < 3 ? `&color=${studioColor}` : ''}`;
    } else if (activeMedia.type === 'tv') {
      const season = activeMedia.season || 1;
      const episode = activeMedia.episode || 1;
      url = `https://vidsrc.wtf/api/${server}/tv/?id=${activeMedia.id}&s=${season}&e=${episode}${server < 3 ? `&color=${studioColor}` : ''}`;
    }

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
        sandbox="allow-forms allow-pointer-lock allow-same-origin allow-scripts allow-presentation allow-modals"
        className="w-full h-full bg-black"
      ></iframe>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[100vw] w-screen h-[100svh] p-0 border-none bg-black overflow-hidden rounded-none shadow-none gap-0 z-[100]">
        <DialogTitle className="sr-only">Studio Immersive Player</DialogTitle>
        
        <div ref={playerContainerRef} className="relative w-full h-full flex flex-col group/player overflow-hidden bg-black">
            
            {/* Master Viewport - Edge to Edge */}
            <div className="absolute inset-0 z-10 bg-black">
                <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_150px_rgba(0,0,0,0.9)] z-20" />
                {renderContent()}
            </div>

            {/* Immersive Controls Overlay */}
            <div className="absolute inset-0 z-30 pointer-events-none transition-opacity duration-700 opacity-0 group-hover/player:opacity-100 group-focus-within/player:opacity-100">
                
                {/* Top Control Bar */}
                <div className="absolute top-0 left-0 right-0 p-6 md:p-10 flex items-center justify-between pointer-events-auto">
                    <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-3">
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                onClick={onClose}
                                className="bg-black/60 backdrop-blur-2xl border border-white/10 text-white rounded-full h-12 w-12 hover:bg-primary transition-all active:scale-90 shadow-2xl"
                            >
                                <X className="size-6" />
                            </Button>
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                onClick={toggleFullScreen}
                                className="bg-black/60 backdrop-blur-2xl border border-white/10 text-white rounded-full h-12 w-12 hover:bg-primary transition-all active:scale-90 shadow-2xl"
                            >
                                {isFullscreen ? <Minimize2 className="size-6" /> : <Maximize className="size-6" />}
                            </Button>
                            <div className="hidden sm:flex items-center gap-2 bg-green-500/20 backdrop-blur-2xl border border-green-500/30 px-4 py-2 rounded-full shadow-2xl">
                                <ShieldCheck className="size-4 text-green-400" />
                                <span className="text-[10px] font-black text-green-400 uppercase tracking-widest">Secure Transmission</span>
                            </div>
                        </div>
                        
                        {activeMedia?.title && (
                            <div className="space-y-1 bg-black/40 backdrop-blur-xl p-4 rounded-2xl border border-white/5 max-w-sm md:max-w-md animate-in slide-in-from-left-4 duration-700 shadow-2xl">
                                <p className="text-[9px] font-black text-primary uppercase tracking-[0.4em]">Archive Stream</p>
                                <h3 className="text-xl md:text-3xl font-headline font-black text-white uppercase tracking-tighter truncate leading-none">{activeMedia.title}</h3>
                                {activeMedia.type === 'tv' && (
                                    <Badge className="bg-primary text-white font-black uppercase text-[8px] md:text-[10px] px-2 md:px-3 py-0.5 rounded-sm mt-1">
                                        S{activeMedia.season} // E{activeMedia.episode}
                                    </Badge>
                                )}
                            </div>
                        )}
                    </div>

                    <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => setIsHubOpen(true)}
                        className="bg-black/60 backdrop-blur-2xl border border-white/10 text-white rounded-full h-14 w-14 hover:bg-primary transition-all active:scale-90 shadow-2xl group/hubbtn"
                    >
                        <Settings2 className="size-7 group-hover/hubbtn:rotate-90 transition-transform duration-500" />
                    </Button>
                </div>

                {/* Bottom Visual Signature */}
                <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-40">
                    <div className="size-8"><CinevexiaLogo /></div>
                    <span className="text-[8px] font-black uppercase tracking-[0.6em] text-white">Transmission Established</span>
                </div>
            </div>

            {/* Hub Overlay Panel (Drawer Style) */}
            <div className={cn(
                "absolute top-0 right-0 bottom-0 w-full sm:w-[450px] z-50 transition-all duration-700 ease-expo transform",
                isHubOpen ? "translate-x-0" : "translate-x-full"
            )}>
                <div className="h-full bg-[#0B0B0F]/90 backdrop-blur-3xl border-l border-white/10 p-8 md:p-12 flex flex-col gap-12 overflow-y-auto no-scrollbar shadow-[-50px_0_100px_rgba(0,0,0,0.8)]">
                    
                    <header className="flex items-center justify-between">
                        <div className="space-y-1">
                            <div className="flex items-center gap-3 text-primary">
                                <MonitorPlay className="size-6" />
                                <h2 className="text-2xl font-headline font-black uppercase tracking-tighter">Archive <span className="text-white">Hub</span></h2>
                            </div>
                            <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Architectural Session Controls</p>
                        </div>
                        <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => setIsHubOpen(false)}
                            className="bg-white/5 hover:bg-primary text-white rounded-xl h-12 w-12 transition-all active:scale-90"
                        >
                            <ChevronRight className="size-6" />
                        </Button>
                    </header>

                    <div className="space-y-8">
                        <div className="space-y-4">
                            <div className="flex items-center gap-2 text-primary">
                                <Settings2 className="size-4" />
                                <h4 className="text-[10px] font-black uppercase tracking-[0.3em]">Quality Engine</h4>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                {(['720p', '1080p', '2k', '4k'] as QualityTier[]).map((q) => (
                                    <button
                                        key={q}
                                        onClick={() => handleQualityChange(q)}
                                        className={cn(
                                            "h-14 rounded-2xl text-[10px] font-black uppercase transition-all flex items-center justify-center gap-2 border shadow-xl",
                                            quality === q 
                                                ? "bg-primary border-primary text-white scale-105 shadow-primary/20" 
                                                : "bg-white/[0.03] border-white/5 text-muted-foreground hover:bg-white/10 hover:text-white",
                                            q === '4k' && "border-yellow-500/30 text-yellow-500"
                                        )}
                                    >
                                        {quality === q ? <Check className="size-4" /> : (q === '4k' && <Zap className="size-4 fill-current" />)}
                                        {q} {q === '4k' && 'ULTRA'}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center gap-2 text-blue-400">
                                <Languages className="size-4" />
                                <h4 className="text-[10px] font-black uppercase tracking-[0.3em]">Audio Interface</h4>
                            </div>
                            <div className="p-6 bg-blue-500/5 border border-blue-500/10 rounded-[2rem] space-y-3 shadow-inner">
                                <p className="text-[10px] text-white/90 font-bold leading-relaxed flex items-center gap-3">
                                    <Info className="size-5 text-blue-400 shrink-0" />
                                    Access the <span className="text-blue-400 font-black">Archive Gear</span> in the main viewport to switch between original and regional audio tracks.
                                </p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center gap-2 text-muted-foreground">
                                <Zap className="size-4" />
                                <h4 className="text-[10px] font-black uppercase tracking-[0.3em]">Transmission Nodes</h4>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                {[1, 2, 3, 4].map((num) => (
                                    <button
                                        key={num}
                                        onClick={() => cycleServer(num as any)}
                                        className={cn(
                                            "h-14 rounded-2xl text-[10px] font-black uppercase transition-all border shadow-lg",
                                            server === num 
                                                ? "bg-white/10 border-white/20 text-white scale-105" 
                                                : "bg-white/[0.03] border-white/5 text-muted-foreground hover:bg-white/10"
                                        )}
                                    >
                                        Node 0{num}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <footer className="mt-auto pt-10 border-t border-white/5 flex items-center justify-between opacity-40">
                        <div className="flex items-center gap-2">
                            <ShieldCheck className="size-4 text-muted-foreground" />
                            <span className="text-[8px] font-black uppercase tracking-[0.4em] text-muted-foreground">Studio Core v2.5 // Secure</span>
                        </div>
                        <div className="size-6 grayscale opacity-50"><CinevexiaLogo /></div>
                    </footer>
                </div>
            </div>

            {/* Global Loading Overlay */}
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
