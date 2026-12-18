import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Check, X } from "lucide-react";
import { TOKENS, CITY_RULES, CITY_ACCENTS, citySurface } from "../../shared/theme.js";
import { SEASONS } from "../../data/serial.js";
import { reportFor } from "../../data/serial-reports/reports.js";
import { loadProgress, saveProgress, markWord, episodeKey, isEpisodeRead } from "../../shared/storage.js";
import { lemmaKey } from "../../shared/lemma.js";
import { tokenize, splitToken, normalize } from "../stories/gloss.js";
import LiveStatus from "../../shared/LiveStatus.jsx";
import SpeakButton from "../../shared/SpeakButton.jsx";
import { isSpeechSupported } from "../../shared/speech.js";
import { ItalianSubtitle } from "../../shared/PlaceName.jsx";
import { TAB_BAR_CLEARANCE } from "../../shared/TabBar.jsx";

// La Serie — Il Cinema's generated serial, and design screens 13–15.
//
// The content has shipped since src/data/serial.js was written and nothing
// rendered it: 503 content words measured at 98.4% lexicon-only coverage
// against the real 600, with its report committed beside it and a seven-arm
// release gate holding the prose to that measurement byte for byte. This is the
// screen that reads it.
//
// ── Two screens, and what each is for ────────────────────────────────────
// The episode hub (screen 13) lists the seasons and their episodes, and states
// each episode's measured figures. The reader (screen 14) shows one page at a
// time, with the deliberate new words marked and glossed (screen 15).
//
// ── Where the figures come from, and the one the design draws that is not here ─
// Every number on the hub is read off the committed report through
// data/serial-reports/reports.js. The design's screen 13 also draws
// "7 min · 340 parole", and the word count is here while the reading time is
// not: src/data/serial.js refuses it outright — "'7 min' is not measurable and
// is refused the same way the scene brief's 'circa 12 minuti' was". Nothing in
// this repo has measured how fast this learner reads constrained Italian, and
// inventing a minute figure to make a card feel complete is the same mistake as
// a padlock with a made-up threshold on it.
//
// ── What this screen deliberately does NOT do ────────────────────────────
// It banks nothing into the Leitner queue. Design screen 17 draws a harvest —
// "hai raccolto 13 parole" and a promise that they come back in a day, then
// three, then a week — and that promise needs an answer to PLAN.md roadmap item
// 5's open argument first: whether a word a *serial* declares is a lexical item
// the box should schedule, when meeting it in a sentence is recognition rather
// than production. The MODULE_STATS entry says `scheduled: false` and says why
// there. So the reader shows the three words with both glosses and makes no
// claim about when they return.

const MONO = "'IBM Plex Mono', monospace";
const SERIF = "'Fraunces', serif";
const SANS = "'Inter', sans-serif";

// The pistachio block every city screen moves forward on — the same shape as
// StoriesModule's PRIMARY and riserva/DrillRound.jsx's PrimaryButton. Its
// outline is the fixed city ink; in dark mode the bright fill is what carries
// 3:1 against the page.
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

// The quieter twin: a neutral card in the control line, for a control that is
// not the one the screen wants you to press. `controlLine` rather than `line`,
// because this one is clickable (SC 1.4.11).
const SECONDARY = {
  border: `${CITY_RULES.border}px solid ${TOKENS.controlLine}`,
  borderRadius: CITY_RULES.radius,
  background: TOKENS.card,
  color: TOKENS.ink,
  fontFamily: SANS,
  fontWeight: 600,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 4,
};

function Eyebrow({ children, style, lang, ...rest }) {
  return (
    <span
      lang={lang}
      {...rest}
      style={{
        fontFamily: MONO,
        fontSize: 10,
        fontWeight: 600,
        letterSpacing: 1.6,
        textTransform: "uppercase",
        ...style,
      }}
    >
      {children}
    </span>
  );
}

function BackLink({ label, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        border: "none",
        background: "transparent",
        cursor: "pointer",
        color: TOKENS.inkSoft,
        display: "flex",
        alignItems: "center",
        gap: 6,
        fontFamily: SANS,
        fontSize: 14,
        padding: "6px 2px",
      }}
    >
      <ArrowLeft size={16} aria-hidden="true" />
      {label}
    </button>
  );
}

// The declared new words of one episode, indexed the way the rest of the app
// decides two Italian strings are the same word.
//
// `la sala` is stored with its article, because on a noun whose ending does not
// give the gender away the article *is* the gender (shared/lemma.js). The prose
// says `sala`. lemmaKey is what reconciles them, and it is the same function
// the release gate's arm 3 normalises declarations with — so a word the gate
// accepted as declared is a word this screen can find. A bespoke normaliser
// here would be a second opinion on "the same word", which lemma.js exists to
// prevent.
function newWordIndex(episode) {
  return new Map(episode.newWords.map((word) => [lemmaKey(word.it), word]));
}

// ── One paragraph, with the deliberate new words marked ─────────────────
//
// Only the declared ones. That is the design's own rule on screen 14 — "only
// the deliberate new words are marked" — and it is also the only honest one
// available: the episode is 98.4% built from the base 600, so marking anything
// else would mean claiming to know which of the remaining words *this* learner
// has, which is a claim about her boxes rather than about the text.
//
// ── Why the underline is TOKENS.controlLine and not the district's pink ──
// Design screen 14 draws the mark in #FF7BC8, Il Cinema's hue. That hue is a
// *fill* — CITY_ACCENTS pairs it with `bubbleInk` for text on top of it, and
// neither half is a text or boundary colour on paper: bubbleInk is near-black
// and would be the 1.27:1 bug this repo has already shipped once, on the dark
// page. The district accents have no `deep` variant to reach for the way the
// story reader reaches for `level.accentDeep`, and inventing one would mean a
// new `--color-*` pair in the base `:root` and all three override blocks for a
// single underline.
//
// `controlLine` is the token that already answers this: it is defined as the
// hairline for "anything you can click", dark enough to clear 3:1 against every
// surface in both palettes, and theme.test.js has held it there since it was
// added. The underline is the whole affordance, exactly as it is in the story
// reader, so it is the thing that had to clear 3:1 — and the word itself stays
// in the body ink rather than being recoloured, which keeps the prose reading
// as prose.
function Paragraph({ text, words, onWordTap }) {
  const pieces = useMemo(() => tokenize(text), [text]);

  return (
    <p
      lang="it"
      style={{ fontFamily: SERIF, fontSize: 18, lineHeight: 1.8, color: TOKENS.ink, margin: "0 0 20px" }}
    >
      {pieces.map((piece, i) => {
        const word = words.get(normalize(piece));
        if (!word) return <React.Fragment key={i}>{piece}</React.Fragment>;

        const { before, core, after } = splitToken(piece);
        return (
          <React.Fragment key={i}>
            {before}
            <button
              onClick={() => onWordTap(word)}
              style={{
                border: "none",
                background: "transparent",
                padding: 0,
                margin: 0,
                font: "inherit",
                color: TOKENS.ink,
                borderBottom: `2px dotted ${TOKENS.controlLine}`,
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
  );
}

// The gloss, docked at the bottom of the viewport so tapping a word never
// reflows the page you are reading — just above the app's tab bar, which is
// fixed there too. Tapping another word swaps its contents in place.
//
// This is the visible half only. The spoken half is NewWordAnnouncer below:
// this bar is mounted and unmounted with the word, which is exactly what a live
// region must not do, so it cannot be one itself (shared/LiveStatus.jsx states
// the contract).
//
// Labelled "New word" rather than "Word gloss", which is the story reader's
// bar: these are not the same thing. A story gloss is a convenience over
// ordinary text; this is one of the three words the episode *declared*, and the
// release gate would have failed if it had not been declared.
function NewWordBar({ word, onClose }) {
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
      aria-label="New word"
      style={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: TAB_BAR_CLEARANCE,
        // The reader drops the design system (screen 14); the gloss does not
        // (screen 15), so this is where the city comes back — the same
        // treatment the story reader's bar takes, and for the same reasons
        // argued there: a neutral card in the 3px flipping edge, rounded where
        // it rises off the page, and no shadow, since a down-right one on a bar
        // docked to the bottom would fall off the screen.
        background: TOKENS.card,
        borderTop: `${CITY_RULES.border}px solid ${TOKENS.cityEdge}`,
        borderLeft: `${CITY_RULES.border}px solid ${TOKENS.cityEdge}`,
        borderRight: `${CITY_RULES.border}px solid ${TOKENS.cityEdge}`,
        borderRadius: `${CITY_RULES.radius}px ${CITY_RULES.radius}px 0 0`,
        zIndex: 15,
      }}
    >
      <div style={{ maxWidth: 560, margin: "0 auto", padding: "14px 20px", display: "flex", alignItems: "flex-start", gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ display: "flex", alignItems: "center", gap: 6, margin: 0 }}>
            <span lang="it" style={{ fontFamily: SERIF, fontSize: 21, fontWeight: 600, color: TOKENS.ink }}>
              {word.it}
            </span>
            <SpeakButton text={word.it} color={TOKENS.ink} size={16} />
          </p>
          <Glosses word={word} color={TOKENS.ink} labelColor={TOKENS.inkSoft} />
        </div>
        <button
          onClick={onClose}
          aria-label="Close new word"
          style={{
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
          <X size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

// Both glosses, each named by its language in words.
//
// ── Why the two are labelled rather than run together ───────────────────
// Because `en` is itself a list. src/data/serial.js writes "hall · screening
// room" and "the dark · darkness", separating senses with the same " · " the
// rest of the app uses — so a line reading `hall · screening room · sala`
// offers three English senses, the last of which is Polish. The first draft of
// this screen did exactly that, and it is the kind of error that reads as
// correct until the learner trusts it.
//
// ── Why the labels are words and not flags ──────────────────────────────
// La Riserva's word detail labels the two rows with 🇬🇧 and 🇵🇱, aria-hidden,
// which works there because the rows are read one after another on a screen
// about a single word. Here they open mid-sentence, and a learner who hears
// "hall · screening room" then "sala" with nothing saying which language is
// which has been told the Italian word means the Polish word. "EN" and "PL"
// would not do either: a screen reader spells them.
//
// The colour is an argument for the reason shared/PlaceName.jsx gives: this
// block is drawn on the neutral card in the gloss bar and on a flat bubble fill
// in the end-of-episode list, and exactly one text colour is allowed on the
// second of those.
function Glosses({ word, color, labelColor }) {
  return (
    <span style={{ display: "grid", gap: 2, marginTop: 4 }}>
      <span style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
        <Eyebrow style={{ color: labelColor, flexShrink: 0 }}>English</Eyebrow>
        <span style={{ fontFamily: SANS, fontSize: 14, color }}>{word.en}</span>
      </span>
      <span style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
        <Eyebrow style={{ color: labelColor, flexShrink: 0 }}>Polish</Eyebrow>
        <span lang="pl" style={{ fontFamily: SANS, fontSize: 14, color }}>
          {word.pl}
        </span>
      </span>
    </span>
  );
}

// Tapping a marked word deliberately leaves focus in the paragraph — the bar
// opens at the bottom of the screen and nothing moves. That silence is fine for
// a sighted reader, who sees the bar appear, and useless for a screen reader
// unless the gloss is spoken (SC 4.1.3). LiveStatus holds the region open for
// the reader's whole lifetime so this has a change of contents to announce.
//
// The Italian headword and the Polish gloss are marked; the English one takes
// the document's own language. Unlike the story reader's glosses, nothing here
// is a mixed parenthetical — src/data/serial.js gives `en` and `pl` as separate
// fields, so each span's language is known rather than guessed.
function NewWordAnnouncer({ word }) {
  return (
    <LiveStatus>
      {word ? (
        <>
          <span lang="it">{word.it}</span>
          {`: ${word.en}; Polish `}
          <span lang="pl">{word.pl}</span>
        </>
      ) : (
        ""
      )}
    </LiveStatus>
  );
}

// The measured block on an episode card — design screen 13's readability card,
// with its figures read off the committed report rather than drawn.
//
// The meter is `aria-hidden`: it is a second rendering of the percentage
// printed beside it, so a screen reader that read both would hear the figure
// twice, and WCAG 1.4.3 exempts decoration whose meaning is given as text.
function Measured({ episode }) {
  const report = reportFor(episode);

  return (
    <div style={{ ...citySurface(), boxShadow: "none", border: `${CITY_RULES.border}px solid ${TOKENS.line}`, padding: "12px 14px", marginTop: 12 }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
        <Eyebrow style={{ color: TOKENS.inkSoft }}>Built from the base 600</Eyebrow>
        <span style={{ fontFamily: SERIF, fontSize: 24, fontWeight: 600, color: TOKENS.ink }}>
          {report.lexiconOnlyCoverage}%
        </span>
      </div>

      <div
        aria-hidden="true"
        style={{ height: 6, borderRadius: 999, background: TOKENS.paperDeep, overflow: "hidden", margin: "8px 0 10px" }}
      >
        <div style={{ height: "100%", width: `${report.lexiconOnlyCoverage}%`, background: CITY_ACCENTS.pistachio.fill }} />
      </div>

      <p style={{ fontFamily: SANS, fontSize: 13, lineHeight: 1.55, color: TOKENS.inkSoft, margin: 0 }}>
        {report.contentWords} content words, and {episode.newWords.length} new ones it tells you about. Measured before
        release, not estimated — the prose is held to this figure byte for byte.
      </p>
    </div>
  );
}

// One episode on the hub. A neutral card rather than an accent fill: the figures
// above are the card's content, and a flat pink ground under a percentage and a
// meter would leave the meter with nothing but the card's own ink to draw in.
function EpisodeCard({ episode, number, read, onRead }) {
  return (
    <div style={{ ...citySurface(), padding: "14px 16px 16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <Eyebrow style={{ color: TOKENS.inkSoft }}>Episode {number}</Eyebrow>
        {/* Never colour alone: the tick is decoration beside the word that
            carries the meaning. */}
        {read && (
          <Eyebrow
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              color: TOKENS.malachiteDeep,
              border: `2px solid ${TOKENS.malachiteDeep}`,
              borderRadius: 999,
              padding: "2px 8px",
            }}
          >
            <Check size={12} aria-hidden="true" /> Read
          </Eyebrow>
        )}
      </div>

      <h3 lang="it" style={{ fontFamily: SERIF, fontSize: 23, fontWeight: 600, color: TOKENS.ink, margin: "6px 0 0", lineHeight: 1.2 }}>
        {episode.title}
      </h3>

      <Measured episode={episode} />

      <button onClick={() => onRead(episode)} style={{ ...PRIMARY, marginTop: 14, width: "100%", padding: "12px 0", fontSize: 15 }}>
        {read ? "Read it again" : "Read the episode"} <ChevronRight size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

function SerialHome({ progress, onRead, onExit, exitLabel }) {
  return (
    <div className="citta" style={{ maxWidth: 560, margin: "0 auto", padding: "24px 20px 60px" }}>
      <BackLink label={exitLabel} onClick={onExit} />

      <div style={{ textAlign: "center", margin: "14px 0 22px" }}>
        <Eyebrow style={{ color: TOKENS.inkSoft, letterSpacing: 3, display: "block", marginBottom: 6 }}>
          Written to fit the words you have
        </Eyebrow>
        <h1 style={{ fontFamily: SERIF, fontSize: 36, fontWeight: 600, color: TOKENS.ink, margin: 0, lineHeight: 1.05 }}>
          The serial
          <ItalianSubtitle color={TOKENS.ink} size={18} marginTop={4}>
            La Serie
          </ItalianSubtitle>
        </h1>
        <p style={{ fontFamily: SANS, fontSize: 14, color: TOKENS.inkSoft, margin: "10px 0 0", lineHeight: 1.55 }}>
          Underlined words are the ones the episode knows are new to you — tap one for both its
          meanings.
        </p>
      </div>

      {SEASONS.map((season) => (
        <section key={season.id} style={{ marginBottom: 10 }}>
          <Eyebrow lang="it" style={{ color: TOKENS.inkSoft, display: "block", marginBottom: 10 }}>
            {season.id}
          </Eyebrow>
          <div style={{ display: "grid", gap: 14 }}>
            {season.episodes.map((episode, i) => (
              <EpisodeCard
                key={episode.id}
                episode={episode}
                // Its place in its own season, which is what the number means.
                // Not derived from the id: `ep1` is a file name, and the day an
                // episode is renumbered the id must not move — a report is
                // found by it (src/data/serial-reports/).
                number={i + 1}
                read={isEpisodeRead(progress, episode)}
                onRead={onRead}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

// The three declared words, listed once the last page is read.
//
// Tapping a marked word is how a learner meets one in context, and a learner
// who never taps would otherwise finish the episode never having been told what
// `il buio` means. This is design screen 17's harvest with the one thing that
// screen promises taken out: it says what the words were, and makes no claim
// about when they come back, because nothing schedules them yet (see the note
// at the top of this file).
function NewWords({ episode }) {
  return (
    // A labelled group, named by the line it already draws rather than by an
    // aria-label repeating it — the same shape the gloss bar takes, and what
    // lets a screen reader skip the block or enter it as one thing instead of
    // meeting three loose words at the foot of a page of prose.
    <div
      role="group"
      aria-labelledby="serial-new-words"
      style={{ ...citySurface("bubble"), padding: "14px 16px 16px", marginBottom: 20 }}
    >
      <Eyebrow id="serial-new-words" style={{ display: "block", color: CITY_ACCENTS.bubble.ink }}>
        The {episode.newWords.length} words this episode told you about
      </Eyebrow>
      <div style={{ display: "grid", gap: 12, marginTop: 10 }}>
        {episode.newWords.map((word) => (
          <div key={word.it}>
            <p style={{ display: "flex", alignItems: "center", gap: 6, margin: 0 }}>
              <span lang="it" style={{ fontFamily: SERIF, fontSize: 19, fontWeight: 600, color: CITY_ACCENTS.bubble.ink }}>
                {word.it}
              </span>
              <SpeakButton text={word.it} color={CITY_ACCENTS.bubble.ink} size={15} />
            </p>
            {/* The same labelled pair the gloss bar draws, in the ink
                CITY_ACCENTS pairs with this fill — on every line and at full
                strength, which is the rule PlaceName.jsx states for a name and
                its subtitle and which holds for any text on an accent ground. */}
            <Glosses word={word} color={CITY_ACCENTS.bubble.ink} labelColor={CITY_ACCENTS.bubble.ink} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Reader({ episode, onBack, onFinish }) {
  const [page, setPage] = useState(0);
  const [openWord, setOpenWord] = useState(null);
  const pageHeading = useRef(null);
  const words = useMemo(() => newWordIndex(episode), [episode]);

  const last = page + 1 >= episode.pages.length;
  const pageText = episode.pages[page].join(" ");

  // Turning a page takes the open word with it. The bar is docked to the
  // viewport rather than to the word, so left alone it would survive the turn
  // and sit there glossing a word that is no longer anywhere on screen — and
  // the live region would have announced it against a page it does not belong
  // to. Closing is also what the learner means: the next page is a new place.
  const turnTo = (next) => {
    setOpenWord(null);
    setPage(next);
  };

  // Turning a page replaces every word on screen and moves nothing else: the
  // Next button stays mounted, so focus survives, and a screen reader is told
  // nothing at all. So focus goes to the page heading — the one node that
  // states what changed, sitting immediately before the prose in tab order.
  // Same move as the story reader's comprehension questions and the fascia
  // toggle in La Riserva; the typed screens refocus their input instead,
  // because there the input is what survives.
  //
  // It runs on mount too, which is wanted: arriving here unmounts the "Read the
  // episode" button that was pressed, and without this focus would fall to
  // <body>.
  useEffect(() => {
    pageHeading.current.focus();
  }, [page]);

  return (
    <div className="citta">
      <div style={{ maxWidth: 560, margin: "0 auto", padding: "20px 20px 0" }}>
        <BackLink label="The serial" onClick={onBack} />
      </div>

      {/* The design's own progress rule (screen 14). aria-hidden because the
          page heading below states the same thing in words. */}
      <div aria-hidden="true" style={{ maxWidth: 560, margin: "10px auto 0", padding: "0 20px" }}>
        <div style={{ height: 4, borderRadius: 999, background: TOKENS.paperDeep, overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: `${((page + 1) / episode.pages.length) * 100}%`,
              background: CITY_ACCENTS.bubble.fill,
            }}
          />
        </div>
      </div>

      {/* The bottom padding leaves room for the gloss bar, so the last
          paragraph and the page controls stay reachable while it is up. */}
      <div style={{ maxWidth: 560, margin: "0 auto", padding: "16px 20px 170px" }}>
        <h2 lang="it" style={{ fontFamily: SERIF, fontSize: 26, fontWeight: 600, color: TOKENS.ink, margin: "0 0 2px", lineHeight: 1.2 }}>
          {episode.title}
        </h2>
        <h3
          ref={pageHeading}
          tabIndex={-1}
          style={{
            fontFamily: MONO,
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: 1.6,
            textTransform: "uppercase",
            color: TOKENS.inkSoft,
            margin: "0 0 18px",
          }}
        >
          Page {page + 1} of {episode.pages.length}
        </h3>

        {episode.pages[page].map((paragraph, i) => (
          <Paragraph key={i} text={paragraph} words={words} onWordTap={setOpenWord} />
        ))}

        {/* One speaker for the whole page rather than one per paragraph. The
            design puts "leggi ad alta voce" at the foot of the reading view
            (screen 14) and that is the right density here: the story reader
            drills a paragraph at a time, where an episode is a scene you read
            through, and page 3 alone would otherwise carry six speaker buttons
            in a column of prose.

            Guarded on isSpeechSupported() the way VocabModule guards its Listen
            button, because this is the app's only SpeakButton with a visible
            twin. SpeakButton renders null where the Web Speech API is absent —
            that is its documented contract, "safe to render even where speech
            isn't supported" — and the twin is `aria-hidden`, so without the
            guard an engine with no speech synthesis draws the words "Read this
            page aloud" beside nothing: a visible label for a control that does
            not exist, and invisible to the assistive tech that might otherwise
            have explained the gap. The check is at the call site rather than
            inside SpeakButton, because every other call site is a bare speaker
            beside a word, where rendering null is exactly right and there is no
            visible text to take with it. */}
        {isSpeechSupported() && (
          <p style={{ display: "flex", alignItems: "center", gap: 6, margin: "0 0 22px" }}>
            <SpeakButton text={pageText} label="Read this page aloud" color={TOKENS.inkSoft} size={16} />
            {/* The visible half of the button's own label, so it is hidden from
                the accessibility tree rather than read out a second time after
                the button that is already named it. */}
            <Eyebrow aria-hidden="true" style={{ color: TOKENS.inkSoft, textTransform: "none", letterSpacing: 0.6, fontSize: 12 }}>
              Read this page aloud
            </Eyebrow>
          </p>
        )}

        {last && <NewWords episode={episode} />}

        {/* A two-column grid rather than a flex row, so the forward control
            stays put instead of sliding across when the first page has no
            Previous to draw. */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {page > 0 ? (
            <button onClick={() => turnTo(page - 1)} style={{ ...SECONDARY, padding: "12px 0", fontSize: 14 }}>
              <ChevronLeft size={16} aria-hidden="true" /> Previous
            </button>
          ) : (
            <span />
          )}

          {last ? (
            <button onClick={() => onFinish(episode)} style={{ ...PRIMARY, padding: "12px 0", fontSize: 14 }}>
              Finish episode <Check size={16} aria-hidden="true" />
            </button>
          ) : (
            <button onClick={() => turnTo(page + 1)} style={{ ...PRIMARY, padding: "12px 0", fontSize: 14 }}>
              Next page <ChevronRight size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <NewWordAnnouncer word={openWord} />
      {openWord && <NewWordBar word={openWord} onClose={() => setOpenWord(null)} />}
    </div>
  );
}

// onExit goes back to whatever opened this module, and `exitLabel` is how the
// back link says so. The default is for a caller that opens it from the module
// list; Il Cinema passes its own English name (modules/cinema/CinemaModule.jsx).
export default function SerialModule({ onExit, exitLabel = "All modules" }) {
  const [progress, setProgress] = useState(loadProgress);
  const [reading, setReading] = useState(null);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  if (!reading) {
    return <SerialHome progress={progress} onRead={setReading} onExit={onExit} exitLabel={exitLabel} />;
  }

  return (
    <Reader
      episode={reading}
      onBack={() => setReading(null)}
      onFinish={(episode) => {
        setProgress((p) => markWord(p, episodeKey(episode), "done"));
        setReading(null);
      }}
    />
  );
}
