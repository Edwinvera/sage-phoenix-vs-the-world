// =====================================================================
// items.js: SOAP, CORN AND BURRITOS
// They drop from above. The rules are in fight.js, in ITEMS.
// Here's what they look like: on the floor, in your hand, and flying.
// =====================================================================

const ITEM_COLORS = { soap: "#ff9ecb", corn: "#ffd42e", burrito: "#8be04e", toiletPaper: "#7fd4ff" };
function makeItem(type) {
  const item = new THREE.Group();
  const thing = type === "soap" ? makeSoap() : type === "corn" ? makeCorn() : type === "toiletPaper" ? makePaper() : makeSnack();
  thing.scale.setScalar({ soap: 1.35, corn: 1.25, burrito: 1.5, toiletPaper: 1.3 }[type]); thing.traverse(part => { part.castShadow = true; }); item.add(thing); item.thing = thing;
  // A glowing ring, so you can tell it's yours for the taking
  item.ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.03, 8, 36), new THREE.MeshBasicMaterial({ color: new THREE.Color(ITEM_COLORS[type]).multiplyScalar(1.4), transparent: true, opacity: 0.85, depthWrite: false })); item.ring.rotation.x = Math.PI / 2; item.add(item.ring);
  return item;
}

// Toilet paper. Looks harmless. Isn't
function makePaper() {
  const roll = new THREE.Group(), paper = toyMaterial("#ffffff", { roughness: 0.9, rim: 0.6, rimColor: "#bfe6ff" }), tube = toyMaterial("#b98a5a", { roughness: 0.8, side: THREE.DoubleSide });
  roll.add(new THREE.Mesh(turned([[0.07, -0.13], [0.20, -0.13], [0.21, -0.11], [0.21, 0.11], [0.20, 0.13], [0.07, 0.13]], 26).rotateX(Math.PI / 2), paper), new THREE.Mesh(cylinder(0.072, 0.27, 18).rotateX(Math.PI / 2), tube));
  for (const [x, y, lean] of [[0.215, -0.10, 0.1], [0.25, -0.26, 0.35]]) { const sheet = new THREE.Mesh(roundBox(0.012, 0.19, 0.24, 0.005), paper); sheet.position.set(x, y, 0); sheet.rotation.z = lean; roll.add(sheet); }      // the loose end
  return roll;
}

// A burrito half wrapped in foil, with the good stuff showing
function makeSnack() {
  const snack = new THREE.Group(), add = (geometry, material, x = 0, y = 0, z = 0) => { const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); snack.add(mesh); return mesh; };
  add(new THREE.CylinderGeometry(0.125, 0.13, 0.3, 20).rotateZ(Math.PI / 2), burritoMaterial(), 0.06);
  add(new THREE.CylinderGeometry(0.148, 0.12, 0.24, 9).rotateZ(Math.PI / 2), toyMaterial("#d5dde3", { roughness: 0.25, metalness: 0.4, rim: 0.7, flatShading: true }), -0.1); add(new THREE.ConeGeometry(0.12, 0.1, 9).rotateZ(Math.PI / 2), toyMaterial("#d5dde3", { roughness: 0.25, metalness: 0.4, rim: 0.7, flatShading: true }), -0.26);
  const bit = new THREE.SphereGeometry(0.05, 10, 8); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.075 : 0; add(bit, toyMaterial(FOOD[1 + i % 4], { roughness: 0.4 }), 0.215, Math.cos(a) * r, Math.sin(a) * r); }
  return snack;
}

// Everyone's punch, borrowed for throwing. It's sped up or slowed down so the hand arrives on time
function addItemPoses(poses) {
  const punch = poses.jab2.keys, hit = punch[punch.length - 2][0], at = frame => punch.map(([time, pose]) => [Math.max(1, time * frame / hit), pose]);
  return Object.assign({ itemThrow: { keys: at(9) }, itemPop: { keys: at(5) } }, poses);
}

class ItemShow {
  constructor(scene) { this.scene = scene; this.seen = new Map(); this.time = 0; }
  update(dt, match, views) {
    this.time += dt;
    const now = new Set(match.items); for (const view of views) if (view.rule && view.rule.item) now.add(view.rule.item);
    for (const [item, mesh] of this.seen) if (!now.has(item)) { mesh.removeFromParent(); this.seen.delete(item); }
    for (const item of match.items) {
      const mesh = this.meshFor(item), left = match.items.includes(item) ? ITEM_LIFE - item.age : 999, bob = item.resting ? Math.sin(this.time * 3 + item.x) * 0.06 : 0;
      mesh.position.set(item.x, item.y + 0.42 + bob, 0.1); mesh.rotation.set(0, 0, 0); mesh.thing.rotation.set(0.35, Math.sin(this.time * 1.8) * 0.7, 0.25); if (item.type === "toiletPaper") mesh.thing.rotation.set(0.15, 0.5, item.resting ? 0 : -this.time * 6); mesh.ring.visible = true; mesh.ring.scale.setScalar(1 + Math.sin(this.time * 5) * 0.08); mesh.ring.position.y = -0.36 - bob;
      mesh.visible = left > 180 || Math.floor(left / 8) % 2 === 0; mesh.scale.setScalar(1);                     // blinks when it's about to go
    }
    for (const view of views) if (view.rule && view.rule.item) {
      const { rule, body } = view, mesh = this.meshFor(rule.item), dog = !!body.states;
      mesh.position.copy(body.puppet.worldSpot(dog ? "head" : "handR", 0, dog ? 0.10 : 0.02, dog ? 0.56 : 0.10)); mesh.position.z += dog ? 0 : 0.06;
      mesh.thing.rotation.set(0.2, dog ? 0.6 : 0.3, 0.2); mesh.ring.visible = false; mesh.scale.setScalar(0.85); mesh.visible = view.pivot.visible;
    }
  }
  meshFor(item) { let mesh = this.seen.get(item); if (!mesh) { mesh = makeItem(item.type); this.scene.add(mesh); this.seen.set(item, mesh); } return mesh; }
  clear() { for (const mesh of this.seen.values()) mesh.removeFromParent(); this.seen.clear(); }
}
// One piece of popped corn
let kernelParts = null;
function makeKernel() {
  kernelParts = kernelParts || { shape: sculpt([ball("x", [0, 0, 0], 0.09), ball("x", [0.09, 0.05, 0], 0.07, { melt: 0.03 }), ball("x", [-0.07, 0.07, 0.02], 0.075, { melt: 0.03 }), ball("x", [0, -0.08, 0.04], 0.065, { melt: 0.03 })], { detail: 0.018 }), white: toyMaterial("#fff6cf", { roughness: 0.6, rim: 0.7, emissive: "#ffcf4d", emissiveIntensity: 0.25 }) };
  const kernel = new THREE.Mesh(kernelParts.shape, kernelParts.white); kernel.scale.setScalar(1.4); kernel.castShadow = true; return kernel;
}
