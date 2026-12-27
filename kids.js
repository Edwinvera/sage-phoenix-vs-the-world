// =====================================================================
// kids.js: WHAT SAGE AND PHOENIX LOOK LIKE
// Their colors come from the pixel art in the original game's graphics.js (except Phoenix's
// skin, which matches Sage's here).
//   Part 1. The body they share: head, arms, hands, shoes
//   Part 2. Faces, drawn as pictures so they can blink and yell
//   Part 3. Sage
//   Part 4. Phoenix
// =====================================================================

const SIDES = [["L", 1], ["R", -1]];

// ----- Part 1. Shared body parts -----
// Sage and Phoenix have the same skin tone. Change it here for both.
const kidSkin = () => toyMaterial("#e0a671", { roughness: 0.6, rim: 0.5, rimColor: "#ffd9b8" });
const HEAD_CLAY = [
  ball("head", [0, 1.53, -0.01], [0.365, 0.355, 0.345]),
  ball("head", [0, 1.40, 0.045], [0.290, 0.235, 0.265], { melt: 0.16 }),
  ball("head", [0.17, 1.375, 0.14], [0.11, 0.10, 0.11], { melt: 0.12 }),    // cheeks
  ball("head", [-0.17, 1.375, 0.14], [0.11, 0.10, 0.11], { melt: 0.12 })
];
const HEAD_WITH_EARS = HEAD_CLAY.concat([
  ball("head", [0, 1.415, 0.318], [0.034, 0.028, 0.034], { melt: 0.035 }),  // nose
  ...SIDES.flatMap(([, s]) => [
    ball("head", [s * 0.362, 1.45, -0.015], [0.05, 0.085, 0.06], { melt: 0.03, tilt: [0, s * 0.35, s * -0.12] }),
    ball("head", [s * 0.395, 1.455, 0.022], [0.026, 0.05, 0.034], { melt: 0.02, cut: true })
  ])
]);

function armsAndHands(armSize = 1, joints = KID_JOINTS, neck = [1.04, 1.24]) {
  const parts = [limb("chest", [0, neck[0], -0.01], [0, neck[1], 0], 0.085, 0.085)];  // neck
  for (const [side, s] of SIDES) {
    const J = joints, arm = J["arm" + side].at, fore = J["fore" + side].at, hand = J["hand" + side].at;
    parts.push(limb("arm" + side, arm, fore, 0.064 * armSize, 0.053 * armSize, { melt: 0.03 }));
    parts.push(limb("fore" + side, fore, hand, 0.055 * armSize, 0.043, { melt: 0.03 }));
    // Hands point down and out, like the arm. d = one step along the arm.
    const d = 0.7071, H = "hand" + side;
    const along = (a, up, front) => [hand[0] + s * (a * d + up * d), hand[1] - a * d + up * d, front];
    parts.push(ball(H, along(0.045, 0, 0), [0.052, 0.062, 0.052], { melt: 0.03, tilt: [0, 0, s * 0.785] }));
    for (let f = 0; f < 4; f++) {             // four curled fingers
      const z = 0.036 - f * 0.024, long = [0.046, 0.052, 0.048, 0.038][f];
      parts.push(limb(H, along(0.07, 0.012, z), along(0.07 + long, -0.004, z), 0.0195, 0.0185, { melt: 0.008 }));
      parts.push(limb(H, along(0.07 + long, -0.004, z), along(0.082 + long * 0.6, -0.042, z), 0.0185, 0.0165, { melt: 0.006 }));
    }
    parts.push(limb(H, along(0.03, 0, 0.035), along(0.068, -0.022, 0.066), 0.022, 0.019, { melt: 0.015 })); // thumb
  }
  return parts;
}

function addShoes(puppet, color, accent, soles = "#fbfaf6") {
  const upper = toyMaterial(color, { roughness: 0.38, rim: 0.4 });
  const white = toyMaterial(soles, { roughness: 0.5 });
  const trim = toyMaterial(accent, { roughness: 0.45 });
  for (const [side] of SIDES) {
    const foot = "foot" + side, x = puppet.joints[foot].at[0];
    puppet.addStiff(sculpt([
      ball(foot, [x, 0.078, 0.105], [0.082, 0.064, 0.098]),
      ball(foot, [x, 0.095, -0.012], [0.074, 0.078, 0.082], { melt: 0.06 }),
      tube(foot, [x, 0.10, -0.012], [x, 0.165, -0.018], 0.058, 0.063, { melt: 0.03 }),
      tube(foot, [x, 0.150, -0.018], [x, 0.24, -0.022], 0.046, 0.05, { cut: true, melt: 0.01 }),
      box(foot, [x, -0.02, 0.04], [0.2, 0.055, 0.3], 0.01, { cut: true, melt: 0.004 })
    ], { detail: 0.013 }), upper, foot);
    puppet.addStiff(sculpt([
      slab(foot, [x, 0.026, -0.022], [x, 0.026, 0.115], 0.084, 0.095, 0.026)
    ], { detail: 0.013 }), white, foot);
    // White toe cap and laces
    puppet.addStiff(sculpt([
      ball(foot, [x, 0.070, 0.112], [0.083, 0.056, 0.099]),
      box(foot, [x, 0.07, 0.03], [0.2, 0.2, 0.115], 0.01, { cut: true, melt: 0.004 })
    ], { detail: 0.013 }), white, foot);
    puppet.addStiff(sculpt([0, 1, 2].map(i => {
      const z = 0.052 + i * 0.034, y = 0.152 - i * 0.0125;
      return limb(foot, [x - 0.034, y - 0.004, z], [x + 0.034, y - 0.004, z], 0.0085, 0.0085, { melt: 0.004 });
    }), { detail: 0.0065 }), white, foot);
    puppet.addStiff(sculpt([
      slab(foot, [x, 0.050, -0.022], [x, 0.050, 0.115], 0.0815, 0.0925, 0.006)
    ], { detail: 0.0065 }), trim, foot);
  }
}


// ----- Part 2. Faces -----
// Each face is a picture stuck to the front of the head. Changing the mood repaints it.
//   blink 0 = open, 1 = shut.  mood "smile", "shout", "ouch", "puppy" (big sad eyes) or "cry"
const FACE_AREA = { x: [-0.33, 0.33], y: [1.19, 1.71] };
const FACE_PIXELS = [1024, 807];

class Face {
  constructor(puppet, look, clay = HEAD_CLAY, area = FACE_AREA) {
    this.look = look;
    this.picture = document.createElement("canvas");
    [this.picture.width, this.picture.height] = FACE_PIXELS;
    this.texture = new THREE.CanvasTexture(this.picture);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    const material = new THREE.MeshStandardMaterial({
      map: this.texture, transparent: true, roughness: 0.32, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false
    });
    const mesh = puppet.addStiff(sticker(clay, area, { across: 56, up: 48 }), material, "head");
    mesh.castShadow = false;
    this.mood = "smile"; this.untilBlink = 1 + Math.random() * 2; this.painted = "";
  }
  update(dt, mood) {
    this.untilBlink -= dt;
    if (this.untilBlink < -0.16) this.untilBlink = 1.8 + Math.random() * 3;
    const blink = this.untilBlink < 0 && mood === "smile" ? Math.sin(-this.untilBlink / 0.16 * Math.PI) : 0;
    this.wobble = (this.wobble || 0) + dt;                    // teary eyes shimmer, a crying mouth trembles
    const step = mood === "puppy" || mood === "cry" ? Math.floor(this.wobble * 9) % 2 : Math.round(blink * 4) / 4;
    if (this.painted === mood + step) return;
    this.painted = mood + step;
    this.paint(mood, step);
    this.texture.needsUpdate = true;
  }
  paint(mood, blink) {
    const c = this.picture.getContext("2d"), { look } = this;
    const [W, H] = FACE_PIXELS, shout = mood === "shout", ouch = mood === "ouch";
    c.clearRect(0, 0, W, H);
    // Rosy cheeks
    for (const s of [-1, 1]) {
      const x = W / 2 + s * 310, y = 535, glow = c.createRadialGradient(x, y, 0, x, y, 100);
      glow.addColorStop(0, look.blush); glow.addColorStop(1, look.blush.replace(/[\d.]+\)$/, "0)"));
      c.fillStyle = glow; c.fillRect(x - 100, y - 100, 200, 200);
    }
    if (mood === "puppy" || mood === "cry") return this.paintSad(c, W / 2, mood === "cry", blink);
    for (const s of [-1, 1]) if (ouch) this.paintSquint(c, W / 2 + s * 184, 400, s); else this.paintEye(c, W / 2 + s * 184, 392, s, shout, blink);
    c.lineCap = c.lineJoin = "round";
    // Mouth
    c.strokeStyle = look.mouth; c.fillStyle = "#7c1f2b";
    if (shout || ouch) {
      c.lineWidth = 11; c.beginPath();
      c.moveTo(W / 2 - 88, 590); c.quadraticCurveTo(W / 2, 572, W / 2 + 88, 590);
      c.quadraticCurveTo(W / 2 + 70, 706, W / 2, 708); c.quadraticCurveTo(W / 2 - 70, 706, W / 2 - 88, 590);
      c.closePath(); c.fill();
      c.save(); c.clip();
      c.fillStyle = "#fff"; c.fillRect(W / 2 - 100, 560, 200, 44);
      c.fillStyle = "#f0788a"; c.beginPath(); c.ellipse(W / 2, 712, 58, 40, 0, 0, 7); c.fill();
      c.restore(); c.stroke();
    } else {
      c.lineWidth = 13; c.beginPath();
      c.moveTo(W / 2 - 86, 596); c.quadraticCurveTo(W / 2 + 6, 672, W / 2 + 96, 584); c.stroke();
      c.lineWidth = 9; c.beginPath(); c.moveTo(W / 2 + 84, 572); c.quadraticCurveTo(W / 2 + 106, 578, W / 2 + 108, 598); c.stroke();
    }
  }
  // The face that gets you a second dessert. wave = 0 or 1, flips back and forth
  paintSad(c, middle, crying, wave) {
    const { look } = this, w = look.eyeWidth * 1.2, h = look.eyeHeight * 1.14; c.lineCap = c.lineJoin = "round";
    for (const s of [-1, 1]) {
      c.save(); c.translate(middle + s * 184, 404);
      if (crying) {                                        // squeezed shut, with tears pouring out
        c.fillStyle = "#9fe4ff"; c.beginPath(); c.moveTo(-46, 18); c.lineTo(46, 18); c.quadraticCurveTo(62 + wave * 10, 200, 50, 420); c.lineTo(-50, 420); c.quadraticCurveTo(-52 - wave * 10, 200, -46, 18); c.fill();
        c.strokeStyle = "#ffffff"; c.lineWidth = 12; c.beginPath(); c.moveTo(-14 + wave * 22, 50); c.lineTo(-18 + wave * 24, 380); c.stroke();
        c.strokeStyle = look.lash; c.lineWidth = 24; c.beginPath(); c.moveTo(-w * 0.86, 26); c.quadraticCurveTo(0, -64, w * 0.86, 26); c.stroke();
        c.lineWidth = 13; c.beginPath(); c.moveTo(s * w * 0.86, 24); c.lineTo(s * (w * 0.86 + 32), 6); c.stroke();
      } else {
        c.save(); c.beginPath(); c.ellipse(0, 0, w, h, 0, 0, 7); c.fillStyle = "#fffdf8"; c.fill(); c.clip();
        const color = c.createLinearGradient(0, -h, 0, h); color.addColorStop(0, look.eyeDark); color.addColorStop(0.6, look.eye); color.addColorStop(1, look.eyeLight);
        c.fillStyle = color; c.beginPath(); c.ellipse(0, -8, w * 0.88, h * 0.88, 0, 0, 7); c.fill();
        c.fillStyle = "#120c0a"; c.beginPath(); c.ellipse(0, -10, w * 0.66, h * 0.68, 0, 0, 7); c.fill();
        c.fillStyle = "#ffffff"; for (const [x, y, r] of [[-0.28, -0.40, 0.30], [0.34, 0.16, 0.17], [-0.24, 0.40, 0.10]]) { c.beginPath(); c.ellipse(x * w + wave * 5, y * h - wave * 4, r * w * (1 + wave * 0.1), r * w * (1 + wave * 0.1), 0, 0, 7); c.fill(); }
        c.fillStyle = "rgba(170, 230, 255, .9)"; c.beginPath(); c.moveTo(-w, h * 0.70); c.quadraticCurveTo(0, h * (0.52 + wave * 0.08), w, h * 0.70); c.lineTo(w, h); c.lineTo(-w, h); c.fill();      // about to spill
        c.restore();
        c.strokeStyle = look.lash; c.lineWidth = 18; c.beginPath(); c.ellipse(0, 0, w, h, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
        if (look.lashes) { c.lineWidth = 12; for (const [dx, dy, up] of [[0.94, -0.34, -14], [0.76, -0.66, -28]]) { c.beginPath(); c.moveTo(s * w * dx, h * dy); c.lineTo(s * (w * dx + 30), h * dy + up); c.stroke(); } }
        c.fillStyle = "#bdeeff"; c.strokeStyle = "#5cc4ee"; c.lineWidth = 5; c.beginPath(); c.moveTo(s * w * 0.5, h * 0.92); c.quadraticCurveTo(s * w * 0.5 + 26, h * 0.92 + 62, s * w * 0.5, h * 0.92 + 64); c.quadraticCurveTo(s * w * 0.5 - 26, h * 0.92 + 62, s * w * 0.5, h * 0.92); c.fill(); c.stroke();
      }
      c.strokeStyle = look.brow; c.lineWidth = look.browSize + 2;                  // eyebrows way up in the middle: pleeease?
      const by = -look.eyeHeight * 1.14 - 26; c.beginPath(); c.moveTo(-s * w * 0.70, by - 34); c.quadraticCurveTo(s * w * 0.1, by - 14, s * w * 0.92, by + 38); c.stroke(); c.restore();
    }
    c.strokeStyle = look.mouth; c.fillStyle = "#7c1f2b";
    if (crying) {                                          // WAAAAH
      const low = 716 + wave * 14; c.lineWidth = 11; c.beginPath(); c.moveTo(middle - 104, 690); c.quadraticCurveTo(middle - 96, 566, middle, 562); c.quadraticCurveTo(middle + 96, 566, middle + 104, 690); c.quadraticCurveTo(middle, low - 40, middle - 104, 690); c.closePath(); c.fill();
      c.save(); c.clip(); c.fillStyle = "#f0788a"; c.beginPath(); c.ellipse(middle, 690, 66, 42, 0, 0, 7); c.fill(); c.restore(); c.stroke();
    } else {                                               // a tiny trembling pout
      c.lineWidth = 13; c.beginPath(); c.moveTo(middle - 42, 640 + wave * 3); c.quadraticCurveTo(middle, 598 - wave * 4, middle + 42, 640 - wave * 3); c.stroke();
      c.lineWidth = 7; c.beginPath(); c.moveTo(middle - 18, 664); c.quadraticCurveTo(middle, 672, middle + 18, 664); c.stroke();
    }
  }
  paintSquint(c, x, y, s) {               // > <
    c.strokeStyle = this.look.lash; c.lineWidth = 24; c.lineCap = c.lineJoin = "round";
    c.beginPath(); c.moveTo(x + s * 66, y - 62); c.lineTo(x - s * 56, y); c.lineTo(x + s * 66, y + 62); c.stroke();
  }
  paintEye(c, x, y, s, shout, blink) {
    const { look } = this, w = look.eyeWidth, h = look.eyeHeight, open = 1 - blink;
    c.save(); c.translate(x, y);
    c.lineCap = "round";
    if (open > 0.1) {
      c.save();
      c.beginPath(); c.ellipse(0, h * (1 - open) * 0.5, w, h * open, 0, 0, 7);
      c.fillStyle = "#fffdf8"; c.fill(); c.clip();
      // Iris: dark at the top, bright at the bottom
      const ix = -s * 10 + 8, iy = 6, color = c.createLinearGradient(0, iy - h * 0.7, 0, iy + h * 0.7);
      color.addColorStop(0, look.eyeDark); color.addColorStop(0.55, look.eye); color.addColorStop(1, look.eyeLight);
      c.fillStyle = color; c.beginPath(); c.ellipse(ix, iy, w * 0.72, h * 0.76, 0, 0, 7); c.fill();
      c.lineWidth = 6; c.strokeStyle = look.eyeDark; c.stroke();
      c.fillStyle = "#120c0a"; c.beginPath(); c.ellipse(ix, iy, w * 0.36, h * 0.42, 0, 0, 7); c.fill();
      c.fillStyle = "#ffffff";
      c.beginPath(); c.ellipse(ix - w * 0.26, iy - h * 0.36, w * 0.21, h * 0.19, -0.3, 0, 7); c.fill();
      c.globalAlpha = 0.75; c.beginPath(); c.ellipse(ix + w * 0.27, iy + h * 0.34, w * 0.11, h * 0.09, 0, 0, 7); c.fill();
      c.globalAlpha = 0.22; c.fillStyle = "#2a1a2a"; c.fillRect(-w, -h, w * 2, h * 0.34);  // eyelid shadow
      c.restore();
    }
    // Upper lid (it slides down for a blink) and lashes
    c.strokeStyle = look.lash; c.lineWidth = look.lashes ? 20 : 15;
    const lidY = -h + (h * 1.55) * blink, curve = h * 0.62 * (1 - blink * 1.5);
    c.beginPath(); c.moveTo(-w * 1.02, lidY + curve); c.quadraticCurveTo(0, lidY - curve * 0.72 + (blink > 0.7 ? 34 : 0), w * 1.02, lidY + curve); c.stroke();
    if (look.lashes) {
      c.lineWidth = 12;
      for (const [dx, dy, up] of [[1.0, 0.95, -20], [0.86, 0.42, -34]]) {
        c.beginPath(); c.moveTo(s * w * dx, lidY + curve * dy); c.lineTo(s * (w * dx + 32), lidY + curve * dy + up); c.stroke();
      }
    }
    // Eyebrow: dips toward the nose when shouting
    c.strokeStyle = look.brow; c.lineWidth = look.browSize;
    const inner = shout ? 42 : -2, outer = shout ? -22 : 6, by = -h - 52;
    c.beginPath(); c.moveTo(-s * w * 0.82, by + inner); c.quadraticCurveTo(s * w * 0.1, by - 24 + (inner + outer) * 0.3, s * w * 1.02, by + outer + 8); c.stroke();
    c.restore();
  }
}


// ----- Part 3. Sage: gymnast + crafter -----
function buildSage() {
  const puppet = new Puppet(KID_JOINTS);
  const skin = kidSkin();
  const purple = toyMaterial("#9b4dff", { roughness: 0.34, rim: 0.65, rimColor: "#e3c8ff" });
  const darkPurple = toyMaterial("#6a2cc9", { roughness: 0.42, rim: 0.5, rimColor: "#d5b8ff" });
  const hair = toyMaterial("#5a321b", { roughness: 0.40, rim: 0.6, rimColor: "#ffc890" });
  const pink = toyMaterial("#ff4fa3", { roughness: 0.4, rim: 0.5, rimColor: "#ffd0e6" });

  puppet.addStiff(sculpt(HEAD_WITH_EARS, { detail: 0.021 }), skin, "head");
  const legs = SIDES.flatMap(([side, s]) => {
    const knee = KID_JOINTS["shin" + side].at, foot = KID_JOINTS["foot" + side].at;
    return [limb("leg" + side, [s * 0.097, 0.555, 0.005], knee, 0.077, 0.066, { melt: 0.02 }),
      limb("shin" + side, knee, foot, 0.066, 0.047, { melt: 0.035 }),
      ball("shin" + side, [foot[0], 0.285, -0.016], [0.06, 0.09, 0.056], { melt: 0.04 })];
  });
  puppet.addSkin(armsAndHands(0.98), skin, { detail: 0.0145 });
  puppet.addSkin(legs, skin);

  // Leotard top with cap sleeves
  const top = [
    ball("hips", [0, 0.70, 0], [0.150, 0.115, 0.122]),
    limb("hips", [0, 0.72, 0], [0, 0.86, 0], 0.125, 0.122, { melt: 0.06 }),
    ball("chest", [0, 0.96, 0.002], [0.158, 0.145, 0.124], { melt: 0.08 }),
    limb("chest", [-0.10, 1.055, -0.005], [0.10, 1.055, -0.005], 0.080, 0.080, { melt: 0.06 }),
    ...SIDES.map(([side, s]) => tube("arm" + side, [s * 0.150, 1.068, 0], [s * 0.252, 0.973, 0], 0.072, 0.075, { melt: 0.045 })),
    ball("chest", [0, 1.205, 0.03], [0.115, 0.105, 0.115], { cut: true, melt: 0.012 })
  ];
  puppet.addSkin(top, purple, { detail: 0.0165 });
  // Tumbling shorts
  puppet.addSkin([
    ball("hips", [0, 0.685, 0], [0.156, 0.092, 0.130]),
    ...SIDES.map(([side, s]) => tube("leg" + side, [s * 0.082, 0.68, 0], [s * 0.099, 0.505, 0.008], 0.088, 0.088, { melt: 0.03 }))
  ], darkPurple);
  puppet.addBending(sticker(top, { x: [-0.095, 0.095], y: [0.855, 1.045] }, { boneIndex: puppet.boneIndex, across: 20, up: 20 }),
    new THREE.MeshStandardMaterial({
      transparent: true, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false,
      emissive: "#ffb820", emissiveIntensity: 0.18,
      map: drawnTexture(256, 256, c => {            // the yellow sparkle
        c.translate(128, 128); c.fillStyle = "#ffe066"; c.strokeStyle = "#ffb52e"; c.lineWidth = 9; c.lineJoin = "round";
        c.beginPath();
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2;
          c.quadraticCurveTo(Math.cos(a - Math.PI / 4) * 26, Math.sin(a - Math.PI / 4) * 26, Math.cos(a) * 108, Math.sin(a) * 108); }
        c.quadraticCurveTo(Math.cos(-Math.PI / 4) * 26, Math.sin(-Math.PI / 4) * 26, 108, 0);
        c.closePath(); c.stroke(); c.fill();
      })
    })).castShadow = false;

  // Hair pulled back toward the ponytail: grooves fan out from the scrunchie
  const tie = [0, 1.76, -0.345];
  const pulledBack = (x, y, z) => {
    const dx = x, dy = (y - tie[1]) * 0.72 + (z - tie[2]) * -0.0, dz = (z - tie[2]) * 0.62 + (y - tie[1]) * 0.45;
    const near = Math.min(1, Math.hypot(x, y - tie[1], z - tie[2]) / 0.25);
    return Math.sin(Math.atan2(dx, dz * 0.8 - dy) * 26) * 0.0042 * near;
  };
  puppet.addStiff(sculpt([
    ball("head", [0, 1.555, -0.035], [0.398, 0.385, 0.372]),
    ball("head", [0, 1.32, -0.13], [0.27, 0.13, 0.20], { melt: 0.10 }),
    ball("head", [0, 1.71, -0.26], [0.16, 0.14, 0.14], { melt: 0.12 }),
    ball("head", [0.02, 1.36, 0.37], [0.315, 0.315, 0.36], { cut: true, melt: 0.03 }),       // the face shows here
    ball("head", [0, 1.20, 0.17], [0.45, 0.17, 0.36], { cut: true, melt: 0.03 }),
    ...SIDES.map(([, s]) => ball("head", [s * 0.40, 1.43, 0.0], [0.09, 0.105, 0.085], { cut: true, melt: 0.02 }))
  ], { detail: 0.0185, wobble: pulledBack, pad: 0.03 }), hair, "head");
  // Side-swept bangs, and a loose lock in front of each ear
  puppet.addStiff(sculpt([
    limb("head", [-0.15, 1.875, 0.13], [-0.05, 1.765, 0.325], 0.045, 0.062),
    limb("head", [-0.05, 1.765, 0.325], [0.13, 1.695, 0.338], 0.062, 0.046, { melt: 0.02 }),
    limb("head", [0.13, 1.695, 0.338], [0.285, 1.60, 0.245], 0.046, 0.012, { melt: 0.02 }),
    limb("head", [-0.12, 1.875, 0.15], [0.10, 1.80, 0.29], 0.045, 0.060, { melt: 0.012 }),
    limb("head", [0.10, 1.80, 0.29], [0.30, 1.68, 0.205], 0.060, 0.030, { melt: 0.012 }),
    limb("head", [-0.17, 1.865, 0.13], [-0.215, 1.745, 0.275], 0.045, 0.052, { melt: 0.012 }),
    limb("head", [-0.215, 1.745, 0.275], [-0.315, 1.60, 0.190], 0.052, 0.012, { melt: 0.02 }),
    limb("head", [-0.10, 1.83, 0.20], [-0.135, 1.685, 0.345], 0.040, 0.014, { melt: 0.012 }),
    ...SIDES.flatMap(([, s]) => [
      limb("head", [s * 0.335, 1.63, 0.135], [s * 0.352, 1.46, 0.125], 0.040, 0.030, { melt: 0.02 }),
      limb("head", [s * 0.352, 1.46, 0.125], [s * 0.318, 1.31, 0.150], 0.030, 0.006, { melt: 0.02 })])
  ], { detail: 0.0155 }), hair, "head");
  // Ruffled scrunchie
  const scrunchie = new THREE.TorusGeometry(0.075, 0.046, 14, 60);
  const ruffles = scrunchie.attributes.position;
  for (let i = 0; i < ruffles.count; i++) {
    const a = Math.atan2(ruffles.getY(i), ruffles.getX(i)), grow = 1 + Math.sin(a * 11) * 0.075;
    ruffles.setXYZ(i, ruffles.getX(i) * grow, ruffles.getY(i) * grow, ruffles.getZ(i) * (1 + Math.cos(a * 11) * 0.18));
  }
  scrunchie.computeVertexNormals();
  scrunchie.rotateX(-0.72 + Math.PI); scrunchie.translate(0, 1.795, -0.40);
  puppet.addStiff(scrunchie, pink, "head");
  // The ponytail
  const tail = [[0, 1.765, -0.35], [0, 1.845, -0.46], [0, 1.77, -0.60], [0, 1.57, -0.68], [0, 1.34, -0.69], [0, 1.12, -0.645], [0, 0.95, -0.58]];
  const fat = [0.055, 0.075, 0.118, 0.128, 0.112, 0.078, 0.012];
  new SwingingChain(puppet, "head", tail, tail.slice(1).map((to, i) =>
    limb("dot" + i, tail[i], to, fat[i], fat[i + 1], { melt: 0.05 })), hair, {
    sculpt: { pad: 0.02, wobble: (x, y, z) => Math.sin(Math.atan2(x, z + 0.60 - Math.max(0, y - 1.7) * 0.6) * 9 + y * 5) * 0.0065 }
  });

  addShoes(puppet, "#ff4fa3", "#c77dff");
  const face = new Face(puppet, {
    eye: "#3fae6a", eyeDark: "#14532f", eyeLight: "#93eda9", lash: "#2a150c", brow: "#4a2715", browSize: 19,
    mouth: "#8a3030", blush: "rgba(255, 110, 100, 0.42)", eyeWidth: 96, eyeHeight: 126, lashes: true
  });
  return { puppet, face, idle: sageIdle, run: step => runPose(step, "sage"), poses: SAGE_POSES, top: 1.93, update() {} };
}


// ----- Part 4. Phoenix: gamer + wizard -----
function buildPhoenix(scene) {
  const puppet = new Puppet(KID_JOINTS);
  const skin = kidSkin();
  const blue = toyMaterial("#3a6fd8", { roughness: 0.68, rim: 0.55, rimColor: "#bcd8ff" });
  const trim = toyMaterial("#2a52a8", { roughness: 0.7, rim: 0.4, rimColor: "#bcd8ff" });
  const jeans = toyMaterial("#3b4a6b", { roughness: 0.82, rim: 0.45, rimColor: "#b8c8ee" });
  const cuffs = toyMaterial("#6c7fa8", { roughness: 0.85, rim: 0.4 });
  const hair = toyMaterial("#35211a", { roughness: 0.42, rim: 0.7, rimColor: "#e0a878" });
  const red = toyMaterial("#c62828", { roughness: 0.5, rim: 0.5, rimColor: "#ffb0a0", side: THREE.DoubleSide });

  puppet.addStiff(sculpt(HEAD_WITH_EARS, { detail: 0.021 }), skin, "head");
  puppet.addSkin(armsAndHands(1.04), skin, { detail: 0.0145 });

  // T-shirt: loose, with a hem and open sleeves
  const shirt = [
    tube("hips", [0, 0.665, 0], [0, 0.80, 0], 0.160, 0.150, { squash: 0.84, round: 0.015 }),
    tube("chest", [0, 0.79, 0], [0, 0.98, 0], 0.148, 0.146, { squash: 0.84, melt: 0.05 }),
    ball("chest", [0, 0.985, 0], [0.168, 0.135, 0.134], { melt: 0.07 }),
    limb("chest", [-0.105, 1.06, -0.005], [0.105, 1.06, -0.005], 0.082, 0.082, { melt: 0.06 }),
    ...SIDES.map(([side, s]) => tube("arm" + side, [s * 0.150, 1.072, 0], [s * 0.290, 0.938, 0], 0.074, 0.086, { melt: 0.04 })),
    ...SIDES.map(([side, s]) => tube("arm" + side, [s * 0.278, 0.950, 0], [s * 0.40, 0.830, 0], 0.066, 0.070, { cut: true, melt: 0.006 })),
    ball("chest", [0, 1.200, 0.025], [0.112, 0.095, 0.112], { cut: true, melt: 0.01 })
  ];
  puppet.addSkin(shirt, blue, { detail: 0.015 });
  puppet.addSkin(SIDES.map(([side, s]) =>
    tube("arm" + side, [s * 0.277, 0.951, 0], [s * 0.287, 0.941, 0], 0.0925, 0.0935, { round: 0.007 })), trim, { detail: 0.0125 });
  puppet.addSkin([
    ball("hips", [0, 0.68, 0], [0.145, 0.10, 0.118]),
    ...SIDES.flatMap(([side, s]) => [
      tube("leg" + side, [s * 0.080, 0.67, 0], [s * 0.099, 0.40, 0.012], 0.088, 0.080, { melt: 0.03 }),
      tube("shin" + side, [s * 0.100, 0.40, 0.012], [s * 0.105, 0.165, 0], 0.080, 0.078, { melt: 0.04 })])
  ], jeans, { wobble: (x, y) => Math.sin(y * 95 + x * 20) * 0.0016 * (y < 0.27 || Math.abs(y - 0.41) < 0.05 ? 1 : 0) });
  puppet.addSkin(SIDES.map(([side, s]) =>
    tube("shin" + side, [s * 0.105, 0.150, 0], [s * 0.1045, 0.190, 0.001], 0.089, 0.089, { round: 0.010 })), cuffs, { detail: 0.0145 });

  puppet.addBending(sticker(shirt, { x: [-0.092, 0.092], y: [0.855, 1.039] }, { boneIndex: puppet.boneIndex, across: 20, up: 20 }),
    new THREE.MeshStandardMaterial({
      transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false,
      emissive: "#ff8a00", emissiveIntensity: 0.25,
      map: drawnTexture(256, 256, c => {            // the magic circle on his shirt
        c.translate(128, 128); c.strokeStyle = "#ffa726"; c.fillStyle = "#ffa726"; c.lineWidth = 15;
        c.beginPath(); c.arc(0, 0, 84, 0, 7); c.stroke();
        c.rotate(Math.PI / 4); c.lineWidth = 11; c.strokeRect(-42, -42, 84, 84); c.rotate(-Math.PI / 4);
        c.beginPath(); c.arc(0, 0, 16, 0, 7); c.fill();
      })
    })).castShadow = false;

  // Wavy, curly hair: a cap, then S-shaped locks that flow out from the crown
  const curls = [
    ball("head", [0, 1.565, -0.030], [0.382, 0.365, 0.358]),
    ball("head", [0, 1.34, -0.13], [0.275, 0.14, 0.215], { melt: 0.10 }),
    ball("head", [0, 1.35, 0.37], [0.322, 0.345, 0.36], { cut: true, melt: 0.02 }),
    ball("head", [0, 1.18, 0.19], [0.45, 0.17, 0.36], { cut: true, melt: 0.02 }),
    ...SIDES.map(([, s]) => limb("head", [s * 0.345, 1.62, 0.10], [s * 0.345, 1.47, 0.095], 0.045, 0.022, { melt: 0.03 })),
    ...SIDES.map(([, s]) => ball("head", [s * 0.40, 1.43, 0.0], [0.09, 0.11, 0.09], { cut: true, melt: 0.02 }))
  ];
  // around: which way the lock flows (0 = to his face, 3.14 = to the back)
  // from, to: how far down the head it starts and ends (0 = the crown, 1.57 = ear height)
  const addLock = (around, from, to, thick, shift) => {
    const steps = 11, dots = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, down = from + (to - from) * t;
      const wave = Math.sin(t * 9.5 + shift) * 0.19 * (0.45 + t * 0.55);   // side to side
      const side = around + wave / Math.max(0.45, Math.sin(down));
      const lift = 1.05 + Math.cos(t * 9.5 + shift) * 0.045 + Math.pow(t, 3) * 0.12;   // up and down, then the end flips out
      dots.push([Math.sin(down) * Math.sin(side) * 0.385 * lift, 1.575 + Math.cos(down) * 0.375 * lift,
        -0.035 + Math.sin(down) * Math.cos(side) * 0.365 * lift]);
    }
    for (let i = 0; i < steps; i++) {
      const size = k => thick * (0.72 + 0.42 * Math.sin(Math.min(1, k / steps * 1.15) * Math.PI)) * (k === steps ? 0.55 : 1);
      curls.push(limb("head", dots[i], dots[i + 1], size(i), size(i + 1), { melt: i ? 0.02 : 0.006 }));
    }
  };
  // Rows of locks, from the bottom up: [how many, from, to, thickness]
  [[13, 0.95, 2.02, 0.054], [12, 0.50, 1.50, 0.060], [9, 0.10, 1.02, 0.064], [5, 0.0, 0.62, 0.062]].forEach(([count, from, to, thick], row) => {
    for (let i = 0; i < count; i++) {
      const mix = Math.sin(i * 12.99 + row * 4.1), around = (i + 0.5 * (row % 2)) / count * Math.PI * 2 + mix * 0.07;
      const facing = Math.cos(around), aside = Math.abs(Math.sin(around));
      if (row === 0 && facing > -0.25) continue;                 // keep his face and ears clear
      let end = to + mix * 0.07;
      if (facing > 0.35) end = Math.min(end, 1.24 + mix * 0.07); // bangs stop above his eyebrows
      else if (aside > 0.8) end = Math.min(end, 1.38);           // and above his ears
      if (end - from > 0.3) addLock(around, from, end, thick, mix * 0.9 + row * 0.8);
    }
  });
  puppet.addStiff(sculpt(curls, { detail: 0.020 }), hair, "head");

  // Cape, with a collar and an orange clasp
  puppet.addSkin([
    ...[...Array(9)].map((_, i) => {
      const spot = k => { const a = -2.25 + k * 0.5; return [Math.sin(a) * 0.118, 1.118 - Math.cos(a) * -0.022 - 0.012, -Math.cos(a) * 0.106]; };
      return limb("chest", spot(i), spot(i + 1), 0.030, 0.030, { melt: 0.02 });
    })
  ], red, { detail: 0.0105 });
  const cape = new Cape(puppet, scene, red);
  addShoes(puppet, "#e53935", "#ffa726");

  // The magic ring floats around his right hand
  const glow = new THREE.MeshStandardMaterial({ color: "#ffb74a", emissive: "#ff8c1a", emissiveIntensity: 1.5, roughness: 0.3 });
  const ring = new THREE.Group(), halo = effects.makeGlow("#ff8c1a", 0.62);
  halo.material.opacity = 0.55;
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.014, 12, 64), glow);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.0055, 8, 64), glow);
  ring.add(hoop, inner, halo);
  for (let i = 0; i < 6; i++) {
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.022), glow), a = i * Math.PI / 3;
    gem.position.set(Math.cos(a) * 0.135, Math.sin(a) * 0.135, 0); gem.scale.set(1, 1, 0.7);
    ring.add(gem);
  }
  puppet.bones.handR.add(ring);
  ring.position.set(-0.045, -0.045, 0);
  ring.quaternion.setFromUnitVectors(V(0, 0, 1), V(-0.7071, -0.7071, 0));
  const flat = ring.quaternion.clone();

  const face = new Face(puppet, {
    eye: "#5b3218", eyeDark: "#1d0f08", eyeLight: "#a8683a", lash: "#1a0f0a", brow: "#1f130c", browSize: 27,
    mouth: "#8a3030", blush: "rgba(255, 110, 100, 0.36)", eyeWidth: 94, eyeHeight: 119, lashes: false
  });
  return {
    puppet, face, extras: [cape.mesh], idle: phoenixIdle, run: step => runPose(step, "phoenix"), poses: PHOENIX_POSES, top: 1.93,
    // power goes from 0 to 1 while he attacks or charges
    update(dt, power) {
      this.spin = (this.spin || 0) + dt * (1.4 + power * 15);
      const charge = this.power = (this.power || 0) + (power - (this.power || 0)) * Math.min(1, dt * 14);
      ring.quaternion.copy(flat).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), this.spin));
      ring.scale.setScalar(1 + charge * 0.75);
      glow.emissiveIntensity = 1.5 + charge * 2.2;
    }
  };
}
