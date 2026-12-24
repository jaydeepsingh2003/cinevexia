import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { fetchTmdb } from '@/lib/tmdb-server';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  if (!/^\d{1,10}$/.test(id)) return { title: 'TV Show' };
  try {
    const res = await fetchTmdb(`/3/tv/${id}`, new URLSearchParams({ language: 'en-US' }));
    if (!res.ok) return { title: 'TV Show' };
    const show = await res.json() as {
      name?: string;
      overview?: string;
      poster_path?: string | null;
      backdrop_path?: string | null;
      first_air_date?: string;
    };
    const year = show.first_air_date?.slice(0, 4);
    const title = show.name ? (year ? `${show.name} (${year})` : show.name) : 'TV Show';
    const description = show.overview?.slice(0, 160) || 'Stream this series on CINEVEXIA with IMDb and Rotten Tomatoes ratings.';
    const imagePath = show.backdrop_path || show.poster_path;
    const images = imagePath ? [`https://image.tmdb.org/t/p/w1280${imagePath}`] : undefined;
    return {
      title,
      description,
      openGraph: { title, description, type: 'video.tv_show', images },
      twitter: { card: 'summary_large_image', title, description, images },
    };
  } catch {
    return { title: 'TV Show' };
  }
}

export default function TvLayout({ children }: { children: ReactNode }) {
  return children;
}
