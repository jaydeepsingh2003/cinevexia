
"use client";

import { useState, useEffect } from "react";
import { MovieCarousel, type MovieWithPoster } from "../movie-carousel";
import { getPosterUrl, discoverMovies } from "@/lib/tmdb.client";

export default function ForYouSection() {
    const [moviesData, setMoviesData] = useState<MovieWithPoster[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            try {
                const results = await Promise.all([
                    discoverMovies({ with_original_language: 'en', sort_by: 'popularity.desc' }, 1),
                    discoverMovies({ with_original_language: 'hi', sort_by: 'popularity.desc' }, 1),
                    discoverMovies({ with_original_language: 'kn', sort_by: 'popularity.desc' }, 1),
                ]);

                const combined = [...results[0].slice(0, 4), ...results[1].slice(0, 3), ...results[2].slice(0, 3)];
                const shuffled = combined.sort(() => 0.5 - Math.random());

                setMoviesData(shuffled.map(movie => ({
                    ...movie,
                    posterUrl: getPosterUrl(movie.poster_path),
                })));

            } catch (error) {
                console.error("Failed to fetch 'For You' movies:", error);
            }
            
            setIsLoading(false);
        }
        fetchData();
    }, [])

    return <MovieCarousel title="Picked for you" movies={moviesData} loading={isLoading} />;
}
