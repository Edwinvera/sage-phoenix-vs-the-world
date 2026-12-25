// Checks the rules with no screen. Run it with:  node world/tests/fight.test.js
const { Match, STAGE, INPUTS, MOVES } = require("../fight.js");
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
  if (Math.abs(f.x) < STAGE.half - 0.3 || f.grounded) return null;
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
    else if (Math.abs(dx) > 1.6) { held[dx > 0 ? "right" : "left"] = true; held.jump = dy > 1 && random() < 0.6; held.special = random() < 0.12; }
    else { held.attack = random() < 0.6; held.shield = random() < 0.12; held[["up", "down", dx > 0 ? "right" : "left", "none"][Math.floor(random() * 4)]] = true; }
    return held;
  }; };
  for (let game = 0; game < 200; game++) {
    const m = new Match(game % 2 ? ["sage", "phoenix"] : ["phoenix", "sage"]), a = robot(), b = robot(), same = [0, 0];
    for (let i = 0; i < 60 * 240 && m.winner === null; i++) {
      m.step([a(i, m.fighters[0]), b(i, m.fighters[1])]); frames++;
      m.fighters.forEach((f, k) => {
        states[f.state] = 1; if (f.move) used[f.move] = 1;
        if (![f.x, f.y, f.vx, f.vy, f.kx, f.ky, f.percent, f.shield].every(Number.isFinite)) bad++;
        if (f.grounded && f.y !== 0 && !(f.platform && f.platform.y === f.y)) bad++;
        if (f.y < -0.1 && f.y > -1 && Math.abs(f.x) < 7.5 && !["gone", "climb"].includes(f.state)) bad++;
        same[k] = f.state === "free" || f.state === "gone" ? 0 : f.time > 400 ? same[k] + 1 : 0; if (same[k] === 1) stuck.push(f.state);
      });
    }
    if (m.winner !== null) { finished++; if (m.winner >= 0) wins[m.fighters[m.winner].kind === "sage" ? 0 : 1]++; }
  }
  check("no broken numbers or kids inside the ground", bad === 0, bad);
  check("nobody gets stuck", stuck.length === 0, stuck.join());
  check("every state and move was tried", Object.keys(states).length >= 14 && Object.keys(used).length === Object.keys(MOVES).length, Object.keys(states).length + " states, " + Object.keys(used).length + " moves");
  check("robot matches end", finished > 150, finished + " of 200, average " + Math.round(frames / 200 / 60) + " s");
  const share = wins[0] / (wins[0] + wins[1]);
  check("Sage and Phoenix are a fair match", share > 0.35 && share < 0.65, "Sage won " + wins[0] + ", Phoenix " + wins[1]);
}
console.log(failed ? failed + " FAILED" : "All good!");
process.exit(failed ? 1 : 0);
