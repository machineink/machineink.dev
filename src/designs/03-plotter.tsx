// 03 · Plotter — a technical drawing. Graph paper, dimension lines, a title block, mono type.
import React from "react";
import { Card, BarList, Tracker, Text, Title, List, ListItem, Flex, Badge } from "@tremor/react";
import { A, PROJECTS, STACK, STUDIO, Style, Video, Wordmark } from "../brand";

const css = `
.t-mono { font-family: "JetBrains Mono", ui-monospace, monospace; }
.t-grid {
  background-color: #f2efe6;
  background-image:
    linear-gradient(rgba(117,125,135,.22) 1px, transparent 1px),
    linear-gradient(90deg, rgba(117,125,135,.22) 1px, transparent 1px),
    linear-gradient(rgba(117,125,135,.1) 1px, transparent 1px),
    linear-gradient(90deg, rgba(117,125,135,.1) 1px, transparent 1px);
  background-size: 120px 120px, 120px 120px, 24px 24px, 24px 24px;
}
.t-frame { position: relative; }
.t-frame::before, .t-frame::after { content: ""; position: absolute; width: 22px; height: 22px; border-color: #0e1116; }
.t-frame::before { top: -10px; left: -10px; border-top: 2px solid; border-left: 2px solid; }
.t-frame::after { bottom: -10px; right: -10px; border-bottom: 2px solid; border-right: 2px solid; }
.t-dim { display: flex; align-items: center; gap: 8px; }
.t-dim::before, .t-dim::after { content: ""; flex: 1; height: 1px; background: #757d87; }
.t-pen { animation: t-pen 3.2s steps(28) infinite; }
@keyframes t-pen { 0% { left: 0 } 50% { left: calc(100% - 10px) } 100% { left: 0 } }
.t-draw { stroke-dasharray: 1600; stroke-dashoffset: 1600; animation: t-draw 3s ease forwards .3s; }
@keyframes t-draw { to { stroke-dashoffset: 0; } }
`;

const passes = [
  ...Array.from({ length: 7 }, (_, i) => ({ color: "stone", tooltip: `Pass ${i + 1} · row ${i + 1} of the word` })),
  { color: "vermilion", tooltip: "The dot · VERMILION cap dips once more" },
  { color: "zinc", tooltip: "Carriage parks · knock" },
];

function Page() {
  return (
    <div className="t-grid t-mono min-h-screen text-ink">
      <Style css={css} />
      <header className="border-b-2 border-ink bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 text-xs sm:px-6">
          <Wordmark className="h-5 w-auto" />
          <nav className="flex gap-5 uppercase tracking-widest">
            <a href="#spec" className="hover:text-vermilion-500">[Spec]</a>
            <a href="#work" className="hover:text-vermilion-500">[Work]</a>
            <a href="#contact" className="hover:text-vermilion-500">[Contact]</a>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div className="grid items-end gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs uppercase tracking-[0.3em] text-steel">DWG MI-001 · Rev 0.3.0</p>
            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
              Precision tools for<br />playful worlds<span className="text-vermilion-500">.</span>
            </h1>
          </div>
          <p className="text-sm leading-relaxed text-steel-dark lg:col-span-5">{STUDIO.short}</p>
        </div>

        <div className="t-frame mt-12 border-2 border-ink bg-paper">
          <Video src="plotter" label="Machine Ink intro: a pen plotter prints the wordmark" className="aspect-video w-full object-cover" />
          <div className="relative h-2 border-t-2 border-ink bg-paper-warm"><span className="t-pen absolute top-0 h-full w-2.5 bg-vermilion-500" /></div>
        </div>
        <div className="t-dim mt-4 text-[11px] text-steel">65 × 7 cells · 16.25 m · block 0.25 m</div>
      </section>

      <section id="spec" className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="!rounded-none !ring-2 !ring-ink">
            <Title className="!font-mono">Print sequence</Title>
            <Text className="!font-mono">How the intro's plotter lays the wordmark: seven serpentine passes, then the dot.</Text>
            <Tracker data={passes} className="mt-6 h-10" />
            <Flex className="mt-2 text-[11px] text-steel"><span>0.2 s</span><span>3.4 s</span></Flex>
          </Card>
          <Card className="!rounded-none !ring-2 !ring-ink">
            <Title className="!font-mono">Draw distance</Title>
            <Text className="!font-mono">Block-by-block detail, in metres, before the far-land rings take over.</Text>
            <BarList className="mt-6" color="vermilion" data={[{ name: "Desktop", value: 128 }, { name: "Browser", value: 64 }]} valueFormatter={(v: number) => `${v} m`} />
          </Card>
          <Card className="!rounded-none !ring-2 !ring-ink">
            <Title className="!font-mono">Bill of materials</Title>
            <List className="mt-4">
              {STACK.map((s, i) => (
                <ListItem key={s}><span>{String(i + 1).padStart(2, "0")} — {s}</span><span className="text-steel">✓</span></ListItem>
              ))}
            </List>
          </Card>
        </div>
      </section>

      <section id="work" className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <h2 className="text-xs uppercase tracking-[0.3em] text-steel">Section B — Output</h2>
        <div className="mt-6 grid gap-0 border-2 border-ink lg:grid-cols-2">
          {PROJECTS.map((p, i) => (
            <article key={p.slug} className={`bg-paper p-6 ${i === 0 ? "border-b-2 border-ink lg:border-b-0 lg:border-r-2" : ""}`}>
              <Flex>
                <h3 className="text-2xl font-bold">{p.name}</h3>
                <Badge color="zinc" className="!font-mono">{p.status}</Badge>
              </Flex>
              <img src={`${A}img/${p.slug === "vox" ? "islands.png" : p.image}`} alt={p.name} className={`mt-4 aspect-video w-full border border-steel/40 ${p.slug === "vox" ? "object-cover grayscale transition duration-500 hover:grayscale-0" : "object-contain bg-paper-warm p-6 [image-rendering:pixelated]"}`} loading="lazy" />
              <p className="mt-4 font-semibold">{p.line}</p>
              <p className="mt-2 text-sm leading-relaxed text-steel-dark">{p.body}</p>
            </article>
          ))}
        </div>
      </section>

      <footer id="contact" className="mx-auto mt-20 max-w-7xl px-4 pb-16 sm:px-6">
        {/* Title block, as on a drawing sheet */}
        <div className="grid border-2 border-ink bg-paper text-xs sm:grid-cols-4">
          <div className="border-b-2 border-ink p-4 sm:col-span-2 sm:row-span-2 sm:border-b-0 sm:border-r-2">
            <svg viewBox="0 0 400 60" className="h-12 w-full" aria-hidden>
              <path className="t-draw" d="M0 50 H60 V10 H120 V50 H180 V10 H240 V50 H300 V10 H360 V50 H400" fill="none" stroke="#0e1116" strokeWidth="2" />
            </svg>
            <Wordmark className="mt-4 h-8 w-auto" animate />
          </div>
          <div className="border-b-2 border-ink p-4 sm:border-r-2"><span className="text-steel">CLIENT</span><br />Anyone building worlds</div>
          <div className="border-b-2 border-ink p-4"><span className="text-steel">DATE</span><br />2026</div>
          <div className="border-b-2 border-ink p-4 sm:border-b-0 sm:border-r-2"><span className="text-steel">CONTACT</span><br /><a className="underline decoration-vermilion-500 decoration-2 underline-offset-4" href={`mailto:${STUDIO.email}`}>{STUDIO.email}</a></div>
          <div className="p-4"><span className="text-steel">SHEET</span><br />1 of 1</div>
        </div>
      </footer>
    </div>
  );
}

export default {
  slug: "plotter",
  number: "03",
  name: "Plotter",
  pitch: "A technical drawing. Graph paper, dimension lines, a drawing title block, mono type.",
  preview: "plotter",
  title: "Machine Ink — Plotter",
  description: STUDIO.tagline,
  dark: false,
  fonts: "family=JetBrains+Mono:wght@400;600;700",
  bodyClass: "antialiased",
  Page,
};
