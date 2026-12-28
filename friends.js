// =====================================================================
// friends.js: CLEAN QUEEN AND GINGY
//   Part 1. Clean Queen: she keeps Uncle Ed from turning into Uncle Poop
//   Part 2. Gingy: the gingerbread girl from school, built from the real paper one
// =====================================================================

// ----- Part 1. Clean Queen -----
const SPARKLE = ["#ffffff", "#7ff0e0", "#ffe88a", "#bdf0ff"];
const scrub = (up, forward) => twoHands(up, forward, 0.18, 0.10);
const QUEEN_POSES = Object.assign({}, PHOENIX_POSES, {
  soapSpray: { keys: [[8, pullBack], [12, reachR(1.16, 0.50, 0.05)], [22, null]] },
  vacuumCharge: { keys: [[13, twoHands(0.92, 0.12, -0.15, 0.12)], [17, twoHands(0.90, 0.46, 0.30, 0.10)], [36, null]] },
  broomRide: { keys: [[7, POSES.squat], [11, makePose({ hips: [0, 0.06, 0], hipsTurn: [0.25, 0, 0], chestTurn: [0.20, 0, 0], headTurn: [-0.35, 0, 0], handL: [0.07, 0.86, 0.42], handR: [-0.07, 0.84, 0.36], footL: [0.12, 0.28, -0.30], footR: [-0.12, 0.34, -0.38], toeL: 1.0, toeR: 1.0 })], [52, null]] },
  wetFloor: { keys: [[8, makePose({ hips: [0, -0.04, -0.06], chestTurn: [-0.2, 0, 0], handL: [0.16, 1.36, 0.05], handR: [-0.16, 1.36, 0.05] })], [14, scrub(0.86, 0.48)], [24, null]], swoosh: [0.5, 0.7, 0.9, -60, 30] }
});
function queenIdle(time) {                 // hand on her hip. She has seen your room
  const breath = Math.sin(time * 2.1), tap = Math.max(0, Math.sin(time * 6)) * (Math.sin(time * 0.7) > 0.2 ? 1 : 0);
  return makePose({ hips: [0.025, -0.02 + breath * 0.006, 0], hipsTurn: [0, -0.18, -0.03], chestTurn: [-0.02 + breath * 0.014, 0.02, 0.05], headTurn: [0.02, 0.14, 0.04 + Math.sin(time * 0.9) * 0.03],
    handL: [0.25, 0.80, -0.01], wristL: [0, 0, -0.5], handR: [-0.27, 0.92 + breath * 0.02, 0.27], wristR: [-0.5, 0, 0], footL: [0.12, 0.115, 0.09], footR: [-0.12, 0.115, -0.04], toeL: -0.25 * tap });
}
const lathe = (points, material, sides = 24) => { const mesh = new THREE.Mesh(turned(points, sides), material); mesh.castShadow = true; return mesh; };
function makeSprayBottle() {
  const bottle = new THREE.Group(), teal = toyMaterial("#3fe0cc", { roughness: 0.15, rim: 0.9, transparent: true, opacity: 0.86 }), pink = toyMaterial("#ff5f9e", { roughness: 0.3, rim: 0.5 });
  bottle.add(lathe([[0, 0], [0.085, 0], [0.092, 0.03], [0.092, 0.17], [0.035, 0.24], [0.03, 0.27], [0, 0.27]], teal)); const head = new THREE.Mesh(roundBox(0.06, 0.07, 0.19, 0.02), pink); head.position.set(0, 0.30, 0.045); const trigger = new THREE.Mesh(roundBox(0.03, 0.09, 0.025, 0.01), pink); trigger.position.set(0, 0.235, 0.075); trigger.rotation.x = 0.4; bottle.add(head, trigger); return bottle;
}
function makeVacuum() {
  const vacuum = new THREE.Group(), red = toyMaterial("#8b5cf6", { roughness: 0.2, rim: 0.8 }), grey = toyMaterial("#3b4160", { roughness: 0.4, rim: 0.4 }), silver = toyMaterial("#dfe7ef", { roughness: 0.2, metalness: 0.3 });
  const add = (geometry, material, x, y, z) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = true; vacuum.add(mesh); return mesh; };
  add(roundBox(0.62, 0.17, 0.34, 0.07), red, 0, 0.10, 0.52); add(roundBox(0.56, 0.05, 0.05, 0.02), toyMaterial("#ffe066", { emissive: "#ffcf4d", emissiveIntensity: 0.6 }), 0, 0.13, 0.70); const pole = add(new THREE.CylinderGeometry(0.03, 0.03, 1.15, 12), silver, 0, 0.62, 0.22); pole.rotation.x = -0.55;
  const bag = add(new THREE.CapsuleGeometry(0.13, 0.34, 6, 18), red, 0, 0.56, 0.32); bag.rotation.x = -0.55; for (const s of [-1, 1]) { const wheel = add(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 18), grey, s * 0.27, 0.08, 0.38); wheel.rotation.z = Math.PI / 2; } return vacuum;
}
function makeBroom() {
  const broom = new THREE.Group(), stick = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 1.5, 4, 10).rotateX(Math.PI / 2), toyMaterial("#d99a5b", { roughness: 0.5 })), straw = lathe([[0, 0], [0.05, 0], [0.09, 0.06], [0.17, 0.42], [0, 0.44]], toyMaterial("#ffd76a", { roughness: 0.8, rim: 0.5, flatShading: true }), 11), tie = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 8, 20), toyMaterial("#ff5f9e")); stick.castShadow = true; straw.rotation.x = -Math.PI / 2; straw.position.z = -0.72; tie.position.z = -0.78; broom.add(stick, straw, tie); return broom;
}
function buildCleanQueen() {
  const J = ED_JOINTS, puppet = new Puppet(J); puppet.adapt = fitEd;
  const skin = toyMaterial("#e3ab86", { roughness: 0.55, rim: 0.5, rimColor: "#ffd9c2" }), hair = toyMaterial("#4a2a1c", { roughness: 0.32, rim: 0.9, rimColor: "#e0a070" }), teal = toyMaterial("#12a89a", { roughness: 0.4, rim: 0.7, rimColor: "#a8fff2" }), white = toyMaterial("#ffffff", { roughness: 0.5, rim: 0.4 }), glove = toyMaterial("#ffd21f", { roughness: 0.22, rim: 0.7, rimColor: "#fff6b8" }), gold = toyMaterial("#ffc62e", { roughness: 0.18, metalness: 0.35, rim: 0.9, rimColor: "#fff2b0" });
  const headClay = [ball("head", [0, 1.755, -0.01], [0.255, 0.265, 0.25]), ball("head", [0, 1.635, 0.045], [0.185, 0.185, 0.185], { melt: 0.13 })];
  puppet.addStiff(sculpt([...headClay, ball("head", [0, 1.675, 0.262], [0.024, 0.024, 0.03], { melt: 0.025 }), ...SIDES.map(([, s]) => ball("head", [s * 0.25, 1.70, -0.015], [0.035, 0.06, 0.042], { melt: 0.02 }))], { detail: 0.0175 }), skin, "head");
  const arms = armsAndHands(1.0, J, [1.30, 1.55]); puppet.addSkin(arms.filter(part => !/hand/.test(part.bone)), skin, { detail: 0.016 });
  puppet.addSkin([...arms.filter(part => /hand/.test(part.bone)), ...SIDES.map(([side]) => { const fore = J["fore" + side].at, hand = J["hand" + side].at, at = t => fore.map((v, i) => v + (hand[i] - v) * t); return tube("fore" + side, at(0.22), at(1.0), 0.082, 0.050, { melt: 0.03 }); })], glove, { detail: 0.0145 });   // rubber gloves: royal armor
  // A teal dress, puffy sleeves, a white apron
  puppet.addSkin([ball("chest", [0, 1.235, 0.005], [0.172, 0.135, 0.142]), limb("chest", [-0.10, 1.335, 0], [0.10, 1.335, 0], 0.075, 0.075, { melt: 0.06 }), tube("hips", [0, 1.00, 0], [0, 1.13, 0], 0.138, 0.128, { squash: 0.86, melt: 0.05 }), tube("hips", [0, 0.99, 0], [0, 0.66, 0], 0.145, 0.300, { squash: 0.86, melt: 0.04 }), ball("chest", [0, 1.475, 0.03], [0.12, 0.10, 0.13], { cut: true, melt: 0.01 }), box("hips", [0, 0.585, 0], [0.5, 0.06, 0.5], 0.01, { cut: true, melt: 0.01 }),
    ...SIDES.map(([side, s]) => ball("arm" + side, [s * 0.225, 1.315, 0], [0.095, 0.092, 0.092], { melt: 0.03 }))], teal, { detail: 0.0185, wobble: (x, y, z) => y < 0.95 ? Math.sin(Math.atan2(x, z) * 12) * 0.011 * (0.95 - y) * 3.2 : 0, pad: 0.02 });
  const apron = [tube("hips", [0, 0.99, 0.018], [0, 0.72, 0.03], 0.145, 0.272, { squash: 0.90 }), box("hips", [0, 0.85, -0.30], [0.5, 0.4, 0.33], 0.01, { cut: true, melt: 0.02 }), ...SIDES.map(([, s]) => box("hips", [s * 0.36, 0.85, 0], [0.18, 0.4, 0.5], 0.04, { cut: true, melt: 0.02 }))];
  puppet.addSkin(apron, white, { detail: 0.0175 }); puppet.addSkin([tube("chest", [0, 1.09, 0], [0, 1.135, 0], 0.146, 0.146, { squash: 0.88 }), ball("hips", [0.06, 1.10, -0.15], [0.085, 0.055, 0.035]), ball("hips", [-0.06, 1.10, -0.15], [0.085, 0.055, 0.035])], white, { detail: 0.0175 });
  puppet.addSkin([ball("hips", [0, 0.86, 0], [0.14, 0.10, 0.12]), ...SIDES.flatMap(([side, s]) => [limb("leg" + side, [s * 0.088, 0.85, 0], J["shin" + side].at, 0.080, 0.060, { melt: 0.02 }), limb("shin" + side, J["shin" + side].at, [s * 0.130, 0.15, 0], 0.060, 0.044, { melt: 0.03 })])], toyMaterial("#2b3160", { roughness: 0.6, rim: 0.6, rimColor: "#9fb0ff" }));
  // Long wavy hair in a high ponytail, and a crown, because she is the queen
  const wave = (x, y, z) => Math.sin(Math.atan2(x, z + 0.05) * 18 + y * 20) * 0.005;
  puppet.addStiff(sculpt([ball("head", [0, 1.782, -0.035], [0.278, 0.268, 0.268]), ball("head", [0, 1.62, -0.12], [0.20, 0.13, 0.15], { melt: 0.08 }), ball("head", [0, 1.95, -0.17], [0.12, 0.10, 0.12], { melt: 0.08 }), ball("head", [0.03, 1.635, 0.27], [0.225, 0.245, 0.27], { cut: true, melt: 0.025 }), ball("head", [0, 1.47, 0.12], [0.34, 0.13, 0.27], { cut: true, melt: 0.02 }),
    limb("head", [-0.03, 1.985, 0.13], [0.16, 1.88, 0.215], 0.055, 0.058, { melt: 0.02 }), limb("head", [0.16, 1.88, 0.215], [0.255, 1.72, 0.12], 0.058, 0.03, { melt: 0.03 }), limb("head", [-0.05, 1.98, 0.13], [-0.20, 1.86, 0.185], 0.05, 0.045, { melt: 0.02 }), limb("head", [-0.20, 1.86, 0.185], [-0.258, 1.70, 0.11], 0.045, 0.022, { melt: 0.03 }),
    ...SIDES.flatMap(([, s]) => [limb("head", [s * 0.262, 1.70, 0.09], [s * 0.285, 1.56, 0.105], 0.032, 0.036, { melt: 0.02 }), limb("head", [s * 0.285, 1.56, 0.105], [s * 0.245, 1.42, 0.12], 0.036, 0.010, { melt: 0.02 })])], { detail: 0.018, wobble: wave, pad: 0.02 }), hair, "head");
  const tail = [[0, 1.95, -0.22], [0, 2.02, -0.33], [0, 1.93, -0.45], [0, 1.74, -0.50], [0, 1.52, -0.48], [0, 1.32, -0.44], [0, 1.16, -0.38]], fat = [0.05, 0.07, 0.105, 0.115, 0.10, 0.075, 0.015];
  new SwingingChain(puppet, "head", tail, tail.slice(1).map((to, i) => limb("dot" + i, tail[i], to, fat[i], fat[i + 1], { melt: 0.05 })), hair, { sculpt: { pad: 0.03, wobble: (x, y, z) => Math.sin(Math.atan2(x, z + 0.45) * 7 + y * 16) * 0.011 }, bumps: [["head", 0, 0.28, 0, 0.36], ["chest", 0, 0.12, 0, 0.24]] });
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.03, 10, 24), glove); tie.position.set(0, 1.985 - 1.46, -0.265); tie.rotation.x = 0.9; puppet.bones.head.add(tie);
  const crown = new THREE.Group(), ring = new THREE.CylinderGeometry(0.155, 0.135, 0.13, 50, 4, true), spots = ring.attributes.position; for (let i = 0; i < spots.count; i++) { const a = Math.atan2(spots.getX(i), spots.getZ(i)), up = spots.getY(i) / 0.13 + 0.5; spots.setY(i, spots.getY(i) + up * 0.09 * Math.abs(((a / (Math.PI * 2) * 5 + 10) % 1) * 2 - 1)); }
  ring.computeVertexNormals(); gold.side = THREE.DoubleSide; crown.add(new THREE.Mesh(ring, gold)); const gems = ["#3fe0cc", "#ff5f9e", "#ffffff"].map(c => toyMaterial(c, { roughness: 0.06, rim: 1, rimColor: "#ffffff" })); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, gem = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), gems[i % 3]), tip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), gold); gem.position.set(Math.sin(a) * 0.15, 0, Math.cos(a) * 0.15); tip.position.set(Math.sin(a) * 0.158, 0.165, Math.cos(a) * 0.158); crown.add(gem, tip); }
  crown.traverse(thing => { thing.castShadow = true; }); crown.position.set(0, 2.055 - 1.46, 0.02); crown.rotation.x = -0.08; puppet.bones.head.add(crown);
  addShoes(puppet, "#ff5f9e", "#ffe066");
  const face = new Face(puppet, { eye: "#8a5a34", eyeDark: "#3d2210", eyeLight: "#d9a066", lash: "#1d100a", brow: "#3b2115", browSize: 17, mouth: "#a8344a", blush: "rgba(255, 110, 110, 0.40)", eyeWidth: 86, eyeHeight: 112, lashes: true }, headClay, { x: [-0.235, 0.235], y: [1.495, 1.865] });
  // Her royal cleaning cupboard
  const spray = makeSprayBottle(), vacuum = makeVacuum(), broom = makeBroom(), bucket = new THREE.Group(); spray.position.set(-0.05, -0.16, 0.06); puppet.bones.handR.add(spray);
  bucket.add(lathe([[0, 0], [0.12, 0], [0.17, 0.24], [0.185, 0.25], [0.15, 0.25], [0.11, 0.03], [0, 0.03]], toyMaterial("#2f9bff", { roughness: 0.25, rim: 0.6, side: THREE.DoubleSide })), lathe([[0, 0.20], [0.145, 0.20]], toyMaterial("#d8f6ff", { roughness: 0.05, rim: 1 }))); puppet.root.add(vacuum, broom, bucket);
  const cloud = new THREE.Group(); let time = 0; vacuum.visible = broom.visible = bucket.visible = spray.visible = false;
  return { puppet, face, idle: queenIdle, run: step => runPose(step, "queen"), stride: RUN_STRIDE * 1.2, poses: QUEEN_POSES, top: 2.28, middle: 1.05, portrait: [1.72, 1.66, 2.95],
    update(dt, power, rule, bored) {
      if (!rule) return;
      time += dt; const move = rule.state === "attack" ? rule.move : "", t = rule.moveTime;
      spray.visible = move === "soapSpray" && t < 26; vacuum.visible = move === "vacuumCharge" && t < 46; broom.visible = move === "broomRide" && t > 6 && t < 56; bucket.visible = move === "wetFloor" && t < 24;
      if (vacuum.visible) { vacuum.position.set(0, 0, 0.12); vacuum.rotation.z = Math.sin(time * 50) * 0.02; if (t > 14 && t < 32) effects.addBit("puff", puppet.root.localToWorld(V(between(-0.4, 0.4), between(0, 0.5), 1.5)), V(-rule.facing * 3, 0, 0), DUST, 0.06, 0.25, 0); }
      if (bored && bored.broom) { broom.visible = true; const l = puppet.root.worldToLocal(puppet.worldSpot("handL")), r = puppet.root.worldToLocal(puppet.worldSpot("handR")); broom.position.copy(l.add(r).multiplyScalar(0.5)); broom.rotation.set(-1.95, 0, 0); return; }      // just sweeping
      if (broom.visible) { broom.position.set(0, 0.86, 0.12); broom.rotation.x = -0.15 + Math.sin(time * 9) * 0.05; effects.addBit("star", puppet.root.localToWorld(V(between(-0.1, 0.1), 0.86, -0.75)), V(-rule.facing, -1, 0), SPARKLE, 0.07, 0.5, 1); }
      if (bucket.visible) { const l = puppet.root.worldToLocal(puppet.worldSpot("handL")), r = puppet.root.worldToLocal(puppet.worldSpot("handR")); bucket.position.copy(l.add(r).multiplyScalar(0.5)); bucket.position.y -= 0.18; bucket.rotation.x = t < 9 ? -0.2 : 1.5; }
    } };
}

// ----- Part 2. Gingy -----
const COOKIE = ["#dd8f70", "#fff3e6", "#d9283c", "#2b201e"], CANDY = ["#ff4f7a", "#4fc3f7", "#7ddc5a", "#ffd21f"];
const GINGY_POSES = Object.assign({}, SAGE_POSES, {
  gumdrop: { keys: [[8, pullBack], [13, reachR(1.12, 0.50, 0.2)], [21, null]] },
  cantCatchMe: { keys: [[8, POSES.squat], [40, null], [50, POSES.squat]], gallop: [9, 40] },
  candyCaneVault: { keys: [[7, makePose({ hips: [0, -0.2, 0], chestTurn: [0.3, 0, 0], handL: [0.08, 0.95, 0.42], handR: [-0.08, 0.80, 0.42] })], [11, makePose({ hips: [0, 0.06, 0], hipsTurn: [0.2, 0, 0], handL: [0.08, 0.66, 0.30], handR: [-0.08, 0.60, 0.26], footL: [0.12, 0.44, -0.36], footR: [-0.12, 0.40, -0.44], toeL: 1, toeR: 1 })], [26, null]] },
  cookieCrumble: { keys: [[5, makePose({ hips: [0, -0.22, 0], chestTurn: [0.25, 0, 0], headTurn: [0.2, 0, 0], handL: [0.12, 1.20, 0.30], handR: [-0.12, 1.20, 0.30] })], [26, null]] }
});
function gingyIdle(time) {                               // one arm down, the other waving hi
  const beat = Math.sin(time * 4), sway = Math.sin(time * 2), wave = Math.sin(time * 6) * 0.05;
  return makePose({ hips: [sway * 0.02, -0.02 + beat * 0.010, 0], hipsTurn: [0, -0.05, sway * 0.03], chestTurn: [0, 0, -sway * 0.04], headTurn: [0, 0.05, -0.05 + sway * 0.05], handL: [0.50 + wave * 0.6, 1.20 + wave, 0.05], handR: [-0.46, 0.84 - beat * 0.02, 0.05], footL: [0.235, 0.115, 0.03], footR: [-0.235, 0.115, 0] });
}
function makeCandyCane(size = 1) {
  const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.5, 0], [0, 1.0, 0], [0, 1.17, 0.06], [0, 1.22, 0.18], [0, 1.15, 0.30], [0, 1.02, 0.33]].map(p => V(...p))), stripes = drawnTexture(128, 32, c => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 128, 32); c.fillStyle = "#ff3355"; for (let i = -1; i < 5; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32 + 16, 0); c.lineTo(i * 32 + 48, 32); c.lineTo(i * 32 + 32, 32); c.fill(); } });
  stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping; stripes.repeat.set(3, 1); const cane = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.055, 10), toyMaterial("#ffffff", { map: stripes, roughness: 0.15, rim: 0.7 })); cane.castShadow = true; cane.scale.setScalar(size); return cane;
}
// A cookie-cutter person. Also used for the cookie army, with fewer triangles
// Same bones as the kids, but with her legs planted wide apart
const GINGY_JOINTS = Object.assign({}, KID_JOINTS, Object.fromEntries(SIDES.flatMap(([side, s]) => [["leg", 0.125, 0.64, 0, "hips"], ["shin", 0.175, 0.385, 0.012, "leg" + side], ["foot", 0.215, 0.115, 0, "shin" + side]].map(([name, x, y, z, parent]) => [name + side, { at: [s * x, y, z], parent }]))));
let cookieParts = null;
function cookieShapes() {
  if (cookieParts) return cookieParts;
  const J = GINGY_JOINTS, dough = [ball("head", [0, 1.60, 0], [0.375, 0.375, 0.165]), ball("head", [0, 1.42, 0], [0.315, 0.27, 0.155], { melt: 0.12 }),      // a big egg of a head, widest at the top
    ball("hips", [0, 0.725, 0], [0.225, 0.155, 0.125]), ball("chest", [0, 0.95, 0], [0.235, 0.22, 0.13], { melt: 0.08 }), limb("chest", [0, 1.02, 0], [0, 1.22, 0], 0.145, 0.15, { melt: 0.08 })];
  for (const [side, s] of SIDES) { const at = name => J[name + side].at, hand = at("hand"), foot = at("foot"); dough.push(limb("arm" + side, at("arm"), at("fore"), 0.115, 0.115, { melt: 0.06 }), limb("fore" + side, at("fore"), hand, 0.115, 0.122, { melt: 0.04 }), ball("hand" + side, [hand[0] + s * 0.02, hand[1] - 0.02, 0], [0.135, 0.135, 0.105], { melt: 0.04 }), limb("leg" + side, at("leg"), at("shin"), 0.115, 0.108, { melt: 0.03 }), limb("shin" + side, at("shin"), foot, 0.108, 0.108, { melt: 0.02 }), ball("foot" + side, [foot[0] + s * 0.02, 0.105, 0.03], [0.125, 0.105, 0.145], { melt: 0.02 })); }
  return cookieParts = { dough, plain: sculpt(dough, { detail: 0.05 }) };
}
function buildGingy() {
  const J = GINGY_JOINTS, puppet = new Puppet(J), { dough } = cookieShapes(), brown = new THREE.Color(COOKIE[0]), toast = new THREE.Color("#c97657"), mix = new THREE.Color(), [, white, red, ink] = COOKIE;
  const cookie = toyMaterial("#ffffff", { vertexColors: true, roughness: 0.75, rim: 0.5, rimColor: "#ffd9c4" }), icing = toyMaterial(white, { roughness: 0.25, rim: 0.7 }), cherry = toyMaterial(red, { roughness: 0.22, rim: 0.9, rimColor: "#ffb3b3" });
  // The black marker line around her: a slightly bigger, inside-out copy that only shows at the edges
  const marker = new THREE.MeshBasicMaterial({ color: ink, side: THREE.BackSide }), outline = (parts, fat, detail) => { const line = puppet.addSkin(parts, marker, { detail, wobble: () => -fat, pad: fat * 2 }); line.castShadow = line.receiveShadow = false; };
  puppet.addSkin(dough, cookie, { detail: 0.019, wobble: (x, y, z) => Math.sin(x * 61) * Math.sin(y * 57) * Math.sin(z * 59) * 0.0025, color: (x, y, z) => mix.copy(brown).lerp(toast, limit(0.15 + Math.sin(x * 23 + y * 17) * Math.sin(y * 29 - z * 31) * 0.3, 0, 0.5)) });
  outline(dough, 0.016, 0.026);
  // Wavy icing around her wrists and ankles
  const trim = []; for (const [side, s] of SIDES) { const fore = J["fore" + side].at, hand = J["hand" + side].at, d = 0.7071; for (let i = 0; i < 12; i++) { const a0 = i / 12 * Math.PI * 2, a1 = (i + 1) / 12 * Math.PI * 2, wave = a => Math.sin(a * 4) * 0.022, wrist = a => { const r = 0.112, along = 0.60 * 0.198 + wave(a); return [fore[0] + s * along * d + s * Math.cos(a) * r * d, fore[1] - along * d + Math.cos(a) * r * d, Math.sin(a) * r]; }, ankle = a => [J["foot" + side].at[0] - s * 0.022 + Math.cos(a) * 0.105, 0.265 + wave(a), Math.sin(a) * 0.105 + 0.004]; trim.push(limb("fore" + side, wrist(a0), wrist(a1), 0.024, 0.024, { melt: 0.006 }), limb("shin" + side, ankle(a0), ankle(a1), 0.024, 0.024, { melt: 0.006 })); } }
  puppet.addSkin(trim, icing, { detail: 0.0145 }); outline(trim, 0.011, 0.018);
  // Two big red buttons
  const button = new THREE.SphereGeometry(1, 18, 12); for (const y of [0.83, 1.02]) for (const [r, z, paint] of [[0.050, 0.03, cherry], [0.064, 0.012, new THREE.MeshBasicMaterial({ color: ink })]]) { const drop = new THREE.Mesh(button, paint); drop.scale.set(r, r * 1.12, z); drop.position.set(0, y - J.chest.at[1], (paint === cherry ? 0.137 : 0.130) + (y > 1 ? 0.018 : 0)); puppet.bones.chest.add(drop); }
  // A tiny Santa hat, tipped to one side, with a curl on the end
  const hat = new THREE.Group(), part = (geometry, paint, at, fat = 0.013) => { const mesh = new THREE.Mesh(geometry, paint), line = new THREE.Mesh(geometry, marker); mesh.position.set(...at); line.position.copy(mesh.position); geometry.computeBoundingSphere(); line.scale.setScalar(1 + fat / geometry.boundingSphere.radius); mesh.castShadow = true; hat.add(mesh, line); };
  part(sculpt([limb("x", [0, 0.06, 0], [0.012, 0.11, 0], 0.080, 0.058), limb("x", [0.012, 0.11, 0], [0.055, 0.185, 0], 0.060, 0.026, { melt: 0.03 })], { detail: 0.014 }), cherry, [-0.01, 0.02, 0]);
  part(new THREE.SphereGeometry(1, 24, 14).scale(0.150, 0.042, 0.115), icing, [0.02, 0, 0]); part(new THREE.TorusGeometry(0.030, 0.016, 10, 20), icing, [0.085, 0.195, 0.005], 0.010);
  hat.position.set(-0.05, 1.835 - J.head.at[1], 0.115); hat.rotation.set(0.12, 0, 0.26); puppet.bones.head.add(hat);
  // Face: black dot eyes, a little smile, squiggly red cheeks, and a line of blush over her nose
  const face = new DrawnFace(puppet, dough.slice(0, 2), { x: [-0.30, 0.30], y: [1.22, 1.77] }, (c, mood, shut) => { const ouch = mood === "ouch", shout = mood === "shout";
    c.fillStyle = "rgba(226, 52, 52, .55)"; c.fillRect(270, 474, 292, 20);
    for (const s of [-1, 1]) { const x = 416 + s * 128, y = 392;
      if (ouch) { c.strokeStyle = ink; c.lineWidth = 28; c.beginPath(); c.moveTo(x + s * 46, y - 50); c.lineTo(x - s * 42, y); c.lineTo(x + s * 46, y + 50); c.stroke(); } else if (shut) { c.strokeStyle = ink; c.lineWidth = 24; c.beginPath(); c.arc(x, y - 14, 46, 0.3, Math.PI - 0.3); c.stroke(); }
      else { c.fillStyle = ink; c.beginPath(); c.ellipse(x, y, 58, 74, 0, 0, 7); c.fill(); c.fillStyle = "rgba(255,255,255,.9)"; c.beginPath(); c.ellipse(x - 17, y - 28, 13, 16, 0, 0, 7); c.fill(); }
      if (shout) { c.strokeStyle = ink; c.lineWidth = 20; c.beginPath(); c.moveTo(x - s * 52, y - 84); c.lineTo(x + s * 56, y - 124); c.stroke(); }
      const squiggle = () => { c.beginPath(); c.moveTo(416 + s * 142, 566); c.bezierCurveTo(416 + s * 190, 500, 416 + s * 220, 590, 416 + s * 286, 536); c.stroke(); }; c.strokeStyle = ink; c.lineWidth = 58; squiggle(); c.strokeStyle = "#ef4a45"; c.lineWidth = 32; squiggle(); }
    c.strokeStyle = ink; c.lineWidth = 18; if (shout || ouch) { c.fillStyle = "#8c1f28"; c.beginPath(); c.ellipse(416, 566, 56, ouch ? 38 : 54, 0, 0, 7); c.fill(); c.stroke(); } else { c.beginPath(); c.arc(416, 526, 52, 0.12, Math.PI - 0.12); c.stroke(); } });
  const cane = makeCandyCane(); cane.visible = false; puppet.root.add(cane); const candy = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), toyMaterial(CANDY[0], { roughness: 0.12, rim: 0.9 })); candy.position.set(-0.08, -0.08, 0.05); puppet.bones.handR.add(candy);
  return { puppet, face, idle: gingyIdle, run: step => runPose(step, "sage"), faceYou: 0.5, poses: GINGY_POSES, top: 2.06, portrait: [1.42, 1.34, 4.5],
    update(dt, power, rule) {
      if (!rule) return; const move = rule.state === "attack" ? rule.move : "", t = rule.moveTime; candy.visible = move === "gumdrop" && t < 13;
      cane.visible = move === "candyCaneVault" && t < 26; if (cane.visible) { cane.position.set(0, t < 9 ? -0.05 : -0.35, 0.30); cane.scale.setScalar(1.05); }
      const shrink = move === "cookieCrumble" && t > 4 && t < 26 ? 0.86 + Math.sin(t * 2.2) * 0.03 : 1; puppet.root.scale.set(1, shrink, 1);
    } };
}
const friendShots = {
  soapSpray() { const drop = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), toyMaterial("#d8fff8", { transparent: true, opacity: 0.6, roughness: 0.04, rim: 1.8, rimColor: "#7ff0e0", depthWrite: false })); return drop; },
  wetFloor() { const wet = new THREE.Group(), puddle = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.05, 28).scale(1, 1, 0.75), toyMaterial("#8fe3ff", { transparent: true, opacity: 0.75, roughness: 0.03, rim: 1.2, rimColor: "#ffffff" })); puddle.position.y = 0.03; wet.add(puddle);
    const yellow = toyMaterial("#ffd21f", { roughness: 0.35, rim: 0.5, map: drawnTexture(128, 128, c => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#1d2440"; c.font = "bold 74px sans-serif"; c.textAlign = "center"; c.fillText("!", 64, 92); }) }); for (const s of [-1, 1]) { const board = new THREE.Mesh(roundBox(0.30, 0.44, 0.03, 0.012), yellow); board.position.set(0, 0.24, s * 0.09 - 0.12); board.rotation.x = -s * 0.32; board.castShadow = true; wet.add(board); } return wet; },
  gumdrop() { const drop = lathe([[0, -0.14], [0.17, -0.14], [0.185, -0.10], [0.14, 0.10], [0.08, 0.17], [0, 0.18]], toyMaterial(pick(CANDY), { roughness: 0.14, rim: 1, rimColor: "#ffffff" }), 18); return drop; }
};
