import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { fetchTmdb } from '@/lib/tmdb-server';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  if (!/^\d{1,10}$/.test(id)) return { title: 'Movie' };
  try {
    const res = await fetchTmdb(`/3/movie/${id}`, new URLSearchParams({ language: 'en-US' }));
    if (!res.ok) return { title: 'Movie' };
    const movie = await res.json() as {
      title?: string;
      overview?: string;
      poster_path?: string | null;
      backdrop_path?: string | null;
      release_date?: string;
    };
    const year = movie.release_date?.slice(0, 4);
    const title = movie.title ? (year ? `${movie.title} (${year})` : movie.title) : 'Movie';
    const description = movie.overview?.slice(0, 160) || 'Stream this movie on CINEVEXIA with IMDb and Rotten Tomatoes ratings.';
    const imagePath = movie.backdrop_path || movie.poster_path;
    const images = imagePath ? [`https://image.tmdb.org/t/p/w1280${imagePath}`] : undefined;
    return {
      title,
      description,
      openGraph: { title, description, type: 'video.movie', images },
      twitter: { card: 'summary_large_image', title, description, images },
    };
  } catch {
    return { title: 'Movie' };
  }
}

export default function MovieLayout({ children }: { children: ReactNode }) {
  return children;
}
