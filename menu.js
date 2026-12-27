// =====================================================================
// menu.js: THE SHOWDOWN SCREEN, THE PAUSE PANEL AND THE SCOREBOARD
//   Part 1. What you've picked        Part 4. Picking
//   Part 2. Drawing the showdown      Part 5. The secret fighter
//   Part 3. Opening and closing       Part 6. Starting a fight, and the score
// The pictures on the cards are in pictures/. tests/pictures.js takes them again.
// =====================================================================

// ----- Part 1. What you've picked -----
const $ = id => document.getElementById(id);
let mode = "solo", skill = "Easy", place = "coachwood", wantItems = true, wantSmashes = true;
let picks = ["sage", "phoenix"], choosing = 0, looking = null;     // choosing: which side you're picking for (-1 = both done). looking: who the mouse is on
let playing = false, picking = false, tab = "fighters", hoping = null, cheers = [0, 0];
const SIDES_SAY = { solo: ["You", "Computer"], duo: ["Player 1", "Player 2"], practice: ["You", "Practice pal"] };
// Who's up there right now? Your picks, except where you're having a look at someone else
function faceOff() { const pair = picks.slice(); if (looking && choosing >= 0 && !picks.includes(looking)) pair[choosing] = looking; return pair; }

// Sculpting takes a moment, so nobody is made until they're needed. The game
// opens with two fighters, and the rest get made while you're choosing.
function getFighter(kind) { return cast[kind] = cast[kind] || new FighterView(kind); }
function makeTheRest() {
  const free = kind => !cast[kind] && (kind !== SECRET || unlocked), kind = hoping && free(hoping) ? hoping : Object.keys(LOOKS).find(free);
  if (!kind) return;
  if (!playing) { getFighter(kind); if (picking && tab !== "moves" && faceOff().includes(kind)) meet(); }          // not during a fight: it would skip
  setTimeout(makeTheRest, playing ? 1000 : hoping && free(hoping) ? 10 : 160);
}


// ----- Part 2. Drawing the showdown -----
// Each side gets its own camera, so a tiny beard and a big uncle both fill their half
const showdown = { lens: new THREE.PerspectiveCamera(24, 1, 0.1, 60), light: { sun: ["#fff3df", 2.7], sky: ["#e6f0ff", "#c9a88f", 1.0], back: ["#ffffff", 1.6] } };
{
  showdown.back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, fog: false, uniforms: { one: { value: new THREE.Color() }, two: { value: new THREE.Color() }, box: { value: new THREE.Vector4() }, time: { value: 0 }, dot: { value: 1 } },
    vertexShader: "void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }",
    fragmentShader: `uniform vec3 one, two; uniform vec4 box; uniform float time, dot;
      void main() {
        vec2 at = (gl_FragCoord.xy - box.xy) / box.zw; float wide = box.z / box.w;
        float cut = (at.x - 0.5) * wide - (at.y - 0.5) * 0.28;                  // which side of the slanted line?
        float side = smoothstep(-0.004, 0.004, cut); vec3 color = mix(one, two, side);
        vec2 from = vec2((at.x - (side < 0.5 ? 0.25 : 0.75)) * wide, at.y - 0.35); float angle = atan(from.y, from.x);
        color *= 0.80 + 0.16 * step(0.0, sin(angle * 12.0 + time * 0.35 * (side < 0.5 ? 1.0 : -1.0))) + 0.22 * at.y;       // slow, turning rays
        vec2 grid = fract(gl_FragCoord.xy / (13.0 * dot)) - 0.5; color *= 1.0 - 0.16 * step(length(grid), 0.42 * (1.0 - at.y * 1.7));   // comic-book dots
        color = mix(color, vec3(1.0), 1.0 - smoothstep(0.010, 0.016, abs(cut))); gl_FragColor = vec4(color, 1.0);
      }` }));
  showdown.back.frustumCulled = false; showdown.back.renderOrder = -10; showdown.back.visible = false; scene.add(showdown.back);
  showdown.stands = [-3, 3].map(x => { const stand = new THREE.Group(); stand.position.x = x; stand.visible = false; const top = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.10, 48), toyMaterial("#fffaf0", { roughness: 0.4, rim: 0.4 })), base = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.2, 0.5, 48), toyMaterial("#ffffff", { roughness: 0.35, rim: 0.6 })); top.position.y = -0.05; base.position.y = -0.35; top.receiveShadow = base.receiveShadow = true; stand.add(top, base); stand.base = base; scene.add(stand); return stand; });
}
// Put the two of them on their stands
function meet() {
  const pair = faceOff(); match = new Match(pair, { endless: true, stage: place }); match.idle = true;
  for (const view of Object.values(cast)) view.show(false);
  effects.clear(); itemShow.clear(); finalShow.clear();
  views = []; match.fighters.forEach((f, i) => { f.x = tab === "stage" ? (i ? 1.8 : -1.8) : (i ? 3 : -3); f.facing = i ? -1 : 1; if (cast[f.kind]) { cast[f.kind].follow(f, "", "#fff"); views.push(cast[f.kind]); } });
  hoping = pair.find(kind => !cast[kind]) || null; showLabels();
}
function cheerUp() { match.fighters.forEach((f, i) => { f.cheering = cheers[i] > 0; if (cheers[i] > 0) cheers[i]--; }); }
function drawShowdown() {
  const w = screenBox.clientWidth, h = screenBox.clientHeight, top = $("showdown").clientHeight, low = h - top, ratio = renderer.getPixelRatio();
  renderer.setScissorTest(true);
  if (tab === "stage" || tab === "moves") {                                            // two friends visiting a place
    camera.aspect = w / top; camera.updateProjectionMatrix(); renderer.setViewport(0, low, w, top); renderer.setScissor(0, low, w, top); renderer.render(scene, camera);
  } else {
    const { back, stands, lens, light } = showdown, fog = scene.fog, u = back.material.uniforms, shown = stage.group.visible; stage.group.visible = false; scene.fog = null; back.visible = true; setLight(light);
    u.one.value.set(LOOKS[match.fighters[0].kind].color).convertLinearToSRGB(); u.two.value.set(LOOKS[match.fighters[1].kind].color).convertLinearToSRGB(); u.box.value.set(0, low * ratio, w * ratio, top * ratio); u.time.value = gameTime; u.dot.value = ratio;
    for (const i of [0, 1]) {
      const { kind, x } = match.fighters[i], view = cast[kind], away = views.filter(v => v !== view); for (const v of away) v.show(false);
      const aspect = w / 2 / top, tall = Math.max(1.75, (view ? view.body.top : 2) * 1.3 + 0.25, 2.1 / aspect), aim = tall * 0.30, far = tall / 2 / Math.tan(lens.fov * Math.PI / 360);
      stands[i].visible = true; stands[1 - i].visible = false; stands[i].base.material.color.set(LOOKS[kind].color);
      lens.aspect = aspect; lens.updateProjectionMatrix(); lens.position.set(x, aim + far * 0.10, far); lens.lookAt(x, aim, 0);
      renderer.setViewport(i * w / 2, low, w / 2, top); renderer.setScissor(i * w / 2, low, w / 2, top); renderer.render(scene, lens);
      for (const v of away) v.show(true);
    }
    for (const v of views) v.spot.visible = true;
    back.visible = stands[0].visible = stands[1].visible = false; stage.group.visible = shown; scene.fog = fog; setLight(stage.light);
  }
  renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h);
}


// ----- Part 3. Opening and closing -----
// why: "pick" = the showdown screen, "pause", or "over"
function openMenu(why) {
  playing = false; letGo(); picking = why === "pick"; hushed = false; $("rules").hidden = false; $("manual").hidden = !picking; $("how").textContent = "Move list";
  document.body.classList.add("menu"); document.body.classList.toggle("picking", picking);
  (picking ? $("rules-tab") : $("panel")).append($("rules"));                    // one set of buttons, shared by both screens
  if (picking) { looking = null; showTab("fighters"); }
  else {
    const over = why === "over", winner = over && match.winner >= 0 ? match.fighters[match.winner] : null;
    $("title").textContent = !over ? "Paused" : winner ? (mode === "solo" ? (match.winner ? "The computer wins!" : "You win!") : winner.stats.name + " wins!") : "It's a tie!";
    $("resume").hidden = over; $("rematch").hidden = !over; showLabels();
  }
  (picking ? $("go") : why === "over" ? $("rematch") : $("resume")).focus({ preventScroll: true });
}
function closeMenu() { picking = false; document.body.classList.remove("menu", "picking"); if (document.activeElement) document.activeElement.blur(); letGo(); playing = true; lastTime = performance.now(); resize(); }
function showTab(name) {
  tab = name; looking = null; document.body.classList.toggle("touring", name === "stage"); document.body.classList.toggle("learning", name === "moves"); if (name === "stage") setStage(place);
  for (const other of ["fighters", "stage", "moves", "rules"]) { $("tab-" + other).setAttribute("aria-pressed", other === name); $({ fighters: "roster", stage: "places", moves: "moves-tab", rules: "rules-tab" }[other]).hidden = other !== name; }
  if (name === "moves") { openManual($("moves-tab"), Object.keys(LOOKS)); showMoves(picks[Math.max(0, choosing)]); } else { hushed = false; meet(); }
  view.middle.set(0, 2, 0);
}
function showLabels() {
  const pair = faceOff(), set = (id, on) => $(id).setAttribute("aria-pressed", on), onOff = on => on ? "On" : "Off";
  pair.forEach((kind, i) => { const side = $("slot" + i); side.setAttribute("aria-pressed", choosing === i); side.dataset.wait = !cast[kind]; $("slot" + i + "-name").textContent = KINDS[kind].name; $("who" + i).textContent = SIDES_SAY[mode][i] + (choosing === i ? ": choose!" : ""); });
  for (const kind in LOOKS) { const card = $("pick-" + kind), who = picks.indexOf(kind); card.setAttribute("aria-pressed", who >= 0); card.dataset.who = who < 0 ? "" : who + 1; }
  for (const name in LEVELS_OF_BRAIN) set("level-" + name, skill === name);
  for (const name in STAGES) set("place-" + name, place === name);
  for (const name of ["solo", "duo", "practice"]) set(name, mode === name);
  $("tab-stage").textContent = "Stage: " + STAGES[place].name;
  $("sound").textContent = "Sound: " + onOff(soundOn); $("quality").textContent = "Graphics: " + quality; $("items").textContent = "Items: " + onOff(wantItems); $("smashes").textContent = "Final Smashes: " + onOff(wantSmashes);
}


// ----- Part 4. Picking -----
// Point at someone and they step up. Click to pick them, then it's the other side's turn.
function choose(kind) {
  if (kind === SECRET && !unlocked) { hint(RIDDLE); return; }
  startSound(); if (choosing < 0) choosing = 0;
  const other = 1 - choosing, both = choosing === 1;
  if (picks[other] === kind) picks[other] = picks[choosing];           // they're taken? Then you two trade
  picks[choosing] = kind; cheers[choosing] = 70; choosing = both ? -1 : other; looking = null; SOUNDS.pickUp(); meet();
}
function lookAt(kind) { if (kind === looking || (kind === SECRET && !unlocked)) return; const before = faceOff().join(); looking = kind; if (faceOff().join() !== before) meet(); }
function choosePlace(name) {
  if (name === SECRET_PLACE && !unlocked) { hint("Whose house is that? Find the secret fighter first. " + RIDDLE); return; }
  place = name; setStage(name); meet();
}
function makeCard(id, box, name, picture, color, pick) {
  const card = document.createElement("button"), label = document.createElement("span"), photo = document.createElement("img");
  card.id = id; card.className = "card-pick"; card.dataset.who = ""; card.style.setProperty("--color", color); photo.alt = ""; photo.src = "pictures/" + picture + ".jpg"; label.textContent = name; card.append(photo, label); card.onclick = pick; $(box).append(card); return card;
}
for (const kind in LOOKS) {
  const card = makeCard("pick-" + kind, "roster", KINDS[kind].name, kind, LOOKS[kind].color, () => choose(kind));
  card.onpointerenter = e => { if (e.pointerType === "mouse") lookAt(kind); }; card.onfocus = () => { if (card.matches(":focus-visible")) lookAt(kind); };
}
$("pick-cleanQueen").classList.add("bonus");
$("roster").onpointerleave = () => lookAt(null);
for (const name in STAGES) makeCard("place-" + name, "places", STAGES[name].name, "place-" + name, "#cfe3ee", () => choosePlace(name));
for (const i of [0, 1]) $("slot" + i).onclick = () => { choosing = i; if (tab !== "fighters") showTab("fighters"); else showLabels(); };
for (const name of ["fighters", "stage", "moves", "rules"]) $("tab-" + name).onclick = () => showTab(name);
for (const name of ["solo", "duo", "practice"]) $(name).onclick = () => { mode = name; showLabels(); if (tab === "moves") showMoves(acting.kind); };
for (const name in LEVELS_OF_BRAIN) $("level-" + name).onclick = () => { skill = name; showLabels(); };
$("go").onclick = () => startMatch(mode);
$("rematch").onclick = () => startMatch(mode);
$("change").onclick = () => { choosing = 0; openMenu("pick"); };
$("how").onclick = () => {                      // the move list, while paused
  const open = $("manual").hidden; $("manual").hidden = !open; $("rules").hidden = open; $("how").textContent = open ? "Back" : "Move list";
  if (open) { openManual($("panel"), picks); showMoves(picks[0]); }
};
$("resume").onclick = () => { startSound(); closeMenu(); };
$("pause").onclick = () => openMenu("pause");
$("sound").onclick = () => { startSound(); toggleSound(); showLabels(); };
$("items").onclick = () => { wantItems = !wantItems; showLabels(); };
$("smashes").onclick = () => { wantSmashes = !wantSmashes; showLabels(); };
$("quality").onclick = () => { setQuality({ Auto: "High", High: "Low", Low: "Auto" }[quality]); showLabels(); };


// ----- Part 5. The secret fighter -----
// Type the answer to the riddle. (No keyboard? Tap the game's name 7 times.)
// Beating Uncle Poop with Clean Queen works too: she scrubs him until he's Uncle Ed again!
// He stays unlocked on this computer. Later, beating Arcade mode will unlock him too.
const SECRET_PLACE = "house", SECRET = "uncleEd", SECRET_CODE = "SOAP", RIDDLE = "Someone is hiding here! What washes the poop off an uncle? " + (matchMedia("(pointer: coarse)").matches ? "Got it? Then scrub the game's name: 7 taps." : "Type it. (Or let Clean Queen show you.)");
let unlocked = false, typed = "", titleTaps = 0;
try { unlocked = localStorage.getItem("worldUncleEd") === "yes"; } catch (e) { /* saving is off here, and that's fine */ }
function unlockSecret() {
  if (unlocked) return;
  unlocked = true; try { localStorage.setItem("worldUncleEd", "yes"); } catch (e) { /* same */ }
  startSound(); hushed = false; SOUNDS.swap(); SOUNDS.win(); if (picking && tab === "moves") openManual($("moves-tab"), Object.keys(LOOKS)); hint("Squeaky clean! Uncle Ed joins the fight, and you can visit his house."); showSecret(); makeTheRest();
}
let hintTimer = 0;
function hint(words) { $("hint").textContent = words; $("hint").hidden = false; clearTimeout(hintTimer); hintTimer = setTimeout(() => { $("hint").hidden = true; }, 7000); }
function showSecret() {
  for (const [id, name, what] of [["pick-" + SECRET, KINDS[SECRET].name, "fighter"], ["place-" + SECRET_PLACE, STAGES[SECRET_PLACE].name, "stage"]]) { const card = $(id); card.classList.toggle("secret", !unlocked); card.lastChild.textContent = unlocked ? name : "???"; card.setAttribute("aria-label", unlocked ? name : "Secret " + what); }
}
$("logo").onclick = () => { if (++titleTaps >= 7) unlockSecret(); };
showSecret();


// ----- Part 6. Starting a fight, and the score -----
function startMatch(newMode) {
  mode = newMode; startSound(); looking = null; hushed = false;
  const kinds = picks.slice();
  setStage(place);
  match = new Match(kinds, { stage: place, items: wantItems, smashes: wantSmashes, endless: mode === "practice", countdown: mode === "practice" ? 0 : 150 });
  brain = mode === "solo" ? new Brain(skill) : null;
  effects.clear(); itemShow.clear(); finalShow.clear();
  for (const fighter of Object.values(cast)) fighter.show(false);
  views = kinds.map(getFighter);
  views[0].follow(match.fighters[0], mode === "duo" ? "P1" : "YOU", "#ff8fd0");
  views[1].follow(match.fighters[1], { practice: "PAL", solo: "CPU", duo: "P2" }[mode], "#7de3ff");
  document.body.dataset.mode = mode;
  match.fighters.forEach((f, i) => { $("name" + i).textContent = f.stats.name; $("card" + i).style.setProperty("--color", LOOKS[f.kind].color); });
  for (const i of [0, 1]) { $("meter" + i).parentNode.hidden = !wantSmashes; $("ready" + i).textContent = mode === "solo" && i ? "Look out!" : "SMASH ready!"; }
  shown = ["", ""]; $("big").className = ""; hideSmash();
  closeMenu();
}
function resetPractice() { startMatch("practice"); }
let shown = ["", ""];
function updateScores() {
  match.fighters.forEach((f, i) => {
    const now = [Math.floor(f.percent), f.lives, f.kos, f.state === "gone", Math.floor(f.meter)].join("/");
    if (shown[i] === now) return;
    shown[i] = now;
    const p = f.percent, heat = limit(p / 150, 0, 1), full = f.meter >= METER_FULL && wantSmashes;
    $("percent" + i).textContent = f.state === "gone" && f.lives <= 0 && !match.endless ? "Out" : Math.floor(p) + "%";
    $("percent" + i).style.color = "hsl(" + (48 - heat * 48) + " 100% " + (p < 1 ? 100 : 72 - heat * 22) + "%)";
    $("lives" + i).textContent = match.endless ? "Knockouts: " + f.kos : "●".repeat(Math.max(0, f.lives)) + "○".repeat(Math.max(0, LIVES - f.lives));
    $("lives" + i).setAttribute("aria-label", match.endless ? "" : f.lives + " lives left");
    $("meter" + i).style.transform = "scaleX(" + f.meter / METER_FULL + ")"; $("card" + i).classList.toggle("full", full); if (i === 0) document.body.classList.toggle("smash-ready", full);
  });
}
function bumpPercent(i) { const e = $("percent" + i); e.classList.remove("bump"); void e.offsetWidth; e.classList.add("bump"); }
let bigTimer = 0, smashTimer = 0;
function showBig(words, ms) { const e = $("big"); e.textContent = words; e.className = ""; void e.offsetWidth; e.className = "pop"; clearTimeout(bigTimer); bigTimer = setTimeout(() => { e.className = ""; }, ms); }
// Slams the name in, one letter at a time. It's drawn twice: a dark edge underneath, fiery letters on top
function showSmash(name, color, seconds) {
  const e = $("smash-name"), words = name.split(" "), two = name.length > 13, lines = n => Math.max(words.slice(0, n).join(" ").length, words.slice(n).join(" ").length);      // long names get two lines
  for (const layer of e.querySelectorAll("b")) {
    let i = 0; layer.textContent = ""; layer.setAttribute("aria-label", name);
    words.forEach((word, n) => { if (n) layer.append(" "); const box = document.createElement("span"); for (const letter of word) { const one = document.createElement("i"); one.textContent = letter; one.style.setProperty("--i", i++); box.append(one); } layer.append(box); });
  }
  e.style.setProperty("--letters", two ? Math.min(...words.slice(1).map((_, n) => lines(n + 1))) + 1 : name.length); e.style.setProperty("--tall", two ? "13vh" : "22vh"); e.style.setProperty("--beat", Math.min(32, 380 / name.length) + "ms"); e.style.setProperty("--color", color); e.style.setProperty("--time", seconds + "s");
  hideSmash(); void e.offsetWidth; e.className = "go-by"; document.body.classList.add("smashing"); smashTimer = setTimeout(hideSmash, seconds * 1000);
}
function hideSmash() { clearTimeout(smashTimer); $("smash-name").className = ""; document.body.classList.remove("smashing"); }
