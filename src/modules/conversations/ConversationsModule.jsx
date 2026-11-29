import React, { useState, useEffect, useRef } from "react";
import { ArrowLeft, ChevronRight, Check, User } from "lucide-react";
import { TOKENS, CITY_RULES, CITY_ACCENTS, citySurface } from "../../shared/theme.js";
import { CONVERSATION_LEVELS } from "../../data/conversations.js";
import { loadProgress, saveProgress, markWord, conversationKey, isConversationDone } from "../../shared/storage.js";
import TopBar from "../../shared/TopBar.jsx";
import SessionSummary from "../../shared/SessionSummary.jsx";
import SpeakButton from "../../shared/SpeakButton.jsx";
import LevelNote from "../../shared/LevelNote.jsx";
import useLevel from "../../shared/useLevel.js";
import TicketCard from "../../shared/TicketCard.jsx";
import TranslationToggle from "../../shared/TranslationToggle.jsx";

function ConversationsHome({ onPick, onExit, exitLabel, progress }) {
  // One level, chosen in Casa. This screen used to open on
  // CONVERSATION_LEVELS[0] and reset to A1 on every visit, because App.jsx
  // remounts the screen on every move — so a learner on B1 re-picked B1 each
  // time they came in.
  const { level } = useLevel(CONVERSATION_LEVELS);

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
        {/* The only Italian on this screen: every dialogue title and tagline
            in src/data/conversations.js is English ("At the café", "Order a
            coffee and pay"), and so is each level tagline, so nothing else
            here takes a lang (SC 3.1.2). */}
        <p lang="it" style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, letterSpacing: 3, color: TOKENS.adriaticDeep, marginBottom: 6, textTransform: "uppercase" }}>
          Due parole
        </p>
        <h1 style={{ fontFamily: "'Fraunces', serif", fontSize: 36, fontWeight: 600, color: TOKENS.ink, margin: 0, lineHeight: 1.1 }}>
          Conversations
        </h1>
      </div>

      <LevelNote level={level} />

      <p style={{ textAlign: "center", color: TOKENS.inkSoft, fontFamily: "'Inter', sans-serif", fontSize: 15, marginBottom: 28 }}>
        {level.tagline}
      </p>

      <div style={{ display: "grid", gap: 14 }}>
        {level.dialogues.map((dialogue) => {
          const done = isConversationDone(progress, level, dialogue);
          return (
            <TicketCard
              key={dialogue.id}
              level={level}
              title={dialogue.title}
              subtitle={
                <>
                  {done && <Check size={13} color={TOKENS.malachiteDeep} />}
                  {done ? "Completed" : dialogue.tagline}
                </>
              }
            >
              <button
                onClick={() => onPick(level, dialogue)}
                style={{
                  // The pistachio block every city screen moves forward on
                  // (riserva/DrillRound.jsx's PrimaryButton), at ticket size.
                  border: `${CITY_RULES.border}px solid ${TOKENS.cityInk}`,
                  borderRadius: CITY_RULES.radius,
                  boxShadow: `${CITY_RULES.shadowSmall} ${TOKENS.cityShadow}`,
                  background: CITY_ACCENTS.pistachio.fill,
                  color: CITY_ACCENTS.pistachio.ink,
                  padding: "7px 12px",
                  fontFamily: "'Inter', sans-serif",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  whiteSpace: "nowrap",
                }}
              >
                {done ? "Practice again" : "Start"} <ChevronRight size={15} />
              </button>
            </TicketCard>
          );
        })}
      </div>
    </div>
  );
}

function ThemBubble({ speakerName, line, level, lineRef }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
        <div
          style={{
            width: 22,
            height: 22,
            borderRadius: "50%",
            background: TOKENS.paperDeep,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: TOKENS.inkSoft,
            flexShrink: 0,
          }}
        >
          <User size={12} />
        </div>
        {/* No lang here. src/data/conversations.js names its speakers by a
            mix of Italian ("Barista", "Direttrice", "Sig. Bianchi") and
            English ("Waiter", "Passerby", "Interviewer") labels, so no single
            value is right for the field — and WCAG 3.1.2 exempts proper
            names from Language of Parts in any case. */}
        <p style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: TOKENS.inkSoft, letterSpacing: 0.5, margin: 0 }}>
          {speakerName.toUpperCase()}
        </p>
      </div>
      <div
        style={{
          // Design screen 16: the other speaker's line is a plain city card,
          // outline and hard shadow, with the corner nearest the speaker
          // tucked in. Not a control, so the edge is there for the rule, not
          // for 1.4.11 — it clears 3:1 all the same.
          ...citySurface(),
          borderRadius: `4px ${CITY_RULES.radius}px ${CITY_RULES.radius}px ${CITY_RULES.radius}px`,
          padding: "12px 16px",
          maxWidth: "85%",
          display: "flex",
          alignItems: "center",
          gap: 6,
        }}
      >
        {/* tabIndex={-1} makes the line focusable without adding a tab stop:
            it is where Dialogue sends focus after a pick (see below), not
            somewhere a learner tabs through the transcript. */}
        <p
          ref={lineRef}
          tabIndex={-1}
          lang="it"
          style={{ fontFamily: "'Fraunces', serif", fontSize: 16, color: TOKENS.ink, margin: 0 }}
        >
          {line.it}
        </p>
        <SpeakButton text={line.it} color={level.accentDeep} size={14} />
      </div>
      <TranslationToggle en={line.en} align="left" />
    </div>
  );
}

function YouBubble({ pick, level }) {
  return (
    <div style={{ marginBottom: 20, display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
      <p style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: TOKENS.inkSoft, letterSpacing: 0.5, margin: "0 0 6px" }}>
        YOU
      </p>
      <div
        style={{
          // Screen 16 again: the learner's own line is the flat variant — no
          // fill, no shadow, a dashed outline — so the transcript reads as
          // two voices without a second colour doing the work. The dash keeps
          // the level's deep accent, and the text sits straight on the page.
          background: "transparent",
          border: `${CITY_RULES.border}px dashed ${level.accentDeep}`,
          borderRadius: `${CITY_RULES.radius}px 4px ${CITY_RULES.radius}px ${CITY_RULES.radius}px`,
          padding: "12px 16px",
          maxWidth: "85%",
          display: "flex",
          alignItems: "center",
          gap: 6,
        }}
      >
        <p lang="it" style={{ fontFamily: "'Fraunces', serif", fontSize: 16, color: level.accentDeep, margin: 0 }}>{pick.it}</p>
        <SpeakButton text={pick.it} color={level.accentDeep} size={14} />
      </div>
      <TranslationToggle en={pick.en} align="right" />
      {/* The tone label is English ("formal"/"casual"), and the feedback is
          an English sentence with the odd Italian word quoted inside it
          ('Polite and natural — "vorrei" is the standard way to order
          politely.'). lang="it" on the whole string would hand the English
          to an Italian voice, which is worse than leaving it in the page
          language; marking the quoted word would mean splitting strings that
          live in src/data/conversations.js as prose. So neither is marked. */}
      <p style={{ fontFamily: "'Inter', sans-serif", fontStyle: "italic", fontSize: 12, color: TOKENS.inkSoft, margin: "6px 0 0", textAlign: "right", maxWidth: "85%" }}>
        <span
          style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontStyle: "normal",
            fontSize: 10,
            textTransform: "uppercase",
            letterSpacing: 0.5,
            color: pick.tone === "formal" ? TOKENS.adriaticDeep : TOKENS.limoncelloDeep,
            marginRight: 6,
          }}
        >
          {pick.tone}
        </span>
        {pick.feedback}
      </p>
    </div>
  );
}

function Dialogue({ level, dialogue, onBack, onMarkDone }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [picks, setPicks] = useState([]);
  const [done, setDone] = useState(false);
  const themRef = useRef(null);
  const openingRef = useRef(null);

  // Picking a reply unmounts the option button that was just pressed and
  // replaces it with the next step's options, so focus falls back to <body>.
  // On this screen that is the worst of the three: the transcript grows with
  // every turn, so a keyboard learner re-tabs from the Back button through
  // every past line, every speaker button and every translation toggle to
  // reach the options for turn two.
  //
  // The typed benches keep one control mounted and refocus their input
  // (review/ReviewModule.jsx, mappe/MappeModule.jsx,
  // riserva/DrillRound.jsx); there is no input here. Nor is there a prompt
  // heading to fall back on, as the quiz screens have — this is a chat, and
  // the thing that just changed is what the other person said back. So focus
  // goes to the new "them" line: it is the answer to the reply the learner
  // just chose, it is what a screen-reader user needs read out, and the new
  // options sit directly after it in DOM order, so Tab from there reaches
  // them in three stops instead of the whole transcript.
  //
  // Unguarded, because opening a dialogue unmounts the "Start" button the
  // same way a pick unmounts an option. Every step reached by advancing has
  // a `them` line (ConversationsModule.test.jsx pins that as a data
  // invariant), but a *first* step may open with the learner speaking — the
  // A2 "directions" and B2 "landlord" dialogues do — and those open on the
  // "You start the conversation:" line instead, which is the instruction the
  // learner needs and sits in the same place relative to the options. Those
  // are the only two states, so one of the two refs is always set.
  useEffect(() => {
    (themRef.current ?? openingRef.current).focus();
  }, [stepIndex]);

  const choose = (option) => {
    const nextPicks = [...picks, option];
    setPicks(nextPicks);
    if (stepIndex + 1 >= dialogue.steps.length) {
      onMarkDone(conversationKey(level, dialogue), "done");
      setDone(true);
    } else {
      setStepIndex((i) => i + 1);
    }
  };

  if (done) {
    const formalCount = picks.filter((p) => p.tone === "formal").length;
    const casualCount = picks.filter((p) => p.tone === "casual").length;
    return (
      <SessionSummary
        level={level}
        title="Conversation complete"
        primary={formalCount}
        primaryLabel="formal picks"
        secondary={casualCount}
        secondaryLabel="casual picks"
        missed={picks.map((p, i) => ({ id: `${i}-${p.it}`, primary: p.it, secondary: p.feedback }))}
        missedLang="it"
        missedHeading="YOUR RESPONSES"
        backLabel="Back to dialogues"
        onBack={onBack}
      />
    );
  }

  const currentStep = dialogue.steps[stepIndex];

  return (
    <div className="citta">
      <TopBar level={level} label={dialogue.title} onBack={onBack} />
      <div style={{ maxWidth: 520, margin: "0 auto", padding: "28px 20px 60px" }}>
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: TOKENS.inkSoft, marginBottom: 18 }}>
          {stepIndex + 1} / {dialogue.steps.length}
        </div>

        {dialogue.steps.slice(0, stepIndex + 1).map((step, i) => (
          <div key={i}>
            {step.them && (
              <ThemBubble
                speakerName={dialogue.speakerName}
                line={step.them}
                level={level}
                // Only the newest line is a focus target; the ones above it
                // are history the learner has already heard.
                lineRef={i === stepIndex ? themRef : null}
              />
            )}
            {picks[i] && <YouBubble pick={picks[i]} level={level} />}
          </div>
        ))}

        {!currentStep.them && !picks[stepIndex] && (
          // Rendered exactly when there is no `them` line to focus, so it is
          // the fallback target of the focus move above — hence tabIndex={-1}
          // here too, without becoming a tab stop.
          <p
            ref={openingRef}
            tabIndex={-1}
            style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, color: TOKENS.inkSoft, fontStyle: "italic", margin: "0 0 12px" }}
          >
            You start the conversation:
          </p>
        )}

        <div style={{ display: "grid", gap: 12 }}>
          {currentStep.options.map((opt, i) => (
            // The card is a plain container: the reply itself is a real
            // <button>, and the speaker and the translation toggle sit beside
            // it rather than inside it. Controls nested inside a control are
            // announced unpredictably, and the two inner ones each need to be
            // reachable without triggering the choice.
            <div
              // Keying on stepIndex too (not just i) forces a fresh instance
              // per step, so a revealed translation doesn't carry over onto
              // the next step's option in the same list position.
              key={`${stepIndex}-${i}`}
              style={{
                // Drawn as Gli Articoli draws an open option (articoli/cards.jsx):
                // a city card whose 3px outline is the control line, because
                // this outline is what bounds the reply button inside it.
                ...citySurface(),
                border: `${CITY_RULES.border}px solid ${TOKENS.controlLine}`,
                padding: "12px 16px",
                display: "flex",
                flexDirection: "column",
                gap: 3,
              }}
            >
              <button
                onClick={() => choose(opt)}
                style={{
                  textAlign: "left",
                  border: "none",
                  background: "transparent",
                  padding: 0,
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-start",
                  gap: 3,
                  width: "100%",
                }}
              >
                <span
                  style={{
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontSize: 10,
                    textTransform: "uppercase",
                    letterSpacing: 0.5,
                    color: opt.tone === "formal" ? TOKENS.adriaticDeep : TOKENS.limoncelloDeep,
                  }}
                >
                  {opt.tone}
                </span>
                <span lang="it" style={{ fontFamily: "'Fraunces', serif", fontSize: 16, color: TOKENS.ink }}>{opt.it}</span>
              </button>
              <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <SpeakButton text={opt.it} color={TOKENS.inkSoft} size={14} style={{ padding: 0 }} />
                <TranslationToggle en={opt.en} align="left" />
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// onExit goes back to whatever opened this module, and `exitLabel` is how the
// back link says so. Il Mercato became a hub and renders the dialogues inside
// itself, so "All modules" stopped being where back went — the same prop, with
// the same default, that VocabModule and MappeModule grew when L'Officina
// started rendering them.
export default function ConversationsModule({ onExit, exitLabel = "All modules" }) {
  const [session, setSession] = useState(null);
  const [progress, setProgress] = useState(loadProgress);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const onPick = (level, dialogue) => setSession({ level, dialogue });
  const onBack = () => setSession(null);
  const onMarkDone = (key, status) => setProgress((p) => markWord(p, key, status));

  if (!session) return <ConversationsHome onPick={onPick} onExit={onExit} exitLabel={exitLabel} progress={progress} />;
  return (
    <Dialogue
      level={session.level}
      dialogue={session.dialogue}
      onBack={onBack}
      onMarkDone={onMarkDone}
    />
  );
}
