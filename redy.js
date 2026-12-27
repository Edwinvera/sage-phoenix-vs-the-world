// =====================================================================
// redy.js: WHAT REDY LOOKS LIKE
// A round red squishy with little ears and a soft pale belly, from
// drawRedyBody in the original game's graphics.js. The little hands and feet are new: a
// fighter needs something to grab with. They're rubber, so they stretch!
// =====================================================================

const REDY_JOINTS = {
  hips:   { at: [0, 0.38, 0] },
  chest:  { at: [0, 0.58, 0], parent: "hips" },
  head:   { at: [0, 0.80, 0], parent: "chest" },
  armL:   { at: [0.43, 0.62, 0.04], parent: "chest" },
  foreL:  { at: [0.55, 0.56, 0.04], parent: "armL" },
  handL:  { at: [0.67, 0.50, 0.04], parent: "foreL" },
  armR:   { at: [-0.43, 0.62, 0.04], parent: "chest" },
  foreR:  { at: [-0.55, 0.56, 0.04], parent: "armR" },
  handR:  { at: [-0.67, 0.50, 0.04], parent: "foreR" },
  legL:   { at: [0.22, 0.25, 0], parent: "hips" },
  shinL:  { at: [0.225, 0.165, 0.01], parent: "legL" },
  footL:  { at: [0.23, 0.08, 0], parent: "shinL" },
  legR:   { at: [-0.22, 0.25, 0], parent: "hips" },
  shinR:  { at: [-0.225, 0.165, 0.01], parent: "legR" },
  footR:  { at: [-0.23, 0.08, 0], parent: "shinR" }
};

// Kid poses, moved onto a small round body
function fitRedy(pose) {
  const fit = Object.assign({}, pose, { hips: [pose.hips[0], pose.hips[1] * 0.5, pose.hips[2]] });
  for (const [side, s] of SIDES) {
    const [hx, hy, hz] = pose["hand" + side], [fx, fy, fz] = pose["foot" + side];
    fit["hand" + side] = [s * 0.45 + (hx - s * 0.175) * 0.95, 0.66 + (hy - 1.05) * 0.8, 0.04 + hz * 1.6];
    fit["foot" + side] = [s * 0.23 + (fx - s * 0.105) * 0.9, 0.08 + (fy - 0.115) * 0.72, fz * 1.05];
  }
  return fit;
}
// Rubber limbs: if a hand or foot has to go further than the limb is long, make the limb longer
function stretchLimbs(puppet, pose) {
  const { bones, joints } = puppet;
  for (const [side] of SIDES) for (const [top, middle, end, from] of [["arm", "fore", "hand", "chest"], ["leg", "shin", "foot", "hips"]]) {
    const start = joints[top + side].at, goal = pose[end + side], shift = from === "hips" ? pose.hips : [0, 0, 0];
    const far = Math.hypot(...goal.map((v, i) => v - shift[i] - start[i])), base = (a, b) => V(...joints[b].at).sub(V(...joints[a].at));
    const upper = base(top + side, middle + side), lower = base(middle + side, end + side), pull = Math.max(1, far / (upper.length() + lower.length()));
    bones[middle + side].position.copy(upper.multiplyScalar(pull)); bones[end + side].position.copy(lower.multiplyScalar(pull));
  }
}

class RedyFace extends PoopFace {
  paint(mood, shut) {
    const c = this.picture.getContext("2d"), ouch = mood === "ouch", shout = mood === "shout", ink = "#2a0608";
    c.clearRect(0, 0, 832, 768); c.lineCap = c.lineJoin = "round";
    const belly = c.createRadialGradient(416, 585, 60, 416, 600, 262);
    belly.addColorStop(0, "#ffdfe2"); belly.addColorStop(0.9, "#ffcdd2"); belly.addColorStop(1, "rgba(255, 205, 210, 0)");
    c.fillStyle = belly; c.beginPath(); c.ellipse(416, 600, 258, 172, 0, 0, 7); c.fill();
    for (const s of [-1, 1]) {
      const glow = c.createRadialGradient(416 + s * 262, 352, 0, 416 + s * 262, 352, 72);
      glow.addColorStop(0, "rgba(255, 158, 150, 0.95)"); glow.addColorStop(0.5, "rgba(255, 138, 128, 0.7)"); glow.addColorStop(1, "rgba(255, 138, 128, 0)");
      c.fillStyle = glow; c.fillRect(416 + s * 262 - 80, 270, 160, 160);
      const x = 416 + s * 152, y = 232; c.strokeStyle = c.fillStyle = ink;
      if (ouch) { c.lineWidth = 22; c.beginPath(); c.moveTo(x + s * 46, y - 44); c.lineTo(x - s * 38, y); c.lineTo(x + s * 46, y + 44); c.stroke(); }
      else if (shut) { c.lineWidth = 18; c.beginPath(); c.moveTo(x - 48, y + 6); c.quadraticCurveTo(x, y + 38, x + 48, y + 6); c.stroke(); }
      else {
        c.beginPath(); c.ellipse(x, y, 52, 70, 0, 0, 7); c.fill();
        c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x - 14, y - 26, 18, 23, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + 16, y + 28, 9, 11, 0, 0, 7); c.fill();
      }
      if (shout) { c.strokeStyle = ink; c.lineWidth = 20; c.beginPath(); c.moveTo(x - s * 56, y - 74); c.lineTo(x + s * 50, y - 108); c.stroke(); }
    }
    c.strokeStyle = ink; c.lineWidth = 16; c.fillStyle = "#6b0f18";
    if (shout || ouch) {
      c.beginPath(); c.ellipse(416, 356, ouch ? 44 : 66, ouch ? 40 : 50, 0, 0, 7); c.fill(); c.save(); c.clip();
      c.fillStyle = "#ff8a80"; c.beginPath(); c.ellipse(416, 396, 46, 26, 0, 0, 7); c.fill(); c.restore(); c.stroke();
    } else { c.beginPath(); c.arc(416, 306, 54, 0.35, Math.PI - 0.35); c.stroke(); }
  }
}

function redyIdle(time) {
  const breath = Math.sin(time * 2.6);
  return makePose({ hips: [0, breath * 0.02, 0], headTurn: [0, 0, Math.sin(time * 1.3) * 0.05], handL: [0.26, 0.84 + breath * 0.03, 0.08], handR: [-0.26, 0.84 + breath * 0.03, 0.08], footL: [0.12, 0.115, 0.05], footR: [-0.12, 0.115, 0] });
}
// Her whole body squashes and stretches: [frame, [width, height, depth]]
const REDY_SHAPES = {
  jab1: [[3, [1.08, 1, 0.85]], [6, [0.95, 0.98, 1.15]]], jab2: [[3, [1.08, 1, 0.85]], [6, [0.95, 0.98, 1.15]]], jab3: [[4, [1.15, 0.85, 0.9]], [8, [0.9, 1, 1.28]]],
  side: [[8, [1.12, 1.05, 0.78]], [12, [0.88, 0.92, 1.4]], [20, [1, 1, 1]]], up: [[7, [1.2, 0.72, 1.2]], [11, [0.82, 1.42, 0.82]], [20, [1, 1, 1]]], down: [[6, [0.9, 1.15, 0.9]], [10, [1.4, 0.62, 1.3]], [20, [1, 1, 1]]],
  airUp: [[4, [1.2, 0.75, 1.2]], [8, [0.84, 1.35, 0.84]], [18, [1, 1, 1]]], airDown: [[9, [1.2, 0.8, 1.2]], [13, [0.82, 1.35, 0.82]], [26, [1, 1, 1]]], airSide: [[7, [1.1, 1, 0.8]], [11, [0.9, 0.92, 1.35]], [20, [1, 1, 1]]],
  slingshot: [[16, [0.82, 0.86, 1.75]], [19, [0.8, 0.84, 1.8]], [22, [0.86, 0.8, 1.6]], [31, [0.9, 0.88, 1.35]], [36, [1.18, 1.1, 0.78]], [42, [0.95, 0.96, 1.08]], [50, [1, 1, 1]]],
  puffUp: [[6, [1.15, 0.75, 1.15]], [12, [1.55, 1.42, 1.5]], [70, [1.5, 1.4, 1.45]], [75, [0.85, 0.9, 0.85]], [81, [1, 1, 1]]],
  squishShield: [[4, [1.42, 0.62, 1.42]], [22, [1.36, 0.68, 1.36]], [28, [0.86, 1.22, 0.86]], [36, [1, 1, 1]]]
};

function buildRedy() {
  const puppet = new Puppet(REDY_JOINTS);
  puppet.adapt = pose => { const fit = fitRedy(pose); stretchLimbs(puppet, fit); return fit; };
  const red = toyMaterial("#e8322f", { roughness: 0.28, rim: 0.85, rimColor: "#ffb3a6" }), dark = toyMaterial("#c4201f", { roughness: 0.3, rim: 0.7, rimColor: "#ff9d90" }), pink = toyMaterial("#ff9d96", { roughness: 0.4 });
  const clay = [ball("hips", [0, 0.46, 0], [0.53, 0.35, 0.48]), ball("chest", [0, 0.62, 0], [0.565, 0.41, 0.51], { melt: 0.12 }), ball("head", [0, 0.76, 0], [0.50, 0.36, 0.46], { melt: 0.12 })];
  const ears = SIDES.flatMap(([, s]) => [ball("head", [s * 0.30, 1.10, -0.02], [0.155, 0.155, 0.12], { melt: 0.03 }), ball("head", [s * 0.305, 1.115, 0.115], [0.085, 0.085, 0.06], { cut: true, melt: 0.02 })]);
  puppet.addSkin([...clay, ...ears], red, { detail: 0.024 });
  for (const [side, s] of SIDES) puppet.addStiff(new THREE.SphereGeometry(1, 16, 12).scale(0.082, 0.082, 0.02).translate(s * 0.305, 1.113, 0.062), pink, "head");
  const limbs = [];
  for (const [side, s] of SIDES) {
    const at = name => REDY_JOINTS[name + side].at, hand = at("hand"), foot = at("foot");
    limbs.push(limb("arm" + side, at("arm"), at("fore"), 0.10, 0.09, { melt: 0.03 }), limb("fore" + side, at("fore"), hand, 0.09, 0.09, { melt: 0.03 }), ball("hand" + side, [hand[0] + s * 0.03, hand[1] - 0.015, hand[2]], [0.125, 0.12, 0.12], { melt: 0.03 }),
      limb("leg" + side, at("leg"), at("shin"), 0.11, 0.10, { melt: 0.03 }), limb("shin" + side, at("shin"), foot, 0.10, 0.09, { melt: 0.03 }));
    puppet.addStiff(sculpt([ball("x", [foot[0], 0.085, 0.06], [0.145, 0.085, 0.19]), box("x", [foot[0], -0.05, 0.05], [0.3, 0.055, 0.4], 0.01, { cut: true, melt: 0.01 })], { detail: 0.02 }), dark, "foot" + side);
  }
  puppet.addSkin(limbs, red, { detail: 0.022 });
  const face = new RedyFace(puppet, clay, {}, { x: [-0.5, 0.5], y: [0.16, 1.06] });
  // What she's about to throw: a little ball of rainbow
  const bomb = makeRainbowBall(); bomb.visible = false; bomb.position.set(-0.12, 0.10, 0.05); puppet.bones.handR.add(bomb);
  let shape = [1, 1, 1], speed = [0, 0, 0];
  return { puppet, face, idle: redyIdle, run: step => runPose(step, "redy"), stride: RUN_STRIDE * 0.72, faceYou: 0.8, poses: REDY_POSES, top: 1.3, middle: 0.62, wrap: [0.70, 0.47],   // wrap = [width, height] of a burrito that fits her
    update(dt, power, rule) {
      if (!rule) return;
      const move = rule.state === "attack" ? rule.move : null, keys = REDY_SHAPES[move], fast = limit(rule.vy * 0.016, -0.12, 0.2);
      bomb.visible = move === "rainbowBomb" && rule.moveTime < 14; bomb.rotation.y += dt * 6;
      let want = rule.state === "land" || rule.state === "squat" ? [1.22, 0.7, 1.22] : rule.state === "hurt" ? [1.15, 0.85, 1.15] : rule.grounded ? [1, 1, 1] : [1 - fast * 0.5, 1 + fast, 1 - fast * 0.5];
      if (keys) want = (keys.find(([frame]) => rule.moveTime <= frame) || [0, [1, 1, 1]])[1];
      // A spring, so she overshoots and wobbles like jelly
      for (let i = 0; i < 3; i++) { speed[i] += ((want[i] - shape[i]) * 620 - speed[i] * 24) * dt; shape[i] = limit(shape[i] + speed[i] * dt, 0.5, 2); }
      puppet.root.scale.set(...shape);
      if (move === "slingshot") puppet.root.position.z = -Math.max(0, shape[2] - 1) * (rule.moveTime < 20 ? 0.45 : 0); else puppet.root.position.z = 0;
    } };
}

// ----- Rainbow bombs -----
const RAINBOW = ["#ff5252", "#ffab40", "#ffee58", "#69f0ae", "#40c4ff", "#e040fb"];
let rainbowParts = null;
function makeRainbowBall() {
  if (!rainbowParts) rainbowParts = { shape: new THREE.SphereGeometry(0.17, 24, 18), material: new THREE.MeshStandardMaterial({ roughness: 0.2, emissive: "#ffffff", emissiveIntensity: 0.35, map: drawnTexture(64, 192, c => {
    RAINBOW.forEach((color, i) => { c.fillStyle = color; c.fillRect(0, i * 32, 64, 33); }); }) }) };
  rainbowParts.material.emissiveMap = rainbowParts.material.map;
  const ball = new THREE.Mesh(rainbowParts.shape, rainbowParts.material); ball.castShadow = true; ball.rotation.z = 0.5;
  const holder = new THREE.Group(); holder.add(ball); return holder;
}
// The forcefield: a see-through dome with rainbow rings rippling out, like her attack in the first game
function makeForcefield(size) {
  const field = new THREE.Group();
  field.add(new THREE.Mesh(new THREE.SphereGeometry(size, 36, 24), toyMaterial("#fff3b0", { transparent: true, opacity: 0.20, roughness: 0.1, rim: 1.4, rimColor: "#ff9df0", depthWrite: false })));
  const ring = new THREE.TorusGeometry(1, 0.03, 8, 56);
  field.rings = RAINBOW.map(color => { const mesh = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false })); field.add(mesh); return mesh; });
  field.size = size;
  return field;
}
function rippleForcefield(field, age, life) {
  field.scale.setScalar(Math.min(1, age / 7) * Math.min(1, (life - age) / 8 + 0.05) * (1 + Math.sin(age * 0.3) * 0.02) + 0.001);
  field.rings.forEach((ring, i) => { const t = (age / 42 + i / field.rings.length) % 1; ring.scale.setScalar(Math.max(0.01, t * field.size)); ring.material.opacity = Math.min(1, (1 - t) * 2.2) * 0.9; ring.rotation.set(Math.sin(i * 2) * 0.35, Math.cos(i * 3) * 0.35, 0); });
}
