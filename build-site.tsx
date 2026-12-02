// Production build of the live site (the Paper & Ink design) into site/,
// ready for Cloudflare: `bun run build:site`, then `bun run deploy`.
//
// Writes the page, a content-hashed stylesheet trimmed to this page, icons,
// a web manifest, robots.txt, sitemap.xml, llms.txt, humans.txt, /.well-known/security.txt,
// a 404 page and Cloudflare's _headers file.
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { $ } from "bun";
import { mkdir, rm } from "node:fs/promises";
import paper, { SHOWCASE } from "./src/designs/01-paper";
import { COLOURS, STUDIO, Wordmark } from "./src/brand";

const OUT = "site";
const ORIGIN = "https://machineink.dev";
const TITLE = "Machine Ink";
const DESCRIPTION = `${STUDIO.name}: ${STUDIO.kind.toLowerCase()}, makers of Vox and Vox Avatar.`;
const FONTS = "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&display=swap";

await rm(OUT, { recursive: true, force: true });
await mkdir(`${OUT}/.well-known`, { recursive: true });
await mkdir(`${OUT}/assets`, { recursive: true });
await mkdir(`${OUT}/img`, { recursive: true });
for (const img of ["hero.webp", "hero-640.webp", "project_vox.webp", "project_avatar.webp"]) await Bun.write(`${OUT}/img/${img}`, Bun.file(`public/img/${img}`));

// ---- Script: the three.js intros, content-hashed. The entry picks a scene and
// loads only that scene's chunk; three.js is shared between them. ----
const bundle = await Bun.build({
  entrypoints: [paper.script!],
  outdir: `${OUT}/assets`,
  minify: true,
  target: "browser",
  splitting: true,
  naming: { entry: "intro.[hash].[ext]", chunk: "[name].[hash].[ext]" },
});
if (!bundle.success) throw new AggregateError(bundle.logs, "bundling the intros failed");
const entry = bundle.outputs.find((o) => o.kind === "entry-point")!;
const scriptPath = `/assets/${entry.path.split("/").pop()}`;

// ---- Stylesheet: only the classes this page uses, named by its hash. ----
await $`bunx tailwindcss -c tailwind.config.cjs -i src/styles.css -o ${OUT}/_styles.css --minify`.env({ ...process.env, MI_SITE: "1" }).quiet();
const css = await Bun.file(`${OUT}/_styles.css`).text();
const cssName = `assets/styles.${new Bun.CryptoHasher("sha256").update(css).digest("hex").slice(0, 10)}.css`;
await Bun.write(`${OUT}/${cssName}`, css);
await rm(`${OUT}/_styles.css`);

// ---- Icons: a paper "M" in block cells with the red dot, on ink. ----
const M = ["#   #", "## ##", "# # #", "#   #", "#   #", "#   #", "#   #"];
const mCells = M.flatMap((row, y) => [...row].map((c, x) => (c === "#" ? `<rect x="${1.2 + x}" y="${1.5 + y}" width=".9" height=".9"/>` : ""))).join("");
const iconSvg = (radius: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" rx="${radius}" fill="${COLOURS.ink}"/><g fill="${COLOURS.paper}">${mCells}</g><rect x="6.9" y="6.5" width="1.9" height="1.9" fill="${COLOURS.vermilion}"/></svg>`;
await Bun.write(`${OUT}/favicon.svg`, iconSvg(2));
await Bun.write(`${OUT}/_icon-square.svg`, iconSvg(0)); // full-bleed for platforms that mask their own shape

async function png(svgPath: string, out: string, w: number, h = w) {
  await $`rsvg-convert -w ${w} -h ${h} ${svgPath} -o ${out}`.quiet();
}
await png(`${OUT}/favicon.svg`, `${OUT}/icon-32.png`, 32);
await png(`${OUT}/_icon-square.svg`, `${OUT}/apple-touch-icon.png`, 180);
await png(`${OUT}/_icon-square.svg`, `${OUT}/icon-192.png`, 192);
await png(`${OUT}/_icon-square.svg`, `${OUT}/icon-512.png`, 512);
await rm(`${OUT}/_icon-square.svg`);

// favicon.ico: an ICO container holding the 32 px PNG (every browser reads PNG-in-ICO).
{
  const pngBytes = new Uint8Array(await Bun.file(`${OUT}/icon-32.png`).arrayBuffer());
  const head = new DataView(new ArrayBuffer(22));
  head.setUint16(2, 1, true); // type: icon
  head.setUint16(4, 1, true); // one image
  head.setUint8(6, 32); head.setUint8(7, 32);
  head.setUint16(10, 1, true); head.setUint16(12, 32, true);
  head.setUint32(14, pngBytes.length, true);
  head.setUint32(18, 22, true);
  await Bun.write(`${OUT}/favicon.ico`, new Blob([head.buffer, pngBytes]));
  await rm(`${OUT}/icon-32.png`);
}

// ---- Social card (Open Graph / Twitter): the wordmark on paper. ----
const wordmark = renderToStaticMarkup(<Wordmark cell={COLOURS.ink} gap={0.1} radius={0.06} />).replace("<svg ", '<svg x="120" y="215" width="960" height="200" ');
await Bun.write(`${OUT}/_og.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="${COLOURS.paper}"/>${wordmark}</svg>`);
await png(`${OUT}/_og.svg`, `${OUT}/og.png`, 1200, 630);
await rm(`${OUT}/_og.svg`);

// ---- Pages ----
function doc(body: string, { canonical, robots, script = true }: { canonical?: string; robots?: string; script?: boolean } = {}) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${TITLE}</title>
<meta name="description" content="${DESCRIPTION}">
${robots ? `<meta name="robots" content="${robots}">` : ""}
${canonical ? `<link rel="canonical" href="${canonical}">` : ""}
<meta name="theme-color" content="${COLOURS.paper}">
<meta name="color-scheme" content="light">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${TITLE}">
<meta property="og:title" content="${TITLE}">
<meta property="og:description" content="${DESCRIPTION}">
<meta property="og:url" content="${ORIGIN}/">
<meta property="og:image" content="${ORIGIN}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The Machine Ink block wordmark with its red dot">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="author" href="/humans.txt">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS}">
<link rel="stylesheet" href="/${cssName}">
${script ? `<script type="module" src="${scriptPath}"></script>` : ""}
<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Organization",
    name: STUDIO.name,
    url: `${ORIGIN}/`,
    email: STUDIO.email,
    logo: `${ORIGIN}/icon-512.png`,
  })}</script>
</head>
<body class="${paper.bodyClass}">
${body}
</body>
</html>
`;
}

await Bun.write(`${OUT}/index.html`, doc(renderToStaticMarkup(<paper.Page />), { canonical: `${ORIGIN}/` }));

await Bun.write(
  `${OUT}/404.html`,
  doc(
    renderToStaticMarkup(
      <main className="flex min-h-screen min-h-[100svh] flex-col items-center justify-center gap-8 bg-paper px-4 text-center text-ink">
        <Wordmark className="h-auto w-full max-w-md" />
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-steel">404 · Nothing printed here</p>
        <a href="/" className="text-sm underline decoration-vermilion-500 decoration-2 underline-offset-4">Back to the start</a>
      </main>,
    ),
    { robots: "noindex", script: false },
  ),
);

// ---- Well-known and crawler files ----
const nextYear = new Date();
nextYear.setUTCFullYear(nextYear.getUTCFullYear() + 1);
nextYear.setUTCDate(nextYear.getUTCDate() - 1); // RFC 9116: Expires under a year out

await Bun.write(
  `${OUT}/.well-known/security.txt`,
  `Contact: mailto:${STUDIO.email}
Expires: ${nextYear.toISOString().replace(/\.\d+Z$/, "Z")}
Preferred-Languages: en
Canonical: ${ORIGIN}/.well-known/security.txt
`,
);

// llms.txt (llmstxt.org): a short Markdown guide to the site for language models.
await Bun.write(
  `${OUT}/llms.txt`,
  `# ${STUDIO.name}

> ${STUDIO.name} is an independent ${STUDIO.kind.toLowerCase()}. We make shared worlds built from blocks, live tools for streamers, and the engine work underneath them.

The site at ${ORIGIN}/ is a single page: one of the studio's six intros, chosen at random and drawn live with three.js (Ink Drop, Big Bang, Plotter, Inked, Letterpress and Squid, each building the block wordmark and its red dot), then the studio's projects. Both projects are open source in one repository.

## Projects

${SHOWCASE.map((p) => `- [${p.name}](${p.href}): ${p.kicker}. ${p.body}`).join("\n")}

## Contact

- [Email](mailto:${STUDIO.email}): ${STUDIO.email}
- [security.txt](${ORIGIN}/.well-known/security.txt): how to report a security problem
`,
);

// humans.txt (humanstxt.org): who made the site and with what.
await Bun.write(
  `${OUT}/humans.txt`,
  `/* TEAM */
  Studio: ${STUDIO.name}
  Contact: ${STUDIO.email}
  Site: ${ORIGIN}/
  Code: https://github.com/machineink/machineink.dev

/* THANKS */
  The Vox intro lab, whose six studio intros this page redraws.

/* SITE */
  Last update: ${new Date().toISOString().slice(0, 10)}
  Language: English
  Standards: HTML5, CSS3, WebGL
  Components: Bun, React (rendered at build time), Tailwind CSS, three.js
  Fonts: Instrument Serif, Inter
  Hosting: Cloudflare Workers
`,
);

await Bun.write(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);

await Bun.write(
  `${OUT}/sitemap.xml`,
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${ORIGIN}/</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>
</urlset>
`,
);

await Bun.write(
  `${OUT}/site.webmanifest`,
  JSON.stringify(
    {
      name: STUDIO.name,
      short_name: STUDIO.name,
      description: DESCRIPTION,
      start_url: "/",
      scope: "/",
      display: "browser",
      background_color: COLOURS.paper,
      theme_color: COLOURS.paper,
      icons: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any maskable" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
        { src: "/favicon.svg", sizes: "any", type: "image/svg+xml" },
      ],
    },
    null,
    2,
  ) + "\n",
);

// ---- Cloudflare _headers: security headers everywhere, long cache for hashed CSS. ----
// Scripts only from this origin (the JSON-LD block is data, not script).
// Inline styles are the page's own <style> and animation delays.
const csp = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com",
  "img-src 'self' data:",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

await Bun.write(
  `${OUT}/_headers`,
  `/*
  Content-Security-Policy: ${csp}
  Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()
  Cross-Origin-Opener-Policy: same-origin

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/img/*
  Cache-Control: public, max-age=86400

/.well-known/security.txt
  Content-Type: text/plain; charset=utf-8
`,
);

const files = await Array.fromAsync(new Bun.Glob("**/*").scan({ cwd: OUT, dot: true }));
console.log(`site/ — ${files.length} files`);
for (const f of files.sort()) console.log(`  ${f}  ${(Bun.file(`${OUT}/${f}`).size / 1024).toFixed(1)} KB`);
