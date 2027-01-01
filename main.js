// =====================================================================
// main.js: PUTTING IT ALL ON SCREEN
// fight.js decides what happens. This file shows it and passes along keys.
//   Part 1. Lights, camera, speed     Part 4. Keys and buttons
//   Part 2. The fighters on screen    Part 5. The game loop
//   Part 3. Reacting to the fight     (The menus are in menu.js)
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
const skyLight = new THREE.HemisphereLight("#d6eaff", "#d8bd94", 0.85);
scene.add(sun, skyLight);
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
  camera.aspect = w / (typeof picking !== "undefined" && picking ? $("showdown").clientHeight : h); camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);

// The camera keeps everyone in the picture, and backs up when they spread out
const view = { turn: 0, tilt: 0, zoom: 1, middle: V(0, 2, 0), distance: 17, shake: 0 };
function updateCamera(dt) {
  if (finalShow.aim(camera)) return;                    // a movie, or someone showing off
  const seen = match ? match.fighters.filter(f => f.state !== "gone") : [];
  const xs = seen.map(f => limit(f.x, -12, 12)), ys = seen.map(f => limit(f.y, -5, 10));
  if (!xs.length) { xs.push(0); ys.push(0); }
  const close = picking && tab === "moves" && match && !match.smash;                                   // the move list: come closer
  const side = close ? 1.6 : 3.2, left = Math.min(...xs) - side, right = Math.max(...xs) + side, low = Math.min(...ys, 1) - (close ? 1.9 : 2.5), high = Math.max(...ys) + (close ? 2.5 : 3.4);
  const tall = Math.max(high - low, (right - left) / camera.aspect, close ? 4.4 : 6.4);
  const distance = tall / (2 * Math.tan(camera.fov * Math.PI / 360)) * view.zoom;
  const middle = V((left + right) / 2, (low + high) / 2, 0);
  const ease = 1 - Math.exp(-dt * 4.5);
  view.middle.lerp(middle, ease); view.distance += (distance - view.distance) * ease;
  const tilt = THREE.MathUtils.clamp(0.10 + view.tilt, -0.05, 1.2);
  camera.position.set(Math.sin(view.turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(view.turn) * Math.cos(tilt)).multiplyScalar(view.distance).add(view.middle);
  camera.lookAt(view.middle);
  if (view.shake > 0.01) {
    camera.position.x += Math.sin(gameTime * 71) * view.shake * 0.2; camera.position.y += Math.cos(gameTime * 83) * view.shake * 0.2;
    view.shake *= Math.exp(-dt * 7);
  }
}


// ----- Part 2. The fighters on screen -----
const LOOKS = {
  sage:    { build: buildSage, color: "#c77dff", swoosh: "#ff9be0", sparks: GLITTER },
  phoenix: { build: buildPhoenix, color: "#ffa726", swoosh: "#ffc04d", sparks: MAGIC },
  unclePoop: { build: buildUnclePoop, color: "#b9772f", swoosh: "#c4e86b", sparks: STINK },
  poopiest: { build: buildPoopiest, color: "#e0a21a", swoosh: "#a6d83a", sparks: STINK },
  pooperton: { build: buildPooperton, color: "#e0566b", swoosh: "#ffd98a", sparks: CORN },
  redy: { build: buildRedy, color: "#ff5252", swoosh: "#ff8a80", sparks: RAINBOW },
  babyBear: { build: buildBabyBear, color: "#c98a4b", swoosh: "#ffd35c", sparks: HONEY },
  uncleEd: { build: buildUncleEd, color: "#8b5cf6", swoosh: "#b35cff", sparks: SWIRL },
  otis: { build: buildOtis, color: "#a05ce0", swoosh: "#d9a8ff", sparks: BARK },
  daisy: { build: buildDaisy, color: "#d9534f", swoosh: "#ffc27a", sparks: HOWL },
  beard: { build: buildBeard, color: "#a9714b", swoosh: "#e0b088", sparks: WHISKERS },
  bumblebee: { build: buildBumblebee, color: "#ffc21a", swoosh: "#8fe3ff", sparks: BUBBLES },
  cleanQueen: { build: buildCleanQueen, color: "#19c3b2", swoosh: "#b8fff4", sparks: SPARKLE },
  blocky: { build: buildBlocky, color: "#2f7bff", swoosh: "#9cc4ff", sparks: BLOCKS },
  gingy: { build: buildGingy, color: "#dd8f70", swoosh: "#ffb3d1", sparks: CANDY },
  butt: { build: buildButt, color: "#ff8fa3", swoosh: "#c4e86b", sparks: STINK }
};
const READY = ["#ffe066", "#ff4fa3", "#7df9ff"];
// What some moves leave behind them: [kind of bit, colors, how many]
const TRAILS = { fartFart: ["puff", STINK, 2], cheekyCharge: ["puff", STINK, 1], finDash: ["star", BUBBLES, 2], bubbleLift: ["star", BUBBLES, 2], whirlpool: ["star", BUBBLES, 4], broomRide: ["star", SPARKLE, 2], stackUp: ["star", BLOCKS, 1], blockSlide: ["star", BLOCKS, 2], cantCatchMe: ["puff", DUST, 2], candyCaneVault: ["star", CANDY, 2], scuttleSnatch: ["puff", DUST, 1] };
const MIDDLE = 0.95;    // spins and flips turn around the tummy, not the feet

class FighterView {
  constructor(kind) {
    this.kind = kind; this.look = LOOKS[kind]; this.body = this.look.build(scene); this.body.poses = addItemPoses(this.body.poses); this.middle = this.body.middle || MIDDLE;
    this.pivot = new THREE.Group(); this.pivot.rotation.order = "YXZ";
    this.pivot.add(this.body.puppet.root); this.body.puppet.root.position.y = -this.middle;
    this.spot = new THREE.Group();      // follows along without spinning: name tag, shield, swooshes
    this.bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), toyMaterial(this.look.color, { transparent: true, opacity: 0.45, roughness: 0.15, rim: 1.1, rimColor: this.look.color, depthWrite: false }));
    this.bubble.position.y = KINDS[kind].tall / 2;
    this.halo = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.7, 0.12, 40), new THREE.MeshBasicMaterial({ color: "#fff6c9", transparent: true, opacity: 0.85 }));
    this.halo.position.y = -0.07;
    this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); this.tag.scale.set(0.9, 0.45, 1); this.tag.position.y = this.body.top + 0.57;
    this.wrap = makeWrap(this.body.wrap ? this.body.wrap[0] : KINDS[kind].wide); this.wrap.position.y = -this.middle; this.pivot.add(this.wrap); this.wrap.scale.y = this.body.wrap ? this.body.wrap[1] : Math.min(1.1, KINDS[kind].tall / 1.95);
    if (this.body.states) { this.wrap.rotation.x = Math.PI / 2; this.wrap.position.set(0, 0, -0.78); }      // a hot dog!
    this.yolk = makeYolk(); this.yolk.position.y = this.body.top / (this.body.size || [1, 1])[1] - this.body.puppet.joints.head.at[1]; this.body.puppet.bones.head.add(this.yolk); if (this.body.yolk) this.yolk.position.set(...this.body.yolk);
    this.honey = makeStickyFeet(KINDS[kind].wide); this.spot.add(this.honey);
    this.show(false);
    this.spot.add(this.bubble, this.halo, this.tag);
    scene.add(this.pivot, this.spot);
    this.clock = 0;
  }
  show(on) { this.pivot.visible = this.spot.visible = on; for (const extra of this.body.extras || []) extra.visible = on; }
  follow(rule, label, color) {
    this.show(true);
    this.rule = rule; this.label = label; this.color = color;
    Object.assign(this, { step: 0, lastFoot: 0, turn: rule.facing * 0.8, flip: 0, roll: 0, trick: 1, flipsSeen: 0, swung: null, still: 0, bored: null, goof: { spin: 0, flip: 0, wheel: 0, lift: 0, squash: 1 }, pose: this.body.idle(0), lie: 0, squash: 0 });
    if (this.tag.material.map) this.tag.material.map.dispose();
    this.tag.material.map = drawnTexture(256, 128, c => {
      c.font = "bold 64px 'Trebuchet MS', sans-serif"; c.textAlign = "center"; c.lineJoin = "round";
      c.lineWidth = 14; c.strokeStyle = "#1d2440"; c.strokeText(label, 128, 66); c.fillStyle = color; c.fillText(label, 128, 66);
      c.beginPath(); c.moveTo(108, 86); c.lineTo(148, 86); c.lineTo(128, 112); c.closePath(); c.fill();
    });
    this.tag.material.needsUpdate = true; this.tag.material.visible = !!label;
    this.unstretch();
  }
  unstretch() { for (const thing of this.body.puppet.swings) thing.dots = null; }   // after a big jump in place

  // Which pose fits what they're doing? Also: how much body turn, and how fast to get there.
  choosePose(rule) {
    const idle = this.body.idle(this.clock, rule), speed = Math.abs(rule.vx), T = rule.time;
    const P = this.body.states || POSES;      // dogs have their own
    let pose = idle, turn = 0.72, snap = 16, spin = 0, flip = 0, lie = 0, wheel = 0, topple = -1;
    switch (rule.state) {
      case "free":
        if (rule.cheering && rule.grounded) { pose = blendPoses(P.squat, P.cheer, 0.5 + 0.5 * Math.sin(this.clock * 9)); turn = 0.15; break; }
        if (rule.grounded) {
          const running = Math.min(1, speed / 4.5);
          if (running > 0.12) { pose = blendPoses(idle, this.body.run(this.step), Math.min(1, running * 1.3)); turn = 0.72 + running * 0.62; snap = 34; }
          else if (rule.downHeld) pose = P.crouch;
          else if (this.bored) return { pose: boredPose(BORED[this.kind], this.bored.t, idle, rule.facing), turn: this.bored.turn * rule.facing, snap: 40, spin: 0, flip: 0, lie: 0, wheel: 0 };
        } else {
          turn = 1.05;
          pose = rule.hovering ? P.hover : blendPoses(P.fall, P.rise, limit(rule.vy / 8 + 0.4, 0, 1));
          if (this.trick < 1) {
            if (this.kind === "sage") { flip = -Math.PI * 2 * this.trick; pose = this.trick < 0.75 ? P.tuck : pose; snap = 30; }
            else spin = Math.PI * 2 * this.trick;
          }
        }
        break;
      case "squat": case "land": pose = P.squat; snap = 34; turn = 0.95; break;
      case "attack": {
        const moves = this.body.poses, look = moves[rule.move];
        pose = attackPose(this.kind, moves, rule.move, rule.moveTime, rule.grounded ? idle : P.fall);
        if (look.gallop && rule.moveTime >= look.gallop[0] && rule.moveTime < look.gallop[1]) pose = this.body.run(this.clock * 3.4);
        spin = wholeTurn(look.spin, rule.moveTime); flip = wholeTurn(look.flip, rule.moveTime); turn = 1.3;
        if (look.wheel) { wheel = -wholeTurn(look.wheel, rule.moveTime) * rule.facing; if (wheel) turn = 0.25; } snap = 60;
        break;
      }
      case "shield": pose = P.shield; turn = 0.95; snap = 28; break;
      case "roll": pose = P.tuck; snap = 34; turn = rule.rollWay * rule.facing * 1.45; flip = Math.PI * 2 * Math.min(1, T / 24); lie = Math.sin(Math.min(1, T / 26) * Math.PI) * 0.32; break;
      case "spotDodge": case "airDodge": pose = rule.grounded ? P.dodge : P.tuck; snap = 26; turn = 0.9; break;
      case "hurt":
        pose = rule.tumbling ? P.tumble : P.hurt; snap = 45; turn = 1.1;
        if (rule.tumbling) flip = this.roll;
        break;
      case "down": pose = P.down; turn = 1.35; if (this.body.states) wheel = -rule.facing * Math.PI / 2; else flip = -Math.PI / 2; lie = 0.66; snap = 20; break;
      case "grab": pose = T < 5 ? P.pullIn : T < 16 ? P.reach : idle; turn = 1.3; snap = T < 16 ? 45 : 14; break;
      case "holding": pose = T < 10 && rule.tickles ? blendPoses(P.hold, P.throwForward, 0.5 + 0.5 * Math.sin(T * 1.6)) : P.hold; turn = 1.35; snap = 35; break;
      case "throw": pose = T < 7 ? P.throwWind : P[{ up: "throwUp", down: "throwDown" }[rule.throwName] || "throwForward"]; turn = 1.35; snap = 40; break;
      case "held": pose = P.held; turn = 1.2; spin = Math.sin(this.clock * 24) * 0.09; snap = 30; break;
      case "stuck": pose = blendPoses(P.stuckA, P.stuckB, 0.5 + 0.5 * Math.sin(this.clock * 15)); turn = 0.7; snap = 30; break;
      case "wrapped": pose = P.wrapped; turn = 0.5; snap = 30; spin = Math.sin(this.clock * 17) * 0.16; if (!rule.grounded) spin *= 2; break;
      case "cling": pose = blendPoses(P.stuckA, P.stuckB, 0.5 + 0.5 * Math.sin(this.clock * 26)); turn = 0.2; snap = 40; break;
      case "clung": pose = blendPoses(P.stuckA, P.stuckB, 0.5 + 0.5 * Math.sin(this.clock * 22)); turn = 0.55; snap = 30; spin = Math.sin(this.clock * 19) * 0.3; break;
      case "faint": topple = 1; break;
      case "slip": pose = T < 16 ? P.tumble : P.down; turn = 1.3; snap = 26; lie = softly(T, 8, 18) * 0.66; if (this.body.states) wheel = -rule.facing * Math.PI / 2 * softly(T, 0, 16); else flip = -Math.PI / 2 * softly(T, 0, 16); break;
      case "smash":
        if (match.smash && match.smash.s.type === "tears") {      // Sage: look at that little face... and here come the tears
          const t = match.showing > 0 ? 0 : match.smash.t, sway = 0.5 + 0.5 * Math.sin(this.clock * 15);
          pose = t < 6 ? blendPoses(P.squat, P.plead, softly(match.smash.s.show - match.showing, 2, 20)) : blendPoses(P.wail, P.sob, sway); turn = t < 6 ? 0.08 : 0.25; snap = t < 6 ? 9 : 26; break;
        }
        if (match.showing > 0 || !match.smash) { const intro = INTROS[this.kind], k = SMASH_SHOW - match.showing; pose = attackPose(this.kind, this.body.poses, intro.move, glide(0, intro.frame, k / 26), blendPoses(P.squat, P.cheer, softly(k, 0, 10))); turn = intro.turn || 0.3; snap = 22; }
        else if (match.smash.s.type === "zoom") { pose = this.body.run(this.clock * 5); turn = 1.4; snap = 60; }
        else { pose = blendPoses(P.cheer, P.reach || P.cheer, 0.5 + 0.5 * Math.sin(this.clock * 12)); turn = 0.8; }
        break;
      case "smashed": pose = P.tumble; turn = 1; break;          // for one frame, until the movie starts
      case "helpless": pose = P.tumble; turn = 0.9; spin = Math.sin(this.clock * 5) * 0.5; break;
      case "dizzy": pose = P.dizzy; spin = Math.sin(this.clock * 4) * 0.35; break;
      case "ledge": pose = P.ledge; turn = 1.45; snap = 30; break;
      case "climb": pose = T < 9 ? P.ledge : P.squat; turn = 1.4; snap = 26; break;
    }
    if (topple >= 0) { pose = P.down; turn = 1.35; snap = 20; lie = 0.66 * topple; spin = 0; wheel = 0; flip = 0; if (this.body.sideways) { lie = 0; wheel = Math.PI * topple; } else if (this.body.states) wheel = -rule.facing * Math.PI / 2 * topple; else flip = -Math.PI / 2 * topple; }
    if ((this.body.states || this.body.sideways) && turn > 0 && !["wrapped", "smash", "cling"].includes(rule.state)) turn = limit(turn * 1.25, 0.95, 1.4);        // a dog looks best from the side
    if (this.body.sideways && ["down", "slip"].includes(rule.state)) { flip = 0; lie = 0; wheel = Math.PI * (rule.state === "slip" ? softly(T, 0, 16) : 1); turn = 1.3; }      // belly up!
    if (this.body.faceYou && !["ledge", "climb", "down", "slip", "faint"].includes(rule.state)) turn *= this.body.faceYou;   // his face is on his belly, so keep it in view
    return { pose, turn: turn * rule.facing, snap, spin: spin * rule.facing, flip, lie, wheel };
  }

  // Acting in a Final Smash movie (movies.js): the director says where to stand and what to do
  perform(dt, act) {
    const { body, pivot, spot } = this, s = act.size, q = act.squash, pose = act.pose || body.idle(this.clock, this.rule); this.clock += dt; body.puppet.size = s;
    this.pose = act.cut ? pose : blendPoses(this.pose, pose, 1 - Math.exp(-dt * act.snap)); if (act.cut) this.unstretch(); act.cut = false;
    pivot.position.set(act.x, act.y + this.middle * s * q, act.z); pivot.rotation.set(act.flip, act.turn, act.wheel); pivot.scale.set(s / Math.sqrt(q), s * q, s / Math.sqrt(q));
    body.puppet.applyPose(this.pose); pivot.updateMatrixWorld(true); body.face.update(dt, act.face);
    body.update(dt, act.move ? 0.7 : 0, Object.assign(Object.create(this.rule), { state: act.move ? "attack" : "free", move: act.move, moveTime: act.moveTime, charge: 0, vx: act.run, vy: 0, grounded: act.grounded }));
    for (const thing of body.puppet.swings) thing.update(dt);
    pivot.visible = act.on; spot.visible = false; for (const extra of body.extras || []) extra.visible = act.on && extra !== body.mound; this.wrap.visible = this.yolk.visible = false;
  }
  takeABow() { this.body.puppet.size = 1; this.pivot.scale.setScalar(1); this.spot.visible = true; this.unstretch(); }      // the movie's over

  update(dt) {
    if (finalShow.movie) { const act = finalShow.movie.actorFor(this); if (act) this.perform(dt, act); return; }
    const { rule, body, pivot, spot } = this, hidden = rule.state === "gone" || rule.vanished;
    const frozen = rule.freeze > 0;
    this.clock += dt;
    if (!frozen) {
      if (rule.flips !== this.flipsSeen) { this.flipsSeen = rule.flips; this.trick = 0; }
      if (this.trick < 1) this.trick = Math.min(1, this.trick + dt / 0.38);
      if (rule.state === "free" && rule.grounded) {
        this.step += Math.abs(rule.vx) * dt / (body.stride || RUN_STRIDE);
        const foot = Math.floor(this.step * 2);
        if (foot !== this.lastFoot) { this.lastFoot = foot; if (Math.abs(rule.vx) > 4) effects.runDust(V(rule.x - rule.facing * 0.1, rule.y + 0.05, 0.1), rule.facing); }
      }
      this.roll = rule.state === "hurt" && rule.tumbling ? this.roll - dt * limit(Math.hypot(rule.kx, rule.ky) * 0.9, 4, 16) : 0;
    }
    // Nobody's playing with them? Then they entertain themselves (bored.js)
    const bored = this.bored = getBored(this, dt), goof = this.goof;
    if (bored) Object.assign(goof, { spin: bored.spin * rule.facing, flip: bored.flip, wheel: bored.wheel * rule.facing, lift: bored.lift, squash: bored.squash });
    else for (const part in goof) { const rest = part === "squash" ? 1 : 0, circle = Math.PI * 2; if (["spin", "flip", "wheel"].includes(part)) goof[part] -= Math.round(goof[part] / circle) * circle; goof[part] += (rest - goof[part]) * Math.min(1, dt * 22); }      // back to normal, quickly
    const want = this.choosePose(rule), ease = 1 - Math.exp(-dt * want.snap);
    if (!frozen) this.pose = blendPoses(this.pose, want.pose, ease);
    this.turn += (want.turn - this.turn) * (1 - Math.exp(-dt * 18));
    this.lie += (want.lie - this.lie) * (1 - Math.exp(-dt * 22));
    // The streak of color shows up right when the move can hit
    const move = rule.state === "attack" ? rule.moveInfo(rule.move) : null;
    if (!move || rule.moveTime < 3) this.swung = null;
    if (move && move.hits && !this.swung && rule.moveTime >= move.hits[0].from) {
      this.swung = rule.move;
      const c = rule.charge / CHARGE_FRAMES;
      const streak = body.poses[rule.move].swoosh;
      if (streak) effects.swoosh(spot, streak, rule.facing, this.look.swoosh, c);
      if (rule.move === "arcaneWhip") effects.whip(spot, rule.facing);
      SOUNDS[SOUNDS[rule.move] ? rule.move : c > 0.3 ? "bigSwing" : "swing"]();
    }
    // Glitter follows Sage's cartwheel and rocket
    if (move && !frozen && (rule.move === "cartwheel" || rule.move === "glitterRocket") && rule.moveTime > 6 && rule.moveTime < 26)
      for (let i = 0; i < 3; i++) effects.addBit("star", V(rule.x + between(-0.5, 0.5), rule.y + between(0.1, 1.6), between(-0.2, 0.4)), V(0, rule.move === "cartwheel" ? 0.5 : -2, 0), this.look.sparks, between(0.05, 0.1), 0.5, 1);
    if (move && !frozen && TRAILS[rule.move] && rule.moveTime > 5 && rule.moveTime < 34) {
      const [kind, colors, much] = TRAILS[rule.move], size = kind === "puff" ? 0.14 : 0.09;
      for (let i = 0; i < much; i++) effects.addBit(kind, V(rule.x + between(-0.4, 0.4), rule.y + between(0, body.top * 0.6), between(-0.2, 0.4)), V(-rule.facing * 0.6, between(-1.5, 0.3), 0), colors, between(0.6, 1.2) * size, 0.45, 0);
    }
    if (rule.meter >= METER_FULL && match.wantSmashes && !hidden && Math.random() < 0.5) { const a = this.clock * 8, r = KINDS[this.kind].wide + 0.25; effects.addBit("star", V(rule.x + Math.cos(a) * r, rule.y + between(0, body.top), Math.sin(a) * r), V(0, 2.2, 0), READY, 0.10, 0.45, 0); }      // glowing = ready!
    const charging = move && move.charge === rule.moveTime && rule.charge > 3 ? rule.charge / CHARGE_FRAMES : 0;
    const wiggle = frozen && rule.state === "hurt" ? Math.sin(gameTime * 130) * 0.09 : charging ? Math.sin(gameTime * 90) * 0.03 * charging : 0;
    if (!frozen && (rule.move === "fartRocket" || rule.move === "stinkGeyser") && move && rule.moveTime >= move.rise.at && rule.moveTime < 26) effects.stink(V(rule.x, rule.y + 0.2, 0), rule.moveTime === move.rise.at ? 14 : rule.move === "fartRocket" ? 2 : 4);
    if (!frozen && move && rule.move === "bellySlide" && move.dash && rule.moveTime >= move.dash.from && rule.moveTime < move.dash.to && rule.grounded) effects.runDust(V(rule.x - rule.facing * 0.5, rule.y + 0.05, 0.2), rule.facing);
    if (charging && Math.random() < 0.35) effects.addBit("star", V(rule.x + between(-0.9, 0.9), rule.y + between(0.1, 1.9), between(0, 0.5)), V(0, 1.6, 0), this.look.sparks, 0.05 + charging * 0.05, 0.35, 0);

    pivot.position.set(rule.x + wiggle, rule.y + this.middle * goof.squash + goof.lift - this.lie * (body.sink || (this.middle < 0.9 ? 0.2 : 1)), rule.state === "cling" ? 0.38 : 0);      // hugging from the front
    pivot.rotation.set(want.flip + goof.flip, this.turn + want.spin + goof.spin, want.wheel + goof.wheel); pivot.scale.set(1 / Math.sqrt(goof.squash), goof.squash, 1 / Math.sqrt(goof.squash));
    spot.position.set(rule.x, rule.y, 0);
    body.puppet.applyPose(this.pose);
    pivot.updateMatrixWorld(true);
    const ouch = ["hurt", "down", "dizzy", "held", "stuck", "wrapped", "clung", "slip", "smashed", "faint"].includes(rule.state), shout = ["attack", "grab", "throw", "cling", "smash"].includes(rule.state) || rule.cheering;
    const sad = rule.state === "smash" && match.smash && match.smash.s.type === "tears";
    if (bored && bored.shut && body.face.untilBlink !== undefined) body.face.untilBlink = -0.06;
    body.face.update(dt, sad ? (match.showing > 0 || match.smash.t < 6 ? "puppy" : "cry") : bored ? bored.face || "smile" : ouch ? "ouch" : shout ? "shout" : "smile");
    body.update(dt, charging || (move ? 0.7 : bored && bored.power || 0), bored && bored.rush ? Object.assign(Object.create(rule), { vx: bored.rush }) : rule, bored);
    this.wrap.visible = rule.state === "wrapped"; this.yolk.visible = rule.mixed > 0; this.honey.visible = rule.slowed > 0 && !hidden;
    if (this.honey.visible) this.honey.scale.setScalar(Math.min(1, rule.slowed / 25));
    if (rule.mixed > 0 && Math.random() < 0.2) { const a = -this.clock * 7; effects.addBit("star", V(rule.x + Math.cos(a) * 0.55, rule.y + body.top + 0.2, Math.sin(a) * 0.4), V(0, 0, 0), ["#ffc21a", "#ffffff"], 0.09, 0.4, 0); }

    if (!hidden) for (const thing of body.puppet.swings) thing.update(dt);
    // Blink while nobody can hurt you after a comeback
    const blink = rule.safe > 30 && rule.state !== "entry" && Math.floor(gameTime * 14) % 2 === 0;
    const show = !hidden && !blink;
    pivot.visible = show; for (const extra of body.extras || []) extra.visible = show;
    if (body.mound) {                                  // Daisy's under there somewhere
      const digging = rule.vanished && rule.move === "digPop"; body.mound.visible = digging;
      if (digging) { body.mound.position.set(rule.x, rule.y, 0); body.mound.scale.setScalar(1 + Math.sin(this.clock * 30) * 0.06); effects.dirt(V(rule.x, rule.y + 0.15, 0.1), 2, 0.7); }
    }
    this.tag.visible = !hidden;
    this.bubble.visible = rule.state === "shield";
    this.bubble.scale.setScalar(KINDS[this.kind].wide * 0.95 + 0.07 + 0.78 * Math.max(0, rule.shield) / SHIELD_FULL + (frozen ? 0.08 : 0));
    this.halo.visible = rule.state === "entry";
    if (["dizzy", "faint"].includes(rule.state) && Math.random() < 0.3) { const a = this.clock * 6; effects.addBit("star", V(rule.x + Math.cos(a) * 0.5, rule.y + (rule.state === "faint" ? 0.8 : this.body.top + 0.2), Math.sin(a) * 0.4), V(0, 0, 0), ["#ffe066", "#ffffff"], 0.1, 0.35, 0); }
  }
}


// Getting caught in a Final Smash, chewed up and launched
const hitter = event => views[event.by === undefined ? (event.who ? 0 : 1) : event.by];                     // who did that?
function reactToSmash(event, who, at) {
  switch (event.type) {
    case "smashCaught": effects.hit(at.add(V(0, 1, 0)), 1, hitter(event).look.sparks); SOUNDS.smashCaught(); view.shake = 2; bumpPercent(event.who); break;
    case "smashTick": SOUNDS.smashTick(); bumpPercent(event.who); break;       // the movie shows the rest
    case "smashEnd": effects.hit(at.add(V(0, 1, 0)), 1, hitter(event).look.sparks); effects.shockwave(at, 7, "#ffffff"); effects.flash(at, 9, hitter(event).look.color, 0.35); SOUNDS.smashEnd(); view.shake = 3.4; break;
  }
}
// ----- Part 3. Reacting to the fight -----
function react(event) {
  const who = views[event.who], at = event.x === undefined ? null : V(event.x, event.y, 0);
  if (event.type.startsWith("world")) { reactToWorld(event, who, at); return; }          // the final boss has his own (globe.js)
  switch (event.type) {
    case "smash": showSmash(event.name, who.look.color, Math.max(1.5, match.showing / 60 + 0.35)); if (match.smash && match.smash.s.type === "tears") SOUNDS.puppy(); else { SOUNDS.smash(); view.shake = 1.2; } break;
    case "ready": effects.burst("star", at.add(V(0, 1, 0)), 40, 6, READY, 0.14, 0.7, 0); effects.shockwave(at, 2.4, "#ffe066"); SOUNDS.ready(); break;
    case "smashCaught": case "smashTick": case "smashEnd":
      if (event.kind === "sage") { bumpPercent(event.who); effects.ringDust(at, 1.6); view.shake = 1.4; SOUNDS.faint(); break; }      // THUD
      reactToSmash(event, who, at); break;
    case "smashMissed": effects.burst("puff", at.add(V(0, 0.8, 0)), 16, 4, DUST, 0.14, 0.6, 0); SOUNDS.fizzle(); break;
    case "latch": effects.burst("star", at.add(V(0, 1, 0.4)), 16, 4, who.look.sparks, 0.09, 0.5, 6); SOUNDS.latch(); break;
    case "chew": effects.burst("star", at.add(V(0, 1.2, 0.4)), 8, 3, WHISKERS, 0.08, 0.4, 7); SOUNDS.chew(); view.shake = Math.max(view.shake, 0.25); bumpPercent(event.who); break;
    case "slip": effects.burst("puff", at.add(V(0, 0.1, 0.2)), 12, 3, ["#ffffff", "#dff4ff"], 0.10, 0.5, 0); SOUNDS.slip(); break;
    case "again": effects.stink(at.add(V(0, 0.3, 0)), 16, 1.2); SOUNDS.again(); break;
    case "bounced": effects.burst("star", at, 8, 2.5, CANDY, 0.06, 0.3, 4); SOUNDS.bounced(); break;
    case "bubbling": SOUNDS.bubbling(); break;
    case "sploosh": effects.stink(at.add(V(0, 0.4, 0)), 14, 1.5); effects.ringDust(at, 1.4); SOUNDS.sploosh(); view.shake = Math.max(view.shake, 0.7); break;
    case "itemLand": effects.ringDust(at, 0.6); SOUNDS.itemLand(); break;
    case "itemGone": effects.burst("puff", at.add(V(0, 0.4, 0)), 8, 1.5, SUDS, 0.09, 0.4, 0); break;
    case "pickUp": effects.burst("star", at.add(V(0, 1, 0.3)), 14, 3, [ITEM_COLORS[event.item], "#ffffff"], 0.08, 0.45, 2); SOUNDS.pickUp(); break;
    case "eat": effects.hearts(at.add(V(0, who.body.top, 0.3))); effects.burst("star", at, 14, 3, FOOD, 0.08, 0.5, 5); SOUNDS.eat(); bumpPercent(event.who); break;
    case "jump": effects.ringDust(at, 0.7); SOUNDS.jump(); break;
    case "doubleJump": effects.burst("star", at, 12, 2.6, who.look.sparks, 0.07, 0.4, 2); SOUNDS.doubleJump(); break;
    case "land": if (event.speed > 6) { effects.ringDust(at, limit(event.speed / 14, 0.5, 1.4)); SOUNDS.land(); } break;
    case "hit": {
      const power = limit((event.speed - 5) / 28, 0, 1);
      effects.hit(at, power, hitter(event).look.sparks); SOUNDS.hit(power); if (who.bump) who.bump(1 + power * 3);
      view.shake = Math.max(view.shake, power * 2.2); bumpPercent(event.who); break;
    }
    case "block": effects.flash(at, 1.1, "#bfe6ff", 0.14); SOUNDS.block(); break;
    case "shieldBreak": effects.hit(at.add(V(0, 1, 0)), 0.8, ["#bfe6ff", "#ffffff"]); SOUNDS.shieldBreak(); view.shake = 1; break;
    case "dodge": SOUNDS.dodge(); break;
    case "swing": who.rule.tickles = 0; if (event.move === "mirror") { effects.mirror(who.spot, who.rule.facing); SOUNDS.mirror(); } if (event.move === "slingshot") SOUNDS.stretch(); if (["puffUp", "squishShield", "beeLift", "sneakySwap", "eatFlakes", "cookieCrumble"].includes(event.move)) SOUNDS[event.move](); break;
    case "reach": SOUNDS.swing(); break;
    case "grab": who.rule.tickles = 0; SOUNDS.grab(); break;
    case "tickle": {
      const f = match.fighters[event.target]; who.rule.tickles = 1;
      effects.burst("star", V(f.x, f.y + 1, 0.4), 10, 2.5, ["#ffe066", "#ffffff"], 0.08, 0.4, 0); SOUNDS.tickle(); bumpPercent(event.target); break;
    }
    case "throw": SOUNDS.throw(); break;
    case "escape": effects.ringDust(at, 0.8); SOUNDS.escape(); break;
    case "trapSet": SOUNDS.trapSet(); break;
    case "stuck": effects.burst("star", at.add(V(0, 0.2, 0)), 24, 4, GLITTER, 0.08, 0.6, 7); SOUNDS.stuck(); bumpPercent(event.who); break;
    case "dazed": effects.burst("star", at.add(V(0, who.body.top, 0.2)), 14, 3, ["#ffe066", "#ffffff"], 0.09, 0.6, 1); SOUNDS.dazed(); break;
    case "lick": effects.burst("puff", at, 8, 3, SLOBBER, 0.09, 0.5, 6); effects.hearts(V(who.rule.x, who.rule.y + who.body.top, 0.3)); SOUNDS.lick(); bumpPercent(event.who); break;
    case "skid": effects.ringDust(at, 0.8); SOUNDS.dodge(); break;
    case "dig": effects.dirt(at.add(V(0, 0.1, 0.1)), 26, 1.6); SOUNDS.dig(); break;
    case "popUp": effects.dirt(at.add(V(0, 0.1, 0.1)), 34, 2.4); effects.ringDust(at, 1.4); SOUNDS.popUp(); view.shake = Math.max(view.shake, 0.6); break;
    case "honeyed": effects.burst("star", at.add(V(0, 0.5, 0.3)), 22, 4, HONEY, 0.09, 0.6, 9); SOUNDS.honeyed(); break;
    case "planted": SOUNDS.planted(); break;
    case "spring": effects.burst("star", at.add(V(0, 0.5, 0)), 14, 4, FLOWERS, 0.08, 0.5, 5); SOUNDS.boing(); break;
    case "swap": effects.portal(at.add(V(0, 0.95, 0)), 0.35, "#b35cff", SWIRL); who.unstretch(); if (who.rule.move) SOUNDS.swap(); break;
    case "wrapped": effects.burst("star", at.add(V(0, 0.9, 0.3)), 24, 4, FOOD, 0.08, 0.6, 7); SOUNDS.wrapped(); bumpPercent(event.who); break;
    case "unwrap": effects.burst("star", at.add(V(0, 0.9, 0.3)), 30, 5, FOOD, 0.09, 0.7, 8); SOUNDS.escape(); break;
    case "mixed": effects.burst("star", at.add(V(0, 1.9, 0.3)), 18, 3, ["#fffdf5", "#ffc21a"], 0.08, 0.6, 7); SOUNDS.mixed(); break;
    case "field": effects.flash(at, 3, "#fff2b0", 0.2); effects.burst("star", at, 30, 5, RAINBOW, 0.09, 0.6, 3); SOUNDS.field(); break;
    case "zap": effects.burst("star", at.add(V(0, 0.9, 0.3)), 4, 2.5, RAINBOW, 0.07, 0.35, 1); SOUNDS.zap(); bumpPercent(event.who); break;
    case "counter": if (who.rule.kind === "redy") { effects.burst("star", at, 30, 6, RAINBOW, 0.09, 0.5, 2); effects.shockwave(at, 1.8, "#ff8a80"); SOUNDS.boing(); } else effects.portal(at, 0.6); SOUNDS.counter(); view.shake = Math.max(view.shake, 0.8); break;
    case "portalIn": case "portalOut": if (who.rule.kind === "uncleEd") effects.portal(at.add(V(0, 0.95, 0)), 0.35, "#b35cff", SWIRL); else effects.portal(at.add(V(0, 0.95, 0)), 0.35); if (event.type === "portalOut") who.unstretch(); SOUNDS[event.type](); break;
    case "ledge": SOUNDS.ledge(); break;
    case "charging": SOUNDS.charging(); break;
    case "shoot": effects.addShot(event.shot); if (!event.quiet) SOUNDS[event.move](); break;
    case "boing": effects.ringDust(at, 0.8); SOUNDS.boing(); break;
    case "slam": if (event.wave === "buttWave") effects.shockwave(at, 3, "#ffd9a0"); effects.ringDust(at, 2); effects.stink(at.add(V(0, 0.2, 0)), 16, 1.6); SOUNDS.slam(); view.shake = Math.max(view.shake, 1.6); break;
    case "fizzle": SOUNDS.fizzle(); break;
    case "out": effects.outBlast(at, who.look.sparks); SOUNDS.out(); view.shake = 3.2; break;
    case "return": who.unstretch(); SOUNDS.back(); break;
    case "start": showBig("GO!", 700); SOUNDS.start(); break;
    case "win": {
      if (alone() && event.who === 0 && match.fighters[0].kind === "cleanQueen" && match.fighters[1].kind === "unclePoop") unlockSecret();      // she scrubbed him clean!
      showBig(event.who < 0 ? "Tie!" : "Game!", 1500); SOUNDS.win();
      const finished = match;
      setTimeout(() => { if (match === finished) { if (mode === "arcade") arcadeOver(); else openMenu("over"); } }, 2600);
    }
  }
}


// ----- Part 4. Keys and buttons -----
const SOLO_KEYS = [{ left: ["KeyA", "ArrowLeft"], right: ["KeyD", "ArrowRight"], up: ["KeyW", "ArrowUp"], down: ["KeyS", "ArrowDown"], jump: ["Space"], attack: ["KeyJ"], special: ["KeyK"], shield: ["KeyL"] }];
const DUO_KEYS = [
  { left: ["KeyA"], right: ["KeyD"], up: ["KeyW"], down: ["KeyS"], jump: [], attack: ["KeyF"], special: ["KeyG"], shield: ["KeyH"] },
  { left: ["ArrowLeft"], right: ["ArrowRight"], up: ["ArrowUp"], down: ["ArrowDown"], jump: [], attack: ["KeyJ"], special: ["KeyK"], shield: ["KeyL"] }
];
const down = new Set(), tapped = new Set();   // tapped remembers a key pressed and let go between two frames
function letGo() { down.clear(); tapped.clear(); }
function readInput(player) {
  const keys = (mode === "duo" ? DUO_KEYS : SOLO_KEYS)[player], input = {};
  if (keys) for (const button of INPUTS) input[button] = keys[button].some(k => down.has(k) || tapped.has(k)) || (player === 0 && (down.has(button) || tapped.has(button)));
  return input;
}
const GAME_KEYS = new Set([...SOLO_KEYS, ...DUO_KEYS].flatMap(keys => Object.values(keys).flat()));
window.addEventListener("keydown", e => {
  if (!document.body.classList.contains("ready")) return;          // still on the title screen
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === "INPUT") return;
  if (!$("online").hidden) { if (e.code === "Escape") $("online-close").click(); return; }
  if (!playing && e.target.closest && e.target.closest("button") && (e.code === "Space" || e.code === "Enter")) return;
  if (playing && GAME_KEYS.has(e.code)) { e.preventDefault(); if (!e.repeat) { down.add(e.code); tapped.add(e.code); } return; }
  if (e.repeat) return;
  if (!unlocked && !playing) {
    typed = (typed + (e.key || "").toUpperCase()).slice(-SECRET_CODE.length);
    if (typed === SECRET_CODE) { unlockSecret(); return; }
  }
  if (e.code === "Escape" || (e.code === "KeyP" && !picking)) { if (playing) openMenu("pause"); else if (match && match.winner === null && !match.idle) closeMenu(); }
  if (e.code === "KeyM" && !picking) { toggleSound(); showLabels(); }
  if (e.code === "KeyR" && playing && mode === "practice") resetPractice();
});
window.addEventListener("keyup", e => down.delete(e.code));
window.addEventListener("blur", () => { letGo(); if (playing && mode !== "online") openMenu("pause"); });
for (const button of document.querySelectorAll("[data-hold]")) {
  const name = button.dataset.hold;
  button.addEventListener("pointerdown", e => { e.preventDefault(); button.setPointerCapture(e.pointerId); down.add(name); tapped.add(name); });
  for (const end of ["pointerup", "pointercancel"]) button.addEventListener(end, () => down.delete(name));
  button.addEventListener("contextmenu", e => e.preventDefault());
}
// Drag to look around, scroll to zoom, double-click to go back to normal
const picture = renderer.domElement;
picture.addEventListener("pointerdown", e => { view.drag = [e.clientX, e.clientY]; picture.setPointerCapture(e.pointerId); });
picture.addEventListener("pointermove", e => {
  if (!view.drag) return;
  view.turn -= (e.clientX - view.drag[0]) * 0.006; view.tilt = limit(view.tilt + (e.clientY - view.drag[1]) * 0.005, -0.15, 1.1); view.drag = [e.clientX, e.clientY];
});
for (const end of ["pointerup", "pointercancel"]) picture.addEventListener(end, () => { view.drag = null; });
picture.addEventListener("wheel", e => { e.preventDefault(); view.zoom = limit(view.zoom * Math.exp(e.deltaY * 0.001), 0.45, 1.6); }, { passive: false });
picture.addEventListener("dblclick", () => { view.turn = view.tilt = 0; view.zoom = 1; });


// ----- Part 5. The game loop -----
// The game always moves in steps of 1/60 second, so it plays the same on every computer.
const STEP = 1 / 60;
let match = null, brain = null, brains = [], views = [], cast = {}, effects, stage, itemShow, finalShow, gameTime = 0, leftover = 0, lastTime = 0;

// Your practice pal stands still, but does try to get back to the island
function palInput(f) {
  if (f.state === "ledge") return { up: f.time > 14 };
  if (f.grounded || Math.abs(f.x) < f.place.half - 0.3) return {};
  return { left: f.x > 0, right: f.x < 0, jump: (f.vy < -2 && f.y < 0.5 && match.time % 10 < 5) || !f.airJump };
}
function advance() {
  gameTime += STEP;
  if (match.countdown > 0 && match.countdown % 50 === 0) { showBig(String(match.countdown / 50), 600); SOUNDS.tick(); }
  const demo = picking && tab === "moves"; hushed = demo && acting.round > 0;          // a demo makes noise once, not forever
  match.step(demo ? actingInputs() : match.idle ? [{}, {}] : mode === "online" ? onlineInputs() : mode === "melee" ? match.fighters.map((f, i) => i ? brains[i].think(match, f) : readInput(0)) : [readInput(0), mode === "duo" ? readInput(1) : brain ? brain.think(match, match.fighters[1]) : palInput(match.fighters[1])]);
  tapped.clear();
  match.events.slice().forEach(react);
  if (mode === "online") useFix();
  finalShow.direct(STEP, match, views);
  for (const fighter of views) fighter.update(STEP);
  effects.update(STEP); moveFloaters(STEP);
  itemShow.update(STEP, match, views); finalShow.update(STEP, match, views);
  if (picking && !demo) cheerUp();
  if (picking && tab !== "stage" && !demo) return;                                  // nobody can see the stage
  stage.update(STEP, gameTime, match);
  updateCamera(STEP);
  if (demo) actAgain();
}
// Light up a place: [color, how bright] for the sun and the back light, [above, below, how bright] for the sky
function setLight({ sun: [color, power], sky: [above, below, soft], back: [cool, edge] }) {
  sun.color.set(color); sun.intensity = power; skyLight.color.set(above); skyLight.groundColor.set(below); skyLight.intensity = soft; backLight.color.set(cool); backLight.intensity = edge;
}
// Like fighters, a place gets built the first time you need it
const stagesBuilt = {};
function getStage(name) {
  if (!stagesBuilt[name]) { const group = new THREE.Group(); stagesBuilt[name] = PLACES[name](group); stagesBuilt[name].group = group; group.visible = false; scene.add(group); }
  return stagesBuilt[name];
}
function setStage(name) {
  stage = getStage(name);
  for (const other in stagesBuilt) stagesBuilt[other].group.visible = other === name;
  setLight(stage.light); scene.fog = stage.fog;
}
function draw() {
  if (playing || !picking) updateScores();
  for (const fighter of views) for (const thing of fighter.body.puppet.swings) if (thing.beforeDraw) thing.beforeDraw();
  if (picking) drawShowdown(); else if (composer) composer.render(); else renderer.render(scene, camera);
}
function loop(now) {
  requestAnimationFrame(loop);
  let passed = (now - lastTime) / 1000; lastTime = now;
  watchSpeed(passed);
  const paused = !playing && !match.idle && match.winner === null;
  if (paused) { draw(); return; }
  // On a normal 60-a-second screen, take exactly one step per picture. Without this,
  // tiny timing wobbles give 0 steps, then 2, and running looks jerky.
  const hurry = pace();                                       // a bit under 1 if we're ahead of our friends (online.js)
  if (Math.abs(passed - STEP) < STEP * 0.3) { passed = STEP; if (hurry === 1) leftover = 0; }      // throw leftovers away while slowing down, and we'd stop completely!
  leftover = Math.min(0.1, leftover + Math.max(0, passed) * hurry + 1e-6);
  while (leftover >= STEP) { if (!canStep()) { leftover = Math.min(leftover, STEP); break; } leftover -= STEP; advance(); }        // online, we may have to wait for our friend
  draw();
}
// Who starts all this? The Start button: see title.js
