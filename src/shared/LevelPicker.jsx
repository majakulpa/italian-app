import React from "react";
import { TOKENS, CITY_RULES, tint } from "./theme.js";

// A1–C1 level picker, styled as small transit-line roundels.
//
// It has one caller now: Casa's settings. It used to be on all four module
// home screens — which is how the app came to ask "which level are you?"
// four separate times, three of them forgetting the answer on every visit.
// The component is unchanged in kind; it just asks once, in the place the
// answer is kept.
//
// Two things follow from that move. The pills are a 44px row control now,
// because that is what every other settings row in Casa is (ThemeToggle,
// PartnerKeyRow) and this one is reached with a thumb. And each pill carries
// `aria-pressed`: on a module home screen the list below changed when you
// picked, which was the feedback, but here nothing else on the screen moves,
// so without it the only signal of which level is chosen would be the tint
// and the border — colour alone (SC 1.4.1), and nothing at all to a screen
// reader.
//
// The active pill uses a tinted background + colored border
// rather than a solid accent fill: accent and accentDeep are both vivid
// enough now that a solid-fill pairing fails contrast (the same bug class
// as the original "you" bubble issue).
//
// La Città: every pill carries the 3px rule and the hard, unblurred sticker
// shadow. Two things deliberately don't follow the city's neutral surface.
// The boundary stays `controlLine` on an idle pill, because this is a control
// and that is the token theme.js promises 3:1 for (SC 1.4.11); and the active
// pill's edge stays the level's own accentDeep, because the levels read as
// metro lines and rule 4 says a hue that means something keeps it. The pill
// stays a pill: a metro roundel is round by nature, and 999 is the radius the
// city's own count badges use.
export default function LevelPicker({ levels, active, onSelect }) {
  return (
    // No margin of its own any more: with one caller, the gap below the row
    // belongs to the settings section that holds it, not to the control.
    <div className="citta" style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
      {levels.map((lv) => {
        const isActive = lv.id === active.id;
        return (
          <button
            key={lv.id}
            onClick={() => onSelect(lv)}
            aria-pressed={isActive}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              minHeight: 44,
              border: `${CITY_RULES.border}px solid ${isActive ? lv.accentDeep : TOKENS.controlLine}`,
              boxShadow: `${CITY_RULES.shadowSmall} ${TOKENS.cityShadow}`,
              background: isActive ? tint(lv.accent, 14) : "transparent",
              color: isActive ? lv.accentDeep : TOKENS.inkSoft,
              borderRadius: 999,
              padding: "5px 14px 5px 5px",
              fontFamily: "'Inter', sans-serif",
              fontWeight: 700,
              fontSize: 14,
              cursor: "pointer",
              transition: "all 0.15s",
            }}
          >
            <span
              style={{
                width: 22,
                height: 22,
                borderRadius: "50%",
                background: lv.accent,
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 10,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {lv.label}
            </span>
            {lv.name}
          </button>
        );
      })}
    </div>
  );
}
