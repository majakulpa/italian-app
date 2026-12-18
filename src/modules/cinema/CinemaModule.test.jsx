import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CinemaModule from "./CinemaModule.jsx";
import { HALLS } from "./halls.js";
import { STORY_LEVELS } from "../../data/stories.js";
import { EPISODES } from "../../data/serial.js";
import { COVERAGE_FLOOR } from "../../shared/serialGate.js";
import { saveProgress, storyKey, episodeKey } from "../../shared/storage.js";

const a1 = STORY_LEVELS.find((level) => level.id === "A1");
const TOTAL_STORIES = STORY_LEVELS.flatMap((level) => level.stories).length;

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("Il Cinema", () => {
  it("names the district and draws both halls", () => {
    render(<CinemaModule onExit={() => {}} />);

    expect(screen.getByRole("heading", { name: "Reading Il Cinema" })).toBeInTheDocument();
    for (const hall of HALLS) {
      expect(screen.getByRole("button", { name: new RegExp(hall.name) }), hall.id).toBeInTheDocument();
    }
  });

  // The hub is a front door, not a screen with content of its own, so what it
  // must get right is the counts — a hall badge that disagreed with the module
  // behind it would be the invented-figure mistake benches.js spends its
  // header on.
  it("counts stories and episodes out of storage", () => {
    render(<CinemaModule onExit={() => {}} />);

    expect(screen.getByRole("button", { name: /Graded readers/ })).toHaveTextContent(`0 / ${TOTAL_STORIES} stories`);
    expect(screen.getByRole("button", { name: /The serial\s+La Serie/ })).toHaveTextContent(
      `0 / ${EPISODES.length} episodes`,
    );
  });

  it("moves both badges when storage says so", () => {
    saveProgress({
      words: {
        [storyKey(a1, a1.stories[0])]: "done",
        [episodeKey(EPISODES[0])]: "done",
      },
      schedule: {},
    });
    render(<CinemaModule onExit={() => {}} />);

    expect(screen.getByRole("button", { name: /Graded readers/ })).toHaveTextContent(`1 / ${TOTAL_STORIES} stories`);
    expect(screen.getByRole("button", { name: /The serial\s+La Serie/ })).toHaveTextContent(
      `1 / ${EPISODES.length} episodes`,
    );
  });

  // ── The ruling this district exists to make visible ──────────────────
  // districts.js predicted a padlock on the serial and there is none, because
  // nothing has measured a threshold to put on one. What the card carries
  // instead is the gate that *has* run — author-side, before the episode was
  // in the data file — and the figure in that sentence is COVERAGE_FLOOR
  // itself rather than a number retyped off the mockup.
  it("puts no padlock on the serial, and says what is measured instead", () => {
    render(<CinemaModule onExit={() => {}} />);

    const serial = screen.getByRole("button", { name: /The serial\s+La Serie/ });
    expect(serial).not.toHaveAttribute("aria-disabled");
    expect(serial).toHaveTextContent(`${COVERAGE_FLOOR}% built from words you already have`);
    expect(serial).toHaveTextContent("No padlock");
  });

  it("leaves neither hall out of the tab order", () => {
    render(<CinemaModule onExit={() => {}} />);

    for (const hall of HALLS) {
      const card = screen.getByRole("button", { name: new RegExp(hall.name) });
      card.focus();
      expect(document.activeElement, hall.id).toBe(card);
    }
  });

  // The readers are unchanged behind this door, which is the whole claim made
  // for making the district a hub rather than replacing them — and their back
  // link now says where it goes.
  it("opens the graded readers, whose back link names Il Cinema", async () => {
    const user = userEvent.setup();
    render(<CinemaModule onExit={() => {}} />);

    await user.click(screen.getByRole("button", { name: /Graded readers/ }));
    expect(screen.getByText("Quattro pagine")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /All modules/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reading" }));
    expect(screen.getByRole("heading", { name: "Reading Il Cinema" })).toBeInTheDocument();
  });

  it("opens La Serie and comes back to the cinema", async () => {
    const user = userEvent.setup();
    render(<CinemaModule onExit={() => {}} />);

    await user.click(screen.getByRole("button", { name: /The serial\s+La Serie/ }));
    expect(screen.getByRole("heading", { name: "The serial La Serie" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reading" }));
    expect(screen.getByRole("heading", { name: "Reading Il Cinema" })).toBeInTheDocument();
  });

  // The hub stays mounted while a hall is open, so its counts would otherwise
  // still be the ones it read when the cinema was first opened. Reading an
  // episode to the end and coming back is the cheapest proof that the re-read
  // on the way back actually happens.
  it("re-reads storage on the way back, so a finished episode shows at once", async () => {
    const user = userEvent.setup();
    render(<CinemaModule onExit={() => {}} />);

    await user.click(screen.getByRole("button", { name: /The serial\s+La Serie/ }));
    await user.click(screen.getByRole("button", { name: /Read the episode/ }));
    for (let i = 1; i < EPISODES[0].pages.length; i++) {
      await user.click(screen.getByRole("button", { name: /Next page/ }));
    }
    await user.click(screen.getByRole("button", { name: /Finish episode/ }));
    await user.click(screen.getByRole("button", { name: "Reading" }));

    expect(screen.getByRole("button", { name: /The serial\s+La Serie/ })).toHaveTextContent(
      `1 / ${EPISODES.length} episodes`,
    );
  });

  it("leaves for the city from the back link", async () => {
    const user = userEvent.setup();
    const onExit = vi.fn();
    render(<CinemaModule onExit={onExit} />);

    await user.click(screen.getByRole("button", { name: "Home" }));
    expect(onExit).toHaveBeenCalled();
  });
});
