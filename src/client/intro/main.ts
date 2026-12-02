// Picks one of the six studio intros at random on every visit, loads only that
// scene (each is its own chunk), and plays it once in [data-ink-drop].
// ?intro=<name> forces one, for review: ink-drop, big-bang, plotter, inked,
// letterpress, squid. &t=<seconds> shows that one frame, still.
import { giveUp, play, type IntroScene } from "./harness";

const SCENES: Record<string, () => Promise<{ default: IntroScene }>> = {
  "ink-drop": () => import("./scenes/ink-drop"),
  squid: () => import("./scenes/squid"),
  "big-bang": () => import("./scenes/big-bang"),
  plotter: () => import("./scenes/plotter"),
  letterpress: () => import("./scenes/letterpress"),
  inked: () => import("./scenes/inked"),
};

const host = document.querySelector<HTMLElement>("[data-ink-drop]");
if (host) {
  const names = Object.keys(SCENES);
  const query = new URLSearchParams(location.search);
  const asked = query.get("intro");
  const at = query.has("t") ? Number(query.get("t")) : undefined;
  const name = asked && asked in SCENES ? asked : names[Math.floor(Math.random() * names.length)];
  SCENES[name]()
    .then((m) => play(host, m.default, at))
    .catch((e) => giveUp(host, e));
}
