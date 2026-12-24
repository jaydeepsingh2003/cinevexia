
"use client";

import { useState, useEffect } from "react";
import { getPopularMovies, getPosterUrl } from "@/lib/tmdb.client";
import { MovieCarousel, type MovieWithPoster } from "../movie-carousel";

export default function Top10MoviesSection() {
    const [movies, setMovies] = useState<MovieWithPoster[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchTop10 = async () => {
            setIsLoading(true);
            try {
                const results = await getPopularMovies();
                setMovies(results.slice(0, 10).map(movie => ({ ...movie, posterUrl: getPosterUrl(movie.poster_path) })));
            } catch (error) {
                console.error("Top 10 fetch failed:", error);
            } finally {
                setIsLoading(false);
            }
        }
        fetchTop10();
    }, []);

    return <MovieCarousel title="Top 10 Movies Today" movies={movies} loading={isLoading} ranked />;
}
