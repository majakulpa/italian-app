// La Città — the map, its five districts, and the one shut door.
import { test, expect, openCity, pressTab, openOfficina, openProfile } from "./fixtures.js";

// A district tile is a SINGLE button wrapping the whole card
// (Dashboard.jsx:224), so its accessible name concatenates every text node
// inside it: the district name, then its fraction. These are regexes because
// the fraction is live — it moves the moment anything is answered.
// Both names are written into every pattern, in order, with the count after
// them. A pattern on the English noun alone would keep passing with the
// Italian subtitle deleted, which is the one regression this layout can
// cause; a pattern on the Italian alone would no longer find the tile at all.
const DISTRICTS = [
  { name: /Words\s+L'Officina/, fresh: /Words\s+L'Officina\s+0 \/ 120 words/ },
  { name: /Grammar\s+Il Cantiere/, fresh: /Grammar\s+Il Cantiere\s+0 \/ 160 drills/ },
  { name: /Speaking\s+Il Mercato/, fresh: /Speaking\s+Il Mercato\s+0 \/ 10 dialogues/ },
  { name: /Reading\s+Il Cinema/, fresh: /Reading\s+Il Cinema\s+0 \/ 10 stories/ },
  { name: /Review\s+La Piazza/, fresh: /Review\s+La Piazza\s+locked, nothing due yet/ },
];

test.describe("La Città", () => {
  test("draws all five districts with a real fraction on each", async ({ page }) => {
    await openCity(page);

    for (const district of DISTRICTS) {
      await expect(page.getByRole("button", { name: district.fresh })).toBeVisible();
    }
  });

  // THE ONE SHUT DOOR on a fresh account. lockFor() (shared/districts.js:180)
  // is the only lock in the app and fires only for piazza when due === 0.
  //
  // It uses aria-disabled rather than the `disabled` attribute deliberately
  // (Dashboard.jsx:214-226): a disabled button leaves the tab order entirely,
  // and "a locked door you can't even reach" is the thing the design argues
  // against. So the three facts worth pinning are a set, not one assertion —
  // announced as unavailable, STILL FOCUSABLE, and a no-op when pressed. Swap
  // aria-disabled for disabled and the second one fails.
  test("La Piazza is announced as locked, stays focusable, and does nothing when pressed", async ({ page }) => {
    await openCity(page);

    const piazza = page.getByRole("button", { name: /Review\s+La Piazza/ });

    await expect(piazza).toHaveAttribute("aria-disabled", "true");

    // NOT the `disabled` attribute — that is the whole point, and it has to
    // be asserted against the DOM rather than with expect().toBeDisabled():
    // Playwright follows ARIA semantics there, so a node carrying only
    // aria-disabled reports as disabled and the matcher cannot tell the two
    // apart. `el.disabled` can.
    await expect(piazza).not.toHaveAttribute("disabled", /.*/);
    expect(await piazza.evaluate((el) => el.disabled)).toBe(false);

    // Reachable from the keyboard, which `disabled` would prevent. This is
    // the assertion that actually fails if someone "tidies up" aria-disabled
    // into disabled.
    await piazza.focus();
    await expect(piazza).toBeFocused();

    // onClick is a no-op (Dashboard.jsx:225), so the map is still the map.
    // Activated from the keyboard, the way the focusability above makes
    // possible — and the way a learner who tabbed onto it would.
    await piazza.press("Enter");
    await expect(page.getByRole("heading", { level: 1, name: /Home\s+La Città/ })).toBeVisible();

    // And the map says what the padlock is waiting on, rather than leaving a
    // padlock to explain itself.
    await expect(page.getByRole("heading", { level: 2, name: "Shut for now" })).toBeVisible();
  });

  // Route -> current tab, from shared/TabBar.jsx. Home is current on the map
  // AND on L'Officina, grammar, stories and mercato, because those are
  // districts of the city rather than places of their own — and on Casa,
  // which is reached from the map's own header.
  test("the tab bar marks the current section, and Il Cantiere keeps Home current", async ({ page }) => {
    await openCity(page);

    const nav = page.getByRole("navigation", { name: "Sections" });
    await expect(nav.getByRole("button", { name: "Home" })).toHaveAttribute("aria-current", "page");

    // Il Cantiere is reached from the map tile only — there is no Grammar tab
    // (App.jsx:112) — and it is a district, so Città stays current.
    await page.getByRole("button", { name: /Grammar\s+Il Cantiere/ }).click();
    // The district is called Il Cantiere on the map; the module's own h1 is
    // "Grammar" (GrammarModule.jsx:132). They are deliberately different
    // names for the same place, so this asserts the one the screen prints.
    await expect(page.getByRole("heading", { level: 1, name: "Grammar" })).toBeVisible();
    // Re-resolved from `page`: App.jsx:96 is <main key={visit}>, so the move
    // above remounted everything and an earlier locator would be detached.
    await expect(page.getByRole("navigation", { name: "Sections" }).getByRole("button", { name: "Home" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    // Review is the only tab left that is a place of its own, so it is the
    // only one that can take aria-current off Home. This used to press Words,
    // which was a second door to a district that is on the map.
    await pressTab(page, "Review");
    await expect(page.getByRole("navigation", { name: "Sections" }).getByRole("button", { name: "Review" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByRole("navigation", { name: "Sections" }).getByRole("button", { name: "Home" })).not.toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  // The two doors that came off the bar, walked as a learner now has to walk
  // them — and both keep Home current, because both are inside the city.
  test("L'Officina and Casa are reached from the map, and keep Home current", async ({ page }) => {
    await openCity(page);

    const nav = page.getByRole("navigation", { name: "Sections" });
    await expect(nav.getByRole("button", { name: "Words" })).toHaveCount(0);
    await expect(nav.getByRole("button", { name: "Profile" })).toHaveCount(0);

    await openOfficina(page);
    await expect(page.getByRole("heading", { level: 1, name: /Words\s+L'Officina/ })).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Sections" }).getByRole("button", { name: "Home" }),
    ).toHaveAttribute("aria-current", "page");

    await pressTab(page, "Home");
    await openProfile(page);
    await expect(page.getByRole("heading", { level: 1, name: /Profile\s+Casa/ })).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Sections" }).getByRole("button", { name: "Home" }),
    ).toHaveAttribute("aria-current", "page");

    // Casa's own back link, which it had none of while it was a tab. Scoped to
    // <main> because the bar's first tab says "Home" as well — they go to the
    // same place, which is why Casa could borrow the word.
    await page.locator("main").getByRole("button", { name: "Home" }).click();
    await expect(page.getByRole("heading", { level: 1, name: /Home\s+La Città/ })).toBeVisible();
  });

  // The tab bar is never disabled, including the tab onto the district whose
  // map tile is locked: La Piazza's own screen states the empty state, which
  // is a different thing from a door with nothing behind it. See piazza.spec.js.
  //
  // And it is TWO tabs, written out: the bar used to list Home, Words, Review
  // and Profile, two of which were second doors to places the map already
  // opened. Asserting the exact labels is what makes this able to fail.
  test("every tab is reachable even when La Piazza's tile is locked", async ({ page }) => {
    await openCity(page);

    const nav = page.getByRole("navigation", { name: "Sections" });
    await expect(nav.getByRole("button")).toHaveText(["Home", "Review"]);
    for (const label of ["Home", "Review"]) {
      await expect(nav.getByRole("button", { name: label })).toBeEnabled();
    }
  });
});
