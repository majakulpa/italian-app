import React from "react";
import { TOKENS, CITY_RULES, CITY_ACCENTS } from "./theme.js";

// The design's bottom tab bar (design/02-la-citta.html draws it under every
// screen). It carries TWO places, not the design's four: the map, and the due
// queue.
//
// It used to carry four, and that was two navigation systems disagreeing. The
// map opens five districts; the bar opened two of them a second time — Words
// and Review — plus the map itself and Casa. So Words and Review had two doors
// each, Grammar, Speaking and Reading had one, and Casa had one that existed
// nowhere else. The bar said the app had four sections and the map said it had
// five districts, and neither was wrong.
//
// Words came off as a plain duplicate of L'Officina's tile. Profile came off
// too, and Casa took a door in the map's own header instead (Dashboard.jsx) —
// which keeps the city as exactly five *learning* districts, the claim
// districts.js, districts.test.js and e2e/city.spec.js already make, and stops
// implying Casa is somewhere you go to study.
//
// Review earns the exception. The due queue is the one thing a
// spaced-repetition app should put in front of the learner from anywhere —
// research/evidence-review.html is built on retrieval practice — and reaching
// it should not cost a detour through the map.
//
// It replaced the hamburger NavMenu, which listed modules rather than places.
// Nothing is lost by that: every module is behind a door on the map or a bench
// in L'Officina, and App.test.jsx walks every MODULES entry to its screen
// without a menu to prove it.
//
// `route` is what App.jsx shows for the tab: null is the map.
//
// ── The one surface that takes the English name alone ───────────────────
// Everywhere else in the city a door says both names — the English noun as
// the heading and the Italian underneath as a subtitle. This bar did not have
// the room for that when it had four tabs: each had about 85px of a 375px
// screen, and two lines of type in a 44px target was a wrap or a truncation.
//
// Two tabs do have the room across the width, and the labels stay English
// anyway, because width was never the binding constraint — height was. Two
// lines of type inside a 44px target fill it, leaving a chip with no air in it
// and nothing left to read as a pressable edge; and the way out of that is a
// taller bar, which is not free. TAB_BAR_HEIGHT below is what <main> pads
// itself out over (App.jsx, once) and what the docked gloss bars of
// SerialModule.jsx and StoriesModule.jsx sit on,
// so growing it to fit a subtitle moves furniture on thirteen screens to put
// a second copy of a word on two of them. The Italian is still on the screen
// each tab opens, where it has room to be read.
//
// So these labels are English and carry no `lang` — and a11y.test.jsx
// asserts the absence rather than trusting it, because axe cannot tell what
// language a string is in and would pass "Review" marked `lang="it"` in
// silence.
export const TABS = [
  { id: "citta", label: "Home", route: null },
  { id: "piazza", label: "Review", route: "review" },
];

// Which tab a route lives under. A route that is not a tab's own root was
// reached from the map, or from the door in the map's header — L'Officina,
// Grammar, Speaking and Reading open off a district, and Casa opens off the
// header — so all of them sit under Home.
export function tabFor(route) {
  return TABS.find((tab) => tab.route === route) ?? TABS[0];
}

// The bar's own height: a 44px target (WCAG 2.5.5's size, and Apple's), 6px
// of padding either side of it, and the city's 3px rule along the top.
export const TAB_BAR_HEIGHT = 44 + 6 * 2 + CITY_RULES.border;

// How far anything has to stay clear of the bottom edge so the bar never sits
// on top of it: the bar, plus the home-indicator strip on an iPhone, which
// the bar pads itself out over (index.html sets viewport-fit=cover, which is
// what makes the inset non-zero there).
export const TAB_BAR_CLEARANCE = `calc(${TAB_BAR_HEIGHT}px + env(safe-area-inset-bottom))`;

// Two equal pills, sized to themselves and centred — not stretched.
//
// The tabs were `flex: 1` when there were four of them, which gave 85px each
// at 375px and read as a row of chips. Two tabs on the same rule are 176px
// each at 375px and 269px at the 560px cap, which is wider than anything else
// in the app bar a full-width primary button: the bar stops being a bar and
// becomes a two-way switch, and the current tab's filled chip runs nearly to
// the screen edge. So the pills keep chip proportions (120px, a target 2.7 times
// the 44px minimum) and the bar centres them.
//
// Nothing here touches TAB_BAR_HEIGHT: the 44px target and the 6px of padding
// above and below it are unchanged, which is the point — see the clearance
// note above.
const TAB_WIDTH = 120;

// Every tab is a real button with its English name written on it. A locked
// place is never a disabled tab: Review with nothing due still opens, onto the
// landing that says what opens it — the same rule as a shut district on the
// map, which stays focusable and states its condition.
//
// Every tab draws its own boundary in controlLine, so each reads as something
// to press rather than as a caption on the bar. The current one is told apart
// three ways, so none of them is colour alone: aria-current for a screen
// reader, and on screen a filled chip with the city's heavier ink outline and
// a heavier weight.
export default function TabBar({ route, onSelect }) {
  const current = tabFor(route).id;

  return (
    <nav
      aria-label="Sections"
      className="citta"
      style={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 10,
        background: TOKENS.card,
        borderTop: `${CITY_RULES.border}px solid ${TOKENS.cityEdge}`,
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      <ul
        style={{
          listStyle: "none",
          margin: "0 auto",
          padding: "6px 8px",
          maxWidth: 560,
          display: "flex",
          justifyContent: "center",
          gap: 10,
        }}
      >
        {TABS.map((tab) => {
          const on = tab.id === current;

          return (
            <li key={tab.id} style={{ display: "flex" }}>
              <button
                onClick={() => onSelect(tab.route)}
                aria-current={on ? "page" : undefined}
                style={{
                  width: TAB_WIDTH,
                  minHeight: 44,
                  cursor: "pointer",
                  borderRadius: 12,
                  border: on ? `${CITY_RULES.border}px solid ${TOKENS.cityInk}` : `2px solid ${TOKENS.controlLine}`,
                  background: on ? CITY_ACCENTS.lemon.fill : "transparent",
                  color: on ? CITY_ACCENTS.lemon.ink : TOKENS.inkSoft,
                  fontFamily: "'Inter', sans-serif",
                  fontSize: 13,
                  fontWeight: on ? 700 : 600,
                  padding: "0 4px",
                }}
              >
                {tab.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
