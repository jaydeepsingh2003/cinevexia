
"use client";

import { useMemo } from "react";
import { useFirestore } from "@/firebase";
import { useUser } from "@/firebase/auth/auth-client";
import { collection, query, orderBy, limit } from "firebase/firestore";
import { useCollectionData } from "react-firebase-hooks/firestore";
import { X } from "lucide-react";
import { MovieCard } from "@/components/movie-card";
import { TVShowCard } from "@/components/tv-show-card";
import { getPosterUrl } from "@/lib/tmdb.client";
import { CatalogRail } from "../movie-carousel";
import { deleteFromHistory, type HistoryItem } from "@/firebase/firestore/history";
import { removeBrowserHistory, useBrowserLibrary } from "@/lib/browser-library";
import { readMovieProgress, resumePosition } from "@/lib/movie-progress";
import { useToast } from "@/hooks/use-toast";

export default function ContinueWatchingSection() {
    const firestore = useFirestore();
    const { user } = useUser();
    const { toast } = useToast();

    const historyQuery = useMemo(() => {
        if (!user || !firestore) return null;
        return query(
            collection(firestore, `users/${user.uid}/history`),
            orderBy('lastPlayed', 'desc'),
            limit(12)
        );
    }, [user, firestore]);

    const [accountHistory, loading] = useCollectionData(historyQuery);
    const browser = useBrowserLibrary();
    const historyItems = user && firestore ? accountHistory : browser.history.slice(0, 12);

    const handleRemove = async (media: HistoryItem) => {
        if (!user || !firestore) {
            removeBrowserHistory(media.type, media.id);
            toast({ title: "Removed from Continue watching" });
            return;
        }

        try {
            await deleteFromHistory(firestore, user.uid, media.id);
            toast({ title: "Removed from Continue watching" });
        } catch {
            toast({ variant: "destructive", title: "Could not update your history" });
        }
    };

    if (!loading && !historyItems?.length) return null;

    return (
        <CatalogRail title="Continue watching" loading={loading}>
            {historyItems?.map(item => {
                const media = item as HistoryItem & { posterPath?: string | null };
                const poster = media.poster_path ?? media.posterPath ?? null;
                const props = { id: Number(media.id), title: media.title, posterUrl: getPosterUrl(poster), poster_path: poster };
                const progress = media.type === 'movie' ? media.movieProgress : undefined;
                const valid = readMovieProgress(progress?.position, progress?.duration);
                return (
                    <div key={`${media.type}-${media.id}`} className="relative">
                        <button type="button" className="cinema-icon-button absolute left-2 top-2 z-[2]"
                            aria-label={`Remove ${media.title} from history`} onClick={() => handleRemove(media)}>
                            <X size={16} aria-hidden="true" />
                        </button>
                        {media.type === 'movie'
                            ? <MovieCard {...props} resumeAt={progress ? resumePosition(progress) : undefined} />
                            : <TVShowCard {...props} season={media.season} episode={media.episode} />}
                        {valid && valid.position > 0 && (
                            <progress className="mt-2 block h-1.5 w-full accent-primary" value={valid.position} max={valid.duration}
                                aria-label={`Watch progress for ${media.title}`} />
                        )}
                    </div>
                );
            })}
        </CatalogRail>
    );
}
