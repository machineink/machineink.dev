// 02 · Big Bang — dark, cosmic, glowing. The universe bursts from the point that ends the logo.
import React from "react";
import { Card, CategoryBar, Metric, Text, Title, Badge, Legend } from "@tremor/react";
import { A, FACTS, PROJECTS, STUDIO, Style, Video, WORLDS, Wordmark } from "../brand";

// Deterministic starfield: three layers of box-shadow stars.
function stars(n: number, seed: number) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: n }, () => `${Math.round(r() * 2000)}px ${Math.round(r() * 2000)}px rgba(242,239,230,${(0.3 + r() * 0.7).toFixed(2)})`).join(",");
}

const css = `
.b-font { font-family: "Space Grotesk", system-ui, sans-serif; }
.b-stars, .b-stars2 { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
.b-stars::before, .b-stars2::before { content: ""; position: absolute; width: 1px; height: 1px; top: 0; left: 0; }
.b-stars::before { box-shadow: ${stars(220, 7)}; animation: b-drift 140s linear infinite; }
.b-stars2::before { width: 2px; height: 2px; border-radius: 9999px; box-shadow: ${stars(60, 13)}; animation: b-drift 90s linear infinite; }
@keyframes b-drift { to { transform: translateY(-1000px); } }
.b-glow { text-shadow: 0 0 24px rgba(242,239,230,.45), 0 0 80px rgba(224,68,44,.35); }
.b-ember { box-shadow: 0 0 12px 4px rgba(224,68,44,.9), 0 0 60px 20px rgba(224,68,44,.35); animation: b-pulse 2.4s ease-in-out infinite; }
@keyframes b-pulse { 50% { box-shadow: 0 0 18px 6px rgba(224,68,44,1), 0 0 90px 30px rgba(224,68,44,.45); } }
.b-card { background: linear-gradient(180deg, rgba(26,31,39,.75), rgba(14,17,22,.75)); backdrop-filter: blur(8px); }
.b-card:hover { box-shadow: 0 0 0 1px rgba(224,68,44,.5), 0 20px 60px -20px rgba(224,68,44,.45); }
.b-marquee { animation: b-marquee 60s linear infinite; }
@keyframes b-marquee { to { transform: translateX(-50%); } }
.b-wordmark { filter: drop-shadow(0 0 6px rgba(242,239,230,.6)) drop-shadow(0 0 30px rgba(224,68,44,.35)); }
`;

const TIMELINE = [
  { label: "Black", s: 0.4, color: "zinc" },
  { label: "Expansion", s: 1.2, color: "orange" },
  { label: "Galaxies", s: 1.2, color: "vermilion" },
  { label: "Wordmark", s: 1.0, color: "stone" },
  { label: "Ember → dot", s: 0.4, color: "red" },
  { label: "Hold", s: 0.8, color: "slate" },
] as const;

function Page() {
  return (
    <div className="b-font relative min-h-screen overflow-x-hidden bg-black text-paper">
      <Style css={css} />
      <div className="b-stars" /><div className="b-stars2" />

      <section className="relative flex min-h-[100svh] flex-col">
        <Video src="big_bang" label="Machine Ink intro: the Big Bang" className="absolute inset-0 h-full w-full object-cover opacity-90" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,black_85%)]" />
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black via-black/60 to-transparent" />
        <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-6 sm:px-6">
          <Wordmark className="h-4 w-auto text-paper" />
          <a href={`mailto:${STUDIO.email}`} className="rounded-full border border-paper/20 px-4 py-2 text-sm backdrop-blur transition hover:border-vermilion-500 hover:text-vermilion-400">Contact</a>
        </header>
        <div className="relative z-10 mx-auto mt-auto w-full max-w-7xl px-4 pb-16 sm:px-6 sm:pb-24">
          <p className="mi-rise flex items-center gap-3 text-sm uppercase tracking-[0.3em] text-paper/60"><span className="b-ember inline-block h-2 w-2 rounded-full bg-vermilion-500" /> {STUDIO.kind}</p>
          <h1 className="b-glow mi-rise mt-5 max-w-4xl text-5xl font-bold leading-[0.95] tracking-tight sm:text-7xl lg:text-8xl" style={{ animationDelay: ".15s" }}>
            Everything starts from a single point.
          </h1>
          <p className="mi-rise mt-6 max-w-xl text-lg text-paper/70" style={{ animationDelay: ".3s" }}>{STUDIO.short}</p>
        </div>
      </section>

      <section className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <p className="text-sm uppercase tracking-[0.3em] text-vermilion-400">What we've made</p>
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {PROJECTS.map((p) => (
            <a key={p.slug} href={p.url} className="b-card group block overflow-hidden rounded-2xl border border-white/10 transition">
              <div className="relative aspect-[16/9] overflow-hidden bg-ink-deep">
                <img src={`${A}img/${p.slug === "vox" ? "orbit.png" : p.image}`} alt={p.name} className={`h-full w-full transition duration-700 group-hover:scale-105 ${p.slug === "vox" ? "object-cover" : "object-contain p-10 [image-rendering:pixelated]"}`} />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent" />
              </div>
              <div className="p-6">
                <div className="flex items-center gap-3"><h2 className="text-3xl font-bold">{p.name}</h2><Badge color="vermilion">{p.status}</Badge></div>
                <p className="mt-2 text-paper/80">{p.line}</p>
                <p className="mt-2 text-sm text-paper/50">{p.body}</p>
              </div>
            </a>
          ))}
        </div>
      </section>

      <section className="relative mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FACTS.map((f) => (
            <Card key={f.label} className="b-card !rounded-2xl !ring-white/10">
              <Metric className="b-glow">{f.value}</Metric>
              <Text className="mt-2">{f.label}</Text>
            </Card>
          ))}
        </div>
        <Card className="b-card mt-4 !rounded-2xl !ring-white/10">
          <Title>Anatomy of five seconds</Title>
          <Text>The studio intro, drawn live by the engine every launch — no video file, nothing on disk.</Text>
          <CategoryBar className="mt-6" values={TIMELINE.map((t) => t.s)} colors={TIMELINE.map((t) => t.color)} markerValue={4.2} showLabels={false} />
          <Legend className="mt-4" categories={TIMELINE.map((t) => `${t.label} · ${t.s}s`)} colors={TIMELINE.map((t) => t.color)} />
        </Card>
      </section>

      <section className="relative overflow-hidden py-12">
        <div className="b-marquee flex w-max gap-4 [mask-image:linear-gradient(90deg,transparent,black_15%,black_85%,transparent)]">
          {[...WORLDS, ...WORLDS].map((w, i) => (
            <img key={i} src={`${A}img/${w.image}`} alt={w.name} className="aspect-video w-80 shrink-0 rounded-xl object-cover opacity-70 transition hover:opacity-100" loading="lazy" />
          ))}
        </div>
      </section>

      <footer className="relative mx-auto max-w-7xl px-4 py-24 text-center sm:px-6">
        <Wordmark className="b-wordmark mx-auto h-auto w-full max-w-2xl text-paper" animate />
        <a href={`mailto:${STUDIO.email}`} className="mt-10 inline-block text-xl text-paper/70 transition hover:text-vermilion-400">{STUDIO.email}</a>
        <p className="mt-10 text-xs text-paper/30">© 2026 Machine Ink</p>
      </footer>
    </div>
  );
}

export default {
  slug: "big-bang",
  number: "02",
  name: "Big Bang",
  pitch: "Dark and cosmic. Starfields, bloom and a glowing ember for the dot.",
  preview: "big_bang",
  title: "Machine Ink — Big Bang",
  description: STUDIO.tagline,
  dark: true,
  fonts: "family=Space+Grotesk:wght@400;500;700",
  bodyClass: "bg-black antialiased",
  Page,
};
