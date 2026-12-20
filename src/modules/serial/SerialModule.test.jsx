import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SerialModule from "./SerialModule.jsx";
import { EPISODES, SEASONS } from "../../data/serial.js";
import { reportFor } from "../../data/serial-reports/reports.js";
import { loadProgress, saveProgress, episodeKey, isEpisodeRead } from "../../shared/storage.js";
import * as speech from "../../shared/speech.js";

const EP = EPISODES[0];
const REPORT = reportFor(EP);
const PAGES = EP.pages.length;

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  // Every SpeakButton returns null without this, so the page's one speaker is
  // only assertable with speech present. The same stub the other reader tests
  // use.
  vi.spyOn(speech, "isSpeechSupported").mockReturnValue(true);
  vi.spyOn(speech, "speakItalian").mockImplementation(() => {});
});

const openEpisode = async (user) => {
  await user.click(screen.getByRole("button", { name: /Read the episode/ }));
};

describe("the episode hub", () => {
  it("names the serial in both languages, and its season in Italian", () => {
    render(<SerialModule onExit={() => {}} />);

    expect(screen.getByRole("heading", { name: "The serial La Serie" })).toBeInTheDocument();
    // `name` never carries lang, `italian` always does — the contract
    // shared/PlaceName.jsx states and districts.test.js pins on the data.
    expect(screen.getByText("The serial").closest("[lang]")).toBeNull();
    expect(screen.getByText("La Serie").closest("[lang]")).toHaveAttribute("lang", "it");
    expect(screen.getByText(SEASONS[0].id).closest("[lang]")).toHaveAttribute("lang", "it");
  });

  it("draws every episode, titled in Italian and numbered in its season", () => {
    render(<SerialModule onExit={() => {}} />);

    for (const [i, episode] of SEASONS[0].episodes.entries()) {
      expect(screen.getByText(`Episode ${i + 1}`), episode.id).toBeInTheDocument();
      const title = screen.getByRole("heading", { level: 3, name: episode.title });
      expect(title, episode.id).toHaveAttribute("lang", "it");
    }
  });

  // ── The figures, and that they come off the report ──────────────────
  // Not "a percentage is on screen": the exact numbers the committed report
  // holds. src/data/serial.js is explicit that these "are not retyped
  // judgements", so a card that drew 98% because somebody rounded it, or 97.2%
  // because somebody copied the experiment's headline, is the defect.
  it("states the measured figures the committed report holds", () => {
    render(<SerialModule onExit={() => {}} />);

    expect(screen.getByText(`${REPORT.lexiconOnlyCoverage}%`)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`${REPORT.contentWords} content words`))).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`${EP.newWords.length} new ones`))).toBeInTheDocument();
  });

  // The one figure the design draws that this screen refuses. serial.js:
  // "'7 min' is not measurable and is refused the same way the scene brief's
  // 'circa 12 minuti' was." A minutes figure appearing here would be a number
  // nobody measured, dressed as one of the three beside it.
  it("shows no reading-time estimate anywhere", () => {
    const { container } = render(<SerialModule onExit={() => {}} />);

    expect(container.textContent).not.toMatch(/\bmin\b|\bminut/i);
  });

  it("marks an episode read once storage says it is, and offers it again", () => {
    saveProgress({ words: { [episodeKey(EP)]: "done" }, schedule: {} });
    render(<SerialModule onExit={() => {}} />);

    // The tick is never the only signal: the word beside it carries the
    // meaning (AnswerMark's rule, applied to a state badge).
    expect(screen.getByText("Read")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Read it again/ })).toBeInTheDocument();
  });

  it("leaves for the hub that opened it, by the name it was given", async () => {
    const user = userEvent.setup();
    const onExit = vi.fn();
    render(<SerialModule onExit={onExit} exitLabel="Reading" />);

    await user.click(screen.getByRole("button", { name: "Reading" }));
    expect(onExit).toHaveBeenCalled();
  });

  it("falls back to the module list when nothing says where it was opened from", () => {
    render(<SerialModule onExit={() => {}} />);

    expect(screen.getByRole("button", { name: "All modules" })).toBeInTheDocument();
  });
});

describe("the reader", () => {
  it("opens on the first page and says which page that is", async () => {
    const user = userEvent.setup();
    render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);

    expect(screen.getByRole("heading", { level: 2, name: EP.title })).toHaveAttribute("lang", "it");
    expect(screen.getByRole("heading", { level: 3, name: `Page 1 of ${PAGES}` })).toBeInTheDocument();
  });

  it("shows one page of prose at a time, marked as Italian", async () => {
    const user = userEvent.setup();
    render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);

    for (const paragraph of EP.pages[0]) {
      // Split by the marked words, so the assertion is on the paragraph's own
      // container rather than on an exact string match.
      const found = screen.getByText((_, node) => node?.tagName === "P" && node.textContent === paragraph);
      expect(found).toHaveAttribute("lang", "it");
    }
    // And nothing from the next page is on screen.
    expect(screen.queryByText((_, node) => node?.tagName === "P" && node.textContent === EP.pages[1][0])).toBeNull();
  });

  it("walks forward and back through every page", async () => {
    const user = userEvent.setup();
    render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);

    // Nothing to go back to on page one, so there is no Previous to press.
    expect(screen.queryByRole("button", { name: /Previous/ })).toBeNull();

    for (let page = 2; page <= PAGES; page++) {
      await user.click(screen.getByRole("button", { name: /Next page/ }));
      expect(screen.getByRole("heading", { level: 3, name: `Page ${page} of ${PAGES}` })).toBeInTheDocument();
    }

    // The last page's forward control is the one that finishes, so there is no
    // Next left to press.
    expect(screen.queryByRole("button", { name: /Next page/ })).toBeNull();

    await user.click(screen.getByRole("button", { name: /Previous/ }));
    expect(screen.getByRole("heading", { level: 3, name: `Page ${PAGES - 1} of ${PAGES}` })).toBeInTheDocument();
  });

  // Turning a page replaces every word on screen and moves nothing else: the
  // Next button stays mounted, so focus survives and a screen reader is told
  // nothing at all. The page heading is the one node that states what changed.
  // This is the assertion that would fail if someone deleted the effect.
  it("moves focus to the new page's heading on arrival and on every turn", async () => {
    const user = userEvent.setup();
    render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);

    expect(screen.getByRole("heading", { level: 3, name: `Page 1 of ${PAGES}` })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: /Next page/ }));
    expect(screen.getByRole("heading", { level: 3, name: `Page 2 of ${PAGES}` })).toHaveFocus();
  });

  it("plays the whole page rather than one paragraph at a time", async () => {
    const user = userEvent.setup();
    render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);

    // One speaker on the page, not one per paragraph — page 1 has four.
    const speakers = screen.getAllByRole("button", { name: "Read this page aloud" });
    expect(speakers).toHaveLength(1);

    await user.click(speakers[0]);
    expect(speech.speakItalian).toHaveBeenCalledWith(EP.pages[0].join(" "));
  });

  // The one SpeakButton in the app with a visible twin, so the one place where
  // SpeakButton returning null leaves something behind. The twin is
  // `aria-hidden` — it is the button's own name, drawn rather than read twice —
  // so on an engine with no speech synthesis the unguarded version painted the
  // words "Read this page aloud" next to nothing and told assistive tech
  // nothing at all.
  //
  // Neither gate above this one can see it. e2e/ is Chromium only and
  // deliberately so (playwright.config.js explains why), and every jsdom suite
  // in the repo stubs isSpeechSupported() to true in `beforeEach`, including
  // this file — so the no-speech branch is only reachable by saying so.
  it("draws no label for the speaker where speech is not supported", async () => {
    speech.isSpeechSupported.mockReturnValue(false);
    const user = userEvent.setup();
    const { container } = render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);

    // The page itself is there — only the speaker row is gone.
    expect(screen.getByRole("heading", { level: 3, name: `Page 1 of ${PAGES}` })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Read this page aloud" })).toBeNull();
    expect(container.textContent).not.toMatch(/Read this page aloud/);
  });

  it("goes back to the episode list without marking the episode read", async () => {
    const user = userEvent.setup();
    render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);

    await user.click(screen.getByRole("button", { name: "The serial" }));
    expect(screen.getByRole("heading", { name: "The serial La Serie" })).toBeInTheDocument();
    expect(isEpisodeRead(loadProgress(), EP)).toBe(false);
  });
});

describe("the declared new words", () => {
  // The three words the episode declared, found in the prose by the same
  // normalisation the release gate's arm 3 uses. serial.test.js pins that every
  // declaration is spelled somewhere in its own prose, which is what keeps this
  // from silently marking nothing.
  const firstMarked = () => screen.getAllByRole("button", { name: "sala" })[0];

  it("marks a declared word in the prose and nothing else", async () => {
    const user = userEvent.setup();
    render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);

    expect(firstMarked()).toBeInTheDocument();
    // A word the episode did not declare is plain prose, even though it is just
    // as likely to be unfamiliar — the reader marks the deliberate ones only
    // (design screen 14), because anything else would be a claim about this
    // learner's boxes rather than about the text.
    expect(screen.queryByRole("button", { name: "pavimento" })).toBeNull();
  });

  it("opens both glosses on a tap, named by language", async () => {
    const user = userEvent.setup();
    render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);
    await user.click(firstMarked());

    const bar = screen.getByRole("group", { name: "New word" });
    // The headword carries its article, exactly as serial.js declares it.
    expect(within(bar).getByText("la sala")).toHaveAttribute("lang", "it");
    expect(within(bar).getByText("English")).toBeInTheDocument();
    expect(within(bar).getByText(EP.newWords[0].en)).toBeInTheDocument();
    expect(within(bar).getByText("Polish")).toBeInTheDocument();
    expect(within(bar).getByText(EP.newWords[0].pl)).toHaveAttribute("lang", "pl");
  });

  // FOCUS DELIBERATELY DOES NOT MOVE, the same ruling the story reader's gloss
  // bar makes: the bar opens at the bottom of the viewport, so tapping a word
  // never loses the reader's place. The spoken half is the live region, which
  // stays mounted and starts empty — the only shape announced reliably across
  // AT/browser pairs.
  it("announces the word without moving focus off the paragraph", async () => {
    const user = userEvent.setup();
    render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);

    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    const word = firstMarked();
    await user.click(word);
    expect(word).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("la sala: hall · screening room; Polish sala");
  });

  it("closes on the close button and on Escape", async () => {
    const user = userEvent.setup();
    render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);

    await user.click(firstMarked());
    await user.click(screen.getByRole("button", { name: "Close new word" }));
    expect(screen.queryByRole("group", { name: "New word" })).toBeNull();

    await user.click(firstMarked());
    expect(screen.getByRole("group", { name: "New word" })).toBeInTheDocument();
    // Nothing in the bar holds focus, so Escape has to work from wherever the
    // learner's focus happens to be — which is the word she tapped.
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("group", { name: "New word" })).toBeNull();
  });

  // The handler is on the document rather than on the bar, because nothing in
  // the bar holds focus — so every keystroke anywhere on the screen reaches it
  // while a word is open, and all but one of them must be ignored. Arrow keys
  // in particular: a learner scrolling the page with the keyboard would
  // otherwise have the gloss shut itself.
  it("ignores every key that is not Escape", async () => {
    const user = userEvent.setup();
    render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);

    await user.click(firstMarked());
    await user.keyboard("{ArrowDown}{Enter} a");
    expect(screen.getByRole("group", { name: "New word" })).toBeInTheDocument();
  });

  // The bar is docked to the viewport rather than to the word, so without the
  // close it would survive a page turn and sit there glossing a word that is
  // nowhere on screen — with the live region having announced it against a page
  // it does not belong to.
  it("closes when the page turns", async () => {
    const user = userEvent.setup();
    render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);

    await user.click(firstMarked());
    expect(screen.getByRole("group", { name: "New word" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Next page/ }));
    expect(screen.queryByRole("group", { name: "New word" })).toBeNull();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  // A reader who never taps a word would otherwise finish the episode having
  // been told there are three new words and shown none of them. The last page
  // lists all three with both glosses — design screen 17's harvest, with the
  // promise that screen makes about spacing left out, because nothing
  // schedules them (see the MODULE_STATS entry).
  it("lists all three with both glosses on the last page, and promises nothing about review", async () => {
    const user = userEvent.setup();
    render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);

    expect(screen.queryByRole("group", { name: /words this episode told you about/ })).toBeNull();

    for (let i = 1; i < PAGES; i++) {
      await user.click(screen.getByRole("button", { name: /Next page/ }));
    }

    // Scoped to the block: `sala` is also a marked word in the prose above it,
    // and an unscoped query would be ambiguous in exactly the case that matters.
    const block = within(
      screen.getByRole("group", { name: `The ${EP.newWords.length} words this episode told you about` }),
    );
    for (const word of EP.newWords) {
      expect(block.getByText(word.it), word.it).toHaveAttribute("lang", "it");
      expect(block.getByText(word.pl), word.it).toHaveAttribute("lang", "pl");
      expect(block.getByText(word.en), word.it).toBeInTheDocument();
    }
    // Each gloss is named by its language rather than run together with the
    // other. `la sala` glosses as "hall · screening room" in English and "sala"
    // in Polish, and serial.js separates senses with the same " · " — so a
    // single line would read as three English senses, the last of them Polish.
    expect(block.getAllByText("English")).toHaveLength(EP.newWords.length);
    expect(block.getAllByText("Polish")).toHaveLength(EP.newWords.length);
  });
});

describe("finishing an episode", () => {
  it("writes it done, returns to the list and leaves it there on reload", async () => {
    const user = userEvent.setup();
    render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);

    for (let i = 1; i < PAGES; i++) {
      await user.click(screen.getByRole("button", { name: /Next page/ }));
    }
    await user.click(screen.getByRole("button", { name: /Finish episode/ }));

    expect(screen.getByRole("heading", { name: "The serial La Serie" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Read it again/ })).toBeInTheDocument();
    expect(isEpisodeRead(loadProgress(), EP)).toBe(true);
  });

  // Reading it again must not un-finish it: the forward control still says
  // Finish on the last page, and pressing it writes the same value over the
  // same key.
  it("stays read when it is read again", async () => {
    const user = userEvent.setup();
    saveProgress({ words: { [episodeKey(EP)]: "done" }, schedule: {} });
    render(<SerialModule onExit={() => {}} />);

    await user.click(screen.getByRole("button", { name: /Read it again/ }));
    for (let i = 1; i < PAGES; i++) {
      await user.click(screen.getByRole("button", { name: /Next page/ }));
    }
    await user.click(screen.getByRole("button", { name: /Finish episode/ }));

    expect(isEpisodeRead(loadProgress(), EP)).toBe(true);
  });

  // The scope ruling, pinned rather than left to a comment. An episode's new
  // words are NOT banked: `scene:` keys exist for words met in a scene and
  // `riserva:` keys for the base vocabulary, and a serial word gets neither
  // until roadmap item 5's argument is settled. The only key finishing writes
  // is the episode's own.
  it("banks no words into the review queue", async () => {
    const user = userEvent.setup();
    render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);

    for (let i = 1; i < PAGES; i++) {
      await user.click(screen.getByRole("button", { name: /Next page/ }));
    }
    await user.click(screen.getByRole("button", { name: /Finish episode/ }));

    const progress = loadProgress();
    expect(Object.keys(progress.words)).toEqual([episodeKey(EP)]);
    expect(progress.schedule).toEqual({});
  });
});
