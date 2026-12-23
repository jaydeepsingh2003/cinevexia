
"use client";

import { useState, useEffect } from "react";
import { getPosterUrl, getCollection } from "@/lib/tmdb.client";
import { MovieCarousel, type MovieWithPoster } from "../movie-carousel";
import type { Movie } from "@/lib/tmdb";

const POPULAR_FRANCHISES = [
    { id: 87359, name: "Mission: Impossible" },
    { id: 403371, name: "John Wick" },
    { id: 9485, name: "Fast & Furious" },
    { id: 10, name: "Star Wars" },
    { id: 86311, name: "The Avengers" },
    { id: 263, name: "The Dark Knight" },
    { id: 1241, name: "Harry Potter" },
    { id: 645, name: "James Bond" },
    { id: 531241, name: "Spider-Man" },
    { id: 8650, name: "Transformers" },
];

export default function FranchiseFocusSection() {
    const [moviesData, setMoviesData] = useState<MovieWithPoster[]>([]);
    const [franchiseName, setFranchiseName] = useState("");
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchMovies = async () => {
            setIsLoading(true);
            try {
                // Select a random franchise from our curated list
                const randomFranchise = POPULAR_FRANCHISES[Math.floor(Math.random() * POPULAR_FRANCHISES.length)];
                const collection = await getCollection(randomFranchise.id);

                if (collection && collection.parts) {
                    setFranchiseName(collection.name);
                    
                    const movies = (collection.parts as Movie[])
                        .filter(movie => movie.poster_path)
                        .map(movie => ({
                            ...movie,
                            posterUrl: getPosterUrl(movie.poster_path),
                        }));
                    setMoviesData(movies);
                }
            } catch (error) {
                console.error("Failed to fetch franchise movies:", error);
            } finally {
                setIsLoading(false);
            }
        }
        fetchMovies();
    }, []);

    if (!isLoading && !moviesData.length) return null;
    return <MovieCarousel title={franchiseName || "Franchise spotlight"} movies={moviesData} loading={isLoading} />;
}
