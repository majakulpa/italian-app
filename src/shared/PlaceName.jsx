import React from "react";

// Two names for one place.
//
// Every door in the city says two things now: what it is, in a plain English
// noun, and what it is called in Italian underneath. Thirteen Italian proper
// names used to stand between the learner and the lesson — "Il Cantiere"
// tells you nothing about grammar until somebody has told you — so the
// English leads and the Italian stays below it, marked.
//
// The contract, stated once here and relied on by districts.js, benches.js
// and stalls.js: the English name NEVER carries `lang`, and the Italian one
// ALWAYS renders inside `lang="it"` (SC 3.1.2 asks for a foreign phrase to be
// *marked*, not removed, which is also why no screen papers the pair over
// with an aria-label of the English half alone).

const SERIF = "'Fraunces', serif";

// ── Why the subtitle takes a colour rather than inheriting one ──────────
// Because the thing it most often sits on is a flat accent fill, and on
// those surfaces exactly one text colour is allowed: the `ink` that
// CITY_ACCENTS pairs with that `fill`, which is the pairing theme.test.js
// holds at 4.5:1. A subtitle is the quieter line, so the instinct is to
// reach for `TOKENS.inkSoft` or for `opacity` — and both are wrong here.
// `inkSoft` is paired with the page, not with grape or lemon, and `opacity`
// is not a token at all, it is a silent fade nothing in the suite measures.
// This repo has already shipped a 1.27:1 label by setting no colour and
// letting the browser's default black inherit (see the README's
// accessibility section); jsdom computes no cascade, so nothing automated
// could have caught it.
//
// So the colour is an argument rather than something inherited or defaulted:
// the caller hands over the same ink its heading uses, at full strength, and
// the subtitle is told apart by size, weight and letter spacing instead.
// PlaceName.test.jsx pins that it sets no opacity.
//
// `marginTop` is the only other styling a caller can reach, deliberately: a
// `style` prop would be an escape hatch back to the fade, and the gap above
// the subtitle is the one thing that genuinely differs between a map tile, a
// bench card and a screen heading.
export function ItalianSubtitle({ children, color, size = 13, marginTop = 0 }) {
  return (
    <span
      lang="it"
      style={{
        display: "block",
        fontFamily: SERIF,
        fontSize: size,
        fontWeight: 500,
        letterSpacing: 0.4,
        lineHeight: 1.2,
        color,
        marginTop,
      }}
    >
      {children}
    </span>
  );
}

// The name block on a bench or a stall card — the two hubs draw identical
// cards, and a shut bench draws the same block in a quieter colour, so the
// pair lives here rather than three times over.
//
// `station.italian` is absent where the name is already English
// ("Vocabulary" is the one), and giving that bench a made-up Italian second
// name to fill the slot would be decoration. One branch, in one place: the
// real BENCHES list exercises both sides of it.
export function StationName({ station, color }) {
  return (
    <>
      <span
        style={{
          display: "block",
          fontFamily: SERIF,
          fontSize: 21,
          fontWeight: 600,
          lineHeight: 1.2,
          color,
        }}
      >
        {station.name}
      </span>

      {station.italian && (
        <ItalianSubtitle color={color} size={14} marginTop={2}>
          {station.italian}
        </ItalianSubtitle>
      )}
    </>
  );
}
