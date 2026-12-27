// =====================================================================
// dogs.js: OTIS AND DAISY
// The only fighters on four legs, so they get their own skeleton and poses.
// Colors come from OTIS_PALETTE and DAISY_PALETTE in the original game's graphics.js.
//   Part 1. A skeleton with four paws on the floor
//   Part 2. Poses: how a dog runs, sits, bites and digs
//   Part 3. Faces: eyes, jaw and tongue, all in 3D (you mostly see them from the side)
//   Part 4. Otis    Part 5. Daisy    Part 6. Barks, howls and dirt
// =====================================================================

// ----- Part 1. The skeleton -----
// Same bone names as everybody else: a dog's front legs are its "arms".
// tall = how tall the legs are, apart = how far apart, front/back = where they stand
function dogJoints({ tall, apart, front, back, neck, paw }) {
  const joints = { hips: { at: [0, tall + 0.14, back + 0.03] }, chest: { at: [0, tall + 0.18, 0.10], parent: "hips" }, head: { at: neck, parent: "chest" } };
  for (const [side, s] of SIDES) {
    joints["arm" + side] = { at: [s * apart, tall, front], parent: "chest" };
    joints["fore" + side] = { at: [s * (apart + 0.012), (tall + paw) / 2, front - 0.045], parent: "arm" + side };
    joints["hand" + side] = { at: [s * (apart + 0.015), paw, front], parent: "fore" + side };
    joints["leg" + side] = { at: [s * apart * 0.95, tall, back], parent: "hips" };
    joints["shin" + side] = { at: [s * (apart * 0.95 + 0.012), (tall + paw) / 2, back + 0.055], parent: "leg" + side };
    joints["foot" + side] = { at: [s * (apart * 0.95 + 0.015), paw, back - 0.03], parent: "shin" + side };
  }
  return joints;
}
class DogPuppet extends Puppet {
  // Every number in a dog pose is a change from standing still. Paws are measured from the floor.
  applyPose(pose) {
    const { bones, joints } = this;
    bones.hips.position.set(...joints.hips.at.map((v, i) => v + pose.hips[i]));
    bones.hips.rotation.set(...pose.hipsTurn); bones.chest.rotation.set(...pose.chestTurn); bones.head.rotation.set(...pose.headTurn);
    const hipsBack = bones.hips.quaternion.clone().invert(), chestBack = bones.chest.quaternion.clone().invert();
    for (const [side] of SIDES) for (const [upper, lower, end, way, tilt] of [["arm", "fore", "hand", -1, pose["wrist" + side][0]], ["leg", "shin", "foot", 1, pose["toe" + side]]]) {
      // From the floor, into the hips' space, then the chest's
      const goal = V(...joints[end + side].at.map((v, i) => v + pose[end + side][i])).sub(bones.hips.position).applyQuaternion(hipsBack), toward = V(0, 0, way).applyQuaternion(hipsBack);
      const all = bones.hips.quaternion.clone();
      if (way < 0) { goal.sub(bones.chest.position).applyQuaternion(chestBack); toward.applyQuaternion(chestBack); all.multiply(bones.chest.quaternion); }
      this.bend(upper + side, lower + side, end + side, goal, toward);
      all.multiply(bones[upper + side].quaternion).multiply(bones[lower + side].quaternion);
      bones[end + side].quaternion.copy(all.invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0))));
    }
  }
}

// ----- Part 2. Poses -----
const DOG_STANDING = {}; for (const part in STANDING) DOG_STANDING[part] = Array.isArray(STANDING[part]) ? [0, 0, 0] : 0;
const makeDog = changes => Object.assign({}, DOG_STANDING, changes);
// Up on the back legs. The front paws come along, plus wherever you want them: [up, forward] for each
function rear(angle, pawL = [0.2, 0.1], pawR = pawL, changes = {}) {
  const c = Math.cos(angle), s = Math.sin(angle), paw = ([up, ahead]) => { const y = -0.70 + up, z = 0.72 + ahead; return [0, y * c + z * s + 0.70, z * c - y * s - 0.72]; };
  const [dx, dy, dz] = changes.hips || [0, 0, 0], move = p => [p[0] + dx, p[1] + dy, p[2] + dz];
  return makeDog(Object.assign({ hipsTurn: [-angle, 0, 0], headTurn: [angle * 0.75, 0, 0], handL: move(paw(pawL)), handR: move(paw(pawR)), wristL: [0.6, 0, 0], wristR: [0.6, 0, 0] }, changes));
}
function dogIdle(time) {
  const breath = Math.sin(time * 3), look = Math.sin(time * 0.9);
  return makeDog({ hips: [0, -0.035 + breath * 0.006, 0], chestTurn: [breath * 0.012, 0, 0], headTurn: [0.04 + breath * 0.025, -0.25 + look * 0.12, look * 0.08] });
}
// A gallop: front paws together, then back paws together, with a springy spine
const DOG_REACH = 0.36, DOG_ON_FLOOR = 0.30;
function dogPaw(step) {
  step -= Math.floor(step);
  if (step < DOG_ON_FLOOR) { const t = step / DOG_ON_FLOOR; return [DOG_REACH * (1 - 2 * t), Math.pow(t, 4) * 0.06, t * t * 0.5]; }
  const t = (step - DOG_ON_FLOOR) / (1 - DOG_ON_FLOOR), ease = t * t * (3 - 2 * t);
  return [-DOG_REACH + 2 * DOG_REACH * ease, 0.06 * (1 - t) + Math.sin(t * Math.PI) * 0.20, 0.5 + Math.sin(t * Math.PI) * 0.6 - t * 0.7];
}
function dogRun(step) {
  const wave = Math.cos(step * Math.PI * 2 - 0.6), bounce = Math.sin(step * Math.PI * 2 + 0.9), pose = makeDog({ hips: [0, -0.03 + bounce * 0.05, 0], hipsTurn: [wave * 0.13, 0, 0], chestTurn: [-wave * 0.20, 0, 0], headTurn: [wave * 0.12 + 0.05, 0, 0] });
  for (const [end, tilt, late] of [["handL", "wristL", 0], ["handR", "wristR", 0.11], ["footL", "toeL", 0.52], ["footR", "toeR", 0.63]]) { const [z, y, toe] = dogPaw(step + late); pose[end] = [0, y, z]; pose[tilt] = end[0] === "h" ? [toe, 0, 0] : toe; }
  return pose;
}
const dogPaws = (front, back, changes = {}) => makeDog(Object.assign({ handL: front, handR: front, footL: back, footR: back }, changes));
const dogStretch = dogPaws([0, 0.34, 0.42], [0, 0.32, -0.42], { hips: [0, 0.04, 0], wristL: [0.4, 0, 0], wristR: [0.4, 0, 0], toeL: 1.2, toeR: 1.2 });
const dogCrouch = makeDog({ hips: [0, -0.20, -0.04], hipsTurn: [0.02, 0, 0], headTurn: [-0.05, 0, 0] });
const playBow = makeDog({ hips: [0, -0.02, -0.10], hipsTurn: [0.34, 0, 0], headTurn: [-0.3, 0, 0], handL: [0, 0, 0.16], handR: [0, 0, 0.16] });
const DOG_STATES = {
  squat: dogCrouch,
  rise: rear(0.42, [0.24, 0.10], [0.16, 0.16], { footL: [0, 0.06, -0.20], footR: [0, 0.10, -0.12], toeL: 0.9, toeR: 0.9 }),
  fall: dogPaws([0, 0.12, 0.20], [0, 0.16, -0.10], { hipsTurn: [0.14, 0, 0], headTurn: [0.05, 0, 0], toeL: 0.5, toeR: 0.5 }),
  tuck: dogPaws([0, 0.34, -0.12], [0, 0.34, 0.18], { chestTurn: [0.35, 0, 0], headTurn: [0.5, 0, 0], toeL: 0.4, toeR: 0.4 }),
  hover: dogStretch, crouch: dogCrouch,
  shield: makeDog({ hips: [0, -0.24, 0], headTurn: [0.35, 0, 0] }),
  dodge: makeDog({ hips: [0, -0.08, -0.20], hipsTurn: [0.05, 0.35, 0.2], chestTurn: [0, 0.35, 0], headTurn: [0, -0.7, 0] }),
  hurt: rear(0.35, [0.15, 0.2], [0.25, 0.05], { headTurn: [-0.45, 0.2, 0.2], hips: [0, 0, -0.10] }),
  tumble: dogPaws([0, 0.18, 0.28], [0, 0.18, -0.28], { headTurn: [-0.3, 0, 0.2], toeL: 0.8, toeR: 0.8 }),
  down: dogPaws([0, 0.10, 0.06], [0, 0.10, 0.02], { headTurn: [0.1, 0, 0] }),
  dizzy: makeDog({ hips: [0, -0.10, 0], hipsTurn: [0.06, 0, 0.08], headTurn: [0.35, 0, 0.3], handL: [0.08, 0, 0.05], handR: [-0.08, 0, 0.05] }),
  ledge: makeDog({ hips: [0, -0.10, 0.30], hipsTurn: [-1.32, 0, 0], headTurn: [0.95, 0, 0], handL: [0, 1.36, 0.10], handR: [0, 1.36, 0.10], footL: [0, 0.02, 0.30], footR: [0, 0.12, 0.42], toeL: 0.9, toeR: 0.6 }),
  cheer: rear(1.0, [0.35, 0.05], [0.2, 0.2], { hips: [0, 0.02, 0.10] }),
  pullIn: makeDog({ hips: [0, -0.06, -0.16], headTurn: [-0.15, 0, 0] }),
  reach: makeDog({ hips: [0, -0.05, 0.30], hipsTurn: [0.05, 0, 0], headTurn: [-0.05, 0, 0], footL: [0, 0.03, -0.10], footR: [0, 0, 0.05] }),
  hold: makeDog({ hips: [0, -0.05, 0.05], headTurn: [-0.18, 0, 0] }),
  throwWind: makeDog({ hips: [0, -0.10, -0.05], headTurn: [0.3, 0.7, 0], chestTurn: [0.05, 0.3, 0] }),
  throwForward: makeDog({ hips: [0, 0, 0.20], headTurn: [-0.4, -0.3, 0], chestTurn: [-0.1, -0.15, 0] }),
  throwUp: rear(0.55, [0.2, 0.1], [0.2, 0.1], { headTurn: [-0.7, 0, 0] }),
  throwDown: makeDog({ hips: [0, 0, 0.10], hipsTurn: [0.18, 0, 0], headTurn: [0.6, 0, 0] }),
  held: dogPaws([0, 0.05, 0.12], [0, 0.05, -0.12], { headTurn: [-0.3, 0, 0.25], toeL: 0.7, toeR: 0.7 }),
  stuckA: makeDog({ hips: [0.07, -0.04, -0.12], headTurn: [-0.2, 0, 0.2], hipsTurn: [0.10, 0, 0] }), stuckB: makeDog({ hips: [-0.07, -0.10, 0.10], headTurn: [0.2, 0, -0.2], hipsTurn: [-0.10, 0, 0] }),
  wrapped: dogPaws([0, 0.28, -0.02], [0, 0.28, 0.02], { headTurn: [-0.15, 0, 0.1] })
};
// late = how many frames later than the kids each attack lands (see likeADog in fight.js)
function dogPoses(late) {
  const at = frame => frame + late, bite = makeDog({ hips: [0, 0.02, 0.34], hipsTurn: [-0.10, 0, 0], headTurn: [0.02, 0, 0], handL: [0, 0.16, 0.42], handR: [0, 0.08, 0.36], footL: [0, 0, -0.12], footR: [0, 0.03, -0.02], toeL: 0.5, toeR: 0.6 });
  const coil = makeDog({ hips: [0, -0.16, -0.20], hipsTurn: [0.06, 0, 0], headTurn: [-0.12, 0, 0] }), low = makeDog({ hips: [0, -0.18, 0], headTurn: [0.2, 0, 0] });
  return {
    jab1: { keys: [[at(1), rear(0.12)], [at(4), rear(0.42, [0.52, 0.42], [0.10, 0.05])], [at(9), null]], swoosh: [0.5, 0.95, 0.8, -25, 35] },
    jab2: { keys: [[at(1), rear(0.12)], [at(4), rear(0.42, [0.10, 0.05], [0.52, 0.42])], [at(9), null]], swoosh: [0.5, 0.95, 0.8, -35, 25] },
    jab3: { keys: [[at(3), coil], [at(6), Object.assign({}, bite, { headTurn: [0.45, 0, 0] })], [at(12), null]], swoosh: [0.4, 0.9, 1.0, -40, 40] },
    side: { keys: [[7, coil], [at(8), coil], [at(10), bite], [at(18), null]], swoosh: [0.4, 0.9, 1.3, -50, 45] },
    up: { keys: [[5, low], [at(6), low], [at(8), rear(1.05, [0.30, 0.30], [0.38, 0.22], { headTurn: [-0.1, 0, 0], hips: [0, 0.04, 0.12] })], [at(16), null]], swoosh: [0.1, 0.9, 1.4, 10, 170] },
    down: { keys: [[4, low], [at(7), Object.assign({}, low, { chestTurn: [0, 0.4, 0] })], [at(16), null]], spin: [at(5), at(16), 1], swoosh: [0, 0.3, 1.25, -175, 15] },
    airNeutral: { keys: [[at(4), DOG_STATES.tuck], [at(7), dogStretch], [at(18), null]], wheel: [at(4), at(20), 1], swoosh: [0, 0.75, 1.05, 0, 330] },
    airSide: { keys: [[at(5), DOG_STATES.tuck], [at(8), Object.assign({}, dogStretch, { hips: [0, 0.04, 0.2] })], [at(16), null]], swoosh: [0.3, 0.8, 1.25, -45, 45] },
    airUp: { keys: [[at(3), DOG_STATES.tuck], [at(6), rear(0.9, [0.5, 0.2], [0.4, 0.3], { headTurn: [-0.2, 0, 0] })], [at(13), null]], flip: [at(7), at(21), -1], swoosh: [0, 0.8, 1.35, 10, 170] },
    airDown: { keys: [[at(8), DOG_STATES.tuck], [at(11), dogPaws([0, -0.05, -0.10], [0, -0.05, 0.10], { hips: [0, 0.12, 0], headTurn: [0.4, 0, 0] })], [at(20), null]], swoosh: [0, 0.7, 1.0, -120, -60] },
    // Otis
    bark: { keys: [[10, rear(0.20, [0.12, 0], [0.12, 0], { hips: [0, -0.04, -0.12], headTurn: [-0.15, 0, 0] })], [14, makeDog({ hips: [0, -0.06, 0.14], hipsTurn: [0.08, 0, 0], headTurn: [-0.12, 0, 0] })], [26, null]] },
    chargingTackle: { keys: [[13, playBow], [16, bite], [36, null]], gallop: [16, 36], swoosh: [0.5, 0.75, 1.2, -60, 60] },
    superLeap: { keys: [[8, dogCrouch], [12, Object.assign(rear(0.5, [0.45, 0.35], [0.38, 0.40]), { headTurn: [0.15, 0, 0], footL: [0, 0.10, -0.38], footR: [0, 0.06, -0.30], toeL: 1.2, toeR: 1.2 })], [32, null]], swoosh: [0.3, 0.9, 1.3, -30, 100] },
    bigLick: { keys: [[9, makeDog({ hips: [0, -0.06, -0.14], headTurn: [0.35, 0, 0] })], [14, makeDog({ hips: [0, -0.02, 0.14], headTurn: [-0.12, 0, 0] })], [19, makeDog({ hips: [0, 0, 0.12], headTurn: [-0.5, 0, 0] })], [26, null]] },
    // Daisy
    howlWave: { keys: [[11, makeDog({ hips: [0, -0.05, 0], headTurn: [0.35, 0, 0] })], [17, makeDog({ hips: [0, -0.24, 0.02], hipsTurn: [-0.42, 0, 0], headTurn: [-0.62, 0, 0], footL: [0.03, 0, 0.14], footR: [-0.03, 0, 0.14] })], [34, null]] },
    lickChase: { keys: [[9, playBow], [12, bite], [44, null]], gallop: [10, 44] },
    earCopter: { keys: [[7, dogCrouch], [12, rear(0.45, [0.10, -0.05], [0.16, 0.02], { headTurn: [0.4, 0, 0], footL: [0, 0.02, -0.06], footR: [0, 0.08, 0.02], toeL: 0.9, toeR: 0.9 })], [60, null]] },
    digPop: { keys: [[4, playBow], ...[7, 10, 13].map((frame, i) => [frame, Object.assign({}, playBow, { headTurn: [0.35, 0, 0], ["hand" + "LRL"[i]]: [0, 0.18, 0.30], ["hand" + "RLR"[i]]: [0, 0.02, -0.12] })]), [53, DOG_STATES.tuck], [56, rear(1.1, [0.5, 0.2], [0.5, 0.2], { headTurn: [-0.1, 0, 0] })], [66, null]], flip: [58, 76, -1], swoosh: [0, 0.8, 1.35, 10, 170] }
  };
}

// ----- Part 3. Faces -----
const TONGUE = "#ff8fb1";
class DogFace {
  // eye = [out, up, forward] and how big. jawAt = the hinge. All in standing spots, like the clay.
  constructor(puppet, { eye, size, jawAt, jaw, coat, iris, lipColor, tongueAt, tongueWide }) {
    const at = puppet.joints.head.at, head = puppet.bones.head, place = (thing, spot) => { thing.position.set(...spot.map((v, i) => v - at[i])); head.add(thing); return thing; };
    const white = toyMaterial("#fffdf6", { roughness: 0.2 }), dark = toyMaterial("#1a0f0a", { roughness: 0.08, rim: 0.4 }), color = toyMaterial(iris, { roughness: 0.15 }), shine = new THREE.MeshBasicMaterial({ color: "#ffffff" }), round = new THREE.SphereGeometry(1, 24, 16);
    this.eyes = SIDES.map(([, s]) => {
      const group = place(new THREE.Group(), [s * eye[0], eye[1], eye[2]]), open = new THREE.Group(), shut = new THREE.Group(); group.rotation.set(-0.06, s * 0.62, 0); group.scale.set(size, size * 1.12, size * 0.62);
      const add = (material, x, y, z, r, flat = 0.5) => { const mesh = new THREE.Mesh(round, material); mesh.position.set(x, y, z); mesh.scale.set(r, r, r * flat); open.add(mesh); return mesh; };
      add(white, 0, 0, 0, 1, 1); add(color, -s * 0.12, -0.02, 0.62, 0.66, 0.66); add(dark, -s * 0.12, -0.02, 0.80, 0.46, 0.62); add(shine, -s * 0.12 - 0.17, 0.24, 1.0, 0.16); add(shine, -s * 0.12 + 0.18, -0.22, 0.99, 0.08);
      const lid = new THREE.Mesh(new THREE.SphereGeometry(1.12, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), coat); open.add(lid);
      const bar = new THREE.CapsuleGeometry(0.16, 1.1, 4, 10); for (const up of [-1, 1]) { const line = new THREE.Mesh(bar, dark); line.position.set(0, up * 0.36, 0.9); line.rotation.z = Math.PI / 2 - s * up * 0.62; shut.add(line); }      // > <
      group.add(open, shut); return { group, open, shut, lid };
    });
    this.jaw = place(new THREE.Group(), jawAt);
    const chin = new THREE.Mesh(sculpt(jaw, { detail: 0.014 }), toyMaterial(lipColor, { roughness: 0.6, rim: 0.5 })); chin.position.set(...jawAt.map(v => -v)); chin.castShadow = true; this.jaw.add(chin);
    this.tongue = new THREE.Group(); this.tongue.position.set(...tongueAt.map((v, i) => v - jawAt[i])); this.jaw.add(this.tongue);
    this.lick = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 1, 8, 20).rotateX(Math.PI / 2).translate(0, 0, 0.6), toyMaterial(TONGUE, { roughness: 0.18, rim: 0.7, rimColor: "#ffe0ea" })); this.lick.castShadow = true; this.tongue.add(this.lick);
    this.tongueWide = tongueWide; this.open = 0; this.out = 0.1; this.curl = 0; this.big = 0; this.untilBlink = 2; this.want = {};
  }
  update(dt, mood) {
    this.untilBlink -= dt; if (this.untilBlink < -0.15) this.untilBlink = 1.5 + Math.random() * 3;
    const blink = this.untilBlink < 0 && mood === "smile", ouch = mood === "ouch", want = this.want;
    this.eyes.forEach(({ open, shut, lid }, i) => { const s = i ? -1 : 1; open.visible = !ouch; shut.visible = ouch; lid.rotation.set(blink ? 1.35 : mood === "shout" ? 0.12 : -0.75, 0, mood === "shout" ? s * 0.42 : 0); });
    const ease = Math.min(1, dt * 26);
    this.open += ((want.open === undefined ? { smile: 0.16, shout: 0.42, ouch: 0.50 }[mood] : want.open) - this.open) * ease;
    this.out += ((want.out === undefined ? 0.14 : want.out) - this.out) * ease; this.curl += ((want.curl || 0) - this.curl) * ease; this.big += ((want.big || 0) - this.big) * ease;
    this.jaw.rotation.x = this.open; this.tongue.rotation.x = -this.open * 0.85 - this.curl;
    this.lick.scale.set(this.tongueWide * (1 + this.big * 1.1), 0.05 + this.big * 0.17, Math.max(0.05, this.out)); this.want = {};
  }
}
const blendTo = (v, from, to) => { const t = limit((v - from) / (to - from), 0, 1); return t * t * (3 - 2 * t); };

// Legs, paws, body, tail and collar. The clay and the colors make them Otis or Daisy.
function buildDog(joints, look) {
  const puppet = new DogPuppet(joints), fur = toyMaterial("#ffffff", { vertexColors: true, roughness: 0.62, rim: 0.75, rimColor: look.rim }), { thick, paw } = look;
  const clay = [...look.body];
  for (const [side] of SIDES) for (const [upper, lower, end, haunch] of [["arm", "fore", "hand", 1.15], ["leg", "shin", "foot", 1.35]]) {
    const a = joints[upper + side].at, b = joints[lower + side].at, c = joints[end + side].at;
    clay.push(ball(upper + side, [a[0] * 0.95, a[1] + 0.04, a[2]], [thick * haunch * 0.95, thick * haunch * 1.35, thick * haunch * 1.2], { melt: 0.07 }), limb(upper + side, a, b, thick * 1.1, thick * 0.92, { melt: 0.04 }), limb(lower + side, b, c, thick * 0.92, thick * 0.80, { melt: 0.03 }));
    const toes = [ball("x", [c[0], paw * 0.95, c[2] + 0.05], [paw * 1.15, paw * 0.95, paw * 1.45])];
    for (const t of [-1, 0, 1]) toes.push(ball("x", [c[0] + t * paw * 0.62, paw * 0.62, c[2] + 0.05 + paw * (t ? 0.98 : 1.18)], [paw * 0.42, paw * 0.55, paw * 0.5], { melt: 0.014 }));
    toes.push(box("x", [c[0], -0.05, c[2]], [0.4, 0.055, 0.5], 0.01, { cut: true, melt: 0.01 }));
    puppet.addStiff(sculpt(toes, { detail: 0.0145, color: look.color }), fur, end + side);
  }
  puppet.addSkin(clay, fur, { detail: 0.0195, color: look.color });
  puppet.addStiff(sculpt(look.head, { detail: 0.0165, color: look.headColor || look.color }), fur, "head");
  const nose = new THREE.Mesh(new THREE.SphereGeometry(look.nose[3], 20, 14).scale(1.2, 0.85, 0.8), toyMaterial("#1d1216", { roughness: 0.12, rim: 0.9 })); nose.position.set(...[0, 1, 2].map(i => look.nose[i] - joints.head.at[i])); puppet.bones.head.add(nose);
  const [cy, cz, cr, tilt] = look.collar, band = toyMaterial(look.collarColor, { roughness: 0.28, rim: 0.8 });
  puppet.addStiff(new THREE.TorusGeometry(cr, 0.034, 12, 48).scale(1, 1, 1.5).rotateX(tilt).translate(0, cy, cz), band, "head");
  puppet.addStiff(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 24).rotateX(Math.PI / 2).translate(0, cy - Math.cos(tilt) * cr - 0.06, cz + Math.sin(-tilt) * -cr * -1 + 0.045), toyMaterial(look.tagColor, { roughness: 0.2, metalness: 0.3, rim: 0.9 }), "head");
  // The tail wags on its own
  const wag = { time: 0, speed: 9, size: 0.10 }, tail = look.tail;
  const chain = new SwingingChain(puppet, "hips", tail, tail.slice(1).map((to, i) => limb("dot" + i, tail[i], to, look.tailFat[i], look.tailFat[i + 1], { melt: 0.04 })), toyMaterial(look.tailColor, { roughness: 0.62, rim: 0.75, rimColor: look.rim }), { stiff: 0.5, gravity: 2, bumps: [], sculpt: { detail: 0.016 } });
  chain.place = (i, d) => { const p = d.clone(); p.x += Math.sin(wag.time - i * 0.35) * wag.size * i; return p; };
  const face = new DogFace(puppet, look.face);
  return { puppet, face, wag, idle: dogIdle, run: dogRun, stride: DOG_REACH * 2 / DOG_ON_FLOOR, states: DOG_STATES, middle: 0.76, sink: 0.62,
    update(dt, power, rule) {
      if (!rule) return;
      const move = rule.state === "attack" ? rule.move : null, t = rule.moveTime, sad = ["hurt", "dizzy", "stuck", "helpless", "held", "faint"].includes(rule.state);
      wag.speed = rule.cheering ? 30 : sad ? 3 : move ? 20 : 11; wag.size += ((sad ? 0.03 : rule.cheering ? 0.16 : 0.10) - wag.size) * Math.min(1, dt * 8); wag.time += dt * wag.speed;
      this.moveFace(face.want, move, t, rule, dt);
    } };
}

// ----- Part 4. Otis the mastiff: big square head, big droopy jowls -----
function buildOtis() {
  const joints = dogJoints({ tall: 0.66, apart: 0.205, front: 0.29, back: -0.46, neck: [0, 1.02, 0.40], paw: 0.10 });
  const coat = new THREE.Color("#8e44c7"), shade = new THREE.Color("#6a2fa0"), light = new THREE.Color("#c9a3e8"), mix = new THREE.Color();
  const color = (x, y, z) => mix.copy(coat).lerp(shade, 1 - blendTo(y, 0.50, 0.66) * 1).lerp(coat, y < 0.50 ? blendTo(0.52 - y, 0.0, 0.14) : 0).lerp(light, Math.max(z > 0.3 && y > 0.4 ? (1 - blendTo(Math.hypot(x / 0.13, (y - 0.80) / 0.17), 0.8, 1.05)) : 0, y < 0.085 ? 0.55 : 0));
  const head = [ball("head", [0, 1.29, 0.55], [0.285, 0.25, 0.265]), box("head", [0, 1.33, 0.60], [0.22, 0.155, 0.20], 0.11, { melt: 0.08 }), ball("head", [0, 1.12, 0.46], [0.21, 0.19, 0.20], { melt: 0.08 }),
    box("head", [0, 1.215, 0.85], [0.185, 0.115, 0.165], 0.095, { melt: 0.05 }), limb("head", [0, 1.32, 0.76], [0, 1.30, 0.92], 0.09, 0.08, { melt: 0.05 }),
    ...SIDES.flatMap(([, s]) => [limb("head", [s * 0.135, 1.20, 0.95], [s * 0.165, 1.085, 0.86], 0.085, 0.092, { melt: 0.035 }), limb("head", [s * 0.165, 1.085, 0.86], [s * 0.175, 1.10, 0.72], 0.092, 0.07, { melt: 0.03 }),
      limb("head", [s * 0.07, 1.475, 0.77], [s * 0.20, 1.462, 0.70], 0.048, 0.042, { melt: 0.035 }), ball("head", [s * 0.175, 1.385, 0.80], [0.062, 0.062, 0.05], { cut: true, melt: 0.03 })]),
    ball("head", [0, 1.09, 0.88], [0.10, 0.075, 0.16], { cut: true, melt: 0.02 })];
  const body = buildDog(joints, { rim: "#e6ccff", thick: 0.098, paw: 0.10, color, head,
    headColor: (x, y, z) => mix.copy(coat).lerp(light, blendTo(z, 0.70, 0.78) * (1 - blendTo(y, 1.33, 1.38))).lerp(shade, 0.8 * blendTo(y, 1.42, 1.44) * blendTo(z, 0.72, 0.76) * (1 - blendTo(y, 1.49, 1.51)) * blendTo(Math.abs(x), 0.04, 0.07)),
    body: [ball("hips", [0, 0.80, -0.44], [0.285, 0.275, 0.27]), limb("hips", [0, 0.82, -0.34], [0, 0.82, 0.0], 0.275, 0.285, { melt: 0.08 }), ball("chest", [0, 0.83, 0.16], [0.325, 0.325, 0.33], { melt: 0.09 }), ball("chest", [0, 0.79, 0.36], [0.25, 0.27, 0.20], { melt: 0.08 }), limb("chest", [0, 0.94, 0.28], [0, 1.08, 0.44], 0.245, 0.215, { melt: 0.08 })],
    nose: [0, 1.325, 1.005, 0.062], collar: [1.045, 0.415, 0.240, -0.95], collarColor: "#ffd54f", tagColor: "#ffe88a", tailColor: "#7a38b3",
    tail: [[0, 0.95, -0.64], [0, 1.02, -0.74], [0, 1.13, -0.82], [0, 1.26, -0.87], [0, 1.38, -0.88]], tailFat: [0.066, 0.058, 0.048, 0.038, 0.022],
    face: { eye: [0.170, 1.375, 0.765], size: 0.067, jawAt: [0, 1.10, 0.66], jaw: [limb("x", [0, 1.075, 0.70], [0, 1.065, 0.90], 0.085, 0.075), slab("x", [0, 1.12, 0.72], [0, 1.115, 0.90], 0.075, 0.07, 0.03, { cut: true, melt: 0.01 })], coat: toyMaterial("#7a38b3", { roughness: 0.6 }), iris: "#c77a1a", lipColor: "#a878cf", tongueAt: [0, 1.11, 0.74], tongueWide: 0.135 } });
  // Short floppy ears, folded over
  const ear = toyMaterial("#6a2fa0", { roughness: 0.65, rim: 0.7, rimColor: "#e6ccff" });
  body.ears = SIDES.map(([, s]) => { const chain = new SwingingChain(body.puppet, "head", [[s * 0.19, 1.47, 0.53], [s * 0.265, 1.485, 0.53], [s * 0.335, 1.41, 0.55], [s * 0.36, 1.30, 0.57], [s * 0.355, 1.20, 0.585]],
    [ball("dot0", [s * 0.225, 1.475, 0.53], [0.075, 0.04, 0.085]), ball("dot1", [s * 0.30, 1.45, 0.54], [0.065, 0.055, 0.095], { melt: 0.05 }), ball("dot2", [s * 0.348, 1.355, 0.56], [0.036, 0.085, 0.092], { melt: 0.05 }), ball("dot3", [s * 0.357, 1.26, 0.578], [0.030, 0.075, 0.066], { melt: 0.05 })], ear, { stiff: 0.3, bumps: [], sculpt: { detail: 0.0145 } }); return chain; });
  let drool = 0;
  return Object.assign(body, { poses: dogPoses(5), top: 1.58, wrap: [0.46, 0.92], yolk: [0, 0.50, 0.16], portrait: [1.22, 1.02, 4.5],
    moveFace(want, move, t, rule) {
      if (move === "bark") { want.open = t > 11 && t < 24 ? 0.85 : 0.1; want.out = 0.2; }
      else if (move === "bigLick") { const reach = t < 11 ? 0 : t < 15 ? (t - 11) / 4 : Math.max(0, 1 - (t - 19) / 7); want.open = 0.75; want.out = 0.16 + Math.min(1, reach) * 0.62; want.curl = (t - 14) * 0.055 * (t > 14 && t < 26 ? 1 : 0); want.big = Math.min(1, reach) * 1.0; }
      else if (!move) want.out = rule.grounded && Math.abs(rule.vx) > 4 ? 0.26 : 0.13;
    } });
}

// ----- Part 5. Daisy the coonhound: long legs, longer ears -----
function buildDaisy(scene) {
  const joints = dogJoints({ tall: 0.62, apart: 0.145, front: 0.28, back: -0.44, neck: [0, 0.94, 0.37], paw: 0.082 });
  const black = new THREE.Color("#3b2a20"), tan = new THREE.Color("#c98a4b"), brown = new THREE.Color("#6b4226"), pale = new THREE.Color("#e6b87e"), mix = new THREE.Color();
  // A dark blanket over her back. Everything else is tan.
  const color = (x, y, z) => mix.copy(tan).lerp(black, blendTo(y + z * -0.10 + Math.sin(z * 9) * 0.012, 0.665, 0.70) * (1 - blendTo(z, 0.26, 0.42))).lerp(pale, z > 0.3 && y > 0.45 ? 0.6 * (1 - blendTo(Math.abs(x), 0.06, 0.12)) : y < 0.07 ? 0.7 : 0);
  const head = [ball("head", [0, 1.17, 0.50], [0.215, 0.205, 0.225]), ball("head", [0, 1.02, 0.42], [0.155, 0.16, 0.155], { melt: 0.07 }), limb("head", [0, 1.115, 0.62], [0, 1.085, 0.90], 0.132, 0.092, { melt: 0.05 }), limb("head", [0, 1.17, 0.66], [0, 1.14, 0.90], 0.075, 0.06, { melt: 0.04 }),
    ...SIDES.flatMap(([, s]) => [limb("head", [s * 0.075, 1.07, 0.89], [s * 0.085, 1.025, 0.76], 0.056, 0.06, { melt: 0.03 }), ball("head", [s * 0.085, 1.315, 0.65], [0.05, 0.03, 0.045], { melt: 0.03 }), ball("head", [s * 0.135, 1.225, 0.70], [0.048, 0.052, 0.042], { cut: true, melt: 0.025 })]), ball("head", [0, 1.005, 0.84], [0.062, 0.05, 0.14], { cut: true, melt: 0.02 })];
  const body = buildDog(joints, { rim: "#ffdcb0", thick: 0.074, paw: 0.082, color, head,
    headColor: (x, y, z) => mix.copy(tan).lerp(black, blendTo(y - z * 0.55, 0.86, 0.90) * (1 - blendTo(z, 0.60, 0.68))).lerp(pale, 0.8 * blendTo(z, 0.70, 0.80) * (1 - blendTo(y, 1.10, 1.15))),
    body: [ball("hips", [0, 0.76, -0.42], [0.205, 0.205, 0.215]), limb("hips", [0, 0.79, -0.32], [0, 0.79, 0.02], 0.185, 0.20, { melt: 0.08 }), ball("chest", [0, 0.76, 0.17], [0.225, 0.255, 0.27], { melt: 0.09 }), limb("chest", [0, 0.86, 0.26], [0, 1.02, 0.40], 0.168, 0.142, { melt: 0.08 })],
    nose: [0, 1.150, 0.968, 0.048], collar: [0.965, 0.375, 0.165, -0.85], collarColor: "#e53935", tagColor: "#ffd54f", tailColor: "#3b2a20",
    tail: [[0, 0.89, -0.58], [0, 0.95, -0.69], [0, 1.07, -0.79], [0, 1.21, -0.84], [0, 1.35, -0.83], [0, 1.45, -0.79]], tailFat: [0.050, 0.044, 0.037, 0.031, 0.025, 0.014],
    face: { eye: [0.128, 1.222, 0.672], size: 0.060, jawAt: [0, 1.025, 0.64], jaw: [limb("x", [0, 1.005, 0.68], [0, 0.995, 0.87], 0.062, 0.050), slab("x", [0, 1.045, 0.70], [0, 1.035, 0.87], 0.056, 0.048, 0.026, { cut: true, melt: 0.01 })], coat: toyMaterial("#a86f38", { roughness: 0.6 }), iris: "#6b3a17", lipColor: "#d9a162", tongueAt: [0, 1.03, 0.72], tongueWide: 0.088 } });
  // Those ears! They swing, and they spin
  const ear = toyMaterial("#6b4226", { roughness: 0.6, rim: 0.8, rimColor: "#ffcf9a" }), spin = { on: 0, turn: 0 };
  body.ears = SIDES.map(([, s]) => {
    const dots = [[s * 0.165, 1.28, 0.46], [s * 0.225, 1.25, 0.46], [s * 0.265, 1.13, 0.47], [s * 0.275, 0.98, 0.48], [s * 0.270, 0.84, 0.49], [s * 0.262, 0.75, 0.495]], fat = [[0.055, 0.04, 0.06], [0.045, 0.085, 0.085], [0.033, 0.10, 0.10], [0.032, 0.10, 0.108], [0.030, 0.075, 0.085]];
    const chain = new SwingingChain(body.puppet, "head", dots, fat.map((size, i) => ball("dot" + i, dots[i].map((v, k) => (v + dots[i + 1][k]) / 2), size, { melt: 0.05 })), ear, { stiff: 0.16, gravity: 9, sculpt: { detail: 0.0145 }, bumps: [["head", 0, 0.23, 0.13, 0.245], ["head", 0, 0.06, 0.04, 0.20], ["chest", 0, 0.05, 0.10, 0.25]] });
    const usual = chain.bumps, length = [0, 0.07, 0.20, 0.35, 0.49, 0.58];
    chain.place = (i, d) => {
      chain.stiff = spin.on > 0.05 ? 0.95 : 0.16; chain.bumps = spin.on > 0.05 ? [] : usual; if (spin.on < 0.05) return null;
      const a = spin.turn + (s > 0 ? 0 : Math.PI) - i * 0.10, r = length[i] * 1.35;       // a propeller on top of her head
      return d.clone().lerp(V(Math.cos(a) * r, 1.43 + Math.sin(a * 2) * 0.02 - i * 0.012, 0.48 + Math.sin(a) * r), i < 2 ? spin.on : spin.on);
    };
    return chain;
  });
  // The lump in the ground while she's digging
  const mound = body.mound = new THREE.Group(), earth = toyMaterial("#8a5a33", { roughness: 0.95 });
  for (const [x, z, r] of [[0, 0, 0.42], [-0.32, 0.06, 0.24], [0.33, 0.04, 0.26], [0.08, 0.28, 0.2]]) { const lump = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 10).scale(1, 0.55, 0.85), earth); lump.position.set(x, 0, z); lump.castShadow = true; mound.add(lump); }
  mound.visible = false; scene.add(mound);
  return Object.assign(body, { poses: dogPoses(0), top: 1.40, wrap: [0.36, 0.92], yolk: [0, 0.42, 0.12], extras: [mound], portrait: [1.10, 0.92, 4.0],
    moveFace(want, move, t, rule, dt) {
      const flying = move === "earCopter" && t > 6 && t < 62; spin.on += ((flying ? 1 : 0) - spin.on) * Math.min(1, dt * 14); spin.turn += dt * 21;
      if (move === "howlWave") { want.open = t > 14 && t < 34 ? 0.55 : 0.1; want.out = 0.12; }
      else if (move === "lickChase") { want.open = 0.6; want.out = 0.42; want.curl = Math.sin(t * 0.9) * 0.45; }
      else if (!move) { const pant = rule.grounded ? 0.5 + 0.5 * Math.sin(this.wag.time * 1.1) : 0; want.open = 0.24 + pant * 0.10; want.out = 0.20 + pant * 0.04; }
    } });
}

// ----- Part 6. Barks, howls and dirt -----
const BARK = ["#b46cf0", "#e3c2ff", "#ffd54f", "#ffffff"], HOWL = ["#ffb45c", "#ffe0a8", "#ff6b5e", "#ffffff"], SLOBBER = ["#ffffff", "#d8f3ff"], DIRT = ["#8a5a33", "#6b4226", "#a9763f", "#5fae3a"];
// ))) Three curved lines, like the bark button in the first game
function makeSoundWave(facing, colors, size) {
  const wave = new THREE.Group(); wave.facing = facing;
  wave.arcs = [1, 0.7, 0.42].map((r, i) => {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(size * r, 0.045, 8, 24, 2.0).rotateZ(-1.0), new THREE.MeshBasicMaterial({ color: new THREE.Color(colors[i % 2]).multiplyScalar(1.3), transparent: true, depthWrite: false }));
    if (facing < 0) arc.geometry.rotateY(Math.PI); arc.position.x = facing * (0.12 - i * 0.16) - facing * size * 0.4; wave.add(arc); return arc;
  });
  return wave;
}
let heartArt = null;
function heartPicture() {
  return heartArt = heartArt || drawnTexture(64, 64, c => { c.fillStyle = "#ff4f6d"; c.strokeStyle = "#ffffff"; c.lineWidth = 5; c.lineJoin = "round"; c.beginPath(); c.moveTo(32, 54); c.bezierCurveTo(4, 34, 8, 10, 22, 10); c.bezierCurveTo(29, 10, 32, 16, 32, 20); c.bezierCurveTo(32, 16, 35, 10, 42, 10); c.bezierCurveTo(56, 10, 60, 34, 32, 54); c.closePath(); c.stroke(); c.fill(); });
}
