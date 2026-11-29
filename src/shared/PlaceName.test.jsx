import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ItalianSubtitle, StationName } from "./PlaceName.jsx";
import { TOKENS, CITY_ACCENTS } from "./theme.js";

describe("ItalianSubtitle", () => {
  it("marks its text as Italian, because the English heading above it is not", () => {
    render(<ItalianSubtitle color={TOKENS.ink}>L&rsquo;Officina</ItalianSubtitle>);

    expect(screen.getByText("L’Officina")).toHaveAttribute("lang", "it");
  });

  // The contrast rule, and the reason this component exists rather than a
  // span at each of a dozen call sites. The subtitle takes the colour its
  // heading uses, at full strength: `opacity` is a silent fade nothing in the
  // suite measures, and `TOKENS.inkSoft` is paired with the page rather than
  // with grape or lemon. A 1.27:1 label has already shipped in this repo by
  // inheriting a colour nobody set, and jsdom computes no cascade, so the one
  // thing an arithmetic check can hold is that the colour was *stated*.
  it("paints itself in the colour it is handed, undimmed", () => {
    render(
      <ItalianSubtitle color={CITY_ACCENTS.grape.ink}>Il Cantiere</ItalianSubtitle>,
    );

    const subtitle = screen.getByText("Il Cantiere");
    expect(subtitle.style.color).not.toBe("");
    expect(subtitle.style.opacity).toBe("");
  });

  // Size, weight and letter-spacing are what tell it apart from the heading,
  // which is the whole of the budget it has.
  it("is quieter than its heading by size and weight rather than by colour", () => {
    render(
      <ItalianSubtitle color={TOKENS.ink} size={11}>
        La Piazza
      </ItalianSubtitle>,
    );

    expect(screen.getByText("La Piazza")).toHaveStyle({ fontSize: "11px", fontWeight: "500" });
  });
});

describe("StationName", () => {
  const station = { name: "Word list", italian: "La Riserva" };

  it("leads with the English name and leaves it unmarked", () => {
    render(<StationName station={station} color={TOKENS.ink} />);

    expect(screen.getByText("Word list").closest("[lang]")).toBeNull();
  });

  it("draws the Italian name under it, marked, in the same ink", () => {
    render(<StationName station={station} color={CITY_ACCENTS.lemon.ink} />);

    const english = screen.getByText("Word list");
    const italian = screen.getByText("La Riserva");

    expect(italian).toHaveAttribute("lang", "it");
    expect(italian.style.color).toBe(english.style.color);
    expect(italian.style.color).not.toBe("");
  });

  // "Vocabulary" is the bench whose name was already English, and inventing
  // an Italian second name for it to fill the slot would be decoration.
  it("draws no subtitle for a station that has no Italian name", () => {
    const { container } = render(<StationName station={{ name: "Vocabulary" }} color={TOKENS.ink} />);

    expect(screen.getByText("Vocabulary")).toBeInTheDocument();
    expect(container.querySelector("[lang]")).toBeNull();
  });
});
