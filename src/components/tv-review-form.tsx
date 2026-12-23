
'use client';

import { useState, useMemo } from 'react';
import { useUser } from '@/firebase/auth/auth-client';
import { useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Loader2, Send } from 'lucide-react';
import { addTvShowReview } from '@/firebase/firestore/tv-reviews';
import { addBrowserReview, useBrowserLibrary } from '@/lib/browser-library';
import { TvShowRating } from './tv-show-rating';
import { useDocumentData } from 'react-firebase-hooks/firestore';
import { doc } from 'firebase/firestore';

interface ReviewFormProps {
  showId: number;
  onReviewSubmit: () => void;
}

export function TVReviewForm({ showId, onReviewSubmit }: ReviewFormProps) {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  
  const ratingRef = useMemo(() => 
    user && firestore ? doc(firestore, `users/${user.uid}/tvRatings/${showId}`) : null
  , [firestore, user, showId]);
  const [ratingDoc] = useDocumentData(ratingRef);
  
  const [content, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const library = useBrowserLibrary();
  const userRating = user ? ratingDoc?.rating : library.tvRatings[String(showId)];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      toast({ variant: 'destructive', title: 'Review cannot be empty.' });
      return;
    }
    if (!userRating) {
        toast({ variant: 'destructive', title: 'Please select a rating first.' });
        return;
    }

    if (!user || !firestore) {
      addBrowserReview('tv', showId, content, userRating);
      setContent('');
      toast({ title: 'Review saved!', description: 'Your review is saved in this browser.' });
      onReviewSubmit();
      return;
    }

    setIsLoading(true);
    try {
      await addTvShowReview(firestore, showId, {
        userId: user.uid,
        displayName: user.displayName || 'Anonymous',
        photoURL: user.photoURL || '',
        content: content,
        rating: userRating
      });
      setContent('');
      toast({ title: 'Review posted!', description: 'Thank you for your feedback.' });
      onReviewSubmit();
    } catch (error) {
      console.error('Failed to post review', error);
      toast({ variant: 'destructive', title: 'Error', description: 'Could not post your review.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <h4 className="text-sm font-medium mb-2">Your Rating</h4>
        <TvShowRating showId={showId} />
      </div>
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Share your thoughts on the TV show..."
        className="min-h-[100px]"
        disabled={isLoading}
      />
      <Button type="submit" disabled={isLoading || !content.trim() || !userRating}>
        {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
        Post Review
      </Button>
    </form>
  );
}

    

    