// Letterpress: vox.fail bins/vox-client/examples/intro_letterpress.rs (candidate 5).
//
// A printing press made of STEEL blocks: a heavy platen carrying the wordmark as
// raised INK type (backwards seen from below, as type is) hangs over the paper.
// It falls fast and hits (a short decaying camera shake), rests, and lifts away
// to show the word printed flat on the paper in INK. The whole press then rises
// clear while the camera climbs from a low three-quarter view to look down on
// the sheet. A small hand stamp with a 2 × 2 VERMILION face and a STEEL knob
// comes down in the dot's place, knocks, and lifts away, leaving the red dot.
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
  ShadowMaterial,
  Vector3,
} from "three";
import {
  easeInCubic,
  easeInOutCubic,
  easeOutCubic,
  fitDistance,
  INK,
  span,
  STEEL,
  VERMILION,
  PAPER,
  type IntroScene,
} from "../harness";

// Timeline, seconds (the spec's).
const T_FALL = 0.3; // the platen hangs until here, then falls
const T_HIT = 0.92; // type meets paper: the word is printed, the shake starts
const T_LIFT = 1.0; // platen starts lifting
const T_LIFT_END = 1.6;
const T_PRESS_UP = 1.45; // the whole press rises clear of the final view
const T_PRESS_GONE = 2.05;
const T_RISE = 1.6; // camera climbs to the top-down view
const T_RISE_END = 2.4;
const T_STAMP_DOWN = 1.95; // stamp starts falling
const T_STAMP = 2.4; // stamp knocks: the dot is printed
const T_STAMP_GONE = 2.9;
const T_END = 4.0; // logo still from ~2.9

// The press, in world units (1 unit = 1 wordmark cell).
const PLATEN_T = 1.6; // platen thickness
const TYPE_H = 0.6; // raised type height under the platen
const INK_T = 0.04; // printed ink film
const INK_Y = 0.005; // ink film's underside, just off the ground (no z-fight)
const PLATEN_HANG = 12; // platen centre while hanging
const PLATEN_HIT = INK_Y + INK_T + TYPE_H + PLATEN_T / 2; // type face on the ink
const PRESS_TOP = 18; // underside of the top beam
const COL_W = 2;
const COL_D = 3.4;
const RAM_W = 3;

const START_AZIMUTH = (34 * Math.PI) / 180; // three-quarter view, from the left front
const START_EYE_Y = 1.2; // low: under the platen, looking up at its type
const FINAL_ELEVATION = (64 * Math.PI) / 180; // slightly tilted, not straight down

const intro: IntroScene = {
  name: "letterpress",
  duration: T_END,
  background: PAPER,
  build({ scene, camera, layout }) {
    const { cells, total, targets, dotTarget } = layout;
    const rows = 7;
    // Flat sheet position for a standing target: x stays, the top row goes to -z
    // (far side), so from a camera in front and above the word reads upright.
    const flatZ = (y: number) => rows / 2 - y;

    const platenW = total + 5;
    const platenD = rows + 4;
    const colX = platenW / 2 + 0.2 + COL_W / 2;

    // ---- Lights ----
    scene.add(new HemisphereLight(0xffffff, 0xd9d3c2, 1.5));
    const sun = new DirectionalLight(0xffffff, 2.4);
    sun.position.set(-25, 45, 35); // from the camera's side: the press's shadow falls behind the word
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -48;
    sun.shadow.camera.right = 48;
    sun.shadow.camera.top = 36;
    sun.shadow.camera.bottom = -36;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 140;
    sun.shadow.bias = -0.0004;
    sun.shadow.radius = 4;
    scene.add(sun);
    // Fill from below and in front, no shadows: lights only downward faces, so the
    // platen's underside reads grey behind the INK type instead of black on black.
    const fill = new DirectionalLight(0xfff6ea, 0.9);
    fill.position.set(0, -10, 30);
    scene.add(fill);

    // Paper: the page's colour (the background) with only shadows drawn on it.
    const paper = new Mesh(new PlaneGeometry(600, 600), new ShadowMaterial({ color: INK, opacity: 0.16 }));
    paper.rotation.x = -Math.PI / 2;
    paper.receiveShadow = true;
    scene.add(paper);

    const steelMat = new MeshStandardMaterial({ color: STEEL, roughness: 0.48, metalness: 0.25 });
    const typeMat = new MeshStandardMaterial({ color: INK, roughness: 0.35, metalness: 0.1 });
    const inkMat = new MeshStandardMaterial({ color: INK, roughness: 0.55, metalness: 0 });
    const redMat = new MeshStandardMaterial({ color: VERMILION, roughness: 0.45 });
    const unitBox = new BoxGeometry(1, 1, 1);

    // ---- The press: frame + platen, one group so it can rise clear as a whole ----
    const press = new Group();
    scene.add(press);
    const steelBox = (w: number, h: number, d: number, x: number, y: number, z: number) => {
      const m = new Mesh(unitBox, steelMat);
      m.scale.set(w, h, d);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      press.add(m);
      return m;
    };
    for (const side of [-1, 1]) {
      steelBox(COL_W, PRESS_TOP + 1.6, COL_D, side * colX, (PRESS_TOP + 1.6) / 2, 0); // column
      steelBox(COL_W + 2.4, 0.7, COL_D + 4, side * colX, 0.35, 0); // foot
    }
    steelBox(2 * colX + COL_W + 1, 1.6, COL_D, 0, PRESS_TOP + 0.8, 0); // top beam
    const ram = steelBox(RAM_W, 1, RAM_W, 0, 0, 0); // ram from beam to platen, sized per frame

    const platen = new Group();
    press.add(platen);
    const body = new Mesh(unitBox, steelMat);
    body.scale.set(platenW, PLATEN_T, platenD);
    body.castShadow = true;
    body.receiveShadow = true;
    platen.add(body);
    // Raised type: each piece directly above the cell it prints (a straight-down
    // press prints its footprint), so seen from below it reads mirrored, as type does.
    const type = new InstancedMesh(new BoxGeometry(0.94, TYPE_H, 0.94), typeMat, cells.length);
    type.castShadow = true;
    type.receiveShadow = true;
    const m4 = new Matrix4();
    targets.forEach((p, i) => {
      type.setMatrixAt(i, m4.makeTranslation(p.x, -PLATEN_T / 2 - TYPE_H / 2, flatZ(p.y)));
    });
    type.instanceMatrix.needsUpdate = true;
    platen.add(type);
    const pressMeshes = [...press.children.filter((c): c is Mesh => c instanceof Mesh), body, type];

    // ---- The print: flat INK cells, touching, so letters read as solid strokes ----
    const print = new InstancedMesh(new BoxGeometry(1, INK_T, 1), inkMat, cells.length);
    print.receiveShadow = true;
    targets.forEach((p, i) => {
      print.setMatrixAt(i, m4.makeTranslation(p.x, INK_Y + INK_T / 2, flatZ(p.y)));
    });
    print.instanceMatrix.needsUpdate = true;
    scene.add(print);

    const dotFlat = new Vector3(dotTarget.x, 0, flatZ(dotTarget.y));
    const dotPrint = new Mesh(new BoxGeometry(2, INK_T, 2), redMat);
    dotPrint.position.set(dotFlat.x, INK_Y + INK_T / 2, dotFlat.z);
    dotPrint.receiveShadow = true;
    scene.add(dotPrint);

    // ---- The hand stamp: VERMILION 2 × 2 face, STEEL neck and knob; origin at the face ----
    const stamp = new Group();
    const face = new Mesh(new BoxGeometry(1.96, 0.5, 1.96), redMat);
    face.position.y = 0.25;
    const block = new Mesh(new BoxGeometry(2.1, 0.45, 2.1), steelMat);
    block.position.y = 0.5 + 0.225;
    const neck = new Mesh(new BoxGeometry(0.7, 1.5, 0.7), steelMat);
    neck.position.y = 0.95 + 0.75;
    const knob = new Mesh(new BoxGeometry(1.3, 0.8, 1.3), steelMat);
    knob.position.y = 2.45 + 0.4;
    for (const m of [face, block, neck, knob]) {
      m.castShadow = true;
      stamp.add(m);
    }
    scene.add(stamp);

    // ---- Camera framing (depends on aspect) ----
    const lookStart = new Vector3(0, 8.5, 0);
    const eyeStart = new Vector3();
    const lookTop = new Vector3(0, 0, 0);
    const eyeTop = new Vector3();
    let dStart = 80;
    let liftH = 120; // how far the press rises: above the final camera, so out of view
    let stampH = 40; // stamp's start/end height: high, near the camera, off frame
    // Corners of the press's bounding box as it hangs at t = 0, for the start fit.
    const pressHalfW = colX + COL_W / 2 + 1.2;
    const pressCorners: Vector3[] = [];
    for (const x of [-pressHalfW, pressHalfW])
      for (const y of [0, PRESS_TOP + 1.6])
        for (const z of [-platenD / 2, platenD / 2]) pressCorners.push(new Vector3(x, y, z));
    const ndc = new Vector3();
    const right = new Vector3();
    const upV = new Vector3();
    const placeStart = () => {
      eyeStart.set(
        lookStart.x - Math.sin(START_AZIMUTH) * dStart,
        START_EYE_Y,
        lookStart.z + Math.cos(START_AZIMUTH) * dStart,
      );
      camera.position.copy(eyeStart);
      camera.lookAt(lookStart);
      camera.updateMatrixWorld();
    };

    function resize() {
      // Start: the whole press (columns, beam) seen low at a three-quarter angle. The near
      // column looms, so fit the projected box itself: a few rounds of re-centring the look
      // point and scaling the distance until the box fills ~88 % of the frame.
      const vt = Math.tan((camera.fov * Math.PI) / 360);
      const ht = vt * camera.aspect;
      lookStart.set(0, 8.5, 0);
      dStart = fitDistance(camera, 2 * pressHalfW, PRESS_TOP + 4, 1.3);
      for (let k = 0; k < 8; k++) {
        placeStart();
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const c of pressCorners) {
          ndc.copy(c).project(camera);
          x0 = Math.min(x0, ndc.x);
          x1 = Math.max(x1, ndc.x);
          y0 = Math.min(y0, ndc.y);
          y1 = Math.max(y1, ndc.y);
        }
        right.setFromMatrixColumn(camera.matrixWorld, 0);
        upV.setFromMatrixColumn(camera.matrixWorld, 1);
        lookStart.addScaledVector(right, ((x0 + x1) / 2) * dStart * ht);
        lookStart.addScaledVector(upV, ((y0 + y1) / 2) * dStart * vt);
        const fill = Math.max((x1 - x0) / 2, (y1 - y0) / 2) / 0.88;
        dStart *= Math.min(1.5, Math.max(0.7, fill));
      }
      // Capped for tall phone screens, where a whole-press fit would make the type tiny:
      // there the press's middle fills the frame and the columns are cropped.
      dStart = Math.min(dStart, 150);
      placeStart();
      // End: the flat logo, fit to width, from in front and above.
      const d = fitDistance(camera, total, rows * Math.sin(FINAL_ELEVATION) + 1, 1.12);
      eyeTop.set(lookTop.x, lookTop.y + d * Math.sin(FINAL_ELEVATION), lookTop.z + d * Math.cos(FINAL_ELEVATION));
      liftH = eyeTop.y + 40;
      stampH = Math.max(14, eyeTop.y * 0.55);
    }

    // ---- Animation: a pure function of t ----
    const look = new Vector3();
    const shake = new Vector3();

    function update(t: number) {
      // Platen: hangs (a faint shiver of tension), falls fast, hits, rests, lifts.
      let py: number;
      if (t < T_FALL) {
        py = PLATEN_HANG + 0.03 * Math.sin(t * 70) * span(t, 0.12, T_FALL);
      } else if (t < T_HIT) {
        py = PLATEN_HANG + (PLATEN_HIT - PLATEN_HANG) * easeInCubic(span(t, T_FALL, T_HIT));
      } else if (t < T_LIFT) {
        py = PLATEN_HIT + 0.05 * Math.sin(Math.PI * span(t, T_HIT, T_LIFT)); // a tiny rebound
      } else {
        py = PLATEN_HIT + (PLATEN_HANG - PLATEN_HIT) * easeInOutCubic(span(t, T_LIFT, T_LIFT_END));
      }
      platen.position.y = py;
      const ramBottom = py + PLATEN_T / 2;
      const ramLen = Math.max(0.01, PRESS_TOP - ramBottom);
      ram.scale.y = ramLen;
      ram.position.y = ramBottom + ramLen / 2;

      // The whole press rises clear of the top-down view (and stops casting shadows on the print).
      const up = easeInCubic(span(t, T_PRESS_UP, T_PRESS_GONE));
      press.position.y = up * liftH;
      press.visible = up < 1;
      const pressShadow = t < 1.75;
      for (const m of pressMeshes) m.castShadow = pressShadow;

      // The print: on the paper from the moment the type meets it.
      print.visible = t >= T_HIT;

      // The stamp: comes down on the dot, knocks, lifts away.
      let sy: number;
      if (t < T_STAMP) sy = stampH * (1 - easeInCubic(span(t, T_STAMP_DOWN, T_STAMP)));
      else sy = stampH * easeInCubic(span(t, T_STAMP + 0.05, T_STAMP_GONE));
      stamp.position.set(dotFlat.x, INK_Y + INK_T + sy, dotFlat.z);
      stamp.visible = t >= T_STAMP_DOWN - 0.05 && t <= T_STAMP_GONE;
      dotPrint.visible = t >= T_STAMP;

      // Camera: low three-quarter view (a slow push), then rises to look down on the sheet.
      const push = easeOutCubic(span(t, 0, T_RISE)) * 0.05;
      const c = easeInOutCubic(span(t, T_RISE, T_RISE_END));
      camera.position.copy(eyeStart).lerp(lookStart, push).lerp(eyeTop, c);
      look.lerpVectors(lookStart, lookTop, c);

      // Shake: a decaying jolt at the hit, a smaller one at the stamp's knock.
      let amp = 0;
      if (t >= T_HIT) amp += dStart * 0.006 * Math.exp(-7 * (t - T_HIT));
      if (t >= T_STAMP) amp += camera.position.distanceTo(look) * 0.0015 * Math.exp(-12 * (t - T_STAMP));
      if (t > T_STAMP + 0.6) amp = 0; // dead still for the hold
      shake.set(Math.sin(t * 61 + 1.3), Math.sin(t * 47 + 0.4) * 0.7, Math.sin(t * 53 + 2.1) * 0.4).multiplyScalar(amp);
      camera.position.add(shake);
      look.addScaledVector(shake, 0.5);
      camera.lookAt(look);
    }

    return { update, resize };
  },
};

export default intro;
