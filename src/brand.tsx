// Shared brand pieces and copy for every Machine Ink mockup.
// Colours, the 5 × 7 block font and the red dot come from vox.fail's
// bins/vox-client/src/intro/mod.rs, so the site matches the game's intro.
import React from "react";
import { wordmarkCells } from "./glyphs";

export const COLOURS = {
  ink: "#0e1116",
  paper: "#f2efe6",
  steel: "#757d87",
  vermilion: "#e0442c",
};

// Assets live at the dist root; each design is one folder down.
export const A = "../";

type WordmarkProps = {
  text?: string;
  cell?: string;
  dot?: string;
  animate?: boolean;
  /** Seconds between cells when animating. */
  stagger?: number;
  gap?: number;
  radius?: number;
  className?: string;
  title?: string;
};

/** The Machine Ink block wordmark plus its red full stop, as crisp SVG. */
export function Wordmark({
  text = "MACHINE INK",
  cell = "currentColor",
  dot = COLOURS.vermilion,
  animate = false,
  stagger = 0.012,
  gap = 0.08,
  radius = 0.04,
  className = "",
  title = "Machine Ink",
}: WordmarkProps) {
  const { cells, width } = wordmarkCells(text);
  const total = width + 3; // one empty column, then the 2 × 2 dot
  const s = 1 - gap;
  // Seeded shuffle so the build order looks scattered but is the same every build.
  const order = cells.map((_, i) => ((i * 7919) % cells.length) / cells.length);
  return (
    <svg viewBox={`0 0 ${total} 7`} className={className} role="img" aria-label={title} shapeRendering="crispEdges">
      <title>{title}</title>
      {cells.map((c, i) => (
        <rect
          key={i}
          x={c.x + gap / 2}
          y={c.y + gap / 2}
          width={s}
          height={s}
          rx={radius}
          fill={cell}
          className={animate ? "mi-cell" : undefined}
          style={animate ? { animationDelay: `${(order[i] * cells.length * stagger).toFixed(3)}s` } : undefined}
        />
      ))}
      <rect
        x={width + 1 + gap / 2}
        y={5 + gap / 2}
        width={2 - gap}
        height={2 - gap}
        rx={radius * 2}
        fill={dot}
        className={animate ? "mi-dot" : undefined}
        style={animate ? { animationDelay: `${(cells.length * stagger + 0.25).toFixed(2)}s` } : undefined}
      />
    </svg>
  );
}

/** The 2 × 2 red dot on its own, for bullets and marks. */
export function Dot({ className = "h-2 w-2" }: { className?: string }) {
  return <span aria-hidden className={`inline-block bg-vermilion-500 ${className}`} />;
}

/**
 * Autoplaying muted video. React's server renderer drops the `muted` attribute,
 * which browsers need before they will autoplay, so the tag is written by hand.
 */
export function Video({ src, poster, className = "", label, root = A }: { src: string; poster?: string; className?: string; label: string; root?: string }) {
  const html = `<video class="${className}" src="${root}media/${src}.mp4"${poster ? ` poster="${poster}"` : ""} autoplay muted loop playsinline preload="auto" aria-label="${label}"></video>`;
  return <div className="contents" dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Inline per-design CSS. */
export function Style({ css }: { css: string }) {
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}

// ---- Copy ---------------------------------------------------------------
// Facts are from vox.fail's README and docs/design/studio-intro.md.
// Taglines and the contact address are placeholders for review.

export const STUDIO = {
  name: "Machine Ink",
  kind: "Software & game development studio",
  email: "hello@machineink.dev",
  tagline: "We build worlds out of blocks — and the machines that draw them.",
  short: "An independent software and game studio. We make shared worlds, live tools for streamers, and the engine work underneath them.",
};

export const PROJECTS = [
  {
    slug: "vox",
    name: "Vox",
    status: "Live · v0.3.0",
    line: "A shared world made of blocks that you walk into from a link.",
    body: "Share a link and the person you send it to is standing next to you seconds later — in a browser tab, no install. The same game runs on the desktop, built from one codebase in Rust with the Bevy engine.",
    url: "https://vox.fail",
    image: "yard.png",
  },
  {
    slug: "avatar",
    name: "Block Avatar",
    status: "Desktop app",
    line: "Your voice, as a moving block character on stream.",
    body: "Lip sync, laughter, singing and reactions driven from your microphone. It takes Twitch chat and viewer questions, shows in OBS, and its characters are the same ones that walk in Vox.",
    url: "https://vox.fail",
    image: "portrait_cat_painter.png",
  },
];

export const FACTS = [
  { value: "0.25 m", label: "Block size — small blocks, real detail" },
  { value: "60 fps", label: "Stormy sea on a laptop's built-in graphics" },
  { value: "9", label: "Kinds of generated land, sea to tundra" },
  { value: "65", label: "Block characters in the cast" },
];

export const WORLDS = [
  { name: "The Void", image: "void.png" },
  { name: "The Yard", image: "yard.png" },
  { name: "Floating Islands", image: "islands.png" },
  { name: "The Dark Sea", image: "sea.png" },
  { name: "Orbit", image: "orbit.png" },
];

export const INTROS = [
  { slug: "ink_drop", name: "Ink Drop", note: "A drop of ink splashes into the wordmark. The one that ships." },
  { slug: "big_bang", name: "Big Bang", note: "The universe bursts from the point that ends the logo." },
  { slug: "plotter", name: "Plotter", note: "A steel pen plotter prints the word, row by row." },
  { slug: "inked", name: "Inked", note: "A comic page drawn in line, then flooded with colour." },
  { slug: "letterpress", name: "Letterpress", note: "A press drops; the word is left on paper." },
  { slug: "squid", name: "Squid", note: "A mechanical squid inks the name. Mascot, maybe." },
];

export const CAST = ["cat_astronaut", "cat_detective", "cat_wizard", "cat_knight", "capybara", "dog", "brain", "cat_painter"];

export const STACK = ["Rust", "Bevy", "WGSL shaders", "WebAssembly", "Bun", "TypeScript"];
