// =====================================================================
// bear.js: WHAT BABY BEAR LOOKS LIKE
// Tiny, brown and round-eared, with a pale tummy. Plus the honey, the bees
// and the flowers. Colors come from BABY_BEAR in the original game's graphics.js.
// =====================================================================

const BEAR_JOINTS = {
  hips:   { at: [0, 0.27, 0] },
  chest:  { at: [0, 0.38, 0], parent: "hips" },
  head:   { at: [0, 0.54, 0], parent: "chest" },
  armL:   { at: [0.14, 0.46, 0], parent: "chest" },
  foreL:  { at: [0.225, 0.375, 0.01], parent: "armL" },
  handL:  { at: [0.30, 0.30, 0.02], parent: "foreL" },
  armR:   { at: [-0.14, 0.46, 0], parent: "chest" },
  foreR:  { at: [-0.225, 0.375, 0.01], parent: "armR" },
  handR:  { at: [-0.30, 0.30, 0.02], parent: "foreR" },
  legL:   { at: [0.10, 0.23, 0], parent: "hips" },
  shinL:  { at: [0.108, 0.145, 0.012], parent: "legL" },
  footL:  { at: [0.112, 0.06, 0], parent: "shinL" },
  legR:   { at: [-0.10, 0.23, 0], parent: "hips" },
  shinR:  { at: [-0.108, 0.145, 0.012], parent: "legR" },
  footR:  { at: [-0.112, 0.06, 0], parent: "shinR" }
};
function fitBear(pose) {
  const fit = Object.assign({}, pose, { hips: [pose.hips[0], pose.hips[1] * 0.35, pose.hips[2]] });
  for (const [side, s] of SIDES) {
    const [hx, hy, hz] = pose["hand" + side], [fx, fy, fz] = pose["foot" + side];
    fit["hand" + side] = [s * 0.15 + (hx - s * 0.175) * 0.62, 0.46 + (hy - 1.05) * 0.62, hz * 0.72 + 0.02];
    fit["foot" + side] = [s * 0.112 + (fx - s * 0.105) * 0.8, 0.06 + (fy - 0.115) * 0.45, fz * 0.55];
  }
  return fit;
}

class BearFace extends PoopFace {
  paint(mood, shut) {
    const c = this.picture.getContext("2d"), ouch = mood === "ouch", shout = mood === "shout", ink = "#1c0f08";
    c.clearRect(0, 0, 832, 768); c.lineCap = c.lineJoin = "round";
    for (const s of [-1, 1]) {
      const glow = c.createRadialGradient(416 + s * 268, 452, 0, 416 + s * 268, 452, 78);
      glow.addColorStop(0, "rgba(255, 130, 120, 0.75)"); glow.addColorStop(1, "rgba(255, 130, 120, 0)");
      c.fillStyle = glow; c.fillRect(416 + s * 268 - 80, 370, 160, 160);
      const x = 416 + s * 190, y = 318; c.strokeStyle = c.fillStyle = ink;
      if (ouch) { c.lineWidth = 24; c.beginPath(); c.moveTo(x + s * 48, y - 46); c.lineTo(x - s * 40, y); c.lineTo(x + s * 48, y + 46); c.stroke(); }
      else if (shut) { c.lineWidth = 19; c.beginPath(); c.moveTo(x - 48, y + 4); c.quadraticCurveTo(x, y + 38, x + 48, y + 4); c.stroke(); }
      else {
        c.beginPath(); c.ellipse(x, y, 56, 70, 0, 0, 7); c.fill();
        c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x - 15, y - 26, 20, 24, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + 17, y + 26, 10, 12, 0, 0, 7); c.fill();
      }
      c.strokeStyle = "#6b4020"; c.lineWidth = 17; c.beginPath();
      if (shout) { c.moveTo(x - s * 50, y - 78); c.lineTo(x + s * 46, y - 112); } else { c.moveTo(x - s * 34, y - 112); c.quadraticCurveTo(x + s * 6, y - 128, x + s * 44, y - 108); }
      c.stroke();
    }
    c.strokeStyle = ink; c.lineWidth = 13;
    c.beginPath(); c.moveTo(416, 478); c.lineTo(416, 520); c.stroke();
    if (shout || ouch) { c.fillStyle = "#7c1f2b"; c.beginPath(); c.ellipse(416, 556, 52, 40, 0, 0, 7); c.fill(); c.save(); c.clip(); c.fillStyle = "#f0788a"; c.beginPath(); c.ellipse(416, 590, 38, 22, 0, 0, 7); c.fill(); c.restore(); c.stroke(); }
    else { c.beginPath(); c.moveTo(352, 512); c.quadraticCurveTo(380, 556, 416, 520); c.quadraticCurveTo(452, 556, 480, 512); c.stroke(); }
  }
}

// ----- Honey, bees and flowers -----
const HONEY = ["#ffb300", "#ffd35c", "#ff9800"];
const FLOWERS = ["#ff4fa3", "#ffe066", "#c77dff", "#ff7043", "#7df9ff"];      // the same ones that grow in the first game
const honeyGoo = () => toyMaterial("#ffb01f", { transparent: true, opacity: 0.88, roughness: 0.06, rim: 1, rimColor: "#fff0a8" });
function makeHoneyBlob() {
  const blob = new THREE.Group(), goo = honeyGoo();
  for (const [x, y, z, r] of [[0, 0, 0, 0.17], [-0.13, 0.05, 0.03, 0.11], [0.1, -0.06, 0.05, 0.10], [-0.23, 0.02, 0, 0.06]]) { const drop = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), goo); drop.position.set(x, y, z); blob.add(drop); }
  return blob;
}
// Stuck to your feet while you're slowed
function makeStickyFeet(wide) {
  const goo = honeyGoo(), sticky = new THREE.Group(), puddle = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12).scale(wide * 1.35, 0.07, wide * 0.95), goo); puddle.position.y = 0.05; sticky.add(puddle);
  for (let i = 0; i < 7; i++) { const a = i * 0.9, drip = new THREE.Mesh(new THREE.SphereGeometry(0.075 + i % 3 * 0.02, 12, 8).scale(1, 1.3, 1), goo); drip.position.set(Math.cos(a) * wide * 0.8, 0.10 + i % 2 * 0.07, Math.sin(a) * wide * 0.6); sticky.add(drip); }
  return sticky;
}
function makeBee() {
  const bee = new THREE.Group(), yellow = toyMaterial("#ffc928", { roughness: 0.4, rim: 0.7 }), black = toyMaterial("#2a1c10", { roughness: 0.4 });
  bee.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12).scale(1.35, 1, 1), yellow));
  for (const x of [-0.055, 0.02]) { const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.083, 0.014, 8, 20).rotateY(Math.PI / 2), black); stripe.position.x = x; bee.add(stripe); }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), black); head.position.x = 0.12; bee.add(head);
  bee.wings = [-1, 1].map(s => { const wing = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8).scale(0.6, 0.12, 1.1), new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.65, roughness: 0.2, depthWrite: false })); wing.position.set(-0.01, 0.10, s * 0.08); bee.add(wing); return wing; });
  return bee;
}
function makeFlower(color) {
  const flower = new THREE.Group(), head = new THREE.Group(), green = toyMaterial("#3fa535", { roughness: 0.6, rim: 0.4 }), petal = toyMaterial(color, { roughness: 0.4, rim: 0.8 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.5, 10).translate(0, 0.25, 0), green); flower.add(stem);
  for (const s of [-1, 1]) { const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 8).scale(1.2, 0.25, 0.6), green); leaf.position.set(s * 0.14, 0.14, 0); leaf.rotation.z = s * 0.5; flower.add(leaf); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, leaf = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 10).scale(1, 0.4, 0.8), petal); leaf.position.set(Math.cos(a) * 0.20, 0, Math.sin(a) * 0.20); leaf.rotation.set(0, -a, 0.25, "YXZ"); head.add(leaf); }
  const middle = new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 12).scale(1, 0.6, 1), toyMaterial(color === "#ffe066" ? "#ff9f1c" : "#ffe066", { roughness: 0.5 })); middle.position.y = 0.05; head.add(middle);
  head.position.y = 0.5; head.rotation.x = 0.42; flower.add(head); flower.head = head; flower.stem = stem;
  flower.traverse(thing => { thing.castShadow = true; });
  return flower;
}

// ----- Baby Bear -----
function bearIdle(time) {
  const bounce = Math.sin(time * 4), sway = Math.sin(time * 2);
  return makePose({ hips: [sway * 0.02, bounce * 0.02, 0], chestTurn: [0, 0, sway * 0.04], headTurn: [-0.04, 0.1, sway * 0.09], handL: [0.28, 0.86 + bounce * 0.03, 0.16], handR: [-0.28, 0.86 - bounce * 0.03, 0.16], footL: [0.12, 0.115, 0.04], footR: [-0.12, 0.115, 0] });
}
function buildBabyBear() {
  const puppet = new Puppet(BEAR_JOINTS); puppet.adapt = fitBear;
  const fur = toyMaterial("#ffffff", { vertexColors: true, roughness: 0.75, rim: 0.7, rimColor: "#ffdcae" }), brown = new THREE.Color("#a9713f"), cream = new THREE.Color("#f0d3a8"), pink = new THREE.Color("#ff9fb2"), mix = new THREE.Color();
  const soft = (v, from, to) => { const t = limit((v - from) / (to - from), 0, 1); return t * t * (3 - 2 * t); };
  const headClay = [ball("head", [0, 0.75, 0], [0.315, 0.275, 0.275]), ball("head", [0.13, 0.67, 0.05], [0.16, 0.14, 0.17], { melt: 0.08 }), ball("head", [-0.13, 0.67, 0.05], [0.16, 0.14, 0.17], { melt: 0.08 }), ball("head", [0, 0.665, 0.215], [0.135, 0.10, 0.115], { melt: 0.035 })];
  puppet.addStiff(sculpt([...headClay, ...SIDES.flatMap(([, s]) => [ball("head", [s * 0.235, 0.985, -0.02], [0.115, 0.115, 0.075], { melt: 0.025 }), ball("head", [s * 0.24, 0.99, 0.065], [0.072, 0.072, 0.055], { cut: true, melt: 0.015 })])], { detail: 0.0165,
    color: (x, y, z) => { const muzzle = 1 - soft(Math.hypot(x / 0.145, (y - 0.665) / 0.112, (z - 0.24) / 0.15), 0.86, 1.02), ear = z > 0.0 ? 1 - soft(Math.hypot(Math.abs(x) - 0.24, y - 0.99) / 0.075, 0.85, 1.0) : 0; return mix.copy(brown).lerp(cream, muzzle).lerp(pink, ear); } }), fur, "head");
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 18, 12).scale(1.2, 0.8, 0.7), toyMaterial("#22140c", { roughness: 0.15, rim: 0.8 })); nose.position.set(0, 0.705 - 0.54, 0.322); puppet.bones.head.add(nose);
  puppet.addSkin([ball("hips", [0, 0.29, 0], [0.205, 0.165, 0.175]), ball("chest", [0, 0.42, 0], [0.175, 0.15, 0.15], { melt: 0.08 })], fur, { detail: 0.0165,
    color: (x, y, z) => mix.copy(brown).lerp(cream, z > 0 ? 1 - soft(Math.hypot(x / 0.13, (y - 0.33) / 0.15), 0.85, 1.02) : 0) });
  const limbs = [], allBrown = { color: () => brown, detail: 0.0165 };
  for (const [side, s] of SIDES) {
    const at = name => BEAR_JOINTS[name + side].at, hand = at("hand"), foot = at("foot");
    limbs.push(limb("arm" + side, at("arm"), at("fore"), 0.075, 0.072, { melt: 0.03 }), limb("fore" + side, at("fore"), hand, 0.072, 0.074, { melt: 0.03 }), ball("hand" + side, [hand[0] + s * 0.015, hand[1] - 0.015, hand[2]], [0.085, 0.085, 0.085], { melt: 0.03 }),
      limb("leg" + side, at("leg"), at("shin"), 0.09, 0.085, { melt: 0.03 }), limb("shin" + side, at("shin"), foot, 0.085, 0.075, { melt: 0.03 }));
    puppet.addStiff(sculpt([ball("x", [foot[0], 0.07, 0.045], [0.095, 0.07, 0.125]), box("x", [foot[0], -0.05, 0.05], [0.3, 0.055, 0.4], 0.01, { cut: true, melt: 0.01 })], Object.assign({}, allBrown)), fur, "foot" + side);
  }
  puppet.addSkin(limbs, fur, allBrown);
  puppet.addStiff(new THREE.SphereGeometry(0.06, 14, 10).translate(0, 0.27, -0.19), toyMaterial("#a9713f", { roughness: 0.75, rim: 0.7, rimColor: "#ffdcae" }), "hips");       // tail
  const face = new BearFace(puppet, headClay, {}, { x: [-0.30, 0.30], y: [0.51, 1.02] });
  // The honey pot, and four helpful bees
  const pot = new THREE.Group(), clay = toyMaterial("#c8743a", { roughness: 0.45, rim: 0.5 });
  pot.add(new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.08, 0], [0.125, 0.06], [0.125, 0.12], [0.085, 0.17], [0.105, 0.19], [0.105, 0.21], [0.08, 0.21]].map(p => new THREE.Vector2(...p)), 24), clay));
  const honey = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 10).scale(1, 0.4, 1), honeyGoo()); honey.position.y = 0.205; pot.add(honey); pot.visible = false; puppet.root.add(pot);
  const bees = [0, 1, 2, 3].map(() => { const bee = makeBee(); bee.visible = false; puppet.root.add(bee); return bee; });
  let buzz = 0, near = 0, squash = 1;
  return { puppet, face, idle: bearIdle, run: step => runPose(step, "bear"), stride: RUN_STRIDE * 0.62, faceYou: 0.85, poses: BEAR_POSES, top: 1.12, middle: 0.5, wrap: [0.40, 0.44],
    update(dt, power, rule) {
      if (!rule) return;
      const move = rule.state === "attack" ? rule.move : null, flying = move === "beeLift" && rule.moveTime > 4 && rule.moveTime < 60;
      pot.visible = move === "honeyBlob" && rule.moveTime < 15;
      if (pot.visible) { const l = puppet.root.worldToLocal(puppet.worldSpot("handL")), r = puppet.root.worldToLocal(puppet.worldSpot("handR")); pot.position.copy(l.add(r).multiplyScalar(0.5)); pot.position.y += 0.02; }
      buzz += dt; near += ((flying ? 1 : 0) - near) * Math.min(1, dt * 14);
      bees.forEach((bee, i) => {
        bee.visible = near > 0.04; const a = i * Math.PI / 2 + Math.sin(buzz * 3) * 0.3, r = 0.31 + (1 - near) * 1.6;
        bee.position.set(Math.cos(a) * r, 1.17 + Math.sin(buzz * 14 + i * 2) * 0.03 + (1 - near) * 0.8 + i % 2 * 0.1, Math.sin(a) * r * 0.8 + 0.05); bee.rotation.y = -0.4;
        bee.wings.forEach((wing, k) => { wing.rotation.x = (k ? -1 : 1) * (0.3 + Math.sin(buzz * 90) * 0.7); });
      });
      const want = rule.state === "land" || rule.state === "squat" ? 0.8 : rule.grounded ? 1 : 1 + limit(Math.abs(rule.vy) * 0.008, 0, 0.12);
      squash += (want - squash) * Math.min(1, dt * 20); puppet.root.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    } };
}
