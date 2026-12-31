// =====================================================================
// online.js: PLAYING WITH A FRIEND ON ANOTHER COMPUTER
//
// THE BIG IDEA: we don't send the fight, we send the BUTTONS.
// Both computers play the whole fight themselves. Same start + same buttons
// = same fight. So a computer never moves on until it knows which buttons
// BOTH players pressed. That's called "lockstep", like two people marching.
//
//   Part 1. Finding each other      Part 4. Marching in lockstep
//   Part 2. Talking                 Part 5. The referee
//   Part 3. The room                Part 6. The little window
//
// Whoever makes the room is the "host". The host decides everything (who
// picked whom, which stage), so the two computers can never disagree.
// The other one, the "guest", asks nicely. PeerJS (lib/peerjs.min.js)
// introduces the two computers. After that they talk directly.
// =====================================================================

let online = null;            // nothing while you play offline. Part 1 says what's inside
const mySide = () => online ? online.me : 0;
const LETTERS = "BCDFGHJKLMNPQRSTVWXZ";                     // room codes have no vowels, so they can't spell anything rude. Uncle Poop is disappointed
const ROOM_NAME = "sage-phoenix-vs-the-world-", QUIET_TOO_LONG = 20000;

// ----- Part 1. Finding each other -----
function loadPeer() {                                       // only fetched if you play online
  if (window.Peer) return Promise.resolve();
  return new Promise((done, fail) => { const script = document.createElement("script"); script.src = "lib/peerjs.min.js"; script.onload = done; script.onerror = () => { script.remove(); fail(); }; document.head.append(script); });
}
const makeCode = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), n => LETTERS[n % LETTERS.length]).join("");
async function goOnline(code) {                             // no code = make a new room
  leaveRoom(); const host = !code, room = online = { host, me: host ? 0 : 1, code: code || makeCode(), link: null, friend: false, ready: [false, false], fight: null, heard: 0, lag: [], delay: 4 };
  showOnline("busy", host ? "Making a room..." : "Looking for room " + code + "...");
  try { await loadPeer(); } catch (e) { if (online === room) trouble("I couldn't load the online part. Is the internet on?"); return; }
  if (online !== room) return;                              // they changed their mind while we were loading
  // tests can use their own matchmaker (window.MATCHMAKER). Everybody else gets the free one from PeerJS
  const peer = room.peer = new Peer(host ? ROOM_NAME + room.code : undefined, Object.assign({ debug: 0 }, window.MATCHMAKER));
  room.giveUp = setTimeout(() => { if (online === room && !room.friend && !(host && room.open)) trouble(host ? "The matchmaker isn't answering. Try again in a bit." : "I couldn't get through to that room. Check the code. Some school and office networks block this, too."); }, 20000);
  peer.on("open", () => { if (online !== room) return; room.open = true; if (host) showOnline("waiting"); else connect(room, peer.connect(ROOM_NAME + code, { reliable: true, serialization: "raw" })); });
  peer.on("connection", link => { if (online !== room || room.link) { link.on("open", () => { link.send(JSON.stringify({ t: "full" })); setTimeout(() => link.close(), 500); }); return; } connect(room, link); });
  peer.on("disconnected", () => { if (online === room && !room.friend && !peer.destroyed) peer.reconnect(); });      // only the matchmaker hung up. A friend who's here stays here
  peer.on("error", e => {
    if (online !== room || room.friend) return;
    if (e.type === "unavailable-id") { goOnline(); return; }                                 // somebody has that code already. Roll again!
    trouble(e.type === "peer-unavailable" ? "There's no room called " + room.code + ". Check the code with your friend." : e.type === "browser-incompatible" ? "This browser can't play online. Try Chrome, Safari or Firefox." : "I couldn't reach the matchmaker. Check the internet and try again.");
  });
}
function connect(room, link) {
  room.link = link;
  link.on("open", () => { if (online === room) { room.heard = performance.now(); say({ t: "hello", rules: fingerprint(), pick: picks[0] }); } });
  link.on("data", words => { if (online !== room || room.link !== link) return; let news; try { news = JSON.parse(words); } catch (e) { return; } room.heard = performance.now(); listen(room, news); });
  const gone = () => { if (online === room && room.link === link) { if (room.friend) friendLeft(); else if (room.host) room.link = null; else trouble("I couldn't get through to your friend's computer. Some networks block this."); } };
  link.on("close", gone); link.on("error", gone); link.on("iceStateChanged", state => { if (state === "failed") gone(); });
}
function leaveRoom() {
  const room = online; if (!room) return; if (room.link && room.link.open) { try { room.link.send(JSON.stringify({ t: "bye" })); } catch (e) { /* too late */ } }
  online = null; clearTimeout(room.giveUp); waitFor(""); if (room.peer) setTimeout(() => room.peer.destroy(), 300);      // let "bye" get out of the door first
  document.body.classList.remove("in-room"); if (mode === "online") mode = "solo";
}
function friendLeft(words = "Your friend left the room.") { const back = !picking || mode === "online"; leaveRoom(); if (back) { choosing = 0; openMenu("pick"); } hint(words); }

// Different versions of the game would play different fights. So both computers boil
// all the rules down to one number. Not the same number? Then somebody has an old copy.
function fingerprint() {
  let n = 7; const text = [Fighter, Match, World, takeHit, touches, smashZones, makeFighter].join() + JSON.stringify([KINDS, STAGES, ITEMS, ITEM_LUCK, ITEM_WAIT, MOVES, OWN_MOVES, SMASHES, SMASH_MOVIES, THROWS, SHOTS, GRAVITY, JUMP_SPEED], (k, v) => typeof v === "function" ? String(v) : v);
  for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619) >>> 0;
  return n;
}

// ----- Part 2. Talking -----
function say(news) { if (online && online.link && online.link.open) { try { online.link.send(JSON.stringify(news)); } catch (e) { /* the line just dropped: "close" handles it */ } } }
function listen(room, news) {
  switch (news.t) {
    case "hello":
      if (news.rules !== fingerprint()) { const words = "You two have different versions of the game. Both of you: reload the page, then try again."; if (room.host) setTimeout(() => friendLeft(words), 400); else { leaveRoom(); openMenu("pick"); trouble(words); } return; }
      clearTimeout(room.giveUp); room.friend = true; mode = "online"; document.body.classList.add("in-room"); $("online").hidden = true;
      if (room.host) { picks = [picks[0], allowed(news.pick) && news.pick !== picks[0] ? news.pick : spare(picks[0])]; tellRoom(); }
      choosing = room.me; openMenu("pick"); SOUNDS.win(); hint(room.host ? "Your friend is here! Pick your fighters, then both press \"I'm ready!\"" : "You're in! Pick your fighter, then both press \"I'm ready!\"");
      for (let i = 0; i < 4; i++) setTimeout(() => say({ t: "ping", at: performance.now() }), 300 + i * 250);
      break;
    case "ping": say({ t: "pong", at: news.at }); break;
    case "pong": room.lag.push(performance.now() - news.at); if (room.lag.length > 20) room.lag.shift(); break;
    case "want": if (room.host) grant(1, news); break;                       // a guest asks...
    case "room": if (!room.host) setRoom(room, news); break;                 // ...and the host tells how it is
    case "start": if (!room.host) startOnline(news); break;
    case "b": hearButtons(room, news); break;
    case "check": case "help": case "fix": referee(room, news); break;
    case "paused": if (room.fight) { room.friendPaused = news.on; } break;
    case "lobby": backToRoom(); break;
    case "full": trouble("That room already has two players."); break;
    case "bye": friendLeft(); break;
  }
}
// Say hi now and then, and notice when nobody answers
setInterval(() => { if (!online || !online.friend) return; say({ t: "ping", at: performance.now() }); if (!document.hidden && performance.now() - online.heard > QUIET_TOO_LONG && performance.now() - (online.awake || 0) > QUIET_TOO_LONG) friendLeft("The connection to your friend was lost."); }, 2000);
document.addEventListener("visibilitychange", () => { if (online) online.awake = performance.now(); });
window.addEventListener("pagehide", () => { if (online) leaveRoom(); });

// ----- Part 3. The room -----
const allowed = kind => !!KINDS[kind] && !!LOOKS[kind], spare = taken => ["phoenix", "sage"].find(kind => kind !== taken);
// Everything you do in the room goes through here: the host just does it, the guest asks the host
function ask(wish) { if (!online || !online.friend) return; if (online.host) grant(0, wish); else say(Object.assign({ t: "want" }, wish)); }
function grant(who, wish) {
  if (online.fight && match && match.winner === null && !match.idle) return;                  // not in the middle of a fight
  if (wish.pick && allowed(wish.pick)) { if (picks[1 - who] === wish.pick) { if (who) say({ t: "room", ...roomNow(), taken: true }); else hint("Your friend already picked that one!"); return; } picks[who] = wish.pick; online.ready[who] = false; }
  if (wish.place && STAGES[wish.place]) { place = wish.place; online.ready = [false, false]; }
  if (wish.ready !== undefined) online.ready[who] = !!wish.ready;
  tellRoom();
  if (online.ready[0] && online.ready[1]) {
    const lag = online.lag.slice().sort((a, b) => a - b)[Math.floor(online.lag.length / 4)] || 60;               // there and back, in thousandths of a second
    const news = { t: "start", seed: crypto.getRandomValues(new Uint32Array(1))[0], delay: limit(Math.ceil(lag / 2 / (1000 / 60)) + 2, 3, 10), ...roomNow() };
    say(news); startOnline(news);
  }
}
const roomNow = () => ({ picks: picks.slice(), place, items: wantItems, smashes: wantSmashes, ready: online.ready.slice() });
function tellRoom() { say({ t: "room", ...roomNow() }); showRoom(); }
function setRoom(room, news) {
  const before = picks.join() + place; picks = news.picks; place = news.place; wantItems = news.items; wantSmashes = news.smashes; room.ready = news.ready;
  if (news.taken) hint("Your friend already picked that one!");
  if (before !== picks.join() + place) SOUNDS.pickUp(); showRoom();
}
function showRoom() {
  picks.forEach(getFighter);
  if (picking) { choosing = online.me; looking = null; if (tab === "stage") setStage(place); if (tab !== "moves") meet(); else showLabels(); } else showLabels();
  if (!picking) $("rematch").textContent = online.ready[online.me] ? "Waiting for your friend..." : "Rematch";
}
function backToRoom() { if (!online) return; online.fight = null; online.ready = [false, false]; online.friendPaused = false; waitFor(""); choosing = online.me; mode = "online"; openMenu("pick"); }
const onlineSays = i => online.me === i ? "You" + (online.ready[i] ? ": ready!" : ": choose!") : "Friend" + (online.ready[i] ? ": ready!" : "");

// ----- Part 4. Marching in lockstep -----
// Your button press isn't used right away, but a few steps later ("delay"), so it has
// time to travel. Both computers use it at the same step. That's the whole secret!
// Random things (like which item falls) come from the same dice: same seed, same rolls.
function startOnline(news) {
  picks = news.picks; place = news.place; wantItems = news.items; wantSmashes = news.smashes; online.ready = [false, false]; online.friendPaused = false;
  const early = Array(news.delay).fill(0);
  online.fight = { id: news.seed, seed: news.seed, delay: news.delay, step: 0, buttons: [early.slice(), early.slice()], sent: news.delay - 1, checks: {}, fix: null, margin: news.delay, theirs: news.delay, stuck: 0 };
  startMatch("online");
  for (const early of online.early || []) if (early.id === news.seed) hearButtons(online, early); online.early = [];       // they may have started a blink before us
}
const packButtons = input => INPUTS.reduce((sum, button, i) => sum + (input[button] ? 1 << i : 0), 0);                        // 8 buttons fit in one number: each is a yes or a no
const unpackButtons = sum => Object.fromEntries(INPUTS.map((button, i) => [button, !!(sum & 1 << i)]));
const inFight = () => online && online.fight && mode === "online" && !match.idle && !picking && match.winner === null;
function canStep() {                                         // do we know everybody's buttons for this step?
  if (!inFight()) return true;
  const f = online.fight, ready = f.buttons[1 - online.me][f.step] !== undefined;
  if (ready) { f.stuck = 0; waitFor(""); } else if (++f.stuck > 24) waitFor(online.friendPaused ? "Your friend paused the game" : "Waiting for your friend...");
  // Send mine again while we wait, in case that's what THEY are waiting for
  if (!ready && f.stuck % 30 === 0) sendButtons(f);
  return ready;
}
function onlineInputs() {
  const f = online.fight, mine = f.buttons[online.me]; if (!inFight()) return [{}, {}];
  if (f.step % 60 === 0) { const sum = stateSum(match); f.checks[f.step] = sum; delete f.checks[f.step - 1200]; if (online.host) say({ t: "check", id: f.id, step: f.step, sum }); else compare(f, f.step); }
  f.sent = f.step + f.delay; mine[f.sent] = packButtons(readInput(0)); sendButtons(f);
  const now = [f.buttons[0][f.step], f.buttons[1][f.step]].map(unpackButtons); f.step++; return now;
}
// Every message has my last few steps in it. If one gets held up, the next one fills the gap
function sendButtons(f) { const from = Math.max(0, f.sent - 11); say({ t: "b", id: f.id, from, list: f.buttons[online.me].slice(from, f.sent + 1), margin: f.margin }); }
function hearButtons(room, news) {
  const f = room.fight; if (!f || f.id !== news.id) { (room.early = room.early || []).push(news); if (room.early.length > 40) room.early.shift(); return; }
  const theirs = f.buttons[1 - room.me]; news.list.forEach((sum, i) => { if (theirs[news.from + i] === undefined) theirs[news.from + i] = sum; });
  f.margin = f.margin * 0.9 + (news.from + news.list.length - 1 - f.step) * 0.1; f.theirs = news.margin;            // how many steps ahead do I know their buttons?
}
// If my computer runs ahead, my friend's buttons always arrive late. So whoever is ahead slows down a tiny bit
const pace = () => inFight() && online.fight.margin < online.fight.theirs - 1 ? 0.96 : 1;

// ----- Part 5. The referee -----
// Once a second, both computers boil the fight down to one number. If the numbers ever
// differ, the host sends the whole fight over, and the guest carries on from there.
function stateSum(m) {
  let n = 7; const mix = text => { for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619) >>> 0; };
  mix([m.time, m.dice, m.countdown, m.showing, m.nextItem].join()); for (const f of m.fighters) mix([f.x, f.y, f.vx, f.vy, f.kx, f.ky, f.percent, f.meter, f.lives, f.state, f.time, f.move, f.shield, f.facing].join());
  for (const thing of [...m.shots, ...m.items]) mix([thing.type, thing.x, thing.y].join()); return n;
}
function compare(f, step) {
  if (f.theirChecks && f.theirChecks[step] !== undefined && f.checks[step] !== undefined && !f.fixing) { if (f.theirChecks[step] !== f.checks[step]) { f.fixing = true; say({ t: "help", id: f.id }); } delete f.theirChecks[step]; }
}
function referee(room, news) {
  const f = room.fight; if (!f || f.id !== news.id) return;
  if (news.t === "check") { (f.theirChecks = f.theirChecks || {})[news.step] = news.sum; compare(f, news.step); }
  if (news.t === "help" && room.host) say({ t: "fix", id: f.id, step: f.step, whole: packMatch(match) });
  if (news.t === "fix" && !room.host) { f.fix = news; useFix(); }
}
function useFix() {
  const f = online && online.fight; if (!f || !f.fix || f.fix.step > f.step) return;              // a photo from the future: wait until we get there
  unpackMatch(match, f.fix.whole); for (let step = f.fix.step; step < f.step; step++) match.step([f.buttons[0][step], f.buttons[1][step]].map(unpackButtons));     // a photo from the past: quickly play up to now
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
  const { pages } = openRuleBook(), things = packed.map(([list], i) => i === 0 ? m : i <= 2 ? m.fighters[i - 1] : list ? [] : {});
  const open = v => !Array.isArray(v) ? v : v[0] === "u" ? undefined : v[0] === "n" ? Number(v[1]) : v[0] === "r" ? pages[v[1]] : things[v[1]];
  packed.forEach(([, parts], i) => { const thing = things[i]; if (i <= 2) { const keep = new Set(parts.map(part => part[0])); for (const key of Object.keys(thing)) if (!keep.has(key) && !SKIP.has(key)) delete thing[key]; } for (const [key, v] of parts) thing[key] = open(v); });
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
$("leave-room").onclick = () => { leaveRoom(); choosing = 0; openMenu("pick"); };
// Did a friend send you a link with ?join=CODE in it? Then go straight to their room
const invited = tidyCode((location.search.match(/[?&]join=([A-Za-z]{4})/) || [])[1] || "");
function acceptInvite() { if (invited.length === 4) goOnline(invited); }
