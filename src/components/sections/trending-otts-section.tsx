"use client";

import { useState, useEffect } from 'react';
import { getPosterUrl, discoverMovies, discoverTvShows } from '@/lib/tmdb.client';
import { Movie, TVShow } from '@/lib/tmdb';
import { CatalogRail } from '../movie-carousel';
import { MovieCard } from '../movie-card';
import { TVShowCard } from '../tv-show-card';

interface ContentWithPoster extends Partial<Movie>, Partial<TVShow> {
  posterUrl: string | null;
  title: string;
  type: 'movie' | 'tv';
  id: number;
}

const ottPlatforms = [
  { name: 'Netflix', provider_id: '8' },
  { name: 'Prime Video', provider_id: '119' },
  { name: 'Disney+', provider_id: '122|337' },
  { name: 'JioCinema', provider_id: '220' },
  { name: 'Sony LIV', provider_id: '237' },
  { name: 'Zee5', provider_id: '232' }
];

export default function TrendingOttsSection() {
  const [activePlatform, setActivePlatform] = useState(ottPlatforms[0].name);
  const [contentData, setContentData] = useState<ContentWithPoster[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchContent = async () => {
      setIsLoading(true);
      const platform = ottPlatforms.find((p) => p.name === activePlatform);
      if (!platform) {
        setIsLoading(false);
        return;
      }

      try {
        const [movieResults, tvShowResults] = await Promise.all([
          discoverMovies({ with_watch_providers: platform.provider_id, watch_region: 'IN' }),
          discoverTvShows({ with_watch_providers: platform.provider_id, watch_region: 'IN' }),
        ]);
        
        const combinedContent: ContentWithPoster[] = [
          ...movieResults.map(item => ({...item, type: 'movie' as const, title: item.title, posterUrl: getPosterUrl(item.poster_path)})),
          ...tvShowResults.map(item => ({...item, type: 'tv' as const, title: item.name, posterUrl: getPosterUrl(item.poster_path)}))
        ];

        combinedContent.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
        if (active) setContentData(combinedContent.slice(0, 18));
      } catch (error) {
        console.error("OTT Fetch Error:", error);
      } finally {
        if (active) setIsLoading(false);
      }
    };

    fetchContent();
    return () => { active = false; };
  }, [activePlatform]);

  return (
    <CatalogRail title="Browse by service" loading={isLoading}
      filters={ottPlatforms.map(platform => (
        <button type="button" className="cinema-filter" key={platform.name} aria-pressed={platform.name === activePlatform}
          onClick={() => setActivePlatform(platform.name)}>{platform.name}</button>
      ))}>
      {contentData.map(({ type, ...item }) => {
        const Card = type === 'movie' ? MovieCard : TVShowCard;
        return <Card key={`${type}-${item.id}`} {...item} />;
      })}
    </CatalogRail>
  );
}
