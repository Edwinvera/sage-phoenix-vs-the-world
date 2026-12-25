// =====================================================================
// coachwood.js: THE FIRST STAGE
// A grassy island floating over the hills of Coachwood, in the great
// country of Las Vegas. That's why there are red-rock mountains far away.
// The top of the island is y = 0.
// Everything here is matte and low on triangles, to stay fast on older laptops.
// =====================================================================

const STAGE_HALF_WIDTH = 7.6;     // how far left and right you can walk
const FLOATING_PLATFORMS = [{ x: -4.1, y: 2.5 }, { x: 4.1, y: 2.5 }, { x: 0, y: 4.7 }];

function floorHeight(x) { return Math.abs(x) <= STAGE_HALF_WIDTH + 0.3 ? 0 : null; }

function seededRandom(seed) {   // the same "random" garden every time
  return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
}

// Put many copies of a shape in the scene in one go
function scatter(scene, geometry, material, spots, colors) {
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
  const dummy = new THREE.Object3D();
  spots.forEach((s, i) => {
    dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(s.tilt || 0, s.turn || 0, s.lean || 0);
    dummy.scale.set(s.size, s.size * (s.tall || 1), s.size); dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    if (colors) mesh.setColorAt(i, new THREE.Color(colors[i % colors.length]));
  });
  scene.add(mesh);
  return mesh;
}

function buildCoachwood(scene) {
  const random = seededRandom(77), range = (a, b) => a + random() * (b - a);

  // ----- Sky -----
  const skyShape = new THREE.SphereGeometry(400, 32, 24);
  const sky = new THREE.Mesh(skyShape, new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 way;
      void main() {
        float up = normalize(way).y;
        vec3 color = mix(vec3(0.62, 0.86, 1.0), vec3(0.17, 0.52, 0.98), smoothstep(-0.02, 0.42, up));
        color = mix(vec3(0.93, 0.95, 0.90), color, smoothstep(-0.09, 0.13, up));
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder = 1;   // painted last, so we never paint sky that something will cover
  scene.add(sky);
  scene.fog = new THREE.Fog("#c4e4fb", 26, 330);

  // ----- Grass picture: soft two-tone patches with little blades -----
  const grassPicture = drawnTexture(512, 512, c => {
    c.fillStyle = "#58b83c"; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) { c.fillStyle = "#4eab36"; c.fillRect(i * 256, j * 256, 256, 256); }
    for (let i = 0; i < 1500; i++) {
      const x = range(0, 512), y = range(0, 512), h = range(6, 15);
      c.strokeStyle = random() < 0.5 ? "rgba(150, 230, 90, 0.45)" : "rgba(40, 140, 50, 0.32)"; c.lineWidth = 2.4;
      for (const ox of [-512, 0, 512]) { c.beginPath(); c.moveTo(x + ox, y); c.quadraticCurveTo(x + ox + 1, y - h * 0.6, x + ox + range(-4, 4), y - h); c.stroke(); }
    }
  });
  grassPicture.wrapS = grassPicture.wrapT = THREE.RepeatWrapping;
  const layPictureFlat = (geometry, scale) => {
    const spots = geometry.attributes.position, uv = new Float32Array(spots.count * 2);
    for (let i = 0; i < spots.count; i++) { uv[i * 2] = spots.getX(i) / scale; uv[i * 2 + 1] = (spots.getZ(i) - spots.getY(i)) / scale; }
    geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    return geometry;
  };
  const grass = toyMaterial("#ffffff", { matte: true, map: grassPicture, roughness: 0.85, rim: 0.3, rimColor: "#e8ff9c" });

  // ----- The island -----
  const lip = [box("x", [0, -0.2, 0], [8.1, 0.2, 2.3], 0.18)];
  for (let i = 0; i < 27; i++) {          // icing-like drips of grass over the edge
    const x = -7.8 + i * 0.6;
    lip.push(ball("x", [x, -0.28 - random() * 0.16, 2.12], [0.34, 0.27 + random() * 0.16, 0.24], { melt: 0.12 }));
  }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++)
    lip.push(ball("x", [s * 7.92, -0.28 - random() * 0.16, -1.8 + i * 0.6], [0.24, 0.27 + random() * 0.14, 0.34], { melt: 0.12 }));
  const top = new THREE.Mesh(layPictureFlat(sculpt(lip, { detail: 0.13 }), 2.4), grass);
  top.receiveShadow = top.castShadow = true; scene.add(top);

  const rock = [box("x", [0, -0.75, 0], [7.7, 0.55, 2.02], 0.3), box("x", [0, -1.7, -0.1], [6.5, 0.75, 1.75], 0.5, { melt: 0.7 }),
    ball("x", [-2.6, -2.7, -0.1], [3.6, 1.25, 1.5], { melt: 0.8 }), ball("x", [2.8, -2.5, -0.1], [3.4, 1.05, 1.5], { melt: 0.8 }),
    ball("x", [-1.2, -3.6, -0.1], [1.7, 1.1, 1.0], { melt: 0.8 })];
  for (let i = 0; i < 26; i++) {
    const x = range(-6.6, 6.6);
    rock.push(ball("x", [x, range(-1.0, -2.2) + Math.abs(x) * 0.06, 1.55 - Math.abs(x) * 0.03], [range(0.3, 0.7), range(0.25, 0.5), range(0.3, 0.5)], { melt: 0.12 }));
  }
  const clay = ["#b9713c", "#cf8a4c", "#a9622f", "#d79a5c"].map(c => new THREE.Color(c));
  const under = new THREE.Mesh(sculpt(rock, {
    detail: 0.21,
    color: (x, y) => {                    // stripy layers, like the desert
      const layer = (-y + Math.sin(x * 0.9) * 0.10) * 1.7, i = Math.floor(layer), t = THREE.MathUtils.smoothstep(layer - i, 0.80, 1);
      return clay[((i % 4) + 4) % 4].clone().lerp(clay[(((i + 1) % 4) + 4) % 4], t);
    }
  }), toyMaterial("#ffffff", { matte: true, vertexColors: true, roughness: 0.9, rim: 0.35, rimColor: "#ffd9a8" }));
  under.receiveShadow = under.castShadow = true; scene.add(under);

  // ----- Floating platforms: planks on a cushion of grass -----
  const wood = toyMaterial("#d79a55", { matte: true, roughness: 0.65, rim: 0.35 }), woodDark = toyMaterial("#9c6230", { matte: true, roughness: 0.7 });
  const plankShape = new THREE.RoundedBoxGeometry(0.60, 0.16, 1.7, 4, 0.05);
  const beamShape = new THREE.RoundedBoxGeometry(3.0, 0.13, 0.2, 4, 0.05);
  const mossShape = layPictureFlat(sculpt([...Array(8)].map((_, i) =>
    ball("x", [-1.33 + i * 0.38, -0.02 - (i % 3) * 0.03, 0.82], [0.25, 0.09 + (i % 3) * 0.035, 0.09], { melt: 0.06 })), { detail: 0.03 }), 2.4);
  for (const p of FLOATING_PLATFORMS) {
    for (let i = 0; i < 5; i++) {
      const board = new THREE.Mesh(plankShape, wood);
      board.position.set(p.x - 1.24 + i * 0.62, p.y - 0.08, 0); board.castShadow = board.receiveShadow = true; scene.add(board);
    }
    for (const z of [-0.55, 0.55]) {
      const beam = new THREE.Mesh(beamShape, woodDark); beam.position.set(p.x, p.y - 0.21, z); beam.castShadow = true; scene.add(beam);
    }
    const moss = new THREE.Mesh(mossShape, grass); moss.position.set(p.x, p.y - 0.02, 0); moss.castShadow = true; scene.add(moss);
  }

  // ----- Flowers and tufts, kept to the front and back so nobody trips -----
  const petals = [];
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; petals.push(ball("x", [Math.cos(a) * 0.075, 0.36, Math.sin(a) * 0.075], [0.058, 0.022, 0.058], { melt: 0.006 })); }
  const petalShape = sculpt(petals, { detail: 0.027 });
  petalShape.translate(0, -0.36, 0); petalShape.rotateX(0.75); petalShape.translate(0, 0.36, 0);
  const eyeShape = new THREE.SphereGeometry(0.042, 8, 6); eyeShape.scale(1, 0.7, 1); eyeShape.rotateX(0.75); eyeShape.translate(0, 0.378, 0.016);
  const stemShape = THREE.mergeGeometries([new THREE.CylinderGeometry(0.012, 0.016, 0.36, 5).translate(0, 0.18, 0),
    new THREE.SphereGeometry(0.06, 6, 4).scale(1, 0.25, 0.45).rotateZ(0.5).translate(0.06, 0.13, 0)]);
  const beds = [];
  for (let i = 0; i < 46; i++) beds.push({ x: range(-7.7, 7.7), y: -0.02, z: i % 6 ? range(-2.0, -1.2) : range(1.85, 2.05), size: i % 6 ? range(0.75, 1.2) : 0.55, turn: range(-0.6, 0.6), lean: range(-0.12, 0.12) });
  const FLOWER_COLORS = ["#ff4fa3", "#ffe066", "#c77dff", "#7df9ff", "#ff7a45", "#ffffff"];
  scatter(scene, petalShape, toyMaterial("#ffffff", { matte: true, roughness: 0.55 }), beds, beds.map(() => FLOWER_COLORS[Math.floor(random() * FLOWER_COLORS.length)]));
  scatter(scene, eyeShape, toyMaterial("#ffb300", { matte: true, roughness: 0.6 }), beds);
  scatter(scene, stemShape, toyMaterial("#3a9c3c", { matte: true, roughness: 0.7 }), beds);
  const blade = [];
  for (let i = 0; i < 6; i++) {
    const cone = new THREE.ConeGeometry(0.026, range(0.16, 0.28), 5); cone.translate(0, 0.1, 0);
    cone.rotateZ(range(-0.55, 0.55)); cone.rotateX(range(-0.35, 0.35)); cone.translate(range(-0.05, 0.05), 0, range(-0.05, 0.05)); blade.push(cone);
  }
  const tufts = [];
  for (let i = 0; i < 130; i++) tufts.push({ x: range(-7.9, 7.9), y: -0.03, z: i % 3 ? range(-2.15, -0.9) : range(1.2, 2.15), size: range(0.6, 1.15), turn: range(0, 6) });
  scatter(scene, THREE.mergeGeometries(blade), toyMaterial("#6ed445", { matte: true, roughness: 0.8, rim: 0.4, rimColor: "#f0ffb0" }), tufts).receiveShadow = true;

  // ----- Coachwood itself, down below -----
  const hill = (x, z, w, h, color) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), toyMaterial(color, { matte: true, roughness: 0.95, rim: 0.5, rimColor: "#eaffb0" }));
    mesh.position.set(x, -13, z); mesh.scale.set(w, h, w * 0.7); scene.add(mesh);
  };
  const HILLS = [[-23, -38, 19, 11.5, "#5cbf4a"], [19, -44, 22, 13.5, "#4fb04c"], [-3, -70, 30, 14.5, "#66bd58"], [48, -80, 32, 17, "#5cb35a"],
    [-54, -78, 34, 18, "#55ad57"], [10, -26, 14, 5.6, "#74d053"], [-40, -30, 16, 7, "#6cca50"], [42, -32, 17, 7.5, "#6cca50"],
    // these are behind the camera, for when you spin around
    [-26, 62, 24, 14, "#5cbf4a"], [14, 74, 30, 17, "#4fb04c"], [52, 60, 24, 12, "#66bd58"], [-62, 80, 30, 18, "#55ad57"]];
  HILLS.forEach(h => hill(...h));
  const valley = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), toyMaterial("#63be50", { matte: true, roughness: 1, rim: 0 }));
  valley.rotation.x = -Math.PI / 2; valley.position.set(0, -13, 0); scene.add(valley);
  const onHill = (x, z) => {            // how high is the land here?
    let y = -13;
    for (const [hx, hz, w, h] of HILLS) {
      const d = 1 - ((x - hx) / w) ** 2 - ((z - hz) / (w * 0.7)) ** 2;
      if (d > 0) y = Math.max(y, -13 + h * Math.sqrt(d));
    }
    return y;
  };
  // Trees
  const leaves = sculpt([ball("x", [0, 2.5, 0], 1.0), ball("x", [0.75, 2.05, 0.15], 0.72, { melt: 0.15 }), ball("x", [-0.75, 2.1, 0.1], 0.74, { melt: 0.15 }),
    ball("x", [0.1, 2.0, 0.6], 0.72, { melt: 0.15 }), ball("x", [0.2, 3.15, 0], 0.68, { melt: 0.15 }), ball("x", [0, 2.0, -0.6], 0.7, { melt: 0.15 })], { detail: 0.33 });
  const trunk = new THREE.CylinderGeometry(0.17, 0.27, 1.8, 10); trunk.translate(0, 0.7, 0);
  const trees = [];
  while (trees.length < 100) {
    const front = trees.length >= 80, z = front ? range(48, 85) : range(-88, -22), x = range(-1, 1) * (26 + Math.abs(z) * 0.62);
    trees.push({ x, z, y: onHill(x, z) - 0.1, size: range(0.7, 1.25), turn: range(0, 6), tall: range(0.9, 1.25) });
  }
  scatter(scene, leaves, toyMaterial("#ffffff", { matte: true, roughness: 0.85, rim: 0.6, rimColor: "#f2ffa8" }), trees, ["#3fa34a", "#58b947", "#2f9150", "#79c94a"]);
  scatter(scene, trunk, toyMaterial("#8a5a33", { matte: true, roughness: 0.9 }), trees);
  // Cozy houses
  const house = new THREE.RoundedBoxGeometry(2.4, 1.7, 2, 3, 0.12); house.translate(0, 0.75, 0);
  const roof = new THREE.CylinderGeometry(0.12, 2.15, 1.35, 4); roof.rotateY(Math.PI / 4); roof.translate(0, 2.2, 0);
  const door = new THREE.RoundedBoxGeometry(0.5, 0.95, 0.12, 3, 0.05); door.translate(0, 0.42, 1.0);
  const windows = THREE.mergeGeometries([-0.72, 0.72].map(x => new THREE.RoundedBoxGeometry(0.46, 0.46, 0.12, 3, 0.05).translate(x, 0.95, 1.0)));
  const homes = [[-15, -29], [-19.5, -31], [15, -33], [20, -34], [25.5, -36], [-31, -26], [6, -22.5]].map(([x, z], i) =>
    ({ x, z, y: onHill(x, z) - 0.15, size: 1.05, turn: -x * 0.012 + Math.sin(i * 4) * 0.2 }));
  scatter(scene, house, toyMaterial("#ffffff", { matte: true, roughness: 0.8 }), homes, ["#fff1d6", "#ffe3e0", "#e6f4ff", "#fff8c9"]);
  scatter(scene, roof, toyMaterial("#ffffff", { matte: true, roughness: 0.75 }), homes, ["#e8594a", "#4d96ff", "#ff9a3d", "#9b5de5"]);
  scatter(scene, door, toyMaterial("#8a5a33", { matte: true, roughness: 0.7 }), homes);
  scatter(scene, windows, toyMaterial("#8fd6ff", { matte: true, roughness: 0.15 }), homes);

  // ----- Red-rock mountains on the horizon -----
  const rockColors = ["#c9684a", "#e08a62", "#b9573f", "#eba07a"].map(c => new THREE.Color(c));
  for (const [x, z, w, h] of [[-105, -165, 40, 38], [-50, -185, 34, 28], [85, -170, 46, 42], [140, -160, 34, 26], [30, -200, 36, 24], [-160, -160, 34, 30]]) {
    const mesa = [box("x", [0, h * 0.28, 0], [w * 0.8, h * 0.28, 12], 4), box("x", [w * 0.06, h * 0.62, 0], [w * 0.5, h * 0.36, 9], 3, { melt: 6 }), box("x", [-w * 0.55, h * 0.45, 0], [w * 0.2, h * 0.25, 8], 3, { melt: 4 })];
    const mesh = new THREE.Mesh(sculpt(mesa, { detail: 2.2,
      wobble: (px, py) => Math.sin(px * 0.55) * 0.6 + Math.sin(px * 1.3 + 2) * 0.35, pad: 1,
      color: (px, py) => rockColors[Math.abs(Math.floor(py / 4.2 + Math.sin(px * 0.08) * 0.3)) % 4] }),
      toyMaterial("#ffffff", { matte: true, vertexColors: true, roughness: 1, rim: 0.2 }));
    mesh.position.set(x, -15, z); scene.add(mesh);
  }

  // ----- Clouds that drift -----
  const cloudMaterial = toyMaterial("#ffffff", { matte: true, roughness: 1, rim: 0.5, rimColor: "#ffffff", emissive: "#bcdcf5", emissiveIntensity: 0.6, fog: false });
  const cloudShape = sculpt([ball("x", [0, 0, 0], [2.2, 1.1, 1.1]), ball("x", [-1.7, -0.25, 0.1], [1.3, 0.8, 0.9], { melt: 0.3 }), ball("x", [1.8, -0.25, 0], [1.5, 0.75, 0.9], { melt: 0.3 }),
    ball("x", [-0.6, 0.65, 0], [1.1, 0.9, 0.9], { melt: 0.3 }), ball("x", [0.8, 0.5, 0.1], [1.2, 0.85, 0.9], { melt: 0.3 }), box("x", [0, -2.0, 0], [6, 1.25, 4], 0.1, { cut: true, melt: 0.35 })], { detail: 0.24 });
  const clouds = [];
  for (let i = 0; i < 15; i++) {
    const cloud = new THREE.Mesh(cloudShape, cloudMaterial), z = range(-140, -45);
    cloud.position.set(range(-1, 1) * -z * 0.85, range(6, 20) + -z * 0.16, z); cloud.scale.setScalar(range(1.4, 2.6) * (0.5 - z / 75));
    cloud.rotation.y = i % 2 ? Math.PI : 0; scene.add(cloud); clouds.push(cloud);
  }

  // ----- Birds -----
  const wing = new THREE.BufferGeometry();
  wing.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.12, 0, 0, -0.12, 0.75, 0, -0.1], 3)); wing.computeVertexNormals();
  const birdMaterial = new THREE.MeshBasicMaterial({ color: "#33415c", side: THREE.DoubleSide });
  const birds = [...Array(6)].map((_, i) => {
    const bird = new THREE.Group(), right = new THREE.Mesh(wing, birdMaterial), left = new THREE.Mesh(wing, birdMaterial);
    left.scale.x = -1; bird.add(right, left); bird.position.set(-18 + i * 2.3, 9.5 + Math.sin(i * 2.6), -28 - (i % 3) * 2); scene.add(bird);
    return { bird, right, left, offset: i * 1.3 };
  });

  return {
    update(dt, time) {
      for (const cloud of clouds) { cloud.position.x += dt * 0.6; const edge = -cloud.position.z * 0.9 + 12; if (cloud.position.x > edge) cloud.position.x = -edge; }
      for (const { bird, right, left, offset } of birds) {
        const flap = Math.sin(time * 7 + offset) * 0.55 + 0.1;
        right.rotation.z = flap; left.rotation.z = -flap;
        bird.position.x += dt * 1.7; if (bird.position.x > 26) bird.position.x = -26;
      }
    }
  };
}
