'use client';

import { useSyncExternalStore } from 'react';
import type { HistoryItem } from '@/firebase/firestore/history';
import type { MovieProgress } from '@/lib/movie-progress';

type MediaType = 'movie' | 'tv';
type SavedTitle = {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
};
export type LocalReview = {
  id: string;
  mediaId: number;
  content: string;
  rating: number;
  displayName: string;
  createdAt: number;
};
type GuestHistoryItem = Omit<HistoryItem, 'lastPlayed'> & { lastPlayed: number };
type Library = {
  movie: SavedTitle[];
  tv: SavedTitle[];
  history: GuestHistoryItem[];
  movieRatings: Record<string, number>;
  tvRatings: Record<string, number>;
  movieReviews: LocalReview[];
  tvReviews: LocalReview[];
};

const KEY = 'cinevexia-browser-library-v1';
const EVENT = 'cinevexia-browser-library-change';
const empty: Library = {
  movie: [],
  tv: [],
  history: [],
  movieRatings: {},
  tvRatings: {},
  movieReviews: [],
  tvReviews: [],
};
let rawSnapshot: string | null = null;
let snapshot = empty;
let storageUnavailable = false;

export function readBrowserLibrary(): Library {
  if (typeof window === 'undefined' || storageUnavailable) return snapshot;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw !== rawSnapshot) {
      const data = raw ? JSON.parse(raw) as Partial<Library> : {};
      snapshot = {
        movie: Array.isArray(data.movie) ? data.movie : [],
        tv: Array.isArray(data.tv) ? data.tv : [],
        history: Array.isArray(data.history) ? data.history : [],
        movieRatings: data.movieRatings && typeof data.movieRatings === 'object' ? data.movieRatings : {},
        tvRatings: data.tvRatings && typeof data.tvRatings === 'object' ? data.tvRatings : {},
        movieReviews: Array.isArray(data.movieReviews) ? data.movieReviews : [],
        tvReviews: Array.isArray(data.tvReviews) ? data.tvReviews : [],
      };
      rawSnapshot = raw;
    }
  } catch {
    storageUnavailable = true;
  }
  return snapshot;
}

function update(next: Library) {
  snapshot = next;
  const raw = JSON.stringify(next);
  try {
    window.localStorage.setItem(KEY, raw);
    rawSnapshot = raw;
    storageUnavailable = false;
  } catch {
    // This session still works if the browser has disabled persistent storage.
    storageUnavailable = true;
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(notify: () => void) {
  const storage = (event: StorageEvent) => { if (event.key === KEY || event.key === null) notify(); };
  window.addEventListener(EVENT, notify);
  window.addEventListener('storage', storage);
  return () => {
    window.removeEventListener(EVENT, notify);
    window.removeEventListener('storage', storage);
  };
}

export function useBrowserLibrary() {
  return useSyncExternalStore(subscribe, readBrowserLibrary, () => empty);
}

export function toggleBrowserSave(type: MediaType, title: SavedTitle) {
  const library = readBrowserLibrary();
  const saved = library[type].some(item => item.id === title.id);
  update({ ...library, [type]: saved ? library[type].filter(item => item.id !== title.id) : [title, ...library[type]].slice(0, 250) });
  return !saved;
}

export function recordBrowserHistory(media: Omit<GuestHistoryItem, 'lastPlayed' | 'movieProgress'>) {
  const library = readBrowserLibrary();
  const matches = (item: GuestHistoryItem) => item.type === media.type && String(item.id) === String(media.id);
  const previous = library.history.find(matches);
  update({
    ...library,
    history: [{ ...previous, ...media, lastPlayed: Date.now() }, ...library.history.filter(item => !matches(item))].slice(0, 40),
  });
}

export function saveBrowserProgress(id: string | number, movieProgress: MovieProgress) {
  const library = readBrowserLibrary();
  update({ ...library, history: library.history.map(item =>
    item.type === 'movie' && String(item.id) === String(id) ? { ...item, movieProgress } : item) });
}

export function removeBrowserHistory(type: MediaType, id: string | number) {
  const library = readBrowserLibrary();
  update({ ...library, history: library.history.filter(item => item.type !== type || String(item.id) !== String(id)) });
}

export function setBrowserRating(type: MediaType, id: number, rating: number) {
  const library = readBrowserLibrary();
  const field = type === 'movie' ? 'movieRatings' : 'tvRatings';
  const clamped = Math.max(1, Math.min(10, Math.round(rating)));
  update({ ...library, [field]: { ...library[field], [String(id)]: clamped } });
}

export function addBrowserReview(type: MediaType, mediaId: number, content: string, rating: number) {
  const library = readBrowserLibrary();
  const field = type === 'movie' ? 'movieReviews' : 'tvReviews';
  const trimmed = content.trim().slice(0, 1200);
  const review: LocalReview = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    mediaId,
    content: trimmed,
    rating: Math.max(1, Math.min(10, Math.round(rating))),
    displayName: 'Guest',
    createdAt: Date.now(),
  };
  update({ ...library, [field]: [review, ...library[field]].slice(0, 100) });
  return review;
}

export function exportBrowserLibrary(): string {
  return JSON.stringify(readBrowserLibrary(), null, 2);
}

export function importBrowserLibrary(rawJson: string): boolean {
  try {
    const data = JSON.parse(rawJson) as Partial<Library>;
    if (!data || typeof data !== 'object') return false;
    update({
      movie: Array.isArray(data.movie) ? data.movie.slice(0, 250) : [],
      tv: Array.isArray(data.tv) ? data.tv.slice(0, 250) : [],
      history: Array.isArray(data.history) ? data.history.slice(0, 40) : [],
      movieRatings: data.movieRatings && typeof data.movieRatings === 'object' ? data.movieRatings : {},
      tvRatings: data.tvRatings && typeof data.tvRatings === 'object' ? data.tvRatings : {},
      movieReviews: Array.isArray(data.movieReviews) ? data.movieReviews.slice(0, 100) : [],
      tvReviews: Array.isArray(data.tvReviews) ? data.tvReviews.slice(0, 100) : [],
    });
    return true;
  } catch {
    return false;
  }
}
