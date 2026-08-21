
"use client";

import { useState, useEffect } from "react";
import { discoverMovies, getPosterUrl } from "@/lib/tmdb.client";
import { Movie } from "@/lib/tmdb";
import { Skeleton } from "@/components/ui/skeleton";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { MovieCard } from "../movie-card";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

const REGIONS = [
    { label: 'India', code: 'IN' },
    { label: 'USA', code: 'US' },
    { label: 'UK', code: 'GB' },
    { label: 'S. Korea', code: 'KR' },
    { label: 'Japan', code: 'JP' },
    { label: 'Spain', code: 'ES' },
];

/**
 * Territory-specific Top 10 indexing.
 * Fixed navigation visibility for precision UI handling.
 */
export default function RegionalTop10Section() {
    const [movies, setMovies] = useState<Movie[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeRegion, setActiveRegion] = useState(REGIONS[0].code);

    useEffect(() => {
        const fetchRegionalTop10 = async () => {
            setIsLoading(true);
            try {
                const results = await discoverMovies({ 
                    with_origin_country: activeRegion, 
                    sort_by: 'popularity.desc' 
                });
                setMovies(results.slice(0, 10));
            } catch (error) {
                console.error(`Failed to fetch top 10 movies for region ${activeRegion}:`, error);
            } finally {
                setIsLoading(false);
            }
        }
        fetchRegionalTop10();
    }, [activeRegion]);

    const activeRegionLabel = REGIONS.find(r => r.code === activeRegion)?.label;

    return (
        <section className="py-16 space-y-12 border-t border-white/5 relative overflow-visible">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-8">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-red-500/10 rounded-2xl border border-red-500/20 shadow-2xl shadow-red-500/10">
                        <MapPin className="text-red-500 size-7 md:size-8" />
                    </div>
                    <div className="space-y-1">
                        <h2 className="font-headline text-3xl md:text-5xl font-black tracking-tighter uppercase text-white mb-0 leading-none">
                            Top 10 in <span className="text-red-500">{activeRegionLabel}</span>
                        </h2>
                        <p className="text-[10px] md:text-xs font-black text-muted-foreground uppercase tracking-[0.4em] opacity-60">Trending productions originating from this territory.</p>
                    </div>
                </div>

                <div className="flex items-center gap-4 p-1.5 bg-secondary/20 rounded-[1.5rem] border border-white/5 overflow-x-auto no-scrollbar max-w-full xl:max-w-none shadow-2xl">
                    {REGIONS.map((region) => (
                        <button 
                            key={region.code} 
                            onClick={() => setActiveRegion(region.code)}
                            className={cn(
                                "h-12 px-6 rounded-xl text-[10px] md:text-xs font-black uppercase tracking-widest transition-all duration-500 whitespace-nowrap",
                                activeRegion === region.code 
                                    ? "bg-primary text-white shadow-2xl shadow-primary/30 scale-105" 
                                    : "text-muted-foreground hover:bg-white/5 hover:text-white"
                            )}
                        >
                            {region.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="relative group/carousel px-4 overflow-visible">
                <Carousel opts={{ align: 'start', loop: false, dragFree: true }} className="w-full overflow-visible">
                    <CarouselContent className="-ml-4 md:-ml-8 overflow-visible">
                        {movies.map((movie, index) => (
                            <CarouselItem key={movie.id} className="basis-[85%] sm:basis-1/2 md:basis-1/3 lg:basis-1/4 xl:basis-1/5 pl-4 md:pl-8 overflow-visible">
                                <div className="relative group h-full py-6 overflow-visible">
                                    <div className={cn(
                                        "absolute bottom-6 z-0 select-none pointer-events-none transition-all duration-700 opacity-40 group-hover:opacity-100",
                                        index === 9 ? "-left-16 md:-left-24" : "-left-6 md:-left-10"
                                    )}>
                                        <span className={cn(
                                            "text-[140px] md:text-[240px] font-black leading-none text-transparent transition-all duration-700 group-hover:scale-110",
                                            index === 9 && "tracking-tighter"
                                        )} 
                                              style={{ WebkitTextStroke: '2px rgba(255,255,255,0.2)' }}>
                                            {index + 1}
                                        </span>
                                    </div>
                                    
                                    <div className="relative z-10 pl-12 md:pl-20 transform transition-all duration-700 group-hover:-translate-y-4 group-hover:scale-[1.03]">
                                        <MovieCard 
                                            id={movie.id} 
                                            title={movie.title} 
                                            posterUrl={getPosterUrl(movie.poster_path)}
                                            overview={movie.overview}
                                            poster_path={movie.poster_path}
                                            className="shadow-[0_30px_60px_rgba(0,0,0,0.8)] border-white/10"
                                        />
                                    </div>
                                </div>
                            </CarouselItem>
                        ))}
                    </CarouselContent>
                    
                    {/* Navigation Arrows */}
                    <div className="flex items-center gap-4 absolute -top-24 right-0 z-30">
                        <CarouselPrevious className="static translate-y-0 size-14 rounded-2xl bg-secondary/40 border-white/10 text-white hover:bg-primary hover:border-primary shadow-2xl transition-all disabled:opacity-20" />
                        <CarouselNext className="static translate-y-0 size-14 rounded-2xl bg-secondary/40 border-white/10 text-white hover:bg-primary hover:border-primary shadow-2xl transition-all disabled:opacity-20" />
                    </div>
                </Carousel>
            </div>
        </section>
    );
}
