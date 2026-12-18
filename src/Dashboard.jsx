import React, { useId, useState } from "react";
import { Check, Lock } from "lucide-react";
import { TOKENS, SR_ONLY, CITY_RULES, CITY_ACCENTS, citySurface } from "./shared/theme.js";
import { loadProgress } from "./shared/storage.js";
import { coverage } from "./shared/coverage.js";
import { cityState, districtById, STREETS } from "./shared/districts.js";
import { FONDAMENTALE_TARGET } from "./data/fondamentale.js";
import { ItalianSubtitle } from "./shared/PlaceName.jsx";

// La Città — the home screen, and a map rather than a list of modules.
//
// It replaced a dashboard of four cards plus a level ladder. The cards are
// now districts, which is not just a rename: a card said "Vocabulary, 12 of
// 120" and a district says where you are, what is open, and what is still
// shut and why. The ladder went because its per-level percentage was the
// "% complete" figure — content consumed — that the coverage headline above
// the map exists to replace.
//
// Read-only, like the dashboard before it. App.jsx unmounts this whenever a
// district is open, so reading storage once per mount picks up fresh numbers
// every time you come back.
export default function Dashboard({ onSelect }) {
  const [progress] = useState(loadProgress);
  const districts = cityState(progress);
  const shut = districts.filter((district) => district.lock);

  return (
    <div className="citta" style={{ maxWidth: 560, margin: "0 auto", padding: "24px 20px 60px" }}>
      <div style={{ textAlign: "center", marginBottom: 20 }}>
        {/* The wordmark keeps the middle of the screen and the door to Casa
            sits at the right of its row.

            Three columns rather than one absolutely-positioned corner button,
            which is what this was first and what the browser pass threw out.
            Measured at 375px: the heading is 40px Fraunces, so the word "Home"
            runs x=130 to x=245, and this pill is 110px wide, so hung off the
            right edge it would begin at x=245.2 — a fifth of a pixel of
            clearance, in rows of pixels the heading also occupies, on the one
            width this app is drawn for. At 320px the two overlap outright, by
            27px. A row of its own cannot collide at any width.

            What the three columns cost instead is harmless and only off the
            design's width: at 320px the pill is wider than its 1fr track, so
            the track grows and the wordmark sits 8px left of centre. At 375px
            it is centred to the pixel, measured, and so is the heading under
            it — "Home" runs x=130 to x=245 before this change and after it.

            The row costs 26px of height, which the container gives back by
            dropping its top padding from 48px to 24px — the same 24px the
            three hubs use, and they have a control up there for the same
            reason. Measured: the heading moved 6px, from y=68 to y=74. */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", marginBottom: 6 }}>
          <p
            style={{
              gridColumn: 2,
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 11,
              letterSpacing: 3,
              color: TOKENS.inkSoft,
              margin: 0,
              textTransform: "uppercase",
            }}
          >
            Italiano
          </p>
          <ProfileDoor onSelect={onSelect} />
        </div>
        {/* English first, Italian underneath — the rule shared/districts.js
            states for every door in the city, and this is the front one. The
            subtitle sits inside the heading so the accessible name and the
            painted words are the same two lines, and it takes TOKENS.ink at
            full strength, which is what the line above it uses. */}
        <h1
          style={{
            fontFamily: "'Fraunces', serif",
            fontSize: 40,
            fontWeight: 600,
            color: TOKENS.ink,
            margin: 0,
            lineHeight: 1.05,
          }}
        >
          Home
          <ItalianSubtitle color={TOKENS.ink} size={19} marginTop={4}>
            La Citt&agrave;
          </ItalianSubtitle>
        </h1>
      </div>

      <CoverageCard progress={progress} />
      <CityMap districts={districts} onSelect={onSelect} />
      {shut.length > 0 && <ClosedDoors districts={shut} />}
    </div>
  );
}

// Casa's only door. It used to be the fourth tab, and the tab bar is down to
// Home and Review (shared/TabBar.jsx argues why), so the map's header is where
// it went: the city is five learning districts and Casa is not a sixth, but it
// still has to be one press from the front screen.
//
// Its name is written on it rather than carried by an icon and an aria-label,
// which is the rule ThemeToggle.jsx states and the reason it is text: what a
// sighted learner reads and what a screen reader says are the same words
// (WCAG 2.5.3). The words themselves are borrowed — "Open Profile" is already
// what modules/scene/SceneNoPartner.jsx calls its jump to the same screen, so
// the app has exactly one way of saying it.
//
// A boundary in controlLine, not `line`: this is something to press, and
// controlLine is the token that clears SC 1.4.11 on both grounds. `color` is
// set explicitly rather than inherited — an unset colour is the bug CLAUDE.md
// says already shipped once, and no arithmetic check can see it.
function ProfileDoor({ onSelect }) {
  return (
    <button
      onClick={() => onSelect("casa")}
      style={{
        gridColumn: 3,
        justifySelf: "end",
        minHeight: 44,
        cursor: "pointer",
        borderRadius: 12,
        border: `2px solid ${TOKENS.controlLine}`,
        background: "transparent",
        color: TOKENS.inkSoft,
        fontFamily: "'Inter', sans-serif",
        fontSize: 13,
        fontWeight: 600,
        padding: "0 14px",
        whiteSpace: "nowrap",
      }}
    >
      Open Profile
    </button>
  );
}

// The headline, kept from Phase 1 and moved onto the map: how much of
// everyday Italian is legible now, weighted by how often each word actually
// occurs (shared/coverage.js), beside the count of solid words the
// percentage is made of.
//
// Both numbers are capped by the content that ships, and the cap has moved
// more than once. It was 1.6% and 20 solid, because coverage learned that a
// word was known from the vocabulary deck alone and only 20 of its 120 words
// were inside the base 2,000. La Riserva's drill made every seeded rank
// reachable, which moved the ceiling to what those ranks were worth — 66.1% at
// 300 seeded — and every batch of entries since has moved it again on its own:
// 73.3%, and 600 of 2,000 solid, at the 600 there are now.
//
// This card still reads 0,0% for a real day-one learner, and it still cannot
// pass 73.3% — the list is 600 of a 2,000 target, which is a property of the
// seeded lexicon rather than of the arithmetic. coverage.js explains it at
// length and coverage.test.js pins the ceiling.
function CoverageCard({ progress }) {
  const { pct, counts } = coverage(progress);
  const ink = CITY_ACCENTS.pistachio.ink;

  return (
    <div style={{ ...citySurface("pistachio"), padding: "14px 16px 16px", marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 8 }}>
        <span
          style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: 10,
            fontWeight: 600,
            letterSpacing: 1.6,
            textTransform: "uppercase",
          }}
        >
          Coverage
        </span>
        <span
          style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: 10,
            fontWeight: 600,
            border: `2px solid ${ink}`,
            borderRadius: 999,
            padding: "2px 8px",
            whiteSpace: "nowrap",
          }}
        >
          {counts.solid} / {FONDAMENTALE_TARGET} solid
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
        <span style={{ fontFamily: "'Fraunces', serif", fontSize: 38, fontWeight: 600, lineHeight: 0.95 }}>{pct}%</span>
        <span style={{ fontFamily: "'Inter', sans-serif", fontSize: 12, lineHeight: 1.25, textAlign: "right" }}>
          of everyday{" "}
          <br />
          Italian
        </span>
      </div>

      {/* The bar is the same percentage, drawn. It stays a hairline for a
          long time, which is the honest picture: the first two hundred words
          of Italian are most of running text, and nobody has them yet. */}
      <div
        aria-hidden="true"
        style={{
          height: 10,
          marginTop: 10,
          border: `2px solid ${ink}`,
          borderRadius: 999,
          overflow: "hidden",
        }}
      >
        <span style={{ display: "block", width: `${pct}%`, height: "100%", background: ink }} />
      </div>
    </div>
  );
}

// The map itself: streets underneath, districts on top of them.
//
// The streets are an SVG and the districts are real <button>s positioned
// over it, rather than the whole thing being one clickable SVG. That is the
// accessible shape and it costs nothing: a <button> gets a focus ring, a
// role, a name and keyboard activation for free, where an SVG <circle>
// needs every one of those bolted on by hand and still announces oddly.
//
// Both read their coordinates from the same DISTRICTS entries, so a tile and
// the street running to it cannot drift apart.
function CityMap({ districts, onSelect }) {
  const titleId = useId();
  const descId = useId();
  const open = new Set(districts.filter((district) => !district.lock).map((district) => district.id));

  return (
    <div
      style={{
        ...citySurface(),
        background: TOKENS.paperDeep,
        position: "relative",
        aspectRatio: "1 / 1.06",
        marginBottom: 18,
      }}
    >
      <svg
        role="img"
        aria-labelledby={titleId}
        aria-describedby={descId}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      >
        <title id={titleId}>The city map</title>
        {/* The streets carry information the buttons don't: which districts
            lead to which. Said in words, since a screen reader can't see a
            line.

            It interpolates `name`, which is English, into English prose. It
            used to interpolate the Italian names, which gave a sentence with
            Italian in it that no element could mark — an SVG <desc> is a
            single text node, so there is nowhere to hang a lang. That defect
            went when the names did. */}
        <desc id={descId}>
          A map of five districts joined by streets —{" "}
          {STREETS.map(([from, to]) => `${districtById(from).name} to ${districtById(to).name}`).join(", ")}. Each
          district is a button on the map.
        </desc>
        {STREETS.map(([from, to]) => {
          const a = districtById(from);
          const b = districtById(to);
          // A street to a shut district is drawn dashed and pale, so the map
          // reads as a place still opening up rather than as a finished one.
          const walkable = open.has(from) && open.has(to);

          return (
            <line
              key={`${from}-${to}`}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={walkable ? TOKENS.cityEdge : TOKENS.controlLine}
              strokeWidth={3}
              strokeLinecap="round"
              strokeDasharray={walkable ? undefined : "6 6"}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </svg>

      {districts.map((district) => (
        <DistrictTile key={district.id} district={district} onSelect={onSelect} />
      ))}
    </div>
  );
}

// One district. A shut one uses aria-disabled rather than the disabled
// attribute: a disabled button leaves the tab order entirely, and a locked
// door you can't even reach is exactly the "door you didn't know was there"
// the design argues against. It stays focusable, announces as unavailable,
// and does nothing when pressed.
function DistrictTile({ district, onSelect }) {
  const { lock, accent, icon: Icon } = district;
  const open = !lock;

  return (
    <button
      onClick={() => open && onSelect(district.route)}
      aria-disabled={open ? undefined : "true"}
      style={{
        position: "absolute",
        left: `${district.x}%`,
        top: `${district.y}%`,
        transform: "translate(-50%, -50%)",
        width: 106,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 5,
        background: "none",
        border: "none",
        padding: 0,
        cursor: open ? "pointer" : "default",
        textAlign: "center",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          ...citySurface(open ? accent : undefined),
          boxShadow: `${CITY_RULES.shadowSmall} ${TOKENS.cityShadow}`,
          borderRadius: "50%",
          width: 46,
          height: 46,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          color: open ? undefined : TOKENS.inkSoft,
        }}
      >
        {open ? district.done ? <Check size={22} /> : <Icon size={20} /> : <Lock size={18} />}
      </span>

      {/* The label sits on a chip of the plate colour, the way a place name
          on a real map sits in a halo. Without it the streets run straight
          through the lettering — the tiles are laid over the SVG, so a line
          shows through every gap in the type. */}
      <span
        style={{
          background: TOKENS.paperDeep,
          borderRadius: 7,
          padding: "2px 6px 3px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 2,
        }}
      >
        <span
          style={{
            fontFamily: "'Fraunces', serif",
            fontSize: 13,
            fontWeight: 600,
            color: TOKENS.ink,
            lineHeight: 1.1,
          }}
        >
          {district.name}
        </span>

        {/* The same TOKENS.ink the name above it carries, undimmed. The chip
            is paperDeep rather than the district's own fill, so inkSoft
            would in fact pass here — and it would still be the wrong habit
            to teach, because the bench and stall cards that use this
            component sit on grape and lemon, where inkSoft is paired with
            nothing. One rule, applied everywhere. */}
        <ItalianSubtitle color={TOKENS.ink} size={10.5}>
          {district.italian}
        </ItalianSubtitle>

        {/* Never a padlock alone: the tile carries the live counter, and the
            note below the map carries the rule behind it. This is the word a
            screen reader needs, which the padlock glyph can't give it. */}
        {!open && <span style={SR_ONLY}>locked, </span>}

        <span
          style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: 9.5,
            color: TOKENS.inkSoft,
            lineHeight: 1.25,
            whiteSpace: "nowrap",
          }}
        >
          {district.status}
        </span>
      </span>
    </button>
  );
}

// What every shut district needs and a padlock can't say: the condition, in
// words, with the learner's current position in it. Dashed and unshadowed —
// the design's flat card — so it reads as a note about the map rather than
// as another thing to press.
function ClosedDoors({ districts }) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId}>
      <h2
        id={headingId}
        style={{
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: 10,
          fontWeight: 600,
          letterSpacing: 1.6,
          textTransform: "uppercase",
          color: TOKENS.inkSoft,
          margin: "0 0 10px",
        }}
      >
        Shut for now
      </h2>

      <div style={{ display: "grid", gap: 10 }}>
        {districts.map((district) => (
          <div
            key={district.id}
            style={{
              ...citySurface(),
              background: "transparent",
              boxShadow: "none",
              border: `${CITY_RULES.border}px dashed ${TOKENS.cityEdge}`,
              padding: "12px 14px",
              display: "flex",
              gap: 10,
            }}
          >
            <Lock size={15} color={TOKENS.inkSoft} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            <p style={{ fontFamily: "'Inter', sans-serif", fontSize: 13, color: TOKENS.inkSoft, margin: 0, lineHeight: 1.45 }}>
              <b style={{ color: TOKENS.ink }}>{district.name}</b>{" "}
              <span lang="it" style={{ color: TOKENS.inkSoft }}>
                {district.italian}
              </span>{" "}
              — {district.lock.why}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
