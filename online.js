// =====================================================================
// online.js: PLAYING WITH A FRIEND ON ANOTHER COMPUTER
//
// THE BIG IDEA: we don't send the fight, we send the BUTTONS.
// Every computer plays the whole fight itself. Same start + same buttons
// = same fight. So a computer never moves on until it knows which buttons
// EVERYBODY pressed. That's called "lockstep", like two people marching.
//
//   Part 1. Finding each other      Part 4. Marching in lockstep
//   Part 2. Talking                 Part 5. The referee
//   Part 3. The room                Part 6. The little window
//
// Whoever makes the room is the "host". The host decides everything (who
// picked whom, which stage), so the computers can never disagree.
// The others, the "guests", ask nicely. PeerJS (lib/peerjs.min.js)
// introduces the computers. After that they talk directly.
//
// THREE PLAYERS? Both guests talk to the host, and the host passes it on,
// like the kid in the middle when you play telephone (but without mistakes).
// =====================================================================

let online = null;            // nothing while you play offline. Part 1 says what's inside
const mySide = () => !online ? 0 : online.fight ? online.fight.me : online.me;             // which fighter is mine? 0, 1 or 2
const LETTERS = "BCDFGHJKLMNPQRSTVWXZ";                     // room codes have no vowels, so they can't spell anything rude. Uncle Poop is disappointed
const ROOM_NAME = "sage-phoenix-vs-the-world-", QUIET_TOO_LONG = 20000, MOST_PLAYERS = 3;

// ----- Part 1. Finding each other -----
function loadPeer() {                                       // only fetched if you play online
  if (window.Peer) return Promise.resolve();
  return new Promise((done, fail) => { const script = document.createElement("script"); script.src = "lib/peerjs.min.js"; script.onload = done; script.onerror = () => { script.remove(); fail(); }; document.head.append(script); });
}
const makeCode = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), n => LETTERS[n % LETTERS.length]).join("");
async function goOnline(code) {                             // no code = make a new room
  // friends: everybody I'm talking to. A guest only talks to the host. Each has a line, and a seat (which player they are)
  leaveRoom(); const host = !code, room = online = { host, me: host ? 0 : 1, code: code || makeCode(), friends: [], friend: false, ready: [false], fight: null, paused: {}, early: [] };
  showOnline("busy", host ? "Making a room..." : "Looking for room " + code + "...");
  try { await loadPeer(); } catch (e) { if (online === room) trouble("I couldn't load the online part. Is the internet on?"); return; }
  if (online !== room) return;                              // they changed their mind while we were loading
  // tests can use their own matchmaker (window.MATCHMAKER). Everybody else gets the free one from PeerJS
  const peer = room.peer = new Peer(host ? ROOM_NAME + room.code : undefined, Object.assign({ debug: 0 }, window.MATCHMAKER));
  room.giveUp = setTimeout(() => { if (online === room && !room.friend && !(host && room.open)) trouble(host ? "The matchmaker isn't answering. Try again in a bit." : "I couldn't get through to that room. Check the code. Some school and office networks block this, too."); }, 20000);
  peer.on("open", () => { if (online !== room || room.open) return; room.open = true; if (host) showOnline("waiting"); else connect(room, peer.connect(ROOM_NAME + code, { reliable: true, serialization: "raw" })); });
  peer.on("connection", line => { if (online === room) connect(room, line); else line.close(); });
  peer.on("disconnected", () => { if (online === room && (host || !room.friend) && !peer.destroyed) setTimeout(() => { if (online === room && peer.disconnected && !peer.destroyed) peer.reconnect(); }, 1500); });      // only the matchmaker hung up. Friends who are here stay here
  peer.on("error", e => {
    if (online !== room || room.friend) return;
    if (e.type === "unavailable-id") { goOnline(); return; }                                 // somebody has that code already. Roll again!
    trouble(e.type === "peer-unavailable" ? "There's no room called " + room.code + ". Check the code with your friend." : e.type === "browser-incompatible" ? "This browser can't play online. Try Chrome, Safari or Firefox." : "I couldn't reach the matchmaker. Check the internet and try again.");
  });
}
function connect(room, line) {
  const friend = { line, seat: 0, heard: performance.now(), lag: [], margin: 0, theirs: 0 };
  if (!room.host) room.friends = [friend];                  // the host only lets you in after a proper hello
  line.on("open", () => { if (online === room) sayTo(friend, { t: "hello", rules: fingerprint(), pick: picks[0] }); });
  line.on("data", words => { if (online !== room) return; let news; try { news = JSON.parse(words); } catch (e) { return; } friend.heard = performance.now(); if (room.friends.includes(friend) || news.t === "hello") listen(room, news, friend); });
  const gone = () => { if (online !== room || !room.friends.includes(friend)) return; if (room.host || room.friend) friendLeft(friend); else trouble("I couldn't get through to your friend's computer. Some networks block this."); };
  line.on("close", gone); line.on("error", gone); line.on("iceStateChanged", state => { if (state === "failed") gone(); });
}
function leaveRoom() {
  const room = online; if (!room) return; say({ t: "bye" });
  online = null; clearTimeout(room.giveUp); waitFor(""); if (room.peer) setTimeout(() => room.peer.destroy(), 300);      // let "bye" get out of the door first
  document.body.classList.remove("in-room"); if (mode === "online") { mode = "solo"; setPlayers(2); }
}
function goHome(words) { const back = !picking || mode === "online"; leaveRoom(); if (back) { choosing = 0; openMenu("pick"); } hint(words); }
// Somebody's gone. The host gone? Then the room is gone. A guest gone? Then the others play on
function friendLeft(friend, words = "Your friend left the room.") {
  const room = online; if (!room.host) { goHome(words); return; }
  room.friends = room.friends.filter(one => one !== friend); if (!room.friends.length) { goHome(words); return; }
  const f = room.fight;
  if (f && match.winner === null) { const step = f.buttons[friend.seat].findIndex((_, i, all) => all[i] === undefined), from = step < 0 ? f.buttons[friend.seat].length : step; f.quit[friend.seat] = from; say({ t: "quit", id: f.id, who: friend.seat, step: from }); }
  else { tidySeats(); tellRoom(); hint(words); }
}

// Different versions of the game would play different fights. So every computer boils
// all the rules down to one number. Not the same number? Then somebody has an old copy.
function fingerprint() {
  let n = 7; const text = [Fighter, Match, World, takeHit, touches, smashZones, pullIn, makeFighter, listen].join() + JSON.stringify([KINDS, STAGES, ITEMS, ITEM_LUCK, ITEM_WAIT, MOVES, OWN_MOVES, SMASHES, SMASH_MOVIES, THROWS, SHOTS, GRAVITY, JUMP_SPEED], (k, v) => typeof v === "function" ? String(v) : v);
  for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619) >>> 0;
  return n;
}

// ----- Part 2. Talking -----
function sayTo(friend, news) { if (friend.line.open) { try { friend.line.send(JSON.stringify(news)); } catch (e) { /* the line just dropped: "close" handles it */ } } }
function say(news, except) { if (online) for (const friend of online.friends) if (friend !== except) sayTo(friend, news); }        // the host says it to everybody, a guest to the host
function turnAway(friend, t) { sayTo(friend, { t }); setTimeout(() => friend.line.close(), 600); }
const OLD_COPY = "You have different versions of the game. Everybody: reload the page, then try again.";
function listen(room, news, friend) {
  switch (news.t) {
    case "hello":
      if (!room.host) { if (news.rules !== fingerprint()) { leaveRoom(); openMenu("pick"); trouble(OLD_COPY); } return; }
      if (room.friends.includes(friend)) return;
      if (news.rules !== fingerprint()) { turnAway(friend, "old"); if (room.friend) hint(OLD_COPY); else showOnline("waiting", OLD_COPY); return; }
      if (room.fight && match.winner === null) { turnAway(friend, "busy"); return; }
      if (room.friends.length >= MOST_PLAYERS - 1) { turnAway(friend, "full"); return; }
      if (room.fight) { say({ t: "lobby" }); room.fight = null; }                            // between fights? Then everybody back to the room
      clearTimeout(room.giveUp); tidySeats(); if (!room.friend) picks = [picks[0]];
      room.friends.push(friend); friend.seat = room.friends.length; picks.push(allowed(news.pick) && !picks.includes(news.pick) ? news.pick : spare(picks));
      enterRoom(room, room.friends.length > 1 ? "Three players! It's a melee! Everybody press \"I'm ready!\"" : "Your friend is here! Pick your fighters, then both press \"I'm ready!\" One more can join with the same code."); tellRoom();
      break;
    case "ping": sayTo(friend, { t: "pong", at: news.at }); break;
    case "pong": friend.lag.push(performance.now() - news.at); if (friend.lag.length > 20) friend.lag.shift(); break;
    case "want": if (room.host) grant(friend.seat, news); break;             // a guest asks...
    case "room": if (!room.host) setRoom(room, news); break;                 // ...and the host tells how it is
    case "start": if (!room.host) startOnline(news); break;
    case "b": hearButtons(room, news, friend); break;
    case "quit": if (room.fight && room.fight.id === news.id) room.fight.quit[news.who] = news.step; break;
    case "check": case "help": case "fix": referee(room, news, friend); break;
    case "paused": { const who = room.host ? friend.seat : news.who || 0; room.paused[who] = news.on; if (room.host) say({ t: "paused", on: news.on, who }, friend); break; }
    case "lobby": if (room.host) say({ t: "lobby" }, friend); backToRoom(); break;
    case "old": trouble(OLD_COPY); break;
    case "busy": trouble("They're in the middle of a fight. Try again when it's over!"); break;
    case "full": trouble("That room is full. Three is the most."); break;
    case "bye": friendLeft(friend); break;
  }
}
const sayHi = () => say({ t: "ping", at: performance.now() });
// Say hi now and then, and notice when nobody answers
setInterval(() => {
  const room = online, now = performance.now(); if (!room || !room.friend) return; sayHi(); if (document.hidden || now - (room.awake || 0) < QUIET_TOO_LONG) return;
  for (const friend of room.friends.slice()) if (online === room && now - friend.heard > QUIET_TOO_LONG) { friend.line.close(); if (online === room && room.friends.includes(friend)) friendLeft(friend, "The connection to your friend was lost."); }
}, 2000);
document.addEventListener("visibilitychange", () => { if (online) online.awake = performance.now(); });
window.addEventListener("pagehide", () => { if (online) leaveRoom(); });

// ----- Part 3. The room -----
const allowed = kind => !!KINDS[kind] && !!LOOKS[kind], spare = taken => ["phoenix", "sage", "gingy"].find(kind => !taken.includes(kind));
function enterRoom(room, words) {
  room.friend = true; mode = "online"; document.body.classList.add("in-room"); $("online").hidden = true; choosing = room.me; room.ready = picks.map(() => false);
  if (!picking || tab !== "fighters") openMenu("pick"); SOUNDS.win(); hint(words); for (let i = 0; i < 6; i++) setTimeout(sayHi, 300 + i * 200);
}
// Everything you do in the room goes through here: the host just does it, a guest asks the host
function ask(wish) { if (!online || !online.friend) return; if (online.host) grant(0, wish); else say(Object.assign({ t: "want" }, wish)); }
function grant(who, wish) {
  if (online.fight && match && match.winner === null && !match.idle) return;                  // not in the middle of a fight
  if (picks.length !== online.friends.length + 1) { const friend = online.friends.find(one => one.seat === who); tidySeats(); who = friend ? friend.seat : 0; }
  if (wish.pick && allowed(wish.pick)) {
    const taken = picks.indexOf(wish.pick); if (taken >= 0 && taken !== who) { if (who) sayTo(online.friends.find(one => one.seat === who), { t: "room", ...roomNow(who), taken: true }); else hint("Somebody already picked that one!"); return; }
    picks[who] = wish.pick; online.ready[who] = false;
  }
  if (wish.place && STAGES[wish.place]) { place = wish.place; online.ready = picks.map(() => false); }
  if (wish.ready !== undefined) online.ready[who] = !!wish.ready;
  tellRoom();
  if (picks.every((_, i) => online.ready[i])) {
    // How long do buttons travel? There and back, in thousandths of a second, so half of that. From guest to guest goes through the host: both halves
    const travel = online.friends.map(one => (one.lag.slice().sort((a, b) => a - b)[Math.floor(one.lag.length / 4)] || 60) / 2).reduce((a, b) => a + b, 0);
    const news = { t: "start", seed: crypto.getRandomValues(new Uint32Array(1))[0], delay: limit(Math.ceil(travel / (1000 / 60)) + 2, 3, 18) };
    for (const friend of online.friends) sayTo(friend, { ...news, ...roomNow(friend.seat) }); startOnline({ ...news, ...roomNow(0) });
  }
}
// Somebody left? Then the others move up a seat
function tidySeats() { if (!online.friend || !online.host) return; picks = [picks[0], ...online.friends.map(friend => picks[friend.seat])]; online.friends.forEach((friend, i) => { friend.seat = i + 1; }); online.ready = picks.map(() => false); }
const roomNow = me => ({ me, picks: picks.slice(), place, items: wantItems, smashes: wantSmashes, ready: online.ready.slice() });
function tellRoom() { for (const friend of online.friends) sayTo(friend, { t: "room", ...roomNow(friend.seat) }); showRoom(); }
function setRoom(room, news) {
  const before = picks.join() + place, many = room.friend ? picks.length : 0; picks = news.picks; place = news.place; wantItems = news.items; wantSmashes = news.smashes; room.me = news.me;
  if (!room.friend) { clearTimeout(room.giveUp); enterRoom(room, "You're in! Pick your fighter, then press \"I'm ready!\""); }
  else if (many !== picks.length) hint(picks.length > many ? "Three players! It's a melee!" : "Somebody left the room."); else if (news.taken) hint("Somebody already picked that one!"); else if (before !== picks.join() + place) SOUNDS.pickUp();
  room.ready = news.ready; showRoom();
}
function showRoom() {
  picks.forEach(getFighter);
  if (picking) { choosing = online.me; looking = null; if (tab === "stage") setStage(place); if (tab !== "moves") meet(); else showLabels(); } else showLabels();
  if (!picking) { $("rematch").textContent = online.ready[online.me] ? "Waiting for the others..." : "Rematch"; if (match && match.winner !== null) document.body.classList.toggle("trio", match.fighters.length > 2); }
}
function backToRoom() { if (!online) return; online.fight = null; online.paused = {}; waitFor(""); mode = "online"; if (online.host) tidySeats(); online.ready = picks.map(() => false); choosing = online.me; openMenu("pick"); if (online.host) tellRoom(); }
const onlineSays = i => (online.me === i ? "You" : picks.length > 2 ? "Player " + (i + 1) : "Friend") + (online.ready[i] ? ": ready!" : online.me === i ? ": choose!" : "");

// ----- Part 4. Marching in lockstep -----
// Your button press isn't used right away, but a few steps later ("delay"), so it has
// time to travel. Every computer uses it at the same step. That's the whole secret!
// Random things (like which item falls) come from the same dice: same seed, same rolls.
const GIVE_UP = 256;                                         // a ninth button, pressed for you when you leave
function startOnline(news) {
  picks = news.picks; place = news.place; wantItems = news.items; wantSmashes = news.smashes; online.me = news.me; online.ready = picks.map(() => false); online.paused = {};
  // buttons: one list for each player. quit: who left, and at which step
  online.fight = { id: news.seed, seed: news.seed, me: news.me, delay: news.delay, step: 0, buttons: picks.map(() => Array(news.delay).fill(0)), quit: {}, sent: news.delay - 1, checks: {}, fix: null, stuck: 0 };
  for (const friend of online.friends) friend.margin = friend.theirs = news.delay;
  startMatch("online");
  const early = online.early; online.early = []; for (const [old, friend] of early) if (old.id === news.seed) hearButtons(online, old, friend);       // they may have started a blink before us
}
const packButtons = input => INPUTS.reduce((sum, button, i) => sum + (input[button] ? 1 << i : 0), 0);                        // 8 buttons fit in one number: each is a yes or a no
const unpackButtons = sum => Object.assign(Object.fromEntries(INPUTS.map((button, i) => [button, !!(sum & 1 << i)])), { quit: !!(sum & GIVE_UP) });
const inFight = () => online && online.fight && mode === "online" && !match.idle && !picking && match.winner === null;
const pressedAt = (f, who, step) => f.quit[who] !== undefined && step >= f.quit[who] ? (step === f.quit[who] ? GIVE_UP : 0) : f.buttons[who][step];
const everyoneAt = (f, step) => f.buttons.map((_, who) => unpackButtons(pressedAt(f, who, step)));
function canStep() {                                         // do we know everybody's buttons for this step?
  if (!inFight()) return true;
  const f = online.fight, late = f.buttons.findIndex((_, who) => who !== f.me && pressedAt(f, who, f.step) === undefined);
  if (late < 0) { f.stuck = 0; waitFor(""); return true; }
  const stopped = Object.keys(online.paused).find(who => online.paused[who]), name = who => f.buttons.length > 2 ? statsOf(picks[who]).name : "Your friend";
  if (++f.stuck > 24) waitFor(stopped !== undefined ? name(stopped) + " paused the game" : "Waiting for " + name(late).replace("Your", "your") + "...");
  if (f.stuck % 30 === 0) sendButtons(f);                     // send mine again while we wait, in case that's what THEY are waiting for
  return false;
}
function onlineInputs() {
  const f = online.fight; if (!inFight()) return [{}, {}];
  if (f.step % 60 === 0) { const sum = stateSum(match); f.checks[f.step] = sum; delete f.checks[f.step - 1200]; if (online.host) say({ t: "check", id: f.id, step: f.step, sum }); else compare(f, f.step); }
  f.sent = f.step + f.delay; f.buttons[f.me][f.sent] = packButtons(readInput(0)); sendButtons(f);
  return everyoneAt(f, f.step++);
}
// Every message has my last few steps in it. If one gets held up, the next one fills the gap
function sendButtons(f) { const from = Math.max(0, f.sent - 11), list = f.buttons[f.me].slice(from, f.sent + 1); for (const friend of online.friends) sayTo(friend, { t: "b", id: f.id, who: f.me, from, list, margin: friend.margin }); }
function hearButtons(room, news, friend) {
  const f = room.fight; if (!f || f.id !== news.id) { room.early.push([news, friend]); if (room.early.length > 200) room.early.shift(); return; }
  const who = room.host ? friend.seat : news.who, theirs = f.buttons[who]; if (!theirs || who === f.me) return;
  if (room.host) say({ ...news, who }, friend);                                                                       // pass it on to the third player
  news.list.forEach((sum, i) => { if (theirs[news.from + i] === undefined) theirs[news.from + i] = sum & 255; });
  if (who === friend.seat) { friend.margin = friend.margin * 0.9 + (news.from + news.list.length - 1 - f.step) * 0.1; friend.theirs = news.margin; }        // how many steps ahead do I know their buttons?
}
// If my computer runs ahead, my friend's buttons always arrive late. So whoever is ahead slows down a tiny bit
const pace = () => inFight() && online.friends.some(friend => friend.margin < friend.theirs - 1) ? 0.96 : 1;

// ----- Part 5. The referee -----
// Once a second, every computer boils the fight down to one number. If a guest's number ever
// differs, the host sends the whole fight over, and the guest carries on from there.
function stateSum(m) {
  let n = 7; const mix = text => { for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619) >>> 0; };
  mix([m.time, m.dice, m.countdown, m.showing, m.nextItem].join()); for (const f of m.fighters) mix([f.x, f.y, f.vx, f.vy, f.kx, f.ky, f.percent, f.meter, f.lives, f.state, f.time, f.move, f.shield, f.facing].join());
  for (const thing of [...m.shots, ...m.items]) mix([thing.type, thing.x, thing.y].join()); return n;
}
function compare(f, step) {
  if (f.theirChecks && f.theirChecks[step] !== undefined && f.checks[step] !== undefined && !f.fixing) { if (f.theirChecks[step] !== f.checks[step]) { f.fixing = true; say({ t: "help", id: f.id }); } delete f.theirChecks[step]; }
}
function referee(room, news, friend) {
  const f = room.fight; if (!f || f.id !== news.id) return;
  if (news.t === "check") { (f.theirChecks = f.theirChecks || {})[news.step] = news.sum; compare(f, news.step); }
  if (news.t === "help" && room.host) sayTo(friend, { t: "fix", id: f.id, step: f.step, whole: packMatch(match) });
  if (news.t === "fix" && !room.host) { f.fix = news; useFix(); }
}
function useFix() {
  const f = online && online.fight; if (!f || !f.fix || f.fix.step > f.step) return;              // a photo from the future: wait until we get there
  unpackMatch(match, f.fix.whole); for (let step = f.fix.step; step < f.step; step++) match.step(everyoneAt(f, step));     // a photo from the past: quickly play up to now
  match.events.length = 0; f.fix = null; f.fixing = false; f.theirChecks = {}; f.fixed = (f.fixed || 0) + 1; effects.clear(); for (const shot of match.shots) effects.addShot(shot);
}
// Packing: a fight is full of things that point at each other (a fighter stands ON a platform).
// So everything gets a number, and pointing becomes "see number 5". Things from the rule
// book (a move, a stage) are the same on both computers, so those just get their page number.
let ruleBook = null;
function openRuleBook() {
  if (ruleBook) return ruleBook; const pages = [], page = new Map();
  const read = thing => { if (!thing || !["object", "function"].includes(typeof thing) || page.has(thing)) return; page.set(thing, pages.length); pages.push(thing); if (typeof thing === "object") for (const key of Object.keys(thing)) read(thing[key]); };
  [KINDS, STAGES, ITEMS, MOVES, OWN_MOVES, SMASHES, SMASH_HIT, SMASH_MOVIES, THROWS, SHOTS, BOSSES].forEach(read); return ruleBook = { pages, page };
}
const SKIP = new Set(["random", "events"]);
function packMatch(m) {
  const { page } = openRuleBook(), things = [m, ...m.fighters], number = new Map(things.map((thing, i) => [thing, i])), packed = [];
  const pack = v => v === undefined ? ["u"] : typeof v === "number" && (!Number.isFinite(v) || Object.is(v, -0)) ? ["n", Object.is(v, -0) ? "-0" : String(v)] : v === null || typeof v !== "object" && typeof v !== "function" ? v : page.has(v) ? ["r", page.get(v)] : (number.has(v) || number.set(v, things.push(v) - 1), ["t", number.get(v)]);
  for (let i = 0; i < things.length; i++) packed.push([Array.isArray(things[i]) ? 1 : 0, Object.keys(things[i]).filter(key => !SKIP.has(key)).map(key => [key, pack(things[i][key])])]);
  return packed;
}
function unpackMatch(m, packed) {
  const known = m.fighters.length;
  const { pages } = openRuleBook(), things = packed.map(([list], i) => i === 0 ? m : i <= m.fighters.length ? m.fighters[i - 1] : list ? [] : {});
  const open = v => !Array.isArray(v) ? v : v[0] === "u" ? undefined : v[0] === "n" ? Number(v[1]) : v[0] === "r" ? pages[v[1]] : things[v[1]];
  packed.forEach(([, parts], i) => { const thing = things[i]; if (i <= known) { const keep = new Set(parts.map(part => part[0])); for (const key of Object.keys(thing)) if (!keep.has(key) && !SKIP.has(key)) delete thing[key]; } for (const [key, v] of parts) thing[key] = open(v); });
}

// ----- Part 6. The little window -----
function showOnline(what, words = "") {
  $("online").hidden = false; for (const part of ["choose", "waiting", "busy"]) $("online-" + part).hidden = part !== what;
  $("online-words").textContent = words; $("online-words").hidden = !words; $("online-code").textContent = online ? online.code : "";
  $("copy-link").textContent = "Copy link for my friend"; if (what === "choose") $("make-room").focus({ preventScroll: true });
}
function trouble(words) { leaveRoom(); showLabels(); showOnline("choose", words); }
let waitingFor = "";
function waitFor(words) { if (words === waitingFor) return; waitingFor = words; $("waiting").textContent = words; $("waiting").hidden = !words; }
const roomLink = () => location.href.split(/[?#]/)[0] + "?join=" + online.code;
const tidyCode = text => text.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
$("online-tab").onclick = () => { if (online && online.friend) return; showOnline("choose"); };
$("make-room").onclick = () => goOnline();
$("join-form").onsubmit = e => { e.preventDefault(); const code = tidyCode($("join-code").value); if (code.length === 4) goOnline(code); else showOnline("choose", "A room code has 4 letters. Ask your friend for theirs."); };
$("join-code").oninput = () => { $("join-code").value = tidyCode($("join-code").value); };
$("online-close").onclick = () => { leaveRoom(); $("online").hidden = true; showLabels(); $("online-tab").focus({ preventScroll: true }); };
$("copy-link").onclick = async () => { try { await navigator.clipboard.writeText(roomLink()); $("copy-link").textContent = "Copied! Now send it"; } catch (e) { $("online-words").textContent = roomLink(); $("online-words").hidden = false; } };
$("room-code").onclick = async () => { try { await navigator.clipboard.writeText(roomLink()); hint("Link copied! Send it to a friend."); } catch (e) { hint(roomLink()); } };
$("leave-room").onclick = () => { leaveRoom(); choosing = 0; openMenu("pick"); };
// Did a friend send you a link with ?join=CODE in it? Then go straight to their room
const invited = tidyCode((location.search.match(/[?&]join=([A-Za-z]{4})/) || [])[1] || "");
function acceptInvite() { if (invited.length === 4) goOnline(invited); }
