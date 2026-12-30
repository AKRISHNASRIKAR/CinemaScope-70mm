// The profile's Lists tab (Figma "Profile D Lists/Liked"): your lists as cards
// with their first four posters fanned out, then the films you've liked.

import { useState } from 'react';
import { Link } from 'react-router-dom';

import { posterUrl } from '@/lib/utils/tmdbImage';

const LIKES_SHOWN = 20;

const Heading = ({ id, children, note }) => (
  <h2
    id={id}
    className="flex flex-wrap items-baseline font-wordmark font-black uppercase text-white"
    style={{
      fontSize: 'clamp(1.6rem, 3vw, 2.3rem)',
      letterSpacing: '-0.035em',
      gap: '0.4rem 1rem',
    }}
  >
    {children}
    {note && (
      <span
        className="font-body font-normal normal-case text-white/55"
        style={{ fontSize: '0.82rem', letterSpacing: 0 }}
      >
        {note}
      </span>
    )}
  </h2>
);

/* The first four posters, overlapping like a hand of cards. */
export const PosterFan = ({ films }) => (
  <span className="poster-fan" aria-hidden>
    {films.slice(0, 4).map((film, index) => (
      <span key={film.tmdb_id} className="poster-fan-card" style={{ zIndex: 4 - index }}>
        {film.poster_path && (
          <img
            src={posterUrl(film.poster_path, 'w185')}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
        )}
      </span>
    ))}
  </span>
);

const ListCard = ({ list }) => (
  <li>
    <Link to={`/lists/${list.id}`} className="group block rounded-card focus-ring">
      <span
        className="flex items-center justify-center rounded-card bg-white/[0.04] transition-colors duration-fast group-hover:bg-white/[0.08]"
        style={{ padding: '1.1rem 1rem' }}
      >
        <PosterFan films={list.films} />
      </span>
      <span
        className="flex items-start justify-between"
        style={{ gap: '1rem', marginTop: '0.8rem' }}
      >
        <span className="min-w-0">
          <span
            className="block font-body font-semibold text-white group-hover:text-gold"
            style={{ fontSize: '0.98rem' }}
          >
            {list.name}
          </span>
          <span
            className="block font-body text-white/55 line-clamp-2"
            style={{ fontSize: '0.8rem', lineHeight: 1.45, marginTop: '0.2rem' }}
          >
            {list.films.length} {list.films.length === 1 ? 'film' : 'films'}
            {list.description && ` · ${list.description}`}
          </span>
        </span>
        <span
          className="flex-shrink-0 font-body text-white/45"
          style={{ fontSize: '0.72rem', marginTop: '0.2rem' }}
        >
          {list.is_public ? 'Public' : 'Private'}
        </span>
      </span>
    </Link>
  </li>
);

const ListsTab = ({ lists, likes, isLoading }) => {
  const [allLikes, setAllLikes] = useState(false);

  if (isLoading) {
    return (
      <ul className="lists-grid" aria-hidden style={{ listStyle: 'none' }}>
        {Array.from({ length: 3 }, (_, index) => (
          <li key={index} className="skeleton rounded-card" style={{ height: '12rem' }} />
        ))}
      </ul>
    );
  }

  if (!lists.length && !likes.length) {
    return (
      <p
        className="font-body text-white/70"
        style={{ fontSize: '0.95rem', lineHeight: 1.6, maxWidth: '36rem' }}
      >
        Your lists and the films you&rsquo;ve liked show up here.{' '}
        <Link to="/import" className="text-white underline underline-offset-2">
          Import them from Letterboxd
        </Link>
        .
      </p>
    );
  }

  const shownLikes = allLikes ? likes : likes.slice(0, LIKES_SHOWN);
  return (
    <div className="flex flex-col" style={{ gap: 'clamp(2.5rem, 5vw, 4rem)' }}>
      {lists.length > 0 && (
        <section aria-labelledby="your-lists">
          <Heading
            id="your-lists"
            note={`${lists.length} ${lists.length === 1 ? 'list' : 'lists'}`}
          >
            Your lists
          </Heading>
          <ul className="lists-grid" style={{ listStyle: 'none', marginTop: '1.5rem' }}>
            {lists.map((list) => (
              <ListCard key={list.id} list={list} />
            ))}
          </ul>
        </section>
      )}

      {likes.length > 0 && (
        <section aria-labelledby="liked-films">
          <Heading
            id="liked-films"
            note={`${likes.length} ${likes.length === 1 ? 'film' : 'films'} you've liked`}
          >
            Liked
          </Heading>
          <ul className="liked-grid" style={{ listStyle: 'none', marginTop: '1.5rem' }}>
            {shownLikes.map((film) => (
              <li key={film.tmdb_id}>
                <Link
                  to={`/film/${film.tmdb_id}`}
                  className="block overflow-hidden rounded-sm bg-white/5 focus-ring"
                  style={{ aspectRatio: '2 / 3' }}
                  title={film.title}
                >
                  {film.poster_path ? (
                    <img
                      src={posterUrl(film.poster_path, 'w185')}
                      alt={film.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span
                      className="flex h-full items-center justify-center font-body text-white/70"
                      style={{ padding: '0.5rem', fontSize: '0.75rem', textAlign: 'center' }}
                    >
                      {film.title}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
          {likes.length > LIKES_SHOWN && (
            <button
              type="button"
              onClick={() => setAllLikes((value) => !value)}
              className="rounded-full border border-white/15 font-body font-semibold text-white hover:bg-white/10 cursor-pointer focus-ring"
              style={{ padding: '0.6rem 1.25rem', fontSize: '0.85rem', marginTop: '1.25rem' }}
            >
              {allLikes ? 'Show fewer' : `Show all ${likes.length}`}
            </button>
          )}
        </section>
      )}
    </div>
  );
};

export default ListsTab;
