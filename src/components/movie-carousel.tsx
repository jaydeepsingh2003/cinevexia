'use client';

import { Children, useId, type ReactNode } from 'react';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import type { Movie } from '@/lib/tmdb';
import { cn } from '@/lib/utils';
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
  ranked?: boolean;
}

const itemClass = 'basis-[34%] pl-2.5 sm:basis-[28%] sm:pl-3 md:basis-[22%] lg:basis-[18%] xl:basis-1/6';
const rankedItemClass = 'basis-[49%] pl-2.5 sm:basis-[35%] sm:pl-3 md:basis-[27%] lg:basis-[22%] xl:basis-[20%]';
const arrowClass = 'static size-9 translate-y-0 border-white/15 bg-[#141416] text-white hover:bg-[#e50914] hover:border-[#e50914] hover:text-white';

export function CatalogRail({ title, loading = false, filters, children, id, ranked = false }: CatalogRailProps) {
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
          <CarouselContent className="-ml-2 sm:-ml-3">
            {Children.map(children, child => child ? (
              <CarouselItem className={ranked ? rankedItemClass : itemClass}>{child}</CarouselItem>
            ) : null)}
          </CarouselContent>
        ) : <p className="cinema-rail-empty">No titles available right now.</p>}
      </Carousel>
    </section>
  );
}

export function MovieCarousel({ movies, ranked = false, showRecentBadge = true, ...rail }: Omit<CatalogRailProps, 'children'> & {
  movies: MovieWithPoster[];
  ranked?: boolean;
  showRecentBadge?: boolean;
}) {
  return (
    <CatalogRail {...rail} ranked={ranked}>
      {movies.map((movie, index) => (
        ranked ? (
          <div key={movie.id} className="cinema-ranked-card">
            <span
              className={cn('cinema-rank-giant', index + 1 >= 10 && 'cinema-rank-giant-double')}
              aria-label={`Rank ${index + 1}`}
            >
              {index + 1}
            </span>
            <div className="cinema-ranked-poster">
              <MovieCard
                id={movie.id}
                title={movie.title}
                posterUrl={movie.posterUrl}
                overview={movie.overview}
                poster_path={movie.poster_path}
                release_date={movie.release_date}
                badge={showRecentBadge ? 'recently-added' : undefined}
              />
            </div>
          </div>
        ) : (
          <div key={movie.id} className="relative">
            <MovieCard
              id={movie.id}
              title={movie.title}
              posterUrl={movie.posterUrl}
              overview={movie.overview}
              poster_path={movie.poster_path}
              release_date={movie.release_date}
              isTop10={index === 0 && !ranked && showRecentBadge}
            />
          </div>
        )
      ))}
    </CatalogRail>
  );
}
