// Static server for dist/ (mockups) or, with DIR=site, the production build.
// `bun run serve` (PORT to change the port).
const port = Number(process.env.PORT ?? 4173);
const dir = process.env.DIR ?? "dist";

Bun.serve({
  port,
  async fetch(req) {
    let path = decodeURIComponent(new URL(req.url).pathname);
    if (path.includes("..")) return new Response("Not found", { status: 404 });
    if (path.endsWith("/")) path += "index.html";
    let file = Bun.file(`${dir}${path}`);
    if (!(await file.exists())) {
      file = Bun.file(`${dir}${path}/index.html`);
      if (!(await file.exists())) {
        const notFound = Bun.file(`${dir}/404.html`);
        return (await notFound.exists()) ? new Response(notFound, { status: 404 }) : new Response("Not found", { status: 404 });
      }
    }
    return new Response(file);
  },
});

console.log(`Machine Ink ${dir}/ on http://localhost:${port}`);
