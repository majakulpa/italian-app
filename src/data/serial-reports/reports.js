// The committed measurement reports, as something a screen can read.
//
// src/data/serial.test.js reads these files off disk with node:fs, because the
// release gate runs under Node and wants the bytes. A reading screen runs in a
// browser and cannot, so this is the same files imported at build time — one
// line per shipped episode, which is the only maintenance it asks for.
//
// ── Why the figures are not on the episode instead ──────────────────────────
// Because src/data/serial.js says they are not its to hold: "The figures are
// not retyped judgements: they come off src/data/serial-reports/ep1.json". A
// `contentWords: 503` field on the episode would be a number somebody typed,
// and the next person to edit a paragraph would have no reason to suspect it
// had gone stale — where the report's own textSha256 makes exactly that a test
// failure. So the screen reads the measurement, never a copy of it.
//
// ── Why there is no missing-report fallback ─────────────────────────────────
// There cannot be a shipped episode without one: arm 1 of the gate
// (shared/serialGate.js) fails the suite for an episode whose report is absent,
// and reports.test.js pins that every entry in EPISODES resolves here to a
// report that names it. An `?? null` would be an unreachable branch pretending
// to be caution, and a screen built on it would render a measured figure as a
// blank rather than failing loudly in the one place that can still be fixed.
import ep1 from "./ep1.json";

const REPORTS = { ep1 };

export function reportFor(episode) {
  return REPORTS[episode.id];
}
