// The profile's Diary tab (Figma "Profile C Diary"): every dated viewing, by
// month, with a year filter, and beside it how many films each year holds.

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { starCount, stars } from '@/lib/utils/stars';
import { posterUrl } from '@/lib/utils/tmdbImage';

const MONTHS_SHOWN = 3;
const YEARS_CHARTED = 4;
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/* "2024-03-02" read as a calendar day, not a UTC instant. */
const parts = (day) => {
  const [year, month, date] = day.split('-').map(Number);
  return { year, month: month - 1, date };
};

const RewatchIcon = () => (
  <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
    <path fill="currentColor" d="M12 5a7 7 0 1 1-6.93 8h2.02A5 5 0 1 0 12 7v3L7.5 6 12 2v3Z" />
  </svg>
);

const Badge = ({ children, to }) => {
  const className = 'inline-flex items-center rounded-full bg-white/[0.08] font-body text-white/80';
  const style = { gap: '0.3rem', padding: '0.25rem 0.6rem', fontSize: '0.72rem' };
  return to ? (
    <Link
      to={to}
      className={`${className} hover:bg-white/15 hover:text-white focus-ring`}
      style={style}
    >
      {children}
    </Link>
  ) : (
    <span className={className} style={style}>
      {children}
    </span>
  );
};

const Chip = ({ active, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`rounded-full border font-body font-semibold transition-colors duration-fast cursor-pointer focus-ring ${
      active
        ? 'border-white bg-white text-ink'
        : 'border-white/15 text-white/80 hover:bg-white/10 hover:text-white'
    }`}
    style={{ padding: '0.4rem 0.95rem', fontSize: '0.82rem' }}
  >
    {children}
  </button>
);

const Entry = ({ entry, showDay, reviewed }) => {
  const { date } = parts(entry.watched_on);
  return (
    <li className="diary-entry border-b border-white/[0.08]">
      <span
        className="font-wordmark font-black text-white"
        style={{ fontSize: '1.35rem', letterSpacing: '-0.02em' }}
        aria-hidden={!showDay}
      >
        {showDay ? String(date).padStart(2, '0') : ''}
      </span>
      <Link
        to={`/film/${entry.tmdb_id}`}
        className="group flex min-w-0 items-center focus-ring rounded-sm"
        style={{ gap: '0.9rem' }}
      >
        <span
          className="block flex-shrink-0 overflow-hidden rounded-sm bg-white/5"
          style={{ width: '2.6rem', aspectRatio: '2 / 3' }}
        >
          {entry.poster_path && (
            <img
              src={posterUrl(entry.poster_path, 'w92')}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
          )}
        </span>
        <span className="min-w-0">
          <span
            className="block truncate font-body font-semibold text-white group-hover:text-gold"
            style={{ fontSize: '0.95rem' }}
          >
            {entry.title}
          </span>
          {entry.tags?.length > 0 && (
            <span
              className="block truncate font-body text-white/50"
              style={{ fontSize: '0.78rem', marginTop: '0.15rem' }}
            >
              {entry.tags.join(', ')}
            </span>
          )}
        </span>
      </Link>
      <span
        className="font-body text-gold"
        style={{ fontSize: '0.95rem', letterSpacing: '0.05em' }}
      >
        {entry.rating ? (
          <span aria-label={`${starCount(entry.rating)} stars`}>{stars(entry.rating)}</span>
        ) : (
          <span className="sr-only">Not rated</span>
        )}
      </span>
      <span className="diary-entry-badges flex flex-wrap" style={{ gap: '0.35rem' }}>
        {entry.rewatch && (
          <Badge>
            <RewatchIcon /> Rewatch
          </Badge>
        )}
        {reviewed && <Badge to={`/film/${entry.tmdb_id}#film-reviews`}>Review</Badge>}
      </span>
    </li>
  );
};

const YearsChart = ({ diary, total }) => {
  const bars = useMemo(() => {
    const byYear = new Map();
    for (const entry of diary) {
      const { year } = parts(entry.watched_on);
      byYear.set(year, (byYear.get(year) ?? 0) + 1);
    }
    const years = [...byYear.keys()].sort((a, b) => a - b);
    const recent = years.slice(-YEARS_CHARTED);
    const before = years.slice(0, -YEARS_CHARTED).reduce((sum, year) => sum + byYear.get(year), 0);
    return [
      ...(before ? [{ label: 'Before', count: before }] : []),
      ...recent.map((year) => ({ label: String(year), count: byYear.get(year) })),
    ];
  }, [diary]);
  const most = Math.max(...bars.map((bar) => bar.count));

  return (
    <section
      className="rounded-card bg-section-light text-ink"
      style={{ padding: '1.4rem 1.4rem 1.25rem' }}
      aria-labelledby="your-years"
    >
      <h3
        id="your-years"
        className="font-wordmark font-black uppercase"
        style={{ fontSize: '1.35rem', letterSpacing: '-0.03em' }}
      >
        Your years
      </h3>
      <p className="font-body text-ink-muted" style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
        Diary entries a year
      </p>
      <figure style={{ marginTop: '1.25rem' }}>
        <div className="flex items-end" style={{ gap: '0.6rem', height: '10rem' }} aria-hidden>
          {bars.map((bar, index) => (
            <span
              key={bar.label}
              className="flex h-full flex-1 flex-col items-center justify-end"
              style={{ gap: '0.35rem' }}
            >
              <span className="font-mono text-ink-muted" style={{ fontSize: '0.7rem' }}>
                {bar.count}
              </span>
              <span
                className="block w-full rounded-sm"
                style={{
                  height: `${Math.max(4, (bar.count / most) * 100)}%`,
                  background:
                    index === bars.length - 1
                      ? 'var(--color-ink)'
                      : 'color-mix(in srgb, var(--color-ink) 22%, transparent)',
                }}
              />
            </span>
          ))}
        </div>
        <div className="flex" style={{ gap: '0.6rem', marginTop: '0.4rem' }} aria-hidden>
          {bars.map((bar) => (
            <span
              key={bar.label}
              className="flex-1 text-center font-body text-ink-muted"
              style={{ fontSize: '0.72rem' }}
            >
              {bar.label}
            </span>
          ))}
        </div>
        <figcaption
          className="font-body text-ink-muted"
          style={{ fontSize: '0.8rem', lineHeight: 1.5, marginTop: '1rem' }}
        >
          {total != null && total > 0 ? `${total.toLocaleString()} films watched in all; ` : ''}
          {diary.length.toLocaleString()} diary {diary.length === 1 ? 'entry' : 'entries'} with a
          date.
          <span className="sr-only">
            {' '}
            {bars.map((bar) => `${bar.label}: ${bar.count}`).join(', ')}
          </span>
        </figcaption>
      </figure>
    </section>
  );
};

const Habits = ({ diary }) => {
  const rewatches = diary.filter((entry) => entry.rewatch).length;
  const rated = diary.filter((entry) => entry.rating);
  const tally = new Map();
  for (const entry of rated) tally.set(entry.rating, (tally.get(entry.rating) ?? 0) + 1);
  const [mostGiven, times] =
    [...tally.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0] ?? [];
  return (
    <section
      className="rounded-card border border-white/10 bg-white/[0.03]"
      style={{ padding: '1.3rem 1.4rem', marginTop: '1rem' }}
    >
      <p
        className="font-wordmark font-bold text-white"
        style={{ fontSize: '1.9rem', letterSpacing: '-0.03em', lineHeight: 1 }}
      >
        {rewatches}
      </p>
      <p className="font-body text-white/65" style={{ fontSize: '0.82rem', marginTop: '0.3rem' }}>
        {rewatches === 1 ? 'rewatch' : 'rewatches'} logged
      </p>
      {mostGiven && (
        <>
          <p
            className="font-wordmark font-bold text-gold"
            style={{
              fontSize: '1.9rem',
              letterSpacing: '-0.03em',
              lineHeight: 1,
              marginTop: '1.2rem',
            }}
          >
            {starCount(mostGiven)} ★
          </p>
          <p
            className="font-body text-white/65"
            style={{ fontSize: '0.82rem', marginTop: '0.3rem' }}
          >
            the rating you give most ({times} {times === 1 ? 'film' : 'films'})
          </p>
        </>
      )}
    </section>
  );
};

const DiaryTab = ({ diary, isLoading, reviewedIds, total }) => {
  const years = useMemo(
    () => [...new Set(diary.map((entry) => parts(entry.watched_on).year))].sort((a, b) => b - a),
    [diary],
  );
  const chipYears = years.slice(0, YEARS_CHARTED);
  const oldestChip = chipYears.at(-1);
  const [year, setYear] = useState('all');
  const [shown, setShown] = useState(MONTHS_SHOWN);

  const months = useMemo(() => {
    const groups = [];
    for (const entry of diary) {
      const { year: y, month } = parts(entry.watched_on);
      if (year === 'before' ? y >= oldestChip : year !== 'all' && y !== year) continue;
      const last = groups.at(-1);
      if (last?.year === y && last.month === month) last.entries.push(entry);
      else groups.push({ year: y, month, entries: [entry] });
    }
    return groups;
  }, [diary, year, oldestChip]);

  const pick = (next) => {
    setYear(next);
    setShown(MONTHS_SHOWN);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col" style={{ gap: '0.75rem' }} aria-hidden>
        {Array.from({ length: 6 }, (_, index) => (
          <span key={index} className="skeleton block rounded-md" style={{ height: '3.75rem' }} />
        ))}
      </div>
    );
  }

  if (!diary.length) {
    return (
      <p
        className="font-body text-white/70"
        style={{ fontSize: '0.95rem', lineHeight: 1.6, maxWidth: '36rem' }}
      >
        Your diary is every film with the day you watched it, rewatches included.{' '}
        <Link to="/import" className="text-white underline underline-offset-2">
          Import your Letterboxd diary
        </Link>{' '}
        to fill it.
      </p>
    );
  }

  const next = months[shown];
  return (
    <div className="diary-layout">
      <div className="min-w-0">
        <div
          className="flex flex-wrap"
          style={{ gap: '0.5rem' }}
          role="group"
          aria-label="Show a year"
        >
          <Chip active={year === 'all'} onClick={() => pick('all')}>
            All years
          </Chip>
          {chipYears.map((y) => (
            <Chip key={y} active={year === y} onClick={() => pick(y)}>
              {y}
            </Chip>
          ))}
          {years.length > YEARS_CHARTED && (
            <Chip active={year === 'before'} onClick={() => pick('before')}>
              Before {oldestChip}
            </Chip>
          )}
        </div>

        {months.slice(0, shown).map(({ year: y, month, entries }) => (
          <section
            key={`${y}-${month}`}
            aria-labelledby={`diary-${y}-${month}`}
            style={{ marginTop: '2rem' }}
          >
            <h3
              id={`diary-${y}-${month}`}
              className="flex items-baseline font-wordmark font-black uppercase text-white"
              style={{
                fontSize: 'clamp(1.35rem, 2.4vw, 1.75rem)',
                letterSpacing: '-0.03em',
                gap: '0.9rem',
              }}
            >
              {MONTH_NAMES[month]} {y}
              <span
                className="font-body font-normal normal-case text-white/50"
                style={{ fontSize: '0.8rem', letterSpacing: 0 }}
              >
                {entries.length} {entries.length === 1 ? 'film' : 'films'}
              </span>
            </h3>
            <ol style={{ listStyle: 'none', marginTop: '0.6rem' }}>
              {entries.map((entry, index) => (
                <Entry
                  key={entry.id}
                  entry={entry}
                  showDay={index === 0 || entries[index - 1].watched_on !== entry.watched_on}
                  reviewed={reviewedIds.has(entry.tmdb_id)}
                />
              ))}
            </ol>
          </section>
        ))}

        {next && (
          <button
            type="button"
            onClick={() => setShown((count) => count + MONTHS_SHOWN)}
            className="rounded-full border border-white/15 font-body font-semibold text-white hover:bg-white/10 cursor-pointer focus-ring"
            style={{ padding: '0.6rem 1.25rem', fontSize: '0.85rem', marginTop: '1.5rem' }}
          >
            Show {MONTH_NAMES[next.month]} {next.year}
            {months.length - shown > 1 && ' and earlier'}
          </button>
        )}
      </div>

      <aside className="diary-aside">
        <YearsChart diary={diary} total={total} />
        <Habits diary={diary} />
      </aside>
    </div>
  );
};

export default DiaryTab;
