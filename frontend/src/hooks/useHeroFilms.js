import { useEffect, useState } from "react";
import { chooseFilms, chooseFromMemory, chooseNow, leadFilm } from "@/lib/heroArt";

/* First visit only. Past this the hero shows with whatever has been judged,
   and the rest is remembered for next time. */
const PATIENCE_MS = 2500;

/**
 * The films whose art deserves the hero, each with the `still` to use.
 *
 * On a first visit `films` starts empty, becomes just the lead film as soon as
 * that's certain (`pending` stays true), then the full set. After that it's
 * remembered and comes back complete straight away.
 */
export function useHeroFilms(candidates, count) {
  const [state, setState] = useState(() => {
    const remembered = chooseFromMemory(candidates, count);
    return { films: remembered ?? [], pending: !remembered };
  });
  const { pending } = state;

  useEffect(() => {
    if (!pending || candidates.length === 0) return undefined;
    let live = true;

    const finish = () => {
      if (!live) return;
      live = false;
      setState((current) => {
        const chosen = chooseNow(candidates, count);
        const lead = current.films[0];
        // The lead is already on screen; whatever else changed, keep it first.
        const films = lead ? [lead, ...chosen.filter((film) => film.id !== lead.id)].slice(0, count) : chosen;
        return { films, pending: false };
      });
    };

    const showLead = () => {
      const lead = live && leadFilm(candidates);
      if (lead) setState((current) => (current.films.length ? current : { films: [lead], pending: true }));
    };

    const timer = setTimeout(finish, PATIENCE_MS);
    chooseFilms(candidates, count, showLead).then(finish, finish);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [candidates, count, pending]);

  return state;
}
