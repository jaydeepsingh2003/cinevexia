
"use client"

import * as React from "react"
import Autoplay from "embla-carousel-autoplay"
import { Button } from "@/components/ui/button";
import { Info, Play, Star, Calendar, Clock, ShieldCheck } from "lucide-react";
import Image from 'next/image';
import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel"
import { getTrendingMovies, getMovieVideos, getBackdropUrl } from "@/lib/tmdb.client";
import { Movie } from "@/lib/tmdb";
import { Skeleton } from "../ui/skeleton";
import { useVideoPlayer } from "@/context/video-provider";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useIsMobile } from "@/hooks/use-mobile";

interface MovieWithImages extends Movie {
    backdropUrl: string | null;
    trailerUrl?: string;
}

/**
 * Elite Cinematic Hero Architecture.
 * Restored Separator/Badge imports and optimized animations.
 */
export default function HeroSection() {
    const isMobile = useIsMobile();
    const [movies, setMovies] = React.useState<MovieWithImages[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const { setActiveMedia } = useVideoPlayer();

    const plugins = React.useMemo(() => {
        return !isMobile ? [Autoplay({ delay: 10000, stopOnInteraction: false })] : [];
    }, [isMobile]);

    React.useEffect(() => {
        async function fetchHeroMovies() {
            setIsLoading(true);
            try {
                const trendingMovies = await getTrendingMovies('day');
                if (!trendingMovies) return;

                const topMovies = trendingMovies.slice(0, 10);
                const moviesDataPromises = topMovies.map(async (movie) => {
                    try {
                        const videos = await getMovieVideos(movie.id);
                        const trailer = videos.find(v => v.type === 'Trailer' && v.site === 'YouTube');
                        return {
                            ...movie,
                            backdropUrl: movie.backdrop_path ? getBackdropUrl(movie.backdrop_path, 'original') : null,
                            trailerUrl: trailer ? trailer.key : undefined,
                        };
                    } catch (err) {
                        return { ...movie, backdropUrl: movie.backdrop_path ? getBackdropUrl(movie.backdrop_path, 'original') : null };
                    }
                });

                const moviesData = (await Promise.all(moviesDataPromises))
                    .filter((movie): movie is MovieWithImages => !!movie.backdropUrl);

                setMovies(moviesData);
            } catch (error) { 
                console.error("Hero sync failed:", error); 
            } finally { 
                setIsLoading(false); 
            }
        }
        fetchHeroMovies();
    }, []);

    const handlePlayNow = (movie: MovieWithImages) => {
        setActiveMedia({ 
            type: 'movie', 
            id: movie.id, 
            title: movie.title, 
            posterPath: movie.poster_path 
        });
    };

    if (isLoading) {
        return (
            <div className="relative w-full h-[80vh] md:h-[90vh] bg-card">
                <Skeleton className="w-full h-full rounded-none" />
            </div>
        )
    }

    return (
        <section className="relative w-full h-[80vh] md:h-[95vh] bg-background overflow-hidden">
            <Carousel
                plugins={plugins}
                className="w-full h-full"
                opts={{ loop: true, align: "start" }}
            >
                <CarouselContent className="h-full ml-0">
                    {movies.map((movie) => (
                        <CarouselItem key={movie.id} className="h-[80vh] md:h-[95vh] w-full pl-0 relative">
                            <div className="relative h-full w-full overflow-hidden group">
                                {movie.backdropUrl && (
                                    <Image 
                                        src={movie.backdropUrl} 
                                        alt={movie.title} 
                                        fill 
                                        className="object-cover transition-transform duration-[10s] group-data-[active=true]:scale-110" 
                                        priority 
                                        sizes="100vw" 
                                        unoptimized 
                                    />
                                )}
                                
                                <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-transparent to-transparent z-10" />
                                <div className="absolute inset-0 bg-gradient-to-r from-[#050507]/90 via-[#050507]/20 to-transparent z-10 hidden lg:block" />
                                
                                <div className="absolute bottom-[10%] left-0 w-full px-4 md:px-12 lg:px-24 max-w-7xl z-20">
                                    <div className="space-y-6 md:space-y-8 animate-in fade-in slide-in-from-bottom-10 duration-1000">
                                        <div className="flex flex-wrap items-center gap-3">
                                            <Badge className="bg-primary text-white font-black uppercase text-[9px] md:text-[11px] px-3 py-1 rounded-sm shadow-[0_0_20px_rgba(229,9,20,0.4)] flex items-center gap-2">
                                                <ShieldCheck className="size-3" /> Master Selection
                                            </Badge>
                                            <div className="flex items-center gap-2 text-white/90 font-black text-[11px] md:text-sm bg-black/60 px-4 py-1.5 rounded-full border border-white/10 backdrop-blur-md">
                                                <Star className="size-4 text-yellow-400 fill-current" />
                                                <span>{movie.vote_average.toFixed(1)} Archive Grade</span>
                                            </div>
                                        </div>
                                        
                                        <h1 className="font-headline text-4xl md:text-7xl lg:text-9xl font-black tracking-tighter text-white uppercase drop-shadow-[0_20px_40px_rgba(0,0,0,0.8)] max-w-5xl leading-[0.85]">
                                            {movie.title}
                                        </h1>
                                        
                                        <div className="flex flex-wrap items-center gap-6 text-white/60 font-bold uppercase text-[10px] md:text-xs tracking-widest">
                                            <div className="flex items-center gap-2"><Calendar className="size-4 text-primary" /> {new Date(movie.release_date).getFullYear()}</div>
                                            <Separator orientation="vertical" className="h-4 bg-white/10" />
                                            <div className="flex items-center gap-2"><Clock className="size-4 text-primary" /> 4K Ultra HD</div>
                                            <Separator orientation="vertical" className="h-4 bg-white/10" />
                                            <Badge variant="outline" className="border-white/20 text-white">HDR10+</Badge>
                                        </div>

                                        <p className="text-base md:text-2xl text-white/80 line-clamp-2 md:line-clamp-3 max-w-3xl font-medium leading-relaxed drop-shadow-xl">
                                            {movie.overview}
                                        </p>
                                        
                                        <div className="flex flex-wrap gap-4 pt-4 md:pt-8">
                                            <Button 
                                                size="lg"
                                                className="bg-primary hover:bg-primary/90 text-white font-black rounded-2xl px-10 h-16 md:h-20 shadow-2xl transition-all hover:scale-105 text-lg md:text-2xl flex items-center gap-4 uppercase tracking-tighter" 
                                                onClick={() => handlePlayNow(movie)}
                                            >
                                                <Play className="size-6 md:size-10 fill-current" /> Play Transmission
                                            </Button>
                                            
                                            <Link href={`/movie/${movie.id}`}>
                                                <Button 
                                                    variant="outline"
                                                    size="lg"
                                                    className="bg-white/5 hover:bg-white/10 text-white backdrop-blur-xl border-white/10 font-black rounded-2xl px-10 h-16 md:h-20 transition-all hover:scale-105 text-lg md:text-2xl flex items-center gap-4 uppercase tracking-tighter"
                                                >
                                                    <Info className="size-6 md:size-8" /> Intelligence
                                                </Button>
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </CarouselItem>
                    ))}
                </CarouselContent>
            </Carousel>
        </section>
    );
}
