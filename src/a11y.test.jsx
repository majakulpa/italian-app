import { describe, it, beforeEach, afterEach, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App.jsx";
import VocabModule from "./modules/vocab/VocabModule.jsx";
import GrammarModule from "./modules/grammar/GrammarModule.jsx";
import ConversationsModule from "./modules/conversations/ConversationsModule.jsx";
import StoriesModule from "./modules/stories/StoriesModule.jsx";
import ReviewModule from "./modules/review/ReviewModule.jsx";
import MappeModule from "./modules/mappe/MappeModule.jsx";
import ArticoliModule from "./modules/articoli/ArticoliModule.jsx";
import RiservaModule from "./modules/riserva/RiservaModule.jsx";
import { FONDAMENTALE } from "./data/fondamentale.js";
import FalsiAmiciModule from "./modules/falsiAmici/FalsiAmiciModule.jsx";
import OfficinaModule from "./modules/officina/OfficinaModule.jsx";
import { BENCHES } from "./modules/officina/benches.js";
import MercatoModule from "./modules/mercato/MercatoModule.jsx";
import { STALLS } from "./modules/mercato/stalls.js";
import CinemaModule from "./modules/cinema/CinemaModule.jsx";
import { HALLS } from "./modules/cinema/halls.js";
import SerialModule from "./modules/serial/SerialModule.jsx";
import { EPISODES } from "./data/serial.js";
import ScenesModule from "./modules/scene/ScenesModule.jsx";
import { SCENES } from "./data/scenes.js";
import { expectNoViolations } from "./test/a11y.js";
import { LEVELS } from "./data/vocab.js";
import { GRAMMAR_LEVELS } from "./data/grammar.js";
import { STORY_LEVELS } from "./data/stories.js";
import { CONVERSATION_LEVELS } from "./data/conversations.js";
import { MAPS } from "./data/mappe.js";
import { STRANDS, ZERO, filled } from "./data/articoli.js";
import { TRAP_SETS, FALSI_AMICI } from "./data/falsiAmici.js";
import { saveProgress, saveCoverageHistory, wordKey, drillKey, trapCaughtKey, riservaKey, articoliKey, saveLevelId } from "./shared/storage.js";
import { reviewItem } from "./shared/srs.js";
import { DISTRICTS } from "./shared/districts.js";
import { STAGES, formStage } from "./shared/stage.js";
import * as speech from "./shared/speech.js";
import { save as saveSceneKey, forget as forgetSceneKey } from "./shared/partnerKey.js";
import { FAKE_KEY } from "./test/fakeKey.js";
import { useFastKdf } from "./test/fastKdf.js";
import { RateLimitError } from "@anthropic-ai/sdk";

// Accessibility is the one property that isn't any single component's — a
// screen is only usable if the shell, the module and the shared pieces all
// behave, and a regression usually arrives with a component that renders
// fine in isolation. So the axe scans live together here, one per screen the
// app can actually be in, in the same spirit as levels.test.js holding the
// cross-module data invariants.
//
// These scans cover the structural half of WCAG 2.1 AA — names, roles,
// states, headings, focusability. The colour half can't run in jsdom (no
// paint) and is checked arithmetically in shared/theme.test.js instead.

// An axe pass over a whole screen is heavier than an ordinary assertion —
// a story reader is a few hundred nodes — and the default 5s runs out on a
// loaded machine long before anything is actually wrong.
vi.setConfig({ testTimeout: 30000 });

const a1Vocab = LEVELS.find((l) => l.id === "A1");
const greetings = a1Vocab.categories.find((c) => c.id === "greetings");
const a1Grammar = GRAMMAR_LEVELS.find((l) => l.id === "A1");
const presentAre = a1Grammar.topics.find((t) => t.id === "present-are");
const a1Story = STORY_LEVELS.find((l) => l.id === "A1").stories[0];
const zione = MAPS.find((m) => m.id === "zione");
const determinativo = STRANDS[0];
const mapSet = TRAP_SETS.find((s) => s.id === "mappe");

beforeEach(() => {
  localStorage.clear();
  // Four of the Le Scene scans put a scene-partner key in storage, and each
  // derivation at the shipped work factor is seconds of CPU under coverage.
  // What is being audited here is markup, not the key-stretching parameter —
  // see test/fastKdf.js for why that is safe and where the real cost is kept.
  useFastKdf();
  vi.spyOn(Math, "random").mockReturnValue(0.99);
  // jsdom has no SpeechSynthesis, and the speaker buttons are part of what's
  // being audited — pretend it's there, as it is in every browser this ships to.
  vi.spyOn(speech, "isSpeechSupported").mockReturnValue(true);
  vi.spyOn(speech, "speakItalian").mockImplementation(() => {});
  vi.spyOn(speech, "primeSpeech").mockImplementation(() => {});
  // Same argument for recognition: jsdom has none, and Le Scene's microphone
  // is one of the controls being audited. Without this the control renders its
  // "this browser cannot listen" sentence instead, and the button — which is
  // the thing with a name, a pressed state and a hold gesture to get wrong —
  // would never be scanned.
  window.SpeechRecognition = class {
    start() {}
    stop() {}
  };
});

afterEach(() => {
  delete window.SpeechRecognition;
  // The decrypted scene-partner key lives in module memory, which localStorage.clear()
  // does not touch — so it has to be dropped explicitly between scans.
  forgetSceneKey();
  vi.restoreAllMocks();
});

describe("the app shell", () => {
  // Two states, not one: the city on a fresh account has shut districts on
  // it, and a shut district is a different bit of markup from an open one
  // (aria-disabled, a padlock, a note underneath). Scanning only the seeded
  // map would leave the day-one screen — the one every learner sees first —
  // unaudited.
  it("has an accessible city map on a fresh account, shut districts and all", async () => {
    const { container } = render(<App />);
    await expectNoViolations(container, { fragment: false });
  });

  // The tab bar replaced the navigation menu, and the state worth scanning is
  // the one the menu used to cover: a module open underneath it, with a tab
  // other than the first marked current.
  //
  // Reached off the map since the bar came down to Home and Review
  // (shared/TabBar.jsx) — the Words tab was a second door to L'Officina's own
  // tile and came off. Review is the tab marked current here.
  it("has an accessible tab bar over a module, with a tab other than the map current", async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole("button", { name: /Words\s+L'Officina/ }));
    await user.click(screen.getByRole("button", { name: /Vocabulary/ }));
    await expectNoViolations(container, { fragment: false });
  });

  // Casa has two coverage states that are different markup: a sentence where
  // there is no curve yet, and an SVG image with a caption once there is.
  it("has an accessible Casa before the curve exists, settings and all", async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole("button", { name: "Open Profile" }));
    await expectNoViolations(container, { fragment: false });
  });

  it("has an accessible Casa with a coverage curve drawn", async () => {
    saveCoverageHistory([
      { date: "2020-01-01", pct: 0 },
      { date: "2020-02-01", pct: 4 },
    ]);
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole("button", { name: "Open Profile" }));
    expect(screen.getByRole("img", { name: /^Coverage from/ })).toBeInTheDocument();
    await expectNoViolations(container, { fragment: false });
  });

  // Casa's scene-key row has two states as well, and they are entirely
  // different markup: a two-field form, and a sentence plus a Remove button.
  // The scan above catches the form (it is the default), so this one catches
  // the other half. Real PBKDF2 runs to get there, which is why it saves
  // through partnerKey rather than writing a fixture into the slot by hand — a
  // handwritten blob would not decrypt, and the row would draw the wrong state.
  it("has an accessible Casa with a scene-partner key already stored", async () => {
    await saveSceneKey(FAKE_KEY, "4821");
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole("button", { name: "Open Profile" }));
    expect(screen.getByRole("button", { name: "Remove the key" })).toBeInTheDocument();
    await expectNoViolations(container, { fragment: false });
  });

  // Lo Stadio with all three kinds of rung on it — established, current and
  // above — and the vorrei card, which is only drawn while stage 5 is above.
  it("has an accessible Lo Stadio, every kind of rung and the vorrei card", async () => {
    const stageOne = GRAMMAR_LEVELS.flatMap((level) =>
      level.topics.flatMap((topic) => topic.drills.filter((item) => formStage(topic, item) === 1).map((item) => drillKey(level, topic, item))),
    );
    saveProgress({ words: Object.fromEntries(stageOne.slice(0, 4).map((key) => [`stage-evidence:${key}`, "produced"])), schedule: {} });
    const user = userEvent.setup();
    const { container } = render(<App />);
    await user.click(screen.getByRole("button", { name: "Open Profile" }));
    await user.click(screen.getByRole("button", { name: /Lo Stadio/ }));
    expect(screen.getByText("You are here · 0 of 4 items")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Perché vedi/ })).toBeInTheDocument();
    await expectNoViolations(container, { fragment: false });

    for (const { name } of STAGES) {
      expect(screen.getByText(name).closest("[lang]")).toHaveAttribute("lang", "it");
    }
  });

  // This used to assert the opposite — that each of the tab labels carried
  // lang="it" — and it was right to, because they were Italian. The bar takes
  // the English noun alone now (shared/TabBar.jsx argues why), so what has to
  // be checked is the absence. A label left marked `lang="it"` would have a
  // screen reader read "Review" with Italian phonetics, and the note at the
  // end of this file records that axe cannot tell what language a string is
  // in — so nothing else in the repo would notice.
  //
  // Two labels, not four: Words and Profile came off the bar. "Open Profile",
  // the control in the map's header that replaced the Profile tab, is checked
  // with them — it is English, it is on the same screen, and it is new.
  it("leaves the English tab labels unmarked, and marks only the Italian half of Casa's heading", async () => {
    const user = userEvent.setup();
    render(<App />);
    const bar = screen.getByRole("navigation", { name: "Sections" });
    expect(within(bar).getAllByRole("button").map((b) => b.textContent)).toEqual(["Home", "Review"]);
    for (const label of ["Home", "Review"]) {
      expect(within(bar).getByText(label).closest("[lang]"), label).toBeNull();
    }
    expect(screen.getByText("Open Profile").closest("[lang]")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Open Profile" }));
    const heading = screen.getByRole("heading", { level: 1, name: "Profile Casa" });
    expect(heading).not.toHaveAttribute("lang");
    expect(within(heading).getByText("Casa")).toHaveAttribute("lang", "it");
  });

  it("has an accessible city map with progress on it and La Piazza open", async () => {
    saveProgress({
      words: {
        [wordKey(a1Vocab, greetings, greetings.words[0])]: "known",
        [drillKey(a1Grammar, presentAre, presentAre.drills[0])]: "known",
      },
      schedule: {
        [wordKey(a1Vocab, greetings, greetings.words[0])]: { box: 1, due: "2020-01-01" },
      },
    });
    const { container } = render(<App />);
    await expectNoViolations(container, { fragment: false });
  });
});

describe("the city map", () => {
  // A locked district must stay operable by keyboard. `disabled` would take
  // it out of the tab order entirely, which is the "door you didn't know was
  // there" the design argues against — so it carries aria-disabled instead,
  // and this is the test that stops anyone swapping it back.
  it("keeps a shut district focusable, and announced as unavailable", () => {
    // La Piazza is the shut one on a fresh account. This used to use Il
    // Cinema, which was shut on a threshold the app could not reach — see
    // districts.js for why that gate went and this example moved.
    //
    // The empty save is written rather than assumed. La Piazza is the only
    // district that can be shut now, and it shuts on the queue being empty,
    // so any progress surviving into this test opens it and the assertion
    // reads as a markup regression instead of the storage leak it is.
    saveProgress({ words: {}, schedule: {} });
    render(<App />);

    const piazza = screen.getByRole("button", { name: /Review\s+La Piazza/ });
    expect(piazza).toHaveAttribute("aria-disabled", "true");
    expect(piazza).not.toBeDisabled();

    piazza.focus();
    expect(document.activeElement).toBe(piazza);
  });

  it("leaves no district out of the tab order, open or shut", () => {
    render(<App />);

    // Both names, because two of the English nouns — Words and Review — are
    // also tab labels, so the English half alone resolves to two buttons.
    for (const { name, italian } of DISTRICTS) {
      const tile = screen.getByRole("button", { name: new RegExp(`${name}\\s+${italian}`) });
      tile.focus();
      expect(document.activeElement, name).toBe(tile);
    }
  });
});

describe("the vocabulary module", () => {
  it("has an accessible home screen", async () => {
    const { container } = render(<VocabModule onExit={() => {}} />);
    await expectNoViolations(container);
  });

  it("has accessible flashcards, front and back", async () => {
    const user = userEvent.setup();
    const { container } = render(<VocabModule onExit={() => {}} />);
    await user.click(screen.getAllByRole("button", { name: "Cards" })[0]);
    await expectNoViolations(container);

    await user.click(screen.getByText("Tap to reveal translation"));
    await expectNoViolations(container);
  });

  it("has an accessible quiz, unanswered and answered", async () => {
    const user = userEvent.setup();
    const { container } = render(<VocabModule onExit={() => {}} />);
    await user.click(screen.getAllByRole("button", { name: "Quiz" })[0]);
    await expectNoViolations(container);

    await user.click(screen.getByRole("button", { name: greetings.words[0].en }));
    await expectNoViolations(container);
  });

  it("has an accessible listening round", async () => {
    const user = userEvent.setup();
    const { container } = render(<VocabModule onExit={() => {}} />);
    await user.click(screen.getAllByRole("button", { name: "Listen" })[0]);
    await expectNoViolations(container);
  });

  it("has an accessible end-of-quiz summary", async () => {
    const user = userEvent.setup();
    const { container } = render(<VocabModule onExit={() => {}} />);
    await user.click(screen.getAllByRole("button", { name: "Quiz" })[0]);

    for (const word of greetings.words) {
      await user.click(screen.getByRole("button", { name: word.en }));
      await user.click(screen.getByRole("button", { name: /Next word|See results/ }));
    }
    await expectNoViolations(container);
  });
});

describe("the grammar module", () => {
  it("has an accessible home screen", async () => {
    const { container } = render(<GrammarModule onExit={() => {}} />);
    await expectNoViolations(container);
  });

  it("has an accessible lesson, conjugation table and all", async () => {
    const user = userEvent.setup();
    const { container } = render(<GrammarModule onExit={() => {}} />);
    await user.click(screen.getAllByRole("button", { name: /Learn/ })[0]);
    await expectNoViolations(container);
  });

  it("has an accessible drill, unanswered and answered", async () => {
    const user = userEvent.setup();
    const { container } = render(<GrammarModule onExit={() => {}} />);
    await user.click(screen.getAllByRole("button", { name: /Drill/ })[0]);
    await expectNoViolations(container);

    await user.click(screen.getByRole("button", { name: presentAre.drills[0].answer }));
    await expectNoViolations(container);
  });

  // A fresh learner is at stage 1, so a wrong pick in the passato prossimo is
  // above her stage: the neutral note in place of the red, and its summary.
  it("has an accessible above-stage pick and the summary line it adds", async () => {
    const passato = GRAMMAR_LEVELS.find((l) => l.id === "B1").topics.find((t) => t.id === "passato-prossimo");
    const user = userEvent.setup();
    // B1 is where the passato prossimo lives, and the level is chosen in
    // Casa now rather than on this screen (shared/useLevel.js).
    saveLevelId("B1");
    const { container } = render(<GrammarModule onExit={() => {}} />);
    await user.click(screen.getAllByRole("button", { name: /Drill/ })[0]);

    const [first, ...rest] = passato.drills;
    await user.click(screen.getByRole("button", { name: first.options.find((o) => o !== first.answer) }));
    await expectNoViolations(container);

    await user.click(screen.getByRole("button", { name: /Next/ }));
    for (const item of rest) {
      await user.click(screen.getByRole("button", { name: item.answer }));
      await user.click(screen.getByRole("button", { name: /Next|See results/ }));
    }
    await expectNoViolations(container);
  });
});

describe("the conversations module", () => {
  it("has an accessible home screen", async () => {
    const { container } = render(<ConversationsModule onExit={() => {}} />);
    await expectNoViolations(container);
  });

  it("has an accessible dialogue, and its recap once it's finished", async () => {
    const user = userEvent.setup();
    const { container } = render(<ConversationsModule onExit={() => {}} />);
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);
    await expectNoViolations(container);

    // Answer every turn by taking the first reply offered, until the recap.
    // A reply button is named by its register followed by the Italian line.
    for (let i = 0; i < 8 && !screen.queryByRole("button", { name: /Practice again/ }); i++) {
      const options = screen.queryAllByRole("button", { name: /^(formal|casual) / });
      if (options.length === 0) break;
      await user.click(options[0]);
    }
    await expectNoViolations(container);
  });
});

describe("the stories module", () => {
  it("has an accessible home screen", async () => {
    const { container } = render(<StoriesModule onExit={() => {}} />);
    await expectNoViolations(container);
  });

  it("has an accessible reader, with a translation shown and a gloss open", async () => {
    const user = userEvent.setup();
    const { container } = render(<StoriesModule onExit={() => {}} />);
    await user.click(screen.getAllByRole("button", { name: /^Read/ })[0]);
    await expectNoViolations(container);

    await user.click(screen.getAllByRole("button", { name: /Show translation/ })[0]);
    await expectNoViolations(container);

    const glossed = Object.keys(a1Story.paragraphs[0].gloss)[0];
    await user.click(screen.getAllByRole("button", { name: glossed })[0]);
    await expectNoViolations(container);
  });

  it("has accessible comprehension questions and results", async () => {
    const user = userEvent.setup();
    const { container } = render(<StoriesModule onExit={() => {}} />);
    await user.click(screen.getAllByRole("button", { name: /^Read/ })[0]);
    await user.click(screen.getByRole("button", { name: /Comprehension questions/ }));
    await expectNoViolations(container);

    for (const question of a1Story.questions) {
      await user.click(screen.getByRole("button", { name: question.answer }));
      await user.click(screen.getByRole("button", { name: /See results|Next question/ }));
    }
    await expectNoViolations(container);
  });
});

describe("L'Officina", () => {
  // The hub has a state the rest of the app doesn't: a card that is a real
  // button, carries a whole paragraph of text, and is aria-disabled because
  // the bench behind it isn't built. That is the state worth scanning.
  it("has an accessible workshop, benches that don't open yet and all", async () => {
    const { container } = render(<OfficinaModule onExit={() => {}} />);
    await expectNoViolations(container);
  });

  it("leaves no bench out of the tab order, open or not", () => {
    render(<OfficinaModule onExit={() => {}} />);

    for (const bench of BENCHES) {
      const card = screen.getByRole("button", { name: new RegExp(bench.name) });
      card.focus();
      expect(document.activeElement, bench.id).toBe(card);
    }
  });
});

describe("Il Cinema", () => {
  it("has an accessible cinema", async () => {
    const { container } = render(<CinemaModule onExit={() => {}} />);
    await expectNoViolations(container);
  });

  it("leaves neither hall out of the tab order", () => {
    render(<CinemaModule onExit={() => {}} />);

    for (const hall of HALLS) {
      const card = screen.getByRole("button", { name: new RegExp(hall.name) });
      card.focus();
      expect(document.activeElement, hall.id).toBe(card);
    }
  });
});

// Four states, because each is a different screen: the episode hub is a card
// with a measured block and a meter in it, a reading page is prose with marked
// words inside it, the last page adds the new-word block on an accent fill, and
// the open gloss is a fixed bar docked over the page.
describe("La Serie", () => {
  const episode = EPISODES[0];

  const openEpisode = async (user) => {
    await user.click(screen.getByRole("button", { name: /Read the episode/ }));
  };
  const toLastPage = async (user) => {
    for (let i = 1; i < episode.pages.length; i++) {
      await user.click(screen.getByRole("button", { name: /Next page/ }));
    }
  };

  it("has an accessible episode hub", async () => {
    const { container } = render(<SerialModule onExit={() => {}} />);
    await expectNoViolations(container);
  });

  it("has an accessible reading page, marked words and all", async () => {
    const user = userEvent.setup();
    const { container } = render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);
    await expectNoViolations(container);
  });

  it("has an accessible last page, where the new words are listed", async () => {
    const user = userEvent.setup();
    const { container } = render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);
    await toLastPage(user);
    await expectNoViolations(container);
  });

  // The bar is a labelled group docked above the tab bar, carrying a headword,
  // two glosses in two languages and a close button — a state that exists
  // nowhere else in the app except the story reader's own gloss.
  it("has an accessible new-word bar", async () => {
    const user = userEvent.setup();
    const { container } = render(<SerialModule onExit={() => {}} />);
    await openEpisode(user);
    await user.click(screen.getAllByRole("button", { name: "sala" })[0]);
    await expectNoViolations(container);
  });
});

describe("Il Mercato", () => {
  it("has an accessible market", async () => {
    const { container } = render(<MercatoModule onExit={() => {}} onCasa={() => {}} />);
    await expectNoViolations(container);
  });

  it("leaves no stall out of the tab order", () => {
    render(<MercatoModule onExit={() => {}} onCasa={() => {}} />);

    for (const stall of STALLS) {
      const card = screen.getByRole("button", { name: new RegExp(stall.name) });
      card.focus();
      expect(document.activeElement, stall.id).toBe(card);
    }
  });
});

// One scan per phase, because each is a different screen: the brief is a
// list, Ascolta is speaker bubbles plus a row of expanding buttons, Prova is
// a form with a live region and a microphone, and the stand-in is prose with
// two exits. A regression in any one of them would not show in the others.
// A scene partner that never opens a socket: one canned streamed reply, then
// a rate limit so the alert state can be scanned, and a canned debrief. The
// client is injected the same way the app injects the real one.
function scenePartnerStub() {
  let first = true;

  return {
    beta: {
      messages: {
        stream: () => {
          if (!first) throw new RateLimitError(429, {}, "slow down", new Headers());
          first = false;
          return {
            async *[Symbol.asyncIterator]() {
              yield { type: "content_block_delta", delta: { type: "text_delta", text: "Questi o quelli?" } };
            },
            finalMessage: async () => ({
              content: [{ type: "text", text: "Questi o quelli?" }],
              stop_reason: "end_turn",
              usage: { input_tokens: 100, output_tokens: 20 },
            }),
          };
        },
        create: async () => ({
          content: [
            {
              type: "text",
              text: JSON.stringify({
                saidWell: [{ phrase: "mezzo chilo di pomodori", why: "quantita" }],
                correction: { correctableId: SCENES[0].correctables[0].id },
                goalMet: true,
              }),
            },
          ],
          stop_reason: "end_turn",
          usage: { input_tokens: 200, output_tokens: 60 },
        }),
      },
    },
  };
}

describe("Le Scene", () => {
  const verdura = SCENES[0];

  const openScene = async (user) => user.click(screen.getByRole("button", { name: new RegExp(verdura.title) }));

  const toPhase = async (user, phase) => {
    await openScene(user);
    if (phase === "brief") return;
    await user.click(screen.getByRole("button", { name: /Comincia/ }));
    if (phase === "listen") return;
    await user.click(screen.getByRole("button", { name: /Ho capito/ }));
    if (phase === "rehearse") return;
    for (const item of verdura.rehearsal) {
      await userEventType(user, item.answer);
      await user.click(screen.getByRole("button", { name: /Check/ }));
      await user.click(screen.getByRole("button", { name: /Avanti|Sono pronta/ }));
    }
  };

  const userEventType = (user, text) => user.type(screen.getByRole("textbox"), text);

  const scenes = () => render(<ScenesModule onExit={() => {}} exitLabel="Speaking" onCasa={() => {}} />);

  it("has an accessible list of scenes", async () => {
    const { container } = scenes();
    await expectNoViolations(container);
  });

  it("has an accessible brief", async () => {
    const user = userEvent.setup();
    const { container } = scenes();
    await toPhase(user, "brief");
    await expectNoViolations(container);
  });

  // Scanned with a gloss open as well as closed: the open state is a
  // different bit of markup (aria-expanded true, an extra card) and is the
  // one a learner spends time in.
  it("has an accessible Ascolta, with a gloss open", async () => {
    const user = userEvent.setup();
    const { container } = scenes();
    await toPhase(user, "listen");
    await expectNoViolations(container);

    await user.click(screen.getByRole("button", { name: verdura.newWords[0].it }));
    await expectNoViolations(container);
  });

  // And with a verdict showing, which is when the form carries aria-invalid
  // and an aria-describedby pointing at the card.
  it("has an accessible Prova, before and after a wrong answer", async () => {
    const user = userEvent.setup();
    const { container } = scenes();
    await toPhase(user, "rehearse");
    await expectNoViolations(container);

    await userEventType(user, "mezzo chilo di pomodor");
    await user.click(screen.getByRole("button", { name: /Check/ }));
    await expectNoViolations(container);
  });

  it("has an accessible stand-in for the phase that needs a partner", async () => {
    const user = userEvent.setup();
    const { container } = scenes();
    await toPhase(user, "task");
    await expectNoViolations(container);
  });

  // Phase 4 with a key is four more screen states, and each is a different
  // shape: the PIN form, the transcript with its microphone and its live
  // region, the same transcript carrying an alert, and the debrief.
  it("has an accessible PIN gate", async () => {
    await saveSceneKey(FAKE_KEY, "4821");
    forgetSceneKey();

    const user = userEvent.setup();
    const { container } = scenes();
    await toPhase(user, "task");
    await expectNoViolations(container);
  });

  it("has an accessible conversation, mid-scene and with an error showing", async () => {
    await saveSceneKey(FAKE_KEY, "4821");

    const user = userEvent.setup();
    const { container } = render(
      <ScenesModule onExit={() => {}} exitLabel="Speaking" onCasa={() => {}} createClient={() => scenePartnerStub()} />,
    );
    await toPhase(user, "task");
    await expectNoViolations(container);

    await user.type(screen.getByRole("textbox"), "Mezzo chilo di pomodori.");
    await user.click(screen.getByRole("button", { name: /^Send/ }));
    await screen.findByText("Questi o quelli?");
    await expectNoViolations(container);

    await user.type(screen.getByRole("textbox"), "Questi.");
    await user.click(screen.getByRole("button", { name: /^Send/ }));
    await screen.findByRole("alert");
    await expectNoViolations(container);
  });

  it("has an accessible debrief", async () => {
    await saveSceneKey(FAKE_KEY, "4821");

    const user = userEvent.setup();
    const { container } = render(
      <ScenesModule onExit={() => {}} exitLabel="Speaking" onCasa={() => {}} createClient={() => scenePartnerStub()} />,
    );
    await toPhase(user, "task");
    await user.click(screen.getByRole("button", { name: "Ho finito" }));
    await screen.findByText(verdura.ability.it);
    await expectNoViolations(container);
  });

  it("leaves no control in a phase out of the tab order", async () => {
    const user = userEvent.setup();
    scenes();
    await toPhase(user, "rehearse");

    for (const control of screen.getAllByRole("button")) {
      control.focus();
      if (document.activeElement !== control) {
        throw new Error(`Control is not focusable: ${control.textContent || control.getAttribute("aria-label")}`);
      }
    }
  });
});

describe("Mappatura delle parole", () => {
  const openMap = async (user) => user.click(screen.getByRole("button", { name: /-cja/ }));
  const openDrill = async (user) => {
    await openMap(user);
    await user.click(screen.getByRole("button", { name: /Practise the rule/ }));
  };
  const type = async (user, text) => {
    await user.type(screen.getByLabelText(/Write it in Italian/), text);
    await user.click(screen.getByRole("button", { name: /^(Check|Next|See how it went)/ }));
  };

  it("has an accessible list of maps", async () => {
    const { container } = render(<MappeModule onExit={() => {}} />);
    await expectNoViolations(container);
  });

  it("has an accessible mapping card, both roads and the trap", async () => {
    const user = userEvent.setup();
    const { container } = render(<MappeModule onExit={() => {}} />);
    await openMap(user);
    await expectNoViolations(container);
  });

  // Three states of the drill, not one. An unanswered typed field, a wrong
  // answer mid-item (the field goes aria-invalid and a located verdict
  // appears under it) and a settled one (the field turns read-only) are three
  // different bits of markup, and the middle one is the state this module
  // exists for.
  it("has an accessible drill, empty and part-way through an answer", async () => {
    const user = userEvent.setup();
    const { container } = render(<MappeModule onExit={() => {}} />);
    await openDrill(user);
    await expectNoViolations(container);

    await type(user, "rivolucione");
    await expectNoViolations(container);

    await type(user, "rivolucione");
    await expectNoViolations(container);
  });

  it("has an accessible summary at the end of a run", async () => {
    // `delay: null` matters here rather than anywhere else in this file:
    // this is the only test that types whole words for a whole deck — six
    // drills, seven answers once the deliberate miss is counted. At the
    // default inter-keystroke delay that is hundreds of async ticks, which
    // fits in the 30s above uninstrumented and does not fit under coverage.
    const user = userEvent.setup({ delay: null });
    const { container } = render(<MappeModule onExit={() => {}} />);
    await openDrill(user);

    for (const [i, drill] of zione.drills.entries()) {
      // Miss the first one on purpose, so the summary is scanned with its
      // "worth another look" list rendered rather than empty.
      await type(user, i === 0 ? "nonsense" : drill.it);
      if (i === 0) await type(user, "nonsense");
      await user.click(screen.getByRole("button", { name: /^(Next|See how it went)/ }));
    }
    await expectNoViolations(container);
  });
});

describe("La Riserva", () => {
  // Two thousand cells, and axe has opinions about all of them. The grid is
  // aria-hidden by design — it is a picture whose facts are given as text —
  // so what this checks is that hiding it did not also hide the ten fasce
  // that are the screen's real controls, and that an expanded band is
  // announced rather than silently appearing.
  // The grid is scanned whole here, and this is the only scan that does it.
  //
  // Two thousand aria-hidden cells are nodes axe checks none of — it reports
  // the same fifteen checked nodes with them and without them — but still
  // walks, and walking them is ~6.5s of an ~11.9s scan under coverage. Paying
  // that on every La Riserva state bought nothing on every La Riserva state.
  //
  // What the whole scan is for is content arriving in the grid later. Checked
  // by breaking it: giving each cell `role="button"` with no name fails this
  // test and only this test — `aria-command-name (serious)` on
  // `span[data-rank="1"]` — while the scans that exclude the grid stay green.
  // So the design 11 cell that becomes a real control, or a cell that gains
  // text, is caught here, and is caught nowhere else.
  //
  // Note what it does *not* guard, because the comment used to claim it did:
  // removing `aria-hidden` from the grid on its own changes nothing axe can
  // see. Two thousand empty spans are not a violation whether they are in the
  // accessibility tree or out of it, and every La Riserva scan passes with the
  // attribute deleted. RiservaModule.test.jsx is what holds that property, by
  // asserting the attribute directly rather than asking axe about it.
  //
  // `theGrid` is the cell container, defined as the parent of the ranked cells
  // so it cannot drift from what the module actually renders.
  const theGrid = (container) => [container.querySelector("[data-rank]").parentElement];

  it("has an accessible grid and band list", async () => {
    const { container } = render(<RiservaModule onExit={() => {}} />);
    await expectNoViolations(container);
  });

  it("stays accessible with a fascia open", async () => {
    const user = userEvent.setup();
    const { container } = render(<RiservaModule onExit={() => {}} />);

    await user.click(screen.getByRole("button", { name: /Fascia 1 · posti 1–200/ }));
    await expectNoViolations(container, { without: theGrid(container) });
  });

  // The band list after a press of "Drill the next N words" that opened
  // nothing — another tab having finished the band between the screen painting
  // and the press. It is a screen state of its own: the control that was
  // pressed has been removed, focus has been moved back to the band's toggle,
  // and the screen's live region is no longer empty.
  it("stays accessible when a fascia turns out to have no round left", async () => {
    const user = userEvent.setup();
    const { container } = render(<RiservaModule onExit={() => {}} />);

    await user.click(screen.getByRole("button", { name: /Fascia 1 · posti 1–200/ }));
    saveProgress({
      version: 2,
      words: Object.fromEntries(FONDAMENTALE.filter((e) => e.rank <= 200).map((e) => [riservaKey(e), "known"])),
      schedule: {},
    });
    // Found by text rather than by role, which is PR #22's point: a named role
    // query runs the accessibility filter over all 212 buttons an open band
    // puts on screen, and that measures 3.3s under coverage. This is the press
    // that gets to the screen state, not the assertion about it — the scan
    // below is the assertion, and it still goes through the real tree.
    await user.click(screen.getByText(/Drill the next/, { selector: "button" }));

    await expectNoViolations(container, { without: theGrid(container) });
  });

  // Word detail's way in is the fascia, so the axe pass has to reach it the
  // way a learner does rather than by rendering the screen in isolation.
  it("has an accessible word detail behind a fascia", async () => {
    const user = userEvent.setup();
    const { container } = render(<RiservaModule onExit={() => {}} />);

    await user.click(screen.getByRole("button", { name: /Fascia 1 · posti 1–200/ }));
    await user.click(screen.getByRole("button", { name: FONDAMENTALE[0].it }));
    await expectNoViolations(container);
  });

  // The drill is the other thing behind a fascia, and it is three screen
  // states rather than one: the prompt, the prompt with a verdict card open
  // under an invalid field, and the summary. The middle one is where the
  // interesting markup is — a live region, an aria-describedby pointing at a
  // card that was not there a moment ago, and a Polish string inside an
  // English page.
  it("has an accessible drill behind a fascia", async () => {
    const user = userEvent.setup();
    const { container } = render(<RiservaModule onExit={() => {}} />);

    await user.click(screen.getByRole("button", { name: /Fascia 1 · posti 1–200/ }));
    await user.click(screen.getByRole("button", { name: /Drill the next/ }));
    await expectNoViolations(container);

    await user.type(screen.getByLabelText("Write it in Italian"), "sbagliato");
    await user.click(screen.getByRole("button", { name: /^Check/ }));
    await expectNoViolations(container);
  });

  it("has an accessible drill summary", async () => {
    const user = userEvent.setup();
    // Everything in band 1 met bar the first word, so one answer finishes the
    // round and the summary is two clicks away rather than twenty.
    let progress = { version: 2, words: {}, schedule: {} };
    for (const entry of FONDAMENTALE.filter((e) => e.rank > 1 && e.rank <= 200)) {
      progress = reviewItem(progress, riservaKey(entry), true, "2026-09-01");
    }
    saveProgress(progress);

    const { container } = render(<RiservaModule onExit={() => {}} />);
    await user.click(screen.getByRole("button", { name: /Fascia 1 · posti 1–200/ }));
    await user.click(screen.getByRole("button", { name: /Drill the next/ }));
    await user.type(screen.getByLabelText("Write it in Italian"), "sbagliato");
    await user.click(screen.getByRole("button", { name: /^Check/ }));
    await user.click(screen.getByRole("button", { name: /^Check again/ }));
    await user.click(screen.getByRole("button", { name: /See how it went/ }));

    await expectNoViolations(container);
  });
});

describe("Gli Articoli", () => {
  // An option's accessible name is the form, or "no article" for the zero
  // article — an em dash is silence to a screen reader, so it is aria-hidden
  // and carries a visually-hidden name instead.
  const option = (form) => {
    const label = form === ZERO ? "no article" : form;
    return screen.getByRole("button", { name: (name) => name === label || name.startsWith(`${label} `) });
  };
  const openDrill = async (user) => {
    await user.click(screen.getByRole("button", { name: new RegExp(determinativo.name) }));
    await user.click(screen.getByRole("button", { name: /Practise it/ }));
  };

  it("has an accessible list of strands", async () => {
    const { container } = render(<ArticoliModule onExit={() => {}} />);
    await expectNoViolations(container);
  });

  it("has an accessible teaching card with every rule on it", async () => {
    const user = userEvent.setup();
    const { container } = render(<ArticoliModule onExit={() => {}} />);
    await user.click(screen.getByRole("button", { name: new RegExp(determinativo.name) }));
    await expectNoViolations(container);
  });

  // Three states of the drill, not one. Unanswered, mid-item after a wrong
  // first attempt (one option goes aria-disabled and a located verdict
  // appears under it, with nothing revealed), and settled (every option goes
  // aria-disabled and the rule and the Polish card open). The middle one is
  // the state this module exists for.
  it("has an accessible drill, empty, part-way through, and settled", async () => {
    const user = userEvent.setup();
    const { container } = render(<ArticoliModule onExit={() => {}} />);
    await openDrill(user);
    await expectNoViolations(container);

    await user.click(option(ZERO));
    await expectNoViolations(container);

    await user.click(option("un"));
    await expectNoViolations(container);
  });

  it("has an accessible summary at the end of a run", async () => {
    // `delay: null` for the same reason Mappatura delle parole's summary scan uses it: this
    // is the only scan here that clicks through a whole strand — five items,
    // six answers once the deliberate miss is counted — and at the default
    // inter-event delay that is hundreds of async ticks, which fits in the
    // 30s ceiling uninstrumented and does not fit under coverage.
    const user = userEvent.setup({ delay: null });
    const { container } = render(<ArticoliModule onExit={() => {}} />);
    await openDrill(user);

    for (const [i, item] of determinativo.items.entries()) {
      // Miss the first one on purpose, so the summary is scanned with its
      // "worth another look" list rendered rather than empty.
      const wrong = item.options.filter((o) => o !== item.answer);
      await user.click(option(i === 0 ? wrong[0] : item.answer));
      if (i === 0) await user.click(option(wrong[1]));
      await user.click(screen.getByRole("button", { name: /^(Continua|See how it went)/ }));
    }
    await expectNoViolations(container);
  });

  // Every option is a real <button>, including the ones already ruled out —
  // aria-disabled rather than `disabled`, so nothing drops out of the tab
  // order under a keyboard user in the middle of an item.
  it("leaves no option out of the tab order, live or ruled out", async () => {
    const user = userEvent.setup();
    render(<ArticoliModule onExit={() => {}} />);
    await openDrill(user);
    await user.click(option(ZERO));

    for (const form of determinativo.items[0].options) {
      const button = option(form);
      button.focus();
      expect(document.activeElement, form).toBe(button);
    }
  });
});

describe("Falsi Amici", () => {
  const openDrill = async (user) =>
    user.click(screen.getByRole("button", { name: new RegExp(`Practise these ${mapSet.traps.length}`) }));
  const type = async (user, text) => {
    await user.type(screen.getByLabelText(/Write it in Italian/), text);
    await user.click(screen.getByRole("button", { name: /^(Check|Next|See how it went)/ }));
  };

  // Two states of the collection, not one. A fresh account is every card in
  // its neutral shape; a seeded one has a caught card, which is a different
  // surface with an extra badge in it — and the caught card is the state
  // this bench exists to produce.
  it("has an accessible collection on a fresh account", async () => {
    const { container } = render(<FalsiAmiciModule onExit={() => {}} />);
    await expectNoViolations(container);
  });

  it("has an accessible collection with traps already marked as caught", async () => {
    saveProgress({ words: { [trapCaughtKey(FALSI_AMICI[0])]: "learning" } });
    const { container } = render(<FalsiAmiciModule onExit={() => {}} />);
    await expectNoViolations(container);
  });

  // Three states of the drill, the same three Mappatura delle parole has: an unanswered
  // typed field, a wrong answer mid-item (the field goes aria-invalid and a
  // located verdict appears under it) and a settled one (the field turns
  // read-only). The middle one is the state this module exists for, and here
  // it is the trap verdict specifically.
  it("has an accessible drill, empty, mid-trap and settled", async () => {
    const user = userEvent.setup();
    const { container } = render(<FalsiAmiciModule onExit={() => {}} />);
    await openDrill(user);
    await expectNoViolations(container);

    await type(user, mapSet.traps[0].bait);
    await expectNoViolations(container);

    await type(user, mapSet.traps[0].bait);
    await expectNoViolations(container);
  });

  it("has an accessible summary at the end of a run", async () => {
    // `delay: null` for the same reason Mappatura delle parole's summary scan uses it:
    // this scan types whole words for a whole set, which at the default
    // inter-keystroke delay is hundreds of async ticks — it fits in the 30s
    // above uninstrumented and does not fit under coverage.
    const user = userEvent.setup({ delay: null });
    const { container } = render(<FalsiAmiciModule onExit={() => {}} />);
    await openDrill(user);

    for (const [i, trap] of mapSet.traps.entries()) {
      // Walk into the first one on purpose, so the summary is scanned with
      // its "these ones caught you" list rendered rather than empty.
      await type(user, i === 0 ? trap.bait : trap.say.it);
      if (i === 0) await type(user, trap.bait);
      await user.click(screen.getByRole("button", { name: /^(Next|See how it went)/ }));
    }
    await expectNoViolations(container);
  });
});

describe("the review session", () => {
  // The typed drill has more states than the multiple choice it replaced —
  // the landing, an item mid-flight, a located verdict with the input handed
  // back, and a settled one — and the located verdict is the state most
  // worth auditing: it is the one that repaints the screen without moving
  // focus, which is what LiveStatus is there for.
  it("has an accessible landing, item, located verdict, settled item and summary", async () => {
    const word = greetings.words[0];
    const key = wordKey(a1Vocab, greetings, word);
    saveProgress({ words: { [key]: "known" }, schedule: { [key]: { box: 1, due: "2020-01-01" } } });

    const user = userEvent.setup();
    const { container } = render(<ReviewModule onExit={() => {}} />);
    await expectNoViolations(container);

    await user.click(screen.getByRole("button", { name: /Start the round/ }));
    await expectNoViolations(container);

    const type = async (text) => {
      const input = screen.getByLabelText("Write it in Italian");
      await user.clear(input);
      if (text) await user.type(input, text);
      await user.click(screen.getByRole("button", { name: /^Check/ }));
    };

    // An empty box: a verdict card with no tick, no cross and no answer, and
    // a field that must not be called invalid for holding nothing.
    await type("");
    await expectNoViolations(container);

    // Wrong once: the verdict card is up, the input is still live, and the
    // answer has not been handed over.
    await type("ciap");
    await expectNoViolations(container);

    // Wrong twice: settled, revealed, and the input is read-only.
    await type("ciar");
    await expectNoViolations(container);

    await user.click(screen.getByRole("button", { name: /See how it went/ }));
    await expectNoViolations(container);
  });

  // The sweep above walks one item to the end of its two attempts, which
  // leaves three of the six verdict states unaudited — and they are the three
  // that change the markup most: a correct answer swaps the card's accent and
  // its AnswerMark, and "Show me" settles the item with no mark at all and a
  // read-only field nothing has been typed into.
  it("has an accessible right answer and an accessible reveal", async () => {
    const word = greetings.words[0];
    const key = wordKey(a1Vocab, greetings, word);
    const second = greetings.words[1];
    const secondKey = wordKey(a1Vocab, greetings, second);
    saveProgress({
      words: { [key]: "known", [secondKey]: "known" },
      schedule: { [key]: { box: 1, due: "2020-01-01" }, [secondKey]: { box: 1, due: "2020-01-01" } },
    });

    const user = userEvent.setup();
    const { container } = render(<ReviewModule onExit={() => {}} />);
    await user.click(screen.getByRole("button", { name: /Start the round/ }));

    // Right: the pistachio card, the tick, and the sentence the gap came from.
    const onScreen = () => (screen.queryByText(word.en) ? word : second);
    const first = onScreen();
    await user.type(screen.getByLabelText("Write it in Italian"), first.it);
    await user.click(screen.getByRole("button", { name: /^Check/ }));
    await expectNoViolations(container);

    // Revealed: settled, no mark, and a read-only field with nothing in it.
    await user.click(screen.getByRole("button", { name: /^Next/ }));
    await user.click(screen.getByRole("button", { name: "Show me" }));
    await expectNoViolations(container);
  });

  it("has an accessible empty state", async () => {
    const { container } = render(<ReviewModule onExit={() => {}} />);
    await expectNoViolations(container);
  });

  // The round's second question shape, which has states the typed one does
  // not: three buttons where a wrong one is aria-disabled rather than removed,
  // a verdict card with a rule and a Polish anchor under it, and a carry-
  // forward button that describes itself with the verdict.
  it("has an accessible article item, located verdict and settled item", async () => {
    const strand = STRANDS.find((s) => s.id === "determinativo");
    const caffe = strand.items.find((i) => i.id === "caffe");
    const key = articoliKey(strand, caffe);
    saveProgress({ words: { [key]: "known" }, schedule: { [key]: { box: 1, due: "2020-01-01" } } });

    const user = userEvent.setup();
    const { container } = render(<ReviewModule onExit={() => {}} />);
    await user.click(screen.getByRole("button", { name: /Start the round/ }));
    await expectNoViolations(container);

    // Wrong once: the located card is up, one option is spent and still in
    // the tab order, and nothing has been revealed.
    await user.click(screen.getByRole("button", { name: "un" }));
    await expectNoViolations(container);

    // Wrong twice: settled, revealed, rule and anchor drawn, and the button
    // that carries the item forward has appeared under them.
    await user.click(screen.getByRole("button", { name: "no article" }));
    await expectNoViolations(container);
  });

  // The stage gate's own state: a wrong typed answer on an item above a fresh
  // learner's stage, settled with the neutral card, and the summary line it
  // adds.
  it("has an accessible above-stage verdict and summary", async () => {
    const b2 = GRAMMAR_LEVELS.find((l) => l.id === "B2");
    const congiuntivo = b2.topics.find((t) => t.id === "congiuntivo-presente");
    const key = drillKey(b2, congiuntivo, congiuntivo.drills[0]);
    saveProgress({ words: { [key]: "known" }, schedule: { [key]: { box: 3, due: "2020-01-01" } } });

    const user = userEvent.setup();
    const { container } = render(<ReviewModule onExit={() => {}} />);
    await user.click(screen.getByRole("button", { name: /Start the round/ }));
    await user.type(screen.getByLabelText("Write it in Italian"), "ha");
    await user.click(screen.getByRole("button", { name: /^Check/ }));
    await expectNoViolations(container);

    await user.click(screen.getByRole("button", { name: /See how it went/ }));
    await expectNoViolations(container);
  });
});

// WCAG 3.1.2, Language of Parts: the document is lang="en", so every run of
// Italian inside it has to say so, or a screen reader pronounces "gli" and
// "ciao" with English phonetics. There's no axe rule for this — it can't tell
// which language a string is in — so each module states where its Italian is.
describe("Italian text is marked as Italian", () => {
  const italianAncestor = (node) => node.closest('[lang="it"]');

  // This test used to say every district name on the map was Italian, and
  // it was right: they all were. A tile leads with an English noun now and
  // carries the Italian underneath, so what has to be checked is that each
  // half says what it is — and the English half is the one that can now be
  // wrong, since nothing but this notices a `lang="it"` on "Words".
  it("leaves the English district names unmarked and marks the Italian ones under them", () => {
    render(<App />);

    for (const { name, italian } of DISTRICTS) {
      // The English noun turns up on the tile, in the tab bar for one of
      // them — Review, the only district that still has a tab — and in the
      // shut-door note for a locked one. None may be marked Italian.
      for (const label of screen.getAllByText(name)) {
        expect(italianAncestor(label), name).toBeNull();
      }
      // The Italian name turns up on the tile, and again in the note under a
      // shut district. Every one of them is marked.
      for (const label of screen.getAllByText(italian)) {
        expect(italianAncestor(label), italian).not.toBeNull();
      }
    }
    // The counts beside them are English, and must not claim otherwise.
    expect(italianAncestor(screen.getByText(/words$/))).toBeNull();
  });

  it("marks the word, the example and the prompt in the vocabulary module", async () => {
    const user = userEvent.setup();
    render(<VocabModule onExit={() => {}} />);
    await user.click(screen.getAllByRole("button", { name: "Cards" })[0]);

    const word = greetings.words[0];
    expect(italianAncestor(screen.getByText(word.it))).not.toBeNull();

    await user.click(screen.getByText("Tap to reveal translation"));
    expect(italianAncestor(screen.getByText(`"${word.ex}"`))).not.toBeNull();
    // The English gloss is not Italian, and must not claim to be.
    expect(italianAncestor(screen.getByText(word.exEn))).toBeNull();
  });

  it("marks the drill prompt, the options and the conjugation table in grammar", async () => {
    const user = userEvent.setup();
    render(<GrammarModule onExit={() => {}} />);
    await user.click(screen.getAllByRole("button", { name: /Learn/ })[0]);

    // A cell of the conjugation table, and an example sentence.
    expect(italianAncestor(screen.getByText("parlo"))).not.toBeNull();
    expect(italianAncestor(screen.getByText(`"${presentAre.explanation.examples[0].it}"`))).not.toBeNull();

    await user.click(screen.getByRole("button", { name: /Start drill/ }));
    const drill = presentAre.drills[0];
    expect(italianAncestor(screen.getByText(drill.prompt))).not.toBeNull();
    expect(italianAncestor(screen.getByText(drill.answer))).not.toBeNull();
    // The English translation of the prompt sits right beside it.
    expect(italianAncestor(screen.getByText(drill.en))).toBeNull();
  });

  it("marks both sides of the dialogue in conversations", async () => {
    const user = userEvent.setup();
    render(<ConversationsModule onExit={() => {}} />);
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    const dialogue = CONVERSATION_LEVELS[0].dialogues[0];
    expect(italianAncestor(screen.getByText(dialogue.steps[0].them.it))).not.toBeNull();
    expect(italianAncestor(screen.getByText(dialogue.steps[0].options[0].it))).not.toBeNull();
  });

  // Mappatura delle parole is the first screen in the app with three languages on it at
  // once, so it is the first place the marking can be wrong in two
  // directions rather than one.
  it("marks Polish as Polish and Italian as Italian in Mappatura delle parole", async () => {
    const user = userEvent.setup();
    render(<MappeModule onExit={() => {}} />);
    await user.click(screen.getByRole("button", { name: /-cja/ }));

    expect(screen.getByText("lekcja").closest("[lang]")).toHaveAttribute("lang", "pl");
    expect(italianAncestor(screen.getByText("lezione"))).not.toBeNull();
    // The English road's prompt takes the document's own language.
    expect(screen.getByText("nation").closest("[lang]")).toBeNull();
  });

  // Five bench names on one screen, four of them Italian and one of them
  // English — so this is a place the marking can be wrong in two directions,
  // and both are checked.
  it("leaves every English bench name unmarked in L'Officina, and marks the Italian one under it", () => {
    render(<OfficinaModule onExit={() => {}} />);

    for (const bench of BENCHES) {
      // The English heading. `lang` on this would be the defect the rename
      // makes possible, and the one axe cannot see.
      expect(screen.getByText(bench.name).closest("[lang]"), bench.id).toBeNull();

      // And the Italian subtitle under it, where there is one. "Vocabulary"
      // has none — benches.js says why — so the absence is asserted rather
      // than an empty marked span being tolerated.
      if (bench.italian) {
        expect(screen.getByText(bench.italian).closest("[lang]"), bench.id).toHaveAttribute("lang", "it");
      } else {
        // Nothing at all rather than an empty <span lang="it">, which is what
        // a subtitle rendered unconditionally would leave behind.
        expect(screen.getByText(bench.name).nextElementSibling, bench.id).toBeNull();
      }
    }

    // The loop above would pass vacuously if every bench lost its Italian
    // name, which is the regression this change can cause.
    expect(BENCHES.filter((bench) => bench.italian).map((bench) => bench.id)).toEqual([
      "mappe",
      "riserva",
      "articoli",
      "falsi-amici",
    ]);
    expect(italianAncestor(screen.getByText("Qui si smontano le parole."))).not.toBeNull();
  });

  // Two hall names on one screen, one English-only and one with an Italian
  // subtitle — so, like L'Officina, this is a place the marking can be wrong in
  // two directions, and both are checked.
  it("leaves the English hall names unmarked in Il Cinema, and marks the Italian one under it", () => {
    render(<CinemaModule onExit={() => {}} />);

    for (const hall of HALLS) {
      expect(screen.getByText(hall.name).closest("[lang]"), hall.id).toBeNull();

      if (hall.italian) {
        expect(screen.getByText(hall.italian).closest("[lang]"), hall.id).toHaveAttribute("lang", "it");
      } else {
        // Nothing at all rather than an empty <span lang="it">, which is what a
        // subtitle rendered unconditionally would leave behind.
        expect(screen.getByText(hall.name).nextElementSibling, hall.id).toBeNull();
      }
    }

    // The loop would pass vacuously if La Serie lost its Italian name, which is
    // the regression this layout can cause.
    expect(HALLS.filter((hall) => hall.italian).map((hall) => hall.id)).toEqual(["serial"]);
    expect(italianAncestor(screen.getByText("Qui si legge al buio."))).not.toBeNull();
  });

  // The densest language mix outside Le Scene: Italian prose, an Italian
  // headword carrying its article, an English gloss and a Polish one, all in
  // one bar — and axe cannot tell what language a string is in.
  it("marks the episode's prose, its new word and the Polish gloss in La Serie", async () => {
    const user = userEvent.setup();
    const episode = EPISODES[0];
    render(<SerialModule onExit={() => {}} />);

    // The episode hub: an Italian title and season, an English heading.
    expect(italianAncestor(screen.getByRole("heading", { level: 3, name: episode.title }))).not.toBeNull();
    expect(screen.getByText("The serial").closest("[lang]")).toBeNull();

    await user.click(screen.getByRole("button", { name: /Read the episode/ }));

    // The prose, paragraph by paragraph.
    for (const paragraph of episode.pages[0]) {
      const node = screen.getByText((_, el) => el?.tagName === "P" && el.textContent === paragraph);
      expect(italianAncestor(node), paragraph.slice(0, 24)).not.toBeNull();
    }
    // The page heading is English and must not inherit the prose's marking.
    expect(screen.getByRole("heading", { level: 3, name: /^Page 1 of/ }).closest("[lang]")).toBeNull();

    await user.click(screen.getAllByRole("button", { name: "sala" })[0]);
    const bar = within(screen.getByRole("group", { name: "New word" }));
    expect(italianAncestor(bar.getByText(episode.newWords[0].it))).not.toBeNull();
    // The English gloss takes the document's own language; the Polish one is
    // marked, and the two labels naming them are English prose.
    expect(bar.getByText(episode.newWords[0].en).closest("[lang]")).toBeNull();
    expect(bar.getByText(episode.newWords[0].pl).closest("[lang]")).toHaveAttribute("lang", "pl");
    expect(bar.getByText("Polish").closest("[lang]")).toBeNull();
  });

  it("leaves the English stall names unmarked in Il Mercato, and marks the Italian ones under them", () => {
    render(<MercatoModule onExit={() => {}} onCasa={() => {}} />);

    for (const stall of STALLS) {
      expect(screen.getByText(stall.name).closest("[lang]"), stall.id).toBeNull();
      expect(screen.getByText(stall.italian).closest("[lang]"), stall.id).toHaveAttribute("lang", "it");
    }

    // Both stalls carry an Italian name, so unlike the benches there is no
    // exempt case here — and that is itself worth pinning.
    expect(STALLS.every((stall) => stall.italian)).toBe(true);
    expect(italianAncestor(screen.getByText("Qui si parla con qualcuno."))).not.toBeNull();
  });

  // Le Scene is the densest mix in the app: Italian titles, Italian settings,
  // English abilities, Italian notes and a Polish gloss on the same screen.
  // axe cannot tell what language a string is in, so every layer is asserted.
  it("marks the Italian and the Polish through a whole scene", async () => {
    const user = userEvent.setup();
    const verdura = SCENES[0];
    render(<ScenesModule onExit={() => {}} exitLabel="Speaking" onCasa={() => {}} />);

    // The list: an Italian title and an English ability side by side.
    expect(italianAncestor(screen.getByText(verdura.title))).not.toBeNull();
    expect(screen.getByText(verdura.ability.en).closest("[lang]")).toBeNull();

    await user.click(screen.getByRole("button", { name: new RegExp(verdura.title) }));
    expect(italianAncestor(screen.getByText(verdura.task.setting.it))).not.toBeNull();
    expect(italianAncestor(screen.getByText(verdura.ability.it))).not.toBeNull();
    expect(screen.getByText(verdura.task.setting.en).closest("[lang]")).toBeNull();

    // Ascolta: the model lines, and a gloss whose note is Italian and whose
    // Polish half is Polish.
    await user.click(screen.getByRole("button", { name: /Comincia/ }));
    expect(italianAncestor(screen.getByText(verdura.model[0].it))).not.toBeNull();

    const word = verdura.newWords[0];
    await user.click(screen.getByRole("button", { name: word.it }));
    expect(italianAncestor(screen.getByText(word.note))).not.toBeNull();
    expect(screen.getByText(word.pl).getAttribute("lang")).toBe("pl");

    // Prova: the grammar note is Italian, and so is the Polish card's own
    // Italian prose — its Polish example is the only `lang="pl"` on it.
    await user.click(screen.getByRole("button", { name: /Ho capito/ }));
    expect(italianAncestor(screen.getByText(verdura.grammar.note))).not.toBeNull();
    expect(italianAncestor(screen.getByText(verdura.grammar.polish.it))).not.toBeNull();
    expect(screen.getByText(verdura.grammar.polish.pl).getAttribute("lang")).toBe("pl");
    // The English prompt is the label on the answer box and takes the
    // document's own language.
    expect(screen.getByText(`“${verdura.rehearsal[0].en}”`).closest("[lang]")).toBeNull();
  });

  // The first screen in the app that puts a whole Polish *sentence* on it
  // rather than a Polish word inside a pair — the anchor card is a first-class
  // layer per PLAN.md, so it has to be announced in Polish and not in English
  // phonetics.
  it("marks the Italian sentence, the Polish anchor and the options in Gli Articoli", async () => {
    const user = userEvent.setup();
    render(<ArticoliModule onExit={() => {}} />);
    await user.click(screen.getByRole("button", { name: new RegExp(determinativo.name) }));
    await user.click(screen.getByRole("button", { name: /Practise it/ }));

    const item = determinativo.items[0];
    // The prompt, and the article options under it.
    expect(italianAncestor(screen.getByText(new RegExp(item.before)))).not.toBeNull();
    expect(screen.getByText(item.options[0]).closest("[lang]")).toHaveAttribute("lang", "it");

    await user.click(screen.getByRole("button", { name: (name) => name === item.answer }));

    expect(screen.getByText(item.anchor.pl).closest("[lang]")).toHaveAttribute("lang", "pl");
    // The English explanation beside it is not Polish, and must not claim to be.
    expect(screen.getByText(item.anchor.says).closest('[lang="pl"]')).toBeNull();
    expect(italianAncestor(screen.getByText(item.anchor.says))).toBeNull();
  });

  // The hardest case in the app for language marking: an Italian word, a
  // Polish or English lookalike and English prose in one sentence, fourteen
  // times over on one screen.
  it("marks the Italian word, the Polish lookalike and neither of the English ones in Falsi Amici", () => {
    render(<FalsiAmiciModule onExit={() => {}} />);

    const divano = FALSI_AMICI.find((t) => t.id === "divano");
    expect(italianAncestor(screen.getAllByText(divano.it)[0])).not.toBeNull();
    expect(screen.getAllByText(divano.lookalike)[0].closest("[lang]")).toHaveAttribute("lang", "pl");

    // An English lookalike takes the document's own language, and so does
    // the prose explaining the pair.
    const parenti = FALSI_AMICI.find((t) => t.id === "parenti");
    expect(screen.getAllByText(parenti.lookalike)[0].closest("[lang]")).toBeNull();
    expect(italianAncestor(screen.getByText(divano.note))).toBeNull();
  });

  // La Riserva is the one screen whose Italian is *built* rather than read off
  // the data: `Fascia 1 · posti 1–200` and `posto 1` are composed in JSX, and
  // fondamentale.js keeps FASCE.label English on the strength of that — "it
  // states the same fact La Riserva's own Italian heading states, and that
  // heading is built on the screen where it can carry lang='it'". So this is
  // the assertion that argument rests on.
  //
  // It is also the one kind of missing tag nothing else here would catch. Both
  // strings live in a local <Eyebrow>, and a component whose signature is
  // ({ children, style }) swallows a lang prop without a word: the JSX reads
  // lang="it", the DOM carries no lang at all, and axe passes — axe cannot
  // tell what language a string is in. That shipped. This asserts against the
  // DOM rather than against the JSX.
  it("marks the fascia heading and the drill's posto in La Riserva", async () => {
    const user = userEvent.setup();
    render(<RiservaModule onExit={() => {}} />);

    expect(screen.getByText("Fascia 1 · posti 1–200").closest("[lang]")).toHaveAttribute("lang", "it");
    // The English half of the very same button must not claim to be Italian.
    expect(italianAncestor(screen.getAllByText(/coverage points/)[0])).toBeNull();

    await user.click(screen.getByRole("button", { name: /Fascia 1 · posti 1–200/ }));
    await user.click(screen.getByRole("button", { name: /Drill the next/ }));

    expect(screen.getByText("posto 1").closest("[lang]")).toHaveAttribute("lang", "it");
    expect(screen.getByText("Fascia 1 · posti 1–200").closest("[lang]")).toHaveAttribute("lang", "it");
    // And the counters either side of them are English.
    expect(italianAncestor(screen.getByText(/Attempt 1 of 2/))).toBeNull();
    expect(italianAncestor(screen.getByText("1 / 20"))).toBeNull();
  });

  // The mirror of that bug, on the same screen: the four word-state labels are
  // three Italian words and one English phrase, and the legend used to wrap
  // all four in lang="it" — so "not started" was handed to a screen reader as
  // Italian. Marking English as Italian is the same WCAG 3.1.2 failure as
  // leaving Italian unmarked, and axe cannot see either.
  it("marks only the Italian word-state labels, in the legend and on a word", async () => {
    const user = userEvent.setup();
    render(<RiservaModule onExit={() => {}} />);

    expect(screen.getByText("in corso").closest("[lang]")).toHaveAttribute("lang", "it");
    expect(screen.getByText("solida").closest("[lang]")).toHaveAttribute("lang", "it");
    expect(italianAncestor(screen.getByText("not started"))).toBeNull();
    expect(italianAncestor(screen.getByText("not written down yet"))).toBeNull();

    // And the same label again on word detail, where it is a pill rather than
    // a legend row. `essere` has never been studied here, so it reads English.
    await user.click(screen.getByRole("button", { name: /Fascia 1 · posti 1–200/ }));
    await user.click(screen.getByRole("button", { name: "essere" }));

    expect(screen.getByText("posto 1").closest("[lang]")).toHaveAttribute("lang", "it");
    expect(italianAncestor(screen.getByText("not started"))).toBeNull();
  });

  it("marks the story text and the word gloss in stories", async () => {
    const user = userEvent.setup();
    render(<StoriesModule onExit={() => {}} />);
    await user.click(screen.getAllByRole("button", { name: /^Read/ })[0]);

    const glossed = Object.keys(a1Story.paragraphs[0].gloss)[0];
    const word = screen.getAllByRole("button", { name: glossed })[0];
    expect(italianAncestor(word)).not.toBeNull();

    await user.click(word);
    // The gloss bar repeats the headword in Italian and its meaning in English.
    const meaning = a1Story.paragraphs[0].gloss[glossed];
    expect(italianAncestor(screen.getByText(meaning))).toBeNull();
  });

  // La Piazza puts three languages' worth of claim in one card: the English
  // gloss that asks the question, the Italian sentence it is gapped out of,
  // and — once the item settles — the answer and the sentence with the gap
  // closed. Getting this wrong reads `ciao` with English phonetics.
  it("marks the gapped example and the answer in La Piazza, and not the English gloss", async () => {
    const user = userEvent.setup();
    const word = greetings.words[0];
    const key = wordKey(a1Vocab, greetings, word);
    saveProgress({ words: { [key]: "known" }, schedule: { [key]: { box: 1, due: "2020-01-01" } } });

    render(<ReviewModule onExit={() => {}} />);
    await user.click(screen.getByRole("button", { name: /Start the round/ }));

    expect(italianAncestor(screen.getByText("___, come stai?"))).not.toBeNull();
    // The gloss is what the question is asked in, and it is English.
    expect(italianAncestor(screen.getByText(word.en))).toBeNull();
    // The typed answer is Italian, so the field has to say so — otherwise a
    // screen reader spells back what is typed with English letter names.
    expect(screen.getByLabelText("Write it in Italian")).toHaveAttribute("lang", "it");

    await user.click(screen.getByRole("button", { name: "Show me" }));
    expect(italianAncestor(screen.getByText(word.it))).not.toBeNull();
    expect(italianAncestor(screen.getByText(word.ex))).not.toBeNull();
    expect(italianAncestor(screen.getByText(word.exEn, { exact: false }))).toBeNull();
  });

  // The article shape puts Italian on a *button*, which is the one place a
  // lang attribute has already gone missing in this repo: a wrapper that
  // destructures {children, style} eats everything else, and axe cannot tell
  // one language from another. So this reads the attribute off the rendered
  // DOM rather than trusting the JSX.
  it("marks the three article forms, the gapped sentence and the anchor, and not the English", async () => {
    const user = userEvent.setup();
    const strand = STRANDS.find((s) => s.id === "determinativo");
    const caffe = strand.items.find((i) => i.id === "caffe");
    const key = articoliKey(strand, caffe);
    saveProgress({ words: { [key]: "known" }, schedule: { [key]: { box: 1, due: "2020-01-01" } } });

    render(<ReviewModule onExit={() => {}} />);
    await user.click(screen.getByRole("button", { name: /Start the round/ }));

    expect(italianAncestor(screen.getByText("Bevo ___ caffè ogni mattina."))).not.toBeNull();
    for (const form of caffe.options.filter((o) => o !== ZERO)) {
      const button = screen.getByRole("button", { name: form });
      expect(within(button).getByText(form)).toHaveAttribute("lang", "it");
    }
    // The zero article is an em dash, which is not a word in any language —
    // so it claims none, and carries a name instead of a lang.
    const zero = screen.getByRole("button", { name: "no article" });
    expect(within(zero).getByText("no article")).not.toHaveAttribute("lang");
    // The English under the gap is English.
    expect(italianAncestor(screen.getByText(caffe.en))).toBeNull();

    await user.click(screen.getByRole("button", { name: caffe.answer }));
    // Three languages in one settled card: the Italian sentence, the English
    // beside it, and the Polish anchor that PLAN.md keeps first-class.
    expect(italianAncestor(screen.getByText(filled(caffe)))).not.toBeNull();
    expect(screen.getByText(caffe.anchor.pl)).toHaveAttribute("lang", "pl");
    expect(italianAncestor(screen.getByText(caffe.anchor.says))).toBeNull();
  });
});

describe("keyboard reachability", () => {
  // Every control the audit scans has to be operable without a mouse. axe
  // checks names and roles; this checks the other half — that nothing
  // interactive is left out of the tab order.
  it("leaves no interactive control out of the tab order", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: /Grammar\s+Il Cantiere/ }));
    await user.click(screen.getAllByRole("button", { name: /Learn/ })[0]);

    const controls = screen.getAllByRole("button");
    for (const control of controls) {
      control.focus();
      if (document.activeElement !== control) {
        throw new Error(`Control is not focusable: ${control.textContent || control.getAttribute("aria-label")}`);
      }
    }
  });
});
