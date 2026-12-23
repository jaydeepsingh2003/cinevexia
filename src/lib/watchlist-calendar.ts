export interface WatchlistRelease {
  id: number;
  title: string;
  type: 'movie' | 'tv';
  date: string;
  episode?: string;
}

export function isReleaseDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function localDate(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, '0')).join('-');
}

function escapeCalendar(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/([,;])/g, '\\$1');
}

function foldCalendarLine(line: string) {
  const encoder = new TextEncoder();
  let result = '';
  let bytes = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (bytes + size > 75) {
      result += '\r\n ';
      bytes = 1;
    }
    result += character;
    bytes += size;
  }
  return result;
}

export function buildWatchlistCalendar(releases: WatchlistRelease[], now = new Date()) {
  const timestamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const events = releases.flatMap(release => {
    if (!isReleaseDate(release.date)) return [];
    const date = release.date.replaceAll('-', '');
    const end = new Date(release.date + 'T00:00:00Z');
    end.setUTCDate(end.getUTCDate() + 1);
    const title = escapeCalendar(release.episode ? `${release.title} · ${release.episode}` : release.title);
    return [
      'BEGIN:VEVENT',
      `UID:cinevexia-${release.type}-${release.id}-${date}@watchlist`,
      `DTSTAMP:${timestamp}`,
      `DTSTART;VALUE=DATE:${date}`,
      `DTEND;VALUE=DATE:${end.toISOString().slice(0, 10).replaceAll('-', '')}`,
      `SUMMARY:${title}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-P1D',
      `DESCRIPTION:${title} is scheduled for tomorrow.`,
      'END:VALARM',
      'END:VEVENT',
    ];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cinevexia//Watchlist Calendar//EN', 'CALSCALE:GREGORIAN',
    ...events, 'END:VCALENDAR'].map(foldCalendarLine).join('\r\n') + '\r\n';
}
