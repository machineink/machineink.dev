// Renders every design to static HTML with React + Tremor, then compiles
// Tailwind once over all of them. Output: dist/<slug>/index.html.
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { $ } from "bun";
import { cp, mkdir, rm } from "node:fs/promises";
import { designs, type Design } from "./src/designs";
import { Gallery } from "./src/gallery";

const DIST = "dist";

function page(d: Pick<Design, "title" | "description" | "dark" | "fonts" | "bodyClass">, body: string, root = "../", script = "") {
  const fonts = d.fonts
    ? `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?${d.fonts}&display=swap">`
    : "";
  return `<!doctype html>
<html lang="en"${d.dark ? ' class="dark"' : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${d.title}</title>
<meta name="description" content="${d.description}">
<link rel="icon" href="${root}img/icon.png">
${fonts}
<link rel="stylesheet" href="${root}styles.css">
${script ? `<script type="module" src="${script}"></script>` : ""}
</head>
<body class="${d.bodyClass ?? ""}">
${body}
</body>
</html>
`;
}

await rm(DIST, { recursive: true, force: true });
await mkdir(DIST, { recursive: true });
await cp("public", DIST, { recursive: true });

for (const d of designs) {
  await mkdir(`${DIST}/${d.slug}`, { recursive: true });
  const body = renderToStaticMarkup(<d.Page />);
  let script = "";
  if (d.script) {
    const out = await Bun.build({ entrypoints: [d.script], outdir: `${DIST}/${d.slug}`, minify: true, target: "browser", splitting: true, naming: { entry: "[name].[ext]", chunk: "[name].[hash].[ext]" } });
    if (!out.success) throw new AggregateError(out.logs, `bundling ${d.script} failed`);
    script = `./${out.outputs.find((o) => o.kind === "entry-point")!.path.split("/").pop()}`;
  }
  await Bun.write(`${DIST}/${d.slug}/index.html`, page(d, body, "../", script));
  console.log(`  ${d.slug}/index.html`);
}

await Bun.write(
  `${DIST}/index.html`,
  page(
    {
      title: "Machine Ink — five directions",
      description: "Five design directions for the Machine Ink studio site.",
      dark: false,
      fonts: "family=Inter:wght@400;500;600;800",
      bodyClass: "bg-paper text-ink font-[Inter]",
    },
    renderToStaticMarkup(<Gallery designs={designs} />),
    "./",
  ),
);
console.log("  index.html");

await $`bunx tailwindcss -c tailwind.config.cjs -i src/styles.css -o ${DIST}/styles.css --minify`.quiet();
console.log(`  styles.css (${(Bun.file(`${DIST}/styles.css`).size / 1024).toFixed(0)} KB)`);
