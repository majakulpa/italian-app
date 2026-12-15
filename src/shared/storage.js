// localStorage-backed progress tracking, shared by every module.
// Progress shape (version 2): { version: 2,
//                    words: { "<level>:<category>:<it>": "learning" | "known" | "done" },
//                    schedule: { "<same key>": { box, due, last } } }
//
// "learning" and "known" are written by reviewItem for a graded vocab or
// grammar answer; "done" is written by the stories and conversations modules,
// whose units are finished rather than known. Those three are the whole set
// for a unit's own key. The one other value in the map is the stage evidence
// marker, "shown" or "produced", which lives under its own `stage-evidence:`
// namespace, is not a unit and is never read as one — see stageEvidenceKey.
//
// `words` and `schedule` are deliberately two maps rather than one map of
// richer objects: the status string is read by every module home and every
// counter in stats.js, so widening it would have meant migrating data that
// people have already built up. A blob saved before the scheduler existed
// simply has no `schedule` key and loads with an empty one — see srs.js for
// what an item with no schedule entry means.
//
// The four-state word model the dashboard and coverage figure are built on is
// *derived* from these two maps rather than stored beside them — see
// wordState.js. Storing a state as well as a box would let the two disagree.

// The localStorage slot. Deliberately still "v1": it is where a learner's
// progress lives, and renaming it would strand every existing save. The shape
// inside it is versioned by the `version` field, migrated on load.
const KEY = "italiano:progress:v1";

export const PROGRESS_VERSION = 2;

const EMPTY_PROGRESS = { version: PROGRESS_VERSION, words: {}, schedule: {} };

// Read an older blob forward. v1 carried a `streak: { count, lastDate }`
// counter; v2 drops it, because days-logged turned out to correlate with
// almost nothing (see the evidence review) and nothing in the app reads it any
// more. Everything a v1 user actually earned lives in `words` and `schedule`,
// and both come through untouched — the migration only stops copying a key.
function migrate(parsed) {
  return {
    version: PROGRESS_VERSION,
    words: parsed.words || {},
    schedule: parsed.schedule || {},
  };
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY_PROGRESS;
    return migrate(JSON.parse(raw));
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // storage unavailable (private browsing, quota, etc.) — progress just won't persist
  }
}

export function wordKey(level, category, word) {
  return `${level.id}:${category.id}:${word.it}`;
}

export function markWord(progress, key, status) {
  return { ...progress, words: { ...progress.words, [key]: status } };
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

// "2026-08-17" + 3 -> "2026-08-20". Anchored to UTC midnight, like todayISO()
// above, so the two always agree on what day it is — and so a DST boundary
// can't turn +1 day into 23 hours and round back to the same date.
export function addDaysISO(iso, days) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);
}

export function categoryKnownCount(progress, level, category) {
  return category.words.filter((w) => progress.words[wordKey(level, category, w)] === "known").length;
}

// Grammar drill items are keyed by level/topic/item id rather than an
// Italian word, so they get their own key builder — namespaced with a
// "grammar:" prefix to avoid ever colliding with a vocab wordKey.
export function drillKey(level, topic, item) {
  return `grammar:${level.id}:${topic.id}:${item.id}`;
}

export function topicKnownCount(progress, level, topic) {
  return topic.drills.filter((d) => progress.words[drillKey(level, topic, d)] === "known").length;
}

// Conversations don't have a "known"/"learning" word to track — a dialogue
// is either completed or not — so this reuses the same map with a
// "conversation:" namespace and a "done" status.
export function conversationKey(level, dialogue) {
  return `conversation:${level.id}:${dialogue.id}`;
}

export function isConversationDone(progress, level, dialogue) {
  return progress.words[conversationKey(level, dialogue)] === "done";
}

// Stories work like conversations: read + answer the comprehension
// questions and the story is "done". Same map, "story:" namespace.
export function storyKey(level, story) {
  return `story:${level.id}:${story.id}`;
}

export function isStoryDone(progress, level, story) {
  return progress.words[storyKey(level, story)] === "done";
}

// Il Cinema's serial works like a story: an episode is read rather than
// drilled, so it is `done` or it is not. Same map, "serial:" namespace, so a
// save written before La Serie existed simply has no "serial:" keys and loads
// unchanged.
//
// Keyed by the episode id alone and not by its season. The id is already the
// thing the measurement report is named after (src/data/serial-reports/), and
// serial.test.js pins that it is file-name-safe and unique — so putting the
// season in the key would add a second component that cannot distinguish
// anything the first does not.
export function episodeKey(episode) {
  return `serial:${episode.id}`;
}

export function isEpisodeRead(progress, episode) {
  return progress.words[episodeKey(episode)] === "done";
}

// ── Why the key still says `mappe` ──────────────────────────────────────
// The bench was called Le Mappe until it was renamed to Mappatura delle
// parole: "maps" read as the city map on a home screen that is literally a
// city map, which is the one thing the section is not about. The new name says
// what is being mapped, which is the half that was doing the disambiguating.
// The rename is user-facing only.
// These keys are a data contract with every save already on a learner's
// device, and renaming the namespace would orphan every drill anyone has
// done for the sake of a word nobody sees. The module id and the file names
// stay `mappe` for the same reason: they are addresses, not labels.
//
// Mappatura delle parole drills work like grammar drills — right first time is "known",
// anything else is "learning" — so they need no new shape in the blob, only
// their own namespace. A save written before Mappatura delle parole existed simply has no
// "mappe:" keys in it and loads unchanged; nothing here had to be versioned.
export function mappeKey(map, drill) {
  return `mappe:${map.id}:${drill.id}`;
}

export function mapKnownCount(progress, map) {
  return map.drills.filter((d) => progress.words[mappeKey(map, d)] === "known").length;
}

// Gli Articoli works like Mappatura delle parole and the grammar drills: right first time
// is "known", anything that needed the second attempt is "learning". Its own
// namespace again, so a save written before the articles strand existed simply
// has no "articoli:" keys in it and loads unchanged.
export function articoliKey(strand, item) {
  return `articoli:${strand.id}:${item.id}`;
}

export function strandKnownCount(progress, strand) {
  return strand.items.filter((i) => progress.words[articoliKey(strand, i)] === "known").length;
}

// Falsi Amici keeps two different facts about one trap, and `words` maps a
// key to one string, so it gets two namespaces rather than one.
//
//   falsi:<id>         the drill's own grade, exactly like every other
//                      module's: right first time is "known", anything that
//                      needed the second attempt is "learning". This is the
//                      one stats.js enumerates, because "you can produce the
//                      right word for this pair" is what finishing a trap
//                      means.
//   falsi-caught:<id>  you walked into it. Written the moment the false
//                      friend is typed — in this bench's drill *and* in Le
//                      Mappe, whose trap verdict is the same event — and
//                      never written by anything else.
//
// Two facts and not one, because they answer different questions and the
// bench asks the second: the design's card reads `12 presi`, taken, not
// solved. The caught mark is deliberately never cleared. Getting the word
// right afterwards is progress and it shows up in the first key; it does not
// un-happen the catch, because the collection is a record of what has caught
// you and a record that quietly empties itself is not one.
//
// It is also deliberately one bit rather than a tally. A second hit writes
// the same value over the same key and nothing changes: the bench's question
// is which traps have caught you, which is set membership, and a count of
// hits would mean widening `words` from a string map — a migration of every
// existing save — to store a number no screen shows.
export function trapKey(trap) {
  return `falsi:${trap.id}`;
}

export function trapCaughtKey(trap) {
  return `falsi-caught:${trap.id}`;
}

export function isTrapCaught(progress, trap) {
  return progress.words[trapCaughtKey(trap)] === "learning";
}

export function trapsCaughtCount(progress, traps) {
  return traps.filter((trap) => isTrapCaught(progress, trap)).length;
}

// Stage evidence: whether one item's right answer may count toward
// establishing its stage (see stage.js). Like `falsi-caught:`, a second fact
// about a unit that already has a grade, so it gets its own namespace rather
// than widening the status string — no migration, and a save from before the
// stage model simply has no evidence in it.
//
//   stage-evidence:<unit key>  "shown"     the app has put this form on screen
//                                          for you since your last clean answer
//                              "produced"  you typed it right first time,
//                                          without having been shown it
//
// The two rules that make this evidence rather than recall of a correction:
//
// - Showing always wins. A reveal, a wrong answer — anything after which the
//   form is on screen — writes "shown", over "produced" if need be.
// - A clean answer after being shown does not count; it only clears "shown".
//   So evidence always needs one right answer *after* the last time the app
//   gave the form away, not the answer that immediately follows it.
//
// Which answers are clean is the caller's call: markStageProduced is for a
// typed, right-first-time answer, and nothing else should reach it.
export function stageEvidenceKey(key) {
  return `stage-evidence:${key}`;
}

export function hasStageEvidence(progress, key) {
  return progress.words[stageEvidenceKey(key)] === "produced";
}

export function markStageShown(progress, key) {
  return markWord(progress, stageEvidenceKey(key), "shown");
}

export function markStageProduced(progress, key) {
  const marker = stageEvidenceKey(key);
  if (progress.words[marker] !== "shown") return markWord(progress, marker, "produced");

  const words = { ...progress.words };
  delete words[marker];
  return { ...progress, words };
}

// La Riserva drills the base vocabulary itself: a gloss, and you type the
// Italian. Its own namespace again, so a save written before the bench had a
// verb in it simply has no "riserva:" keys and loads unchanged.
//
// Keyed by the Italian form rather than by the rank, and the choice matters
// because the two go stale in opposite directions. The rank is presentation —
// fondamentale.js says up front that its ordering is "an approximation of the
// published frequency order", so inserting a word at rank 50 would renumber
// every entry behind it and orphan 250 saves. The written form is the thing
// being learned, it is already the identity coverage.js indexes on through
// lemmaKey(), and fondamentale.test.js pins that no two entries share one.
export function riservaKey(entry) {
  return `riserva:${entry.it}`;
}

// A scene's new words (data/scenes.js). Its own namespace again, so a save
// written before Le Scene existed simply has no "scene:" keys and loads
// unchanged.
//
// ── Why these are not riserva keys ──────────────────────────────────────
// They look like base-vocabulary words and they are not: not one of the
// nineteen is in fondamentale.js, which scenes.test.js pins entry by entry.
// A `riserva:` key is a rank in the reservoir and feeds the coverage figure
// through coverage.js's rank bridge; a scene word has no rank to feed, so
// borrowing the namespace would put words into a count of the base list that
// the base list does not contain.
//
// Keyed by the scene as well as the word, the way mappeKey names its map. No
// two scenes introduce the same word today — scenes.test.js pins that too —
// so the scene id buys nothing yet; what it buys is that adding a scene which
// re-meets `etto` cannot silently inherit the first scene's box, which is a
// decision to make deliberately rather than by key collision.
export function sceneKey(scene, word) {
  return `scene:${scene.id}:${word.it}`;
}

// A scene's can-do statement, once it has been demonstrated — design 06's
// "Nuovo Posso" and design 19's shelf of them. Its own namespace again, and
// `done` rather than `known`, for the reason conversations and stories use
// `done`: the unit is not a word you can be more or less sure of, it is a
// thing that either happened or did not.
//
// ── Why this is not a `scene:` key ──────────────────────────────────────
// `scene:` keys are the words a scene taught, and MODULE_STATS enumerates
// them: every one is a unit the scheduler brings back. An ability is not
// scheduled and never comes back — nothing asks you to re-prove that you can
// buy tomatoes — so a `scene:` key for it would put a unit into La Piazza's
// queue with nothing to ask, and into the "met in a scene" count with nothing
// met. It sits in `words` beside `falsi-caught:` and `stage-evidence:`: a
// second fact, under its own prefix, enumerated by nothing.
//
// Written only on `goalMet`, which is why it is worth anything. A can-do you
// get for opening a screen is a checklist; this one costs a conversation.
export function abilityKey(scene) {
  return `ability:${scene.id}`;
}

export function isAbilityDemonstrated(progress, scene) {
  return progress.words[abilityKey(scene)] === "done";
}

// The scenes whose ability has been demonstrated, in the order the scenes are
// authored in — which is the order they are met, and stable. Nothing records
// *when* one was demonstrated, deliberately: a date here would be the raw
// material for "3 days ago", and PLAN forbids the app counting days.
export function demonstratedAbilities(progress, scenes) {
  return scenes.filter((scene) => isAbilityDemonstrated(progress, scene));
}

// ── Coverage history ────────────────────────────────────────────────────
// Casa draws coverage as a curve, and a curve needs past values that nothing
// else in storage can give back: coverage is derived from the boxes as they
// are now, and a box does not remember what it was last month. So this is the
// one derived figure that is also recorded — and only the figure, as a dated
// point, never anything about the visit that wrote it.
//
//   { version: 1, points: [{ date: "2026-09-15", pct: 41.2 }, ...] }
//
// Two rules keep it from turning into a streak by the back door (PLAN.md:
// nothing may count sessions, minutes or consecutive days):
//
// - At most one point per calendar day. A second change on the same day
//   replaces that day's point rather than adding one.
// - A point is written only when coverage has changed since the last one. Open
//   the app every day for a month without learning a word and the history does
//   not grow, so its length says how often coverage moved and nothing about how
//   often you came.
//
// Its own slot rather than a third map in the progress blob, and that is not
// tidiness. The progress blob is loaded into state by long-lived screens —
// L'Officina and La Piazza hold it across a whole session — and written back
// whole on every answer. A history inside it would be overwritten by the next
// answer from any screen that loaded before the point was written. Beside it,
// nothing else writes this key. That also means PROGRESS_VERSION does not move:
// no save's shape changes.
//
// The migration is the absence of a key. A save from before this existed has
// no history, loads as an empty one, and the curve starts at the first point
// written after the upgrade — Casa says so rather than drawing a line back to
// a start nobody recorded.
const COVERAGE_HISTORY_KEY = "italiano:coverage-history:v1";

export const COVERAGE_HISTORY_VERSION = 1;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isCoveragePoint(point) {
  return typeof point?.date === "string" && ISO_DATE.test(point.date) && Number.isFinite(point.pct);
}

// Anything unreadable loads as no history rather than as a guess: a blob from
// a version this code does not know, or one that is not JSON. The curve then
// starts again from the next point, the same honest answer an old save gets.
// Inside a readable blob, a point without a real date and figure is dropped,
// and so is one that does not come after the point before it — Casa spaces
// the curve by date, and two points on one day would give it no width.
export function loadCoverageHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(COVERAGE_HISTORY_KEY));
    if (parsed?.version !== COVERAGE_HISTORY_VERSION || !Array.isArray(parsed.points)) return [];
    return parsed.points.filter(isCoveragePoint).reduce((kept, point) => {
      const last = kept[kept.length - 1];
      return !last || point.date > last.date ? [...kept, point] : kept;
    }, []);
  } catch {
    return [];
  }
}

export function saveCoverageHistory(points) {
  try {
    localStorage.setItem(COVERAGE_HISTORY_KEY, JSON.stringify({ version: COVERAGE_HISTORY_VERSION, points }));
  } catch {
    // storage unavailable (private browsing, quota, etc.) — the curve just won't grow
  }
}

// The history with today's coverage folded in. Returns the same array when
// nothing should be written, so a caller can tell a no-op by identity.
//
// A change that is undone the same day — a word answered wrong after it was
// answered right — takes that day's point back out, because the day then
// ends where the previous point already stands. A date earlier than the last
// point (a device clock set back) writes nothing rather than putting the
// history out of order.
export function addCoveragePoint(points, date, pct) {
  const last = points[points.length - 1];
  if (!last) return [{ date, pct }];
  if (date < last.date) return points;

  if (date === last.date) {
    if (pct === last.pct) return points;
    const before = points[points.length - 2];
    if (before && before.pct === pct) return points.slice(0, -1);
    return [...points.slice(0, -1), { date, pct }];
  }

  return pct === last.pct ? points : [...points, { date, pct }];
}

// Explicit light/dark choice, separate from the progress blob so a reset of
// one doesn't touch the other. No stored value means "follow the OS" —
// see useThemeMode.js.
const THEME_KEY = "italiano:theme:v1";

export function loadThemeMode() {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch {
    return null;
  }
}

export function saveThemeMode(mode) {
  try {
    if (mode) {
      localStorage.setItem(THEME_KEY, mode);
    } else {
      localStorage.removeItem(THEME_KEY);
    }
  } catch {
    // storage unavailable (private browsing, quota, etc.) — falls back to OS preference
  }
}

// ── The level the learner says they are on ──────────────────────────────
// One level for the whole app, set once in Casa and read by every module
// that has levels. Four modules used to ask separately and three of them
// forgot the answer on every visit, because App.jsx remounts the screen on
// every move — so the question got asked again and again and the app read as
// four opinions about where the learner was.
//
// Its own slot, beside the theme choice above and for the same reasons: a
// reset of one must not touch the other, and the progress blob is held in
// state by long-lived screens and written back whole on every answer, so a
// value written from a settings row would be clobbered by the next graded
// answer from a screen that loaded before it.
//
// A bare string, unversioned, like the theme choice — one scalar the learner
// set by hand has no shape to drift. The migration is the absence of a key:
// a save from before this existed loads as no choice, and the modules fall
// back to the first rung of the ladder (see useLevel.js). Deliberately NOT
// seeded from stageState() — see the note at the top of shared/stage.js on
// why a derived rung must not gate content.
const CHOSEN_LEVEL_KEY = "italiano:level:v1";

export function loadLevelId() {
  try {
    return localStorage.getItem(CHOSEN_LEVEL_KEY);
  } catch {
    return null;
  }
}

// The `typeof` guard is on the write side rather than the read side:
// localStorage stringifies whatever it is handed, so without it
// a missing argument would be stored as the literal "undefined" and sit in
// the slot looking like a choice. Nothing in the app can match that id, so
// the only way out would be the fallback — which is the right screen for the
// wrong reason, and the kind of thing that is invisible until someone reads
// their own storage.
export function saveLevelId(id) {
  try {
    if (typeof id === "string") localStorage.setItem(CHOSEN_LEVEL_KEY, id);
  } catch {
    // storage unavailable (private browsing, quota, etc.) — the choice holds
    // for this session and the next visit opens on the first rung
  }
}
