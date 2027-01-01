// Checks the rules with no screen. Run it with:  node tests/fight.test.js
const { Match, STAGE, STAGES, INPUTS, MOVES, THROWS, SHOTS, KINDS, SMASHES, METER_FULL } = require("../fight.js");
let failed = 0;
function check(name, ok, detail = "") { if (!ok) failed++; console.log((ok ? "ok    " : "FAIL  ") + name + (detail !== "" ? "  (" + detail + ")" : "")); }
// Run a match for some frames. a and b: (frame, fighter) => buttons
function play(match, frames, a = () => ({}), b = () => ({}), each = () => {}) {
  for (let i = 0; i < frames; i++) { match.step([a(i, match.fighters[0]), b(i, match.fighters[1])]); each(match, i); }
  return match;
}
const fresh = (a = "sage", b = "phoenix") => new Match([a, b], { endless: true });
// Get back to the island if you're off it. Otherwise, null.
function goHome(i, f) {
  if (f.state === "ledge") return { up: f.time > 10 };
  if (Math.abs(f.x) < f.place.half - 0.3 || f.grounded) return null;
  return { left: f.x > 0, right: f.x < 0, jump: (f.vy < -2 && f.y < 0.5 && i % 10 < 5) || !f.airJump };
}
const seen = () => { const list = []; const each = m => m.events.forEach(e => list.push(Object.assign({}, e))); each.list = list; return each; };

// ----- Moving -----
{
  const m = play(fresh(), 60, () => ({ right: true })); check("running moves you right", m.fighters[0].x > 2, m.fighters[0].x.toFixed(2));
  const height = hold => { let top = 0; play(fresh(), 60, i => ({ jump: i < hold }), undefined, m => { top = Math.max(top, m.fighters[0].y); }); return top; };
  check("full jump reaches the low platforms", height(30) > 2.6, height(30).toFixed(2));
  check("tapping jump is a short hop", height(2) < 1.8, height(2).toFixed(2));
  const on = fresh(); on.fighters[0].x = -4.1; play(on, 90, i => ({ jump: i < 30 }));
  check("you land on platforms", on.fighters[0].y === 2.5, on.fighters[0].y);
  play(on, 60, () => ({ down: true })); check("holding down drops through", on.fighters[0].y === 0, on.fighters[0].y);
  let peak = 0; play(fresh(), 80, i => ({ jump: i < 20 || i > 28 }), undefined, m => { peak = Math.max(peak, m.fighters[0].y); });
  check("double jump goes higher", peak > 4.7, peak.toFixed(2));
  let hang = kind => { const m = fresh(kind, "sage"); let frames = 0; play(m, 300, i => ({ jump: i < 20 || i > 28 }), undefined, (m, i) => { if (i > 20 && !m.fighters[0].grounded && frames === i - 21) frames++; }); return frames; };
  check("Phoenix hovers longer than Sage", hang("phoenix") > hang("sage") + 25, hang("phoenix") + " vs " + hang("sage"));
}
// ----- Hitting -----
{
  const face = (percent, gap = 1.1) => { const m = fresh(); m.fighters[0].x = 0; m.fighters[1].x = gap; m.fighters[1].percent = percent; return m; };
  const m = play(face(0), 20, i => ({ attack: i === 0 })); check("a jab adds damage", m.fighters[1].percent > 2, m.fighters[1].percent);
  let log = seen(); play(face(0), 80, i => ({ attack: i % 10 === 0 && i < 30 }), undefined, log);
  check("jab, jab, kick combo lands 3 hits", log.list.filter(e => e.type === "hit").length === 3, log.list.filter(e => e.type === "hit").length);
  const speed = (percent, hold, dirs = { right: true }) => { const log = seen(); play(face(percent), 100, i => Object.assign({ attack: i < hold }, i < 2 ? dirs : {}), undefined, log); return (log.list.find(e => e.type === "hit") || {}).speed || 0; };
  check("more damage = fly farther", speed(100, 2) > speed(0, 2) * 1.6, speed(0, 2).toFixed(1) + " -> " + speed(100, 2).toFixed(1));
  check("charging hits harder", speed(60, 80) > speed(60, 2) * 1.4, speed(60, 2).toFixed(1) + " -> " + speed(60, 80).toFixed(1));
  const outAt = (hold, dirs) => { for (let p = 0; p < 300; p += 5) { const m = play(face(p), 260, i => Object.assign({ attack: i < hold }, i < 2 ? dirs : {}), (i, f) => goHome(i, f) || {}); if (m.fighters[1].falls) return p; } return 999; };
  const ko = { sideTap: outAt(2, { right: true }), sideFull: outAt(80, { right: true }), upFull: outAt(80, { up: true }), downFull: outAt(80, { down: true }), jab: outAt(1, {}) };
  check("knockout % from the middle is sensible", ko.sideFull >= 45 && ko.sideFull <= 100 && ko.upFull >= 60 && ko.upFull <= 130 && ko.sideTap > 100, JSON.stringify(ko));
  const shielded = play(face(50), 40, i => ({ attack: i === 10, right: i === 10 }), () => ({ shield: true }));
  check("a shield blocks all damage", shielded.fighters[1].percent === 50 && shielded.fighters[1].shield < 40, shielded.fighters[1].shield.toFixed(1));
  log = seen(); play(fresh(), 400, () => ({ shield: true }), undefined, log); check("holding a shield too long breaks it", log.list.some(e => e.type === "shieldBreak"));
  const both = face(0); play(both, 12, i => ({ attack: i === 0 }), i => ({ attack: i === 0 })); check("two kids can hit each other at once", both.fighters.every(f => f.percent > 0));
  for (const kind of ["sage", "phoenix"]) { const m = fresh(kind, "sage"); m.fighters[0].x = -2; m.fighters[1].x = kind === "sage" ? 3.7 : 1.5; play(m, 120, i => ({ special: i === 0 })); check(kind + "'s special hits from far away", m.fighters[1].percent > 4, m.fighters[1].percent); }
  const up = face(0, 0.2); play(up, 20, i => ({ up: i < 6, attack: i === 1 })); check("up + attack is the up attack, not a jump", up.fighters[0].grounded && up.fighters[1].ky > 0);
  const spike = fresh(); Object.assign(spike.fighters[0], { x: 9.5, y: 1.6, grounded: false }); Object.assign(spike.fighters[1], { x: 9.5, y: 0, grounded: false, percent: 60 });
  play(spike, 13, i => ({ down: true, attack: i === 0 })); check("down attack in the air spikes", spike.fighters[1].percent > 60 && spike.fighters[1].ky < 0, spike.fighters[1].ky.toFixed(1));
}
// ----- Specials -----
{
  const pair = (kind, gap, percent = 0) => { const m = fresh(kind, kind === "sage" ? "phoenix" : "sage"); m.fighters[0].x = 0; m.fighters[1].x = gap; m.fighters[1].percent = percent; return m; };
  const special = dir => i => i < 3 ? { [dir]: true, special: true } : {};
  let m = play(pair("sage", 3), 30, special("right")); check("Sage's cartwheel hits from a run away", m.fighters[1].percent > 5, m.fighters[1].percent);
  m = play(pair("sage", 0.4), 30, special("up")); check("Sage's rocket goes up and hits", m.fighters[0].y > 1.5 && m.fighters[1].percent > 5, m.fighters[0].y.toFixed(1));
  let log = seen(); m = pair("sage", 1.4); m.fighters[1].x = 6; play(m, 60, special("down"), undefined, log); m.fighters[1].x = m.shots[0].x; play(m, 5, undefined, undefined, log);
  check("Sage's glue trap sticks whoever steps in it", m.fighters[1].state === "stuck" && m.shots.length === 0);
  play(m, 60); check("and lets go after a moment", m.fighters[1].state === "free");
  m = pair("sage", 5); play(m, 60, special("down")); play(m, SHOTS.glueTrap.life + 5); check("the trap dries up", m.shots.length === 0);
  m = pair("phoenix", 2.6); play(m, 26, special("right")); check("Phoenix's whip yanks from far away", m.fighters[1].kx < 0, m.fighters[1].kx.toFixed(1));
  m = pair("phoenix", 5); play(m, 24, i => ({ up: true, special: i < 3 })); check("Phoenix's portal goes up", m.fighters[0].y > 3.5, m.fighters[0].y.toFixed(1));
  m = pair("phoenix", 5); m.fighters[0].x = -2; play(m, 24, i => ({ right: i > 3, special: i < 3, up: true })); check("and any way you hold", m.fighters[0].x > 0.5 && m.fighters[0].y > 2, m.fighters[0].x.toFixed(1) + ", " + m.fighters[0].y.toFixed(1));
  m = pair("phoenix", 1.1); m.fighters[0].percent = 50; play(m, 30, special("down"), i => ({ left: i < 9, attack: i === 6 })); check("Phoenix's mirror sends hits back", m.fighters[0].percent === 50 && m.fighters[1].percent > 5, m.fighters[1].percent);
  m = pair("phoenix", 4); play(m, 100, i => ({ down: i > 18 && i < 23, special: i > 18 && i < 23 }), i => ({ special: i === 0 })); check("and glue bombs too", m.fighters[0].percent === 0 && m.shots.length === 0 && m.fighters[1].percent > 0, m.fighters[1].percent);
  for (const [kind, edge] of [["sage", 8.5], ["phoenix", 8.5]]) {
    // No jumps left, below the island: only the up special can save you
    const falls = up => { const m = fresh(kind, "sage"); Object.assign(m.fighters[0], { x: edge + 1.2, y: -3.2, grounded: false, airJump: false, hoverLeft: 0 }); play(m, 200, (i, f) => ({ left: true, up: up && f.state === "attack", special: up && i === 0 , ...(up && i === 0 ? { up: true } : {}) })); return m.fighters[0].falls; };
    check(kind + "'s up special is a rescue", falls(true) === 0 && falls(false) === 1);
  }
  m = fresh(); Object.assign(m.fighters[0], { x: 0, y: 6, grounded: false }); let rockets = 0;
  play(m, 90, i => ({ up: true, special: i % 2 === 0 }), undefined, m => { rockets += m.events.filter(e => e.type === "swing" && e.move === "glitterRocket" && !m.fighters[0].grounded).length; });
  check("no flying forever: one rocket per trip", rockets === 1, rockets);
}
// ----- Uncle Poop -----
{
  const pair = (gap, percent = 0) => { const m = fresh("unclePoop", "sage"); m.fighters[0].x = 0; m.fighters[1].x = gap; m.fighters[1].percent = percent; return m; };
  const special = dir => i => i < 3 ? { [dir]: true, special: true } : {};
  let m = play(pair(4), 70, special("none")); check("a burrito wraps you up", m.fighters[1].state === "wrapped", m.fighters[1].percent);
  const before = m.fighters[1].x; play(m, 30, undefined, () => ({ right: true })); check("wrapped up, you can only hop slowly", m.fighters[1].x > before && m.fighters[1].x < before + 2, (m.fighters[1].x - before).toFixed(1));
  const wrappedFor = mash => { const m = play(pair(4), 70, special("none")); let n = 0; while (m.fighters[1].state === "wrapped" && n < 300) { m.step([{}, mash ? { left: n % 4 < 2, right: n % 4 > 1 } : {}]); n++; } return n; };
  check("wiggling gets you out faster", wrappedFor(true) < wrappedFor(false) * 0.6, wrappedFor(true) + " vs " + wrappedFor(false));
  m = play(pair(4), 70, special("none"), () => ({ shield: true })); check("a shield stops the burrito", m.fighters[1].state !== "wrapped" && m.fighters[1].percent === 0);
  m = play(pair(1.3), 60, special("down")); const x = m.fighters[1].x; const egged = m.fighters[1].mixed; m.fighters[1].x = 0; play(m, 15, undefined, () => ({ right: true })); check("egg on your face swaps left and right", egged > 0 && m.fighters[1].x < 0, m.fighters[1].x.toFixed(1));
  play(m, 150); check("and wears off", m.fighters[1].mixed === 0);
  m = play(pair(3), 40, special("right")); check("the Knuckle Sandwich charges in", m.fighters[1].percent > 10, m.fighters[1].percent);
  m = play(pair(9), 24, special("up")); check("the fart rocket flies", m.fighters[0].y > 2, m.fighters[0].y.toFixed(1));
  const flies = kind => { const m = fresh("sage", kind); m.fighters[0].x = 0; m.fighters[1].x = 1.1; m.fighters[1].percent = 80; play(m, 60, i => ({ right: i < 2, attack: i < 40 })); return m.fighters[1].x; };
  check("Uncle Poop is harder to launch", flies("unclePoop") < flies("phoenix"), flies("unclePoop").toFixed(1) + " vs " + flies("phoenix").toFixed(1));
}
// ----- Poopiest and Pooperton -----
{
  const pair = (kind, gap) => { const m = fresh(kind, "sage"); m.fighters[0].x = 0; m.fighters[1].x = gap; return m; };
  const special = dir => i => i < 3 ? { [dir]: true, special: true } : {};
  let m = play(pair("poopiest", 5), 50, special("none")); check("corn flies straight", m.fighters[1].percent === 7, m.fighters[1].percent);
  m = play(pair("poopiest", 3.5), 45, special("right")); check("belly slide", m.fighters[1].percent > 9, m.fighters[1].percent);
  let log = seen(); m = play(pair("poopiest", 3.5), 80, special("down"), undefined, log);
  check("Stink Slam sends a wave each way", log.list.filter(e => e.type === "shoot" && e.move === "stinkWave").length === 2 && m.fighters[1].percent === 6, m.fighters[1].percent);
  m = play(pair("poopiest", 3.5), 80, special("down"), i => ({ jump: i > 42 && i < 60 })); check("and you can jump over it", m.fighters[1].percent === 0, m.fighters[1].percent);
  m = pair("poopiest", 7); Object.assign(m.fighters[0], { x: 10, y: 3, grounded: false }); play(m, 200, special("down")); check("slamming off the island is a bad idea", m.fighters[0].falls === 1 && m.shots.length === 0);
  log = seen(); play(pair("pooperton", 4), 20, special("none"), undefined, log); check("Pooperton lobs 3 cobs", log.list.filter(e => e.type === "shoot").length === 3);
  m = play(pair("pooperton", 2.7), 20, special("right")); check("the cane has long reach", m.fighters[1].percent > 6, m.fighters[1].percent);
  log = seen(); m = play(pair("pooperton", 1.6), 130, special("down"), undefined, log); check("Bounce Barrage hops 3 times", log.list.filter(e => e.type === "boing").length === 3 && m.fighters[0].state === "free" && m.fighters[1].percent > 5, m.fighters[1].percent);
  for (const kind of ["poopiest", "pooperton"]) {
    m = pair(kind, 0); Object.assign(m.fighters[0], { x: 9.7, y: -3.2, grounded: false, airJump: false }); play(m, 200, (i, f) => ({ left: true, up: f.state === "attack" || i === 0, special: i === 0 }));
    check(kind + "'s up special is a rescue", m.fighters[0].falls === 0);
  }
  const airTime = kind => { const m = fresh(kind, "sage"); let n = 0; play(m, 90, i => ({ jump: i < 20 }), undefined, m => { if (!m.fighters[0].grounded) n++; }); return n; };
  check("Pooperton is floaty", airTime("pooperton") > airTime("unclePoop"), airTime("pooperton") + " vs " + airTime("unclePoop"));
}
// ----- Redy -----
{
  const pair = (gap, kind = "sage") => { const m = fresh("redy", kind); m.fighters[0].x = 0; m.fighters[1].x = gap; return m; };
  const special = dir => i => i < 3 ? { [dir]: true, special: true } : {};
  let log = seen(), m = play(pair(5), 60, special("none"), undefined, log); check("her bomb bursts into one forcefield", log.list.filter(e => e.type === "field").length === 1);
  const inside = move => { const m = pair(4.5); play(m, 200, special("none"), move); return m.fighters[1]; };
  const stayed = inside(undefined), left = inside((i, f) => f.percent > 0 && f.x < 7 ? { right: true } : {});
  check("standing in it keeps hurting", stayed.percent > 12, stayed.percent.toFixed(1)); check("walking out saves you", left.percent > 0 && left.percent < stayed.percent / 2, left.percent.toFixed(1));
  check("a shield keeps you safe in it", inside(() => ({ shield: true })).percent < 6, inside(() => ({ shield: true })).percent.toFixed(1));
  m = pair(4.5); play(m, 60, special("none")); m.fighters[0].x = m.shots[0].x; play(m, 60); check("her own forcefield doesn't hurt her", m.fighters[0].percent === 0);
  play(m, 120); check("and it goes away", m.shots.length === 0);
  m = play(pair(3.2), 45, special("right")); check("the slingshot snaps across", m.fighters[1].percent > 11, m.fighters[1].percent);
  m = pair(6); Object.assign(m.fighters[0], { x: 9.7, y: -3, grounded: false, airJump: false }); play(m, 240, (i, f) => ({ left: true, up: f.state === "attack" || i === 0, special: i === 0 })); check("puffing up is a rescue", m.fighters[0].falls === 0);
  m = pair(1.1); play(m, 30, special("down"), i => ({ left: i < 9, attack: i === 6 })); check("squishing bounces hits back", m.fighters[0].percent === 0 && m.fighters[1].percent > 0, m.fighters[1].percent);
}
// ----- Baby Bear and Uncle Ed -----
{
  const pair = (kind, gap) => { const m = fresh(kind, "sage"); m.fighters[0].x = 0; m.fighters[1].x = gap; return m; };
  const special = dir => i => i < 3 ? { [dir]: true, special: true } : {};
  let m = play(pair("babyBear", 3), 70, special("none")); const sticky = m.fighters[1]; check("honey makes you slow", sticky.slowed > 0, sticky.percent);
  const run = f => { const x = f.x; play(m, 30, undefined, () => ({ right: true })); return f.x - x; };
  const slowRun = run(sticky); m = pair("babyBear", 3); check("half as fast, in fact", slowRun < run(m.fighters[1]) * 0.65, slowRun.toFixed(1));
  m = play(pair("babyBear", 3), 45, special("right")); check("tumble roll", m.fighters[1].percent > 6, m.fighters[1].percent);
  m = play(pair("babyBear", 5), 70, special("down")); check("a planted flower waits", m.shots.length === 1 && m.shots[0].waiting);
  m.fighters[1].x = m.shots[0].x; let top = 0; play(m, 40, undefined, undefined, m => { top = Math.max(top, m.fighters[1].y); }); check("and springs up under a rival", top > 2 && m.shots.length === 0, top.toFixed(1));
  m = play(pair("babyBear", 5), 70, special("down")); Object.assign(m.fighters[0], { x: m.shots[0].x, y: 1, grounded: false }); top = 0; play(m, 40, undefined, undefined, m => { top = Math.max(top, m.fighters[0].y); });
  check("Baby Bear bounces on it", top > 3 && m.fighters[0].percent === 0 && m.shots.length === 1, top.toFixed(1));
  m = play(pair("uncleEd", 7.2), 100, special("none")); check("soap slides along the floor", m.fighters[1].percent > 5, m.fighters[1].percent);
  m = play(pair("uncleEd", 3.5), 50, special("right")); check("blender dash", m.fighters[1].percent > 9, m.fighters[1].percent);
  m = play(pair("uncleEd", 0.9), 30, special("up")); check("his portal hurts whoever he leaves behind", m.fighters[1].percent > 7 && m.fighters[0].y > 2, m.fighters[1].percent);
  m = pair("uncleEd", 5); play(m, 25, special("down")); check("Sneaky Swap trades places", Math.abs(m.fighters[0].x - 5) < 0.2 && Math.abs(m.fighters[1].x) < 0.2);
  play(m, 60, special("down")); check("but not again right away", m.fighters[0].x > 4);
  m = pair("uncleEd", 5); play(m, 25, special("down"), () => ({ shield: true })); check("a shield stops the swap", Math.abs(m.fighters[0].x) < 0.2);
  m = pair("uncleEd", 3); Object.assign(m.fighters[0], { x: 9, y: 0.5, grounded: false }); play(m, 25, special("down")); check("falling? swap. Now you're falling", m.fighters[1].x > 8 && m.fighters[0].x < 4);
  for (const kind of ["babyBear", "uncleEd"]) {
    m = pair(kind, 0); Object.assign(m.fighters[0], { x: 9.6, y: -3, grounded: false, airJump: false }); play(m, 220, (i, f) => ({ left: true, up: f.state === "attack" || i === 0, special: i === 0 })); check(kind + "'s up special is a rescue", m.fighters[0].falls === 0);
  }
}
// ----- Otis and Daisy -----
{
  const pair = (kind, gap) => { const m = fresh(kind, "sage"); m.fighters[0].x = 0; m.fighters[1].x = gap; return m; };
  const special = dir => i => i < 3 ? { [dir]: true, special: true } : {};
  let m = play(pair("otis", 3), 32, special("none")); check("a bark makes you dizzy", m.fighters[1].state === "dizzy", m.fighters[1].state);
  play(m, 60); check("but not for long", m.fighters[1].state === "free"); play(m, 32, special("none")); check("and not twice in a row", m.fighters[1].state !== "dizzy", m.fighters[1].state);
  m = play(pair("otis", 6.5), 60, special("none")); check("barks don't go far", m.fighters[1].percent === 0);
  m = play(pair("otis", 3), 50, special("right"), i => i === 14 ? { attack: true, left: true } : {}); check("nothing small stops a Charging Tackle", m.fighters[1].percent > 11, m.fighters.map(f => f.percent));
  m = pair("otis", 1.9); m.fighters[0].percent = 20; play(m, 40, special("down")); check("Big Lick makes him feel better", m.fighters[0].percent === 16 && m.fighters[1].percent > 7, m.fighters.map(f => f.percent));
  m = pair("otis", 1.9); m.fighters[0].percent = 20; play(m, 40, special("down"), () => ({ shield: true })); check("licking a shield doesn't", m.fighters[0].percent === 20);
  m = play(pair("daisy", 7), 90, special("none")); check("a howl goes a long way", m.fighters[1].percent > 5, m.fighters[1].percent);
  m = pair("daisy", -2); play(m, 60, i => i < 3 ? { right: true, special: true } : i > 20 ? { left: true } : {}); check("Lick Chase turns around", m.fighters[1].percent > 6, m.fighters[1].percent);
  m = pair("daisy", 3); let gone = false; play(m, 70, i => i < 3 ? { down: true, special: true } : i > 14 && m.fighters[0].x < 3 ? { right: true } : {}, undefined, m => { gone = gone || m.fighters[0].vanished; });
  check("Daisy digs, and pops up under you", gone && m.fighters[1].percent > 9 && !m.fighters[0].vanished, m.fighters[1].percent);
  m = pair("daisy", -5); play(m, 200, i => i < 3 ? { down: true, special: true } : i < 60 ? { right: true } : {}); check("digging stays inside the island", m.fighters[0].grounded && m.fighters[0].x <= STAGE.half, m.fighters[0].x);
  m = pair("daisy", -5); play(m, 60, i => i < 14 ? { jump: true } : i < 17 ? { down: true, special: true } : {}); check("no digging in the sky", m.fighters[0].move !== "digPop");
  for (const kind of ["otis", "daisy"]) {
    m = pair(kind, 0); Object.assign(m.fighters[0], { x: 9.8, y: -3, grounded: false, airJump: false }); play(m, 220, (i, f) => ({ left: true, up: f.state === "attack" || i === 0, special: i === 0 })); check(kind + "'s up special is a rescue", m.fighters[0].falls === 0);
  }
}
// ----- Grabs -----
{
  const grabbed = (percent = 0, foe = () => ({})) => { const m = fresh(); m.fighters[0].x = 0; m.fighters[1].x = 1.1; m.fighters[1].percent = percent; return play(m, 14, i => ({ shield: i < 5, attack: i > 1 && i < 5 }), foe); };
  let m = grabbed(0, () => ({ shield: true })); check("a grab beats a shield", m.fighters[1].state === "held", m.fighters[1].state);
  for (const [name, buttons, test] of [["forward", { right: true }, f => f.kx > 0], ["back", { left: true }, f => f.kx < 0], ["up", { up: true }, f => f.ky > 8], ["down", { down: true }, f => f.ky > 0]]) {
    m = grabbed(); play(m, 26, () => buttons); check("throw " + name, m.fighters[1].percent > 5 && test(m.fighters[1]), m.fighters[1].percent);
  }
  m = grabbed(); play(m, 26, i => ({ attack: i === 14 })); check("a tickle adds a little damage", m.fighters[1].percent === 1.5 && m.fighters[1].state === "held");
  const heldFor = (percent, mash) => { const m = grabbed(percent); let n = 0; while (m.fighters[1].state === "held" && n < 500) { m.step([{}, mash ? { left: n % 4 < 2, right: n % 4 > 1 } : {}]); n++; } return n; };
  check("mashing gets you out faster", heldFor(50, true) < heldFor(50, false) * 0.5, heldFor(50, true) + " vs " + heldFor(50, false) + " frames");
  check("more damage = harder to escape", heldFor(100, false) > heldFor(0, false) + 30);
  m = fresh(); m.fighters[0].x = 0; m.fighters[1].x = 1.1; const both = i => ({ shield: i < 5, attack: i > 1 && i < 5 }); play(m, 14, both, both);
  check("two grabs at once cancel out", m.fighters.every(f => f.state === "free"));
  m = fresh(); m.fighters[0].x = 0; m.fighters[1].x = 1.1; play(m, 14, both, i => ({ attack: i === 0 })); check("an attack beats a grab", m.fighters[0].percent > 0 && m.fighters[1].state !== "held");
}
// ----- Edges, lives and winning -----
{
  const m = fresh(); Object.assign(m.fighters[0], { x: 8.4, y: 1, grounded: false }); play(m, 40); check("you grab the ledge", m.fighters[0].state === "ledge");
  play(m, 40, () => ({ up: true })); check("and climb back up", m.fighters[0].grounded && m.fighters[0].x < 7.9, m.fighters[0].x.toFixed(2));
  const back = kind => { let far = 0; for (let x = 8.5; x < 15; x += 0.25) { const m = fresh(kind, "sage"); Object.assign(m.fighters[0], { x, y: 1, grounded: false }); play(m, 200, (i, f) => ({ left: true, jump: f.vy < -3 || !f.airJump })); if (m.fighters[0].falls) break; far = x; } return far; };
  check("both kids can get back from off the edge", back("sage") > 10.5 && back("phoenix") > 10.5, back("sage") + " / " + back("phoenix"));
  const real = new Match(["sage", "phoenix"]); let wins = 0;
  play(real, 900, () => ({}), (i, f) => f.state === "gone" ? {} : { right: true }, m => { wins += m.events.filter(e => e.type === "win").length; });
  check("3 falls and the other kid wins, once", real.winner === 0 && wins === 1 && real.fighters[1].lives === 0, real.fighters[1].lives);
}
// ----- Stages and items -----
{
  const at = (stage, more) => new Match(["sage", "phoenix"], Object.assign({ endless: true, stage }, more));
  let m = at("bathroom"); const f = m.fighters[0], soap = m.platforms[0]; Object.assign(f, { x: soap.x, y: 2.5, grounded: true, platform: soap }); m.fighters[1].x = 7;
  let far = 0, off = 0; play(m, 400, undefined, undefined, () => { far = Math.max(far, Math.abs(soap.x + 4)); off = Math.max(off, Math.abs(f.x - soap.x)); if (f.platform !== soap) off = 99; });
  check("you ride along on a sliding soap", far > 1.4 && off < 0.01, far.toFixed(2) + ", slipped " + off.toFixed(3));
  m = at("sewer"); const g = m.fighters[0], pipe = m.platforms[1]; Object.assign(g, { x: pipe.x, y: pipe.y, grounded: true, platform: pipe });
  let gap = 0; play(m, 400, undefined, undefined, () => { gap = Math.max(gap, Math.abs(g.y - pipe.y)); }); check("and up and down on a pipe", gap === 0 && g.platform === pipe, gap);
  let falls = 0; for (let start = 0; start < 160; start += 8) { m = at("sewer"); m.time = start; m.fighters[1].x = 0; Object.assign(m.fighters[0], { x: 4.2, y: 6, grounded: false }); play(m, 60); if (m.fighters[0].platform !== m.platforms[1]) falls++; } check("nobody falls through a moving pipe", falls === 0, falls);
  let log = seen(); m = at("sewer"); m.fighters[0].x = -2.6; m.fighters[1].x = 5; play(m, 640, undefined, undefined, log);
  const bubbling = log.list.findIndex(e => e.type === "bubbling"), hit = log.list.findIndex(e => e.type === "hit"); check("slime bubbles first, then launches you once", bubbling >= 0 && hit > bubbling && m.fighters[0].percent === 8 && m.fighters[1].percent === 0, m.fighters[0].percent);
  m = at("sewer"); m.fighters[0].x = -2.6; m.fighters[1].x = 5; play(m, 640, () => ({ shield: m.time > 590 })); check("a shield blocks slime", m.fighters[0].percent === 0);
  for (const stage in STAGES) { m = at(stage); m.fighters[1].x = 0; Object.assign(m.fighters[0], { x: m.stage.half + 0.5, y: -0.4, vy: -1, grounded: false }); play(m, 60, i => ({ up: i > 20 })); check("you can grab the edge: " + m.stage.name, m.fighters[0].grounded && m.fighters[0].y === 0); }
  const give = (type, gap = 4) => { const m = at("coachwood"); m.fighters[0].x = 0; m.fighters[1].x = gap; m.addItem(type, 0, 0.4); play(m, 12); return m; };
  m = give("soap"); check("touching soap picks it up", m.fighters[0].item && m.fighters[0].item.type === "soap" && !m.items.length);
  play(m, 80, i => ({ attack: i === 0 })); check("attack throws it, once", m.fighters[1].percent === 13 && !m.fighters[0].item, m.fighters[1].percent);
  m = give("corn"); play(m, 200, i => ({ attack: i % 20 === 0 })); check("corn pops 6 times", !m.fighters[0].item && m.fighters[1].percent >= 9, m.fighters[1].percent);
  m = at("coachwood"); m.fighters[0].percent = 50; m.fighters[0].x = 0; m.addItem("burrito", 0, 0.4); play(m, 12); check("a burrito heals 15%", m.fighters[0].percent === 35 && !m.items.length, m.fighters[0].percent);
  m = give("soap", 1.1); m.fighters[0].percent = 120; play(m, 60, undefined, i => ({ left: i < 2, attack: i < 40 })); check("a big hit makes you drop it", !m.fighters[0].item && m.items.length === 1, m.items.length);
  let seed = 3; m = at("coachwood", { items: true, random: () => (seed = seed * 16807 % 2147483647) / 2147483647 }); let most = 0, kinds = {}; play(m, 20000, undefined, undefined, m => { most = Math.max(most, m.items.length); m.items.forEach(i => { kinds[i.type] = 1; }); }); check("items keep dropping, 2 at most", most === 2 && Object.keys(kinds).length === 4, most + ", " + Object.keys(kinds));
  m = at("coachwood"); play(m, 3000, undefined, undefined, m => { most = m.items.length; }); check("no items when they're off", most === 0);
}
// ----- The six new fighters -----
{
  const face = (kind, gap, more = {}) => { const m = new Match([kind, "sage"], Object.assign({ endless: true }, more)); m.fighters[0].x = 0; m.fighters[1].x = gap; return m; };
  const special = (kind, gap, dirs, more, foe) => { const log = seen(), m = face(kind, gap, more); play(m, 130, i => Object.assign({ special: i < 3 }, i < 3 ? dirs : {}), foe, log); m.log = log.list; return m; };
  for (const [name, gap, dirs] of [["faceHugger", 2, {}], ["scuttleSnatch", 3, { right: true }], ["whiskerLasso", 0.6, { up: true }], ["rugTrap", 0.6, { down: true }]]) {
    let m = special("beard", gap, dirs); check("My Beard latches on: " + name, m.log.some(e => e.type === "latch") && m.fighters[1].percent > 5, m.fighters[1].percent.toFixed(1) + "%");
    m = special("beard", gap, dirs, {}, () => ({ shield: true })); check("... even through a shield", m.log.some(e => e.type === "latch"));
  }
  const clung = percent => { let mash = 0; const m = face("beard", 2); m.fighters[1].percent = percent; play(m, 130, i => ({ special: i < 3 }), (i, f) => f.state === "clung" ? { left: i % 4 < 2, right: i % 4 > 1, attack: i % 4 === 1 } : {}, m => { if (m.fighters[1].state === "clung") mash++; }); return mash; };
  check("mashing shakes the beard off", clung(0) < 40 && clung(0) > 3, clung(0) + " frames");
  let m = face("bumblebee", 6); m.fighters[0].percent = 40; play(m, 200, i => ({ special: i % 70 < 3 })); check("Bumblebee eats flakes, then has to wait", m.fighters[0].percent === 35, m.fighters[0].percent);
  m = special("bumblebee", 1, { down: true }, { stage: "tank" }); check("the whirlpool works in his tank", m.fighters[1].percent === 13, m.fighters[1].percent);
  m = special("bumblebee", 5, { down: true }); check("and it's a bubble nest anywhere else", m.shots.length === 1 && m.shots[0].type === "bubbleNest");
  m = special("cleanQueen", 1.2, { down: true }); check("the wet floor makes you slip", m.log.some(e => e.type === "slip"));
  m = special("butt", 6, { up: true }); check("Fart Fart farts twice", m.log.filter(e => e.type === "again").length === 1);
  const top = kind => { let high = 0; play(face(kind, 6), 90, i => ({ up: i < 3, special: i < 3 }), undefined, m => { high = Math.max(high, m.fighters[0].y); }); return high; };
  for (const kind of ["beard", "bumblebee", "cleanQueen", "blocky", "gingy", "butt"]) check(kind + "'s up special climbs", top(kind) > 2.6 && top(kind) < 6, top(kind).toFixed(2));
}
// ----- Toilet paper -----
{
  const drop = (more = {}) => { const m = fresh(); m.fighters[0].x = 0; m.fighters[1].x = 6; m.addItem("toiletPaper", 1.5, 0.3); play(m, 10); return m; }, log = seen();
  let m = drop(); play(m, 60, i => ({ right: i < 20 }), undefined, log); check("stepping on toilet paper: slip!", log.list.some(e => e.type === "slip") && !m.items.length && m.fighters[0].state === "dizzy", m.fighters[0].state);
  let frames = 60; while (m.fighters[0].state !== "free" && frames < 400) { m.step([{}, {}]); frames++; } check("dizzy for a couple of seconds", frames > 130 && frames < 220, frames + " frames");
  m = drop(); play(m, 45, i => ({ right: true, jump: i > 2 && i < 14 })); check("jump over it and you're fine", m.items.length === 1 && m.fighters[0].x > 2, m.fighters[0].x.toFixed(1));
}
// ----- Final Smashes -----
{
  const ready = (kind, gap, foe) => { const m = new Match([kind, "phoenix"], { endless: true, smashes: true }), log = seen(); m.fighters[0].x = -2; m.fighters[1].x = -2 + gap; m.fighters[0].meter = METER_FULL; play(m, 420, i => ({ special: i > 2 && i < 6 }), foe, log); m.log = log.list; return m; };
  let m = new Match(["sage", "phoenix"], { endless: true, smashes: true }); m.fighters[0].x = 0; m.fighters[1].x = 1.1; play(m, 40, i => ({ attack: i % 10 === 0 })); check("hitting and getting hit fill the meter", m.fighters[0].meter > 0 && m.fighters[1].meter > 0, m.fighters[0].meter.toFixed(1) + ", " + m.fighters[1].meter.toFixed(1));
  m = fresh(); m.fighters[0].x = 0; m.fighters[1].x = 1.1; play(m, 40, i => ({ attack: i % 10 === 0 })); check("no meter when they're off", m.fighters[0].meter === 0);
  check("everyone has one", Object.keys(KINDS).every(kind => SMASHES[kind]));
  for (const kind in SMASHES) {
    m = ready(kind, 2.6); const foe = m.fighters[1], hit = m.log.filter(e => e.type === "smashCaught").length;
    check(SMASHES[kind].name + " hits once, then everyone's free", hit === 1 && foe.percent > 20 && foe.percent < 50 && !m.smash && m.fighters.every(f => !f.state.startsWith("smash")) && m.fighters[0].meter < 5, foe.percent + "%");
  }
  m = new Match(["sage", "phoenix"], { endless: true, smashes: true }); m.fighters[0].x = 0; m.fighters[1].x = 2; m.fighters[0].meter = METER_FULL; const story = []; play(m, 480, i => ({ special: i > 2 && i < 6 }), undefined, m => { const s = m.fighters[1].state; if (story[story.length - 1] !== s) story.push(s); });
  check("Sage's puppy eyes: give up, faint, get up again", story.join(" ") === "free smashed faint land free", story.join(" "));
  m = new Match(["sage", "phoenix"], { endless: true, smashes: true }); Object.assign(m.fighters[0], { x: 0, meter: METER_FULL }); m.fighters[1].x = 2; play(m, 390, i => ({ special: i > 2 && i < 6, right: i > 352, attack: i > 352 && i < 356 })); check("and you can hit them while they're out", m.fighters[1].percent > 34, m.fighters[1].percent);
  m = ready("phoenix", 2.6, () => ({ shield: true })); check("a shield can take a little of one", !m.log.some(e => e.type === "smashCaught") || m.fighters[1].shield < 60, m.fighters[1].shield.toFixed(0));
}
// ----- The World -----
{
  const { World, WORLD_LEVELS } = require("../world.js");
  // Puts you in front of one attack and says how much it hurt
  const face = (attack, plan, percent = 0, frames = 260) => { const m = new Match(["sage", "theWorld"], { stage: "moon", smashes: true }), [hero, boss] = m.fighters; hero.x = -2; boss.x = 2.5; boss.percent = percent; boss.resting = 9999; boss.side = 1; boss.go(attack); boss.struck = false;
    for (let i = 0; i < frames; i++) { m.step([plan(i, hero, boss, m), {}]); boss.resting = 9999; } return hero.percent; };
  const stand = () => ({}), angry = WORLD_LEVELS.Medium.health * 0.6;
  for (const attack of ["roll", "slam", "satellite", "meteors"]) check("The World's " + attack + " gets you if you just stand there", face(attack, stand) > 3);
  check("shield his roll", face("roll", (i, h, b) => ({ shield: b.spin && Math.abs(b.x - h.x) < 4.5 })) === 0);
  check("jump over his roll", face("roll", (i, h, b) => ({ jump: b.rolling && b.x - h.x < 5.5 && b.x > h.x - 1 && (h.vy > 0.5 || h.grounded || h.airJump) && i % 14 < 12 })) === 0, "");
  check("run from his slam, then jump the wave", face("slam", (i, h, b, m) => { const wave = m.shots.find(s => s.type === "worldWave" && Math.abs(s.x - h.x) < 2.4); return { left: b.state === "slam" && b.time > 68, jump: !!wave }; }) === 0);
  check("shield his satellite, both ways", face("satellite", (i, h, b) => ({ shield: b.satellite && Math.abs(b.satellite.x - h.x) < 2.5 })) === 0);
  check("shield his sneeze", face("sneeze", (i, h) => ({ shield: i > 68 && i < 125 }), angry) === 0);
  check("a sneeze never blows you off the edge if you're standing", face("sneeze", stand, angry, 60) === 0);
  let m = new Match(["sage", "theWorld"], { stage: "moon" }), [hero, boss] = m.fighters; hero.x = 0; boss.x = 1.6; hero.facing = 1; play(m, 20, i => ({ attack: i < 3 })); check("you can hit him, and he stays put", boss.percent > 0 && Math.abs(boss.x - 1.6) < 1.5 && boss.state === "free", boss.percent);
  m = new Match(["sage", "theWorld"], { stage: "moon" }); [hero, boss] = m.fighters; hero.x = 0; boss.x = 1.4; play(m, 60, i => ({ shield: i < 12, attack: i > 3 && i < 8 })); check("you can't pick up a planet", !["held", "holding"].includes(hero.state) && boss.state !== "held");
  m = new Match(["sage", "theWorld"], { stage: "moon" }); [hero, boss] = m.fighters; boss.percent = boss.health; m.step([{}, {}]); check("no grumpiness left: you win!", m.winner === 0 && boss.state === "beaten");
  for (const kind in KINDS) {                          // everybody's four specials and Final Smash, right in his face
    m = new Match([kind, "theWorld"], { stage: "moon", smashes: true }); [hero, boss] = m.fighters; let odd = 0;
    for (let i = 0; i < 1500; i++) { boss.percent = Math.min(boss.percent, 100); boss.resting = 999; if (hero.state === "free" && !m.smash && hero.grounded) { hero.x = 0; boss.x = 2.6; hero.facing = 1; if (i > 1000) hero.meter = METER_FULL; } const way = ["up", "down", "right", "none"][Math.floor(i / 60) % 4]; m.step([{ special: i % 20 < 3, [i > 1000 ? "none" : way]: true }, {}]); if (![hero.x, hero.y, boss.x, boss.y, boss.percent].every(Number.isFinite) || Math.abs(boss.x) > 14 || boss.y > 12 || boss.y < -1) odd++; }
    check(KINDS[kind].name + "'s specials work on a planet", odd === 0 && boss.percent > 25, odd + ", " + Math.round(boss.percent));
  }
}
// ----- Chaos: thousands of random button mashes -----
{
  let seed = 7; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const states = {}, stuck = []; let bad = 0, finished = 0, frames = 0, wins = [0, 0]; const used = {};
  // A robot that hunts the other kid, mashes when close, and heads home when it's off the island
  const robot = () => { let held = {}, until = 0; return (i, f) => {
    const home = goHome(i, f); if (home) return home;
    if (i < until) return held;
    held = {}; until = i + 2 + Math.floor(random() * 14);
    const foe = f.match.fighters[1 - f.index], dx = foe.x - f.x, dy = foe.y - f.y;
    if (random() < 0.25) for (const b of INPUTS) held[b] = random() < 0.3;
    else if (Math.abs(dx) > 1.6) { held[dx > 0 ? "right" : "left"] = true; held.jump = dy > 1 && random() < 0.6; held.special = random() < 0.12; held.up = held.special && random() < 0.2; held.down = held.special && random() < 0.2; }
    else { held.attack = random() < 0.6; held.shield = random() < 0.18; held.special = !held.attack && random() < 0.3; held[["up", "down", dx > 0 ? "right" : "left", "none"][Math.floor(random() * 4)]] = true; }
    return held;
  }; };
  for (let game = 0; game < 200; game++) {
    const poop = game > 145 ? Object.keys(KINDS).slice(2)[game % 14] : "phoenix", m = new Match(game % 2 ? ["sage", poop] : [poop, "sage"], { stage: poop === "bumblebee" && game > 170 ? "tank" : Object.keys(STAGES)[game % 17], items: game % 3 > 0, smashes: game % 2 > 0, random }), a = robot(), b = robot(), same = [0, 0];
    for (let i = 0; i < 60 * 240 && m.winner === null; i++) {
      m.step([a(i, m.fighters[0]), b(i, m.fighters[1])]); frames++;
      m.fighters.forEach((f, k) => {
        states[f.state] = 1; if (f.move) used[f.move] = 1;
        if (![f.x, f.y, f.vx, f.vy, f.kx, f.ky, f.percent, f.shield].every(Number.isFinite)) bad++;
        if (f.grounded && f.y !== 0 && !(f.platform && f.platform.y === f.y)) bad++;
        if (f.y < -0.1 && f.y > -1 && Math.abs(f.x) < 7.2 && !["gone", "climb", "ledge", "cling"].includes(f.state)) bad++;
        same[k] = f.state === "free" || f.state === "gone" ? 0 : f.time > 400 ? same[k] + 1 : 0; if (same[k] === 1) stuck.push(f.state);
      });
    }
    if (m.winner !== null) { finished++; if (m.winner >= 0 && game <= 145) wins[m.fighters[m.winner].kind === "sage" ? 0 : 1]++; }
  }
  check("no broken numbers or kids inside the ground", bad === 0, bad);
  check("nobody gets stuck", stuck.length === 0, stuck.join());
  check("every state and move was tried", Object.keys(states).length >= 27 && Object.keys(used).length === Object.keys(MOVES).length, Object.keys(states).length + " states, " + Object.keys(used).length + " moves, missing: " + Object.keys(MOVES).filter(m => !used[m]));
  check("robot matches end", finished > 150, finished + " of 200, average " + Math.round(frames / 200 / 60) + " s");
  const share = wins[0] / (wins[0] + wins[1]);
  check("Sage and Phoenix are a fair match", share > 0.35 && share < 0.65, "Sage won " + wins[0] + ", Phoenix " + wins[1]);
}

// ----- Melee: three fighters -----
{
  const three = (...x) => { const m = new Match(["sage", "phoenix", "gingy"], {}); m.fighters.forEach((f, i) => { f.x = x[i]; }); return m; };
  const steps = (m, n, ...b) => { const list = []; for (let i = 0; i < n; i++) { m.step(m.fighters.map((f, k) => b[k] ? b[k](i, f) : {})); list.push(...m.events.map(e => ({ ...e }))); } return list; };
  let m = three(0, 1, -5); m.fighters[0].facing = 1; let list = steps(m, 40, i => ({ attack: i === 1 })); check("three: you hit whoever is in front of you", m.fighters[1].percent > 0 && !m.fighters[2].percent); check("three: a hit says who did it", list.some(e => e.type === "hit" && e.who === 1 && e.by === 0));
  m = three(0, 0.9, -3); m.fighters[0].facing = 1; steps(m, 60, i => ({ shield: i > 0 && i < 30, attack: i === 3 })); const [a, b, c] = m.fighters; check("three: a grab holds one of them", a.state === "holding" && b.state === "held" && c.state === "free", [a.state, b.state, c.state].join()); c.x = a.x - 0.5; steps(m, 5); check("three: and keeps hold when the other one comes closer", a.state === "holding" && a.mate() === b);
  const out = (m, i) => { m.fighters[i].x = 40; steps(m, 1); };
  m = three(-3, 0, 3); m.fighters[1].lives = 1; m.fighters[1].blame = [2, m.time]; out(m, 1); check("three: the last one who hit you gets the point", m.fighters[2].kos === 1 && m.fighters[0].kos === 0); check("three: the other two fight on", m.winner === null); steps(m, 200); check("three: whoever is out stays out", m.fighters[1].state === "gone" && m.rivals(m.fighters[0]).length === 1 && m.nearest(m.fighters[0]) === m.fighters[2]);
  m.fighters[0].lives = 1; out(m, 0); check("three: the last one standing wins", m.winner === 2 && m.fighters[2].cheering);
  m = three(-3, 0, 3); for (const f of m.fighters) { f.lives = 1; f.x = 40; } steps(m, 1); check("three: everybody out at once is a tie", m.winner === -1, m.winner);
  m = three(0, -5, 1.2); m.fighters[0].facing = 1; m.fighters[0].meter = METER_FULL; steps(m, 200, i => ({ special: i === 2 })); check("three: a smash catches whoever is in the way", m.fighters[2].percent > 0 && !m.fighters[1].percent, m.fighters.map(f => f.percent).join());
  m = three(-3, 0, 3); m.step([{}, { quit: true }, {}]); check("three: leaving means you're out", m.fighters[1].lives === 0 && m.winner === null); m.step([{ quit: true }, {}, {}]); check("three: and the last one left wins", m.winner === 2);
}

console.log(failed ? failed + " FAILED" : "All good!");
process.exit(failed ? 1 : 0);
