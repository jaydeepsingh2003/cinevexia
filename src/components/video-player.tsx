
"use client";

import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useVideoPlayer } from "@/context/video-provider";
import { X, Maximize, Minimize2, Settings2, Check, Languages, MonitorPlay, ShieldCheck, Zap, Loader2, Play, Info } from "lucide-react";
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
  const { toast } = useToast();
  const playerContainerRef = useRef<HTMLDivElement>(null);

  const isOpen = !!activeMedia;
  
  const onClose = () => {
    if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
    }
    if (typeof window !== 'undefined' && screen.orientation && (screen.orientation as any).unlock) {
        try { (screen.orientation as any).unlock(); } catch (e) {}
    }
    setActiveMedia(null);
    setServer(1);
    setIsIframeLoading(true);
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
      const isFs = !!document.fullscreenElement;
      setIsFullscreen(isFs);
      
      if (isFs && typeof window !== 'undefined' && screen.orientation && (screen.orientation as any).lock) {
          try {
              (screen.orientation as any).lock('landscape').catch(() => {
                  console.warn("Orientation lock requires user gesture.");
              });
          } catch (e) {}
      } else if (!isFs) {
          if (typeof window !== 'undefined' && screen.orientation && (screen.orientation as any).unlock) {
              try { (screen.orientation as any).unlock(); } catch (e) {}
          }
      }
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    document.addEventListener("webkitfullscreenchange", handleFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
      document.removeEventListener("webkitfullscreenchange", handleFsChange);
    };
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

    if (!document.fullscreenElement && !(document as any).webkitFullscreenElement) {
      if (element.requestFullscreen) {
        element.requestFullscreen();
      } else if ((element as any).webkitRequestFullscreen) {
        (element as any).webkitRequestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if ((document as any).webkitExitFullscreen) {
        (document as any).webkitExitFullscreen();
      }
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
      <DialogContent className="max-w-[100vw] md:max-w-[95vw] lg:max-w-[98vw] p-0 border-none bg-black/95 backdrop-blur-3xl overflow-hidden rounded-none md:rounded-[2.5rem] shadow-2xl gap-0 h-[100svh] md:h-[90vh]">
        <DialogTitle className="sr-only">Studio Cinematic Player</DialogTitle>
        
        <div className="flex flex-col lg:flex-row w-full h-full">
            
            {/* Primary Viewport Area */}
            <div className="flex-1 relative bg-black flex flex-col group/player overflow-hidden min-h-[40vh] lg:min-h-0">
                {/* Custom Overlay Controls */}
                <div className="absolute top-0 left-0 right-0 z-50 p-4 md:p-8 flex items-center justify-between pointer-events-none opacity-0 group-hover/player:opacity-100 transition-opacity duration-500">
                    <div className="flex flex-col gap-2 pointer-events-auto">
                        <div className="flex items-center gap-2 md:gap-3">
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                onClick={toggleFullScreen}
                                className="bg-black/60 backdrop-blur-xl border border-white/10 text-white rounded-full h-10 w-10 md:h-12 md:w-12 hover:bg-primary transition-all active:scale-90"
                            >
                                {isFullscreen ? <Minimize2 className="size-5 md:size-6" /> : <Maximize className="size-5 md:size-6" />}
                            </Button>
                            <div className="hidden xs:flex items-center gap-2 bg-green-500/20 backdrop-blur-xl border border-green-500/30 px-3 md:px-4 py-1.5 md:py-2 rounded-full shadow-2xl">
                                <ShieldCheck className="size-3 md:size-4 text-green-400" />
                                <span className="text-[8px] md:text-[10px] font-black text-green-400 uppercase tracking-widest">Secure Link</span>
                            </div>
                        </div>
                        {activeMedia?.title && (
                            <div className="mt-2 md:mt-4 space-y-0.5 md:space-y-1 bg-black/40 backdrop-blur-md p-3 md:p-4 rounded-xl md:rounded-2xl border border-white/5 max-w-[200px] xs:max-w-xs md:max-w-md animate-in slide-in-from-left-4 duration-700">
                                <p className="text-[8px] md:text-[10px] font-black text-primary uppercase tracking-[0.4em]">Transmitting</p>
                                <h3 className="text-sm md:text-3xl font-headline font-black text-white uppercase tracking-tighter truncate">{activeMedia.title}</h3>
                                {activeMedia.type === 'tv' && (
                                    <Badge className="bg-primary text-white font-black uppercase text-[7px] md:text-[9px] px-2 md:px-3 py-0 md:py-0.5 rounded-sm">
                                        S{activeMedia.season} // E{activeMedia.episode}
                                    </Badge>
                                )}
                            </div>
                        )}
                    </div>
                    
                    <button 
                        onClick={onClose}
                        className="p-2 md:p-3 bg-black/60 backdrop-blur-xl border border-white/10 hover:bg-primary rounded-full transition-all text-white pointer-events-auto active:scale-90 shadow-2xl"
                    >
                        <X className="size-6 md:size-8" />
                    </button>
                </div>

                {/* Buffering/Loading Overlay */}
                {isIframeLoading && (
                    <div className="absolute inset-0 z-40 bg-black flex flex-col items-center justify-center gap-6 md:gap-8">
                        <div className="relative size-16 md:size-24">
                            <div className="absolute inset-0 bg-primary/20 rounded-full blur-2xl md:blur-3xl animate-pulse" />
                            <CinevexiaLogo className="animate-pulse relative z-10" />
                        </div>
                        <div className="space-y-1 md:space-y-2 text-center px-4">
                            <p className="text-muted-foreground font-black tracking-[0.4em] md:tracking-[0.5em] uppercase text-[10px] md:text-xs animate-pulse">Establishing Archive Link...</p>
                            <div className="flex items-center justify-center gap-2 text-primary/60">
                                <Zap className="size-2.5 md:size-3 animate-bounce" />
                                <span className="text-[7px] md:text-[8px] font-black uppercase tracking-widest">UHD Buffer Initializing</span>
                            </div>
                        </div>
                    </div>
                )}

                <div ref={playerContainerRef} className="flex-1 w-full relative z-10">
                    <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_100px_rgba(0,0,0,0.8)] z-20" />
                    {renderContent()}
                </div>
            </div>

            {/* Sidebar Controls Panel */}
            <div className="w-full lg:w-96 bg-[#0B0B0F]/90 backdrop-blur-3xl border-t lg:border-t-0 lg:border-l border-white/5 p-6 md:p-8 flex flex-col gap-8 md:gap-10 max-h-[35vh] md:max-h-[45vh] lg:max-h-none overflow-y-auto no-scrollbar relative z-50">
                
                <header className="space-y-3 md:space-y-4">
                    <div className="flex items-center gap-2 md:gap-3 text-primary">
                        <MonitorPlay className="size-5 md:size-6" />
                        <h2 className="text-lg md:text-xl font-headline font-black uppercase tracking-tighter">Transmission <span className="text-white">Hub</span></h2>
                    </div>
                    <p className="text-[9px] md:text-[10px] text-muted-foreground font-bold uppercase tracking-widest leading-relaxed">
                        Precision architectural controls for UHD cinematic playback.
                    </p>
                </header>

                <div className="space-y-4 md:space-y-6">
                    <div className="flex items-center gap-2 text-primary">
                        <Settings2 className="size-3.5 md:size-4" />
                        <h4 className="text-[9px] md:text-[10px] font-black uppercase tracking-[0.2em]">Quality Engine</h4>
                    </div>
                    <div className="grid grid-cols-2 gap-2 md:gap-3">
                        {(['720p', '1080p', '2k', '4k'] as QualityTier[]).map((q) => (
                            <button
                                key={q}
                                onClick={() => handleQualityChange(q)}
                                className={cn(
                                    "h-12 md:h-14 rounded-xl md:rounded-2xl text-[9px] md:text-[10px] font-black uppercase transition-all flex items-center justify-center gap-2 border shadow-xl",
                                    quality === q 
                                        ? "bg-primary border-primary text-white scale-105 shadow-primary/20" 
                                        : "bg-white/[0.03] border-white/5 text-muted-foreground hover:bg-white/10 hover:text-white",
                                    q === '4k' && "border-yellow-500/30 text-yellow-500"
                                )}
                            >
                                {quality === q ? <Check className="size-3 md:size-3.5" /> : (q === '4k' && <Zap className="size-3 md:size-3.5 fill-current" />)}
                                {q} {q === '4k' && 'ULTRA'}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="space-y-4 md:space-y-6">
                    <div className="flex items-center gap-2 text-blue-400">
                        <Languages className="size-3.5 md:size-4" />
                        <h4 className="text-[9px] md:text-[10px] font-black uppercase tracking-[0.2em]">Linguistic Interface</h4>
                    </div>
                    <div className="p-4 md:p-6 bg-blue-500/5 border border-blue-500/10 rounded-2xl md:rounded-[2rem] space-y-2 md:space-y-3 shadow-inner">
                        <p className="text-[9px] md:text-[10px] text-white/90 font-bold leading-relaxed flex items-center gap-2 md:gap-3">
                            <Info className="size-3 md:size-4 text-blue-400 shrink-0" />
                            Multi-audio streams are accessible via the <span className="text-blue-400">Gear Icon</span> in the viewport.
                        </p>
                    </div>
                </div>

                <div className="space-y-4 md:space-y-6">
                    <div className="flex items-center gap-2 text-muted-foreground">
                        <MonitorPlay className="size-3.5 md:size-4" />
                        <h4 className="text-[9px] md:text-[10px] font-black uppercase tracking-[0.2em]">Archive Nodes</h4>
                    </div>
                    <div className="grid grid-cols-2 gap-2 md:gap-3">
                        {[1, 2, 3, 4].map((num) => (
                            <button
                                key={num}
                                onClick={() => cycleServer(num as any)}
                                className={cn(
                                    "h-12 md:h-14 rounded-xl md:rounded-2xl text-[9px] md:text-[10px] font-black uppercase transition-all border shadow-lg",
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

                <div className="mt-auto pt-6 md:pt-10 border-t border-white/5 flex items-center justify-between opacity-40">
                    <div className="flex items-center gap-2">
                        <ShieldCheck className="size-3 md:size-4 text-muted-foreground" />
                        <span className="text-[7px] md:text-[8px] text-muted-foreground font-black uppercase tracking-[0.3em]">Encrypted Signal</span>
                    </div>
                    <Badge variant="outline" className="text-[7px] md:text-[8px] font-black uppercase border-white/10 text-muted-foreground px-2 md:px-3 py-0.5 md:py-1">Studio Core v2.5</Badge>
                </div>
            </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
