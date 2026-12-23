'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, Loader2 } from 'lucide-react';
import { discoverMovies, discoverTvShows, getPosterUrl } from '@/lib/tmdb.client';
import { MovieCard, type PosterProps } from '@/components/movie-card';
import { TVShowCard } from '@/components/tv-show-card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type MediaType = 'movies' | 'tv';
type Page = { titles: PosterProps[]; nextPage: number | null };
const LIMIT = 10;

async function getPage(provider: string, type: MediaType, page: number): Promise<Page> {
  const options = { with_watch_providers: provider, watch_region: 'IN' };
  const titles = type === 'movies'
    ? (await discoverMovies(options, 1, page)).map(movie => ({ ...movie, posterUrl: getPosterUrl(movie.poster_path) }))
    : (await discoverTvShows(options, 1, page)).map(show => ({ ...show, title: show.name, posterUrl: getPosterUrl(show.poster_path) }));
  return { titles, nextPage: titles.length === 20 && page < LIMIT ? page + 1 : null };
}

export default function ServicePage({ params }: { params: Promise<{ providerId: string }> }) {
  const { providerId } = use(params);
  const name = useSearchParams().get('name') || 'Streaming service';
  return <ServiceCatalog key={providerId} provider={providerId} name={name} />;
}

function ServiceCatalog({ provider, name }: { provider: string; name: string }) {
  const [pages, setPages] = useState<Partial<Record<MediaType, Page>>>({});
  const [errors, setErrors] = useState<Partial<Record<MediaType, boolean>>>({});
  const [pending, setPending] = useState<Partial<Record<MediaType, boolean>>>({});
  const validProvider = /^\d+$/.test(provider);

  useEffect(() => {
    if (!validProvider) return;
    let active = true;
    for (const type of ['movies', 'tv'] as const) {
      getPage(provider, type, 1)
        .then(result => { if (active) setPages(previous => ({ ...previous, [type]: result })); })
        .catch(error => {
          console.error('Service titles could not be loaded:', error);
          if (active) setErrors(previous => ({ ...previous, [type]: true }));
        });
    }
    return () => { active = false; };
  }, [provider, validProvider]);

  async function loadMore(type: MediaType) {
    const page = pages[type]?.nextPage ?? (!pages[type] ? 1 : null);
    if (!page || pending[type]) return;
    setPending(previous => ({ ...previous, [type]: true }));
    setErrors(previous => ({ ...previous, [type]: false }));
    try {
      const result = await getPage(provider, type, page);
      setPages(previous => {
        const existing = previous[type]?.titles ?? [];
        const knownIds = new Set(existing.map(title => title.id));
        return { ...previous, [type]: { ...result, titles: [...existing, ...result.titles.filter(title => !knownIds.has(title.id))] } };
      });
    } catch (error) {
      console.error('Service titles could not be loaded:', error);
      setErrors(previous => ({ ...previous, [type]: true }));
    } finally {
      setPending(previous => ({ ...previous, [type]: false }));
    }
  }

  return (
    <div className="cinema-container catalog-page">
      <Link href="/my-otts" className="catalog-heading-link"><ChevronLeft size={17} aria-hidden="true" /> All services</Link>
      <header className="catalog-header"><div><h1 className="cinema-page-title">{name}</h1><p>Browse this service’s catalog in India.</p></div></header>
      {!validProvider ? <p role="status" className="catalog-empty">This service is unavailable.</p> : (
        <Tabs defaultValue="movies">
          <TabsList className="catalog-tab-list" aria-label="Service catalog type">
            <TabsTrigger value="movies">Movies</TabsTrigger>
            <TabsTrigger value="tv">TV shows</TabsTrigger>
          </TabsList>
          {(['movies', 'tv'] as const).map(type => {
            const page = pages[type];
            const Card = type === 'movies' ? MovieCard : TVShowCard;
            return (
              <TabsContent key={type} value={type} className="mt-4">
                {!page && !errors[type] ? (
                  <div className="catalog-grid" role="status" aria-label="Loading service titles">
                    {Array.from({ length: 6 }, (_, index) => <div key={index} className="cinema-poster-skeleton motion-safe:animate-pulse" />)}
                  </div>
                ) : page?.titles.length ? (
                  <div className="catalog-grid">{page.titles.map(item => <Card key={item.id} {...item} />)}</div>
                ) : !errors[type] && (
                  <p role="status" className="catalog-empty">{type === 'movies' ? 'No movies' : 'No TV shows'} are listed for this service.</p>
                )}
                {errors[type] && <p role="alert" className="mt-4 text-sm text-slate-300">These titles couldn’t be loaded.</p>}
                {(page?.nextPage || errors[type]) && (
                  <button type="button" className="cinema-button cinema-button-secondary mt-4" onClick={() => loadMore(type)} disabled={pending[type]}>
                    {pending[type] && <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" />}
                    {errors[type] ? 'Try again' : 'Load more'}
                  </button>
                )}
              </TabsContent>
            );
          })}
        </Tabs>
      )}
    </div>
  );
}
