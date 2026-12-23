'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Bell, CalendarDays } from 'lucide-react';
import { getWatchlistRelease, type WatchlistTitle } from '@/lib/tmdb.client';
import { buildWatchlistCalendar, type WatchlistRelease } from '@/lib/watchlist-calendar';

function downloadReminders(releases: WatchlistRelease[]) {
  const url = URL.createObjectURL(new Blob([buildWatchlistCalendar(releases)], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'cinevexia-watchlist.ics';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

const monthFormat = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', timeZone: 'UTC' });

export function WatchlistCalendar({ movies, shows, waiting, unavailable }: {
  movies: { id: number; title: string }[];
  shows: { id: number; title: string }[];
  waiting: boolean;
  unavailable: boolean;
}) {
  const titles = useMemo<WatchlistTitle[]>(() => [
    ...movies.map(movie => ({ id: movie.id, title: movie.title, type: 'movie' as const })),
    ...shows.map(show => ({ id: show.id, title: show.title, type: 'tv' as const })),
  ], [movies, shows]);
  const [releases, setReleases] = useState<WatchlistRelease[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(0);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (waiting || unavailable) return;
    if (!titles.length) { setLoading(false); setReleases([]); setFailed(0); return; }
    const controller = new AbortController();
    const results: WatchlistRelease[] = [];
    let errors = 0;
    let cursor = 0;
    setLoading(true);

    async function checkDates() {
      while (cursor < titles.length && !controller.signal.aborted) {
        const title = titles[cursor++];
        try {
          const release = await getWatchlistRelease(title, controller.signal);
          if (release) results.push(release);
        } catch {
          if (!controller.signal.aborted) errors++;
        }
      }
    }

    void Promise.all(Array.from({ length: Math.min(4, titles.length) }, checkDates)).then(() => {
      if (controller.signal.aborted) return;
      setReleases(results.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title)));
      setFailed(errors);
      setLoading(false);
    });
    return () => controller.abort();
  }, [titles, waiting, unavailable, attempt]);

  if (unavailable) return <p role="alert" className="catalog-empty">The saved watchlist could not be loaded.</p>;
  if (waiting || loading) return <p role="status" className="catalog-empty">Checking release dates…</p>;

  const months = new Map<string, WatchlistRelease[]>();
  for (const release of releases) {
    const month = release.date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), release]);
  }

  return (
    <section className="space-y-5" aria-labelledby="calendar-title">
      <div className="catalog-bar">
        <div>
          <h2 id="calendar-title" className="catalog-section-title">Watchlist calendar</h2>
          <p className="mt-1 text-sm text-slate-300">Upcoming movies and episodes from your saved titles.</p>
        </div>
        {releases.length > 0 && <button type="button" className="cinema-button cinema-button-secondary" onClick={() => downloadReminders(releases)}>
          <CalendarDays size={17} aria-hidden="true" /> Export calendar with reminders
        </button>}
      </div>
      {failed > 0 && <div className="flex flex-wrap items-center gap-2 text-sm text-slate-300" role="status">
        Some release dates couldn’t be checked.
        <button type="button" className="cinema-filter" onClick={() => setAttempt(value => value + 1)}>Try again</button>
      </div>}
      {!releases.length && <div className="catalog-empty"><CalendarDays size={22} aria-hidden="true" />
        <h3>{titles.length ? 'No upcoming dates are listed' : 'Your watchlist is empty'}</h3>
        <p>{titles.length ? 'Scheduled releases will appear here when dates are available.' : 'Save a movie or TV show to track its next release.'}</p>
        <Link href="/discover" className="cinema-button cinema-button-secondary">Browse titles</Link>
      </div>}
      {releases.length > 0 && (
        <>
          <p className="text-sm text-slate-300">Import the downloaded file into your calendar for a reminder the day before release.</p>
          {[...months].map(([month, events]) => (
            <div key={month} className="catalog-panel">
              <h3 className="mb-2 font-headline text-lg font-semibold">{monthFormat.format(new Date(month + '-01T00:00:00Z'))}</h3>
              <ul className="divide-y divide-white/10">
                {events.map(event => (
                  <li key={`${event.type}-${event.id}`} className="flex flex-wrap items-center gap-3 py-3">
                    <time dateTime={event.date} className="w-20 shrink-0 text-sm text-[#ff8893]">{dayFormat.format(new Date(event.date + 'T00:00:00Z'))}</time>
                    <div className="min-w-0 flex-1">
                      <Link href={`/${event.type}/${event.id}`} className="font-semibold hover:text-[#ff6672]">{event.title}</Link>
                      <p className="text-xs text-slate-300">{event.episode ?? (event.type === 'movie' ? 'Movie release' : 'Series premiere')}</p>
                    </div>
                    <button type="button" className="cinema-button cinema-button-secondary min-h-9 px-2.5 py-1" onClick={() => downloadReminders([event])}
                      aria-label={`Add reminder for ${event.title}`}><Bell size={15} aria-hidden="true" /> Add reminder</button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
