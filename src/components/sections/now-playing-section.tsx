"use client";

import { useState, useEffect } from "react";
import { getNowPlayingMovies, getPosterUrl } from "@/lib/tmdb.client";
import { MovieCarousel, type MovieWithPoster } from "../movie-carousel";

export default function NowPlayingSection() {
    const [movies, setMovies] = useState<MovieWithPoster[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchNowPlaying = async () => {
            setIsLoading(true);
            try {
                const results = await getNowPlayingMovies('en-US', 'IN');
                const moviesWithDetails = results.map((movie) => ({
                    ...movie,
                    posterUrl: getPosterUrl(movie.poster_path),
                }));
                setMovies(moviesWithDetails);
            } catch (error) {
                console.error("Failed to fetch now playing movies:", error);
            } finally {
                setIsLoading(false);
            }
        }
        fetchNowPlaying();
    }, []);

    return <MovieCarousel title="Recently added on OTT" movies={movies} loading={isLoading} />;
}
