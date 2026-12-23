
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUser } from '@/firebase/auth/auth-client';
import { useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { setMovieRating } from '@/firebase/firestore/ratings';
import { setBrowserRating, useBrowserLibrary } from '@/lib/browser-library';
import { useDocumentData } from 'react-firebase-hooks/firestore';
import { doc } from 'firebase/firestore';

interface MovieRatingProps {
  movieId: number;
}

export function MovieRating({ movieId }: MovieRatingProps) {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const ratingRef = useMemo(() => 
    user && firestore ? doc(firestore, `users/${user.uid}/ratings/${movieId}`) : null
  , [firestore, user, movieId]);

  const [ratingDoc, loading] = useDocumentData(ratingRef);
  
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const library = useBrowserLibrary();
  const userRating = user ? ratingDoc?.rating : library.movieRatings[String(movieId)];

  const handleRating = async (rating: number) => {
    if (!user || !firestore) {
      setBrowserRating('movie', movieId, rating);
      toast({
        title: 'Rating Saved!',
        description: `Saved ${rating}/10 in this browser.`,
      });
      return;
    }
    try {
      await setMovieRating(firestore, user.uid, movieId, rating);
      toast({
        title: 'Rating Saved!',
        description: `You rated this movie ${rating} out of 10.`,
      });
    } catch (error) {
      console.error('Error setting rating:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not save your rating. Please try again.',
      });
    }
  };

  return (
    <div className="flex items-center gap-1">
      {[...Array(10)].map((_, i) => {
        const ratingValue = i + 1;
        return (
          <Star
            key={ratingValue}
            className={cn(
              'w-5 h-5 cursor-pointer transition-colors',
              ratingValue <= (hoverRating || userRating || 0)
                ? 'text-yellow-400 fill-yellow-400'
                : 'text-gray-400/50'
            )}
            onClick={() => handleRating(ratingValue)}
            onMouseEnter={() => setHoverRating(ratingValue)}
            onMouseLeave={() => setHoverRating(null)}
          />
        );
      })}
    </div>
  );
}

    