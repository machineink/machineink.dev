// The harness every studio intro runs in: the three.js counterpart of vox.fail's
// bins/vox-client/src/intro/mod.rs. It owns the renderer, the clock, playing once
// and holding, resizing, reduced motion, and falling back to the page's still
// hero image when anything goes wrong. A scene (scenes/*.ts) only builds its
// objects and poses them for a time t.
//
// The host element gets data-ink-drop-ready once a frame has really drawn (the
// page then fades its still image out), or data-ink-drop-failed when the scene
// gave up and the image stays.
import {
  ACESFilmicToneMapping,
  Color,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { wordmarkCells } from "../../glyphs";

// ---- Brand ---------------------------------------------------------------

/** The four studio colours (vox-client intro::colours). VERMILION is the dot's. */
export const INK = new Color("#0e1116");
export const PAPER = new Color("#f2efe6");
export const STEEL = new Color("#757d87");
export const VERMILION = new Color("#e0442c");

// ---- Layout of the logo ---------------------------------------------------

/**
 * The wordmark MACHINE INK in the 5 × 7 block font, one unit per cell, plus the
 * 2 × 2 red dot one empty column after the K: 65 × 7 cells in all, centred on
 * x = 0, standing upright on the ground (y = 0) in the plane z = 0. Cell centres.
 */
export type Layout = {
  /** Grid cells of the word, y = 0 the top row. */
  cells: { x: number; y: number }[];
  /** Word width in cells, without the dot (62). */
  width: number;
  /** Logo width in cells, with the gap and the dot (65). */
  total: number;
  /** World x of the logo's left edge. */
  ox: number;
  /** World position of each cell's centre, standing on the ground in z = 0. */
  targets: Vector3[];
  /** World centre of the 2 × 2 dot, standing on the ground in z = 0. */
  dotTarget: Vector3;
};

export function layout(): Layout {
  const { cells, width } = wordmarkCells();
  const total = width + 3;
  const ox = -total / 2;
  return {
    cells,
    width,
    total,
    ox,
    targets: cells.map((c) => new Vector3(ox + c.x + 0.5, 6 - c.y + 0.5, 0)),
    dotTarget: new Vector3(ox + width + 2, 1, 0),
  };
}

// ---- Helpers ----------------------------------------------------------------

/** Small seeded PRNG (mulberry32), so every play of a scene is the same. */
export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** 0 → 1 as t goes from a to b, clamped. */
export const span = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const easeInCubic = (x: number) => x * x * x;
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOutBack = (x: number) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);

/**
 * Distance from which a perspective camera sees a w × h rectangle facing it,
 * whole, with a margin (1.12 = 12 % spare), for the camera's current aspect.
 */
export function fitDistance(camera: PerspectiveCamera, w: number, h: number, margin = 1.12) {
  const vfov = (camera.fov * Math.PI) / 180;
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
  return Math.max((w * margin) / 2 / Math.tan(hfov / 2), (h * margin) / 2 / Math.tan(vfov / 2));
}

// ---- The scene contract -----------------------------------------------------

export type Ctx = {
  renderer: WebGLRenderer;
  scene: Scene;
  /** Fov 32°, near 0.5, far 800. A scene may change these; aspect is the harness's. */
  camera: PerspectiveCamera;
  layout: Layout;
};

export type Playing = {
  /** Pose everything for time t in seconds, 0 ≤ t ≤ duration. Called every frame. */
  update(t: number): void;
  /** The canvas changed size (CSS pixels); camera.aspect is already updated. */
  resize?(width: number, height: number): void;
  /** Draw a frame. Defaults to renderer.render(scene, camera); override for post-processing. */
  render?(): void;
};

export type IntroScene = {
  name: string;
  /** Seconds until the logo holds; the harness stops drawing after this. */
  duration: number;
  /** Clear colour (also the scene background). */
  background: Color;
  build(ctx: Ctx): Playing;
};

// ---- Mounting ---------------------------------------------------------------

export function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Mark the host as failed and leave only the still image. */
export function giveUp(host: HTMLElement, why: unknown) {
  host.querySelector("canvas")?.remove();
  delete host.dataset.inkDropReady;
  host.dataset.inkDropFailed = "true";
  console.warn("Intro: showing the still image instead.", why);
}

/**
 * Play `intro` once in `host`, then hold its last frame. `at` (for review) shows
 * the single frame at that time instead of playing.
 */
export function play(host: HTMLElement, intro: IntroScene, at?: number) {
  if (!webglAvailable()) return giveUp(host, "no WebGL");
  const still = at !== undefined && Number.isFinite(at);
  const reduced = still || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.setClearColor(intro.background);
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "absolute inset-0 h-full w-full";
  canvas.dataset.intro = intro.name;
  host.appendChild(canvas);

  const gl = renderer.getContext();
  let raf = 0;
  let failed = false;
  let observer: ResizeObserver | undefined;
  const fail = (why: unknown) => {
    if (failed) return;
    failed = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    observer?.disconnect();
    try {
      renderer.dispose();
    } catch {}
    giveUp(host, why);
  };
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    fail("WebGL context lost");
  });

  try {
    const scene = new Scene();
    scene.background = intro.background.clone();
    const camera = new PerspectiveCamera(32, 1, 0.5, 800);
    const playing = intro.build({ renderer, scene, camera, layout: layout() });
    const draw = playing.render ?? (() => renderer.render(scene, camera));

    const size = () => {
      const w = Math.max(1, host.clientWidth);
      const h = Math.max(1, host.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      playing.resize?.(w, h);
    };

    let t = still ? Math.max(0, Math.min(at!, intro.duration)) : reduced ? intro.duration : 0;
    let last = performance.now();
    const pose = () => {
      playing.update(Math.min(t, intro.duration));
      draw();
    };

    const tick = (now: number) => {
      if (failed) return;
      try {
        t += Math.min((now - last) / 1000, 0.25); // never jump far after a stall
        last = now;
        pose();
        raf = t < intro.duration ? requestAnimationFrame(tick) : 0;
      } catch (e) {
        fail(e);
      }
    };

    size();
    pose();

    // Did that frame really draw? Context alive, no GL error, and draw calls made.
    // (Reading pixels back is unreliable: antialiased canvases can read as zeros.)
    const glError = gl.getError();
    if (gl.isContextLost() || glError !== gl.NO_ERROR || renderer.info.render.calls === 0) {
      return fail(`first frame did not draw (GL error ${glError}, ${renderer.info.render.calls} draw calls)`);
    }
    host.dataset.inkDropReady = "true";

    observer = new ResizeObserver(() => {
      if (failed) return;
      try {
        size();
        if (!raf) pose();
      } catch (e) {
        fail(e);
      }
    });
    observer.observe(host);

    if (!reduced) {
      // Start when visible, so the intro isn't missed in a background tab.
      const start = () => {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      };
      if (document.visibilityState === "visible") start();
      else
        document.addEventListener("visibilitychange", function once() {
          if (document.visibilityState !== "visible") return;
          document.removeEventListener("visibilitychange", once);
          start();
        });
    }
  } catch (e) {
    fail(e);
  }
}
