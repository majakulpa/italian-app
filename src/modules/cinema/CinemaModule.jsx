import React, { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { TOKENS, CITY_ACCENTS, citySurface } from "../../shared/theme.js";
import { loadProgress } from "../../shared/storage.js";
import { districtById } from "../../shared/districts.js";
import StoriesModule from "../stories/StoriesModule.jsx";
import SerialModule from "../serial/SerialModule.jsx";
import { HALLS } from "./halls.js";
import { ItalianSubtitle, StationName } from "../../shared/PlaceName.jsx";

// Il Cinema — the reading district, and the front door on the district that
// used to route straight at the stories module (design/02-la-citta.html, the
// district row on screen 01 and the serial on screens 13–17).
//
// It is a hub rather than an exercise, exactly like L'Officina and Il Mercato:
// no content, no progress and no MODULE_STATS entry of its own, which is why
// "cinema" is a route in App.jsx rather than a MODULES entry. The two halls it
// draws, and what each of their badges counts, are in halls.js.
//
// ── Why the halls render in here rather than through App ────────────────
// A hall opens its module as a child of this component, so leaving the module
// comes back to the cinema you opened it from. Routing it through App instead
// would land you on the city map, having pressed "back" from a screen you
// reached two doors in. The one cost is that the child's exit link has to say
// where it goes, which is the `exitLabel` prop — the same bargain the other
// two hubs struck, and the reason StoriesModule gained that prop: its back
// link said "All modules", which was true when the district opened it and is
// not true of a hub.
//
// Both halls open today, so there is no shut-hall shape here — and in this
// district that is a ruling rather than a coincidence. See `serialNote` in
// halls.js for why La Serie has no padlock on it. `waiting` is still on the
// data because halls.js, benches.js and stalls.js are read by one station
// list and a station that does not open has to say what it is waiting on
// rather than show a bare padlock; the day Il Cinema gains one, this screen
// grows the branch L'Officina already has.

const MONO = "'IBM Plex Mono', monospace";
const SERIF = "'Fraunces', serif";
const SANS = "'Inter', sans-serif";

// One spelling of both names, shared with the tile on the map — a screen and
// the door to it should not disagree about either the noun or the article.
const DISTRICT = districtById("cinema");

// English alone, for the reason OfficinaModule's own EXIT_LABEL states: a back
// link is one inline line, and the Italian is on the heading it lands on.
const EXIT_LABEL = DISTRICT.name;

function Eyebrow({ children, style }) {
  return (
    <span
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

function Hall({ hall, progress, onOpen }) {
  const { done, total, unit } = hall.count(progress);
  const paint = CITY_ACCENTS[hall.accent];
  const Icon = hall.icon;

  return (
    <button
      onClick={() => onOpen(hall.route)}
      style={{
        ...citySurface(hall.accent),
        padding: "14px 16px 16px",
        textAlign: "left",
        cursor: "pointer",
        display: "block",
        width: "100%",
        font: "inherit",
      }}
    >
      <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <Icon size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
        <Eyebrow
          style={{
            display: "block",
            border: `2px solid ${paint.ink}`,
            borderRadius: 999,
            padding: "2px 8px",
            whiteSpace: "nowrap",
          }}
        >
          {done} / {total} {unit}
        </Eyebrow>
      </span>

      {/* English name, Italian under it, both in the one ink CITY_ACCENTS
          pairs with this fill — see shared/PlaceName.jsx on why the colour is
          handed over rather than inherited. */}
      <span style={{ display: "block", marginTop: 8 }}>
        <StationName station={hall} color={paint.ink} />
      </span>

      <span style={{ display: "block", fontFamily: SANS, fontSize: 13, lineHeight: 1.5, marginTop: 6, opacity: 0.92 }}>
        {hall.blurb}
      </span>

      {/* Where L'Officina's shut bench puts a padlock and the sentence that
          says what opens it, La Serie puts the sentence that says why there is
          nothing to open. No Lock icon: the icon is the claim being refused.
          Drawn in the card's own ink at full strength rather than faded, for
          the reason PlaceName.jsx gives — `opacity` is a silent fade nothing
          in the suite measures, and this card's ground is a flat accent fill
          with exactly one text colour allowed on it. */}
      {hall.note && (
        <Eyebrow
          style={{
            display: "block",
            marginTop: 10,
            letterSpacing: 0.8,
            textTransform: "none",
            fontSize: 11,
            lineHeight: 1.5,
            color: paint.ink,
          }}
        >
          {hall.note}
        </Eyebrow>
      )}
    </button>
  );
}

function CinemaHome({ progress, onOpen, onExit }) {
  return (
    <div className="citta" style={{ maxWidth: 560, margin: "0 auto", padding: "24px 20px 60px" }}>
      <button
        onClick={onExit}
        style={{
          border: "none",
          background: "transparent",
          cursor: "pointer",
          color: TOKENS.inkSoft,
          display: "flex",
          alignItems: "center",
          gap: 6,
          fontFamily: SANS,
          fontSize: 13,
          padding: "6px 6px 6px 0",
        }}
      >
        <ArrowLeft size={16} aria-hidden="true" /> Home
      </button>

      <div style={{ textAlign: "center", margin: "18px 0 22px" }}>
        <Eyebrow style={{ color: TOKENS.inkSoft, letterSpacing: 3, display: "block", marginBottom: 6 }}>
          The picture house
        </Eyebrow>
        <h1 style={{ fontFamily: SERIF, fontSize: 38, fontWeight: 600, color: TOKENS.ink, margin: 0, lineHeight: 1.05 }}>
          {DISTRICT.name}
          <ItalianSubtitle color={TOKENS.ink} size={18} marginTop={4}>
            {DISTRICT.italian}
          </ItalianSubtitle>
        </h1>
        {/* The line the other two hubs carry, in Italian and glossed
            underneath — the learner is a beginner, and an untranslated
            subtitle is decoration rather than the course. */}
        <p lang="it" style={{ fontFamily: SERIF, fontSize: 17, fontStyle: "italic", color: TOKENS.ink, margin: "8px 0 0" }}>
          Qui si legge al buio.
        </p>
        <p style={{ fontFamily: SANS, fontSize: 14, color: TOKENS.inkSoft, margin: "6px 0 0", lineHeight: 1.55 }}>
          Here you read in the dark. Two halls — one of stories written by hand, one of a serial
          written against the words you have.
        </p>
      </div>

      <div style={{ display: "grid", gap: 14 }}>
        {HALLS.map((hall) => (
          <Hall key={hall.id} hall={hall} progress={progress} onOpen={onOpen} />
        ))}
      </div>
    </div>
  );
}

// onExit returns to the city map (see src/App.jsx).
export default function CinemaModule({ onExit }) {
  const [progress, setProgress] = useState(loadProgress);
  const [open, setOpen] = useState(null);

  // Re-read on the way back rather than subscribing: the hub stays mounted
  // while a hall is open, so without this the counts would still be the ones
  // from when the cinema was first opened. Both modules write through
  // storage.js as they go, so storage is already current here.
  const back = () => {
    setOpen(null);
    setProgress(loadProgress());
  };

  if (open === "stories") return <StoriesModule onExit={back} exitLabel={EXIT_LABEL} />;
  if (open === "serial") return <SerialModule onExit={back} exitLabel={EXIT_LABEL} />;

  return <CinemaHome progress={progress} onOpen={setOpen} onExit={onExit} />;
}
