// =====================================================================
// oddballs.js: MY BEARD, BUMBLEBEE, BLOCKY AND MY BUTT
// Four fighters who aren't shaped like people AT ALL.
//   Part 1. Bodies with no arms     Part 3. Bumblebee the betta fish
//   Part 2. My Beard                Part 4. Blocky    Part 5. My Butt
// =====================================================================

// ----- Part 1. Bodies with no arms -----
// The puppet code still wants arms and legs, so these have invisible ones
function blobJoints({ hips, chest, head, wide = 0.4, leg = 0.22 }) {
  const joints = { hips: { at: [0, hips, 0] }, chest: { at: [0, chest, 0], parent: "hips" }, head: { at: [0, head, 0], parent: "chest" } };
  for (const [side, s] of SIDES) {
    joints["arm" + side] = { at: [s * wide, chest, 0.04], parent: "chest" }; joints["fore" + side] = { at: [s * (wide + 0.12), chest - 0.06, 0.04], parent: "arm" + side }; joints["hand" + side] = { at: [s * (wide + 0.24), chest - 0.12, 0.04], parent: "fore" + side };
    joints["leg" + side] = { at: [s * leg, hips - 0.13, 0], parent: "hips" }; joints["shin" + side] = { at: [s * (leg + 0.005), (hips - 0.05) / 2, 0.01], parent: "leg" + side }; joints["foot" + side] = { at: [s * (leg + 0.01), 0.08, 0], parent: "shin" + side };
  }
  return joints;
}
// Kid poses, for a body that is one big lump. When a kid's fist or foot shoots out, the whole lump does
function fitBlob(joints, { lunge = 1.3, lean = 0.55 } = {}) {
  const [, hips] = joints.hips.at, [, chest] = joints.chest.at, wide = joints.armL.at[0], leg = joints.footL.at[0];
  return pose => {
    const ahead = Math.max(pose.handL[2], pose.handR[2], pose.footL[2], pose.footR[2]) - 0.34, up = Math.max(pose.footL[1], pose.footR[1]) > 0.9 ? 0.2 : 0;
    const turn = i => (pose.hipsTurn[i] + pose.chestTurn[i]) * lean, move = [pose.hips[0], pose.hips[1] * 0.4 + up, pose.hips[2] + Math.max(0, ahead) * lunge], fit = Object.assign({}, pose, { hips: move, hipsTurn: [turn(0), turn(1) * 0.7, turn(2)], chestTurn: pose.chestTurn.map(v => v * 0.2), headTurn: pose.headTurn.map(v => v * 0.4) });
    for (const [side, s] of SIDES) { const h = pose["hand" + side], f = pose["foot" + side]; fit["hand" + side] = [s * wide + (h[0] - s * 0.175) * 0.8, chest + (h[1] - 1.05) * 0.7, h[2] * 1.2]; fit["foot" + side] = [s * leg + (f[0] - s * 0.105) * 0.9, 0.08 + (f[1] - 0.115) * 0.72, f[2] * 1.05]; }
    return fit;
  };
}
// Squash and stretch on a spring, like Redy. Extra shapes for special moves: { move: [[frame, [width, height, depth]]] }
function jelly(puppet, extra = {}, bouncy = 1) {
  const shapes = Object.assign({}, REDY_SHAPES, extra), shape = [1, 1, 1], speed = [0, 0, 0];
  return (rule, dt, size = 1) => {
    const keys = shapes[rule.state === "attack" ? rule.move : ""], fast = limit(rule.vy * 0.016, -0.12, 0.2) * bouncy;
    let want = rule.state === "land" || rule.state === "squat" ? [1.2, 0.72, 1.2] : rule.state === "hurt" ? [1.15, 0.85, 1.15] : rule.grounded ? [1, 1, 1] : [1 - fast * 0.5, 1 + fast, 1 - fast * 0.5];
    if (keys) want = (keys.find(([frame]) => rule.moveTime <= frame) || [0, [1, 1, 1]])[1];
    for (let i = 0; i < 3; i++) { const goal = 1 + (want[i] - 1) * bouncy; speed[i] += ((goal - shape[i]) * 620 - speed[i] * 24) * dt; shape[i] = limit(shape[i] + speed[i] * dt, 0.45, 2.2); }
    puppet.root.scale.set(shape[0] * size, shape[1] * size, shape[2] * size); return shape;
  };
}
// Shiny 3D eyes that blink and squint. They look where the body is going
class GooglyEyes {
  constructor(puppet, bone, spots, size, { white = "#ffffff", dark = "#17121c", out = [0, 0, 1] } = {}) {
    const ball = new THREE.SphereGeometry(1, 20, 14), shine = toyMaterial(white, { roughness: 0.08, rim: 0.5 }), ink = toyMaterial(dark, { roughness: 0.12, rim: 0 }), glint = new THREE.MeshBasicMaterial({ color: "#ffffff" });
    this.eyes = spots.map(at => {
      const eye = new THREE.Group(); eye.position.set(...at.map((v, i) => v - puppet.joints[bone].at[i])); eye.scale.setScalar(size); puppet.bones[bone].add(eye);
      const add = (material, [x, y, z], s, flat = 1) => { const mesh = new THREE.Mesh(ball, material); mesh.position.set(x, y, z); mesh.scale.set(s, s, s * flat); eye.add(mesh); return mesh; };
      eye.white = add(shine, [0, 0, 0], 1); eye.white.castShadow = true; eye.look = new THREE.Group(); eye.add(eye.look); const way = V(Math.sign(at[0]) * out[0], out[1], out[2]).normalize();
      eye.look.quaternion.setFromUnitVectors(V(0, 0, 1), way); eye.pupil = add(ink, [0, 0, 0.62], 0.56, 0.85); eye.glint = add(glint, [-0.2, 0.24, 1.08], 0.15); eye.look.add(eye.pupil, eye.glint); return eye;
    });
    this.size = size; this.open = 1; this.untilBlink = 2; this.time = 0;
  }
  update(dt, mood) {
    this.time += dt; this.untilBlink -= dt; if (this.untilBlink < -0.14) this.untilBlink = 1.5 + Math.random() * 3;
    const want = this.untilBlink < 0 && mood === "smile" ? 0.08 : mood === "ouch" ? 0.35 : mood === "shout" ? 1.12 : 1; this.open += (want - this.open) * Math.min(1, dt * 30);
    this.eyes.forEach((eye, i) => { const s = i ? -1 : 1, spin = mood === "ouch" ? this.time * 9 * s : 0; eye.scale.set(this.size, this.size * this.open, this.size); eye.pupil.position.set(Math.cos(spin) * (spin ? 0.3 : 0), Math.sin(spin) * (spin ? 0.3 : 0), 0.58); });
  }
}
const both = (...faces) => ({ update(dt, mood) { for (const face of faces) face.update(dt, mood); } });
// A picture drawn on the clay. draw(pen, mood, shut) gets an 832 x 768 canvas
class DrawnFace extends PoopFace {
  constructor(puppet, clay, area, draw) { super(puppet, clay, {}, area); this.draw = draw; }
  paint(mood, shut) { const c = this.picture.getContext("2d"); c.clearRect(0, 0, 832, 768); c.lineCap = c.lineJoin = "round"; this.draw(c, mood, shut); }
}
const lump = changes => makePose(Object.assign({ footL: [0.12, 0.115, 0.03], footR: [-0.12, 0.115, 0.03] }, changes));
const lumpBack = lump({ hips: [0, -0.10, -0.22], hipsTurn: [-0.35, 0, 0] }), lumpAhead = lump({ hips: [0, 0.02, 0.24], hipsTurn: [0.40, 0, 0], handL: [0.3, 1.1, 0.5], handR: [-0.3, 1.1, 0.5] }), lumpUp = lump({ hips: [0, 0.16, 0], hipsTurn: [-0.12, 0, 0], handL: [0.26, 1.45, 0], handR: [-0.26, 1.45, 0] });


// ----- Part 2. My Beard: it escaped -----
const WHISKERS = ["#5d4535", "#7b5c45", "#a58063"];
const BEARD_JOINTS = blobJoints({ hips: 0.50, chest: 0.62, head: 0.78, wide: 0.36 });
const BEARD_POSES = Object.assign({}, PHOENIX_POSES, {
  faceHugger: { keys: [[13, lumpBack], [16, lumpAhead], [28, null]] },
  scuttleSnatch: { keys: [[15, lump({ hips: [0, -0.22, -0.12], hipsTurn: [0.1, 0, 0] })], [19, lump({ hips: [0, -0.16, 0.14], hipsTurn: [0.22, 0, 0] })], [36, null]] },
  whiskerLasso: { keys: [[7, lump({ hips: [0, -0.2, 0] })], [10, lumpUp], [28, null]], spin: [7, 26, 2], swoosh: [0, 1.0, 0.95, 20, 160] },
  rugTrap: { keys: [[10, lump({ hips: [0, -0.3, 0] })], [50, null]] }
});
const BEARD_SHAPES = { rugTrap: [[12, [1.65, 0.34, 1.7]], [49, [1.72, 0.30, 1.75]], [56, [0.85, 1.2, 0.85]]], whiskerLasso: [[7, [1.2, 0.7, 1.2]], [16, [0.8, 1.35, 0.8]], [30, [1, 1, 1]]], faceHugger: [[13, [1.1, 0.8, 0.9]], [24, [1.15, 0.9, 1.3]], [34, [1, 1, 1]]] };

// Eight legs made of twisted hair. Each has an upper and a lower half
class HairLegs {
  constructor(puppet, material) {
    this.puppet = puppet; const lock = turned([[0, -0.05], [0.6, -0.03], [1, 0.05], [0.92, 0.5], [0.66, 0.95], [0.3, 1.02], [0, 1.03]], 9);
    this.mesh = new THREE.InstancedMesh(lock, material, 16); this.mesh.castShadow = true; this.mesh.frustumCulled = false; puppet.root.add(this.mesh); this.walk = 0; this.time = 0; this.dummy = new THREE.Object3D(); this.up = V(0, 1, 0);
  }
  stick(i, a, b, r) { const { dummy } = this, way = b.clone().sub(a), long = way.length(); dummy.position.copy(a); dummy.quaternion.setFromUnitVectors(this.up, way.normalize()); dummy.scale.set(r, long, r); dummy.updateMatrix(); this.mesh.setMatrixAt(i, dummy.matrix); }
  update(dt, rule) {
    const speed = Math.abs(rule.vx), { state } = rule, move = state === "attack" ? rule.move : ""; this.time += dt; this.walk += (speed * 1.1 + (move === "scuttleSnatch" ? 9 : 0)) * dt;
    const drop = this.puppet.bones.hips.position.y - 0.5, lead = this.puppet.bones.hips.position.z, hug = state === "cling" || state === "holding", flat = move === "rugTrap";
    for (let i = 0; i < 8; i++) {
      const s = i < 4 ? 1 : -1, k = i % 4, spread = [0.52, 0.2, -0.16, -0.48][k], from = V(s * 0.27, 0.52 + drop, spread * 0.5 + lead), step = (this.walk + (k % 2 ^ (s > 0 ? 1 : 0)) * 0.5) % 1, moving = Math.min(1, speed / 2);
      const foot = V(s * (0.66 - Math.abs(spread) * 0.3), 0.02 + Math.max(0, Math.sin(step * Math.PI * 2)) * 0.2 * moving, spread * 1.15 + Math.cos(step * Math.PI * 2) * 0.20 * moving); let knee = 0.36;
      if (hug) { foot.set(s * (0.30 + Math.sin(this.time * 18 + i) * 0.05), 0.42 + (k - 1.5) * 0.24 + Math.sin(this.time * 14 + i * 2) * 0.04, -0.50); knee = 0.2; }
      else if (!rule.grounded) { foot.x += Math.sin(this.time * 9 + i * 2) * 0.09; foot.y += 0.04 + Math.sin(this.time * 11 + i) * 0.08 + drop; foot.z *= 0.9; knee = 0.24; }
      else if (state === "dizzy" || state === "down" || state === "slip" || state === "faint") foot.y += 0.12 + Math.sin(this.time * 12 + i * 2) * 0.12;
      if (k === 0 && move && !flat && rule.moveTime > 2) { const out = Math.min(1, rule.moveTime / 6); foot.lerp(V(s * 0.24, 0.62 + drop, 0.95 + lead), out); }   // the front pair grabs and punches
      const middle = from.clone().lerp(foot, 0.42).add(V(s * 0.12, knee, 0));
      this.stick(i * 2, from, middle, 0.075); this.stick(i * 2 + 1, middle, foot, 0.058);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
function buildBeard() {
  const puppet = new Puppet(BEARD_JOINTS); puppet.adapt = fitBlob(BEARD_JOINTS);
  const dark = new THREE.Color(WHISKERS[0]), light = new THREE.Color(WHISKERS[2]), mix = new THREE.Color(), hair = toyMaterial("#ffffff", { vertexColors: true, roughness: 0.5, rim: 0.9, rimColor: "#d9a97e" }), plain = toyMaterial(WHISKERS[1], { roughness: 0.5, rim: 0.8, rimColor: "#d9a97e" });
  const strands = (x, y, z) => Math.sin(Math.atan2(x, z + 0.1) * 24 + y * 7 + Math.sin(y * 16) * 0.9);
  const clay = [ball("hips", [0, 0.52, 0], [0.40, 0.27, 0.33]), ball("chest", [0, 0.68, 0], [0.45, 0.25, 0.35], { melt: 0.1 })];
  // Pointy tips all along the bottom, and the sideburns that used to hold on by the ears
  for (const [x, z, long] of [[0, 0.20, 0.40], [0.17, 0.17, 0.33], [-0.17, 0.17, 0.33], [0.30, 0.05, 0.26], [-0.30, 0.05, 0.26], [0.12, -0.18, 0.3], [-0.12, -0.18, 0.3]]) clay.push(limb("hips", [x, 0.46, z], [x * 1.12, 0.46 - long, z * 1.15], 0.13, 0.015, { melt: 0.05 }));
  for (const [, s] of SIDES) clay.push(limb("chest", [s * 0.37, 0.72, -0.02], [s * 0.44, 1.06, -0.06], 0.12, 0.03, { melt: 0.07 }));
  const mustache = SIDES.flatMap(([, s]) => [limb("head", [s * 0.03, 0.80, 0.33], [s * 0.26, 0.76, 0.33], 0.085, 0.10, { melt: 0.03 }), limb("head", [s * 0.26, 0.76, 0.33], [s * 0.50, 0.80, 0.24], 0.10, 0.05, { melt: 0.04 }), limb("head", [s * 0.50, 0.80, 0.24], [s * 0.57, 0.95, 0.20], 0.05, 0.012, { melt: 0.03 })]);
  puppet.addSkin([...clay, ...mustache], hair, { detail: 0.022, wobble: (x, y, z) => strands(x, y, z) * 0.008, pad: 0.03, color: (x, y, z) => mix.copy(dark).lerp(light, limit(0.22 + strands(x, y, z) * 0.22 + (y - 0.4) * 0.35, 0, 1)) });
  const eyes = new GooglyEyes(puppet, "head", [[0.155, 1.0, 0.16], [-0.155, 1.0, 0.16]], 0.155), legs = new HairLegs(puppet, plain);
  // The hole where a chin used to be
  const mouth = new DrawnFace(puppet, clay, { x: [-0.26, 0.26], y: [0.40, 0.70] }, (c, mood) => { const open = mood === "smile" ? 0.55 : 1; c.fillStyle = "#2a1210"; c.beginPath(); c.ellipse(416, 330, 270, 250 * open, 0, 0, 7); c.fill(); c.save(); c.clip(); c.fillStyle = "#ff7d86"; c.beginPath(); c.ellipse(416, 330 + 240 * open, 170, 110, 0, 0, 7); c.fill(); c.fillStyle = "#fffdf6"; c.fillRect(150, 330 - 250 * open, 532, 95); c.strokeStyle = "#d8d0c0"; c.lineWidth = 7; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(416 + i * 92, 60); c.lineTo(416 + i * 92, 330 - 250 * open + 95); c.stroke(); } c.restore(); });
  const squish = jelly(puppet, BEARD_SHAPES); let twitch = 0;
  return { puppet, face: both(eyes, mouth), idle: time => lump({ hips: [Math.sin(time * 1.7) * 0.03, Math.sin(time * 3.4) * 0.03, 0], hipsTurn: [0, 0, Math.sin(time * 1.7) * 0.06] }), run: step => lump({ hips: [0, 0.02 + Math.abs(Math.sin(step * Math.PI * 4)) * 0.05, 0.05], hipsTurn: [0.16, 0, Math.sin(step * Math.PI * 2) * 0.10] }),
    faceYou: 0.8, poses: BEARD_POSES, top: 1.2, middle: 0.55, wrap: [0.62, 0.45], portrait: [1.05, 0.62, 3.5], yolk: [0, 0.34, 0.1],
    update(dt, power, rule) {
      if (!rule) return;
      squish(rule, dt); legs.update(dt, rule); twitch += dt; puppet.bones.head.rotation.z += Math.sin(twitch * 7) * 0.05;
    } };
}


// ----- Part 3. Bumblebee: a betta fish with a big attitude -----
const FLAKES = ["#ff7043", "#ffca28", "#8bc34a", "#d84315"], BUBBLES = ["#ffffff", "#bdf0ff", "#7fd8ff"], FISH_JOINTS = blobJoints({ hips: 0.70, chest: 0.74, head: 0.78, wide: 0.22, leg: 0.1 });
const swim = changes => lump(changes);
const FISH_POSES = Object.assign({}, PHOENIX_POSES, {
  eatFlakes: { keys: [[12, swim({ hips: [0, 0, -0.05], hipsTurn: [-0.55, 0, 0] })], [24, swim({ hips: [0, 0.12, 0.05], hipsTurn: [-0.75, 0, 0] })], [30, swim({ hips: [0, 0.02, 0.10], hipsTurn: [-0.2, 0, 0] })], [40, null]] },
  finDash: { keys: [[9, swim({ hips: [0, 0, -0.25], hipsTurn: [-0.15, 0, 0] })], [13, swim({ hips: [0, 0, 0.16], hipsTurn: [0.08, 0, 0] })], [28, null]], swoosh: [0.2, 0.75, 1.2, -45, 45] },
  bubbleLift: { keys: [[8, swim({ hips: [0, -0.12, 0] })], [12, swim({ hips: [0, 0.04, 0], hipsTurn: [-0.35, 0, 0] })], [58, null]] },
  bubbleNest: { keys: [[9, swim({ hips: [0, 0, -0.10], hipsTurn: [0.35, 0, 0] })], [14, swim({ hips: [0, 0, 0.10], hipsTurn: [0.6, 0, 0] })], [24, null]] },
  whirlpool: { keys: [[13, swim({ hips: [0, -0.15, 0] })], [17, swim({ hips: [0, 0.10, 0] })], [44, null]], spin: [13, 44, 5], swoosh: [0, 0.8, 1.7, 0, 330] }
});
// A fin is a fan of long rays. A wave runs along it, slow and fancy
class Fin {
  constructor(puppet, bone, at, [from, to], long, colors, material) {
    this.rays = 15; this.rings = 6; Object.assign(this, { from, to, long }); const count = this.rays * this.rings, order = [], tint = [], color = new THREE.Color(), inner = new THREE.Color(colors[0]), outer = new THREE.Color(colors[1]), tip = new THREE.Color(colors[2]);
    for (let i = 0; i < this.rays; i++) for (let j = 0; j < this.rings; j++) { const t = j / (this.rings - 1); color.copy(inner).lerp(outer, Math.min(1, t * 1.4)); if (t > 0.8) color.lerp(tip, 0.9); if (i % 2) color.multiplyScalar(0.86); tint.push(color.r, color.g, color.b, 1 - t * 0.12); if (i && j) { const a = i * this.rings + j; order.push(a, a - 1, a - this.rings, a - 1, a - this.rings - 1, a - this.rings); } }
    this.shape = new THREE.BufferGeometry(); this.shape.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage)); this.shape.setAttribute("color", new THREE.Float32BufferAttribute(tint, 4)); this.shape.setIndex(order);
    this.mesh = new THREE.Mesh(this.shape, material); this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.mesh.position.set(...at.map((v, i) => v - puppet.joints[bone].at[i])); puppet.bones[bone].add(this.mesh);
  }
  wave(time, back, wild) {            // back = how much the wind pushes it behind him
    const spots = this.shape.attributes.position; let n = 0;
    for (let i = 0; i < this.rays; i++) { const t = i / (this.rays - 1), ruffle = 0.86 + 0.14 * Math.cos(i * 2.6), edge = Math.sin((t * 0.84 + 0.12) * Math.PI) ** 0.45 * ruffle;
      for (let j = 0; j < this.rings; j++) { const r = j / (this.rings - 1), a = this.from + (this.to - this.from) * t, d = 0.03 + r * this.long * edge, bend = r * r; spots.setXYZ(n++, Math.sin(time * 4.2 - r * 3.4 + t * 4) * (0.05 + 0.11 * wild) * r * (this.long / 0.6), Math.sin(a) * d + Math.sin(time * 3 - r * 2 + t * 2) * 0.05 * bend, Math.cos(a) * d - back * bend * 0.3); } }
    spots.needsUpdate = true; this.shape.computeVertexNormals();
  }
}
function buildBumblebee() {
  const puppet = new Puppet(FISH_JOINTS); puppet.adapt = fitBlob(FISH_JOINTS, { lunge: 1.4, lean: 0.8 });
  const yellow = new THREE.Color("#ffc01f"), black = new THREE.Color("#2a2140"), pale = new THREE.Color("#fff0a8"), mix = new THREE.Color(), skin = toyMaterial("#ffffff", { vertexColors: true, roughness: 0.2, rim: 0.9, rimColor: "#ffe9a0" });
  const body = [ball("chest", [0, 0.73, -0.02], [0.215, 0.265, 0.40]), ball("chest", [0, 0.75, 0.24], [0.185, 0.21, 0.26], { melt: 0.08 }), ball("chest", [0, 0.75, -0.34], [0.09, 0.15, 0.16], { melt: 0.08 }), limb("chest", [0, 0.77, 0.44], [0, 0.785, 0.51], 0.085, 0.062, { melt: 0.04 })];
  puppet.addSkin(body, skin, { detail: 0.016, color: (x, y, z) => { const stripe = limit((Math.sin(z * 13.5 + 2.2) - 0.25) * 6, 0, 1) * limit((0.30 - z) * 9, 0, 1), scales = Math.sin(z * 60 + Math.floor(y * 26) * 1.6) * Math.sin(y * 82) * 0.10; return mix.copy(yellow).lerp(pale, limit((0.62 - y) * 4, 0, 0.8)).lerp(black, stripe).offsetHSL(0, 0, scales * 0.35); } });
  const lips = toyMaterial("#ff8a5c", { roughness: 0.3, rim: 0.5 }), mouth = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.022, 10, 20), lips); mouth.position.set(0, 0.785 - 0.78, 0.56); mouth.rotation.x = -0.35; puppet.bones.head.add(mouth);
  const silk = toyMaterial("#ffffff", { vertexColors: true, transparent: true, side: THREE.DoubleSide, roughness: 0.35, rim: 0.6, rimColor: "#ffd98a" }), colors = ["#ffc01f", "#ff7a1a", "#3a2358"];
  const fins = [new Fin(puppet, "chest", [0, 0.75, -0.40], [Math.PI * 0.62, Math.PI * 1.40], 0.80, colors, silk), new Fin(puppet, "chest", [0, 0.92, -0.05], [Math.PI * 0.36, Math.PI * 0.88], 0.46, colors, silk), new Fin(puppet, "chest", [0, 0.55, -0.12], [Math.PI * 1.14, Math.PI * 1.62], 0.52, colors, silk)];
  const flaps = SIDES.map(([, s]) => { const fin = new Fin(puppet, "chest", [s * 0.185, 0.68, 0.18], [Math.PI * 0.75, Math.PI * 1.25], 0.28, colors, silk); fin.side = s; return fin; });
  const eyes = new GooglyEyes(puppet, "head", [[0.150, 0.83, 0.33], [-0.150, 0.83, 0.33]], 0.082, { out: [1, 0.1, 0.55], dark: "#0e0a1c" });
  // Out of the tank, he brings his own water
  const water = new THREE.Mesh(new THREE.SphereGeometry(0.86, 32, 20), toyMaterial("#8fe3ff", { transparent: true, opacity: 0.16, roughness: 0.03, rim: 1.7, rimColor: "#c8f4ff", depthWrite: false })); water.position.y = 0.74; puppet.root.add(water);
  const can = new THREE.Group(), tin = (r, h, y, color) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), toyMaterial(color, { roughness: 0.25, rim: 0.5 })); m.position.y = y; can.add(m); }; tin(0.15, 0.30, 0, "#ff5a3c"); tin(0.152, 0.12, 0.0, "#fff6d8"); tin(0.16, 0.06, 0.17, "#2f7bff"); can.position.set(0, 1.62, 0.55); puppet.root.add(can);
  const squish = jelly(puppet, {}, 0.6); let time = 0, wind = 0;
  return { puppet, face: eyes, sideways: true, idle: t => swim({ hips: [0, Math.sin(t * 2.2) * 0.05, 0], hipsTurn: [Math.sin(t * 2.2 + 1) * 0.06, Math.sin(t * 1.4) * 0.10, 0] }), run: step => swim({ hips: [0, Math.sin(step * Math.PI * 2) * 0.04, 0.05], hipsTurn: [0.10, Math.sin(step * Math.PI * 4) * 0.22, 0] }),
    poses: FISH_POSES, top: 1.5, middle: 0.74, wrap: [0.72, 0.55], portrait: [0.95, 0.76, 4.1], yolk: [0, 0.28, 0.1],
    update(dt, power, rule) {
      if (!rule) return;
      time += dt; squish(rule, dt); const move = rule.state === "attack" ? rule.move : "", fast = Math.min(1, Math.abs(rule.vx) / 7); wind += (fast - wind) * Math.min(1, dt * 8);
      for (const fin of fins) fin.wave(time, wind, 0.5 + wind + (move ? 0.6 : 0)); for (const flap of flaps) { flap.wave(time * 2 + flap.side, 0, 0.4); flap.mesh.rotation.y = -flap.side * (0.7 + Math.sin(time * (8 + fast * 10)) * 0.4); }
      water.visible = rule.place.home !== "bumblebee"; const wobble = Math.sin(time * 5) * 0.015; water.scale.set(1 + wobble, 1 - wobble, 1 + wobble); mouth.scale.setScalar(1 + (move === "eatFlakes" ? Math.abs(Math.sin(time * 14)) * 0.7 : move ? 0.5 : Math.max(0, Math.sin(time * 4)) * 0.18));
      can.visible = move === "eatFlakes" && rule.moveTime < 30; can.rotation.x = 2.3 + Math.sin(time * 30) * 0.25; if (can.visible && !rule.snackWait && rule.moveTime > 6 && Math.random() < 0.6) effects.addBit("star", puppet.root.localToWorld(V(between(-0.1, 0.1), 1.45, 0.62)), V(0, -0.8, 0), FLAKES, 0.055, 0.6, 2);
    } };
}


// ----- Part 4. Blocky: a blue square. That's it. That's the fighter -----
const BLOCKS = ["#2f7bff", "#7db4ff", "#ffffff"], BLOCKY_JOINTS = blobJoints({ hips: 0.56, chest: 0.70, head: 0.90, wide: 0.55 });
const BLOCKY_POSES = Object.assign({}, PHOENIX_POSES, {
  miniBlock: { keys: [[10, lumpBack], [15, lumpAhead], [26, null]] },
  blockSlide: { keys: [[14, lump({ hips: [0, 0, -0.24], hipsTurn: [-0.30, 0, 0] })], [17, lump({ hips: [0, 0, 0.12], hipsTurn: [0.10, 0, 0] })], [36, null]], swoosh: [0.3, 0.65, 1.2, -40, 40] },
  stackUp: { keys: [[8, lump({ hips: [0, -0.2, 0] })], [11, lumpUp], [30, null]] },
  heavyBlock: { keys: [[8, lump({ hips: [0, -0.2, 0] })], [14, lumpUp], [27, lump({})], [80, null]], spin: [9, 25, 1], swoosh: [0, 0.6, 1.2, -150, -30] }
});
const BLOCKY_SHAPES = { heavyBlock: [[8, [1.2, 0.7, 1.2]], [25, [0.9, 1.1, 0.9]], [90, [1.42, 1.38, 1.42]]], blockSlide: [[14, [1.1, 1, 0.8]], [32, [0.95, 0.95, 1.22]], [40, [1, 1, 1]]], stackUp: [[8, [1.25, 0.6, 1.25]], [20, [0.86, 1.25, 0.86]], [34, [1, 1, 1]]] };
let blockParts = null;
function makeBlock(size = 1, eyes = false) {
  blockParts = blockParts || { cube: roundBox(1.1, 1.1, 1.1, 0.10), bar: roundBox(0.085, 0.36, 0.07, 0.03), blue: toyMaterial(BLOCKS[0], { roughness: 0.28, rim: 0.7, rimColor: "#b9d6ff" }), ink: toyMaterial("#0b1330", { roughness: 0.2, rim: 0.1 }) };
  const block = new THREE.Group(), cube = new THREE.Mesh(blockParts.cube, blockParts.blue); cube.castShadow = cube.receiveShadow = true; block.add(cube);
  if (eyes) block.eyes = [0.15, -0.15].map(x => { const bar = new THREE.Mesh(blockParts.bar, blockParts.ink); bar.position.set(x, 0.12, 0.553); block.add(bar); return bar; });
  block.scale.setScalar(size); return block;
}
function buildBlocky() {
  const puppet = new Puppet(BLOCKY_JOINTS); puppet.adapt = fitBlob(BLOCKY_JOINTS, { lunge: 1.5, lean: 0.6 });
  const block = makeBlock(1, true); puppet.bones.hips.add(block);
  const stack = [0, 1, 2].map(i => { const b = makeBlock(0.72); b.position.y = -0.42 - i * 0.80; puppet.root.add(b); return b; }), throwing = makeBlock(0.45); throwing.position.set(0, 0.82, 0.25); puppet.bones.hips.add(throwing);
  // No mouth, no eyebrows. Two lines have to do all the acting:  | |   \ /   > <
  let blink = 2, open = 1, tilt = 0; const face = { update(dt, mood) { blink -= dt; if (blink < -0.13) blink = 1.6 + Math.random() * 3; const ouch = mood === "ouch", shout = mood === "shout"; open += ((blink < 0 && !ouch && !shout ? 0.12 : ouch ? 0.62 : 1) - open) * Math.min(1, dt * 30); tilt += ((ouch ? -0.75 : shout ? 0.38 : 0) - tilt) * Math.min(1, dt * 24);
    block.eyes.forEach((bar, i) => { bar.scale.y = open; bar.rotation.z = (i ? 1 : -1) * tilt; }); } };
  const squish = jelly(puppet, BLOCKY_SHAPES, 0.9);
  return { puppet, face, idle: time => lump({ hips: [0, Math.max(0, Math.sin(time * 3)) * 0.05, 0], hipsTurn: [0, 0, Math.sin(time * 1.5) * 0.035] }), run: step => { const hop = Math.abs(Math.sin(step * Math.PI * 2)); return lump({ hips: [0, hop * 0.62, 0], hipsTurn: [0.10 + (0.5 - hop) * 0.18, 0, Math.sin(step * Math.PI * 2) * 0.10] }); },
    faceYou: 0.62, poses: BLOCKY_POSES, top: 1.25, middle: 0.56, wrap: [0.86, 0.50], portrait: [0.95, 0.58, 3.7], yolk: [0, 0.24, 0],
    update(dt, power, rule) {
      if (!rule) return;
      const move = rule.state === "attack" ? rule.move : ""; squish(rule, dt);
      stack.forEach((b, i) => { b.visible = move === "stackUp" && rule.moveTime > 7 + i * 3 && rule.moveTime < 32 && rule.vy > -2; b.rotation.y = i * 0.35; }); throwing.visible = move === "miniBlock" && rule.moveTime < 14;
    } };
}


// ----- Part 5. My Butt -----
const BUTT_JOINTS = blobJoints({ hips: 0.50, chest: 0.72, head: 0.95, wide: 0.46, leg: 0.24 });
const butted = lump({ hips: [0, 0, 0.26], hipsTurn: [-0.45, 0, 0] });
const BUTT_POSES = Object.assign({}, PHOENIX_POSES, {
  jab3: { keys: [[6, lumpBack], [11, butted], [18, null]], spin: [4, 11, 1], swoosh: [0.2, 0.7, 1.2, -50, 45] }, side: { keys: [[10, lumpBack], [15, butted], [24, null]], spin: [6, 15, 1], swoosh: [0.2, 0.8, 1.4, -60, 50] },
  buttCannon: { keys: [[14, lump({ hips: [0, -0.14, -0.10], hipsTurn: [0.40, 0, 0] })], [18, lump({ hips: [0, 0.02, 0.20], hipsTurn: [-0.40, 0, 0] })], [30, null]], spin: [3, 15, 1] },
  cheekyCharge: { keys: [[14, lumpBack], [18, butted], [34, null]], spin: [6, 16, 1], swoosh: [0.3, 0.7, 1.4, -45, 45] },
  fartFart: { keys: [[7, lump({ hips: [0, -0.22, 0] })], [11, lumpUp], [26, lump({ hips: [0, -0.10, 0] })], [30, lumpUp], [46, null]] },
  buttSlam: { keys: [[8, lump({ hips: [0, -0.2, 0] })], [14, lumpUp], [28, lump({ hipsTurn: [-0.35, 0, 0], footL: [0.22, 0.45, 0.4], footR: [-0.22, 0.45, 0.4] })], [80, null]], flip: [10, 26, 1], swoosh: [0, 0.6, 1.3, -150, -30] }
});
const BUTT_SHAPES = { buttCannon: [[14, [1.12, 0.8, 1.1]], [18, [0.92, 1.08, 1.2]], [28, [1.1, 0.92, 0.9]], [36, [1, 1, 1]]], buttSlam: [[8, [1.2, 0.7, 1.2]], [26, [0.9, 1.12, 0.9]], [90, [1.22, 1.05, 1.22]]], fartFart: [[7, [1.25, 0.68, 1.25]], [20, [0.86, 1.25, 0.86]], [27, [1.2, 0.75, 1.2]], [40, [0.86, 1.25, 0.86]], [50, [1, 1, 1]]], cheekyCharge: [[14, [1.12, 0.9, 0.85]], [30, [0.95, 0.95, 1.3]], [38, [1, 1, 1]]] };
function buildButt() {
  const puppet = new Puppet(BUTT_JOINTS); puppet.adapt = fitBlob(BUTT_JOINTS, { lunge: 1.0, lean: 0.7 });
  const peach = new THREE.Color("#f0b48c"), cloth = new THREE.Color("#ffffff"), band = new THREE.Color("#e8304f"), dot = new THREE.Color("#ff5f8a"), mix = new THREE.Color(), skin = toyMaterial("#ffffff", { vertexColors: true, roughness: 0.42, rim: 0.7, rimColor: "#ffd9c2" });
  const clay = [...SIDES.map(([, s]) => ball("hips", [s * 0.275, 0.50, 0], [0.355, 0.36, 0.43], { melt: 0.018 })), ball("chest", [0, 0.90, 0], [0.46, 0.36, 0.37], { melt: 0.07 })];
  // Polka-dot underpants, with a red waistband
  puppet.addSkin(clay, skin, { detail: 0.019, color: (x, y, z) => {
    if (y > 0.865) return mix.copy(peach); if (y > 0.80) return mix.copy(band);
    const row = Math.round(y / 0.19), around = Math.atan2(x, z) * 0.62, across = around / 0.243 + (row % 2) * 0.5, near = Math.hypot((across - Math.round(across)) * 0.243, y - row * 0.19); return mix.copy(dot).lerp(cloth, limit((near - 0.05) / 0.02, 0, 1)); } });
  const legSkin = toyMaterial("#f0b48c", { roughness: 0.5, rim: 0.5, rimColor: "#ffd9c2" }), sock = toyMaterial("#ffffff", { roughness: 0.6 }), shoe = toyMaterial("#2f7bff", { roughness: 0.35, rim: 0.6 }), legs = [];
  for (const [side] of SIDES) { const at = name => BUTT_JOINTS[name + side].at, foot = at("foot"); legs.push(limb("leg" + side, at("leg"), at("shin"), 0.11, 0.095, { melt: 0.03 }), limb("shin" + side, at("shin"), foot, 0.095, 0.085, { melt: 0.03 }));
    puppet.addStiff(sculpt([ball("x", [foot[0], 0.085, 0.07], [0.14, 0.085, 0.20]), box("x", [foot[0], -0.05, 0.05], [0.3, 0.055, 0.4], 0.01, { cut: true, melt: 0.01 })], { detail: 0.022 }), shoe, "foot" + side); puppet.addStiff(new THREE.CylinderGeometry(0.10, 0.10, 0.09, 20).translate(foot[0], 0.17, 0), sock, "foot" + side); }
  puppet.addSkin(legs, legSkin, { detail: 0.022 });
  const face = new DrawnFace(puppet, clay, { x: [-0.40, 0.40], y: [0.84, 1.20] }, (c, mood, shut) => { const ink = "#3b1a14", ouch = mood === "ouch", shout = mood === "shout";
    for (const s of [-1, 1]) { const x = 416 + s * 150, y = 290; c.fillStyle = "rgba(255,110,110,.45)"; c.beginPath(); c.ellipse(416 + s * 290, 470, 66, 66, 0, 0, 7); c.fill(); c.strokeStyle = ink; c.lineWidth = 28;
      if (ouch) { c.beginPath(); c.moveTo(x + s * 60, y - 70); c.lineTo(x - s * 50, y); c.lineTo(x + s * 60, y + 70); c.stroke(); } else if (shut) { c.beginPath(); c.moveTo(x - 66, y); c.quadraticCurveTo(x, y + 50, x + 66, y); c.stroke(); }
      else { c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x, y, 88, 130, 0, 0, 7); c.fill(); c.lineWidth = 10; c.stroke(); c.fillStyle = "#1a0d0a"; c.beginPath(); c.ellipse(x - s * 16, y + 20, 46, 70, 0, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x - s * 16 - 14, y - 12, 15, 22, 0, 0, 7); c.fill(); }
      c.lineWidth = 34; c.beginPath(); c.moveTo(x - s * 74, shout ? 160 : 118); c.lineTo(x + s * 84, shout ? 70 : 96); c.stroke(); }
    c.fillStyle = "#7a1f1f"; c.strokeStyle = ink; c.lineWidth = 18; if (shout || ouch) { c.beginPath(); c.ellipse(416, 580, 92, 100, 0, 0, 7); c.fill(); c.stroke(); } else { c.beginPath(); c.moveTo(300, 540); c.quadraticCurveTo(416, 660, 532, 540); c.stroke(); } });
  const squish = jelly(puppet, BUTT_SHAPES, 1.1);
  return { puppet, face, idle: time => lump({ hips: [Math.sin(time * 2.4) * 0.05, Math.abs(Math.sin(time * 2.4)) * 0.03, 0], hipsTurn: [0, Math.sin(time * 2.4) * 0.12, Math.sin(time * 2.4) * 0.09] }), run: step => Object.assign(waddlePose(step)), stride: RUN_STRIDE * 0.62, faceYou: 0.7, poses: BUTT_POSES, top: 1.4, middle: 0.65, wrap: [0.80, 0.56], portrait: [1.0, 0.70, 4.0], yolk: [0, 0.32, 0],
    update(dt, power, rule) { if (rule) squish(rule, dt); } };
}

// ----- What they shoot -----
const oddShots = {
  bubbleNest() { const nest = new THREE.Group(), clear = toyMaterial("#d8f6ff", { transparent: true, opacity: 0.42, roughness: 0.04, rim: 1.8, rimColor: "#ffffff", depthWrite: false }), bubble = new THREE.SphereGeometry(1, 14, 10); for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(bubble, clear), a = i * 2.4, r = i ? 0.16 + (i % 3) * 0.10 : 0; b.position.set(Math.cos(a) * r, 0.10 + (i % 4) * 0.07, Math.sin(a) * r * 0.8); b.scale.setScalar(0.10 + (i % 3) * 0.035); nest.add(b); } return nest; },
  miniBlock() { return makeBlock(0.42); },
  buttCannon() { const cheeks = new THREE.Mesh(moonShape(), toyMaterial("#ffffff", { vertexColors: true, roughness: 0.4, rim: 0.8 })); cheeks.scale.setScalar(0.24); cheeks.castShadow = true; return cheeks; }
};
// Cheeks in polka-dot underpants. Small ones for the cannon, and one the size of the moon
let moonClay = null;
function moonShape() {
  const top = new THREE.Color("#ffdcae"), band = new THREE.Color("#e8304f"), dot = new THREE.Color("#ff5f8a"), cloth = new THREE.Color("#ffffff"), mix = new THREE.Color();
  return moonClay = moonClay || sculpt([-1, 1].map(s => ball("x", [s * 0.86, 0, 0], [1.1, 1.22, 1.15], { melt: 0.05 })), { detail: 0.075, color: (x, y, z) => {
    if (y > 0.62) return mix.copy(top); if (y > 0.40) return mix.copy(band);
    const row = Math.round(y / 0.5), across = x / 0.6 + (row % 2) * 0.5; return mix.copy(dot).lerp(cloth, limit((Math.hypot((across - Math.round(across)) * 0.6, y - row * 0.5) - 0.13) / 0.06, 0, 1)); } });
}
