"use client";

import { useState, useEffect } from "react";
import { MovieCarousel, type MovieWithPoster } from "../movie-carousel";
import { discoverMovies, getPosterUrl } from "@/lib/tmdb.client";

export default function TeluguMoviesSection() {
    const [moviesData, setMoviesData] = useState<MovieWithPoster[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            try {
                const fetchedMovies = await discoverMovies({ with_original_language: 'te' });
                
                setMoviesData(fetchedMovies.map(movie => ({
                    ...movie,
                    posterUrl: getPosterUrl(movie.poster_path),
                })));
            } catch (error) {
                console.error("Failed to fetch Telugu movies:", error);
            } finally {
                setIsLoading(false);
            }
        }
        fetchData();
    }, []);

    return <MovieCarousel title="Telugu cinema" movies={moviesData} loading={isLoading} />;
}
