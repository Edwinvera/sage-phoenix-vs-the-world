// =====================================================================
// stages.js: THE OTHER PLACES
// Everything in these places is GIANT, and you're tiny.
// The rules (floor size, moving platforms, slime) are in fight.js, in STAGES.
// This file is only what they look like. Coachwood has its own file.
//   Part 1. Building blocks          Part 3. The Twisted Sewer
//   Part 2. Uncle Poop's Bathroom    Part 4. Uncle Ed's House
// =====================================================================

// ----- Part 1. Building blocks -----
const PLACES = { coachwood: buildCoachwood, bathroom: buildBathroom, sewer: buildSewer, house: buildHouse };

function addMesh(group, geometry, material, [x, y, z] = [0, 0, 0], shadow = false) {
  const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = shadow; group.add(mesh); return mesh;
}
const roundBox = (w, h, d, r = 0.05) => new THREE.RoundedBoxGeometry(w, h, d, 3, r);
const turned = (points, sides = 32) => new THREE.LatheGeometry(points.map(p => new THREE.Vector2(...p)), sides);       // like a vase on a potter's wheel
const dull = (color, more) => toyMaterial(color, Object.assign({ matte: true, rim: 0.2 }, more));
// A picture that repeats. size = how big one copy is
function tiled(picture, across, up) { const copy = picture.clone(); copy.wrapS = copy.wrapT = THREE.RepeatWrapping; copy.repeat.set(across, up); return copy; }
// The inside of a big box: walls, floor and ceiling
function makeRoom(group, { wall, floor, ceiling, size: [w, h, d], bottom, back }) {
  const face = (picture, x, y) => new THREE.MeshLambertMaterial({ map: tiled(picture, x, y), side: THREE.BackSide });
  const side = face(wall.picture, d / wall.size, h / wall.size), front = face(wall.picture, w / wall.size, h / wall.size), under = face(floor.picture, w / floor.size, d / floor.size);
  const top = new THREE.MeshLambertMaterial({ color: ceiling, side: THREE.BackSide });
  addMesh(group, new THREE.BoxGeometry(w, h, d), [side, side, top, under, front, front], [0, bottom + h / 2, back + d / 2]);
}
// The part you stand on, seen from below: wide at the top and narrow at the bottom, just like the rules say
function underneath(size, detail = 0.2) {
  return [box("x", [0, -0.8, 0], [7.6 * size, 0.55, 2.0], 0.35), box("x", [0, -1.75, 0], [6.6 * size, 0.7, 1.75], 0.6, { melt: 0.7 }), ball("x", [0, -2.7, 0], [5.2 * size, 1.3, 1.5], { melt: 0.8 }), ball("x", [0, -3.6, 0], [2.2 * size, 1.1, 1.1], { melt: 0.8 })];
}
// Many copies of a shape that all move
function crowd(group, geometry, material, count) {
  const mesh = new THREE.InstancedMesh(geometry, material, count), dummy = new THREE.Object3D(); mesh.frustumCulled = false; group.add(mesh);
  return { mesh, place(i, x, y, z, size, tall = 1) { dummy.position.set(x, y, z); dummy.scale.set(size, size * tall, size); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); mesh.instanceMatrix.needsUpdate = true; } };
}
// Each platform's mesh goes where the rules say it is
function followPlatforms(meshes, match) { match.platforms.forEach((p, i) => { if (meshes[i]) meshes[i].position.set(p.x, p.y, 0); }); }


// ----- Part 2. Uncle Poop's Bathroom: planks across a giant bathtub -----
function buildBathroom(group) {
  const random = seededRandom(31), range = (a, b) => a + random() * (b - a);
  const tilePicture = (one, line, two = one) => drawnTexture(256, 256, c => {
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      c.fillStyle = line; c.fillRect(i * 128, j * 128, 128, 128); c.fillStyle = (i + j) % 2 ? two : one; c.beginPath(); c.roundRect(i * 128 + 4, j * 128 + 4, 120, 120, 10); c.fill();
      const shine = c.createLinearGradient(i * 128, j * 128, i * 128 + 128, j * 128 + 128); shine.addColorStop(0, "rgba(255,255,255,.42)"); shine.addColorStop(0.45, "rgba(255,255,255,0)"); c.fillStyle = shine; c.fill();
    }
  });
  makeRoom(group, { wall: { picture: tilePicture("#8fd3ea", "#5fb0cd", "#9bdaee"), size: 5 }, floor: { picture: tilePicture("#ffffff", "#a9c6d2", "#5fb3d0"), size: 9 }, ceiling: "#e8f7fc", size: [130, 48, 78], bottom: -14, back: -17 });
  const china = toyMaterial("#ffffff", { roughness: 0.12, rim: 0.4 }), chinaDull = dull("#f4f8fa"), gold = toyMaterial("#ffc94d", { roughness: 0.2, metalness: 0.35, rim: 0.7 }), silver = toyMaterial("#c3d0d8", { roughness: 0.18, metalness: 0.5, rim: 0.6 });
  // A stripe of darker tiles
  addMesh(group, new THREE.PlaneGeometry(130, 1.6), dull("#2f86b5"), [0, 5.2, -16.9]); addMesh(group, new THREE.PlaneGeometry(130, 0.3), dull("#ffffff"), [0, 6.2, -16.88]); addMesh(group, new THREE.PlaneGeometry(130, 0.3), dull("#ffffff"), [0, 4.2, -16.88]);

  // ----- The tub -----
  addMesh(group, sculpt(underneath(1), { detail: 0.2 }), china, [0, 0, 0], true);
  addMesh(group, sculpt([box("x", [0, -0.36, 0], [8.0, 0.17, 2.4], 0.16)], { detail: 0.1 }), china, [0, 0, 0], true);           // its rolled rim
  const foot = sculpt([ball("x", [0, 0, 0], [0.5, 0.42, 0.45]), limb("x", [0, 0.1, 0], [0, 1.1, -0.2], 0.3, 0.42, { melt: 0.2 }), ...[-0.32, 0, 0.32].map(x => ball("x", [x, -0.12, 0.38], [0.17, 0.2, 0.26], { melt: 0.06 }))], { detail: 0.09 });
  for (const x of [-4.4, 4.4]) for (const z of [-1.0, 1.0]) addMesh(group, foot, gold, [x, -4.1, z], true);
  // Wet wooden planks to stand on
  const woods = ["#d9a066", "#cf9358", "#e0ab72"].map(c => toyMaterial(c, { matte: true, rim: 0.35 })), plank = roundBox(0.745, 0.2, 4.1, 0.06);
  for (let i = 0; i < 21; i++) addMesh(group, plank, woods[(i * 7) % 3], [-7.5 + i * 0.75, -0.1, 0], true);
  // Foam squeezing out all around
  const foamBall = new THREE.SphereGeometry(1, 14, 10), foam = dull("#ffffff", { rim: 0.5, rimColor: "#c9ecff", emissive: "#9fc7da", emissiveIntensity: 0.22 }), spots = [];
  for (let i = 0; i < 64; i++) { const front = i % 2; spots.push({ x: range(-7.7, 7.7), y: front ? range(-0.36, -0.2) : range(-0.25, 0.15), z: front ? range(2.1, 2.35) : range(-2.35, -2.0), size: range(0.16, front ? 0.27 : 0.42) }); }
  scatter(group, foamBall, foam, spots).castShadow = true;
  const curve = points => new THREE.CatmullRomCurve3(points.map(p => V(...p)));
  addMesh(group, new THREE.TubeGeometry(curve([[-6.6, -0.6, -2.7], [-6.6, 2.0, -2.7], [-6.2, 2.9, -2.6], [-5.4, 2.8, -2.4], [-5.2, 2.3, -2.3]]), 40, 0.2, 14), gold, [0, 0, 0], true);        // the faucet
  for (const x of [-7.3, -5.9]) { addMesh(group, turned([[0, 0], [0.12, 0], [0.12, 0.8], [0.3, 0.85], [0.3, 1.05], [0, 1.1]]), gold, [x, -0.2, -2.7], true); }
  const drop = addMesh(group, new THREE.SphereGeometry(0.09, 10, 8), toyMaterial("#bfeaff", { roughness: 0.05, rim: 1 }));

  // ----- Platforms: two bars of soap and a sponge -----
  const bar = sculpt([box("x", [0, -0.24, 0], [1.6, 0.24, 0.92], 0.17), box("x", [0, -0.24, 0.95], [1.0, 0.09, 0.06], 0.04, { cut: true, melt: 0.05 })], { detail: 0.055 });
  const makeBar = color => { const soap = new THREE.Group(); addMesh(soap, bar, toyMaterial(color, { roughness: 0.16, rim: 0.8 }), [0, 0, 0], true);
    for (let i = 0; i < 13; i++) { const b = addMesh(soap, foamBall, foam, [range(-1.4, 1.4), range(-0.56, -0.44), range(-0.6, 0.75)]); b.scale.setScalar(range(0.12, 0.26)); } group.add(soap); return soap; };
  const holes = []; for (let i = 0; i < 34; i++) holes.push(ball("x", [range(-1.3, 1.3), range(-0.52, -0.12), 0.88], [range(0.05, 0.11), range(0.04, 0.09), 0.08], { cut: true, melt: 0.02 }));
  const sponge = new THREE.Group(); addMesh(sponge, sculpt([box("x", [0, -0.3, 0], [1.4, 0.3, 0.88], 0.1), ...holes], { detail: 0.05 }), toyMaterial("#ffd54f", { matte: true, rim: 0.5 }), [0, 0, 0], true); addMesh(sponge, roundBox(2.8, 0.14, 1.78, 0.06), dull("#4caf50"), [0, -0.62, 0], true); group.add(sponge);
  const platforms = [makeBar("#ff9ecb"), makeBar("#9be7c4"), sponge];

  // ----- The rest of the bathroom -----
  const toilet = new THREE.Group(); toilet.position.set(12.5, -14, -11.5); toilet.rotation.y = -0.32; group.add(toilet);
  addMesh(toilet, sculpt([box("x", [0, 13.6, -2.2], [3.4, 3.2, 1.3], 0.6)], { detail: 0.4 }), china); addMesh(toilet, roundBox(7.4, 0.7, 3.2, 0.3), china, [0, 17.1, -2.2]);
  addMesh(toilet, sculpt([ball("x", [0, 9.2, 1.6], [3.3, 2.6, 4.0]), limb("x", [0, 0.4, 0.6], [0, 7, 0.8], 2.4, 1.9, { melt: 1.2 }), box("x", [0, 12.8, 1.6], [6, 2.6, 6], 0.1, { cut: true, melt: 0.3 })], { detail: 0.4 }), china);
  addMesh(toilet, new THREE.CylinderGeometry(3.2, 3.2, 0.35, 40).scale(1, 1, 1.24).rotateX(-1.38), toyMaterial("#ffffff", { roughness: 0.25, rim: 0.4 }), [0, 13.8, -0.75]); addMesh(toilet, new THREE.CylinderGeometry(0.22, 0.22, 1.5, 12).rotateZ(1.2), silver, [-2.4, 15.6, -0.7]);
  // A rubber duck on the tank. It's judging you
  const duck = new THREE.Group(); duck.position.set(0, 17.4, -2.2); toilet.add(duck); const yellow = toyMaterial("#ffd21f", { roughness: 0.2, rim: 0.6 });
  addMesh(duck, sculpt([ball("x", [0, 1.1, 0], [1.75, 1.1, 1.3]), ball("x", [-0.9, 2.7, 0], 1.0, { melt: 0.35 }), limb("x", [1.2, 1.4, 0], [2.0, 2.2, 0], 0.6, 0.2, { melt: 0.3 })], { detail: 0.13 }), yellow); addMesh(duck, new THREE.SphereGeometry(0.42, 16, 10).scale(1.2, 0.4, 1.1), toyMaterial("#ff8a1f", { roughness: 0.25 }), [-1.95, 2.6, 0.1]);
  for (const z of [0.72, -0.72]) addMesh(duck, new THREE.SphereGeometry(0.16, 12, 10), toyMaterial("#1d2440", { roughness: 0.1 }), [-1.42, 3.0, z]);
  // Sink and mirror
  addMesh(group, turned([[0, -14], [1.9, -14], [1.4, -12], [1.1, -5], [1.6, -3.4], [3.6, -2.2], [4.0, -0.6], [3.7, -0.5], [3.2, -1.8], [0, -2.4]], 40), china, [-12, 0, -12.5]);
  addMesh(group, new THREE.TubeGeometry(curve([[-12, -1.2, -15.6], [-12, 1.5, -15.6], [-12, 2.2, -14.8], [-12, 1.5, -13.8]]), 24, 0.3, 12), silver);
  addMesh(group, new THREE.CylinderGeometry(4.0, 4.0, 0.3, 48).rotateX(Math.PI / 2), gold, [-12, 9.6, -16.7]); const glass = drawnTexture(256, 256, c => { const g = c.createLinearGradient(0, 0, 256, 256); g.addColorStop(0, "#f2fdff"); g.addColorStop(0.5, "#bfe6f3"); g.addColorStop(1, "#e4f8fd"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.fillStyle = "rgba(255,255,255,.65)"; for (const x of [70, 120]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 30, 0); c.lineTo(x - 70, 256); c.lineTo(x - 100, 256); c.fill(); } });
  addMesh(group, new THREE.CircleGeometry(3.65, 48), new THREE.MeshBasicMaterial({ map: glass }), [-12, 9.6, -16.5]);
  // A towel, and a toilet paper roll
  addMesh(group, new THREE.CylinderGeometry(0.16, 0.16, 7.4, 12).rotateZ(Math.PI / 2), silver, [0.5, 11.6, -15.9]); addMesh(group, sculpt([box("x", [0, 0, 0], [2.7, 3.2, 0.22], 0.2)], { detail: 0.3, wobble: (x) => Math.sin(x * 3.2) * 0.12, pad: 0.3 }), dull("#ff8fb8", { rim: 0.4 }), [0.5, 8.6, -15.7]);
  addMesh(group, roundBox(5.4, 0.55, 0.12, 0.05), dull("#ffffff"), [0.5, 6.6, -15.35]);
  addMesh(group, new THREE.CylinderGeometry(1.5, 1.5, 2.6, 36).rotateZ(Math.PI / 2), chinaDull, [4.2, 0.6, -15.3]); addMesh(group, roundBox(2.6, 3.4, 0.1, 0.04), chinaDull, [4.2, -1.2, -13.85]); addMesh(group, new THREE.CylinderGeometry(0.55, 0.55, 2.9, 24).rotateZ(Math.PI / 2), dull("#b98a5a"), [4.2, 0.6, -15.3]);

  // ----- Bubbles floating up -----
  const count = 30, bubbles = crowd(group, new THREE.SphereGeometry(1, 16, 12), toyMaterial("#ffffff", { transparent: true, opacity: 0.22, roughness: 0.04, rim: 2.2, rimColor: "#bdf0ff", depthWrite: false }), count);
  const floats = [...Array(count)].map(() => ({ x: range(-15, 15), z: random() < 0.3 ? range(1.6, 3) : range(-10, -2.6), size: range(0.12, 0.42), speed: range(0.5, 1.2), late: range(0, 24) }));
  return {
    fog: null, light: { sun: ["#fff6e6", 2.3], sky: ["#e6f7ff", "#b8dbe8", 1.15], back: ["#cfeeff", 0.9] },
    update(dt, time, match) {
      followPlatforms(platforms, match); platforms.forEach((p, i) => { p.rotation.z = Math.sin(time * 1.3 + i * 2) * 0.012; });
      floats.forEach((b, i) => { const y = (time * b.speed + b.late) % 24 - 9; bubbles.place(i, b.x + Math.sin(time + i) * 0.5, y, b.z, b.size * Math.min(1, (15 - y) * 2)); });
      const t = time % 1.6; drop.position.set(-5.2, 2.2 - t * t * 3.4, -2.3); drop.visible = t < 0.85; drop.scale.setScalar(Math.min(1, t * 3 + 0.2));
    }
  };
}


// ----- Part 3. The Twisted Sewer: slime, bendy pipes and a toilet paper moon -----
function buildSewer(group) {
  const random = seededRandom(52), range = (a, b) => a + random() * (b - a);
  const sky = addMesh(group, new THREE.SphereGeometry(400, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 way; void main() { float up = normalize(way).y;
      vec3 color = mix(vec3(0.14, 0.24, 0.13), vec3(0.17, 0.06, 0.32), smoothstep(-0.03, 0.15, up)); color = mix(color, vec3(0.045, 0.02, 0.12), smoothstep(0.1, 0.6, up));
      gl_FragColor = vec4(color, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); sky.renderOrder = 1;
  const stars = []; for (let i = 0; i < 90; i++) stars.push({ x: range(-150, 150), y: range(4, 90), z: -190, size: range(0.25, 0.75), lean: 0.78 });
  scatter(group, new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: "#ccff90", fog: false }), stars);
  // The moon is a roll of toilet paper. Nobody knows why
  const swirl = drawnTexture(256, 256, c => { c.fillStyle = "#eef29a"; c.fillRect(0, 0, 256, 256); c.strokeStyle = "#a9ad3c"; c.lineWidth = 7; c.lineCap = "round"; c.beginPath(); for (let s = 0; s <= 130; s++) { const a = s * 0.2, r = 22 + s * 0.78; c[s ? "lineTo" : "moveTo"](128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.stroke(); c.fillStyle = "#2c1645"; c.beginPath(); c.arc(128, 128, 22, 0, 7); c.fill(); });
  const moon = addMesh(group, new THREE.CircleGeometry(13, 56), new THREE.MeshBasicMaterial({ map: swirl, fog: false }), [34, 33, -150]);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: drawnTexture(128, 128, c => { const g = c.createRadialGradient(64, 64, 20, 64, 64, 64); g.addColorStop(0, "rgba(204,255,144,.55)"); g.addColorStop(1, "rgba(204,255,144,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), depthWrite: false, fog: false })); halo.position.set(34, 33, -152); halo.scale.setScalar(52); group.add(halo);

  // ----- Brick island, with moss dripping off -----
  const bricks = drawnTexture(256, 256, c => { c.fillStyle = "#3b2a55"; c.fillRect(0, 0, 256, 256); const colors = ["#8466a8", "#775a9c", "#9174b4", "#6d5291"];
    for (let row = 0; row < 4; row++) for (let i = -1; i < 3; i++) { c.fillStyle = colors[(row * 5 + (i + 2) % 2 * 3) % 4]; c.beginPath(); c.roundRect(i * 128 + (row % 2) * 64 + 5, row * 64 + 5, 118, 54, 10); c.fill(); c.fillStyle = "rgba(255,255,255,.13)"; c.beginPath(); c.roundRect(i * 128 + (row % 2) * 64 + 10, row * 64 + 9, 108, 10, 5); c.fill(); } });
  bricks.wrapS = bricks.wrapT = THREE.RepeatWrapping;
  const size = STAGES.sewer.half / 7.9, brick = dull("#ffffff", { map: bricks, rim: 0.45, rimColor: "#c9a8ff" });
  addMesh(group, layFlat(sculpt(underneath(size), { detail: 0.2 }), 2.2), brick, [0, 0, 0], true);
  const slabs = drawnTexture(256, 256, c => { c.fillStyle = "#4d3a69"; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? "#8d79ab" : "#9a86b8"; c.beginPath(); c.roundRect(i * 128 + 3, j * 128 + 3, 122, 122, 12); c.fill(); } c.fillStyle = "rgba(125,220,63,.35)"; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(range(0, 256), range(0, 256), range(4, 18), range(3, 10), 0, 0, 7); c.fill(); } });
  slabs.wrapS = slabs.wrapT = THREE.RepeatWrapping;
  addMesh(group, layFlat(sculpt([box("x", [0, -0.22, 0], [7.38, 0.22, 2.3], 0.12)], { detail: 0.11 }), 2.4), dull("#ffffff", { map: slabs, rim: 0.35, rimColor: "#d9ff9c" }), [0, 0, 0], true);
  const slimeGreen = toyMaterial("#7ddc3f", { roughness: 0.12, rim: 0.9, rimColor: "#eaffb0", emissive: "#2f7a10", emissiveIntensity: 0.5 }), drips = [limb("x", [-7.3, -0.3, 2.22], [7.3, -0.3, 2.22], 0.13, 0.13)];
  for (let i = 0; i < 24; i++) { const x = -7.1 + i * 0.617, long = range(0.15, 0.95); drips.push(limb("x", [x, -0.3, 2.24], [x, -0.35 - long, 2.2], 0.15, 0.09, { melt: 0.16 }), ball("x", [x, -0.38 - long, 2.2], 0.12, { melt: 0.05 })); }
  addMesh(group, sculpt(drips, { detail: 0.06 }), slimeGreen, [0, 0, 0], true);

  // ----- Pipes -----
  const pipe = (points, r, material, rings = 5) => { const curve = new THREE.CatmullRomCurve3(points.map(p => V(...p))), tube = addMesh(group, new THREE.TubeGeometry(curve, 48, r, 18), material); tube.receiveShadow = true;
    for (let i = 0; i <= rings; i++) { const t = i / rings, ring = addMesh(group, new THREE.TorusGeometry(r * 1.08, r * 0.17, 8, 24), material); ring.position.copy(curve.getPointAt(t)); ring.quaternion.setFromUnitVectors(V(0, 0, 1), curve.getTangentAt(t)); } return curve; };
  const far = dull("#4a2d74", { rim: 0.7, rimColor: "#9bdc5a" }), near = dull("#6b46a0", { rim: 0.8, rimColor: "#b9f06a" }), mouths = [];
  const stink = (points, r, material) => { pipe(points, r, material); const [x, y, z] = points[points.length - 1]; addMesh(group, new THREE.SphereGeometry(r * 0.98, 20, 14), slimeGreen, [x, y, z]); mouths.push([x, y, z, r]); };
  stink([[-15, -14, -13], [-13, -6, -13], [-17, 0, -13], [-13.4, 5.5, -13], [-9.8, 5.2, -12.4], [-9.4, 3.4, -12]], 1.25, near);
  stink([[14, -14, -12], [16.5, -7, -12], [11.5, -2, -12], [14.5, 3.4, -12], [11, 4.6, -11.5], [10.4, 3, -11]], 1.15, near);
  stink([[-3, -14, -24], [1, -4, -24], [-5, 3, -24], [-1, 9.5, -24], [3.4, 9.2, -23], [3.8, 7.2, -23]], 1.6, far);
  stink([[-30, -14, -30], [-25, -2, -30], [-31, 6, -30], [-25, 13, -30], [-21, 12, -29], [-20.6, 9, -29]], 2.2, far);
  stink([[29, -14, -34], [24, -3, -34], [30, 5, -34], [25, 11, -34], [20.5, 10.4, -33], [20, 8, -33]], 2.2, far);
  for (const [x, z, way] of [[-40, 40, 1], [0, 52, -1], [38, 44, 1]]) stink([[x, -14, z], [x + way * 5, -4, z], [x - way * 4, 4, z], [x + way * 2, 11, z], [x + way * 6, 10, z], [x + way * 6.4, 7, z]], 2.2, far);      // behind the camera
  pipe([[-3.4, -1.6, -1], [-3.4, -4.4, -0.8], [-4.4, -6, -0.8], [-3.4, -8, -0.8], [-3.4, -14, -0.8]], 0.55, near, 6); pipe([[3.2, -1.6, -0.6], [3.2, -4.6, -0.6], [4.6, -6, -0.6], [3.4, -8, -0.6], [3.4, -14, -0.6]], 0.7, near, 6);
  const dripping = crowd(group, new THREE.SphereGeometry(1, 10, 8), slimeGreen, mouths.length);

  // ----- Platforms: rusty pipes with a grate on top -----
  const rust = toyMaterial("#c9713a", { roughness: 0.5, rim: 0.6, rimColor: "#ffc58a" }), iron = toyMaterial("#54486e", { roughness: 0.45, rim: 0.6, rimColor: "#c9a8ff" });
  const platforms = [0, 1].map(() => { const p = new THREE.Group(); group.add(p);
    addMesh(p, new THREE.CylinderGeometry(0.34, 0.34, 2.7, 24).rotateZ(Math.PI / 2), rust, [0, -0.44, 0], true); for (const x of [-1.32, 1.32]) addMesh(p, new THREE.CylinderGeometry(0.46, 0.46, 0.22, 24).rotateZ(Math.PI / 2), rust, [x, -0.46, 0], true);
    for (let i = 0; i < 11; i++) addMesh(p, roundBox(0.17, 0.12, 1.7, 0.04), iron, [-1.5 + i * 0.3, -0.06, 0], true); for (const z of [-0.8, 0, 0.8]) addMesh(p, roundBox(3.2, 0.1, 0.13, 0.04), iron, [0, -0.12, z], true); return p; });

  // ----- Grates where the slime comes out -----
  const { spots, high } = STAGES.sewer.slime, holeShape = new THREE.CircleGeometry(0.62, 28).rotateX(-Math.PI / 2), hole = toyMaterial("#4f9e1f", { roughness: 0.2, emissive: "#6bd32a", emissiveIntensity: 0.25 }), rim = new THREE.TorusGeometry(0.64, 0.07, 8, 32).rotateX(Math.PI / 2);
  for (const x of spots) { addMesh(group, holeShape, hole, [x, 0.012, 0]); addMesh(group, rim, iron, [x, 0.0, 0], true); for (const dx of [-0.36, -0.12, 0.12, 0.36]) addMesh(group, roundBox(0.075, 0.06, Math.sqrt(0.41 - dx * dx) * 2, 0.02), iron, [x + dx, 0.02, 0]); }
  // The slime: a wobbly column with a splashy top
  const column = new THREE.Group(); group.add(column); const columnMesh = addMesh(column, turned([[0.62, 0], [0.50, 0.12], [0.44, 0.4], [0.46, 0.75], [0.56, 0.9], [0.3, 1.0], [0, 1.02]], 24), slimeGreen), blobs = crowd(column, new THREE.SphereGeometry(1, 14, 10), slimeGreen, 9);
  // The slime lake
  const lake = addMesh(group, new THREE.PlaneGeometry(400, 300).rotateX(-Math.PI / 2), dull("#6bbf2f", { emissive: "#3c8a12", emissiveIntensity: 0.55, rim: 0 }), [0, -8.6, -40]);
  const pops = crowd(group, new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), slimeGreen, 22), popping = [...Array(22)].map(() => ({ x: range(-24, 24), z: range(-34, 3), size: range(0.4, 1.3), late: range(0, 5) }));
  return {
    fog: new THREE.Fog("#698767", 30, 190), light: { sun: ["#e9e0ff", 2.1], sky: ["#a994e0", "#7fb84a", 1.15], back: ["#b6ff6a", 2.0] },
    update(dt, time, match) {
      followPlatforms(platforms, match); moon.rotation.z = -time * 0.12; lake.position.y = -8.6 + Math.sin(time * 1.1) * 0.12;
      mouths.forEach(([x, y, z, r], i) => { const t = (time * 0.6 + i * 0.37) % 1.4; dripping.place(i, x, y - r * 0.6 - t * t * 7, z, r * 0.22 * Math.min(1, t * 6), 1.5); });
      popping.forEach((b, i) => { const t = (time * 0.7 + b.late) % 5; pops.place(i, b.x, -8.65, b.z, t < 1 ? b.size * Math.sin(t * 1.7) + 0.001 : 0.001, 0.8); });
      const s = match.slime; column.visible = !!s;
      if (!s) return;
      const up = s.up ? Math.min(1, s.t / 6) * Math.min(1, (STAGES.sewer.slime.lasts - s.t) / 10 + 0.05) : 0, tall = Math.max(0.05, up * high);
      column.position.set(s.x, 0.02, 0); columnMesh.scale.set(1 + Math.sin(time * 40) * 0.05, tall, 1 + Math.cos(time * 37) * 0.05); columnMesh.visible = s.up;
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + time * 3;
        if (s.up) blobs.place(i, Math.cos(a) * 0.5, tall + Math.sin(time * 16 + i * 2) * 0.25, Math.sin(a) * 0.5, 0.16 + (i % 3) * 0.08);
        else { const t = (s.t / 24 + i * 0.29) % 1; blobs.place(i, Math.cos(i * 2.4) * 0.4, 0.02, Math.sin(i * 2.4) * 0.3, Math.sin(t * Math.PI) * (0.1 + s.t / 110 * 0.22) + 0.001); }
      }
      if (typeof effects !== "undefined" && effects && s.up && Math.random() < 0.7) effects.addBit("puff", V(s.x + between(-0.4, 0.4), tall, 0.2), V(between(-3, 3), between(0, 3), between(-1, 1)), STINK, between(0.08, 0.2), 0.6, 9);
    }
  };
}


// ----- Part 4. Uncle Ed's House: a fight on the dining table, on a stormy night -----
function buildHouse(group) {
  const random = seededRandom(19), range = (a, b) => a + random() * (b - a);
  const wallpaper = drawnTexture(256, 256, c => { c.fillStyle = "#5d4a78"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#6c5889"; for (const x of [0, 128]) c.fillRect(x, 0, 64, 256); c.strokeStyle = "rgba(190,150,235,.55)"; c.lineWidth = 6; c.lineCap = "round";
    for (const [cx, cy] of [[96, 64], [224, 192]]) { c.beginPath(); for (let s = 0; s < 34; s++) { const a = s * 0.34, r = s * 0.72; c[s ? "lineTo" : "moveTo"](cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.stroke(); } });
  const boards = drawnTexture(256, 256, c => { c.fillStyle = "#4e342e"; c.fillRect(0, 0, 256, 256); ["#7a5548", "#6d4c41", "#835d4f", "#70503f"].forEach((color, i) => { c.fillStyle = color; c.fillRect(i * 64 + 2, 0, 60, 256); c.fillStyle = "rgba(0,0,0,.28)"; c.fillRect(i * 64 + 2, (i * 97) % 256, 60, 4); }); });
  makeRoom(group, { wall: { picture: wallpaper, size: 7 }, floor: { picture: boards, size: 9 }, ceiling: "#3c3050", size: [130, 50, 80], bottom: -13, back: -16 });
  const dark = dull("#5a3a2c", { rim: 0.4, rimColor: "#e0a878" }), gold = toyMaterial("#e8b64a", { roughness: 0.25, metalness: 0.35, rim: 0.7 });
  addMesh(group, roundBox(130, 2.2, 0.6, 0.2), dark, [0, -11.9, -15.8]);

  // ----- The table -----
  const grain = drawnTexture(512, 128, c => { c.fillStyle = "#a8683c"; c.fillRect(0, 0, 512, 128); for (let i = 0; i < 60; i++) { c.strokeStyle = random() < 0.5 ? "rgba(90,45,20,.28)" : "rgba(230,170,110,.25)"; c.lineWidth = range(1, 3); const y = range(0, 128); c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(170, y + range(-6, 6), 340, y + range(-6, 6), 512, y); c.stroke(); } });
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  const size = STAGES.house.half / 7.9, wood = toyMaterial("#ffffff", { map: grain, roughness: 0.35, rim: 0.4, rimColor: "#ffc896" });
  addMesh(group, layFlat(sculpt([box("x", [0, -0.24, 0], [8.55, 0.24, 2.45], 0.16)], { detail: 0.11 }), 6), wood, [0, 0, 0], true);
  addMesh(group, layFlat(sculpt(underneath(size), { detail: 0.2 }), 6), toyMaterial("#c9a08a", { map: grain, roughness: 0.4, rim: 0.4, rimColor: "#ffc896" }), [0, 0, 0], true); addMesh(group, turned([[1.3, -4], [0.8, -5], [1.2, -6], [0.75, -8], [1.1, -10.5], [3.4, -12.2], [3.6, -13]], 32), wood);
  for (const y of [-1.35, -2.3]) addMesh(group, sculpt([box("x", [0, 0, 0], [(y > -2 ? 7.25 : 6.3) * size, 0.07, y > -2 ? 2.0 : 1.85], 0.06)], { detail: 0.09 }), gold, [0, y, 0]);
  // A purple cloth with gold trim, hanging over the front
  const cloth = toyMaterial("#7b3fb5", { matte: true, rim: 0.5, rimColor: "#d9a8ff" }); addMesh(group, roundBox(7.44, 0.06, 5.1, 0.025), cloth, [0, -0.005, 0], true); addMesh(group, sculpt([box("x", [0, -0.59, 2.5], [3.7, 0.61, 0.05], 0.03)], { detail: 0.07, wobble: x => Math.sin(x * 4.5) * 0.03, pad: 0.1 }), cloth, [0, 0, 0], true); addMesh(group, roundBox(7.4, 0.13, 0.17, 0.05), gold, [0, -1.2, 2.52]);
  // Candles and a teacup at the back
  const wax = toyMaterial("#fff3d6", { roughness: 0.4, rim: 0.6, emissive: "#ff9a3d", emissiveIntensity: 0.12 }), flameShape = turned([[0, 0], [0.09, 0.08], [0.1, 0.17], [0.05, 0.32], [0, 0.44]], 14), fire = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffb347").multiplyScalar(1.4) }), glowPicture = drawnTexture(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,220,150,.75)"); g.addColorStop(1, "rgba(255,190,90,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const glowAt = (x, y, z, s) => { const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowPicture, blending: THREE.AdditiveBlending, depthWrite: false })); glow.position.set(x, y, z); glow.scale.setScalar(s); glow.full = s; group.add(glow); return glow; }, flames = [], glows = [];
  for (const [x, h] of [[-7.5, 1.1], [-6.9, 0.7], [7.3, 0.9]]) { addMesh(group, turned([[0, 0], [0.42, 0], [0.4, 0.07], [0, 0.09]]), gold, [x, 0, -1.95], true); addMesh(group, turned([[0, 0], [0.19, 0], [0.19, h - 0.05], [0.14, h], [0, h - 0.03]]), wax, [x, 0.07, -1.95], true); flames.push(addMesh(group, flameShape, fire, [x, h + 0.08, -1.95])); glows.push(glowAt(x, h + 0.3, -1.9, 1.7)); }

  // ----- Platforms: two floating books and the chandelier -----
  const paper = toyMaterial("#fff4da", { matte: true }), makeBook = color => { const book = new THREE.Group(), cover = toyMaterial(color, { roughness: 0.4, rim: 0.6 }); group.add(book);
    for (const y of [-0.05, -0.55]) addMesh(book, roundBox(3.0, 0.1, 1.9, 0.045), cover, [0, y, 0], true); addMesh(book, roundBox(2.82, 0.42, 1.74, 0.04), paper, [0.03, -0.3, 0], true); addMesh(book, new THREE.CylinderGeometry(0.3, 0.3, 1.9, 16, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2), cover, [-1.42, -0.3, 0], true); for (const x of [-1.0, 1.0]) addMesh(book, roundBox(0.1, 0.72, 1.94, 0.03), gold, [x, -0.305, 0]); return book; };
  const lamp = new THREE.Group(); group.add(lamp); addMesh(lamp, new THREE.CylinderGeometry(1.5, 1.38, 0.16, 40).scale(1, 1, 0.62), gold, [0, -0.08, 0], true); addMesh(lamp, turned([[0, -0.75], [0.12, -0.7], [0.2, -0.5], [0.7, -0.3], [0.8, -0.14]]), gold, [0, 0, 0], true);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, x = Math.cos(a) * 1.36, z = Math.sin(a) * 0.84; addMesh(lamp, new THREE.OctahedronGeometry(0.11).scale(1, 1.7, 1), toyMaterial("#dff6ff", { roughness: 0.05, rim: 1.6 }), [x, -0.32, z]); }
  const chain = [...Array(20)].map((_, i) => addMesh(group, new THREE.TorusGeometry(0.13, 0.035, 6, 14), gold));
  const platforms = [makeBook("#b5304a"), makeBook("#2f7f6d"), lamp];

  // ----- On the wall: window, portrait, door, lamp -----
  const nightPicture = drawnTexture(256, 256, c => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "#0d1b3e"); g.addColorStop(1, "#28407a"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.fillStyle = "#fff9c4"; c.beginPath(); c.arc(186, 66, 30, 0, 7); c.fill(); c.fillStyle = "#ffffff"; for (let i = 0; i < 26; i++) c.fillRect(range(0, 256), range(0, 200), 3, 3); c.fillStyle = "#0a1330"; c.beginPath(); c.moveTo(0, 256); for (let x = 0; x <= 256; x += 16) c.lineTo(x, 214 - Math.abs(Math.sin(x * 0.05)) * 34); c.lineTo(256, 256); c.fill(); });
  const night = new THREE.MeshBasicMaterial({ map: nightPicture }), frame = (x, y, w, h) => { for (const dx of [-1, 0, 1]) addMesh(group, roundBox(dx ? 0.6 : 0.3, h + 0.6, 0.5, 0.12), dark, [x + dx * w / 2, y, -15.6]); for (const dy of [-1, 0, 1]) addMesh(group, roundBox(w + 0.6, dy ? 0.6 : 0.3, 0.5, 0.12), dark, [x, y + dy * h / 2, -15.6]); };
  addMesh(group, new THREE.PlaneGeometry(8, 8), night, [9.5, 6.8, -15.85]); frame(9.5, 6.8, 8, 8);
  const curtain = dull("#8e2f55", { rim: 0.5, rimColor: "#ff9cc0" }), drape = sculpt([box("x", [0, 0, 0], [1.3, 5.2, 0.3], 0.2)], { detail: 0.35, wobble: x => Math.sin(x * 5) * 0.2, pad: 0.4 }); for (const x of [4.4, 14.6]) addMesh(group, drape, curtain, [x, 6.4, -15.1]); addMesh(group, new THREE.CylinderGeometry(0.16, 0.16, 13.4, 12).rotateZ(Math.PI / 2), gold, [9.5, 11.7, -15.1]);
  const bolt = addMesh(group, new THREE.ShapeGeometry(new THREE.Shape([[0, 4], [-0.9, 0.6], [0.1, 0.8], [-0.6, -3.6], [1.3, 1.5], [0.3, 1.3], [1.1, 4]].map(p => new THREE.Vector2(...p)))), new THREE.MeshBasicMaterial({ color: "#fffbe0", transparent: true, opacity: 0 }), [7.6, 6.8, -15.8]);
  // Guess who's in the picture
  const face = drawnTexture(256, 256, c => { c.fillStyle = "#fff0cf"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#7a4522"; for (const [y, w, h] of [[204, 92, 40], [156, 70, 36], [112, 46, 30], [80, 22, 26]]) { c.beginPath(); c.ellipse(128, y, w, h, 0, 0, 7); c.fill(); } c.fillStyle = "rgba(255,255,255,.18)"; c.beginPath(); c.ellipse(92, 140, 14, 8, -0.4, 0, 7); c.fill(); c.fillStyle = "#fff"; for (const x of [102, 154]) { c.beginPath(); c.ellipse(x, 144, 18, 21, 0, 0, 7); c.fill(); } c.fillStyle = "#1a1210"; for (const x of [106, 150]) { c.beginPath(); c.arc(x, 147, 9, 0, 7); c.fill(); } c.lineWidth = 9; c.strokeStyle = "#3a1f0e"; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(128 + s * 48, 110); c.lineTo(128 + s * 14, 124); c.stroke(); } c.fillStyle = "#5a2018"; c.beginPath(); c.arc(128, 184, 34, 0, Math.PI); c.fill(); c.fillStyle = "#fff"; c.fillRect(100, 184, 56, 9); });
  addMesh(group, roundBox(7.2, 7.2, 0.5, 0.25), gold, [-9, 7.2, -15.7]); addMesh(group, new THREE.PlaneGeometry(6, 6), dull("#ffffff", { map: face }), [-9, 7.2, -15.4]);
  const red = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff1744").multiplyScalar(1.6), transparent: true, opacity: 0 }), eyes = [106, 150].map(x => addMesh(group, new THREE.CircleGeometry(0.24, 20), red, [-9 + (x - 128) / 256 * 6, 7.2 - (147 - 128) / 256 * 6, -15.35]));
  addMesh(group, roundBox(7, 15, 0.6, 0.2), dark, [-20.5, -5.5, -15.7]); for (const y of [-1.5, -8.6]) addMesh(group, roundBox(4.8, 5, 0.3, 0.15), dull("#6e4936"), [-20.5, y, -15.35]); addMesh(group, new THREE.SphereGeometry(0.45, 16, 12), gold, [-18, -5.5, -15]);
  addMesh(group, turned([[1.8, -13], [1.7, -12.6], [0.25, -12.2], [0.2, 0.5], [0, 0.5]]), dark, [0.5, 0, -13.2]); addMesh(group, turned([[2.5, -0.4], [1.4, 2.8]], 36), toyMaterial("#ffe082", { side: THREE.DoubleSide, emissive: "#ffb84d", emissiveIntensity: 0.75, rim: 0.3 }), [0.5, 0.6, -13.2]); glows.push(glowAt(0.5, 1.5, -12.6, 13));

  const light = { sun: ["#ffdcae", 2.1], sky: ["#b79be8", "#a8704c", 1.05], back: ["#9db4ff", 1.7] };
  let storm = 9;                       // seconds until the next lightning. One slow flash, never a flicker
  return {
    fog: null, light,
    update(dt, time, match) {
      followPlatforms(platforms, match);
      const p = match.platforms[2]; lamp.rotation.z = Math.atan2(p.x, 11.7 - p.y); chain.forEach((link, i) => { const t = (i + 1) / 20 * 1.5; link.position.set(p.x * (1 - t), p.y + (11.7 - p.y) * t, 0); link.rotation.y = i % 2 * Math.PI / 2; });
      platforms.slice(0, 2).forEach((book, i) => { book.rotation.z = Math.sin(time * 1.1 + i * 2) * 0.015; });
      flames.forEach((flame, i) => { flame.scale.set(1, 1 + Math.sin(time * 11 + i * 2) * 0.13, 1); flame.rotation.z = Math.sin(time * 5 + i) * 0.12; });
      glows.forEach((glow, i) => glow.scale.setScalar(glow.full * (1 + Math.sin(time * 6 + i * 1.7) * 0.05)));
      storm -= dt;
      if (storm < 0 && storm + dt >= 0 && typeof playing !== "undefined" && playing) SOUNDS.thunder();
      const flash = storm < 0 ? Math.max(0, 1 + storm / 0.9) : 0; bolt.material.opacity = flash; night.color.setScalar(1 + flash * 1.6);
      backLight.intensity = light.back[1] + flash * 2.2; red.opacity = storm < 0 ? Math.min(1, -storm) * Math.min(1, Math.max(0, (storm + 3.5) * 2)) : 0;       // did that picture just...?
      if (storm < -3.6) storm = 10 + Math.random() * 8;
    }
  };
}
