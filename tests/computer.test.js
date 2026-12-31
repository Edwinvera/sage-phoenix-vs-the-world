// Checks the computer opponent, and that every pair of fighters is a fair match.
// Run it with:  node tests/computer.test.js
// In a hurry? Run parts at the same time:  node tests/computer.test.js 1 4   (that's part 1 of 4)
const { Match, KINDS, STAGES } = require("../fight.js");
const { Brain } = require("../brain.js");
const [part, parts] = process.argv[2] ? [+process.argv[2] - 1, +process.argv[3]] : [0, 1];
let failed = 0, turn = 0;
const mine = () => turn++ % parts === part;
function check(name, ok, detail = "") { if (!ok) failed++; console.log((ok ? "ok    " : "FAIL  ") + name + (detail !== "" ? "  (" + detail + ")" : "")); }
const fresh = (a, b) => new Match([a, b], { endless: true });
function play(match, frames, a) { for (let i = 0; i < frames; i++) match.step([a(i, match.fighters[0]), {}]); return match; }

{
  let seed = 11 + part; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const duel = (kindA, a, kindB, b, games, place = {}) => { const wins = [0, 0, 0]; let frames = 0;
    for (let g = 0; g < games; g++) { const m = new Match([kindA, kindB], Object.assign({ random, smashes: true }, place)), brains = [new Brain(a, random), new Brain(b, random)];
      for (let i = 0; i < 60 * 300 && m.winner === null; i++) { m.step(m.fighters.map((f, k) => brains[k].think(m, f))); frames++; }
      wins[m.winner === null || m.winner < 0 ? 2 : m.winner]++; }
    wins.time = Math.round(frames / games / 60); return wins; };
  for (const kind of Object.keys(KINDS)) {
    if (!mine()) continue;
    let w = duel(kind, "Medium", kind, "Easy", 10); check(kind + ": Medium beats Easy", w[0] >= 8, w + ", " + w.time + " s");
    w = duel(kind, "Hard", kind, "Medium", 10); check(kind + ": Hard beats Medium", w[0] >= 7, w + ", " + w.time + " s");
  }
  const kinds = Object.keys(KINDS);
  for (let a = 0; a < kinds.length; a++) for (let b = a + 1; b < kinds.length; b++) {
    if (!mine()) continue;
    let w = duel(kinds[a], "Medium", kinds[b], "Medium", 60), share = w[0] / (w[0] + w[1]);
    // 60 games can be lopsided by luck. If they look it, play 120 more and judge all 180
    if (share < 0.35 || share > 0.65) { const more = duel(kinds[a], "Medium", kinds[b], "Medium", 120); more.forEach((n, i) => { w[i] += n; }); share = w[0] / (w[0] + w[1]); }
    if (share < 0.3 || share > 0.7) { const more = duel(kinds[a], "Medium", kinds[b], "Medium", 300); more.forEach((n, i) => { w[i] += n; }); share = w[0] / (w[0] + w[1]); }      // still lopsided? 300 more, and judge them all
    check("fair match: " + KINDS[kinds[a]].name + " and " + KINDS[kinds[b]].name, share > 0.3 && share < 0.7, w + ", " + w.time + " s");
  }
  // The other stages, with items on: nobody should get a big home advantage
  for (const [s, stage] of Object.keys(STAGES).entries()) for (let i = 0; i < 2; i++) {
    if (!mine()) continue;
    const a = STAGES[stage].home || kinds[0], b = kinds.filter(k => k !== a)[(s * 3 + i * 7) % 15], place = { stage, items: true };
    let w = duel(a, "Medium", b, "Medium", 60, place), share = w[0] / (w[0] + w[1]);
    if (share < 0.35 || share > 0.65) { const more = duel(a, "Medium", b, "Medium", 120, place); more.forEach((n, i) => { w[i] += n; }); share = w[0] / (w[0] + w[1]); }
    // Some of these run out of time a lot, so luck can last. Still lopsided? 300 more, and judge them all
    if (share < 0.27 || share > 0.73) { const more = duel(a, "Medium", b, "Medium", 300, place); more.forEach((n, i) => { w[i] += n; }); share = w[0] / (w[0] + w[1]); }
    check(STAGES[stage].name + ": " + KINDS[a].name + " and " + KINDS[b].name, share > 0.27 && share < 0.73, w + ", " + w.time + " s");
  }
  // The final boss: a robot that doesn't know his tricks should win on Easy, and sweat on Hard
  if (mine()) { require("../world.js"); const beat = level => { let won = 0, falls = 0; for (let g = 0; g < 48; g++) { const m = new Match([kinds[g % 16], "theWorld"], { stage: "moon", smashes: true, random }), robot = new Brain(level, random); m.fighters[1].setLevel(level); for (let i = 0; i < 60 * 300 && m.winner === null; i++) m.step([robot.think(m, m.fighters[0]), {}]); if (m.winner === 0) won++; falls += m.fighters[0].falls; } return [won, (falls / 48).toFixed(1)]; };
    const easy = beat("Easy"), medium = beat("Medium"), hard = beat("Hard"); check("The World: beatable on Easy, tough on Hard", easy[0] >= 44 && hard[0] >= 14 && hard[0] <= 40, "wins of 48, and falls: Easy " + easy + ", Medium " + medium + ", Hard " + hard); }
  const saved = level => { let back = 0; for (let i = 0; i < 68; i++) { const m = new Match([kinds[(i * 5) % 16], "sage"], { endless: true, stage: Object.keys(STAGES)[i % 17] }), side = i % 4 < 2 ? 1 : -1; Object.assign(m.fighters[0], { x: side * (9 + i % 5), y: 2, grounded: false }); m.fighters[1].x = 0; const b = new Brain(level, random); play(m, 300, (i, f) => b.think(m, f)); if (!m.fighters[0].falls) back++; } return back; };
  check("the computer can get home", saved("Hard") >= 58 && saved("Easy") >= 28, "Easy " + saved("Easy") + ", Medium " + saved("Medium") + ", Hard " + saved("Hard") + " of 68");
}
console.log(failed ? failed + " FAILED" : "All good!");
process.exit(failed ? 1 : 0);
