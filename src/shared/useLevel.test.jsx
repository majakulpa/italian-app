import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import useLevel from "./useLevel.js";
import { saveLevelId, loadLevelId } from "./storage.js";

// Three levels, the shape the four data files share: an id, a label and a
// name. Deliberately NOT one of the real ladders — this hook's job is the id
// and the fallback, and a test built on data/vocab.js would break when a
// category is renamed.
const LEVELS = [
  { id: "A1", label: "A1", name: "Principiante" },
  { id: "A2", label: "A2", name: "Elementare" },
  { id: "B1", label: "B1", name: "Intermedio" },
];

function Probe() {
  const { level, choose } = useLevel(LEVELS);
  return (
    <div>
      <p data-testid="level">{level.id}</p>
      {LEVELS.map((lv) => (
        <button key={lv.id} onClick={() => choose(lv)}>
          pick {lv.id}
        </button>
      ))}
    </div>
  );
}

const shown = () => screen.getByTestId("level").textContent;

beforeEach(() => {
  localStorage.clear();
});

describe("useLevel", () => {
  // A1 is the default, and it is the *first rung*, not a guess from
  // progress: shared/stage.js forbids gating content on the derived stage.
  it("resolves the first rung when nothing has been chosen", () => {
    render(<Probe />);
    expect(shown()).toBe("A1");
  });

  it("resolves the stored id to that ladder's own level object", () => {
    saveLevelId("B1");
    render(<Probe />);
    expect(shown()).toBe("B1");
  });

  it("writes the id on a pick, and shows it straight away", async () => {
    const user = userEvent.setup();
    render(<Probe />);

    await user.click(screen.getByRole("button", { name: "pick A2" }));

    expect(shown()).toBe("A2");
    expect(loadLevelId()).toBe("A2");
  });

  it("keeps the choice across a remount, which is what the pickers never did", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Probe />);
    await user.click(screen.getByRole("button", { name: "pick B1" }));
    unmount();

    render(<Probe />);
    expect(shown()).toBe("B1");
  });

  // The load-bearing fallback. An id from a save written by a later version
  // of the app — or by an earlier one whose ladder has since been edited —
  // matches no level, and `find` returns undefined. Threading that into a
  // module would blank the screen on `level.categories`. It has to come back
  // as the first rung instead.
  it("falls back to the first rung for an id no level matches", () => {
    saveLevelId("C2");
    render(<Probe />);
    expect(shown()).toBe("A1");
  });
});
