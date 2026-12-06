import React from "react";
import { TOKENS, CITY_RULES, CITY_ACCENTS } from "./theme.js";

// The design's bottom tab bar (design/02-la-citta.html draws it under every
// screen): the four places the app is organised into, always one press away.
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
// the heading and the Italian underneath as a subtitle. The bar cannot: four
// tabs share 375px, so each has about 85px of width, and two lines of type in
// a 44px target is either a wrap or a truncation. Both are worse than
// dropping the Italian here, because the Italian is still on the screen the
// tab opens, where it has room to be read.
//
// So these labels are English and carry no `lang` — and a11y.test.jsx
// asserts the absence rather than trusting it, because axe cannot tell what
// language a string is in and would pass "Words" marked `lang="it"` in
// silence.
export const TABS = [
  { id: "citta", label: "Home", route: null },
  { id: "officina", label: "Words", route: "officina" },
  { id: "piazza", label: "Review", route: "review" },
  { id: "casa", label: "Profile", route: "casa" },
];

// Which tab a route lives under. A route that is not a tab's own root was
// reached from the map — Grammar, Speaking and Reading open grammar,
// conversations and stories straight off a district — so it sits under Home.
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
      <ul style={{ listStyle: "none", margin: "0 auto", padding: "6px 8px", maxWidth: 560, display: "flex", gap: 6 }}>
        {TABS.map((tab) => {
          const on = tab.id === current;

          return (
            <li key={tab.id} style={{ flex: 1, display: "flex" }}>
              <button
                onClick={() => onSelect(tab.route)}
                aria-current={on ? "page" : undefined}
                style={{
                  flex: 1,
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
