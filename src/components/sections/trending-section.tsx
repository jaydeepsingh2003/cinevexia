
'use client';

import { useState, useEffect } from "react";
import { MovieCarousel, type MovieWithPoster } from "../movie-carousel";
import { getPosterUrl, getTrendingMovies } from "@/lib/tmdb.client";

export default function TrendingSection() {
    const [movies, setMovies] = useState<MovieWithPoster[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchTrending = async () => {
            setIsLoading(true);
            try {
                const trendingMovies = await getTrendingMovies();
                const fetchedMovies = trendingMovies.map((movie) => ({
                    ...movie,
                    posterUrl: getPosterUrl(movie.poster_path),
                }));
                setMovies(fetchedMovies);
            } catch (error) {
                console.error("Failed to fetch trending movies:", error);
            } finally {
                setIsLoading(false);
            }
        }
        fetchTrending();
    }, []);

    return <MovieCarousel title="Trending this week" movies={movies} loading={isLoading} />;
}
