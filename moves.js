// =====================================================================
// moves.js: THE MOVE LIST
// What every move is called, what it does and which buttons do it.
// On the showdown screen, someone acts out the move you tap. It's a real
// fight with pretend button presses, so what you see is what you get.
//   Part 1. The words     Part 2. Acting it out     Part 3. The list
// =====================================================================

// ----- Part 1. The words -----
// For each fighter: [name, what it does] for no direction, sideways, up and down, then their Final Smash
const MOVE_WORDS = {
  sage: [["Glue Bomb", "Arcs through the air and splats."], ["Cartwheel", "Charges forward, feet flying."], ["Glitter Rocket", "Shoots straight up. Saves you when you fall."], ["Glue Trap", "Waits on the floor and sticks whoever steps in it."], "Big sad puppy eyes, then waterworks. They give up, get dizzy and faint! Get close first, then hit them while they're out."],
  phoenix: [["Arcane Bolt", "Flies straight and fast."], ["Arcane Whip", "Reaches far and yanks them toward you."], ["Portal", "Goes any way you hold. Saves you when you fall."], ["Mirror", "Sends hits, bombs and bolts right back. Time it!"], "Portals rain beams across the whole stage, one after another."],
  unclePoop: [["Burrito", "Wraps them up until they wiggle free."], ["Knuckle Sandwich", "A big, slow, charging punch."], ["Fart Rocket", "Blasts off and hurts anyone below. Saves you when you fall."], ["Egg Crack", "Scrambles their brain: left and right swap places."], "A giant toilet appears in front of him and pulls them in."],
  poopiest: [["Corn Throw", "A cob that flies straight and fast."], ["Belly Slide", "Flattens whoever's ahead."], ["Stink Geyser", "Launches off a stinky blast. Saves you when you fall."], ["Stink Slam", "Leaps, crashes, and sends a wave each way."], "A gigantic corn cob follows them, then drops."],
  pooperton: [["Corn Lob", "Rains three cobs."], ["Cane Poke", "Pokes from far away."], ["Top Hat Copter", "Floats up slowly. Steer it! Saves you when you fall."], ["Bounce Barrage", "Three big hops. Steer them!"], "A top hat the size of a house drops on them."],
  redy: [["Rainbow Bomb", "Bursts into a small forcefield that hurts them while they stand in it."], ["Slingshot", "Stretches back like a rubber band, then snaps forward."], ["Puff Up", "Swells up and drifts. Steer it! Saves you when you fall."], ["Squish Shield", "Goes flat, and their own hit bounces back at them. Time it!"], "A forcefield grows all around her. Get close first!"],
  babyBear: [["Honey Blob", "Sticks to their feet and slows them down."], ["Tumble Roll", "Curls into a ball and rolls through."], ["Bee Lift", "Four bees carry him. Steer them! Saves you when you fall."], ["Plant a Flower", "Springs them into the air when they step on it. You can bounce on it too."], "A swarm of bees chases them. He can walk around while they do."],
  uncleEd: [["Soap Throw", "Lands, then keeps sliding."], ["Blender Dash", "Winds up, then charges."], ["Swirling Portal", "Goes any way you hold. Saves you when you fall."], ["Sneaky Swap", "Trades places with them. Needs 5 seconds to recharge."], "A giant blender appears in front of him and pulls them in."],
  otis: [["Bark", "A short sound wave that leaves them seeing stars."], ["Charging Tackle", "Small hits can't stop it."], ["Super Leap", "One huge jump. Saves you when you fall."], ["Big Lick", "Hits up close and heals Otis a little."], "A bark so loud it goes across the stage. Face them first!"],
  daisy: [["Howl Wave", "Travels far and gets bigger as it goes."], ["Lick Chase", "Gallops, tongue first. You can turn around halfway."], ["Ear Copter", "Spins her ears and floats up. Steer it! Saves you when you fall."], ["Dig and Pop Up", "Nobody can hit you underground. Steer the lump of dirt!"], "Races across the stage three times, too fast to see."],
  beard: [["Face Hugger", "Leaps onto their face and chews."], ["Scuttle Snatch", "Runs along the floor and grabs their legs."], ["Whisker Lasso", "Grabs them in midair. Saves you when you fall."], ["Rug Trap", "Lies flat and wraps up whoever's close."], "Hair grows across the whole floor. They need to be on the ground."],
  bumblebee: [["Eat Flakes", "A snack that heals him a little, if nobody interrupts."], ["Fin Dash", "Darts forward."], ["Bubble Lift", "Floats up. Steer it! Saves you when you fall."], ["Bubble Nest", "Waits, and traps whoever swims in."], "A huge wave crosses the stage."],
  cleanQueen: [["Soap Spray", "Squirts three bubbles in a fan."], ["Vacuum Charge", "Plows ahead with the vacuum."], ["Broom Ride", "Flies up on a broom. Saves you when you fall."], ["Wet Floor", "Leaves a puddle. They step in it, they slip."], "A giant vacuum sucks in whoever's in front of her. Face them first!"],
  blocky: [["Mini Block", "Lands, then slides along the floor."], ["Block Slide", "Shoves them away."], ["Stack Up", "Builds a tower under himself. Saves you when you fall."], ["Heavy Block", "Drops like a rock."], "Giant blocks fall across the whole stage, one after another."],
  gingy: [["Gumdrop", "Bounces once."], ["Can't Catch Me!", "A very fast run that knocks them over."], ["Candy Cane Vault", "Pole-vaults up. Saves you when you fall."], ["Cookie Crumble", "If they hit you during this, they'll be sorry. Time it!"], "All her cookie classmates stampede across the stage."],
  butt: [["Butt Cannon", "Fires. Don't ask what."], ["Cheeky Charge", "Slow to start, hits hard."], ["Fart Fart", "Two jumps. One per fart. Saves you when you fall."], ["Butt Slam", "Crashes down and sends a wave each way."], "The moon rises. It follows them, then drops."]
};
const WAYS = ["neutral", "side", "up", "down"], ARROWS = { side: "← or →", up: "↑", down: "↓" };
// Moves everybody has: [name, buttons, what it does, how to act it out]
const BASICS = [
  ["Combo", ["attack"], "Tap it 3 times.", { far: 1.1, tap: ["attack"], times: [30, 44, 60] }],
  ["Big hit", ["side", "attack"], "Hold attack to charge it up, then let go.", { far: 1.7, press: ["right", "attack"], hold: 50 }],
  ["Up hit", ["up", "attack"], "For whoever's above you. Hold to charge.", { far: 0.6, press: ["up", "attack"] }],
  ["Low hit", ["down", "attack"], "Sweeps their feet. Hold to charge.", { far: 1.1, press: ["down", "attack"] }],
  ["Air hits", ["jump", "then", "attack"], "Add a direction for four more. Down in the air spikes!", { far: 1.5, tap: ["jump"], times: [30], then: [42, 45, ["right", "attack"]] }],
  ["Double jump", ["jump", "then", "jump"], "↑ jumps too. Tap for a short hop, hold for a high one.", { far: 3.5, tap: ["jump"], times: [30, 58], keep: 12 }],
  ["Grab and throw", ["shield", "attack", "then", "any"], "Goes right through shields. Attack instead of a direction tickles.", { far: 0.9, press: ["shield", "attack"], then: [76, 80, ["left"]] }],
  ["Shield", ["shield"], "Hold it to block. It shrinks, and if it breaks, you're dizzy.", { far: 1.2, press: ["shield"], hold: 60, foe: "attack", foeAt: 50 }],
  ["Roll", ["shield", "side"], "Dodges past them. Shield + ↓ dodges on the spot.", { far: 1.2, press: ["shield"], hold: 22, then: [44, 48, ["shield", "right"]], foe: "attack", foeAt: 40 }]
];
// Some moves need a bit of stage directing: how far away the rival stands, who walks where...
const DIRECTING = {
  glueBomb: { far: 4 }, glueTrap: { far: 3.2, foe: "walk" }, arcaneWhip: { far: 2.7 }, portal: { far: 3.6, steer: ["right"] }, mirror: { far: 1.15, foe: "attack", foeAt: 36 }, squishShield: { far: 1.15, foe: "attack", foeAt: 36 }, cookieCrumble: { far: 1.15, foe: "attack", foeAt: 36 },
  cornLob: { far: 4.6 }, eggCrack: { far: 1.1 }, plantFlower: { far: 3.2, foe: "walk" }, bubbleNest: { far: 3.2, foe: "walk" }, wetFloor: { far: 3.2, foe: "walk" }, sneakySwap: { far: 3 }, digPop: { far: 2.6, steer: ["right"] }, bounceBarrage: { far: 2.4, steer: ["right"] },
  hatCopter: { far: 0.5, foe: "jump", foeAt: 26 }, puffUp: { far: 0.5 }, heavyBlock: { far: 0.6 }, faceHugger: { far: 2 }, swirlPortal: { far: 0.9, steer: ["right"] }, eatFlakes: { far: 3.5, hurt: 40 }, whiskerLasso: { far: 0.8, foe: "jump", foeAt: 24 }, bigLick: { far: 1.3, hurt: 30 }, rugTrap: { far: 1.0 }
};
// Everything one fighter can do, top to bottom
function movesOf(kind) {
  const { specials, atHome } = KINDS[kind], words = MOVE_WORDS[kind], list = [{ id: "smash", name: SMASHES[kind].name, keys: ["special"], say: words[4] + " First fill the bar under your score by hitting and getting hit. When you glow, let go of the arrows.", smash: true, act: { press: ["special"], far: ["burst", "tears", "vortex", "beam", "vacuum"].includes(SMASHES[kind].type) ? 3 : 2.4 } }];
  const special = (way, move, name, say, more) => ({ id: move, name, keys: way === "neutral" ? ["special"] : [way, "special"], say, act: Object.assign({ far: { neutral: 3.2, side: 2.4, up: 0.7, down: 1.4 }[way], press: way === "neutral" ? ["special"] : [way === "side" ? "right" : way, "special"], move }, DIRECTING[move], more) });
  WAYS.forEach((way, i) => list.push(special(way, specials[way], ...words[i])));
  if (atHome) list.push(special("down", atHome.down, "Whirlpool", "Only in the Fish Tank! Spins everyone around him.", { place: "tank" }));
  return list.concat(BASICS.map(([name, keys, say, act]) => ({ id: "basic-" + name, name, keys, say, basic: true, act })));
}

// ----- Part 2. Acting it out -----
const acting = { kind: "sage", move: null, t: 0, round: 0, over: 0 };
function actOut(kind, move) {
  Object.assign(acting, { kind, move, t: 0, over: 0 }); const { act } = move, pal = kind === "sage" ? "phoenix" : "sage", where = act.place || "coachwood";
  setStage(where); match = new Match([kind, pal], { stage: where, endless: true, smashes: true }); match.idle = true;
  for (const view of Object.values(cast)) view.show(false);
  effects.clear(); itemShow.clear(); finalShow.clear(); $("smash-name").className = "";
  const [me, foe] = match.fighters; me.x = -act.far / 2; foe.x = act.far / 2; me.facing = 1; foe.facing = -1; me.percent = act.hurt || 0; foe.percent = 25; if (move.smash) me.meter = METER_FULL;
  views = match.fighters.map(f => getFighter(f.kind)); views.forEach((v, i) => v.follow(match.fighters[i], "", "#fff"));
}
// The pretend button presses for this moment
function actingInputs() {
  const { act, smash } = acting.move, t = ++acting.t, [me, foe] = match.fighters, mine = {}, theirs = {}, push = list => { for (const b of list) mine[b] = true; };
  if (act.press && t >= 30 && t < 30 + (act.hold || 3)) push(act.press);
  if (act.tap) for (const at of act.times) if (t >= at && t < at + (act.keep || 2)) push(act.tap);
  if (act.then && t >= act.then[0] && t < act.then[1]) push(act.then[2]);
  if (act.steer && t >= 34 && t < 34 + (act.steerFor || 30)) push(act.steer);
  if (act.foe === "attack" && t >= act.foeAt && t < act.foeAt + 3) theirs.attack = true;
  if (act.foe === "jump" && t >= act.foeAt && t < act.foeAt + 12) theirs.jump = true;
  if (act.foe === "walk" && t > 75 && foe.x > me.x + 0.6) theirs.left = true;
  // Finished? Take a breath, then once more from the top. Only the first round makes noise
  const busy = match.smash || !["free", "land"].includes(me.state) || !["free", "ledge", "gone", "entry"].includes(foe.state) || t < 100 || (act.foe === "walk" && t < 170);
  acting.over = busy ? 0 : acting.over + 1;
  return [mine, theirs];
}
function actAgain() { if (acting.over > 45 || acting.t > 560) { acting.round++; actOut(acting.kind, acting.move); } }

// ----- Part 3. The list -----
// Which key is that? It depends on who's playing, and whether there are keys at all
function keyCaps(keys) {
  const touch = matchMedia("(pointer: coarse)").matches, names = { attack: "Attack", special: "Special", shield: "Shield", jump: "Jump" }, solo = { attack: "J", special: "K", shield: "L", jump: "Space" }, duo = { attack: "F / J", special: "G / K", shield: "H / L", jump: "W / ↑" };
  const row = document.createElement("span"); row.className = "caps";
  keys.forEach((key, i) => { if (key === "then" || (i && keys[i - 1] !== "then")) row.append(key === "then" ? " then " : " + "); if (key === "then") return; const cap = document.createElement("kbd"); cap.textContent = key === "any" ? "any arrow" : ARROWS[key] || (touch ? names : mode === "duo" ? duo : solo)[key]; row.append(cap); });
  return row;
}
function showMoves(kind) {
  acting.kind = kind; const box = $("manual-moves"), heading = words => { const h = document.createElement("h2"); h.textContent = words; box.append(h); }; box.textContent = ""; box.scrollTop = 0;
  for (const card of $("manual-who").children) card.setAttribute("aria-pressed", card.dataset.kind === kind);
  heading(KINDS[kind].name + "'s Final Smash"); let part = 0;
  for (const move of movesOf(kind)) {
    if (!move.smash && part === 0) { part = 1; heading("Special moves"); } if (move.basic && part === 1) { part = 2; heading("Moves everyone has"); }
    const row = document.createElement(picking ? "button" : "div"), name = document.createElement("b"), say = document.createElement("span"); row.className = "move" + (move.smash ? " final" : ""); row.dataset.move = move.id; name.textContent = move.name; say.className = "say"; say.textContent = move.say;
    row.append(name, keyCaps(move.keys), say); if (picking) row.onclick = () => { startSound(); acting.round = 0; playMove(move); }; box.append(row);
  }
  if (picking) { acting.round = 1; playMove(movesOf(kind)[1]); }      // starts with their first special, quietly
}
function playMove(move) {
  for (const row of $("manual-moves").querySelectorAll(".move")) row.setAttribute("aria-pressed", row.dataset.move === move.id);
  $("now-name").textContent = KINDS[acting.kind].name + ": " + move.name; $("now-keys").replaceChildren(keyCaps(move.keys)); actOut(acting.kind, move);
}
// On the showdown screen you can look up anyone. While paused: the two who are fighting
function openManual(home, kinds) {
  home.append($("manual")); $("manual-who").textContent = "";
  for (const kind of kinds) { const card = document.createElement("button"), photo = document.createElement("img"), locked = kind === SECRET && !unlocked; card.dataset.kind = kind; card.className = locked ? "locked" : ""; card.style.setProperty("--color", LOOKS[kind].color); card.title = locked ? "Secret fighter" : KINDS[kind].name; card.setAttribute("aria-label", card.title); photo.alt = ""; photo.src = "pictures/" + kind + ".jpg"; card.append(photo); card.onclick = () => locked ? hint(RIDDLE) : showMoves(kind); $("manual-who").append(card); }
}
