// =====================================================================
// poops.js: WHAT UNCLE POOP LOOKS LIKE
// A soft-serve swirl with noodle arms and stubby feet. His brothers will
// share this body, with their own colors, faces and hats.
// Colors come from the pixel art in ../graphics.js.
// =====================================================================

// Same bone names as the kids, so the same puppet code works. Different places!
const POOP_JOINTS = {
  hips:   { at: [0, 0.58, 0] },
  chest:  { at: [0, 0.92, 0], parent: "hips" },
  head:   { at: [0, 1.36, 0], parent: "chest" },
  armL:   { at: [0.54, 1.02, 0], parent: "chest" },
  foreL:  { at: [0.76, 0.80, 0], parent: "armL" },
  handL:  { at: [0.98, 0.58, 0], parent: "foreL" },
  armR:   { at: [-0.54, 1.02, 0], parent: "chest" },
  foreR:  { at: [-0.76, 0.80, 0], parent: "armR" },
  handR:  { at: [-0.98, 0.58, 0], parent: "foreR" },
  legL:   { at: [0.27, 0.42, 0], parent: "hips" },
  shinL:  { at: [0.28, 0.265, 0.015], parent: "legL" },
  footL:  { at: [0.28, 0.115, 0], parent: "shinL" },
  legR:   { at: [-0.27, 0.42, 0], parent: "hips" },
  shinR:  { at: [-0.28, 0.265, 0.015], parent: "legR" },
  footR:  { at: [-0.28, 0.115, 0], parent: "shinR" }
};

// Poses are made for a kid's body. Move the hands and feet to fit this one.
function fitPoop(pose) {
  const fit = Object.assign({}, pose, { hips: [pose.hips[0], pose.hips[1] * 0.7, pose.hips[2]] });
  for (const [side, s] of SIDES) {
    const [hx, hy, hz] = pose["hand" + side], [fx, fy, fz] = pose["foot" + side];
    fit["hand" + side] = [s * 0.54 + (hx - s * 0.175) * 1.35, 1.02 + (hy - 1.05) * 1.35, hz * 1.5 + 0.06];
    fit["foot" + side] = [s * 0.28 + (fx - s * 0.105) * 0.9, 0.115 + (fy - 0.115) * 0.45, fz * 0.65];
  }
  return fit;
}

const POOP_FACE_AREA = { x: [-0.52, 0.52], y: [0.48, 1.44] };

class PoopFace {
  constructor(puppet, clay, look) {
    this.look = look; this.picture = document.createElement("canvas"); this.picture.width = 832; this.picture.height = 768;
    this.texture = new THREE.CanvasTexture(this.picture); this.texture.colorSpace = THREE.SRGBColorSpace; this.texture.anisotropy = 8;
    puppet.addBending(sticker(clay, POOP_FACE_AREA, { boneIndex: puppet.boneIndex, across: 56, up: 52 }), new THREE.MeshStandardMaterial({
      map: this.texture, transparent: true, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })).castShadow = false;
    this.untilBlink = 2; this.painted = "";
  }
  update(dt, mood) {
    this.untilBlink -= dt; if (this.untilBlink < -0.16) this.untilBlink = 1.6 + Math.random() * 3;
    const shut = this.untilBlink < 0 && mood === "smile", now = mood + shut;
    if (now === this.painted) return;
    this.painted = now; this.paint(mood, shut); this.texture.needsUpdate = true;
  }
  paint(mood, shut) {
    const c = this.picture.getContext("2d"), { look } = this, shout = mood === "shout", ouch = mood === "ouch";
    c.clearRect(0, 0, 832, 768); c.lineCap = c.lineJoin = "round";
    for (const s of [-1, 1]) {
      const x = 416 + s * 292, y = 560, glow = c.createRadialGradient(x, y, 0, x, y, 78);
      glow.addColorStop(0, look.blush); glow.addColorStop(1, look.blush.replace(/[\d.]+\)$/, "0)"));
      c.fillStyle = glow; c.fillRect(x - 90, y - 90, 180, 180);
      // Big round eyes
      const ex = 416 + s * 116, ey = 268;
      c.strokeStyle = look.dark;
      if (ouch) { c.lineWidth = 26; c.beginPath(); c.moveTo(ex + s * 62, ey - 58); c.lineTo(ex - s * 52, ey); c.lineTo(ex + s * 62, ey + 58); c.stroke(); }
      else if (shut) { c.lineWidth = 20; c.beginPath(); c.moveTo(ex - 80, ey + 8); c.quadraticCurveTo(ex, ey + 50, ex + 80, ey + 8); c.stroke(); }
      else {
        c.fillStyle = "#fffdf6"; c.beginPath(); c.ellipse(ex, ey, 94, 104, 0, 0, 7); c.fill(); c.lineWidth = 9; c.stroke();
        c.fillStyle = "#1a0d04"; c.beginPath(); c.ellipse(ex - s * 20, ey + 14, shout ? 32 : 42, shout ? 36 : 50, 0, 0, 7); c.fill();
        c.fillStyle = "#fff"; c.beginPath(); c.ellipse(ex - s * 20 - 13, ey - 6, 13, 16, 0, 0, 7); c.fill();
      }
      // Bushy eyebrows that mean business
      c.strokeStyle = look.dark; c.lineWidth = 40;
      const inner = shout ? 172 : 158, outer = shout ? 98 : 122;
      c.beginPath(); c.moveTo(ex - s * 78, inner); c.quadraticCurveTo(ex + s * 10, outer + 6, ex + s * 96, outer + 14); c.stroke();
    }
    // Mouth first, then the mustache on top
    const open = shout || ouch ? 1 : 0.55, top = 520, deep = 70 + open * 130;
    c.fillStyle = "#4a1208"; c.strokeStyle = look.dark; c.lineWidth = 12;
    c.beginPath(); c.moveTo(226, top); c.quadraticCurveTo(416, top + 34, 606, top); c.quadraticCurveTo(590, top + deep, 416, top + deep + 14); c.quadraticCurveTo(242, top + deep, 226, top); c.closePath(); c.fill();
    c.save(); c.clip();
    c.fillStyle = "#ff7a7a"; c.beginPath(); c.ellipse(416, top + deep + 14, 110, 52, 0, 0, 7); c.fill();
    c.fillStyle = "#fffdf6"; c.fillRect(226, top - 10, 380, 64);
    c.strokeStyle = "#d9d2c0"; c.lineWidth = 5; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(226 + i * 63, top); c.lineTo(226 + i * 63, top + 54); c.stroke(); }
    c.restore(); c.strokeStyle = look.dark; c.lineWidth = 12; c.stroke();
    if (look.mustache) {
      c.fillStyle = look.dark; c.beginPath(); c.moveTo(416, 440);
      for (const s of [1, -1]) { c.bezierCurveTo(416 + s * 60, 410, 416 + s * 170, 440, 416 + s * 236, 520); c.bezierCurveTo(416 + s * 160, 520, 416 + s * 70, 540, 416, 500); if (s === 1) c.lineTo(416, 440); }
      c.closePath(); c.fill();
    }
  }
}

// look: { color, shine, shade, dark, blush, mustache }
function buildPoop(look) {
  const puppet = new Puppet(POOP_JOINTS); puppet.adapt = fitPoop;
  const brown = toyMaterial(look.color, { roughness: 0.32, rim: 0.7, rimColor: look.shine });
  const shoe = toyMaterial(look.shade, { roughness: 0.3, rim: 0.5, rimColor: look.shine });
  // Three fat rolls, each a bit tipped so it reads as one long swirl, then the curl on top
  const clay = [
    ball("hips", [0, 0.56, 0], [0.80, 0.335, 0.66], { tilt: [0, 0, 0.05] }),
    ball("hips", [0, 0.42, 0], [0.62, 0.24, 0.52], { melt: 0.08 }),
    ball("chest", [0, 1.02, 0], [0.63, 0.325, 0.535], { melt: 0.045, tilt: [0, 0, -0.06] }),
    ball("head", [0, 1.44, 0], [0.45, 0.285, 0.395], { melt: 0.045, tilt: [0, 0, 0.07] }),
    ball("head", [0.01, 1.68, 0], [0.27, 0.17, 0.25], { melt: 0.05 }),
    limb("head", [0.01, 1.74, 0], [0.05, 1.93, -0.01], 0.17, 0.105, { melt: 0.08 }),
    limb("head", [0.05, 1.93, -0.01], [0.17, 2.06, -0.01], 0.105, 0.055, { melt: 0.05 }),
    limb("head", [0.17, 2.06, -0.01], [0.27, 2.07, -0.01], 0.055, 0.014, { melt: 0.03 })
  ];
  puppet.addSkin(clay, brown, { detail: 0.03, wobble: (x, y, z) => Math.sin(Math.atan2(x, z) * 3 + y * 9) * 0.008 });
  const limbs = [];
  for (const [side, s] of SIDES) {
    const J = POOP_JOINTS, arm = J["arm" + side].at, fore = J["fore" + side].at, hand = J["hand" + side].at, H = "hand" + side, d = 0.7071;
    const along = (a, up, front) => [hand[0] + s * (a * d + up * d), hand[1] - a * d + up * d, front];
    limbs.push(limb("arm" + side, arm, fore, 0.105, 0.085, { melt: 0.04 }), limb("fore" + side, fore, hand, 0.085, 0.08, { melt: 0.04 }),
      ball(H, along(0.09, 0, 0.0), [0.135, 0.145, 0.13], { melt: 0.04, tilt: [0, 0, s * 0.785] }),
      limb(H, along(0.03, 0.03, 0.09), along(0.12, 0.02, 0.15), 0.05, 0.045, { melt: 0.03 }));       // thumb
    for (let f = 0; f < 3; f++) limbs.push(ball(H, along(0.19, -0.005, 0.07 - f * 0.07), [0.056, 0.056, 0.05], { melt: 0.02 }));  // knuckles
    const leg = J["leg" + side].at, shin = J["shin" + side].at, foot = J["foot" + side].at;
    limbs.push(limb("leg" + side, leg, shin, 0.115, 0.105, { melt: 0.03 }), limb("shin" + side, shin, foot, 0.105, 0.09, { melt: 0.03 }));
    puppet.addStiff(sculpt([ball("x", [foot[0], 0.095, 0.07], [0.145, 0.095, 0.20]), ball("x", [foot[0], 0.11, -0.03], [0.115, 0.10, 0.12], { melt: 0.05 }),
      box("x", [foot[0], -0.05, 0.05], [0.3, 0.055, 0.4], 0.01, { cut: true, melt: 0.01 })], { detail: 0.02 }), shoe, "foot" + side);
  }
  puppet.addSkin(limbs, brown, { detail: 0.022 });
  return { puppet, face: new PoopFace(puppet, clay, look) };
}

function buildUnclePoop() {
  const { puppet, face } = buildPoop({ color: "#8f5527", shine: "#ffcf96", shade: "#4c2a11", dark: "#2b1606", blush: "rgba(255, 120, 105, 0.55)", mustache: true });
  // Things he holds during his specials
  const props = { egg: new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 16).scale(1, 1.3, 1), toyMaterial("#fff6e3", { roughness: 0.35 })), burrito: new THREE.Mesh(burritoShape(), burritoMaterial()) };
  const bread = toyMaterial("#e0a458", { roughness: 0.6, rim: 0.4 }), lettuce = toyMaterial("#6cc24a", { roughness: 0.5 });
  props.sandwich = new THREE.Group();
  for (const side of [-1, 1]) { const slice = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 12).scale(1, 0.32, 1), bread); slice.position.y = side * 0.19; props.sandwich.add(slice); }
  const leaf = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.045, 8, 24).rotateX(Math.PI / 2), lettuce); leaf.position.y = -0.12; props.sandwich.add(leaf);
  for (const thing of Object.values(props)) { thing.visible = false; thing.castShadow = true; puppet.bones.handR.add(thing); thing.position.set(-0.1, -0.12, 0.02); }
  props.egg.position.set(-0.16, -0.18, 0.06); props.burrito.position.set(-0.16, -0.16, 0.05);
  const holding = { eggCrack: ["egg", 15], burrito: ["burrito", 18], knuckleSandwich: ["sandwich", 40] };
  let fist = 1, squash = 1;
  return { puppet, face, idle: poopIdle, run: waddlePose, stride: RUN_STRIDE * 0.62, faceYou: 0.62, poses: POOP_POSES, top: 2.1,
    update(dt, power, rule) {
      const [thing, until] = rule && rule.state === "attack" && holding[rule.move] || [];
      for (const name in props) props[name].visible = name === thing && rule.moveTime < until;
      // His fist swells up for the Knuckle Sandwich, and his belly jiggles when he jumps and lands
      const big = thing === "sandwich" ? 1.75 : rule && rule.state === "attack" && rule.move === "side" ? 1.4 : 1;
      fist += (big - fist) * Math.min(1, dt * 14); puppet.bones.handR.scale.setScalar(fist);
      if (!rule) return;
      const want = rule.state === "land" || rule.state === "squat" ? 0.82 : rule.grounded ? 1 : 1 + limit(Math.abs(rule.vy) * 0.009, 0, 0.13);
      squash += (want - squash) * Math.min(1, dt * 18);
      puppet.root.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
    } };
}

// ----- Burritos: thrown, or wrapped around you -----
function burritoMaterial() {
  return new THREE.MeshStandardMaterial({ roughness: 0.75, map: drawnTexture(256, 256, c => {
    c.fillStyle = "#efcf96"; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 60; i++) { c.fillStyle = "rgba(168, 98, 40, " + (0.12 + (i * 37 % 10) / 40) + ")"; c.beginPath(); c.ellipse(i * 83 % 256, i * 47 % 256, 5 + i * 13 % 15, 4 + i * 7 % 9, i, 0, 7); c.fill(); }
    c.strokeStyle = "rgba(140, 85, 35, 0.6)"; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 40); c.lineTo(256, 210); c.stroke();
  }) });
}
function burritoShape() { return new THREE.CapsuleGeometry(0.13, 0.26, 6, 18).rotateZ(Math.PI / 2); }
// A tortilla that covers you up to the neck, with lettuce and beans poking out
function makeWrap(wide) {
  const wrap = new THREE.Group(), r = wide * 0.98;
  const sheet = new THREE.Mesh(new THREE.LatheGeometry([[0.05, 0.14], [r * 0.72, 0.17], [r * 0.95, 0.35], [r, 0.7], [r * 1.02, 1.0], [r * 0.92, 1.18], [r * 0.84, 1.2], [r * 0.8, 1.1]].map(p => new THREE.Vector2(...p)), 32), burritoMaterial());
  sheet.castShadow = true; wrap.add(sheet);
  const green = toyMaterial("#6cc24a", { roughness: 0.5 }), red = toyMaterial("#e5533d", { roughness: 0.4 });
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, bit = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), i % 3 ? green : red);
    bit.position.set(Math.cos(a) * r * 0.82, 1.18, Math.sin(a) * r * 0.82); bit.scale.set(1, 0.65, 1); wrap.add(bit);
  }
  return wrap;
}
// Egg on your head
function makeYolk() {
  const egg = new THREE.Group(), white = new THREE.Mesh(new THREE.SphereGeometry(0.33, 24, 10).scale(1, 0.24, 1), toyMaterial("#fffdf5", { roughness: 0.2 }));
  const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 12).scale(1, 0.8, 1), toyMaterial("#ffc21a", { roughness: 0.15, rim: 0.6 })); yolk.position.y = 0.07;
  egg.add(white, yolk);
  for (const [x, z] of [[0.27, 0.12], [-0.25, 0.16], [0.05, 0.31]]) { const drip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8).scale(1, 1.9, 0.8), white.material); drip.position.set(x, -0.09, z); egg.add(drip); }
  return egg;
}
