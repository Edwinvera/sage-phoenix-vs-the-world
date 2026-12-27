// =====================================================================
// world.js: THE WORLD, THE FINAL BOSS (rules only: how he looks is in globe.js)
// He's a Fighter like everyone else, with three big differences:
//   1. You can't launch him. He has a health bar: get it to zero.
//   2. Nobody presses buttons for him. He picks an attack, WARNS you, does it,
//      and gets tired. Tired is your chance: hits count for more!
//   3. Halfway down he gets ANGRY: everything is faster, and he adds an attack.
//   Part 1. Numbers to play with   Part 2. The boss   Part 3. His attacks
// =====================================================================
if (typeof module !== "undefined") Object.assign(globalThis, require("./fight.js"));     // only for the tests

// ----- Part 1. Numbers to play with -----
// health = damage it takes to cheer him up.  rest = frames between attacks.  tired = frames he's dizzy.  power = damage he does.  launch = how far you fly.  tempo = speed
const WORLD_LEVELS = {
  Easy:   { health: 240, rest: 100, tired: 170, power: 0.9, launch: 1.15, tempo: 0.9 },
  Medium: { health: 380, rest: 60,  tired: 130, power: 1.15, launch: 1.4, tempo: 1.05 },
  Hard:   { health: 520, rest: 32,  tired: 100, power: 1.3, launch: 1.45, tempo: 1.2 }
};
const WORLD_HITS = {
  roll:      { damage: 13, base: 12, grow: 10, angle: 55 },
  slam:      { damage: 14, base: 12, grow: 11, angle: 68 },
  satellite: { damage: 9,  base: 8,  grow: 8,  angle: 45 }
};
Object.assign(SHOTS, {
  meteor:     { vx: 0, vy: 0, fall: 0, r: 0.42, life: 240, damage: 8, base: 8, grow: 7, angle: 62 },
  worldWave:  { vx: 7.5, vy: 0, fall: 0, r: 0.34, life: 62, damage: 6, base: 9, grow: 6, angle: 76, wave: true },      // jump it!
  worldAchoo: { vx: 0, vy: 0, fall: 0, r: 0.4, life: 75, damage: 5, base: 7, grow: 6, angle: 35 }
});
const TIRED_BONUS = 1.5, HOVER = 0.7;                    // he floats this high, so you can always reach him

// ----- Part 2. The boss -----
class World extends Fighter {
  constructor(...all) { super(...all); this.boss = true; this.y = HOVER; this.setLevel("Medium"); }
  setLevel(name) { this.level = WORLD_LEVELS[name]; this.health = this.level.health; }
  reset() { super.reset(); Object.assign(this, { grounded: false, resting: 120, bag: [], spin: 0, satellite: null, struck: false }); }
  get angry() { return this.percent >= this.health / 2; }
  get tempo() { return this.level.tempo * (this.angry ? 1.22 : 1); }
  get left() { return Math.max(0, 1 - this.percent / this.health); }      // 1 = full of grumpiness, 0 = cheered up
  smashReady() { return false; }

  step() {
    this.grounded = false; this.platform = null; this.meter = 0; this.glueSafe = this.wrapSafe = this.dazeSafe = this.grabSafe = 9;     // too big to grab, wrap or glue
    if (this.freeze > 0) { this.freeze--; return; }
    this.time++;
    if (this.percent >= this.health && !["beaten", "smashed"].includes(this.state)) return this.giveUp();
    if (this.angry && !this.wasAngry) { this.wasAngry = true; this.tell("worldAngry"); }
    this["do_" + this.state]();
    if (["free", "dizzy", "sneeze"].includes(this.state) && !this.match.idle) this.makeRoom();
  }
  makeRoom() {                                           // nobody should have to stand inside a planet
    const hero = this.other(), side = -this.sideOfHero(); if (hero.grounded && touches(this.x, this.y + this.stats.wide, this.stats.wide * 0.55, hero)) pullIn(hero, hero.x + side * 9, hero.y, 99, 5);
  }
  // Every hit lands here instead of launching him
  ouch(match, attacker, hit, way, spot) {
    if (this.state === "beaten" || match.winner !== null) return false;
    const damage = hit.damage * (["dizzy", "faint"].includes(this.state) ? TIRED_BONUS : 1);
    this.percent += damage;
    if (match.wantSmashes && !hit.smash && attacker && attacker !== this) { const before = attacker.smashReady(); attacker.meter = Math.min(METER_FULL, attacker.meter + damage * 0.42); if (!before && attacker.smashReady()) attacker.tell("ready"); }
    if (["free", "dizzy", "faint"].includes(this.state)) this.freeze = 3;
    this.tell("hit", { x: spot.x, y: spot.y, damage, speed: 6 + damage, way });
    return Math.round(4 + hit.damage * 0.45);
  }
  giveUp() {                                             // he's not hurt. He's... happy?
    this.satellite = null; this.go("beaten"); this.match.shots = []; this.tell("worldBeaten");
    if (this.match.winner !== null) return;
    const hero = this.other(); this.match.winner = hero.index; hero.cheering = true; hero.kos++;
    this.match.events.push({ type: "win", who: hero.index });
  }
  floatTo(x, y, ease) { const edge = this.place.half + 3; this.x += (limit(x, -edge, edge) - this.x) * ease; this.y += (y - this.y) * ease; }
  sideOfHero() { return Math.sign(this.x - this.other().x) || 1; }

  do_free() {
    if (this.match.idle) { this.y = 0; return; }          // just posing for the menu
    const hero = this.other(), side = this.sideOfHero(); this.facing = -side; this.spin *= 0.85;
    this.floatTo(limit(hero.x + side * 3.3, 2 - this.place.half, this.place.half - 2), HOVER + Math.sin(this.time * 0.05) * 0.12, 0.022);
    if (this.match.winner !== null || hero.state === "gone" || hero.state === "entry") return;
    if (--this.resting > 0) return;
    if (!this.bag.length) {                              // like drawing cards: you see each attack once before any comes back
      this.bag = ["roll", "slam", "meteors", "satellite"]; if (this.angry) this.bag.push("sneeze");
      for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(this.match.random() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; }
    }
    this.go(this.bag.pop()); this.struck = false; this.side = side; this.tell("worldWarn", { attack: this.state });
  }
  rest(tired) { this.resting = Math.round(this.level.rest / (this.angry ? 1.3 : 1)); this.go(tired ? "dizzy" : "free"); if (tired) this.tell("dazed"); }
  do_dizzy() { this.floatTo(this.x, 0, 0.15); this.spin *= 0.9; if (this.time > this.level.tired) this.go("free"); }
  do_faint() { this.floatTo(this.x, 0, 0.15); if (this.time > this.faintFor + 60) this.go("free"); }         // Sage's puppy eyes work on planets too
  do_smashed() { this.satellite = null; if (!this.match.smash) this.go("free"); }
  do_beaten() { this.spin *= 0.9; this.floatTo(this.x * 0.99, 0.5 + Math.abs(Math.sin(this.time * 0.09)) * 0.5, 0.12); }

  // ----- Part 3. His attacks -----
  // Each one counts frames with t. tempo makes time go faster for him when he's angry
  beat() { return Math.floor(this.time * this.tempo); }
  touch(name, x = this.x, y = this.y + this.stats.wide, r = this.stats.wide * 0.86, way = Math.sign(this.other().x - x) || this.facing) {
    const hero = this.other(), hit = WORLD_HITS[name]; if (this.struck || hero.vanished || !touches(x, y, r, hero)) return;
    if (hero.safe || hero.state === "gone") return;      // dodged it! He might still get you a moment later
    this.struck = true; takeHit(this.match, this, hero, Object.assign({}, hit, { damage: hit.damage * this.level.power, base: hit.base * this.level.launch, grow: hit.grow * this.level.launch }), way, { x: hero.x, y: hero.y + 1 });
  }
  send(type, x, y, vx, vy) { const shot = { type, owner: this.index, x, y, vx, vy, age: 0, done: null, floor: null }; this.match.shots.push(shot); this.tell("shoot", { shot, move: type, quiet: true }); }

  // Backs up to the edge, spins on the spot, then rolls all the way across. Jump over him or shield!
  do_roll() {
    const t = this.beat(), edge = this.place.half - this.stats.wide; this.facing = -this.side;
    if (t < 50) return this.floatTo(this.side * edge, 0, 0.12);
    if (t < 90) { this.x = this.side * edge; this.y = 0; this.spin = -this.facing * (t - 50) / 40 * 14; return; }
    if (!this.rolling) { this.rolling = true; this.tell("worldRoll"); }
    this.x += this.facing * 11.5 * this.tempo * FRAME; this.spin = -this.facing * 11.5 * this.tempo / this.stats.wide; this.touch("roll", undefined, undefined, undefined, this.facing);
    if (this.x * this.facing >= edge) { this.rolling = false; this.x = this.facing * edge; this.rest(true); }
  }
  // Floats up over your head, stops, and drops. Get out from under him, then jump the waves
  do_slam() {
    const t = this.beat(), hero = this.other(), edge = this.place.half - 0.6;
    if (t < 70) { this.landed = false; return this.floatTo(limit(hero.x, -edge, edge), 6.6, 0.075); }
    if (t < 92) return;                                  // hanging there... this is when you run
    this.y -= 27 * FRAME * this.tempo; this.touch("slam");
    if (this.y > 0) return;
    this.y = 0; this.tell("worldSlam"); for (const way of [-1, 1]) this.send("worldWave", this.x + way * 1.2, 0, way * SHOTS.worldWave.vx, 0);
    this.rest(true);
  }
  // Calls down space rocks. A ring on the floor shows where each one lands
  do_meteors() {
    const t = this.beat(), hero = this.other(), count = this.angry ? 8 : 6, gap = 24; this.floatTo(this.side * (this.place.half - 2.4), 1.6, 0.06); this.facing = -this.side;
    if (t >= 40 && this.fallen < count && t >= 40 + this.fallen * gap) {
      const aim = this.fallen % 2 ? hero.x + hero.vx * 0.4 : (this.match.random() * 2 - 1) * (this.place.half - 1), x = limit(aim, 0.6 - this.place.half, this.place.half - 0.6), lean = this.match.random() < 0.5 ? 1 : -1;
      this.send("meteor", x - lean * 1.6, 10.5, lean * 1.6 / 10.5 * 9 * this.tempo, -9 * this.tempo); this.fallen++;
    }
    if (t > 40 + count * gap + 30) this.rest(false);
  }
  // Throws his satellite. It comes back, so watch out twice
  do_satellite() {
    const t = this.beat() - 42; this.floatTo(this.x, HOVER, 0.08); this.facing = -this.side;
    if (t < 0) { this.aimY = limit(this.other().y + 0.9, 0.8, 4.2); return; }
    if (!this.satellite) this.tell("worldThrow");
    const out = Math.sin(Math.min(1, t / 96) * Math.PI); this.satellite = { x: this.x + this.facing * (1.6 + out * 9.5), y: HOVER + this.stats.wide + (this.aimY - HOVER - this.stats.wide) * Math.min(1, out * 2.4) };
    if (t === 48) this.struck = false;
    this.touch("satellite", this.satellite.x, this.satellite.y, 0.55, t < 48 ? this.facing : -this.facing);
    if (t >= 96) { this.satellite = null; this.rest(this.angry); }
  }
  // Only when he's angry. Ah... ah... ACHOO! First he breathes in, then you'd better hold on
  do_sneeze() {
    const t = this.beat(), hero = this.other(); this.floatTo(this.side * (this.place.half - 1.8), 0.2, 0.08); this.facing = -this.side;
    if (t < 70) return pullIn(hero, this.x, this.y, 20, 2.2);
    if (this.puffs < 3 && t >= 72 + this.puffs * 9) { if (!this.puffs) this.tell("worldAchoo"); this.send("worldAchoo", this.x + this.facing * 1.6, 0.75 + this.puffs * 1.15, this.facing * 10, 0); this.puffs++; }
    if (t < 125) pullIn(hero, this.x + this.facing * 40, this.y, 99, 6.5); else this.rest(true);
  }
  go(state) { super.go(state); this.fallen = this.puffs = 0; this.rolling = false; if (state !== "satellite") this.satellite = null; }
}
BOSSES.theWorld = { stats: { name: "The World", run: 0, air: 0, weight: 9, power: 1, hover: 0, wide: 1.8, tall: 3.6, specials: {}, ai: {} }, make: (...all) => new World(...all) };

if (typeof module !== "undefined") module.exports = { World, WORLD_LEVELS };
