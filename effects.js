// =====================================================================
// effects.js: GLITTER, GLUE AND MAGIC
// Bits that fly, glow and splat. Colors match ../index.html.
// =====================================================================

const GLITTER = ["#ff4fa3", "#ffe066", "#7df9ff", "#c77dff", "#ffffff"];
const MAGIC = ["#ffa726", "#ffe066", "#ff7043", "#fff3d0"];
const DUST = ["#fff6e4", "#efe2c8"];
const pick = list => list[Math.floor(Math.random() * list.length)];
const between = (a, b) => a + Math.random() * (b - a);

class Effects {
  constructor(scene) {
    this.scene = scene; this.bits = []; this.shots = []; this.splats = []; this.shows = [];
    this.ringShape = new THREE.RingGeometry(0.86, 1, 48);
    // Two shapes of bits, each drawn all at once so hundreds stay fast
    const star = new THREE.Shape();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, r = i % 2 ? 0.32 : 1;
      star[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    this.kinds = {
      star: this.makeKind(new THREE.ShapeGeometry(star), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 400),
      puff: this.makeKind(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ roughness: 1, transparent: true, opacity: 0.42, depthWrite: false }), 120)
    };
    this.glowPicture = drawnTexture(128, 128, c => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.3, "rgba(255,255,255,0.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    });
    this.glueMaterial = toyMaterial("#ff4fa3", { roughness: 0.14, rim: 0.8, rimColor: "#ffd6ec" });
    this.bombShape = sculpt([ball("x", [0, 0, 0], 0.13), ball("x", [0.07, 0.06, 0.03], 0.07, { melt: 0.05 }),
      ball("x", [-0.06, -0.05, 0.06], 0.075, { melt: 0.05 })], { detail: 0.018 });
    const drops = [ball("x", [0, 0, 0], [0.42, 0.075, 0.36])];
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + Math.sin(i * 7) * 0.2, r = 0.36 + Math.abs(Math.sin(i * 5.3)) * 0.22;
      drops.push(ball("x", [Math.cos(a) * r, 0, Math.sin(a) * r * 0.8], [0.12, 0.06, 0.11], { melt: 0.12 }));
    }
    this.splatShape = sculpt(drops, { detail: 0.026 });
  }
  makeKind(geometry, material, most) {
    const mesh = new THREE.InstancedMesh(geometry, material, most);
    mesh.setColorAt(0, new THREE.Color());
    mesh.count = 0; mesh.frustumCulled = false;
    this.scene.add(mesh);
    return { mesh, most };
  }
  makeGlow(color, size) {
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowPicture, color, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.scale.setScalar(size);
    return glow;
  }
  addBit(kind, at, speed, colors, size, life, gravity = 5) {
    if (this.bits.length > 500) this.bits.shift();
    this.bits.push({ kind, at: at.clone(), speed, color: new THREE.Color(pick(colors)), size, life, full: life, gravity,
      turn: new THREE.Euler(between(-0.6, 0.6), between(-0.6, 0.6), between(0, 6)), spin: between(-9, 9) });
  }
  burst(kind, at, count, power, colors, size, life, gravity) {
    for (let i = 0; i < count; i++) {
      const away = V(between(-1, 1), between(-0.5, 1), between(-1, 1)).normalize().multiplyScalar(between(0.3, 1) * power);
      this.addBit(kind, at, away, colors, size * between(0.6, 1.3), life * between(0.6, 1.2), gravity);
    }
  }
  runDust(at, facing) {
    for (let i = 0; i < 4; i++) this.addBit("puff", at, V(-facing * between(0.3, 1.5), between(0.1, 0.7), between(-0.5, 0.5)), DUST, between(0.035, 0.075), between(0.25, 0.4), 0.3);
  }
  ringDust(at, power = 1) {              // landing and jumping
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; this.addBit("puff", at, V(Math.cos(a) * 2.2 * power, between(0.1, 0.5), Math.sin(a) * 1.2 * power), DUST, between(0.05, 0.09), 0.35, 0.2); }
  }

  // ----- Impacts -----
  // power: 0 = a tap, 1 = huge
  hit(at, power, colors) {
    this.flash(at, 0.9 + power * 2.2, "#fff4c8", 0.12 + power * 0.08);
    this.burst("star", at, Math.round(8 + power * 26), 4 + power * 8, colors, 0.07 + power * 0.06, 0.35 + power * 0.25, 4);
    if (power > 0.35) this.shockwave(at, 1.2 + power * 2, "#ffffff");
  }
  flash(at, size, color, life) {
    const glow = this.makeGlow(color, size);
    glow.position.copy(at); glow.position.z += 0.5; this.scene.add(glow);
    this.shows.push({ mesh: glow, age: 0, life, draw: (m, t) => { m.scale.setScalar(size * (0.5 + t * 0.7)); m.material.opacity = 1 - t; } });
  }
  shockwave(at, size, color) {
    const mesh = new THREE.Mesh(this.ringShape, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    mesh.position.copy(at); mesh.position.z += 0.45; this.scene.add(mesh);
    this.shows.push({ mesh, age: 0, life: 0.3, draw: (m, t) => { m.scale.setScalar(0.2 + size * (1 - (1 - t) ** 3)); m.material.opacity = 0.75 * (1 - t); } });
  }
  // The streak behind a punch or kick. It follows the fighter.
  swoosh(group, [x, y, size, from, to], facing, color, strength) {
    const parts = 28, spots = [], fades = [], order = [];
    for (let i = 0; i <= parts; i++) {
      const t = i / parts, a = (from + (to - from) * t) * Math.PI / 180, thick = Math.sin(t * Math.PI * 0.85 + 0.15) * 0.46;
      for (const r of [size, size * (1 - thick)]) { spots.push(Math.cos(a) * r * facing, Math.sin(a) * r, 0); fades.push(1, 1, 1, r === size ? 0.25 + 0.75 * t : 0); }
      if (i < parts) order.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
    shape.setAttribute("color", new THREE.Float32BufferAttribute(fades, 4));
    shape.setIndex(order);
    const mesh = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    mesh.position.set(x * facing, y, 0.3); group.add(mesh);
    this.shows.push({ mesh, age: 0, life: 0.24, shape, draw: (m, t) => { m.material.opacity = 1 - t * t * t; m.scale.setScalar((1 + strength * 0.2) * (0.92 + t * 0.12)); } });
  }
  // The big blast when someone flies off the screen
  outBlast(at, colors) {
    const inward = V(-at.x, 2 - at.y, 0).normalize();
    for (let i = 0; i < 90; i++) {
      const away = inward.clone().multiplyScalar(between(6, 26)).add(V(between(-3, 3), between(-3, 3), between(-2, 2)));
      this.addBit("star", at, away, colors, between(0.12, 0.32), between(0.5, 1.1), 0);
    }
    this.flash(at, 9, colors[0], 0.35); this.shockwave(at, 5, colors[0]); this.shockwave(at, 8, "#ffffff");
  }

  // ----- Glue bombs and bolts -----
  // The rules (fight.js) move them. This only dresses them up.
  addShot(shot) {
    const facing = Math.sign(shot.vx);
    let mesh, hoops = [];
    if (shot.type === "glueBomb") {
      mesh = new THREE.Mesh(this.bombShape, this.glueMaterial); mesh.castShadow = true;
    } else {
      mesh = new THREE.Group();
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff0b8").multiplyScalar(1.5) }));
      core.scale.set(1.5, 1, 1);
      const gold = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffa726").multiplyScalar(1.6) });
      hoops = [0.26, 0.19].map(r => new THREE.Mesh(new THREE.TorusGeometry(r, 0.016, 8, 32), gold));
      hoops.forEach((hoop, i) => { hoop.rotation.y = Math.PI / 2; hoop.position.x = facing * (i ? -0.16 : 0.03); });
      mesh.add(core, ...hoops, this.makeGlow("#ff8c1a", 1.25));
    }
    mesh.position.set(shot.x, shot.y, 0); this.scene.add(mesh);
    this.shots.push({ shot, mesh, hoops, trail: 0 });
    this.burst("star", mesh.position, 12, 3, shot.type === "glueBomb" ? GLITTER : MAGIC, 0.055, 0.42, 1);
  }
  update(dt) {
    this.shots = this.shots.filter(seen => {
      const { shot, mesh, hoops } = seen, glue = shot.type === "glueBomb", at = mesh.position;
      at.set(shot.x, shot.y, 0);
      if (glue) { mesh.rotation.z -= dt * 9 * Math.sign(shot.vx); mesh.rotation.x += dt * 4; }
      hoops.forEach((hoop, i) => hoop.scale.setScalar(1 + Math.sin(shot.age * 0.4 + i * 2) * 0.12));
      seen.trail += dt;
      while (seen.trail > 0.02) {
        seen.trail -= 0.02;
        this.addBit("star", at.clone().add(V(between(-0.08, 0.08), between(-0.1, 0.1), between(-0.1, 0.1))), V(shot.vx * 0.12, 0, 0), glue ? GLITTER : MAGIC, between(0.03, 0.075), 0.4, 1);
      }
      if (!shot.done) return true;
      if (shot.done === "floor") this.splat(at.clone());
      else this.burst("star", at, 24, 3.6, glue ? GLITTER : MAGIC, 0.075, 0.5, 2);
      this.scene.remove(mesh);
      return false;
    });
    this.shows = this.shows.filter(show => {
      show.age += dt;
      if (show.age < show.life) { show.draw(show.mesh, show.age / show.life); return true; }
      show.mesh.removeFromParent(); show.mesh.material.dispose(); if (show.shape) show.shape.dispose();
      return false;
    });
    this.splats = this.splats.filter(splat => {
      splat.age += dt;
      const grow = Math.min(1, splat.age / 0.16), bounce = 1 + Math.sin(Math.min(1, splat.age / 0.45) * Math.PI) * 0.18 * grow;
      const shrink = Math.min(1, Math.max(0, (1.6 - splat.age) / 0.4));
      splat.mesh.scale.set(grow * bounce * shrink + 0.001, (2.2 - 1.2 * grow) * shrink + 0.001, grow * bounce * shrink + 0.001);
      if (splat.age > 1.6) this.scene.remove(splat.mesh);
      return splat.age <= 1.6;
    });
    this.drawBits(dt);
  }
  clear() {
    for (const thing of [...this.shots, ...this.splats, ...this.shows]) thing.mesh.removeFromParent();
    this.shots = []; this.splats = []; this.shows = []; this.bits = [];
  }
  splat(at) {
    const mesh = new THREE.Mesh(this.splatShape, this.glueMaterial);
    mesh.position.copy(at); mesh.receiveShadow = true; mesh.scale.setScalar(0.01); this.scene.add(mesh);
    this.splats.push({ mesh, age: 0 });
    this.burst("star", at.clone().add(V(0, 0.15, 0)), 46, 5, GLITTER, 0.075, 0.8, 7);
  }
  drawBits(dt) {
    const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), size = V(1, 1, 1), used = { star: 0, puff: 0 };
    this.bits = this.bits.filter(bit => {
      bit.life -= dt; bit.speed.y -= bit.gravity * dt; bit.speed.multiplyScalar(1 - 1.6 * dt);
      bit.at.addScaledVector(bit.speed, dt); bit.turn.z += bit.spin * dt;
      const { mesh, most } = this.kinds[bit.kind], i = used[bit.kind];
      if (bit.life <= 0 || i >= most) return bit.life > 0;
      const t = bit.life / bit.full;
      size.setScalar(bit.size * (bit.kind === "puff" ? (1.6 - t) * Math.min(1, t * 2.5) : Math.min(1, t * 2)));
      mesh.setMatrixAt(i, matrix.compose(bit.at, turn.setFromEuler(bit.turn), size));
      mesh.setColorAt(i, bit.color);
      used[bit.kind]++;
      return true;
    });
    for (const kind in this.kinds) {
      const { mesh } = this.kinds[kind];
      mesh.count = used[kind]; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    }
  }
}
