// =====================================================================
// finals.js: WHAT FINAL SMASHES LOOK LIKE
// The rules (where it's dangerous, and when) are in fight.js, in SMASHES.
// Each recipe below gets z = the smash happening right now:
//   z.t   how many steps since it started
//   z.x, z.y   where it is                  z.way      which way it faces
// Once it catches someone, a little movie takes over (movies.js).
// =====================================================================
const WOOF = ["#d9a8ff", "#ffffff", "#a05ce0"], WATER = ["#7fe0ff", "#ffffff", "#3fb5ff"], BUZZ = ["#ffc928", "#fff3a0"];
const clear = (color, opacity, more) => toyMaterial(color, Object.assign({ transparent: true, opacity, roughness: 0.05, rim: 1.4, rimColor: "#ffffff", depthWrite: false }, more));
const softly = (t, from, to) => { const k = limit((t - from) / (to - from), 0, 1); return k * k * (3 - 2 * k); };
const smashShapes = {};                                  // sculpted once, then kept
const once = (name, make) => smashShapes[name] || (smashShapes[name] = make());

const FINALS = {
  // ----- A forcefield that grows around you -----
  burst(group, z) {
    const field = makeForcefield(z.s.r), core = effects.makeGlow("#ffd6f2", 5); group.add(field, core); const hoops = [0, 1, 2].map(i => addMesh(group, new THREE.TorusGeometry(1, 0.022, 8, 60), glowing(GLITTER[i], 1.4)));
    return time => {
      const r = Math.max(0.01, z.size); group.position.set(z.x, z.y + 1, 0); core.scale.setScalar(2 + r * 1.6); core.material.opacity = 0.6;
      rippleForcefield(field, 20 + z.t % 40, 999); field.scale.setScalar(r / z.s.r); hoops.forEach((h, i) => { h.scale.setScalar(r * (0.72 + i * 0.13)); h.rotation.set(time * (1.4 + i), time * (1.1 - i * 0.5), i); });
      for (let i = 0; i < 4; i++) { const a = Math.random() * 6.3; effects.addBit("star", V(z.x + Math.cos(a) * r, z.y + 1 + Math.sin(a) * r, between(-0.5, 0.8)), V(-Math.sin(a) * 5, Math.cos(a) * 5, 0), RAINBOW, between(0.08, 0.2), 0.5, 0); }
    };
  },
  // ----- Waterworks! Two fountains of tears, a growing puddle, and sobs you can see -----
  tears(group, z) {
    const water = clear("#8fdcff", 0.72, { side: THREE.DoubleSide, rim: 1.8 }), jets = [-1, 1].flatMap(s => [[1.7, 1.0], [2.9, 1.5]].map(([out, up]) => addMesh(group, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(s * 0.2, 1.42, 0.3), V(s * out * 0.6, 1.5 + up * 1.3, 0.45), V(s * out, 0, 0.5)), 26, 0.06, 8), water)));
    const puddle = addMesh(group, new THREE.CylinderGeometry(1, 1, 0.05, 48), clear("#7fd4ff", 0.6)), rings = [0, 1, 2].map(() => addMesh(group, new THREE.TorusGeometry(1, 0.03, 8, 60), new THREE.MeshBasicMaterial({ color: "#c9f1ff", transparent: true, depthWrite: false })));
    const word = new THREE.Sprite(new THREE.SpriteMaterial({ map: drawnTexture(640, 192, c => { c.font = "bold 130px 'Trebuchet MS', sans-serif"; c.textAlign = "center"; c.lineJoin = "round"; c.lineWidth = 32; c.strokeStyle = "#17477a"; c.strokeText("WAAAAH!", 320, 142); c.fillStyle = "#bdf0ff"; c.fillText("WAAAAH!", 320, 142); }), transparent: true, depthWrite: false })); group.add(word); let sobs = 0;
    return time => {
      const on = softly(z.t, 6, 16), r = Math.max(0.01, z.size), now = Math.floor(time / 0.62); group.position.set(z.x, z.y, 0);
      jets.forEach((jet, i) => { jet.visible = on > 0; jet.scale.set(on * (1 + Math.sin(time * 23 + i) * 0.05), 1 + Math.sin(time * 31 + i * 2) * 0.05, 1); }); puddle.position.y = 0.03 - z.y; puddle.scale.set(Math.max(0.01, Math.min(r, 3.4)), 1, Math.max(0.01, Math.min(r * 0.4, 1.3)));
      rings.forEach((ring, i) => { const k = (time * 1.1 + i / 3) % 1; ring.position.set(0, 1.2, 0); ring.scale.setScalar(Math.max(0.01, k * r)); ring.material.opacity = on * (1 - k) * 0.9; });
      const pop = 1 + Math.sin(time * 26) * 0.06; word.position.set(Math.sin(time * 40) * 0.03, 2.75, 0.6); word.scale.set(2.9 * pop * on, 0.87 * pop * on, 1);
      if (on > 0) { view.shake = Math.max(view.shake, 0.35); for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; effects.addBit("puff", V(z.x + s * 0.22, z.y + 1.45, 0.35), V(s * between(1.5, 6), between(2, 6), between(0, 1)), WATER, between(0.05, 0.10), 0.9, 13); } if (now !== sobs) { sobs = now; SOUNDS.wail(); } }
    };
  },
  // ----- Things landing one after another -----
  rain(group, z) {
    const wide = z.s.wide, magic = z.kind === "phoenix", drops = z.drops.map((d, i) => {
      const line = addMesh(group, new THREE.PlaneGeometry(wide * 2, 14).translate(0, 7, 0), new THREE.MeshBasicMaterial({ color: magic ? "#ffa726" : "#ff5f7a", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), [d.x, 0, -0.4]); let thing;
      if (magic) { thing = new THREE.Group(); const gold = glowing("#ffb74d", 1.6); addMesh(thing, new THREE.TorusGeometry(wide * 1.25, 0.09, 8, 36).rotateX(1.2), gold, [0, 7.2, 0]); addMesh(thing, new THREE.TorusGeometry(wide, 0.035, 6, 5).rotateX(1.2), gold, [0, 7.2, 0]); thing.beam = addMesh(thing, cylinder(wide * 0.8, 7.2, 18).translate(0, 3.6, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffcf80").multiplyScalar(1.4), transparent: true, opacity: 0.8, depthWrite: false })); thing.beam.visible = false; }
      else thing = makeBlock(1.5, true);
      thing.position.x = d.x; group.add(thing); thing.visible = false; return { d, line, thing };
    });
    return time => drops.forEach(({ d, line, thing }, i) => {
      const t = z.t - d.at; line.material.opacity = t > -24 && t < 0 ? 0.10 + 0.22 * softly(t, -24, 0) : 0;
      thing.visible = t > (magic ? -20 : -10) && t < 34;
      if (magic) { const open = softly(t, -20, -6) * (1 - softly(t, 14, 24)); thing.beam.visible = t >= 0 && t < 13; thing.beam.scale.x = thing.beam.scale.z = Math.max(0.01, Math.sin(limit(t / 13, 0, 1) * Math.PI)); for (const ring of thing.children) if (ring !== thing.beam) ring.scale.setScalar(Math.max(0.01, open)); }
      else { const y = t < 0 ? 9 * (t / -10) ** 1 : Math.abs(Math.sin(t * 0.2)) * 1.1 * Math.max(0, 1 - t / 30); thing.position.y = y; thing.rotation.z = (i % 2 ? 1 : -1) * (t < 0 ? t * 0.03 : 0); thing.scale.setScalar(1 - softly(t, 26, 34) * 0.99); }
      if (t === 0) { effects.shockwave(V(d.x, 0.4, 0), 2.6, magic ? "#ffa726" : "#7fb0ff"); effects.burst("star", V(d.x, 0.3, 0), 20, 8, magic ? MAGIC : BLOCKS, 0.13, 0.5, 9); effects.ringDust(V(d.x, 0.1, 0), 1.6); view.shake = Math.max(view.shake, 0.9); SOUNDS.thud(); }
    });
  },
  // ----- Round and round and down you go -----
  vortex(group, z) {
    const body = new THREE.Group(); group.add(body);
    if (z.kind === "unclePoop") {
      const white = toyMaterial("#ffffff", { roughness: 0.12, rim: 0.8, side: THREE.DoubleSide }); addMesh(body, turned([[0.8, -1.6], [0.75, -0.9], [0.9, -0.4], [1.5, 0.3], [1.75, 0.95], [1.85, 1.0], [1.85, 1.15], [1.6, 1.18], [1.45, 0.95], [1.0, 0.15], [0, -0.1]], 40), white, [0, 0, 0], true); addMesh(body, roundBox(3.1, 2.6, 0.9, 0.25), white, [0, 2.0, -1.9], true); addMesh(body, roundBox(3.3, 0.3, 1.1, 0.12), white, [0, 3.35, -1.9], true); addMesh(body, cylinder(0.09, 0.8, 10).rotateZ(Math.PI / 2), toyMaterial("#ffc62e", { roughness: 0.2, metalness: 0.4 }), [-1.2, 2.8, -1.35]);
    } else {
      const glass = clear("#cfe8ff", 0.26, { side: THREE.DoubleSide, rim: 2 }), dark = toyMaterial("#8b5cf6", { roughness: 0.3, rim: 0.7 }); addMesh(body, turned([[1.15, 0.4], [1.3, 0.6], [1.75, 4.0], [1.82, 4.0], [1.82, 4.1]], 36), glass); addMesh(body, turned([[0, -0.9], [1.7, -0.9], [1.6, 0.1], [1.2, 0.45], [0, 0.45]], 36), dark, [0, 0, 0], true); for (const [x, color] of [[-0.55, "#ff5f7a"], [0, "#ffe066"], [0.55, "#7dff9a"]]) addMesh(body, cylinder(0.15, 0.12, 14).rotateX(Math.PI / 2), glowing(color, 1.1), [x, -0.35, 1.66]);
      const blades = new THREE.Group(); body.add(blades); body.blades = blades; for (const a of [0, Math.PI / 2]) { const b = addMesh(blades, roundBox(1.9, 0.07, 0.28, 0.02), toyMaterial("#eef3fa", { roughness: 0.1, metalness: 0.5 }), [0, 0.6, 0]); b.rotation.set(0.3, a, 0); }
    }
    const swirl = drawnTexture(256, 256, c => { const colors = z.kind === "unclePoop" ? ["#4fc3f7", "#d8f6ff", "#2f8fd4"] : SWIRL; c.fillStyle = colors[0]; c.fillRect(0, 0, 256, 256); c.lineWidth = 17; for (let k = 0; k < 4; k++) { c.strokeStyle = colors[1 + k % 2]; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = k * Math.PI / 2 + i * 0.16, r = 126 * (1 - i / 42); c.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.stroke(); } }), top = z.kind === "unclePoop" ? 1.42 : 1.3;
    const pool = addMesh(body, turned([[0.05, 0], [0.4, 0.22], [1, 0.42]], 36).scale(top, 1, top), new THREE.MeshBasicMaterial({ map: swirl, side: THREE.DoubleSide }), [0, z.kind === "unclePoop" ? 0.55 : 0.75, 0]); { const p = pool.geometry.attributes.position, uv = pool.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / top / 2, 0.5 + p.getZ(i) / top / 2); }
    return time => {
      const up = softly(z.t, 0, 18); group.position.set(z.x, z.y - 4.2 * (1 - up), -0.55); body.rotation.z = Math.sin(time * 40) * 0.012 * up; pool.rotation.y = -time * 9; if (body.blades) body.blades.rotation.y = time * 40;
      const colors = z.kind === "unclePoop" ? WATER : SWIRL; for (let i = 0; i < 3; i++) { const a = Math.random() * 6.3, r = between(1.5, z.s.reach * 0.7); effects.addBit("star", V(z.x + Math.cos(a) * r, z.y + between(0.4, 3), Math.sin(a) * 1.2), V(-Math.cos(a) * r * 2.2, 0.6, 0), colors, between(0.06, 0.13), 0.45, 0); }
      if (z.t % 10 === 0) (z.kind === "unclePoop" ? SOUNDS.flush : SOUNDS.blender)();
    };
  },
  // ----- Look up! -----
  meteor(group, z) {
    const thing = new THREE.Group(); group.add(thing); let high = 0;
    if (z.kind === "poopiest") { const cob = makeCorn(); cob.scale.setScalar(6.4); cob.rotation.z = -Math.PI / 2; thing.add(cob); high = 1.8; const crown = makeCrown(); crown.position.y = 3.7; thing.add(crown); }
    else if (z.kind === "pooperton") { const silk = toyMaterial("#24222c", { roughness: 0.25, rim: 1, rimColor: "#a9a6d6", side: THREE.DoubleSide }); addMesh(thing, turned([[2.3, 0.1], [2.35, 0.2], [2.2, 0.28], [1.45, 0.25], [1.4, 0.5], [1.5, 3.0], [1.4, 3.15], [0, 3.2]], 44), silk, [0, 0, 0], true); addMesh(thing, turned([[1.42, 0.32], [1.47, 0.32], [1.48, 0.95], [1.43, 0.95]], 44), toyMaterial("#d92b3a", { roughness: 0.3 })); }
    else { // a full moon, in polka-dot underpants
      addMesh(thing, moonShape(), toyMaterial("#ffffff", { vertexColors: true, roughness: 0.5, rim: 1, rimColor: "#fff6c9", emissive: "#fff0b0", emissiveIntensity: 0.18 }), [0, 1.2, 0], true); const shine = effects.makeGlow("#fff0a8", 9); shine.position.set(0, 1.2, -1.4); shine.material.opacity = 0.7; thing.add(shine); }
    thing.children.forEach(c => { if (high && c.isMesh) c.position.y = high; });
    // The target on the floor. If you're standing on it: don't
    const mark = new THREE.Group(); group.add(mark); const red = new THREE.MeshBasicMaterial({ color: "#ff3355", transparent: true, opacity: 0.85, depthWrite: false }); for (const r of [1, 0.6]) addMesh(mark, new THREE.TorusGeometry(z.s.wide * r, 0.06, 6, 40).rotateX(Math.PI / 2), red); let landed = false;
    return time => {
      const land = z.s.lasts - 20, drop = limit((z.t - land + 13) / 13, 0, 1) ** 2, wait = 6.4 + Math.sin(time * 5) * 0.15 + (1 - softly(z.t, 0, 18)) * 9; group.position.set(z.x, z.y, 0); thing.position.y = wait * (1 - drop);
      const squash = landed ? Math.max(0, 1 - (z.t - land) / 16) * 0.35 : 0; thing.scale.set(1 + squash, 1 - squash, 1 + squash); thing.rotation.z = drop < 1 ? Math.sin(time * 3) * 0.08 : 0; mark.visible = drop < 1; mark.scale.setScalar(1 + Math.sin(time * 14) * 0.06); mark.position.y = 0.05;
      if (drop >= 1 && !landed) { landed = true; view.shake = 3; SOUNDS.slam(); SOUNDS.out(); effects.shockwave(V(z.x, z.y + 0.6, 0), 6, "#ffffff"); effects.ringDust(V(z.x, z.y + 0.1, 0), 3); effects.burst("star", V(z.x, z.y + 0.5, 0), 50, 12, { poopiest: CORN, pooperton: ["#d92b3a", "#ffffff", "#ffd98a"], butt: ["#fff0a8", "#ff5f8a", "#ffffff"] }[z.kind], 0.16, 0.8, 8); }
    };
  },
  // ----- Bees? BEES! -----
  swarm(group, z) {
    const many = 26, ballShape = new THREE.SphereGeometry(1, 12, 9), bodies = crowd(group, ballShape.clone().scale(1.4, 1, 1), toyMaterial("#ffc928", { roughness: 0.4, rim: 0.8 }), many), bands = crowd(group, new THREE.TorusGeometry(0.93, 0.24, 6, 14).rotateY(Math.PI / 2), toyMaterial("#2a1c10"), many), heads = crowd(group, ballShape, toyMaterial("#2a1c10", { roughness: 0.4 }), many), wings = crowd(group, ballShape.clone().scale(0.7, 0.16, 2.1), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55, depthWrite: false }), many);
    return time => { const wide = 1.25 - 0.4 * softly(z.t, 0, 30); for (let i = 0; i < many; i++) { const a = time * (5 + i % 5) + i * 2.4, b = time * (3 + i % 3) + i, r = wide * (0.35 + (i % 7) / 8), x = z.x + Math.cos(a) * r, y = z.y + Math.sin(b) * r * 0.8, deep = Math.sin(a) * r, s = 0.12 + (i % 3) * 0.02; bodies.place(i, x, y, deep, s); bands.place(i, x, y, deep, s * 1.02); heads.place(i, x - Math.sign(Math.sin(a)) * s * 1.5, y, deep, s * 0.62); wings.place(i, x, y + s, deep, s * (0.8 + Math.sin(time * 70 + i) * 0.3)); } if (Math.random() < 0.4) effects.addBit("star", V(z.x + between(-1, 1), z.y + between(-0.8, 0.8), 0.5), V(0, 0, 0), BUZZ, 0.09, 0.4, 0); if (z.t % 26 === 0) SOUNDS.beeLift(); };
  },
  // ----- WOOF -----
  beam(group, z) {
    const long = z.s.long, arcs = [...Array(9)].map((_, i) => addMesh(group, new THREE.TorusGeometry(1, 0.075, 8, 30, 2.3).rotateZ(-1.15), new THREE.MeshBasicMaterial({ color: new THREE.Color(WOOF[i % 3]).multiplyScalar(1.4), transparent: true, depthWrite: false }))), word = new THREE.Sprite(new THREE.SpriteMaterial({ map: drawnTexture(512, 192, c => { c.font = "bold 150px 'Trebuchet MS', sans-serif"; c.textAlign = "center"; c.lineJoin = "round"; c.lineWidth = 34; c.strokeStyle = "#3a1360"; c.strokeText("WOOF!", 256, 150); c.fillStyle = "#ffe066"; c.fillText("WOOF!", 256, 150); }), transparent: true, depthWrite: false })); group.add(word); group.scale.x = z.way; group.position.set(z.x, z.y + 1, 0.2);
    return time => { const t = z.t, on = softly(t, 6, 12) * (1 - softly(t, z.s.lasts - 8, z.s.lasts)); arcs.forEach((arc, i) => { const k = ((time * 2.6 + i / 9) % 1); arc.position.x = 0.5 + k * long; arc.scale.set(0.5 + k * 0.7, z.s.high * (0.5 + k * 0.6), 1); arc.material.opacity = on * Math.min(1, (1 - k) * 4); }); const pop = 1 + Math.sin(time * 34) * 0.08; word.position.set(2.2 + softly(t, 8, 40) * 0.8, 1.9, 0.8); word.scale.set(3.4 * pop, 1.28 * pop, 1); word.material.opacity = on; if (on > 0.5) view.shake = Math.max(view.shake, 0.8); if (t === 11 || t === 26 || t === 41) SOUNDS.megaWoof(); };
  },
  // ----- Too fast to see -----
  zoom(group, z) {
    const flame = new THREE.Group(); group.add(flame); const streaks = [0, 1, 2, 3, 4].map(i => addMesh(flame, new THREE.PlaneGeometry(5 + i % 3, 0.16).translate(-3, 0, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(["#ffc27a", "#ffffff", "#ff7a5c"][i % 3]).multiplyScalar(1.2), transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide }), [0, 0.15 + i * 0.28, 0.35]));
    return time => { flame.visible = z.t >= 16; flame.position.set(z.x, z.y, 0); flame.scale.x = z.way * (0.8 + Math.sin(time * 50) * 0.2); if (!flame.visible) return; for (let i = 0; i < 4; i++) effects.addBit(i % 2 ? "puff" : "star", V(z.x - z.way * between(0.2, 1), z.y + between(0, 1.1), between(-0.3, 0.3)), V(-z.way * 3, between(0, 1.5), 0), i % 2 ? DUST : HOWL, between(0.08, 0.18), 0.4, 0); if (z.t % 14 === 0) SOUNDS.lickChase(); };
  },
  // ----- Hair. Everywhere. -----
  flood(group, z) {
    const lock = hairLock(), many = 110, hair = crowd(group, lock, toyMaterial(WHISKERS[0], { matte: true, rim: 1, rimColor: "#e0a070" }), many), spots = [...Array(many)].map((_, i) => ({ at: (i + 0.5) / many * 2 - 1, z: ((i * 7) % 5 - 2) * 0.5, tall: 0.8 + (i * 13 % 7) / 9 })); hair.mesh.castShadow = true; const half = match.stage.half, most = half + 0.4;
    return time => { const size = z.size, gone = softly(z.t, z.s.lasts - 14, z.s.lasts), middle = limit(z.x, size - most, most - size); spots.forEach((s, i) => { const x = s.at * (most + 0.2), in_ = limit((size - Math.abs(x - middle)) * 1.6, 0, 1) * (1 - gone); hair.place(i, x + Math.sin(time * 9 + i) * 0.07, -0.25, s.z, Math.max(0.001, in_ * 1.05), s.tall * (1 + Math.sin(time * 11 + i * 1.7) * 0.16)); }); if (z.t % 12 === 0) SOUNDS.scuttleSnatch(); };
  },
  // ----- From one side to the other -----
  sweep(group, z) {
    if (z.kind === "bumblebee") {
      const water = addMesh(group, bigWave(), clear("#2f9fe8", 0.86, { roughness: 0.08, rim: 1.2, rimColor: "#bff3ff", depthWrite: true })); water.scale.x = z.way; const foam = crowd(group, new THREE.SphereGeometry(1, 12, 9), toyMaterial("#ffffff", { matte: true, rim: 0.6, rimColor: "#9fe6ff" }), 40);
      return time => { group.position.set(z.x, -6 * (1 - softly(z.t, 0, 14)), 0); water.scale.y = 1 + Math.sin(time * 7) * 0.03; for (let i = 0; i < 40; i++) { const top = i < 26; foam.place(i, z.way * (top ? 0.75 + Math.sin(i * 5) * 0.35 : 0.4 + (i % 4) * 0.35), top ? 4.1 + Math.cos(i * 3) * 0.35 + Math.sin(time * 9 + i) * 0.1 : 0.15 + Math.sin(time * 12 + i) * 0.12, -2.1 + (i % 13) * 0.35, 0.20 + (i % 4) * 0.07); } for (let i = 0; i < 3; i++) effects.addBit("star", V(z.x + z.way * between(0.3, 1.5), between(0.2, 4.6), between(-1, 1.4)), V(z.way * 4, between(1, 4), 0), WATER, between(0.08, 0.2), 0.5, 9); if (z.t % 24 === 1) SOUNDS.sploosh(); view.shake = Math.max(view.shake, 0.35); };
    }
    const many = 14, body = crowd(group, cookieShapes().plain, toyMaterial("#f2a585", { matte: true, rim: 0.8, rimColor: "#ffd9a0" }), many), eye = new THREE.SphereGeometry(0.055, 8, 6), icing = crowd(group, eye, dull(COOKIE[3]), many * 2), buttons = crowd(group, eye, dull(COOKIE[2]), many * 2); body.mesh.castShadow = true; body.mesh.rotation.y = 0;
    return time => { group.position.x = z.x; for (let i = 0; i < many; i++) { const s = 0.72 + (i % 3) * 0.10, x = ((i % 5) - 2) * 0.72 + Math.sin(i * 9) * 0.2, deep = (Math.floor(i / 5) - 1) * 0.95, hop = Math.abs(Math.sin(time * 13 + i * 1.3)) * 0.42; body.place(i, x, hop, deep, s); for (const k of [0, 1]) { icing.place(i * 2 + k, x + (k ? 0.12 : -0.12) * s, hop + 1.47 * s, deep + 0.17 * s, s); buttons.place(i * 2 + k, x, hop + (0.8 + k * 0.2) * s, deep + 0.13 * s, s * 0.8); } } effects.runDust(V(z.x - z.way * between(-1, 1.6), 0.08, between(-0.5, 0.8)), z.way); if (z.t % 9 === 0) SOUNDS.cookieRun(); };
  },
  // ----- This won't hurt a bit. It'll hurt a lot -----
  vacuum(group, z) {
    const purple = toyMaterial("#8b5cf6", { roughness: 0.2, rim: 0.9 }), silver = toyMaterial("#dfe7ef", { roughness: 0.15, metalness: 0.4 }), dark = toyMaterial("#241a40", { rim: 0, side: THREE.DoubleSide }), machine = new THREE.Group(); group.add(machine); group.position.set(z.x, z.y, -0.75); group.scale.x = z.way;
    addMesh(machine, sculpt([ball("x", [-1.7, 1.15, -0.3], [1.15, 1.05, 0.95]), ball("x", [-1.2, 0.8, -0.3], [0.9, 0.7, 0.8], { melt: 0.2 })], { detail: 0.11 }), purple, [0, 0, 0], true); for (const s of [-1, 1]) addMesh(machine, cylinder(0.55, 0.25, 24).rotateX(Math.PI / 2), silver, [-1.9, 0.5, -0.3 + s * 0.9], true); addMesh(machine, pipeThrough([[-1.6, 2.0, -0.3], [-1.3, 2.9, -0.2], [-0.4, 2.8, 0], [0.1, 1.7, 0.2]], 0.24, 30, 12), silver, [0, 0, 0], true); const mouth = addMesh(machine, turned([[0.24, 0], [0.34, 0.5], [0.95, 1.25], [1.02, 1.25], [1.02, 1.35], [0.9, 1.35]], 28).rotateZ(-Math.PI / 2), purple, [-0.1, 1.2, 0.3], true); mouth.material.side = THREE.DoubleSide; addMesh(machine, new THREE.CircleGeometry(0.8, 24).rotateY(Math.PI / 2), dark, [0.85, 1.2, 0.3]); for (const s of [0, 1, 2]) addMesh(machine, new THREE.SphereGeometry(0.12, 12, 8), glowing(["#ff5f7a", "#ffe066", "#7dff9a"][s], 1.2), [-1.95 + s * 0.34, 1.75, 0.5]);
    const rings = [...Array(7)].map(() => addMesh(group, new THREE.TorusGeometry(1, 0.03, 6, 30).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#d8fff8", transparent: true, depthWrite: false })));
    return time => { const on = softly(z.t, 0, 14); machine.scale.setScalar(Math.max(0.01, on)); machine.rotation.z = Math.sin(time * 45) * 0.015; rings.forEach((ring, i) => { const k = (time * 1.7 + i / 7) % 1; ring.position.set(1.2 + (1 - k) * (z.s.long - 1), 1.2, 0.4); ring.scale.setScalar(0.6 + (1 - k) * 1.5); ring.material.opacity = on * Math.min(k, 1 - k) * 1.5; }); for (let i = 0; i < 3; i++) { const far = between(2, z.s.long); effects.addBit("star", V(z.x + z.way * far, z.y + between(0.1, 2.8), between(-0.4, 0.8)), V(-z.way * far * 2.6, 0, 0), SPARKLE, between(0.05, 0.13), 0.4, 0); } if (z.t % 16 === 0) SOUNDS.vacuumCharge(); };
  }
};
function makeCrown() { const gold = toyMaterial("#ffc62e", { roughness: 0.18, metalness: 0.35, rim: 0.9 }), crown = new THREE.Group(); addMesh(crown, cylinder(0.75, 0.4, 28, 0.65), gold); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; addMesh(crown, new THREE.ConeGeometry(0.24, 0.7, 10), gold, [Math.cos(a) * 0.62, 0.45, Math.sin(a) * 0.62]); addMesh(crown, new THREE.SphereGeometry(0.11, 10, 8), glowing("#ff5f7a", 1), [Math.cos(a) * 0.62, 0.85, Math.sin(a) * 0.62]); } return crown; }

// Shows whatever smash is going on: the showing off, the danger, and then the movie
class FinalShow {
  constructor(scene) {
    this.scene = scene; this.now = null; this.leaving = []; this.time = 0; this.dark = 0; this.film = null; this.movie = null; this.wallpapers = {};
    const rays = drawnTexture(512, 512, c => { c.translate(256, 256); for (let i = 0; i < 18; i++) { c.rotate(Math.PI / 9); const g = c.createRadialGradient(0, 0, 20, 0, 0, 250); g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 256, -0.075, 0.075); c.fill(); } });
    this.curtain = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false, fog: false })); this.rays = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: rays, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    // The black bars of a movie, and white flashes between shots. It sits right on the lens
    this.lens = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, transparent: true, uniforms: { bars: { value: 0 }, flash: { value: 0 }, color: { value: new THREE.Color("#ffffff") } },
      vertexShader: "varying float high; void main() { high = position.y; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "uniform float bars, flash; uniform vec3 color; varying float high; void main() { float bar = step(1.0 - bars, abs(high)); gl_FragColor = vec4(mix(color, vec3(0.02, 0.01, 0.04), bar), max(bar, flash)); }" })); this.lens.frustumCulled = false; this.lens.renderOrder = 1000; this.afterglow = 0;
    this.curtain.visible = this.rays.visible = this.lens.visible = false; scene.add(this.curtain, this.rays, this.lens);
  }
  // Runs before the fighters move, so they know where to stand
  direct(dt, match, views) {
    const z = match.smash, film = look => this.movie.actorFor(look);
    if (this.film && this.film.z !== z) { if (this.movie) this.cutToFight(match, views); this.burn(); }
    if (z && !this.film) this.film = new Movie(this.scene, z, views);            // build the set while they're showing off
    if (z && z.caught && !this.movie && this.film.target !== z.target) { this.burn(); this.film = new Movie(this.scene, z, views); }      // it hit somebody else than we thought
    if (z && z.caught && !this.movie) { this.alone(false); this.action(match); this.outside = views.filter(look => !film(look)); for (const look of this.outside) look.show(false); }
    if (this.movie) this.movie.step(z.caught, dt);
  }
  action(match) {                                        // everybody off the stage, the movie's starting
    const { film } = this, light = film.film.light; this.movie = film; document.body.classList.add("filming"); if (this.now) { this.remove(this.now.group); this.now = null; }
    this.hidden = [stage.group, ...effects.shots.flatMap(s => [s.mesh, s.field]), ...effects.splats.map(s => s.mesh)].filter(thing => thing && thing.visible); for (const thing of this.hidden) thing.visible = false; for (const show of effects.shows) show.mesh.removeFromParent(); effects.shows = []; effects.bits = [];
    film.group.visible = true; this.fog = scene.fog; scene.fog = null; this.behind = scene.background; if (film.film.back) scene.background = new THREE.Color(film.film.back); setLight(light); scene.environmentIntensity = light.room === undefined ? 0.55 : light.room;
  }
  cutToFight(match, views) {
    this.movie = null; document.body.classList.remove("filming"); for (const thing of this.hidden) thing.visible = true; this.hidden = []; effects.shows = effects.shows.filter(show => { if (show.age) show.mesh.removeFromParent(); return !show.age; }); effects.bits = effects.bits.filter(bit => bit.life === bit.full);      // keep the launch, drop the movie's leftovers
    scene.fog = this.fog; scene.background = this.behind; setLight(stage.light); scene.environmentIntensity = 0.55; camera.fov = 30; camera.updateProjectionMatrix(); for (const look of this.outside || []) look.show(true); this.outside = null; for (const actor of views) actor.takeABow(); updateCamera(9); this.afterglow = 1;
  }
  burn() { if (this.film) this.remove(this.film.group, true); this.film = null; }
  // Points the camera. false = nothing special going on
  aim(camera) {
    if (this.movie) { this.movie.aim(camera); return true; }
    if (!match || !match.smash || !(match.showing > 0)) return false;
    const z = match.smash, f = match.fighters[z.who], body = cast[f.kind].body, { from, to } = INTROS[f.kind], k = softly(1 - match.showing / (z.s.show || SMASH_SHOW), 0, 0.75), [around, high, far] = from.map((v, i) => v + (to[i] - v) * k), away = (body.top * 1.75 + 0.7) / 0.536 * far * Math.max(1, 1.2 / camera.aspect), close = limit((0.95 - far) * 2.2, 0, 1), turn = around * f.facing;
    const middle = V(f.x, f.y + body.top * (0.42 + close * 0.32), 0); camera.position.set(Math.sin(turn) * Math.cos(high), Math.sin(high), Math.cos(turn) * Math.cos(high)).multiplyScalar(away).add(middle); if (camera.position.y < f.y + 0.15) camera.position.y = f.y + 0.15; camera.lookAt(middle); camera.position.x += Math.sin(gameTime * 71) * view.shake * 0.1; view.shake *= Math.exp(-STEP * 7); view.middle.copy(middle); view.distance = away; return true;
  }
  wallpaper(kind) {
    const { back, paint } = INTROS[kind]; return this.wallpapers[kind] = this.wallpapers[kind] || (() => { const map = drawnTexture(128, 128, c => { c.fillStyle = back; c.fillRect(0, 0, 128, 128); paint(c); }); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(28, 28); return map; })();
  }
  // While someone's showing off, it's just them and their wallpaper
  alone(on, foes) { if (on) { for (const foe of foes) foe.show(false); this.solo = foes; this.set = stage.group; this.set.visible = false; } else if (this.solo) { this.set.visible = true; for (const foe of this.solo) foe.show(true); this.solo = null; } document.body.classList.toggle("filming", on || !!this.movie); }
  update(dt, match, views) {
    this.time += dt; const z = match.smash, showing = z && match.showing > 0; this.alone(!!showing, showing && views.filter((look, i) => i !== z.who)); const { lens } = this, { bars, flash, color } = lens.material.uniforms;
    // On the lens
    this.afterglow = Math.max(0, this.afterglow - dt * 4); bars.value += ((this.movie ? this.movie.bars : showing ? 0.08 : 0) - bars.value) * (this.movie ? 1 : 1 - Math.exp(-dt * 14)); flash.value = this.movie ? this.movie.flash : this.afterglow; color.value.set(this.movie ? this.movie.flashColor : "#ffffff").convertLinearToSRGB(); lens.visible = bars.value > 0.004 || flash.value > 0.01;
    if (this.movie) { for (const mesh of itemShow.seen.values()) mesh.visible = false; for (const s of effects.shots) s.mesh.visible = false; this.dark = 0; this.curtain.visible = this.rays.visible = false; return; }
    if (this.now && this.now.z !== z) { this.leaving.push({ group: this.now.group, age: 0 }); this.now = null; }
    if (z && !showing) { if (!this.now) { const group = new THREE.Group(); this.scene.add(group); this.now = { z, group, draw: FINALS[z.s.type](group, z) }; } this.now.draw(this.time); }
    this.leaving = this.leaving.filter(old => { old.age += dt; const k = 1 - old.age / 0.22; if (k > 0) { old.group.scale.setScalar(k); return true; } this.remove(old.group); return false; });
    // Behind whoever's showing off: their own wallpaper, always facing the camera
    this.dark += ((showing ? 1 : 0) - this.dark) * (1 - Math.exp(-dt * 14)); const on = this.dark > 0.02 && !!z; this.curtain.visible = this.rays.visible = on;
    if (on) {
      const f = match.fighters[z.who], look = views[z.who], map = this.wallpaper(f.kind), { drift } = INTROS[f.kind], back = camera.getWorldDirection(V(0, 0, 0)); if (this.curtain.material.map !== map) { this.curtain.material.map = map; this.curtain.material.needsUpdate = true; } map.offset.set(this.time * drift[0], this.time * drift[1]);
      const middle = V(f.x, f.y + look.body.top * 0.5, 0); this.curtain.position.copy(middle).addScaledVector(back, 3.4); this.rays.position.copy(middle).addScaledVector(back, 2.2); this.curtain.quaternion.copy(camera.quaternion); this.rays.quaternion.copy(camera.quaternion); this.rays.rotateZ(this.time * 0.7); this.rays.material.color.set(look.look.color);
      if (showing && Math.random() < 0.7) { const a = Math.random() * 6.3; effects.addBit("star", V(f.x + Math.cos(a) * 2.6, f.y + 1 + Math.sin(a) * 2.6, 0.2), V(-Math.cos(a) * 6, -Math.sin(a) * 6, 0), look.look.sparks, 0.14, 0.4, 0); }
    }
    this.curtain.material.opacity = this.dark; this.rays.material.opacity = this.dark * 0.55;
  }
  remove(group, pictures) { const kept = new Set(Object.values(smashShapes).concat(moonShape()).concat(typeof cookieParts === "object" && cookieParts ? cookieParts.plain : [])); group.removeFromParent(); group.traverse(thing => { if (pictures && thing.material && thing.material.map && thing.material.map !== effects.glowPicture) thing.material.map.dispose(); if (thing.isSprite || !thing.geometry) return; if (thing.isInstancedMesh) thing.dispose(); if (thing.material.type.startsWith("MeshBasic") && !thing.material.map) thing.material.dispose(); if (!kept.has(thing.geometry) && !thing.geometry.shared) thing.geometry.dispose(); }); }
  clear() {
    if (this.movie) { this.movie = null; document.body.classList.remove("filming"); for (const thing of this.hidden) thing.visible = true; this.hidden = []; scene.fog = stage.fog; scene.background = this.behind; setLight(stage.light); scene.environmentIntensity = 0.55; camera.fov = 30; camera.updateProjectionMatrix(); for (const view of Object.values(cast)) { const { visible } = view.pivot; view.takeABow(); view.show(visible); } } this.burn();
    if (this.now) this.remove(this.now.group); for (const old of this.leaving) this.remove(old.group); this.now = null; this.leaving = []; this.solo = null; for (const name in stagesBuilt) stagesBuilt[name].group.visible = stagesBuilt[name] === stage; document.body.classList.remove("filming"); this.dark = this.afterglow = 0; this.curtain.visible = this.rays.visible = this.lens.visible = false; this.lens.material.uniforms.bars.value = 0;
  }
}
