import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SpeakButton from "./SpeakButton.jsx";
import * as speech from "./speech.js";

describe("SpeakButton", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders nothing when speech isn't supported", () => {
    vi.spyOn(speech, "isSpeechSupported").mockReturnValue(false);
    const { container } = render(<SpeakButton text="ciao" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("speaks the given text when clicked", async () => {
    vi.spyOn(speech, "isSpeechSupported").mockReturnValue(true);
    const speakSpy = vi.spyOn(speech, "speakItalian").mockImplementation(() => {});
    const user = userEvent.setup();

    render(<SpeakButton text="ciao" />);
    await user.click(screen.getByRole("button", { name: 'Pronounce "ciao"' }));

    expect(speakSpy).toHaveBeenCalledWith("ciao");
  });

  // La Serie's reader plays a whole page at a time, and the default name would
  // put four paragraphs of Italian prose into the button's accessible name —
  // which a screen reader reads out in full before you can press it.
  it("takes an accessible name of its own when the text is too long to be one", async () => {
    vi.spyOn(speech, "isSpeechSupported").mockReturnValue(true);
    const speakSpy = vi.spyOn(speech, "speakItalian").mockImplementation(() => {});
    const user = userEvent.setup();
    const page = "Il cinema di via Zamboni è piccolo. La porta è verde.";

    render(<SpeakButton text={page} label="Read this page aloud" />);
    // The default name is gone rather than appended to.
    expect(screen.queryByRole("button", { name: `Pronounce "${page}"` })).toBeNull();

    // And the text it speaks is still the text, not the label.
    await user.click(screen.getByRole("button", { name: "Read this page aloud" }));
    expect(speakSpy).toHaveBeenCalledWith(page);
  });

  // A <button> with no type inside a <form> defaults to submit, and La Piazza
  // puts a speaker inside the form that holds the typed answer — so without
  // this, pronouncing the answer would submit the answer.
  it("does not submit the form it is sitting in", async () => {
    vi.spyOn(speech, "isSpeechSupported").mockReturnValue(true);
    vi.spyOn(speech, "speakItalian").mockImplementation(() => {});
    const submit = vi.fn((e) => e.preventDefault());
    const user = userEvent.setup();

    render(
      <form onSubmit={submit}>
        <SpeakButton text="ciao" />
      </form>
    );
    await user.click(screen.getByRole("button", { name: 'Pronounce "ciao"' }));

    expect(submit).not.toHaveBeenCalled();
  });

  it("does not trigger a click handler on an ancestor element", async () => {
    vi.spyOn(speech, "isSpeechSupported").mockReturnValue(true);
    vi.spyOn(speech, "speakItalian").mockImplementation(() => {});
    const parentClick = vi.fn();
    const user = userEvent.setup();

    render(
      <div onClick={parentClick}>
        <SpeakButton text="ciao" />
      </div>
    );
    await user.click(screen.getByRole("button", { name: 'Pronounce "ciao"' }));

    expect(parentClick).not.toHaveBeenCalled();
  });

  // Regression for #61. The click schedules a 400ms timer to drop the
  // "speaking" highlight. Unmount used to leave it running, and a timer that
  // fires after the runner has torn jsdom down throws
  // `ReferenceError: window is not defined` from inside React — which failed
  // a deploy of main and left the published site stale.
  // fireEvent rather than userEvent on purpose: userEvent's own waiting is
  // built on timers, so pairing it with fake ones deadlocks the test.
  it("cancels its pending timer when unmounted", () => {
    vi.spyOn(speech, "isSpeechSupported").mockReturnValue(true);
    vi.spyOn(speech, "speakItalian").mockImplementation(() => {});
    vi.useFakeTimers();

    const { unmount } = render(<SpeakButton text="ciao" />);
    fireEvent.click(screen.getByRole("button", { name: 'Pronounce "ciao"' }));

    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  // The other half of that timer, and the reason it exists: the button lights
  // up on click and settles back 400ms later. Worth an explicit test because
  // until the cleanup above landed, this callback was only ever reached by
  // accident — it fired after its own test had finished, against whatever
  // environment happened to still be standing.
  it("lights up on click and settles back after 400ms", () => {
    vi.spyOn(speech, "isSpeechSupported").mockReturnValue(true);
    vi.spyOn(speech, "speakItalian").mockImplementation(() => {});
    vi.useFakeTimers();

    render(<SpeakButton text="ciao" />);
    const button = screen.getByRole("button", { name: 'Pronounce "ciao"' });

    expect(button.style.opacity).toBe("0.75");
    expect(button.style.transform).toBe("scale(1)");

    fireEvent.click(button);
    expect(button.style.opacity).toBe("1");
    expect(button.style.transform).toBe("scale(1.15)");

    act(() => vi.advanceTimersByTime(400));
    expect(button.style.opacity).toBe("0.75");
    expect(button.style.transform).toBe("scale(1)");
  });
});
