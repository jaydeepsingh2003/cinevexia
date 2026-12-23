"use client"

import { useState } from "react"
import { useToast } from "@/hooks/use-toast"
import { Loader2, Film, Star, UserCheck, Search } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { MovieCarousel } from "../movie-carousel"
import { getPosterUrl, searchPeople, getPersonDetails } from "@/lib/tmdb.client"
import { Movie } from "@/lib/tmdb"

interface MovieWithPoster extends Movie {
  posterUrl: string | null;
}

export default function FavoriteArtistsSection() {
  const [favoriteActors, setFavoriteActors] = useState("");
  const [recommendations, setRecommendations] = useState<MovieWithPoster[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleGetRecommendations = async () => {
    if (!favoriteActors.trim()) {
      toast({
        variant: "destructive",
        title: "Input Required",
        description: "Please enter an actor or director name to begin indexing.",
      });
      return;
    }

    setIsLoading(true);
    setRecommendations([]);
    try {
      const names = favoriteActors.split(',').map(s => s.trim()).filter(Boolean);
      let allCombinedMovies: MovieWithPoster[] = [];

      for (const name of names) {
          const peopleResults = await searchPeople(name);
          const person = peopleResults.length > 0 ? peopleResults[0] : null;

          if (person) {
              const details = await getPersonDetails(person.id);
              // Filter for high-impact titles where the artist had a major role
              const filmography = [...details.movie_credits.cast, ...details.movie_credits.crew]
                  .filter(m => m.poster_path && (m.vote_count ?? 0) > 100)
                  .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
                  .slice(0, 12);

              const movieWithMedia = filmography.map((m) => {
                  return {
                      ...m,
                      posterUrl: getPosterUrl(m.poster_path),
                  } as MovieWithPoster;
              });
              allCombinedMovies = [...allCombinedMovies, ...movieWithMedia];
          }
      }

      // Unique by ID and shuffle for dynamic feel
      const uniqueMovies = Array.from(new Map(allCombinedMovies.map(m => [m.id, m])).values());
      const shuffled = uniqueMovies.sort(() => 0.5 - Math.random()).slice(0, 18);
      
      setRecommendations(shuffled);

      if (shuffled.length === 0) {
          toast({
              variant: "destructive",
              title: "No matching movies found",
              description: "We couldn't locate major cinematic works for this individual.",
          });
      }

    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Could not load recommendations",
        description: "Failed to connect to the personnel archives. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <form className="flex flex-wrap items-end gap-3" onSubmit={event => { event.preventDefault(); void handleGetRecommendations(); }}>
        <label className="catalog-field w-full sm:max-w-sm">Actor or director
          <input className="catalog-input" placeholder="e.g. Christopher Nolan" value={favoriteActors}
            onChange={event => setFavoriteActors(event.target.value)} required />
        </label>
        <button type="submit" className="cinema-button cinema-button-primary" disabled={isLoading}>Find movies</button>
      </form>
      {(isLoading || recommendations.length > 0) && (
        <div className="mt-5"><MovieCarousel title="Recommended movies" movies={recommendations} loading={isLoading} /></div>
      )}
    </div>
  );
}
