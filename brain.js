// =====================================================================
// brain.js: THE COMPUTER OPPONENT
// It plays by the same rules as you: it only gets to press buttons.
// It also sees the fight a little late, just like people do. Easy sees it
// half a second late. Hard sees it almost right away.
// =====================================================================

const LEVELS_OF_BRAIN = {
  //        late = frames behind.  every = frames between ideas.  rest = chance to stand around.
  //        block, grab, chase, smart = chance to do those things when they'd help
  Easy:   { late: 26, every: 34, rest: 0.45, block: 0.08, grab: 0.10, chase: 0.05, smart: 0.15 },
  Medium: { late: 15, every: 16, rest: 0.16, block: 0.35, grab: 0.35, chase: 0.35, smart: 0.55 },
  Hard:   { late: 7,  every: 7,  rest: 0.03, block: 0.65, grab: 0.65, chase: 0.75, smart: 0.92 }
};

class Brain {
  constructor(level = "Medium", random = Math.random) {
    this.level = LEVELS_OF_BRAIN[level]; this.random = random;
    this.memory = []; this.plan = []; this.wait = 0; this.home = null;
  }
  chance(c) { return this.random() < c; }
  // A plan is a list of [how many frames, which buttons]
  do(...steps) { this.plan = steps.map(([frames, buttons]) => ({ frames, buttons })); }

  think(match, me) {
    const foe = this.pickRival(match, me);
    this.memory.push({ x: foe.x, y: foe.y, vx: foe.vx, state: foe.state, move: foe.move, moveTime: foe.moveTime, facing: foe.facing,
      grounded: foe.grounded, percent: foe.percent, safe: foe.safe, wide: foe.stats.wide, brief: foe.dizzyFor < 100 });
    if (this.memory.length > this.level.late) this.memory.shift();
    const seen = this.memory[0];

    // Some things can't wait for a plan
    if (me.state !== this.lastState) { this.lastState = me.state; this.wait = Math.min(this.wait, 4); if (!["free", "attack", "squat", "land", "shield"].includes(me.state)) this.plan = []; }
    switch (me.state) {
      case "gone": case "entry": this.plan = []; return me.state === "entry" && me.time > 60 ? { down: true } : {};
      case "held": case "stuck": case "wrapped": case "clung": return this.mash();
      case "smash": case "smashed": case "cling": case "slip": this.plan = []; return {};
      case "hurt": return me.x > 0 ? { left: true } : { right: true };
      case "down": return this.getUp(me);
      case "ledge": return this.offTheLedge(me);
      case "holding": return this.pickThrow(me, me.mate());
    }
    if (this.inTrouble(me)) { this.plan = []; return this.comeHome(me); }
    this.home = null;
    if (match.smash && match.smash.who !== me.index) { const run = this.dodgeSmash(match, me); if (run) return run; }

    if (this.plan.length) {
      const step = this.plan[0];
      if (--step.frames <= 0) this.plan.shift();
      return step.buttons;
    }
    if (me.state === "shield") return this.behindShield(me, seen);
    if (this.wait-- > 0) return this.lastWalk || {};
    this.wait = Math.round(this.level.every * (0.6 + this.random() * 0.8));
    this.lastWalk = null;
    if (me.state !== "free") return {};
    if (this.chance(this.level.rest)) return {};
    this.decide(match, me, seen);
    return this.plan.length ? this.plan[0].buttons : this.lastWalk || {};
  }
  // With three fighters: who to go after? Stick with someone for a while, or the robot can't make up its mind
  pickRival(match, me) {
    if (!match.crowd) return match.fighters[1 - me.index];
    const rivals = match.rivals(me); if (!rivals.length) return me.other();
    this.bored = (this.bored || 0) - 1; let foe = rivals.find(f => f.index === this.rival);
    if (!foe || this.bored <= 0 || foe.state === "gone") {
      foe = this.chance(0.35) ? rivals[Math.floor(this.random() * rivals.length)] : me.other(); this.bored = 150 + this.random() * 200;
      if (foe.index !== this.rival) { this.rival = foe.index; this.memory = []; }
    }
    return foe;
  }
  mash() {                       // slower brains mash slower
    this.beat = (this.beat || 0) + 1;
    const speed = this.level.late > 20 ? 14 : this.level.late > 10 ? 8 : 5;
    return this.beat % speed === 0 ? { [this.beat % (speed * 2) ? "left" : "right"]: true } : {};
  }

  // ----- Staying alive -----
  inTrouble(me) { return !me.grounded && me.state !== "climb" && Math.abs(me.x) > me.place.half - 0.2 && !(this.hunting && me.y > 0.5 && me.airJump); }
  comeHome(me) {
    const side = Math.sign(me.x), back = side > 0 ? { left: true } : { right: true };
    if (this.home === null) this.home = { fumble: !this.chance(0.55 + this.level.smart * 0.45), beat: 0 };
    this.home.beat++;
    if (!["free", "helpless"].includes(me.state)) return Object.assign({ up: !!(MOVES[me.move] && MOVES[me.move].portal) }, back);
    const far = Math.abs(me.x) - me.place.half, tap = this.home.beat % 8 < 4;
    if (me.vy < 0 && me.state === "free") {
      if (me.airJump && me.y < (far > 3 ? 2 : -0.8)) return Object.assign({ jump: tap }, back);
      if (me.hoverLeft > 0 && !me.airJump && me.y > -2.2) return Object.assign({ jump: true }, back);
      const drop = MOVES[me.stats.specials.up].portal ? -1.4 : -2;
      if (!me.airJump && me.y < drop && far > 0.3 && !(this.home.fumble && me.y > -5)) return Object.assign({ up: true, special: tap }, back);
      if (!me.airJump && far > 4 && MOVES[me.stats.specials.side].dash && !me.onceUsed) return Object.assign({ special: tap }, back);
    }
    // Under the island? Go around, not up into it
    if (me.y < -1 && Math.abs(me.x) < me.place.half + 0.5) return side > 0 ? { right: true } : { left: true };
    return back;
  }
  offTheLedge(me) {
    if (me.time < 14 + this.level.late) return {};
    if (!this.home || !this.home.ledge) this.home = { ledge: this.random() };
    return me.time % 6 < 3 ? (this.home.ledge < 0.7 ? { up: true } : { jump: true }) : {};
  }
  getUp(me) {
    if (me.time < 18 + this.level.late * 0.5) return {};
    const middle = me.x > 0 ? { left: true } : { right: true };
    return this.chance(0.5) ? middle : { up: true };
  }

  // ----- Defending -----
  isDanger(me, seen) {
    if (seen.state !== "attack" || !MOVES[seen.move]) return false;
    const gap = me.x - seen.x, reach = seen.move === "arcaneWhip" ? 3.4 : MOVES[seen.move].dash || MOVES[seen.move].bounce ? 3.4 : 1.4 + me.stats.wide + seen.wide;
    return Math.abs(gap) < reach && Math.abs(me.y - seen.y) < 2.4 && (gap * seen.facing > -0.6 || MOVES[seen.move].both);
  }
  behindShield(me, seen) {
    this.wait = 0;
    const gap = seen.x - me.x, near = Math.abs(gap) < 0.5 + me.stats.wide + seen.wide && Math.abs(seen.y - me.y) < 0.8;
    if (me.shield < 14) return {};
    if (this.isDanger(me, seen) && me.time < 50) return { shield: true };
    if (near && me.time > 6 && gap * me.facing > 0 && this.chance(this.level.grab)) { this.do([2, { shield: true }], [3, { shield: true, attack: true }]); return { shield: true }; }
    return {};
  }

  // ----- Final Smashes -----
  // Decides once per smash whether it's paying attention
  dodgeSmash(match, me) {
    const z = match.smash;
    if (this.sawSmash !== z) { this.sawSmash = z; this.awake = this.chance(0.2 + this.level.smart * 0.6); }
    if (!this.awake || z.t < this.level.late || !["free", "shield", "squat"].includes(me.state)) return null;
    this.plan = [];
    // About to touch you? Block it
    if (me.grounded && me.shield > 24 && ["rain", "sweep", "meteor", "zoom", "beam"].includes(z.s.type) && z.zones.some(zone => Math.abs(zone.x - me.x) < zone.w + 2)) return { shield: true };
    const run = x => { const out = me.x >= x ? 1 : -1, blocked = Math.abs(me.x + out * 1.2) > me.place.half; return (blocked ? -out : out) > 0 ? { right: true } : { left: true }; }, { type, lasts } = z.s, jump = { jump: z.t % 26 < 18 };
    switch (type) {
      case "burst": case "tears": case "vortex": case "swarm": return run(z.x);
      case "meteor": return z.t > lasts - 40 ? Math.abs(me.x - z.x) < z.s.wide + 1 ? run(z.x) : {} : null;
      case "rain": { const next = z.drops.find(d => d.at > z.t - 12 && Math.abs(d.x - me.x) < 1.6 && d.at < z.t + 22); return next ? run(next.x) : {}; }
      case "beam": case "vacuum": return Object.assign({ [z.way > 0 ? "left" : "right"]: true }, me.y < z.y + 3 ? jump : {});
      case "flood": case "sweep": case "zoom": return type === "flood" || Math.abs(me.x - z.x) < 5 ? jump : {};
    }
    return null;
  }

  // ----- Fighting -----
  pickThrow(me, foe) {
    if (me.time < 14) return {};
    if (foe.percent > 20 && foe.percent < 90 && me.holdLeft > 45 && this.chance(0.5 * this.level.smart)) return { attack: me.time % 2 === 0 };
    const outside = me.x > 0 ? 1 : -1;                 // toss them off the closer side
    if (foe.percent < 45 && this.chance(this.level.smart * 0.6)) return { down: true };
    return outside > 0 ? { right: true } : { left: true };
  }
  decide(match, me, seen) {
    const dx = seen.x + seen.vx * 0.08 - me.x, dy = seen.y - me.y, far = Math.abs(dx), way = Math.sign(dx) || 1;
    const go = way > 0 ? "right" : "left", away = way > 0 ? "left" : "right", smart = this.chance(this.level.smart);
    const close = 0.9 + (me.stats.wide + seen.wide) * 0.75, { side, down: downUse } = me.stats.ai;
    this.hunting = false;
    // Meter's full! Wait for a good moment
    if (me.smashReady() && !match.smash && seen.state !== "gone" && seen.state !== "entry" && seen.safe < 10 && smart) {
      const [near, most] = SMASHES[me.kind].ai; if (far >= near && far <= most && Math.abs(dy) < 3) return this.do(...(me.facing !== way ? [[2, { [go]: true }]] : []), [2, {}], [3, { special: true }]);
    }
    const shot = match.shots.find(s => s.owner !== me.index && !s.waiting && !s.field && (me.x - s.x) * s.vx > 0 && Math.abs(me.x - s.x) < 4.5 && Math.abs(me.y + 1 - s.y) < 1.4);
    const trap = match.shots.find(s => s.owner !== me.index && s.waiting && s.y === me.y && (s.x - me.x) * way > 0 && Math.abs(s.x - me.x) < 1.8);

    // Standing in (or about to walk into) a forcefield? Not today
    const field = match.shots.find(s => s.owner !== me.index && s.field && Math.abs(me.y + 0.8 - s.y) < 2 && Math.abs(me.x - s.x) < 1.9);
    if (field && smart) {
      const out = me.x >= field.x ? 1 : -1, blocked = Math.abs(me.x + out * 1.5) > me.place.half;
      this.lastWalk = (blocked ? -out : out) > 0 ? { right: true } : { left: true }; return;
    }
    // The floor is bubbling right here. Move!
    if (match.slime && !match.slime.up && me.grounded && !me.platform && Math.abs(me.x - match.slime.x) < 1.2 && smart) { this.lastWalk = me.x > match.slime.x === Math.abs(me.x) < me.place.half - 1.5 ? { right: true } : { left: true }; return; }
    if (!me.grounded) return this.airPlan(me, seen, dx, dy, go);
    if (seen.state === "gone" || seen.state === "entry" || seen.safe > 40) {      // can't be hurt: back up to the middle
      if (Math.abs(me.x) > 1.5) this.lastWalk = me.x > 0 ? { left: true } : { right: true };
      return;
    }
    if ((this.isDanger(me, seen) || shot) && this.chance(this.level.block)) {
      if (downUse === "counter" && this.chance(0.3)) return this.do([3, { down: true, special: true }], [6, {}]);
      if (shot && this.chance(0.4)) return this.do([10, { jump: true, [go]: true }]);
      if (this.chance(0.25)) return this.do([4, { shield: true }], [3, { shield: true, [this.chance(0.5) ? go : away]: true }]);
      return this.do([10, { shield: true }]);
    }
    if (trap && smart) return this.do([12, { jump: true, [go]: true }]);

    // Got something to throw?
    if (me.item && far > 1.8 && far < 8 && Math.abs(dy) < 1.3 && !["gone", "ledge"].includes(seen.state) && this.chance(0.6)) return this.do(...(me.facing !== way ? [[2, { [go]: true }]] : []), [3, { attack: true }], [4, {}]);
    // Something good on the floor? Finders keepers
    const prize = !me.item && far > 1.5 && match.items.find(i => !ITEMS[i.type].slip && Math.abs(i.x - me.x) < 5 && i.y < me.y + 3.2 && !(ITEMS[i.type].heal && me.percent < 25));
    if (prize && smart) {
      const to = prize.x > me.x ? "right" : "left", near = Math.abs(prize.x - me.x);
      if (prize.y > me.y + 1 && prize.resting && near < 2.2) return this.do([18, { jump: true, [to]: near > 0.4 }]);
      if (prize.y < me.y - 1 && me.platform && near < 1.5) return this.do([10, { down: true }]);
      this.lastWalk = near > 0.3 ? { [to]: true } : {}; return;
    }

    // Toilet paper on the floor! Hop over it
    if (match.items.some(i => ITEMS[i.type].slip && i.resting && i.y === me.y && (i.x - me.x) * way > 0 && Math.abs(i.x - me.x) < 1.7) && smart) return this.do([12, { jump: true, [go]: true }]);

    // They can't move: wind up a big one!
    if (["dizzy", "faint", "stuck", "wrapped"].includes(seen.state) && far < 2.2 && smart) return this.do([1, { [go]: true }], [seen.state === "faint" || (seen.state === "dizzy" && !seen.brief) ? 60 : 16, { [go]: true, attack: true }], [2, {}]);

    // They're off the island. Guard the edge, or go get 'em.
    if (Math.abs(seen.x) > me.place.half + 0.3 && !seen.grounded) {
      const side = Math.sign(seen.x), edge = side * (me.place.half - 1.1);
      if (seen.state === "ledge") { if (Math.abs(me.x - edge) > 0.5) this.lastWalk = me.x < edge ? { right: true } : { left: true }; else if (this.chance(0.4)) this.do([3, { down: true, attack: true }]); return; }
      if (Math.abs(me.x - edge) < 1.2 && this.chance(this.level.chase)) {
        if (dy > -3.5 && dy < 2.5 && far < 4) { this.hunting = true; return this.do([14, { jump: true, [go]: true }], [3, { [go]: true, down: dy < -1.2, attack: true }], [10, { [go]: true }]); }
        return this.do([1, { [go]: true }], [3, { [go]: true, special: true }], [20, {}]);
      }
      this.lastWalk = Math.abs(me.x - edge) < 0.4 ? {} : me.x < edge ? { right: true } : { left: true };
      return;
    }

    // Close enough to hit
    if (far < close && Math.abs(dy) < 1.1) {
      const turn = me.facing !== way ? [[2, { [go]: true }]] : [];
      if (seen.state === "shield" ? this.chance(this.level.grab) : this.chance(this.level.grab * 0.22)) return this.do(...turn, [1, { shield: true }], [3, { shield: true, attack: true }]);
      if (me.stats.ai.neutral === "grab" && this.chance(seen.state === "shield" ? 0.5 : 0.08)) return this.do(...turn, [3, { special: true }]);
      if (downUse === "close" && this.chance(0.1)) return this.do(...turn, [3, { down: true, special: true }]);
      const r = this.random();
      if (seen.percent > 85 && smart && r < 0.55) return this.do([1, { [go]: true }], [8 + Math.floor(this.random() * 24), { [go]: true, attack: true }], [2, {}]);
      if (r < 0.40) return this.do(...turn, [2, { attack: true }], [8, {}], [2, { attack: true }], [8, {}], [2, { attack: true }], [4, {}]);
      if (r < 0.62) return this.do([3, { down: true, attack: true }]);
      if (r < 0.80) return this.do([4, { [go]: true, attack: true }]);
      if (r < 0.92) return this.do([9, { jump: true, [go]: true }], [2, { [go]: true, attack: true }]);
      return this.do([4, { [go]: true, shield: true }], [3, { shield: true, [go]: true }]);
    }
    // Right above
    if (far < 1.3 && dy >= 1.1) {
      if (dy < 2.4) return this.do([3, { up: true, attack: true }]);
      return this.do([16, { jump: true }], [3, { up: true, attack: true }]);
    }
    if (downUse === "zone" && far > 0.8 && far < 3.4 && Math.abs(me.x) < me.place.half - 2 && this.chance(0.1)) return this.do([3, { down: true, special: true }], [20, { [go]: true }]);
    if (dy < -1.5 && me.platform) return this.do([10, { down: true }]);
    if (dy > 1.8 && far < 4) return this.do([18, { jump: true, [go]: true }]);

    // Uncle Ed: stuck near the edge? Now THEY are
    if (downUse === "swap" && !me.swapWait && far < 6.5 && Math.abs(me.x) > Math.abs(seen.x) + 2.2 && smart && this.chance(0.35)) return this.do([3, { down: true, special: true }], [18, {}]);

    // Too far away: shoot, sneak in, or just run over
    const r = this.random(), face = [2, { [go]: true }];
    const neutral = me.stats.ai.neutral;
    if (neutral === "grab" && far > 1.4 && far < 3.2 && r < 0.12) return this.do([1, { [go]: true }], [1, {}], [3, { special: true }]);
    if (neutral === "snack" && far > 4 && me.percent > 12 && !me.snackWait && r < 0.4) return this.do([3, { special: true }], [20, {}]);
    if (!neutral && far > 3 && r < 0.16) return this.do(...(me.facing !== way ? [face] : []), [1, {}], [3, { special: true }], [8, {}]);
    if (far > side[0] && far < side[1] && r > 0.16 && r < 0.16 + side[2]) return this.do([1, { [go]: true }], [3, { [go]: true, special: true }]);
    if (downUse === "trap" && far > 4 && r > 0.4 && r < 0.46 && smart) return this.do([3, { down: true, special: true }]);
    if (far > 1.6 && far < 3.6 && r > 0.72) return this.do([5, { jump: true, [go]: true }], [8, { [go]: true }], [3, { [go]: true, attack: true }]);
    this.lastWalk = { [go]: true };
  }
  airPlan(me, seen, dx, dy, go) {
    const far = Math.abs(dx);
    if (far < 1.7 && Math.abs(dy) < 2.6) {
      if (dy > 1) return this.do([3, { up: true, attack: true }]);
      if (dy < -1 && far < 0.8 && this.chance(this.level.smart)) return this.do([3, { down: true, attack: true }]);
      if (this.isDanger(me, seen) && this.chance(this.level.block * 0.5)) return this.do([3, { shield: true }]);
      return this.do([3, far < 0.8 ? { attack: true } : { [go]: true, attack: true }]);
    }
    if (dy > 2.5 && me.airJump && me.vy < 0 && this.chance(this.level.smart * 0.6)) return this.do([2, {}], [10, { jump: true, [go]: true }]);
    this.lastWalk = { [go]: true };
  }
}

if (typeof module !== "undefined") {
  const rules = require("./fight.js");
  globalThis.ITEMS = globalThis.ITEMS || rules.ITEMS; globalThis.MOVES = globalThis.MOVES || rules.MOVES; globalThis.SMASHES = globalThis.SMASHES || rules.SMASHES;
  module.exports = { Brain, LEVELS_OF_BRAIN };
}
