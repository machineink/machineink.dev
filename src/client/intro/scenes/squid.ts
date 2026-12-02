// Squid (candidate 3): vox.fail bins/vox-client/examples/intro_squid.rs.
//
// A small mechanical squid, the studio's possible mascot: a tapered STEEL mantle of
// blocks with two fins, two VERMILION eyes, and eight tentacles of short block chains
// that wave on seeded phases. It drops onto the paper and lands softly, squeezes, and
// squirts a jet of ink from its siphon; the jet's blocks arc out and each lands on its
// own cell of MACHINE INK, which stands beside it. A last, small squeeze sends one
// VERMILION blob in a high arc to the dot's place, where it lands as the 2 × 2 dot.
// The squid blinks, then bobs gently.
//
// Everything is a pure function of t (the harness may call update(duration) alone).
import {
  BoxGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  ShadowMaterial,
  Vector3,
} from "three";
import {
  clamp01,
  easeInOutCubic,
  easeOutCubic,
  fitDistance,
  INK,
  PAPER,
  rng,
  span,
  STEEL,
  VERMILION,
  type IntroScene,
} from "../harness";

// Timeline, seconds (the spec's).
const T_LAND = 1.0; // arrival done
const T_SQUEEZE = 1.0; // mantle squeezes in…
const T_JET = 1.3; // …and the jet fires
const T_BLOB = 2.8; // red blob leaves the siphon
const T_BLOB_LAND = 3.3; // and lands as the dot
const T_BLINK = 3.45; // eyes shut for 0.15 s
const T_END = 4.4;

const BLOCK = 0.9; // word cell size, as in ink-drop

// The squid, in world units. One mantle block is B; the mantle is nine levels tall
// (≈ 5 units), tapering to a point, with tentacles hanging about 2.4 below it.
const B = 0.55;
/** How far the mantle reaches from its axis at each level, bottom to top (a (2h+1)² square). */
const HALF = [2, 2, 2, 2, 2, 2, 1, 1, 0];
/** Where each tentacle hangs, as a cell of the mantle's bottom ring (x, z). */
const ANCHORS: [number, number][] = [
  [-2, -2],
  [0, -2],
  [2, -2],
  [2, 0],
  [2, 2],
  [0, 2],
  [-2, 2],
  [-2, 0],
];
const SEGMENTS = 5;
const SEG = 0.48; // vertical spacing of tentacle blocks
const segSize = (k: number) => 0.46 - 0.035 * k;
/** The root (the mantle's base) when the tentacle tips rest on the paper. */
const REST_Y = (SEGMENTS - 1 + 0.6) * SEG + segSize(SEGMENTS - 1) / 2 + 0.01;
/** How far the squid reaches left/right of its axis (fins, fanned and swaying tentacles). */
const SQUID_REACH = 2.8;

/** Mantle squeeze, 0..1: the big one before the jet, then a small one for the blob. */
function squeeze(t: number) {
  const big = easeInOutCubic(span(t, T_SQUEEZE, T_JET)) * (1 - easeInOutCubic(span(t, T_JET, 1.8)));
  const small = 0.5 * easeInOutCubic(span(t, 2.7, T_BLOB)) * (1 - easeInOutCubic(span(t, T_BLOB, 2.95)));
  return big + small;
}

/** Root height above REST_Y: drifts down and lands softly, then bobs once the dot is in. */
function lift(t: number) {
  const drop = 7 * (1 - easeOutCubic(span(t, 0, T_LAND)));
  const bob = 0.09 * (1 - Math.cos((t - T_BLOB_LAND) * Math.PI * 1.8)) * 0.5 * span(t, T_BLOB_LAND, T_BLOB_LAND + 0.3);
  return drop + bob;
}

/** Downward speed of the arrival, 0..1, for trailing tentacles. */
function fallSpeed(t: number) {
  const p = span(t, 0, T_LAND);
  return t < T_LAND ? (1 - p) * (1 - p) : 0;
}

const intro: IntroScene = {
  name: "squid",
  duration: T_END,
  background: PAPER,
  build({ scene, camera, layout }) {
    const { cells, width, total, ox, targets, dotTarget } = layout;
    const squidX = ox - 4.6; // the squid stands just left of the word, tentacles clear of the M
    const r = rng(0x5a1d);

    // ---- Lights and paper ----
    scene.add(new HemisphereLight(0xffffff, 0xd9d3c2, 1.5));
    const sun = new DirectionalLight(0xffffff, 2.4);
    sun.position.set(-18, 40, 28);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -52;
    sun.shadow.camera.right = 48;
    sun.shadow.camera.top = 30;
    sun.shadow.camera.bottom = -30;
    sun.shadow.camera.far = 120;
    sun.shadow.bias = -0.0004;
    sun.shadow.radius = 4;
    scene.add(sun);

    const paper = new Mesh(new PlaneGeometry(600, 600), new ShadowMaterial({ color: INK, opacity: 0.16 }));
    paper.rotation.x = -Math.PI / 2;
    paper.receiveShadow = true;
    scene.add(paper);

    // ---- Materials ----
    const steelMat = new MeshStandardMaterial({ color: STEEL, roughness: 0.45, metalness: 0.2 });
    const inkMat = new MeshStandardMaterial({ color: INK, roughness: 0.28, metalness: 0.05 });
    const redMat = new MeshStandardMaterial({ color: VERMILION, roughness: 0.3 });
    const eyeMat = new MeshStandardMaterial({
      color: VERMILION,
      roughness: 0.25,
      emissive: VERMILION,
      emissiveIntensity: 0.25,
    });
    const pupilMat = new MeshStandardMaterial({ color: INK, roughness: 0.2 });

    // ---- The squid ----
    // root: at the mantle's base on the squid's axis; body: the part that squeezes.
    const root = new Group();
    root.position.set(squidX, REST_Y, 0);
    scene.add(root);
    const body = new Group();
    root.add(body);

    // Mantle cells (a tapered stack) plus two fins near the top.
    const mantleCells: [number, number, number][] = [];
    HALF.forEach((h, y) => {
      for (let x = -h; x <= h; x++) for (let z = -h; z <= h; z++) mantleCells.push([x, y, z]);
    });
    for (const side of [-1, 1])
      for (const [x, y] of [
        [3, 3],
        [3, 4],
        [4, 4],
        [3, 5],
        [4, 5],
        [2, 6],
      ])
        mantleCells.push([x * side, y, 0]);
    const mantle = new InstancedMesh(new BoxGeometry(B, B, B), steelMat, mantleCells.length);
    const m4 = new Matrix4();
    mantleCells.forEach(([x, y, z], i) => mantle.setMatrixAt(i, m4.makeTranslation(x * B, (y + 0.5) * B, z * B)));
    mantle.castShadow = true;
    mantle.receiveShadow = true;
    body.add(mantle);

    // Siphon: a short steel spout on the right, facing the word; the jet leaves from here.
    const siphon = new Mesh(new BoxGeometry(0.7 * B, 0.6 * B, 0.6 * B), steelMat);
    siphon.position.set(2.85 * B, 0.7 * B, 1.2 * B);
    siphon.castShadow = true;
    body.add(siphon);
    const nozzle = new Vector3(squidX + 3.3 * B, REST_Y + 0.7 * B, 1.2 * B);

    // Eyes: bright vermilion cubes on the front with a thin ink pupil; they shut to blink.
    const eyes: Group[] = [];
    const pupils: Mesh[] = [];
    for (const side of [-1, 1]) {
      const eye = new Group();
      eye.position.set(side * B, 3.5 * B, 2.5 * B);
      const ball = new Mesh(new BoxGeometry(0.85 * B, 0.85 * B, 0.5 * B), eyeMat);
      ball.position.z = 0.2 * B;
      ball.castShadow = true;
      eye.add(ball);
      const pupil = new Mesh(new BoxGeometry(0.22 * B, 0.5 * B, 0.08 * B), pupilMat);
      pupil.position.z = 0.48 * B;
      eye.add(pupil);
      pupils.push(pupil);
      eyes.push(eye);
      body.add(eye);
    }

    // Tentacles: eight chains of SEGMENTS blocks, each with a seeded wave.
    const tentacles = ANCHORS.map(([x, z]) => {
      const len = Math.hypot(x, z);
      return { ax: x * B, az: z * B, fx: x / len, fz: z / len, phase: r() * Math.PI * 2, speed: 1.5 + r() * 0.6 };
    });
    const tent = new InstancedMesh(new BoxGeometry(1, 1, 1), steelMat, tentacles.length * SEGMENTS);
    tent.castShadow = true;
    tent.receiveShadow = true;
    tent.frustumCulled = false;
    root.add(tent);

    // ---- The jet: one ink block per word cell ----
    const jet = new InstancedMesh(new BoxGeometry(BLOCK, BLOCK, BLOCK), inkMat, cells.length);
    jet.castShadow = true;
    jet.receiveShadow = true;
    jet.frustumCulled = false;
    scene.add(jet);
    const flights = cells.map((c, i) => {
      const xf = c.x / width; // the word forms left to right
      const start = T_JET + 0.5 * xf + 0.05 * r();
      const dur = 0.35 + 0.42 * xf + 0.05 * r(); // every block lands by ≈ 2.67 s
      const from = new Vector3(nozzle.x + (r() - 0.5) * 0.2, nozzle.y + (r() - 0.5) * 0.2, nozzle.z + (r() - 0.5) * 0.2);
      const dist = targets[i].x - from.x;
      return {
        start,
        end: start + dur,
        from,
        arc: 1.2 + dist * 0.15 + r() * 1.2,
        bulge: r() * 1.6, // a little depth to the stream
        axis: new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(),
        spin: 5 + r() * 8,
      };
    });

    // ---- The red blob and the dot ----
    const blob = new Mesh(new BoxGeometry(0.75, 0.75, 0.75), redMat);
    blob.castShadow = true;
    scene.add(blob);
    const blobAxis = new Vector3(0.3, 0.2, 1).normalize();
    const dot = new Mesh(new BoxGeometry(1.9, 1.9, BLOCK), redMat);
    dot.castShadow = true;
    scene.add(dot);

    // ---- Camera framing ----
    // Final: the squid plus the whole logo across the view. Start: closer, on the squid.
    const left = squidX - SQUID_REACH;
    const right = ox + total;
    const cyFinal = 3.7;
    const camFinal = new Vector3();
    const lookFinal = new Vector3();
    const camStart = new Vector3();
    const lookStart = new Vector3();
    function resize() {
      const cx = (left + right) / 2;
      const d = Math.max(fitDistance(camera, right - left, 8.6, 1.1), 20);
      camFinal.set(cx, cyFinal + d * 0.14, d);
      lookFinal.set(cx, cyFinal - 0.3, 0);
      const sx = squidX + 1.2;
      const d0 = Math.min(Math.max(fitDistance(camera, 11, 11, 1.15), 16), d);
      camStart.set(sx, 4 + d0 * 0.14, d0);
      lookStart.set(sx, 3.7, 0);
    }

    // ---- Animation ----
    const pos = new Vector3();
    const scl = new Vector3();
    const q = new Quaternion();
    const qIdentity = new Quaternion();
    const look = new Vector3();
    const bend = new Vector3();

    /** Land squash, 1 → squashed → 1 over 0.18 s after `at`. */
    const squash = (t: number, at: number, depth: number, len = 0.18) => {
      const l = span(t, at, at + len);
      return 1 - Math.sin(l * Math.PI) * depth * (1 - l);
    };

    function update(t: number) {
      // Squid body: arrival, squeeze, bob.
      const s = squeeze(t);
      const landSq = squash(t, T_LAND - 0.05, 0.12, 0.3); // soft touchdown
      root.position.set(squidX, REST_Y + lift(t), 0);
      const sy = (1 - 0.22 * s) * landSq;
      const sxz = (1 + 0.12 * s) / Math.sqrt(landSq);
      body.scale.set(sxz, sy, sxz);

      // Eyes: blink, and pupils glance at the word, then up after the blob.
      const open = t >= T_BLINK && t < T_BLINK + 0.15 ? 0.12 : 1;
      const glanceX = 0.18 * B * easeInOutCubic(span(t, 1.15, 1.45));
      const glanceY = 0.14 * B * Math.sin(Math.PI * span(t, T_BLOB, T_BLOB_LAND + 0.1));
      for (const e of eyes) e.scale.set(1, open, 1);
      for (const p of pupils) p.position.set(glanceX, glanceY - 0.02 * B, 0.48 * B);

      // Tentacles: sway, fan out (more as it squeezes), trail upward while falling.
      const fall = fallSpeed(t);
      tentacles.forEach((tn, j) => {
        for (let k = 0; k < SEGMENTS; k++) {
          const ph = tn.phase + k * 0.9;
          const amp = (k + 1) * 0.08;
          const fan = (k + 1) * (0.2 + 0.12 * s + 0.1 * fall);
          pos.set(
            tn.ax * sxz + Math.sin(t * tn.speed * 1.7 + ph) * amp + tn.fx * fan,
            -(k + 0.6) * SEG * (1 - 0.35 * fall) + fall * k * k * 0.04,
            tn.az * sxz + Math.cos(t * tn.speed * 1.3 + ph) * amp * 0.7 + tn.fz * fan,
          );
          q.setFromAxisAngle(bend.set(tn.fz, 0, -tn.fx), 0.15 * Math.sin(t * tn.speed * 1.7 + ph));
          scl.setScalar(segSize(k));
          m4.compose(pos, q, scl);
          tent.setMatrixAt(j * SEGMENTS + k, m4);
        }
      });
      tent.instanceMatrix.needsUpdate = true;

      // Jet → word cells.
      for (let i = 0; i < cells.length; i++) {
        const f = flights[i];
        const to = targets[i];
        if (t < f.start) {
          m4.makeScale(0, 0, 0);
        } else if (t < f.end) {
          const p = (t - f.start) / (f.end - f.start);
          const u = 1 - Math.pow(1 - p, 1.6); // a jet: fast out, slowing as it arrives
          const hump = Math.sin(Math.PI * u);
          pos.set(
            f.from.x + (to.x - f.from.x) * u,
            f.from.y + (to.y - f.from.y) * u + f.arc * hump,
            f.from.z + (to.z - f.from.z) * u + f.bulge * hump,
          );
          q.setFromAxisAngle(f.axis, f.spin * (1 - u));
          scl.setScalar(0.4 + 0.6 * easeOutCubic(clamp01(p * 2.5)));
          m4.compose(pos, q, scl);
        } else {
          const sq = squash(t, f.end, 0.3);
          const w = 1 / Math.sqrt(sq);
          pos.set(to.x, to.y - (1 - sq) * BLOCK * 0.5, to.z);
          m4.compose(pos, qIdentity, scl.set(w, sq, w));
        }
        jet.setMatrixAt(i, m4);
      }
      jet.instanceMatrix.needsUpdate = true;

      // Red blob → the dot.
      if (t < T_BLOB) {
        blob.visible = false;
        dot.visible = false;
      } else if (t < T_BLOB_LAND) {
        const p = (t - T_BLOB) / (T_BLOB_LAND - T_BLOB);
        const u = easeInOutCubic(p) * 0.35 + p * 0.65;
        blob.visible = true;
        dot.visible = false;
        blob.position.set(
          nozzle.x + (dotTarget.x - nozzle.x) * u,
          nozzle.y + (dotTarget.y - nozzle.y) * u + 15 * Math.sin(Math.PI * u),
          nozzle.z + (dotTarget.z - nozzle.z) * u,
        );
        blob.quaternion.setFromAxisAngle(blobAxis, 9 * u);
        blob.scale.setScalar(0.6 + 0.4 * easeOutCubic(clamp01(p * 4)));
      } else {
        blob.visible = false;
        dot.visible = true;
        const sq = squash(t, T_BLOB_LAND, 0.35, 0.3);
        const grow = 0.55 + 0.45 * easeOutCubic(span(t, T_BLOB_LAND, T_BLOB_LAND + 0.12));
        dot.scale.set(grow / Math.sqrt(sq), grow * sq, grow / Math.sqrt(sq));
        dot.position.set(dotTarget.x, dotTarget.y - (1 - grow * sq) * BLOCK, dotTarget.z);
      }

      // Camera: on the squid as it arrives, pulling back to the whole logo as the jet flies.
      const c = easeInOutCubic(span(t, 0.9, 2.2));
      camera.position.lerpVectors(camStart, camFinal, c);
      look.lerpVectors(lookStart, lookFinal, c);
      camera.lookAt(look);
    }

    return { update, resize };
  },
};

export default intro;
