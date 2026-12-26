'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronDown, ChevronRight, Search } from 'lucide-react';
import { getWatchProviders, getLogoUrl } from '@/lib/tmdb.client';
import type { WatchProvider } from '@/lib/tmdb';
import { cn } from '@/lib/utils';

const FEATURED_MATCHERS: Array<(name: string) => boolean> = [
  (n) => n === 'netflix',
  (n) => n.includes('prime video'),
  (n) => n.includes('jiohotstar') || n.includes('hotstar') || n.includes('disney plus'),
  (n) => n.includes('apple tv'),
  (n) => n.includes('lionsgate'),
  (n) => n.includes('mx player'),
  (n) => n.includes('crunchyroll'),
  (n) => n.includes('jiocinema'),
  (n) => n.includes('sony liv'),
  (n) => n.includes('zee5'),
];

function ServiceCard({ service, featured = false }: { service: WatchProvider; featured?: boolean }) {
  const [imageFailed, setImageFailed] = useState(false);
  const logo = getLogoUrl(service.logo_path);

  return (
    <Link href={`/ott/${service.provider_id}?name=${encodeURIComponent(service.provider_name)}`} prefetch={false}
      className={cn('catalog-service-card', featured && 'catalog-service-card-featured')}>
      <span className="catalog-service-logo" aria-hidden="true">
        {logo && !imageFailed
          ? <Image src={logo} alt="" width={featured ? 52 : 36} height={featured ? 52 : 36} className="size-full object-cover" unoptimized onError={() => setImageFailed(true)} />
          : service.provider_name.charAt(0)}
      </span>
      <span className="catalog-service-name">{service.provider_name}</span>
      <ChevronRight size={14} aria-hidden="true" />
    </Link>
  );
}

export default function ServicesPage() {
  const [services, setServices] = useState<WatchProvider[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [showMore, setShowMore] = useState(false);

  useEffect(() => {
    let active = true;
    getWatchProviders()
      .then(results => {
        if (active) setServices([...results].sort((a, b) => a.provider_name.localeCompare(b.provider_name)));
      })
      .catch(error => console.error('Services could not be loaded:', error))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  const search = query.trim().toLowerCase();
  const featured: WatchProvider[] = [];
  for (const matches of FEATURED_MATCHERS) {
    const found = services.find(
      service => !featured.some(item => item.provider_id === service.provider_id) && matches(service.provider_name.toLowerCase()),
    );
    if (found) featured.push(found);
  }
  const filtered = services.filter(service => search
    ? service.provider_name.toLowerCase().includes(search)
    : !featured.some(item => item.provider_id === service.provider_id));

  return (
    <div className="cinema-container catalog-page">
      <header className="catalog-header">
        <div>
          <h1 className="cinema-page-title">OTT&apos;s</h1>
          <p>Browse and search movies and TV shows by OTT platform in India.</p>
        </div>
        <label className="catalog-search">
          <Search size={17} aria-hidden="true" />
          <input type="search" aria-label="Find an OTT platform" placeholder="Find an OTT" value={query} onChange={event => setQuery(event.target.value)} />
        </label>
      </header>

      {loading ? (
        <div className="catalog-service-grid" role="status" aria-label="Loading streaming services">
          {Array.from({ length: 8 }, (_, index) => <div key={index} className="h-[54px] rounded-xl bg-white/5 motion-safe:animate-pulse" />)}
        </div>
      ) : !services.length ? (
        <div className="catalog-empty">
          <h2>Services are unavailable right now</h2>
          <button type="button" className="cinema-button cinema-button-secondary" onClick={() => { setLoading(true); setAttempt(value => value + 1); }}>Try again</button>
        </div>
      ) : (
        <div className="space-y-8">
          {!search && featured.length > 0 && (
            <section aria-labelledby="featured-services">
              <h2 id="featured-services" className="catalog-section-title mb-3">Featured OTT&apos;s</h2>
              <div className="catalog-service-grid catalog-services-featured">
                {featured.map(service => <ServiceCard key={service.provider_id} service={service} featured />)}
              </div>
            </section>
          )}
          <section aria-labelledby="services-list" className="space-y-4">
            {search ? (
              <>
                <h2 id="services-list" className="catalog-section-title">Matching OTT&apos;s</h2>
                {filtered.length > 0 ? (
                  <div className="catalog-service-grid">
                    {filtered.map(service => <ServiceCard key={service.provider_id} service={service} />)}
                  </div>
                ) : <p className="catalog-empty" role="status">No services match your search.</p>}
              </>
            ) : filtered.length > 0 && (
              <>
                <div className="flex flex-col items-center">
                  <button
                    type="button"
                    onClick={() => setShowMore(v => !v)}
                    aria-expanded={showMore}
                    className="group inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#141414] px-6 py-3 text-sm font-bold text-white transition hover:border-[#e50914] hover:bg-[#e50914]/15"
                  >
                    <span id="services-list">{showMore ? "Hide More OTT's" : `More OTT's (${filtered.length})`}</span>
                    <ChevronDown
                      size={17}
                      aria-hidden="true"
                      className={cn('text-[#e50914] transition-transform duration-200', showMore && 'rotate-180')}
                    />
                  </button>
                </div>
                {showMore && (
                  <div className="catalog-service-grid pt-2">
                    {filtered.map(service => <ServiceCard key={service.provider_id} service={service} />)}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
