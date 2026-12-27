// =====================================================================
// poops.js: WHAT THE POOP BROTHERS LOOK LIKE
// A soft-serve swirl with noodle arms and stubby feet. Uncle Poop, Poopiest
// and Pooperton share this body, with their own sizes, colors, faces and hats.
// Colors come from the pixel art in the original game's graphics.js.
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
  constructor(puppet, clay, look, area = POOP_FACE_AREA) {
    this.look = look; this.picture = document.createElement("canvas"); this.picture.width = 832; this.picture.height = 768;
    this.texture = new THREE.CanvasTexture(this.picture); this.texture.colorSpace = THREE.SRGBColorSpace; this.texture.anisotropy = 8;
    puppet.addBending(sticker(clay, area, { boneIndex: puppet.boneIndex, across: 56, up: 52 }), new THREE.MeshStandardMaterial({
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
      if (look.sleepy && !ouch && !shut) {     // heavy eyelids: too cool to open them all the way
        c.save(); c.beginPath(); c.ellipse(ex, ey, 98, 108, 0, 0, 7); c.clip();
        c.fillStyle = look.color; c.fillRect(ex - 110, ey - 120, 220, shout ? 70 : 100); c.strokeStyle = look.dark; c.lineWidth = 12;
        c.beginPath(); c.moveTo(ex - 110, ey - (shout ? 50 : 20)); c.lineTo(ex + 110, ey - (shout ? 50 : 20)); c.stroke(); c.restore();
      }
      if (look.monocle && s === 1) {
        c.strokeStyle = "#ffcf3f"; c.lineWidth = 17; c.beginPath(); c.ellipse(ex, ey, 112, 120, 0, 0, 7); c.stroke();
        c.lineWidth = 7; c.beginPath(); c.moveTo(ex + 104, ey + 50); c.quadraticCurveTo(ex + 170, ey + 190, ex + 124, ey + 330); c.stroke();
        c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 11; c.beginPath(); c.arc(ex, ey, 88, -2.7, -1.9); c.stroke();
      }
      // Bushy eyebrows that mean business (thin and raised, if you're fancy)
      c.strokeStyle = look.dark; c.lineWidth = look.monocle ? 17 : look.sleepy ? 52 : 40;
      if (look.monocle) { const lift = s === 1 ? 104 : 122; c.beginPath(); c.moveTo(ex - s * 66, lift + 14); c.quadraticCurveTo(ex, lift - 40, ex + s * 78, lift + 12); c.stroke(); continue; }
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
    if (look.goldTooth) { c.fillStyle = "#ffcf3f"; c.fillRect(478, top - 10, 63, 64); c.fillStyle = "#fff3b8"; c.fillRect(490, top + 6, 12, 26); }
    c.restore(); c.strokeStyle = look.dark; c.lineWidth = 12; c.stroke();
    if (look.monocle) {                        // a thin mustache with curly ends
      c.strokeStyle = look.dark; c.lineWidth = 24;
      for (const s of [1, -1]) { c.beginPath(); c.moveTo(416, 478); c.bezierCurveTo(416 + s * 70, 440, 416 + s * 130, 520, 416 + s * 200, 494); c.bezierCurveTo(416 + s * 262, 470, 416 + s * 240, 410, 416 + s * 204, 436); c.stroke(); }
    }
    if (look.mustache) {
      c.fillStyle = look.dark; c.beginPath(); c.moveTo(416, 440);
      for (const s of [1, -1]) { c.bezierCurveTo(416 + s * 60, 410, 416 + s * 170, 440, 416 + s * 236, 520); c.bezierCurveTo(416 + s * 160, 520, 416 + s * 70, 540, 416, 500); if (s === 1) c.lineTo(416, 440); }
      c.closePath(); c.fill();
    }
  }
}

// Clay is slow to sculpt, so the brothers share one set. (Just the shapes. Colors are added after.)
const poopShapes = {};
// look: { color, shine, shade, dark, blush } and maybe { mustache, sleepy, goldTooth, monocle }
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
  poopShapes.swirl = poopShapes.swirl || sculpt(clay, { boneIndex: puppet.boneIndex, detail: 0.03, wobble: (x, y, z) => Math.sin(Math.atan2(x, z) * 3 + y * 9) * 0.008 });
  puppet.addBending(poopShapes.swirl, brown);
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
    poopShapes[side] = poopShapes[side] || sculpt([ball("x", [foot[0], 0.095, 0.07], [0.145, 0.095, 0.20]), ball("x", [foot[0], 0.11, -0.03], [0.115, 0.10, 0.12], { melt: 0.05 }),
      box("x", [foot[0], -0.05, 0.05], [0.3, 0.055, 0.4], 0.01, { cut: true, melt: 0.01 })], { detail: 0.02 });
    puppet.addStiff(poopShapes[side], shoe, "foot" + side);
  }
  poopShapes.limbs = poopShapes.limbs || sculpt(limbs, { boneIndex: puppet.boneIndex, detail: 0.022 });
  puppet.addBending(poopShapes.limbs, brown);
  return { puppet, face: new PoopFace(puppet, clay, look) };
}

// What all three brothers can do: hold things, swell a fist, and wobble like jelly
//   size      [width, height, depth]
//   holding   { move: [thing, until this frame] }     bigFist   { move: how big }
function poopBody({ puppet, face }, { size = [1, 1, 1], top, poses, idle = poopIdle, props = {}, holding = {}, bigFist = {}, extra }) {
  for (const thing of Object.values(props)) { thing.visible = false; thing.castShadow = true; if (!thing.parent) puppet.bones.handR.add(thing); }
  let fist = 1, squash = 1;
  return { puppet, face, idle, run: waddlePose, stride: RUN_STRIDE * 0.62 * size[1], faceYou: 0.62, poses, top, size,
    update(dt, power, rule) {
      const move = rule && rule.state === "attack" ? rule.move : null, [thing, until] = holding[move] || [];
      for (const name in props) props[name].visible = name === thing && rule.moveTime < until;
      fist += ((bigFist[move] || 1) - fist) * Math.min(1, dt * 14); puppet.bones.handR.scale.setScalar(fist);
      if (!rule) return;
      if (extra) extra(dt, move, rule);
      const want = rule.state === "land" || rule.state === "squat" ? 0.82 : rule.grounded ? 1 : 1 + limit(Math.abs(rule.vy) * 0.009, 0, 0.13);
      squash += (want - squash) * Math.min(1, dt * 18);
      const wide = 1 / Math.sqrt(squash);
      puppet.root.scale.set(size[0] * wide, size[1] * squash, size[2] * wide);
    } };
}

function buildUnclePoop() {
  const body = buildPoop({ color: "#8f5527", shine: "#ffcf96", shade: "#4c2a11", dark: "#2b1606", blush: "rgba(255, 120, 105, 0.55)", mustache: true });
  // Things he holds during his specials
  const props = { egg: new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 16).scale(1, 1.3, 1), toyMaterial("#fff6e3", { roughness: 0.35 })), burrito: new THREE.Mesh(burritoShape(), burritoMaterial()) };
  const bread = toyMaterial("#e0a458", { roughness: 0.6, rim: 0.4 }), lettuce = toyMaterial("#6cc24a", { roughness: 0.5 });
  props.sandwich = new THREE.Group();
  for (const side of [-1, 1]) { const slice = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 12).scale(1, 0.32, 1), bread); slice.position.y = side * 0.19; props.sandwich.add(slice); }
  const leaf = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.045, 8, 24).rotateX(Math.PI / 2), lettuce); leaf.position.y = -0.12; props.sandwich.add(leaf);
  props.sandwich.position.set(-0.1, -0.12, 0.02);
  props.egg.position.set(-0.16, -0.18, 0.06); props.burrito.position.set(-0.16, -0.16, 0.05);
  const holding = { eggCrack: ["egg", 15], burrito: ["burrito", 18], knuckleSandwich: ["sandwich", 40] };
  return poopBody(body, { top: 2.1, poses: POOP_POSES, props, holding, bigFist: { knuckleSandwich: 1.75, side: 1.4 } });
}

// The oldest brother: biggest, darkest, and he crowned himself
function buildPoopiest() {
  const body = buildPoop({ color: "#6b3a17", shine: "#e8a45e", shade: "#331a08", dark: "#1c0c03", blush: "rgba(230, 95, 70, 0.4)", sleepy: true, goldTooth: true });
  const gold = toyMaterial("#ffc62e", { roughness: 0.18, metalness: 0.35, rim: 0.9, rimColor: "#fff2b0" }), crown = new THREE.Group(), points = 5;
  // A ring whose top edge zigzags, then a jewel on every point
  const ring = new THREE.CylinderGeometry(0.33, 0.28, 0.24, 60, 6, true), spots = ring.attributes.position;
  for (let i = 0; i < spots.count; i++) {
    const a = Math.atan2(spots.getX(i), spots.getZ(i)), up = spots.getY(i) / 0.24 + 0.5;
    spots.setY(i, spots.getY(i) + up * 0.17 * Math.abs(((a / (Math.PI * 2) * points + 10) % 1) * 2 - 1));
  }
  ring.computeVertexNormals(); gold.side = THREE.DoubleSide; crown.add(new THREE.Mesh(ring, gold));
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.035, 10, 40).rotateX(Math.PI / 2), gold); band.position.y = -0.11; crown.add(band);
  const gems = ["#ff3d6e", "#37b6ff", "#4ee07a"].map(color => toyMaterial(color, { roughness: 0.08, rim: 1, rimColor: "#ffffff" }));
  for (let i = 0; i < points; i++) {
    const a = i / points * Math.PI * 2, ball = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), gold), gem = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10).scale(1, 1.2, 0.6), gems[i % 3]);
    ball.position.set(Math.sin(a) * 0.335, 0.31, Math.cos(a) * 0.335); gem.position.set(Math.sin(a) * 0.31, 0.0, Math.cos(a) * 0.31); gem.rotation.y = a; crown.add(ball, gem);
  }
  crown.traverse(thing => { thing.castShadow = true; });
  crown.position.set(0.02, 0.44, 0); crown.rotation.set(0.05, 0, -0.10); body.puppet.bones.head.add(crown);
  const props = { corn: makeCorn() }; props.corn.position.set(-0.14, -0.15, 0.05);
  return poopBody(body, { size: [1.13, 1.07, 1.1], top: 2.3, poses: Object.assign({}, POOP_POSES, POOPIEST_POSES), props, holding: { cornThrow: ["corn", 17] }, bigFist: { side: 1.5 } });
}

// The youngest: lighter, bouncier, and much too fancy to be in a fight
function buildPooperton() {
  const body = buildPoop({ color: "#b47d42", shine: "#ffe2ad", shade: "#6b431b", dark: "#3b210a", blush: "rgba(255, 120, 120, 0.6)", monocle: true });
  const silk = toyMaterial("#24222c", { roughness: 0.22, rim: 0.9, rimColor: "#a9a6d6" }), red = toyMaterial("#d92b3a", { roughness: 0.3, rim: 0.6 });
  const hat = new THREE.Group(), turn = (points, material) => { const mesh = new THREE.Mesh(new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), 40), material); mesh.castShadow = true; hat.add(mesh); return mesh; };
  turn([[0.27, 0], [0.50, 0.03], [0.53, 0.07], [0.50, 0.075], [0.31, 0.045], [0.295, 0.10], [0.30, 0.40], [0.335, 0.52], [0.32, 0.55], [0, 0.56]], silk);
  turn([[0.302, 0.055], [0.312, 0.07], [0.312, 0.17], [0.302, 0.185]], red);
  // The Top Hat Copter's blades, only out while he's flying
  const blades = new THREE.Group(); blades.position.y = 0.63;
  blades.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 10), silk));
  for (const s of [-1, 1]) { const blade = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 10).scale(1, 0.05, 0.26), red); blade.position.set(s * 0.36, 0.05, 0); blade.rotation.x = s * 0.25; blades.add(blade); }
  hat.add(blades); hat.position.set(0.01, 0.36, 0); hat.rotation.set(-0.04, 0, -0.09); body.puppet.bones.head.add(hat);
  // His cane always points straight ahead, so it lives on his body and just follows his hand
  const cane = new THREE.Group(), white = toyMaterial("#fff8ea", { roughness: 0.3 });
  const stick = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 1.75, 4, 12).rotateX(Math.PI / 2), silk), tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.14, 4, 12).rotateX(Math.PI / 2), white), hook = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.042, 10, 20, Math.PI).rotateY(Math.PI / 2), white);
  stick.position.z = 0.75; tip.position.z = 1.62; hook.position.set(0, 0.12, -0.14); hook.rotation.x = -Math.PI / 2; cane.add(stick, tip, hook); body.puppet.root.add(cane);
  const props = { corn: makeCorn(), cane }; props.corn.position.set(-0.14, -0.15, 0.05);
  let spin = 0, flying = 0;
  return poopBody(body, { size: [0.88, 0.97, 0.9], top: 2.3, poses: Object.assign({}, POOP_POSES, POOPERTON_POSES), props, holding: { cornLob: ["corn", 15], canePoke: ["cane", 28] },
    extra(dt, move, rule) {
      const now = move === "hatCopter" && rule.moveTime > 5 && rule.moveTime < 54;
      flying += ((now ? 1 : 0) - flying) * Math.min(1, dt * 16); spin = now ? spin + dt * 32 : 0;
      blades.visible = flying > 0.05; blades.scale.setScalar(Math.max(0.01, flying)); blades.rotation.y = spin; hat.position.y = 0.36 + flying * 0.10;
      if (cane.visible) cane.position.copy(body.puppet.root.worldToLocal(body.puppet.worldSpot("handR", -0.08, -0.1, 0.02)));
    } });
}

// ----- Corn on the cob -----
let cornParts = null;
function makeCorn() {
  if (!cornParts) {
    const rows = drawnTexture(256, 256, c => {
      c.fillStyle = "#e0a018"; c.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        const cx = x * 32 + 16, cy = y * 32 + 16 , g = c.createRadialGradient(cx - 4, cy - 5, 1, cx, cy, 17);
        g.addColorStop(0, "#fff3a0"); g.addColorStop(0.5, "#ffd42e"); g.addColorStop(1, "#eeb01c"); c.fillStyle = g; c.beginPath(); c.ellipse(cx, cy, 15, 14, 0, 0, 7); c.fill();
      }
    });
    rows.wrapS = rows.wrapT = THREE.RepeatWrapping; rows.repeat.set(1.5, 1.5);
    cornParts = { cob: new THREE.CapsuleGeometry(0.115, 0.3, 8, 22), yellow: new THREE.MeshStandardMaterial({ map: rows, roughness: 0.3 }), leaf: new THREE.SphereGeometry(0.1, 12, 10).scale(1, 2.1, 0.35), green: toyMaterial("#6fbf3a", { roughness: 0.5, rim: 0.4 }) };
  }
  const corn = new THREE.Group(), cob = new THREE.Mesh(cornParts.cob, cornParts.yellow); cob.castShadow = true; corn.add(cob);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, leaf = new THREE.Mesh(cornParts.leaf, cornParts.green); leaf.position.set(Math.sin(a) * 0.1, -0.15, Math.cos(a) * 0.1); leaf.rotation.set(Math.cos(a) * 0.3, a, -Math.sin(a) * 0.3, "YXZ"); corn.add(leaf); }
  corn.rotation.z = Math.PI / 2;
  const holder = new THREE.Group(); holder.add(corn); return holder;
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
