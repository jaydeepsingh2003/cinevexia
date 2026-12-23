
'use client';

import { useState, useEffect } from "react";
import { MovieCarousel, type MovieWithPoster } from "../movie-carousel";
import { getUpcomingMovies, getPosterUrl } from "@/lib/tmdb.client";

export default function UpcomingSection() {
    const [movies, setMovies] = useState<MovieWithPoster[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchUpcoming = async () => {
            setIsLoading(true);
            try {
                const results = await getUpcomingMovies();
                const moviesWithTrailers = results.map((movie) => ({
                    ...movie,
                    posterUrl: getPosterUrl(movie.poster_path),
                }));
                setMovies(moviesWithTrailers);
            } catch (error) {
                console.error("Failed to fetch upcoming movies:", error);
            } finally {
                setIsLoading(false);
            }
        }
        fetchUpcoming();
    }, []);

    return <MovieCarousel title="Coming soon" movies={movies} loading={isLoading} />;
}
