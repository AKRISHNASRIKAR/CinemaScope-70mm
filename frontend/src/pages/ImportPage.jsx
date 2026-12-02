import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { mutate } from "swr";

import Footer from "@/components/layout/Footer";
import SEO from "@/components/seo/SEO";
import { useSession } from "@/hooks/useSession";
import { fetcher } from "@/lib/api/fetcher";
import { detectExport, mergeExports, parseCsv } from "@/lib/import/exports";
import { supabase } from "@/lib/supabase";

const MATCH_CONCURRENCY = 6;
const WRITE_BATCH = 400;
const KIND_LABEL = { watched: "Watched films", ratings: "Ratings", diary: "Diary", reviews: "Reviews", watchlist: "Watchlist" };

const heading = { fontSize: "clamp(2.2rem, 5vw, 4rem)", lineHeight: 0.95, letterSpacing: "-0.04em" };

/* The TMDB film for one entry: by IMDb id when there is one, else by title
   and year, then by title alone within a year either side. */
async function findFilm(entry) {
  if (entry.imdbId) {
    const found = await fetcher(`/find/${entry.imdbId}?external_source=imdb_id`).catch(() => null);
    if (found?.movie_results?.[0]) return found.movie_results[0];
  }
  const query = encodeURIComponent(entry.title);
  if (entry.year) {
    const exact = await fetcher(`/search/movie?query=${query}&primary_release_year=${entry.year}&include_adult=false`).catch(() => null);
    if (exact?.results?.[0]) return exact.results[0];
  }
  const loose = await fetcher(`/search/movie?query=${query}&include_adult=false`).catch(() => null);
  const results = loose?.results ?? [];
  if (!entry.year) return results[0] ?? null;
  return results.find((film) => Math.abs(Number(film.release_date?.slice(0, 4)) - entry.year) <= 1) ?? null;
}

/* Runs task over items, a few at a time, reporting progress. */
async function eachLimited(items, limit, task, onProgress) {
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      await task(items[index], index);
      done += 1;
      onProgress(done);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

/* Rows are grouped by the columns they carry, so a column one row leaves out
   is never written as empty on another (a rating must not wipe a review). */
async function upsertInBatches(table, rows, options) {
  const groups = new Map();
  for (const row of rows) {
    const shape = Object.keys(row).sort().join();
    groups.set(shape, [...(groups.get(shape) ?? []), row]);
  }
  for (const group of groups.values()) {
    for (let start = 0; start < group.length; start += WRITE_BATCH) {
      const { error } = await supabase.from(table).upsert(group.slice(start, start + WRITE_BATCH), { ...options, defaultToNull: false });
      if (error) throw error;
    }
  }
}

const Step = ({ number, title, children }) => (
  <section className="border-t border-white/10" style={{ padding: "clamp(1.75rem, 3vw, 2.5rem) 0" }}>
    <h2 className="font-body font-semibold text-white" style={{ fontSize: "1.1rem" }}>
      <span className="text-gold">{number}.</span> {title}
    </h2>
    <div style={{ marginTop: "1rem" }}>{children}</div>
  </section>
);

const Option = ({ checked, onChange, label, count }) => (
  <label className={`flex items-center font-body ${count ? "cursor-pointer text-white" : "text-white/40"}`} style={{ gap: "0.6rem", fontSize: "0.92rem" }}>
    <input type="checkbox" checked={checked && count > 0} disabled={!count} onChange={(event) => onChange(event.target.checked)} className="accent-[var(--color-gold)]" style={{ width: "1.05rem", height: "1.05rem" }} />
    {label} <span className="text-white/50">({count})</span>
  </label>
);

const ImportPage = () => {
  const { user } = useSession();
  const [files, setFiles] = useState([]);
  const [problem, setProblem] = useState("");
  const [phase, setPhase] = useState("choose"); // choose → matching → review → saving → done
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [matches, setMatches] = useState([]);
  const [choices, setChoices] = useState({ watched: true, ratings: true, reviews: true, watchlist: true, keepMine: true });
  const [result, setResult] = useState(null);
  const input = useRef(null);

  const entries = useMemo(() => mergeExports(files), [files]);
  const matched = matches.filter((item) => item.film);
  const unmatched = matches.filter((item) => !item.film);
  const counts = {
    watched: matched.filter((item) => item.entry.watched).length,
    ratings: matched.filter((item) => item.entry.rating).length,
    reviews: matched.filter((item) => item.entry.review).length,
    watchlist: matched.filter((item) => item.entry.watchlist).length,
  };

  const readFiles = async (fileList) => {
    setProblem("");
    const read = [];
    const skipped = [];
    for (const file of fileList) {
      if (!file.name.toLowerCase().endsWith(".csv")) {
        skipped.push(file.name);
        continue;
      }
      const rows = parseCsv(await file.text());
      const kind = detectExport(rows, file.name);
      if (kind && rows.length) read.push({ name: file.name, rows, ...kind });
      else skipped.push(file.name);
    }
    setFiles((current) => [...current.filter((file) => !read.some((next) => next.name === file.name)), ...read]);
    if (skipped.length) {
      setProblem(
        `${skipped.join(", ")} ${skipped.length === 1 ? "isn't" : "aren't"} a Letterboxd or IMDb export. ` +
          "Letterboxd sends a .zip: unzip it and choose the .csv files inside."
      );
    }
  };

  const match = async () => {
    setPhase("matching");
    setProgress({ done: 0, total: entries.length });
    const found = new Array(entries.length);
    await eachLimited(
      entries,
      MATCH_CONCURRENCY,
      async (entry, index) => {
        found[index] = { entry, film: await findFilm(entry) };
      },
      (done) => setProgress({ done, total: entries.length })
    );
    // Two exports can name the same film differently: keep one row per film.
    const byFilm = new Map();
    for (const item of found) {
      if (!item.film) continue;
      const seen = byFilm.get(item.film.id);
      if (!seen) byFilm.set(item.film.id, item);
      else {
        const a = seen.entry;
        const b = item.entry;
        seen.entry = { ...a, watched: a.watched || b.watched, rating: a.rating ?? b.rating, review: a.review ?? b.review, watchlist: (a.watchlist || b.watchlist) && !(a.watched || b.watched), watchedAt: [a.watchedAt, b.watchedAt].filter(Boolean).sort().at(-1) ?? null };
      }
    }
    setMatches([...byFilm.values(), ...found.filter((item) => !item.film)]);
    setPhase("review");
  };

  const save = async () => {
    setPhase("saving");
    setProblem("");
    try {
      const userId = user.id;
      const base = (film) => ({ user_id: userId, tmdb_id: film.id, title: (film.title ?? "Untitled").slice(0, 500), poster_path: film.poster_path ?? null });
      const watched = choices.watched ? matched.filter((item) => item.entry.watched) : [];
      const rated = choices.ratings ? matched.filter((item) => item.entry.rating) : [];
      const reviewed = choices.reviews ? matched.filter((item) => item.entry.review) : [];
      const wanted = choices.watchlist ? matched.filter((item) => item.entry.watchlist) : [];

      // Watched: films already in your history keep their date.
      await upsertInBatches(
        "watch_history",
        watched.map(({ film, entry }) => ({ ...base(film), ...(entry.watchedAt ? { watched_at: `${entry.watchedAt}T12:00:00Z` } : {}) })),
        { onConflict: "user_id,tmdb_id", ignoreDuplicates: true }
      );

      // Ratings and reviews share one row per film. A rated film is watched too.
      const reviewRows = new Map();
      for (const { film, entry } of rated) reviewRows.set(film.id, { user_id: userId, tmdb_id: film.id, title: base(film).title, rating: entry.rating });
      for (const { film, entry } of reviewed) {
        const row = reviewRows.get(film.id) ?? (entry.rating ? { user_id: userId, tmdb_id: film.id, title: base(film).title, rating: entry.rating } : null);
        if (row) reviewRows.set(film.id, { ...row, body: entry.review });
      }
      await upsertInBatches("reviews", [...reviewRows.values()], { onConflict: "user_id,tmdb_id", ignoreDuplicates: choices.keepMine });
      if (!choices.watched) {
        await upsertInBatches("watch_history", rated.map(({ film }) => base(film)), { onConflict: "user_id,tmdb_id", ignoreDuplicates: true });
      }

      await upsertInBatches(
        "watchlist",
        wanted.map(({ film }) => base(film)),
        { onConflict: "user_id,tmdb_id", ignoreDuplicates: true }
      );

      // Everything that shows your films reloads.
      await mutate(() => true, undefined, { revalidate: true });
      setResult({ watched: watched.length, ratings: reviewRows.size, watchlist: wanted.length });
      setPhase("done");
    } catch (error) {
      setProblem(error.message || "The import stopped part way. Run it again: films already saved are skipped.");
      setPhase("review");
    }
  };

  const reset = () => {
    setFiles([]);
    setMatches([]);
    setResult(null);
    setPhase("choose");
  };

  return (
    <div className="min-h-screen bg-base text-white">
      <SEO title="Import from Letterboxd or IMDb" canonicalPath="/import" noIndex />
      <div className="page-container" style={{ paddingTop: "calc(var(--navbar-height, 4rem) + clamp(2rem, 4vw, 3.5rem))", paddingBottom: "clamp(3rem, 6vw, 5rem)", maxWidth: "52rem" }}>
        <h1 className="font-wordmark font-black uppercase" style={heading}>Bring your films</h1>
        <p className="font-body text-white/75" style={{ fontSize: "1rem", lineHeight: 1.6, marginTop: "1rem", maxWidth: "40rem" }}>
          Move what you&rsquo;ve watched, your ratings, reviews and watchlist from Letterboxd or IMDb. Nothing is saved until you check the
          matches and choose Import.
        </p>

        <Step number={1} title="Get your export">
          <div className="grid sm:grid-cols-2 font-body text-white/75" style={{ gap: "1.25rem", fontSize: "0.9rem", lineHeight: 1.6 }}>
            <div>
              <h3 className="font-semibold text-white">Letterboxd</h3>
              <p>
                Settings → Import &amp; Export → <strong className="text-white">Export your data</strong>. Unzip the file, then choose{" "}
                <code>watched.csv</code>, <code>ratings.csv</code>, <code>reviews.csv</code> and <code>watchlist.csv</code>.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-white">IMDb</h3>
              <p>
                Open <strong className="text-white">Your ratings</strong> or <strong className="text-white">Your watchlist</strong>, then ⋯ →
                Export. IMDb emails the CSV, or it appears under Exports.
              </p>
            </div>
          </div>
        </Step>

        <Step number={2} title="Choose the files">
          <div
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              if (phase === "choose") readFiles([...event.dataTransfer.files]);
            }}
            className="flex flex-col items-center justify-center rounded-card border border-dashed border-white/20 bg-white/[0.03] text-center"
            style={{ padding: "2rem 1.25rem", gap: "0.75rem" }}
          >
            <p className="font-body text-white/70" style={{ fontSize: "0.92rem" }}>Drop the .csv files here, or</p>
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={phase !== "choose"}
              className="rounded-full bg-white font-body font-semibold text-black hover:bg-white/85 cursor-pointer disabled:opacity-40 focus-ring"
              style={{ padding: "0.6rem 1.4rem", fontSize: "0.88rem" }}
            >
              Choose files
            </button>
            <input ref={input} type="file" accept=".csv,text/csv" multiple className="sr-only" onChange={(event) => readFiles([...event.target.files])} />
          </div>

          {files.length > 0 && (
            <ul className="flex flex-col font-body" style={{ gap: "0.4rem", marginTop: "1rem", fontSize: "0.88rem", listStyle: "none" }}>
              {files.map((file) => (
                <li key={file.name} className="flex items-center justify-between rounded-md bg-white/[0.05]" style={{ padding: "0.55rem 0.8rem" }}>
                  <span className="text-white">
                    {file.name} <span className="text-white/50">· {file.source === "imdb" ? "IMDb" : "Letterboxd"} {KIND_LABEL[file.kind]?.toLowerCase()}, {file.rows.length} rows</span>
                  </span>
                  {phase === "choose" && (
                    <button type="button" onClick={() => setFiles((current) => current.filter((item) => item !== file))} className="text-white/55 hover:text-white cursor-pointer" style={{ fontSize: "0.8rem" }}>
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {phase === "choose" && entries.length > 0 && (
            <button type="button" onClick={match} className="rounded-full bg-gold font-body font-semibold text-black hover:bg-gold-lt cursor-pointer focus-ring" style={{ padding: "0.65rem 1.5rem", fontSize: "0.9rem", marginTop: "1.25rem" }}>
              Find {entries.length} {entries.length === 1 ? "film" : "films"}
            </button>
          )}

          {phase === "matching" && (
            <div style={{ marginTop: "1.25rem" }} role="status" aria-live="polite">
              <p className="font-body text-white/80" style={{ fontSize: "0.9rem" }}>
                Finding your films… {progress.done} of {progress.total}
              </p>
              <div className="overflow-hidden rounded-full bg-white/10" style={{ height: "0.4rem", marginTop: "0.6rem" }}>
                <div className="h-full rounded-full bg-gold transition-[width]" style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }} />
              </div>
            </div>
          )}
        </Step>

        {(phase === "review" || phase === "saving") && (
          <Step number={3} title="Check and import">
            <p className="font-body text-white/75" style={{ fontSize: "0.92rem" }}>
              Found {matched.length} of {matches.length} films.
              {unmatched.length > 0 && " The rest are listed below and won't be imported."}
            </p>
            <div className="flex flex-col" style={{ gap: "0.7rem", marginTop: "1.1rem" }}>
              <Option label="Mark as watched" count={counts.watched} checked={choices.watched} onChange={(value) => setChoices((c) => ({ ...c, watched: value }))} />
              <Option label="Ratings" count={counts.ratings} checked={choices.ratings} onChange={(value) => setChoices((c) => ({ ...c, ratings: value }))} />
              <Option label="Reviews" count={counts.reviews} checked={choices.reviews} onChange={(value) => setChoices((c) => ({ ...c, reviews: value }))} />
              <Option label="Add to watchlist" count={counts.watchlist} checked={choices.watchlist} onChange={(value) => setChoices((c) => ({ ...c, watchlist: value }))} />
              <label className="flex items-center font-body text-white/80 cursor-pointer" style={{ gap: "0.6rem", fontSize: "0.88rem", marginTop: "0.3rem" }}>
                <input type="checkbox" checked={choices.keepMine} onChange={(event) => setChoices((c) => ({ ...c, keepMine: event.target.checked }))} className="accent-[var(--color-gold)]" style={{ width: "1.05rem", height: "1.05rem" }} />
                Keep ratings I&rsquo;ve already made on CinemaScope
              </label>
            </div>

            <div className="flex flex-wrap items-center" style={{ gap: "0.75rem", marginTop: "1.5rem" }}>
              <button type="button" onClick={save} disabled={phase === "saving" || !matched.length} className="rounded-full bg-gold font-body font-semibold text-black hover:bg-gold-lt cursor-pointer disabled:opacity-50 focus-ring" style={{ padding: "0.65rem 1.5rem", fontSize: "0.9rem" }}>
                {phase === "saving" ? "Importing…" : "Import"}
              </button>
              <button type="button" onClick={reset} disabled={phase === "saving"} className="rounded-full border border-white/15 font-body text-white hover:bg-white/10 cursor-pointer focus-ring" style={{ padding: "0.6rem 1.2rem", fontSize: "0.85rem" }}>
                Start again
              </button>
            </div>

            {matched.length > 0 && (
              <details className="font-body" style={{ marginTop: "1.5rem" }}>
                <summary className="cursor-pointer text-white/75" style={{ fontSize: "0.88rem" }}>See the matches</summary>
                <ul className="grid sm:grid-cols-2" style={{ gap: "0.35rem 1.5rem", marginTop: "0.75rem", fontSize: "0.82rem", listStyle: "none" }}>
                  {matched.slice(0, 300).map(({ entry, film }) => (
                    <li key={film.id} className="truncate text-white/70">
                      {entry.title} {entry.year && `(${entry.year})`} → <Link to={`/film/${film.id}`} className="text-white underline-offset-2 hover:underline">{film.title} ({film.release_date?.slice(0, 4) ?? "?"})</Link>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {unmatched.length > 0 && (
              <details className="font-body" style={{ marginTop: "0.75rem" }}>
                <summary className="cursor-pointer text-white/75" style={{ fontSize: "0.88rem" }}>{unmatched.length} not found</summary>
                <ul className="grid sm:grid-cols-2" style={{ gap: "0.35rem 1.5rem", marginTop: "0.75rem", fontSize: "0.82rem", listStyle: "none" }}>
                  {unmatched.map(({ entry }) => (
                    <li key={entry.key} className="truncate text-white/60">{entry.title} {entry.year && `(${entry.year})`}</li>
                  ))}
                </ul>
              </details>
            )}
          </Step>
        )}

        {phase === "done" && result && (
          <Step number={3} title="Done">
            <p className="font-body text-white/85" style={{ fontSize: "1rem", lineHeight: 1.6 }} role="status">
              Imported {result.watched} watched {result.watched === 1 ? "film" : "films"}, {result.ratings} {result.ratings === 1 ? "rating" : "ratings"} and{" "}
              {result.watchlist} watchlist {result.watchlist === 1 ? "film" : "films"}. Films you already had were left as they were.
            </p>
            <div className="flex flex-wrap" style={{ gap: "0.75rem", marginTop: "1.25rem" }}>
              <Link to="/profile" className="rounded-full bg-white font-body font-semibold text-black hover:bg-white/85 focus-ring" style={{ padding: "0.65rem 1.5rem", fontSize: "0.9rem" }}>
                See your films
              </Link>
              <button type="button" onClick={reset} className="rounded-full border border-white/15 font-body text-white hover:bg-white/10 cursor-pointer focus-ring" style={{ padding: "0.6rem 1.2rem", fontSize: "0.85rem" }}>
                Import more
              </button>
            </div>
          </Step>
        )}

        {problem && (
          <p role="alert" className="rounded-card border border-red-400/30 bg-red-500/10 font-body text-white/90" style={{ padding: "0.8rem 1rem", fontSize: "0.88rem", marginTop: "1rem" }}>
            {problem}
          </p>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default ImportPage;
