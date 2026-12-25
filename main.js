// =====================================================================
// main.js: THE LOOK TEST
// Sage and Phoenix on Coachwood: stand, run, and one attack each.
// There's no fighting yet. This is only to check how the game LOOKS.
//   Part 1. Lights and camera      Part 3. Keys and buttons
//   Part 2. The fighters           Part 4. The game loop
// =====================================================================

// ----- Part 1. Lights and camera -----
const screenBox = document.getElementById("screen");
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;   // keeps toy colors bright
renderer.toneMappingExposure = 1.0;
screenBox.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.5, 600);

const sun = new THREE.DirectionalLight("#fff1d8", 2.7);
sun.position.set(-5, 11, 8.5);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 1, far: 34 });
sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.035; sun.shadow.radius = 4;
scene.add(sun, new THREE.HemisphereLight("#d6eaff", "#d8bd94", 0.85));
const backLight = new THREE.DirectionalLight("#a9d4ff", 1.1);  // a cool light from behind, to outline everyone
backLight.position.set(6, 5, -9);
scene.add(backLight);

// Soft reflections: a tiny pretend room with a blue ceiling and big white lamps
{
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: "varying float up; void main() { up = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying float up; void main() { gl_FragColor = vec4(mix(mix(vec3(.80,.86,.88), vec3(.30,.55,.95), smoothstep(0., .8, up)), vec3(.62,.58,.44), smoothstep(.0, -.35, up)), 1.); }"
  })));
  for (const [x, y, z, w, h] of [[-9, 9, 9, 7, 5], [10, 6, 7, 3, 7], [0, 14, -4, 9, 5]]) {
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.7, 5.2), side: THREE.DoubleSide }));
    lamp.position.set(x, y, z); lamp.lookAt(0, 0, 0); room.add(lamp);
  }
  const maker = new THREE.PMREMGenerator(renderer);
  scene.environment = maker.fromScene(room, 0.03).texture;
  scene.environmentIntensity = 0.55;
}

// ----- Graphics levels -----
// Auto starts in the middle. If the game can't keep up, it steps down by itself.
//   sharp = pixels drawn per screen pixel. Retina screens can use 2, but that's 4x the work of 1!
const LEVELS = [
  { sharp: 2,    glow: true,  shadows: 2048 },
  { sharp: 1.25, glow: false, shadows: 1024 },
  { sharp: 1,    glow: false, shadows: 1024 },
  { sharp: 0.75, glow: false, shadows: 512 },
  { sharp: 0.55, glow: false, shadows: 512 }
];
let composer = null, level = 1, quality = /[?&]low/.test(location.search) ? "Low" : "Auto";
const speed = { frames: 0, time: 0, warmup: 30, mayClimb: false };
{
  // Only try the fancy level by itself on a strong graphics card
  const gl = renderer.getContext(), info = gl.getExtension("WEBGL_debug_renderer_info");
  const card = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  speed.mayClimb = /nvidia|geforce|radeon|apple m\d/i.test(card) && !/intel/i.test(card);
}
function setQuality(name) {
  quality = name;
  setLevel(name === "High" ? 0 : name === "Low" ? 3 : 1);
}
function setLevel(number) {
  level = number;
  const { sharp, glow, shadows } = LEVELS[level];
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2, sharp));
  if (sun.shadow.mapSize.x !== shadows) {
    sun.shadow.mapSize.set(shadows, shadows);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  if (composer) { composer.passes.forEach(pass => pass.dispose && pass.dispose()); composer.dispose(); composer = null; }
  if (glow) {   // bloom makes bright things glow
    composer = new THREE.EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
    composer.addPass(new THREE.RenderPass(scene, camera));
    composer.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), 0.30, 0.5, 1.15));
    composer.addPass(new THREE.OutputPass());
  }
  Object.assign(speed, { frames: 0, time: 0, warmup: 30 });
  resize();
}
// Called once per picture with how long it took, in seconds
function watchSpeed(seconds) {
  if (seconds > 0.25) return;                       // you switched tabs: doesn't count
  if (speed.warmup > 0) { speed.warmup--; return; } // the first few are always slow
  speed.frames++; speed.time += seconds;
  if (speed.frames < 45 && speed.time < 1.5) return;
  const average = speed.time / speed.frames;
  speed.frames = speed.time = 0;
  if (quality === "High") return;                   // you asked for it, you get it
  if (average > 1 / 50 && level < LEVELS.length - 1) { speed.mayClimb = false; setLevel(level + 1); }
  else if (average < 1 / 57 && speed.mayClimb && level === 1 && quality === "Auto") { speed.mayClimb = false; setLevel(0); }
}
function resize() {
  const w = screenBox.clientWidth, h = screenBox.clientHeight;
  renderer.setSize(w, h);
  if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);

const view = { closeUp: false, turn: 0, tilt: 0, zoom: 1, middle: V(0, 1.6, 0), distance: 15 };
function updateCamera(dt) {
  const hero = fighters[chosen].x, other = fighters[1 - chosen].x;
  const spread = Math.abs(hero - other);
  const narrow = Math.max(1, 1.5 / camera.aspect);     // back up on tall phone screens
  const middle = view.closeUp ? V(hero, 1.08, 0) : V((hero + other) / 2 * 0.8, 1.5, 0);
  const distance = (view.closeUp ? 5.6 : Math.max(14.5, 11.5 + spread * 0.95)) * view.zoom * narrow;
  const ease = 1 - Math.exp(-dt * (view.closeUp ? 9 : 4));
  view.middle.lerp(middle, ease); view.distance += (distance - view.distance) * ease;
  const tilt = THREE.MathUtils.clamp((view.closeUp ? 0.07 : 0.12) + view.tilt, -0.05, 1.2);
  camera.position.set(Math.sin(view.turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(view.turn) * Math.cos(tilt))
    .multiplyScalar(view.distance).add(view.middle);
  camera.lookAt(view.middle);
}


// ----- Part 2. The fighters -----
class Fighter {
  constructor(name, body, x, facing) {
    Object.assign(this, { name, body, x, facing, speed: 0, step: 0, clock: Math.random() * 3, attackTime: -1, lastFoot: 0 });
    this.turn = facing * 0.8;
    this.pose = body.idle(0);
    scene.add(body.puppet.root);
  }
  attack() { if (this.attackTime < 0) { this.attackTime = 0; this.acted = false; } }
  update(dt, move) {
    const { body } = this, attack = ATTACKS[body.attack];
    this.clock += dt;
    const attacking = this.attackTime >= 0;
    if (move && !attacking) this.facing = move;
    const wanted = attacking ? 0 : move * RUN_SPEED;
    this.speed += (wanted - this.speed) * (1 - Math.exp(-dt * (move ? 14 : 11)));
    this.x = THREE.MathUtils.clamp(this.x + this.speed * dt, -STAGE_HALF_WIDTH, STAGE_HALF_WIDTH);

    // Which pose are we heading for?
    let goal = body.idle(this.clock), snap = 13;
    const running = Math.min(1, Math.abs(this.speed) / RUN_SPEED);
    if (attacking) {
      this.attackTime += dt;
      goal = attackPose(attack, this.attackTime, goal); snap = 45;
      if (!this.acted && this.attackTime >= attack.act) { this.acted = true; this.release(); }
      if (this.attackTime >= attack.length) this.attackTime = -1;
    } else if (running > 0.12) {
      this.step += dt / RUN_STRIDE_SECONDS * running;
      goal = blendPoses(goal, body.run(this.step), Math.min(1, running * 1.3)); snap = 34;
      const foot = Math.floor(this.step * 2);
      if (foot !== this.lastFoot) { this.lastFoot = foot; effects.runDust(V(this.x - this.facing * 0.1, 0.05, 0.1), this.facing); }
    }
    this.pose = blendPoses(this.pose, goal, 1 - Math.exp(-dt * snap));

    // 0 = looking at the camera, 1.57 = looking sideways. Turned a little so we see their face.
    const face = this.facing * (attacking ? 1.32 : 0.72 + running * 0.62);
    this.turn += (face - this.turn) * (1 - Math.exp(-dt * 15));
    const { root } = body.puppet;
    root.position.set(this.x, 0, 0); root.rotation.y = this.turn;
    body.puppet.applyPose(this.pose);
    root.updateMatrixWorld(true);
    body.face.update(dt, attacking ? "shout" : "smile");
    body.update(dt, this);
    for (const thing of body.puppet.swings) thing.update(dt);
  }
  release() {
    const from = this.body.puppet.worldSpot("handR", -0.06, -0.06, 0); from.z = 0;
    if (this.body.attack === "glueBomb") effects.throwGlue(from.add(V(this.facing * 0.1, 0.05, 0)), this.facing);
    else effects.throwBolt(from.add(V(this.facing * 0.3, 0.02, 0)), this.facing);
  }
}


// ----- Part 3. Keys and buttons -----
const held = {};
const KEYS = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", KeyJ: "attack", Space: "attack", KeyS: "swap", Digit1: "sage", Digit2: "phoenix", KeyC: "camera", KeyG: "quality" };
function press(action) {
  held[action] = true;
  if (action === "attack") fighters[chosen].attack();
  if (action === "swap") choose(1 - chosen);
  if (action === "sage") choose(0);
  if (action === "phoenix") choose(1);
  if (action === "camera") { view.closeUp = !view.closeUp; view.turn = view.tilt = 0; view.zoom = 1; showLabels(); }
  if (action === "quality") { setQuality({ Auto: "High", High: "Low", Low: "Auto" }[quality]); showLabels(); }
}
function choose(index) { chosen = index; held.left = held.right = false; showLabels(); }
function showLabels() {
  document.getElementById("who").textContent = "You are " + fighters[chosen].name;
  document.querySelector("[data-do=attack] span").textContent = chosen ? "Arcane Bolt" : "Glue Bomb";
  document.querySelector("[data-do=swap] span").textContent = "Be " + fighters[1 - chosen].name;
  document.querySelector("[data-do=camera] span").textContent = view.closeUp ? "Fight view" : "Close-up";
  document.querySelector("[data-do=quality] span").textContent = "Graphics: " + quality;
}
window.addEventListener("keydown", e => {
  const action = KEYS[e.code];
  if (!action || e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault(); if (!e.repeat) press(action);
});
window.addEventListener("keyup", e => { if (KEYS[e.code]) held[KEYS[e.code]] = false; });
window.addEventListener("blur", () => { for (const k in held) held[k] = false; });
for (const button of document.querySelectorAll("[data-do]")) {
  const action = button.dataset.do;
  button.addEventListener("pointerdown", e => { e.preventDefault(); button.setPointerCapture(e.pointerId); press(action); });
  for (const end of ["pointerup", "pointercancel"]) button.addEventListener(end, () => { held[action] = false; });
  button.addEventListener("keydown", e => { if (e.code === "Enter") press(action); });
  button.addEventListener("contextmenu", e => e.preventDefault());
}
// Drag to look around, scroll to zoom
renderer.domElement.addEventListener("pointerdown", e => { view.drag = [e.clientX, e.clientY]; renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener("pointermove", e => {
  if (!view.drag) return;
  view.turn -= (e.clientX - view.drag[0]) * 0.006; view.tilt += (e.clientY - view.drag[1]) * 0.005;
  view.tilt = THREE.MathUtils.clamp(view.tilt, -0.2, 1.1); view.drag = [e.clientX, e.clientY];
});
for (const end of ["pointerup", "pointercancel"]) renderer.domElement.addEventListener(end, () => { view.drag = null; });
renderer.domElement.addEventListener("wheel", e => { e.preventDefault(); view.zoom = THREE.MathUtils.clamp(view.zoom * Math.exp(e.deltaY * 0.001), 0.45, 1.7); }, { passive: false });


// ----- Part 4. The game loop -----
// The game always moves in steps of 1/60 second, so it plays the same on every computer.
const STEP = 1 / 60;
let chosen = 0, fighters = [], effects, stage, gameTime = 0, leftover = 0, lastTime = 0;

function advance() {
  gameTime += STEP;
  const move = (held.right ? 1 : 0) - (held.left ? 1 : 0);
  fighters.forEach((fighter, i) => fighter.update(STEP, i === chosen ? move : 0));
  effects.update(STEP, floorHeight);
  stage.update(STEP, gameTime);
  updateCamera(STEP);
}
function draw() {
  for (const fighter of fighters) for (const thing of fighter.body.puppet.swings) if (thing.beforeDraw) thing.beforeDraw();
  if (composer) composer.render(); else renderer.render(scene, camera);
}
function loop(now) {
  requestAnimationFrame(loop);
  let passed = (now - lastTime) / 1000; lastTime = now;
  watchSpeed(passed);
  // On a normal 60-a-second screen, take exactly one step per picture. Without this,
  // tiny timing wobbles give 0 steps, then 2, and running looks jerky.
  if (Math.abs(passed - STEP) < STEP * 0.3) { passed = STEP; leftover = 0; }
  leftover = Math.min(0.1, leftover + passed + 1e-6);
  while (leftover >= STEP) { leftover -= STEP; advance(); }
  draw();
}

// Let the "Sculpting..." message show before the heavy work starts
setTimeout(() => {
  effects = new Effects(scene);
  stage = buildCoachwood(scene);
  fighters = [new Fighter("Sage", buildSage(), -1.5, 1), new Fighter("Phoenix", buildPhoenix(scene), 1.5, -1)];
  setQuality(quality);
  showLabels();
  for (let i = 0; i < 60; i++) advance();   // let the hair and cape settle
  draw();
  document.getElementById("loading").remove();
  document.body.classList.add("ready");
  if (!/[?&]still/.test(location.search)) requestAnimationFrame(now => { lastTime = now; loop(now); });
}, 60);
