// =====================================================================
// bored.js: WHAT THEY DO WHEN NOBODY'S PLAYING
// Stand still for a few seconds and your fighter finds something to do.
// It's only a show: press any button and they snap right out of it.
//
//   seconds   how long it lasts
//   keys      [when, pose]: a flip book, like the moves. null = how they normally stand
//   act(t)    extra tricks at this moment:
//               turn   0 looks right at you, 0.7 is normal, more is sideways
//               spin, flip, wheel   turning around, somersaults, tipping over sideways
//               lift   off the floor      squash   1 is normal, 0.6 is a pancake
//               face   smile, shout, ouch, puppy or evil     shut   eyes closed
//               run    how far through a running step        rush   pretend to be moving this fast
//               power  how hard Phoenix's ring spins         pose   a whole pose, instead of keys
//   beats     [when, what happens]: sounds, puffs and floating letters
// =====================================================================

const BORED_AFTER = 4, BORED_AGAIN = 6;                     // seconds of standing still, then seconds between shows

// ----- Floating letters: Zzz, music notes and one very guilty "?" -----
const floaters = [], letterPictures = {};
function floatUp(text, at, color = "#ffffff", size = 0.34) {
  const map = letterPictures[text + color] || (letterPictures[text + color] = drawnTexture(128, 128, c => {
    c.font = "bold 92px 'Trebuchet MS', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 16; c.strokeStyle = "#1d2440"; c.strokeText(text, 64, 66); c.fillStyle = color; c.fillText(text, 64, 66); }));
  const letter = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })); letter.position.copy(at); letter.age = 0; letter.size = size; letter.way = between(-0.15, 0.3); letter.scale.setScalar(0.001);
  scene.add(letter); floaters.push(letter);
}
function moveFloaters(dt) {
  for (let i = floaters.length - 1; i >= 0; i--) {
    const letter = floaters[i]; letter.age += dt; letter.position.y += dt * 0.5; letter.position.x += (letter.way + Math.sin(letter.age * 5) * 0.25) * dt;
    letter.scale.setScalar(letter.size * softly(letter.age, 0, 0.25)); letter.material.opacity = 1 - softly(letter.age, 0.9, 1.5);
    if (letter.age > 1.5) { letter.removeFromParent(); letter.material.dispose(); floaters.splice(i, 1); }
  }
}

// ----- Little helpers -----
const during = (t, from, to, fade = 0.2) => softly(t, from, from + fade) * (1 - softly(t, to - fade, to));       // 0, up to 1, back to 0
const hopping = (t, from, to, times) => t > from && t < to ? Math.abs(Math.sin((t - from) / (to - from) * Math.PI * times)) : 0;
const spotBy = (rule, out, up, near = 0.35) => V(rule.x + rule.facing * out, rule.y + up, near);                 // out = in front of them
const puffs = (rule, count, up, power, behind = -0.45) => effects.stink(spotBy(rule, behind, up, 0), count, power);
const twinkles = (rule, count, up, colors, power = 1.6) => effects.burst("star", spotBy(rule, 0, up, 0.2), count, power, colors, 0.07, 0.6, 1);
const chirp = (...notes) => notes.forEach((f, i) => tone("triangle", f, f, 0.10, 0.12, i * 0.09));
const boredFart = (kind, more = {}) => fart(kind, Object.assign({ volume: picking ? 0.45 : 0.8 }, more));

const BORED = {
  // A big stretch, a pirouette on her toes, and ta-da!
  sage: { seconds: 3.6, keys: [
      [0.5, makePose({ hips: [0, 0.03, 0], chestTurn: [-0.16, 0, 0], headTurn: [-0.18, 0, 0], handL: [0.08, 1.50, -0.02], handR: [-0.08, 1.50, -0.02], footL: [0.08, 0.17, 0.02], footR: [-0.08, 0.17, 0.02], toeL: 0.6, toeR: 0.6 })],
      [1.0, makePose({ hips: [0.02, 0, 0], chestTurn: [0, 0, -0.34], headTurn: [0, 0, -0.15], handL: [0.02, 1.48, 0], handR: [-0.14, 1.48, 0] })],
      [1.4, makePose({ hips: [0, -0.16, 0], chestTurn: [0.1, 0, 0], handL: [0.36, 0.95, 0.12], handR: [-0.20, 0.95, 0.28], footL: [0.15, 0.115, 0.05], footR: [-0.15, 0.115, -0.05] })],
      [1.6, makePose({ hips: [0, 0.05, 0], handL: [0.07, 1.46, 0.10], handR: [-0.07, 1.46, 0.10], headTurn: [-0.05, 0, 0], footL: [0.02, 0.19, 0], toeL: 0.8, footR: [-0.09, 0.50, 0.10], toeR: 0.9 })],
      [2.5, makePose({ hips: [0, 0.05, 0], handL: [0.07, 1.46, 0.10], handR: [-0.07, 1.46, 0.10], headTurn: [-0.05, 0, 0], footL: [0.02, 0.19, 0], toeL: 0.8, footR: [-0.09, 0.50, 0.10], toeR: 0.9 })],
      [2.75, makePose({ hips: [0, -0.06, 0], chestTurn: [-0.1, 0, 0], headTurn: [-0.08, 0, 0.12], handL: [0.44, 1.32, 0.06], handR: [-0.44, 1.32, 0.06], footL: [0.17, 0.115, 0.06], footR: [-0.12, 0.115, -0.06] })],
      [3.25, makePose({ hips: [0, -0.06, 0], chestTurn: [-0.1, 0, 0], headTurn: [-0.08, 0, 0.12], handL: [0.44, 1.32, 0.06], handR: [-0.44, 1.32, 0.06], footL: [0.17, 0.115, 0.06], footR: [-0.12, 0.115, -0.06] })], [3.6, null]],
    act: t => ({ turn: 0.1, spin: Math.PI * 6 * softly(t, 1.45, 2.65), face: t > 2.7 && t < 3.3 ? "shout" : "smile", shut: t > 0.4 && t < 1.1 }),
    beats: [[1.5, () => chirp(784, 988, 1175)], [2.75, r => { twinkles(r, 16, 1.4, ["#ff8fd0", "#fff176", "#ffffff"]); chirp(1568); }]] },

  // Floats up, crosses his legs and lets the ring do the work
  phoenix: { seconds: 4.6, keys: [
      [0.6, makePose({ hips: [0, -0.10, 0], chestTurn: [-0.03, 0, 0], headTurn: [0.05, 0, 0], handL: [0.36, 0.90, 0.20], handR: [-0.36, 0.90, 0.20], wristL: [-0.8, 0, 0], wristR: [-0.8, 0, 0], footL: [-0.13, 0.50, 0.17], footR: [0.13, 0.44, 0.22], toeL: 0.5, toeR: 0.5 })],
      [3.7, makePose({ hips: [0, -0.10, 0], chestTurn: [0.04, 0, 0], headTurn: [-0.02, 0, 0], handL: [0.36, 0.94, 0.20], handR: [-0.36, 0.94, 0.20], wristL: [-0.8, 0, 0], wristR: [-0.8, 0, 0], footL: [-0.13, 0.50, 0.17], footR: [0.13, 0.44, 0.22], toeL: 0.5, toeR: 0.5 })],
      [4.15, POSES.squat], [4.6, null]],
    act: t => ({ turn: 0.15, lift: during(t, 0.2, 4.1, 0.6) * (0.10 + Math.sin(t * 3) * 0.05), power: during(t, 0.5, 3.9), shut: t > 0.7 && t < 3.6 }),
    beats: [[0.5, () => { tone("sine", 262, 392, 1.2, 0.08); tone("sine", 392, 523, 1.6, 0.07, 0.5); }], ...[0.9, 1.4, 1.9, 2.4, 2.9, 3.4].map(when => [when, r => twinkles(r, 5, 0.9, ["#ffd54f", "#b388ff", "#ffffff"], 1.1)])] },

  // Up goes the leg. Out comes the regret. Then he waves it at everybody else
  unclePoop: { seconds: 4.0, keys: [
      [0.5, makePose({ hips: [0, -0.10, 0], chestTurn: [0.16, 0, 0], headTurn: [0.10, 0, 0], handL: [0.24, 0.80, 0.24], handR: [-0.24, 0.80, 0.24], footL: [0.15, 0.115, 0.04], footR: [-0.15, 0.115, 0.04] })],
      [0.9, makePose({ hips: [0.09, 0, 0], hipsTurn: [0, 0, -0.30], chestTurn: [0.05, 0, 0.16], headTurn: [0, 0, 0.18], handL: [0.44, 1.05, 0.06], handR: [-0.40, 0.95, 0.10], footL: [0.15, 0.115, 0.02], footR: [-0.36, 0.40, 0.04] })],
      [1.9, makePose({ hips: [0.09, 0, 0], hipsTurn: [0, 0, -0.30], chestTurn: [0.05, 0, 0.16], headTurn: [0, 0, 0.18], handL: [0.44, 1.05, 0.06], handR: [-0.40, 0.95, 0.10], footL: [0.15, 0.115, 0.02], footR: [-0.36, 0.42, 0.04] })],
      ...[0, 1, 2, 3, 4].map(i => [2.2 + i * 0.22, makePose({ hips: [0, 0, 0], chestTurn: [-0.05, 0.1, 0], headTurn: [0, 0, i % 2 ? 0.08 : 0], handL: [0.28, 0.80, 0.10], handR: [i % 2 ? -0.46 : -0.12, 1.30, 0.26], footL: [0.13, 0.115, 0.05], footR: [-0.13, 0.115, -0.04] })]), [3.6, null]],
    act: t => ({ turn: 0.25, wheel: t > 1 && t < 1.8 ? Math.sin(t * 90) * 0.025 : 0, face: t < 0.95 && t > 0.3 ? "ouch" : t > 1 && t < 2 ? "shout" : "smile", squash: 1 - during(t, 0.2, 0.85) * 0.08 }),
    beats: [[1.0, r => { boredFart("unclePoop"); puffs(r, 10, 0.55, 1); }], [1.3, r => puffs(r, 8, 0.5, 1)], [1.6, r => puffs(r, 5, 0.5, 0.8)]] },

  // A royal wave for the peasants. Then a royal rumble. The floor feels it too
  poopiest: { seconds: 4.8, keys: [
      ...[0, 1, 2, 3].map(i => [0.5 + i * 0.35, makePose({ chestTurn: [-0.10, 0, 0], headTurn: [-0.10, 0, i % 2 ? 0.08 : -0.04], handL: [0.30, 0.86, 0.02], wristL: [0, 0, -0.5], handR: [-0.32, 1.34, 0.14], wristR: [0, 0, i % 2 ? 0.6 : -0.4], footL: [0.15, 0.115, 0.05], footR: [-0.15, 0.115, -0.02] })]),
      [1.95, makePose({ hips: [0, -0.14, 0], chestTurn: [0.10, 0, 0], headTurn: [0.05, 0, 0], handL: [0.36, 0.78, 0.18], handR: [-0.36, 0.78, 0.18], footL: [0.22, 0.115, 0.05], footR: [-0.22, 0.115, 0.05] })],
      [3.5, makePose({ hips: [0, -0.16, 0], chestTurn: [0.14, 0, 0], headTurn: [-0.05, 0, 0], handL: [0.36, 0.78, 0.18], handR: [-0.36, 0.78, 0.18], footL: [0.22, 0.115, 0.05], footR: [-0.22, 0.115, 0.05] })],
      [3.9, makePose({ hips: [0, 0.02, 0], chestTurn: [-0.20, 0, 0], headTurn: [-0.15, 0, 0], handL: [0.24, 0.84, -0.02], handR: [-0.24, 0.84, -0.02], footL: [0.15, 0.115, 0.05], footR: [-0.15, 0.115, -0.02] })], [4.8, null]],
    act: t => ({ turn: 0.25, wheel: during(t, 2.0, 3.5) * Math.sin(t * 70) * 0.022, squash: 1 + during(t, 2.0, 3.5) * Math.sin(t * 55) * 0.03, face: t > 1.8 && t < 3.5 ? "ouch" : t > 3.6 && t < 4.5 ? "shout" : "smile" }),
    beats: [[2.0, () => boredFart("poopiest")], ...[2.05, 2.4, 2.8, 3.2].map(when => [when, r => { puffs(r, 9, 0.35, 1.1); effects.runDust(spotBy(r, between(-0.4, 0.4), 0.05), r.facing); }])] },

  // Tips his hat, bows... toot. Nobody heard that. Did somebody hear that?
  pooperton: { seconds: 4.4, keys: [
      [0.4, makePose({ headTurn: [-0.05, 0, -0.05], handL: [0.30, 0.80, 0.02], handR: [-0.24, 1.52, 0.18], footL: [0.12, 0.115, 0.05], footR: [-0.12, 0.115, 0] })],
      [1.0, makePose({ hips: [0, -0.06, -0.05], hipsTurn: [0.28, 0, 0], chestTurn: [0.35, 0, 0], headTurn: [0.10, 0, 0], handL: [0.12, 0.92, -0.20], handR: [-0.44, 1.10, 0.20], footL: [0.12, 0.115, 0.14], footR: [-0.12, 0.115, -0.10] })],
      [1.5, makePose({ hips: [0, -0.06, -0.05], hipsTurn: [0.28, 0, 0], chestTurn: [0.35, 0, 0], headTurn: [0.10, 0, 0], handL: [0.12, 0.92, -0.20], handR: [-0.44, 1.10, 0.20], footL: [0.12, 0.115, 0.14], footR: [-0.12, 0.115, -0.10] })],
      [1.62, makePose({ hips: [0, 0.05, 0.02], chestTurn: [-0.10, 0, 0], headTurn: [-0.05, 0, 0], handL: [0.07, 1.18, 0.33], handR: [-0.07, 1.18, 0.33], footL: [0.07, 0.17, 0.02], footR: [-0.07, 0.17, 0.02], toeL: 0.5, toeR: 0.5 })],
      [2.2, makePose({ headTurn: [0, 0.55, 0], handL: [0.07, 1.16, 0.33], handR: [-0.07, 1.16, 0.33], footL: [0.07, 0.115, 0.02], footR: [-0.07, 0.115, 0.02] })],
      [2.8, makePose({ headTurn: [0, -0.55, 0], handL: [0.07, 1.16, 0.33], handR: [-0.07, 1.16, 0.33], footL: [0.07, 0.115, 0.02], footR: [-0.07, 0.115, 0.02] })],
      [3.3, makePose({ chestTurn: [-0.14, 0, 0], headTurn: [-0.16, 0, 0.08], handL: [0.30, 0.84, 0], wristL: [0, 0, -0.5], handR: [-0.30, 0.84, 0], footL: [0.12, 0.115, 0.05], footR: [-0.12, 0.115, 0] })], [4.4, null]],
    act: t => ({ turn: 0.3, face: t > 1.5 && t < 2.9 ? "ouch" : "smile", squash: 1 + during(t, 1.52, 1.85, 0.08) * 0.10 }),
    beats: [[0.4, () => chirp(784, 1047)], [1.52, r => { boredFart("pooperton"); puffs(r, 3, 0.6, 0.6); }], [1.75, r => floatUp("!", spotBy(r, 0.25, 2.3), "#ffe066")], [3.1, r => { boredFart("pooperton", { high: 1.4, volume: 0.3 }); puffs(r, 1, 0.6, 0.4); }]] },

  // Splat, boing, boing, BOING
  redy: { seconds: 3.2, keys: [[0.4, makePose({ handL: [0.40, 0.70, 0.10], handR: [-0.40, 0.70, 0.10] })], [0.9, makePose({ handL: [0.34, 1.35, 0], handR: [-0.34, 1.35, 0] })], [2.4, makePose({ handL: [0.40, 1.25, 0], handR: [-0.40, 1.25, 0] })], [3.2, null]],
    act: t => { const hop = hopping(t, 0.7, 2.5, 3), high = 0.35 + softly(t, 0.7, 2.2) * 0.75, down = t > 0.7 && t < 2.5; return { turn: 0.2, lift: hop * high, spin: Math.PI * 2 * softly(t, 1.95, 2.45), squash: down ? 0.72 + hop * 0.45 : 1 - during(t, 0.1, 0.72, 0.25) * 0.45 + during(t, 2.5, 3.0, 0.15) * Math.sin((t - 2.5) * 25) * 0.16, face: down ? "shout" : "smile" }; },
    beats: [0.7, 1.3, 1.9].map((when, i) => [when, r => { tone("sine", 200 + i * 70, 520 + i * 160, 0.22, 0.16); effects.ringDust(V(r.x, r.y + 0.04, 0), 0.4); }]) },

  // Sleepy little guy
  babyBear: { seconds: 6.4, keys: [
      [0.5, makePose({ headTurn: [0.08, 0, 0.12], handL: [0.07, 1.20, 0.30], handR: [-0.26, 0.78, 0.12] })], [0.8, makePose({ headTurn: [0.08, 0, 0.06], handL: [0.11, 1.22, 0.30], handR: [-0.26, 0.78, 0.12] })],
      [1.3, makePose({ hips: [0, 0.03, 0], chestTurn: [-0.20, 0, 0], headTurn: [-0.35, 0, 0], handL: [0.36, 1.36, 0], handR: [-0.36, 1.36, 0] })], [1.9, makePose({ hips: [0, 0.03, 0], chestTurn: [-0.20, 0, 0], headTurn: [-0.35, 0, 0], handL: [0.36, 1.36, 0], handR: [-0.36, 1.36, 0] })],
      [2.5, makePose({ hips: [0, -0.40, -0.05], chestTurn: [0.10, 0, 0], headTurn: [0.15, 0, 0.10], handL: [0.20, 0.80, 0.22], handR: [-0.20, 0.80, 0.22], footL: [0.17, 0.13, 0.42], footR: [-0.17, 0.13, 0.42], toeL: -0.7, toeR: -0.7 })],
      [3.7, makePose({ hips: [0, -0.40, -0.05], chestTurn: [0.22, 0, 0.10], headTurn: [0.40, 0, 0.30], handL: [0.20, 0.76, 0.22], handR: [-0.20, 0.76, 0.22], footL: [0.17, 0.13, 0.42], footR: [-0.17, 0.13, 0.42], toeL: -0.7, toeR: -0.7 })],
      [5.2, makePose({ hips: [0, -0.40, -0.05], chestTurn: [0.26, 0, 0.14], headTurn: [0.46, 0, 0.36], handL: [0.20, 0.76, 0.22], handR: [-0.20, 0.76, 0.22], footL: [0.17, 0.13, 0.42], footR: [-0.17, 0.13, 0.42], toeL: -0.7, toeR: -0.7 })],
      [5.35, makePose({ hips: [0, 0.05, 0], headTurn: [-0.1, 0, 0], handL: [0.40, 1.25, 0.05], handR: [-0.40, 1.25, 0.05], footL: [0.12, 0.20, 0.05], footR: [-0.12, 0.20, 0.05] })], [6.4, null]],
    act: t => ({ turn: 0.35, lift: hopping(t, 5.2, 5.6, 1) * 0.3, face: t > 1.1 && t < 1.95 ? "shout" : t > 5.2 && t < 5.8 ? "shout" : "smile", shut: t > 2.2 && t < 5.2 || t > 0.3 && t < 0.9 }),
    beats: [[1.2, () => tone("sine", 520, 300, 0.6, 0.12)], ...[3.0, 3.7, 4.4].map((when, i) => [when, r => { floatUp(i ? "Z" : "z", spotBy(r, 0.25, 0.95), "#bfe3ff", 0.22 + i * 0.05); tone("sine", 150, 110, 0.4, 0.07); }]), [5.2, r => { floatUp("!", spotBy(r, 0, 1.45), "#ffe066"); chirp(880, 1175); }]] },

  // Is anybody watching? No? Heh heh heh... oh! Hello! Just whistling
  uncleEd: { seconds: 5.4, keys: [
      [0.4, makePose({ hips: [0, -0.06, 0], chestTurn: [0.18, 0, 0], headTurn: [0.10, 0.7, 0], handL: [0.05, 0.98, 0.27], handR: [-0.05, 0.98, 0.27], wristL: [-0.9, 0, 0], wristR: [-0.9, 0, 0] })],
      [1.0, makePose({ hips: [0, -0.06, 0], chestTurn: [0.18, 0, 0], headTurn: [0.10, -0.7, 0], handL: [0.05, 0.98, 0.27], handR: [-0.05, 0.98, 0.27], wristL: [-0.9, 0, 0], wristR: [-0.9, 0, 0] })],
      ...Array.from({ length: 9 }, (_, i) => [1.4 + i * 0.16, makePose({ hips: [0, -0.08 - i % 2 * 0.03, 0], chestTurn: [0.26 - i % 2 * 0.08, 0, 0], headTurn: [-0.04 + i % 2 * 0.06, 0, 0], handL: [0.05 + i % 2 * 0.05, 1.04, 0.27], handR: [-0.05 - i % 2 * 0.05, 1.04, 0.27], wristL: [-0.9, 0, 0], wristR: [-0.9, 0, 0] })]),
      [2.95, makePose({ hips: [0, 0.03, 0], chestTurn: [-0.10, 0, 0], headTurn: [-0.12, 0, 0], handL: [0.16, 0.78, -0.20], handR: [-0.16, 0.78, -0.20] })],
      ...[0, 1, 2, 3].map(i => [3.4 + i * 0.4, makePose({ hips: [i % 2 ? 0.03 : -0.03, 0, 0], chestTurn: [-0.10, 0, 0], headTurn: [-0.26, 0.2, i % 2 ? 0.12 : -0.12], handL: [0.16, 0.78, -0.20], handR: [-0.16, 0.78, -0.20] })]), [5.4, null]],
    act: t => ({ turn: 0.3, face: t > 1.15 && t < 2.85 ? "evil" : t > 2.85 && t < 3.1 ? "ouch" : "smile" }),
    beats: [[1.4, () => { for (let i = 0; i < 5; i++) tone("triangle", 165 - i * 6, 120, 0.12, 0.2, i * 0.29); }], [2.85, r => floatUp("!", spotBy(r, 0.3, 2.25), "#ffe066")],
      ...[[3.3, 988], [3.7, 1175], [4.1, 1047]].map(([when, f]) => [when, r => { tone("sine", f, f * 1.06, 0.28, 0.10); floatUp("♪", spotBy(r, 0.4, 1.95), "#7df9ff", 0.30); }])] },

  // The itch. THE ITCH. Ahhh
  otis: { seconds: 4.4, pose(t, facing) {
      const sit = during(t, 0.2, 4.1, 0.5), itch = during(t, 0.8, 2.9, 0.25), kick = Math.sin(t * 34) * itch, sigh = during(t, 3.0, 3.9, 0.25), [near, far] = facing > 0 ? ["R", "L"] : ["L", "R"], s = -facing;      // scratch on the side we can see
      return makeDog({ hips: [0, -0.27 * sit, -0.05 * sit], hipsTurn: [-0.46 * sit, 0, s * 0.10 * itch], chestTurn: [0.10 * sit, 0, 0], headTurn: [0.30 * sit - 0.45 * sigh, s * 0.35 * itch, s * 0.42 * itch + kick * 0.05],
        handL: [0, 0, -0.10 * sit], handR: [0, 0, -0.10 * sit], ["foot" + near]: [s * (0.08 * sit + 0.14 * itch), 0.55 * itch + kick * 0.09, 0.20 * sit + 0.40 * itch], ["foot" + far]: [-s * 0.06 * sit, 0, 0.20 * sit], ["toe" + near]: 0.5 * itch }); },
    act: t => ({ turn: 0.85, face: t > 0.8 && t < 2.9 ? "ouch" : t > 3 && t < 3.9 ? "shout" : "smile" }),
    beats: [...Array.from({ length: 9 }, (_, i) => [0.9 + i * 0.22, r => { hiss("bandpass", 1500, 900, 0.06, 0.10); effects.addBit("puff", spotBy(r, 0.3, 1.0), V(between(-0.8, 0.8), between(0.4, 1.2), 0.3), ["#c9a3e8"], 0.04, 0.35, 0.5); }]), [3.0, () => tone("sine", 330, 180, 0.6, 0.13)]] },

  // That tail has been following her all day
  daisy: { seconds: 4.0, pose(t) {
      const chase = during(t, 0.3, 2.5, 0.25), bow = during(t, 2.7, 3.8, 0.25), run = dogRun(t * 3.6);
      return blendPoses(blendPoses(dogIdle(t), Object.assign({}, run, { chestTurn: [0, 0.5, 0], headTurn: [0.15, 0.75, 0.15] }), chase), playBow, bow); },
    act: t => ({ turn: 0.95, spin: Math.PI * 8 * softly(t, 0.3, 2.6), lift: hopping(t, 2.75, 3.65, 3) * 0.09, face: t > 0.4 ? t < 3.8 ? "shout" : "smile" : "smile", wheel: during(t, 2.5, 3.0) * Math.sin(t * 14) * 0.07 }),
    beats: [...[0.6, 1.0, 1.4, 1.8, 2.2].map(when => [when, r => { effects.runDust(V(r.x, r.y + 0.05, 0.2), between(-1, 1) > 0 ? 1 : -1); hiss("bandpass", 600, 1200, 0.1, 0.07); }]), [2.9, () => { for (const wait of [0, 0.25]) tone("sawtooth", 520, 300, 0.08, 0.10, wait); }]] },

  // Shakes itself off like a wet dog, then scuttles after nothing
  beard: { seconds: 4.0, pose: t => lump({ hips: [0, -0.10 * during(t, 0.1, 0.6) + 0.10 * during(t, 0.6, 1.8), 0], hipsTurn: [0.05, during(t, 0.6, 1.8) * Math.sin(t * 40) * 0.30, during(t, 0.6, 1.8) * Math.sin(t * 40 + 1) * 0.16] }),
    act: t => ({ turn: 0.15, spin: during(t, 0.6, 1.8) * Math.sin(t * 40) * 0.45 + Math.PI * 4 * softly(t, 2.1, 3.7), rush: during(t, 2.1, 3.7) * 6, squash: 1 + during(t, 0.7, 1.8) * 0.12, face: t > 0.6 && t < 1.8 ? "ouch" : t > 2 && t < 3.7 ? "shout" : "smile" }),
    beats: [...[0.7, 0.9, 1.1, 1.3, 1.5].map(when => [when, r => { effects.burst("star", spotBy(r, 0, 0.6, 0.2), 6, 2.6, WHISKERS, 0.045, 0.6, 5); hiss("bandpass", 2200, 1400, 0.09, 0.10); }]), ...Array.from({ length: 8 }, (_, i) => [2.15 + i * 0.19, () => tone("square", 300 + i % 2 * 80, 250, 0.03, 0.035)])] },

  // A loop-the-loop, then right up to the glass: blub
  bumblebee: { seconds: 4.4, pose: t => swim({ hips: [0, Math.sin(t * 2.2) * 0.05, during(t, 2.2, 4.0, 0.4) * 0.12], hipsTurn: [0, Math.sin(t * 5) * 0.12, 0] }),
    act: t => ({ turn: 1.1 - 1.0 * during(t, 2.0, 4.1, 0.4), flip: -Math.PI * 2 * softly(t, 0.3, 1.7), lift: during(t, 0.2, 1.9, 0.7) * 0.42, face: t > 2.3 && t < 3.9 ? "shout" : "smile", squash: 1 + (t > 2.4 && t < 3.9 ? Math.sin((t - 2.4) * 12.6) * 0.06 : 0) }),
    beats: [[0.3, () => tone("sine", 300, 900, 0.6, 0.10)], ...[0.5, 0.9, 1.3].map(when => [when, r => effects.burst("puff", spotBy(r, 0, 0.7), 5, 0.8, BUBBLES, 0.05, 0.8, -1.5)]), ...[2.5, 3.0, 3.5].map(when => [when, r => { tone("sine", 260, 520, 0.09, 0.15); effects.burst("puff", spotBy(r, 0.05, 0.95, 0.75), 4, 0.5, BUBBLES, 0.065, 0.9, -2.2); }])] },

  // The floor will be spotless. The floor will be SPOTLESS
  cleanQueen: { seconds: 4.4, keys: [
      ...[0, 1, 2, 3, 4, 5].map(i => [0.4 + i * 0.42, makePose({ hips: [i % 2 ? 0.04 : -0.04, -0.04, 0], hipsTurn: [0.06, i % 2 ? 0.25 : -0.25, 0], chestTurn: [0.18, i % 2 ? 0.2 : -0.2, 0], headTurn: [0.16, 0, 0], handL: [i % 2 ? 0.26 : 0.02, 1.02, 0.30], handR: [i % 2 ? 0.02 : -0.26, 0.82, 0.32], footL: [0.13, 0.115, 0.08], footR: [-0.13, 0.115, -0.06] })]),
      [3.0, makePose({ hips: [0, 0.01, 0], chestTurn: [-0.08, 0, 0], headTurn: [-0.04, 0, 0.10], handL: [0.25, 0.82, 0], wristL: [0, 0, -0.5], handR: [-0.10, 1.30, 0.30] })], [3.5, makePose({ hips: [0, 0.01, 0], chestTurn: [-0.08, 0, 0], headTurn: [-0.04, 0, 0.10], handL: [0.25, 0.82, 0], wristL: [0, 0, -0.5], handR: [-0.40, 1.36, 0.22] })], [4.4, null]],
    act: t => ({ turn: 0.2, broom: t > 0.15 && t < 2.75, face: t > 2.9 && t < 3.9 ? "shout" : "smile" }),
    beats: [...[0, 1, 2, 3, 4].map(i => [0.45 + i * 0.42, r => { hiss("bandpass", 1800, 3200, 0.22, 0.09); for (let k = 0; k < 4; k++) effects.addBit("puff", spotBy(r, i % 2 ? 0.3 : -0.3, 0.08, 0.5), V((i % 2 ? 1 : -1) * r.facing * between(0.5, 1.4), between(0.2, 0.6), 0.2), DUST, 0.05, 0.4, 0.3); }]), [3.1, r => { twinkles(r, 14, 1.2, SPARKLE, 1.8); chirp(1319, 1568, 2093); }]] },

  // Tips onto one corner and spins there, because squares know how to have fun
  blocky: { seconds: 4.2, pose: () => lump({}),
    act: t => { const up = during(t, 0.4, 3.3, 0.45); return { turn: 0.15, wheel: up * Math.PI / 4, lift: up * 0.235, spin: Math.PI * 6 * softly(t, 0.8, 3.0), squash: t > 3.3 ? 1 - during(t, 3.3, 3.75, 0.12) * 0.25 : 1, face: t > 0.7 && t < 3.1 ? "shout" : t > 3.3 && t < 3.6 ? "ouch" : "smile" }; },
    beats: [[0.8, () => { for (let i = 0; i < 12; i++) tone("square", 262 * 2 ** ([0, 4, 7, 12][i % 4] / 12), 262 * 2 ** ([0, 4, 7, 12][i % 4] / 12), 0.07, 0.04, i * 0.17); }], [3.28, r => { tone("sine", 140, 60, 0.14, 0.28); effects.ringDust(V(r.x, r.y + 0.04, 0), 0.6); }]] },

  // Everybody do the Gingy
  gingy: { seconds: 4.4, keys: [
      ...Array.from({ length: 8 }, (_, i) => [0.35 + i * 0.36, makePose({ hips: [i % 2 ? 0.07 : -0.07, i % 2 ? -0.02 : -0.02, 0], hipsTurn: [0, 0, i % 2 ? 0.12 : -0.12], chestTurn: [0, 0, i % 2 ? -0.16 : 0.16], headTurn: [0, 0, i % 2 ? 0.14 : -0.14], handL: i % 2 ? [0.50, 1.48, 0.05] : [0.46, 0.80, 0.05], handR: i % 2 ? [-0.46, 0.80, 0.05] : [-0.50, 1.48, 0.05], footL: [0.235, i % 2 ? 0.115 : 0.22, 0.03], footR: [-0.235, i % 2 ? 0.22 : 0.115, 0.03] })]),
      [3.5, makePose({ hips: [0, 0.02, 0], handL: [0.50, 1.40, 0.05], handR: [-0.50, 1.40, 0.05], footL: [0.27, 0.115, 0.03], footR: [-0.27, 0.115, 0.03] })], [3.85, makePose({ hips: [0, 0.02, 0], handL: [0.50, 1.44, 0.05], handR: [-0.50, 1.44, 0.05], footL: [0.27, 0.115, 0.03], footR: [-0.27, 0.115, 0.03] })], [4.4, null]],
    act: t => ({ turn: 0.1, spin: Math.PI * 2 * softly(t, 2.95, 3.5), face: t > 0.3 && t < 3.9 ? "shout" : "smile" }),
    beats: [...[523, 659, 784, 659, 523, 659, 880, 784].map((f, i) => [0.35 + i * 0.36, r => { tone("triangle", f, f, 0.16, 0.12); if (i % 2) floatUp(i % 4 === 1 ? "♪" : "♫", spotBy(r, i % 4 === 1 ? 0.6 : -0.6, 1.95), i % 4 === 1 ? "#ff8fd0" : "#9cf6a8", 0.30); }]), [3.5, r => { twinkles(r, 14, 1.5, ["#ff5fa2", "#ffe066", "#7df9ff", "#ffffff"]); chirp(1047, 1319); }]] },

  // Hold it... hold it... HOLD IT... nope
  butt: { seconds: 4.4, pose: t => lump({ hips: [0, 0, 0], hipsTurn: [during(t, 1.6, 2.9, 0.1) * 0.18, 0, during(t, 1.6, 2.9, 0.1) * Math.sin((t - 1.6) * 15) * 0.12], footL: [0.12 - 0.05 * during(t, 0.2, 1.6), 0.115, 0.03], footR: [-0.12 + 0.05 * during(t, 0.2, 1.6), 0.115, 0.03] }),
    act: t => { const hold = softly(t, 0.2, 1.5) * (1 - softly(t, 1.5, 1.62)); return { turn: 0.45, squash: 1 - hold * 0.20 + during(t, 1.55, 3.0, 0.1) * 0.06, wheel: hold * Math.sin(t * 60) * 0.045, lift: hopping(t, 1.6, 2.85, 4) * 0.34, face: t > 0.2 && t < 1.55 ? "ouch" : t < 2.9 && t > 1.55 ? "shout" : "smile", shut: t > 3.0 && t < 3.9 }; },
    beats: [[0.5, () => { for (let i = 0; i < 6; i++) tone("sine", 300 + i * 60, 330 + i * 60, 0.10, 0.06, i * 0.16); }], ...[0, 1, 2, 3].map(i => [1.6 + i * 0.3125, r => { boredFart("butt", { high: 0.9 + i * 0.16, volume: picking ? 0.35 : 0.6 }); puffs(r, 6, 0.3, 0.9, -0.3); }]), [3.1, () => tone("sine", 440, 260, 0.5, 0.10)]] }
};

// Find the pose for this moment, gliding from one key to the next
function boredPose(show, t, standing, facing) {
  if (show.pose) return show.pose(t, facing);
  let before = 0, from = standing;
  for (const [when, pose] of show.keys) { const to = pose || standing; if (t <= when) return blendPoses(from, to, softly(t, before, when)); before = when; from = to; }
  return standing;
}
// Can they afford to goof off right now?
const canBeBored = rule => rule.state === "free" && rule.grounded && Math.abs(rule.vx) < 0.3 && !rule.downHeld && !rule.cheering && !rule.item && !rule.freeze && !match.smash && match.countdown <= 0 && match.winner === null && !(picking && tab === "moves");
// Called for every fighter, 60 times a second. Gives back what to do now, or null
function getBored(view, dt) {
  const { rule } = view, show = BORED[view.kind]; if (!canBeBored(rule)) { view.still = 0; return null; }
  const before = view.still || 0, first = BORED_AFTER + rule.index * 1.7, round = show.seconds + BORED_AGAIN; view.still = before + dt; if (view.still < first) return null;   // take turns
  const t = (view.still - first) % round, was = t < dt ? -1 : t - dt; if (t > show.seconds) return null;
  for (const [when, happen] of show.beats) if (when > was && when <= t) happen(rule);
  const now = Object.assign({ t, turn: 0.72, spin: 0, flip: 0, wheel: 0, lift: 0, squash: 1 }, show.act(t));
  if (picking && now.lift > 0.25) now.lift = 0.25 + (now.lift - 0.25) * 0.15;            // smaller hops on the showdown screen, so nobody's head leaves the picture
  return now;
}
