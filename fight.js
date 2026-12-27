// =====================================================================
// fight.js: THE RULES
// Who's where, who hit whom, how far they fly. Nothing here draws or makes
// a sound: it just adds to match.events, and main.js shows them. That means
// a computer can play thousands of matches with no screen to test it.
//   Part 1. Numbers to play with      Part 4. Hitting and flying
//   Part 2. The moves                 Part 5. The match
//   Part 3. One fighter's step
// Time is counted in frames (60 = 1 second). Distance: a kid is 2 tall.
// Speeds are per second. x = right, y = up. y is where their feet are.
// =====================================================================


// ----- Part 1. Numbers to play with -----
const FRAME = 1 / 60;
const GRAVITY = 34, FALL_SPEED = 14, FAST_FALL_SPEED = 21;
const JUMP_SPEED = 14.4, SHORT_HOP_SPEED = 9.8;    // tap jump for a short hop, hold for a full one
const GROUND_ACCEL = 60, AIR_ACCEL = 27, STOPPING = 46;
const LAUNCH_SLOWDOWN = 24;     // how quickly a knocked-away fighter slows down
const STUN_PER_SPEED = 1.3;     // frames you can't move, for each bit of launch speed
const TUMBLE_SPEED = 16;        // launched faster than this = spinning through the air
const CHARGE_FRAMES = 60;       // hold attack this long for full power
const SHIELD_FULL = 50, SHIELD_DRAIN = 0.16, SHIELD_HEAL = 0.1;
const BUFFER = 7;               // press a button this early and it still counts
const LIVES = 3;
const GRAB_REACH = 1.35, HOLD_FRAMES = 60;         // plus half a frame for each 1% of damage

// The places you can fight. half = how far the floor goes each way (those are the edges you can grab).
// Platforms can move! path = where one is after this many seconds.
const BLAST = { side: 15.5, top: 13.5, bottom: -9 };              // fly past here and you're out
const STAGES = {
  coachwood: { name: "Coachwood", half: 7.9, blast: BLAST,
    platforms: [{ x: -4.1, y: 2.5, half: 1.6 }, { x: 4.1, y: 2.5, half: 1.6 }, { x: 0, y: 4.7, half: 1.6 }] },
  // Bars of soap that slide back and forth, and a sponge that doesn't
  bathroom: { name: "Uncle Poop's Bathroom", half: 7.9, blast: BLAST,
    platforms: [{ half: 1.6, path: t => [-4.0 + Math.sin(t * 0.7) * 1.5, 2.5] }, { half: 1.6, path: t => [4.0 + Math.sin(t * 0.7) * 1.5, 2.5] }, { x: 0, y: 4.8, half: 1.4 }] },
  // Pipes that go up and down, and slime that shoots out of the floor. It bubbles first!
  sewer: { name: "Twisted Sewer", half: 7.2, blast: BLAST,
    platforms: [{ half: 1.6, path: t => [-4.2, 2.6 + Math.sin(t * 0.8) * 0.8] }, { half: 1.6, path: t => [4.2, 2.6 - Math.sin(t * 0.8) * 0.8] }],
    slime: { spots: [-2.6, 5.2, 0, -5.2, 2.6], every: 660, warning: 110, lasts: 45, r: 0.62, high: 5.2, damage: 8, base: 17, grow: 4, angle: 86 } },
  // Two floating books and a chandelier that swings
  house: { name: "Uncle Ed's House", half: 8.4, blast: BLAST,
    platforms: [{ x: -5.0, y: 2.4, half: 1.5 }, { x: 5.0, y: 2.4, half: 1.5 }, { half: 1.5, path: t => { const a = Math.sin(t * 0.9) * 0.36; return [Math.sin(a) * 7, 11.7 - Math.cos(a) * 7]; } }] }
};
const STAGE = STAGES.coachwood;

// Things that drop from above. Touch one to pick it up. uses = how many times attack uses it.
const ITEMS = {
  soap:    { uses: 1, move: "itemThrow", shot: "itemSoap" },
  corn:    { uses: 6, move: "itemPop", shot: "itemCorn" },
  burrito: { heal: 15 }                                           // you eat it right away. Yum
};
const ITEM_LUCK = ["soap", "soap", "corn", "corn", "burrito"];    // what might drop. Too many burritos and fights never end!
const ITEM_WAIT = [420, 840], ITEM_LIFE = 900, ITEMS_AT_ONCE = 2; // frames until the next one, and until it disappears

// wide and tall = how much room they take up (that's what gets hit)
// ai = tips for the computer: how far away to use the side special, how often, and what the down one is for
const KINDS = {
  //        run speed   air speed   heavier = flies less   power = hits harder
  sage:    { name: "Sage",    run: 7.2, air: 5.9, weight: 1.0,  power: 1.03, doubleJump: 15.0, hover: 0,
             specials: { neutral: "glueBomb", side: "cartwheel", up: "glitterRocket", down: "glueTrap" },
             wide: 0.4, tall: 1.95, ai: { side: [1.5, 4.2, 0.08], down: "trap" } },
  phoenix: { name: "Phoenix", run: 6.3, air: 5.3, weight: 1.03, power: 1.0,  doubleJump: 13.2, hover: 45,
             specials: { neutral: "arcaneBolt", side: "arcaneWhip", up: "portal", down: "mirror" },
             wide: 0.4, tall: 1.95, ai: { side: [1.8, 3, 0.24], down: "counter" } },
  unclePoop: { name: "Uncle Poop", run: 5.2, air: 4.5, weight: 1.21, power: 1.0, doubleJump: 13.6, hover: 0,
             specials: { neutral: "burrito", side: "knuckleSandwich", up: "fartRocket", down: "eggCrack" },
             wide: 0.6, tall: 2.05, ai: { side: [1.6, 3.8, 0.16], down: "close" } },
  // fall = how fast they come down (1 = normal, less = floaty)
  poopiest: { name: "Poopiest", run: 4.7, air: 4.1, weight: 1.31, power: 1.04, doubleJump: 13.2, hover: 0, fall: 1.1,
             specials: { neutral: "cornThrow", side: "bellySlide", up: "stinkGeyser", down: "stinkSlam" },
             wide: 0.66, tall: 2.2, ai: { side: [1.8, 4.2, 0.14], down: "zone" } },
  pooperton: { name: "Pooperton", run: 5.9, air: 5.8, weight: 1.08, power: 0.98, doubleJump: 15.6, hover: 0, fall: 0.86,
             specials: { neutral: "cornLob", side: "canePoke", up: "hatCopter", down: "bounceBarrage" },
             wide: 0.52, tall: 1.95, ai: { side: [1.5, 2.7, 0.24], down: "zone" } },
  redy:    { name: "Redy", run: 6.7, air: 6.0, weight: 0.93, power: 1.0, doubleJump: 15.0, hover: 0, fall: 0.94,
             specials: { neutral: "rainbowBomb", side: "slingshot", up: "puffUp", down: "squishShield" },
             wide: 0.46, tall: 1.25, ai: { side: [1.8, 4.2, 0.14], down: "counter" } },
  babyBear: { name: "Baby Bear", run: 7.0, air: 6.2, weight: 0.8, power: 0.96, doubleJump: 15.4, hover: 0, fall: 0.95,
             specials: { neutral: "honeyBlob", side: "tumbleRoll", up: "beeLift", down: "plantFlower" },
             wide: 0.33, tall: 1.1, ai: { side: [1.4, 4, 0.14], down: "trap" } },
  uncleEd: { name: "Uncle Ed", run: 6.4, air: 5.3, weight: 1.06, power: 0.98, doubleJump: 14.2, hover: 0,
             specials: { neutral: "soapThrow", side: "blenderDash", up: "swirlPortal", down: "sneakySwap" },
             wide: 0.42, tall: 2.15, ai: { side: [1.8, 4.4, 0.14], down: "swap" } },
  otis:    { name: "Otis", run: 6.8, air: 5.2, weight: 1.16, power: 0.99, doubleJump: 13.8, hover: 0, fall: 1.05,
             specials: { neutral: "bark", side: "chargingTackle", up: "superLeap", down: "bigLick" },
             wide: 0.6, tall: 1.6, ai: { side: [1.8, 4.6, 0.16], down: "close" } },
  daisy:   { name: "Daisy", run: 7.8, air: 6.3, weight: 0.93, power: 1.02, doubleJump: 15.0, hover: 0,
             specials: { neutral: "howlWave", side: "lickChase", up: "earCopter", down: "digPop" },
             wide: 0.5, tall: 1.4, ai: { side: [1.6, 5, 0.14], down: "zone" } }
};


// ----- Part 2. The moves -----
//   length    frames until you can move again
//   hits      from/to = the frames it can hurt. x, y, r = a circle in front of your feet.
//   damage    % added.  base + grow = launch speed at 0% and how much each 100% adds
//   angle     0 = straight ahead, 90 = straight up, -90 = straight down
//   charge    hold the button at this frame to power it up. full = the numbers at full charge.
//   next      press attack again for the next move in the combo
//   both      sends people away from you on either side
//   pull      yanks people toward you instead of away
//   rescue    gets you back to the island, but then you're helpless until you land or grab an edge
//   once      only once each time you're in the air
//   dash      zoom forward from one frame to another, at this speed
//   rise      shoot upward at this frame, at this speed
//   mix       scrambles left and right for this many frames
//   copter    float up slowly from one frame to another
//   slam      leap up, crash down, and send a stink wave each way
//   bounce    this many hops in a row, hurting whoever's below
//   portal    vanish, then pop out in the direction you hold
//   swap      the frame you trade places with your rival
//   slow      sticky honey: walk and jump at half speed for this many frames
//   tough     hits that launch slower than this can't stop the dash
//   steer     hold the other way during a dash to turn around, once
//   heal      % you get back when it lands
//   dig       go underground at one frame, pop up at another. Only works on the ground
//   counter   from/to = the frames that send an attack right back
const MOVES = {
  jab1:  { length: 17, next: "jab2", nextAt: 8,  hits: [{ from: 4, to: 7, x: 0.95, y: 1.15, r: 0.42 }], damage: 3, base: 3.5, grow: 2, angle: 35 },
  jab2:  { length: 18, next: "jab3", nextAt: 9,  hits: [{ from: 4, to: 7, x: 0.98, y: 1.15, r: 0.42 }], damage: 3, base: 3.5, grow: 2, angle: 35 },
  jab3:  { length: 29, hits: [{ from: 6, to: 10, x: 1.08, y: 0.95, r: 0.5 }], damage: 5, base: 9, grow: 11, angle: 40 },
  side:  { length: 34, charge: 7, hits: [{ from: 10, to: 15, x: 1.15, y: 1.0, r: 0.55 }], damage: 9, base: 9, grow: 16, angle: 38,
           full: { damage: 19, base: 12, grow: 29 } },
  up:    { length: 32, charge: 5, hits: [{ from: 8, to: 14, x: 0.1, y: 2.2, r: 0.68 }, { from: 8, to: 11, x: 0.65, y: 1.4, r: 0.45 }], damage: 8, base: 11, grow: 16, angle: 87,
           full: { damage: 17, base: 13, grow: 28 } },
  down:  { length: 31, charge: 4, both: true, hits: [{ from: 7, to: 15, x: 0.85, y: 0.35, r: 0.45 }, { from: 7, to: 15, x: -0.85, y: 0.35, r: 0.45 }], damage: 7, base: 9, grow: 12, angle: 30,
           full: { damage: 15, base: 12, grow: 24 } },
  airNeutral: { length: 34, air: true, both: true, hits: [{ from: 5, to: 18, x: 0, y: 0.95, r: 0.85 }], damage: 7, base: 7, grow: 12, angle: 45 },
  airSide:    { length: 35, air: true, hits: [{ from: 8, to: 13, x: 0.95, y: 1.0, r: 0.55 }], damage: 10, base: 8, grow: 18, angle: 38 },
  airUp:      { length: 30, air: true, hits: [{ from: 5, to: 12, x: 0.05, y: 2.0, r: 0.65 }], damage: 8, base: 8.5, grow: 16, angle: 84 },
  airDown:    { length: 40, air: true, hits: [{ from: 11, to: 19, x: 0.05, y: 0.0, r: 0.52 }], damage: 11, base: 8, grow: 16, angle: -78 },
  // Using an item
  itemThrow: { length: 30, shoot: 9, item: true },
  itemPop:   { length: 17, shoot: 5, item: true },
  // Sage's specials
  glueBomb:      { length: 37, shoot: 14 },
  cartwheel:     { length: 45, once: true, dash: { from: 7, to: 21, speed: 12.5 }, hits: [{ from: 8, to: 21, x: 0.35, y: 0.95, r: 0.62 }], damage: 7, base: 7.5, grow: 10, angle: 50 },
  glitterRocket: { length: 46, rescue: true, rise: { at: 6, speed: 16.5 }, hits: [{ from: 6, to: 20, x: 0.1, y: 1.3, r: 0.6 }], damage: 6, base: 9, grow: 8, angle: 75 },
  glueTrap:      { length: 34, shoot: 12 },
  // Phoenix's specials
  arcaneBolt:    { length: 42, shoot: 15 },
  arcaneWhip:    { length: 42, pull: true, hits: [1.0, 1.8, 2.6].map(x => ({ from: 13, to: 16, x, y: 1.1, r: 0.34 })), damage: 10, base: 9, grow: 13, angle: 55 },
  portal:        { length: 32, rescue: true, portal: true, both: true, hits: [{ from: 20, to: 23, x: 0, y: 0.95, r: 0.95 }], damage: 9, base: 8, grow: 14, angle: 60 },
  mirror:        { length: 38, counter: { from: 5, to: 26 } },
  // Uncle Poop's specials
  burrito:         { length: 46, shoot: 18 },
  knuckleSandwich: { length: 54, once: true, dash: { from: 18, to: 28, speed: 11.5 }, hits: [{ from: 18, to: 28, x: 1.05, y: 0.95, r: 0.6 }], damage: 14, base: 10, grow: 19, angle: 40 },
  fartRocket:      { length: 48, rescue: true, both: true, rise: { at: 8, speed: 17 }, hits: [{ from: 8, to: 18, x: 0, y: 0.3, r: 0.85 }], damage: 7, base: 8, grow: 10, angle: 70 },
  eggCrack:        { length: 44, hits: [{ from: 14, to: 18, x: 1.0, y: 1.3, r: 0.6 }], damage: 7, base: 5, grow: 4, angle: 55, mix: 150 },
  // Poopiest's specials
  cornThrow:   { length: 44, shoot: 17 },
  bellySlide:  { length: 56, once: true, dash: { from: 14, to: 32, speed: 10.5 }, hits: [{ from: 14, to: 32, x: 0.7, y: 0.45, r: 0.62 }], damage: 11, base: 9, grow: 14, angle: 48 },
  stinkGeyser: { length: 52, rescue: true, both: true, rise: { at: 10, speed: 17.5 }, hits: [{ from: 10, to: 22, x: 0, y: 0.2, r: 0.75 }, { from: 10, to: 22, x: 0, y: -0.9, r: 0.6 }], damage: 9, base: 9, grow: 12, angle: 80 },
  stinkSlam:   { length: 90, both: true, slam: { at: 9, up: 11.5, dropAt: 27, down: 21 }, hits: [{ from: 27, to: 90, x: 0, y: 0.2, r: 0.72 }], damage: 11, base: 8, grow: 14, angle: 60 },
  // Pooperton's specials
  cornLob:       { length: 42, shoot: 15 },
  canePoke:      { length: 38, hits: [1.2, 1.9, 2.5].map(x => ({ from: 12, to: 16, x, y: 1.0, r: 0.32 })), damage: 9, base: 8.5, grow: 15, angle: 36 },
  hatCopter:     { length: 62, rescue: true, copter: { from: 8, to: 52, speed: 6 }, hits: [{ from: 8, to: 48, x: 0, y: 2.25, r: 0.55 }], damage: 6, base: 8, grow: 9, angle: 80 },
  bounceBarrage: { length: 110, both: true, bounce: { at: 8, hops: 3, up: 10.5, speed: 5.5 }, hits: [{ from: 10, to: 110, x: 0, y: 0.3, r: 0.7 }], damage: 6, base: 8, grow: 8, angle: 65 },
  // Redy's specials
  rainbowBomb:  { length: 40, shoot: 14 },
  slingshot:    { length: 52, once: true, dash: { from: 20, to: 30, speed: 17 }, hits: [{ from: 20, to: 31, x: 0.4, y: 0.62, r: 0.55 }], damage: 12, base: 9, grow: 17, angle: 40 },
  puffUp:       { length: 82, rescue: true, copter: { from: 10, to: 72, speed: 4.6 } },
  squishShield: { length: 40, counter: { from: 4, to: 24 } },
  // Baby Bear's specials
  honeyBlob:   { length: 38, shoot: 13 },
  tumbleRoll:  { length: 50, once: true, dash: { from: 8, to: 30, speed: 11.5 }, hits: [{ from: 8, to: 30, x: 0.2, y: 0.5, r: 0.5 }], damage: 8, base: 8, grow: 12, angle: 58 },
  beeLift:     { length: 66, rescue: true, copter: { from: 9, to: 56, speed: 6.2 }, hits: [{ from: 9, to: 50, x: 0, y: 1.5, r: 0.45 }], damage: 5, base: 8, grow: 8, angle: 80 },
  plantFlower: { length: 34, shoot: 14 },
  // Uncle Ed's specials
  soapThrow:   { length: 40, shoot: 14 },
  blenderDash: { length: 58, once: true, dash: { from: 16, to: 34, speed: 11.5 }, hits: [{ from: 16, to: 34, x: 0.9, y: 1.1, r: 0.5 }], damage: 11, base: 9, grow: 15, angle: 50 },
  swirlPortal: { length: 34, rescue: true, portal: true, both: true, hits: [{ from: 7, to: 10, x: 0, y: 1.0, r: 1.0 }], damage: 9, base: 8, grow: 13, angle: 62 },
  sneakySwap:  { length: 44, once: true, swap: 18 },
  // Otis's specials
  bark:           { length: 42, shoot: 14 },
  chargingTackle: { length: 58, once: true, tough: 17, dash: { from: 15, to: 33, speed: 12 }, hits: [{ from: 15, to: 33, x: 0.85, y: 0.8, r: 0.6 }], damage: 12, base: 9, grow: 16, angle: 42 },
  superLeap:      { length: 50, rescue: true, rise: { at: 9, speed: 17.5, across: 7 }, hits: [{ from: 9, to: 22, x: 0.5, y: 1.0, r: 0.7 }], damage: 8, base: 9, grow: 11, angle: 70 },
  bigLick:        { length: 44, heal: 4, hits: [1.2, 1.9].map(x => ({ from: 13, to: 19, x, y: 1.0, r: 0.42 })), damage: 8, base: 8, grow: 11, angle: 74 },
  // Daisy's specials
  howlWave:  { length: 46, shoot: 17 },
  lickChase: { length: 64, once: true, dash: { from: 10, to: 42, speed: 11, steer: true }, hits: [{ from: 10, to: 42, x: 0.8, y: 0.8, r: 0.5 }], damage: 8, base: 8, grow: 11, angle: 66 },
  earCopter: { length: 70, rescue: true, both: true, copter: { from: 8, to: 60, speed: 5.4, across: 6.8 }, hits: [{ from: 9, to: 54, x: 0.45, y: 1.35, r: 0.4 }, { from: 9, to: 54, x: -0.45, y: 1.35, r: 0.4 }], damage: 6, base: 8, grow: 8, angle: 70 },
  digPop:    { length: 84, ground: true, both: true, dig: { down: 15, up: 54, speed: 6.5 }, hits: [{ from: 54, to: 62, x: 0, y: 0.7, r: 0.85 }], damage: 11, base: 10, grow: 14, angle: 80 }
};
const SWAP_REACH = 7, SWAP_WAIT = 300;       // how far a Sneaky Swap works, and frames between them
// Some fighters have their own version of the basic attacks
const OWN_MOVES = {
  // Slow and heavy: fists, belly bumps and headbutts
  unclePoop: {
    jab1:  { length: 29, next: "jab2", nextAt: 13, hits: [{ from: 8, to: 11, x: 1.2, y: 1.0, r: 0.45 }], damage: 3, base: 3.5, grow: 2, angle: 35 },
    jab2:  { length: 30, next: "jab3", nextAt: 14, hits: [{ from: 8, to: 11, x: 1.2, y: 1.0, r: 0.45 }], damage: 3, base: 3.5, grow: 2, angle: 35 },
    jab3:  { length: 45, hits: [{ from: 11, to: 15, x: 0.85, y: 0.9, r: 0.72 }], damage: 5, base: 9.5, grow: 11, angle: 40 },
    side:  { length: 47, charge: 10, hits: [{ from: 18, to: 23, x: 1.4, y: 0.95, r: 0.6 }], damage: 12, base: 9, grow: 18, angle: 38, full: { damage: 24, base: 13, grow: 31 } },
    up:    { length: 43, charge: 7, hits: [{ from: 14, to: 20, x: 0.05, y: 2.2, r: 0.8 }], damage: 10, base: 11, grow: 17, angle: 87, full: { damage: 20, base: 13, grow: 29 } },
    down:  { length: 42, charge: 6, both: true, hits: [{ from: 13, to: 19, x: 0.95, y: 0.35, r: 0.5 }, { from: 13, to: 19, x: -0.95, y: 0.35, r: 0.5 }], damage: 9, base: 9, grow: 13, angle: 32, full: { damage: 18, base: 12, grow: 26 } },
    airNeutral: { length: 43, air: true, both: true, hits: [{ from: 10, to: 23, x: 0, y: 0.95, r: 1.05 }], damage: 9, base: 7, grow: 13, angle: 45 },
    airSide:    { length: 45, air: true, hits: [{ from: 14, to: 19, x: 1.15, y: 1.0, r: 0.6 }], damage: 13, base: 8, grow: 19, angle: 38 },
    airUp:      { length: 39, air: true, hits: [{ from: 10, to: 16, x: 0.05, y: 2.1, r: 0.75 }], damage: 10, base: 8.5, grow: 16, angle: 84 },
    airDown:    { length: 51, air: true, hits: [{ from: 17, to: 29, x: 0, y: 0.05, r: 0.68 }], damage: 13, base: 8, grow: 17, angle: -78 }
  }
};
const PORTAL_DISTANCE = 4.4;
// His brothers fight like him, a bit bigger and slower or smaller and quicker
function likeUnclePoop(size, slower, damage) {
  const copy = {};
  for (const [name, move] of Object.entries(OWN_MOVES.unclePoop)) {
    const stronger = m => ({ damage: Math.round(m.damage * damage * 10) / 10 });
    copy[name] = Object.assign({}, move, stronger(move), { length: move.length + slower * 2,
      hits: move.hits.map(h => ({ from: h.from + slower, to: h.to + slower, x: h.x * size, y: h.y * size, r: h.r * size })) });
    if (move.full) copy[name].full = Object.assign({}, move.full, stronger(move.full));
    if (move.nextAt) copy[name].nextAt = move.nextAt + slower;
  }
  return copy;
}
OWN_MOVES.poopiest = likeUnclePoop(1.08, 1, 1.08);
OWN_MOVES.pooperton = likeUnclePoop(1.0, -3, 1.0);
// Redy fights like the kids, but lower to the ground (and her limbs stretch, so she reaches just as far)
OWN_MOVES.redy = {};
for (const name of ["jab1", "jab2", "jab3", "side", "up", "down", "airNeutral", "airSide", "airUp", "airDown"])
  OWN_MOVES.redy[name] = Object.assign({}, MOVES[name], { hits: MOVES[name].hits.map(h => Object.assign({}, h, { y: h.y * 0.76 })) });
// Baby Bear is quick, but those are very short arms
OWN_MOVES.babyBear = {};
for (const name in OWN_MOVES.redy) {
  const move = MOVES[name];
  OWN_MOVES.babyBear[name] = Object.assign({}, move, { length: move.length - 3, hits: move.hits.map(h => Object.assign({}, h, { from: Math.max(3, h.from - 1), x: h.x * 0.86, y: h.y * 0.66 })) });
}
// slower = extra frames before each hit.
// The dogs bite, swipe and headbutt. Their heads are out in front, so they reach farther
function likeADog(size, slower, damage) {
  const copy = {};
  for (const name in OWN_MOVES.redy) {
    const move = MOVES[name], reach = ["jab1", "jab2", "jab3", "side", "airSide"].includes(name) ? 0.18 : 0, stronger = m => ({ damage: Math.round(m.damage * damage * 10) / 10 });
    copy[name] = Object.assign({}, move, stronger(move), { length: move.length + slower * 2, hits: move.hits.map(h => ({ from: h.from + slower, to: h.to + slower, x: h.x * size + reach, y: h.y * 0.8 * size, r: h.r * size })) });
    if (move.full) copy[name].full = Object.assign({}, move.full, stronger(move.full));
    if (move.nextAt) copy[name].nextAt = move.nextAt + slower;
  }
  return copy;
}
OWN_MOVES.otis = likeADog(1.08, 5, 1.08);
OWN_MOVES.daisy = likeADog(0.95, 0, 0.95);
// Throws: grab someone, then pick a direction. Attack tickles them instead.
const THROWS = {
  forward: { damage: 8, base: 10, grow: 12, angle: 40 },
  back:    { damage: 9, base: 10, grow: 15, angle: 42 },
  up:      { damage: 7, base: 11, grow: 13, angle: 86 },
  down:    { damage: 6, base: 9,  grow: 4,  angle: 72 }      // weak, but sets up another hit
};
const SHOTS = {
  glueBomb:   { vx: 9.5, vy: 3.4, fall: 13, r: 0.24, life: 180, damage: 6, base: 5, grow: 5, angle: 55 },
  arcaneBolt: { vx: 12,  vy: 0,   fall: 0,  r: 0.26, life: 45,  damage: 6, base: 5.5, grow: 5, angle: 30 },
  // Drops, then waits on the floor for someone to step in it
  glueTrap:   { vx: 1.5, vy: 2,   fall: 26, r: 0.5,  life: 480, damage: 3, stick: 34 },
  // Wraps you up! Wiggle to get out
  burrito:    { vx: 8.5, vy: 4.6, fall: 12, r: 0.3, life: 180, damage: 5, base: 5, grow: 5, angle: 45, wrap: 80 },
  cornThrow:  { vx: 10.5, vy: 0,  fall: 0,  r: 0.27, life: 50,  damage: 7, base: 6, grow: 6, angle: 35 },
  // Three at once. fan = [sideways, up] for each
  cornLob:    { vx: 0,   vy: 0,   fall: 20, r: 0.23, life: 150, damage: 4, base: 5, grow: 5, angle: 60, fan: [[3.2, 9.5], [5.6, 8.6], [8, 7.4]] },
  // Rolls along the floor until it runs out of floor. Jump it!
  stinkWave:  { vx: 7,   vy: 0,   fall: 0,  r: 0.3,  life: 42,  damage: 6, base: 8, grow: 7, angle: 70, wave: true },
  // Bursts into a forcefield. Stand in it and it hurts every few frames, so get out!
  rainbowBomb: { vx: 7.5, vy: 5, fall: 18, r: 0.24, life: 70, field: { r: 1.25, life: 110, every: 11, damage: 1.7 } },
  honeyBlob:   { vx: 8.5, vy: 4, fall: 13, r: 0.27, life: 180, damage: 5, base: 4, grow: 4, angle: 50, slow: 150 },
  // Waits like a glue trap, then springs up under whoever steps on it. Baby Bear can bounce on it too!
  plantFlower: { vx: 0.8, vy: 2, fall: 26, r: 0.55, life: 540, damage: 8, base: 16, grow: 9, angle: 86, spring: 17 },
  // Soap flies, lands, and keeps sliding
  soapThrow:   { vx: 9.5, vy: 3, fall: 14, r: 0.24, life: 100, damage: 6, base: 6, grow: 6, angle: 65, slide: true },
  // WOOF! A short, loud one that leaves you dizzy for a moment
  bark:       { vx: 11,  vy: 0,   fall: 0,  r: 0.42, life: 22,  damage: 5, base: 6, grow: 5, angle: 40, daze: 48 },
  // Items you throw or shoot
  itemSoap:   { vx: 13,  vy: 2.6, fall: 14, r: 0.32, life: 110, damage: 13, base: 10, grow: 12, angle: 60, slide: true },
  itemCorn:   { vx: 15,  vy: 0.8, fall: 3,  r: 0.18, life: 40,  damage: 3,  base: 5, grow: 3, angle: 35 },
  // Awooo! Slow, but it gets bigger as it goes
  howlWave:   { vx: 7,   vy: 0,   fall: 0,  r: 0.26, life: 72,  damage: 7, base: 6.5, grow: 7, angle: 45, widen: 0.008 }
};
const INPUTS = ["left", "right", "up", "down", "jump", "attack", "special", "shield"];
const limit = (v, low, high) => Math.min(high, Math.max(low, v));
const toward = (v, goal, by) => v < goal ? Math.min(goal, v + by) : Math.max(goal, v - by);


// ----- Part 3. One fighter -----
// state is what they're busy doing:
//   free, squat (about to jump), attack, land, shield, roll, spotDodge, airDodge,
//   hurt, down (knocked flat), dizzy (shield broke), ledge, climb, gone (out), entry (coming back),
//   grab (reaching), holding, throw, held (someone's got you), stuck (in glue), wrapped (in a burrito), helpless (after a rescue move)
class Fighter {
  constructor(match, index, kind, x, facing) {
    Object.assign(this, { match, place: match.stage, index, kind, stats: KINDS[kind], x, y: 0, facing, lives: LIVES, percent: 0, kos: 0, falls: 0 });
    this.reset();
  }
  reset() {
    Object.assign(this, { vx: 0, vy: 0, kx: 0, ky: 0, grounded: this.y === 0, platform: null, state: "free", time: 0, move: null, moveTime: 0,
      charge: 0, freeze: 0, stun: 0, safe: 0, shield: SHIELD_FULL, airJump: true, airDodges: 1, hoverLeft: this.stats.hover, hovering: false,
      ledgeWait: 0, dropThrough: 0, downHeld: 0, fastFall: false, already: [], tumbling: false, flips: 0, rollWay: 0, side: 1, cheering: false,
      onceUsed: false, vanished: false, holdLeft: 0, throwName: null, grabSafe: 0, glueSafe: 0, wrapSafe: 0, mixed: 0, hopsLeft: 0, slowed: 0, swapWait: 0, dizzyFor: 140, dazeSafe: 0, turned: false, item: null });
    this.last = this.last || {}; this.buffer = {};
  }
  moveInfo(name) { const own = OWN_MOVES[this.kind]; return own && own[name] || MOVES[name]; }
  go(state) { this.state = state; this.time = 0; if (state !== "attack") this.move = null; }
  tell(type, more) { this.match.events.push(Object.assign({ type, who: this.index, x: this.x, y: this.y }, more)); }
  pressed(button) { if (this.buffer[button] > 0) { this.buffer[button] = 0; return true; } return false; }

  step(input) {
    if (this.mixed > 0) { this.mixed--; input = Object.assign({}, input, { left: input.right, right: input.left }); }   // egg on your face
    for (const button of INPUTS) {
      if (input[button] && !this.last[button]) this.buffer[button] = BUFFER;
      else if (this.buffer[button] > 0 && !this.freeze) this.buffer[button]--;
      this.last[button] = !!input[button];
    }
    if (this.freeze > 0) { this.freeze--; return; }     // that crunchy pause when a hit lands
    this.time++;
    if (this.safe > 0) this.safe--;
    if (this.ledgeWait > 0) this.ledgeWait--;
    if (this.dropThrough > 0) this.dropThrough--;
    if (this.grabSafe > 0) this.grabSafe--;
    if (this.glueSafe > 0) this.glueSafe--;
    if (this.wrapSafe > 0) this.wrapSafe--;
    if (this.slowed > 0) this.slowed--;
    if (this.swapWait > 0) this.swapWait--;
    if (this.dazeSafe > 0) this.dazeSafe--;
    if (this.state !== "shield") this.shield = Math.min(SHIELD_FULL, this.shield + SHIELD_HEAL);
    this.downHeld = input.down ? this.downHeld + 1 : 0;
    this.hovering = false;
    const way = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    this["do_" + this.state](input, way);
    if (!["gone", "entry", "ledge", "climb", "held"].includes(this.state)) this.travel(input);
  }

  pace() { return this.slowed > 0 ? 0.5 : 1; }         // honey on your feet

  // ----- What each state does -----
  do_free(input, way) {
    if (this.grounded) {
      if (way) this.facing = way;
      this.vx = toward(this.vx, way * this.stats.run * this.pace(), (way ? GROUND_ACCEL : STOPPING) * FRAME);
      if (this.pressed("special")) return this.startSpecial(input, way);
      if (input.shield && this.pressed("attack")) return this.startGrab();
      if (this.pressed("attack")) return this.startMove(input.up ? "up" : input.down ? "down" : this.item ? ITEMS[this.item.type].move : way ? "side" : "jab1");
      if (input.shield && this.shield > 8) return this.go("shield");
      if (this.wantsJump()) return this.go("squat");
      if (this.platform && this.downHeld > 6) { this.dropThrough = 14; this.grounded = false; this.platform = null; this.vy = -2; }
    } else {
      this.drift(way);
      if (this.pressed("special") && this.startSpecial(input, way)) return;
      if (this.pressed("attack")) {
        if (way) this.facing = way;
        return this.startMove(input.up ? "airUp" : input.down ? "airDown" : this.item ? ITEMS[this.item.type].move : way ? "airSide" : "airNeutral");
      }
      if (this.pressed("shield") && this.airDodges > 0) {
        this.airDodges--; this.vx = way * 8.5; this.vy = input.up ? 7.5 : input.down ? -7 : 1.5; this.fastFall = false;
        this.tell("dodge"); return this.go("airDodge");
      }
      if (this.airJump && this.wantsJump()) {
        this.airJump = false; this.vy = this.stats.doubleJump * (this.slowed ? 0.8 : 1); this.fastFall = false; this.flips++;
        this.vx = way ? way * this.stats.air : this.vx * 0.5; if (way) this.facing = way;
        this.buffer.up = this.buffer.jump = 0;
        this.tell("doubleJump");
      }
      // Phoenix levitates: keep holding jump on the way down
      if (this.hoverLeft > 0 && !this.airJump && this.vy < 0.5 && (input.jump || input.up)) {
        this.hoverLeft--; this.hovering = true; this.vy = Math.max(this.vy, -0.4) + GRAVITY * FRAME; this.fastFall = false;
      }
      if (input.down && this.downHeld === 1 && this.vy < 3) this.fastFall = true;
      this.tryLedge(input);
    }
  }
  wantsJump() { const jump = this.pressed("jump"), up = this.pressed("up"); return jump || up; }
  drift(way, amount = 1) {
    if (way) this.vx = toward(this.vx, way * this.stats.air * this.pace(), AIR_ACCEL * amount * FRAME);
    else this.vx = toward(this.vx, 0, 7 * FRAME);
  }
  do_squat(input, way) {
    // Up jumps, but up + attack together should be the up attack
    if (input.up && this.pressed("attack")) return this.startMove("up");
    if (input.up && this.pressed("special")) return this.startSpecial(input, way);
    this.vx = toward(this.vx, way * this.stats.run * this.pace(), 20 * FRAME);
    if (this.time < 4) return;
    this.grounded = false; this.platform = null;
    this.vy = (input.jump || input.up ? JUMP_SPEED : SHORT_HOP_SPEED) * (this.slowed ? 0.8 : 1);
    this.vx = limit(this.vx, -this.stats.air, this.stats.air);
    this.tell("jump"); this.go("free");
  }
  startMove(name) {
    this.go("attack"); this.move = name; this.moveTime = 0; this.charge = 0; this.already = []; this.turned = false;
    this.tell("swing", { move: name });
  }
  startSpecial(input, way) {
    const name = this.stats.specials[input.up ? "up" : input.down ? "down" : way ? "side" : "neutral"];
    if (this.moveInfo(name).ground && !this.grounded) return false;      // can't dig a hole in the sky
    if (this.moveInfo(name).once && !this.grounded) { if (this.onceUsed) return false; this.onceUsed = true; }
    if (way) this.facing = way;
    this.buffer.up = this.buffer.jump = 0; this.fastFall = false;
    this.startMove(name);
    return true;
  }
  float() { this.vy = GRAVITY * FRAME; }              // cancels gravity for one frame
  do_attack(input, way) {
    const move = this.moveInfo(this.move);
    if (this.grounded) this.vx = toward(this.vx, 0, 34 * FRAME);
    else if (!move.rescue && !move.once) this.drift(way, 0.75);
    if (move.charge && this.moveTime === move.charge && input.attack && this.charge < CHARGE_FRAMES) {
      this.charge++;
      if (this.charge === 14) this.tell("charging");
      return;
    }
    this.moveTime++;
    if (move.charge && this.moveTime === move.charge + 1 && this.charge > 6) this.vx += this.facing * (this.move === "side" ? 4 : 0);
    if (move.shoot === this.moveTime) this.match.shoot(this);
    if (move.dash) this.doDash(move.dash, way);
    if (move.rise) this.doRise(move.rise, way);
    if (move.copter) this.doCopter(move.copter, way);
    if (move.slam) this.doSlam(move.slam, way);
    if (move.bounce) this.doBounce(move.bounce, way);
    if (move.portal) this.doPortal(input, way);
    if (move.swap) this.doSwap(move.swap);
    if (move.dig) this.doDig(move.dig, way);
    if (move.counter && !this.grounded && this.moveTime < move.counter.to) this.vy = Math.max(this.vy, -3);
    if (move.rescue && !this.grounded && this.moveTime > 12 && this.tryLedge(input, true)) return;
    if (move.next && this.moveTime >= move.nextAt && this.pressed("attack")) {
      if (way && way !== this.facing) this.facing = way;
      this.startMove(move.next); this.vx = this.facing * 2.6; return;
    }
    if (this.moveTime >= move.length) this.go(move.rescue && !this.grounded ? "helpless" : "free");
  }
  doDash({ from, to, speed, steer }, way) {
    if (steer && way === -this.facing && !this.turned && this.moveTime > from + 4 && this.moveTime < to) { this.facing = way; this.turned = true; this.tell("skid"); }
    if (this.moveTime < from) { if (!this.grounded) { this.vx *= 0.8; this.float(); } }
    else if (this.moveTime <= to) { this.vx = this.facing * speed; if (!this.grounded) this.float(); }
    else if (this.moveTime === to + 1) this.vx = this.facing * 4;
  }
  doRise({ at, speed, across = 5 }, way) {
    if (this.moveTime < at) { this.vx *= 0.8; if (!this.grounded) this.float(); }
    if (this.moveTime === at) { this.grounded = false; this.platform = null; this.vy = speed; this.vx = way * (across - 1); }
    if (this.moveTime > at) this.vx = toward(this.vx, way * across, 20 * FRAME);
  }
  doCopter({ from, to, speed, across = 5.2 }, way) {
    if (this.moveTime < from) { this.vx *= 0.8; if (!this.grounded) this.float(); return; }
    if (this.moveTime > to) return;
    this.grounded = false; this.platform = null;
    this.vy = speed + GRAVITY * FRAME; this.vx = toward(this.vx, way * across, 24 * FRAME);
  }
  doSlam({ at, up, dropAt, down }, way) {
    if (this.moveTime < at) { this.vx *= 0.8; if (!this.grounded) this.float(); return; }
    if (this.moveTime === at) { this.vy = this.grounded ? up : up * 0.6; this.grounded = false; this.platform = null; }
    if (this.moveTime < dropAt) this.vx = toward(this.vx, way * 4.5, 24 * FRAME);
    else { this.vx *= 0.85; this.vy = -down; }
  }
  doBounce({ at, hops, up, speed }, way) {
    if (this.moveTime < at) { this.vx *= 0.8; if (!this.grounded) this.float(); return; }
    if (this.moveTime === at) { this.hopsLeft = hops - 1; this.hop(up); }
    this.vx = toward(this.vx, (way || this.facing * 0.7) * speed, 26 * FRAME);
  }
  hop(up) { this.grounded = false; this.platform = null; this.vy = up; this.already = []; this.tell("boing"); }
  doPortal(input, way) {
    const t = this.moveTime;
    if (t <= 20) { this.vx = 0; if (!this.grounded) this.float(); }
    if (t === 10) { this.vanished = true; this.safe = Math.max(this.safe, 11); this.tell("portalIn"); }
    if (t === 18) {
      // Step through in small hops, so the island still gets in the way
      const up = (input.up ? 1 : 0) - (input.down ? 1 : 0), dx = way, dy = up || (way ? 0 : 1), size = Math.hypot(dx, dy);
      this.grounded = false; this.platform = null;
      for (let i = 0; i < 22; i++) {
        const oldY = this.y;
        this.x += dx / size * PORTAL_DISTANCE / 22; this.y += dy / size * PORTAL_DISTANCE / 22;
        if (oldY >= 0 && this.y <= 0 && Math.abs(this.x) <= this.place.half) this.y = 0; else this.bumpIsland();
      }
      if (this.y === 0 && Math.abs(this.x) <= this.place.half) { this.vy = 0; this.touchDown(0, null); }
    }
    if (t === 19) { this.vanished = false; this.tell("portalOut"); }
  }
  doDig({ down, up, speed }, way) {
    const t = this.moveTime;
    if (t === down) { this.vanished = true; this.tell("dig"); }
    if (t >= down && t < up) {
      this.vx = way * speed; if (way) this.facing = way;
      if (t > down + 8 && ["special", "jump", "attack"].some(b => this.pressed(b))) this.moveTime = up - 1;     // pop up early
    }
    if (t === up) { this.vanished = false; this.grounded = false; this.platform = null; this.vy = 12.5; this.vx = 0; this.tell("popUp"); }
  }
  doSwap(at) {
    if (!this.grounded && this.moveTime < at) { this.vx *= 0.8; this.float(); }
    if (this.moveTime !== at) return;
    const foe = this.other(), busy = ["gone", "entry", "held", "holding", "throw", "ledge", "climb", "shield"].includes(foe.state);
    if (busy || foe.safe || foe.vanished || this.swapWait || Math.hypot(foe.x - this.x, foe.y - this.y) > SWAP_REACH) return this.tell("fizzle");
    for (const spot of ["x", "y", "grounded", "platform"]) [this[spot], foe[spot]] = [foe[spot], this[spot]];
    this.vx = this.vy = foe.vx = foe.vy = foe.kx = foe.ky = 0;
    this.swapWait = SWAP_WAIT; this.facing = Math.sign(foe.x - this.x) || this.facing;
    foe.tumbling = false; foe.go("hurt"); foe.stun = 18;           // huh? where am I?
    this.tell("swap"); foe.tell("swap");
  }
  do_helpless(input, way) {
    this.drift(way, 0.8);
    if (input.down && this.downHeld === 1) this.fastFall = true;
    this.tryLedge(input);
  }
  do_stuck() {
    this.vx = 0; this.stun--;
    if (["left", "right", "up", "down", "jump", "attack"].some(b => this.pressed(b))) this.stun -= 2;    // wiggle!
    if (this.stun <= 0) { this.stun = 0; this.glueSafe = 90; this.go("free"); }
  }

  do_wrapped(input, way) {               // you can only hop, slowly
    this.stun--;
    if (["left", "right", "attack", "special"].some(b => this.pressed(b))) this.stun -= 4;
    if (this.grounded) {
      this.vx = 0;
      if (this.wantsJump() || (way && this.time % 14 === 0)) { this.grounded = false; this.platform = null; this.vy = 6.5; this.vx = way * 3; }
    }
    if (this.stun <= 0) { this.stun = 0; this.wrapSafe = 150; this.tell("unwrap"); this.go("free"); }
  }

  // ----- Grabbing and throwing -----
  // Shield + attack. It goes right through shields.
  startGrab() { this.vx *= 0.6; this.go("grab"); this.tell("reach"); }
  do_grab() { this.vx = toward(this.vx, 0, 30 * FRAME); if (this.time >= 34) this.go("free"); }     // the reaching is in checkGrabs
  other() { return this.match.fighters[1 - this.index]; }
  do_holding(input, way) {
    const foe = this.other(); this.vx = 0;
    if (foe.state !== "held") return this.go("free");
    if (--this.holdLeft <= 0) return this.letGo(foe);
    if (this.time < 12) return;
    if (this.pressed("attack")) {
      this.time = 0; foe.percent = Math.min(999, foe.percent + 1.5); this.tell("tickle", { target: foe.index }); return;
    }
    const name = way ? (way === this.facing ? "forward" : "back") : input.up ? "up" : input.down ? "down" : null;
    if (name) { this.throwName = name; this.go("throw"); }
  }
  letGo(foe) {
    this.go("free"); this.vx = -this.facing * 5; this.grabSafe = foe.grabSafe = 50;
    foe.go("free"); foe.grounded = false; foe.platform = null; foe.vy = 6; foe.vx = this.facing * 5;
    foe.tell("escape");
  }
  do_throw() {
    const foe = this.other(); this.vx = 0;
    if (this.time === 5 && this.throwName === "back") this.facing = -this.facing;
    if (this.time < 10 && foe.state !== "held") return this.go("free");
    if (this.time === 10) {
      const t = THROWS[this.throwName], power = this.stats.power;
      foe.safe = 0; foe.grabSafe = 50;
      takeHit(this.match, this, foe, { damage: t.damage, base: t.base, grow: t.grow * power, angle: t.angle }, this.facing, { x: foe.x, y: foe.y + 1 });
      this.tell("throw", { name: this.throwName });
    }
    if (this.time >= 26) this.go("free");
  }
  do_held() {
    const by = this.other();
    if (by.state !== "holding" && !(by.state === "throw" && by.time <= 10)) { this.grounded = false; this.grabSafe = 50; return this.go("free"); }
    if (by.state === "holding") for (const b of INPUTS) if (this.pressed(b)) by.holdLeft -= 7;          // mash to get away
    const lift = by.state === "throw" && by.throwName === "up" ? by.time * 0.07 : 0;
    this.x = by.x + by.facing * (this.stats.wide + by.stats.wide - 0.08); this.y = by.y + 0.12 + lift; this.facing = -by.facing;
    this.vx = this.vy = this.kx = this.ky = 0;
  }
  do_land(input) { this.vx = toward(this.vx, 0, STOPPING * FRAME); if (this.time >= this.landing) this.go("free"); }
  do_shield(input, way) {
    this.vx = toward(this.vx, 0, STOPPING * FRAME);
    this.shield -= SHIELD_DRAIN;
    if (this.shield <= 0) return this.breakShield();
    if (this.stun > 0) { this.stun--; return; }        // still shaking from a blocked hit
    if (this.pressed("attack")) return this.startGrab();
    if (this.pressed("left") || this.pressed("right")) { this.rollWay = way || this.facing; this.tell("dodge"); return this.go("roll"); }
    if (this.pressed("down")) { this.tell("dodge"); return this.go("spotDodge"); }
    if (this.wantsJump()) return this.go("squat");
    if (!input.shield && this.time > 5) this.go("free");
  }
  breakShield() { this.shield = SHIELD_FULL * 0.6; this.vx = 0; this.stun = 0; this.dizzyFor = 140; this.tell("shieldBreak"); this.go("dizzy"); }
  do_dizzy() { this.vx = toward(this.vx, 0, STOPPING * FRAME); if (this.time > this.dizzyFor) this.go("free"); }
  do_roll() {
    this.vx = this.rollWay * (this.time < 20 ? 9 : 2);
    if (this.time === 3) this.safe = Math.max(this.safe, 16);
    if (this.time >= 28) { this.facing = -this.rollWay; this.vx = 0; this.go("free"); }
  }
  do_spotDodge() {
    this.vx = 0;
    if (this.time === 3) this.safe = Math.max(this.safe, 16);
    if (this.time >= 25) this.go("free");
  }
  do_airDodge() {
    this.vx *= 0.94;
    if (this.time === 2) this.safe = Math.max(this.safe, 20);
    if (this.time >= 32) this.go("free");
  }
  do_hurt(input, way) {
    this.vx = toward(this.vx, way * 3.2, 9 * FRAME);   // lean away from danger a little
    if (--this.stun > 0) return;
    this.stun = 0; this.go("free");
  }
  do_down(input, way) {
    this.vx = toward(this.vx, 0, 22 * FRAME);
    if (this.time > 16 && (way || input.up || input.jump || input.attack || input.shield || this.time > 50)) {
      this.tumbling = false; this.safe = Math.max(this.safe, 18);
      if (way) { this.rollWay = way; return this.go("roll"); }
      this.landing = 10; this.go("land");
    }
  }

  // ----- Ledges -----
  tryLedge(input, rising) {
    if ((this.vy > 0 && !rising) || this.ledgeWait > 0 || input.down) return;
    const side = Math.sign(this.x), out = Math.abs(this.x) - this.place.half;
    if (out < 0 || out > 0.95 || this.y > -0.5 || this.y < -2.3) return;
    if (this.match.fighters.some(f => f !== this && ["ledge", "climb"].includes(f.state) && f.side === side)) return;
    this.side = side; this.facing = -side; this.vx = this.vy = this.kx = this.ky = 0;
    this.x = side * (this.place.half + 0.46); this.y = -1.5;
    this.safe = Math.max(this.safe, 30); this.airJump = true; this.airDodges = 1; this.hoverLeft = this.stats.hover; this.fastFall = false; this.onceUsed = false;
    this.buffer = {};
    this.tell("ledge"); this.go("ledge");
    return true;
  }
  do_ledge(input, way) {
    if (this.time < 8) return;
    if (this.pressed("jump")) { this.ledgeWait = 25; this.vy = JUMP_SPEED * 1.05; this.vx = -this.side * 1.5; this.tell("jump"); return this.go("free"); }
    if (this.pressed("up") || this.pressed("attack") || this.pressed("shield") || (way === -this.side && this.time > 12)) {
      this.safe = Math.max(this.safe, 22); return this.go("climb");
    }
    if (this.pressed("down") || way === this.side || this.time > 240) { this.ledgeWait = 35; this.vy = -1; this.go("free"); }
  }
  do_climb() {
    const t = Math.min(1, this.time / 20), edge = this.side * this.place.half;
    this.y = -1.5 + 1.5 * Math.min(1, t * 1.5);
    this.x = this.side * (this.place.half + 0.46) + (edge - this.side * 0.75 - this.side * (this.place.half + 0.46)) * Math.max(0, t * 1.6 - 0.6);
    if (t >= 1) { this.y = 0; this.grounded = true; this.platform = null; this.go("free"); }
  }

  // ----- Out, and coming back -----
  do_gone() {
    if (this.time < 75 || (this.lives <= 0 && !this.match.endless)) return;
    const kept = { percent: 0, x: this.index ? 2 : -2, y: 7.2 };
    Object.assign(this, kept); this.reset(); this.grounded = false; this.facing = this.index ? -1 : 1;
    this.go("entry"); this.safe = 260; this.tell("return");
  }
  do_entry(input) {
    this.y = 7.2 - Math.min(1, this.time / 40) * 0.6;
    if (this.time > 40 && (INPUTS.some(b => input[b]) || this.time > 170)) { this.safe = 100; this.vy = 0; this.go("free"); }
  }

  // ----- Moving, landing and bumping into the island -----
  travel(input) {
    if (!this.grounded) {
      const slamming = this.state === "attack" && this.moveInfo(this.move).slam;
      const fall = this.stats.fall || 1, falling = this.fastFall || slamming ? FAST_FALL_SPEED : FALL_SPEED * fall;
      const pull = this.state === "hurt" ? 24 : this.state === "airDodge" ? 14 : this.state === "free" || this.state === "helpless" ? GRAVITY * fall : GRAVITY;
      this.vy = Math.max(this.vy - pull * FRAME, -falling);
      if (this.fastFall && this.vy < 0) this.vy = -FAST_FALL_SPEED;
    }
    const launch = Math.hypot(this.kx, this.ky);
    if (launch > 0) {
      const slower = Math.max(0, launch - LAUNCH_SLOWDOWN * (this.grounded ? 2 : 1) * FRAME) / launch;
      this.kx *= slower; this.ky *= slower;
    }
    const oldY = this.y, oldX = this.x;
    this.x += (this.vx + this.kx) * FRAME;
    if (this.grounded) {
      // Careful moves stop at the edge. Running and getting hit don't.
      const middle = this.platform ? this.platform.x : 0, half = this.platform ? this.platform.half : this.place.half;
      if (Math.abs(this.x - middle) > half) {
        if (["free", "hurt", "squat", "stuck", "wrapped"].includes(this.state)) { this.grounded = false; this.platform = null; this.vy = 0; if (this.state === "squat" || this.state === "stuck") this.go("free"); }
        else { this.x = limit(this.x, middle - half, middle + half); this.vx = this.kx = 0; }
      }
      return;
    }
    this.y += (this.vy + this.ky) * FRAME;
    if (this.vy + this.ky <= 0) {
      if (oldY >= 0 && this.y <= 0 && Math.abs(this.x) <= this.place.half) return this.touchDown(0, null);
      if (!this.dropThrough && !(this.fastFall && input.down)) for (const p of this.match.platforms)
        if (oldY >= Math.min(p.y, p.wasY) && this.y <= p.y && Math.abs(this.x - p.x) <= p.half) return this.touchDown(p.y, p);
    }
    this.bumpIsland(oldX);
  }
  touchDown(height, platform) {
    const speed = -(this.vy + this.ky);
    this.y = height; this.platform = platform; this.grounded = true;
    this.vy = this.ky = 0; this.airJump = true; this.airDodges = 1; this.hoverLeft = this.stats.hover; this.fastFall = false; this.onceUsed = false;
    this.tell("land", { speed });
    if (this.state === "hurt") {
      if (this.tumbling) { this.kx *= 0.6; this.stun = 0; this.go("down"); }
      return;
    }
    if (this.state === "attack") {
      const move = this.moveInfo(this.move);
      if (move.slam) { this.match.sendWaves(this); this.vx = 0; this.landing = 24; this.go("land"); return; }
      if (move.bounce) {
        if (this.moveTime <= move.bounce.at) return;
        if (this.hopsLeft-- > 0) return this.hop(move.bounce.up);
        this.landing = 16; this.go("land"); return;
      }
      if (!move.air) return;                                 // other specials keep going
      this.landing = this.moveTime > 24 ? 5 : 11; this.go("land"); return;
    }
    if (this.state === "helpless") { this.landing = 16; this.go("land"); return; }
    if (this.state === "airDodge") { this.landing = 12; this.go("land"); return; }
    if (this.state === "free") { this.landing = 2; if (speed > 13) this.go("land"); }
  }
  bumpIsland() {
    // The island gets narrower toward the bottom, like the picture
    const head = this.y + 1.6;
    if (this.y >= -0.05 || head < -4.4) return;
    const size = this.place.half / 7.9, halfAt = y => size * (y > -1.2 ? 7.9 : y > -3.2 ? 7.9 - (-1.2 - y) * 1.35 : 5.2 - (-3.2 - y) * 4.2);
    const spot = Math.min(head, 0), wall = halfAt(spot) + 0.38, x = Math.abs(this.x);
    if (x >= wall) return;
    if (wall - x < 0.7) { this.x = Math.sign(this.x || 1) * wall; this.vx = 0; this.kx *= -0.4; return; }
    let ceiling = -4.4;                              // bonk! find the bottom of the island above them
    while (ceiling < -1.2 && halfAt(ceiling) < x) ceiling += 0.1;
    this.y = Math.min(this.y, ceiling - 1.6); this.vy = Math.min(this.vy, 0); this.ky = Math.min(this.ky, 0);
  }
}


// ----- Part 4. Hitting and flying -----
// Is a circle touching a fighter? (A fighter is a tall pill shape.)
function touches(x, y, r, target) {
  const { wide, tall } = target.stats, low = target.state === "down" ? 0.3 : wide, high = target.state === "down" ? 0.4 : tall - wide;
  const dx = x - target.x, dy = y - limit(y, target.y + low, target.y + high);
  return dx * dx + dy * dy < (r + wide) ** 2;
}
function takeHit(match, attacker, target, hit, way, spot) {
  if (target.safe > 0 || target.state === "gone") return false;
  const pause = Math.round(4 + hit.damage * 0.45);
  if (countering(target)) {                          // Phoenix's mirror or Redy's squish: right back at you!
    target.tell("counter", { x: spot.x, y: spot.y }); target.freeze = 12; if (!attacker) return false; target.facing = -way;
    takeHit(match, target, attacker, { damage: Math.max(7, Math.round(hit.damage * 1.2)), base: 10, grow: 15, angle: 42 }, -way, { x: attacker.x, y: attacker.y + 1 });
    return false;
  }
  if (target.state === "shield") {
    target.shield -= hit.damage * 1.15; target.freeze = pause; target.stun = Math.round(2 + hit.damage * 0.7);
    target.kx = way * (2 + hit.damage * 0.35);
    target.tell("block", { x: spot.x, y: spot.y, damage: hit.damage });
    if (target.shield <= 0) target.breakShield();
    return pause;
  }
  target.percent = Math.min(999, target.percent + hit.damage);
  const speed = (hit.base + hit.grow * target.percent / 100) / target.stats.weight;
  if (toughNow(target) > speed) {                    // Otis doesn't even notice
    target.freeze = Math.round(pause / 2); target.tell("hit", { x: spot.x, y: spot.y, damage: hit.damage, speed: 5, way }); return pause;
  }
  if (hit.daze && !target.dazeSafe && target.grounded) {
    target.vx = target.kx = target.ky = 0; target.facing = -way; target.freeze = pause; target.vanished = false;
    target.dizzyFor = hit.daze; target.dazeSafe = 240; target.go("dizzy");
    target.tell("hit", { x: spot.x, y: spot.y, damage: hit.damage, speed: 5, way }); target.tell("dazed"); return pause;
  }
  let angle = hit.angle;
  if (angle < 0 && target.grounded) angle = 70;      // can't be knocked down through the floor, so bounce
  const a = angle * Math.PI / 180;
  target.vx = target.vy = 0;
  target.kx = Math.cos(a) * speed * way; target.ky = Math.sin(a) * speed;
  target.tumbling = speed > TUMBLE_SPEED;
  target.facing = -way; target.freeze = pause; target.fastFall = false; target.hovering = false;
  target.stun = Math.round(4 + speed * STUN_PER_SPEED);
  if (target.ky > 0.5) { target.grounded = false; target.platform = null; }
  target.vanished = false;
  if (target.tumbling) match.dropItem(target);       // a big hit knocks it out of your hand
  if (hit.slow) { target.slowed = hit.slow; target.tell("honeyed"); }
  if (hit.mix && !target.mixed) { target.mixed = hit.mix; target.tell("mixed"); }
  target.go("hurt");
  target.tell("hit", { x: spot.x, y: spot.y, damage: hit.damage, speed, way });
  return pause;
}
function toughNow(f) {
  const move = f.state === "attack" && f.moveInfo(f.move);
  return move && move.tough && f.moveTime >= move.dash.from && f.moveTime <= move.dash.to ? move.tough : 0;
}
function countering(f) {
  const c = f.state === "attack" && f.moveInfo(f.move).counter;
  return c && f.moveTime >= c.from && f.moveTime <= c.to;
}
// A move's numbers, with charging and strength mixed in
function moveStrength(fighter) {
  const move = fighter.moveInfo(fighter.move), c = move.full ? fighter.charge / CHARGE_FRAMES : 0, power = fighter.stats.power;
  const mix = key => move[key] + (move.full ? (move.full[key] - move[key]) * c : 0);
  return { damage: Math.round(mix("damage") * power * 10) / 10, base: mix("base"), grow: mix("grow") * power, angle: move.angle, mix: move.mix };
}


// ----- Part 5. The match -----
class Match {
  // kinds: like ["sage", "phoenix"].  endless = practice, nobody runs out of lives
  constructor(kinds, options = {}) {
    this.events = []; this.shots = []; this.time = 0; this.winner = null; this.endless = !!options.endless;
    this.countdown = options.countdown || 0; this.stage = STAGES[options.stage || "coachwood"]; this.random = options.random || Math.random;
    this.ground = { x: 0, y: 0, wasY: 0, half: this.stage.half };
    this.platforms = this.stage.platforms.map(p => Object.assign({}, p)); this.movePlatforms(); this.slime = null;
    this.items = []; this.wantItems = !!options.items; this.nextItem = 300;       // lying around, waiting to be picked up
    this.fighters = kinds.map((kind, i) => new Fighter(this, i, kind, i ? 3 : -3, i ? -1 : 1));
  }
  // inputs: for each fighter, { left: true, attack: true, ... }
  step(inputs) {
    this.events.length = 0;
    if (this.countdown > 0) { this.countdown--; if (this.countdown === 0) this.events.push({ type: "start" }); return; }
    this.time++;
    this.movePlatforms();
    this.fighters.forEach((f, i) => f.step(this.winner === null ? inputs[i] || {} : {}));
    this.moveShots();
    if (this.stage.slime) this.moveSlime(this.stage.slime);
    this.moveItems();
    this.checkHits();
    this.checkGrabs();
    this.keepApart();
    for (const f of this.fighters) this.checkOut(f);
  }
  // ----- Places that move -----
  movePlatforms() {
    for (const p of this.platforms) {
      const oldX = p.x; p.wasY = p.y;
      if (!p.path) continue;
      [p.x, p.y] = p.path(this.time * FRAME);
      if (oldX === undefined) { p.wasY = p.y; continue; }
      // Everyone and everything on it comes along
      for (const f of this.fighters) if (f.grounded && f.platform === p) { f.x += p.x - oldX; f.y = p.y; }
      for (const thing of [...this.shots, ...this.items]) if (thing.on === p && (thing.waiting || thing.sliding || thing.resting)) { thing.x += p.x - oldX; thing.y += p.y - p.wasY; if (thing.waiting) thing.y = p.y; }
    }
  }
  moveSlime(s) {                          // bubble, bubble... SPLOOSH
    const t = this.time % s.every, spot = s.spots[Math.floor(this.time / s.every) % s.spots.length], start = s.every - s.lasts;
    this.slime = t < start - s.warning ? null : { x: spot, up: t >= start, t: t >= start ? t - start : t - start + s.warning };
    if (t === start - s.warning) this.events.push({ type: "bubbling", x: spot, y: 0 });
    if (t === start) { this.events.push({ type: "sploosh", x: spot, y: 0 }); this.slimed = []; }
    if (t < start) return;
    for (const f of this.fighters) {
      if (this.slimed.includes(f.index) || f.vanished || f.y < -0.5 || f.y > s.high || Math.abs(f.x - spot) > s.r + f.stats.wide * 0.6 || ["ledge", "climb", "gone", "entry", "held", "holding", "throw"].includes(f.state)) continue;
      this.slimed.push(f.index); takeHit(this, null, f, s, Math.sign(f.x - spot) || 1, { x: f.x, y: f.y + 0.5 });
    }
  }
  // ----- Items -----
  moveItems() {
    if (this.wantItems && this.winner === null && --this.nextItem <= 0) {
      this.nextItem = ITEM_WAIT[0] + Math.floor(this.random() * (ITEM_WAIT[1] - ITEM_WAIT[0]));
      if (this.items.length < ITEMS_AT_ONCE) this.addItem(ITEM_LUCK[Math.floor(this.random() * ITEM_LUCK.length)], (this.random() * 2 - 1) * (this.stage.half - 1.2), 9.5);
    }
    for (const item of this.items) {
      const oldY = item.y; item.age++; if (item.wait > 0) item.wait--;
      if (!item.resting) {
        item.vy = Math.max(item.vy - 20 * FRAME, -5.5); item.y += item.vy * FRAME;
        for (const p of [this.ground, ...this.platforms]) if (item.vy < 0 && oldY >= Math.min(p.y, p.wasY) && item.y <= p.y && Math.abs(item.x - p.x) <= p.half) { item.y = p.y; item.on = p; item.resting = true; this.events.push({ type: "itemLand", x: item.x, y: item.y }); break; }
      }
      if (item.age > ITEM_LIFE || item.y < this.stage.blast.bottom) { item.gone = true; if (item.age > ITEM_LIFE) this.events.push({ type: "itemGone", x: item.x, y: item.y }); continue; }
      for (const f of this.fighters) {
        if (item.gone || item.wait || f.item || f.vanished || !["free", "land", "squat"].includes(f.state) || !touches(item.x, item.y + 0.3, 0.3, f)) continue;
        const { heal } = ITEMS[item.type];
        if (heal && f.percent < 1) continue;             // not hungry
        item.gone = true;
        if (heal) { f.percent = Math.max(0, f.percent - heal); f.tell("eat"); } else { f.item = item; f.tell("pickUp", { item: item.type }); }
      }
    }
    this.items = this.items.filter(item => !item.gone);
  }
  addItem(type, x, y) {
    const item = { type, x, y, vy: 0, age: 0, wait: 0, uses: ITEMS[type].uses || 1, on: null, resting: false, gone: false };
    this.items.push(item); return item;
  }
  dropItem(f) {
    if (!f.item) return;
    this.items.push(Object.assign(f.item, { x: f.x, y: f.y + 1, vy: 6, wait: 40, age: Math.min(f.item.age, ITEM_LIFE - 300), on: null, resting: false, gone: false })); f.item = null;
  }
  checkHits() {
    const landed = [];      // collect first, so two kids can hit each other at the same moment
    for (const f of this.fighters) {
      if (f.state !== "attack" || f.freeze > 0) continue;
      const move = f.moveInfo(f.move);
      for (const hit of move.hits || []) {
        if (f.moveTime < hit.from || f.moveTime > hit.to) continue;
        const x = f.x + hit.x * f.facing, y = f.y + hit.y;
        for (const target of this.fighters) {
          if (target === f || target.vanished || f.already.includes(target.index) || !touches(x, y, hit.r, target)) continue;
          f.already.push(target.index);
          const way = move.both ? Math.sign(target.x - f.x) || f.facing : move.pull ? -f.facing : f.facing;
          landed.push([f, target, moveStrength(f), way, { x: (x + target.x) / 2, y: limit(y, target.y + 0.4, target.y + 1.6) }]);
        }
      }
    }
    for (const [f, target, hit, way, spot] of landed) {
      const pause = takeHit(this, f, target, hit, way, spot);
      if (pause && f.state === "attack") f.freeze = pause;
      if (pause && f.move && f.moveInfo(f.move).heal && target.state === "hurt") { f.percent = Math.max(0, f.percent - f.moveInfo(f.move).heal); f.tell("lick", { x: spot.x, y: spot.y }); }
    }
  }
  checkGrabs() {
    const caught = this.fighters.filter(f => {
      const foe = f.other();
      if (!foe || f.state !== "grab" || f.time < 7 || f.time > 10) return false;
      const ahead = (foe.x - f.x) * f.facing;
      return ahead > -0.3 && ahead < GRAB_REACH + f.stats.wide + foe.stats.wide - 0.8 && Math.abs(foe.y - f.y) < 0.9 && !foe.safe && !foe.grabSafe && !foe.vanished &&
        !["hurt", "down", "gone", "entry", "ledge", "climb", "held", "holding", "throw"].includes(foe.state);
    });
    if (caught.length === 2) { for (const f of caught) { f.go("free"); f.kx = -f.facing * 8; f.grabSafe = 20; f.tell("escape"); } return; }
    for (const f of caught) {
      const foe = f.other();
      f.go("holding"); f.holdLeft = HOLD_FRAMES + Math.min(80, foe.percent * 0.5); f.vx = 0;
      foe.go("held"); foe.grounded = false; foe.platform = null; foe.freeze = 0; foe.stun = 0; foe.buffer = {}; foe.fastFall = false;
      f.tell("grab");
    }
  }
  shoot(f) {
    const held = f.moveInfo(f.move).item, type = held ? f.item && ITEMS[f.item.type].shot : f.move, s = SHOTS[type];
    if (!s) return;                                    // dropped it!
    if (held && --f.item.uses <= 0) f.item = null;
    if (!held && this.shots.some(shot => shot.owner === f.index && shot.type === type)) { f.tell("fizzle"); return; }   // one at a time
    (s.fan || [[s.vx, s.vy]]).forEach(([vx, vy], i) => {
      const shot = { type, owner: f.index, x: f.x + f.facing * 0.75, y: f.y + Math.min(1.12, f.stats.tall * 0.7), vx: vx * f.facing, vy, age: 0, done: null };
      this.shots.push(shot);
      f.tell("shoot", { shot, move: type, quiet: i > 0 });
    });
  }
  sendWaves(f) {
    f.tell("slam");
    for (const way of [-1, 1]) {
      const shot = { type: "stinkWave", owner: f.index, x: f.x + way * 0.6, y: f.y, vx: SHOTS.stinkWave.vx * way, vy: 0, age: 0, done: null, floor: f.platform };
      this.shots.push(shot); f.tell("shoot", { shot, move: "stinkWave", quiet: true });
    }
  }
  springUp(shot, s) {
    if (shot.age > s.life) { shot.done = "fizzle"; return; }
    if (shot.age < 18) return;                          // still growing
    for (const f of this.fighters) {
      if (!f.grounded || f.y !== shot.y || Math.abs(f.x - shot.x) > s.r) continue;
      if (f.index === shot.owner) {                     // the gardener lands on it: boing!
        if (!["free", "land"].includes(f.state) || !this.events.some(e => e.type === "land" && e.who === f.index)) continue;
        f.grounded = false; f.platform = null; f.vy = s.spring; f.go("free"); f.tell("spring"); shot.sprung = shot.age;
      } else if (!f.safe && !f.vanished && !["held", "holding", "throw", "gone"].includes(f.state)) {
        takeHit(this, this.fighters[shot.owner], f, { damage: s.damage, base: s.base, grow: s.grow, angle: s.angle }, f.facing || 1, { x: f.x, y: f.y + 0.4 });
        f.tell("spring"); shot.done = "hit"; return;
      }
    }
  }
  openField(shot) {
    shot.field = true; shot.age = 0; shot.vx = shot.vy = 0;
    this.events.push({ type: "field", who: shot.owner, x: shot.x, y: shot.y });
  }
  zap(shot, field) {
    if (shot.age > field.life) { shot.done = "fizzle"; return; }
    if (shot.age % field.every !== 1) return;
    for (const target of this.fighters) {
      if (target.index === shot.owner || target.safe || target.vanished || target.state === "gone" || !touches(shot.x, shot.y, field.r, target)) continue;
      if (target.state === "shield") { target.shield -= 1; continue; }        // shields keep you safe, but wear down
      target.percent = Math.min(999, target.percent + field.damage); target.tell("zap");
    }
  }
  moveShots() {
    for (const shot of this.shots) {
      const s = SHOTS[shot.type], oldY = shot.y;
      shot.age++;
      if (shot.field) { this.zap(shot, s.field); continue; }
      if (shot.waiting && s.spring) { this.springUp(shot, s); continue; }
      if (shot.waiting) {                              // glue on the floor
        for (const target of this.fighters) {
          if (target.index === shot.owner || !target.grounded || target.safe || target.glueSafe || target.vanished) continue;
          if (["held", "holding", "throw", "stuck", "wrapped", "down", "gone"].includes(target.state) || target.y !== shot.y || Math.abs(target.x - shot.x) > s.r) continue;
          target.percent = Math.min(999, target.percent + s.damage); target.vx = target.kx = 0; target.go("stuck"); target.stun = s.stick;
          target.tell("stuck"); shot.done = "hit"; break;
        }
        if (shot.age > s.life) shot.done = "fizzle";
        continue;
      }
      if (shot.sliding) {
        shot.vy = 0; shot.vx *= 0.99;
        if (Math.abs(shot.x - shot.sliding.x) > shot.sliding.half) shot.sliding = null;     // off the edge!
      } else shot.vy -= s.fall * FRAME;
      shot.x += shot.vx * FRAME; shot.y += shot.vy * FRAME;
      for (const target of this.fighters) {
        if (s.stick || s.spring || target.index === shot.owner || target.vanished || !touches(shot.x, shot.y + (s.wave ? 0.3 : 0), s.r + (s.widen || 0) * shot.age, target)) continue;
        const owner = this.fighters[shot.owner];
        if (s.field && target.safe) continue;
        if (countering(target)) {                      // bounce it back
          shot.owner = target.index; shot.vx *= -1.25; shot.vy = Math.max(shot.vy, 2 * (s.fall ? 1 : 0)); shot.age = 0;
          target.facing = Math.sign(shot.vx); target.tell("counter", { x: shot.x, y: shot.y }); break;
        }
        if (s.field) { this.openField(shot); break; }
        if (s.wrap && !target.safe && !target.wrapSafe && !["shield", "gone", "held", "holding", "throw", "ledge", "climb", "wrapped"].includes(target.state)) {
          target.percent = Math.min(999, target.percent + s.damage); target.vx = target.kx = target.ky = 0; target.vanished = false;
          target.tumbling = false; target.fastFall = false; target.go("wrapped"); target.stun = s.wrap; target.tell("wrapped"); shot.done = "hit"; break;
        }
        if (takeHit(this, owner, target, { damage: s.damage, base: s.base, grow: s.grow, angle: s.angle, slow: s.slow, daze: s.daze }, Math.sign(shot.vx), shot)) shot.done = "hit";
      }
      if (shot.done || shot.field) continue;
      if (s.wave) {
        const middle = shot.floor ? shot.floor.x : 0, half = shot.floor ? shot.floor.half : this.stage.half;
        if (shot.age > s.life || Math.abs(shot.x - middle) > half) shot.done = "fizzle";
        continue;
      }
      const floors = [this.ground, ...this.platforms];
      for (const p of floors) if (shot.vy < 0 && oldY >= Math.min(p.y, p.wasY) + 0.1 && shot.y < p.y + 0.1 && Math.abs(shot.x - p.x) <= p.half) {
        shot.y = p.y; shot.on = p;
        if (s.field) { shot.y += 0.45; this.openField(shot); break; }
        if (s.slide) { shot.sliding = p; shot.y += 0.16; shot.vy = 0; shot.age = 0; break; }
        if (s.spring) { shot.waiting = true; shot.age = 0; shot.vx = shot.vy = 0; this.events.push({ type: "planted", who: shot.owner, x: shot.x, y: shot.y }); break; }
        if (s.stick) { shot.waiting = true; shot.age = 0; shot.vx = shot.vy = 0; this.events.push({ type: "trapSet", who: shot.owner, x: shot.x, y: shot.y }); break; }
        shot.done = "floor";
      }
      if (s.field && !shot.field && shot.age > s.life) this.openField(shot);
      if (!shot.done && !shot.field && (shot.age > s.life || shot.y < this.stage.blast.bottom)) shot.done = "fizzle";
    }
    this.shots = this.shots.filter(shot => !shot.done);
  }
  keepApart() {             // two kids can't stand in the same spot
    const [a, b] = this.fighters;
    if (!b || !a.grounded || !b.grounded || a.y !== b.y || [a, b].some(f => ["roll", "gone", "down", "holding", "throw", "held"].includes(f.state) || f.vanished)) return;
    const gap = b.x - a.x;
    const room = (a.stats.wide + b.stats.wide) * 0.94;
    if (Math.abs(gap) > room) return;
    const push = (room - Math.abs(gap)) * 0.12 * (Math.sign(gap) || 1);
    for (const [f, way] of [[a, -1], [b, 1]]) {
      const middle = f.platform ? f.platform.x : 0, half = f.platform ? f.platform.half : this.stage.half;
      f.x = limit(f.x + way * push, middle - half, middle + half);
    }
  }
  checkOut(f) {
    const { side, top, bottom } = this.stage.blast;
    if (f.state === "gone" || f.state === "entry") return;
    // Flying off the top only counts if you were knocked there
    if (Math.abs(f.x) < side && f.y > bottom && !(f.y > top && f.state === "hurt")) return;
    f.falls++; f.lives--;
    const other = this.fighters[1 - f.index];
    if (other) other.kos++;
    f.tell("out", { lives: f.lives, x: limit(f.x, -side, side), y: limit(f.y, bottom, top) });
    f.vx = f.vy = f.kx = f.ky = 0; f.go("gone");
    if (f.lives <= 0 && !this.endless && this.winner === null) {
      this.winner = other.lives > 0 ? other.index : -1;   // -1 = a tie: both out at once
      if (other.lives > 0) other.cheering = true;
      this.events.push({ type: "win", who: this.winner });
    }
  }
}

if (typeof module !== "undefined") module.exports = { STAGES, ITEMS, Match, MOVES, OWN_MOVES, SHOTS, THROWS, KINDS, STAGE, INPUTS, LIVES, limit };
