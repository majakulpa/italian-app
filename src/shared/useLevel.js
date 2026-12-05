import { useState } from "react";
import { loadLevelId, saveLevelId } from "./storage.js";

// The one level the learner is on, stored once and read everywhere — the
// hook over storage.js's CHOSEN_LEVEL_KEY, exactly as useThemeMode.js is the
// hook over its theme slot.
//
// WHY THE ID IS STORED AND THE OBJECT IS RESOLVED HERE
// LevelPicker hands its caller the whole level object, and that object is
// threaded deep into every session screen: TicketCard's accent, Postmark,
// the gloss underline colour, and every storage key via `level.id`. The four
// data files hold five different objects per level — one each, differing only
// in their items key (categories / topics / stories / dialogues) — so there
// is no one object to store. What they agree on is the id, and
// data/levels.test.js is what pins that agreement. So: the id goes in
// storage, and each caller passes its own ladder in to get its own object
// back.
//
// `?? levels[0]` is not defensive padding. An id from a save written by a
// future version of this app — or by an older one whose ladder has since
// been edited — matches nothing, and `find` returns undefined. Threading
// that into a module would blank the screen on `level.categories`. The first
// rung is the honest answer instead: it is A1 in all four files (pinned by
// levels.test.js), which is also what no stored choice at all means.
//
// A1 is likewise what the default has to be. The app has a second,
// *derived* progression — the stage ladder in shared/stage.js — and seeding
// this from it would turn a measurement nothing is allowed to gate content
// on into exactly that gate. See the note at stage.js's head.
export default function useLevel(levels) {
  const [levelId, setLevelId] = useState(loadLevelId);

  // Takes the level object, because that is what LevelPicker's onSelect
  // gives; only the id is written.
  const choose = (level) => {
    setLevelId(level.id);
    saveLevelId(level.id);
  };

  return { level: levels.find((lv) => lv.id === levelId) ?? levels[0], choose };
}
