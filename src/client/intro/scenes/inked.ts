// Inked: vox.fail bins/vox-client/examples/intro_inked.rs (docs/design/studio-intro.md, candidate 4).
//
// A comic page before it is coloured. A small landscape of blocks (a floor, two terraces stepping
// up toward the back, two terraced hills, a tree, a doorway in a steel wall) stands behind the
// wordmark, all drawn first only as INK outlines: silhouette edges only (an edge is inked where both
// faces meeting at it are open to the air), so flat surfaces get no inner lines, like line art. The
// blocks themselves are PAPER and nearly flat-lit. The outlines sweep in from left to right. Then
// colour floods the landscape from its centre outward (muted greens, browns, STEEL; no red), the
// word fills with INK left to right, and last the 2 × 2 dot fills VERMILION with a little knock.
// The camera sits a little above, looking slightly down, and makes a slow push in that settles
// before the hold.
//
// The look is cel shading done by hand (three bands from a fixed light, with Ben-Day halftone dots
// in the two darker bands), which "prints in" with the colour. Outlines are thin instanced bars
// whose draw-in happens in the vertex shader, so update(t) only sets uniforms and per-block colours.
import {
  BoxGeometry,
  Color,
  DirectionalLight,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  ShadowMaterial,
  SRGBColorSpace,
  Vector3,
} from "three";
import { clamp01, easeInOutCubic, easeOutCubic, INK, PAPER, span, STEEL, VERMILION, type IntroScene } from "../harness";

// ---- Timeline, seconds (the spec's) ----
/** The outline sweep starts drawing blocks from 0 to this, left to right. */
const LINES_END = 1.0;
/** Each block's outline takes this long to draw (so the last is done by 1.2 s). */
const LINE_LEN = 0.2;
/** The colour flood leaves the landscape's centre at FLOOD_START and reaches its edge by FLOOD_END. */
const FLOOD_START = 1.2;
const FLOOD_END = 2.6;
/** Each block's colour eases from paper over this long. */
const PAINT_LEN = 0.3;
/** The word fills with ink from this time, left to right, done by 3.2 s. */
const FILL_START = 2.6;
const FILL_SPAN = 0.3;
/** The red dot fills last, with a knock. */
const DOT_AT = 3.3;
const DOT_LEN = 0.25;
const KNOCK_LEN = 0.3;
/** The camera's push in settles here; the logo is still from ~3.6 s. */
const CAMERA_SETTLE = 3.4;
const T_END = 4.4;

/** How far the landscape stands behind the word, in cells. */
const LAND_BACK = -4;
/** The camera looks down this much (radians), so the landscape shows above the word. */
const PITCH = 0.4;

/** Muted landscape colours (the original's). No red: the door is dark brown, so the dot is the only red. */
const GREEN = new Color().setRGB(0.42, 0.56, 0.36, SRGBColorSpace);
const BROWN = new Color().setRGB(0.52, 0.38, 0.25, SRGBColorSpace);
const DOOR = new Color().setRGB(0.3, 0.2, 0.14, SRGBColorSpace);

/** The fixed light the cel bands (and the paper shadow) come from: up, left, toward the camera. */
const LIGHT = new Vector3(-0.45, 0.8, 0.4).normalize();

const Part = { Land: 0, Word: 1, Dot: 2 } as const;
type Part = (typeof Part)[keyof typeof Part];

/** A block: integer cell (centre at x, y + 0.5, z), its final colour, and what it is part of. */
type Piece = { x: number; y: number; z: number; colour: Color; part: Part };

const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
const smooth = (x: number) => x * x * (3 - 2 * x);

/**
 * The landscape behind the word, as cells (x right, y up from the ground, z toward the camera).
 * Every column stands on the ground; the top of each terrace is green, the blocks under it brown.
 * Later writes replace earlier ones in the same cell.
 */
function landscape(): Map<string, Piece> {
  const out = new Map<string, Piece>();
  const put = (x: number, y: number, z: number, colour: Color) =>
    out.set(key(x, y, z + LAND_BACK), { x, y, z: z + LAND_BACK, colour, part: Part.Land });

  // the floor, one block thick: green near the word, brown further back
  for (let x = -18; x <= 18; x++) for (let z = -23; z <= -16; z++) put(x, 0, z, z >= -19 ? GREEN : BROWN);

  // two terraces stepping up toward the back
  for (const [z0, z1, h] of [
    [-21, -20, 2],
    [-23, -22, 4],
  ] as const) {
    for (let x = -14; x <= 14; x++)
      for (let z = z0; z <= z1; z++) for (let y = 0; y <= h; y++) put(x, y, z, y === h ? GREEN : BROWN);
  }

  // two terraced hills
  const hill = (cx: number, cz: number, r: number, h: [number, number, number]) => {
    for (let dx = -r; dx <= r; dx++)
      for (let dz = -r; dz <= r; dz++) {
        const d = Math.hypot(dx, dz);
        if (d >= r) continue;
        const top = h[d >= r * 0.6 ? 0 : d >= r * 0.3 ? 1 : 2];
        for (let y = 0; y <= top; y++) put(cx + dx, y, cz + dz, y === top ? GREEN : BROWN);
      }
  };
  hill(-12, -15, 5, [2, 5, 8]);
  hill(9, -15, 3, [3, 5, 7]);

  // a tree: a six-block trunk and a crown three layers high
  for (let y = 1; y <= 6; y++) put(4, y, -17, BROWN);
  for (let y = 7; y <= 8; y++) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) put(4 + dx, y, -17 + dz, GREEN);
  for (const [dx, dz] of [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ])
    put(4 + dx, 9, -17 + dz, GREEN);

  // a doorway in a steel wall, five wide and four high, its opening filled with a dark brown door
  for (let x = -7; x <= -3; x++) for (let y = 1; y <= 4; y++) put(x, y, -17, x === -5 && y <= 2 ? DOOR : STEEL);

  return out;
}

const NORMALS: [number, number, number][] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

/**
 * The silhouette of a block: its edges where both faces meeting there are open to the air.
 * Each edge as its start corner and unit direction (every edge is one cell long).
 */
function silhouette(p: Piece, solid: Set<string>): { a: Vector3; dir: Vector3 }[] {
  const open = (n: [number, number, number]) => !solid.has(key(p.x + n[0], p.y + n[1], p.z + n[2]));
  const centre = new Vector3(p.x, p.y + 0.5, p.z);
  const edges: { a: Vector3; dir: Vector3 }[] = [];
  for (let i = 0; i < 6; i++)
    for (let j = i + 1; j < 6; j++) {
      const n1 = new Vector3(...NORMALS[i]);
      const n2 = new Vector3(...NORMALS[j]);
      if (n1.dot(n2) !== 0) continue; // only faces at right angles meet in an edge
      if (!open(NORMALS[i]) || !open(NORMALS[j])) continue;
      const dir = new Vector3().crossVectors(n1, n2);
      const a = centre.clone().addScaledVector(n1, 0.5).addScaledVector(n2, 0.5).addScaledVector(dir, -0.5);
      edges.push({ a, dir });
    }
  return edges;
}

/** Hidden blocks (solid all round; the ground counts as solid below) are not drawn. */
function hidden(p: Piece, solid: Set<string>) {
  return NORMALS.every(([dx, dy, dz]) => (p.y + dy < 0 ? true : solid.has(key(p.x + dx, p.y + dy, p.z + dz))));
}

// ---- Materials ----------------------------------------------------------------

/**
 * Blocks: unlit, so a PAPER block is exactly the page's colour; a per-instance `aShade` (0 → 1)
 * brings in hand-rolled cel shading — three bands from LIGHT, with halftone dots in the two
 * darker ones — as the colour floods in.
 */
function blockMaterial(shared: { uLight: { value: Vector3 }; uDot: { value: number } }, halftone: number) {
  const m = new MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const uHalftone = { value: halftone };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uLight = shared.uLight;
    shader.uniforms.uDot = shared.uDot;
    shader.uniforms.uHalftone = uHalftone;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aShade;\nvarying float vShade;\nvarying vec3 vWN;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vShade = aShade;
        vec3 wn = normal;
        #ifdef USE_INSTANCING
          wn = mat3(instanceMatrix) * wn;
        #endif
        vWN = normalize(mat3(modelMatrix) * wn);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform vec3 uLight;\nuniform float uDot;\nuniform float uHalftone;\nvarying float vShade;\nvarying vec3 vWN;",
      )
      .replace(
        "#include <opaque_fragment>",
        `{
          float nd = dot(normalize(vWN), uLight);
          float band = nd > 0.6 ? 1.0 : (nd > 0.15 ? 0.82 : 0.62);
          // Ben-Day dots on a 45° screen grid, bigger in the darkest band
          vec2 g = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / uDot;
          float r = length(fract(g) - 0.5);
          float rad = band > 0.99 ? 0.0 : (band > 0.7 ? 0.24 : 0.36);
          float ht = (1.0 - smoothstep(rad - 0.06, rad + 0.02, r)) * step(0.01, rad);
          vec3 lit = outgoingLight * band * (1.0 - 0.22 * uHalftone * ht);
          outgoingLight = mix(outgoingLight, lit, clamp(vShade, 0.0, 1.0));
        }
        #include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => "inked-block";
  return m;
}

/**
 * Outlines: unit bars along each silhouette edge (geometry x in 0..1, instance matrix puts x along
 * the edge). Each bar draws from its start corner over LINE_LEN once `uTime` passes its `aStart`,
 * and is `uWidth` thick (set on resize so lines stay ~1.6 CSS px).
 */
function barMaterial(uniforms: { uTime: { value: number }; uWidth: { value: number } }) {
  const m = new MeshBasicMaterial({ color: INK, toneMapped: false });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uWidth = uniforms.uWidth;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aStart;\nuniform float uTime;\nuniform float uWidth;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        {
          float pr = clamp((uTime - aStart) / ${LINE_LEN.toFixed(3)}, 0.0, 1.0);
          pr = pr * pr * (3.0 - 2.0 * pr);
          // overshoot the corners by half a width so meeting lines close up
          transformed.x = -0.5 * uWidth + transformed.x * pr * (1.0 + uWidth);
          transformed.yz *= uWidth;
          if (pr <= 0.0) transformed = vec3(0.0);
        }`,
      );
  };
  m.customProgramCacheKey = () => "inked-bar";
  return m;
}

// ---- The scene ----------------------------------------------------------------

const intro: IntroScene = {
  name: "inked",
  duration: T_END,
  background: PAPER,
  build({ renderer, scene, camera, layout }) {
    const { targets, dotTarget, ox, total } = layout;

    // ---- Pieces: the landscape, the word, the dot ----
    const all = landscape();
    for (const p of targets) {
      const x = Math.round(p.x);
      const y = Math.round(p.y - 0.5);
      all.set(key(x, y, 0), { x, y, z: 0, colour: INK, part: Part.Word });
    }
    const dotX0 = Math.round(dotTarget.x - 0.5);
    for (let dx = 0; dx < 2; dx++)
      for (let y = 0; y < 2; y++) all.set(key(dotX0 + dx, y, 0), { x: dotX0 + dx, y, z: 0, colour: VERMILION, part: Part.Dot });
    const solid = new Set(all.keys());
    const pieces = [...all.values()].filter((p) => !hidden(p, solid));

    // when each block's outline and colour come
    const sweep = (x: number) => clamp01((x - ox) / total);
    const land = pieces.filter((p) => p.part === Part.Land);
    const cx = 0;
    const cz = -18 + LAND_BACK;
    const far = Math.max(1e-3, ...land.map((p) => Math.hypot(p.x - cx, p.z - cz)));
    const outlineAt = (p: Piece) => LINES_END * sweep(p.x);
    const paintAt = (p: Piece) =>
      p.part === Part.Word
        ? FILL_START + FILL_SPAN * sweep(p.x)
        : p.part === Part.Dot
          ? DOT_AT
          : FLOOD_START + (FLOOD_END - FLOOD_START - PAINT_LEN) * (Math.hypot(p.x - cx, p.z - cz) / far);

    // ---- Light (only for the paper's shadow; the blocks shade themselves from LIGHT) ----
    const sun = new DirectionalLight(0xffffff, 1);
    sun.position.copy(LIGHT).multiplyScalar(70);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -48;
    sun.shadow.camera.right = 48;
    sun.shadow.camera.top = 40;
    sun.shadow.camera.bottom = -40;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 160;
    sun.shadow.bias = -0.0005;
    sun.shadow.radius = 3;
    scene.add(sun);

    // Paper: the page's own colour, only the shadows drawn on it (no horizon line). Shadows
    // print in with the colour, so the line-art phase is pure lines on paper.
    const shadowMat = new ShadowMaterial({ color: INK, opacity: 0 });
    const paper = new Mesh(new PlaneGeometry(600, 600), shadowMat);
    paper.rotation.x = -Math.PI / 2;
    paper.receiveShadow = true;
    scene.add(paper);

    const shared = { uLight: { value: LIGHT.clone() }, uDot: { value: 5 } };
    const barUniforms = { uTime: { value: 0 }, uWidth: { value: 0.08 } };
    const bars = barMaterial(barUniforms);

    // ---- One set of blocks + outlines per group (the dot gets its own, so it can knock) ----
    const m4 = new Matrix4();
    const q = new Quaternion();
    const xAxis = new Vector3(1, 0, 0);
    const one = new Vector3(1, 1, 1);
    const pos = new Vector3();

    function makeSet(list: Piece[], halftone: number, origin: Vector3) {
      const geo = new BoxGeometry(1, 1, 1);
      const shade = new Float32Array(list.length);
      geo.setAttribute("aShade", new InstancedBufferAttribute(shade, 1));
      const mesh = new InstancedMesh(geo, blockMaterial(shared, halftone), list.length);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      list.forEach((p, i) => {
        m4.makeTranslation(p.x - origin.x, p.y + 0.5 - origin.y, p.z - origin.z);
        mesh.setMatrixAt(i, m4);
        mesh.setColorAt(i, PAPER);
      });

      const edges = list.flatMap((p) => silhouette(p, solid).map((e) => ({ ...e, at: outlineAt(p) })));
      const barGeo = new BoxGeometry(1, 1, 1).translate(0.5, 0, 0);
      barGeo.setAttribute("aStart", new InstancedBufferAttribute(new Float32Array(edges.map((e) => e.at)), 1));
      const lines = new InstancedMesh(barGeo, bars, edges.length);
      lines.frustumCulled = false;
      edges.forEach((e, i) => {
        q.setFromUnitVectors(xAxis, e.dir);
        m4.compose(pos.copy(e.a).sub(origin), q, one);
        lines.setMatrixAt(i, m4);
      });
      return {
        list,
        mesh,
        lines,
        shade,
        outline: list.map(outlineAt),
        paint: list.map(paintAt),
      };
    }

    const main = makeSet(
      pieces.filter((p) => p.part !== Part.Dot),
      1,
      new Vector3(),
    );
    scene.add(main.mesh, main.lines);

    // the dot, in a group whose origin is its bottom centre so it can knock in place
    const dotOrigin = new Vector3(dotTarget.x, 0, dotTarget.z);
    const dotGroup = new Group();
    dotGroup.position.copy(dotOrigin);
    const dot = makeSet(
      pieces.filter((p) => p.part === Part.Dot),
      0.4,
      dotOrigin,
    );
    dotGroup.add(dot.mesh, dot.lines);
    scene.add(dotGroup);

    // ---- Camera framing ----
    // Fixed direction, a little above and looking slightly down; only the distance changes.
    const fwd = new Vector3(0, -Math.sin(PITCH), -Math.cos(PITCH));
    const up = new Vector3(0, Math.cos(PITCH), -Math.sin(PITCH));
    const right = new Vector3(1, 0, 0);
    // every block's corners, to fit them all whatever the screen's shape
    const corners: Vector3[] = [];
    for (const p of pieces)
      for (const dx of [-0.5, 0.5]) for (const dy of [0, 1]) for (const dz of [-0.5, 0.5]) corners.push(new Vector3(p.x + dx, p.y + dy, p.z + dz));
    // aim at the middle of the composition as seen from the camera's direction
    let uMin = Infinity;
    let uMax = -Infinity;
    for (const c of corners) {
      const u = c.dot(up);
      uMin = Math.min(uMin, u);
      uMax = Math.max(uMax, u);
    }
    const p0 = new Vector3(0, 0, -10);
    const look = p0.clone().addScaledVector(up, (uMin + uMax) / 2 - p0.dot(up));
    // each corner relative to the look point: depth along fwd, offsets across and up
    const rel = corners.map((c) => {
      const v = c.clone().sub(look);
      return { s: v.dot(fwd), u: Math.abs(v.dot(up)), x: Math.abs(v.dot(right)) };
    });
    const wordDepth = new Vector3(0, 3.5, 0).sub(look).dot(fwd);
    let dist = 60;

    function resize(width: number, height: number) {
      const tv = Math.tan((camera.fov * Math.PI) / 360);
      const th = tv * camera.aspect;
      const margin = 1.1;
      // the distance at which every corner is inside the frame (perspective included)
      let d = 0;
      for (const r of rel) d = Math.max(d, (r.u * margin) / tv - r.s, (r.x * margin) / th - r.s);
      dist = Math.max(d, 25);
      // lines about 1.6 CSS px thick on the word, within sane bounds in world units
      const pxPerUnit = height / (2 * (dist + wordDepth) * tv);
      barUniforms.uWidth.value = Math.min(0.14, Math.max(0.05, 1.6 / pxPerUnit));
      shared.uDot.value = 4.5 * renderer.getPixelRatio() * Math.max(1, Math.min(1.6, width / 1600));
    }

    // ---- Animation (a pure function of t) ----
    const col = new Color();

    function pose(set: ReturnType<typeof makeSet>, t: number) {
      for (let i = 0; i < set.list.length; i++) {
        const o = span(t, set.outline[i], set.outline[i] + LINE_LEN);
        const len = set.list[i].part === Part.Dot ? DOT_LEN : PAINT_LEN;
        const p = smooth(span(t, set.paint[i], set.paint[i] + len));
        col.copy(PAPER).lerp(set.list[i].colour, p);
        set.mesh.setColorAt(i, col);
        // nearly flat while it is line art; the shading prints in with the colour
        set.shade[i] = 0.14 * o + 0.86 * p;
      }
      if (set.mesh.instanceColor) set.mesh.instanceColor.needsUpdate = true;
      (set.mesh.geometry.getAttribute("aShade") as InstancedBufferAttribute).needsUpdate = true;
    }

    function update(t: number) {
      barUniforms.uTime.value = t;
      pose(main, t);
      pose(dot, t);

      // the dot goes in with a knock: a quick swell that settles
      const k = span(t, DOT_AT, DOT_AT + KNOCK_LEN);
      const s = 1 + 0.16 * Math.sin(Math.PI * k) * (1 - k);
      dotGroup.scale.setScalar(s);

      shadowMat.opacity = 0.12 * easeInOutCubic(span(t, FLOOD_START, FLOOD_END));

      // slow push in, settled before the hold
      const c = easeOutCubic(span(t, 0, CAMERA_SETTLE));
      const d = dist * (1.08 - 0.08 * c);
      camera.position.copy(look).addScaledVector(fwd, -d);
      camera.lookAt(look);
    }

    return { update, resize };
  },
};

export default intro;
