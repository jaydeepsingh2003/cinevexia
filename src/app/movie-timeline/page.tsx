"use client";

import { useState, useEffect } from "react";
import { getMovieTimeline, type MovieTimelineOutput } from "@/ai/flows/movie-timeline";
import { CinevexiaLogo } from "@/components/icons/cinevexia-logo";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, History, Calendar, ArrowRight, Loader2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

export default function MovieTimelinePage() {
    const [query, setQuery] = useState("");
    const [timeline, setTimeline] = useState<MovieTimelineOutput['timeline']>([]);
    const [isLoading, setIsLoading] = useState(false);

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) return;
        setIsLoading(true);
        try {
            const result = await getMovieTimeline({ movieFranchise: query });
            setTimeline(result.timeline);
        } catch (error) {
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen py-12 px-4 md:px-8 lg:px-12 space-y-20 max-w-[1400px] mx-auto">
            <header className="space-y-10 text-center max-w-4xl mx-auto">
                <div className="space-y-4">
                    <div className="flex items-center justify-center gap-3 text-primary">
                        <History className="size-6" />
                        <span className="text-sm font-black uppercase tracking-[0.4em]">Cinematic Chronology</span>
                    </div>
                    <h1 className="font-headline text-4xl md:text-7xl font-black tracking-tighter text-white uppercase leading-none">
                        Franchise <span className="text-primary">Timeline</span>
                    </h1>
                    <p className="text-muted-foreground text-lg md:text-xl font-medium leading-relaxed opacity-80">
                        Architect high-fidelity chronological mappings of global cinematic universes.
                    </p>
                </div>

                <form onSubmit={handleSearch} className="relative group max-w-2xl mx-auto">
                    <Search className="absolute left-6 top-1/2 -translate-y-1/2 size-6 text-muted-foreground group-focus-within:text-primary transition-colors" />
                    <Input 
                        placeholder="Enter franchise (e.g. Marvel Cinematic Universe, Star Wars)" 
                        className="h-20 pl-16 pr-40 bg-secondary/20 border-white/10 rounded-[2rem] text-xl font-bold uppercase tracking-tighter focus:ring-primary/20 transition-all shadow-2xl"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        disabled={isLoading}
                    />
                    <Button 
                        type="submit" 
                        disabled={isLoading}
                        className="absolute right-3 top-1/2 -translate-y-1/2 h-14 px-8 rounded-2xl bg-primary hover:bg-primary/90 font-black uppercase tracking-widest text-xs shadow-xl active:scale-95 transition-all"
                    >
                        {isLoading ? <Loader2 className="size-5 animate-spin" /> : "Index Sequence"}
                    </Button>
                </form>
            </header>

            <main className="relative min-h-[400px]">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-32 gap-6">
                        <div className="relative size-12 animate-pulse">
                            <CinevexiaLogo />
                            <div className="absolute inset-0 blur-2xl bg-primary/20 rounded-full animate-pulse -z-10" />
                        </div>
                        <p className="text-muted-foreground font-black tracking-[0.4em] uppercase text-[10px] animate-pulse">Sequencing Narrative Nodes...</p>
                    </div>
                ) : timeline.length > 0 ? (
                    <div className="space-y-12 animate-in fade-in duration-1000 relative">
                        <div className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-primary via-white/10 to-transparent hidden md:block" />
                        
                        {timeline.map((item, index) => (
                            <div key={index} className={cn(
                                "flex flex-col md:flex-row items-center gap-8 md:gap-20 relative",
                                index % 2 === 0 ? "md:flex-row" : "md:flex-row-reverse"
                            )}>
                                <div className="flex-1 w-full">
                                    <Card className="glass-panel border-white/5 hover:border-primary/20 transition-all duration-500 rounded-[2.5rem] shadow-2xl overflow-hidden group">
                                        <CardContent className="p-8 md:p-10 space-y-4">
                                            <div className="flex items-center gap-3 text-primary">
                                                <Calendar className="size-4" />
                                                <span className="text-[10px] font-black uppercase tracking-widest">{item.releaseYear} Transmission</span>
                                            </div>
                                            <h3 className="text-2xl md:text-4xl font-black text-white uppercase tracking-tighter leading-none group-hover:text-primary transition-colors">{item.movieTitle}</h3>
                                            <p className="text-muted-foreground text-sm md:text-lg font-medium leading-relaxed">{item.description}</p>
                                        </CardContent>
                                    </Card>
                                </div>
                                
                                <div className="relative z-10 flex flex-col items-center">
                                    <div className="size-12 rounded-full bg-black border-4 border-primary shadow-[0_0_20px_rgba(229,9,20,0.5)] flex items-center justify-center text-white font-black text-sm">
                                        {index + 1}
                                    </div>
                                    {index < timeline.length - 1 && (
                                        <div className="h-20 w-px bg-primary/20 md:hidden" />
                                    )}
                                </div>

                                <div className="flex-1 hidden md:block" />
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-40 border-2 border-dashed border-white/5 rounded-[4rem] bg-secondary/10 group">
                        <History className="size-20 text-muted-foreground/10 mb-8 group-hover:text-primary/20 transition-colors duration-700" />
                        <h3 className="text-3xl font-black text-white tracking-tighter uppercase">Initialize Chronology</h3>
                        <p className="text-muted-foreground mt-4 text-center max-w-sm px-10 text-lg font-medium opacity-60">
                            Search for a cinematic franchise to architect its complete historical sequence.
                        </p>
                    </div>
                )}
            </main>
        </div>
    );
}
