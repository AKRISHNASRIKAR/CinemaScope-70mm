// /lists/:id: one list, its films in order with the notes left on them.
// Row-level security decides who sees it: the owner always; anyone, when both
// the list and its owner's profile are public.

import { Link, useParams } from 'react-router-dom';

import Footer from '@/components/layout/Footer';
import SEO from '@/components/seo/SEO';
import BackButton from '@/components/ui/BackButton';
import { useSession } from '@/hooks/useSession';
import { useList } from '@/hooks/useShelves';
import { posterUrl } from '@/lib/utils/tmdbImage';

const heading = {
  fontSize: 'clamp(2.2rem, 5vw, 4rem)',
  lineHeight: 0.95,
  letterSpacing: '-0.04em',
};

const ListPage = () => {
  const { id } = useParams();
  const listId = /^\d+$/.test(id ?? '') ? Number(id) : null;
  const { list, isLoading, error } = useList(listId);
  const { user } = useSession();
  const isMine = Boolean(list && user?.id === list.user_id);
  const owner = list?.profiles;

  return (
    <div className="min-h-screen bg-base text-white">
      <SEO title={list?.name ?? 'List'} canonicalPath={`/lists/${id}`} noIndex={!list?.is_public} />
      <BackButton fallbackRoute={isMine ? '/profile?tab=lists' : '/'} />
      <div
        className="page-container"
        style={{
          paddingTop: 'calc(var(--navbar-height, 4rem) + clamp(3rem, 6vw, 5rem))',
          paddingBottom: 'clamp(3rem, 6vw, 5rem)',
        }}
      >
        {isLoading && (
          <div aria-hidden>
            <span
              className="skeleton block rounded-md"
              style={{ width: 'min(30rem, 80%)', height: '3rem' }}
            />
            <div className="list-films" style={{ marginTop: '2.5rem' }}>
              {Array.from({ length: 8 }, (_, index) => (
                <span
                  key={index}
                  className="skeleton block rounded-sm"
                  style={{ aspectRatio: '2 / 3' }}
                />
              ))}
            </div>
          </div>
        )}

        {!isLoading && !list && (
          <div style={{ maxWidth: '34rem' }}>
            <h1 className="font-wordmark font-black uppercase" style={heading}>
              List not found
            </h1>
            <p
              className="font-body text-white/70"
              style={{ fontSize: '1rem', lineHeight: 1.6, marginTop: '1rem' }}
            >
              {error
                ? "This list couldn't load. Try again in a moment."
                : 'It may be private, or it was taken down.'}
            </p>
            <Link
              to="/"
              className="inline-block rounded-full bg-white font-body font-semibold text-ink hover:bg-white/85 focus-ring"
              style={{ padding: '0.65rem 1.5rem', fontSize: '0.9rem', marginTop: '1.5rem' }}
            >
              Go home
            </Link>
          </div>
        )}

        {list && (
          <>
            <header style={{ maxWidth: '46rem' }}>
              <h1 className="font-wordmark font-black uppercase" style={heading}>
                {list.name}
              </h1>
              <p
                className="font-body text-white/60"
                style={{ fontSize: '0.88rem', marginTop: '0.9rem' }}
              >
                {isMine ? (
                  'Your list'
                ) : owner?.username ? (
                  <>
                    By{' '}
                    <Link
                      to={`/u/${owner.username}`}
                      className="text-white underline-offset-2 hover:underline"
                    >
                      {owner.display_name || `@${owner.username}`}
                    </Link>
                  </>
                ) : (
                  'A list'
                )}
                {` · ${list.films.length} ${list.films.length === 1 ? 'film' : 'films'}`}
                {isMine && ` · ${list.is_public ? 'Public' : 'Private'}`}
              </p>
              {list.description && (
                <p
                  className="font-body text-white/80"
                  style={{
                    fontSize: '1rem',
                    lineHeight: 1.6,
                    marginTop: '1rem',
                    whiteSpace: 'pre-line',
                  }}
                >
                  {list.description}
                </p>
              )}
            </header>

            <ol
              className="list-films"
              style={{ listStyle: 'none', marginTop: 'clamp(2rem, 4vw, 3rem)' }}
            >
              {list.films.map((film, index) => (
                <li key={film.tmdb_id}>
                  <Link to={`/film/${film.tmdb_id}`} className="group block focus-ring rounded-sm">
                    <span
                      className="relative block overflow-hidden rounded-sm bg-white/5"
                      style={{ aspectRatio: '2 / 3' }}
                    >
                      {film.poster_path && (
                        <img
                          src={posterUrl(film.poster_path, 'w342')}
                          alt=""
                          loading={index < 12 ? 'eager' : 'lazy'}
                          className="h-full w-full object-cover transition-transform duration-fast group-hover:scale-[1.03]"
                        />
                      )}
                      <span className="list-film-position font-wordmark font-black" aria-hidden>
                        {index + 1}
                      </span>
                    </span>
                    <span
                      className="block font-body font-semibold text-white group-hover:text-gold line-clamp-2"
                      style={{ fontSize: '0.88rem', marginTop: '0.55rem' }}
                    >
                      <span className="sr-only">{index + 1}. </span>
                      {film.title}
                    </span>
                  </Link>
                  {film.note && (
                    <p
                      className="font-body text-white/60 line-clamp-4"
                      style={{ fontSize: '0.78rem', lineHeight: 1.5, marginTop: '0.3rem' }}
                    >
                      {film.note}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default ListPage;
