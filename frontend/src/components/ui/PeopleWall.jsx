import { Link } from 'react-router-dom';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import { profileUrl } from '@/lib/utils/tmdbImage';

/* At most this many people share the full width; more scroll. */
const FILLS_ROW = 8;

/**
 * PeopleWall — edge-to-edge portraits with names set over them; scrolls
 * sideways when there are more than fit.
 *
 * `people`: [{ key, id, name, detail, profile_path }]
 */
const PeopleWall = ({ people, label }) => (
  <div className="people-wall-frame">
    <ul
      className="people-wall scrollbar-hide"
      data-fill={people.length <= FILLS_ROW || undefined}
      aria-label={label}
      tabIndex={0}
      style={{ listStyle: 'none' }}
    >
      {people.map((person) => (
        <li key={person.key ?? person.id}>
          <Link
            to={`/person/${person.id}`}
            className="group relative block overflow-hidden bg-elevated"
            style={{ aspectRatio: '3 / 4.3', outlineOffset: '-4px' }}
          >
            {person.profile_path ? (
              <img
                src={profileUrl(person.profile_path, 'w342')}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-slow ease-cinematic group-hover:scale-[1.03]"
                style={{ objectPosition: 'center top' }}
              />
            ) : (
              <span
                className="absolute inset-0 flex items-center justify-center text-white/20"
                aria-hidden
              >
                <PersonOutlineIcon sx={{ fontSize: '4rem' }} />
              </span>
            )}
            <span
              aria-hidden
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.2) 38%, transparent 60%)',
              }}
            />
            <span
              className="absolute inset-x-0 bottom-0 flex flex-col font-body text-white"
              style={{ padding: '0 0.7rem 0.75rem', gap: '0.05rem' }}
            >
              <span
                className="font-semibold transition-colors duration-fast group-hover:text-gold"
                style={{ fontSize: '0.85rem', lineHeight: 1.25 }}
              >
                {person.name}
              </span>
              {person.detail && (
                <span
                  className="line-clamp-2 text-white/80"
                  style={{ fontSize: '0.76rem', lineHeight: 1.3 }}
                >
                  {person.detail}
                </span>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  </div>
);

export default PeopleWall;
