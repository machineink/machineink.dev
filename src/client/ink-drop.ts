// Ink Drop, in three.js: the studio intro from vox.fail
// (bins/vox-client/src/intro/ink_drop.rs, docs/design/studio-intro.md) for the web.
//
// A drop of ink falls onto paper and splashes into exactly as many ink blocks as
// the wordmark has cells. Time slows and they hang; then each flies to its own
// cell of the wordmark standing on the paper while the camera swings from above
// to face it. A last drop falls into the dot's place and turns red. Plays once,
// then holds. Deterministic (seeded), and driven by its own clock.
//
// Mounts on [data-ink-drop]. Without WebGL, or with reduced motion, the page's
// SVG wordmark stays as it is.
import {
  ACESFilmicToneMapping,
  BoxGeometry,
  CircleGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  ShadowMaterial,
  Object3D,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { wordmarkCells } from "../glyphs";

const INK = new Color("#0e1116");
const PAPER = new Color("#f2efe6");
const VERMILION = new Color("#e0442c");

// Timeline, seconds (the spec's).
const T_HIT = 0.8; // drop lands
const T_HANG = 1.6; // splash slows to a hang
const T_GATHER_END = 3.0; // every block in its cell
const T_DOT = 3.0; // red drop starts falling
const T_DOT_LAND = 3.45;
const T_END = 4.4; // logo holds from here; rendering stops

const CELL = 1;
const BLOCK = 0.9;

/** Small seeded PRNG (mulberry32), so every play is the same. */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOutBack = (x: number) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function mount(host: HTMLElement) {
  if (!webglAvailable()) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- Layout of the logo: 65 × 7 cells with the dot, standing on z = 0. ----
  const { cells, width } = wordmarkCells();
  const total = width + 3;
  const ox = -total / 2;
  const targets = cells.map((c) => new Vector3(ox + c.x + 0.5, (6 - c.y) * CELL + 0.5, 0));
  const dotTarget = new Vector3(ox + width + 1 + 1, 1, 0); // 2 × 2 cells on the baseline
  const impact = new Vector3(0, 0, 9);

  // ---- Renderer, scene, camera ----
  const renderer = new WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.setClearColor(PAPER);
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "absolute inset-0 h-full w-full";
  host.appendChild(canvas);

  const scene = new Scene();
  scene.background = PAPER.clone();

  const camera = new PerspectiveCamera(32, 1, 0.5, 500);

  scene.add(new HemisphereLight(0xffffff, 0xd9d3c2, 1.5));
  const sun = new DirectionalLight(0xffffff, 2.4);
  sun.position.set(-18, 40, 28);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -45;
  sun.shadow.camera.right = 45;
  sun.shadow.camera.top = 30;
  sun.shadow.camera.bottom = -30;
  sun.shadow.camera.far = 120;
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 4;
  scene.add(sun);

  // Paper: the page's own colour (the background), with only the shadows drawn on it,
  // so there is no horizon line between the ground and the sky.
  const paper = new Mesh(new PlaneGeometry(600, 600), new ShadowMaterial({ color: INK, opacity: 0.16 }));
  paper.rotation.x = -Math.PI / 2;
  paper.receiveShadow = true;
  scene.add(paper);

  // Ink: glossy, as it lands wet.
  const inkMat = new MeshStandardMaterial({ color: INK, roughness: 0.28, metalness: 0.05 });

  // The falling drop
  const drop = new Mesh(new SphereGeometry(1.1, 40, 24), inkMat);
  drop.castShadow = true;
  scene.add(drop);

  // One block per cell
  const blocks = new InstancedMesh(new BoxGeometry(BLOCK, BLOCK, BLOCK), inkMat, cells.length);
  blocks.castShadow = true;
  blocks.receiveShadow = true;
  scene.add(blocks);

  // Seeded splash paths, spins, and gather delays (left to right, with jitter).
  const r = rng(0x1d1c);
  const paths = cells.map((_, i) => {
    const a = r() * Math.PI * 2;
    const spread = 6 + r() * 16;
    return {
      v: new Vector3(Math.cos(a) * spread, 14 + r() * 14, Math.sin(a) * spread * 0.7),
      axis: new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(),
      spin: 4 + r() * 10,
      delay: (targets[i].x - ox) / total * 0.45 + r() * 0.12,
    };
  });

  // A few stray drops, flat splats on the paper in front of the word.
  const strayGeo = new CircleGeometry(1, 20);
  const strays = Array.from({ length: 7 }, () => {
    const m = new Mesh(strayGeo, inkMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set((r() - 0.5) * 44, 0.02, 4 + r() * 9);
    const s = 0.25 + r() * 0.5;
    m.scale.set(s * (0.8 + r() * 0.5), s, 1);
    m.rotation.z = r() * Math.PI;
    m.userData = { s: m.scale.clone(), at: T_HIT + 0.25 + r() * 0.5 };
    m.receiveShadow = true;
    scene.add(m);
    return m;
  });

  // The red drop, and the dot it becomes
  const redMat = new MeshStandardMaterial({ color: VERMILION, roughness: 0.3 });
  const redDrop = new Mesh(new SphereGeometry(0.9, 32, 20), redMat);
  redDrop.castShadow = true;
  scene.add(redDrop);
  const dot = new Mesh(new BoxGeometry(2 * CELL - 0.1, 2 * CELL - 0.1, BLOCK), redMat);
  dot.castShadow = true;
  dot.position.copy(dotTarget);
  scene.add(dot);

  // ---- Camera framing ----
  const lookTop = new Vector3(0, 0, 4);
  const lookFront = new Vector3(0, 3.5, 0);
  const camTop = new Vector3();
  const camFront = new Vector3();
  function frame() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Fit the whole logo (plus a margin) across the view, whatever the shape.
    const vfov = MathUtils.degToRad(camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
    const fitW = (total * 0.56) / Math.tan(hfov / 2);
    const fitH = 7 / Math.tan(vfov / 2);
    const d = Math.max(fitW, fitH, 30);
    camFront.set(0, 3.5 + d * 0.2, d); // a little above, so the splats in front show
    camTop.set(0, d * 0.5 + 10, d * 0.3 + 12);
    camera.updateProjectionMatrix();
  }

  // ---- Animation ----
  const m4 = new Matrix4();
  const pos = new Vector3();
  const q = new Quaternion();
  const qIdentity = new Quaternion();
  const one = new Vector3(1, 1, 1);
  const hangPos = cells.map(() => new Vector3());
  const hangRot = cells.map(() => new Quaternion());
  const tmp = new Object3D();
  const look = new Vector3();

  /** Splash flight at real time s after impact: decelerates to a hang. */
  function splash(i: number, s: number, out: Vector3, outQ: Quaternion) {
    const tau = 0.55 * (1 - Math.exp(-s * 3.2)); // slowing time
    const p = paths[i];
    out.set(impact.x + p.v.x * tau, Math.max(0.5, 0.6 + p.v.y * tau - 14 * tau * tau), impact.z + p.v.z * tau);
    outQ.setFromAxisAngle(p.axis, p.spin * tau);
  }

  // Positions at the hang, where the gather starts.
  cells.forEach((_, i) => splash(i, T_HANG - T_HIT, hangPos[i], hangRot[i]));

  function update(t: number) {
    // Drop
    if (t < T_HIT) {
      const u = t / T_HIT;
      drop.visible = true;
      drop.position.set(impact.x, 42 * (1 - u * u) + 1.1, impact.z);
      drop.scale.set(0.85, 1.25, 0.85); // stretched as it falls
    } else if (t < T_HIT + 0.12) {
      const u = (t - T_HIT) / 0.12;
      drop.visible = true;
      drop.position.set(impact.x, 0.4, impact.z);
      drop.scale.set(1 + u * 1.6, Math.max(0.05, 0.4 - u * 0.4), 1 + u * 1.6); // squashes into the splash
    } else {
      drop.visible = false;
    }

    // Blocks
    for (let i = 0; i < cells.length; i++) {
      if (t < T_HIT) {
        m4.makeScale(0, 0, 0);
      } else if (t < T_HANG) {
        splash(i, t - T_HIT, pos, q);
        const grow = clamp01((t - T_HIT) / 0.12);
        m4.compose(pos, q, tmp.scale.setScalar(grow));
      } else {
        const u = easeInOutCubic(clamp01((t - T_HANG - paths[i].delay) / 0.9));
        pos.lerpVectors(hangPos[i], targets[i], u);
        pos.y += Math.sin(Math.PI * u) * 3; // a little arc on the way
        q.slerpQuaternions(hangRot[i], qIdentity, u);
        m4.compose(pos, q, one);
      }
      blocks.setMatrixAt(i, m4);
    }
    blocks.instanceMatrix.needsUpdate = true;

    // Strays
    for (const s of strays) {
      const u = clamp01((t - s.userData.at) / 0.18);
      s.visible = u > 0;
      s.scale.copy(s.userData.s).multiplyScalar(easeOutBack(u) || 0.001);
    }

    // Red drop → the dot
    if (t < T_DOT) {
      redDrop.visible = false;
      dot.visible = false;
    } else if (t < T_DOT_LAND) {
      const u = (t - T_DOT) / (T_DOT_LAND - T_DOT);
      redDrop.visible = true;
      dot.visible = false;
      redDrop.position.set(dotTarget.x, dotTarget.y + 30 * (1 - u * u), dotTarget.z);
      redDrop.scale.set(0.85, 1.25, 0.85);
    } else {
      redDrop.visible = false;
      dot.visible = true;
      const u = clamp01((t - T_DOT_LAND) / 0.3);
      // lands soft, squashes, settles
      const sq = 1 - Math.sin(u * Math.PI) * 0.35 * (1 - u);
      dot.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      dot.position.set(dotTarget.x, dotTarget.y - (1 - sq) * CELL, dotTarget.z);
    }

    // Camera: above at a slant, swinging round to face the word as it gathers.
    const c = easeInOutCubic(clamp01((t - T_HANG + 0.2) / (T_GATHER_END - T_HANG + 0.4)));
    camera.position.lerpVectors(camTop, camFront, c);
    look.lerpVectors(lookTop, lookFront, c);
    camera.lookAt(look);
  }

  let t = reduced ? T_END : 0;
  let last = performance.now();
  let raf = 0;
  const render = () => renderer.render(scene, camera);

  function tick(now: number) {
    t += Math.min((now - last) / 1000, 0.25); // never jump far after a stall
    last = now;
    update(Math.min(t, T_END));
    render();
    if (t < T_END) raf = requestAnimationFrame(tick);
    else raf = 0;
  }

  frame();
  update(t);
  render();
  host.dataset.inkDropReady = "true"; // the page hides its SVG wordmark (it stays for screen readers)

  new ResizeObserver(() => {
    frame();
    if (!raf) {
      update(Math.min(t, T_END));
      render();
    }
  }).observe(host);

  if (!reduced) {
    // Start when visible, so the drop isn't missed in a background tab.
    const start = () => {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    if (document.visibilityState === "visible") start();
    else document.addEventListener("visibilitychange", function once() {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", once);
      start();
    });
  }
}

for (const el of document.querySelectorAll<HTMLElement>("[data-ink-drop]")) mount(el);
