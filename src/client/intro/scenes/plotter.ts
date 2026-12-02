// Plotter: vox.fail bins/vox-client/examples/intro_plotter.rs (studio-intro.md, candidate 2).
//
// A pen plotter built of steel blocks prints the wordmark lying flat on the paper.
// Two rails run along the sheet's sides; a gantry (a beam on two posts) rides them
// and steps from row to row; a carriage runs along the beam, and a pen with a
// VERMILION cap, clamped to the carriage's front, dips onto the paper. Rows are
// printed top to bottom, each pass going the other way (serpentine), each ink block
// appearing as the pen passes over its cell. Then the carriage runs to the dot's
// place, the pen dips once more and leaves the red dot, and the gantry runs off
// toward (and past) the camera, which has eased round from a three-quarter view of
// the machine to look down on the finished word.
//
// Everything is posed from t alone (head(t) gives the pen's x, the gantry's z and
// how far down the pen is), so any frame can be drawn on its own.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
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
  type Material,
} from "three";
import {
  clamp01,
  easeInCubic,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  INK,
  PAPER,
  span,
  STEEL,
  VERMILION,
  type IntroScene,
} from "../harness";

// ---- Timeline (seconds) ------------------------------------------------------
// Seven passes of 0.4 s from 0.2 s, so the last ends at 3.0 s. Inside a pass: the
// pen lifts (0 to 0.04), the gantry steps to the row (0.04 to 0.10), the pen comes
// down (0.10 to 0.14), then it sweeps the row (0.14 to 0.40).
const START = 0.2;
const PASS = 0.4;
const ROWS = 7;
const LIFT = 0.04;
const STEP_END = 0.1;
const SWEEP_AT = 0.14;
const SWEEP_LEN = PASS - SWEEP_AT;
// The dot: glide to it 3.0 to 3.15, dip 3.15 to 3.22 (the dot appears on touch),
// lift by 3.30.
const DOT_GO = 3.0;
const DOT_GLIDE = 0.15;
const DOT_AT = 3.15;
const DOT_PRINT = 3.22;
const DOT_LIFT = 0.08;
// The gantry parks: runs off toward the camera, gone by 3.72.
const PARK_T = 3.34;
const PARK_LEN = 0.38;
// Camera: drifts round the machine while it prints, then eases to look down.
const CAM_DRIFT_END = 2.6;
const CAM_FINAL_AT = 2.3;
const CAM_FINAL_END = 3.45;
const T_END = 4.4;

// ---- Geometry (1 unit = 1 cell) -------------------------------------------------
const INK_W = 0.9;
const INK_H = 0.15;
/** The rails run along z at these x, outside the final view (which fits ±36.4). */
const RAIL_X = 44;
const RAIL_W = 1.2;
const RAIL_H = 1.0;
const RAIL_BACK = -6; // rails end just behind the word's top row
/** The beam's centre height, and its size. */
const BEAM_Y = 5.4;
const BEAM_H = 1.2;
const BEAM_D = 1.6;
const POST_W = 2.4;
const CARRIAGE = { w: 2.6, h: 2.4, d: 2.6 };
/** The pen hangs this far in front (+z) of the beam's centre line. */
const PEN_OFF = 2.0;
const TIP_H = 0.35;
const BODY_H = 3.2;
const BODY_R = 0.26;
const CAP_H = 0.9;
const CAP_R = 0.44;
/** The pen tip's height when down (on the ink) and lifted. */
const PEN_DOWN = INK_H;
const PEN_UP = INK_H + 1.0;
/** Sweep reach: a little past the word's outermost cell centres. */
const X_PAD = 1.0;

const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};

const intro: IntroScene = {
  name: "plotter",
  duration: T_END,
  background: PAPER,
  build({ scene, camera, layout }) {
    const { cells, total, targets, dotTarget } = layout;

    // ---- The flat logo on the paper ----
    // x as in the upright layout; row (cells[i].y, 0 = top) → z, the top row farthest
    // from the reader, so it reads from +z looking down.
    const rowZ = (row: number) => row - 3;
    const cellX = targets.map((p) => p.x);
    const cellRow = cells.map((c) => c.y);
    const dotX = dotTarget.x;
    const dotZ = (rowZ(5) + rowZ(6)) / 2; // the dot fills the bottom two rows

    const xs = cellX.slice().sort((a, b) => a - b);
    const xMin = xs[0] - X_PAD;
    const xMax = xs[xs.length - 1] + X_PAD;

    /** The pen's x at the start and end of a pass: even rows left to right, odd rows back. */
    const sweep = (row: number): [number, number] => (row % 2 === 0 ? [xMin, xMax] : [xMax, xMin]);

    /** When the pen passes over x in `row`. */
    const printTime = (row: number, x: number) => {
      const [from, to] = sweep(row);
      return START + row * PASS + SWEEP_AT + (SWEEP_LEN * (x - from)) / (to - from);
    };
    const inkAt = cells.map((_, i) => printTime(cellRow[i], cellX[i]));

    // Park position (set in resize from the final camera): past the camera.
    let parkZ = 60;

    /** The head at t: pen x, gantry (pen) z, and how far down the pen is (0 up, 1 down). */
    function head(t: number): { px: number; gz: number; down: number } {
      const row = Math.min(ROWS - 1, Math.max(0, Math.floor((t - START) / PASS)));
      const lt = t - (START + row * PASS);
      const [from, to] = sweep(row);
      const cur = rowZ(row);
      const prev = rowZ(Math.max(0, row - 1));

      let gz = lt < LIFT ? prev : lt < STEP_END ? prev + (cur - prev) * smooth((lt - LIFT) / (STEP_END - LIFT)) : cur;
      let px = lt < SWEEP_AT ? from : lt < PASS ? from + ((to - from) * (lt - SWEEP_AT)) / SWEEP_LEN : to;
      let down: number;
      if (lt < LIFT) down = row === 0 ? 0 : 1 - smooth(lt / LIFT);
      else if (lt < STEP_END) down = 0;
      else if (lt < SWEEP_AT) down = smooth((lt - STEP_END) / (SWEEP_AT - STEP_END));
      else if (lt < PASS) down = 1;
      else down = 1 - smooth((lt - PASS) / LIFT); // lifts after the last pass

      // Glide to the dot, dip once, lift.
      if (t >= DOT_GO) {
        const p = smooth((t - DOT_GO) / DOT_GLIDE);
        gz = cur + (dotZ - cur) * p;
        px = to + (dotX - to) * p;
      }
      if (t >= DOT_AT) {
        down = t < DOT_PRINT ? smooth((t - DOT_AT) / (DOT_PRINT - DOT_AT)) : 1 - smooth((t - DOT_PRINT) / DOT_LIFT);
      }
      // Park: the gantry runs off toward the camera, accelerating away.
      if (t >= PARK_T) {
        const p = easeInCubic(span(t, PARK_T, PARK_T + PARK_LEN));
        gz = dotZ + (parkZ - dotZ) * p;
      }
      return { px, gz, down };
    }

    // ---- Lights ----
    scene.add(new HemisphereLight(0xffffff, 0xd9d3c2, 1.5));
    const sun = new DirectionalLight(0xffffff, 2.4);
    sun.position.set(-18, 40, 28);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -52;
    sun.shadow.camera.right = 52;
    sun.shadow.camera.top = 34;
    sun.shadow.camera.bottom = -34;
    sun.shadow.camera.far = 140;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    sun.shadow.radius = 4;
    scene.add(sun);

    // Paper: only the shadows drawn on it, so there is no horizon line.
    const paper = new Mesh(new PlaneGeometry(1600, 1600), new ShadowMaterial({ color: INK, opacity: 0.16 }));
    paper.rotation.x = -Math.PI / 2;
    paper.receiveShadow = true;
    scene.add(paper);

    // ---- Materials ----
    const steel = new MeshStandardMaterial({ color: STEEL, roughness: 0.42, metalness: 0.35 });
    const steelDark = new MeshStandardMaterial({ color: STEEL.clone().multiplyScalar(0.72), roughness: 0.5, metalness: 0.35 });
    const capMat = new MeshStandardMaterial({ color: VERMILION, roughness: 0.38, metalness: 0.1 });
    const inkMat = new MeshStandardMaterial({ color: INK, roughness: 0.32, metalness: 0.05 });
    const redMat = new MeshStandardMaterial({ color: VERMILION, roughness: 0.32 });

    const unitBox = new BoxGeometry(1, 1, 1);
    const box = (mat: Material, w: number, h: number, d: number, x: number, y: number, z: number) => {
      const m = new Mesh(unitBox, mat);
      m.scale.set(w, h, d);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      return m;
    };

    // ---- Rails (static; their length is set in resize, to reach the park position) ----
    const rails = [-RAIL_X, RAIL_X].map((x) => {
      const rail = box(steel, RAIL_W, RAIL_H, 1, x, RAIL_H / 2, 0);
      const backStop = box(steelDark, RAIL_W + 0.6, RAIL_H + 0.5, 0.8, x, (RAIL_H + 0.5) / 2, RAIL_BACK + 0.4);
      const frontStop = box(steelDark, RAIL_W + 0.6, RAIL_H + 0.5, 0.8, x, (RAIL_H + 0.5) / 2, 0);
      scene.add(rail, backStop, frontStop);
      return { rail, frontStop };
    });

    // ---- Gantry: beam on two posts riding the rails; group z = pen z - PEN_OFF ----
    const gantry = new Group();
    const postBottom = RAIL_H;
    const postTop = BEAM_Y - BEAM_H / 2;
    gantry.add(box(steel, 2 * RAIL_X + POST_W, BEAM_H, BEAM_D, 0, BEAM_Y, 0));
    for (const x of [-RAIL_X, RAIL_X]) {
      gantry.add(box(steel, POST_W * 0.75, postTop - postBottom, POST_W * 0.75, x, (postTop + postBottom) / 2, 0));
      // the shoe that rides the rail, and a cap block where the beam meets the post
      gantry.add(box(steelDark, POST_W, 0.6, POST_W * 1.3, x, postBottom + 0.3, 0));
      gantry.add(box(steelDark, POST_W, BEAM_H + 0.4, BEAM_D + 0.6, x, BEAM_Y, 0));
    }
    scene.add(gantry);

    // ---- Carriage: wraps the beam; the pen clamp hangs off its front ----
    const carriage = new Group();
    carriage.add(box(steelDark, CARRIAGE.w, CARRIAGE.h, CARRIAGE.d, 0, BEAM_Y, 0));
    const plateTop = BEAM_Y - CARRIAGE.h / 2 + 0.2;
    const collarY0 = 2.6;
    const collarY1 = 3.3;
    carriage.add(box(steel, 1.1, plateTop - collarY0, 0.2, 0, (plateTop + collarY0) / 2, CARRIAGE.d / 2 + 0.1));
    carriage.add(box(steel, 1.1, collarY1 - collarY0, 1.1, 0, (collarY0 + collarY1) / 2, PEN_OFF - 0.05));
    scene.add(carriage);

    // ---- Pen: origin at its tip ----
    const pen = new Group();
    const tip = new Mesh(new ConeGeometry(BODY_R, TIP_H, 20), inkMat);
    tip.rotation.x = Math.PI; // point down
    tip.position.y = TIP_H / 2;
    const body = new Mesh(new CylinderGeometry(BODY_R, BODY_R, BODY_H, 20), steel);
    body.position.y = TIP_H + BODY_H / 2;
    const cap = new Mesh(new CylinderGeometry(CAP_R, CAP_R, CAP_H, 24), capMat);
    cap.position.y = TIP_H + BODY_H + CAP_H / 2;
    for (const m of [tip, body, cap]) {
      m.castShadow = true;
      pen.add(m);
    }
    scene.add(pen);

    // ---- Ink: one flat block per cell ----
    const blocks = new InstancedMesh(new BoxGeometry(INK_W, INK_H, INK_W), inkMat, cells.length);
    blocks.castShadow = true;
    blocks.receiveShadow = true;
    scene.add(blocks);

    const dot = new Mesh(new BoxGeometry(2 - (1 - INK_W), INK_H, 2 - (1 - INK_W)), redMat);
    dot.castShadow = true;
    dot.receiveShadow = true;
    scene.add(dot);

    // ---- Camera framing ----
    const FINAL_PITCH = (68 * Math.PI) / 180; // looking down, slightly tilted toward the reader
    const lookPrint = new Vector3(0, 1.2, -0.5);
    const lookFinal = new Vector3(0, 0, 0);
    const camPrintA = new Vector3();
    const camPrintB = new Vector3();
    const camFinal = new Vector3();
    const dirA = new Vector3(-0.5, 0.52, 0.69).normalize();
    const dirB = new Vector3(0.3, 0.58, 0.76).normalize();

    function resize() {
      const vfov = (camera.fov * Math.PI) / 180;
      const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
      // Final: the whole logo (65 wide) across the view, with a margin; the word is
      // only 7 deep, so the height almost never binds.
      const dFinal = Math.max((total * 0.56) / Math.tan(hfov / 2), (7 * 0.8) / Math.tan(vfov / 2), 30);
      camFinal.set(0, Math.sin(FINAL_PITCH) * dFinal, Math.cos(FINAL_PITCH) * dFinal).add(lookFinal);
      // Printing: the whole machine (rails ±44; at three-quarters the near ends spread wider, so fit ~104).
      const dPrint = Math.max((104 * 0.53) / Math.tan(hfov / 2), (40 * 0.55) / Math.tan(vfov / 2), 40);
      camPrintA.copy(dirA).multiplyScalar(dPrint).add(lookPrint);
      camPrintB.copy(dirB).multiplyScalar(dPrint).add(lookPrint);
      // The gantry parks wholly behind the final camera (every view ray points to -z),
      // and the rails reach just past it.
      parkZ = camFinal.z + PEN_OFF + POST_W + 4;
      const railFront = parkZ - PEN_OFF + POST_W + 1;
      for (const r of rails) {
        r.rail.scale.z = railFront - RAIL_BACK;
        r.rail.position.z = (railFront + RAIL_BACK) / 2;
        r.frontStop.position.z = railFront - 0.4;
      }
    }
    resize();

    // ---- Animation ----
    const m4 = new Matrix4();
    const pos = new Vector3();
    const q = new Quaternion();
    const scl = new Vector3();
    const zero = new Matrix4().makeScale(0, 0, 0);
    const look = new Vector3();
    const eye = new Vector3();

    function update(t: number) {
      const { px, gz, down } = head(t);
      gantry.position.z = gz - PEN_OFF;
      carriage.position.set(px, 0, gz - PEN_OFF);
      pen.position.set(px, PEN_UP + (PEN_DOWN - PEN_UP) * down, gz);

      // Ink blocks pop in as the pen passes their cell.
      for (let i = 0; i < cells.length; i++) {
        const g = span(t, inkAt[i], inkAt[i] + 0.08);
        if (g <= 0) {
          blocks.setMatrixAt(i, zero);
          continue;
        }
        const sy = Math.max(0.001, easeOutBack(g));
        const sxz = 0.55 + 0.45 * easeOutCubic(g);
        pos.set(cellX[i], (INK_H * sy) / 2, rowZ(cellRow[i]));
        m4.compose(pos, q, scl.set(sxz, sy, sxz));
        blocks.setMatrixAt(i, m4);
      }
      blocks.instanceMatrix.needsUpdate = true;

      // The dot, laid as the pen touches.
      const g = span(t, DOT_PRINT, DOT_PRINT + 0.12);
      dot.visible = g > 0;
      const sy = Math.max(0.001, easeOutBack(g));
      const sxz = 0.5 + 0.5 * easeOutBack(g);
      dot.scale.set(sxz, sy, sxz);
      dot.position.set(dotX, (INK_H * sy) / 2, dotZ);

      // Camera: a three-quarter view drifting round while it prints, then down onto the word.
      const drift = easeInOutCubic(span(t, 0, CAM_DRIFT_END));
      eye.lerpVectors(camPrintA, camPrintB, drift);
      const c = easeInOutCubic(span(t, CAM_FINAL_AT, CAM_FINAL_END));
      eye.lerp(camFinal, c);
      look.lerpVectors(lookPrint, lookFinal, c);
      camera.position.copy(eye);
      camera.lookAt(look);
    }

    return { update, resize };
  },
};

export default intro;
