import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LevelRow from "./LevelRow.jsx";
import { LEVELS } from "../../data/vocab.js";
import { loadLevelId, saveLevelId } from "../../shared/storage.js";

const row = () => screen.getByRole("region", { name: "Your level" });

beforeEach(() => {
  localStorage.clear();
});

describe("LevelRow", () => {
  it("offers every rung of the ladder", () => {
    render(<LevelRow />);

    for (const level of LEVELS) {
      expect(within(row()).getByRole("button", { name: `${level.label} ${level.name}` })).toBeInTheDocument();
    }
  });

  it("opens on A1 when nothing has been chosen", () => {
    render(<LevelRow />);

    expect(within(row()).getByRole("button", { name: "A1 Principiante", pressed: true })).toBeInTheDocument();
    // WCAG 3.1.2 on the written-out answer. "Principiante" also appears as a
    // text node inside the pill itself, so this is scoped to the sentence.
    const sentence = within(row()).getByText(/Now showing/);
    expect(within(sentence).getByText("Principiante")).toHaveAttribute("lang", "it");
  });

  it("stores the pick, so the modules and the next visit read the same answer", async () => {
    const user = userEvent.setup();
    render(<LevelRow />);

    await user.click(screen.getByRole("button", { name: "B1 Intermedio" }));

    expect(loadLevelId()).toBe("B1");
    expect(screen.getByRole("button", { name: "B1 Intermedio", pressed: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "A1 Principiante", pressed: false })).toBeInTheDocument();
  });

  it("shows the stored pick on a fresh mount", () => {
    saveLevelId("B2");
    render(<LevelRow />);

    expect(screen.getByRole("button", { name: "B2 Superiore", pressed: true })).toBeInTheDocument();
  });

  // SC 1.4.1. The chosen pill is marked by a tint and a coloured edge, which
  // is colour on its own — so the answer is also written out in words under
  // the row, and that sentence has to follow the pick.
  it("writes the chosen level out in words, not in colour alone", async () => {
    const user = userEvent.setup();
    render(<LevelRow />);

    expect(within(row()).getByText(/Now showing/)).toHaveTextContent("Now showing A1 Principiante.");

    await user.click(screen.getByRole("button", { name: "C1 Avanzato" }));
    expect(within(row()).getByText(/Now showing/)).toHaveTextContent("Now showing C1 Avanzato.");
  });

  // The row has to say what the setting does, because nothing else on the
  // Casa screen changes when it is pressed.
  it("says which screens the choice reaches", () => {
    render(<LevelRow />);

    expect(within(row()).getByText(/Vocabulary, grammar, stories and conversations/)).toBeInTheDocument();
  });
});
