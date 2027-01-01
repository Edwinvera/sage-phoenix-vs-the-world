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
let playing = false, picking = false, tab = "fighters", hoping = null, cheers = [0, 0, 0];
const alone = () => mode === "solo" || mode === "melee" || mode === "arcade";           // you against the computer
const SIDES_SAY = { arcade: ["You", "Final boss"], solo: ["You", "Computer"], melee: ["You", "Computer", "Computer"], duo: ["Player 1", "Player 2"], practice: ["You", "Practice pal"], online: ["You", "Friend"] };
// Who's up there right now? Your picks, except where you're having a look at someone else
function faceOff() { if (tab === "ladder") return [run.hero, beside]; if (mode === "arcade") return [looking || picks[0], BOSS]; const pair = picks.slice(); if (looking && choosing >= 0 && !picks.includes(looking)) pair[choosing] = looking; return pair; }
// A melee has three fighters, everything else has two. Empty spot? Somebody who isn't here yet jumps in
function setPlayers(n) { picks = picks.slice(0, n); for (const kind of ["phoenix", "sage", "gingy", "redy"]) if (picks.length < n && !picks.includes(kind)) picks.push(kind); if (choosing >= n) choosing = 0; }

// Sculpting takes a moment, so nobody is made until they're needed. The game
// opens with two fighters, and the rest get made while you're choosing.
// When everyone's done it stops, and meet() wakes it up if somebody is still missing.
let making = 0;
function getFighter(kind) { return cast[kind] = cast[kind] || (BOSSES[kind] ? new WorldView(kind) : new FighterView(kind)); }
function makeTheRest() {
  clearTimeout(making); making = 0;
  const free = kind => !cast[kind] && (kind !== SECRET || unlocked || run), kind = hoping && free(hoping) ? hoping : [...Object.keys(LOOKS), BOSS].find(free);
  if (!kind) return;
  if (!playing) { getFighter(kind); if (picking && tab !== "moves" && faceOff().includes(kind)) meet(); }          // not during a fight: it would skip
  clearTimeout(making); making = setTimeout(makeTheRest, playing ? 1000 : hoping && free(hoping) ? 10 : 160);
}


// ----- Part 2. Drawing the showdown -----
// Each side gets its own camera, so a tiny beard and a big uncle both fill their half
const showdown = { lens: new THREE.PerspectiveCamera(24, 1, 0.1, 60), light: { sun: ["#fff3df", 2.7], sky: ["#e6f0ff", "#c9a88f", 1.0], back: ["#ffffff", 1.6] } };
{
  showdown.back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, fog: false, uniforms: { one: { value: new THREE.Color() }, two: { value: new THREE.Color() }, three: { value: new THREE.Color() }, sides: { value: 2 }, box: { value: new THREE.Vector4() }, time: { value: 0 }, dot: { value: 1 } },
    vertexShader: "void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }",
    fragmentShader: `uniform vec3 one, two, three; uniform vec4 box; uniform float time, dot, sides;
      void main() {
        vec2 at = (gl_FragCoord.xy - box.xy) / box.zw; float wide = box.z / box.w;
        float cut = (at.x - 1.0 / sides) * wide - (at.y - 0.5) * 0.28, cut2 = sides > 2.5 ? (at.x - 2.0 / 3.0) * wide - (at.y - 0.5) * 0.28 : -9.0;      // which side of the slanted lines?
        float side = smoothstep(-0.004, 0.004, cut), side2 = smoothstep(-0.004, 0.004, cut2); vec3 color = mix(mix(one, two, side), three, side2);
        vec2 from = vec2((at.x - (0.5 + step(0.5, side) + step(0.5, side2)) / sides) * wide, at.y - 0.35); float angle = atan(from.y, from.x);
        color *= 0.80 + 0.16 * step(0.0, sin(angle * 12.0 + time * 0.35 * (side < 0.5 ? 1.0 : -1.0))) + 0.22 * at.y;       // slow, turning rays
        vec2 grid = fract(gl_FragCoord.xy / (13.0 * dot)) - 0.5; color *= 1.0 - 0.16 * step(length(grid), 0.42 * (1.0 - at.y * 1.7));   // comic-book dots
        color = mix(color, vec3(1.0), 1.0 - smoothstep(0.010, 0.016, min(abs(cut), abs(cut2)))); gl_FragColor = vec4(color, 1.0);
      }` }));
  showdown.back.frustumCulled = false; showdown.back.renderOrder = -10; showdown.back.visible = false; scene.add(showdown.back);
  showdown.stands = [-3, 3, 9].map(x => { const stand = new THREE.Group(); stand.position.x = x; stand.visible = false; const top = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.10, 48), toyMaterial("#fffaf0", { roughness: 0.4, rim: 0.4 })), base = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.2, 0.5, 48), toyMaterial("#ffffff", { roughness: 0.35, rim: 0.6 })); top.position.y = -0.05; base.position.y = -0.35; top.receiveShadow = base.receiveShadow = true; stand.add(top, base); stand.base = base; scene.add(stand); return stand; });
}
// Put the two of them on their stands
function meet() {
  const pair = faceOff(); match = new Match(pair, { endless: true, stage: place }); match.idle = true;
  for (const view of Object.values(cast)) view.show(false);
  effects.clear(); itemShow.clear(); finalShow.clear();
  views = []; match.fighters.forEach((f, i) => { f.x = tab === "stage" ? (pair.length > 2 ? (i - 1) * 2.6 : i ? 1.8 : -1.8) : pair.length > 2 ? (i - 1) * 3 : i * 6 - 3; f.facing = i === pair.length - 1 ? -1 : 1; if (cast[f.kind]) { cast[f.kind].follow(f, "", "#fff"); views.push(cast[f.kind]); } });
  hoping = pair.find(kind => !cast[kind]) || null; showLabels();
  if (hoping && document.body.classList.contains("ready")) { clearTimeout(making); making = setTimeout(makeTheRest, 10); }
}
function cheerUp() { match.fighters.forEach((f, i) => { f.cheering = cheers[i] > 0; if (cheers[i] > 0) cheers[i]--; }); }
function drawShowdown() {
  const w = screenBox.clientWidth, h = screenBox.clientHeight, top = $("showdown").clientHeight, low = h - top, ratio = renderer.getPixelRatio();
  renderer.setScissorTest(true);
  if (tab === "stage" || tab === "moves") {                                            // two friends visiting a place
    camera.aspect = w / top; camera.updateProjectionMatrix(); renderer.setViewport(0, low, w, top); renderer.setScissor(0, low, w, top); renderer.render(scene, camera);
  } else {
    const { back, stands, lens, light } = showdown, fog = scene.fog, u = back.material.uniforms, shown = stage.group.visible; stage.group.visible = false; scene.fog = null; back.visible = true; setLight(light);
    u.one.value.set(lookOf(match.fighters[0].kind).color).convertLinearToSRGB(); u.two.value.set(lookOf(match.fighters[1].kind).color).convertLinearToSRGB(); const many = match.fighters.length; u.sides.value = many; if (many > 2) u.three.value.set(lookOf(match.fighters[2].kind).color).convertLinearToSRGB(); u.box.value.set(0, low * ratio, w * ratio, top * ratio); u.time.value = gameTime; u.dot.value = ratio;
    for (let i = 0; i < many; i++) {
      const { kind, x } = match.fighters[i], view = cast[kind], away = views.filter(v => v !== view); for (const v of away) v.show(false);
      const aspect = w / many / top, tall = Math.max(1.75, (view ? view.body.top : 2) * 1.3 + 0.25, (view && view.body.wide || 2.1) / aspect), aim = tall * 0.30, far = tall / 2 / Math.tan(lens.fov * Math.PI / 360);
      stands.forEach((stand, n) => { stand.visible = n === i; }); stands[i].position.x = x; stands[i].base.material.color.set(lookOf(kind).color);
      lens.aspect = aspect; lens.updateProjectionMatrix(); lens.position.set(x, aim + far * 0.10, far); lens.lookAt(x, aim, 0);
      const edge = n => Math.round(n * w / many * ratio) / ratio, from = edge(i), wide = edge(i + 1) - from;      // whole dots only, or you see a gap
      renderer.setViewport(from, low, wide, top); renderer.setScissor(from, low, wide, top); renderer.render(scene, lens);
      for (const v of away) v.show(true);
    }
    for (const v of views) v.spot.visible = true;
    back.visible = false; for (const stand of stands) stand.visible = false; stage.group.visible = shown; scene.fog = fog; setLight(stage.light);
  }
  renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h);
}


// ----- Part 3. Opening and closing -----
// why: "pick" = the showdown screen, "pause", or "over"
function openMenu(why) {
  if (mode === "online" && why === "pause") say({ t: "paused", on: true });
  playing = false; letGo(); picking = why === "pick"; hushed = false; $("rules").hidden = false; $("manual").hidden = !picking; $("how").textContent = "Move list";
  document.body.classList.add("menu"); document.body.classList.toggle("picking", picking); document.body.classList.remove("laddering");
  (picking ? $("rules-tab") : $("panel")).append($("rules"));                    // one set of buttons, shared by both screens
  if (picking) { looking = null; showTab("fighters"); }
  else {
    const over = why === "over", winner = over && match.winner >= 0 ? match.fighters[match.winner] : null;
    $("title").textContent = !over ? "Paused" : winner ? (mode === "online" ? (match.winner === mySide() ? "You win!" : match.fighters.length > 2 ? winner.stats.name + " wins!" : "Your friend wins!") : mode === "melee" && !match.winner ? "You win!" : mode === "solo" ? (match.winner ? "The computer wins!" : "You win!") : winner.stats.name + " wins!") : "It's a tie!";
    if (over && mode === "arcade") $("title").textContent = "So close!";
    $("resume").hidden = over; $("rematch").hidden = !over && !(mode === "melee" && match.fighters[0].lives <= 0); $("rematch").textContent = mode === "arcade" ? "Try again" : "Rematch"; $("change").textContent = mode === "arcade" ? "Leave arcade" : "Change fighters"; if (mode === "online") online.ready = online.ready.map(() => false);
    $("note").hidden = !(over && mode === "arcade"); if (mode === "arcade") $("note").textContent = "Good news: beating you was hard work. " + statsOf(arcadeFoe()).name + (arcadeFoe() === BOSS ? " starts a little less grumpy this time." : " starts at " + headStart() + "% this time."); showLabels();
  }
  (picking ? $("go") : why === "over" ? $("rematch") : $("resume")).focus({ preventScroll: true });
}
function closeMenu() { if (mode === "online") say({ t: "paused", on: false }); picking = false; document.body.classList.remove("menu", "picking"); if (document.activeElement) document.activeElement.blur(); letGo(); playing = true; lastTime = performance.now(); resize(); }
function showTab(name) {
  tab = name; looking = null; document.body.classList.toggle("touring", name === "stage"); document.body.classList.toggle("learning", name === "moves"); if (name === "stage") setStage(place);
  for (const other of ["fighters", "stage", "moves", "rules"]) { $("tab-" + other).setAttribute("aria-pressed", other === name); $({ fighters: "roster", stage: "places", moves: "moves-tab", rules: "rules-tab" }[other]).hidden = other !== name; }
  if (name === "moves") { openManual($("moves-tab"), Object.keys(LOOKS)); showMoves(picks[Math.max(0, choosing)]); } else { hushed = false; meet(); }
  view.middle.set(0, 2, 0);
}
function showLabels() {
  const pair = faceOff(), set = (id, on) => $(id).setAttribute("aria-pressed", on), onOff = on => on ? "On" : "Off"; document.body.classList.toggle("trio", pair.length > 2);
  pair.forEach((kind, i) => { const side = $("slot" + i); side.setAttribute("aria-pressed", choosing === i); side.dataset.wait = !cast[kind]; $("slot" + i + "-name").textContent = statsOf(kind).name; $("who" + i).textContent = online && mode === "online" ? onlineSays(i) : SIDES_SAY[mode][i] + (choosing === i ? ": choose!" : ""); });
  for (const kind in LOOKS) { const card = $("pick-" + kind), who = mode === "arcade" ? (picks[0] === kind ? 0 : -1) : picks.indexOf(kind); card.setAttribute("aria-pressed", who >= 0); card.dataset.who = who < 0 ? "" : who + 1; }
  for (const name in LEVELS_OF_BRAIN) set("level-" + name, skill === name);
  for (const name in STAGES) set("place-" + name, place === name);
  for (const name of MODES) set(name, mode === name);
  document.body.classList.toggle("climbing", mode === "arcade"); set("online-tab", mode === "online"); if (online) $("room-code").textContent = "Room " + online.code;
  $("go").textContent = online && mode === "online" ? (online.ready[online.me] ? "Wait!" : "I'm ready!") : mode !== "arcade" ? "Fight!" : continuing() ? "Continue!" : "Start!";
  $("tab-stage").textContent = "Stage: " + STAGES[place].name;
  $("sound").textContent = "Sound: " + onOff(soundOn); $("music").textContent = "Music: " + onOff(musicOn); $("quality").textContent = "Graphics: " + quality; $("items").textContent = "Items: " + onOff(wantItems); $("smashes").textContent = "Final Smashes: " + onOff(wantSmashes);
}


// ----- Part 4. Picking -----
// Point at someone and they step up. Click to pick them, then it's the other side's turn.
function choose(kind) {
  if (kind === SECRET && !unlocked) { hint(RIDDLE); return; }
  if (mode === "online") { ask({ pick: kind }); return; }
  startSound(); if (choosing < 0 || mode === "arcade") choosing = 0;
  const taken = picks.indexOf(kind), last = choosing === picks.length - 1;
  if (taken >= 0) picks[taken] = picks[choosing];                     // they're taken? Then you two trade
  picks[choosing] = kind; cheers[choosing] = 70; choosing = mode === "arcade" ? 0 : last ? -1 : choosing + 1; looking = null; SOUNDS.pickUp(); meet();
}
function lookAt(kind) { if (mode === "online" || kind === looking || (kind === SECRET && !unlocked)) return; const before = faceOff().join(); looking = kind; if (faceOff().join() !== before) meet(); }
function choosePlace(name) {
  if (name === SECRET_PLACE && !unlocked) { hint("Whose house is that? Find the secret fighter first. " + RIDDLE); return; }
  if (name === "moon" && !moonOpen()) { hint("That one's far away! Win Arcade mode to get there."); return; }
  if (mode === "online") { ask({ place: name }); return; }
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
for (const i of [0, 1, 2]) $("slot" + i).onclick = () => { if (mode === "arcade" && i) return; if (mode !== "online") choosing = i; if (tab !== "fighters") showTab("fighters"); else showLabels(); };
for (const name of ["fighters", "stage", "moves", "rules"]) $("tab-" + name).onclick = () => showTab(name);
const MODES = ["arcade", "solo", "duo", "melee", "practice"];
for (const name of MODES) $(name).onclick = () => { leaveRoom(); mode = name; setPlayers(name === "melee" ? 3 : 2); if (name === "arcade") choosing = 0; showLabels(); if (tab === "moves") showMoves(acting.kind); else if (tab === "stage" && name === "arcade") showTab("fighters"); else meet(); };
for (const name in LEVELS_OF_BRAIN) $("level-" + name).onclick = () => { skill = name; showLabels(); };
$("go").onclick = () => mode === "online" ? ask({ ready: !online.ready[online.me] }) : mode === "arcade" ? startArcade() : startMatch(mode);
$("rematch").onclick = () => mode === "online" ? ask({ ready: !online.ready[online.me] }) : startMatch(mode);
$("change").onclick = () => { if (mode === "online") { say({ t: "lobby" }); backToRoom(); return; } choosing = 0; openMenu("pick"); };
$("how").onclick = () => {                      // the move list, while paused
  const open = $("manual").hidden; $("manual").hidden = !open; $("rules").hidden = open; $("how").textContent = open ? "Back" : "Move list";
  if (open) { openManual($("panel"), picks); showMoves(picks[0]); }
};
$("resume").onclick = () => { startSound(); closeMenu(); };
$("pause").onclick = () => openMenu("pause");
$("sound").onclick = () => { startSound(); toggleSound(); showLabels(); };
$("music").onclick = () => { startSound(); toggleMusic(); showLabels(); };
const hostOnly = () => { if (online && !online.host) { hint("In a room, whoever made it decides that."); return true; } };      // and nobody changes it halfway: the next fight uses it
$("items").onclick = () => { if (hostOnly()) return; wantItems = !wantItems; showLabels(); if (online && online.friend) tellRoom(); };
$("smashes").onclick = () => { if (hostOnly()) return; wantSmashes = !wantSmashes; showLabels(); if (online && online.friend) tellRoom(); };
$("quality").onclick = () => { setQuality({ Auto: "High", High: "Low", Low: "Auto" }[quality]); showLabels(); };


// ----- Part 5. The secret fighter -----
// Type the answer to the riddle. (No keyboard? Tap the game's name 7 times.)
// Beating Uncle Poop with Clean Queen works too: she scrubs him until he's Uncle Ed again!
// He stays unlocked on this computer. Winning Arcade mode unlocks him too, and the Moon (arcade.js).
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
  for (const [id, name, what, open] of [["pick-" + SECRET, KINDS[SECRET].name, "fighter", unlocked], ["place-" + SECRET_PLACE, STAGES[SECRET_PLACE].name, "stage", unlocked], ["place-moon", STAGES.moon.name, "stage", moonOpen()]]) { const card = $(id); card.classList.toggle("secret", !open); card.lastChild.textContent = open ? name : "???"; card.setAttribute("aria-label", open ? name : "Secret " + what); }
}
$("logo").onclick = () => { if (++titleTaps >= 7) unlockSecret(); };


// ----- Part 6. Starting a fight, and the score -----
function startMatch(newMode) {
  mode = newMode; startSound(); looking = null; hushed = false;
  const arcade = mode === "arcade", kinds = arcade ? [run.hero, arcadeFoe()] : picks.slice(), where = arcade ? stageFor(arcadeFoe()) : place;
  setStage(where);
  match = new Match(kinds, { stage: where, items: wantItems, smashes: wantSmashes, endless: mode === "practice", countdown: mode === "practice" ? 0 : 150, seed: mode === "online" ? online.fight.seed : undefined });
  brain = arcade ? setUpArcade(match) : mode === "solo" ? new Brain(skill) : null; brains = mode === "melee" ? kinds.map((_, i) => i ? new Brain(skill) : null) : [];
  const many = match.fighters.length; document.body.classList.toggle("trio", many > 2); $("card2").hidden = many < 3;
  effects.clear(); itemShow.clear(); finalShow.clear();
  for (const fighter of Object.values(cast)) fighter.show(false);
  views = kinds.map(getFighter);
  const names = mode === "online" ? match.fighters.map((_, i) => i === mySide() ? "YOU" : many > 2 ? "P" + (i + 1) : "FRIEND") : { practice: ["YOU", "PAL"], duo: ["P1", "P2"], melee: ["YOU", "CPU", "CPU"] }[mode] || ["YOU", "CPU"];
  views.forEach((look, i) => look.follow(match.fighters[i], names[i], ["#ff8fd0", "#7de3ff", "#c5ff7a"][i]));
  document.body.dataset.mode = mode;
  match.fighters.forEach((f, i) => { $("name" + i).textContent = f.stats.name; $("card" + i).style.setProperty("--color", lookOf(f.kind).color); });
  document.body.classList.toggle("boss", !!match.fighters[1].boss);
  for (let i = 0; i < many; i++) { $("meter" + i).parentNode.hidden = !wantSmashes && !match.fighters[i].boss; $("ready" + i).textContent = alone() && i ? "Look out!" : "SMASH ready!"; }
  shown = ["", "", ""]; $("big").className = ""; hideSmash();
  closeMenu();
}
function resetPractice() { startMatch("practice"); }
let shown = ["", "", ""];
function updateScores() {
  match.fighters.forEach((f, i) => {
    const now = [Math.floor(f.percent), f.lives, f.kos, f.state === "gone", Math.floor(f.meter)].join("/");
    if (shown[i] === now) return;
    shown[i] = now;
    if (f.boss) { $("percent1").textContent = Math.ceil(f.left * 100) + "%"; $("percent1").style.color = f.angry ? "#ff8a70" : "#fff"; $("lives1").textContent = f.left <= 0 ? "Happy!" : f.angry ? "ANGRY!" : "Grumpiness"; $("meter1").style.transform = "scaleX(" + f.left + ")"; $("card1").classList.remove("full"); return; }
    const p = f.percent, heat = limit(p / 150, 0, 1), full = f.meter >= METER_FULL && wantSmashes;
    $("percent" + i).textContent = f.state === "gone" && f.lives <= 0 && !match.endless ? "Out" : Math.floor(p) + "%";
    $("percent" + i).style.color = "hsl(" + (48 - heat * 48) + " 100% " + (p < 1 ? 100 : 72 - heat * 22) + "%)";
    $("lives" + i).textContent = match.endless ? "Knockouts: " + f.kos : "●".repeat(Math.max(0, f.lives)) + "○".repeat(Math.max(0, (f.startLives || LIVES) - f.lives));
    $("lives" + i).setAttribute("aria-label", match.endless ? "" : f.lives + " lives left");
    $("meter" + i).style.transform = "scaleX(" + f.meter / METER_FULL + ")"; $("card" + i).classList.toggle("full", full); if (i === mySide()) document.body.classList.toggle("smash-ready", full);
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
