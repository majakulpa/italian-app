// Progress arithmetic for the home dashboard.
//
// Every module already writes into the same `progress.words` map, namespaced
// by its own key builder in storage.js. This file is the one place that reads
// that map back across every module at once, so the dashboard can't drift
// from what a module itself counts as done: the unitKeys functions below call
// the very same key builders the modules use.

import { LEVELS } from "../data/vocab.js";
import { GRAMMAR_LEVELS } from "../data/grammar.js";
import { CONVERSATION_LEVELS } from "../data/conversations.js";
import { STORY_LEVELS } from "../data/stories.js";
import { MAPS } from "../data/mappe.js";
import { STRANDS } from "../data/articoli.js";
import { TRAP_SETS } from "../data/falsiAmici.js";
import { FASCE, fasciaWords } from "../data/fondamentale.js";
import { SCENES } from "../data/scenes.js";
import { SEASONS } from "../data/serial.js";
import {
  wordKey,
  drillKey,
  conversationKey,
  storyKey,
  mappeKey,
  articoliKey,
  trapKey,
  riservaKey,
  sceneKey,
  episodeKey,
} from "./storage.js";

// Le Scene's one container. See the `scenes` entry below for why there is one
// rather than one per scene, and why its label is in English.
export const SCENE_WORDS = { id: "scene-words", label: "Met in a scene", scenes: SCENES };

// One entry per module: how to enumerate a level's completable units, and
// which stored status counts as finished. Ids must match the MODULES array in
// App.jsx — stats.test.js pins that.
//
// `units` yields { key, item, group } rather than a bare key because the
// spaced-repetition scheduler (srs.js) has to turn a due key back into the
// word or drill to show, and into its sibling group to draw distractors from.
// `group` is the category/topic an item belongs to, or null where a module's
// unit *is* the group (a dialogue, a story).
//
// `scheduled` marks the modules the Leitner scheduler covers. Conversations
// are excluded because they have no wrong answer by design, and stories
// because a story is read rather than drilled.
export const MODULE_STATS = [
  {
    id: "vocab",
    levels: LEVELS,
    scheduled: true,
    units: (level) =>
      level.categories.flatMap((cat) => cat.words.map((w) => ({ key: wordKey(level, cat, w), item: w, group: cat }))),
    doneStatus: "known",
  },
  {
    id: "grammar",
    levels: GRAMMAR_LEVELS,
    scheduled: true,
    units: (level) =>
      level.topics.flatMap((topic) =>
        topic.drills.map((d) => ({ key: drillKey(level, topic, d), item: d, group: topic })),
      ),
    doneStatus: "known",
  },
  {
    id: "conversations",
    levels: CONVERSATION_LEVELS,
    scheduled: false,
    units: (level) => level.dialogues.map((d) => ({ key: conversationKey(level, d), item: d, group: null })),
    doneStatus: "done",
  },
  {
    id: "stories",
    levels: STORY_LEVELS,
    scheduled: false,
    units: (level) => level.stories.map((s) => ({ key: storyKey(level, s), item: s, group: null })),
    doneStatus: "done",
  },
  {
    id: "serial",
    // Seasons where the other modules put the CEFR ladder, for the same reason
    // Mappatura delle parole puts maps there and La Riserva puts fasce: an
    // episode of the generated serial is not A1 or B2. It is written against
    // the base 600 and held to one grammatical stage by
    // shared/serialGate.js — "presente, passato prossimo, imperfetto" — which
    // is a ceiling rather than a rung, and the same ceiling for every episode.
    // levelStats() looks a container up by level id, finds none, and leaves La
    // Serie out of every rung, which is the right answer rather than a gap.
    levels: SEASONS,
    // Not in the review queue, and this one is a deferral rather than a
    // ruling. An episode's declared new words are lexical items, which is the
    // argument that let La Riserva and the scene words in — but whether a word
    // the *serial* declares should be banked into a Leitner box is PLAN.md
    // roadmap item 5's open argument, and answering it means deciding what the
    // learner was asked to do with the word. Meeting `il buio` in a sentence
    // is not producing it, and design screen 17's harvest promises "queste 13
    // tornano fra un giorno" — a promise nothing here can keep yet. So the
    // reader banks nothing, and the episode itself is the unit: read, or not.
    scheduled: false,
    units: (season) => season.episodes.map((e) => ({ key: episodeKey(e), item: e, group: season })),
    // `done` rather than `known`, exactly as a story and a dialogue are done:
    // an episode is read, and there is no sense in which you could know it
    // more or less well.
    doneStatus: "done",
  },
  {
    id: "mappe",
    // `levels` is really "the containers this module enumerates units from".
    // For the other four that is the CEFR ladder; Mappatura delle parole has no ladder,
    // because a suffix correspondence isn't A1 or B2 — `-cja → -zione` is
    // worth the same on day one as in year two. So its containers are the
    // maps themselves. levelStats() looks a container up by level id, finds
    // none, and leaves Mappatura delle parole out of every rung, which is the right answer
    // rather than a gap.
    levels: MAPS,
    // Not in the review queue, and this is a decision rather than an
    // oversight — though it now rests on one reason where it used to rest on
    // two. A Leitner box schedules a *lexical item*, which decays one word at
    // a time; a map is a productive rule, and once `-cja → -zione` is
    // installed it doesn't fade word by word — the words it unlocks decay, and
    // those belong to the lexicon, which vocab already feeds.
    //
    // The second reason is gone. It was that La Piazza is a multiple-choice
    // surface and this bench types, so scheduling a drill here would have
    // turned "produce first" back into recognition. La Piazza types now, and
    // locates a wrong answer rather than solving it, so the interaction model
    // is no longer the objection — only the rule/word argument above is.
    scheduled: false,
    units: (map) => map.drills.map((d) => ({ key: mappeKey(map, d), item: d, group: map })),
    doneStatus: "known",
  },
  {
    id: "riserva",
    // Fasce where the other modules put CEFR levels, for the same reason
    // Mappatura delle parole puts maps there: a band of the base vocabulary is
    // not A1 or B2. Frequency is its own ladder and it cuts across the CEFR
    // one — `essere` and `il problema` are both in the first 300. A fascia id
    // can never collide with a level id, so levelStats() looks one up, finds
    // nothing, and leaves La Riserva out of every rung, which is the right
    // answer rather than a gap.
    levels: FASCE,
    // In the queue, and this is the change the bench was built for. Every
    // other flag in this file says why its bench stays *out*; this one is a
    // typed production item over a lexical unit, which is exactly what a
    // Leitner box schedules and exactly what La Piazza now asks for. The
    // objection that kept Mappatura delle parole out — "a Leitner box
    // schedules a lexical item and a suffix rule is not one" — is an argument
    // *for* scheduling this one: a base-vocabulary word is the lexical item.
    scheduled: true,
    // Only the ranks with a word written down. Most bands yield nothing: the
    // list is 600 of 2,000, and a rank nobody has written down is a fact about
    // the file rather than a word the learner failed to learn, so it is not a
    // unit and cannot be counted, drilled or scheduled.
    units: (fascia) =>
      fasciaWords(fascia).map((entry) => ({ key: riservaKey(entry), item: entry, group: fascia })),
    doneStatus: "known",
  },
  {
    id: "scenes",
    // One container for all three scenes, where the other modules put a CEFR
    // ladder or a set of bands. A scene is not A1 or B2 — all three are stage
    // 1, which is a grammatical ceiling rather than a rung — and *which* scene
    // met a word is not a level either: it is the `group` on the unit below.
    // levelStats() looks a container up by level id, finds none, and leaves Le
    // Scene out of every rung, which is the right answer rather than a gap.
    //
    // Its `label` is English on purpose. La Piazza prints a container's label
    // in a line of English prose that marks no spans, which is exactly why
    // fondamentale.js's fasce are labelled "Ranks 1–200" rather than in
    // Italian (see modules/riserva/DrillRound.jsx) — an Italian label here
    // would be unmarked Italian in the review header, WCAG 3.1.2.
    levels: [SCENE_WORDS],
    // In the queue, and this is the entry the whole of plan S3 turns on. The
    // design's brief promises "+N parole → Piazza" when a scene's words are
    // met, and before this existed that figure would have been a drawing:
    // srs.js's dueUnits() only ever serves keys some `scheduled` entry here
    // enumerates, so a `scene:` key written without this would have been
    // stored, counted by nothing and served to nobody.
    //
    // A scene word is a lexical item the learner is trying to remember, typed
    // rather than picked, which is precisely what a Leitner box schedules and
    // what La Piazza now asks for — the same argument that let La Riserva in.
    scheduled: true,
    units: (band) =>
      band.scenes.flatMap((scene) =>
        scene.newWords.map((word) => ({ key: sceneKey(scene, word), item: word, group: scene })),
      ),
    // Not "done": a word is known or it is still coming back, like every other
    // lexical unit in the file. Meeting it in Ascolta writes `learning`, and
    // producing it gets it to `known` — through reviewItem in La Piazza, the
    // same write as anywhere else.
    doneStatus: "known",
  },
  {
    id: "articoli",
    // Strands where the other modules put CEFR levels, for the same reason Le
    // Mappe puts maps there: the article system is not A1 or B2. It is the
    // first thing a beginner gets wrong and it is still the thing an advanced
    // Polish speaker gets wrong, which is exactly why PLAN.md calls it the
    // permanent strand. levelStats() looks a container up by level id, finds
    // none, and leaves it out of every rung.
    levels: STRANDS,
    // In the queue. Two things had to happen first and both have, in that
    // order. The feedback: La Piazza used to answer a wrong pick by painting
    // the right option green and revealing it on the spot — the standard
    // wrong → red cross → answer pattern PLAN.md names as the weakest shape
    // available, and the exact pattern this bench was built to replace. And
    // then the question shape: La Piazza asked for typing, and an article
    // item is a choice between three authored forms, so flipping this flag on
    // its own would have put an article item in front of a text box. The round
    // now has a second shape (modules/review/question.js, `options`) that
    // draws this bench's own three buttons and routes to this bench's own
    // judge, so the flag is what is left.
    //
    // Why this one rather than the other two that are still out: PLAN.md
    // calls the article system "the one genuinely hard thing", where neither
    // the learner's Polish nor her English helps and the errors survive into
    // advanced proficiency. A mistake that does not decay on its own is the
    // exact thing a spaced-repetition queue is for.
    scheduled: true,
    units: (strand) => strand.items.map((i) => ({ key: articoliKey(strand, i), item: i, group: strand })),
    doneStatus: "known",
  },
  {
    id: "falsi-amici",
    // The two sets the collection is drawn from — the traps the maps
    // generate, and the ones no rule reaches — where the other modules put
    // CEFR levels, for the same reason Mappatura delle parole puts maps there. A false
    // friend has no level: `divano` is not B1 vocabulary, it is a mistake
    // waiting on day one and still waiting in year three. levelStats() looks
    // a container up by level id, finds none, and leaves this out of every
    // rung.
    levels: TRAP_SETS,
    // Not in the review queue. The blocker used to be the interaction model —
    // this is a typed production item and La Piazza was multiple-choice — and
    // that is gone: La Piazza types. What holds now is that a trap is not a
    // word you are trying to remember but a collision you are trying not to
    // walk into, and the bench counts catches rather than recalls. Scheduling
    // the dodge key would be defensible; it is a change of its own.
    scheduled: false,
    // The *dodge* key, never the caught one. What it means to be finished
    // with a false friend is that you can produce the right word for the
    // pair; how many have caught you is a different question, it is the one
    // the bench in L'Officina asks, and counting catches as progress would
    // have the dashboard congratulate the learner for walking into things.
    // storage.js holds both keys and says why there are two.
    units: (set) => set.traps.map((trap) => ({ key: trapKey(trap), item: trap, group: set })),
    doneStatus: "known",
  },
];

function tally(done, total) {
  return { done, total, pct: total === 0 ? 0 : Math.round((done / total) * 100) };
}

// done/total for one module at one level.
function countLevel(progress, mod, level) {
  const units = mod.units(level);
  return tally(units.filter((u) => progress.words[u.key] === mod.doneStatus).length, units.length);
}

// Averaging module percentages, rather than pooling every unit into one
// fraction. Pooled, vocabulary's 120 words would be over half of the app's
// units and finishing a whole story would barely move the bar — averaging
// makes each of the four levelled modules worth a quarter of the figure.
// Mappatura delle parole is not one of them: it declares no CEFR level, so it contributes
// to no rung and doesn't dilute the four that do.
function averagePct(tallies) {
  if (tallies.length === 0) return 0;
  return Math.round(tallies.reduce((sum, t) => sum + t.pct, 0) / tallies.length);
}

// Raw unit count for one module across every level — this one is a real
// fraction, because it's the number shown on that module's own card
// ("48 / 120 words known").
export function moduleStats(progress, moduleId) {
  const mod = MODULE_STATS.find((m) => m.id === moduleId);
  if (!mod) return tally(0, 0);

  const perLevel = mod.levels.map((level) => countLevel(progress, mod, level));
  return tally(
    perLevel.reduce((sum, t) => sum + t.done, 0),
    perLevel.reduce((sum, t) => sum + t.total, 0),
  );
}

// How far one level is, across the modules that have that level. `pct` is the averaged
// figure; `done`/`total` stay raw so a caller can still show counts.
export function levelStats(progress, levelId) {
  const perModule = MODULE_STATS.flatMap((mod) => {
    const level = mod.levels.find((l) => l.id === levelId);
    return level ? [countLevel(progress, mod, level)] : [];
  });

  return {
    done: perModule.reduce((sum, t) => sum + t.done, 0),
    total: perModule.reduce((sum, t) => sum + t.total, 0),
    pct: averagePct(perModule),
  };
}

// The level ladder the dashboard draws, in ladder order. Derived from the
// vocab levels rather than a hardcoded list — levels.test.js already
// guarantees all four modules offer the same ids in the same order, and this
// way the ladder picks up a new level with no extra edit.
export function levelLadder(progress) {
  return LEVELS.map((level) => ({ level, stats: levelStats(progress, level.id) }));
}
