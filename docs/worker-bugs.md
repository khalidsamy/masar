# Two worker bugs, with the exact fix

Found by an outside tester on 2026-12-10, confirmed by hand from a shell the same day.
Neither is cosmetic: the first has been losing all usage data, the second lets anyone spend the free AI quota.

The code for both workers is **not in this repo**. `worker/` was never pushed; the versions on disk
(`count/index.ts`, v6 and v7) are the same D1-native count worker that fetches nothing, so the code
answering on `masar-count` is a separate build that was pasted into the Cloudflare dashboard.
Everything below therefore has two parts: the stop-the-bleeding fix in the dashboard, and the durable
route that puts the code back where it can be reviewed.

## 1. The counter records nothing

**Symptom**

    curl -s -o /dev/null -w '%{http_code}\n' -X POST \
      'https://masar-count.masarlearn.workers.dev/api/c' \
      -H 'Origin: https://masar.masarlearn.workers.dev' --data 'visit'
    # 404, body: "error code: 1042"

A plain `GET` on the same path fails the same way, so the worker dies before it looks at the body.
Cloudflare error 1042 is a `fetch()` to an invalid hostname, which matches a fetch target built from an
unset variable or binding: `https://undefined`.

**Consequence.** Visits, lesson views and completions are all unrecorded, and every number on the admin
dashboard is wrong.

**Fix in the dashboard.** Read the deployed source of `masar-count`, find the `fetch()` whose target comes
from an env var or binding, and set that var (or binding) on the worker. Then make it fail loudly instead
of silently:

    const base = env.UPSTREAM;                    // whatever the deployed variable is called
    if (!base) return new Response('misconfigured: UPSTREAM is not set', { status: 500 });
    const res = await fetch(new URL('/api/c', base), request);

A missing binding must return a 500 with a body that names it, never a swallowed error.

**Verify.** Send the beacon the site really sends, then load the admin dashboard and watch the day's count
move by one:

    curl -s -o /dev/null -w '%{http_code}\n' -X POST \
      'https://masar-count.masarlearn.workers.dev/api/c' \
      -H 'Origin: https://masar.masarlearn.workers.dev' --data 'visit'

**Durable route (needs Khalid's yes, it changes the site deploy).** The count code in `worker/count` was
written to live inside the site worker itself: it talks to D1 directly and reads `ALLOWED_ORIGIN`. The site
worker today serves only static files and answers 405 to `POST /api/c`. Moving it home means:

1. add `main = "worker/count/index.ts"` and the `[[d1_databases]]` binding to `wrangler.toml`;
2. add `run_worker_first = ["/api/*"]` so only the API path runs the script;
3. change the beacon in `src/lib/count.ts` from the separate worker to the site's own `/api/c`.

Then the counting code is in the repo, reviewed like everything else, and no invisible worker can break it
again. The trade-off is that a bad binding then takes the whole site down with it, not just the counter.

## 2. The assistant answers anyone who forges one header

**Symptom.** A shell request with a forged `Origin` gets a full answer, no cookie and no token:

    curl -s -X POST 'https://masar-ai.masarlearn.workers.dev/' \
      -H 'Origin: https://masar.masarlearn.workers.dev' \
      -H 'Content-Type: application/json' \
      --data '{"question":"test","lang":"en","lesson":"l1"}'
    # 200, a full answer in about 5 seconds

A wrong `Origin` gets 403, so the header is the entire check.

**Consequence.** Anyone can spend the 400-questions-a-day free cap from a script and lock students out for
the rest of the day.

**Fix.** Keep the origin check as a speed bump, then add two limits that do not depend on it:

- a per-IP limit in KV, keyed by the hashed `CF-Connecting-IP`, counted per hour;
- a daily global cap in KV that counts questions for the UTC day;
- when either limit is close, answer 200 with a friendly Arabic reply instead of an error the site has to
  translate, for example: «الأسئلة النهاردة خلصت، جرّب بكرة وأنا معاك.»

**Verify.** With the fix live, a forged-`Origin` loop must stop answering well before the daily cap, and a
real visit from the site must still get answers.

## Status

- Both bugs are open as of 2026-12-10.
- The dashboard login needs a 7-digit code emailed to the account address. On 2026-12-10 three codes were
  requested and none arrived in the inbox Khalid was reading, so the sign-in could not be completed and
  nothing was changed.
- Next session needs Khalid present to read the code as it arrives, then: dashboard fix, deploy, verify,
  and his decision on the durable route above.
