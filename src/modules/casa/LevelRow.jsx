import React, { useId } from "react";
import { Milestone } from "lucide-react";
import { TOKENS, citySurface } from "../../shared/theme.js";
import { LEVELS } from "../../data/vocab.js";
import LevelPicker from "../../shared/LevelPicker.jsx";
import useLevel from "../../shared/useLevel.js";

// Casa's first settings row: the one level the whole app studies at.
//
// It replaces four separate pickers, one per module, three of which reset to
// A1 on every visit because App.jsx remounts the screen on each move. The
// learner was being asked which level they were on over and over and the app
// never remembered the answer. Now it is asked once, here, beside the two
// other things about this device the learner gets to decide.
//
// First of the three rows, because it is the only setting that changes what
// the rest of the app *shows*; the theme changes how it looks and the
// partner key changes what one phase of one module can do.
//
// Not placed next to the Lo Stadio door, although the two are both about
// where the learner is. That door sits above Settings, and moving this row
// out of Settings to sit beside it would put a setting in the middle of the
// "what you have" run of cards — and would also make the two read as one
// fact, which is exactly the confusion shared/stage.js warns about: the
// stage is derived from typed evidence and gates nothing, this is a stated
// preference and gates the lists. Reconciling them is later work.
//
// Self-contained, like ThemeToggle beneath it: it takes no props and owns its
// own load and save (useLevel over storage.js). Casa holds nothing about the
// level, so nothing in Casa has to be re-rendered when it changes.
//
// WHICH LADDER IT OFFERS
// vocab's. All four level-bearing data files hold the same five ids with the
// same label, name and accent — data/levels.test.js is what pins that, and
// it is also what makes one stored id safe for all four modules. Any of the
// four would draw the identical five pills; vocab's is the list the picker
// was first written against.
export default function LevelRow() {
  const { level, choose } = useLevel(LEVELS);
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} style={{ ...citySurface(), padding: "14px 16px 16px" }}>
      <h3 id={headingId} style={HEADING}>
        <Milestone size={13} aria-hidden="true" />
        Your level
      </h3>

      <p style={{ ...BODY, margin: "10px 0 14px" }}>
        Vocabulary, grammar, stories and conversations all show the level you pick here. Nothing is locked and nothing
        is thrown away &mdash; change it whenever you like and the lists change with it.
      </p>

      <LevelPicker levels={LEVELS} active={level} onSelect={choose} />

      {/* The pills carry aria-pressed, so a screen reader hears the state
          change on the pill that was pressed. This line is the other half of
          it: the chosen pill is marked by a tint and a coloured edge, which
          is colour doing the work on its own (SC 1.4.1), so the answer is
          also written out in words under the row. */}
      <p style={{ ...BODY, marginTop: 14 }}>
        Now showing{" "}
        <strong>
          {level.label} <span lang="it">{level.name}</span>
        </strong>
        .
      </p>
    </section>
  );
}

const SANS = "'Inter', sans-serif";
const MONO = "'IBM Plex Mono', monospace";

const HEADING = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  fontFamily: MONO,
  fontSize: 10,
  fontWeight: 600,
  letterSpacing: 1.6,
  textTransform: "uppercase",
  color: TOKENS.ink,
  margin: 0,
};

const BODY = { fontFamily: SANS, fontSize: 13, color: TOKENS.ink, margin: 0, lineHeight: 1.6 };
