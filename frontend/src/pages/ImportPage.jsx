import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { mutate } from "swr";

import Footer from "@/components/layout/Footer";
import SEO from "@/components/seo/SEO";
import { useMyProfile } from "@/hooks/useMyProfile";
import { useSession } from "@/hooks/useSession";
import { fetcher } from "@/lib/api/fetcher";
import { detectExport, diaryLog, mergeExports, parseCsv, pickExportFiles, profileBio, readLetterboxdExtras } from "@/lib/import/exports";
import { MAX_BATCH, cleanEntry, findFilm } from "@/lib/import/match";
import { isZip, readZipCsvs } from "@/lib/import/zip";
import { supabase } from "@/lib/supabase";

/* Batches of films sent to /api/import/match at once. */
const MATCH_CONCURRENCY = 6;
/* Without the matcher (an old deploy), films looked up one by one through the TMDB proxy. */
const LOOKUP_CONCURRENCY = 6;
const WRITE_BATCH = 400;
const KIND_LABEL = { watched: "Watched films", ratings: "Ratings", diary: "Diary", reviews: "Reviews", watchlist: "Watchlist", profile: "Profile" };

const heading = { fontSize: "clamp(2.2rem, 5vw, 4rem)", lineHeight: 0.95, letterSpacing: "-0.04em" };

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* Retries a call refused for being too fast (429), waiting longer each time:
   a big import can outrun the budget, and a film must not be reported
   missing just because TMDB was asked too quickly. */
async function patiently(call, tries = 5) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await call();
    } catch (error) {
      if (error.status !== 429 || attempt >= tries) throw error;
      await wait(Math.min(30_000, 4_000 * 2 ** (attempt - 1)));
    }
  }
}

/* TMDB through the public proxy, for the one-by-one fallback. */
const proxyLookup = (path, params) => patiently(() => fetcher(`${path}?${new URLSearchParams(params)}`)).catch(() => null);

/* One batch through /api/import/match: { results, retry }, `retry` being the
   films (by index) the server ran out of room for. Null means the matcher isn't there
   (vite dev without a deploy, or an older deploy): look films up one by one. */
async function matchOnServer(batch) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return null;
  const response = await patiently(async () => {
    const answer = await fetch("/api/import/match", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ films: batch.map(cleanEntry) }),
    });
    if (answer.status === 429) throw Object.assign(new Error("Too many at once"), { status: 429 });
    return answer;
  });
  if ([404, 405].includes(response.status) || !response.headers.get("Content-Type")?.includes("json")) return null;
  if (!response.ok) throw new Error((await response.json().catch(() => null))?.message || "Couldn't find your films. Try again.");
  const { results, retry = [] } = await response.json();
  return { results, retry };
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

/* Keeps the first row for each key: one upsert can't touch a row twice. */
const uniqueBy = (rows, keyOf) => {
  const seen = new Set();
  return rows.filter((row) => !seen.has(keyOf(row)) && seen.add(keyOf(row)));
};

/* Imported lists: the list rows (one upsert, matched again by their
   Letterboxd URL), then their films, replaced wholesale so a second import
   matches Letterboxd's order. Returns how many lists were saved. */
async function saveLists(userId, lists, filmOf) {
  const withFilms = lists
    .map((list) => ({
      list,
      films: uniqueBy(list.films.flatMap((item) => (filmOf.get(item.key) ? [{ ...item, film: filmOf.get(item.key) }] : [])), (item) => item.film.id),
    }))
    .filter(({ films }) => films.length);
  if (!withFilms.length) return 0;
  const sourceOf = (list) => (list.url ?? `letterboxd:${list.name}`).slice(0, 200);
  const { data: saved, error } = await supabase
    .from("lists")
    .upsert(
      withFilms.map(({ list }) => ({
        user_id: userId,
        name: list.name,
        description: list.description,
        source_url: sourceOf(list),
        ...(list.createdAt ? { created_at: `${list.createdAt}T12:00:00Z` } : {}),
      })),
      { onConflict: "user_id,source_url", defaultToNull: false }
    )
    .select("id, source_url");
  if (error) throw error;
  const idOf = new Map(saved.map((row) => [row.source_url, row.id]));
  const { error: clearError } = await supabase.from("list_films").delete().in("list_id", saved.map((row) => row.id));
  if (clearError) throw clearError;
  const rows = withFilms.flatMap(({ list, films }) =>
    films.map(({ film, position, note }) => ({
      list_id: idOf.get(sourceOf(list)),
      user_id: userId,
      tmdb_id: film.id,
      position,
      title: (film.title ?? "Untitled").slice(0, 500),
      poster_path: film.poster_path ?? null,
      note,
    }))
  );
  for (let start = 0; start < rows.length; start += WRITE_BATCH) {
    const { error: insertError } = await supabase.from("list_films").insert(rows.slice(start, start + WRITE_BATCH));
    if (insertError) throw insertError;
  }
  return withFilms.length;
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

const LockIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path fill="currentColor" d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h1Zm2 0h6V7a3 3 0 0 0-6 0v3Z" />
  </svg>
);

const StepAction = ({ href, label }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="import-step-action font-body font-semibold focus-ring">
    {label}
    <span className="sr-only"> (opens in a new tab)</span>
  </a>
);

/* One service's three steps: open its settings, export, drop the file. The
   last card takes a dropped file as well as its Choose button. */
const SourceSteps = ({ name, brings, steps, accept, disabled, onFiles }) => {
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const tones = ["open", "export", "drop"];
  return (
    <section className="import-source" aria-labelledby={`import-${name}`}>
      <h2 id={`import-${name}`} className="font-wordmark font-black uppercase" style={{ fontSize: "clamp(1.5rem, 2.6vw, 2.1rem)", letterSpacing: "-0.03em" }}>
        {name}
      </h2>
      <p className="font-body text-white/60" style={{ fontSize: "0.88rem", marginTop: "0.3rem" }}>{brings}</p>
      <ol className="import-steps">
        {steps.map((step, index) => {
          const isDrop = Boolean(step.drop);
          return (
            <li
              key={step.title}
              className={`import-step import-step-${tones[index]}${isDrop && over ? " is-over" : ""}`}
              {...(isDrop && {
                onDragOver: (event) => {
                  event.preventDefault();
                  setOver(true);
                },
                onDragLeave: () => setOver(false),
                onDrop: (event) => {
                  event.preventDefault();
                  setOver(false);
                  if (!disabled) onFiles([...event.dataTransfer.files]);
                },
              })}
            >
              <span className="import-step-number font-wordmark font-black" aria-hidden="true">{index + 1}</span>
              <div className="import-step-text">
                <p className="font-body font-semibold">{step.title}</p>
                {step.note && <p className="font-body import-step-note">{step.note}</p>}
              </div>
              <div className="import-step-actions">
                {step.action && <StepAction {...step.action} />}
                {step.actions?.map((action) => <StepAction key={action.label} {...action} />)}
                {isDrop && (
                  <>
                    <button type="button" onClick={() => input.current?.click()} disabled={disabled} className="import-step-action font-body font-semibold cursor-pointer focus-ring">
                      {step.drop}
                      <span className="sr-only"> a file from {name}</span>
                    </button>
                    <input
                      ref={input}
                      type="file"
                      accept={accept}
                      multiple
                      className="sr-only"
                      tabIndex={-1}
                      onChange={(event) => {
                        onFiles([...event.target.files]);
                        event.target.value = "";
                      }}
                    />
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
};

const ImportPage = () => {
  const { user } = useSession();
  const { profile, update: updateProfile } = useMyProfile();
  const [files, setFiles] = useState([]);
  const [extras, setExtras] = useState(null);
  const [problem, setProblem] = useState("");
  const [phase, setPhase] = useState("choose"); // choose → matching → review → saving → done
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [matches, setMatches] = useState([]);
  const [choices, setChoices] = useState({ watched: true, ratings: true, reviews: true, watchlist: true, diary: true, likes: true, lists: true, favourites: true, bio: true, keepMine: true });
  /* Each film's TMDB match, by the key the export knows it by. */
  const [filmOf, setFilmOf] = useState(() => new Map());
  const [result, setResult] = useState(null);

  const entries = useMemo(() => mergeExports(files, extras), [files, extras]);
  const diary = useMemo(() => diaryLog(files), [files]);
  const matched = matches.filter((item) => item.film);
  const unmatched = matches.filter((item) => !item.film);
  const counts = {
    watched: matched.filter((item) => item.entry.watched).length,
    ratings: matched.filter((item) => item.entry.rating).length,
    reviews: matched.filter((item) => item.entry.review).length,
    watchlist: matched.filter((item) => item.entry.watchlist).length,
    favourites: matched.filter((item) => item.entry.favourite).length,
    diary: diary.filter((item) => filmOf.has(item.key)).length,
    likes: new Set((extras?.likes ?? []).flatMap((item) => (filmOf.has(item.key) ? [filmOf.get(item.key).id] : []))).size,
    lists: (extras?.lists ?? []).filter((list) => list.films.some((item) => filmOf.has(item.key))).length,
  };
  const bio = profileBio(files);
  /* A bio is only brought over when yours is empty. */
  const canTakeBio = Boolean(bio) && !profile?.bio;
  /* The favourite four replace yours only when you haven't picked any. */
  const canTakeFavourites = counts.favourites > 0 && !(profile?.favorite_film_ids?.length > 0);

  const readFiles = async (fileList) => {
    setProblem("");
    const texts = [];
    const skipped = [];
    for (const file of fileList) {
      const name = file.name.toLowerCase();
      if (name.endsWith(".csv")) {
        texts.push({ name: file.name, text: await file.text() });
        continue;
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (!isZip(bytes)) {
        skipped.push(file.name);
        continue;
      }
      try {
        const inside = await readZipCsvs(bytes);
        const chosen = pickExportFiles(inside);
        if (!chosen.length) skipped.push(file.name);
        texts.push(...chosen);
        const found = readLetterboxdExtras(inside);
        if (found.lists.length || found.likes.length) setExtras(found);
      } catch {
        skipped.push(file.name);
      }
    }
    const read = [];
    for (const { name, text } of texts) {
      const rows = parseCsv(text);
      const kind = detectExport(rows, name);
      if (kind && rows.length) read.push({ name: name.split("/").at(-1), rows, ...kind });
      else skipped.push(name);
    }
    setFiles((current) => [...current.filter((file) => !read.some((next) => next.name === file.name)), ...read]);
    if (skipped.length) {
      setProblem(`${skipped.join(", ")} ${skipped.length === 1 ? "isn't" : "aren't"} a Letterboxd or IMDb export.`);
    }
  };

  const match = async () => {
    setPhase("matching");
    setProgress({ done: 0, total: entries.length });
    setProblem("");
    const found = new Array(entries.length);
    let done = 0;
    const tick = (count) => {
      done += count;
      setProgress({ done, total: entries.length });
    };
    const batches = [];
    for (let start = 0; start < entries.length; start += MAX_BATCH) batches.push(start);

    try {
      let onServer = true;
      await eachLimited(
        batches,
        MATCH_CONCURRENCY,
        async (start) => {
          // Offsets in this batch still to match; the server may hand some back.
          let pending = entries.slice(start, start + MAX_BATCH).map((_, offset) => offset);
          while (pending.length && onServer) {
            const answer = await matchOnServer(pending.map((offset) => entries[start + offset]));
            if (!answer) {
              onServer = false;
              break;
            }
            const handedBack = new Set(answer.retry);
            pending.forEach((offset, index) => {
              if (handedBack.has(index)) return;
              found[start + offset] = { entry: entries[start + offset], film: answer.results[index] ?? null };
              tick(1);
            });
            // No progress at all: look the rest up one by one.
            if (handedBack.size === pending.length) break;
            pending = pending.filter((_, index) => handedBack.has(index));
          }
          await eachLimited(pending, Math.ceil(LOOKUP_CONCURRENCY / MATCH_CONCURRENCY), async (offset) => {
            if (found[start + offset]) return;
            found[start + offset] = { entry: entries[start + offset], film: await findFilm(entries[start + offset], proxyLookup) };
            tick(1);
          }, () => {});
        },
        () => {}
      );
    } catch (error) {
      setProblem(error.message || "Couldn't find your films. Try again.");
      setPhase("choose");
      return;
    }
    // Two exports can name the same film differently: keep one row per film.
    const byFilm = new Map();
    for (const item of found) {
      if (!item.film) continue;
      const seen = byFilm.get(item.film.id);
      if (!seen) byFilm.set(item.film.id, item);
      else {
        const a = seen.entry;
        const b = item.entry;
        seen.entry = { ...a, favourite: a.favourite ?? b.favourite, watched: a.watched || b.watched, rating: a.rating ?? b.rating, review: a.review ?? b.review, watchlist: (a.watchlist || b.watchlist) && !(a.watched || b.watched), watchedAt: [a.watchedAt, b.watchedAt].filter(Boolean).sort().at(-1) ?? null };
      }
    }
    setFilmOf(new Map(found.filter((item) => item?.film).map((item) => [item.entry.key, item.film])));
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

      // Diary: every dated viewing, rewatches included. Importing again
      // updates the same entries (matched by their Letterboxd URI).
      const diaryRows = choices.diary
        ? uniqueBy(
            diary.flatMap((item) => {
              const film = filmOf.get(item.key);
              return film && item.sourceKey ? [{ ...base(film), watched_on: item.watchedOn, rating: item.rating, rewatch: item.rewatch, tags: item.tags, source_key: item.sourceKey }] : [];
            }),
            (row) => row.source_key
          )
        : [];
      await upsertInBatches("diary_entries", diaryRows, { onConflict: "user_id,source_key" });

      const likeRows = choices.likes
        ? uniqueBy(
            (extras?.likes ?? []).flatMap((item) => {
              const film = filmOf.get(item.key);
              return film ? [{ ...base(film), ...(item.likedAt ? { liked_at: `${item.likedAt}T12:00:00Z` } : {}) }] : [];
            }),
            (row) => row.tmdb_id
          )
        : [];
      await upsertInBatches("film_likes", likeRows, { onConflict: "user_id,tmdb_id", ignoreDuplicates: true });

      const listCount = choices.lists ? await saveLists(userId, extras?.lists ?? [], filmOf) : 0;

      // Favourite four and bio, only into empty places.
      const profileChanges = {};
      if (choices.favourites && canTakeFavourites) {
        profileChanges.favorite_film_ids = matched
          .filter((item) => item.entry.favourite)
          .sort((a, b) => a.entry.favourite - b.entry.favourite)
          .map((item) => item.film.id)
          .slice(0, 4);
      }
      if (choices.bio && canTakeBio) profileChanges.bio = bio.slice(0, 300);
      if (Object.keys(profileChanges).length) await updateProfile(profileChanges);

      // Everything that shows your films reloads.
      await mutate(() => true, undefined, { revalidate: true });
      setResult({ watched: watched.length, ratings: reviewRows.size, watchlist: wanted.length, diary: diaryRows.length, likes: likeRows.length, lists: listCount, favourites: profileChanges.favorite_film_ids?.length ?? 0 });
      setPhase("done");
    } catch (error) {
      setProblem(error.message || "The import stopped part way. Run it again: films already saved are skipped.");
      setPhase("review");
    }
  };

  const reset = () => {
    setFiles([]);
    setExtras(null);
    setMatches([]);
    setFilmOf(new Map());
    setResult(null);
    setPhase("choose");
  };

  return (
    <div className="min-h-screen bg-base text-white">
      <SEO title="Import from Letterboxd or IMDb" canonicalPath="/import" noIndex />
      <div className="page-container" style={{ paddingTop: "calc(var(--navbar-height, 4rem) + clamp(2rem, 4vw, 3.5rem))", paddingBottom: "clamp(3rem, 6vw, 5rem)", maxWidth: "72rem" }}>
        <h1 className="font-wordmark font-black uppercase" style={heading}>Bring your films</h1>
        <p className="font-body text-white/75" style={{ fontSize: "1rem", lineHeight: 1.6, marginTop: "1rem", maxWidth: "40rem" }}>
          Move what you&rsquo;ve watched, your diary, ratings, reviews, lists, liked films, watchlist and favourite four from Letterboxd, or
          your ratings and watchlist from IMDb. Nothing is saved until
          you check the matches and choose Import.
        </p>

        <div className="import-sources">
          <SourceSteps
            name="Letterboxd"
            brings="Diary, ratings, reviews, lists, likes, watchlist and favourite four"
            disabled={phase !== "choose"}
            onFiles={readFiles}
            accept=".zip,application/zip,.csv,text/csv"
            steps={[
              { title: "Open your Letterboxd settings.", action: { label: "Open", href: "https://letterboxd.com/settings/data/" } },
              { title: "Choose \u201cExport your data.\u201d", note: "A .zip downloads. No need to unzip it." },
              { title: "Drop the zip here.", drop: "Choose" },
            ]}
          />
          <SourceSteps
            name="IMDb"
            brings="Ratings and watchlist"
            disabled={phase !== "choose"}
            onFiles={readFiles}
            accept=".csv,text/csv"
            steps={[
              {
                title: "Open your IMDb ratings or watchlist.",
                actions: [
                  { label: "Ratings", href: "https://www.imdb.com/list/ratings" },
                  { label: "Watchlist", href: "https://www.imdb.com/list/watchlist" },
                ],
              },
              { title: "Choose \u22ef, then Export.", note: "IMDb makes a .csv. It\u2019s under Your exports when it\u2019s ready.", action: { label: "Exports", href: "https://www.imdb.com/exports/" } },
              { title: "Drop the CSV here.", drop: "Choose" },
            ]}
          />
          <p className="import-safe font-body">
            <LockIcon />
            Your files are read once, in this browser. Only film titles are sent, to find each film; nothing is saved until you choose Import.
          </p>
        </div>

        <div>
          {files.length > 0 && (
            <ul className="flex flex-col font-body" style={{ gap: "0.4rem", marginTop: "1rem", fontSize: "0.88rem", listStyle: "none" }}>
              {files.map((file) => (
                <li key={file.name} className="flex items-center justify-between rounded-md bg-white/[0.05]" style={{ padding: "0.55rem 0.8rem" }}>
                  <span className="text-white">
                    {file.name} <span className="text-white/50">· {file.source === "imdb" ? "IMDb" : "Letterboxd"} {KIND_LABEL[file.kind]?.toLowerCase()}{file.kind === "profile" ? "" : `, ${file.rows.length} rows`}</span>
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

          {extras && phase === "choose" && (
            <p className="font-body text-white/55" style={{ fontSize: "0.85rem", lineHeight: 1.55, marginTop: "0.9rem" }}>
              Also in your export: {extras.lists.length > 0 && `${extras.lists.length} ${extras.lists.length === 1 ? "list" : "lists"}`}
              {extras.lists.length > 0 && extras.likes.length > 0 && " and "}
              {extras.likes.length > 0 && `${extras.likes.length} liked ${extras.likes.length === 1 ? "film" : "films"}`}. They come along too.
            </p>
          )}

          {phase === "choose" && entries.length > 0 && (
            <button type="button" onClick={match} className="rounded-full bg-white font-body font-semibold text-ink hover:bg-white/85 cursor-pointer focus-ring" style={{ padding: "0.65rem 1.5rem", fontSize: "0.9rem", marginTop: "1.25rem" }}>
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
        </div>

        {(phase === "review" || phase === "saving") && (
          <Step number={4} title="Check and import">
            <p className="font-body text-white/75" style={{ fontSize: "0.92rem" }}>
              Found {matched.length} of {matches.length} films.
              {unmatched.length > 0 && " The rest are listed below and won't be imported."}
            </p>
            <div className="flex flex-col" style={{ gap: "0.7rem", marginTop: "1.1rem" }}>
              <Option label="Mark as watched" count={counts.watched} checked={choices.watched} onChange={(value) => setChoices((c) => ({ ...c, watched: value }))} />
              <Option label="Ratings" count={counts.ratings} checked={choices.ratings} onChange={(value) => setChoices((c) => ({ ...c, ratings: value }))} />
              <Option label="Reviews" count={counts.reviews} checked={choices.reviews} onChange={(value) => setChoices((c) => ({ ...c, reviews: value }))} />
              <Option label="Add to watchlist" count={counts.watchlist} checked={choices.watchlist} onChange={(value) => setChoices((c) => ({ ...c, watchlist: value }))} />
              {diary.length > 0 && <Option label="Diary entries, rewatches included" count={counts.diary} checked={choices.diary} onChange={(value) => setChoices((c) => ({ ...c, diary: value }))} />}
              {extras?.likes.length > 0 && <Option label="Liked films" count={counts.likes} checked={choices.likes} onChange={(value) => setChoices((c) => ({ ...c, likes: value }))} />}
              {extras?.lists.length > 0 && <Option label="Lists" count={counts.lists} checked={choices.lists} onChange={(value) => setChoices((c) => ({ ...c, lists: value }))} />}
              {counts.favourites > 0 && (
                <Option
                  label={canTakeFavourites ? "Favourite four" : "Favourite four (you’ve already picked yours)"}
                  count={canTakeFavourites ? counts.favourites : 0}
                  checked={choices.favourites}
                  onChange={(value) => setChoices((c) => ({ ...c, favourites: value }))}
                />
              )}
              {bio && (
                <label className={`flex items-center font-body ${canTakeBio ? "cursor-pointer text-white" : "text-white/40"}`} style={{ gap: "0.6rem", fontSize: "0.92rem" }}>
                  <input type="checkbox" checked={choices.bio && canTakeBio} disabled={!canTakeBio} onChange={(event) => setChoices((c) => ({ ...c, bio: event.target.checked }))} className="accent-[var(--color-gold)]" style={{ width: "1.05rem", height: "1.05rem" }} />
                  {canTakeBio ? "Bio" : "Bio (you already have one)"}
                </label>
              )}
              <label className="flex items-center font-body text-white/80 cursor-pointer" style={{ gap: "0.6rem", fontSize: "0.88rem", marginTop: "0.3rem" }}>
                <input type="checkbox" checked={choices.keepMine} onChange={(event) => setChoices((c) => ({ ...c, keepMine: event.target.checked }))} className="accent-[var(--color-gold)]" style={{ width: "1.05rem", height: "1.05rem" }} />
                Keep ratings I&rsquo;ve already made on CinemaScope
              </label>
            </div>

            <div className="flex flex-wrap items-center" style={{ gap: "0.75rem", marginTop: "1.5rem" }}>
              <button type="button" onClick={save} disabled={phase === "saving" || !matched.length} className="rounded-full bg-white font-body font-semibold text-ink hover:bg-white/85 cursor-pointer disabled:opacity-50 focus-ring" style={{ padding: "0.65rem 1.5rem", fontSize: "0.9rem" }}>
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
          <Step number={4} title="Done">
            <p className="font-body text-white/85" style={{ fontSize: "1rem", lineHeight: 1.6 }} role="status">
              Imported {[
                `${result.watched} watched ${result.watched === 1 ? "film" : "films"}`,
                result.diary > 0 && `${result.diary} diary ${result.diary === 1 ? "entry" : "entries"}`,
                `${result.ratings} ${result.ratings === 1 ? "rating" : "ratings"}`,
                result.lists > 0 && `${result.lists} ${result.lists === 1 ? "list" : "lists"}`,
                result.likes > 0 && `${result.likes} liked ${result.likes === 1 ? "film" : "films"}`,
                `${result.watchlist} watchlist ${result.watchlist === 1 ? "film" : "films"}`,
              ]
                .filter(Boolean)
                .join(", ")}
              {result.favourites > 0 && `, and set your favourite ${result.favourites === 4 ? "four" : "films"}`}. Films you already had were left as they were.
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
