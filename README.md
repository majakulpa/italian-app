# Italiano — Italian learning app

A single web app (React + Vite) that works in any browser on desktop or
mobile, and installs as a home-screen / desktop app (PWA) via
`vite-plugin-pwa`.

## Run it

```bash
npm install
npm run dev
```

Open the printed local URL. On your phone, connect to the same wifi and
visit your computer's local IP at the same port to test the mobile layout.

## Build for production / install as an app

```bash
npm run build
npm run preview
```

`npm run build` produces a `dist/` folder with the service worker and
manifest baked in. Deploy `dist/` to any static host (Vercel, Netlify,
Cloudflare Pages, GitHub Pages) over HTTPS — PWAs require HTTPS (localhost
is exempt for testing). Once deployed, visiting the URL on a phone shows
an "Add to Home Screen" / install prompt; on desktop Chrome/Edge, an
install icon appears in the address bar.

## Project structure

```
src/
  App.jsx                        App shell + the MODULES registry
  Dashboard.jsx                  La Città: the coverage headline, the five districts as a map, what each shut door is
                                  waiting on, and the one door to Casa
  shared/
    theme.js                     Colors, fonts, level accent colors — shared by all modules
    storage.js                   localStorage progress persistence (versioned + migrated), shared by all modules
    stats.js                     Reads that progress back across every module that keeps progress (dashboard and bench counts)
    srs.js                       Leitner scheduler: boxes, due dates, the review queue
    wordState.js                 The four word states (unseen/learning/known/solid), derived from the boxes
    coverage.js                  Frequency-weighted share of running Italian the learner would know, and the
                                  vocabulary bridge onto lexicon ranks (states, scheduler keys, traces)
    districts.js                 The five districts of the city map, their routes, and the locks that state their condition
    serialGate.js                The serial's seven-arm release gate — author-side, and it measures no Italian itself
    speech.js, SpeakButton.jsx   Pronunciation playback (browser SpeechSynthesis API)
    typedAnswer.js               Accent-tolerant matching for typed answers, and the shared-prefix arithmetic behind "where it went wrong"
    locatedFeedback.js           Judges a typed answer against the one that was wanted and says *where* it went wrong
    Verdict.jsx                  The card that renders one of those verdicts, shared by the two screens that produce them
    useThemeMode.js, ThemeToggle.jsx  Light/dark preference, stored and applied as `data-theme`
    useLevel.js, LevelNote.jsx   The one level the learner is on, chosen once in Casa
                                  (modules/casa/LevelRow.jsx) and read by vocab, grammar,
                                  stories and conversations — which used to ask separately
    TabBar.jsx                   The design's bottom tab bar — Home · Review, the two places worth a door from
                                  anywhere — which replaced the hamburger switcher
    PlaceName.jsx                The two names every door carries: the English heading, and the Italian one under it
    stations.jsx                 Which hub a station lives in, so a district's front doors are declared rather than listed in a test
    shuffle.js, Postmark.jsx, PerforatedDivider.jsx, TopBar.jsx, SessionSummary.jsx,
    LevelPicker.jsx, TicketCard.jsx, TranslationToggle.jsx, LiveStatus.jsx, AnswerMark.jsx, AnswerStatus.jsx
                                  Small presentational/utility pieces shared across modules
  data/
    vocab.js                     Vocabulary word lists (levels > categories > words)
    fondamentale.js              De Mauro's base vocabulary in rank order, with English + Polish glosses, and the ten fasce it is studied in
    grammar.js                   Grammar topics (levels > topics > explanation + drills)
    conversations.js             Guided dialogues (levels > dialogues > steps > options)
    stories.js                   Graded readers (levels > stories > paragraphs + questions)
    mappe.js                     Mappatura delle parole: suffix correspondences, their two roads, their notes, their false friends and their drills
    articoli.js                  Gli Articoli: the three strands, the rules behind them, and every item's Polish anchor
    falsiAmici.js                Falsi Amici: the pairs no suffix rule generates, and the map traps it reuses rather than copies
    serial.js                    Il Cinema's generated serial: the episodes that passed the release gate, and the seasons they sit in
    serial-reports/              One committed measurement report per episode, and the registry the screen reads them through
  modules/
    vocab/VocabModule.jsx              Flashcards + quiz UI (done)
    grammar/GrammarModule.jsx          Lesson (explanation) + drill UI (done)
    conversations/ConversationsModule.jsx  Chat-style guided dialogues (done)
    stories/StoriesModule.jsx          Reader + word glosses + comprehension quiz (done)
    stories/gloss.js                   Splits a paragraph into tappable glossed words — the
                                         serial reader's second caller
    cinema/CinemaModule.jsx            Il Cinema's hub — the graded readers and La Serie (done)
    cinema/halls.js                    The two halls as data, and the argument against a padlock
    serial/SerialModule.jsx            La Serie: the episode hub, and the paged reader (done)
    mappe/MappeModule.jsx              Suffix maps: the card that teaches one, and the typed drill (done)
    mappe/feedback.js                  Judges a typed answer and says *where* it went wrong
    articoli/ArticoliModule.jsx        The article strands: the card that teaches one, and the three-way gap drill (done)
    articoli/feedback.js               Judges an article choice and names the dimension it went wrong on
    falsiAmici/FalsiAmiciModule.jsx    The collection, and the drill that produces the Italian the lookalike is not (done)
    falsiAmici/feedback.js             Judges a typed answer and tells a near-miss from walking into the trap
    riserva/RiservaModule.jsx          The 2,000 as a grid in frequency order, and what each band of 200 is worth (done)
    riserva/WordDetail.jsx             One word: both glosses, where Polish splits it, and where it sits in the scheduler
    riserva/drill.js                   Which words a fascia hands you, and one entry as something to produce
    riserva/DrillRound.jsx             The typed round behind a fascia, and what it says at the end
    riserva/traces.js                  Where you met a word: the deck's example sentence, and the stories that glossed it
    officina/OfficinaModule.jsx        L'Officina's hub — the five benches, and the route into each (done)
    officina/benches.js                The benches as data, and the rule that a figure is measured or absent
    review/ReviewModule.jsx            La Piazza: the landing, and the typed review round (a route, not a MODULES entry)
    review/question.js                 Turns a due vocab word or grammar drill into something to produce
    review/week.js                     Which solid words come back inside the next seven days
public/
  manifest icons, favicon
vite.config.js              PWA config (manifest, service worker) + Vitest config
e2e/                        Playwright: the browser journeys and the WCAG AA sweep
                              (outside src/ — see "Browser tests" below for why)
playwright.config.js        Chromium at 375x812, a light and a dark project
```

## Tests

```bash
npm test          # run once
npm run test:watch
npm run test:coverage
```

Vitest + React Testing Library. Covers persistence and migration, the Leitner
scheduler, speech support detection, the module UI flows, and the data itself
— every gloss key has to occur in its own paragraph, every comprehension
answer has to be one of its options, and the level-bearing data files have to
agree on the ladder (see `*.test.js(x)` files next to the code they test).

`vite.config.js` excludes `.claude/` from test discovery. Agent worktrees live
at `.claude/worktrees/<name>` and each is a full checkout with its own copy of
the suite; git ignores a registered worktree automatically, so nothing warns
you, and vitest was collecting every branch's tests and running them against
this checkout's `node_modules` — 178 files and 488 failures on a green tree.

`npm run test:coverage` is gated at 100% statements/branches/functions/lines,
so uncovered code fails the run rather than sliding by. If a branch genuinely
isn't worth reaching, lower the threshold in `vite.config.js` deliberately
rather than deleting the block.

A test that can't fail is worth nothing, so anything load-bearing gets checked
against a deliberately broken build before it's trusted — break the rule, watch
the test go red, put it back.

## Browser tests (E2E + WCAG 2.1 AA)

```bash
npm run e2e          # Chromium, 375x812, light and dark
npm run e2e:ui       # the interactive runner
npm run e2e:report   # open the last HTML report
```

Playwright, in `e2e/` at the top level — deliberately **not** under `src/`,
for two reasons that both bite:

- Vitest's default `include` is `**/*.{test,spec}.?(c|m)[jt]s?(x)`, so
  `e2e/city.spec.js` would be collected by `npm test` and die on
  `import { test } from "@playwright/test"`. `vite.config.js` excludes
  `e2e/**` as the other half of that.
- The coverage gate's `include` is `src/**/*.{js,jsx}` at 100%. A helper
  under `src/` would need covering by a suite that cannot run it — the
  helpers only mean anything inside a browser.

**What it covers that jsdom cannot.** Three things, and the first is the
reason the suite exists:

1. **Real colour contrast.** jsdom has no paint, so axe's `color-contrast`
   rule can only ever return *incomplete* (`src/test/a11y.js` says so), and
   the arithmetic in `src/test/contrast.js` reads the hex values the design
   system *promises* — it proves a token has good contrast, never that a token
   was applied. In a browser the rule resolves the actual cascade. Verified by
   deleting `color: TOKENS.ink` from the La Città `h1`: the jsdom a11y sweep
   and the palette arithmetic both stayed green across 127 tests, and the
   browser sweep failed on the dark project alone with *insufficient color
   contrast of 1.26 (foreground color: #000000, background color: #14202a)* —
   which is the 1.27:1 La Riserva's legend actually shipped with.
   The gate has its own regression tests (`e2e/a11y.spec.js`, "The contrast
   gate itself"), because a gate that cannot fail is the state the jsdom suite
   is permanently in. They inject known-bad contrast at 2.29:1 into a real
   screen and assert the audit rejects it. One `color-contrast` incomplete is
   tolerated and only under a conjunction: the node must be `aria-hidden`
   (WCAG 1.4.3 exempts pure decoration, and Mappatura has eleven such
   separator glyphs) **and** axe must have declined it as non-text. The
   message key alone is not enough — `shortTextContent` is a measured failure
   being discarded, so exempting it on its own let a *visible* single
   character through at 2.29:1. That bug is what those tests exist to stop
   coming back.
2. **No fragment exemptions.** `src/test/a11y.js` has to disable `region`,
   `landmark-one-main`, `page-has-heading-one`, `html-has-lang` and
   `document-title` when it renders a module on its own. Every scan here is a
   whole real document served by vite, so all five run on every screen.
3. **The third palette.** `src/shared/theme.js` holds three sets of
   `--color-*` values: the base `:root`, the `@media (prefers-color-scheme:
   dark)` block, and the explicit `:root[data-theme="dark"]` /
   `[data-theme="light"]` blocks the Casa toggle writes. The two projects flip
   the media query; only a seeded `italiano:theme:v1` reaches the last two, so
   they get tests of their own. Keyboard access (SC 2.1.1) does too, since axe
   reports on markup rather than behaviour.

It runs against `npm run dev`, not the preview build: the PWA registers its
service worker with `registerType: "autoUpdate"`, which against a built target
can serve assets from a previous build, and `vite build` is already its own CI
step. Chromium only — `isSpeechSupported()` gates the `Listen` button and every
`SpeakButton` returns `null` without it, so control counts differ per engine
and a cross-browser matrix needs per-engine expectations written first.

The sweep covers every screen, including the four no journey spec walks —
Il Mercato and the Gli Articoli / La Riserva / Falsi Amici benches. La
Riserva is scanned whole, grid included: the `exclude` escape hatch
`src/test/a11y.js` documents exists because coverage instrumentation made
that scan expensive under jsdom, and a browser does not pay that, so this is
the place its 2,000 `aria-hidden` cells are checked as still hidden.

The suite is **additive**. `src/a11y.test.jsx`, `src/test/a11y.js` and
`src/test/contrast.js` are unchanged and still run under `npm test`.

On a pull request, CI runs it after the build and publishes the HTML report —
videos and axe JSON included — to `/italian-app/pr-N/e2e-report/`, then fails
the run if the suite failed. `main` never runs it at all: this repo lost four
deploys to silent cancellation and its publish path is left exactly as it is.

To add a module: create `src/modules/<name>/<Name>Module.jsx` exporting a
component that accepts an `onExit` prop (call it to return to the home
screen), add its data file under `src/data/` if needed, then register it in
the `MODULES` array in `src/App.jsx` with `ready: true`. Give it a matching
entry in `MODULE_STATS` (`src/shared/stats.js`) too, or its dashboard card
will have no progress to show — `stats.test.js` fails if the two lists
disagree.

That is the recipe for a screen that *counts* something. A screen that keeps
no progress of its own takes the other path, and taking the wrong one is how
you end up with a `MODULE_STATS` entry over keys nothing writes: leave it out
of both `MODULES` and `MODULE_STATS`, and register it as a station with
`module: null` and `view: true` instead — `benches.js:115-124` is the
argument. No station carries `view` today, so note that `OfficinaModule`
calls `bench.count(progress)` unconditionally and would need a guard.
`districts.test.js` enforces the fork from both sides — a routed station must
be either a module or an admitted view, and a view's route must not appear in
`MODULE_STATS`. A station inside a hub also needs no branch in `App.jsx`: the
hub dispatches its own, which is why `conversations`, `scenes`, `stories` and
`serial` are absent from App's switch entirely.

## CI and deploys

One workflow, `.github/workflows/deploy.yml`, is both the CI gate and the
deployer. On a **pull request** it runs, in order:

1. `npm ci`
2. `npm run test:coverage` — the whole vitest suite *with* the 100%
   thresholds in `vite.config.js`. Deliberately not `npm test`, which runs no
   coverage: the gate would then only ever fire on a machine where somebody
   remembered to type it.
3. `npx vite build --base=/italian-app/pr-N/`
4. `npx playwright install --with-deps chromium`
5. The browser suite — `npx playwright test`, including the axe WCAG 2.1 AA
   sweep, with its HTML report published to the preview
6. `scripts/check-no-secrets.mjs` over every file in `dist/`
7. Publish the preview to `/italian-app/pr-N/`

On **main** the same job runs minus steps 4, 5 and 6's preview path, and
publishes to the site root. It is triggered by `push`, by a daily cron
(`17 4 * * *`) so the site cannot silently sit on a stale commit for more than
a day, and by `workflow_dispatch`. `main` does not run the browser suite — see
the note at the end of the browser-tests section above.

A preview is deleted by the `cleanup` job when its pull request closes, and
`alert-stale-site` files a labelled GitHub issue if a deploy of `main` ever
fails, because a deploy that does not happen otherwise produces nothing to
notice.

### The gate is enforced in repo settings, not in this file

`main` is protected: merging needs a pull request and a green **`build`**
check, and the rule applies to admins too. That protection lives in GitHub's
branch-protection settings, so nothing in the repo shows it — which is why it
is written down here. If you rename the `build` job in `deploy.yml`, the
required check stops matching and every pull request becomes unmergeable until
the rule is renamed to match.

## What's built

Every module runs across five levels — A1, A2, B1, B2, C1 — with two
categories/dialogues/stories each, and four grammar topics.

- **Vocabulary** — 120 words with example sentences (greetings, family,
  travel, food, work, opinions, news & media, city & environment, idioms,
  bureaucracy), flashcard mode (flip, mark known/still learning),
  multiple-choice quiz mode with a missed-words review list, and a listening
  mode (hear the word via `SpeechSynthesis`, pick its meaning — no Italian
  text shown until you answer).
- **Grammar** — 20 topics, four per level, following the order a textbook
  would take them in. Verb forms carry the ladder: present tense of
  -are/-ere/-ire verbs, the irregulars (andare, fare, stare, venire), essere
  vs avere, modals, reflexives, passato prossimo, imperfetto against it,
  futuro, congiuntivo presente, condizionale, imperativo, periodo ipotetico,
  passato remoto and the pronominal verbs (farcela, andarsene, cavarsela).
  Around them the structural topics: noun/adjective agreement, articles,
  comparatives, direct/indirect/combined pronouns, and the passive with
  impersonal si. Each topic has a short explanation (conjugation table +
  bullet points + example sentences) and an 8-question fill-in-the-blank
  drill with a missed-items review list — 160 drills in all.
- **Conversations** — 10 guided dialogues (café, introductions, directions,
  restaurant, making plans, job interview, a broken boiler, disagreeing in a
  meeting, negotiating a contract, a debate over dinner). Each turn offers a
  more formal and a more casual way to say the same thing, with light
  feedback on the register — no wrong answers, just style. Chat transcript
  builds up turn by turn; a recap at the end tallies formal vs casual picks
  and re-lists your responses. A1–B1 dialogues run three turns, B2/C1 four.
- **La Serie** — Il Cinema's generated serial, and the second reader in the
  district. One episode so far: "L'uomo del martedì", four pages of a girl who
  sells cinema tickets on via Zamboni and the man who comes every Tuesday. It
  is not graded down to a level — it is *written against* `fondamentale.js`,
  and the committed report says what that bought: 503 content words, 98.4% of
  them built from the base 600, zero forms outside presente / passato prossimo
  / imperfetto, and three deliberate new words (`la sala`, `la luce`,
  `il buio`). Those three are marked where the prose spells them, open both
  glosses on a tap, and are listed together once the last page is read.

  Every figure on its card comes off `src/data/serial-reports/ep1.json`, and
  the gate holds it to that: arm 7 refuses an episode whose declared new words
  do not number exactly what the checker found off-lexicon, so the count the
  card prints cannot be a figure the author typed. There is no reading-time
  estimate and no padlock, and both absences are decisions — see roadmap
  item 6.
- **Stories** — 10 short original stories (a tourist's day in Rome and a
  Sicilian fairy tale; a missed train in Naples and a love story by letter;
  murder mysteries in Venice and in the Piedmont vineyards; a public-sector
  exam and a house on Lake Como; a manuscript thief in Florence and a
  reportage from an emptying village). Tenses are graded to match the
  grammar module — A1 in the present, A2 in the passato prossimo, B1 mixing
  imperfetto and passato prossimo, B2 adding congiuntivo and condizionale,
  C1 bringing in the passato remoto, the passive and impersonal si (one C1
  reader is literary, the other journalistic — register is a C1 skill too).
  The comprehension questions are in Italian at every level, A1 included —
  an A1 reader is asked `Come beve il caffè Marta?` — so the whole question
  block is marked `lang="it"`, options and all.
  The whole story scrolls on one page: each paragraph has
  a tap-to-reveal English translation and a pronounce button, and glossed
  words are underlined — tapping one opens a gloss bar at the bottom of the
  screen with its meaning. Three multiple-choice comprehension questions
  follow, each with an explanation, and finishing them marks the story done.
- **Mappatura delle parole** — suffix correspondences taught as rules rather than word lists,
  and the first workbench of L'Officina. Four maps so far — `-cja/-tion →
  -zione`, `-ity/-ość → -ità`, `-yczny/-ic → -ico`, `-ysta/-ist → -ista` —
  each a card that gives the Polish road first where it is the shorter one,
  the English road second, what the ending brings with it (gender, plural,
  stress, the honest exceptions) and the false friends the rule creates:
  `colazione` is a perfectly formed `-zione` noun meaning breakfast, and the
  Polish `kolacja` it came from is supper.

  The drill is **production** — you type the Italian, the app's first typed
  exercise — with accent-tolerant matching in `src/shared/typedAnswer.js`, so
  `possibilita` is accepted and then spelled back to you as `possibilità`. A
  wrong answer is *located, not solved*: the feedback says whether the ending
  landed, how far the answer stayed on track, and — on the items where the map
  itself is what fails — that the rule was applied correctly and the rule is
  the problem. Only a spent second attempt reveals anything. A right answer
  names the sub-patterns nobody taught, like Latin's `ct → tt` in
  `aktywność → attività`.

  Mappatura delle parole deliberately sits outside the Leitner queue; the reasoning is
  beside its `scheduled: false` flag in `src/shared/stats.js`. It is reached
  from the L'Officina hub.
- **Gli Articoli** — the permanent strand, and L'Officina's third workbench.
  The one part of Italian where *neither* of the learner's languages helps:
  Polish has no articles at all, and English has them and drops them in
  exactly the places Italian keeps them — `Bevo il caffè` is *I drink coffee*.
  Sequenced the way design screen 12's own footer states it, determinativo →
  indeterminativo → preposizioni articolate, which is a teaching order rather
  than an authoring one: a fused preposition is a definite article welded onto
  a preposition, so there is nothing to fuse until the first strand is yours.
  Sixteen sentences with a gap in them and three options each, and one of the
  three can be the zero article, because `Sono medico` and `ho fame` and
  `abito in centro` are real answers.

  Every item carries a **Polish anchor**, per PLAN's "Polish is a first-class
  layer". It is per item rather than per rule because the useful thing is
  never "Polish has no articles" in the abstract — it is that `imienia
  dziewczyny` is a genitive doing the whole job of `della`, that `klucz` is
  masculine where `la chiave` is not, and that `Jestem lekarką` is the one
  case in the set where Polish beats English outright and the instinct to
  leave the gap empty is the right one.

  A wrong answer is **located, not solved**, the same as Mappatura delle parole — but three
  buttons cannot be located the way an infinite answer space can, so a verdict
  names the *dimension* and never the answer: both words right and Italian
  joins them, an article where Italian wants none, an empty gap where Italian
  wants one, the right kind but the wrong shape, or the wrong kind entirely.
  The rule and the Polish card stay shut until the item does, because naming
  the rule for an item whose answer is `lo` *is* the answer. Like Mappatura delle parole it
  sits outside the Leitner queue, and for a different reason — the queue would
  accept it, and would answer a wrong pick by revealing the right one on the
  spot, which is the weakest feedback shape available and the exact thing this
  bench replaces. The reasoning is beside its `scheduled: false` flag in
  `src/shared/stats.js`.

- **La Riserva** — the reservoir made physical, and L'Officina's last open
  bench. One cell per word of the base vocabulary in frequency order, with
  `essere` in the top-left corner, coloured by how well each is known. The
  order is what makes it worth drawing: the corner is worth hundreds of times
  more running text than the far end, so the gradient that forms is the shape
  of progress rather than a bar filling up. Underneath, the ten *fasce* of 200,
  each saying what it is worth in coverage points — the first band alone
  carries more of a page than the last five together.

  **It has a verb.** Opening a *fascia* offers a typed production round over
  the entries it holds — the English gloss and the Polish one, and you write
  the Italian — in frequency order, capped at twenty a sitting. The answers go
  through `reviewItem` like every other graded answer in the app, under
  `riserva:` keys of their own, so one write puts a word in the Leitner queue
  and in the coverage figure at the same time. A word is offered here once:
  this bench meets it, and La Piazza is what brings it back.

  That is what first raised the coverage ceiling from **1.6%** — to 66.1% on
  the 300 entries it shipped with, and **73.3%** on the 600 there are now. See
  Coverage below.

  A wrong answer is **located, not solved**, judged by the very code La Piazza
  judges with (`src/shared/locatedFeedback.js`, which moved out of
  `modules/review/` when this became its second caller). Both glosses are
  shown, every sense, exactly as `fondamentale.js` writes them: 152 of the
  600 entries split in Polish, the file cannot say whether a split is
  two senses or two aspects, and going gloss → Italian a split is extra
  evidence for one answer rather than ambiguity between two.

  **It shows no percentage**, and that is a decision rather than an omission.
  A share of running text reads like a share of the language and the two
  diverge worst where a beginner is standing: a learner with a hundred words
  has 54.5% coverage and cannot read a menu. Both are true and only the second
  is about her. The percentage stays on the city map, labelled as what it is.

  It also distinguishes a rank with **no word written down yet** from one the
  learner has not met — a claim about the file against a claim about her — so
  the lexicon being 600 of a 2,000 target is visible on the grid instead of
  reading as 1,400 words she failed to learn. The drill keeps that
  distinction: a band with no word behind its ranks offers no round rather
  than a drill of nothing, and a band whose words have all been met says so
  instead. And the grid is a picture, not
  two thousand buttons: it is `aria-hidden` with its facts given as text, and
  the ten bands are the real controls, because two thousand focusable cells is
  a trap rather than a tab order.

- **Falsi Amici** — L'Officina's fourth workbench, and the one that fills up
  rather than being finished. A false friend is a real Italian word whose
  lookalike in Polish or English means something else, and the collection has
  two sources: the traps each map in `src/data/mappe.js` already declares —
  reused, never copied, so `colazione` cannot drift into meaning two things in
  two files — and the pairs no suffix rule can generate, where Latin handed the
  same word to both languages and the two took it in different directions.
  `firma` is a signature and a Polish *firma* is a company; `droga` is a drug
  and a Polish *droga* is a road; `divano` is a sofa and a Polish *dywan* is a
  carpet.

  What was missing until now was not the words but the **memory**: Mappatura delle parole has
  always drawn its traps on the card and always produced a distinct `trap`
  verdict when you typed one, and then forgotten it. That verdict is now a
  write, so walking into `colazione` in a mapping drill and typing it on this
  bench are the same event through the same key. Only a real word with a slid
  meaning is collected — Mappatura delle parole's other three trap drills bait with `citità`,
  `musico` and `psichiatrista`, which are the rule overreaching onto things
  that are not words, and that is a different lesson.

  Storage keeps two facts per trap and not one, in separate namespaces: the
  drill's own grade, like every other module's, and whether it has ever caught
  you. The bench counts the second — the design's card reads `12 presi`,
  *taken*, not solved — and the caught mark is never cleared, because getting
  the word right afterwards is progress but it does not un-happen the catch,
  and a collection that quietly empties itself is not one.
- **Coverage** — the headline figure, and the one number the app wants you to
  care about: what share of running Italian you could now follow.
  `src/data/fondamentale.js` holds De Mauro's base vocabulary in frequency
  order with English *and* Polish glosses (600 of a 2,000 target so far);
  `src/shared/coverage.js` weights each word by 1/rank, Zipf-style, normalised
  so the whole 2,000 comes to 86% of running text. That weighting is the whole
  point — counted flat, memorising the back half of the list would claim half
  of Italian; weighted, it claims about a tenth, which is the truth. A word
  counts once it is `known` or `solid`, meaning Leitner box 3 or above.
  `coverageBands` splits the reservoir into ten bands of 200 for the screen
  that will draw it.

  The figure is capped by the content that ships, and where the cap sits is
  worth knowing before reading anything into it. It used to be very low:
  coverage learned that a word was known from one place, the vocabulary
  module's 120 words, and just 20 of those were in the base 2,000 when the
  list was 300 long (34 are now) — so mastering every word, drill, dialogue
  and story in the app read **1.6%** and **20 / 2000 solid**, and nothing
  could move it.

  La Riserva's drill widened the bridge. Every entry in `fondamentale.js` is a
  unit of its own now, so the ceiling is the worth of the ranks that have a
  word behind them — **73.3%** and **600 / 2000 solid**, which is what the
  weighting predicts, arriving from the other side: the top 300 words are
  worth about two thirds of running text (66.1%), and the second 300 add about
  seven points more. `coverage.test.js` pins it so it
  cannot move, or fail to move, unnoticed. 600 is also the list Il Cinema's
  generated serial is written against: episode 1 is measured at 98.4%
  lexicon-only coverage over exactly those entries, which is what lets it ship
  with three declared new words rather than a glossary. That measurement is a
  gate on the *writing* — nothing gates the learner on reaching 600 solid, and
  `shared/districts.js` says why the padlock the design drew is not there.

  What is left under the cap is the honest bottleneck: 1,400 ranks have no
  word to drill. Raising it past 73.3% is a content job — accurate entries
  with English and Polish glosses — and no longer an engineering one.
- **Word states** — a word is `unseen`, `learning` (boxes 1–2), `known`
  (boxes 3–4) or `solid` (the top box, reached by answering right at the end of
  box 4's 7-day interval). All four are derived from the Leitner box in
  `src/shared/wordState.js`, never stored: `srs.js` writes the box and the
  status together, so a stored state would just be the first copy to go stale.
  There is no `met` state: reading a story glosses a word but writes no word
  status, so a fifth state for "seen in input, never recalled" would be one no
  code path could produce. It comes back when stories get a word-level write.
- **Dashboard** — the home screen reads that progress back as **La Città**: a
  coverage headline with the solid-word count beside it, and the five
  districts drawn as a map with a real fraction on each tile. It replaced a
  ladder of A1–C1 roundels and four module cards; the ladder went because its
  per-level percentage was the "% complete" figure — content consumed — that
  the coverage headline exists to replace. Read-only, and it re-reads storage
  every time you come back from a module. `src/shared/stats.js` is the only place that counts: its registry
  reuses the same key builders the modules write with, so a module card can't
  drift from what that module considers done. Note that "done" on a module
  card and "known" in the coverage band are deliberately different bars — a
  card counts the stored `known` status, which `reviewItem` writes on the
  first correct answer (box 2), while coverage waits for box 3. Answer a word
  right once and the Vocabulary card reads `1 / 120` while coverage still
  reads `0%`. The card is measuring what you have worked through; coverage is
  measuring what would survive a gap. The per-level
  percentages average the four modules rather than pooling every unit —
  otherwise vocabulary's 120 words would swamp the other three.
- **La Piazza** — the review district, and design screen 18: the screen the
  design calls "the most important interaction in the app: a wrong answer gets
  *located*, never solved". It used to be the opposite — four options, a red
  cross, and the answer painted green on the spot — and that was the stated
  reason two of L'Officina's benches stayed out of the Leitner queue rather
  than be answered that way.

  It **types** now. A grammar item already carries a gapped sentence and one
  answer, so the gap is the question and its authored options are never drawn.
  A vocabulary word is asked by its English gloss, with its own example
  sentence gapped out underneath as disambiguating context — "well / good"
  narrows to `bene` once you can see `Sto ___, grazie.` Twelve of the 120
  words don't appear in their own example verbatim, because the lemma is
  inflected across the sentence (`scadere` in *scade*, `farsi in quattro` in
  *Si è fatta in quattro*), and those get the gloss alone rather than a
  guessed span cut out of the wrong place. `question.test.js` pins exactly
  which twelve, so a new word that silently fails to gap is a test failure.

  A wrong answer is **located, not solved**, the same as Mappatura delle
  parole and Gli Articoli, and `src/shared/locatedFeedback.js` does the
  judging: it says the typed
  form is one of the *other* forms this item was written with, or that the
  word is right up to its last letters, or how far a shared prefix got, or —
  where there is nothing to locate — that plainly, rather than inventing a
  place. An empty box is not an attempt. Two goes, then `Show me`, which the
  design draws as a deliberate second choice and which is drawn as one here.

  Grading stays as binary as `srs.js` is — no ease factors, no sixth box.
  What changed is the bar: **only a first-attempt correct answer promotes**,
  because a right answer on the second go came after the app said where to
  look, and "show me" is wrong by definition. An accent left off still counts
  as correct: that is a spelling slip rather than a failed retrieval, and the
  spelling is shown back all the same.

  The landing screen refuses one figure the design draws. Screen 18 warns
  that *14 words leave "solid" if you don't review them by Thursday*, and
  that sentence would be false here: `srs.js` has no decay, so an unreviewed
  top-box item stays in the top box and simply goes overdue. Nothing leaves
  solid by neglect, and inventing a penalty to manufacture urgency is the
  streak by another name. The card states the fact underneath it instead —
  which solid words come back inside the next seven days — or says nothing
  at all when that is zero.

- **Spaced repetition** — a five-box Leitner scheduler over vocabulary,
  grammar and the base vocabulary. Getting an item right promotes it one box and pushes it further out
  (same day, 1, 3, 7, 21 days); getting it wrong drops it straight back to box
  1 whatever box it was in. Every vocabulary, grammar and Riserva answer goes
  through `reviewItem` in `src/shared/srs.js`, so ordinary study feeds the
  queue without any extra step. When something is due the dashboard shows a
  La Piazza tile with a count on it, and opening it starts one mixed session (capped at 20 items,
  most overdue first) drawing from all three. Conversations and stories are
  deliberately out of it: a dialogue has no wrong answer by design, and a story
  is read rather than drilled. Each of L'Officina's other benches states its
  own reason beside its `scheduled: false` flag in `src/shared/stats.js`. Schedule data lives in its own `progress.schedule`
  map, so a save from before the scheduler existed loads unchanged — those
  items simply count as due the first time round.

  One thing the scheduler deliberately does *not* do is decay. An item that
  reaches the top box and is never answered again stays in the top box; it
  just goes overdue. Nothing falls out of "solid" for being late, which is
  why La Piazza states what is coming back rather than what is about to be
  lost.
- **Persistence** — progress (`localStorage`) survives a reload: known/
  mastered words, drill items, completed dialogues and finished stories,
  shared across modules. The blob is versioned and migrated on load, so a
  save written by an older build keeps everything it earned.

  There is deliberately no streak. Hours logged and days-in-a-row correlated
  with almost nothing in the evidence review, and a metric that rewards
  showing up rather than knowing more is a metric this app shouldn't optimise.
- **Pronunciation** — speaker icons next to Italian text play it aloud via
  the browser's `SpeechSynthesis` API.
- **Accessibility** — the app targets WCAG 2.1 AA, and the suite holds it
  there. See the section below for what that means in practice and where each
  half is checked.

## Roadmap — suggested order for Claude Code

1. **Recorded audio** — the `SpeechSynthesis` pronunciation is in place;
   a recorded-audio pack would be a quality upgrade later.
2. **More stories** — the reader takes any number per level; adding a story
   is one object in `src/data/stories.js`, no UI work.
3. **Due items first inside decks** — the scheduler is in place but the
   flashcard and drill sessions still shuffle a whole category. Ordering each
   deck by what's due would make every session, not just Review, benefit from
   it.
4. **Typed recall / production, everywhere else** — Mappatura delle parole,
   La Piazza and La Riserva all type now, and `src/shared/typedAnswer.js` and
   `src/shared/locatedFeedback.js` are the reusable halves of it. The
   vocabulary and grammar sessions themselves are still recognition.
5. **Bringing the rest of the benches into the queue** — La Riserva went in
   first (a base-vocabulary entry is a lexical item, which is what a Leitner
   box schedules), then Gli Articoli, once the queue learned a second question
   shape: three authored buttons beside the typed box. Words met in a scene are
   in too, under `scene:` keys. What is left is not work but an argument, and
   it is the same one for Mappatura delle parole and Falsi Amici: a suffix rule
   is not a lexical item, and a trap is a collision rather than a word you are
   trying to remember. Each `scheduled: false` in `src/shared/stats.js` says
   which it is.
6. **Il Cinema — the generated serial.** The release gate ships and so does
   episode 1: `src/data/serial.js` holds "L'uomo del martedì", 503 content
   words at **98.4%** lexicon-only coverage against the real 600 in
   `src/data/fondamentale.js`, zero forms outside presente / passato prossimo /
   imperfetto, three declared new words. Every one of those figures was
   produced by the offline Python checker in `research/gen-experiment/` and is
   committed in `src/data/serial-reports/ep1.json`; `src/shared/serialGate.js`
   measures no Italian and only holds the prose to its own measurement, byte
   for byte — including the two figures the episode card prints, which is why
   the gate type-checks `contentWords` it never reads and pins the declared
   new-word count against `offLexiconLemmas`.

   Note the figure, because the experiment's headline **97.2% is not it**. That
   was measured against an OpenSubtitles proxy lexicon whose own README admits
   it has no `tavolo`, `letto`, `sedia` or `porta`; against our 600 the
   experiment's certified text scores 92.9%, which is *below* the gate's floor.
   The constrained-writing claim survives — it just has to be re-earned per
   episode against the list we actually teach.

   **The reading screen ships now** (design screens 13–15), and with it Il
   Cinema becomes a hub: the district holds two halls, the ten graded readers
   and **La Serie**. The episode hub states the figures off the committed
   report — 503 content words, 98.4% built from the base 600, three new words —
   and no reading time, which `serial.js` refuses as unmeasurable. The reader
   shows one page at a time, marks the three declared words where the prose
   spells them, and opens both glosses on a tap; the last page lists all three.

   **There is no padlock on it**, and that is the ruling rather than an
   omission. The gate the serial has is author-side and has already passed; a
   learner-side threshold would be a fresh unmeasured pacing guess of exactly
   the kind `districts.js` and `benches.js` each refused once already — and the
   design's own "600 solid words" was measured against a proxy lexicon that
   scores our prose at 92.9%. Where a padlock would have gone, the card states
   `COVERAGE_FLOOR` instead.

   What the reader deliberately does **not** do is bank the episode's declared
   words into the Leitner queue (`scheduled: false` in `shared/stats.js`).
   Design screen 17 draws that harvest and promises the words come back in a
   day, then three, then a week — a promise that needs item 5's argument
   settled first, because meeting a word in a sentence is recognition and the
   box schedules production. The end-of-episode list says what the words were
   and claims nothing about when they return. Screens 16–17 — playing a scene
   as a character, and the harvest — stay unbuilt for the same reason.
7. **More scenes, and the districts behind them** — Il Mercato has three and
   all four phases work. Another scene is one object in `src/data/scenes.js`
   plus a language review; another district is a row in `districts.js` and a
   hub. Neither needs engineering. What they must not get is a padlock with a
   number nobody measured.

## Accessibility

The target is WCAG 2.1 Level AA, checked two ways because no single tool
covers it:

- **Structure** — `src/a11y.test.jsx` runs axe-core (WCAG 2.1 A + AA rule
  set) over every screen the app can be in: the dashboard, the tab bar over a
  module, each module's home, lesson, drill/quiz and summary, the story reader
  with a gloss open, and a review session. `src/test/a11y.js` is the runner; a
  failure prints the rule, the offending markup and axe's own fix advice.
- **Colour** — jsdom has no paint, so axe can only ever report contrast as
  "incomplete". `src/shared/theme.test.js` narrows that gap arithmetically:
  it parses the hex values out of `THEME_STYLE`, resolves the same
  `color-mix()` tints the components ask for, and checks every pairing the
  design system promises — text on each surface (4.5:1), white on a level
  fill, feedback text on its tinted background, and control boundaries
  (3:1, SC 1.4.11). `src/test/contrast.js` holds the maths.

  **It narrows the gap rather than closing it, and the difference is worth
  knowing.** Those checks prove a *token* has good contrast. They cannot see
  that no token was applied. La Riserva's legend shipped with rows that set no
  `color` at all, so every label inherited the browser default of black —
  18.6:1 on the light ground and 1.27:1 on the dark one — while the token
  checks passed, axe reported nothing, and 1,336 tests stayed green. jsdom
  computes no cascade for inherited colour, so nothing in the suite could have
  caught it.

  What catches this class of bug is opening the running app and measuring the
  rendered page, in both themes. That is why CLAUDE.md asks for a browser pass
  on any UI change, and it is not a formality: an unset colour is invisible to
  every automated check this repo has.

What that translated into in the app:

- `TOKENS.controlLine` is a second hairline, dark enough to clear 3:1 against
  every surface, used for anything you can click — answer options, the
  flashcard, module cards, the level picker, the menu and theme buttons.
  `TOKENS.line` stays as-is for decorative rules (table borders, perforations,
  dividers). An answered option swaps its boundary for `malachiteDeep` /
  `corolloDeep` rather than the fill accents, which only manage 2.5:1 on the
  dark card.
- Answer feedback is never colour alone: `shared/AnswerMark.jsx` pairs the
  tick/cross with visually hidden text, and `shared/AnswerStatus.jsx` is a
  `role="status"` live region that speaks the result after each answer
  (SC 4.1.3), since answering repaints the options without moving focus.

  `AnswerStatus` renders the answer as its own element rather than
  interpolating it into the sentence, and takes its language from the caller.
  It used to build one string — `Not quite. The answer is ${answer}.` — so an
  Italian answer was read with English phonetics (SC 3.1.2), and `lang` marks
  elements, not substrings. The language is per caller rather than defaulted
  to Italian because the answer is not always Italian: the grammar drill and
  the story questions pass an Italian form, the vocabulary quiz passes
  `word.en`. Defaulting to `it` would mispronounce every vocabulary answer —
  the same defect pointed the other way.

- **Focus survives an advance.** Every graded screen moves focus deliberately
  when the control that was just pressed disappears, because otherwise it
  falls to `<body>` and a keyboard learner re-tabs from the top for every
  question while a screen reader is told nothing about the new item. Where
  the screen keeps one control mounted across the transition (the typed
  benches) it refocuses that; where the answer *is* the control (the quizzes
  and drills) it focuses the new prompt, which sits immediately before the
  options in tab order. The landing place is argued in a comment on each
  screen, because it differs: a deck focuses the word, a chat focuses the new
  line from the other speaker, and the listening round focuses the replay
  button, since rendering the word there would answer the question.
  `SessionSummary` takes focus onto its own title, which covers the last
  advance in all four modules at once.
  The story reader's word gloss has the same problem and the same answer:
  tapping a glossed word opens a bar at the bottom of the screen without
  moving focus, so `GlossAnnouncer` in `StoriesModule.jsx` reads the word
  and its meaning out. Both go through `shared/LiveStatus.jsx`, which is
  where the rule lives: the region stays mounted and starts empty. A region
  that appears with its text already inside has no change of contents to
  report, and whether it gets announced at all then depends on the
  AT/browser pair — some announce it, some say nothing. Mounted first and
  filled later is the only shape that works everywhere. The visible gloss
  bar is a labelled `group` and carries no live role, so the gloss is
  announced once rather than twice.

  Only the gloss headword is marked `lang="it"`. Roughly a fifth of the
  meanings in `data/stories.js` end in a parenthetical, and those mix
  Italian lemmas (`arrives (arrivare)`) with English clarifications
  (`window (of a vehicle)`), so the markup can't tell them apart — marking
  the lemma needs its own data field first.
- Italian inside an English page is marked `lang="it"` — words, examples,
  conjugation tables, drill prompts and options, dialogue lines, story
  paragraphs and glosses (SC 3.1.2). Without it a screen reader reads *gli*
  and *ciao* with English phonetics. `SessionSummary` takes a `missedLang`
  prop rather than assuming: a story's A1 comprehension answer is English.
- Every control is a real `<button>`. The grammar drill and conversation
  options used to be `div`s with `role="button"` wrapped around further
  buttons (a speaker, a translation toggle) — nested interactive controls,
  which axe flags and screen readers announce unpredictably. The flashcard's
  "tap to reveal" is a button too; before, flipping a card needed a mouse.
- `SR_ONLY` in `src/shared/theme.js` is the visually-hidden style those
  pieces share, and the app shell wraps its content in a `<main>` landmark.

## Every door says two things

The city's places are Italian — L'Officina, Il Cantiere, La Piazza — and that
was the whole of what a learner saw. Thirteen Italian proper names stood
between her and the lesson, and none of them said what was behind it: `Il
Cantiere` is grammar, `La Riserva` is the word list, `La Piazza` is review,
and there is no way to know that from the name.

So every navigation label now **leads with a plain English noun and keeps the
Italian underneath as a subtitle**:

```
┌──────────────────┐
│  🔧              │
│  Words           │   ← the heading, English, NO lang attribute
│  L'Officina      │   ← the subtitle, lang="it"
│  34 / 600 words  │
└──────────────────┘
```

Three things make that a rule rather than a style:

- **The registries carry both.** `name` in `shared/districts.js`,
  `modules/officina/benches.js` and `modules/mercato/stalls.js` is the English
  noun and never carries `lang`; `italian` is the subtitle and always renders
  inside `lang="it"`. There is no `lang` field any more — a flag meaning "this
  string is Italian" can only be wrong once the string is English, and axe
  cannot check it either way (`src/a11y.test.jsx` records that). Position says
  it instead, and `districts.test.js` asserts the flag has not come back.
- **The subtitle keeps the heading's ink, at full strength.**
  `shared/PlaceName.jsx` takes the colour as an argument rather than
  inheriting or defaulting it, because the surface under a bench card is a
  flat accent fill and `CITY_ACCENTS` pairs exactly one ink with each. It is
  told apart by size, weight and letter-spacing — never `opacity`, never
  `TOKENS.inkSoft`, which is paired with the page and not with grape or lemon.
  This is the 1.27:1 bug the accessibility section above tells the story of,
  and the reason this is a component rather than a span at each call site.
- **The accessible name is the pair.** A tile, a bench card and a stall card
  are each one button, so pressing "L'Officina" is now pressing "Words
  L'Officina". That composition is kept rather than papered over with an
  `aria-label` of the English alone: WCAG 3.1.2 asks for a foreign phrase to
  be *marked*, not removed. Every matcher in the suite names both halves, in
  order — a matcher on "Words" alone would keep passing if the Italian
  vanished, which is the one regression this layout can cause.

Two surfaces take the English alone. The **tab bar** cannot afford two lines:
they would fill the 44px target that WCAG 2.5.5 asks for, and the way out of
that is a taller bar — which is `TAB_BAR_HEIGHT`, the figure `<main>` pads
itself out over (once, in `App.jsx`) and the one the docked gloss bars of La Serie
and Le Storie sit on. And a **back
link** is one inline line, so it says where it goes — `← Words` — and leaves
the Italian to the heading it lands on.

## Design notes

Colors, fonts, and per-level accent colors live in `src/shared/theme.js`
— keep new modules pulling from there so the app stays visually
consistent (postmark badges, warm paper background, Fraunces for
headings/Italian text, Inter for UI, IBM Plex Mono for small labels).

Level accents read as metro lines: A1 blue, A2 red, B1 green, B2 purple,
C1 teal. Adding a level means adding its `--color-*` pair to `THEME_STYLE`
(the base `:root` **and** all three override blocks) plus an entry in
`LEVEL_ACCENTS` — the data files only spread what's already there.
