
'use client';

import { useState, useMemo } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUser } from '@/firebase/auth/auth-client';
import { useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { setDoc, doc, serverTimestamp } from 'firebase/firestore';
import { setBrowserRating, useBrowserLibrary } from '@/lib/browser-library';
import { useDocumentData } from 'react-firebase-hooks/firestore';

interface TvShowRatingProps {
  showId: number;
}

export function TvShowRating({ showId }: TvShowRatingProps) {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const ratingRef = useMemo(() =>
    user && firestore ? doc(firestore, `users/${user.uid}/tvRatings/${showId}`) : null
  , [firestore, user, showId]);
  const [ratingDoc] = useDocumentData(ratingRef);
  
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const library = useBrowserLibrary();
  const userRating = user ? ratingDoc?.rating : library.tvRatings[String(showId)];

  const handleRating = async (rating: number) => {
    if (!user || !firestore) {
      setBrowserRating('tv', showId, rating);
      toast({
        title: 'Rating Saved!',
        description: `Saved ${rating}/10 in this browser.`,
      });
      return;
    }
    try {
      const tvRatingRef = doc(firestore, `users/${user.uid}/tvRatings/${showId}`);
      await setDoc(tvRatingRef, {
        rating: rating,
        ratedAt: serverTimestamp(),
      });
      toast({
        title: 'Rating Saved!',
        description: `You rated this show ${rating} out of 10.`,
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

    

    