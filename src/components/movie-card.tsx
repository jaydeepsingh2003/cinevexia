"use client";

import { useMemo, useRef, useEffect, memo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { Play, Bookmark, Star, Info, ShieldCheck } from 'lucide-react';
import { useVideoPlayer } from '@/context/video-provider';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useUser } from '@/firebase/auth/auth-client';
import { useToast } from '@/hooks/use-toast';
import { saveMovieToPlaylist, removeMovieFromPlaylist } from '@/firebase/firestore/playlists';
import { useFirestore } from '@/firebase';
import { useIsMobile } from '@/hooks/use-mobile';
import { doc } from 'firebase/firestore';
import { useDocumentData } from 'react-firebase-hooks/firestore';
import { gsap } from 'gsap';

interface MovieCardProps {
  id: number;
  title: string;
  posterUrl: string | null;
  overview?: string;
  poster_path?: string | null;
  className?: string;
}

export const MovieCard = memo(function MovieCard({ id, title, posterUrl, className, overview, poster_path }: MovieCardProps) {
  const { setActiveMedia } = useVideoPlayer();
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const cardRef = useRef<HTMLDivElement>(null);

  const savedRef = useMemo(() => 
    user && firestore ? doc(firestore, `users/${user.uid}/savedMovies/${id}`) : null
  , [firestore, user, id]);
  
  const [savedDoc, isSavedLoading] = useDocumentData(savedRef);
  const isSaved = !!savedDoc;

  useEffect(() => {
    if (isMobile || !cardRef.current) return;
    const card = cardRef.current;
    
    const onMouseEnter = () => {
      gsap.to(card, { scale: 1.08, y: -10, duration: 0.4, ease: 'power3.out' });
    };
    const onMouseLeave = () => {
      gsap.to(card, { scale: 1, y: 0, duration: 0.4, ease: 'power3.out' });
    };

    card.addEventListener('mouseenter', onMouseEnter);
    card.addEventListener('mouseleave', onMouseLeave);
    return () => {
      card.removeEventListener('mouseenter', onMouseEnter);
      card.removeEventListener('mouseleave', onMouseLeave);
    };
  }, [isMobile]);

  const handlePlayNow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveMedia({ type: 'movie', id, title, posterPath: poster_path });
  };

  const handleToggleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user || !firestore) {
        toast({ variant: "destructive", title: "Auth Required" });
        return;
    }
    try {
        if (isSaved) {
            await removeMovieFromPlaylist(firestore, user.uid, id);
            toast({ title: "Removed from Vault" });
        } else {
            await saveMovieToPlaylist(firestore, user.uid, { id, title, overview: overview || '', poster_path: poster_path || null });
            toast({ title: "Added to Vault" });
        }
    } catch (error) { console.error(error); }
  };

  return (
    <Link href={`/movie/${id}`} prefetch={true} className="block group">
      <div 
        ref={cardRef}
        className={cn(
          "relative aspect-[2/3] w-full overflow-hidden rounded-2xl bg-[#0A0A0C] transition-shadow duration-500 hover:shadow-[0_30px_60px_rgba(0,0,0,0.8)] cursor-pointer border border-white/5 active:scale-95 active:brightness-110", 
          className
        )}
      >
        {posterUrl ? (
          <Image src={posterUrl} alt={title} fill className="object-cover" sizes="(max-width: 768px) 50vw, 25vw" quality={85} unoptimized />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">{title}</span>
          </div>
        )}

        <div className={cn(
          "absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent transition-opacity duration-500 z-10",
          isMobile ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        )}>
          <div className="absolute top-4 right-4 flex flex-col gap-3 z-20">
            <Button variant="secondary" size="icon" className={cn("h-10 w-10 rounded-xl bg-black/60 border border-white/10 shadow-2xl transition-all active:scale-90", isSaved ? "text-primary" : "text-white hover:bg-primary")} onClick={handleToggleSave} disabled={isSavedLoading}>
              <Bookmark className={cn("size-5", isSaved && "fill-current")} />
            </Button>
            <div className="h-10 w-10 rounded-xl bg-black/60 border border-white/10 text-white hover:bg-primary transition-all flex items-center justify-center shadow-2xl active:scale-90">
              <Info className="size-5" />
            </div>
          </div>

          <div className="absolute inset-0 flex items-center justify-center z-10">
            <div className="h-16 w-16 rounded-full bg-primary/95 flex items-center justify-center shadow-2xl scale-90 md:scale-75 group-hover:scale-100 transition-all duration-500 cursor-pointer active:scale-110" onClick={handlePlayNow}>
                <Play className="size-8 text-white fill-current ml-1" />
            </div>
          </div>

          <div className="absolute bottom-0 left-0 p-6 w-full space-y-2 z-10 pointer-events-none">
            <h3 className="font-headline text-lg font-black text-white leading-tight line-clamp-2 uppercase tracking-tighter group-hover:text-primary transition-colors">{title}</h3>
            <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                    <Star className="size-3 text-yellow-400 fill-current" />
                    <span className="text-[9px] font-black text-white/70 uppercase tracking-widest">Master Selection</span>
                </div>
                <Badge className="bg-white/10 text-white font-black text-[8px] border-none px-2 rounded-sm">1080P UHD</Badge>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
});
