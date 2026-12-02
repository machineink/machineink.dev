// 01 · Paper & Ink — the chosen direction, and the live site at machineink.dev.
// The Ink Drop scene as the hero, then the projects: Vox and Vox Avatar.
import React from "react";
import { A, STUDIO, Style } from "../brand";

const css = `
.p-serif { font-family: "Instrument Serif", Georgia, serif; }
.p-grain { background-color: #f2efe6; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .05 0 0 0 0 .06 0 0 0 0 .08 0 0 0 .07 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }
.p-underline { background: linear-gradient(#e0442c,#e0442c) 0 92%/0 2px no-repeat; transition: background-size .35s; }
.p-underline:hover { background-size: 100% 2px; }
.p-hero { -webkit-mask-image: radial-gradient(ellipse 50% 50% at center, #000 70%, transparent 100%); mask-image: radial-gradient(ellipse 50% 50% at center, #000 70%, transparent 100%); transition: opacity .4s; }
[data-ink-drop-ready] .p-hero { opacity: 0; }
[data-ink-drop] canvas { opacity: 0; transition: opacity .4s; }
[data-ink-drop-ready] canvas { opacity: 1; }
`;

const REPO = "https://github.com/johnbellone/vox.fail";

export const SHOWCASE = [
  {
    name: "Vox",
    kicker: "A world you walk into from a link",
    image: "project_vox.webp",
    alt: "A block character standing in a yard in Vox, in front of a brick house",
    body: "Send a link, and seconds later your friend is standing next to you in a world made of blocks: in a browser tab, no install, no account wall. Vox is one game on the desktop and the web, written in Rust with Bevy. Build together on quarter-metre blocks, step through doorways into other worlds, talk by voice to whoever is nearby, and watch weather roll in over a stormy sea that still holds 60 frames a second on a laptop. Every world keeps a week of history, so nothing you make is ever really lost.",
    href: REPO,
    cta: "Vox on GitHub",
  },
  {
    name: "Vox Avatar",
    kicker: "Your voice, as a block character on stream",
    image: "project_avatar.webp",
    alt: "A block dog character from Vox Avatar, standing in the studio",
    body: "Go live as a block character that moves when you speak. Vox Avatar listens to your microphone and turns it into lip sync, laughter, singing and reactions: no camera, no face tracking, no voice changer. It reads Twitch chat, answers viewers' recorded questions, and drops straight into OBS. And your character is the same one that walks in Vox, so your audience can follow you off the stream and into the world.",
    href: `${REPO}/tree/main/bins/block-avatar`,
    cta: "Vox Avatar on GitHub",
  },
];

function Page() {
  return (
    <div className="p-grain text-ink">
      <Style css={css} />
      {/* Hero: one of the six studio intros, drawn live with three.js (src/client/intro/), mounts on data-ink-drop and
          covers the image once its first frame has rendered. The image (the game's own last frame of
          the intro) is what shows without JavaScript or WebGL, or if the scene fails at any point. */}
      <header data-ink-drop className="relative h-[85vh] h-[85svh] min-h-[420px] w-full overflow-hidden">
        <h1 className="absolute inset-0 flex items-center justify-center px-4 pt-[env(safe-area-inset-top)] sm:px-6">
          <img
            src={`${A}img/hero.webp`}
            srcSet={`${A}img/hero-640.webp 640w, ${A}img/hero.webp 1280w`}
            sizes="(min-width: 1280px) 1280px, 100vw"
            width={1280}
            height={720}
            alt="Machine Ink"
            {...{ fetchpriority: "high" }}
            decoding="async"
            className="p-hero h-auto w-full max-w-6xl"
          />
        </h1>
      </header>

      <main id="projects" className="mx-auto max-w-6xl px-4 pb-[max(5rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-28">
        <h2 className="flex items-center gap-3 border-t border-paper-shade pt-6 font-mono text-xs uppercase tracking-[0.25em] text-steel">
          <span aria-hidden className="inline-block h-2 w-2 bg-vermilion-500" /> Projects
        </h2>
        <div className="mt-10 space-y-20 sm:mt-14 sm:space-y-28">
          {SHOWCASE.map((p, i) => (
            <article key={p.name} className="grid items-center gap-8 md:grid-cols-12 md:gap-12">
              <a
                href={p.href}
                tabIndex={-1}
                aria-hidden
                className={`group block overflow-hidden rounded-sm border border-paper-shade shadow-[0_30px_60px_-35px_rgba(14,17,22,.5)] md:col-span-7 ${i % 2 ? "md:order-2" : ""}`}
              >
                <img
                  src={`${A}img/${p.image}`}
                  alt={p.alt}
                  width={960}
                  height={540}
                  loading="lazy"
                  decoding="async"
                  className="aspect-video w-full bg-ink object-cover transition duration-700 group-hover:scale-[1.03]"
                />
              </a>
              <div className="md:col-span-5">
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-steel">{p.kicker}</p>
                <h3 className="p-serif mt-3 text-5xl leading-none sm:text-6xl">{p.name}</h3>
                <p className="mt-5 leading-relaxed text-steel-dark">{p.body}</p>
                <a href={p.href} className="p-underline mt-6 inline-flex items-center gap-2 py-2 text-sm font-medium">
                  <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 fill-current"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" /></svg>
                  {p.cta} <span aria-hidden>→</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}

export default {
  slug: "paper",
  number: "01",
  name: "Paper & Ink",
  pitch: "Quiet editorial. Paper grain, a serif voice, the block logo builds itself once, then the two projects.",
  preview: "ink_drop",
  title: "Machine Ink — Paper & Ink",
  description: STUDIO.tagline,
  dark: false,
  fonts: "family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600",
  bodyClass: "font-[Inter] antialiased",
  script: "src/client/intro/main.ts",
  Page,
};
