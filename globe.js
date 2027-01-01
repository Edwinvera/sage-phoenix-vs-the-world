// =====================================================================
// globe.js: WHAT THE WORLD LOOKS LIKE, AND THE MOON YOU FIGHT HIM ON
// His rules are in world.js.
//   Part 1. Painting the planet    Part 3. Showing his attacks
//   Part 2. The boss on screen     Part 4. The Moon
// =====================================================================
const SEA = "#2f8fe8", LAND = "#58c04a", LAVA = ["#ff5a2e", "#ffb52e", "#ffe066"], EARTHLY = ["#58c04a", "#7fd0ff", "#ffffff"], ROCKS = ["#a8a29c", "#ffb52e", "#ff6a3d"];
const HOT = new THREE.Color("#ff8f6b");
const WORLD_LOOK = { color: "#3f9bf0", swoosh: "#ffffff", sparks: EARTHLY };
const lookOf = kind => LOOKS[kind] || WORLD_LOOK;          // bosses aren't in LOOKS, so nobody can pick them

// ----- Part 1. Painting the planet -----
// Real(ish) continents: each dot is [how far east, how far north], like on a map
const CONTINENTS = [
  [[-165, 65], [-130, 70], [-95, 72], [-80, 65], [-62, 55], [-55, 50], [-70, 43], [-80, 32], [-81, 25], [-90, 30], [-97, 25], [-93, 17], [-80, 8], [-105, 22], [-117, 33], [-125, 45], [-135, 58]],
  [[-78, 8], [-62, 10], [-50, 0], [-35, -7], [-40, -22], [-55, -35], [-66, -45], [-70, -54], [-74, -45], [-71, -20], [-81, -5]],
  [[-55, 82], [-25, 82], [-22, 70], [-43, 60], [-55, 70]],
  [[-17, 15], [-10, 32], [10, 37], [32, 31], [43, 12], [51, 11], [40, -5], [35, -22], [20, -35], [12, -18], [9, 3], [-8, 5]],
  [[-9, 38], [-2, 48], [8, 58], [20, 70], [60, 72], [100, 76], [140, 72], [178, 66], [160, 60], [140, 50], [122, 38], [120, 25], [108, 15], [100, 8], [90, 22], [78, 8], [70, 22], [57, 25], [45, 13], [35, 30], [28, 38], [12, 44]],
  [[114, -22], [130, -12], [142, -11], [153, -27], [146, -39], [130, -32], [115, -34]]
];
function paintPlanet(c, sea, land) {
  const W = 1024, H = 512, at = ([east, north], shift) => [(0.25 + (east + 30) / 360 + shift) * W, (90 - north) / 180 * H]; c.fillStyle = sea; c.fillRect(0, 0, W, H); c.fillStyle = c.strokeStyle = land; c.lineWidth = 9; c.lineJoin = "round";
  for (const shape of CONTINENTS) for (const shift of [-1, 0, 1]) {
    const dots = shape.map(d => at(d, shift)), half = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; c.beginPath(); c.moveTo(...half(dots.at(-1), dots[0]));
    dots.forEach((d, i) => c.quadraticCurveTo(...d, ...half(d, dots[(i + 1) % dots.length]))); c.closePath(); c.fill(); c.stroke();
  }
}
// A ball whose land really sticks out of the sea
function planet(r, detail = 110) {
  const flat = document.createElement("canvas"); flat.width = 1024; flat.height = 512; const pen = flat.getContext("2d", { willReadFrequently: true }); pen.filter = "blur(5px)"; paintPlanet(pen, "#000", "#fff"); const mask = pen.getImageData(0, 0, 1024, 512).data;
  const picture = drawnTexture(1024, 512, c => {
    paintPlanet(c, SEA, LAND); const deep = c.createLinearGradient(0, 0, 0, 512); deep.addColorStop(0, "rgba(255,255,255,.4)"); deep.addColorStop(0.3, "rgba(255,255,255,0)"); deep.addColorStop(0.75, "rgba(0,40,120,0)"); deep.addColorStop(1, "rgba(0,40,120,.35)"); c.fillStyle = deep; c.fillRect(0, 0, 1024, 512);
    c.fillStyle = "#f7fcff"; for (const [y, way] of [[20, 1], [486, -1]]) { c.beginPath(); c.moveTo(0, way > 0 ? 0 : 512); for (let x = 0; x <= 1024; x += 16) c.lineTo(x, y + Math.sin(x / 1024 * Math.PI * 14) * 7 * way); c.lineTo(1024, way > 0 ? 0 : 512); c.fill(); }
  });
  const shape = new THREE.SphereGeometry(r, detail, Math.round(detail * 0.6)), spots = shape.attributes.position, uv = shape.attributes.uv;
  for (let i = 0; i < spots.count; i++) { const x = Math.min(1023, Math.floor((uv.getX(i) % 1) * 1024)), y = Math.min(511, Math.floor((1 - uv.getY(i)) * 512)), up = 1 + mask[(y * 1024 + x) * 4] / 255 * 0.032; spots.setXYZ(i, spots.getX(i) * up, spots.getY(i) * up, spots.getZ(i) * up); }
  shape.computeVertexNormals(); return new THREE.Mesh(shape, toyMaterial("#ffffff", { map: picture, roughness: 0.38, rim: 0.9, rimColor: "#bfe6ff", emissive: "#ff2a00", emissiveIntensity: 0 }));
}

// ----- Part 2. The boss on screen -----
// Does the same jobs as a FighterView (main.js), so the rest of the game can't tell the difference
class WorldView {
  constructor(kind) {
    this.kind = kind; this.look = WORLD_LOOK; this.body = { top: 3.7, portrait: [2.8, 2.52, 11], wide: 4.6, puppet: { swings: [] } }; this.glad = false;
    this.pivot = new THREE.Group(); this.spot = new THREE.Group(); this.face = new THREE.Group(); const R = this.r = 1.74, ink = toyMaterial("#17233f", { roughness: 0.3, rim: 0.2 }), white = toyMaterial("#ffffff", { roughness: 0.1, rim: 0.5 }), snow = toyMaterial("#ffffff", { roughness: 0.6, rim: 0.9, rimColor: "#cfeaff" });
    this.ball = planet(R); this.ball.castShadow = this.ball.receiveShadow = true; this.roller = new THREE.Group(); this.roller.add(this.ball, this.face); this.pivot.add(this.roller);
    const on = (x, y, out = 1) => { const z = Math.sqrt(Math.max(0, 1 - x * x - y * y)); return V(x, y, z).multiplyScalar(R * out); }, lump = new THREE.SphereGeometry(1, 28, 20);
    this.eyes = [-1, 1].map(s => {
      const eye = new THREE.Group(), ball = new THREE.Mesh(lump, white), pupil = new THREE.Mesh(lump, ink), glint = new THREE.Mesh(lump, new THREE.MeshBasicMaterial({ color: "#ffffff" })), lid = new THREE.Mesh(new THREE.SphereGeometry(1.05, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), toyMaterial(SEA, { roughness: 0.4, rim: 0.4 }));
      eye.position.copy(on(s * 0.35, 0.2, 0.96)); eye.scale.setScalar(R * 0.235); ball.scale.set(1, 1.18, 0.72); pupil.scale.set(0.42, 0.5, 0.3); glint.scale.setScalar(0.13); lid.scale.set(1.02, 1.2, 0.78); lid.rotation.x = -0.1; eye.add(ball, pupil, glint, lid); Object.assign(eye, { pupil, glint, lid, s });
      eye.brow = new THREE.Group(); for (let i = 0; i < 5; i++) { const puff = new THREE.Mesh(lump, snow); puff.position.set((i - 2) * 0.155 * R / 1.0 * 0.92, Math.sin(i * 2.3) * 0.02, 0); puff.scale.set(0.2, 0.155 + (i % 2) * 0.03, 0.17); puff.castShadow = true; eye.brow.add(puff); } eye.brow.position.copy(on(s * 0.36, 0.53, 1.04)); this.face.add(eye, eye.brow); return eye;
    });
    // A little mountain for a nose, with snow on top
    const nose = new THREE.Group(); addMesh(nose, new THREE.ConeGeometry(0.26, 0.5, 14), toyMaterial("#b58a5a", { roughness: 0.8, rim: 0.5 }), [0, 0.25, 0], true); addMesh(nose, new THREE.ConeGeometry(0.125, 0.235, 14), snow, [0, 0.395, 0]); nose.position.copy(on(0, -0.02, 0.98)); nose.rotation.x = 1.25; this.face.add(nose);
    const curve = up => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-0.34, -0.2, 0, 0.2, 0.34].map(x => { const y = -0.42 + (up ? 1 : -1) * (x * x * 1.7 - 0.09); return on(x, y, 1.02); })), 24, 0.062, 10);
    this.mouths = { grumpy: new THREE.Mesh(curve(false), ink), happy: new THREE.Mesh(curve(true), ink), shout: new THREE.Group() }; const hole = addMesh(this.mouths.shout, lump, ink, [0, 0, 0]), tongue = addMesh(this.mouths.shout, lump, toyMaterial("#ff6b81", { roughness: 0.3 }), [0, -0.16, 0.10]); hole.scale.set(0.42, 0.34, 0.16); tongue.scale.set(0.25, 0.15, 0.12); this.mouths.shout.position.copy(on(0, -0.45, 0.98)); this.mouths.shout.rotation.x = 0.45; this.face.add(...Object.values(this.mouths));
    this.cheeks = [-1, 1].map(s => { const cheek = addMesh(this.face, new THREE.CircleGeometry(0.22, 24), new THREE.MeshBasicMaterial({ color: "#ff6a4a", transparent: true, opacity: 0.5, depthWrite: false }), on(s * 0.62, -0.17, 1.045).toArray()); cheek.lookAt(on(s * 0.62, -0.17, 3)); return cheek; });
    // Clouds that drift around him, and his satellite
    this.clouds = new THREE.Group(); this.pivot.add(this.clouds); [[0.4, 0.7], [2.6, -0.72], [4.4, 0.62], [5.5, -0.6]].forEach(([a, y]) => { const cloud = new THREE.Group(); for (const [x, up, s] of [[-0.3, 0, 0.17], [0, 0.08, 0.25], [0.3, 0, 0.18]]) { const puff = new THREE.Mesh(lump, snow); puff.position.set(x, up, 0); puff.scale.set(s * 1.2, s, s * 0.7); cloud.add(puff); } const out = Math.sqrt(1 - y * y * 0.8) * R * 1.13; cloud.position.set(Math.sin(a) * out, y * R, Math.cos(a) * out); cloud.rotation.y = a; this.clouds.add(cloud); });
    this.satellite = new THREE.Group(); const gold = toyMaterial("#ffd257", { roughness: 0.2, metalness: 0.3, rim: 0.6 }), panel = toyMaterial("#2a4fd0", { roughness: 0.2, rim: 0.8, rimColor: "#8fc4ff" }), steel = toyMaterial("#eef3fa", { roughness: 0.2, metalness: 0.3 });
    addMesh(this.satellite, roundBox(0.4, 0.4, 0.5, 0.06), gold, [0, 0, 0], true); for (const s of [-1, 1]) { addMesh(this.satellite, cylinder(0.03, 0.9, 8).rotateZ(Math.PI / 2), steel, [s * 0.35, 0, 0]); addMesh(this.satellite, roundBox(0.62, 0.05, 0.42, 0.02), panel, [s * 0.72, 0, 0], true); } addMesh(this.satellite, turned([[0.02, 0], [0.16, 0.05], [0.26, 0.17]], 20), new THREE.MeshStandardMaterial({ color: "#ffffff", side: THREE.DoubleSide }), [0, 0.24, 0]); addMesh(this.satellite, lump, glowing("#ff5a5a"), [0, 0.46, 0]).scale.setScalar(0.05);
    // Rings on the floor: "something is about to land right HERE"
    this.marks = [...Array(9)].map(() => { const mark = new THREE.Mesh(new THREE.RingGeometry(0.72, 1, 40), new THREE.MeshBasicMaterial({ color: "#ff4a3d", transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })); mark.rotation.x = -Math.PI / 2; mark.visible = false; scene.add(mark); return mark; });
    scene.add(this.pivot, this.spot, this.satellite); this.clock = this.roll = this.squash = this.squashSpeed = this.ouch = this.heat = 0; this.untilBlink = 2; this.show(false);
  }
  show(on) { this.pivot.visible = this.spot.visible = this.satellite.visible = on; if (!on) for (const mark of this.marks) mark.visible = false; }
  follow(rule) { this.rule = rule; this.show(true); this.turn = rule.facing * 0.5; this.roll = this.squash = this.squashSpeed = this.heat = 0; }
  unstretch() {}
  bump(power) { this.squashSpeed -= power; this.ouch = 14; }
  perform(dt, act) {                                   // acting in a movie, just like the others (main.js)
    const real = this.rule; this.rule = Object.assign(Object.create(real), { x: act.x, y: act.y, facing: 1, freeze: 1, state: act.face === "ouch" ? "dizzy" : "free" }); this.ouch = 0; this.update(dt, true); this.rule = real;
    const s = act.size, q = act.squash; this.pivot.position.set(act.x, act.y + this.r * s * q, act.z); this.pivot.rotation.set(act.flip, act.turn * 0.6, act.wheel, "YXZ"); this.pivot.scale.set(s / Math.sqrt(q), s * q, s / Math.sqrt(q)); act.cut = false;
    this.pivot.visible = act.on; this.spot.visible = this.satellite.visible = false; for (const mark of this.marks) mark.visible = false;
  }
  takeABow() { this.pivot.rotation.set(0, 0, 0); this.show(true); }
  update(dt, acting = false) {
    if (finalShow.movie && !acting) { const act = finalShow.movie.actorFor(this); if (act) this.perform(dt, act); return; }
    const { rule } = this, state = rule.state, t = rule.time, fighting = !match.idle && !picking, tired = ["dizzy", "faint", "smashed"].includes(state), glad = this.glad || state === "beaten", rolling = state === "roll" && rule.spin, angry = fighting && rule.angry && !glad;
    if (!rule.freeze || this.ouch <= 0) this.clock += dt; if (this.ouch > 0) this.ouch--;
    // Where he is, and which way he's looking
    this.roll = rolling ? this.roll + rule.spin * dt : Math.atan2(Math.sin(this.roll), Math.cos(this.roll)) * Math.exp(-dt * 6); this.turn += (rule.facing * (state === "faint" ? 0.2 : 0.5) - this.turn) * (1 - Math.exp(-dt * 7));
    this.squashSpeed += (-this.squash * 420 - this.squashSpeed * 16) * dt; this.squash = limit(this.squash + this.squashSpeed * dt, -0.3, 0.3); const shake = this.ouch > 0 ? Math.sin(gameTime * 120) * 0.05 : (state === "slam" && t > 60 && rule.y > 6) || (state === "roll" && !rule.rolling && t > 40) ? Math.sin(gameTime * 90) * 0.05 : 0, bob = !fighting ? Math.sin(this.clock * 1.8) * 0.07 + 0.08 : 0;
    this.pivot.position.set(rule.x + shake, rule.y + this.r * (1 + this.squash) + 0.04 + bob, 0); this.pivot.scale.set(1 - this.squash * 0.5, 1 + this.squash, 1 - this.squash * 0.5); this.roller.rotation.set(0, this.turn, this.roll + (tired ? Math.sin(this.clock * 4) * 0.14 : state === "beaten" || rule.cheering ? Math.sin(this.clock * 7) * 0.13 : Math.sin(this.clock * 1.3) * 0.04), "ZYX"); if (state === "faint") this.roller.rotation.z += 1.2 * rule.facing;
    this.ball.rotation.y -= dt * 0.12; this.clouds.rotation.y += dt * (angry ? 1.1 : 0.35); this.spot.position.set(rule.x, rule.y, 0);
    this.heat += ((angry ? 1 : 0) - this.heat) * dt * 2; this.ball.material.emissiveIntensity = this.heat * (0.22 + Math.sin(this.clock * 6) * 0.07) + (this.ouch > 0 ? 0.25 : 0); this.ball.material.color.set("#ffffff").lerp(HOT, this.heat * 0.85); for (const cheek of this.cheeks) cheek.material.opacity = glad ? 0.55 : this.heat * 0.8;
    // The face
    const shouting = ["roll", "sneeze", "satellite"].includes(state) || (state === "slam" && t > 70) || (state === "meteors" && t > 30) || (rule.cheering && !glad); this.untilBlink -= dt; if (this.untilBlink < -0.12) this.untilBlink = 1.5 + Math.random() * 3; const blink = this.untilBlink < 0;
    this.mouths.happy.visible = glad; this.mouths.shout.visible = !glad && (shouting || tired || this.ouch > 0); this.mouths.grumpy.visible = !glad && !this.mouths.shout.visible; const open = tired ? 0.5 + Math.sin(this.clock * 5) * 0.12 : this.ouch > 0 ? 0.6 : 1; this.mouths.shout.scale.set(open, open * (state === "sneeze" && rule.puffs > 0 ? 1.5 : 1), 1);
    const hero = match.fighters[1 - rule.index], upDown = hero && fighting ? limit((hero.y + 1 - rule.y - this.r) * 0.12, -0.35, 0.35) : 0;
    for (const eye of this.eyes) {
      const spin = tired ? this.clock * 9 * eye.s : 0, x = tired ? Math.cos(spin) * 0.35 : rule.facing * 0.22, y = tired ? Math.sin(spin) * 0.35 : upDown; eye.pupil.position.set(x, y, 0.60 - (x * x + y * y) * 0.35); eye.glint.position.set(x - 0.15, y + 0.2, 0.86 - (x * x + y * y) * 0.35);
      const lid = blink || (state === "sneeze" && !rule.puffs) || state === "faint" ? 1.55 : glad ? -0.55 : tired ? 0.2 : angry ? 0.34 : 0.22; eye.lid.rotation.x += (lid - eye.lid.rotation.x) * Math.min(1, dt * 25);
      eye.lid.rotation.z = -eye.s * (glad || tired ? 0 : angry ? -0.6 : -0.45); const slant = glad ? 0.22 : tired ? 0.3 : angry ? -0.72 : -0.55; eye.brow.rotation.z += (-eye.s * slant - eye.brow.rotation.z) * Math.min(1, dt * 12); const height = this.r * (glad ? 0.62 : tired ? 0.6 : angry ? 0.47 : 0.52); eye.brow.position.y += (height - eye.brow.position.y) * Math.min(1, dt * 12);
    }
    // The satellite: circling him, or on its way to you
    const s = rule.satellite, a = this.clock * 1.5; if (s) this.satellite.position.lerp(V(s.x, s.y, 0), 0.6); else this.satellite.position.lerp(V(rule.x + Math.cos(a) * 2.5, rule.y + this.r + 0.3 + Math.sin(a) * 0.6, Math.sin(a) * 2.5), 0.25); this.satellite.rotation.set(0.4, this.clock * (s || state === "satellite" ? 12 : 1), 0.3); this.satellite.visible = state !== "beaten";
    // Warnings on the floor
    const rocks = fighting ? match.shots.filter(shot => shot.type === "meteor" && shot.vy < 0 && shot.y > 0) : [], slamming = fighting && state === "slam" && t > 20 && rule.y > 0.1;
    this.marks.forEach((mark, i) => { const rock = i ? rocks[i - 1] : null; mark.visible = i ? !!rock : slamming; if (!mark.visible) return; const size = (i ? 0.62 : 1.7) * (1 + Math.sin(gameTime * 14) * 0.06); mark.position.set(i ? rock.x - rock.vx / rock.vy * rock.y : rule.x, 0.04, 0); mark.scale.setScalar(size); mark.material.opacity = Math.floor(gameTime * 10) % 2 ? 0.95 : 0.5; });
    // Puffs, stars and steam
    if (rule.freeze || !fighting) return; const top = V(rule.x, rule.y + this.r, 0);
    if (tired && Math.random() < 0.4) effects.addBit("star", top.clone().add(V(Math.cos(a * 4) * 1.5, this.r + 0.2, Math.sin(a * 4))), V(0, 0.2, 0), ["#ffe066", "#ffffff"], 0.13, 0.5, 0);
    if (angry && Math.random() < 0.25) effects.addBit("puff", top.clone().add(V(between(-0.9, 0.9), this.r * 0.9, 0)), V(between(-0.4, 0.4), 2.4, 0), ["#ffffff", "#ffd0c0"], 0.18, 0.7, 0);
    if (state === "roll" && rule.spin && Math.random() < 0.8) effects.addBit("puff", V(rule.x, 0.1, 0.4), V(-rule.facing * between(1, 4), between(0.5, 2), between(-1, 1)), DUST, 0.16, 0.5, 1);
    if (state === "sneeze") { const way = rule.facing, inn = !rule.puffs; for (let i = 0; i < 2; i++) { const far = between(1.5, 9); effects.addBit("puff", V(rule.x + way * far, between(0.3, 3.6), between(-0.5, 0.8)), V(way * (inn ? -7 : 15), 0, 0), ["#ffffff", "#dff4ff"], 0.09, 0.4, 0); } }
    if (state === "beaten" && t % 14 === 0) effects.hearts(top.clone().add(V(between(-1, 1), this.r, 0.8)));
  }
}

// ----- Part 3. Showing his attacks -----
Object.assign(friendShots, {
  meteor() { const rock = new THREE.Group(), lump = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), toyMaterial("#7d6a62", { roughness: 0.9, rim: 1, rimColor: "#ff9a3d", emissive: "#ff4a00", emissiveIntensity: 0.25 })); lump.castShadow = true; rock.add(lump, effects.makeGlow("#ff7a2e", 2)); return rock; },
  worldWave() { const wave = new THREE.Group(), dirt = toyMaterial("#cfd3dd", { roughness: 0.9, rim: 0.7 }); for (const [x, h, r] of [[-0.3, 0.3, 0.2], [0, 0.62, 0.28], [0.3, 0.38, 0.2]]) addMesh(wave, new THREE.ConeGeometry(r, h, 6), dirt, [x, h / 2, 0], true); wave.upright = true; return wave; },
  worldAchoo() { const puff = new THREE.Group(), cloud = clear("#eaf8ff", 0.8); for (const [x, y, r] of [[0, 0, 0.36], [0.3, 0.1, 0.24], [-0.3, 0.08, 0.26], [0.05, 0.25, 0.22]]) addMesh(puff, new THREE.SphereGeometry(r, 16, 12), cloud, [x, y, 0]); return puff; }
});
Object.assign(SHOT_SPARKS, { meteor: LAVA, worldWave: DUST, worldAchoo: ["#ffffff", "#dff4ff"] });
Object.assign(SOUNDS, {
  worldRumble() { hiss("lowpass", 300, 120, 0.7, 0.6); tone("sawtooth", 52, 70, 0.6, 0.22); },
  worldBreath() { hiss("bandpass", 400, 2600, 1.0, 0.3); tone("sine", 180, 420, 1.0, 0.16); },
  worldAchoo() { hiss("bandpass", 3200, 500, 0.7, 0.9); tone("sawtooth", 420, 90, 0.4, 0.26); },
  worldThrow() { hiss("bandpass", 500, 2600, 0.4, 0.4); [880, 1175, 880, 1175].forEach((f, i) => tone("square", f, f, 0.07, 0.07, i * 0.1)); },
  worldRoll() { for (let i = 0; i < 10; i++) hiss("lowpass", 420, 160, 0.1, 0.6, i * 0.1); tone("sawtooth", 60, 90, 1, 0.2); },
  worldSlam() { tone("sine", 95, 24, 0.7, 0.9); hiss("lowpass", 1400, 90, 0.6, 0.8); },
  worldAngry() { tone("sawtooth", 90, 190, 0.9, 0.35); tone("sawtooth", 135, 60, 0.9, 0.25, 0.1); hiss("lowpass", 900, 200, 1, 0.6); },
  worldBeaten() { [392, 494, 587, 784, 988, 1175].forEach((f, i) => tone("triangle", f, f, 0.24, 0.22, i * 0.1)); }
});
function reactToWorld(event, who, at) {
  switch (event.type) {
    case "worldWarn": SOUNDS[event.attack === "sneeze" ? "worldBreath" : "worldRumble"](); effects.flash(at.add(V(0, 2, 1)), 5, "#ffd0c0", 0.25); break;
    case "worldRoll": SOUNDS.worldRoll(); view.shake = 1; break;
    case "worldThrow": SOUNDS.worldThrow(); break;
    case "worldAchoo": SOUNDS.worldAchoo(); view.shake = 2.2; break;
    case "worldSlam": SOUNDS.worldSlam(); effects.ringDust(at, 3); effects.shockwave(at.clone().add(V(0, 0.4, 0)), 5, "#ffffff"); effects.burst("puff", at, 20, 6, DUST, 0.22, 0.7, 3); who.bump(6); view.shake = 3; break;
    case "worldAngry": SOUNDS.worldAngry(); effects.shockwave(at.clone().add(V(0, 1.8, 0)), 8, "#ff5a2e"); effects.burst("star", at.add(V(0, 1.8, 0)), 60, 9, LAVA, 0.16, 0.9, 2); showBig("Uh-oh!", 900); view.shake = 3; break;
    case "worldBeaten": SOUNDS.worldBeaten(); effects.flash(at.add(V(0, 1.8, 0)), 10, "#ffffff", 0.5); $("big").className = ""; effects.burst("star", at, 90, 10, RAINBOW, 0.16, 1.3, 3); effects.shockwave(at, 9, "#ffe066"); break;
  }
}

// ----- Part 4. The Moon -----
function buildMoon(group) {
  const random = seededRandom(77), range = (a, b) => a + random() * (b - a), half = STAGES.moon.half;
  const stars = drawnTexture(2048, 1024, c => {
    const g = c.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, "#0d1033"); g.addColorStop(0.45, "#2a2264"); g.addColorStop(0.62, "#46307f"); g.addColorStop(1, "#120f33"); c.fillStyle = g; c.fillRect(0, 0, 2048, 1024);
    for (let i = 0; i < 60; i++) { const x = range(0, 2048), y = 430 + Math.sin(x / 330) * 110 + range(-60, 60), r = range(50, 150), h = c.createRadialGradient(x, y, 0, x, y, r); h.addColorStop(0, ["rgba(255,120,210,.13)", "rgba(110,150,255,.15)", "rgba(190,130,255,.13)"][i % 3]); h.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = h; c.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 1500; i++) { c.fillStyle = ["#ffffff", "#ffe9b0", "#bcd8ff"][i % 3]; c.globalAlpha = range(0.35, 1); const s = random() < 0.05 ? range(2.2, 3.6) : range(0.7, 1.7); c.beginPath(); c.arc(range(0, 2048), range(0, 1024), s, 0, 7); c.fill(); } c.globalAlpha = 1;
  });
  const sky = addMesh(group, new THREE.SphereGeometry(300, 40, 24), new THREE.MeshBasicMaterial({ map: stars, side: THREE.BackSide, depthWrite: false, fog: false })); sky.renderOrder = -1; sky.rotation.y = 1;
  const dusty = paintedTile(512, c => { c.fillStyle = "#c9ccd8"; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 26; i++) { const x = range(0, 512), y = range(0, 512), r = i < 5 ? range(34, 58) : range(6, 24); for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { c.fillStyle = "#e6e8f0"; c.beginPath(); c.arc(x + dx, y + dy, r, 0, 7); c.fill(); c.fillStyle = "#a9adbd"; c.beginPath(); c.arc(x + dx + r * 0.07, y + dy + r * 0.09, r * 0.84, 0, 7); c.fill(); } } });
  const ground = dull("#ffffff", { map: dusty, rim: 0.5, rimColor: "#b9a8ff" }), rock = dull("#a3a7ba", { rim: 0.6, rimColor: "#b9a8ff" }), white = toyMaterial("#ffffff", { roughness: 0.3, rim: 0.5 }), gold = toyMaterial("#ffce54", { roughness: 0.25, metalness: 0.3 }), steel = toyMaterial("#dfe6f2", { roughness: 0.2, metalness: 0.35 });
  island(group, "moon", rock, ground, 0.3);
  // Far away: round hills with craters, and a planet with a ring
  for (const [x, y, z, r] of [[-26, -25, -34, 22], [24, -27, -40, 25], [0, -38, -30, 30]]) addMesh(group, new THREE.SphereGeometry(r, 48, 32), new THREE.MeshLambertMaterial({ map: tiled(dusty, 6, 3), color: "#9a9cc4" }), [x, y, z]);
  const saturn = new THREE.Group(); addMesh(saturn, new THREE.SphereGeometry(4, 32, 24), new THREE.MeshLambertMaterial({ color: "#ffc27a", emissive: "#7a3a10", emissiveIntensity: 0.6 })); for (const [r, w, color] of [[5.4, 0.5, "#ffe3b0"], [6.6, 0.55, "#e8a8c8"]]) { const ring = addMesh(saturn, new THREE.RingGeometry(r - w, r + w, 64), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })); ring.rotation.x = 1.25; } saturn.position.set(24, 15, -52); saturn.rotation.z = 0.35; group.add(saturn);
  // Home! It's only up in the sky when he isn't down here fighting you
  const home = planet(4.2, 60); home.position.set(-17, 13.5, -42); group.add(home);
  // Somebody got here first: a lander, a flag and some boot prints
  const lander = new THREE.Group(); addMesh(lander, cylinder(1.1, 0.9, 8, 1.3), gold, [0, 1.5, 0], true); addMesh(lander, cylinder(0.75, 0.9, 8, 0.95), white, [0, 2.35, 0], true); addMesh(lander, cylinder(0.3, 0.14, 20).rotateX(Math.PI / 2), toyMaterial("#2f6fe0", { roughness: 0.1, rim: 1 }), [0, 2.4, 0.86]); for (const a of [0.7, 2.3, 3.9, 5.5]) { const leg = addMesh(lander, cylinder(0.05, 1.5, 8), steel, [Math.sin(a) * 1.4, 0.75, Math.cos(a) * 1.4]); leg.rotation.set(-Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4); addMesh(lander, cylinder(0.25, 0.08, 16), steel, [Math.sin(a) * 1.72, 0.04, Math.cos(a) * 1.72]); } lander.position.set(-6.6, -1.1, -7.5); lander.scale.setScalar(1.25); group.add(lander);
  addMesh(group, new THREE.SphereGeometry(5, 32, 20).scale(1, 0.24, 0.7), ground, [-6.6, -2.1, -7.6]); addMesh(group, new THREE.SphereGeometry(4, 32, 20).scale(1, 0.24, 0.7), ground, [8.2, -2.0, -7.2]);
  addMesh(group, cylinder(0.05, 3.6, 8), steel, [8.0, 0.6, -7]); const flag = new THREE.PlaneGeometry(2.3, 1.4, 14, 1); flag.translate(1.15, 0, 0); const cloth = addMesh(group, flag, new THREE.MeshBasicMaterial({ map: signPicture("SAGE\n+ PHOENIX", "#7433d1", "#ffe066", 460, 280, 76), side: THREE.DoubleSide }), [8.05, 1.65, -7]);
  const floats = groups(group, 2, (p, i) => { const chunk = new THREE.IcosahedronGeometry(1, 3), spots = chunk.attributes.position; for (let j = 0; j < spots.count; j++) { const [x, y, z] = [spots.getX(j), spots.getY(j), spots.getZ(j)], b = 1 + Math.sin(x * 4 + i) * Math.cos(z * 5) * 0.08; spots.setXYZ(j, x * b * 1.45, Math.min(0, y) * b * 0.85, z * b * 0.9); } chunk.computeVertexNormals(); addMesh(p, chunk, rock, [0, -0.12, 0], true); const top = roundBox(3.2, 0.2, 1.9, 0.09); layFlat(top, 2.4); addMesh(p, top, ground, [0, -0.1, 0], true); });
  const sparkle = drifting(group, new THREE.OctahedronGeometry(1), glowing("#e6dcff", 1.2), 22, random, { size: [0.03, 0.07], speed: 0.16 });
  return { fog: null, light: { sun: ["#fff4e0", 2.7], sky: ["#b9b4ff", "#6a5f9c", 0.95], back: ["#a98bff", 2.2] }, update(dt, time, match) {
    followPlatforms(floats, match); sparkle(time); home.rotation.y = time * 0.05; home.visible = !match.fighters.some(f => f.boss); saturn.rotation.y = time * 0.05;
    const wave = cloth.geometry.attributes.position; for (let i = 0; i < wave.count; i++) wave.setZ(i, Math.sin(wave.getX(i) * 3 - time * 2.4) * 0.09 * wave.getX(i)); wave.needsUpdate = true;
  } };
}
PLACES.moon = buildMoon;
