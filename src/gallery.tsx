import React from "react";
import { Badge } from "@tremor/react";
import { Video, Wordmark, Dot } from "./brand";
import type { Design } from "./designs";

export function Gallery({ designs }: { designs: Design[] }) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <Wordmark className="h-8 w-auto text-ink sm:h-10" animate />
      <h1 className="mt-10 text-3xl font-extrabold tracking-tight sm:text-5xl">Five directions for the studio site</h1>
      <p className="mt-3 max-w-2xl text-steel-dark">
        Static mockups built with Bun, Tailwind and Tremor. Each one leads with a different studio intro recorded by the vox.fail intro lab,
        and uses the brand's four colours: ink, paper, steel and the vermilion dot.
      </p>
      <ol className="mt-12 grid gap-6 sm:grid-cols-2">
        {designs.map((d) => (
          <li key={d.slug}>
            <a href={`./${d.slug}/`} className="group block overflow-hidden rounded-xl border border-paper-shade bg-white/60 transition hover:-translate-y-1 hover:shadow-xl">
              <div className="aspect-video overflow-hidden bg-ink">
                <Video root="./" src={d.preview} label={`${d.name} preview`} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              </div>
              <div className="flex items-start justify-between gap-4 p-5">
                <div>
                  <p className="font-mono text-xs text-steel">{d.number}</p>
                  <h2 className="mt-1 text-xl font-bold">{d.name}</h2>
                  <p className="mt-1 text-sm text-steel-dark">{d.pitch}</p>
                </div>
                <Badge color={d.dark ? "zinc" : "stone"}>{d.dark ? "Dark" : "Light"}</Badge>
              </div>
            </a>
          </li>
        ))}
      </ol>
      <p className="mt-16 flex items-center gap-2 text-xs text-steel"><Dot /> Copy is draft; facts are from the vox.fail README.</p>
    </main>
  );
}
