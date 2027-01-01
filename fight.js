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
// Every browser works out sin and cos a tiny, tiny bit differently, way behind the decimal point.
// Online, two computers must get EXACTLY the same fight, so we round that tiny bit away.
const same = { round: v => Math.round(v * 1e9) / 1e9, sin: a => same.round(Math.sin(a)), cos: a => same.round(Math.cos(a)), hypot: (x, y) => same.round(Math.sqrt(x * x + y * y)) };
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
    platforms: [{ half: 1.6, path: t => [-4.0 + same.sin(t * 0.7) * 1.5, 2.5] }, { half: 1.6, path: t => [4.0 + same.sin(t * 0.7) * 1.5, 2.5] }, { x: 0, y: 4.8, half: 1.4 }] },
  // Pipes that go up and down, and slime that shoots out of the floor. It bubbles first!
  sewer: { name: "Twisted Sewer", half: 7.2, blast: BLAST,
    platforms: [{ half: 1.6, path: t => [-4.2, 2.6 + same.sin(t * 0.8) * 0.8] }, { half: 1.6, path: t => [4.2, 2.6 - same.sin(t * 0.8) * 0.8] }],
    slime: { spots: [-2.6, 5.2, 0, -5.2, 2.6], every: 660, warning: 110, lasts: 45, r: 0.62, high: 5.2, damage: 8, base: 17, grow: 4, angle: 86 } },
  // Two floating books and a chandelier that swings
  house: { name: "Uncle Ed's House", half: 8.4, blast: BLAST,
    platforms: [{ x: -5.0, y: 2.4, half: 1.5 }, { x: 5.0, y: 2.4, half: 1.5 }, { half: 1.5, path: t => { const a = same.sin(t * 0.9) * 0.36; return [same.sin(a) * 7, 11.7 - same.cos(a) * 7]; } }] },
  // ----- Everybody's home. home = who lives there -----
  gym: { name: "Sage's Gym", home: "sage", half: 7.9, blast: BLAST,                                  // a balance beam up top, two swings that aren't quite in step
    platforms: [{ half: 1.3, path: t => { const a = same.sin(t * 1.1) * 0.3; return [-4.4 + same.sin(a) * 6, 8.6 - same.cos(a) * 6]; } }, { half: 1.3, path: t => { const a = same.sin(t * 1.1 + 1) * 0.3; return [4.4 + same.sin(a) * 6, 8.6 - same.cos(a) * 6]; } }, { x: 0, y: 4.9, half: 1.9 }] },
  arcade: { name: "Phoenix's Arcane Arcade", home: "phoenix", half: 7.6, blast: BLAST,               // three rings that circle slowly
    platforms: [0, 1, 2].map(i => ({ half: 1.25, path: t => { const a = t * 0.35 + i * Math.PI * 2 / 3; return [same.cos(a) * 4.4, 3.6 + same.sin(a) * 1.2]; } })) },
  ballroom: { name: "Pooperton's Ballroom", home: "pooperton", half: 8.2, blast: BLAST, platforms: [{ x: -4.8, y: 2.6, half: 1.7 }, { x: 4.8, y: 2.6, half: 1.7 }] },
  toyShelf: { name: "Redy's Toy Shelf", home: "redy", half: 7.6, blast: BLAST, platforms: [{ x: -4.6, y: 2.2, half: 1.3 }, { x: -1.5, y: 3.9, half: 1.2 }, { x: 4.0, y: 2.8, half: 1.7 }] },
  honeyHollow: { name: "Honey Hollow", home: "babyBear", half: 7.8, blast: BLAST,                    // a leaf that floats up and down
    platforms: [{ x: -4.3, y: 2.4, half: 1.5 }, { x: 4.3, y: 2.4, half: 1.5 }, { half: 1.4, path: t => [same.sin(t * 0.5) * 1.2, 4.6 + same.sin(t) * 0.4] }] },
  backyard: { name: "Otis's Backyard", home: "otis", half: 8.4, blast: BLAST, platforms: [{ x: -4.6, y: 2.7, half: 1.7 }, { x: 3.6, y: 2.4, half: 1.5 }] },
  beach: { name: "Daisy's Beach", home: "daisy", half: 8.4, blast: BLAST,                            // surfboards bobbing on the waves
    platforms: [{ half: 1.7, path: t => [-4.4 + same.sin(t * 0.6) * 0.8, 2.5 + same.sin(t * 1.2) * 0.25] }, { half: 1.7, path: t => [4.4 - same.sin(t * 0.6) * 0.8, 2.5 - same.sin(t * 1.2) * 0.25] }] },
  barber: { name: "The Barber Shop", home: "beard", half: 7.6, blast: BLAST, platforms: [{ x: -4.2, y: 2.4, half: 1.6 }, { x: 4.2, y: 2.4, half: 1.6 }, { half: 1.5, path: t => [same.sin(t * 0.6) * 2.4, 4.7] }] },
  // Underwater! float = how strong gravity is (1 = normal), so everyone sinks slowly
  tank: { name: "The Fish Tank", home: "bumblebee", half: 7.9, float: 0.86, blast: BLAST,
    platforms: [{ x: -4.4, y: 2.6, half: 1.6 }, { x: 4.4, y: 2.6, half: 1.6 }, { half: 1.2, path: t => [same.sin(t * 0.4) * 1.5, 4.9 + same.sin(t * 0.9) * 0.3] }] },
  laundry: { name: "The Sparkling Laundry Room", home: "cleanQueen", half: 7.9, blast: BLAST,        // baskets on a clothesline
    platforms: [{ half: 1.5, path: t => [-4.2 + same.sin(t * 0.55) * 1.2, 2.6] }, { half: 1.5, path: t => [4.2 + same.sin(t * 0.55) * 1.2, 2.6] }, { x: 0, y: 4.8, half: 1.4 }] },
  blockWorld: { name: "Block World", home: "blocky", half: 7.6, blast: BLAST,                        // blocks that slide along a grid, stopping at each end
    platforms: [{ half: 1.2, path: t => [-4.2, 2.9 + limit(same.sin(t * 0.7) * 1.6, -0.8, 0.8)] }, { half: 1.2, path: t => [4.2, 2.9 - limit(same.sin(t * 0.7) * 1.6, -0.8, 0.8)] }, { half: 1.2, path: t => [limit(same.sin(t * 0.5) * 2.4, -1.3, 1.3), 4.9] }] },
  classroom: { name: "Gingy's Classroom", home: "gingy", half: 8.0, blast: BLAST, platforms: [{ x: -4.6, y: 2.3, half: 1.5 }, { x: 0, y: 3.9, half: 1.9 }, { x: 4.6, y: 2.3, half: 1.5 }] },
  // Everybody weighs less up here! home is empty: The World only visits
  moon: { name: "The Moon", half: 8.6, float: 0.82, blast: BLAST, platforms: [{ half: 1.6, path: t => [-5.0, 2.7 + same.sin(t * 0.7) * 0.3] }, { half: 1.6, path: t => [5.0, 2.7 - same.sin(t * 0.7) * 0.3] }] },
  couch: { name: "Couch Canyon", home: "butt", half: 8.2, blast: BLAST, platforms: [{ x: -5.0, y: 2.5, half: 1.6 }, { x: 5.0, y: 2.5, half: 1.6 }, { x: 0, y: 4.4, half: 1.5 }] }
};
STAGES.bathroom.home = "unclePoop"; STAGES.sewer.home = "poopiest"; STAGES.house.home = "uncleEd";
const STAGE = STAGES.coachwood;

// Things that drop from above. Touch one to pick it up. uses = how many times attack uses it.
const ITEMS = {
  soap:    { uses: 1, move: "itemThrow", shot: "itemSoap" },
  corn:    { uses: 6, move: "itemPop", shot: "itemCorn" },
  burrito: { heal: 15 },                                          // you eat it right away. Yum
  toiletPaper: { slip: 130 }                                      // don't step on it! Whoever does slips, then sees stars for this many frames
};
const ITEM_LUCK = ["soap", "soap", "corn", "corn", "burrito", "toiletPaper"];    // what might drop. Too many burritos and fights never end!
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
  poopiest: { name: "Poopiest", run: 4.7, air: 4.1, weight: 1.28, power: 0.99, doubleJump: 13.2, hover: 0, fall: 1.1,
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
             wide: 0.5, tall: 1.4, ai: { side: [1.6, 5, 0.14], down: "zone" } },
  // ai.neutral = the no-direction special isn't something to shoot: "grab" up close, or "snack" when it's safe
  beard:   { name: "My Beard", run: 7.0, air: 5.7, weight: 0.86, power: 1.0, doubleJump: 15.2, hover: 0,
             specials: { neutral: "faceHugger", side: "scuttleSnatch", up: "whiskerLasso", down: "rugTrap" },
             wide: 0.5, tall: 1.1, ai: { side: [1.6, 4.4, 0.2], down: "zone", neutral: "grab" } },
  // atHome = moves that only work in his own arena
  bumblebee: { name: "Bumblebee", run: 6.6, air: 6.3, weight: 0.88, power: 1.0, doubleJump: 14.6, hover: 0, fall: 0.86,
             specials: { neutral: "eatFlakes", side: "finDash", up: "bubbleLift", down: "bubbleNest" }, atHome: { down: "whirlpool" },
             wide: 0.42, tall: 1.35, ai: { side: [1.5, 4, 0.16], down: "trap", neutral: "snack" } },
  cleanQueen: { name: "Clean Queen", run: 6.5, air: 5.4, weight: 1.03, power: 1.0, doubleJump: 14.2, hover: 0,
             specials: { neutral: "soapSpray", side: "vacuumCharge", up: "broomRide", down: "wetFloor" },
             wide: 0.42, tall: 2.1, ai: { side: [1.7, 4.2, 0.15], down: "trap" } },
  blocky:  { name: "Blocky", run: 5.9, air: 5.2, weight: 1.12, power: 0.97, doubleJump: 14.2, hover: 0, fall: 1.05,
             specials: { neutral: "miniBlock", side: "blockSlide", up: "stackUp", down: "heavyBlock" },
             wide: 0.55, tall: 1.3, ai: { side: [1.7, 4.2, 0.15], down: "zone" } },
  gingy:   { name: "Gingy", run: 7.5, air: 6.0, weight: 0.95, power: 1.03, doubleJump: 15.0, hover: 0, fall: 0.95,
             specials: { neutral: "gumdrop", side: "cantCatchMe", up: "candyCaneVault", down: "cookieCrumble" },
             wide: 0.42, tall: 1.9, ai: { side: [1.6, 4.8, 0.15], down: "counter" } },
  butt:    { name: "My Butt", run: 5.5, air: 5.0, weight: 1.12, power: 0.97, doubleJump: 14.0, hover: 0,
             specials: { neutral: "buttCannon", side: "cheekyCharge", up: "fartFart", down: "buttSlam" },
             wide: 0.58, tall: 1.4, ai: { side: [1.7, 4, 0.16], down: "zone" } }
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
//   cling     latch on instead of hitting! It goes through shields. ticks = how many bites, every = frames
//             between them, damage = for each one, end = the launch when it lets go. Mash to shake it off
//   snack     at = the frame you eat, heal = % you get back, wait = frames until you're hungry again
//   again     a second burst upward in the middle of the move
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
  digPop:    { length: 84, ground: true, both: true, dig: { down: 15, up: 54, speed: 6.5 }, hits: [{ from: 54, to: 62, x: 0, y: 0.7, r: 0.85 }], damage: 11, base: 10, grow: 14, angle: 80 },
  // My Beard's specials: every one is a grab
  faceHugger:    { length: 56, once: true, dash: { from: 14, to: 24, speed: 10.5 }, hits: [{ from: 14, to: 24, x: 0.45, y: 0.8, r: 0.42 }], cling: { at: "face", ticks: 4, every: 10, damage: 1.8, end: { damage: 4, base: 9, grow: 11, angle: 50 } } },
  scuttleSnatch: { length: 64, once: true, dash: { from: 17, to: 35, speed: 11.5 }, hits: [{ from: 17, to: 35, x: 0.45, y: 0.35, r: 0.36 }], cling: { at: "legs", ticks: 2, every: 9, damage: 1.5, end: { damage: 6, base: 9, grow: 15, angle: 38 } } },
  whiskerLasso:  { length: 50, rescue: true, rise: { at: 8, speed: 16.4 }, hits: [{ from: 8, to: 20, x: 0.1, y: 1.3, r: 0.5 }], cling: { at: "face", ticks: 2, every: 8, damage: 1.5, end: { damage: 5, base: 10, grow: 10, angle: 82 } } },
  rugTrap:       { length: 72, ground: true, both: true, hits: [{ from: 14, to: 48, x: 0, y: 0.15, r: 0.65 }], cling: { at: "wrap", ticks: 4, every: 9, damage: 1.8, end: { damage: 5, base: 10, grow: 13, angle: 75 } } },
  // Bumblebee's specials. The whirlpool only works in his Fish Tank
  eatFlakes:  { length: 52, snack: { at: 26, heal: 5, wait: 420 } },
  finDash:    { length: 48, once: true, dash: { from: 11, to: 26, speed: 13 }, hits: [{ from: 11, to: 26, x: 0.5, y: 0.75, r: 0.58 }], damage: 10, base: 8.5, grow: 14, angle: 44 },
  bubbleLift: { length: 72, rescue: true, both: true, copter: { from: 9, to: 60, speed: 5.4 }, hits: [{ from: 10, to: 52, x: 0, y: 0.9, r: 0.72 }], damage: 6, base: 8, grow: 9, angle: 75 },
  bubbleNest: { length: 34, shoot: 13 },
  whirlpool:  { length: 62, both: true, hits: [{ from: 16, to: 40, x: 0, y: 0.9, r: 1.55 }], damage: 13, base: 9.5, grow: 15, angle: 78 },
  // Clean Queen's specials
  soapSpray:    { length: 40, shoot: 13 },
  vacuumCharge: { length: 54, once: true, dash: { from: 15, to: 31, speed: 11.5 }, hits: [{ from: 15, to: 31, x: 0.92, y: 0.6, r: 0.55 }], damage: 10, base: 9, grow: 15, angle: 46 },
  broomRide:    { length: 66, rescue: true, copter: { from: 9, to: 54, speed: 6, across: 6 }, hits: [{ from: 10, to: 46, x: 0.6, y: 0.9, r: 0.5 }], damage: 6, base: 8, grow: 9, angle: 72 },
  wetFloor:     { length: 36, shoot: 14 },
  // Blocky's specials. No arms, no legs, no problem
  miniBlock:  { length: 40, shoot: 14 },
  blockSlide: { length: 56, once: true, tough: 15, dash: { from: 15, to: 32, speed: 11.5 }, hits: [{ from: 15, to: 32, x: 0.5, y: 0.65, r: 0.62 }], damage: 11, base: 9, grow: 15, angle: 40 },
  stackUp:    { length: 50, rescue: true, both: true, rise: { at: 9, speed: 17.4 }, hits: [{ from: 9, to: 20, x: 0, y: 1.1, r: 0.75 }], damage: 8, base: 9, grow: 10, angle: 82 },
  heavyBlock: { length: 90, both: true, slam: { at: 8, up: 11, dropAt: 26, down: 22, wave: null }, hits: [{ from: 26, to: 90, x: 0, y: 0.2, r: 0.8 }], damage: 13, base: 9, grow: 16, angle: 55 },
  // Gingy's specials
  gumdrop:        { length: 38, shoot: 13 },
  cantCatchMe:    { length: 60, once: true, dash: { from: 10, to: 38, speed: 12, steer: true }, hits: [{ from: 10, to: 38, x: 0.45, y: 0.9, r: 0.55 }], damage: 9, base: 8, grow: 12, angle: 52 },
  candyCaneVault: { length: 48, rescue: true, rise: { at: 8, speed: 17, across: 6 }, hits: [{ from: 8, to: 20, x: 0.35, y: 1.5, r: 0.65 }], damage: 8, base: 9, grow: 10, angle: 78 },
  cookieCrumble:  { length: 40, counter: { from: 5, to: 25 } },
  // My Butt's specials
  buttCannon:   { length: 46, shoot: 18 },
  cheekyCharge: { length: 56, once: true, dash: { from: 16, to: 30, speed: 12 }, hits: [{ from: 16, to: 30, x: 0.5, y: 0.7, r: 0.65 }], damage: 13, base: 9.5, grow: 17, angle: 42 },
  fartFart:     { length: 60, rescue: true, both: true, rise: { at: 8, speed: 13 }, again: { at: 28, speed: 14.5 }, hits: [{ from: 8, to: 16, x: 0, y: 0.2, r: 0.8 }, { from: 28, to: 36, x: 0, y: 0.2, r: 0.8 }], damage: 6, base: 8, grow: 9, angle: 72 },
  buttSlam:     { length: 90, both: true, slam: { at: 9, up: 12, dropAt: 28, down: 22, wave: "buttWave" }, hits: [{ from: 28, to: 90, x: 0, y: 0.2, r: 0.78 }], damage: 12, base: 9, grow: 14, angle: 62 }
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
// Everyone else borrows the kids' attacks. high, reach and size stretch where they hit
function likeAKid({ high = 1, reach = 0, size = 1, slower = 0, damage = 1 }) {
  const copy = {};
  for (const name in OWN_MOVES.redy) {
    const move = MOVES[name], more = m => ({ damage: Math.round(m.damage * damage * 10) / 10 });
    copy[name] = Object.assign({}, move, more(move), { length: move.length + slower * 2, hits: move.hits.map(h => ({ from: h.from + slower, to: h.to + slower, x: h.x + Math.sign(h.x) * (Math.abs(h.x) > 0.5 ? reach : 0), y: h.y * high, r: h.r * size })) });
    if (move.full) copy[name].full = Object.assign({}, move.full, more(move.full));
    if (move.nextAt) copy[name].nextAt = move.nextAt + slower;
  }
  return copy;
}
OWN_MOVES.beard = likeAKid({ high: 0.62, damage: 0.92 });
OWN_MOVES.bumblebee = likeAKid({ high: 0.74 });
OWN_MOVES.blocky = likeAKid({ high: 0.72, reach: 0.03, size: 1.08, slower: 4, damage: 1.1 });
OWN_MOVES.gingy = likeAKid({ reach: 0.04, size: 1.02 });
OWN_MOVES.butt = likeAKid({ high: 0.72, size: 1.09, slower: 4, damage: 1.08 });

// ----- Final Smashes -----
// Hitting and getting hit fills your meter. When it's full, press special with no direction.
// First everything stops while they show off. Then danger zones appear, and if one touches
// you, you're caught: a little movie full of damage (SMASH_MOVIES), then a huge launch. Dodge, jump or run!
//   type    how the danger zones move (see smashZones)
//   lasts   frames until it gives up      free = the frame the show-off can move again
//   ai      how close the computer wants to be: [nearest, farthest]
const METER_FULL = 100, METER_HITTING = 0.42, METER_HURT = 0.36, SMASH_SHOW = 54;
const SMASH_HIT = { tick: 2, damage: 12, base: 14, grow: 14, angle: 46 };
const SMASHES = {
  sage:       { name: "Manipulation",          type: "tears",  r: 4.2, lasts: 72, show: 110, faint: 130, damage: 12, ai: [0, 4] },
  phoenix:    { name: "Portal Storm",          type: "rain",   count: 9, gap: 9, wide: 0.75, lasts: 118, ai: [1, 12] },
  unclePoop:  { name: "The Big Flush",         type: "vortex", away: 3.4, reach: 6, pull: 5.2, r: 1.2, lasts: 120, ai: [1, 6] },
  poopiest:   { name: "King Corn",             type: "meteor", wide: 1.9, lasts: 96, ai: [0, 14] },
  pooperton:  { name: "Hat Trick",             type: "meteor", wide: 1.7, lasts: 90, ai: [0, 14] },
  redy:       { name: "Mega Rainbow Field",    type: "burst",  r: 4.2, lasts: 66, ai: [0, 4] },
  babyBear:   { name: "Call the Bees!",        type: "swarm",  speed: 5.2, r: 0.7, lasts: 160, free: 60, ai: [0, 14] },
  uncleEd:    { name: "The Big Blend",         type: "vortex", away: 3.6, reach: 6, pull: 5.2, r: 1.15, lasts: 120, ai: [1, 6] },
  otis:       { name: "MEGA WOOF",             type: "beam",   long: 11, high: 1.5, lasts: 52, ai: [0, 9] },
  daisy:      { name: "The Zoomies",           type: "zoom",   passes: 3, speed: 21, lasts: 150, ai: [0, 14] },
  beard:      { name: "Full Beard",            type: "flood",  speed: 11, high: 0.8, lasts: 96, ai: [0, 10] },
  bumblebee:  { name: "Tidal Wave",            type: "sweep",  speed: 13, wide: 0.9, high: 3.2, lasts: 110, ai: [0, 14] },
  cleanQueen: { name: "Spotless!",             type: "vacuum", long: 8.5, pull: 7.4, lasts: 100, ai: [0, 7] },
  blocky:     { name: "Block Party",           type: "rain",   count: 8, gap: 10, wide: 0.85, lasts: 118, ai: [1, 12] },
  gingy:      { name: "Run, Run, Cookie Army", type: "sweep",  speed: 14, wide: 1.5, high: 1.8, lasts: 110, ai: [0, 14] },
  butt:       { name: "Full Moon",             type: "meteor", wide: 2.1, lasts: 100, ai: [0, 14] }
};
// Got someone? Then the fight stops, and a little movie plays (movies.js draws it).
// long = how many frames it lasts.  hits = the frames where it hurts. All the hits together always do MOVIE_DAMAGE.
const MOVIE_DAMAGE = 16, SMASH_MOVIES = {
  sage:       { long: 180, hits: [74, 100, 110, 120, 130] },
  phoenix:    { long: 176, hits: [72, 85, 96, 105, 113, 158] },
  unclePoop:  { long: 178, hits: [48, 60, 72, 96, 110, 124, 160] },
  poopiest:   { long: 174, hits: [72, 98, 108, 118, 128, 138, 148] },
  pooperton:  { long: 178, hits: [36, 58, 70, 82, 93, 103, 140] },
  redy:       { long: 172, hits: [55, 64, 73, 82, 91, 100, 109, 118, 158] },
  babyBear:   { long: 176, hits: [98, 110, 122, 156] },
  uncleEd:    { long: 178, hits: [36, 60, 68, 76, 84, 92, 100, 108] },
  otis:       { long: 172, hits: [88, 100, 112, 124, 150] },
  daisy:      { long: 178, hits: [136, 141, 146, 151, 156, 161, 168] },
  beard:      { long: 176, hits: [40, 58, 72, 86, 100, 146, 160] },
  bumblebee:  { long: 176, hits: [58, 70, 82, 94, 106] },
  cleanQueen: { long: 178, hits: [38, 56, 68, 80, 92, 104, 154] },
  blocky:     { long: 172, hits: [30, 48, 66, 84, 100, 134] },
  gingy:      { long: 176, hits: [58, 70, 82, 94, 106, 140] },
  butt:       { long: 180, hits: [104, 118, 132, 156] }
};
// Where is it dangerous right now? A list of boxes: x, y = the middle, w, h = half the width and height
function smashZones(z, match) {
  const { s, t, x, y, way } = z, me = match.fighters[z.who], foe = match.nearest(me, z), foes = match.rivals(me), half = match.stage.half;
  switch (s.type) {
    case "burst": case "tears": { const r = s.r * limit((t - 14) / 26, 0, 1); z.size = r; return r > 0.1 ? [{ x, y: y + 1, w: r * 0.9, h: r * 0.85 }] : []; }
    case "beam": return t > 10 && t < s.lasts - 8 ? [{ x: x + way * (s.long / 2 + 0.3), y: y + 1, w: s.long / 2, h: s.high }] : [];
    // One after another, from one side to the other
    case "rain": return z.drops.filter(d => t >= d.at && t < d.at + 12).map(d => ({ x: d.x, y: 5, w: s.wide, h: 6 }));
    case "vortex": for (const f of foes) pullIn(f, z.x, z.y + 0.5, s.reach, s.pull * limit(t / 30, 0, 1)); return t > 24 ? [{ x: z.x, y: z.y + 1.2, w: s.r, h: 1.5 }] : [];
    case "vacuum": { for (const f of foes) { const ahead = (f.x - x) * way; if (ahead > 0 && ahead < s.long && Math.abs(f.y - y) < 3.4) pullIn(f, x + way * 0.8, y + 0.4, 20, s.pull * limit(t / 20, 0, 1)); } return t > 12 ? [{ x: x + way * 1.0, y: y + 0.8, w: 0.55, h: 0.9 }] : []; }
    // Follows you, then stops. That's your chance to get out
    case "meteor": { const lock = s.lasts - 42; if (t < lock) { const go = 9 * FRAME; z.x = limit(z.x + limit(foe.x - z.x, -go, go), -half, half); z.y = Math.max(0, foe.platform ? foe.y : 0); } return t > s.lasts - 20 ? [{ x: z.x, y: z.y + 1.2, w: s.wide, h: 1.6 }] : []; }
    case "swarm": { const dx = foe.x - z.x, dy = foe.y + foe.stats.tall / 2 - z.y, far = same.hypot(dx, dy) || 1, go = Math.min(far, s.speed * limit(t / 40, 0, 1) * FRAME); z.x += dx / far * go; z.y += dy / far * go; return t > 30 ? [{ x: z.x, y: z.y, w: s.r, h: s.r }] : []; }
    case "zoom": {
      if (t < 16) return [];
      me.x += z.way * s.speed * FRAME; me.facing = z.way;
      if (me.x * z.way > half + 1.5) { if (++z.pass >= s.passes) { me.x = limit(me.x, 0.5 - half, half - 0.5); me.y = Math.max(0, me.y); z.t = s.lasts; return []; } z.way = -z.way; me.y = limit(foe.y, 0, 6); me.grounded = false; me.platform = null; }
      z.x = me.x; z.y = me.y; return [{ x: me.x, y: me.y + 0.7, w: 0.7, h: 0.7 }];
    }
    case "flood": z.size = Math.min(half + 0.4, Math.max(0, t - 12) * s.speed * FRAME); return z.size > 0.3 && t < s.lasts - 10 ? [{ x: limit(x, z.size - half - 0.4, half + 0.4 - z.size), y: 0, w: z.size, h: s.high }] : [];
    case "sweep": z.x = way * (-half - 5 + t * s.speed * FRAME); return [{ x: z.x, y: s.high - 0.3, w: s.wide, h: s.high }];
  }
  return [];
}
function pullIn(foe, x, y, reach, speed) {
  if (foe.safe || foe.vanished || ["gone", "entry", "ledge", "climb", "roll", "spotDodge"].includes(foe.state)) return;
  const dx = x - foe.x, dy = y - foe.y; if (same.hypot(dx, dy) > reach) return;
  const slower = foe.state === "shield" ? 0.4 : 1, half = foe.platform ? foe.platform.half : foe.place.half, middle = foe.platform ? foe.platform.x : 0;
  foe.x += limit(dx, -speed * FRAME, speed * FRAME) * slower; if (foe.grounded) { if (Math.abs(foe.x - middle) > half && !foe.platform) foe.x = limit(foe.x, middle - half, middle + half); } else foe.y += limit(dy, -speed * FRAME, speed * FRAME) * 0.5;
}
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
  howlWave:   { vx: 7,   vy: 0,   fall: 0,  r: 0.26, life: 72,  damage: 7, base: 6.5, grow: 7, angle: 45, widen: 0.008 },
  // Whoever swims into it is stuck for a moment
  bubbleNest: { vx: 1.2, vy: 2, fall: 16, r: 0.5, life: 420, damage: 4, stick: 36 },
  soapSpray:  { vx: 0, vy: 0, fall: 1.5, r: 0.24, life: 40, damage: 3.2, base: 5, grow: 4, angle: 45, fan: [[10, 2.2], [11, 0.4], [10, -1.2]] },
  wetFloor:   { vx: 1.0, vy: 2, fall: 26, r: 0.5, life: 420, damage: 2, slip: 46 },
  miniBlock:  { vx: 9.5, vy: 3.6, fall: 14, r: 0.28, life: 110, damage: 7, base: 6, grow: 6, angle: 45, slide: true },
  gumdrop:    { vx: 9, vy: 4.2, fall: 15, r: 0.24, life: 110, damage: 6, base: 5.5, grow: 5.5, angle: 50, bounce: 6.5 },
  buttCannon: { vx: 11, vy: 0.6, fall: 1, r: 0.34, life: 46, damage: 9, base: 7, grow: 8, angle: 38 },
  buttWave:   { vx: 8, vy: 0, fall: 0, r: 0.3, life: 16, damage: 5, base: 7, grow: 6, angle: 72, wave: true }
};
const INPUTS = ["left", "right", "up", "down", "jump", "attack", "special", "shield"];
const limit = (v, low, high) => Math.min(high, Math.max(low, v));
const toward = (v, goal, by) => v < goal ? Math.min(goal, v + by) : Math.max(goal, v - by);


// ----- Part 3. One fighter -----
// state is what they're busy doing:
//   free, squat (about to jump), attack, land, shield, roll, spotDodge, airDodge,
//   hurt, down (knocked flat), dizzy (shield broke), ledge, climb, gone (out), entry (coming back),
//   cling (latched onto someone), clung, slip (whoops!), smash (showing off), smashed (caught in one), faint (puppy eyes),
//   grab (reaching), holding, throw, held (someone's got you), stuck (in glue), wrapped (in a burrito), helpless (after a rescue move)
// Bosses are too big for the normal rules. Each one has a file of its own and signs up here (see world.js)
const BOSSES = {};
const statsOf = kind => (KINDS[kind] || BOSSES[kind].stats);
const makeFighter = (match, index, kind, x, facing) => BOSSES[kind] ? BOSSES[kind].make(match, index, kind, x, facing) : new Fighter(match, index, kind, x, facing);

class Fighter {
  constructor(match, index, kind, x, facing) {
    Object.assign(this, { match, place: match.stage, index, kind, stats: statsOf(kind), x, y: 0, facing, lives: LIVES, percent: 0, meter: 0, kos: 0, falls: 0, partner: null, blame: null });
    this.reset();
  }
  reset() {
    Object.assign(this, { vx: 0, vy: 0, kx: 0, ky: 0, grounded: this.y === 0, platform: null, state: "free", time: 0, move: null, moveTime: 0,
      charge: 0, freeze: 0, stun: 0, safe: 0, shield: SHIELD_FULL, airJump: true, airDodges: 1, hoverLeft: this.stats.hover, hovering: false,
      ledgeWait: 0, dropThrough: 0, downHeld: 0, fastFall: false, already: [], tumbling: false, flips: 0, rollWay: 0, side: 1, cheering: false,
      onceUsed: false, vanished: false, holdLeft: 0, throwName: null, grabSafe: 0, glueSafe: 0, wrapSafe: 0, mixed: 0, hopsLeft: 0, slowed: 0, swapWait: 0, dizzyFor: 140, faintFor: 0, dazeSafe: 0, snackWait: 0, clingLeft: 0, clingMove: null, turned: false, item: null });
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
    if (this.snackWait > 0) this.snackWait--;
    if (this.state !== "shield") this.shield = Math.min(SHIELD_FULL, this.shield + SHIELD_HEAL);
    this.downHeld = input.down ? this.downHeld + 1 : 0;
    this.hovering = false;
    const way = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    this["do_" + this.state](input, way);
    if (!["gone", "entry", "ledge", "climb", "held", "cling", "smash", "smashed"].includes(this.state)) this.travel(input);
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
    const which = input.up ? "up" : input.down ? "down" : way ? "side" : "neutral", { specials, atHome } = this.stats;
    if (which === "neutral" && this.smashReady() && !this.match.smash) { this.match.startSmash(this); return true; }
    const name = atHome && atHome[which] && this.place.home === this.kind ? atHome[which] : specials[which];
    if (this.moveInfo(name).ground && !this.grounded) return false;      // can't dig a hole in the sky
    if (this.moveInfo(name).once && !this.grounded) { if (this.onceUsed) return false; this.onceUsed = true; }
    if (way) this.facing = way;
    this.buffer.up = this.buffer.jump = 0; this.fastFall = false;
    this.startMove(name);
    return true;
  }
  smashReady() { return this.meter >= METER_FULL; }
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
    if (move.again && this.moveTime === move.again.at) { this.vy = move.again.speed; this.already = []; this.tell("again"); }
    if (move.snack && this.moveTime === move.snack.at) {
      if (this.snackWait) this.tell("fizzle"); else { this.snackWait = move.snack.wait; this.percent = Math.max(0, this.percent - move.snack.heal); this.tell("eat"); }
    }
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
      const up = (input.up ? 1 : 0) - (input.down ? 1 : 0), dx = way, dy = up || (way ? 0 : 1), size = same.hypot(dx, dy);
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
    if (busy || foe.boss || foe.safe || foe.vanished || this.swapWait || same.hypot(foe.x - this.x, foe.y - this.y) > SWAP_REACH) return this.tell("fizzle");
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

  // ----- Latching on, slipping, and getting smashed -----
  do_cling() {
    const foe = this.mate(), { cling } = this.moveInfo(this.clingMove); this.safe = Math.max(this.safe, 2);
    if (foe.state !== "clung" || foe.partner !== this.index) { this.airJump = true; this.vy = 6; this.vx = 0; return this.go("free"); }
    const on = { face: foe.stats.tall * 0.62, legs: 0.05, wrap: foe.stats.tall * 0.25 }[cling.at];
    this.x = foe.x; this.y = foe.y + on; this.vx = this.vy = this.kx = this.ky = 0;
    if (this.time % cling.every === 0) { foe.percent = Math.min(999, foe.percent + cling.damage); foe.tell("chew"); }
    const finished = this.time >= cling.every * cling.ticks || foe.y < -3;
    if (!finished && this.clingLeft > 0) return;
    foe.safe = 0; foe.grabSafe = 60; this.y = foe.y + on; this.grounded = false; this.airJump = true; this.onceUsed = false; this.vy = 7; this.vx = -this.facing * 3; this.go("free");
    if (!finished) { foe.go("free"); foe.vy = 3; foe.grounded = false; foe.platform = null; foe.tell("escape"); return; }
    takeHit(this.match, this, foe, Object.assign({}, cling.end, { grow: cling.end.grow * this.stats.power }), this.facing, { x: foe.x, y: foe.y + 1 });
  }
  do_clung() {
    const by = this.mate(); this.vx = 0; this.safe = 2;
    if (by.state !== "cling" || by.partner !== this.index) { this.grabSafe = 50; return this.go("free"); }
    for (const b of INPUTS) if (this.pressed(b)) by.clingLeft -= 6;                 // mash to shake it off!
  }
  slipOn(frames) {                       // feet up, head down
    if (this.item) this.match.dropItem(this);
    this.vx = this.facing * 3; this.dizzyFor = frames; this.dazeSafe = 240; this.tell("slip"); this.go("slip");
  }
  canSlip() { return this.grounded && !this.safe && !this.vanished && !this.dazeSafe && ["free", "attack", "land", "squat", "roll", "shield", "grab", "hurt"].includes(this.state); }
  do_slip() { this.vx = toward(this.vx, 0, 8 * FRAME); if (this.time >= 34) { this.go("dizzy"); this.tell("dazed"); } }
  do_faint() {                                        // out cold. Anyone can walk up and hit you
    this.vx = toward(this.vx, 0, 22 * FRAME);
    if (this.time > this.faintFor) { this.safe = Math.max(this.safe, 18); this.landing = 10; this.go("land"); }
  }
  do_smash() { this.safe = 2; this.vx = this.vy = this.kx = this.ky = 0; if (!this.match.smash) this.go("free"); }
  do_smashed() { this.safe = 2; this.vx = this.vy = this.kx = this.ky = 0; if (!this.match.smash) this.go("free"); }

  // ----- Grabbing and throwing -----
  // Shield + attack. It goes right through shields.
  startGrab() { this.vx *= 0.6; this.go("grab"); this.tell("reach"); }
  do_grab() { this.vx = toward(this.vx, 0, 30 * FRAME); if (this.time >= 34) this.go("free"); }     // the reaching is in checkGrabs
  // Who am I fighting? With three of you: whoever is closest
  other() { return this.match.nearest(this); }
  // Who am I holding, or who's holding me? That stays the same, even if somebody else comes closer
  mate() { return this.match.fighters[this.partner]; }
  pairUp(foe) { this.partner = foe.index; foe.partner = this.index; }
  do_holding(input, way) {
    const foe = this.mate(); this.vx = 0;
    if (foe.state !== "held" || foe.partner !== this.index) return this.go("free");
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
    const foe = this.mate(); this.vx = 0;
    if (this.time === 5 && this.throwName === "back") this.facing = -this.facing;
    if (this.time <= 10 && (foe.state !== "held" || foe.partner !== this.index)) return this.go("free");
    if (this.time === 10) {
      const t = THROWS[this.throwName], power = this.stats.power;
      foe.safe = 0; foe.grabSafe = 50;
      takeHit(this.match, this, foe, { damage: t.damage, base: t.base, grow: t.grow * power, angle: t.angle }, this.facing, { x: foe.x, y: foe.y + 1 });
      this.tell("throw", { name: this.throwName });
    }
    if (this.time >= 26) this.go("free");
  }
  do_held() {
    const by = this.mate();
    if (by.partner !== this.index || by.state !== "holding" && !(by.state === "throw" && by.time <= 10)) { this.grounded = false; this.grabSafe = 50; return this.go("free"); }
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
    const kept = { percent: 0, x: this.match.crowd ? (this.index - 1) * 3 : this.index ? 2 : -2, y: 7.2 };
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
      const fall = (this.stats.fall || 1) * (this.place.float || 1), falling = this.fastFall || slamming ? FAST_FALL_SPEED : FALL_SPEED * fall;
      const pull = this.state === "hurt" ? 24 : this.state === "airDodge" ? 14 : this.state === "free" || this.state === "helpless" ? GRAVITY * fall : GRAVITY;
      this.vy = Math.max(this.vy - pull * FRAME, -falling);
      if (this.fastFall && this.vy < 0) this.vy = -FAST_FALL_SPEED;
    }
    const launch = same.hypot(this.kx, this.ky);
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
      if (move.slam) { this.match.sendWaves(this, move.slam.wave === undefined ? "stinkWave" : move.slam.wave); this.vx = 0; this.landing = 24; this.go("land"); return; }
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
  return dx * dx + dy * dy < (r + wide) * (r + wide);
}
function takeHit(match, attacker, target, hit, way, spot) {
  if (target.safe > 0 || target.state === "gone") return false;
  const by = attacker ? attacker.index : undefined; if (attacker && target.state !== "shield") target.blame = [by, match.time];      // if they fall out soon, that's your knockout
  if (target.boss) return target.ouch(match, attacker, hit, way, spot);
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
  if (match.wantSmashes && !hit.smash && attacker) for (const [f, share] of [[attacker, METER_HITTING], [target, METER_HURT]]) {
    const before = f.smashReady(); f.meter = Math.min(METER_FULL, f.meter + hit.damage * share); if (!before && f.smashReady()) f.tell("ready");
  }
  const speed = (hit.base + hit.grow * target.percent / 100) / target.stats.weight;
  if (toughNow(target) > speed) {                    // Otis doesn't even notice
    target.freeze = Math.round(pause / 2); target.tell("hit", { x: spot.x, y: spot.y, damage: hit.damage, speed: 5, way, by }); return pause;
  }
  if (hit.daze && !target.dazeSafe && target.grounded) {
    target.vx = target.kx = target.ky = 0; target.facing = -way; target.freeze = pause; target.vanished = false;
    target.dizzyFor = hit.daze; target.dazeSafe = 240; target.go("dizzy");
    target.tell("hit", { x: spot.x, y: spot.y, damage: hit.damage, speed: 5, way, by }); target.tell("dazed"); return pause;
  }
  let angle = hit.angle;
  if (angle < 0 && target.grounded) angle = 70;      // can't be knocked down through the floor, so bounce
  const a = angle * Math.PI / 180;
  target.vx = target.vy = 0;
  target.kx = same.cos(a) * speed * way; target.ky = same.sin(a) * speed;
  target.tumbling = speed > TUMBLE_SPEED;
  target.facing = -way; target.freeze = pause; target.fastFall = false; target.hovering = false;
  target.stun = Math.round(4 + speed * STUN_PER_SPEED);
  if (target.ky > 0.5) { target.grounded = false; target.platform = null; }
  target.vanished = false;
  if (target.tumbling) match.dropItem(target);       // a big hit knocks it out of your hand
  if (hit.slow) { target.slowed = hit.slow; target.tell("honeyed"); }
  if (hit.mix && !target.mixed) { target.mixed = hit.mix; target.tell("mixed"); }
  target.go("hurt");
  target.tell("hit", { x: spot.x, y: spot.y, damage: hit.damage, speed, way, by });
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
    if (options.seed !== undefined) { this.dice = options.seed; this.random = () => { this.dice = (Math.imul(this.dice, 1664525) + 1013904223) >>> 0; return this.dice / 4294967296; }; }      // online: both computers roll the same dice
    this.ground = { x: 0, y: 0, wasY: 0, half: this.stage.half };
    this.platforms = this.stage.platforms.map(p => Object.assign({}, p)); this.movePlatforms(); this.slime = null;
    this.items = []; this.wantItems = !!options.items; this.nextItem = 300;
    this.wantSmashes = !!options.smashes; this.smash = null; this.showing = 0;       // lying around, waiting to be picked up
    this.crowd = kinds.length > 2;                     // three's a crowd!
    this.fighters = kinds.map((kind, i) => makeFighter(this, i, kind, this.crowd ? (i - 1) * 4.5 : i ? 3 : -3, this.crowd ? (i === 2 ? -1 : 1) : i ? -1 : 1));
  }
  // Everybody you can fight. Whoever lost all their lives is just watching
  rivals(me) { return this.crowd ? this.fighters.filter(f => f !== me && (f.lives > 0 || this.endless)) : this.fighters.filter(f => f !== me); }
  nearest(me, spot = me) {
    if (!this.crowd) return this.fighters[1 - me.index];
    let best = null, least = Infinity;
    for (const f of this.rivals(me)) { const dx = f.x - spot.x, dy = f.y - spot.y, far = dx * dx + dy * dy + (["gone", "entry"].includes(f.state) ? 1e6 : 0); if (far < least) { least = far; best = f; } }
    return best || this.fighters[me.index ? 0 : 1];
  }
  // Somebody left an online fight. Their fighter goes home too
  quit(f) { if (this.winner !== null || f.lives <= 0) return; this.dropItem(f); f.lives = 1; f.blame = null; this.knockOut(f); }
  // inputs: for each fighter, { left: true, attack: true, ... }
  step(inputs) {
    this.events.length = 0; inputs.forEach((input, i) => { if (input && input.quit) this.fighters[i].quitting = true; });
    if (this.countdown > 0) { this.countdown--; if (this.countdown === 0) this.events.push({ type: "start" }); return; }
    if (this.showing > 0) { this.showing--; return; }       // everyone freezes and watches
    if (this.smash && this.smash.caught) { this.moveSmash(); return; }      // the movie's on! Nobody moves until it's over
    this.time++;
    this.movePlatforms();
    this.fighters.forEach((f, i) => f.step(this.winner === null ? inputs[i] || {} : {}));
    this.moveShots();
    if (this.smash) this.moveSmash();
    if (this.stage.slime) this.moveSlime(this.stage.slime);
    this.moveItems();
    this.checkHits();
    this.checkGrabs();
    this.keepApart();
    for (const f of this.fighters) this.checkOut(f);
    for (const f of this.fighters) if (f.quitting) this.quit(f);
    if (this.crowd) for (const f of this.fighters) this.whoWon(f);      // look once everybody has fallen: all at once is a tie
  }
  // ----- Final Smashes -----
  startSmash(f) {
    const s = SMASHES[f.kind], half = this.stage.half; f.meter = 0; f.vx = f.vy = f.kx = f.ky = 0; f.go("smash"); f.safe = 2;
    const z = this.smash = { who: f.index, kind: f.kind, s, t: 0, x: f.x, y: f.y, way: f.facing, caught: 0, pass: 0, size: 0, zones: [], blocked: 0, target: this.nearest(f).index };       // target: who got caught. Until then, a good guess
    if (s.type === "vortex") { z.x = limit(f.x + f.facing * s.away, 1.5 - half, half - 1.5); z.y = Math.max(0, f.platform ? f.y : 0); }
    if (s.type === "swarm") z.y += 2.4;
    if (s.type === "rain") z.drops = [...Array(s.count)].map((_, i) => ({ at: 26 + i * s.gap, x: f.facing * (-half + 0.6 + (i + 0.5) / s.count * (half * 2 - 1.2)) }));
    this.showing = s.show || SMASH_SHOW; f.tell("smash", { name: s.name });
  }
  moveSmash() {
    const z = this.smash, { s } = z, me = this.fighters[z.who], foe = this.fighters[z.target]; z.t++;
    if (z.caught) {
      const { long, hits } = SMASH_MOVIES[z.kind];
      if (hits.includes(++z.caught)) { foe.percent = Math.min(999, foe.percent + MOVIE_DAMAGE / hits.length); foe.tell("smashTick"); }
      if (z.caught < long) return;
      this.smash = null; if (me.state === "smash") me.go("free"); foe.safe = 0; foe.tell("smashEnd", { kind: z.kind, by: z.who });
      if (s.type === "tears") {                            // Sage's puppy eyes: no launch, but you're out cold!
        Object.assign(foe, { y: 0, grounded: true, platform: null, percent: Math.min(999, foe.percent + s.damage) }); foe.faintFor = s.faint; foe.go("faint"); return;
      }
      foe.go("free"); takeHit(this, me, foe, Object.assign({}, SMASH_HIT, { smash: true }), ["sweep", "beam", "vacuum"].includes(s.type) ? z.way : Math.sign(foe.x - me.x) || z.way, { x: foe.x, y: foe.y + 0.9 }); return;
    }
    z.zones = smashZones(z, this);
    if (z.blocked > 0) z.blocked--;
    for (const foe of this.rivals(me)) for (const zone of z.zones) {
      if (foe.safe || foe.vanished || ["gone", "entry"].includes(foe.state) || Math.abs(foe.x - zone.x) > zone.w + foe.stats.wide * 0.7 || foe.y > zone.y + zone.h || foe.y + foe.stats.tall < zone.y - zone.h) continue;
      if (foe.state === "shield") {                       // a shield can take a little of this. Not much!
        if (!z.blocked) { z.blocked = 16; foe.shield -= 17; foe.tell("block", { x: foe.x, y: foe.y + 1, damage: 12 }); if (foe.shield <= 0) foe.breakShield(); }
        continue;
      }
      this.dropItem(foe); z.caught = 1; z.target = foe.index; z.side = Math.sign(foe.x - z.x) || 1;
      Object.assign(foe, { grounded: false, platform: null, vx: 0, vy: 0, kx: 0, ky: 0, freeze: 0, stun: 0, tumbling: false, safe: 2, percent: Math.min(999, foe.percent + SMASH_HIT.tick) });
      foe.go("smashed"); foe.tell("smashCaught", { by: z.who });
      // Where they'll be when the movie's over
      const half = this.stage.half, spot = { tears: [limit(z.x + z.side * 1.9, 0.6 - half, half - 0.6), 0], sweep: [limit(z.x + z.way * 3, -half - 1, half + 1), 1.6], vacuum: [z.x + z.way * 0.9, z.y + 0.3], burst: [z.x + z.side * 2, z.y + 1.2], vortex: [z.x, z.y + 1.2], swarm: [z.x, z.y - 0.6], meteor: [foe.x, foe.y] }[s.type] || [foe.x, foe.y + 0.7];
      [foe.x, foe.y] = spot; return;
    }
    if (s.free === z.t && me.state === "smash") me.go("free");
    if (z.t >= s.lasts) { this.smash = null; if (me.state === "smash") me.go("free"); this.events.push({ type: "smashMissed", who: z.who, x: z.x, y: z.y }); }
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
      const { slip } = ITEMS[item.type];
      if (slip && item.resting) for (const f of this.fighters) if (!item.gone && f.canSlip() && f.y === item.on.y && Math.abs(f.x - item.x) < 0.45 + f.stats.wide * 0.4) { item.gone = true; f.slipOn(slip); }
      for (const f of this.fighters) {
        if (item.gone || item.wait || f.boss || f.item || f.vanished || !["free", "land", "squat"].includes(f.state) || !touches(item.x, item.y + 0.3, 0.3, f)) continue;
        const { heal } = ITEMS[item.type];
        if (ITEMS[item.type].slip) continue;             // nobody picks that up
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
          if (move.cling) { this.latchOn(f, target); continue; }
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
  latchOn(f, foe) {
    if (foe.boss) {                                    // nothing to hold on to: take one big bite instead
      const { cling } = f.moveInfo(f.move); f.already.push(foe.index);
      takeHit(this, f, foe, { damage: Math.round((cling.damage * cling.ticks + cling.end.damage) * 0.7) }, f.facing, { x: f.x + f.facing * 0.5, y: f.y + 0.8 }); return;
    }
    if (foe.safe || foe.grabSafe || f.state !== "attack" || ["hurt", "down", "gone", "entry", "ledge", "climb", "held", "holding", "throw", "cling"].includes(foe.state)) return;
    f.clingMove = f.move; f.clingLeft = 40 + Math.min(60, foe.percent * 0.5); f.facing = Math.sign(foe.x - f.x) || f.facing; f.pairUp(foe); f.go("cling"); f.grounded = false; f.platform = null;
    foe.vx = foe.kx = foe.ky = 0; foe.vy = Math.min(0, foe.vy); foe.freeze = 0; foe.stun = 0; foe.fastFall = false; foe.vanished = false; foe.buffer = {}; foe.facing = -f.facing; foe.go("clung"); foe.safe = 2;
    f.tell("latch");
  }
  checkGrabs() {
    const caught = []; for (const f of this.fighters) if (f.state === "grab" && f.time >= 7 && f.time <= 10) for (const foe of this.rivals(f)) {
      const ahead = (foe.x - f.x) * f.facing;
      if (ahead > -0.3 && ahead < GRAB_REACH + f.stats.wide + foe.stats.wide - 0.8 && Math.abs(foe.y - f.y) < 0.9 && !foe.safe && !foe.grabSafe && !foe.vanished &&
        !["hurt", "down", "gone", "entry", "ledge", "climb", "held", "holding", "throw"].includes(foe.state)) { caught.push([f, foe]); break; }
    }
    for (const [f, foe] of caught) {
      if (f.state !== "grab") continue;                // somebody grabbed you first
      if (caught.some(([a, b]) => a === foe && b === f)) { for (const one of [f, foe]) { one.go("free"); one.kx = -one.facing * 8; one.grabSafe = 20; one.tell("escape"); } continue; }     // you grabbed each other!
      if (foe.state === "held") continue;              // somebody else was faster
      f.pairUp(foe);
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
  sendWaves(f, type) {
    f.tell("slam", { wave: type });
    if (!type) return;
    for (const way of [-1, 1]) {
      const shot = { type, owner: f.index, x: f.x + way * 0.6, y: f.y, vx: SHOTS[type].vx * way, vy: 0, age: 0, done: null, floor: f.platform };
      this.shots.push(shot); f.tell("shoot", { shot, move: type, quiet: true });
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
          if (s.slip) { if (!target.canSlip()) continue; target.percent = Math.min(999, target.percent + s.damage); target.slipOn(s.slip); shot.done = "hit"; break; }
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
        if (s.stick || s.spring || s.slip || target.index === shot.owner || target.vanished || !touches(shot.x, shot.y + (s.wave ? 0.3 : 0), s.r + (s.widen || 0) * shot.age, target)) continue;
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
        if (s.bounce && !shot.bounced) { shot.bounced = true; shot.vy = s.bounce; shot.y += 0.12; this.events.push({ type: "bounced", who: shot.owner, x: shot.x, y: shot.y }); break; }
        if (s.stick || s.slip) { shot.waiting = true; shot.age = 0; shot.vx = shot.vy = 0; this.events.push({ type: "trapSet", who: shot.owner, x: shot.x, y: shot.y }); break; }
        shot.done = "floor";
      }
      if (s.field && !shot.field && shot.age > s.life) this.openField(shot);
      if (!shot.done && !shot.field && (shot.age > s.life || shot.y < this.stage.blast.bottom)) shot.done = "fizzle";
    }
    this.shots = this.shots.filter(shot => !shot.done);
  }
  keepApart() {             // two kids can't stand in the same spot
    for (let i = 0; i < this.fighters.length; i++) for (let j = i + 1; j < this.fighters.length; j++) this.pushApart(this.fighters[i], this.fighters[j]);
  }
  pushApart(a, b) {
    if (!a.grounded || !b.grounded || a.y !== b.y || [a, b].some(f => ["roll", "gone", "down", "faint", "holding", "throw", "held", "cling", "clung", "smash", "smashed"].includes(f.state) || f.vanished)) return;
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
    if (f.boss || f.state === "gone" || f.state === "entry") return;
    // Flying off the top only counts if you were knocked there
    if (Math.abs(f.x) < side && f.y > bottom && !(f.y > top && f.state === "hurt")) return;
    this.knockOut(f);
  }
  knockOut(f) {
    const { side, top, bottom } = this.stage.blast; f.falls++; f.lives--;
    // Who gets the point? With three: whoever hit them last, if that wasn't ages ago
    const by = this.crowd ? f.blame && this.time - f.blame[1] < 480 ? this.fighters[f.blame[0]] : null : this.fighters[1 - f.index];
    if (by) by.kos++; f.blame = null;
    f.tell("out", { lives: f.lives, x: limit(f.x, -side, side), y: limit(f.y, bottom, top) });
    f.vx = f.vy = f.kx = f.ky = 0; f.go("gone");
    if (!this.crowd) this.whoWon(f);
  }
  whoWon(f) {
    if (f.lives <= 0 && !this.endless && this.winner === null) {
      const left = this.fighters.filter(one => one.lives > 0); if (left.length > 1) return;       // the other two fight on!
      this.winner = left.length ? left[0].index : -1;    // -1 = a tie: everybody out at once
      if (left.length) left[0].cheering = true;
      this.events.push({ type: "win", who: this.winner });
    }
  }
}

if (typeof module !== "undefined") module.exports = { same, Fighter, BOSSES, takeHit, touches, pullIn, FRAME, STAGES, ITEMS, SMASHES, SMASH_MOVIES, METER_FULL, Match, MOVES, OWN_MOVES, SHOTS, THROWS, KINDS, STAGE, INPUTS, LIVES, limit };
