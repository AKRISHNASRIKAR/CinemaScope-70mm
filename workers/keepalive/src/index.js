// Keeps the Supabase project awake. The free plan pauses a project after
// about a week without requests, and a paused project takes sign-in and every
// member's films down with it until someone restores it by hand.
//
// Twice a day this asks the database for one row through the REST API (a real
// query, which is what counts as activity) and checks the auth service. Jobs
// inside the database (pg_cron) don't count: they make no requests.
//
// A failed check throws, so the run shows as failed in Cloudflare's logs:
//   npx wrangler tail cinemascope-keepalive   (from workers/keepalive)

const TIMEOUT_MS = 10_000;

/** One check: { name, ok, status, ms }. Never throws. */
async function probe(name, url, init, fetchImpl) {
  const started = Date.now();
  try {
    const response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
    return { name, ok: response.ok, status: response.status, ms: Date.now() - started };
  } catch (error) {
    return { name, ok: false, status: 0, error: error.name === "TimeoutError" ? "timed out" : error.message, ms: Date.now() - started };
  }
}

/** Runs both checks; `ok` only when both answered. */
export async function checkSupabase(env, fetchImpl = fetch) {
  const headers = { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${env.SUPABASE_ANON_KEY}` };
  const checks = await Promise.all([
    // Row-level security may hide every row from the anon key; the query still runs.
    probe("database", `${env.SUPABASE_URL}/rest/v1/profiles?select=id&limit=1`, { headers }, fetchImpl),
    probe("auth", `${env.SUPABASE_URL}/auth/v1/health`, { headers }, fetchImpl),
  ]);
  return { ok: checks.every((check) => check.ok), checks };
}

export default {
  async scheduled(_event, env) {
    const result = await checkSupabase(env);
    console.log(JSON.stringify({ job: "supabase-keepalive", ...result }));
    if (!result.ok) {
      const failed = result.checks.filter((check) => !check.ok).map((check) => `${check.name} ${check.status || check.error}`);
      throw new Error(`Supabase didn't answer: ${failed.join(", ")}. If the project is paused, restore it in the Supabase dashboard.`);
    }
  },
};
