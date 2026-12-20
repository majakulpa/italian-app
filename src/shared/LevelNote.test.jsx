import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import LevelNote from "./LevelNote.jsx";
import { LEVEL_ACCENTS } from "./theme.js";

const level = { id: "B1", label: "B1", name: "Intermedio", ...LEVEL_ACCENTS.B1 };

describe("LevelNote", () => {
  // The whole reason it exists: the level filters the list below from a
  // setting that lives on another screen, so this line has to carry both
  // halves — which level, and where it is set.
  it("names the level and says where it is changed", () => {
    render(<LevelNote level={level} />);

    expect(screen.getByText(/change your level in/)).toHaveTextContent(
      "B1 Intermedio · change your level in Profile",
    );
  });

  // WCAG 3.1.2: the one Italian word on the line is marked and the English
  // around it is not — a screen reader reading "Intermedio" with English
  // pronunciation rules says a different word.
  //
  // The place name used to be "Casa" and used to be marked too. It is the
  // English "Profile" now — the word painted on the map header's control and
  // on the heading that control opens onto, with the Italian a subtitle in
  // both places — so marking it would be the inverse bug: a `lang="it"` on an
  // English string. Nothing automated catches that — src/a11y.test.jsx records
  // that axe cannot see a wrong `lang` — so the assertion is spelled out.
  it("marks the Italian word as Italian and leaves the English alone", () => {
    render(<LevelNote level={level} />);

    expect(screen.getByText("Intermedio")).toHaveAttribute("lang", "it");
    expect(screen.getByText(/change your level in/)).not.toHaveAttribute("lang");
    expect(screen.queryByText("Casa")).toBeNull();
    expect(screen.getByText(/Profile/).closest("[lang]")).toBeNull();
  });

  // accentDeep, never accent: accent is a fill colour and theme.js's own
  // note says long text on it fails contrast. accentDeep is the one measured
  // text-grade on paper in both palettes.
  it("paints the level in its own deep accent, not its fill accent", () => {
    render(<LevelNote level={level} />);

    const marker = screen.getByText("Intermedio").parentElement;
    expect(marker.style.color).toBe(LEVEL_ACCENTS.B1.accentDeep);
    expect(marker.style.color).not.toBe(LEVEL_ACCENTS.B1.accent);
  });

  // It is a statement, not a control: Profile is reached from the map's
  // header, and none of the four module home screens is handed a route there.
  it("offers nothing to press", () => {
    render(<LevelNote level={level} />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });
});
