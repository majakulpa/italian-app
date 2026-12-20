import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App.jsx";
import { LEVELS } from "./data/vocab.js";
import { wordKey } from "./shared/storage.js";
import { DISTRICTS } from "./shared/districts.js";
import { SCENES } from "./data/scenes.js";
import { MODULES } from "./App.jsx";
import { TABS } from "./shared/TabBar.jsx";

const TOTAL_WORDS = LEVELS.flatMap((l) => l.categories).flatMap((c) => c.words).length;

beforeEach(() => {
  localStorage.clear();
});

// The back arrow at the top of a district and the first tab in the bar are
// both called "Home" — they go to the same place — so a query for one has to
// be scoped. `main` is App's own landmark (App.jsx:102) and holds everything
// except the bar.
// By selector rather than by role: getByRole("main") sends
// testing-library through its implicit-role walk, which clones every node,
// and jsdom throws on one of the `background` shorthands the city surfaces
// set while parsing the clone's style attribute. Same element either way.
const inMain = () => within(document.querySelector("main"));

// A back link carries a district's English name alone — "Home", "Words",
// "Review" — and two of those, Home and Review, are also tab labels, with the
// bar on screen at the same time. So a back link is always resolved inside
// `main`, which holds everything except the bar. Casa's back link is one of
// the "Home" ones, which is the whole reason this scoping exists.
const backLink = (name) => inMain().getByRole("button", { name });
const homeLink = () => backLink("Home");

describe("App", () => {
  it("opens on the city, with every district that ships drawn on it", () => {
    render(<App />);
    expect(screen.getByText("Italiano")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Home La Città" })).toBeInTheDocument();

    // Both names, in order, on every tile. A district matched on its
    // English noun alone would keep passing with the Italian subtitle deleted
    // (and, for Review, would also match its tab).
    for (const { name, italian } of DISTRICTS) {
      expect(screen.getByRole("button", { name: new RegExp(`${name}\\s+${italian}`) }), name).toBeInTheDocument();
    }
  });

  // The dashboard reads storage once per mount rather than subscribing to it,
  // which only works because App unmounts it while a module is open. If that
  // ever changes to keeping the dashboard mounted, its numbers would freeze at
  // whatever they were when the app started, and this is the test that catches
  // it — the module-level tests all render their module in isolation.
  it("updates the dashboard after you study and come back", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole("button", { name: /Words\s+L'Officina/ })).toHaveTextContent(`0 / ${TOTAL_WORDS}`);

    // Two doors deep now: the district opens the workshop, and the workshop
    // opens the deck. Coming back out has to pass through both.
    await user.click(screen.getByRole("button", { name: /Words\s+L'Officina/ }));
    await user.click(screen.getByRole("button", { name: /Vocabulary/ }));
    await user.click(screen.getAllByRole("button", { name: "Cards" })[0]);
    await user.click(screen.getByText("Tap to reveal translation"));
    await user.click(screen.getByRole("button", { name: /I knew it/ }));

    await user.click(screen.getByRole("button", { name: "Back" }));
    // The deck's back link, which is the hub's English name alone — a back
    // link is one inline line and takes no subtitle. Not the tile: the map is
    // two screens behind us here.
    await user.click(backLink("Words"));
    await user.click(homeLink());

    expect(screen.getByRole("button", { name: /Words\s+L'Officina/ })).toHaveTextContent(`1 / ${TOTAL_WORDS}`);
  });

  // Review is a route rather than a MODULES entry, so nothing else covers
  // that La Piazza actually reaches a session and gets back.
  it("reaches the review session through La Piazza and returns", async () => {
    const user = userEvent.setup();
    const level = LEVELS.find((l) => l.id === "A1");
    const key = wordKey(level, level.categories[0], level.categories[0].words[0]);
    localStorage.setItem(
      "italiano:progress:v1",
      JSON.stringify({ words: { [key]: "learning" }, schedule: {} }),
    );
    render(<App />);

    await user.click(screen.getByRole("button", { name: /Review\s+La Piazza/ }));
    expect(screen.getByRole("heading", { name: "Review La Piazza" })).toBeInTheDocument();

    // The district is a landing rather than a straight jump into a session,
    // so the route has to reach the round through it.
    await user.click(screen.getByRole("button", { name: /Start the round/ }));
    expect(screen.getByText("A1 · Vocabulary")).toBeInTheDocument();

    // The round's back link, which carries the district's English name alone.
    await user.click(backLink("Review"));
    await user.click(homeLink());
    expect(screen.getByRole("heading", { name: "Home La Città" })).toBeInTheDocument();
  });

  it("opens the workshop from L'Officina and returns to the city", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /Words\s+L'Officina/ }));
    expect(screen.getByRole("heading", { name: "Words L'Officina" })).toBeInTheDocument();

    await user.click(homeLink());
    expect(screen.getByRole("heading", { name: "Home La Città" })).toBeInTheDocument();
  });

  it("opens grammar from Il Cantiere and returns to the city", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /Grammar\s+Il Cantiere/ }));
    expect(screen.getByText("Regole in tasca")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /All modules/ }));
    expect(screen.getByRole("heading", { name: "Home La Città" })).toBeInTheDocument();
  });

  // Il Mercato became a hub, so this is now two doors deep, exactly like
  // L'Officina: the district opens the market, and the market opens the
  // dialogues. Coming back out passes through both — and the dialogues' back
  // link says "Il Mercato" rather than "All modules", because that is where
  // it now goes.
  it("opens the market from Il Mercato, and the dialogues inside it", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /Speaking\s+Il Mercato/ }));
    expect(screen.getByRole("heading", { name: "Speaking Il Mercato" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Dialogues\s+Dialoghi/ }));
    expect(screen.getByText("Due parole")).toBeInTheDocument();

    await user.click(backLink("Speaking"));
    expect(screen.getByRole("heading", { name: "Speaking Il Mercato" })).toBeInTheDocument();

    await user.click(homeLink());
    expect(screen.getByRole("heading", { name: "Home La Città" })).toBeInTheDocument();
  });

  // The one cross-place jump a screen is given rather than left to the map's
  // header control. Le Scene's fourth phase is waiting on a scene-partner key that is
  // entered in Casa, so Casa is the only thing a learner can do about that
  // screen — and the walk is the whole chain, four doors deep, because that is
  // the only way to prove the prop is wired all the way down.
  it("reaches Casa from the scene phase that is waiting on a key", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /Speaking\s+Il Mercato/ }));
    await user.click(screen.getByRole("button", { name: /Scenes\s+Le Scene/ }));
    await user.click(screen.getByRole("button", { name: new RegExp(SCENES[0].title) }));
    await user.click(screen.getByRole("button", { name: /Comincia/ }));
    await user.click(screen.getByRole("button", { name: /Ho capito/ }));
    for (const item of SCENES[0].rehearsal) {
      await user.type(screen.getByRole("textbox"), item.answer);
      await user.click(screen.getByRole("button", { name: /Check/ }));
      await user.click(screen.getByRole("button", { name: /Avanti|Sono pronta/ }));
    }

    await user.click(screen.getByRole("button", { name: /Open Profile/ }));
    expect(screen.getByRole("heading", { name: "Profile Casa" })).toBeInTheDocument();
  });

  // Casa's door and Casa's way back, both of which were the tab bar's job
  // until the bar came down to Home and Review (shared/TabBar.jsx argues
  // why). The door is the control in the map's header and the way back is the
  // same left-arrow link every other screen draws — which Casa could not have
  // while it was a tab, because a tab's front screen has nowhere to go back
  // to.
  it("opens Casa from the map's header and comes back to the map", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Profile" }));
    expect(screen.getByRole("heading", { name: "Profile Casa" })).toBeInTheDocument();

    await user.click(homeLink());
    expect(screen.getByRole("heading", { name: "Home La Città" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open Profile" })).toBeInTheDocument();
  });

  // This used to assert the opposite: Il Cinema was shut on a fresh account
  // and could not be opened with the content that ships, so the map was not a
  // route to the stories module and only the switcher was. That gap was
  // called deliberate, but a door that never opens is not a gate — see
  // districts.js. The switcher is gone now, and the map is the way in.
  //
  // It is two doors deep since Il Cinema became the third hub: the district
  // opens the cinema, and the cinema opens the readers. Coming back out passes
  // through both — and the readers' back link says "Reading" rather than "All
  // modules", because that is where it now goes.
  it("opens the cinema from Il Cinema, and the graded readers inside it", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /Reading\s+Il Cinema/ }));
    expect(screen.getByRole("heading", { name: "Reading Il Cinema" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Graded readers/ }));
    expect(screen.getByText("Quattro pagine")).toBeInTheDocument();

    await user.click(backLink("Reading"));
    expect(screen.getByRole("heading", { name: "Reading Il Cinema" })).toBeInTheDocument();

    await user.click(homeLink());
    expect(screen.getByRole("heading", { name: "Home La Città" })).toBeInTheDocument();
  });

  // The other hall, and the first screen in the app that renders
  // src/data/serial.js — measured content that nothing drew until now.
  it("opens La Serie inside the cinema, and reads an episode", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /Reading\s+Il Cinema/ }));
    await user.click(screen.getByRole("button", { name: /The serial\s+La Serie/ }));
    expect(screen.getByRole("heading", { name: "The serial La Serie" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Read the episode/ }));
    expect(screen.getByRole("heading", { level: 3, name: "Page 1 of 4" })).toBeInTheDocument();

    await user.click(backLink("The serial"));
    await user.click(backLink("Reading"));
    await user.click(homeLink());
    expect(screen.getByRole("heading", { name: "Home La Città" })).toBeInTheDocument();
  });
});

describe("the tab bar", () => {
  const bar = () => screen.getByRole("navigation", { name: "Sections" });
  const tab = (label) => within(bar()).getByRole("button", { name: label });
  const currentTabs = () => within(bar()).getAllByRole("button").filter((b) => b.getAttribute("aria-current") === "page");

  // TWO tabs, written out rather than derived. A comparison against TABS
  // alone passes whatever TABS happens to say, including the four it said
  // before: Words was a second door to a district that is on the map, and
  // Profile was the only door to a place that is not a learning district at
  // all. The derived check stays beside the literal one so the registry and
  // the painted bar cannot drift apart.
  it("is a labelled landmark of two real, named buttons, with the map as the current page", () => {
    render(<App />);

    expect(within(bar()).getAllByRole("button").map((b) => b.textContent)).toEqual(["Home", "Review"]);
    expect(TABS.map((t) => t.label)).toEqual(["Home", "Review"]);
    expect(currentTabs()).toEqual([tab("Home")]);
  });

  it("moves aria-current with the screen, and only ever marks one tab", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(tab("Review"));
    expect(screen.getByRole("heading", { name: "Review La Piazza" })).toBeInTheDocument();
    expect(currentTabs()).toEqual([tab("Review")]);

    await user.click(tab("Home"));
    expect(screen.getByRole("heading", { name: "Home La Città" })).toBeInTheDocument();
    expect(currentTabs()).toEqual([tab("Home")]);
  });

  // A district opened off the map is still in the city, so Città stays the
  // current tab rather than no tab at all.
  it("keeps Città current inside a module opened from the map", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /Grammar\s+Il Cantiere/ }));
    expect(screen.getByText("Regole in tasca")).toBeInTheDocument();
    expect(currentTabs()).toEqual([tab("Home")]);
  });

  // Casa is the one place reached from the map's HEADER rather than from the
  // map, and it is still inside the city, so Home stays current there as
  // well. This is tabFor()'s fallthrough: "casa" is no tab's route now, so it
  // lands on TABS[0] exactly as "officina", "mercato" and "cinema" do.
  it("keeps Home current in Casa, which is reached from the map's header", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Open Profile" }));
    expect(screen.getByRole("heading", { name: "Profile Casa" })).toBeInTheDocument();
    expect(currentTabs()).toEqual([tab("Home")]);
  });

  // The lock rule, on the tab: La Piazza with nothing due is shut on the map,
  // and its tab must neither be disabled nor go nowhere. It opens onto the
  // landing, which says what opens the district.
  it("opens La Piazza's landing from its tab even when nothing is due", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(tab("Review")).not.toBeDisabled();
    expect(tab("Review")).not.toHaveAttribute("aria-disabled");

    await user.click(tab("Review"));
    expect(screen.getByRole("heading", { name: "Review La Piazza" })).toBeInTheDocument();
    expect(screen.getByText("Nothing due")).toBeInTheDocument();
    expect(screen.getByText(/the first ones come back/)).toBeInTheDocument();
    expect(currentTabs()).toEqual([tab("Review")]);
  });

  // Mid-session the bar stays, and a tab leaves the session. Pressing the tab
  // you are already under goes back to its front screen — the screen keeps
  // where it is in its own state, so without App.jsx's remount on every move
  // (the `visit` key) it would stay mid-round.
  //
  // Written against La Piazza now. It used to press Words twice, and could
  // not survive that tab coming off: pressing Home from inside L'Officina
  // unmounts the hub outright, which proves nothing about the remount, so the
  // only tab left that can be pressed while already under it is Review. A due
  // word has to be seeded to get a round at all.
  it("stays on screen mid-session, and a tab press leaves the session", async () => {
    const user = userEvent.setup();
    const level = LEVELS.find((l) => l.id === "A1");
    const key = wordKey(level, level.categories[0], level.categories[0].words[0]);
    localStorage.setItem("italiano:progress:v1", JSON.stringify({ words: { [key]: "learning" }, schedule: {} }));
    render(<App />);

    await user.click(tab("Review"));
    await user.click(screen.getByRole("button", { name: /Start the round/ }));
    expect(screen.getByText("A1 · Vocabulary")).toBeInTheDocument();
    expect(bar()).toBeInTheDocument();

    await user.click(tab("Review"));
    expect(screen.getByRole("heading", { name: "Review La Piazza" })).toBeInTheDocument();
    expect(screen.queryByText("A1 · Vocabulary")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Start the round/ }));
    await user.click(tab("Home"));
    expect(screen.getByRole("heading", { name: "Home La Città" })).toBeInTheDocument();
    expect(screen.queryByText("A1 · Vocabulary")).not.toBeInTheDocument();
  });

  // Focus stays where the press was. The bar is never unmounted by a tab
  // change, so a keyboard learner is not dropped onto the body.
  it("keeps focus on the tab that was pressed", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(tab("Review"));
    expect(tab("Review")).toHaveFocus();
  });
});

// The NavMenu was the one place every module was listed, and it is gone. So
// this is the proof nothing went with it: every MODULES entry, reached from
// the tab bar and the doors on the screens behind it, with no menu anywhere.
// A module added to MODULES without a way in fails the first assertion.
describe("every module is reachable without a menu", () => {
  // All three hubs are reached the same way now — off the map, then the
  // station inside. L'Officina used to be the exception, opened from a tab
  // that was a second door to a district already on the map; that tab is gone
  // (shared/TabBar.jsx), so its benches are two doors in like everything else.
  const OFFICINA = (bench) => async (user) => {
    await user.click(screen.getByRole("button", { name: /Words\s+L'Officina/ }));
    await user.click(screen.getByRole("button", { name: bench }));
  };
  const MAP = (district) => async (user) => {
    await user.click(screen.getByRole("button", { name: district }));
  };
  // Il Mercato is the second hub, so its stalls are two doors in.
  const MERCATO = (stall) => async (user) => {
    await user.click(screen.getByRole("button", { name: /Speaking\s+Il Mercato/ }));
    await user.click(screen.getByRole("button", { name: stall }));
  };
  // And Il Cinema is the third. Same shape again: off the map, then the hall.
  const CINEMA = (hall) => async (user) => {
    await user.click(screen.getByRole("button", { name: /Reading\s+Il Cinema/ }));
    await user.click(screen.getByRole("button", { name: hall }));
  };

  const ROUTES = {
    vocab: [OFFICINA(/Vocabulary/), () => screen.getByText("Parole in viaggio")],
    grammar: [MAP(/Grammar\s+Il Cantiere/), () => screen.getByText("Regole in tasca")],
    conversations: [MERCATO(/Dialogues\s+Dialoghi/), () => screen.getByText("Due parole")],
    scenes: [MERCATO(/Scenes\s+Le Scene/), () => screen.getByRole("heading", { name: "Scenes Le Scene" })],
    stories: [CINEMA(/Graded readers/), () => screen.getByText("Quattro pagine")],
    serial: [CINEMA(/The serial\s+La Serie/), () => screen.getByRole("heading", { name: "The serial La Serie" })],
    mappe: [OFFICINA(/Word patterns\s+Mappatura delle parole/), () => screen.getByRole("heading", { name: "Word patterns Mappatura delle parole" })],
    riserva: [OFFICINA(/Word list\s+La Riserva/), () => screen.getByRole("heading", { name: "Word list La Riserva" })],
    articoli: [OFFICINA(/Articles\s+Gli Articoli/), () => screen.getByRole("heading", { name: "Articles Gli Articoli" })],
    "falsi-amici": [OFFICINA(/False friends\s+Falsi Amici/), () => screen.getByRole("heading", { name: "False friends Falsi Amici" })],
  };

  it("has a route for every module in the registry", () => {
    expect(Object.keys(ROUTES).sort()).toEqual(MODULES.map((m) => m.id).sort());
  });

  it.each(Object.keys(ROUTES))("reaches %s", async (id) => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.queryByRole("button", { name: "Menu" })).not.toBeInTheDocument();

    const [walk, landed] = ROUTES[id];
    await walk(user);
    expect(landed()).toBeInTheDocument();
  });
});
