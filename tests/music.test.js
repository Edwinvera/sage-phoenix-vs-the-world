// Checks that every song adds up. Run it with:  node tests/music.test.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const box = vm.createContext({ setInterval() {}, document: {}, window: { addEventListener() {} }, startSound() {}, Math, Float32Array });
vm.runInContext(fs.readFileSync(path.join(__dirname, "../music.js"), "utf8") + fs.readFileSync(path.join(__dirname, "../songs.js"), "utf8") + "\nthis.all = { SONGS, FARTS, FADES, WAVES, DRUMS, readSong, readChord, noteNumber };", box);
const { SONGS, FARTS, FADES, DRUMS, readSong, readChord, noteNumber } = box.all;
let failed = 0;
function check(name, ok, detail = "") { if (!ok) failed++; console.log((ok ? "ok    " : "FAIL  ") + name + (detail !== "" ? "  (" + detail + ")" : "")); }
for (const [name, song] of Object.entries(SONGS)) {
  const wrong = [], sour = []; let strong = 0;
  for (const [letter, part] of Object.entries(song.parts)) {
    const chords = part.chords.split(" ");
    for (const track in part) {
      if (track === "chords") continue;
      const written = !["bass", "funk", "chop", "arp", "drums"].includes(track), bars = written ? part[track].split("|") : [].concat(part[track]);
      if (written && bars.length !== chords.length) wrong.push(letter + " " + track + " has " + bars.length + " bars, not " + chords.length);
      bars.forEach((bar, i) => { const words = bar.trim().split(/\s+/); if (words.length !== song.bar) wrong.push(letter + " " + track + " bar " + (i + 1) + " has " + words.length + " slices"); });
      if (!song.band[track === "funk" ? "fart" : track]) wrong.push("nobody plays " + letter + " " + track);
      // On the main beats, a tune should mostly use notes from the chord
      if (track === "lead" || track === "creep") bars.forEach((bar, i) => { const chord = readChord(chords[i]), nice = [...chord.notes, 2, 14].map(n => (n + chord.root) % 12);
        bar.trim().split(/\s+/).forEach((word, k) => { if (k % (song.bar / 2) || !/^[A-G]/.test(word)) return; strong++; if (!nice.includes(noteNumber(word) % 12)) sour.push(letter + (i + 1) + ":" + word + " on " + chords[i]); }); });
    }
  }
  check(song.title + ": every bar is full", !wrong.length, wrong.join("; "));
  check(song.title + ": the tune fits the chords", sour.length <= strong * 0.12, sour.length + " of " + strong + (sour.length ? ": " + sour.join(", ") : ""));
  const slices = readSong(song), busy = Math.max(...slices.map(s => s.length)), farts = slices.flat().filter(n => FARTS[song.band[n.who][0]]).length;
  const seconds = slices.length * 60 / song.bpm / song.beat;
  check(song.title + ": long enough, not too busy", seconds > 40 && busy <= 8, Math.round(seconds) + " seconds, " + farts + " farts, up to " + busy + " notes at once");
  if (FARTS[name]) check(song.title + ": it does have farts in it", farts > 5); else check(song.title + ": it has NO farts in it", !farts);
  check(song.title + ": every instrument exists", Object.values(song.band).every(([voice]) => typeof voice === "number" || FADES[voice] || FARTS[voice]) && slices.flat().every(n => n.drum ? DRUMS[n.drum] : n.notes.every(Number.isFinite)));
}
check("Four stinky fighters, four different farts", new Set(Object.values(FARTS).map(f => JSON.stringify(f))).size === 4);
console.log(failed ? failed + " FAILED" : "All good!"); process.exit(failed ? 1 : 0);
