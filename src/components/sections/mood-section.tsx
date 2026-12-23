"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { useToast } from "@/hooks/use-toast"
import { getPosterUrl, discoverMovies, discoverTvShows } from "@/lib/tmdb.client"
import { MovieCard } from '../movie-card'
import { TVShowCard } from '../tv-show-card'
import { CatalogRail } from '../movie-carousel'

const moods = ["Thrilling", "Adventurous", "Happy", "Sad", "Romantic", "Epic", "Funny", "Nostalgic"];

const MOOD_GENRES: Record<string, { movie: number[], tv: number[] }> = {
  "Thrilling": { movie: [53, 28], tv: [10759, 80] },
  "Adventurous": { movie: [12], tv: [10759] },
  "Happy": { movie: [35, 10751], tv: [35] },
  "Sad": { movie: [18], tv: [18] },
  "Romantic": { movie: [10749], tv: [18] },
  "Epic": { movie: [878, 10752], tv: [10765] },
  "Funny": { movie: [35], tv: [35] },
  "Nostalgic": { movie: [14, 16], tv: [10765] }
};

interface ContentItem {
    id: number;
    title: string;
    posterUrl: string | null;
    type: 'movie' | 'tv';
    overview?: string;
    poster_path?: string | null;
}

export default function MoodSection() {
  const [selectedMood, setSelectedMood] = useState<string | null>(null)
  const [content, setContent] = useState<ContentItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const requestId = useRef(0)
  const { toast } = useToast()

  const handleMoodSelect = useCallback(async (mood: string) => {
    const request = ++requestId.current
    setSelectedMood(mood)
    setIsLoading(true)
    setContent([])
    try {
      const genres = MOOD_GENRES[mood];
      const [movies, shows] = await Promise.all([
        discoverMovies({ genreId: genres.movie[0], sort_by: 'popularity.desc' }),
        discoverTvShows({ genreId: genres.tv[0], sortBy: 'popularity.desc' })
      ]);

      const combined: ContentItem[] = [
        ...movies.slice(0, 10).map(m => ({ 
            id: m.id, 
            title: m.title, 
            posterUrl: getPosterUrl(m.poster_path), 
            type: 'movie' as const,
            overview: m.overview,
            poster_path: m.poster_path
        })),
        ...shows.slice(0, 10).map(s => ({ 
            id: s.id, 
            title: s.name, 
            posterUrl: getPosterUrl(s.poster_path), 
            type: 'tv' as const,
            overview: s.overview,
            poster_path: s.poster_path
        }))
      ].sort(() => 0.5 - Math.random());

      if (request === requestId.current) setContent(combined);

    } catch (error) {
      if (request !== requestId.current) return;
      console.error(error)
      toast({
        variant: "destructive",
        title: "Could not load recommendations",
        description: "Try selecting a mood again.",
      })
    } finally {
      if (request === requestId.current) setIsLoading(false)
    }
  }, [toast]);

  useEffect(() => {
    handleMoodSelect(moods[0]);
    return () => { requestId.current++; };
  }, [handleMoodSelect]);

  return (
    <CatalogRail title="Browse by mood" loading={isLoading}
      filters={moods.map(mood => (
        <button type="button" className="cinema-filter" key={mood} aria-pressed={mood === selectedMood}
          onClick={() => handleMoodSelect(mood)} disabled={isLoading && mood === selectedMood}>{mood}</button>
      ))}>
      {content.map(({ type, ...item }) => {
        const Card = type === 'movie' ? MovieCard : TVShowCard;
        return <Card key={`${type}-${item.id}`} {...item} />;
      })}
    </CatalogRail>
  );
}
