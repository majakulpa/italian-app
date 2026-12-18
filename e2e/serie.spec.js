// La Serie — Il Cinema's generated serial, in a browser.
//
// The jsdom suite (src/modules/serial/SerialModule.test.jsx) already walks
// every one of these transitions. What it cannot do is the three things
// e2e/a11y.js names, and two of them land squarely on this screen:
//
//  - the marked new word's dotted underline is the whole tap affordance, and
//    the token that draws it had to clear 3:1 against the paper. jsdom computes
//    no cascade, so only a painted page can say the token reached the element.
//  - the new-word bar is `position: fixed` over the prose and docked above the
//    tab bar. Under jsdom nothing has a box, so "the gloss is reachable while
//    the last paragraph still is" is not a question jsdom can be asked.
//
// Reached two doors in, off the map tile: the district has no tab of its own.
import { test, expect, openCity } from "./fixtures.js";
import { readFileSync } from "node:fs";
import { EPISODES } from "../src/data/serial.js";
// The repo's own contrast arithmetic, so the browser and the token checks in
// src/shared/theme.test.js cannot hold two different opinions of 3:1.
import { contrastRatio, round, AA_NON_TEXT } from "../src/test/contrast.js";

const EP = EPISODES[0];
// Read off disk rather than through src/data/serial-reports/reports.js. That
// module imports the JSON, which Vite resolves and plain Node does not without
// an import attribute — and Playwright loads a spec's imports through Node.
// src/data/serial-reports/reports.test.js pins that the two routes serve the
// same bytes, so this is the same report the screen renders.
const REPORT = JSON.parse(readFileSync(new URL(`../src/data/serial-reports/${EP.id}.json`, import.meta.url), "utf8"));

async function openSerial(page) {
  await openCity(page);
  await page.getByRole("button", { name: /Reading\s+Il Cinema/ }).click();
  await page.getByRole("button", { name: /The serial\s+La Serie/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: /The serial\s+La Serie/ })).toBeVisible();
}

async function openEpisode(page) {
  await openSerial(page);
  await page.getByRole("button", { name: /Read the episode/ }).click();
  await expect(page.getByRole("heading", { level: 3, name: `Page 1 of ${EP.pages.length}` })).toBeVisible();
}

test.describe("La Serie", () => {
  // The figures the whole district turns on, in the rendered page rather than
  // in an assertion about a component's props: they come off the committed
  // report, and the report is the only thing that has measured them.
  test("states the measured figures, and no reading time", async ({ page }) => {
    await openSerial(page);

    await expect(page.getByText(`${REPORT.lexiconOnlyCoverage}%`)).toBeVisible();
    await expect(page.getByText(new RegExp(`${REPORT.contentWords} content words`))).toBeVisible();
    // src/data/serial.js refuses a minutes estimate outright. The graded
    // readers next door do show one — `story.minutes` — so a regression that
    // copied their card wholesale would land here.
    await expect(page.getByText(/\bmin\b/)).toHaveCount(0);
  });

  // ── The one thing nothing else in the suite can check ─────────────────
  // A marked new word is body-coloured text with a dotted underline, and that
  // underline is the whole tap affordance — so it is a control boundary and
  // owes 3:1 (SC 1.4.11). Three gates look at it and none of them would catch
  // it going pale:
  //
  //  - axe's `color-contrast` rule judges TEXT against its background. A border
  //    colour is not text, so the WCAG sweep two files over passes either way.
  //  - src/shared/theme.test.js holds TOKENS.controlLine at 3:1 on every
  //    surface — but that proves the token, never that the token was applied.
  //    Swapping it for TOKENS.line here would leave both green.
  //  - jsdom computes no cascade, so the module's own tests cannot see a colour
  //    at all.
  //
  // So it is measured here, off the painted page, in both palettes.
  //
  // ── Why the ratio alone is not the assertion ─────────────────────────────
  // A contrast figure is only about a border that is drawn. Delete the
  // `borderBottom` line from SerialModule's Paragraph and the surviving
  // `border: "none"` leaves border-colour at its initial `currentColor`, which
  // the button sets to TOKENS.ink — so Chromium computes
  // borderBottomColor: rgb(28, 63, 74) at ~13:1 on the paper while
  // borderBottomWidth is 0px and borderBottomStyle is none. Measured, not
  // reasoned: with that line deleted the whole 114-test browser suite passed,
  // this test included, on a marked word with no affordance at all. The ratio
  // was of a border that was not there.
  //
  // So the geometry is asserted beside the colour. All three have to hold:
  // a visible style, a non-zero width, and 3:1 on the ground it is painted on.
  test("draws the marked word's underline at 3:1 against the paper it sits on", async ({ page }) => {
    await openEpisode(page);

    const painted = await page.getByRole("button", { name: "sala", exact: true }).first().evaluate((el) => {
      const hex = (css) =>
        "#" +
        css
          .match(/[\d.]+/g)
          .slice(0, 3)
          .map((n) => Number(n).toString(16).padStart(2, "0"))
          .join("");
      // The painted ground, found by walking up until something is not
      // transparent — the app paints its background on a wrapper rather than on
      // <body>, which is exactly the cascade jsdom does not compute.
      let ground = el.parentElement;
      while (ground && /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(ground).backgroundColor)) {
        ground = ground.parentElement;
      }
      const style = getComputedStyle(el);
      return {
        underline: hex(style.borderBottomColor),
        ground: hex(getComputedStyle(ground).backgroundColor),
        style: style.borderBottomStyle,
        width: parseFloat(style.borderBottomWidth),
      };
    });

    const seen = JSON.stringify(painted);
    // Drawn at all, before anything is said about its colour.
    expect(painted.style, seen).not.toBe("none");
    expect(painted.width, seen).toBeGreaterThan(0);
    expect(round(contrastRatio(painted.underline, painted.ground)), seen).toBeGreaterThanOrEqual(AA_NON_TEXT);
  });

  test("turns pages one at a time, in both directions", async ({ page }) => {
    await openEpisode(page);

    // Page 1's paragraphs, and nothing from page 2.
    await expect(page.getByText(EP.pages[0][0])).toBeVisible();
    await expect(page.getByText(EP.pages[1][0])).toHaveCount(0);
    // Nothing to go back to, so no Previous is drawn.
    await expect(page.getByRole("button", { name: "Previous" })).toHaveCount(0);

    await page.getByRole("button", { name: "Next page" }).click();
    await expect(page.getByRole("heading", { level: 3, name: `Page 2 of ${EP.pages.length}` })).toBeVisible();
    await expect(page.getByText(EP.pages[1][0])).toBeVisible();
    await expect(page.getByText(EP.pages[0][0])).toHaveCount(0);

    await page.getByRole("button", { name: "Previous" }).click();
    await expect(page.getByRole("heading", { level: 3, name: `Page 1 of ${EP.pages.length}` })).toBeVisible();
  });

  // Focus has to land on the new page's heading. The Next button survives the
  // turn, so focus would otherwise sit on a button under a page of text that
  // has entirely changed, with nothing announced — which is the state the story
  // reader's comprehension questions were fixed out of.
  test("puts focus on the page heading, on arrival and on every turn", async ({ page }) => {
    await openEpisode(page);
    await expect(page.getByRole("heading", { level: 3, name: `Page 1 of ${EP.pages.length}` })).toBeFocused();

    await page.getByRole("button", { name: "Next page" }).click();
    await expect(page.getByRole("heading", { level: 3, name: `Page 2 of ${EP.pages.length}` })).toBeFocused();
  });

  test("a marked word opens its two glosses, announces them, and does NOT move focus", async ({ page }) => {
    await openEpisode(page);

    const word = page.getByRole("button", { name: "sala", exact: true }).first();
    await expect(word).toBeVisible();
    // A word the episode did not declare is plain prose, not a control.
    await expect(page.getByRole("button", { name: "pavimento", exact: true })).toHaveCount(0);

    await word.click();
    const bar = page.getByRole("group", { name: "New word" });
    await expect(bar).toBeVisible();
    await expect(bar.getByText(EP.newWords[0].it)).toBeVisible();
    // `exact` because the Polish gloss of `la sala` is `sala`, which is a
    // substring of the Italian headword sitting two lines above it.
    await expect(bar.getByText(EP.newWords[0].pl, { exact: true })).toBeVisible();

    // FOCUS DELIBERATELY DOES NOT MOVE — the same ruling the story reader's
    // gloss makes, and the assertion that would fail if someone "improved" the
    // bar by focusing it. The spoken half is the live region.
    await expect(word).toBeFocused();
    await expect(page.getByRole("status")).toContainText(`Polish ${EP.newWords[0].pl}`);

    await page.getByRole("button", { name: "Close new word" }).click();
    await expect(bar).toHaveCount(0);
  });

  test("Escape closes the new word from wherever focus is", async ({ page }) => {
    await openEpisode(page);

    await page.getByRole("button", { name: "sala", exact: true }).first().click();
    const bar = page.getByRole("group", { name: "New word" });
    await expect(bar).toBeVisible();

    // A document-level keydown handler, which has to work from the word the
    // learner tapped, because nothing in the bar holds focus.
    await page.keyboard.press("Escape");
    await expect(bar).toHaveCount(0);
  });

  // The thing jsdom has no boxes to check. The bar is `position: fixed` over
  // the prose, and the reader pads its bottom by 170px so the page controls
  // stay clear of it — a claim about layout that only a browser can settle.
  // Asserted by clicking rather than by comparing boxes, because clicking is
  // the property: Playwright fails a click that another element intercepts, so
  // a bar that had grown over the control fails here with "intercepts pointer
  // events" rather than with an arithmetic surprise.
  test("docks the new word over the page without burying the page controls", async ({ page }) => {
    await openEpisode(page);
    await page.getByRole("button", { name: "sala", exact: true }).first().click();
    await expect(page.getByRole("group", { name: "New word" })).toBeVisible();

    await page.getByRole("button", { name: "Next page" }).click();
    await expect(page.getByRole("heading", { level: 3, name: `Page 2 of ${EP.pages.length}` })).toBeVisible();

    // And the turn takes the gloss with it: the word it was glossing is not on
    // this page, and the bar is docked to the viewport rather than to the word.
    await expect(page.getByRole("group", { name: "New word" })).toHaveCount(0);
  });

  test("reads to the end, lists the new words and marks the episode read", async ({ page }) => {
    await openEpisode(page);

    await expect(page.getByRole("group", { name: /words this episode told you about/ })).toHaveCount(0);

    for (let i = 1; i < EP.pages.length; i++) {
      await page.getByRole("button", { name: "Next page" }).click();
    }
    await expect(page.getByRole("heading", { level: 3, name: `Page ${EP.pages.length} of ${EP.pages.length}` })).toBeVisible();

    const harvest = page.getByRole("group", { name: /words this episode told you about/ });
    await expect(harvest).toBeVisible();
    for (const word of EP.newWords) {
      await expect(harvest.getByText(word.it)).toBeVisible();
    }
    // Design screen 17 promises these come back in a day, then three, then a
    // week. Nothing schedules them yet, so nothing here says so.
    await expect(harvest.getByText(/comes? back|tomorrow|day/i)).toHaveCount(0);

    await page.getByRole("button", { name: "Finish episode" }).click();
    await expect(page.getByRole("button", { name: /Read it again/ })).toBeVisible();

    // And it survives a reload, which is the half a PWA suite is for.
    await page.reload();
    await openSerial(page);
    await expect(page.getByRole("button", { name: /Read it again/ })).toBeVisible();
  });

  test("comes back to the cinema, and the hub's badge has moved", async ({ page }) => {
    await openEpisode(page);
    for (let i = 1; i < EP.pages.length; i++) {
      await page.getByRole("button", { name: "Next page" }).click();
    }
    await page.getByRole("button", { name: "Finish episode" }).click();

    await page.getByRole("button", { name: "Reading", exact: true }).click();
    await expect(page.getByRole("button", { name: /The serial\s+La Serie/ })).toContainText(
      `1 / ${EPISODES.length} episodes`,
    );
  });
});
