'use client';

import { Children, useId, type ReactNode } from 'react';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import type { Movie } from '@/lib/tmdb';
import { MovieCard } from './movie-card';

export interface MovieWithPoster extends Partial<Movie> {
  posterUrl: string | null;
  title: string;
  id: number;
}

interface CatalogRailProps {
  title: string;
  loading?: boolean;
  filters?: ReactNode;
  children?: ReactNode;
  id?: string;
}

const itemClass = 'basis-[43%] pl-3 sm:basis-[29%] md:basis-[23%] lg:basis-[18%] xl:basis-1/6';
const arrowClass = 'static size-9 translate-y-0 border-white/10 bg-[#19191d] text-white hover:bg-[#292930] hover:text-white';

export function CatalogRail({ title, loading = false, filters, children, id }: CatalogRailProps) {
  const headingId = useId();
  const hasItems = Children.count(children) > 0;

  return (
    <section className="cinema-rail" id={id} aria-labelledby={title ? headingId : undefined} aria-busy={loading}>
      <Carousel opts={{ align: 'start', containScroll: 'trimSnaps', slidesToScroll: 'auto' }} aria-label={title || 'Movies'}>
        <div className="cinema-rail-heading">
          {title && <h2 id={headingId}>{title}</h2>}
          {!loading && hasItems && (
            <div className="cinema-rail-nav">
              <CarouselPrevious className={arrowClass} aria-label={`Previous ${title || 'movies'}`} />
              <CarouselNext className={arrowClass} aria-label={`Next ${title || 'movies'}`} />
            </div>
          )}
        </div>
        {filters && <div className="cinema-filters">{filters}</div>}
        {loading ? (
          <div className="cinema-rail-placeholder" role="status" aria-label={`Loading ${title || 'movies'}`}>
            {Array.from({ length: 6 }, (_, index) => <div key={index} className="cinema-poster-skeleton motion-safe:animate-pulse" />)}
          </div>
        ) : hasItems ? (
          <CarouselContent className="-ml-3">
            {Children.map(children, child => child ? <CarouselItem className={itemClass}>{child}</CarouselItem> : null)}
          </CarouselContent>
        ) : <p className="cinema-rail-empty">No titles available right now.</p>}
      </Carousel>
    </section>
  );
}

export function MovieCarousel({ movies, ranked = false, ...rail }: Omit<CatalogRailProps, 'children'> & {
  movies: MovieWithPoster[];
  ranked?: boolean;
}) {
  return (
    <CatalogRail {...rail}>
      {movies.map((movie, index) => (
        <div key={movie.id} className="relative">
          {ranked && <span className="cinema-rank" aria-label={`Rank ${index + 1}`}>{index + 1}</span>}
          <MovieCard id={movie.id} title={movie.title} posterUrl={movie.posterUrl} overview={movie.overview} poster_path={movie.poster_path} />
        </div>
      ))}
    </CatalogRail>
  );
}
