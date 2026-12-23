'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, Shuffle, Link as LinkIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { getPosterUrl, searchMovies as searchTmdb, getMovieDetails, discoverMovies } from '@/lib/tmdb.client';
import type { Movie } from '@/lib/tmdb';
import { MovieCard } from '@/components/movie-card';

interface MovieWithPoster extends Movie {
  posterUrl: string | null;
}

export default function MovieMatchmakerSection() {
  const [movie1, setMovie1] = useState('');
  const [movie2, setMovie2] = useState('');
  const [result, setResult] = useState<MovieWithPoster | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleMatch = async () => {
    if (!movie1 || !movie2) {
      toast({
        variant: 'destructive',
        title: 'Input Required',
        description: 'Please enter two titles to establish a cinematic bridge.',
      });
      return;
    }
    setIsLoading(true);
    setResult(null);

    try {
      // Step 1: Search for both movies to get their IDs
      const [res1, res2] = await Promise.all([searchTmdb(movie1), searchTmdb(movie2)]);
      const m1 = res1[0];
      const m2 = res2[0];

      if (!m1 || !m2) {
          toast({ variant: "destructive", title: "Movie not found", description: "One or both titles could not be located in the vault." });
          setIsLoading(false);
          return;
      }

      // Step 2: Get detailed genres for both
      const [details1, details2] = await Promise.all([getMovieDetails(m1.id), getMovieDetails(m2.id)]);
      
      const genreIds1 = details1.genres.map(g => g.id);
      const genreIds2 = details2.genres.map(g => g.id);
      
      // Step 3: Find intersection of genres
      const commonGenres = genreIds1.filter(id => genreIds2.includes(id));
      
      // Step 4: Discover a movie that matches the "Bridge" genres
      // If no intersection, use the primary genre from each
      const searchGenreIds = commonGenres.length > 0 ? commonGenres.slice(0, 2).join(',') : `${genreIds1[0]},${genreIds2[0]}`;

      const matchedResults = await discoverMovies({
          genreId: parseInt(searchGenreIds.split(',')[0]), // Use the primary common genre
          sort_by: 'vote_count.desc',
          voteAverageGte: 7
      }, 1);

      // Step 5: Filter out the inputs and select a high-fidelity match
      const filtered = matchedResults.filter(m => m.id !== m1.id && m.id !== m2.id);
      const finalMatch = filtered[Math.floor(Math.random() * Math.min(5, filtered.length))] || filtered[0];

      if (finalMatch) {
        setResult({
            ...finalMatch,
            posterUrl: getPosterUrl(finalMatch.poster_path),
        } as MovieWithPoster);
      } else {
        toast({ title: "No matching movie found", description: "Try a different pair of movies." });
      }
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: "Connection Failed",
        description: 'Failed to process cinematic matching. Please check your network.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <form className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]" onSubmit={event => { event.preventDefault(); void handleMatch(); }}>
        <label className="catalog-field">First movie
          <input className="catalog-input" placeholder="e.g. The Matrix" value={movie1} onChange={event => setMovie1(event.target.value)} required />
        </label>
        <label className="catalog-field">Second movie
          <input className="catalog-input" placeholder="e.g. Inception" value={movie2} onChange={event => setMovie2(event.target.value)} required />
        </label>
        <button type="submit" className="cinema-button cinema-button-primary" disabled={isLoading}>Find a match</button>
      </form>
      {isLoading && <p role="status" className="mt-4 text-sm text-slate-300">Finding a movie…</p>}
      {result && (
        <div className="mt-5 max-w-40">
          <MovieCard id={result.id} title={result.title} posterUrl={result.posterUrl} overview={result.overview} poster_path={result.poster_path} />
        </div>
      )}
    </div>
  );
}
