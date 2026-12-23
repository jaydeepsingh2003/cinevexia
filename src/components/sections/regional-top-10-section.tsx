
"use client";

import { useState, useEffect } from "react";
import { discoverMovies, getPosterUrl } from "@/lib/tmdb.client";
import { MovieCarousel, type MovieWithPoster } from "../movie-carousel";

const REGIONS = [
    { label: 'India', code: 'IN' },
    { label: 'USA', code: 'US' },
    { label: 'UK', code: 'GB' },
    { label: 'S. Korea', code: 'KR' },
    { label: 'Japan', code: 'JP' },
    { label: 'Spain', code: 'ES' },
];

export default function RegionalTop10Section() {
    const [movies, setMovies] = useState<MovieWithPoster[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeRegion, setActiveRegion] = useState(REGIONS[0].code);

    useEffect(() => {
        let active = true;
        const fetchRegionalTop10 = async () => {
            setIsLoading(true);
            try {
                const results = await discoverMovies({ 
                    with_origin_country: activeRegion, 
                    sort_by: 'popularity.desc' 
                });
                if (active) setMovies(results.slice(0, 10).map(movie => ({ ...movie, posterUrl: getPosterUrl(movie.poster_path) })));
            } catch (error) {
                console.error(`Failed to fetch top 10 movies for region ${activeRegion}:`, error);
            } finally {
                if (active) setIsLoading(false);
            }
        }
        fetchRegionalTop10();
        return () => { active = false; };
    }, [activeRegion]);

    const activeRegionLabel = REGIONS.find(r => r.code === activeRegion)?.label;

    return (
        <MovieCarousel title={`Top 10 in ${activeRegionLabel}`} movies={movies} loading={isLoading} ranked
            filters={REGIONS.map(region => (
                <button type="button" className="cinema-filter" key={region.code} aria-pressed={region.code === activeRegion}
                    onClick={() => setActiveRegion(region.code)}>{region.label}</button>
            ))} />
    );
}
