// The shared fixture every browser spec uses, plus the navigation helpers
// that get a page from "/" to a screen.
//
// WHY e2e/ IS NOT UNDER src/
//
// Two reasons, both of which bite:
//
//  1. Vitest's default `include` is **/*.{test,spec}.?(c|m)[jt]s?(x), so
//     `src/.../city.spec.js` would be collected by `npm test` and die on
//     `import { test } from "@playwright/test"`. vite.config.js excludes
//     `e2e/**` as the other half of this.
//  2. The coverage gate's `include` is `src/**/*.{js,jsx}` at 100% on all
//     four metrics. Helpers living under src/ would have to be covered by
//     the jsdom suite, which cannot run them — they only mean anything
//     inside a browser.
//
// THE APP HAS NO ROUTER. Screens are React state inside one page (see the
// comment at the top of .github/workflows/deploy.yml), so every journey
// starts at "/" and clicks. There is no URL to deep-link to.
import { test as base, expect } from "@playwright/test";

// The four localStorage slots the app owns, exactly as src/shared/storage.js
// writes them: KEY (:27), COVERAGE_HISTORY_KEY (:338), THEME_KEY (:401) and
// CHOSEN_LEVEL_KEY (:442). "progress" is deliberately still :v1 — the shape
// inside it is versioned by its own `version` field.
//
// `level` replaced a per-module `italiano:last-level:v1`: the four modules
// each asked which level you were on and one of them remembered, and they
// share one chosen level now (storage.js's note, and shared/useLevel.js).
// Every key here is cleared once per test below, so a level chosen in the
// Casa spec cannot leak into the vocabulary one.
export const STORAGE_KEYS = {
  progress: "italiano:progress:v1",
  coverageHistory: "italiano:coverage-history:v1",
  theme: "italiano:theme:v1",
  level: "italiano:level:v1",
};

// sessionStorage marker for "this test's first document". See the STORAGE
// block below.
const FIRST_LOAD_SENTINEL = "__italiano_e2e_bootstrapped__";

export const test = base.extend({
  page: async ({ page }, use) => {
    // ---- 1. DETERMINISM -------------------------------------------------
    // One source of randomness feeds every shuffled screen in the app:
    // Math.random() inside shuffle() (src/shared/shuffle.js:4). It decides
    // deck order and quiz question order (VocabModule.jsx:176, 365-367),
    // the distractor pick and option order in the grammar drill
    // (GrammarModule.jsx:279, 281), the story comprehension options
    // (StoriesModule.jsx:319) and the review queue (srs.js:182).
    //
    // 0.99 is the same stub src/a11y.test.jsx:71 uses, so the jsdom suite and
    // this one see the same ordering and a selector that works in one works
    // in the other. Mappatura, Gli Articoli and La Riserva walk authored
    // order and need no stub at all — which is why Mappatura, not one of the
    // shuffled screens, carries the typed-drill spec.
    await page.addInitScript(() => {
      Math.random = () => 0.99;
    });

    // ---- 2. STORAGE -----------------------------------------------------
    // Clean once per TEST, not once per document load, and the difference is
    // not academic: addInitScript runs before EVERY navigation, so a version
    // of this that cleared unconditionally wiped the app's own storage on
    // page.reload() as well. The Casa spec caught it — the theme choice it
    // had just made read back empty after a reload, because the harness had
    // deleted it, not because the app failed to persist it. A fixture that
    // makes reload-persistence untestable hides exactly the class of bug a
    // PWA suite is for.
    //
    // The sentinel lives in sessionStorage because that survives a reload and
    // dies with the tab, which is the lifetime wanted. Playwright gives each
    // test a fresh context, so every test gets a fresh sentinel.
    //
    // It also publishes window.__italianoE2EFirstLoad for ./seed.js: a seed
    // has to land on the first document and then stop, or re-running it on a
    // reload would overwrite whatever the app had written since. Init scripts
    // run in registration order within one document, and this one is
    // registered before any spec's seed, so the flag is always set by the
    // time a seed reads it.
    await page.addInitScript(
      ([keys, sentinel]) => {
        try {
          if (sessionStorage.getItem(sentinel)) return;
          sessionStorage.setItem(sentinel, "1");
          window.__italianoE2EFirstLoad = true;
          for (const key of keys) localStorage.removeItem(key);
        } catch {
          // storage unavailable — the app handles that too
        }
      },
      [Object.values(STORAGE_KEYS), FIRST_LOAD_SENTINEL],
    );

    // ---- 3. FONTS -------------------------------------------------------
    // src/shared/theme.js:14-16 is an @import of fonts.googleapis.com,
    // injected as a <style> on every load (App.jsx:90). Left alone that is a
    // cross-origin request per test and a layout shift when the font swaps
    // in — both of which turn a timing-sensitive assertion into a coin flip.
    // Aborted here, the whole suite needs no network at all.
    //
    // This does NOT weaken the contrast audit: the font never carried the
    // colour, and axe measures the computed colour of whatever glyphs are
    // painted. Nor does it move the large-text threshold — axe reads the
    // DECLARED font-size (axe.js:31549), so substituting the family cannot
    // change which threshold a node is judged against. (An earlier version of
    // this comment claimed the fallback made the thresholds "stricter". That
    // was a non-sequitur and is gone.)
    //
    // Two visible consequences, and both are this fixture's own doing rather
    // than the app's. Measured over a full run, 90 page loads:
    //
    //   - 182 failed requests, every one this same URL with
    //     net::ERR_FAILED: one per page load for the document's own
    //     stylesheet, and 92 more from axe's CSS preload XHR.
    //   - 92 console warnings, "Couldn't load preload assets:", from axe's
    //     own preload catch (axe-core/axe.js:34176) — the other half of
    //     those same aborted XHRs.
    //
    // Nothing else: no app errors, no React warnings, no unhandled
    // rejections, no pageerror events. So a console message in a run that is
    // neither this font URL nor that axe warning is a real one.
    //
    // src/test/a11y.js passes `preload: false` to silence the axe half under
    // jsdom. Deliberately NOT done here: in a browser the preload is how axe
    // resolves cross-origin stylesheet rules, and turning it off to quieten a
    // warning would narrow what the contrast rule can see. Nothing in this
    // app paints from a cross-origin sheet today, so it would be safe today —
    // which is exactly the kind of reasoning that goes stale and leaves a
    // gate quietly checking less than it claims.
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());

    // ---- 4. VIEWPORT AND COLOUR SCHEME ----------------------------------
    // Both come from the project in playwright.config.js: 375x812 for every
    // project, and colorScheme light/dark as the two projects. They are
    // context options rather than page calls because the dark palette is a
    // media query — @media (prefers-color-scheme: dark) in theme.js:67 — and
    // has to be settled before the document exists.

    await use(page);
  },
});

export { expect };

// ---------------------------------------------------------------------------
// Navigation.
//
// TWO AUTHORING RULES THESE HELPERS EXIST TO ENFORCE:
//
//  a. Never hold a locator across a tab press. App.jsx:96 is
//     `<main key={visit}>` and `visit` is bumped on every move, so pressing
//     a tab remounts the entire subtree and any locator resolved before it
//     points at a detached node. Every helper here re-resolves from `page`.
//
//  b. Never fill() an input the app is about to refocus. Six screens move
//     focus on item change (VocabModule.jsx:210, 392, 533,
//     GrammarModule.jsx:320, StoriesModule.jsx:343, ReviewModule.jsx:369,
//     MappeModule.jsx:465). fill() sets the value in one shot and a refocus
//     landing mid-way can drop it; type(), awaiting focus first, cannot.
//     See typeAnswer() below.
// ---------------------------------------------------------------------------

// The city map, which is the app's front screen and the only entry point.
//
// The heading is two lines — the English noun and the Italian name under it
// (shared/districts.js states the rule) — and both are inside the <h1>, so
// its accessible name is the pair. Asserting the pair rather than "Home"
// alone is deliberate: every browser spec comes through here, which makes it
// the cheapest place in the suite to notice an Italian subtitle going missing.
export async function openCity(page) {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Home\s+La Città/ })).toBeVisible();
}

// Press one of the two tab-bar tabs: Home or Review. The bar is a
// <nav aria-label="Sections"> holding two plain <button>s (shared/TabBar.jsx)
// — no tab/tablist roles, so these are buttons by role, not tabs — and it is
// the one surface that takes the English name alone.
//
// It carried four until the navigation was cut back: Words was a second door
// to a district already on the map, and Profile was the only door to a place
// that is not a learning district. Those two journeys go through
// openOfficina() and openProfile() below.
export async function pressTab(page, name) {
  await page.getByRole("navigation", { name: "Sections" }).getByRole("button", { name }).click();
}

// A district tile on the map. The tile is a SINGLE button wrapping the whole
// card (Dashboard.jsx), so its accessible name concatenates every text node
// inside it — "Grammar Il Cantiere 0 / 160 drills": the English noun, the
// Italian name under it, then the count. Hence a regex, never an exact
// string: the counts move as soon as anything is answered.
export async function openDistrict(page, namePattern) {
  await page.getByRole("button", { name: namePattern }).click();
}

// L'Officina, from its tile on the map — which is the only door it has now
// that the Words tab is gone. Every spec that used to press that tab comes
// through here, which means they all walk the door a learner actually has.
export async function openOfficina(page) {
  await openDistrict(page, /Words\s+L'Officina/);
}

// Casa, from the control in the map's header (Dashboard.jsx). "Open Profile"
// is the accessible name modules/scene/SceneNoPartner.jsx already uses for the
// same jump, so the app has exactly one way of saying it.
//
// Unlike a tab, this door is not on every screen — it is on the map. So this
// helper needs the map showing, and from anywhere else the way back to it is
// the screen's own back link or pressTab(page, "Home").
export async function openProfile(page) {
  await page.getByRole("button", { name: "Open Profile" }).click();
}

// Type into a field the app may refocus. Awaits focus, then sends real key
// events one at a time. See rule (b) above.
export async function typeAnswer(locator, text) {
  await expect(locator).toBeFocused();
  await locator.pressSequentially(text);
}
