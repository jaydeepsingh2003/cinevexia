"use client";

import { useState, useEffect } from "react";
import { MovieCarousel, type MovieWithPoster } from "../movie-carousel";
import { discoverMovies, getPosterUrl } from "@/lib/tmdb.client";

export default function KannadaMoviesSection() {
    const [moviesData, setMoviesData] = useState<MovieWithPoster[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            try {
                const fetchedMovies = await discoverMovies({ with_original_language: 'kn' });
                
                setMoviesData(fetchedMovies.map(movie => ({
                    ...movie,
                    posterUrl: getPosterUrl(movie.poster_path),
                })));
            } catch (error) {
                console.error("Failed to fetch Kannada movies:", error);
            } finally {
                setIsLoading(false);
            }
        }
        fetchData();
    }, []);

    return <MovieCarousel title="Kannada cinema" movies={moviesData} loading={isLoading} />;
}
