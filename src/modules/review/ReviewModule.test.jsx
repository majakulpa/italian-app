import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ReviewModule from "./ReviewModule.jsx";
import { LOCATED } from "../../shared/locatedFeedback.js";
import { LEVELS } from "../../data/vocab.js";
import { GRAMMAR_LEVELS } from "../../data/grammar.js";
import {
  wordKey,
  drillKey,
  riservaKey,
  articoliKey,
  loadProgress,
  saveProgress,
  todayISO,
  addDaysISO,
  stageEvidenceKey,
} from "../../shared/storage.js";
import * as srs from "../../shared/srs.js";
import { FONDAMENTALE } from "../../data/fondamentale.js";
import { MODULE_STATS } from "../../shared/stats.js";
import { MAX_BOX, SESSION_LIMIT } from "../../shared/srs.js";
import { DISTRICTS, districtForModule } from "../../shared/districts.js";
import * as speech from "../../shared/speech.js";
import { STRANDS, RULES, ZERO, ZERO_NAME, filled } from "../../data/articoli.js";
import { LOCATED as ARTICLE_LOCATED, announce as announceArticle, ATTEMPTS as ARTICLE_ATTEMPTS } from "../articoli/feedback.js";
import { ATTEMPTS } from "../../shared/locatedFeedback.js";

const a1Vocab = LEVELS.find((l) => l.id === "A1");
const greetings = a1Vocab.categories.find((c) => c.id === "greetings");
const word = greetings.words[0]; // ciao — "hi / bye", "Ciao, come stai?"
const accented = greetings.words.find((w) => w.it === "sì");
// The one entry in the deck whose answer carries the sentence's own
// punctuation — "come stai?", gapped out of "Ciao Marco, come stai?".
const question = greetings.words.find((w) => w.it === "come stai?");
const WORD_KEY = wordKey(a1Vocab, greetings, word);
const ACCENTED_KEY = wordKey(a1Vocab, greetings, accented);
const QUESTION_KEY = wordKey(a1Vocab, greetings, question);

const a1Grammar = GRAMMAR_LEVELS.find((l) => l.id === "A1");
const topic = a1Grammar.topics[0];
const drill = topic.drills[0]; // "Io ___ italiano ogni giorno." — parlo
const DRILL_KEY = drillKey(a1Grammar, topic, drill);

const determinativo = STRANDS.find((s) => s.id === "determinativo");
// "Bevo ___ caffè ogni mattina." — il / un / —, and the one item the design
// itself picked to make the Polish point.
const caffe = determinativo.items.find((i) => i.id === "caffe");
// "Ieri ___ studente è arrivato tardi." — il / lo / l', a second article item
// for the tests that need a round of two.
const studente = determinativo.items.find((i) => i.id === "studente");
const indeterminativo = STRANDS.find((s) => s.id === "indeterminativo");
// "Sono ___ medico." — one of only two items in the file whose *answer* is the
// zero article, which is the case that tells a rendered dash from a spoken one.
const medico = indeterminativo.items.find((i) => i.id === "medico");
const CAFFE_KEY = articoliKey(determinativo, caffe);
const MEDICO_KEY = articoliKey(indeterminativo, medico);
const STUDENTE_KEY = articoliKey(determinativo, studente);

// Seeds items as studied-but-unscheduled, which srs.js treats as due now.
function seedDue(words, schedule = {}) {
  saveProgress({ words, schedule });
}

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(Math, "random").mockReturnValue(0.99);
  vi.spyOn(speech, "isSpeechSupported").mockReturnValue(true);
  vi.spyOn(speech, "speakItalian").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

const renderReview = (onExit = () => {}) => render(<ReviewModule onExit={onExit} />);

const startRound = async (user) => user.click(screen.getByRole("button", { name: /Start the round/ }));

const answer = async (user, text) => {
  const input = screen.getByLabelText("Write it in Italian");
  await user.clear(input);
  if (text) await user.type(input, text);
  await user.click(screen.getByRole("button", { name: /^Check/ }));
};

const spoken = () => document.querySelector('[role="status"]').textContent;

// The article shape's answer: press one of the three. The zero article is
// drawn as an em dash and named "no article", so a test asks for it the way a
// screen reader would.
const pick = async (user, form) => user.click(screen.getByRole("button", { name: form === "—" ? "no article" : form }));

describe("La Piazza — the landing", () => {
  it("says nothing is due when the queue is empty, and goes back to the city", async () => {
    const user = userEvent.setup();
    const exits = [];
    renderReview(() => exits.push("exit"));

    expect(screen.getByText("Nothing due")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Start the round/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Back to the city" }));
    expect(exits).toEqual(["exit"]);
  });

  it("shows an item scheduled for a future day as nothing due", () => {
    seedDue({ [WORD_KEY]: "known" }, { [WORD_KEY]: { box: 4, due: "2099-01-01", last: todayISO() } });
    renderReview();
    expect(screen.getByText("Nothing due")).toBeInTheDocument();
  });

  // The district's own blurb, imported rather than retyped, so the tile on
  // the map and the screen behind it cannot drift apart.
  it("lands on the district rather than dropping straight into a session", () => {
    seedDue({ [WORD_KEY]: "learning", [DRILL_KEY]: "learning" });
    renderReview();

    expect(screen.getByRole("heading", { name: "Review La Piazza" })).toBeInTheDocument();
    expect(screen.getByText(DISTRICTS.find((d) => d.id === "piazza").blurb)).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("items waiting")).toBeInTheDocument();
  });

  // The badge counted everything due and the round then delivered 20 of them,
  // so a learner with 47 waiting read "47 items waiting" and answered
  // "1 / 20" with nothing on screen acknowledging the cap. That is the same
  // class of unbacked figure week.js was written to refuse, on the screen
  // that refuses it — so the landing says both numbers or neither.
  it("says what one round delivers when more is waiting than a round holds", () => {
    const over = {};
    for (const level of LEVELS) {
      for (const category of level.categories) {
        for (const w of category.words) over[wordKey(level, category, w)] = "learning";
      }
    }
    expect(Object.keys(over).length).toBeGreaterThan(SESSION_LIMIT);

    seedDue(over);
    renderReview();

    expect(screen.getByText(String(Object.keys(over).length))).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`One round takes ${SESSION_LIMIT} of them`))).toBeInTheDocument();
  });

  it("says nothing about the cap when a round takes everything waiting", () => {
    seedDue({ [WORD_KEY]: "learning", [DRILL_KEY]: "learning" });
    renderReview();
    expect(screen.queryByText(/One round takes/)).not.toBeInTheDocument();
  });

  // Design screen 18 draws "14 words leave solid if you don't review them by
  // Thursday". srs.js has no decay, so that sentence would be false — see
  // week.js. What is derivable is which solid words are next in the queue.
  it("states what is coming back this week, and never that anything decays", () => {
    seedDue(
      { [WORD_KEY]: "learning", [ACCENTED_KEY]: "known" },
      { [ACCENTED_KEY]: { box: MAX_BOX, due: addDaysISO(todayISO(), 3), last: todayISO() } },
    );
    renderReview();

    expect(screen.getByText(/1 solid word comes back/)).toBeInTheDocument();
    expect(screen.getByText(/Nothing falls out of solid for being answered late/)).toBeInTheDocument();
  });

  it("counts more than one of them in the plural", () => {
    const soon = { box: MAX_BOX, due: addDaysISO(todayISO(), 2), last: todayISO() };
    seedDue({ [WORD_KEY]: "learning" }, { [ACCENTED_KEY]: soon, [wordKey(a1Vocab, greetings, greetings.words[2])]: soon });
    renderReview();

    expect(screen.getByText(/2 solid words come back/)).toBeInTheDocument();
  });

  it("says nothing about the week when nothing solid is coming back", () => {
    seedDue({ [WORD_KEY]: "learning" });
    renderReview();
    expect(screen.queryByText(/solid word/)).not.toBeInTheDocument();
  });

  it("leaves the landing for the city", async () => {
    const user = userEvent.setup();
    const exits = [];
    seedDue({ [WORD_KEY]: "learning" });
    renderReview(() => exits.push("exit"));

    await user.click(screen.getByRole("button", { name: "Home" }));
    expect(exits).toEqual(["exit"]);
  });
});

describe("La Piazza — a typed item", () => {
  it("asks a vocabulary word by its gloss, with its example gapped, and never shows the word", async () => {
    const user = userEvent.setup();
    seedDue({ [WORD_KEY]: "learning" });
    renderReview();
    await startRound(user);

    expect(screen.getByText(word.en)).toBeInTheDocument();
    expect(screen.getByText("___, come stai?")).toBeInTheDocument();
    expect(screen.getByText("A1 · Vocabulary")).toBeInTheDocument();
    expect(screen.queryByText(word.it)).not.toBeInTheDocument();
    // No line-up: the old multiple choice is gone.
    expect(screen.queryByRole("button", { name: word.en })).not.toBeInTheDocument();
  });

  // The hint is rendered verbatim, so "the hint is on screen" is only half a
  // test: three shipped hints contained their own answer, and this assertion
  // as first written would have passed while the screen gave the answer away.
  // grammar.test.js keeps them out of the data; this checks what is drawn.
  it("asks a grammar drill by its own gap and hint, without putting the answer on screen", async () => {
    const user = userEvent.setup();
    seedDue({ [DRILL_KEY]: "learning" });
    renderReview();
    await startRound(user);

    expect(screen.getByText(drill.prompt)).toBeInTheDocument();
    expect(screen.getByText(drill.hint)).toBeInTheDocument();
    for (const option of drill.options) {
      expect(screen.queryByRole("button", { name: option }), option).not.toBeInTheDocument();
    }
    expect(document.body.textContent).not.toMatch(new RegExp(`(?<!\\p{L})${drill.answer}(?!\\p{L})`, "iu"));
  });

  // The round trip that makes the feature worth having: answering right has
  // to move the item's box and push it out of today's queue.
  it("promotes an answer that was right first time out of today's queue", async () => {
    const user = userEvent.setup();
    seedDue({ [WORD_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await answer(user, word.it);
    expect(screen.getByText("Right")).toBeInTheDocument();

    const saved = loadProgress();
    expect(saved.words[WORD_KEY]).toBe("known");
    expect(saved.schedule[WORD_KEY].box).toBe(2);
    expect(saved.schedule[WORD_KEY].due).not.toBe(todayISO());
  });

  // Missing a diacritic is a spelling slip, not a failed retrieval — and the
  // spelling is shown all the same, or accepting it teaches the wrong one.
  it("takes an answer with the accent left off, spells it back, and still promotes", async () => {
    const user = userEvent.setup();
    seedDue({ [ACCENTED_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await answer(user, "si");
    expect(screen.getByText("Right")).toBeInTheDocument();
    expect(screen.getByText(accented.it)).toBeInTheDocument();
    expect(loadProgress().schedule[ACCENTED_KEY].box).toBe(2);
  });

  // The gap swallowed the question mark — the screen reads `Ciao Marco, ___`
  // — so demanding it back is asking the learner to guess punctuation nobody
  // showed her. It used to be marked wrong, located as `come stai` (the whole
  // answer bar the mark) and demoted to box 1 on the second attempt.
  it("takes an answer without the closing punctuation the gap swallowed, and spells it back", async () => {
    const user = userEvent.setup();
    seedDue({ [QUESTION_KEY]: "learning" });
    renderReview();
    await startRound(user);

    expect(screen.getByText("Ciao Marco, ___")).toBeInTheDocument();
    await answer(user, "come stai");

    expect(screen.getByText("Right")).toBeInTheDocument();
    // Accepted, and still shown with the mark on: the point of forgiving it
    // is not to teach that it isn't there. And no stray full stop after it.
    expect(screen.getByText(question.it)).toBeInTheDocument();
    expect(spoken()).toBe("Correct. Italian writes it come stai?");
    expect(loadProgress().schedule[QUESTION_KEY].box).toBe(2);
  });

  it("locates a wrong first answer, hands nothing over, and gives the input back", async () => {
    const user = userEvent.setup();
    seedDue({ [WORD_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await answer(user, "ciap");

    expect(screen.getByText("Not there yet")).toBeInTheDocument();
    expect(screen.getByText(LOCATED.ending)).toBeInTheDocument();
    expect(screen.getByText("cia")).toBeInTheDocument();
    // Nothing revealed, nothing graded, and the field is still editable.
    expect(screen.queryByText(/The answer is/)).not.toBeInTheDocument();
    expect(screen.getByText("Attempt 2 of 2")).toBeInTheDocument();
    expect(screen.getByLabelText("Write it in Italian")).not.toHaveAttribute("readonly");
    expect(loadProgress().schedule[WORD_KEY]).toBeUndefined();
  });

  // The other half of locating: the ending landed and the word in front of
  // it did not. The fragment quoted back is only ever letters the learner
  // typed herself, so it narrows the answer down without being it.
  it("says when the ending is the part that landed", async () => {
    const user = userEvent.setup();
    seedDue({ [WORD_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await answer(user, "miao");

    expect(screen.getByText(LOCATED.stem)).toBeInTheDocument();
    expect(screen.getByText("iao")).toBeInTheDocument();
    expect(screen.queryByText(word.it)).not.toBeInTheDocument();
  });

  // aria-invalid says "what you wrote is wrong", so it may only be set where
  // she wrote something. And the verdict card is the field's description, or
  // a screen reader landing back in the input after a wrong answer is told it
  // is invalid without being told where it went — which is the whole point of
  // locating rather than solving.
  it("marks the field invalid only for an answer the learner actually wrote", async () => {
    const user = userEvent.setup();
    seedDue({ [WORD_KEY]: "learning" });
    renderReview();
    await startRound(user);

    const field = () => screen.getByLabelText("Write it in Italian");
    expect(field()).not.toHaveAttribute("aria-invalid");
    expect(field()).not.toHaveAttribute("aria-describedby");

    // An empty box is not an attempt, so there is nothing of hers to call
    // invalid — but there is a verdict card to point at.
    await answer(user, "");
    expect(field()).not.toHaveAttribute("aria-invalid");
    const described = field().getAttribute("aria-describedby");
    expect(document.getElementById(described)).toHaveTextContent(LOCATED.blank);

    await answer(user, "ciap");
    expect(field()).toHaveAttribute("aria-invalid", "true");
    expect(document.getElementById(field().getAttribute("aria-describedby"))).toHaveTextContent(LOCATED.ending);

    await answer(user, word.it);
    expect(field()).not.toHaveAttribute("aria-invalid");
  });

  it("does not call the field invalid when nothing was typed and the answer was asked for", async () => {
    const user = userEvent.setup();
    seedDue({ [WORD_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await user.click(screen.getByRole("button", { name: "Show me" }));

    const field = screen.getByLabelText("Write it in Italian");
    expect(field).not.toHaveAttribute("aria-invalid");
    expect(document.getElementById(field.getAttribute("aria-describedby"))).toHaveTextContent(word.it);
  });

  it("says the same thing to a screen reader as it draws on the card", async () => {
    const user = userEvent.setup();
    seedDue({ [WORD_KEY]: "learning" });
    renderReview();
    await startRound(user);

    expect(spoken()).toBe("");
    await answer(user, "ciap");
    expect(spoken()).toBe(`Not quite. ${LOCATED.ending} You have cia right. Try once more.`);
  });

  // The most locatable error in the app, and the reason the authored options
  // stay in the data after they stop being drawn.
  it("tells a grammar answer that it is another form of the same item", async () => {
    const user = userEvent.setup();
    seedDue({ [DRILL_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await answer(user, "parlano");
    expect(screen.getByText(LOCATED.distractor)).toBeInTheDocument();
    expect(screen.queryByText(drill.answer)).not.toBeInTheDocument();
  });

  it("reveals the answer once the second attempt is spent, and does not promote", async () => {
    const user = userEvent.setup();
    seedDue({ [WORD_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await answer(user, "ciap");
    await answer(user, "ciar");

    expect(screen.getByText(word.it)).toBeInTheDocument();
    expect(screen.getByText(word.ex)).toBeInTheDocument();
    const saved = loadProgress();
    expect(saved.words[WORD_KEY]).toBe("learning");
    expect(saved.schedule[WORD_KEY]).toEqual({ box: 1, due: todayISO(), last: todayISO() });
  });

  // Scaffolding, not retrieval: the app had already said where to look.
  it("settles a right second attempt without promoting it", async () => {
    const user = userEvent.setup();
    seedDue({ [WORD_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await answer(user, "ciap");
    await answer(user, word.it);

    expect(screen.getByText("Right")).toBeInTheDocument();
    expect(loadProgress().schedule[WORD_KEY].box).toBe(1);
  });

  // An empty box is not an attempt — spending one of two goes on a mis-tap
  // would mark dexterity rather than Italian.
  it("does not spend an attempt on an empty box", async () => {
    const user = userEvent.setup();
    seedDue({ [WORD_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await answer(user, "");

    expect(screen.getByText("Nothing written")).toBeInTheDocument();
    // Twice: once on the card, once in the live region, which is the whole
    // sentence here because there is no "where" to add to it.
    expect(screen.getAllByText(LOCATED.blank)).toHaveLength(2);
    expect(screen.getByText("Attempt 1 of 2")).toBeInTheDocument();
    expect(loadProgress().schedule[WORD_KEY]).toBeUndefined();
  });

  it("hands the answer over on request, grades it wrong, and takes the offer away", async () => {
    const user = userEvent.setup();
    seedDue({ [WORD_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await user.click(screen.getByRole("button", { name: "Show me" }));

    expect(screen.getByText("Here it is")).toBeInTheDocument();
    expect(screen.getByText(word.it)).toBeInTheDocument();
    // No cross: AnswerMark's hidden text calls it "your answer, incorrect",
    // and nothing was answered.
    expect(screen.queryByText("your answer, incorrect")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show me" })).not.toBeInTheDocument();
    expect(loadProgress().schedule[WORD_KEY].box).toBe(1);
  });

  // Without the settled guard, pressing the button again would grade the item
  // a second time — and a second grade after a right answer would demote the
  // box the answer had just earned.
  it("grades a settled item once, whatever else is pressed", async () => {
    const user = userEvent.setup();
    seedDue({ [WORD_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await answer(user, word.it);
    expect(loadProgress().schedule[WORD_KEY].box).toBe(2);

    await user.click(screen.getByRole("button", { name: /See how it went/ }));
    expect(screen.getByText("That’s the round")).toBeInTheDocument();
    expect(loadProgress().schedule[WORD_KEY].box).toBe(2);
  });

  it("pronounces the answer without submitting the form", async () => {
    const user = userEvent.setup();
    seedDue({ [WORD_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await answer(user, "ciap");
    await answer(user, "ciar");
    await user.click(screen.getByRole("button", { name: `Pronounce "${word.it}"` }));

    expect(speech.speakItalian).toHaveBeenCalledWith(word.it);
    // Still on the same item: a speaker that submitted would have advanced.
    expect(screen.getByText("1 / 1")).toBeInTheDocument();
  });

  it("goes back to the landing from inside a round", async () => {
    const user = userEvent.setup();
    seedDue({ [WORD_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await user.click(screen.getByRole("button", { name: "Review" }));
    expect(screen.getByRole("heading", { name: "Review La Piazza" })).toBeInTheDocument();
  });
});

describe("La Piazza — the round", () => {
  it("works through a mixed vocabulary and grammar queue and tallies the result", async () => {
    const user = userEvent.setup();
    seedDue({ [WORD_KEY]: "learning", [DRILL_KEY]: "learning" });
    renderReview();
    await startRound(user);

    expect(screen.getByText("1 / 2")).toBeInTheDocument();

    // Math.random is pinned, so the queue order is fixed: answer whichever
    // item is on screen, twice, and both modules get exercised.
    for (const step of [0, 1]) {
      await answer(user, screen.queryByText(drill.prompt) ? drill.answer : word.it);
      await user.click(screen.getByRole("button", { name: step === 0 ? /^Next/ : /See how it went/ }));
    }

    expect(screen.getByText("That’s the round")).toBeInTheDocument();
    expect(screen.getByText("right first time")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();

    const saved = loadProgress();
    expect(saved.schedule[WORD_KEY].box).toBe(2);
    expect(saved.schedule[DRILL_KEY].box).toBe(2);
  });

  it("lists what is coming back, and returns to the landing", async () => {
    const user = userEvent.setup();
    seedDue({ [DRILL_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await user.click(screen.getByRole("button", { name: "Show me" }));
    await user.click(screen.getByRole("button", { name: /See how it went/ }));

    expect(screen.getByText("coming back")).toBeInTheDocument();
    expect(screen.getByText("Worth another look")).toBeInTheDocument();
    expect(screen.getByText(drill.prompt.replace("___", drill.answer))).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Back to Review/ }));
    expect(screen.getByRole("heading", { name: "Review La Piazza" })).toBeInTheDocument();
  });
});

// A base-vocabulary word met on La Riserva's bench comes back here like
// anything else — that is the whole reason the drill goes through reviewItem
// rather than keeping a scheduler of its own. What it must not lose on the
// way is its Polish half.
// PLAN.md: never grade a structure above the learner's stage. A fresh save is
// at stage 1, presente, so the congiuntivo is five rungs above it. A wrong
// typed answer there settles on the spot with every "wrong" surface R3 lists
// absent, and the queue write is deferItem, not reviewItem.
describe("a grammar item above the learner's stage", () => {
  const b2 = GRAMMAR_LEVELS.find((l) => l.id === "B2");
  const congiuntivo = b2.topics.find((t) => t.id === "congiuntivo-presente");
  const cong = congiuntivo.drills[0]; // "Penso che Marco ___ ragione." — abbia
  const CONG_KEY = drillKey(b2, congiuntivo, cong);
  const TODAY = todayISO();
  const NOTE =
    "This form belongs to stage 6, congiuntivo. You are at stage 1, presente, so it is not corrected yet.";

  const seedCong = () => seedDue({ [CONG_KEY]: "known" }, { [CONG_KEY]: { box: 3, due: TODAY, last: TODAY } });

  const expectNoWrongSurface = () => {
    expect(screen.queryByText("Not there yet")).not.toBeInTheDocument();
    expect(screen.queryByText("your answer, incorrect")).not.toBeInTheDocument();
    expect(screen.queryByText(/Have another go/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Write it in Italian")).not.toHaveAttribute("aria-invalid");
    expect(spoken()).not.toMatch(/Not quite/);
    // Settled at once: no second attempt, no escape hatch left to press.
    expect(screen.getByLabelText("Write it in Italian")).toHaveAttribute("readonly");
    expect(screen.queryByRole("button", { name: "Show me" })).not.toBeInTheDocument();
  };

  it("settles a wrong answer without a single wrong surface, and gives the stage and the form", async () => {
    const user = userEvent.setup();
    seedCong();
    renderReview();
    await startRound(user);
    await answer(user, "ha");

    expectNoWrongSurface();
    expect(screen.getByText("Not corrected yet")).toBeInTheDocument();
    expect(screen.getByText("congiuntivo").closest('[lang="it"]')).not.toBeNull();
    expect(screen.getByText(cong.answer).closest('[lang="it"]')).not.toBeNull();
    expect(spoken()).toBe(`${NOTE} The form is abbia.`);
  });

  it("defers the item rather than demoting it, and marks it shown", async () => {
    const reviewSpy = vi.spyOn(srs, "reviewItem");
    const deferSpy = vi.spyOn(srs, "deferItem");
    const user = userEvent.setup();
    seedCong();
    renderReview();
    await startRound(user);
    await answer(user, "ha");

    expect(deferSpy).toHaveBeenCalledWith(expect.anything(), CONG_KEY);
    expect(reviewSpy).not.toHaveBeenCalled();
    const saved = loadProgress();
    expect(saved.words[CONG_KEY]).toBe("known");
    expect(saved.schedule[CONG_KEY]).toEqual({ box: 3, due: addDaysISO(TODAY, 1), last: TODAY });
    expect(saved.words[stageEvidenceKey(CONG_KEY)]).toBe("shown");
  });

  it("treats Show me the same way", async () => {
    const deferSpy = vi.spyOn(srs, "deferItem");
    const user = userEvent.setup();
    seedCong();
    renderReview();
    await startRound(user);
    await user.click(screen.getByRole("button", { name: "Show me" }));

    expectNoWrongSurface();
    expect(spoken()).toBe(`${NOTE} The form is abbia.`);
    expect(deferSpy).toHaveBeenCalledWith(expect.anything(), CONG_KEY);
  });

  it("keeps it out of what is coming back and what is worth another look, and says how many", async () => {
    const user = userEvent.setup();
    seedCong();
    renderReview();
    await startRound(user);
    await answer(user, "ha");
    await user.click(screen.getByRole("button", { name: /See how it went/ }));

    expect(screen.queryByText("Worth another look")).not.toBeInTheDocument();
    expect(screen.getByText("coming back").previousSibling).toHaveTextContent("0");
    expect(screen.getByText(/1 form was shown but not corrected/)).toBeInTheDocument();
  });

  // Asymmetric on purpose: a right answer is real evidence of the form.
  it("promotes a right first answer above stage and counts it as produced", async () => {
    const user = userEvent.setup();
    seedCong();
    renderReview();
    await startRound(user);
    await answer(user, cong.answer);

    const saved = loadProgress();
    expect(saved.schedule[CONG_KEY].box).toBe(4);
    expect(saved.words[stageEvidenceKey(CONG_KEY)]).toBe("produced");
  });

  it("does not let the clean answer straight after a showing count", async () => {
    const user = userEvent.setup();
    saveProgress({ words: { [CONG_KEY]: "known", [stageEvidenceKey(CONG_KEY)]: "shown" }, schedule: {} });
    renderReview();
    await startRound(user);
    await answer(user, cong.answer);

    expect(loadProgress().words).not.toHaveProperty(stageEvidenceKey(CONG_KEY));
  });
});

// At stage 1 a presente item is graded as it always was, and the evidence
// marker follows R4 on the typed path.
describe("a grammar item at the learner's stage", () => {
  it("counts a right first answer as produced", async () => {
    const user = userEvent.setup();
    seedDue({ [DRILL_KEY]: "learning" });
    renderReview();
    await startRound(user);
    await answer(user, drill.answer);

    expect(loadProgress().words[stageEvidenceKey(DRILL_KEY)]).toBe("produced");
  });

  it("marks a wrong first answer shown at once, and a second-go right answer does not count", async () => {
    const user = userEvent.setup();
    seedDue({ [DRILL_KEY]: "learning" });
    renderReview();
    await startRound(user);
    await answer(user, "parla");

    expect(screen.getByText("Not there yet")).toBeInTheDocument();
    expect(loadProgress().words[stageEvidenceKey(DRILL_KEY)]).toBe("shown");

    await answer(user, drill.answer);
    expect(loadProgress().words[stageEvidenceKey(DRILL_KEY)]).toBe("shown");
    expect(loadProgress().schedule[DRILL_KEY].box).toBe(1);
  });

  it("marks a reveal shown", async () => {
    const user = userEvent.setup();
    seedDue({ [DRILL_KEY]: "learning" });
    renderReview();
    await startRound(user);
    await user.click(screen.getByRole("button", { name: "Show me" }));

    expect(screen.getByText("Here it is")).toBeInTheDocument();
    expect(loadProgress().words[stageEvidenceKey(DRILL_KEY)]).toBe("shown");
  });

  // Articles and vocabulary have no stage: no gate, and no marker ever.
  it("writes no evidence marker for a vocabulary or article item", async () => {
    const user = userEvent.setup();
    seedDue({ [WORD_KEY]: "learning", [CAFFE_KEY]: "learning" });
    renderReview();
    await startRound(user);

    for (let i = 0; i < 2; i += 1) {
      if (screen.queryByLabelText("Write it in Italian")) {
        await answer(user, "zzz");
        await user.click(screen.getByRole("button", { name: "Show me" }));
      } else {
        await pick(user, caffe.options.find((o) => o !== caffe.answer));
        await pick(user, caffe.options.filter((o) => o !== caffe.answer)[1] ?? caffe.answer);
      }
      await user.click(screen.getByRole("button", { name: /Next|See how it went/ }));
    }

    expect(Object.keys(loadProgress().words).some((k) => k.startsWith("stage-evidence:"))).toBe(false);
  });
});

describe("a word from La Riserva", () => {
  // `dire` is rank 17 and splits in Polish: "mówić · powiedzieć".
  const dire = FONDAMENTALE.find((e) => e.it === "dire");

  it("arrives in the queue under L'Officina, with both glosses", async () => {
    const user = userEvent.setup();
    seedDue({ [riservaKey(dire)]: "known" });
    renderReview();
    await startRound(user);

    expect(screen.getByText(/Base vocabulary/)).toBeInTheDocument();
    expect(screen.getByText("L'Officina")).toHaveAttribute("lang", "it");
    expect(screen.getByText(dire.en)).toBeInTheDocument();
    expect(screen.getByText(dire.pl)).toHaveAttribute("lang", "pl");
  });

  it("grades through the same judge and promotes on a first-time answer", async () => {
    const user = userEvent.setup();
    seedDue({ [riservaKey(dire)]: "known" });
    renderReview();
    await startRound(user);
    await answer(user, "dire");

    expect(loadProgress().schedule[riservaKey(dire)].box).toBe(2);
  });
});

// The round's second question shape. An article item is a choice between
// three authored forms, so it arrives as three buttons and is judged by Gli
// Articoli's own judge rather than by the typed one — which is the whole
// reason the strand could join the queue at all.
describe("an article item in the queue", () => {
  it("arrives as three buttons under L'Officina, with no box to type in", async () => {
    const user = userEvent.setup();
    seedDue({ [CAFFE_KEY]: "known" });
    renderReview();
    await startRound(user);

    expect(screen.getByText("Bevo ___ caffè ogni mattina.")).toBeInTheDocument();
    expect(screen.getByText(caffe.en)).toBeInTheDocument();
    expect(screen.getByText(/Articles/)).toBeInTheDocument();
    expect(screen.getByText("L'Officina")).toHaveAttribute("lang", "it");

    for (const option of caffe.options) expect(screen.getByRole("button", { name: option === "—" ? "no article" : option })).toBeInTheDocument();
    // No box, and nothing to submit into one.
    expect(screen.queryByLabelText("Write it in Italian")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Check/ })).not.toBeInTheDocument();
  });

  // The trap the brief warned about, and the reason this reads the DOM rather
  // than trusting the JSX: a `lang` attribute has vanished into a wrapper's
  // destructure in this repo before, and axe cannot see that class of bug.
  // The em dash is the exception — it is not a word in any language, which is
  // why it carries a name instead.
  it("marks each Italian form as Italian, and names the one that is not a word", async () => {
    const user = userEvent.setup();
    seedDue({ [CAFFE_KEY]: "known" });
    renderReview();
    await startRound(user);

    for (const form of ["il", "un"]) {
      const button = screen.getByRole("button", { name: form });
      expect(button.querySelector('[lang="it"]')?.textContent, form).toBe(form);
    }
    expect(screen.getByText("Bevo ___ caffè ogni mattina.").closest('[lang="it"]')).not.toBeNull();
    // The English under the gap is English and must not claim otherwise.
    expect(screen.getByText(caffe.en).closest('[lang="it"]')).toBeNull();

    const zero = screen.getByRole("button", { name: "no article" });
    expect(zero.querySelector('[lang="it"]')).toBeNull();
  });

  it("promotes a pick that was right first time out of today's queue", async () => {
    const user = userEvent.setup();
    seedDue({ [CAFFE_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await pick(user, caffe.answer);

    expect(screen.getByText("Right")).toBeInTheDocument();
    const saved = loadProgress();
    expect(saved.words[CAFFE_KEY]).toBe("known");
    expect(saved.schedule[CAFFE_KEY].box).toBe(2);
    expect(saved.schedule[CAFFE_KEY].due).not.toBe(todayISO());
  });

  // Located, not solved, with three buttons: the verdict names the dimension
  // the pick went wrong on and never the answer, and the two forms she has
  // not spent are still there to press.
  it("locates a wrong pick, hands nothing over, and leaves the other two live", async () => {
    const user = userEvent.setup();
    seedDue({ [CAFFE_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await pick(user, "un");

    expect(screen.getByText("Not there yet")).toBeInTheDocument();
    expect(screen.getByText(ARTICLE_LOCATED.definiteness)).toBeInTheDocument();
    // Nothing revealed: not the answer, not the rule, not the anchor.
    expect(screen.queryByText(/The answer is/)).not.toBeInTheDocument();
    expect(screen.queryByText(RULES[caffe.rule].says)).not.toBeInTheDocument();
    expect(screen.queryByText(caffe.anchor.pl)).not.toBeInTheDocument();
    expect(screen.getByText("Attempt 2 of 2")).toBeInTheDocument();
    expect(loadProgress().schedule[CAFFE_KEY]).toBeUndefined();

    // The spent one keeps its place in the tab order rather than vanishing
    // out from under a keyboard user mid-item; the other two are untouched.
    // Its name has grown a cross by now — and the cross carries words, so the
    // wrongness is not left to colour alone (WCAG 1.4.1).
    const spent = screen.getByRole("button", { name: "un your answer, incorrect" });
    expect(spent).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "il" })).not.toHaveAttribute("aria-disabled");
    expect(screen.getByRole("button", { name: "no article" })).not.toHaveAttribute("aria-disabled");
  });

  it("reveals the answer once the second pick is spent, and does not promote", async () => {
    const user = userEvent.setup();
    seedDue({ [CAFFE_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await pick(user, "un");
    await pick(user, "—");

    expect(screen.getByText(filled(caffe))).toBeInTheDocument();
    const saved = loadProgress();
    expect(saved.words[CAFFE_KEY]).toBe("learning");
    expect(saved.schedule[CAFFE_KEY]).toEqual({ box: 1, due: todayISO(), last: todayISO() });
  });

  // The same bar as the typed shape, and with three buttons it is worth more
  // than it is there: a second pick comes after the app has ruled one of the
  // three out, so a right answer on it is a narrowed field rather than recall.
  it("settles a right second pick without promoting it", async () => {
    const user = userEvent.setup();
    seedDue({ [CAFFE_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await pick(user, "un");
    await pick(user, caffe.answer);

    expect(screen.getByText("Right")).toBeInTheDocument();
    expect(loadProgress().schedule[CAFFE_KEY].box).toBe(1);
  });

  // The rule and the Polish anchor travel with the item rather than staying
  // behind on the bench — PLAN.md's "Polish is a first-class layer" is not a
  // property of one screen. Both are withheld until the item settles, because
  // naming the rule for an item whose answer is `lo` is giving the answer.
  it("brings the rule and the Polish anchor with the item, once it settles", async () => {
    const user = userEvent.setup();
    seedDue({ [CAFFE_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await pick(user, caffe.answer);

    expect(screen.getByText(RULES[caffe.rule].says)).toBeInTheDocument();
    const polish = screen.getByText(caffe.anchor.pl);
    expect(polish).toHaveAttribute("lang", "pl");
    expect(screen.getByText(caffe.anchor.says)).toBeInTheDocument();
  });

  it("says the same thing to a screen reader as it draws on the card", async () => {
    const user = userEvent.setup();
    seedDue({ [CAFFE_KEY]: "learning" });
    renderReview();
    await startRound(user);

    expect(spoken()).toBe("");
    await pick(user, "un");

    expect(spoken()).toContain(ARTICLE_LOCATED.definiteness);
    expect(spoken()).toContain("Try once more.");
    // The spoken twin is the strand's own announce(), not the typed one — a
    // typed verdict would have no sentence for `definiteness` at all.
    expect(spoken()).toBe(announceArticle({ correct: false, kind: "definiteness", answer: null, rule: null }));
  });

  // Parity on the item that can actually break it. `caffe`'s answer is `il`,
  // a word, so it reads back the same however the answer is rendered; the
  // only answer in the file that is a *drawing* is the zero article, and it
  // used to reach the live region as a bare em dash — the same character the
  // sentence four words later uses as its separator.
  //
  // So the screen and the spoken twin are checked to name it the same way,
  // and the name is one constant rather than two strings that agree today.
  it("speaks the zero article by name where the button hides that same name", async () => {
    const user = userEvent.setup();
    seedDue({ [MEDICO_KEY]: "learning" });
    renderReview();
    await startRound(user);

    // The button the learner presses hides the name; the glyph beside it is
    // aria-hidden, so the name is the whole of its accessible name.
    expect(screen.getByRole("button", { name: ZERO_NAME })).toBeInTheDocument();

    await pick(user, "un");
    await pick(user, "il");

    expect(spoken()).toContain(`The answer is ${ZERO_NAME}.`);
    expect(spoken()).not.toContain(`The answer is ${ZERO}`);
    // And the card says it in the same words, rather than showing a dash the
    // spoken version calls something else.
    const card = screen.getByRole("button", { name: `${ZERO_NAME} correct answer` });
    expect(card).toBeInTheDocument();
  });

  // The cost of keeping a ruled-out option in the tab order: it is still a
  // live button, so the press still arrives and the guard is what stops it
  // being an answer. Pressing the same wrong form twice must not burn the
  // second attempt — that would mark dexterity rather than Italian, the same
  // reason an empty box is not an attempt on the typed shape.
  it("does not spend an attempt on an option already ruled out", async () => {
    const user = userEvent.setup();
    seedDue({ [CAFFE_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await pick(user, "un");
    expect(screen.getByText("Attempt 2 of 2")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "un your answer, incorrect" }));

    expect(screen.getByText("Attempt 2 of 2")).toBeInTheDocument();
    expect(screen.getByText(ARTICLE_LOCATED.definiteness)).toBeInTheDocument();
    expect(loadProgress().schedule[CAFFE_KEY]).toBeUndefined();
  });

  // And the other half: a settled item's buttons are still mounted, so a
  // second press would grade it twice — and a second grade after a right
  // answer would demote the box the answer had just earned.
  it("grades a settled article item once, whatever else is pressed", async () => {
    const user = userEvent.setup();
    seedDue({ [CAFFE_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await pick(user, caffe.answer);
    expect(loadProgress().schedule[CAFFE_KEY].box).toBe(2);

    await pick(user, "un");

    expect(loadProgress().schedule[CAFFE_KEY].box).toBe(2);
    // Still the same item, still settled: nothing was re-judged.
    expect(screen.getByText("1 / 1")).toBeInTheDocument();
    expect(screen.getByText("Right")).toBeInTheDocument();
  });

  // "Show me" is the typed shape's escape hatch from a blank page. There is no
  // blank page here: three buttons are always pressable, and pressing two of
  // them reveals the answer anyway.
  it("offers no Show me on an article item", async () => {
    const user = userEvent.setup();
    seedDue({ [CAFFE_KEY]: "learning" });
    renderReview();
    await startRound(user);

    expect(screen.queryByRole("button", { name: "Show me" })).not.toBeInTheDocument();
  });

  // The card the button describes is the one that says *where* the pick went,
  // so a keyboard learner who lands on "Next" is told that rather than only
  // that something happened.
  it("describes the carry-forward button with the verdict it follows", async () => {
    const user = userEvent.setup();
    seedDue({ [CAFFE_KEY]: "learning" });
    renderReview();
    await startRound(user);

    expect(screen.queryByRole("button", { name: /See how it went/ })).not.toBeInTheDocument();
    await pick(user, "un");
    await pick(user, "—");

    const forward = screen.getByRole("button", { name: /See how it went/ });
    expect(document.getElementById(forward.getAttribute("aria-describedby"))).toHaveTextContent(filled(caffe));
  });

  // The hole the article shape opens and the typed one never had: the button
  // that carries the item forward is the button that unmounts when it is
  // pressed, so without somewhere to send focus a keyboard learner starts the
  // next item on the body. The target is whatever the new item is answered
  // with — the first of three here, the box on a typed item.
  it("puts focus on the next item's first control rather than nowhere", async () => {
    const user = userEvent.setup();
    seedDue({ [CAFFE_KEY]: "learning", [STUDENTE_KEY]: "learning" });
    renderReview();
    await startRound(user);

    const first = screen.getByText(/^Bevo|^Ieri/).textContent.startsWith("Bevo") ? caffe : studente;
    await pick(user, first.answer);
    await user.click(screen.getByRole("button", { name: /^Next/ }));

    const second = first === caffe ? studente : caffe;
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: second.options[0] === "—" ? "no article" : second.options[0] }),
    );
  });

  it("puts focus in the box when the next item is a typed one", async () => {
    const user = userEvent.setup();
    seedDue({ [CAFFE_KEY]: "learning", [WORD_KEY]: "learning" });
    renderReview();
    await startRound(user);

    // Whichever shape came first, settle it and carry on.
    if (screen.queryByLabelText("Write it in Italian")) {
      await answer(user, word.it);
      await user.click(screen.getByRole("button", { name: /^Next/ }));
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "il" }));
    } else {
      await pick(user, caffe.answer);
      await user.click(screen.getByRole("button", { name: /^Next/ }));
      expect(document.activeElement).toBe(screen.getByLabelText("Write it in Italian"));
    }
  });

  // An article is only ever an answer to the noun it stands in front of, so a
  // bare `il` in the end-of-round list would be the one part of the item that
  // says nothing on its own.
  it("lists an article item as the sentence with its gap closed", async () => {
    const user = userEvent.setup();
    seedDue({ [CAFFE_KEY]: "learning" });
    renderReview();
    await startRound(user);

    await pick(user, "un");
    await pick(user, "—");
    await user.click(screen.getByRole("button", { name: /See how it went/ }));

    expect(screen.getByText("Worth another look")).toBeInTheDocument();
    expect(screen.getByText(filled(caffe))).toBeInTheDocument();
    expect(screen.getByText(caffe.en, { exact: false })).toBeInTheDocument();
  });

  // The landing states one attempt count for a round that now runs two judges,
  // and the two keep their own on purpose (feedback.js: hoisting the 2 would
  // couple drills that have no reason to keep the same number forever). So the
  // sentence is only true while they agree, and this is what says so.
  it("keeps the two judges' attempt counts in step, so the landing can state one", () => {
    expect(ARTICLE_ATTEMPTS).toBe(ATTEMPTS);

    seedDue({ [CAFFE_KEY]: "learning" });
    renderReview();
    expect(screen.getByText(new RegExp(`you get ${ATTEMPTS} goes`))).toBeInTheDocument();
  });

  // The landing's own claim about the round. "You write the Italian rather
  // than picking it out of a line-up" was true of every item until this
  // change, and a card that keeps saying it would be exactly the unbacked
  // figure week.js sits above it to refuse.
  it("says on the landing that the articles are the shape that is picked", () => {
    seedDue({ [CAFFE_KEY]: "learning" });
    renderReview();

    expect(screen.getByText(/the three forms/)).toBeInTheDocument();
    // The sentence names the bench in English now — "everywhere except
    // Articles" — so there is no Italian span left in it to mark. It is one
    // run of English prose, which is the shape WCAG 3.1.2 asks for when no
    // element can carry the lang.
    expect(screen.getByText(/everywhere except Articles/)).toBeInTheDocument();
    expect(screen.queryByText("Gli Articoli")).not.toBeInTheDocument();
  });
});

// The item card takes its colour and its label from the district the item
// came from, resolved by module id through districts.js. A scheduled module
// that resolved to nothing would be a crash rather than a missing colour, so
// the assumption is pinned here rather than guarded with a branch nothing
// could cover.
describe("what the screen assumes about the map", () => {
  it("resolves every scheduled module to exactly one district", () => {
    for (const mod of MODULE_STATS.filter((m) => m.scheduled)) {
      expect(districtForModule(mod.id), mod.id).toBeTruthy();
    }
  });

  // Two of the three name their own district. La Riserva is a bench inside
  // L'Officina, whose tile counts the vocabulary deck, so it resolves through
  // the walls it sits in rather than through a district invented for a
  // workbench — and it has to land in L'Officina, not just somewhere.
  it("puts a base-vocabulary item under L'Officina", () => {
    expect(DISTRICTS.filter((d) => d.module === "riserva")).toHaveLength(0);
    expect(districtForModule("riserva").id).toBe("officina");
  });

  // And a module id nothing knows about resolves to nothing, rather than to
  // whichever district happens to be first.
  it("resolves an unknown module to no district", () => {
    expect(districtForModule("nope")).toBeUndefined();
  });
});
