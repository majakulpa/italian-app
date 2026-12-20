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
// Not a link. These modules are reached from the city map and from
// L'Officina, and none of them is handed a route to Profile — so this is an
// address, not a door. It was an address when Profile was a tab permanently on
// screen, and it still is now that the door is the control in the map's header
// (Dashboard.jsx); what changed is the length of the walk, not whether this
// line can shorten it.
//
// It says "Profile", not "Casa", because Profile is the word painted on the
// control that opens it and on the heading it opens onto — the Italian name is
// a subtitle in both places. An address has to match the door it points at.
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
        // so it wrapped and left the place name alone on a second line. It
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
