// =====================================================================
// ed.js: WHAT UNCLE ED LOOKS LIKE
// The man under all that poop: dark wavy hair, big eyebrows, a scruffy
// beard and a dark jacket. His eyes glow red when he's up to no good.
// Colors come from UNCLE_ED_PALETTE in the original game's graphics.js.
// =====================================================================

// A grown-up: longer legs and arms than the kids, and a smaller head
const ED_JOINTS = {
  hips:   { at: [0, 0.88, 0] },
  chest:  { at: [0, 1.08, 0], parent: "hips" },
  head:   { at: [0, 1.46, 0], parent: "chest" },
  armL:   { at: [0.205, 1.33, 0], parent: "chest" },
  foreL:  { at: [0.375, 1.16, 0], parent: "armL" },
  handL:  { at: [0.535, 1.00, 0], parent: "foreL" },
  armR:   { at: [-0.205, 1.33, 0], parent: "chest" },
  foreR:  { at: [-0.375, 1.16, 0], parent: "armR" },
  handR:  { at: [-0.535, 1.00, 0], parent: "foreR" },
  legL:   { at: [0.100, 0.86, 0], parent: "hips" },
  shinL:  { at: [0.126, 0.49, 0.014], parent: "legL" },
  footL:  { at: [0.130, 0.115, 0], parent: "shinL" },
  legR:   { at: [-0.100, 0.86, 0], parent: "hips" },
  shinR:  { at: [-0.126, 0.49, 0.014], parent: "legR" },
  footR:  { at: [-0.130, 0.115, 0], parent: "shinR" }
};
function fitEd(pose) {
  const fit = Object.assign({}, pose, { hips: [pose.hips[0], pose.hips[1] * 1.3, pose.hips[2]] });
  for (const [side, s] of SIDES) {
    const [hx, hy, hz] = pose["hand" + side], [fx, fy, fz] = pose["foot" + side];
    fit["hand" + side] = [s * 0.205 + (hx - s * 0.175) * 1.15, 1.33 + (hy - 1.05) * 1.15, hz * 1.15];
    fit["foot" + side] = [s * 0.130 + (fx - s * 0.105) * 1.15, 0.115 + (fy - 0.115) * 1.35, fz * 1.25];
  }
  return fit;
}

const ED_HEAD = [ball("head", [0, 1.755, -0.01], [0.262, 0.272, 0.262]), ball("head", [0, 1.63, 0.035], [0.212, 0.20, 0.205], { melt: 0.12 })];
class EdFace extends Face {
  update(dt, mood) { super.update(dt, this.evil && mood !== "ouch" ? "evil" : mood); }
  paint(mood, blink) {
    const c = this.picture.getContext("2d"), [W, H] = FACE_PIXELS, evil = mood === "evil", shout = mood === "shout", ouch = mood === "ouch", grin = evil || shout, brow = "#120c0a";
    c.clearRect(0, 0, W, H); c.lineCap = c.lineJoin = "round";
    for (const s of [-1, 1]) {
      const x = W / 2 + s * 190, y = 330;
      if (ouch) { c.strokeStyle = brow; c.lineWidth = 26; c.beginPath(); c.moveTo(x + s * 66, y - 56); c.lineTo(x - s * 54, y); c.lineTo(x + s * 66, y + 56); c.stroke(); }
      else {
        const h = 84 * (1 - blink) + 2;
        c.save(); c.beginPath(); c.ellipse(x, y, 86, h, 0, 0, 7); c.fillStyle = evil ? "#ffd0d0" : "#fffdf8"; c.fill(); c.clip();
        if (evil) { const glow = c.createRadialGradient(x, y + 6, 0, x, y + 6, 80); glow.addColorStop(0, "#fff0f0"); glow.addColorStop(0.3, "#ff1744"); glow.addColorStop(1, "rgba(255, 23, 68, 0.25)"); c.fillStyle = glow; c.fillRect(x - 90, y - 90, 180, 180); }
        else { c.fillStyle = "#4a2d1a"; c.beginPath(); c.ellipse(x - s * 12, y + 8, 46, 52, 0, 0, 7); c.fill(); c.fillStyle = "#150c08"; c.beginPath(); c.ellipse(x - s * 12, y + 8, 25, 29, 0, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x - s * 12 - 17, y - 14, 14, 15, 0, 0, 7); c.fill(); }
        if (grin) { c.fillStyle = "#b5835f"; c.beginPath(); c.moveTo(x - s * 100, y - 6); c.lineTo(x + s * 100, y - 74); c.lineTo(x + s * 100, y - 120); c.lineTo(x - s * 100, y - 120); c.fill(); }   // slanted lids
        c.restore();
        c.strokeStyle = brow; c.lineWidth = 13; const lid = y - h * 0.9;
        c.beginPath(); if (grin) { c.moveTo(x - s * 84, y - 8); c.lineTo(x + s * 86, y - 68); } else { c.moveTo(x - 86, lid + h * 0.72); c.quadraticCurveTo(x, lid - h * 0.42, x + 86, lid + h * 0.72); } c.stroke();
      }
      // Those eyebrows
      c.strokeStyle = brow; c.lineWidth = 46; const inner = grin ? 246 : 192, outer = grin ? 146 : 186;
      c.beginPath(); c.moveTo(x - s * 86, inner); c.quadraticCurveTo(x + s * 14, (grin ? 170 : 148), x + s * 98, outer); c.stroke();
    }
    // Mouth: a big smile, or an even bigger grin
    const wide = grin ? 172 : 158, top = grin ? 596 : 600, deep = ouch ? 96 : grin ? 104 : 86;
    c.fillStyle = "#5a1d18"; c.strokeStyle = "#3a1410"; c.lineWidth = 11;
    c.beginPath(); c.moveTo(W / 2 - wide, top - (grin ? 22 : 8)); c.quadraticCurveTo(W / 2, top + 26, W / 2 + wide, top - (grin ? 22 : 8)); c.quadraticCurveTo(W / 2 + wide * 0.62, top + deep, W / 2, top + deep); c.quadraticCurveTo(W / 2 - wide * 0.62, top + deep, W / 2 - wide, top - (grin ? 22 : 8)); c.closePath(); c.fill();
    c.save(); c.clip(); c.fillStyle = "#fff"; c.fillRect(W / 2 - 180, top - 30, 360, grin ? 96 : 78);
    if (grin) { c.strokeStyle = "#d8d0c4"; c.lineWidth = 5; for (let i = -4; i < 5; i++) { c.beginPath(); c.moveTo(W / 2 + i * 38 + 19, top - 30); c.lineTo(W / 2 + i * 38 + 19, top + 66); c.stroke(); } }
    c.restore(); c.strokeStyle = "#3a1410"; c.lineWidth = 11; c.stroke();
  }
}

// Plotting something, with his fingertips together
function edIdle(time) {
  const breath = Math.sin(time * 1.9), tap = Math.max(0, Math.sin(time * 5)) * 0.03;
  return makePose({ hips: [0, -0.02 + breath * 0.006, 0], hipsTurn: [0, -0.12, 0], chestTurn: [0.06 + breath * 0.015, -0.08, 0], headTurn: [0.06, 0.12, Math.sin(time * 0.9) * 0.06],
    handL: [0.045 + tap, 0.98, 0.27], handR: [-0.045 - tap, 0.98, 0.27], wristL: [-0.9, 0, 0], wristR: [-0.9, 0, 0], footL: [0.14, 0.115, 0.06], footR: [-0.14, 0.115, -0.05] });
}

// ----- Soap and the blender -----
const SUDS = ["#ffffff", "#b3e5fc", "#f8bbd0"], SHAKE = ["#ffb3d1", "#ff7eb0", "#ffffff", "#ffe066", "#7df9ff"], SWIRL = ["#b35cff", "#7df9ff", "#e040fb", "#ffffff"];
let soapParts = null;
function makeSoap() {
  soapParts = soapParts || { bar: sculpt([box("x", [0, 0, 0], [0.23, 0.13, 0.15], 0.055), ball("x", [0, 0.155, 0], [0.13, 0.05, 0.07], { cut: true, melt: 0.02 })], { detail: 0.014 }), pink: toyMaterial("#ff9ecb", { roughness: 0.12, rim: 1, rimColor: "#ffffff" }), foam: toyMaterial("#ffffff", { roughness: 0.3, rim: 0.8 }) };
  const soap = new THREE.Group(); soap.add(new THREE.Mesh(soapParts.bar, soapParts.pink));
  for (const [x, y, z, r] of [[-0.12, 0.08, 0.05, 0.05], [-0.06, 0.10, 0.07, 0.035], [0.13, -0.05, 0.08, 0.04], [-0.17, 0.02, 0.06, 0.035]]) { const bubble = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), soapParts.foam); bubble.position.set(x, y, z); soap.add(bubble); }
  soap.scale.setScalar(0.85); soap.children[0].castShadow = true; return soap;
}
function makeBlender() {
  const blender = new THREE.Group(), turn = (points, material) => { const mesh = new THREE.Mesh(new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), 28), material); mesh.castShadow = !material.transparent; blender.add(mesh); return mesh; };
  const red = toyMaterial("#e23b3b", { roughness: 0.25, rim: 0.7 }), dark = toyMaterial("#2a2c36", { roughness: 0.4 });
  turn([[0, 0], [0.17, 0], [0.175, 0.04], [0.13, 0.19], [0, 0.19]], red); turn([[0.135, 0.17], [0.145, 0.19], [0.145, 0.22], [0.12, 0.23], [0, 0.23]], dark);
  blender.shake = turn([[0, 0.24], [0.115, 0.24], [0.158, 0.52], [0.10, 0.555], [0, 0.535]], toyMaterial("#ff9cc6", { roughness: 0.3, rim: 0.6 }));
  turn([[0.125, 0.23], [0.18, 0.62]], toyMaterial("#e8fbff", { transparent: true, opacity: 0.32, roughness: 0.05, rim: 1.2, rimColor: "#ffffff", side: THREE.DoubleSide, depthWrite: false }));
  turn([[0.19, 0.61], [0.19, 0.66], [0.07, 0.67], [0.07, 0.72], [0, 0.72]], dark);
  for (let i = 0; i < 8; i++) { const a = i * 0.8, sprinkle = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.03, 3, 6), toyMaterial(RAINBOW[i % 6])); sprinkle.position.set(Math.cos(a) * 0.145, 0.32 + i * 0.024, Math.sin(a) * 0.145); sprinkle.rotation.z = i; blender.shake.add(sprinkle); }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), toyMaterial("#ffe066")); knob.position.set(0, 0.09, 0.165); blender.add(knob);
  return blender;
}

function buildUncleEd() {
  const puppet = new Puppet(ED_JOINTS); puppet.adapt = fitEd;
  const skinColor = new THREE.Color("#cf9f78"), beardColor = new THREE.Color("#5d4535"), mix = new THREE.Color();
  const skin = toyMaterial("#cf9f78", { roughness: 0.6, rim: 0.5, rimColor: "#ffd9b8" }), painted = toyMaterial("#ffffff", { vertexColors: true, roughness: 0.65, rim: 0.45, rimColor: "#ffd9b8" });
  const jacket = toyMaterial("#2f3443", { roughness: 0.55, rim: 0.9, rimColor: "#9fb0e0" }), lapel = toyMaterial("#4a5166", { roughness: 0.5, rim: 0.7, rimColor: "#b4c2ea" });
  const shirt = toyMaterial("#ece6da", { roughness: 0.7, rim: 0.4 }), pants = toyMaterial("#232740", { roughness: 0.75, rim: 0.7, rimColor: "#93a0d6" }), hair = toyMaterial("#241a15", { roughness: 0.32, rim: 1, rimColor: "#b98d6c" });

  // The beard is painted on: along his jaw, up to his ears, and under his nose
  const soft = (v, from, to) => { const t = limit((v - from) / (to - from), 0, 1); return t * t * (3 - 2 * t); };
  const headShape = ED_HEAD.concat([ball("head", [0, 1.685, 0.262], [0.036, 0.034, 0.04], { melt: 0.03 }), limb("head", [0, 1.76, 0.245], [0, 1.69, 0.262], 0.016, 0.028, { melt: 0.03 }),
    ...SIDES.flatMap(([, s]) => [ball("head", [s * 0.262, 1.70, -0.015], [0.04, 0.07, 0.048], { melt: 0.025, tilt: [0, s * 0.35, s * -0.12] }), ball("head", [s * 0.288, 1.705, 0.014], [0.02, 0.04, 0.027], { melt: 0.015, cut: true })])]);
  puppet.addStiff(sculpt(headShape, { detail: 0.0165, color: (x, y, z) => {
    const side = Math.abs(x), edge = 1.60 + soft(side, 0.10, 0.22) * 0.13, jaw = (1 - soft(y, edge - 0.02, edge + 0.025)) * soft(z, -0.06, 0.0), ear = soft(side, 0.245, 0.255) * soft(y, 1.62, 1.66);
    const lip = soft(z, 0.2, 0.22) * (1 - soft(Math.abs(y - 1.635 + side * 0.25), 0.010, 0.026)) * (1 - soft(side, 0.10, 0.14));
    return mix.copy(skinColor).lerp(beardColor, Math.max(jaw * (1 - ear), lip) * 0.88);
  } }), painted, "head");
  puppet.addSkin(armsAndHands(1.15, ED_JOINTS, [1.30, 1.55]), skin, { detail: 0.0145 });

  puppet.addSkin([tube("hips", [0, 0.90, 0], [0, 1.08, 0], 0.150, 0.150, { squash: 0.8 }), tube("chest", [0, 1.06, 0], [0, 1.30, 0], 0.152, 0.150, { squash: 0.84, melt: 0.04 }), limb("chest", [-0.05, 1.36, 0], [0.05, 1.36, 0], 0.095, 0.095, { melt: 0.05 })], shirt);
  const J = ED_JOINTS;
  puppet.addSkin([
    tube("hips", [0, 0.83, 0], [0, 1.05, 0], 0.188, 0.172, { squash: 0.82, round: 0.02 }), tube("chest", [0, 1.04, 0], [0, 1.22, 0], 0.172, 0.182, { squash: 0.84, melt: 0.05 }),
    ball("chest", [0, 1.235, 0], [0.205, 0.145, 0.158], { melt: 0.07 }), limb("chest", [-0.13, 1.335, -0.005], [0.13, 1.335, -0.005], 0.090, 0.090, { melt: 0.06 }),
    ...SIDES.flatMap(([side, s]) => { const arm = J["arm" + side].at, fore = J["fore" + side].at, hand = J["hand" + side].at, cuff = fore.map((v, i) => v + (hand[i] - v) * 0.86); return [tube("arm" + side, [s * 0.185, 1.35, 0], fore, 0.088, 0.072, { melt: 0.04 }), tube("fore" + side, fore, cuff, 0.072, 0.066, { melt: 0.03 })]; }),
    ball("chest", [0, 1.475, 0.03], [0.125, 0.10, 0.125], { cut: true, melt: 0.01 }),
    limb("chest", [0, 1.09, 0.19], [0, 1.24, 0.19], 0.012, 0.048, { cut: true, melt: 0.01 }), limb("chest", [0, 1.24, 0.19], [0, 1.42, 0.16], 0.048, 0.085, { cut: true, melt: 0.01 }),
    limb("hips", [0, 0.80, 0.18], [0, 0.93, 0.18], 0.05, 0.010, { cut: true, melt: 0.01 })
  ], jacket, { detail: 0.0165 });
  puppet.addSkin(SIDES.flatMap(([, s]) => [limb("chest", [s * 0.095, 1.40, 0.055], [s * 0.088, 1.29, 0.150], 0.026, 0.032), limb("chest", [s * 0.088, 1.29, 0.150], [s * 0.022, 1.09, 0.158], 0.032, 0.012, { melt: 0.02 })]), lapel, { detail: 0.0125 });
  puppet.addSkin([ball("hips", [0, 0.875, 0], [0.158, 0.11, 0.128]), ...SIDES.flatMap(([side, s]) => [tube("leg" + side, [s * 0.088, 0.87, 0], J["shin" + side].at, 0.092, 0.074, { melt: 0.02 }), tube("shin" + side, J["shin" + side].at, [s * 0.130, 0.145, 0], 0.074, 0.074, { melt: 0.02 })])], pants);

  // Wavy hair, swept back in ropes from his forehead
  const locks = [ball("head", [0, 1.785, -0.035], [0.282, 0.272, 0.268]), ball("head", [0, 1.60, -0.13], [0.21, 0.12, 0.155], { melt: 0.08 }),
    ball("head", [0, 1.63, 0.26], [0.238, 0.268, 0.262], { cut: true, melt: 0.02 }), ball("head", [0, 1.48, 0.12], [0.34, 0.13, 0.27], { cut: true, melt: 0.02 }), ...SIDES.map(([, s]) => ball("head", [s * 0.29, 1.69, 0.0], [0.07, 0.085, 0.07], { cut: true, melt: 0.02 })),
    ...SIDES.map(([, s]) => limb("head", [s * 0.245, 1.84, 0.07], [s * 0.252, 1.70, 0.075], 0.03, 0.016, { melt: 0.02 }))];
  for (let i = -4; i <= 4; i++) {
    const across = i * 0.052, dots = [];
    for (let k = 0; k <= 14; k++) { const down = -0.98 + k * 0.255, wave = Math.sin(k * 1.35 + i * 0.7), lift = 1.03 + wave * 0.035 - Math.max(0, k - 9) * 0.012, round = Math.sqrt(1 - (across / 0.30) ** 2); dots.push([across * (1 + k * 0.03) + wave * 0.013, 1.785 + Math.cos(down) * 0.278 * lift * round, -0.03 - Math.sin(down) * 0.272 * lift * round]); }
    for (let k = 0; k < 14; k++) locks.push(limb("head", dots[k], dots[k + 1], 0.040 - (k ? Math.max(0, k - 9) * 0.004 : 0.012), 0.040 - Math.max(0, k - 8) * 0.004, { melt: k ? 0.02 : 0.008 }));
  }
  puppet.addStiff(sculpt(locks, { detail: 0.0165, wobble: (x, y, z) => Math.sin(z * 62 + Math.sin(y * 26) * 1.3) * 0.004 * soft(Math.abs(x), 0.17, 0.23) }), hair, "head");
  addShoes(puppet, "#2a2024", "#4a3a3a", "#17120f");

  const face = new EdFace(puppet, { blush: "rgba(0,0,0,0)" }, ED_HEAD, { x: [-0.225, 0.225], y: [1.498, 1.853] });
  const glows = [-1, 1].map(s => { const glow = effects.makeGlow("#ff1744", 0.34); glow.position.set(s * 0.084, 1.706 - 1.46, 0.27); glow.material.opacity = 0; puppet.bones.head.add(glow); return glow; });
  const soap = makeSoap(), blender = makeBlender(); soap.position.set(-0.05, -0.08, 0.03); puppet.bones.handR.add(soap); puppet.root.add(blender); soap.visible = blender.visible = false;
  let red = 0, spin = 0;
  return { puppet, face, idle: edIdle, run: step => runPose(step, "ed"), stride: RUN_STRIDE * 1.25, poses: ED_POSES, top: 2.14, middle: 1.05, portrait: [1.66, 1.60, 2.9],
    update(dt, power, rule) {
      if (!rule) return;
      const move = rule.state === "attack" ? rule.move : null;
      const evil = rule.charge > 3 && move || move === "sneakySwap" || move === "blenderDash" && rule.moveTime < 40 || move === "swirlPortal"; face.evil = !!evil;
      red += ((evil ? 1 : 0) - red) * Math.min(1, dt * 14); for (const glow of glows) glow.material.opacity = red * (0.75 + Math.sin(spin) * 0.15);
      soap.visible = move === "soapThrow" && rule.moveTime < 14; blender.visible = move === "blenderDash" && rule.moveTime < 48; spin += dt * 24;
      if (blender.visible) { const l = puppet.root.worldToLocal(puppet.worldSpot("handL")), r = puppet.root.worldToLocal(puppet.worldSpot("handR")); blender.position.copy(l.add(r).multiplyScalar(0.5)); blender.position.y -= 0.16; blender.position.z += 0.13; blender.rotation.z = Math.sin(spin * 2) * 0.05; blender.shake.rotation.y = spin; }
    } };
}
