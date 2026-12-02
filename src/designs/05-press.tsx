// 05 · Press — Swiss print poster. The block wordmark is the hero, set edge to edge;
// a strict numbered grid; all six intro candidates as a reel.
import React from "react";
import { Card, Badge, Text, Grid } from "@tremor/react";
import { A, Dot, FACTS, INTROS, PROJECTS, STUDIO, Style, Video, Wordmark } from "../brand";

const css = `
.s-display { font-family: "Archivo Black", "Arial Black", sans-serif; }
.s-body { font-family: "Inter Tight", Inter, sans-serif; }
.s-marquee { animation: s-marquee 28s linear infinite; }
@keyframes s-marquee { to { transform: translateX(-50%); } }
.s-press { animation: s-press 1s cubic-bezier(.7,0,.2,1) both; transform-origin: top; }
@keyframes s-press { 0% { transform: translateY(-110%); } 55% { transform: translateY(0); } 62% { transform: translateY(-2%); } 100% { transform: none; } }
`;

function Num({ n, label }: { n: string; label: string }) {
  return (
    <div className="flex items-baseline gap-4 border-t-4 border-ink pt-3">
      <span className="s-display text-sm">{n}</span>
      <span className="text-xs uppercase tracking-[0.2em]">{label}</span>
    </div>
  );
}

function Page() {
  const marquee = `${STUDIO.kind} — Vox — Block Avatar — Rust & Bevy — Made in 2026 — `;
  return (
    <div className="s-body min-h-screen bg-paper text-ink">
      <Style css={css} />

      <header className="mx-auto grid max-w-[1400px] grid-cols-2 gap-4 px-4 py-5 text-xs uppercase tracking-[0.2em] sm:grid-cols-4 sm:px-6">
        <span className="flex items-center gap-2"><Dot /> Machine Ink</span>
        <span className="hidden sm:block">Software / Games</span>
        <span className="hidden sm:block">Est. 2026</span>
        <a href={`mailto:${STUDIO.email}`} className="text-right hover:text-vermilion-500">Contact ↗</a>
      </header>

      <section className="overflow-hidden px-4 pb-10 pt-6 sm:px-6">
        <div className="s-press mx-auto max-w-[1400px]">
          <Wordmark className="w-full text-ink" animate stagger={0.008} gap={0.06} radius={0} />
        </div>
        <div className="mx-auto mt-10 grid max-w-[1400px] gap-8 md:grid-cols-12">
          <h1 className="s-display text-3xl leading-[1.05] sm:text-5xl md:col-span-8">{STUDIO.tagline}</h1>
          <p className="self-end text-base leading-relaxed md:col-span-4">{STUDIO.short}</p>
        </div>
      </section>

      <div className="overflow-hidden border-y-4 border-ink bg-vermilion-500 py-3 text-paper">
        <div className="s-marquee s-display flex w-max whitespace-nowrap text-2xl uppercase">
          <span>{marquee.repeat(3)}</span><span>{marquee.repeat(3)}</span>
        </div>
      </div>

      <section className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6">
        <Num n="01" label="Work" />
        <div className="mt-8 grid gap-10 md:grid-cols-2">
          {PROJECTS.map((p) => (
            <a key={p.slug} href={p.url} className="group block">
              <div className="aspect-[4/3] overflow-hidden bg-ink">
                <img src={`${A}img/${p.slug === "vox" ? "void.png" : p.image}`} alt={p.name} className={`h-full w-full transition duration-500 group-hover:scale-105 ${p.slug === "vox" ? "object-cover" : "object-contain p-16 [image-rendering:pixelated]"}`} loading="lazy" />
              </div>
              <div className="mt-4 flex items-start justify-between gap-4">
                <h2 className="s-display text-5xl uppercase sm:text-6xl">{p.name}</h2>
                <Badge color="zinc">{p.status}</Badge>
              </div>
              <p className="mt-2 text-lg">{p.line}</p>
            </a>
          ))}
        </div>
      </section>

      <section className="bg-ink py-16 text-paper">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="flex items-baseline gap-4 border-t-4 border-paper pt-3">
            <span className="s-display text-sm">02</span>
            <span className="text-xs uppercase tracking-[0.2em]">Six ways to say hello — the studio intro candidates</span>
          </div>
          <Grid numItems={1} numItemsSm={2} numItemsLg={3} className="mt-8 gap-6">
            {INTROS.map((it, i) => (
              <Card key={it.slug} className="!rounded-none !bg-ink-soft !p-0 !ring-0">
                <Video src={it.slug} label={`${it.name} intro`} className="aspect-video w-full object-cover" />
                <div className="p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="s-display text-xl uppercase">{String(i + 1).padStart(2, "0")} {it.name}</h3>
                    {i === 0 && <Badge color="vermilion" size="xs">Shipping</Badge>}
                  </div>
                  <Text className="mt-1 !text-paper/60">{it.note}</Text>
                </div>
              </Card>
            ))}
          </Grid>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-4 py-16 sm:px-6">
        <Num n="03" label="Numbers" />
        <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
          {FACTS.map((f) => (
            <div key={f.label}>
              <p className="s-display text-6xl sm:text-7xl">{f.value}</p>
              <p className="mt-2 max-w-[16rem] text-sm">{f.label}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="mx-auto max-w-[1400px] px-4 pb-10 sm:px-6">
        <Num n="04" label="Contact" />
        <a href={`mailto:${STUDIO.email}`} className="s-display mt-6 block break-all text-4xl uppercase hover:text-vermilion-500 sm:text-7xl lg:text-8xl">{STUDIO.email}</a>
        <div className="mt-16 flex items-center justify-between text-xs uppercase tracking-[0.2em]">
          <span>© 2026 Machine Ink</span><span className="flex items-center gap-2">Ends with a dot <Dot /></span>
        </div>
      </footer>
    </div>
  );
}

export default {
  slug: "press",
  number: "05",
  name: "Press",
  pitch: "Swiss print poster. The block wordmark edge to edge, a numbered grid, all six intros as a reel.",
  preview: "letterpress",
  title: "Machine Ink — Press",
  description: STUDIO.tagline,
  dark: false,
  fonts: "family=Archivo+Black&family=Inter+Tight:wght@400;500;600",
  bodyClass: "antialiased",
  Page,
};
