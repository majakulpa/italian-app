import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { EPISODES } from "../serial.js";
import { reportFor } from "./reports.js";

// The registry is one line per episode, which is the only way it can be wrong:
// a new episode whose report nobody imported, or an import wired to the wrong
// file. Both would reach the reader as a crash or — worse — as another
// episode's figures printed under this episode's title, which is a measured
// number saying something false. So both are checked here.

describe("reportFor", () => {
  it("has a committed report for every shipped episode", () => {
    const missing = EPISODES.filter((episode) => !reportFor(episode)).map((episode) => episode.id);
    expect(missing).toEqual([]);
  });

  // Not just "a report": the report that names this episode. An import pointing
  // at the wrong file would still return an object with every field the screen
  // reads, and the screen would print it without complaint.
  it("returns the report that names the episode it was asked about", () => {
    for (const episode of EPISODES) {
      expect(reportFor(episode).episodeId, episode.id).toBe(episode.id);
    }
  });

  // The same bytes the release gate reads off disk with node:fs
  // (src/data/serial.test.js). Two routes to one file cannot disagree, but a
  // build step that rewrote JSON on import could — and if the screen's copy
  // ever stopped being the gate's copy, every figure on the episode card would
  // be unmeasured while the gate stayed green.
  it("serves the same JSON the gate reads off disk", () => {
    for (const episode of EPISODES) {
      const onDisk = JSON.parse(
        readFileSync(path.join(process.cwd(), "src", "data", "serial-reports", `${episode.id}.json`), "utf8"),
      );
      expect(reportFor(episode), episode.id).toEqual(onDisk);
    }
  });

  // There is no fallback branch, deliberately — see the note in reports.js.
  // An id nothing has measured comes back undefined rather than as a
  // reassuring null, and a screen built on it fails loudly.
  it("returns nothing at all for an episode it has never measured", () => {
    expect(reportFor({ id: "ep99" })).toBeUndefined();
  });
});
