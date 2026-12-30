# Masar (مسار)

A free Arabic course that teaches Excel and data analysis step by step. No sign-up, no payment, no account.

- **Site:** https://masar.masarlearn.workers.dev/

Every indexed page carries schema.org data in its head: the home and course pages describe the course and its lessons, and each lesson page is a LearningResource that names the course it belongs to. It states only what the site already says: free, Arabic with an English version, and the lesson list. No ratings, no prices, no accreditation.
- **AI helper (Worker):** https://masar-ai.masarlearn.workers.dev/

The lessons are written in Egyptian Arabic with English technical terms, and every lesson is mirrored in English.

## What is live

**Lessons (6 live)**

| # | Lesson | Status |
|---|--------|--------|
| 1 | Open the data and understand it | Live |
| 2 | Clean the data | Live |
| 3 | Core formulas | Live |
| 4 | Pivot Tables | Live |
| 5 | Charts | Live |
| 6 | Final project report | Live |

Every lesson page goes live together with its walkthrough video and never before it, or with `videoPending: true` when the film is still being recorded. Lesson 5's film is held: Muse failed it on 25 December 2026 for twelve spoken lines, three of which teach the wrong method, so the page shows the pending state and nothing of that cut is served (the film, its captions and its transcript are out of `public/`, the transcript in `content/lesson5/`). The block goes back only when a corrected cut exists and Muse has cleared it.

Each live lesson has:
- Its own contents list at the top of the explanation: one line per heading, linking to `#part-1`, `#part-2` and so on, so a long lesson on a phone can be navigated instead of scrolled. The headings are the same ones the helper points at, so a line in the list and a jump from the chat land in the same place. `tools/check-helper.mjs` fails the build when a heading is missing from the list or a line in it lands nowhere.
- Step-by-step explanation in Arabic and English, based on Microsoft Support documentation (links inside each lesson).
- Checked video recommendations. The build verifies every YouTube link and hides any video that fails.
- A practice exercise, a short quiz and applied drills with a checkable answer.
- Lessons 1 to 4 are built on the guided-walkthrough template: a short recap of what the lesson assumes, each step split into what you do, the numbered clicks for that step, why it matters and the result you should see, a brief on the dataset for that lesson, the common trap and how to fix it, and a check-yourself list. Where a task has an answer worth checking, the practice step checks it: a number box or a short choice with a reason line for the wrong answers people actually give, and a Show me the answer button that is open at any time. The summary counts three separate things, solved, recorded and revealed, and revealing the answer never counts as solving it. A revealed answer is never reported as solved, even if the student types it in afterwards, so peeking lowers the solved count rather than raising it. Count phrases such as the drills counter are written per language, never assembled from a number, a slash and a number, because a bare pair with spaces around a slash swaps order in a right-to-left line. A miss, a hint or a reveal puts the item on tomorrow's list in the progress record, so the practice asks it again instead of forgetting it. The verdict is the attempt in front of the student, not the saved record, so a solved item entered wrong says so. Choice items submit on an explicit Check, a non-number is named as a non-number and spends no try, and a Hint button sits before the answer.  The profile card is that list: it asks today's items one at a time, the answer field already on screen, and a right answer moves the item one step further out (1, 3, 7 days) until the third right answer retires it. Records are kept on the device only, keyed by item id with a content version, and the step fails open: a record it cannot read, an old record from the previous build, or a browser that will not store anything leaves the quiz open and says so on the page, so a student is never blocked. Lessons 1 and 2 have checkable items, one per task that has a fixed answer, with the numbers read from the lesson file itself. Lessons without checkable items keep the tasks and a labelled answer box, and gate nothing. A lesson page never goes live ahead of its walkthrough video. Lessons 3 and 4 stayed off the site until their videos were public on the channel, and then went live.
- Dataset download buttons for the practice files.
- The lesson tabs gate themselves. The practice step opens after half of the lesson video has actually played on the page, and the quiz opens only once the practice step is finished (a revealed answer counts for opening the quiz, but never as a solved answer in the summary). Marking a lesson done needs all three: the video, the practice and the quiz. Videos and sources stay open, and a locked tab names the missing step in a popover on hover or click, in both languages. A player that will not load must not lock a lesson for good, so once it has genuinely failed and a retry has failed too, the failure state offers one line in the student's own words: they watched it on YouTube and want to continue. Taking it opens the practice for that lesson and records the unlock as declared rather than measured, in the student's own record and inside the progress code, so the record says how the unlock was earned and a student who changes device keeps it. A 20-second ready timeout counts a player that hangs as failed instead of leaving a spinner forever, and the retry count survives a reload, because the student whose video will not load is exactly the one who reloads. A ready player that never starts is closed by a watchdog rather than left as a dead end: playing with a position that never moves for 30 seconds, or buffering that never ends for 60 seconds, counts as failed. Only visible time on the page counts, and no single tick adds more than two seconds, so a background tab or a machine that slept is not charged to the student. The failure count clears once real playback starts and expires after a day, so one bad connection does not follow a student around.
- An "I can..." skills list that unlocks when the lesson is finished and the quiz is passed (75% or more). It is not a certificate or an independent test.

**Student profile (`/me`)**
- XP, level, day streak, a 12-week activity map and badges.
- XP keeps the highest value it has reached, so a broken streak never takes a level back. A stored progress record is read field by field: a half-written or hand-edited record cannot blank the profile or throw.
- "Where to review": the lessons with the lowest saved scores, plus a gentle nudge after 3 idle days.
- Progress code: copy it, paste it to restore, or download it as a `.txt` file. The code never contains the student's name. The review schedule travels with it, so an item waiting to come back is still waiting on a new device; an older code without a schedule reads as empty rather than wrong.
- Profile layout: width capped at 980px, a sticky identity column on desktop (avatar with 6 local colours, level, certificate ring, certificate card), a "Next step" card first, then stats, goal, readiness, skills, review, abilities, activity, badges and a collapsed settings and backup card. One column on phones. The grid column is capped with minmax(0,1fr) so a long title cannot widen it past the screen, and the next-step card stacks its label above the card on a phone. No data change.
- Weekly goal (optional): pick 60, 120, 180 or 240 minutes. It counts study time over the last 7 days. The goal is kept on this device only and is not part of the progress code.
- "Ready for the certificate?": a checklist per lesson (finished, quiz at 75% or more). Finishing every live lesson unlocks the certificate. Passing quizzes is not required.
- A reminder banner (after two finished lessons) that progress is saved on this device only.
- A completion certificate, downloadable as a PNG or printable as a PDF, with a disclaimer that it is not an official or independent credential.

**Plans (`/plan`)**
- Study plan: the lesson order is the course's, and the student picks the first day and how many days a week they study. The plan lays the lessons, in order, on the student's study days, starting on the day they picked, and spreads the study days evenly from that day: three days a week means the start day, then two days later, then three days after that, and the pattern repeats every week. The calendar itself is drawn Saturday first. Each lesson sits on its day with its length, a tick once it is done, and a lock on the practice step while it is closed; tapping the lock says why: the practice opens after half of the lesson video has played on the lesson page, and the lesson page has the way to open it in the student's own words when the player will not load. The page shows how many live lessons are done, which lesson is next and on which day, and offers the certificate once every live lesson is finished. The start day and the days a week are kept on this device only, in their own key, and are not part of the progress code.
- Publishing plan: every lesson with the date it went live and the walkthrough video it embeds, with the pending lessons marked as soon. The dates come from `src/data/releases.ts`, kept by hand because the site cannot read git or the deploy log at runtime, and the page says in both languages that those dates are written by hand and can lag behind reality. The video column is read from the lesson's own embedded video, so the table cannot disagree with the lesson. `tools/check-releases.mjs` runs in the build and fails it when the release file and the lessons disagree about which lessons are live, when a date is in the future, or when a live lesson names no video. The Shorts schedule is tracked outside the site and is deliberately not on this page.
- The page is `noindex` and stays out of the sitemap.

**Quick review (`/review/`)**
- Ten questions drawn from the lessons, in a different order every time, because remembering something is a different skill from reading it on the page it came from. The questions are the ones the lessons already ask (`src/lib/review-set.ts`), one per lesson per round so the set cannot become one lesson's quiz again, with the lessons the student has finished first and the rest filling the set, and no lesson filling more than three of the ten. An answer is confirmed with its own button and locks then, because arrow keys move and select in a radio group and locking on selection would lock the wrong option for a keyboard user.
- Same feedback and explanation the lesson quiz gives, plus the lesson each question came from under it, so a wrong answer names what to go back to. The last score is kept on the device in its own key (`src/lib/review-log.ts`, not part of the progress record or the progress code) and shown on the profile and on the page itself, so a second set has something to beat. The set is built when the student presses start, never during the prerender, because it depends on their progress and a page that renders one thing on the server and another in the browser would flicker. `tools/check-review.mjs` presses start in both languages and fails the build when the page stops asking ten questions, stops drawing on several lessons, or stops scoring them.

**AI helper**
- A chat inside each lesson that answers in Arabic and suggests the lesson's videos. Answers are grounded in lessons 1 to 4.
- The helper points at the lesson, and never leaves a dead end. Every answer that is about something the page covers comes with the heading of the part that covers it, and one line that opens the explanation at that heading and marks it for a moment. When the AI worker fails or reaches its daily cap, the helper answers with that part of the lesson in the lesson's own words instead of asking the student to come back tomorrow; when the lesson says nothing about the question it says so plainly rather than pointing at the wrong part. `tools/check-helper.mjs` intercepts the worker, answers, fails and caps it, and fails the build when the page stops answering, stops pointing, or points at the wrong part. Matching the question to the page uses the same Arabic folding as search (`src/lib/text.ts`), so a word means the same thing in both places.
- Suggested question chips per lesson and a retry button when an answer fails.
- Conversations are saved in the browser. The question text is sent to the Worker to get an answer.

**Everything else**
- Excel for the web or Excel on Windows: a switch under the lesson title (default: web, remembered on this device in its own key). Steps that differ show in both versions in the page HTML. Windows steps are labelled "Excel for Microsoft 365 on Windows, sourced from Microsoft Support, not tested by Masar" and link the Microsoft page they come from. That source link shows in both modes. Mac is not covered.
- Pressing play always ends with a video. The player is YouTube's own API, and if that API will not build a player (a blocked script, a widget that never loads, a player that answers nothing) the lesson falls back after five seconds to a plain embed, so a student is never left with a black box and a button that does nothing. The plain embed cannot be measured, so it opens the practice on the student's word and records it as declared, the same honest escape the failure box offers. `tools/check-player.mjs` presses play on a lesson in both languages and fails the build when no video appears.
- Each live lesson has its own video under the title. Lessons 1 to 4 embed their public YouTube copy: the poster comes from the video itself, nothing loads from youtube-nocookie.com until the student presses play, and a one-line caption under the video links out to YouTube. Lesson 5's own film is held (see above) and its page shows the pending state; the in-page film player stays in the code for the corrected cut. The caption line says what the video does, not which version of Excel it uses, because the video is the same for both platform modes.
- Light and dark mode, mobile-first layout.
- Two addresses per page: Arabic at `/course/` and English at `/en/course/`. Both are prerendered in their own language with their own title, description and schema.org data, and each names the other with `hreflang` (Arabic as `x-default`). The language chip in the header is a real link to the twin page, so it works without JavaScript and a search engine can follow it; the visitor's last choice is remembered and brings them back to the English site.
- No account: all progress is stored in the browser (`localStorage`).
- Offline support is built but **switched off**. A student reported that pressing play on a lesson did nothing, and the service worker is the one thing in this build that could stand between the player and its video, so nothing registers it: no caching, no interception, every request goes to the network. `public/sw.js` stays in the repository, corrected so it never touches `/media/`, and `manifest.webmanifest` still makes the site installable where a browser allows it without a worker. It is switched back on only after playback is proven unaffected on a real device.
- Keyboard and screen reader: the first Tab reaches a skip link, a client-side navigation moves the focus to the new page and announces its title in a live region, links inside running text are underlined rather than told apart by colour alone, and the plan's calendar is a real grid with a header row. `tools/check-a11y.mjs` runs axe-core over every prerendered page in both languages and both themes and fails the build on anything it calls serious or critical.
- No analytics requests: the anonymous visit and lesson-view counter was removed with its dead Worker (the endpoint had returned 404 since at least 10 Dec), which is what the privacy page has always promised. Nothing on the site read those numbers.
- Pages are pre-rendered per route in both languages, with titles, descriptions, hreflang pairs and a sitemap that lists both.
- Search (`/search/` and `/en/search/`, `noindex`): a build-time index of every lesson section in both languages (`tools/build-search.mjs`, fetched only by the search page), folded in the browser so Arabic is matched the way a student types it (alef forms, ى and ة, Arabic-Indic digits, punctuation and diacritics), one result per lesson with the snippet around the match, the query kept in `?q=`, and `/` to reach the field. A result opens the lesson at the part that matched: the index keeps the id each heading carries, the link ends in `#part-3`, and the router waits for the lesson chunk before it scrolls, then keeps the part in the address bar so a copied link lands on the same place. A hit in the other language opens the lesson in that language. A synonym list (`src/data/searchSynonyms.ts`, one line per idea) bridges how students actually say the tools and how the lessons write them, so بيڤوت, بيفوت and شارت find PivotTable and Charts; a synonym finds a lesson but never outranks a lesson that uses the student's own word. `tools/check-search.mjs` types into the page in both languages and fails the build when the right lesson stops coming back.
- A not-found page of its own: a bad link says the page is not there, and a lesson that is built but not published yet says it is still coming and links to the course (`not_found_handling = "404-page"` in `wrangler.toml`).
- Optional newsletter sign-up (Buttondown).

## Tech

- React 19, TypeScript, Vite 8, Tailwind CSS 4.
- A prerender step that writes one static HTML file per route in each language, with the real markup inside it, so a lesson reads without JavaScript. The English page is built from the same components with the English strings and its internal links rewritten into `/en`, so nothing in it points back into the Arabic tree except the language switch.
- Every view lives in its own chunk (`src/views/loaders.ts`), so a visitor downloads the page they are on instead of the whole site: the main bundle went from 504 KB to 335 KB, and the home page adds 6 KB for its view. The page's own chunk is loaded before React mounts, so the prerendered markup is never replaced by a fallback; the rest is fetched on the first tap, not before. The prerender pass renders every route once to settle the lazy wrappers and then writes the real markup.
- Each lesson body lives in its own module under `src/data/lessons/` and loads only on that lesson's page. `src/data/lessonBody.ts` holds the loaders and a small cache; the prerender step fills the cache first so the server render stays synchronous, and `src/main.tsx` waits for the current lesson's chunk before it mounts, so the prerendered text never blinks away. Everything else in `content.ts` (titles, skills, quizzes, videos, sources) stays in the main bundle.
- Hosting: a Cloudflare Worker named `masar` that serves `./dist` as static assets (`wrangler.toml`), on the free plan.
- AI helper: a separate Cloudflare Worker named `masar-ai` on Workers AI. Its source is not in this repository.

## Build and run

```bash
npm install
npm run dev        # local dev server
npm run build      # checks videos, type-checks, builds, prerenders, then checks widths
npm run preview    # serve the production build locally
```

## Deploy

The `masar` Worker serves `./dist` (see `wrangler.toml`). Normal deploy is a push to `main`, which triggers a Cloudflare build; then check the live bundle hash. The build can fail now and then, and an empty commit retriggers it. Manual deploy of `./dist` with Wrangler also works. `public/_headers` sets the security headers and gives everything under `/assets` a one-year immutable cache, because Vite fingerprints those filenames; fonts get the same treatment because a font never changes under its own name, and brand marks, video posters and the lesson film get a month. The HTML keeps `must-revalidate` because it names the current hashes.

## Design system

The interface is built on one token block in `src/styles/design.css`: paper ground, hairline rules, one ink colour and one action colour. Gold appears only on the active step and in the mark. The palette swaps by editing the primitives at the top of that file, light and dark both.

- Type: IBM Plex Sans Arabic, self-hosted, with a fixed scale (`--text-caption` to `--text-display`).
  The eight files are cut down to the characters the site can show (`tools/subset-fonts.py`): every Arabic letter (the whole U+0600-06FF block, so a student's name on a certificate and an answer from the helper are covered), the Latin letters and the punctuation the pages write. A home page used to pull 259 KB of fonts on a phone and now pulls 146 KB, a lesson 214 KB down to 122 KB, with the rendering byte-identical: five pages photographed before and after the cut match pixel for pixel. `tools/check-fonts.mjs` runs at the end of the build and fails it when a prerendered page uses a character the fonts cannot draw, so a new lesson cannot quietly land in a fallback system font.
- Space and shape: one spacing scale, four radii, logical properties throughout so Arabic and English share one stylesheet.
- Components: ruled step rows, hairline panels, segmented switches, ruled tabs, callouts, and a deep teal ground for video and the profile header.
- No colour, radius or spacing value is written outside the token block.
- Every text pair is measured rather than assumed: an automated pass over six routes in both themes finds no text below WCAG AA. Muted captions use a darker ink token in light mode, and the profile is drawn entirely on these tokens, with the gold ring and gold pill gone and the XP line on its own solid token over the deep ground. The tick and cross inside a graded answer badge take the contrast token rather than white, so the mark stays legible on the bright success and danger fills in dark mode.

## Project layout

- `src/App.tsx`, `src/views/`: routes and pages (home, course, certificate, about, privacy, contact, corrections).
- `src/components/`: `Lesson`, `Drills`, `Profile`, `ProgressNotice`, `GoalCert` (weekly goal and certificate checklist), `ResumeCard`, `Helper` (AI chat), `Robot`, `Subscribe`, `TopBar`.
- `src/lib/`: `store` (progress in localStorage), `progcode` (progress code), `review` (review box, skills, progress file), `goal` (weekly goal), `cert` and `certImage`, `videos`, `i18n` and `strings`, `routes`.
- `src/data/content.ts`: lessons, quizzes, videos and sources. `src/data/lessons/l0.ts` to `l6.ts`: one lesson body each, loaded on demand. `src/data/lessonBody.ts`: the loaders and cache for those bodies. `src/data/drills.ts`: drills. `src/data/video-status.json`: build-time video check results.
- `src/styles/`: design and certificate styles.
- `public/`: fonts, icons, brand files and the practice datasets in `public/data`.
- `tools/`: `check-videos.mjs`, `prerender.mjs`, `build-search.mjs`, `check-widths.mjs`, `check-lang.mjs`, `check-offline.mjs`, `check-a11y.mjs`, `check-search.mjs`, `check-player.mjs`, `shots.sh`.
- `legacy-vanilla/`: the old plain JavaScript version, kept for reference.
- `AGENTS.md`: content rules for contributors.

## Content rules

- Say only what is verified. Every video and every Microsoft source must exist and match its title.
- Layout follows the content area instead of a hand-picked pixel width. Multi-column blocks use `repeat(auto-fit, minmax(min(100%, N), 1fr))` rather than a breakpoint per update, so a screen reflows where the space actually runs out. `tools/check-widths.mjs` runs at the end of `npm run build`: it drives a real headless Chrome at 1280, 1024, 768, 440, 390, 360 and 320 over every prerendered screen and fails the build on a sideways scroll, on any element that sticks out past the viewport, or on text clipped inside a box that is too small. Content inside a closed `<details>`, a hidden ancestor, a deliberately scrolling strip, or the 1px screen-reader-only class is skipped, because none of those is a layout bug. A view can also seed device state and drive the page before measuring, because a panel that only exists after the student acts is never reached by loading a page: the practice step is measured with a wrong answer and a hint showing, in both languages, at every width. `npm run check:lang` opens the built site in the same headless Chrome and drives the language switch both ways, then checks that every link on an English page stays in the English tree and that an English lesson loads in English on a direct URL; it runs at the end of `npm run build` too. `npm run check:offline` stops the local server under a loaded page and proves the lesson still reads and an unopened page shows the offline page; `npm run check:a11y` runs axe over every page in both themes. Both run at the end of `npm run build` too. `npm run check:widths` runs the width pass on its own; `--only=/en` checks the English pages alone and `--skip-en` the Arabic ones, which keeps a check of one language inside a couple of minutes.

- A formula or a comparison operator that sits inside an Arabic sentence is wrapped in a left-to-right isolate in the source, so the formula keeps its order and `>` and `<` are not mirrored. The isolate characters are invisible but they travel with a copy, so a copy listener strips them from the clipboard and a formula pasted into Excel stays a formula. English strings never carry them. The build fails on a new string that breaks either rule (`npm run check:bidi`).
- A lesson's walkthrough video goes on the site only once it is Public on the channel, never while it is still Unlisted.
- Lessons are tested on Excel for the web only when a real test was done. Until then no "tested on" label is shown.
- Free tools only. No payments, no new accounts, no personal data.
- The perfume dataset (kanchana1990, Kaggle, ODC-By 1.0) is hosted unmodified in `public/data` with attribution beside each download. Keep that attribution. Other datasets are linked, not hosted.

## Keeping this file current

Every change that ships updates this README in the same commit or right after: lesson count, features, tech and layout.
