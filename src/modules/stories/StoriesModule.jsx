import React, { useState, useEffect, useMemo, useRef } from "react";
import { ArrowLeft, ChevronRight, Check, Clock, X } from "lucide-react";
import { TOKENS, CITY_RULES, CITY_ACCENTS, citySurface } from "../../shared/theme.js";
import { STORY_LEVELS } from "../../data/stories.js";
import { loadProgress, saveProgress, markWord, storyKey, isStoryDone } from "../../shared/storage.js";
import { shuffle } from "../../shared/shuffle.js";
import LiveStatus from "../../shared/LiveStatus.jsx";
import { tokenize, splitToken, lookupGloss } from "./gloss.js";
import TopBar from "../../shared/TopBar.jsx";
import { TAB_BAR_CLEARANCE } from "../../shared/TabBar.jsx";
import SessionSummary from "../../shared/SessionSummary.jsx";
import SpeakButton from "../../shared/SpeakButton.jsx";
import AnswerMark from "../../shared/AnswerMark.jsx";
import AnswerStatus from "../../shared/AnswerStatus.jsx";
import LevelNote from "../../shared/LevelNote.jsx";
import useLevel from "../../shared/useLevel.js";
import TicketCard from "../../shared/TicketCard.jsx";
import TranslationToggle from "../../shared/TranslationToggle.jsx";

const SANS = "'Inter', sans-serif";

// The pistachio block every city screen moves forward on — the same shape as
// riserva/DrillRound.jsx's PrimaryButton. Its outline is the fixed city ink;
// in dark mode the bright fill is what carries 3:1 against the page.
const PRIMARY = {
  border: `${CITY_RULES.border}px solid ${TOKENS.cityInk}`,
  borderRadius: CITY_RULES.radius,
  boxShadow: `${CITY_RULES.shadowSmall} ${TOKENS.cityShadow}`,
  background: CITY_ACCENTS.pistachio.fill,
  color: CITY_ACCENTS.pistachio.ink,
  fontFamily: SANS,
  fontWeight: 700,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 6,
};

function StoriesHome({ onPick, onExit, exitLabel, progress }) {
  // One level, chosen in Casa. This screen used to open on STORY_LEVELS[0]
  // and reset to A1 on every visit, because App.jsx remounts the screen on
  // every move — so a learner on B1 re-picked B1 each time they came in.
  const { level } = useLevel(STORY_LEVELS);

  return (
    <div className="citta" style={{ maxWidth: 640, margin: "0 auto", padding: "68px 20px 60px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <button
          onClick={onExit}
          style={{ border: "none", background: "transparent", cursor: "pointer", color: TOKENS.inkSoft, display: "flex", alignItems: "center", gap: 6, fontFamily: "'Inter', sans-serif", fontSize: 13, padding: 0 }}
        >
          <ArrowLeft size={16} /> {exitLabel}
        </button>
      </div>

      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <p style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, letterSpacing: 3, color: TOKENS.adriaticDeep, marginBottom: 6, textTransform: "uppercase" }}>
          Quattro pagine
        </p>
        <h1 style={{ fontFamily: "'Fraunces', serif", fontSize: 36, fontWeight: 600, color: TOKENS.ink, margin: 0, lineHeight: 1.1 }}>
          Stories
        </h1>
      </div>

      <LevelNote level={level} />

      <p style={{ textAlign: "center", color: TOKENS.inkSoft, fontFamily: "'Inter', sans-serif", fontSize: 15, marginBottom: 28 }}>
        {level.tagline}
      </p>

      <div style={{ display: "grid", gap: 14 }}>
        {level.stories.map((story) => {
          const done = isStoryDone(progress, level, story);
          return (
            <TicketCard
              key={story.id}
              level={level}
              title={story.title}
              subtitle={
                <>
                  {done && <Check size={13} color={TOKENS.malachiteDeep} />}
                  {done ? "Completed" : story.tagline}
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 3, color: TOKENS.inkSoft, whiteSpace: "nowrap" }}>
                    <Clock size={11} /> {story.minutes} min
                  </span>
                </>
              }
            >
              <button
                onClick={() => onPick(level, story)}
                style={{ ...PRIMARY, padding: "7px 12px", fontSize: 13, whiteSpace: "nowrap" }}
              >
                {done ? "Read again" : "Read"} <ChevronRight size={15} />
              </button>
            </TicketCard>
          );
        })}
      </div>

      <p style={{ textAlign: "center", color: TOKENS.inkSoft, fontFamily: "'Inter', sans-serif", fontSize: 13, marginTop: 24, lineHeight: 1.5 }}>
        Underlined words are glossed — tap one to see what it means.
      </p>
    </div>
  );
}

// A story paragraph, with every glossed word turned into its own button.
// Non-glossed pieces are plain text, so the paragraph still reads (and
// wraps, and gets selected) as ordinary prose.
function Paragraph({ paragraph, level, onWordTap }) {
  const pieces = useMemo(() => tokenize(paragraph.it), [paragraph.it]);

  return (
    <div style={{ marginBottom: 26 }}>
      <p lang="it" style={{ fontFamily: "'Fraunces', serif", fontSize: 18, lineHeight: 1.75, color: TOKENS.ink, margin: 0 }}>
        {pieces.map((piece, i) => {
          const entry = lookupGloss(paragraph.gloss, piece);
          if (!entry) return <React.Fragment key={i}>{piece}</React.Fragment>;
          // Only the word itself is underlined and tappable — the comma or
          // quote mark around it stays plain text.
          const { before, core, after } = splitToken(piece);
          return (
            <React.Fragment key={i}>
              {before}
              <button
                onClick={() => onWordTap(entry)}
                style={{
                  border: "none",
                  background: "transparent",
                  padding: 0,
                  margin: 0,
                  font: "inherit",
                  color: level.accentDeep,
                  // The underline is the entire tap affordance: a glossed
                  // word's own colour sits only ~1.6:1 from the body ink
                  // around it, so nothing else says "tappable". That makes
                  // it a control boundary (SC 1.4.11), which needs 3:1
                  // against the paper the paragraph is printed on. Drawn in
                  // the fill accent it didn't have it — measured against
                  // THEME_STYLE, dark mode gave A1 3.15, A2 3.08, B1 3.08,
                  // C1 3.34 and B2 2.24, an outright failure. accentDeep is
                  // already the word's own text colour and measures
                  // 7.99–10.68 across all five levels in both themes.
                  // theme.test.js holds that pairing at 3:1 from now on.
                  borderBottom: `1.5px dotted ${level.accentDeep}`,
                  cursor: "pointer",
                }}
              >
                {core}
              </button>
              {after}
            </React.Fragment>
          );
        })}
      </p>
      {/* flex-start keeps the speaker icon on the toggle's line rather than
          drifting to the middle once the translation is revealed. */}
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginTop: 2 }}>
        <TranslationToggle en={paragraph.en} align="left" />
        <span style={{ display: "flex", paddingTop: 5 }}>
          <SpeakButton text={paragraph.it} color={TOKENS.inkSoft} size={14} />
        </span>
      </div>
    </div>
  );
}

// Sits at the bottom of the viewport so tapping a word never reflows the
// text you're reading — just above the app's tab bar, which is fixed there
// too and would otherwise be covered by it. Tapping another word swaps its
// contents in place.
//
// This is the visual half only. The spoken half is GlossAnnouncer below —
// this bar is mounted and unmounted with the gloss, which is exactly what a
// live region must not do, so it can't be one itself.
function GlossBar({ entry, level, onClose }) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      role="group"
      aria-label="Word gloss"
      style={{
        position: "fixed",
        left: 0,
        right: 0,
        // Docked above the tab bar rather than at bottom: 0 — the bar owns
        // that strip now, and the gloss would sit under it.
        bottom: TAB_BAR_CLEARANCE,
        // The reader drops the design system (screen 14); the gloss does not
        // (screen 15), so this is where the city comes back: a neutral card
        // in the 3px flipping edge, rounded at the top where it rises off the
        // page. No blurred shadow — rule 2 — and none offset either, since a
        // down-right shadow on a bar docked to the bottom would fall off the
        // screen.
        //
        // The edge used to be the level's fill accent. It bounds a region,
        // not a control, so 1.4.11 never asked it for 3:1 — but it is also
        // the only line between the gloss and the paragraph it overlaps, and
        // in the fill accent it sat under 3:1 against the dark card at every
        // level (1.82 for B2 up to 2.71 for C1). The city edge clears 3:1 on
        // every surface in both themes.
        background: TOKENS.card,
        borderTop: `${CITY_RULES.border}px solid ${TOKENS.cityEdge}`,
        borderLeft: `${CITY_RULES.border}px solid ${TOKENS.cityEdge}`,
        borderRight: `${CITY_RULES.border}px solid ${TOKENS.cityEdge}`,
        borderRadius: `${CITY_RULES.radius}px ${CITY_RULES.radius}px 0 0`,
        zIndex: 15,
      }}
    >
      <div style={{ maxWidth: 560, margin: "0 auto", padding: "14px 20px", display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ display: "flex", alignItems: "center", gap: 6, margin: 0 }}>
            <span lang="it" style={{ fontFamily: "'Fraunces', serif", fontSize: 19, fontWeight: 600, color: level.accentDeep }}>
              {entry.word}
            </span>
            <SpeakButton text={entry.word} color={level.accentDeep} size={15} />
          </p>
          <p style={{ fontFamily: "'Inter', sans-serif", fontSize: 14, color: TOKENS.inkSoft, margin: "2px 0 0" }}>
            {entry.meaning}
          </p>
        </div>
        <button
          onClick={onClose}
          aria-label="Close gloss"
          style={{
            // A real outline now, in the flipping edge: the icon alone was
            // the only sign this was a button.
            border: `${CITY_RULES.border}px solid ${TOKENS.cityEdge}`,
            borderRadius: CITY_RULES.radius,
            background: "transparent",
            cursor: "pointer",
            color: TOKENS.ink,
            display: "flex",
            padding: 7,
            flexShrink: 0,
          }}
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}

// Tapping a glossed word deliberately leaves focus in the paragraph — the
// bar opens at the bottom of the screen and nothing moves. That silence is
// fine for a sighted reader, who sees the bar appear, and useless for a
// screen reader unless the gloss is spoken (WCAG 2.1 SC 4.1.3). LiveStatus
// holds the region open for the reader's whole lifetime so this has a change
// of contents to announce; see the contract there.
//
// Only the headword is marked as Italian. The meaning is English prose, but
// about one gloss in five ends in a parenthetical — and those are a mix of
// Italian infinitives ("arrives (arrivare)") and English clarifications
// ("window (of a vehicle)"), so nothing here can tell them apart. Marking
// the lemma properly means splitting it into its own field in
// src/data/stories.js, which is a data change, not a markup one.
//
// Re-tapping the same word, or another word with the same meaning, produces
// identical contents: React mutates nothing and the region stays quiet.
// Nothing moves on screen either, so both halves are consistent.
function GlossAnnouncer({ entry }) {
  return (
    <LiveStatus>
      {entry ? (
        <>
          <span lang="it">{entry.word}</span>
          {`: ${entry.meaning}`}
        </>
      ) : (
        ""
      )}
    </LiveStatus>
  );
}

function Reader({ level, story, onBack, onStartQuestions }) {
  const [glossEntry, setGlossEntry] = useState(null);

  return (
    <div className="citta">
      <TopBar level={level} label={story.title} onBack={onBack} />
      {/* The bottom padding leaves room for the gloss bar, so the last
          paragraph and the questions button stay reachable while it's up. */}
      <div style={{ maxWidth: 560, margin: "0 auto", padding: "24px 20px 160px" }}>
        <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: 30, fontWeight: 600, color: TOKENS.ink, margin: "0 0 6px", lineHeight: 1.15 }}>
          {story.title}
        </h2>
        <p style={{ fontFamily: "'Inter', sans-serif", fontSize: 14, color: TOKENS.inkSoft, margin: "0 0 28px" }}>
          {story.blurb}
        </p>

        {story.paragraphs.map((paragraph, i) => (
          <Paragraph key={i} paragraph={paragraph} level={level} onWordTap={setGlossEntry} />
        ))}

        <button
          onClick={onStartQuestions}
          style={{ ...PRIMARY, marginTop: 10, width: "100%", padding: "13px 0", fontSize: 15 }}
        >
          Comprehension questions <ChevronRight size={16} />
        </button>
      </div>

      <GlossAnnouncer entry={glossEntry} />
      {glossEntry && <GlossBar entry={glossEntry} level={level} onClose={() => setGlossEntry(null)} />}
    </div>
  );
}

function Questions({ level, story, onBack, onMarkDone }) {
  // Shuffled once per session so the answer isn't always in the same slot,
  // matching the vocab quiz.
  const questions = useMemo(
    () => story.questions.map((q) => ({ ...q, options: shuffle(q.options) })),
    [story]
  );
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [missed, setMissed] = useState([]);
  const [done, setDone] = useState(false);
  const headingRef = useRef(null);

  const q = questions[index];

  // Advancing unmounts the "Next question" button that was just pressed, and
  // arriving here unmounts the reader's "Comprehension questions" button the
  // same way. Left alone that drops focus to <body>: a keyboard learner
  // re-tabs from the top of the document for every question, and a screen
  // reader says nothing about the question now on screen. So focus goes to
  // the question itself — the nearest thing that survives the swap, and the
  // one node that states what changed. Same move as the fascia toggle in
  // RiservaModule; the typed screens (La Piazza, Mappe, La Riserva) keep
  // their input mounted across the same transition and refocus that instead.
  //
  // `done` doesn't run this: finishing leaves `index` where it was and
  // returns the summary, which takes focus to its own title (SessionSummary).
  useEffect(() => {
    headingRef.current.focus();
  }, [index]);

  const choose = (opt) => {
    if (selected) return;
    setSelected(opt);
    if (opt === q.answer) {
      setCorrectCount((c) => c + 1);
    } else {
      setMissed((m) => [...m, q]);
    }
  };

  const next = () => {
    if (index + 1 >= questions.length) {
      onMarkDone(storyKey(level, story), "done");
      setDone(true);
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
    }
  };

  if (done) {
    return (
      <SessionSummary
        level={level}
        title="Story complete"
        primary={correctCount}
        primaryLabel={`correct out of ${questions.length}`}
        secondary={missed.length}
        secondaryLabel="to review"
        missed={missed.map((m) => ({ id: m.id, primary: m.answer, secondary: m.explain }))}
        missedLang="it"
        missedHeading="QUESTIONS TO REVIEW"
        backLabel="Back to stories"
        onBack={onBack}
      />
    );
  }

  return (
    <div className="citta">
      <TopBar level={level} label={story.title} onBack={onBack} />
      <div style={{ maxWidth: 480, margin: "0 auto", padding: "28px 20px 60px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: TOKENS.inkSoft, marginBottom: 14 }}>
          <span>{index + 1} / {questions.length}</span>
          <span>{correctCount} correct</span>
        </div>

        {/* Every comprehension prompt in src/data/stories.js is Italian at
            every level, A1 included — "Come beve il caffè Marta?" is an A1
            question — so the heading, the options and the answer all carry
            lang="it" (SC 3.1.2). */}
        <h2
          ref={headingRef}
          tabIndex={-1}
          lang="it"
          style={{ fontFamily: "'Fraunces', serif", fontSize: 22, fontWeight: 600, color: TOKENS.ink, margin: "0 0 22px", lineHeight: 1.3 }}
        >
          {q.prompt}
        </h2>

        <div style={{ display: "grid", gap: 12 }}>
          {q.options.map((opt) => {
            const isSelected = selected === opt;
            const isAnswer = opt === q.answer;
            // Settled the way Gli Articoli settles an option
            // (articoli/cards.jsx): a pistachio tile for the answer, a tomato
            // one for a wrong pick, each in its own ink, and a neutral card in
            // the control line for everything else. AnswerMark below is what
            // keeps that from being colour alone.
            const paint = !selected ? null : isAnswer ? CITY_ACCENTS.pistachio : isSelected ? CITY_ACCENTS.tomato : null;
            return (
              <button
                key={opt}
                onClick={() => choose(opt)}
                style={{
                  ...citySurface(),
                  background: paint ? paint.fill : TOKENS.card,
                  color: paint ? paint.ink : TOKENS.ink,
                  border: `${CITY_RULES.border}px solid ${paint ? TOKENS.cityInk : TOKENS.controlLine}`,
                  textAlign: "left",
                  padding: "12px 16px",
                  fontFamily: SANS,
                  fontWeight: 600,
                  fontSize: 15,
                  cursor: selected ? "default" : "pointer",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <span lang="it">{opt}</span>
                {selected && isAnswer && <AnswerMark state="correct" />}
                {selected && isSelected && !isAnswer && <AnswerMark state="incorrect" />}
              </button>
            );
          })}
        </div>

        <AnswerStatus correct={selected === null ? null : selected === q.answer} answer={q.answer} answerLang="it" />

        {selected && (
          <>
            <p style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, color: TOKENS.inkSoft, lineHeight: 1.55, margin: "16px 0 0" }}>
              {q.explain}
            </p>
            <button
              onClick={next}
              style={{ ...PRIMARY, marginTop: 18, width: "100%", padding: "12px 0", fontSize: 15 }}
            >
              {index + 1 >= questions.length ? "See results" : "Next question"} <ChevronRight size={16} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// onExit goes back to whatever opened this module, and `exitLabel` is how the
// back link says so. Il Cinema became a hub, so the readers are opened by that
// screen rather than by the district — and the link said "All modules", which
// was true when the district opened it and is not true of a hub. The default is
// kept for a caller that opens this from the module list, the same bargain
// ConversationsModule struck when Il Mercato became one.
export default function StoriesModule({ onExit, exitLabel = "All modules" }) {
  const [session, setSession] = useState(null);
  const [progress, setProgress] = useState(loadProgress);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const onPick = (level, story) => setSession({ level, story, phase: "read" });
  const onBack = () => setSession(null);
  const onMarkDone = (key, status) => setProgress((p) => markWord(p, key, status));

  if (!session) return <StoriesHome onPick={onPick} onExit={onExit} exitLabel={exitLabel} progress={progress} />;

  if (session.phase === "read") {
    return (
      <Reader
        level={session.level}
        story={session.story}
        onBack={onBack}
        onStartQuestions={() => setSession((s) => ({ ...s, phase: "questions" }))}
      />
    );
  }

  return (
    <Questions
      level={session.level}
      story={session.story}
      onBack={onBack}
      onMarkDone={onMarkDone}
    />
  );
}
