'use client';

import { useState } from 'react';

const movieGenres = [
  { id: 28, name: "Action" }, { id: 12, name: "Adventure" }, { id: 16, name: "Animation" }, 
  { id: 35, name: "Comedy" }, { id: 80, name: "Crime" }, { id: 99, name: "Documentary" }, 
  { id: 18, name: "Drama" }, { id: 10751, name: "Family" }, { id: 14, name: "Fantasy" }, 
  { id: 36, name: "History" }, { id: 27, name: "Horror" }, { id: 10402, name: "Music" }, 
  { id: 9648, name: "Mystery" }, { id: 10749, name: "Romance" }, { id: 878, name: "Science Fiction" }, 
  { id: 10770, name: "TV Movie" }, { id: 53, name: "Thriller" }, { id: 10752, name: "War" }, 
  { id: 37, name: "Western" }
];

const tvGenres = [
  { id: 10759, name: "Action & Adventure" }, { id: 16, name: "Animation" }, { id: 35, name: "Comedy" },
  { id: 80, name: "Crime" }, { id: 99, name: "Documentary" }, { id: 18, name: "Drama" },
  { id: 10751, name: "Family" }, { id: 10762, name: "Kids" }, { id: 9648, name: "Mystery" },
  { id: 10763, name: "News" }, { id: 10764, name: "Reality" }, { id: 10765, name: "Sci-Fi & Fantasy" },
  { id: 10766, name: "Soap" }, { id: 10767, name: "Talk" }, { id: 10768, name: "War & Politics" },
  { id: 37, name: "Western" }
];

const languages = [
  { code: 'en', name: 'English' },
  { code: 'hi', name: 'Hindi' },
  { code: 'kn', name: 'Kannada' },
  { code: 'ta', name: 'Tamil' },
  { code: 'te', name: 'Telugu' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ko', name: 'Korean' },
];

const ottProviders = [
  { id: '8', name: 'Netflix' },
  { id: '119', name: 'Amazon Prime' },
  { id: '337', name: 'Disney+' },
  { id: '122', name: 'Lionsgate Play' },
];

const sortOptions = [
  { value: 'popularity.desc', label: 'Most popular' },
  { value: 'vote_average.desc', label: 'Top rated' },
  { value: 'newest', label: 'Newest' },
  { value: 'revenue.desc', label: 'Box office' },
];

export interface FilterState {
  genre: string;
  releaseYear?: number;
  keywords: string;
  rating?: number;
  language: string;
  provider: string;
  sortBy: string;
}

export const EMPTY_FILTERS: FilterState = {
  genre: '',
  keywords: '',
  language: '',
  provider: '',
  sortBy: 'popularity.desc',
};

export default function DiscoverFilters({ onSearch, isLoading, searchType }: {
  onSearch: (filters: FilterState) => void;
  isLoading: boolean;
  searchType: 'movie' | 'tv';
}) {
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const genres = searchType === 'movie' ? movieGenres : tvGenres;
  const sorts = sortOptions.filter(option => searchType === 'movie' || option.value !== 'revenue.desc');

  return (
    <form onSubmit={event => { event.preventDefault(); onSearch(filters); }}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="catalog-field">Genre
          <select className="catalog-input" value={filters.genre} onChange={event => setFilters({ ...filters, genre: event.target.value })}>
            <option value="">All genres</option>
            {genres.map(genre => <option key={genre.id} value={genre.id}>{genre.name}</option>)}
          </select>
        </label>
        <label className="catalog-field">Language
          <select className="catalog-input" value={filters.language} onChange={event => setFilters({ ...filters, language: event.target.value })}>
            <option value="">All languages</option>
            {languages.map(language => <option key={language.code} value={language.code}>{language.name}</option>)}
          </select>
        </label>
        <label className="catalog-field">Streaming service
          <select className="catalog-input" value={filters.provider} onChange={event => setFilters({ ...filters, provider: event.target.value })}>
            <option value="">All services</option>
            {ottProviders.map(provider => <option key={provider.id} value={provider.id}>{provider.name}</option>)}
          </select>
        </label>
        <label className="catalog-field">Sort by
          <select className="catalog-input" value={filters.sortBy} onChange={event => setFilters({ ...filters, sortBy: event.target.value })}>
            {sorts.map(sort => <option key={sort.value} value={sort.value}>{sort.label}</option>)}
          </select>
        </label>
        <label className="catalog-field">{searchType === 'movie' ? 'Release year' : 'First air year'}
          <input className="catalog-input" type="number" min={1950} max={new Date().getFullYear() + 2} placeholder="Any year"
            value={filters.releaseYear ?? ''} onChange={event => setFilters({ ...filters, releaseYear: event.target.value ? event.target.valueAsNumber : undefined })} />
        </label>
        <label className="catalog-field">Minimum rating
          <input className="catalog-input" type="number" min={0} max={10} step={0.5} placeholder="Any rating"
            value={filters.rating ?? ''} onChange={event => setFilters({ ...filters, rating: event.target.value ? event.target.valueAsNumber : undefined })} />
        </label>
        <label className="catalog-field sm:col-span-2">Keywords
          <input className="catalog-input" placeholder="e.g. time travel" value={filters.keywords} maxLength={120}
            onChange={event => setFilters({ ...filters, keywords: event.target.value })} />
        </label>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="submit" className="cinema-button cinema-button-primary" disabled={isLoading}>Apply filters</button>
        <button type="button" className="cinema-button cinema-button-secondary" onClick={() => {
          setFilters(EMPTY_FILTERS);
          onSearch(EMPTY_FILTERS);
        }}>Clear filters</button>
      </div>
    </form>
  );
}
