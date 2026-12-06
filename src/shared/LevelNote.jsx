import React from "react";
import { TOKENS } from "./theme.js";

const MONO = "'IBM Plex Mono', monospace";

// The line on a module's home screen that says which level the list below is
// showing, and where that is set.
//
// WHY IT EXISTS AT ALL
// These four screens each had their own LevelPicker and now share one level
// chosen in Casa. That is a filter living somewhere other than the screen it
// filters, and a filter you cannot see from where you are standing is worse
// than no filter: a learner who has set B1 and is looking at the A1 stories
// has nothing on screen to tell her why those are the stories, or that there
// are others. So every screen the setting narrows states the setting's value
// *and* its address.
//
// Not a link. Profile is a tab, and these modules are reached from the city
// map and from L'Officina — none of them is handed a route to it, and the tab
// bar is permanently on screen anyway, which is the shorter way there.
//
// It names the tab by its English heading, not by "Casa". The tab bar carries
// the English word alone (TabBar.jsx takes no subtitle — four tabs at 375px
// have no room for two lines), so "Casa" is the one place name a learner
// cannot read off the bar she is being sent to. An address has to match the
// door it points at.
//
// Drawn as one of La Città's mono line-markers rather than prose, because
// that is what it is: the level reads as a metro line everywhere else in the
// app (LevelPicker's roundels, TopBar's "A1 · Greetings"), and the level's
// own accentDeep is the hue that carries it — measured text-grade on paper
// in both palettes by theme.test.js's per-level accent sweep. The note after
// it is inkSoft, the same weight as the tagline it sits above.
export default function LevelNote({ level }) {
  return (
    <p
      style={{
        textAlign: "center",
        fontFamily: MONO,
        fontSize: 11,
        fontWeight: 600,
        // 0.6, not the 1.2-1.6 the city's other mono eyebrows use: at 1.2 the
        // whole line is 335px, which is exactly the content width at 375px,
        // so it wrapped and left the tab name alone on a second line. It
        // still wraps on a narrower phone, and that is fine — what it must
        // not do is wrap on the viewport the design is drawn for. "Profile"
        // is three characters longer than the "Casa" this said first, so the
        // 375px measurement was taken again after the rename.
        letterSpacing: 0.6,
        lineHeight: 1.7,
        color: TOKENS.inkSoft,
        margin: "0 0 10px",
      }}
    >
      <span style={{ color: level.accentDeep, textTransform: "uppercase" }}>
        {level.label} <span lang="it">{level.name}</span>
      </span>{" "}
      · change your level in Profile
    </p>
  );
}
