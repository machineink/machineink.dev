// 04 · Inked — comic-book pop. Ben-Day dots, heavy ink outlines, panels, the cast front and centre.
import React from "react";
import { Badge, Callout } from "@tremor/react";
import { A, CAST, FACTS, PROJECTS, STUDIO, Style, Video, Wordmark } from "../brand";

const css = `
.c-head { font-family: "Bangers", Impact, sans-serif; letter-spacing: .04em; }
.c-dots { background-color: #f2efe6; background-image: radial-gradient(rgba(14,17,22,.16) 1.4px, transparent 1.6px); background-size: 12px 12px; }
.c-dots-red { background-color: #e0442c; background-image: radial-gradient(rgba(14,17,22,.25) 1.6px, transparent 1.8px); background-size: 10px 10px; }
.c-panel { border: 4px solid #0e1116; box-shadow: 8px 8px 0 #0e1116; }
:where(.c-panel) { background: #fff; }
.c-panel-hover { transition: transform .15s, box-shadow .15s; }
.c-panel-hover:hover { transform: translate(-3px,-3px) rotate(-.5deg); box-shadow: 12px 12px 0 #0e1116; }
.c-bubble { position: relative; background: #fff; border: 4px solid #0e1116; border-radius: 50% / 45%; }
.c-bubble::after { content: ""; position: absolute; bottom: -26px; left: 22%; border: 14px solid transparent; border-top: 18px solid #0e1116; transform: skewX(-20deg); }
.c-burst { clip-path: polygon(50% 0,61% 28%,92% 12%,74% 40%,100% 50%,74% 60%,92% 88%,61% 72%,50% 100%,39% 72%,8% 88%,26% 60%,0 50%,26% 40%,8% 12%,39% 28%); }
.c-wobble { animation: c-wobble 2.6s ease-in-out infinite; }
@keyframes c-wobble { 50% { transform: rotate(-4deg) scale(1.06); } }
.c-pixel { image-rendering: pixelated; }
`;

const PANELS = [
  { slug: "inked", caption: "Lines first…" },
  { slug: "squid", caption: "…then the squid gets inky…" },
  { slug: "ink_drop", caption: "…and — SPLAT — a studio!" },
];

function Page() {
  return (
    <div className="c-dots min-h-screen overflow-x-hidden text-ink">
      <Style css={css} />
      <header className="border-b-4 border-ink bg-paper">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Wordmark className="h-5 w-auto" />
          <a href={`mailto:${STUDIO.email}`} className="c-head c-panel c-panel-hover bg-vermilion-500 px-4 py-1 text-xl text-white">Hire us!</a>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
        <div className="flex flex-col justify-center lg:col-span-5">
          <div className="c-bubble mi-rise self-start px-8 py-6">
            <p className="font-pixel text-xs leading-6">ISSUE #1 · 2026</p>
          </div>
          <h1 className="c-head mt-10 text-6xl leading-[0.9] sm:text-8xl">
            Worlds made of <span className="text-vermilion-500 [-webkit-text-stroke:2px_#0e1116]">blocks</span>, drawn in ink!
          </h1>
          <p className="mt-6 max-w-md text-lg font-medium">{STUDIO.short}</p>
        </div>
        <div className="relative lg:col-span-7">
          <div className="c-panel rotate-1 overflow-hidden">
            <Video src="inked" label="Machine Ink intro: a comic page floods with colour" className="aspect-video w-full object-cover" />
          </div>
          <div className="c-burst c-wobble c-dots-red absolute -right-3 -top-8 grid h-32 w-32 place-items-center sm:-right-8 sm:h-40 sm:w-40">
            <span className="c-head -rotate-12 text-3xl text-white [-webkit-text-stroke:1.5px_#0e1116] sm:text-4xl">POW!</span>
          </div>
        </div>
      </section>

      <section className="border-y-4 border-ink bg-ink py-12">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 md:grid-cols-3">
          {PANELS.map((p, i) => (
            <figure key={p.slug} className={`c-panel c-panel-hover overflow-hidden ${i === 1 ? "md:-rotate-1" : "md:rotate-1"}`}>
              <figcaption className="c-head border-b-4 border-ink bg-paper-warm px-3 py-1 text-lg">{p.caption}</figcaption>
              <Video src={p.slug} label={p.caption} className="aspect-video w-full object-cover" />
            </figure>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="c-head text-5xl sm:text-6xl">Featuring!</h2>
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          {PROJECTS.map((p) => (
            <article key={p.slug} className="c-panel c-panel-hover p-5">
              <div className="flex items-center justify-between">
                <h3 className="c-head text-4xl">{p.name}</h3>
                <Badge color="vermilion" size="lg">{p.status}</Badge>
              </div>
              <img src={`${A}img/${p.slug === "vox" ? "sea.png" : p.image}`} alt={p.name} className={`mt-4 aspect-video w-full border-4 border-ink ${p.slug === "vox" ? "object-cover" : "c-pixel object-contain bg-paper-warm p-6"}`} loading="lazy" />
              <p className="mt-4 text-xl font-bold">{p.line}</p>
              <p className="mt-2">{p.body}</p>
            </article>
          ))}
        </div>
        <Callout title="Fun fact!" color="vermilion" className="c-panel mt-10 !rounded-none !border-ink">
          {FACTS.map((f) => `${f.value} — ${f.label.toLowerCase()}`).join(" · ")}.
        </Callout>
      </section>

      <section className="border-t-4 border-ink bg-paper-warm py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="c-head text-5xl sm:text-6xl">The cast</h2>
          <p className="mt-2 font-medium">Sixty-five block characters and counting. Here are a few regulars.</p>
          <div className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-4">
            {CAST.map((c, i) => (
              <figure key={c} className={`c-panel c-panel-hover bg-white p-3 ${i % 2 ? "rotate-1" : "-rotate-1"}`}>
                <img src={`${A}img/portrait_${c}.png`} alt={c.replace(/_/g, " ")} className="c-pixel aspect-square w-full object-contain" loading="lazy" />
                <figcaption className="font-pixel mt-3 text-center text-[9px] uppercase">{c.replace("cat_", "").replace(/_/g, " ")}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <footer className="c-dots-red border-t-4 border-ink py-16">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6">
          <div className="c-panel inline-block w-full max-w-xl px-6 py-5 sm:px-8 sm:py-6">
            <Wordmark className="h-auto w-full" animate />
          </div>
          <p className="c-head mt-8 text-4xl text-white [-webkit-text-stroke:1.5px_#0e1116]">To be continued…</p>
          <a href={`mailto:${STUDIO.email}`} className="font-pixel mt-4 inline-block text-xs text-ink underline">{STUDIO.email}</a>
        </div>
      </footer>
    </div>
  );
}

export default {
  slug: "inked",
  number: "04",
  name: "Inked",
  pitch: "Comic-book pop. Ben-Day dots, heavy outlines, a three-panel intro strip, the block cast.",
  preview: "inked",
  title: "Machine Ink — Inked",
  description: STUDIO.tagline,
  dark: false,
  fonts: "family=Bangers&family=Inter:wght@500;700",
  bodyClass: "font-[Inter] antialiased",
  Page,
};
