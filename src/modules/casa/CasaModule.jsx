import React, { useId, useState } from "react";
import { ArrowLeft, Check, ChevronRight } from "lucide-react";
import { TOKENS, CITY_ACCENTS, citySurface } from "../../shared/theme.js";
import { loadProgress, loadCoverageHistory, todayISO, demonstratedAbilities } from "../../shared/storage.js";
import { coverage } from "../../shared/coverage.js";
import { SCENES } from "../../data/scenes.js";
import { FONDAMENTALE_TARGET } from "../../data/fondamentale.js";
import { stageState, STAGES } from "../../shared/stage.js";
import ThemeToggle from "../../shared/ThemeToggle.jsx";
import LevelRow from "./LevelRow.jsx";
import PartnerKeyRow from "./PartnerKeyRow.jsx";
import StadioScreen from "./StadioScreen.jsx";
import { ItalianSubtitle } from "../../shared/PlaceName.jsx";

// Casa — design screen 19. What the learner has, said without a streak, and
// the place settings live.
//
// A route rather than a MODULES entry, like L'Officina and La Piazza: it has
// no content and no progress of its own.
//
// It was the fourth tab until the bar came down to Home and Review
// (shared/TabBar.jsx argues why), and being a tab is what let it ship with no
// onExit: the bar was the way out. Its door is the map's header now
// (Dashboard.jsx), so it takes an onExit and draws the same back link every
// other screen draws. A screen whose only way back is a bar that lands
// somewhere else is a screen that does not say where it came from.
//
// ── What the design draws here and this screen does not ─────────────────
// Each for the same reason as the figures L'Officina's benches refused:
// nothing behind it, or something behind it PLAN.md forbids.
//
// - "Sei mesi dentro". Six months in is a count of time spent, which is the
//   streak by another name. The heading is the place's name instead.
// - "Tu sei a 84" ore. The app counts no hours and must not start. The FSI
//   figure stays, as the size of the whole job — see FsiCard.
// - "feb 49,6%" as the curve's start. A curve here starts on the day the app
//   first wrote coverage down, which for any save older than this screen is
//   the upgrade, not the day the learner began. The label is that real date.
//
// The design's "23 Posso…" and "Le ultime cose che sai fare" are drawn, and
// this is chunk 7, which is what they were waiting for: a can-do is a thing
// demonstrated in a scene, so it can only exist once scenes can be finished.
// The figure is a count of scenes whose debrief said the goal was met — 0 for
// most saves — rather than the design's drawn 23, and PossoShelf says what it
// is when there are none.
export default function CasaModule({ onExit }) {
  const [progress] = useState(loadProgress);
  const [points] = useState(loadCoverageHistory);
  // Lo Stadio opens inside Casa, the way a bench opens inside L'Officina: the
  // design draws it as part of this place rather than as a screen of its own,
  // so pressing its back link comes back here rather than going out to the
  // map. Casa sits under the Home tab now that it has no tab of its own, and
  // the ladder sits under Casa, so Home stays current the whole way down.
  const [stadio, setStadio] = useState(false);

  if (stadio) return <StadioScreen onExit={() => setStadio(false)} />;

  return (
    <div className="citta" style={{ maxWidth: 560, margin: "0 auto", padding: "24px 20px 40px" }}>
      {/* The hubs' back link, to the hubs' own measurements: 24px of top
          padding above it instead of 48, and the heading block starting 18px
          under it. "Home" because that is where it goes — the map, whose own
          header holds this screen's only door. */}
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

      <div style={{ textAlign: "center", margin: "18px 0 20px" }}>
        {/* The eyebrow used to read "Home", which was the gloss on the
            Italian heading under it. The heading is English now, and "Home"
            is the map's own name, so the eyebrow says what this place is
            rather than translating its name a second time. */}
        <p style={{ ...EYEBROW, color: TOKENS.inkSoft, letterSpacing: 3, margin: "0 0 6px" }}>Where you stand</p>
        <h1 style={{ fontFamily: SERIF, fontSize: 40, fontWeight: 600, color: TOKENS.ink, margin: 0, lineHeight: 1.05 }}>
          Profile
          <ItalianSubtitle color={TOKENS.ink} size={19} marginTop={4}>
            Casa
          </ItalianSubtitle>
        </h1>
      </div>

      <CoverageCard progress={progress} points={points} />
      <PossoShelf progress={progress} />
      <StadioDoor progress={progress} onOpen={() => setStadio(true)} />
      <FsiCard />
      <Settings />

      <p style={{ fontFamily: SANS, fontSize: 13, color: TOKENS.inkSoft, textAlign: "center", margin: "22px 0 0" }}>
        No streak. No count of days.
      </p>
    </div>
  );
}

const SERIF = "'Fraunces', serif";
const SANS = "'Inter', sans-serif";
const MONO = "'IBM Plex Mono', monospace";
const EYEBROW = { fontFamily: MONO, fontSize: 10, fontWeight: 600, letterSpacing: 1.6, textTransform: "uppercase" };

// "2026-09-01" -> "1 Sep 2026". Read as UTC midnight, the same anchor
// todayISO() uses, so a date never slides a day in a timezone west of UTC.
function formatDate(iso) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

// The headline, and the curve under it.
//
// PLAN.md's rules for the percentage, all three: it is labelled as a share of
// running text, it sits beside the solid-word count it is made of, and
// nothing here calls it progress, complete or done.
function CoverageCard({ progress, points }) {
  const headingId = useId();
  const { pct, counts } = coverage(progress);
  const ink = CITY_ACCENTS.pistachio.ink;

  return (
    <section aria-labelledby={headingId} style={{ ...citySurface("pistachio"), padding: "14px 16px 16px", marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 8 }}>
        <h2 id={headingId} style={{ ...EYEBROW, margin: 0 }}>
          Coverage
        </h2>
        <span style={{ ...EYEBROW, letterSpacing: 0, textTransform: "none", border: `2px solid ${ink}`, borderRadius: 999, padding: "2px 8px", whiteSpace: "nowrap" }}>
          {counts.solid} / {FONDAMENTALE_TARGET} solid
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
        <span style={{ fontFamily: SERIF, fontSize: 38, fontWeight: 600, lineHeight: 0.95 }}>{pct}%</span>
        <span style={{ fontFamily: SANS, fontSize: 12, lineHeight: 1.25, textAlign: "right" }}>
          of the words in{" "}
          <br />
          everyday Italian text
        </span>
      </div>

      {points.length >= 2 ? <Curve points={points} /> : <NoCurveYet points={points} />}
    </section>
  );
}

// Fewer than two points is a fact to say, not a chart to draw: one dot, or a
// flat line invented back to a start nobody recorded, would both be a picture
// of something that did not happen.
function NoCurveYet({ points }) {
  const first = points[0];
  const since = !first || first.date === todayISO() ? "now" : `on ${formatDate(first.date)}`;

  return (
    <p style={{ fontFamily: SANS, fontSize: 13, lineHeight: 1.5, margin: "12px 0 0" }}>
      The curve starts {since}. Coverage is written down on each day it changes, from the first time this version of
      the app opened — nothing earlier was recorded, so nothing earlier is drawn. It becomes a line the next day it
      moves.
    </p>
  );
}

// The curve. Across by date, so a gap of a fortnight looks like one; up on
// the whole 0–100 scale, the same one the map's bar uses, so the line is not
// stretched to look steeper than it is.
const W = 200;
const H = 60;
const PAD = 6;

function Curve({ points }) {
  const descId = useId();
  const first = points[0];
  const last = points[points.length - 1];
  const day = (iso) => Date.parse(`${iso}T00:00:00Z`) / 86400000;
  const span = day(last.date) - day(first.date);
  const at = (point) => [PAD + ((day(point.date) - day(first.date)) / span) * (W - 2 * PAD), H - PAD - (point.pct / 100) * (H - 2 * PAD)];
  const ink = CITY_ACCENTS.pistachio.ink;
  const [lx, ly] = at(last);

  return (
    <figure style={{ margin: "12px 0 0" }}>
      <svg role="img" aria-labelledby={descId} viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
        <title id={descId}>
          {`Coverage from ${first.pct}% on ${formatDate(first.date)} to ${last.pct}% on ${formatDate(last.date)}`}
        </title>
        <polyline
          points={points.map((p) => at(p).join(",")).join(" ")}
          fill="none"
          stroke={ink}
          strokeWidth={3}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <circle cx={lx} cy={ly} r={4.5} fill={ink} />
      </svg>
      <figcaption style={{ display: "flex", justifyContent: "space-between", gap: 10, fontFamily: MONO, fontSize: 11, marginTop: 6 }}>
        <span>
          {formatDate(first.date)} · {first.pct}%
        </span>
        <span>
          {formatDate(last.date)} · {last.pct}%
        </span>
      </figcaption>
      <p style={{ fontFamily: SANS, fontSize: 12, lineHeight: 1.5, margin: "8px 0 0" }}>
        Recorded from {formatDate(first.date)}, the first day this app wrote it down. Nothing earlier is drawn.
      </p>
    </figure>
  );
}

// Design 19's second tile and the list under it: the things demonstrated in a
// scene, in the learner's own first person.
//
// ── Why the empty state is a sentence and not a zero ────────────────────
// A "0 Posso…" tile beside "487 solide" reads as a score of nought, which is
// the one thing this screen is built not to do. What is true instead is that
// a can-do is earned in one specific way — you finish a scene's task and the
// debrief says you did the thing — and saying so is both honest and the only
// useful instruction on the screen.
//
// The list is every one, not the design's "le ultime" three. There are three
// scenes in the app; slicing a list of at most three to the last three is a
// rule with nothing to do, and it would quietly hide the earliest thing she
// learned to do the moment a fourth district lands. When there are enough for
// that to matter, that is the change to make and this comment is the note.
function PossoShelf({ progress }) {
  const headingId = useId();
  const abilities = demonstratedAbilities(progress, SCENES);

  return (
    <section aria-labelledby={headingId} style={{ ...citySurface("azzurro"), padding: "14px 16px 16px", marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <h2 id={headingId} lang="it" style={{ ...EYEBROW, margin: 0 }}>
          Posso&hellip;
        </h2>
        {abilities.length > 0 && (
          <span style={{ fontFamily: SERIF, fontSize: 24, fontWeight: 600, lineHeight: 1 }}>{abilities.length}</span>
        )}
      </div>

      {abilities.length === 0 ? (
        <p style={{ fontFamily: SANS, fontSize: 13, margin: "8px 0 0", lineHeight: 1.55 }}>
          Nothing here yet. A <span lang="it">Posso</span> is a thing you have done, not a thing you have read: finish a
          scene&rsquo;s task in the Speaking district and, if the debrief says you got there, the scene puts its sentence
          on this shelf.
        </p>
      ) : (
        <ul style={{ listStyle: "none", margin: "10px 0 0", padding: 0, display: "grid", gap: 10 }}>
          {abilities.map((scene) => (
            <li key={scene.id} style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
              <Check size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 3 }} />
              <span style={{ fontFamily: SANS, fontSize: 14, lineHeight: 1.5 }}>
                <b lang="it">{scene.ability.it}</b>
                <span style={{ display: "block", opacity: 0.92 }}>{scene.ability.en}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// The way into Lo Stadio, saying the one thing worth knowing before you go
// in: which rung you are on.
function StadioDoor({ progress, onOpen }) {
  const { name, stage } = STAGES[stageState(progress).current - 1];

  return (
    <button
      onClick={onOpen}
      style={{
        ...citySurface("grape"),
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        padding: "12px 16px",
        marginBottom: 16,
        cursor: "pointer",
        textAlign: "left",
      }}
    >
      <span style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {/* Both names on one line: an eyebrow has no room for a subtitle
            under it, and the separator stays outside the marked span
            because a middot is not Italian. */}
        <span style={EYEBROW}>
          Your stage &middot; <span lang="it">Lo Stadio</span>
        </span>
        <span style={{ fontFamily: SANS, fontSize: 15, fontWeight: 600 }}>
          Stage {stage} · <span lang="it">{name}</span>
        </span>
      </span>
      <ChevronRight size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
    </button>
  );
}

// The design's FSI line, kept for the half of it that is true. The Foreign
// Service Institute's figure is 600–750 class hours to professional working
// proficiency in Italian for an English speaker; it says how big the whole
// job is. The other half — "you are at 84" — would need the app to count
// hours, which PLAN.md forbids, so the card says the app does not know.
function FsiCard() {
  return (
    <div style={{ ...citySurface(), background: "transparent", boxShadow: "none", borderStyle: "dashed", padding: "12px 14px", marginBottom: 22 }}>
      <p style={{ fontFamily: SANS, fontSize: 13, color: TOKENS.ink, margin: 0, lineHeight: 1.5 }}>
        For scale: the US Foreign Service Institute puts professional working Italian at 600–750 hours of class for an
        English speaker. That is the size of the whole job, not a measure of where you are on it — this app does not
        count hours.
      </p>
    </div>
  );
}

// Settings. Three rows: the level (LevelRow), the theme, and the
// scene-partner key (PartnerKeyRow).
//
// The level is first because it is the one that changes what every other
// screen shows. It used to be four pickers, one per module, three of which
// forgot the answer on every visit — see LevelRow.jsx.
function Settings() {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} style={{ ...EYEBROW, color: TOKENS.inkSoft, margin: "0 0 10px" }}>
        Settings
      </h2>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 10 }}>
        <li>
          <LevelRow />
        </li>
        <li>
          <ThemeToggle />
        </li>
        <li>
          <PartnerKeyRow />
        </li>
      </ul>
    </section>
  );
}
