// =====================================================================
// arcade.js: ARCADE MODE
// Uncle Ed spilled his Grumpy Smoothie on the whole World. Win 6 fights to
// cheer everybody up, then face The World himself.
//   Part 1. The words             Part 4. The ladder screen
//   Part 2. Who you'll fight      Part 5. Winning, losing and the ending
//   Part 3. Saving
// Want to change the story? Everything anyone says is in Part 1.
// =====================================================================

// ----- Part 1. The words -----
// Each line is [who's talking, what they say]. "" = the storyteller
const INTRO = [
  ["uncleEd", "Behold! My Grumpy Smoothie! One sip, and nobody will ever smile again. Heh heh heh..."],
  ["uncleEd", "Now I'll just carry it over he... whoa... WHOOPS!"],
  ["", "He tripped. The whole smoothie spilled all over... the whole World."],
  ["theWorld", "GRRRRR! Who put SMOOTHIE on my OCEANS? Now EVERYBODY is going to be grumpy!"],
  ["", "Win six fights to cheer everybody up. Then it's you against The World!"]
];
const INTRO_ED = [["uncleEd", "Okay. So. I made a Grumpy Smoothie. And I MAY have spilled it on the entire World."], ["theWorld", "GRRRRR! ED! WHAT DID YOU DO?"], ["uncleEd", "Heh... I'll go fix it. Nobody tell the kids."]];
// taunt = before the fight, while they're grumpy.  after = when you've cheered them up
const TALK = {
  sage:       { taunt: "I'm not grumpy! YOU'RE grumpy! Now hold still while I cartwheel at you.", after: "Hey, I feel like glitter again! Go get 'em. I'll be cheering the loudest." },
  phoenix:    { taunt: "My magic says you lose. I checked it three times.", after: "Huh. My magic was being grumpy too. Here, take some luck with you!" },
  unclePoop:  { taunt: "I stink, and I'm in a stinky mood. That's double stink!", after: "Ahh, much better. I still stink, though. That part's just me." },
  poopiest:   { taunt: "BOW to the king! Then go away! Then come back and bow AGAIN!", after: "The king is pleased. The king would also like a hug." },
  pooperton:  { taunt: "Good day. I said GOOD DAY! And I don't even mean it!", after: "Ahem. Terribly sorry, old chap. Do have a good day. A real one." },
  redy:       { taunt: "I'm SO mad I turned red! ...Wait. I was already red.", after: "Boing! I feel bouncy again! Thank you, thank you, thank you!" },
  babyBear:   { taunt: "Somebody ate my honey. Was it YOU? It looks like it was you.", after: "Oh. The honey was behind me the whole time. Sorry! Want some?" },
  uncleEd:    { taunt: "Fine, it was me! But if you beat me, you still have to deal with HIM. Heh heh...", after: "Okay, okay, I'm sorry! The World is up on the Moon. He's REALLY mad. Good luck!" },
  otis:       { taunt: "Grrrrr. (That's dog for: I'm grumpy and I don't know why.)", after: "WOOF! (That's dog for: you're my best friend now. Throw something!)" },
  daisy:      { taunt: "Awoooo! No walks! No belly rubs! Only GRUMPS!", after: "Awoo? Okay. ONE belly rub. Maybe nine." },
  beard:      { taunt: "Scritch. Scratch. SCRITCH. (It looks very grumpy, for hair.)", after: "Scritch! (It fluffed itself up. You think that means thank you.)" },
  bumblebee:  { taunt: "Blub. Blub BLUB. (He didn't get his flakes today.)", after: "Blub! (He got his flakes. All is forgiven.)" },
  cleanQueen: { taunt: "Who made this MESS? There's smoothie EVERYWHERE! Nobody leaves until it sparkles!", after: "There. Spotless, and so is my mood. Now go wash that planet!" },
  blocky:     { taunt: "| |", after: "| | (Somehow, you can tell he's smiling.)" },
  gingy:      { taunt: "Run, run, as slow as you can! I'm too grumpy to even rhyme it right!", after: "Sweet! I'm feeling like a smart cookie again. Go crumble that grump!" },
  butt:       { taunt: "Pfffffft.", after: "Pfft! (That one sounded happier.)" },
  theWorld:   { taunt: "YOU! You're tiny! I have MOUNTAINS bigger than you! I'm going to roll RIGHT OVER you!", after: "Hey... the smoothie's all gone. I feel... sunny! With a chance of HUGS!" }
};
const ENDINGS = {
  sage: "Sage did a cartwheel all the way around the World. It took a while. She used a LOT of glitter, and you can still see it from space.",
  phoenix: "Phoenix opened a portal home in time for dinner. Then he opened one more, straight to dessert.",
  unclePoop: "The World asked Uncle Poop to visit every country. The World then asked Uncle Poop to please visit a bathtub.",
  poopiest: "Poopiest was crowned King of the World! His first law: corn for everybody. His second law: more corn.",
  pooperton: "Pooperton threw the fanciest party in the World, and the World came. He wore a very, very big hat.",
  redy: "Redy bounced so high with joy that she's now officially a moon. She waves every time she goes by.",
  babyBear: "Baby Bear planted a flower in every country. The bees say it's the best World they've ever had.",
  uncleEd: "Uncle Ed threw his blender away forever. ...Okay, he put it in a closet. ...Okay, he's making a Happy Smoothie. Careful, Ed!",
  otis: "Otis licked the World from top to bottom. It's never been so clean, or so slobbery.",
  daisy: "Daisy did zoomies around the equator. Twice. Then she dug a hole and came out on the other side.",
  beard: "My Beard found a new face to live on: the World's! It covers half of the North Pole, and it's very cozy.",
  bumblebee: "Bumblebee has 5 oceans to swim in now. He looked at all of them. Then he went home to his tank, because that's where the flakes are.",
  cleanQueen: "Clean Queen washed all the smoothie off the World. Then she handed Uncle Ed a mop. He's still mopping.",
  blocky: "They built a statue of Blocky. It took four seconds. It's a square.",
  gingy: "Gingy told her whole class how she saved the World. For show and tell, she brought the World.",
  butt: "The Moon got one good look at My Butt and said, \"Finally! Somebody who understands me.\""
};

// ----- Part 2. Who you'll fight -----
const BOSS = "theWorld";
// One from each row, picked by luck, so every trip up the ladder is a little different
const ROWS = [["blocky", "beard", "babyBear", "bumblebee"], ["gingy", "redy", "otis"], ["daisy", "cleanQueen", "butt"], ["poopiest", "pooperton", "unclePoop"]];
// How tough each fight is: [computer level, lives] for fights 1 to 6
const TOUGH = {
  Easy:   [["Easy", 1], ["Easy", 1], ["Easy", 1], ["Easy", 2], ["Easy", 2], ["Easy", 2]],
  Medium: [["Easy", 1], ["Easy", 2], ["Medium", 2], ["Medium", 2], ["Medium", 2], ["Medium", 3]],
  Hard:   [["Medium", 2], ["Medium", 2], ["Hard", 2], ["Hard", 2], ["Hard", 3], ["Hard", 3]]
};
const TIRED_OUT = 15, MOST_TIRED = 60;                     // every time they beat you, they start the next try with this much damage
function makeLadder(hero) {
  const last = hero === "uncleEd" ? "unclePoop" : "uncleEd", rows = ROWS.map(row => pick(row.filter(kind => kind !== hero && kind !== last)));      // Uncle Ed can't fight himself. He'll have to face his stinky side!
  return [...rows, hero === "sage" ? "phoenix" : hero === "phoenix" ? "sage" : pick(["sage", "phoenix"]), last, BOSS];
}
const stageFor = kind => kind === BOSS ? "moon" : Object.keys(STAGES).find(name => STAGES[name].home === kind);

// ----- Part 3. Saving -----
// Your spot on the ladder is kept on this computer, so you can stop and come back
let run = null, champions = {};                          // run = { hero, foes, rung, tries, falls, skill }.  champions = { sage: "Hard" }: who has won it, and how
try { const saved = JSON.parse(localStorage.getItem("worldArcade")) || {}; champions = saved.champions || {}; if (saved.run && LOOKS[saved.run.hero] && saved.run.foes.every(kind => LOOKS[kind] || kind === BOSS)) run = saved.run; } catch (e) { /* saving is off here, and that's fine */ }
function saveArcade() { try { localStorage.setItem("worldArcade", JSON.stringify({ run, champions })); } catch (e) { /* same */ } }
const moonOpen = () => Object.keys(champions).length > 0;
const continuing = () => run && run.hero === picks[0] && run.rung > 0;

// ----- Part 4. The ladder screen -----
let telling = [], afterwards = null, beside = BOSS;        // lines left to say, what happens after them, and who's standing next to you
function startArcade() {
  startSound();
  if (continuing()) return climb([["", "Welcome back! You're on fight " + (run.rung + 1) + " of " + run.foes.length + "."]]);
  run = { hero: picks[0], foes: makeLadder(picks[0]), rung: 0, tries: 0, falls: 0, skill }; saveArcade(); climb(run.hero === "uncleEd" ? INTRO_ED : INTRO);
}
// Say these lines, then let the next one talk big, then fight
function climb(lines) { const foe = run.foes[run.rung]; openLadder([...lines, [foe, TALK[foe].taunt]], () => startMatch("arcade"), "Fight!"); setTimeout(() => { if (picking && tab === "ladder") getStage(stageFor(foe)); }, 600); }
function openLadder(lines, then, last) {
  playing = false; letGo(); picking = true; hushed = false; looking = null; tab = "ladder"; document.body.classList.add("menu", "picking", "laddering"); document.body.classList.remove("touring", "learning");
  $("big").className = ""; hideSmash(); telling = lines.slice(); afterwards = then; $("next").dataset.last = last; cheers = [0, 0]; drawRungs(); tellNext();
}
function tellNext() {
  if (!telling.length) { const then = afterwards; afterwards = null; if (then) then(); return; }
  const [who, words] = telling.shift(), before = beside, foe = run.foes[Math.min(run.rung, run.foes.length - 1)];
  beside = who && who !== run.hero ? who : who ? beside : telling.length ? beside : foe; if (beside === run.hero) beside = foe;
  if (before !== beside || !match.idle || match.fighters[1].kind !== beside || match.fighters[0].kind !== run.hero) meet();
  $("teller").textContent = who ? statsOf(who).name : ""; $("teller").hidden = !who; $("words").textContent = words; $("next").textContent = telling.length ? "Next" : $("next").dataset.last; $("skip").hidden = telling.length < 2;
  SOUNDS.pickUp(); $("next").focus({ preventScroll: true });
}
function drawRungs() {
  $("rungs").replaceChildren(...run.foes.map((kind, i) => {
    const spot = document.createElement("li"), photo = document.createElement("img"), secret = kind === SECRET && !unlocked && i > run.rung, name = secret ? "???" : statsOf(kind).name;
    spot.className = i < run.rung ? "done" : i === run.rung ? "now" : ""; if (secret) spot.classList.add("secret"); spot.style.setProperty("--color", lookOf(kind).color); photo.alt = name + (i < run.rung ? ", done" : ""); photo.src = "pictures/" + kind + ".jpg"; spot.append(photo); return spot;
  }));
  $("ladder-levels").hidden = run.rung > 0 || run.tries > 0; $("restart").hidden = !run.rung || run.rung >= run.foes.length; $("leave").hidden = run.rung >= run.foes.length;
  for (const name in LEVELS_OF_BRAIN) $("ladder-" + name).setAttribute("aria-pressed", run.skill === name);
}
$("next").onclick = tellNext;
$("skip").onclick = () => { telling = telling.slice(-1); tellNext(); };
$("leave").onclick = () => { choosing = 0; openMenu("pick"); hint("Your spot on the ladder is saved."); };
$("restart").onclick = () => { run = null; startArcade(); };
for (const name in LEVELS_OF_BRAIN) $("ladder-" + name).onclick = () => { run.skill = skill = name; saveArcade(); drawRungs(); showLabels(); };

// ----- Part 5. Winning, losing and the ending -----
const arcadeFoe = () => run.foes[run.rung];
const headStart = () => Math.min(MOST_TIRED, run.tries * TIRED_OUT);
// Called by startMatch in menu.js, once the match exists
function setUpArcade(match) {
  const foe = match.fighters[1];
  if (foe.boss) { foe.setLevel(run.skill); foe.percent = foe.health * headStart() / 150; return null; }
  const [level, lives] = TOUGH[run.skill][run.rung]; foe.lives = foe.startLives = lives; foe.percent = headStart(); return new Brain(level);
}
function arcadeOver() {
  run.falls += match.fighters[0].falls;
  if (match.winner !== 0) { run.tries++; saveArcade(); openMenu("over"); return; }
  const beaten = arcadeFoe(); run.rung++; run.tries = 0; saveArcade();
  if (run.rung < run.foes.length) climb([[beaten, TALK[beaten].after]]); else theEnd();
}
function theEnd() {
  const { hero, skill: level, falls } = run, order = Object.keys(LEVELS_OF_BRAIN), better = order.indexOf(level) > order.indexOf(champions[hero]), firstWin = !moonOpen(), newFriend = !unlocked;
  if (better) champions[hero] = level;
  const gifts = [newFriend && "Uncle Ed", newFriend && "his house", firstWin && "the Moon"].filter(Boolean), done = run; run = null; saveArcade(); run = done;      // saved as finished, but this screen still needs it
  getFighter(BOSS).glad = true;
  openLadder([[BOSS, TALK[BOSS].after], ["", ENDINGS[hero]], ["", "THE END! You saved the World on " + level + (falls ? ", and only got knocked out " + falls + (falls === 1 ? " time." : " times.") : " without getting knocked out even once! WOW!") + (gifts.length ? " You unlocked " + (gifts.length > 2 ? "Uncle Ed, his house and the Moon" : gifts.join(" and ")) + "!" : "")]], () => {
    getFighter(BOSS).glad = false; run = null; choosing = 0; openMenu("pick"); if (newFriend) unlockSecret(); showSecret(); showStars();
  }, "Back to the fighters");
  cheers = [1e9, 1e9]; SOUNDS.win();
}
function showStars() { for (const kind in LOOKS) { const card = $("pick-" + kind); card.classList.toggle("won", !!champions[kind]); card.title = champions[kind] ? "Saved the World on " + champions[kind] : ""; } }
showStars(); showSecret(); showLabels();
