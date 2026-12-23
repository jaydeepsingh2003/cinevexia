"use client"

import { useState, useEffect } from "react"
import { MovieCarousel } from "@/components/movie-carousel"
import { useToast } from "@/hooks/use-toast"
import { Loader2, Globe, Languages } from "lucide-react"
import { Movie } from "@/lib/tmdb"
import { getPosterUrl, discoverMovies } from "@/lib/tmdb.client"

const availableLanguages = [
    { name: "English", code: "en" },
    { name: "Hindi", code: "hi" },
    { name: "Tamil", code: "ta" },
    { name: "Telugu", code: "te" },
    { name: "Kannada", code: "kn" },
    { name: "Spanish", code: "es" },
    { name: "French", code: "fr" },
    { name: "Japanese", code: "ja" },
    { name: "Korean", code: "ko" },
];

interface MovieWithPoster extends Movie {
    posterUrl: string | null;
}

export default function LanguagePicksSection() {
  const [selectedLanguage, setSelectedLanguage] = useState<string>("hi");
  const [recommendations, setRecommendations] = useState<MovieWithPoster[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleGetPicks = async (langCode: string) => {
    setSelectedLanguage(langCode);
    setIsLoading(true);
    setRecommendations([]);
    try {
      // Dynamic real-time TMDB discovery for the selected language
      const results = await discoverMovies({ 
          with_original_language: langCode,
          sort_by: 'popularity.desc',
          watch_region: 'IN'
      }, 1);
      
      const moviesWithPosters = results.map(m => ({
          ...m,
          posterUrl: getPosterUrl(m.poster_path)
      })) as MovieWithPoster[];
      
      setRecommendations(moviesWithPosters.slice(0, 18));
      
      if (moviesWithPosters.length === 0) {
          toast({
              variant: "destructive",
              title: "No movies found",
              description: "No results found for this specific linguistic category.",
          });
      }

    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Could not load movies",
        description: "Failed to connect to the global linguistic database.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Trigger initial load for current popular language
  useEffect(() => {
    handleGetPicks("hi");
  }, []);

  return (
    <MovieCarousel title="Movies by language" movies={recommendations} loading={isLoading}
      filters={availableLanguages.map(language => (
        <button key={language.code} type="button" className="cinema-filter" aria-pressed={selectedLanguage === language.code}
          onClick={() => handleGetPicks(language.code)} disabled={isLoading}>{language.name}</button>
      ))} />
  );
}
