// Big Bang (candidate 6): vox.fail bins/vox-client/examples/intro_big_bang.rs.
//
// Black, then a single point of light flares and the universe bursts out of it in
// voxels: white-hot blocks thrown outward, cooling through VERMILION to STEEL as
// they fly. The expansion slows and the blocks clump into a few small spiral
// galaxies and star clusters, turning in the dark. Then the galaxies stream, block
// by block, into the wordmark, which ends in softly glowing PAPER blocks in front of
// a field of faint leftover stars. A single ember stays where the flash was; at the
// end it flies to the dot's place and settles there as a VERMILION glow.
//
// Light on dark: every block is unlit (MeshBasicMaterial) with an HDR per-instance
// colour, and an UnrealBloomPass turns everything over the threshold into glow.
// The cube faces carry fixed vertex shades so the blocks still read as blocks.
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Euler,
  HalfFloatType,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  Quaternion,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import {
  easeInCubic,
  easeInOutCubic,
  easeOutCubic,
  fitDistance,
  PAPER,
  rng,
  span,
  STEEL,
  VERMILION,
  type IntroScene,
} from "../harness";

// Timeline, seconds (the spec's).
const T_FLASH = 0.4; // the point of light flares
const T_BURST = 1.6; // expansion over; matter starts to clump
const T_FORMED = 2.3; // galaxies fully formed (they keep turning)
const T_WORD = 2.8; // galaxies start streaming into the word
const T_WORD_END = 3.8; // every block in its cell
const T_EMBER_ON = 0.8; // the ember shows as the flash fades
const T_EMBER_FLY = 3.8; // the ember leaves for the dot
const T_EMBER_LAND = 4.2; // ...and is the dot
const T_CAM_END = 3.9; // camera still from here
const T_END = 5.0;

const BLOCK = 0.9; // a word block, in 1-unit cells
const EXTRA = 330; // blocks that do not become the word (galaxy matter, then stars)
const BACK_STARS = 300; // faint static points behind everything
const WORD_FLIGHT = 0.42;
const WORD_STAGGER = 0.5; // left to right
const WORD_LIFT = 1.6;
const GALAXY_R = 5.2;
const CLUSTER_R = 2.1;
const SPIN = 1.5;
const EMBER_SIZE = 0.5;

// Emissive strengths (HDR multipliers on the colour before tone mapping).
const WORD_GLOW = 1.35; // just over the bloom threshold: a soft glow, still crisp
const DOT_GLOW = 1.15; // above ~1.3 the ACES curve washes VERMILION out to salmon
const EMBER_DIM = 1.6;
const BLOOM_THRESHOLD = 0.72;

type Group = { centre: Vector3; drift: Vector3; q: Quaternion; dir: number; spiral: boolean };

type Mote = {
  thrown: Vector3; // offset from the flash point at the end of the burst
  delay: number; // leaves the flash this long after T_FLASH
  axis: Vector3;
  spin: number;
  group: number;
  arm: number; // spiral: start angle; cluster: unused
  radius: number;
  depth: number; // spiral: off the disc plane
  local: Vector3; // cluster: offset in the ball
  heat: number; // 0 white-hot core .. 1 cool rim
  // word blocks
  cell: Vector3 | null;
  start: number;
  // leftover stars: normalised screen place and depth, placed in resize()
  su: number;
  sv: number;
  sz: number;
  bright: number;
};

/** A soft round glow: white in the middle fading to nothing at the rim. */
function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.18, "rgba(255,255,255,0.55)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.12)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

/** A unit cube whose faces carry fixed shades (front brightest), so unlit blocks read as cubes. */
function shadedBox() {
  const geo = new BoxGeometry(1, 1, 1);
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z, four vertices each.
  const shades = [0.7, 0.7, 0.84, 0.5, 1.0, 0.55];
  const col = new Float32Array(24 * 3);
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) col.set([shades[f], shades[f], shades[f]], (f * 4 + v) * 3);
  geo.setAttribute("color", new BufferAttribute(col, 3));
  return geo;
}

const intro: IntroScene = {
  name: "big-bang",
  duration: T_END,
  background: new Color("#050608"),
  build({ renderer, scene, camera, layout }) {
    const { targets, dotTarget, ox, total } = layout;
    const centre = new Vector3(0, 3.5, 0); // the logo's middle; the camera aims here
    const origin = new Vector3(0, 3.5, 3); // the singularity, a little in front of the word

    // ---- Post: bloom ----
    // Own MSAA target (the composer's default has none, so edges would alias).
    const rt = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
    const composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new Vector2(256, 256), 0.6, 0.45, BLOOM_THRESHOLD);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    // ---- Objects ----
    const box = shadedBox();
    const glowTex = glowTexture();

    const N = targets.length + EXTRA;
    const blocks = new InstancedMesh(box, new MeshBasicMaterial({ vertexColors: true }), N);
    blocks.frustumCulled = false; // instances move far from where any cached bound was taken
    scene.add(blocks);

    // The flash: a hot core and a big soft glow.
    const flash = new Sprite(
      new SpriteMaterial({ map: glowTex, blending: AdditiveBlending, depthWrite: false, transparent: true }),
    );
    flash.position.copy(origin);
    scene.add(flash);

    // The ember / dot, and its halo.
    const emberMat = new MeshBasicMaterial({ vertexColors: true });
    const ember = new Mesh(box, emberMat);
    scene.add(ember);
    const halo = new Sprite(
      new SpriteMaterial({ map: glowTex, blending: AdditiveBlending, depthWrite: false, transparent: true }),
    );
    scene.add(halo);

    // Faint background stars (cheap points), placed for the screen's shape in resize().
    const starGeo = new BufferGeometry();
    const starPos = new Float32Array(BACK_STARS * 3);
    const starCol = new Float32Array(BACK_STARS * 3);
    starGeo.setAttribute("position", new BufferAttribute(starPos, 3));
    starGeo.setAttribute("color", new BufferAttribute(starCol, 3));
    const starMat = new PointsMaterial({
      size: 1.6,
      sizeAttenuation: false,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    });
    const backStars = new Points(starGeo, starMat);
    backStars.frustumCulled = false;
    scene.add(backStars);

    // ---- Seeded structure ----
    const r = rng(0xb16b);
    const groups: Group[] = [
      // four spiral galaxies across the width, alternating up and down
      [-23, 6.6, -2],
      [-8, 0.6, 1],
      [8.5, 6.4, -1],
      [23.5, 0.8, 0],
    ].map(([x, y, z], i) => ({
      centre: new Vector3(x, y, z),
      drift: new Vector3((r() - 0.5) * 1.2, (r() - 0.5) * 0.8, 0),
      q: new Quaternion().setFromEuler(new Euler((0.35 + r() * 0.35) * (i % 2 ? 1 : -1), (r() - 0.5) * 0.6, r() * 6.28)),
      dir: i % 2 ? 1 : -1,
      spiral: true,
    }));
    // two small star clusters
    for (const [x, y, z] of [
      [-15.5, -2, -2],
      [15.5, 9.5, -3],
    ]) {
      groups.push({
        centre: new Vector3(x, y, z),
        drift: new Vector3((r() - 0.5) * 0.8, (r() - 0.5) * 0.6, 0),
        q: new Quaternion(),
        dir: 1,
        spiral: false,
      });
    }
    const spirals = groups.filter((g) => g.spiral).length;

    const unit = () => {
      // uniform direction on the sphere
      const z = r() * 2 - 1;
      const a = r() * Math.PI * 2;
      const s = Math.sqrt(1 - z * z);
      return new Vector3(Math.cos(a) * s, z, Math.sin(a) * s);
    };

    const motes: Mote[] = [];
    for (let i = 0; i < N; i++) {
      const isWord = i < targets.length;
      const cell = isWord ? targets[i] : null;
      let group: number;
      if (cell) {
        // the galaxy nearest the cell, so each galaxy writes its own stretch of the word
        let best = 0;
        for (let g = 0; g < spirals; g++)
          if (Math.abs(groups[g].centre.x - cell.x) < Math.abs(groups[best].centre.x - cell.x)) best = g;
        group = best;
      } else {
        group = r() < 0.8 ? Math.floor(r() * spirals) : spirals + Math.floor(r() * (groups.length - spirals));
      }
      const spiral = groups[group].spiral;
      const dir = unit();
      dir.z *= 0.6;
      const radius = spiral ? 0.35 + GALAXY_R * Math.pow(r(), 0.75) : CLUSTER_R * Math.pow(r(), 1.4);
      const local = spiral ? new Vector3() : unit().multiplyScalar(radius);
      motes.push({
        thrown: dir.multiplyScalar(9 + r() * 19),
        delay: r() * 0.12,
        axis: unit(),
        spin: 3 + r() * 7,
        group,
        arm: (i % 2) * Math.PI + (r() - 0.5) * 0.5,
        radius,
        depth: (r() - 0.5) * 0.6,
        local,
        heat: spiral ? Math.pow(radius / (GALAXY_R + 0.35), 0.8) : 0.25 + 0.6 * (radius / CLUSTER_R),
        cell,
        start: cell ? T_WORD + ((cell.x - ox) / total) * WORD_STAGGER + r() * 0.07 : 0,
        su: r() * 2 - 1,
        sv: r() * 2 - 1,
        sz: -6 - r() * 34,
        bright: 0.25 + r() * 0.45,
      });
    }
    const backSeeds = Array.from({ length: BACK_STARS }, () => ({
      u: r() * 2 - 1,
      v: r() * 2 - 1,
      z: -12 - r() * 50,
      b: 0.12 + r() * 0.3,
      warm: r(),
    }));

    // ---- Framing (aspect-dependent; everything here is recomputed on resize) ----
    const camNear = new Vector3();
    const camFar = new Vector3();
    const starPlace = motes.map(() => new Vector3());
    let starScale = 0.22;

    function resize(w: number, h: number) {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(w, h);

      // The whole logo, with a margin, at any aspect.
      const d = fitDistance(camera, total + 1, 8, 1.12);
      camNear.set(0, centre.y + d * 0.03, d);
      camFar.set(d * 0.06, centre.y + d * 0.1, d * 1.45);

      // Stars fill the final view, wherever its edges are.
      const tanV = Math.tan((camera.fov * Math.PI) / 360);
      const halfAt = (z: number) => {
        const hh = tanV * (d - z) * 1.02;
        return [hh * camera.aspect, hh] as const;
      };
      starScale = 0.22 * Math.min(3, Math.max(1, d / 70)); // stay visible when the camera is far back (portrait)
      motes.forEach((m, i) => {
        const [hw, hh] = halfAt(m.sz);
        starPlace[i].set(m.su * hw, centre.y + m.sv * hh, m.sz);
      });
      backSeeds.forEach((s, i) => {
        const [hw, hh] = halfAt(s.z);
        starPos.set([s.u * hw, centre.y + s.v * hh, s.z], i * 3);
        const c = s.warm < 0.15 ? VERMILION : s.warm < 0.6 ? STEEL : PAPER;
        starCol.set([c.r * s.b, c.g * s.b, c.b * s.b], i * 3);
      });
      starGeo.attributes.position.needsUpdate = true;
      starGeo.attributes.color.needsUpdate = true;
    }

    // ---- Colour ramps (linear working space, HDR) ----
    const cA = new Color();
    const cOut = new Color();
    /** The expansion: 0 white-hot PAPER, through VERMILION, to 1 cool STEEL; dimmer as it cools. */
    function hotColour(h: number, out: Color) {
      if (h < 0.5) out.copy(PAPER).lerp(VERMILION, h * 2);
      else out.copy(VERMILION).lerp(STEEL, (h - 0.5) * 2);
      return out.multiplyScalar(0.4 + 3.8 * (1 - h));
    }
    /** A galaxy: PAPER cores cooling to STEEL rims (no red, so the arms do not read pink). */
    function galaxyColour(h: number, out: Color) {
      return out.copy(PAPER).lerp(STEEL, h).multiplyScalar(3.2 - 2.5 * h);
    }

    // ---- Posing ----
    const m4 = new Matrix4();
    const pos = new Vector3();
    const tmp = new Vector3();
    const q = new Quaternion();
    const qId = new Quaternion();
    const scl = new Vector3();

    /** Where a mote's group puts it at time t (spiral arm or cluster ball, turning and drifting). */
    function inGroup(m: Mote, t: number, out: Vector3) {
      const g = groups[m.group];
      const dt = Math.max(0, t - T_BURST);
      if (g.spiral) {
        // inner blocks turn faster; the arm winds with radius, so it reads as a spiral
        const turn = (dt * SPIN * g.dir) / (0.5 + m.radius * 0.33);
        const a = m.arm + m.radius * 1.25 * g.dir + turn;
        out.set(Math.cos(a) * m.radius, Math.sin(a) * m.radius, m.depth).applyQuaternion(g.q);
      } else {
        const a = dt * 0.7;
        const c = Math.cos(a);
        const s = Math.sin(a);
        out.set(m.local.x * c + m.local.z * s, m.local.y, -m.local.x * s + m.local.z * c);
      }
      return out.add(g.centre).addScaledVector(g.drift, dt);
    }

    function update(t: number) {
      // Blocks
      for (let i = 0; i < N; i++) {
        const m = motes[i];
        const start = T_FLASH + m.delay;
        if (t < start) {
          m4.makeScale(0, 0, 0);
          blocks.setMatrixAt(i, m4);
          blocks.setColorAt(i, cOut.setRGB(0, 0, 0));
          continue;
        }
        // Out of the flash fast, slowing (outCubic); then pulled into its group.
        const burst = easeOutCubic(span(t, start, T_BURST));
        const clump = easeInOutCubic(span(t, T_BURST, T_FORMED));
        pos.copy(origin).addScaledVector(m.thrown, burst);
        if (clump > 0) pos.lerp(inGroup(m, t, tmp), clump);
        const grow = easeOutCubic(span(t, start, start + 0.12));
        let size = BLOCK * 0.55 * grow;
        q.setFromAxisAngle(m.axis, m.spin * burst + 0.6 * Math.max(0, t - T_BURST));

        // Heat: white-hot leaving the flash, cooling through the burst, then the galaxy's own heat.
        if (t < T_BURST) hotColour(0.85 * span(t, start, T_BURST), cOut);
        else galaxyColour(m.heat, cOut).lerp(hotColour(0.85, cA), 1 - span(t, T_BURST, T_FORMED));

        if (m.cell) {
          // Leaves its galaxy on a little arc into its cell, cooling to the word's PAPER glow.
          const fly = easeInOutCubic(span(t, m.start, m.start + WORD_FLIGHT));
          if (fly > 0) {
            inGroup(m, m.start, pos).lerp(m.cell, fly);
            pos.y += WORD_LIFT * Math.sin(Math.PI * fly);
            q.slerp(qId, fly);
            size = BLOCK * (0.55 + 0.45 * fly);
            cOut.lerp(cA.copy(PAPER).multiplyScalar(WORD_GLOW), fly);
          }
        } else {
          // Fades back into the dark as a small, cool star behind the word.
          const e = easeInOutCubic(span(t, T_WORD, T_WORD_END));
          if (e > 0) {
            pos.lerp(starPlace[i], e);
            size += (starScale - size) * e;
            cOut.lerp(cA.copy(STEEL).lerp(PAPER, 0.4).multiplyScalar(m.bright), e);
          }
        }
        m4.compose(pos, q, scl.setScalar(size));
        blocks.setMatrixAt(i, m4);
        blocks.setColorAt(i, cOut);
      }
      blocks.instanceMatrix.needsUpdate = true;
      if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;

      // Flash: a point that flares and fades fast.
      const f = t < T_FLASH ? 0 : span(t, T_FLASH, T_FLASH + 0.05) * Math.exp(-(t - T_FLASH) * 4);
      flash.visible = f > 0.002;
      flash.scale.setScalar(0.6 + 24 * easeOutCubic(span(t, T_FLASH, T_FLASH + 0.4)));
      flash.material.color.copy(PAPER).multiplyScalar(5 * f);

      // Ember: waits at the flash point, glowing faintly, then arcs to the dot and grows into it.
      const on = easeOutCubic(span(t, T_EMBER_ON, T_EMBER_ON + 0.2));
      const fl = span(t, T_EMBER_FLY, T_EMBER_LAND);
      const fe = easeInOutCubic(fl);
      ember.visible = on > 0;
      halo.visible = on > 0;
      ember.position.lerpVectors(origin, dotTarget, fe);
      ember.position.y += 1.2 * Math.sin(Math.PI * fl);
      const g = easeInCubic(fl);
      const s = EMBER_SIZE * on;
      ember.scale.set(s + (2 - 0.1 - s) * g, s + (2 - 0.1 - s) * g, s + (BLOCK - s) * g);
      const pulse = fl > 0 ? 1 : 0.85 + 0.15 * Math.sin(t * 7); // a faint breath while it waits
      emberMat.color.copy(VERMILION).multiplyScalar((EMBER_DIM + (DOT_GLOW - EMBER_DIM) * fe) * pulse);
      halo.position.copy(ember.position);
      halo.position.z += 0.6;
      halo.scale.setScalar((3.2 + 1.3 * g) * on);
      halo.material.color.copy(VERMILION).multiplyScalar((0.7 - 0.25 * g) * pulse * on);

      // Background stars come up as the word forms.
      starMat.opacity = easeInOutCubic(span(t, T_FORMED, T_WORD_END));
      backStars.visible = starMat.opacity > 0;

      // Bloom: blazing at the flash, hot through the burst, a soft glow at the end.
      const hot = span(t, T_FLASH - 0.05, T_FLASH + 0.05) * (1 - span(t, T_FORMED, T_WORD_END));
      bloom.strength = 0.55 + 0.35 * hot + 1.6 * f;

      // Camera: starts far back, pushes in slowly, and stops still on the word.
      const c = easeInOutCubic(span(t, 0, T_CAM_END));
      camera.position.lerpVectors(camFar, camNear, c);
      camera.lookAt(centre);
    }

    return { update, resize, render: () => composer.render() };
  },
};

export default intro;
