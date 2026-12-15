// Il Cinema's two halls, as data — the same shape L'Officina's benches and Il
// Mercato's stalls have, and registered in the shared station list for the same
// reason (see shared/stations.js).
//
// ── Why Il Cinema is a hub at all ───────────────────────────────────────
// The district routed straight at `stories`, so the ten hand-written graded
// readers were the whole of the cinema. The generated serial is the thing the
// district was named for — design/02-la-citta.html's own section heading is
// "Il Cinema — La Serie" — and it ships now: src/data/serial.js holds episode
// 1, measured, with its report committed beside it. Neither replaces the
// other. A reader is finishable, levelled and written by hand; an episode is
// generated against the base 600 and held to one grammatical stage. Making the
// serial replace the readers would have deleted ten working screens, and
// leaving it off the map would have left measured content that nothing renders
// — which is what it was until this change.
//
// districts.js predicted this shape and said the serial's gate "goes inside Il
// Cinema behind its own lock, the way L'Officina holds benches". Half of that
// shipped: the hub is here, and the lock is not. See the note on `serialNote`
// below for why.
//
// ── What the badges count ───────────────────────────────────────────────
// Both come out of storage through moduleStats, which is the rule benches.js
// states at length: a station either derives its figure or shows none. Neither
// of these is a drawing — a story is `done` once its comprehension questions
// are answered, and an episode is `done` once it has been read to the end.

import { Clapperboard, ScrollText } from "lucide-react";
import { moduleStats } from "../../shared/stats.js";
import { COVERAGE_FLOOR } from "../../shared/serialGate.js";

function storiesRead(progress) {
  const { done, total } = moduleStats(progress, "stories");
  return { done, total, unit: "stories" };
}

function episodesRead(progress) {
  const { done, total } = moduleStats(progress, "serial");
  return { done, total, unit: "episodes" };
}

// ── No padlock on the serial, and the reason is the whole point ──────────
// This repo has twice refused to invent a pacing threshold. districts.js
// records that gating Il Cinema on 600 solid words made it unreachable in
// principle — every test that proved the door opened had to mock a count past
// the app's own ceiling to do it — and benches.js records that a figure
// invented to make a card look busy is the same mistake in the same place. A
// learner-side lock on La Serie would be a third: nothing has measured how
// many words a reader needs before episode 1 is worth opening, and the 600 in
// the design's own unlock condition was measured against a proxy lexicon that
// scores our prose at 92.9% (src/data/serial.test.js).
//
// What *is* measured is the writing, and that gate has already run: the six
// arms in shared/serialGate.js hold the shipped prose to a committed
// measurement, author-side, before the episode is in this file at all. So the
// promise this line makes is the one the design states on screen 13 — "nothing
// is ever released below 95%, and that threshold is a promise rather than a
// target" — and it is COVERAGE_FLOOR itself rather than a number retyped from
// the mockup. The per-episode figures go on the episode card, where they
// belong to the episode that was measured.
const serialNote = `No padlock. Every episode is held to ${COVERAGE_FLOOR}% built from words you already have — before it ships, not after you arrive.`;

// `name` is the English noun the card leads with and NEVER carries `lang`;
// `italian` is the subtitle under it and ALWAYS renders inside `lang="it"`.
// The readers have no Italian second name, the way "Vocabulary" has none in
// benches.js: the module's own heading has said "Stories" in English since it
// was built, and inventing an Italian name to fill the slot would be
// decoration rather than the course.
export const HALLS = [
  {
    id: "stories",
    hub: "cinema",
    name: "Graded readers",
    module: "stories",
    route: "stories",
    accent: "azzurro",
    icon: ScrollText,
    count: storiesRead,
    blurb:
      "Ten hand-written stories, two per level, graded to the tense you are on. Tap a word for its meaning, then answer three questions about it.",
    waiting: null,
    note: null,
  },
  {
    id: "serial",
    hub: "cinema",
    name: "The serial",
    italian: "La Serie",
    module: "serial",
    route: "serial",
    // The district's own hue. Design screen 14 marks the serial's new words in
    // #FF7BC8, which is this token.
    accent: "bubble",
    icon: Clapperboard,
    count: episodesRead,
    blurb:
      "A drama in Bologna, written out of the words you are already learning rather than graded down to them.",
    waiting: null,
    note: serialNote,
  },
];
