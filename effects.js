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
    this.scene = scene; this.bits = []; this.shots = []; this.splats = [];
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
  throwGlue(at, facing) {
    const mesh = new THREE.Mesh(this.bombShape, this.glueMaterial);
    mesh.castShadow = true; mesh.position.copy(at); this.scene.add(mesh);
    this.shots.push({ type: "glue", mesh, speed: V(facing * 9.5, 3.2, 0), age: 0, trail: 0 });
    this.burst("star", at, 8, 2, GLITTER, 0.05, 0.4, 3);
  }
  throwBolt(at, facing) {
    const mesh = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff0b8").multiplyScalar(1.5) }));
    core.scale.set(1.5, 1, 1);
    const gold = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffa726").multiplyScalar(1.6) });
    const hoops = [0.26, 0.19].map(r => new THREE.Mesh(new THREE.TorusGeometry(r, 0.016, 8, 48), gold));
    hoops.forEach((hoop, i) => { hoop.rotation.y = Math.PI / 2; hoop.position.x = facing * (i ? -0.16 : 0.03); });
    mesh.add(core, ...hoops, this.makeGlow("#ff8c1a", 1.25));
    mesh.position.copy(at); this.scene.add(mesh);
    this.shots.push({ type: "bolt", mesh, hoops, speed: V(facing * 12, 0, 0), age: 0, trail: 0 });
    this.burst("star", at, 16, 3.2, MAGIC, 0.06, 0.45, 0);
  }
  // floorAt(x) says how high the ground is, or null past the edge
  update(dt, floorAt) {
    this.shots = this.shots.filter(shot => {
      shot.age += dt; shot.trail += dt;
      const at = shot.mesh.position;
      at.addScaledVector(shot.speed, dt);
      let done = shot.age > (shot.type === "bolt" ? 0.75 : 3) || at.y < -8;
      if (shot.type === "glue") {
        shot.speed.y -= 13 * dt;
        shot.mesh.rotation.z -= dt * 9 * Math.sign(shot.speed.x); shot.mesh.rotation.x += dt * 4;
        const floor = floorAt(at.x);
        if (floor !== null && at.y < floor + 0.1 && at.y > floor - 0.6) { done = true; this.splat(V(at.x, floor, at.z)); }
      } else {
        shot.hoops.forEach((hoop, i) => hoop.scale.setScalar(1 + Math.sin(shot.age * 24 + i * 2) * 0.12));
        if (done) this.burst("star", at, 26, 3.6, MAGIC, 0.075, 0.5, 0);
      }
      while (shot.trail > 0.014) {
        shot.trail -= 0.014;
        const spot = at.clone().add(V(between(-0.08, 0.08), between(-0.1, 0.1), between(-0.1, 0.1)));
        this.addBit("star", spot, shot.speed.clone().multiplyScalar(0.12), shot.type === "bolt" ? MAGIC : GLITTER, between(0.03, 0.075), 0.4, 1);
      }
      if (done) this.scene.remove(shot.mesh);
      return !done;
    });
    this.splats = this.splats.filter(splat => {
      splat.age += dt;
      const grow = Math.min(1, splat.age / 0.16), bounce = 1 + Math.sin(Math.min(1, splat.age / 0.45) * Math.PI) * 0.18 * grow;
      const shrink = Math.min(1, Math.max(0, (2.6 - splat.age) / 0.4));
      splat.mesh.scale.set(grow * bounce * shrink + 0.001, (2.2 - 1.2 * grow) * shrink + 0.001, grow * bounce * shrink + 0.001);
      if (Math.random() < dt * 12) this.addBit("star", splat.mesh.position.clone().add(V(between(-0.5, 0.5), 0.1, between(-0.3, 0.3))), V(0, 0.5, 0), GLITTER, 0.045, 0.6, 0);
      if (splat.age > 2.6) this.scene.remove(splat.mesh);
      return splat.age <= 2.6;
    });
    this.drawBits(dt);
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
