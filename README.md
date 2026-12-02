# Machine Ink — site mockups

Five static design directions for the Machine Ink studio site.

- **Bun** runs the build and the preview server.
- **React + Tremor** components are rendered to plain static HTML at build time (`react-dom/server`), so the output has no JavaScript.
- **Tailwind CSS 3** compiles one shared `styles.css` (Tremor v3 needs Tailwind 3).

```sh
bun install
bun run build    # writes dist/
bun run serve    # http://localhost:4173 (PORT to change)
```

| # | Folder | Direction | Hero intro |
|---|--------|-----------|------------|
| 01 | `dist/paper/` | Paper & Ink — quiet editorial, serif | Ink Drop |
| 02 | `dist/big-bang/` | Big Bang — dark, cosmic, glow | Big Bang |
| 03 | `dist/plotter/` | Plotter — technical drawing, mono | Plotter |
| 04 | `dist/inked/` | Inked — comic book, halftone | Inked / Squid / Ink Drop |
| 05 | `dist/press/` | Press — Swiss poster, giant wordmark | all six |

## Where things come from

All from the vox.fail repo:

- `public/media/*.mp4`, `public/img/*.sheet.png` — `target/intro-lab/` recordings of the six studio intro candidates.
- `public/img/{void,yard,islands,sea,orbit}.png` — `docs/screenshots/`.
- `public/img/portrait_*.png`, `icon.png`, `public/fonts/PressStart2P` — `assets/`.
- Colours and the 5 × 7 block font for the wordmark — `bins/vox-client/src/intro/mod.rs` (`src/brand.tsx` mirrors them).
- Facts — the vox.fail README and `docs/design/studio-intro.md`.

Taglines and `hello@machine.ink` are placeholders.

## Layout

- `src/brand.tsx` — colours, `<Wordmark>` (SVG block wordmark + red dot), `<Video>`, shared copy.
- `src/designs/0N-*.tsx` — one file per design.
- `src/gallery.tsx` — the index page that links all five.
- `build.tsx`, `serve.ts`, `tailwind.config.cjs`.

## The live site (machineink.dev)

The chosen direction, Paper & Ink, is built for production into `site/` and served by
Cloudflare Workers static assets on the `machineink.dev` custom domain.

```sh
bun run build:site     # writes site/
DIR=site bun run serve # preview locally
bunx cf auth login     # once
bun run deploy         # build:site + bunx cf deploy
```

Pushes to `main` on [github.com/machineink/machineink.dev](https://github.com/machineink/machineink.dev)
deploy automatically (`.github/workflows/deploy.yml`); pull requests build and dry-run only.
The workflow needs two repository secrets: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

- **Hero:** `src/client/intro/`. Each visit picks one of the six vox.fail studio intros at random
  (Ink Drop, Big Bang, Plotter, Inked, Letterpress, Squid), rebuilt in three.js, plays it once and
  holds the logo. `harness.ts` owns the renderer, clock, resizing and failure handling; each scene
  in `scenes/` is its own chunk, so a visit downloads only the one it plays. `?intro=<name>` forces
  one. Without JavaScript or WebGL, or if a scene fails, the still image (`public/img/hero.webp`,
  the game's own last frame of Ink Drop) stays; with reduced motion the finished logo shows.
- **Well-known and crawler files:** `/.well-known/security.txt`, `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/humans.txt`,
  `/site.webmanifest`, `/favicon.ico`, `/favicon.svg`, `/apple-touch-icon.png`, `/og.png`, `/404.html`.
- **Headers:** `site/_headers` sets CSP, HSTS and friends, plus a year's cache on the
  content-hashed files in `/assets/`.
- **Config:** `cloudflare.config.ts` (worker, custom domain, 404 handling) and `wrangler.config.ts` (assets folder), made by `cf migrate`. `www.machineink.dev` is not routed; add a Cloudflare redirect
  rule to the apex if you want it.
- `security.txt` expires a year after each build, so rebuild and deploy at least yearly.
