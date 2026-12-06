import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ConversationsModule from "./ConversationsModule.jsx";
import { CONVERSATION_LEVELS } from "../../data/conversations.js";
import * as speech from "../../shared/speech.js";
import { saveLevelId } from "../../shared/storage.js";

const a1 = CONVERSATION_LEVELS.find((l) => l.id === "A1");
const cafe = a1.dialogues.find((d) => d.id === "cafe");
const a2 = CONVERSATION_LEVELS.find((l) => l.id === "A2");
const directions = a2.dialogues.find((d) => d.id === "directions");
const c1 = CONVERSATION_LEVELS.find((l) => l.id === "C1");
const contratto = c1.dialogues.find((d) => d.id === "contratto");

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

function renderConversations() {
  return render(<ConversationsModule onExit={() => {}} />);
}

describe("ConversationsHome", () => {
  it("shows A1 dialogues by default with taglines", () => {
    renderConversations();
    expect(screen.getByText("Conversations")).toBeInTheDocument();
    expect(screen.getByText("At the café")).toBeInTheDocument();
    expect(screen.getByText("Meeting someone new")).toBeInTheDocument();
    expect(screen.getByText(cafe.tagline)).toBeInTheDocument();
  });

  // WCAG 3.1.2. The eyebrow is the only Italian on the home screen — every
  // dialogue title and tagline in data/conversations.js is English — and
  // unmarked Italian gets English pronunciation rules from a screen reader.
  it("marks the Italian eyebrow as Italian and leaves the English titles alone", () => {
    renderConversations();
    expect(screen.getByText("Due parole")).toHaveAttribute("lang", "it");
    expect(screen.getByText("At the café")).not.toHaveAttribute("lang");
    expect(screen.getByText(cafe.tagline)).not.toHaveAttribute("lang");
  });

  // The level comes from Casa now, not from a picker on this screen.
  it("shows the dialogues of the level chosen in Casa", () => {
    saveLevelId("A2");
    renderConversations();
    expect(screen.getByText("Asking for directions")).toBeInTheDocument();
    expect(screen.queryByText("At the café")).not.toBeInTheDocument();
  });

  // No picker here means the level narrows the list from somewhere the
  // learner cannot see, so the screen says what it is and where it is set.
  it("names the level it is showing, and says where to change it", () => {
    saveLevelId("A2");
    renderConversations();

    expect(screen.getByText("Elementare")).toHaveAttribute("lang", "it");
    expect(screen.getByText(/change your level in/)).toHaveTextContent(
      "A2 Elementare · change your level in Profile",
    );
    expect(screen.queryByRole("button", { name: /Principiante/ })).not.toBeInTheDocument();
  });
});

describe("Dialogue", () => {
  // The options are real buttons, so Enter and Space are the browser's own
  // activation — these cases pin that they stay that way rather than going
  // back to a div with a hand-wired keydown handler.
  it("picks a response with Enter as well as a click", async () => {
    const user = userEvent.setup();
    renderConversations();
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    const pick = cafe.steps[0].options[0];
    screen.getByText(pick.it).closest("button").focus();
    await user.keyboard("{Enter}");

    expect(screen.getByText("2 / 3")).toBeInTheDocument();
    expect(screen.getByText(pick.feedback)).toBeInTheDocument();
  });

  it("ignores keys that aren't Enter or Space", async () => {
    const user = userEvent.setup();
    renderConversations();
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    screen.getByText(cafe.steps[0].options[0].it).closest("button").focus();
    await user.keyboard("a");

    expect(screen.getByText("1 / 3")).toBeInTheDocument();
  });

  it("picks a response with Space too", async () => {
    const user = userEvent.setup();
    renderConversations();
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    const pick = cafe.steps[0].options[0];
    screen.getByText(pick.it).closest("button").focus();
    await user.keyboard(" ");

    expect(screen.getByText("2 / 3")).toBeInTheDocument();
  });

  it("shows the opening line and lets the user pick a response", async () => {
    const user = userEvent.setup();
    renderConversations();
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    expect(screen.getByText("1 / 3")).toBeInTheDocument();
    expect(screen.getByText(cafe.steps[0].them.it)).toBeInTheDocument();

    const formalOption = cafe.steps[0].options.find((o) => o.tone === "formal");
    expect(screen.getByText(formalOption.it)).toBeInTheDocument();
  });

  it("advances to the next step after a pick, keeping the transcript visible", async () => {
    const user = userEvent.setup();
    renderConversations();
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    const step0Pick = cafe.steps[0].options[0];
    await user.click(screen.getByText(step0Pick.it));

    expect(screen.getByText("2 / 3")).toBeInTheDocument();
    // Step 0's exchange stays visible above the new step.
    expect(screen.getByText(cafe.steps[0].them.it)).toBeInTheDocument();
    expect(screen.getByText(step0Pick.it)).toBeInTheDocument();
    expect(screen.getByText(step0Pick.feedback)).toBeInTheDocument();
    // Step 1's prompt is now showing.
    expect(screen.getByText(cafe.steps[1].them.it)).toBeInTheDocument();
  });

  // Picking a reply unmounts the option button that was pressed. Left alone
  // focus falls to <body>, and on a growing chat transcript that is the
  // worst case in the app: the learner re-tabs from Back through every past
  // line, speaker button and translation toggle to reach turn two's options.
  // Focus belongs on the new line from the other speaker — the reply to what
  // the learner just said, and the node the new options sit directly after.
  it("moves focus to the new line instead of dropping it to the body", async () => {
    const user = userEvent.setup();
    renderConversations();
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    await user.click(screen.getByText(cafe.steps[0].options[0].it));

    expect(document.activeElement).not.toBe(document.body);
    const newLine = screen.getByText(cafe.steps[1].them.it);
    expect(newLine).toHaveFocus();
    // Not a tab stop of its own: the transcript stays skippable.
    expect(newLine).toHaveAttribute("tabindex", "-1");
    // The line above it is history, not a focus target.
    expect(screen.getByText(cafe.steps[0].them.it)).not.toHaveFocus();
  });

  // Opening a dialogue unmounts the "Start" button the same way, so it needs
  // the same landing place.
  it("puts focus on the opening line when a dialogue opens, not on the body", async () => {
    const user = userEvent.setup();
    renderConversations();
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    expect(screen.getByText(cafe.steps[0].them.it)).toHaveFocus();
  });

  // The two dialogues that open with the learner speaking have no "them"
  // line to land on, so they fall back to the instruction above the options.
  it("falls back to the opening instruction when the learner speaks first", async () => {
    const user = userEvent.setup();
    saveLevelId("A2");
    renderConversations();
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    expect(document.activeElement).not.toBe(document.body);
    expect(screen.getByText("You start the conversation:")).toHaveFocus();
  });

  // The focus move above lands on `steps[stepIndex].them` unguarded for
  // stepIndex > 0, which is only safe because no step past the first opens
  // with the learner speaking. If that ever changes in the data, this fails
  // here rather than throwing inside a dialogue.
  it("gives every step after the first a line from the other speaker", () => {
    for (const level of CONVERSATION_LEVELS) {
      for (const dialogue of level.dialogues) {
        for (const step of dialogue.steps.slice(1)) {
          expect(step.them, `${dialogue.id} step after the first`).toBeTruthy();
        }
      }
    }
  });

  it("completes the dialogue, tallies tone picks, and persists completion", async () => {
    const user = userEvent.setup();
    renderConversations();
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    // Pick the formal option at every step.
    for (const step of cafe.steps) {
      const formalOption = step.options.find((o) => o.tone === "formal");
      await user.click(screen.getByText(formalOption.it));
    }

    expect(screen.getByText("Conversation complete")).toBeInTheDocument();
    expect(screen.getByText("formal picks")).toBeInTheDocument();
    expect(screen.getByText("casual picks")).toBeInTheDocument();
    expect(screen.getByText("YOUR RESPONSES")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Back to dialogues" }));
    expect(screen.getByText("Completed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Practice again/ })).toBeInTheDocument();
  });

  it("lets the player open dialogues that start with their own line", async () => {
    const user = userEvent.setup();
    saveLevelId("A2");
    renderConversations();
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    expect(screen.getByText("You start the conversation:")).toBeInTheDocument();
    const firstOption = directions.steps[0].options[0];
    expect(screen.getByText(firstOption.it)).toBeInTheDocument();
  });
});

// A1–B1 dialogues run three turns; the B2/C1 ones run four. The step
// counter and the recap both come from dialogue.steps.length, so a dialogue
// of a different length is the case where a hardcoded 3 would show up.
describe("a longer dialogue", () => {
  it("counts its own steps rather than assuming three", async () => {
    const user = userEvent.setup();
    saveLevelId("C1");
    renderConversations();
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    expect(contratto.steps).toHaveLength(4);
    expect(screen.getByText("1 / 4")).toBeInTheDocument();

    await user.click(screen.getByText(contratto.steps[0].options[0].it));
    expect(screen.getByText("2 / 4")).toBeInTheDocument();
  });

  it("tallies every turn in the recap, mixed tones included", async () => {
    const user = userEvent.setup();
    saveLevelId("C1");
    renderConversations();
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    // Alternate formal/casual so the two counts have to be tallied
    // separately rather than just echoing the step count.
    const picks = contratto.steps.map((step, i) =>
      step.options.find((o) => o.tone === (i % 2 === 0 ? "formal" : "casual"))
    );
    for (const pick of picks) {
      await user.click(screen.getByText(pick.it));
    }

    expect(screen.getByText("Conversation complete")).toBeInTheDocument();
    // Two of each, and every response listed back with its feedback. The
    // recap puts both in one paragraph ("<response> — <feedback>"), so the
    // feedback isn't a text node of its own to query for.
    expect(screen.getAllByText("2")).toHaveLength(2);
    for (const pick of picks) {
      const line = screen.getByText(pick.it).closest("p");
      expect(line.textContent).toContain(pick.feedback);
    }
  });
});

describe("translations", () => {
  it("hides English translations for the opening line and options until revealed", async () => {
    const user = userEvent.setup();
    renderConversations();
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    expect(screen.queryByText(cafe.steps[0].them.en)).not.toBeInTheDocument();
    for (const opt of cafe.steps[0].options) {
      expect(screen.queryByText(opt.en)).not.toBeInTheDocument();
    }

    const [themToggle] = screen.getAllByRole("button", { name: "Show translation" });
    await user.click(themToggle);
    expect(screen.getByText(cafe.steps[0].them.en)).toBeInTheDocument();
  });

  it("hides the translation of a picked response until revealed, but always shows the feedback", async () => {
    const user = userEvent.setup();
    renderConversations();
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    const step0Pick = cafe.steps[0].options[0];
    await user.click(screen.getByText(step0Pick.it));

    // Feedback is coaching content, not a translation — always visible.
    expect(screen.getByText(step0Pick.feedback)).toBeInTheDocument();
    expect(screen.queryByText(step0Pick.en)).not.toBeInTheDocument();
  });

  it("toggling an option's translation does not select that option", async () => {
    const user = userEvent.setup();
    renderConversations();
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    // Toggles in DOM order: the them-bubble's, then each option's.
    // Use one of the option toggles — the ones nested inside the
    // otherwise-clickable option card, where stopPropagation matters.
    const toggles = screen.getAllByRole("button", { name: "Show translation" });
    await user.click(toggles[1]);

    // Still on step 1 with both options present — nothing was chosen.
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
    expect(screen.getByText(cafe.steps[0].options[0].it)).toBeInTheDocument();
    expect(screen.getByText(cafe.steps[0].options[1].it)).toBeInTheDocument();
  });

  it("does not leak a revealed translation into the next step's option at the same position", async () => {
    const user = userEvent.setup();
    renderConversations();
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    // Reveal the first option's translation, then pick the *other* option
    // so the reveal itself isn't what advances the step.
    const optionToggles = screen.getAllByRole("button", { name: "Show translation" });
    await user.click(optionToggles[1]); // the first option's own toggle (after the them-bubble's toggle)
    await user.click(screen.getByText(cafe.steps[0].options[1].it));

    // New step, same option position — should be hidden again.
    expect(screen.queryByText(cafe.steps[1].options[0].en)).not.toBeInTheDocument();
  });
});

describe("pronunciation", () => {
  it("lets the user hear an option without selecting it", async () => {
    vi.spyOn(speech, "isSpeechSupported").mockReturnValue(true);
    const speakSpy = vi.spyOn(speech, "speakItalian").mockImplementation(() => {});
    const user = userEvent.setup();
    renderConversations();
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    const step0Pick = cafe.steps[0].options[0];
    const speakButton = screen.getByRole("button", { name: `Pronounce "${step0Pick.it}"` });
    await user.click(speakButton);

    expect(speakSpy).toHaveBeenCalledWith(step0Pick.it);
    // Still on step 1 with nothing chosen — the click didn't select the option.
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
    expect(screen.getByText(cafe.steps[0].options[1].it)).toBeInTheDocument();
  });

  it("lets the user hear their own picked response", async () => {
    vi.spyOn(speech, "isSpeechSupported").mockReturnValue(true);
    const speakSpy = vi.spyOn(speech, "speakItalian").mockImplementation(() => {});
    const user = userEvent.setup();
    renderConversations();
    await user.click(screen.getAllByRole("button", { name: /Start/ })[0]);

    const step0Pick = cafe.steps[0].options[0];
    await user.click(screen.getByText(step0Pick.it));
    speakSpy.mockClear();

    const speakButton = screen.getByRole("button", { name: `Pronounce "${step0Pick.it}"` });
    await user.click(speakButton);
    expect(speakSpy).toHaveBeenCalledWith(step0Pick.it);
  });
});
