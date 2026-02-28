
"use client";

import { useState, useEffect } from "react";
import { getPopularMovies, getPosterUrl } from "@/lib/tmdb.client";
import { Movie } from "@/lib/tmdb";
import { Skeleton } from "@/components/ui/skeleton";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { MovieCard } from "../movie-card";
import { Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * High-fidelity Top 10 Global Archive section.
 * Restored navigation visibility by removing container clipping.
 */
export default function Top10MoviesSection() {
    const [movies, setMovies] = useState<Movie[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchTop10 = async () => {
            setIsLoading(true);
            try {
                const results = await getPopularMovies();
                setMovies(results.slice(0, 10));
            } catch (error) {
                console.error("Top 10 fetch failed:", error);
            } finally {
                setIsLoading(false);
            }
        }
        fetchTop10();
    }, []);

    if (isLoading) {
        return (
            <div className="py-16 space-y-12 border-t border-white/5">
                <Skeleton className="h-12 w-80 rounded-full bg-yellow-500/5" />
                <div className="flex gap-8 overflow-hidden">
                    {[...Array(5)].map((_, i) => (
                        <Skeleton key={i} className="aspect-[2/3] w-72 flex-shrink-0 rounded-[2rem] bg-card" />
                    ))}
                </div>
            </div>
        )
    }

    return (
        <section className="py-20 space-y-16 border-t border-white/5 relative">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-5">
                    <div className="p-4 bg-yellow-500/10 rounded-[2rem] border border-yellow-500/20 shadow-2xl shadow-yellow-500/10">
                        <Trophy className="text-yellow-500 size-10 md:size-12" />
                    </div>
                    <div className="space-y-1">
                        <h2 className="font-headline text-4xl md:text-6xl font-black tracking-tighter uppercase text-white mb-0 leading-none">
                            Top 10 <span className="text-yellow-500">Global Archive</span>
                        </h2>
                        <p className="text-[10px] md:text-xs font-black text-muted-foreground uppercase tracking-[0.5em] opacity-60">The most influential cinematic transmissions worldwide today.</p>
                    </div>
                </div>
            </div>

            {/* Carousel Container - Overflow Visible to show arrows */}
            <div className="relative group/carousel px-4">
                <Carousel opts={{ align: 'start', loop: false, dragFree: true }} className="w-full">
                    <CarouselContent className="-ml-4 md:-ml-8">
                        {movies.map((movie, index) => (
                            <CarouselItem key={movie.id} className="basis-[85%] sm:basis-1/2 md:basis-1/3 lg:basis-1/4 xl:basis-1/5 pl-4 md:pl-8">
                                <div className="relative group h-full py-10">
                                    {/* Ranking Number */}
                                    <div className={cn(
                                        "absolute bottom-10 z-0 select-none pointer-events-none transition-all duration-1000 opacity-20 group-hover:opacity-60",
                                        index === 9 ? "-left-20 md:-left-32" : "-left-10 md:-left-16"
                                    )}>
                                        <span className={cn(
                                            "text-[180px] md:text-[320px] font-black leading-none text-transparent transition-all duration-1000 group-hover:scale-110",
                                            index === 9 && "tracking-tighter"
                                        )} 
                                              style={{ WebkitTextStroke: '4px rgba(255,255,255,0.3)' }}>
                                            {index + 1}
                                        </span>
                                    </div>
                                    
                                    {/* Movie Card */}
                                    <div className="relative z-10 pl-16 md:pl-24">
                                        <MovieCard 
                                            id={movie.id} 
                                            title={movie.title} 
                                            posterUrl={getPosterUrl(movie.poster_path)}
                                            overview={movie.overview}
                                            poster_path={movie.poster_path}
                                            className="shadow-[0_40px_80px_rgba(0,0,0,0.9)]"
                                        />
                                    </div>
                                </div>
                            </CarouselItem>
                        ))}
                    </CarouselContent>
                    
                    {/* Navigation Arrows - Forced Visibility */}
                    <div className="flex items-center gap-4 absolute -top-24 right-0 z-30">
                        <CarouselPrevious className="static translate-y-0 size-14 rounded-2xl bg-secondary/40 border-white/10 text-white hover:bg-primary hover:border-primary shadow-2xl transition-all disabled:opacity-20" />
                        <CarouselNext className="static translate-y-0 size-14 rounded-2xl bg-secondary/40 border-white/10 text-white hover:bg-primary hover:border-primary shadow-2xl transition-all disabled:opacity-20" />
                    </div>
                </Carousel>
            </div>
        </section>
    );
}
