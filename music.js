// =====================================================================
// music.js: THE BAND (and the farts)
// Every song is written right here as letters and numbers, and the
// computer plays it live, like an old game console. No sound files!
//
// HOW TO READ A SONG
//   One word is one tiny slice of time:
//     C5   play this note (C, in octave 5. Bigger number = higher)
//     -    keep holding the note before
//     .    silence
//     |    a new bar starts. It's only there to help your eyes
//   chords  one for each bar: G is a happy one, Gm is a sad one, G7 wants to go somewhere
//   bass    counts from the bar's chord: 1 is its main note, 3 and 5 are its friends, "5," is a low 5
//   chop    x plays the whole chord, really fast, one note at a time. THE classic chiptune trick
//   drums   K kick, S snare, H hi-hat, T big royal drum
//   order   which parts to play, and when
//   loud    turns the whole song up, so all the songs match
// bass, chop and drums only need a bar or two. They repeat by themselves.
// =====================================================================

const MUSIC_VOLUME = 0.9;

// ----- Part 1. The farts -----
// A real fart is a flap opening and closing really fast, so that's what we copy.
//   pitch    how fast it flaps, from start to end. Low = big and deep, high = squeaky
//   note     the steady pitch it has when it plays in the band
//   mouth    how open it sounds: small number = muffled, big number = bright
//   ring     how quickly each flap dies away. Big number = dry and tight
//   flutter  how unsteady it is          wet      how much... splash
//   sputter  how often a flap goes missing     bursts   chops it into this many pops a second
const FARTS = {
  unclePoop: { seconds: 0.85, pitch: [92, 128, 104, 118, 74, 58], note: 110, mouth: 430, ring: 170, flutter: 0.16, wet: 0.55, sputter: 0.12, volume: 0.50 },   // the big wet blat
  poopiest: { seconds: 1.5, pitch: [44, 52, 47, 50, 42, 34], note: 65.4, mouth: 235, ring: 75, flutter: 0.06, wet: 0.22, sputter: 0.03, volume: 0.72 },          // the royal rumble
  pooperton: { seconds: 0.34, pitch: [390, 520, 610, 760], note: 440, mouth: 1500, ring: 700, flutter: 0.025, wet: 0.05, sputter: 0, volume: 0.24 },             // the tiny, fancy toot
  butt: { seconds: 0.95, pitch: [118, 150, 132, 172, 150, 205], note: 110, mouth: 640, ring: 260, flutter: 0.08, wet: 0.14, sputter: 0.02, bursts: 13, volume: 0.46 }   // the motorboat
};
const fartSounds = {};

// Work out the sound one tiny step at a time (44,100 of them for one second!)
function squeezeOne(fart, steady) {
  const rate = audio.sampleRate, seconds = steady ? 0.7 : fart.seconds, sound = audio.createBuffer(1, Math.floor(seconds * rate), rate), data = sound.getChannelData(0);
  const flutter = fart.flutter * (steady ? 0.35 : 1), wet = fart.wet * (steady ? 0.6 : 1); let along = 0, since = 0, wobble = 1, strength = 1, loudest = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / data.length, spot = t * (fart.pitch.length - 1), k = Math.floor(spot), next = fart.pitch[Math.min(k + 1, fart.pitch.length - 1)];
    const pitch = (steady ? fart.note : fart.pitch[k] + (next - fart.pitch[k]) * (spot - k)) * wobble;
    along += pitch / rate; since += 1 / rate;
    if (along >= 1) {                                       // flap!
      along -= 1; since = 0; wobble = 1 + (Math.random() * 2 - 1) * flutter;
      strength = !steady && Math.random() < fart.sputter * (1 + t * 3) ? 0.12 : 1 - Math.random() * 0.3;
    }
    const fade = Math.exp(-since * fart.ring);
    let y = Math.sin(since * fart.mouth * Math.PI * 2) * fade + Math.sin(since * fart.mouth * 2.6 * Math.PI * 2) * fade * fade * 0.4 + Math.sin(along * Math.PI * 2) * 0.35 + (Math.random() * 2 - 1) * wet * fade;
    y *= strength * Math.min(1, i / rate / 0.008) * (steady ? Math.exp(-t * 2.2) * Math.min(1, (1 - t) * 12) : Math.min(1, (1 - t) * 5));
    if (fart.bursts && !steady) y *= Math.max(0.05, Math.min(1, 0.5 + 1.8 * Math.sin(i / rate * fart.bursts * Math.PI * 2)));
    data[i] = Math.tanh(y * 1.6); loudest = Math.max(loudest, Math.abs(data[i]));
  }
  for (let i = 0; i < data.length; i++) data[i] *= 0.95 / loudest;
  return sound;
}
const fartSound = (kind, steady) => { const name = kind + (steady ? " note" : ""); return fartSounds[name] || (fartSounds[name] = squeezeOne(FARTS[kind], steady)); };
// Use this one in the game. No two come out quite the same
function fart(kind, { high = 1, volume = 1, wait = 0 } = {}) {
  if (!audio || hushed || audio.state !== "running") return;
  playSound(fartSound(kind), audio.currentTime + wait, high * (0.93 + Math.random() * 0.14), FARTS[kind].volume * volume, loudness);
}
function playSound(sound, t, speed, volume, out, seconds) {
  const source = audio.createBufferSource(), gain = audio.createGain(); source.buffer = sound; source.playbackRate.value = speed; gain.gain.setValueAtTime(volume, t);
  if (seconds) { gain.gain.setValueAtTime(volume, t + seconds); gain.gain.linearRampToValueAtTime(0.0001, t + seconds + 0.03); }
  source.connect(gain); gain.connect(out); source.start(t); if (seconds) source.stop(t + seconds + 0.04);
}

// ----- Part 2. The songs -----
const SONGS = {
  // Tiptoe... tiptoe... pffft. A tuba tries to be sneaky
  unclePoop: { title: "Something Stinks", loud: 1.3, bpm: 126, bar: 8, beat: 2, swing: 0.28, low: "A2", order: "ABAC",
    band: { lead: ["reed", 0.237], bass: ["tuba", 0.164], chop: ["thin", 0.178], drums: [0.257], fart: ["unclePoop", 0.34] },
    parts: {
      A: { chords: "Dm Dm A7 A7 Dm Gm A7 Dm",
        lead: `D5 . F5 . E5 . D5 . | A4 - . G#4 A4 - . . | C#5 . E5 . G5 . E5 . | A4 - . G#4 A4 - . . | D5 . F5 . A5 . F5 . | G5 . A#5 . A5 G5 - . | E5 . G5 F5 E5 D5 C#5 . | D5 - . . . . . .`,
        fart: `. . . . . . . . | . . . . . . D3 - | . . . . . . . . | . . . . . . A2 - | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . D3 . D3 D3 A2 -`,
        bass: "1 . 5, . 1 . 5, .", chop: ". . x . . . x .", drums: "K . H . S . H ." },
      B: { chords: "F F C7 C7 Bb Gm A7 A7",
        lead: `C5 . A4 . C5 F5 - . | E5 . F5 . C5 - . . | A#4 . G4 . A#4 E5 - . | D5 . E5 . C5 - . . | D5 . A#4 . D5 F5 - D5 | A#4 . D5 . G5 - . . | A5 . G5 . E5 F5 E5 . | C#5 - E5 - A4 - . .`,
        fart: `. . . . . . . . | . . . . . . F3 C3 | . . . . . . . . | . . . . . . C3 C3 | . . . . . . . . | . . . . . . G2 - | . . . . . . . . | . . . . . . A2 -`,
        bass: "1 . 5, . 1 . 3 5", chop: ". . x . . . x x", drums: "K . H H S . H H" },
      C: { chords: "Dm Dm Gm Gm A7 A7 Dm A7",                                              // the tuba and Uncle Poop have a chat
        lead: `. . . . . . . . | C#5 C5 B4 A#4 A4 - . . | . . . . . . . . | A4 A#4 B4 C5 C#5 - . . | . . . . . . . . | F5 E5 D#5 E5 A5 - . . | D5 . A4 . F4 . D4 . | A4 - . . . . . .`,
        fart: `D3 . D3 F3 - . D3 - | . . . . . . . . | G2 . G2 A#2 - . G2 - | . . . . . . . . | A2 . A2 C#3 - . E3 - | . . . . . . . . | . . . . . . . . | . . A2 A2 A2 . A2 -`,
        bass: "1 . . . 5, . . .", chop: ". . . . x . . .", drums: "K . . H S . . H" }
    } },

  // All rise for the king. Hold your nose for the king
  poopiest: { title: "The Royal Flush", bpm: 96, bar: 16, beat: 4, low: "F2", order: "AABAB",
    band: { lead: ["brass", 0.162, { double: -12 }], bass: ["tuba", 0.188], chop: ["reed", 0.146], drums: [0.228], fart: ["poopiest", 0.62] },
    parts: {
      A: { chords: "Cm Cm Ab Eb Fm Cm G7 Cm",
        lead: `C5 - - C5 C5 - G4 - C5 - D#5 - - - D5 - | C5 - - - G4 - - - . . . . . . . . | G#4 - - G#4 G#4 - C5 - D#5 - G#5 - - - G5 - | G5 - - - D#5 - - - . . . . . . . .
             | F5 - - F5 F5 - D#5 - D5 - C5 - - - F5 - | D#5 - - D5 C5 - G4 - D#5 - - - - - . . | D5 - - D5 D#5 - D5 - B4 - G4 - A4 - B4 - | C5 - - - . . C5 C5 C5 - - - . . . .`,
        fart: `. . . . . . . . . . . . . . . . | . . . . . . . . C2 - - C2 C2 - - - | . . . . . . . . . . . . . . . . | . . . . . . . . D#2 - - D#2 G2 - - - | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . C2 - - -`,
        bass: "1 - . 1 1 . 5, . 1 - . 1 5, . 5, .", chop: ". . x . . . x . . . x . . . x .", drums: "T . . S S . S . T . S S S S S S" },
      B: { chords: "Eb Bb Cm Ab Eb Bb Ab G7",
        lead: `A#4 - - - D#5 - - - G5 - - F5 D#5 - - - | F5 - - - D5 - - - A#4 - - - . . . . | G5 - - - F5 - D#5 - D5 - - D#5 C5 - - - | C5 - - - D#5 - - - G#5 - - - . . . .
             | A#5 - - - G5 - - - D#5 - - F5 G5 - - - | F5 - - D#5 D5 - - - A#4 - - - D5 - - - | C5 - D#5 - G#5 - - - G5 - F5 - D#5 - C5 - | D5 - - - B4 - - - G4 - - - . . . .`,
        fart: `. . . . . . . . . . . . . . . . | . . . . . . . . . . . . A#1 - - - | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . G#1 - G#1 - | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . G1 - - -`,
        bass: "1 - - - 5, - - - 1 - - - 5, - 5, -", chop: ". . x x . . x x . . x x . . x x", drums: ["T . . . S . . S T . . . S . S S", "T . . . S . . S T . T . S S S S"] }
    } },

  // A waltz with its nose in the air. Do pardon the toots
  pooperton: { title: "Pardon Me, Waltz", loud: 1.6, bpm: 172, bar: 6, beat: 2, low: "G2", order: "ABAC",
    band: { lead: ["harpsichord", 0.279], bass: ["round", 0.158], chop: ["thin", 0.135], drums: [0.111], fart: ["pooperton", 0.20] },
    parts: {
      A: { chords: "G G D7 D7 D7 D7 G G G G7 C C D7 D7 G G",
        lead: `D5 - B4 - D5 - | G5 - - - F#5 - | E5 - D5 - C5 - | A4 - - - . . | C5 - A4 - C5 - | F#5 - - - E5 - | D5 - C5 - B4 - | D5 - - - . .
             | D5 - B4 - D5 - | G5 - - - F5 - | E5 - G5 - C6 - | E5 - - - . . | D5 E5 F#5 G5 A5 F#5 | C6 - A5 - F#5 - | G5 - D5 - B4 - | G4 - - - . .`,
        fart: `. . . . . . | . . . . . . | . . . . . . | . . . . A4 . | . . . . . . | . . . . . . | . . . . . . | . . . . D5 . | . . . . . . | . . . . . . | . . . . . . | . . . . C5 . | . . . . . . | . . . . . . | . . . . . . | . . . . G4 G4`,
        bass: ["1 - . . . .", "5, - . . . ."], chop: ". . x . x .", drums: "K . H . H ." },
      B: { chords: "Em Em B7 B7 Em Am D7 D7",
        lead: `B5 - - A5 G5 - | E5 - - - . . | A5 - - G5 F#5 - | D#5 - - - . . | G5 - F#5 - E5 - | C6 - - B5 A5 - | A5 G5 F#5 E5 D5 C5 | D5 - - - . .`,
        fart: `. . . . . . | . . . . B4 . | . . . . . . | . . . . A4 . | . . . . . . | . . . . . . | . . . . . . | . . D5 . D5 D5`,
        bass: ["1 - . . . .", "5, - . . . ."], chop: ". . x . x .", drums: "K . H . H H" },
      C: { chords: "G G D7 D7 D7 D7 G G",                                                  // oh no. He's taking the solo
        lead: `. . . . . . | . . D5 - G5 - | . . . . . . | . . F#5 - A5 - | . . . . . . | . . . . . . | . . . . . . | . . . . . .`,
        fart: `G4 . B4 . D5 . | B4 . . . . . | F#4 . A4 . C5 . | A4 . . . . . | D5 . C5 . A4 . | F#4 . A4 . F#4 . | G4 . B4 . D5 . | G4 . . . G4 G4`,
        bass: ["1 - . . . .", "5, - . . . ."], chop: ". . x . x .", drums: "K . H . H ." }
    } },

  // Funk bass. The bass is farts
  butt: { title: "Both Cheeks", bpm: 104, bar: 16, beat: 4, swing: 0.10, low: "E2", order: "AABAB",
    band: { lead: ["reed", 0.311], bass: ["tuba", 0.213], chop: ["thin", 0.216], drums: [0.267], fart: ["butt", 0.40], solo: ["butt", 0.40] },
    parts: {
      A: { chords: "Em7 Em7 Em7 Em7 A7 A7 Em7 Em7",
        lead: `. . . . . . . . B4 - D5 . E5 . D5 . | B4 . . . . . . . . . . . . . . . | . . . . . . . . G5 - E5 . D5 . E5 . | B4 . A4 . G4 . E4 . . . . . . . . .
             | . . . . . . . . E5 - G5 . A5 . G5 . | E5 . C#5 . . . . . . . . . . . . . | B5 - - A5 . G5 . E5 . D5 . B4 . A4 . G4 | E4 . . . . . E5 E5 . E5 . . . . . .`,
        funk: ["1 . . 1 . . 7, 1 . . 1 . 3 . 4 .", "1 . . 1 . . 7, 1 . 5 . 4 . 3 . 7,"], chop: ". . x . . . x x . . x . . x . .", drums: "K . H . S . H K H K K . S . H H" },
      B: { chords: "C D Em7 Em7 C D B7 B7",
        lead: `E5 - - - - - G5 - - - E5 - D5 - C5 - | D5 - - - - - F#5 - - - A5 - F#5 - D5 - | E5 - - . B4 . E5 . G5 . E5 . B5 - - - | . . . . . . . . . . . . . . . .
             | E5 - - - - - G5 - - - C6 - B5 - G5 - | A5 - - - - - F#5 - - - D5 - E5 - F#5 - | D#5 - - . F#5 - - . A5 - - . F#5 - - . | B5 - - - . . . . . . . . . . . .`,
        solo: `. . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | E3 . G3 E3 . B3 . A3 . G3 . E3 G3 E3 D3 . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . . | . . . . B2 B2 . D#3 . F#3 . A3 B3 B3 B3 B3`,
        funk: ["1 . 1 . . 1 . 5 . . 1 . 5 . 8 .", "1 . 1 . . 1 . 5 . . 1 . 8 . 5 3", "1 . 1 . . 1 . 5 . . 1 . 5 . 7 8", ". . . . . . . . . . . . . . . .",
          "1 . 1 . . 1 . 5 . . 1 . 5 . 8 .", "1 . 1 . . 1 . 5 . . 1 . 8 . 5 3", "1 . . 1 . . 1 . 1 . . 1 . . 3 5", "1 . . . . . . . . . . . . . . ."], chop: "x . . x . . x . . . x . . x . .", drums: "K . H . S . H . K K H . S . H S" }
    } }
};

// ----- Part 3. Reading a song -----
const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"], FLATS = { Bb: "A#", Eb: "D#", Ab: "G#", Db: "C#", Gb: "F#" };
const noteNumber = name => { const [, letter, octave] = name.match(/^([A-G]#?)(\d)$/); return NOTE_NAMES.indexOf(letter) + (Number(octave) + 1) * 12; };
const pitchOf = number => 440 * 2 ** ((number - 69) / 12);                                // 69 is the A that orchestras tune to
function readChord(name) {
  const [, letter, flat, kind] = name.match(/^([A-G])([b#]?)(.*)$/), root = NOTE_NAMES.indexOf(flat === "b" ? FLATS[letter + "b"] : letter + flat), sad = kind[0] === "m" && !kind.startsWith("maj"), seven = kind.endsWith("7"), grand = kind.startsWith("maj");
  return { root, steps: { 1: 0, 3: sad ? 3 : 4, 4: 5, 5: 7, 6: 9, 7: grand ? 11 : 10, 8: 12 }, notes: [0, sad ? 3 : 4, 7, seven ? (grand ? 11 : 10) : 12] };
}
// Turn the letters into a list: for each slice of time, which notes start?
function readSong(song) {
  const slices = [], low = noteNumber(song.low), words = line => line.split(/[\s|]+/).filter(Boolean);
  for (const name of song.order) {
    const part = song.parts[name], chords = part.chords.split(" ").map(readChord), start = slices.length, long = chords.length * song.bar;
    for (let i = 0; i < long; i++) slices.push([]);
    for (const track in part) {
      if (track === "chords") continue;
      const line = [].concat(part[track]).flatMap(words), rootOf = chord => { let n = chord.root; while (n < low) n += 12; return n; };
      for (let i = 0; i < long; i++) {
        const word = line[i % line.length], chord = chords[Math.floor(i / song.bar)]; if (word === "." || word === "-") continue;
        let hold = 1; while (i + hold < long && line[(i + hold) % line.length] === "-") hold++;
        const add = (who, more) => slices[start + i].push(Object.assign({ who, hold }, more));
        if (track === "drums") for (const drum of word) add("drums", { drum });
        else if (track === "chop") add("chop", { notes: chord.notes.map(step => { let n = rootOf(chord) + step; while (n < 60) n += 12; return n; }) });
        else if (track === "bass" || track === "funk") { const n = rootOf(chord) + chord.steps[word[0]] - (word.endsWith(",") ? 12 : 0); add("bass", { notes: [n] }); if (track === "funk") add("fart", { notes: [n] }); }
        else if (track === "arp") { let n = rootOf(chord); while (n < 67) n += 12; add("arp", { notes: [n + chord.steps[word[0]] + (word.endsWith("'") ? 12 : 0)] }); }
        else { const top = noteNumber(word); add(track, { notes: [top] }); const { harmony = 0 } = song.band[track][2] || {};
          for (let n = top - 3, sung = 0; sung < harmony; n--) if (chord.notes.some(step => (chord.root + step - n) % 12 === 0)) { add(track, { notes: [n], soft: 0.55 }); sung++; n -= 2; } }      // find notes from the chord below the tune
      }
    }
  }
  return slices;
}

// ----- Part 4. The instruments -----
// A wave is a recipe: how much of the note, how much of twice the note, three times the note...
const pulse = wide => Array.from({ length: 24 }, (_, i) => 2 / ((i + 1) * Math.PI) * Math.sin((i + 1) * Math.PI * wide));
const WAVES = { reed: pulse(0.25), thin: pulse(0.125), brass: Array.from({ length: 20 }, (_, i) => 0.62 / (i + 1) * (i < 6 ? 1 : 0.6)), tuba: [0.7, 0.45, 0.28, 0.16, 0.08, 0.04], round: [0.8, 0.12, 0.10, 0.03], harpsichord: pulse(0.10),
  bell: [0.7, 0, 0, 0.28, 0, 0, 0.10], musicbox: [0.8, 0.05, 0.22, 0, 0.12, 0, 0.05], flute: [0.8, 0.22, 0.10, 0.03], ooh: [0.7, 0.5, 0.16, 0.10, 0.03], square: pulse(0.5), boing: [0.8, 0, 0.3, 0, 0.12], surf: pulse(0.30), strings: Array.from({ length: 16 }, (_, i) => 0.6 / (i + 1)), buzz: pulse(0.5) };
// How each one fades: [how loud it stays, how fast it gets there]
const FADES = { harpsichord: [0.12, 0.16], tuba: [0.55, 0.12], round: [0.5, 0.15], brass: [0.75, 0.10], reed: [0.65, 0.09], thin: [0.3, 0.06], bell: [0.08, 0.18], musicbox: [0.10, 0.22], flute: [0.85, 0.15], ooh: [0.8, 0.12], square: [0.7, 0.10], boing: [0.4, 0.12], surf: [0.15, 0.10], strings: [0.8, 0.15], buzz: [0.9, 0.1] };
// Some don't start on the right note: they slide up to it. [from how far below, how long it takes]
const SLIDES = { boing: [0.62, 0.075], ooh: [0.94, 0.06], strings: [0.97, 0.03] };
const recipes = {}, drumSounds = {};
function recipe(name) { return recipes[name] || (recipes[name] = audio.createPeriodicWave(new Float32Array(WAVES[name].length + 1), new Float32Array([0, ...WAVES[name]]), { disableNormalization: true })); }
function playNote(voice, notes, t, seconds, volume, out) {
  const wave = audio.createOscillator(), gain = audio.createGain(), [stay, quick] = FADES[voice], end = t + seconds;
  wave.setPeriodicWave(recipe(voice)); wave.frequency.setValueAtTime(pitchOf(notes[0]), t);
  if (SLIDES[voice]) { const [low, long] = SLIDES[voice]; wave.frequency.setValueAtTime(pitchOf(notes[0]) * low, t); wave.frequency.exponentialRampToValueAtTime(pitchOf(notes[0]), t + long); }
  if (notes.length > 1) for (let i = 1; t + i / 32 < end; i++) wave.frequency.setValueAtTime(pitchOf(notes[i % notes.length]), t + i / 32);     // the chord trick
  gain.gain.setValueAtTime(0.0001, t); gain.gain.linearRampToValueAtTime(volume, t + 0.006); gain.gain.setTargetAtTime(volume * stay, t + 0.006, quick); gain.gain.setTargetAtTime(0, end - 0.02, 0.012);
  wave.connect(gain); gain.connect(out); wave.start(t); wave.stop(end + 0.06);
}
const DRUMS = {                                             // [seconds, what it sounds like at this moment]
  K: [0.20, t => Math.sin(2 * Math.PI * (52 * t + 5.5 * (1 - Math.exp(-t * 32)))) * Math.exp(-t * 17)],
  T: [0.55, t => (Math.sin(2 * Math.PI * (65 * t + 1.6 * (1 - Math.exp(-t * 20)))) + 0.4 * Math.sin(2 * Math.PI * 131 * t) * Math.exp(-t * 6)) * Math.exp(-t * 6)],
  S: [0.17, t => (Math.random() * 2 - 1) * 0.55 * Math.exp(-t * 24) + Math.sin(2 * Math.PI * 190 * t) * 0.4 * Math.exp(-t * 32)],
  H: [0.05, (t, last) => ((Math.random() * 2 - 1) - last) * 0.16 * Math.exp(-t * 85)],
  W: [0.07, t => Math.sin(2 * Math.PI * 880 * t) * 0.5 * Math.exp(-t * 70)],
  C: [0.14, t => (Math.random() * 2 - 1) * 0.45 * (t < 0.012 ? Math.exp(-t * 200) : Math.exp(-(t - 0.012) * 32))],
  J: [0.10, t => (Math.sin(2 * Math.PI * 5200 * t) + Math.sin(2 * Math.PI * 6700 * t) + Math.sin(2 * Math.PI * 8100 * t)) * 0.07 * Math.exp(-t * 40)],
  P: [0.09, t => Math.sin(2 * Math.PI * (420 * t + 4200 * t * t)) * 0.5 * Math.sin(Math.PI * Math.min(1, t / 0.09))],
  B: [0.16, t => Math.tanh(3 * Math.sin(2 * Math.PI * (300 * t - 520 * t * t)) + (Math.random() - 0.5)) * 0.5 * Math.sin(Math.PI * Math.min(1, t / 0.16))]
};
function drumSound(name) {
  if (drumSounds[name]) return drumSounds[name];
  const [seconds, shape] = DRUMS[name], rate = audio.sampleRate, sound = audio.createBuffer(1, Math.floor(seconds * rate), rate), data = sound.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = shape(i / rate, i ? data[i - 1] : 0);
  return drumSounds[name] = sound;
}

// ----- Part 5. The conductor -----
let musicOn = true, nowPlaying = null, nextUp = null, waited = 0;     // nowPlaying = { name, song, slices, slice, time, out }
function playSlice(player) {
  const { song, slices, slice, out } = player, fast = (1 + (song.rush || 0) * slice / slices.length) * (song.angry && match && match.fighters.some(f => f.angry) ? song.angry : 1), long = 60 / song.bpm / song.beat / fast, t = player.time + (slice % 2 ? long * (song.swing || 0) : 0);
  for (const { who, hold, notes, drum, soft = 1 } of slices[slice]) {
    const [voice, volume, more] = song.band[who];
    if (drum) playSound(drumSound(drum), t, 1, voice, out);
    else if (FARTS[voice]) playSound(fartSound(voice, true), t, pitchOf(notes[0]) / FARTS[voice].note, volume, out, Math.max(0.09, hold * long * 0.92));
    else { playNote(voice, more && more.trill ? [notes[0], notes[0] + more.trill] : notes, t, hold * long * 0.92, volume * soft, out); if (more && more.double) playNote(voice, notes.map(n => n + more.double), t, hold * long * 0.92, volume * 0.7, out); }
  }
  player.time += long; player.slice = (slice + 1) % slices.length;
}
function startSong(name) {
  const out = audio.createGain(); out.gain.value = 0; out.connect(loudness);
  return { name, song: SONGS[name], slices: readSong(SONGS[name]), slice: 0, time: audio.currentTime + 0.1, out };
}
// Which song fits right now?
const themeOf = kind => SONGS[kind] ? kind : "moon";                       // The World lives on the Moon
const youWon = () => match.winner !== null && (match.winner === mySide() || mode === "duo" && match.winner > 0);
function songNow() {
  if (!musicOn) return null;
  if (atTitle || encore()) return "title";
  if (picking && tab === "ladder") return run && run.rung >= run.foes.length ? "victory" : themeOf(beside);      // arcade: whoever's talking brings their own music
  if (picking && tab === "moves") return themeOf(match.fighters[0].kind);                   // meet the fighter, hear their theme
  if (picking && tab !== "stage") return "menu";
  if (youWon()) return "victory";
  return match.stage.home || Object.keys(STAGES).find(name => STAGES[name] === match.stage);
}
// The title song finishes its first tune before the menu song takes over. Cutting it off would be rude
const encore = () => nowPlaying && nowPlaying.name === "title" && picking && tab === "fighters" && nowPlaying.slice > 0 && nowPlaying.slice < 64;
// Quieter in the menus, so you can think
const songVolume = () => MUSIC_VOLUME * (atTitle ? 0.85 : youWon() ? 0.8 : match.winner !== null && !picking ? 0.25 : playing ? 1 : picking ? 0.6 : 0.3);
function conduct() {
  if (!audio || audio.state !== "running" || document.hidden) return;
  const want = songNow(), have = nowPlaying ? nowPlaying.name : null;
  // Wait a moment before changing the song, so pointing at lots of fighters isn't a mess
  if (want !== have) { waited = want === nextUp ? waited + 1 : 0; nextUp = want; if (waited >= (want === "victory" ? 16 : nowPlaying ? 5 : 1)) { if (nowPlaying) { const { out } = nowPlaying; out.gain.setTargetAtTime(0, audio.currentTime, 0.12); setTimeout(() => out.disconnect(), 1200); } nowPlaying = want && startSong(want); waited = 0; } } else nextUp = want;
  if (!nowPlaying) return;
  nowPlaying.out.gain.setTargetAtTime(songVolume() * (nowPlaying.song.loud || 1), audio.currentTime, 0.15);
  if (nowPlaying.time < audio.currentTime) nowPlaying.time = audio.currentTime + 0.05;     // we were away. Pick up where we left off
  const ahead = atTitle ? 1.6 : 0.3;                                                       // always write a little bit ahead. More while sculpting: that keeps the computer busy
  while (nowPlaying.time < audio.currentTime + ahead) playSlice(nowPlaying);
}
function toggleMusic() { musicOn = !musicOn; }
setInterval(conduct, 80);
// Browsers won't let a page make noise until you touch something, so any tap or key wakes up
// the band. It keeps listening, in case the browser puts the sound back to sleep later.
for (const touch of ["pointerdown", "pointerup", "click", "keydown"]) window.addEventListener(touch, () => { if (!audio || audio.state !== "running") startSound(); }, true);
