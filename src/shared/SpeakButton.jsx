import React, { useState, useRef, useEffect } from "react";
import { Volume2 } from "lucide-react";
import { isSpeechSupported, speakItalian } from "./speech.js";

// Small speaker button that reads Italian text aloud. Drop it next to any
// Italian word or sentence. Safe to render even where speech isn't
// supported — it just renders nothing.
//
// `type="button"` is load-bearing rather than decoration: a <button> with no
// type inside a <form> defaults to submit, and La Piazza puts a speaker
// inside the form that holds the typed answer. Without it, pronouncing the
// answer would submit the answer.
// `label` overrides the accessible name. The default names the text, which is
// right for a word or a sentence — "Pronounce «Buona sera»" is a useful thing
// to hear. It is not right for a whole page of prose: La Serie's reader plays
// one page at a time (modules/serial/SerialModule.jsx), and the default would
// put four paragraphs of Italian into a button's accessible name, which a
// screen reader reads out in full before you can press it.
export default function SpeakButton({ text, size = 17, color = "currentColor", style, label }) {
  const [speaking, setSpeaking] = useState(false);

  // The 400ms timer has to be cancellable. Left running, it calls
  // `setSpeaking` on a component that may already be gone, and under the
  // test runner it can outlive jsdom itself: React reads `window` to pick an
  // update priority, so a timer that fires after teardown throws
  // `ReferenceError: window is not defined` and takes the whole run with it.
  // That is what broke the deploy in #61 — a flake, not a failure, which is
  // why the next cron run went green and the site stayed stale anyway.
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (!isSpeechSupported()) return null;

  const handleClick = (e) => {
    e.stopPropagation();
    speakItalian(text);
    setSpeaking(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSpeaking(false), 400);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label ?? `Pronounce "${text}"`}
      style={{
        border: "none",
        background: "transparent",
        cursor: "pointer",
        padding: 4,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        color,
        opacity: speaking ? 1 : 0.75,
        transform: speaking ? "scale(1.15)" : "scale(1)",
        transition: "transform 0.15s, opacity 0.15s",
        flexShrink: 0,
        ...style,
      }}
    >
      <Volume2 size={size} />
    </button>
  );
}
