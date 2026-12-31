// =====================================================================
// songs.js: THE REST OF THE SOUNDTRACK
// Same way of writing as music.js (that's where it's explained), plus:
//   arp      like bass, but high up and sparkly. 3' means a high 3
//   answer   a second tune that fills the gaps
//   harmony  this many extra voices sing along under the tune
//   drums    letters stuck together play together: KS is a kick and a snare
//            W wood block, J sleigh bells, C clap, P bubble, B woof!
//   rush     the song speeds up by this much on the way to the end
// =====================================================================

Object.assign(SONGS, {
  // Bouncy, sparkly pop for a gymnast who never sits still
  sage: { title: "Cartwheel Queen", loud: 1, bpm: 148, bar: 8, beat: 2, low: "G2", order: "AABAB",
    band: { lead: ["reed", 0.291], arp: ["bell", 0.108], bass: ["tuba", 0.179], chop: ["thin", 0.203], drums: [0.269] },
    parts: {
      A: { chords: "D A Bm G D A G A",
        lead: `F#5 . F#5 E5 D5 . A4 . | C#5 . E5 . A5 - E5 . | D5 . D5 E5 F#5 . D5 . | B4 . D5 . G5 - - . | A5 . F#5 . D5 . F#5 A5 | E5 . A5 . C#6 - A5 . | B5 A5 G5 . D5 . B4 . | A4 . C#5 . E5 - . .`,
        arp: [". . . . . . 8 5'", ". . . . . . . ."], bass: "1 . 1 8 . 1 5 .", chop: ". x . x . x . x", drums: "K H S H K K S H" },
      B: { chords: "G A F#m Bm G A D D",
        lead: `B5 - - A5 G5 . D5 . | C#6 - - B5 A5 . E5 . | A5 . F#5 . C#5 . F#5 . | D5 - F#5 - B5 - . . | G5 A5 B5 . D6 . B5 . | C#6 . A5 . E5 . A5 . | D6 - - - A5 . F#5 . | D5 . . . D6 . . .`,
        arp: "8 5 3 5 8 5 3 5", bass: "1 . 1 . 5 . 1 5", chop: ". . x . . . x .", drums: "K H SC H K K SC H" }
    } },

  // Mysterious, magical, twinkly. The ring hums along
  phoenix: { title: "Arcane Arcade", loud: 1, bpm: 126, bar: 8, beat: 2, low: "G2", order: "AABAB",
    band: { lead: ["flute", 0.163], arp: ["bell", 0.094], bass: ["round", 0.212], chop: ["thin", 0.2], drums: [0.204] },
    parts: {
      A: { chords: "Em C Am B7 Em C D B7",
        lead: `B4 - - - E5 - - - | G5 - - F#5 E5 - - - | C5 - E5 - A5 - - - | F#5 - - - D#5 - - - | E5 - - - B5 - - - | G5 - E5 - C5 - E5 - | F#5 - - - A5 - - - | B5 - - - - - . .`,
        arp: "1 3 5 8 5 3 5 8", bass: "1 - - - 5, - - -", drums: "K . . H . . H ." },
      B: { chords: "C D Em Em Am B7 Em B7",
        lead: `E5 . G5 . C6 - B5 - | A5 . F#5 . D5 - F#5 - | G5 . B5 . E6 - D6 - | B5 - - - G5 - . . | C6 . A5 . E5 - A5 - | B5 . A5 . F#5 - D#5 - | E5 - - - G5 - B5 - | D#5 - F#5 - B5 - - -`,
        arp: "8 5 3' 8 5 8 3' 5'", bass: "1 . 1 . 5, . 1 .", chop: ". . . x . . x .", drums: "K H S H K H S H" }
    } },

  // Everything in the toy box bounces. Including the notes
  redy: { title: "Boing!", loud: 1, bpm: 138, bar: 8, beat: 2, swing: 0.2, low: "F2", order: "AABAB",
    band: { lead: ["boing", 0.273], bass: ["tuba", 0.195], chop: ["thin", 0.236], drums: [0.352] },
    parts: {
      A: { chords: "F F Bb F Gm C7 F C7",
        lead: `F4 . A4 . C5 . A4 . | F5 - . C5 F5 - . . | D5 . F5 . A#5 . F5 . | C5 - . A4 C5 - . . | D5 . A#4 . G4 . D5 . | E5 . C5 . G4 . E5 . | F5 . A5 . C6 . A5 . | G5 - . E5 C5 - . .`,
        bass: "1 . . 5 8 . 5 .", chop: ". . x . . . x .", drums: "K . W W K . W ." },
      B: { chords: "Bb F Bb F Gm Dm G7 C7",
        lead: `A#4 D5 F5 . A#5 . F5 . | A4 C5 F5 . A5 . F5 . | D5 F5 A#5 . F5 . D5 . | C5 . A4 . F4 - . . | G4 . A#4 . D5 . G5 . | F5 . D5 . A4 . F5 . | G5 . F5 . D5 . B4 . | C5 . . E5 G5 . A#5 .`,
        bass: "1 . 8 . 5 . 8 .", chop: ". x . x . x . x", drums: "K W S W K W S C" }
    } },

  // A lullaby. The bees are trying to be quiet about it
  babyBear: { title: "Honey Nap", loud: 1, bpm: 100, bar: 6, beat: 2, low: "G2", order: "AABA",
    band: { lead: ["musicbox", 0.341], arp: ["bell", 0.103], bass: ["round", 0.222], bees: ["buzz", 0.073, { trill: 1 }], drums: [0.2] },
    parts: {
      A: { chords: "C F C G7 C F G7 C",
        lead: `E5 - - - G5 - | F5 - - - C5 - | E5 - - - C5 - | D5 - - - - . | E5 - - - G5 - | A5 - - - F5 - | D5 - - - B4 - | C5 - - - - .`,
        bees: `. . . . . . | . . . . . . | . . . . . . | . . B4 - D5 - | . . . . . . | . . . . . . | . . . . . . | . . E5 - G5 E5`,
        arp: "1 3 5 8 5 3", bass: "1 - - - - -", drums: ". . H . H ." },
      B: { chords: "F C G7 C Am Dm G7 G7",
        lead: `A5 - - - F5 - | G5 - - - E5 - | F5 - - - D5 - | E5 - - - - . | C5 - E5 - A5 - | F5 - - - D5 - | B4 - D5 - G5 - | F5 - - - D5 -`,
        bees: `. . . . . . | . . . . . . | . . . . . . | . . G4 A4 G4 - | . . . . . . | . . . . . . | . . . . . . | . . . . . .`,
        arp: "1 5 8 3' 8 5", bass: "1 - - 5, - -", drums: ". . H . H ." }
    } },

  // Smooth. Sneaky. Lemon scented
  uncleEd: { title: "Licensed to Scrub", loud: 1, bpm: 132, bar: 8, beat: 2, swing: 0.32, low: "F2", order: "AABAB",
    band: { lead: ["reed", 0.317], answer: ["brass", 0.155], bass: ["tuba", 0.205], chop: ["thin", 0.18], drums: [0.463] },
    parts: {
      A: { chords: "Cm Cm Ab7 G7 Cm Fm G7 Cm",
        lead: `C5 . . D#5 . . G5 . | F#5 F5 D#5 . C5 - . . | C5 . . D#5 . . G#5 . | G5 F5 D5 . B4 - . . | C5 . D#5 . G5 . C6 . | G#5 . F5 . C5 . D#5 . | D5 . B4 . G4 . B4 . | C5 - . . . G4 C5 .`,
        answer: `. . . . . . . . | . . . . . . G4 D#4 | . . . . . . . . | . . . . . . D5 . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . D#5 . . G4 .`,
        bass: ["1 . 3 . 5 . 3 .", "1 . 5 . 7 . 5 ."], chop: ". . . x . . . .", drums: "H . S H H . S H" },
      B: { chords: "Fm Fm Cm Cm Ab7 G7 Cm G7",
        lead: `G#5 - - F5 C5 . . . | . C5 F5 . G#5 . C6 . | G5 - - D#5 C5 . . . | . C5 D#5 . G5 . A#5 . | F#5 - D#5 . C5 . G#4 . | F5 - D5 . B4 . G4 . | C5 . D#5 . G5 - - . | B4 . D5 . G5 - . .`,
        answer: `. . . . . F4 G#4 C5 | . . . . . . . . | . . . . . D#4 G4 C5 | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . G4 G4`,
        bass: ["1 . 3 . 5 . 7 .", "8 . 7 . 5 . 3 ."], chop: ". x . . . x . .", drums: "KH . S H KH . S H" }
    } },

  // A very big dog who thinks he owns the sidewalk. He does
  otis: { title: "Big Dog Strut", loud: 1, bpm: 116, bar: 8, beat: 2, swing: 0.30, low: "G2", order: "AABAB",
    band: { lead: ["brass", 0.206, { harmony: 1 }], bass: ["tuba", 0.224], chop: ["thin", 0.233], drums: [0.271] },
    parts: {
      A: { chords: "G G C G D7 C G D7",
        lead: `G4 . B4 D5 . D5 B4 . | G4 . . . D5 - B4 . | C5 . E5 G5 . G5 E5 . | D5 . B4 . G4 - . . | F#5 . D5 . A4 . D5 . | E5 . C5 . G4 . C5 . | B4 . D5 . G5 - D5 . | A4 . C5 . D5 - . .`,
        bass: "1 . 1 3 . 5 . 6", chop: ". . x . . . x .", drums: ["K . H . S . H H", "K . H . S . B B"] },
      B: { chords: "C C G G A7 A7 D7 D7",
        lead: `E5 - C5 . G5 - E5 . | C5 . E5 . G5 . . . | D5 - B4 . G5 - D5 . | B4 . D5 . G5 . . . | C#5 - A4 . E5 - C#5 . | G5 . E5 . C#5 . A4 . | D5 . F#5 . A5 . F#5 . | D5 . D5 . D5 - . .`,
        bass: "1 . 5 . 6 . 5 .", chop: ". x . x . x . x", drums: ["K . S H K K S .", "K . S H K . B B"] }
    } },

  // Surf rock at zoomies speed
  daisy: { title: "Zoomies!", loud: 1, bpm: 176, bar: 8, beat: 2, low: "G2", order: "AABBAAB",
    band: { lead: ["surf", 0.283], bass: ["tuba", 0.161], chop: ["thin", 0.22], drums: [0.27] },
    parts: {
      A: { chords: "Em Em Am Em B7 Am Em B7",
        lead: `E5 E5 E5 E5 G5 G5 F#5 F#5 | E5 E5 D5 D5 B4 B4 B4 B4 | A4 A4 C5 C5 E5 E5 C5 C5 | B4 B4 E5 E5 G5 G5 E5 E5 | F#5 F#5 D#5 D#5 B4 B4 D#5 D#5 | E5 E5 C5 C5 A4 A4 C5 C5 | B4 B4 E5 E5 G5 G5 B5 B5 | A5 A5 F#5 F#5 D#5 D#5 B4 B4`,
        bass: "1 . 1 1 5 . 5 5", chop: "x . . x . . x .", drums: "K H SH S K H SH ." },
      B: { chords: "G D Em B7 C G Am B7",
        lead: `G5 - - D5 B4 - D5 - | A5 - - F#5 D5 - F#5 - | G5 - B5 - E6 - B5 - | A5 - F#5 - D#5 - - - | G5 - - E5 C5 - E5 - | D5 - - G5 B5 - G5 - | C6 - A5 - E5 - A5 - | B5 - - - - - . .`,
        bass: "1 1 1 1 5 5 5 5", chop: ". x . x . x . x", drums: "K H SH H K K SH S" }
    } },

  // A barbershop quartet. All four of them are the same beard. Then it starts to crawl
  beard: { title: "Close Shave", loud: 1, bpm: 104, bar: 8, beat: 2, swing: 0.25, low: "F2", order: "AABA",
    band: { lead: ["ooh", 0.129, { harmony: 2 }], creep: ["reed", 0.317], bass: ["ooh", 0.158], drums: [0.364] },
    parts: {
      A: { chords: "C A7 D7 G7 C F G7 C",
        lead: `G5 - - E5 G5 - - . | A5 - - G5 E5 - . . | F#5 - - A5 D5 - - . | F5 - - D5 B4 - . . | C5 - E5 - G5 - C6 - | A5 - - G5 F5 - - . | D5 - F5 - B4 - D5 - | C5 - - - - - . .`,
        bass: "1 - - . 5 - . .", drums: "K . H . C . H ." },
      B: { chords: "Am E7 Am E7 Dm Am B7 E7",
        creep: `A4 . C5 . E5 . C5 . | B4 . D5 . G#4 . . . | A4 . C5 . E5 . A5 . | G#5 . E5 . B4 . . . | F5 . D5 . A4 . D5 . | E5 . C5 . A4 . C5 . | D#5 . F#5 . A5 . F#5 . | G#5 . . . E5 . . .`,
        bass: "1 . . . 5, . . .", drums: "W . W W . W W W" }
    } },

  // Floating, dreaming, thinking about flakes
  bumblebee: { title: "Deep Blue Bubble", loud: 1, bpm: 96, bar: 8, beat: 2, low: "G2", order: "ABAB",
    band: { lead: ["flute", 0.162], arp: ["bell", 0.096], bass: ["round", 0.216], drums: [0.201] },
    parts: {
      A: { chords: "Fmaj7 Em7 Dm7 Cmaj7 Fmaj7 G7 Cmaj7 Cmaj7",
        lead: `A5 - - - E5 - - - | G5 - - - D5 - - - | F5 - - - C5 - D5 - | E5 - - - - - . . | A5 - - - C6 - B5 - | G5 - - - D5 - F5 - | E5 - - - G5 - - - | B5 - - - - - . .`,
        arp: "1 5 8 3' 5' 3' 8 5", bass: "1 - - - - - 5, -", drums: ["K . . P . . . .", "K . . . . P . P"] },
      B: { chords: "Am7 Em7 Fmaj7 Cmaj7 Dm7 Em7 Fmaj7 G7",
        lead: `C6 - - B5 A5 - E5 - | G5 - - - B5 - - - | A5 - - G5 F5 - C5 - | E5 - - - G5 - - - | F5 - A5 - C6 - A5 - | B5 - G5 - E5 - G5 - | A5 - - - C6 - - - | D6 - - - B5 - . .`,
        arp: "1 3 5 7 8 7 5 3", bass: "1 - - - 5 - - -", drums: ["K . H P S . H .", "K . H . S P H P"] }
    } },

  // Disco. She's not dusting, she's performing
  cleanQueen: { title: "Squeaky Clean", loud: 1, bpm: 122, bar: 8, beat: 2, low: "E2", order: "AABAB",
    band: { lead: ["strings", 0.184, { harmony: 1 }], arp: ["reed", 0.094], bass: ["tuba", 0.177], chop: ["thin", 0.215], drums: [0.29] },
    parts: {
      A: { chords: "Am F G Em F G Am E7",
        lead: `A5 . A5 G5 . E5 . C5 | A4 . C5 . F5 . A5 . | G5 . G5 F5 . D5 . B4 | G4 . B4 . E5 - . . | F5 . F5 G5 . A5 . C6 | B5 . G5 . D5 . G5 . | A5 - E5 . C5 - E5 . | G#5 . B5 . E5 - . .`,
        bass: "1 8 1 8 1 8 1 8", chop: ". x . x . x . x", drums: "K H KS H K H KS H" },
      B: { chords: "F G Em Am Dm G C E7",
        lead: `C6 - - - A5 - F5 - | D6 - - - B5 - G5 - | B5 - - G5 E5 - G5 - | A5 - - - - - . . | F5 - - A5 D6 - A5 - | G5 - - B5 D6 - B5 - | C6 - B5 - G5 - E5 - | E5 - G#5 - B5 - - -`,
        arp: "1 3 5 8 1 3 5 8", bass: "1 8 1 8 5 8 1 8", chop: ". x . x . x . x", drums: "K H KSC H K H KSC H" }
    } },

  // Pure, old-school, no-nonsense 8-bit. Four corners, four channels
  blocky: { title: "Square One", loud: 1, bpm: 160, bar: 8, beat: 2, low: "G2", order: "AABBAB",
    band: { lead: ["square", 0.256], arp: ["thin", 0.162], bass: ["square", 0.219], drums: [0.263] },
    parts: {
      A: { chords: "C Bb Ab Bb C Bb Ab G7",
        lead: `C5 . G5 . E5 . C5 . | D5 . F5 . A#5 - F5 . | D#5 . G#5 . C6 . G#5 . | A#5 - F5 . D5 . F5 . | G5 . E5 . C5 . E5 G5 | F5 . D5 . A#4 . D5 F5 | D#5 . C5 . G#4 . C5 D#5 | D5 . G5 . B5 - . .`,
        arp: "1 5 1 5 1 5 1 5", bass: "1 . 1 1 8 . 1 .", drums: "K H S H K K S H" },
      B: { chords: "F G Em Am F G C C",
        lead: `A5 . C6 . A5 F5 C5 . | B5 . D6 . B5 G5 D5 . | G5 . B5 . G5 E5 B4 . | C6 . A5 . E5 - . . | F5 A5 C6 . F5 A5 C6 . | G5 B5 D6 . G5 B5 D6 . | C6 . G5 . E5 . G5 . | C6 . . C6 C6 - . .`,
        arp: "8 5 3 5 8 5 3 5", bass: "1 1 8 1 1 8 1 8", drums: "K H S H K H S S" }
    } },

  // Holiday bells, but she ate the whole gingerbread house first
  gingy: { title: "Sugar Rush", loud: 1, bpm: 172, rush: 0.25, bar: 8, beat: 2, low: "G2", order: "AABBAAB",
    band: { lead: ["musicbox", 0.219], bass: ["tuba", 0.205], chop: ["thin", 0.239], drums: [0.331] },
    parts: {
      A: { chords: "G C D7 G Em Am D7 G",
        lead: `D5 B4 D5 G5 B5 . G5 . | E5 C5 E5 G5 C6 . G5 . | A5 F#5 D5 F#5 A5 . C6 . | B5 . G5 . D5 . . . | E5 G5 B5 G5 E5 . G5 . | C6 A5 E5 A5 C6 . A5 . | F#5 A5 C6 A5 F#5 . D5 . | G5 . G5 G5 G5 . . .`,
        bass: "1 . 5, . 1 . 5, .", chop: ". . x . . . x .", drums: "KJ . J . SJ . J J" },
      B: { chords: "C G A7 D7 C G D7 G",
        lead: `G5 - E5 - C6 - G5 - | D5 - G5 - B5 - - - | C#6 - A5 - E5 - G5 - | F#5 - A5 - D6 - - - | E6 - C6 - G5 - C6 - | B5 - D6 - G5 - - - | A5 - C6 - F#5 - A5 - | G5 . D5 . G5 . . .`,
        bass: "1 . 3 . 5 . 3 .", chop: ". x . x . x . x", drums: "KJ J SJ J KJ K SJ J" }
    } },

  // The big one: the main battle theme
  coachwood: { title: "The Battle of Coachwood", loud: 1, bpm: 152, bar: 8, beat: 2, low: "F2", order: "AABACB",
    band: { lead: ["reed", 0.243, { harmony: 1 }], arp: ["thin", 0.157], bass: ["tuba", 0.181], chop: ["thin", 0.22], drums: [0.313] },
    parts: {
      A: { chords: "Dm Bb C Dm Dm Bb C A7",
        lead: `D5 . . D5 F5 - A5 - | A#5 - A5 . F5 . D5 . | C5 . . C5 E5 - G5 - | F5 - E5 . D5 - . . | D5 . . D5 F5 - A5 - | D6 - A#5 . F5 . A#5 . | C6 - G5 . E5 . G5 . | A5 - - - C#5 . E5 .`,
        bass: "1 1 . 1 1 . 5 .", chop: "x . . x . . x .", drums: "K H S H K K S H" },
      B: { chords: "F C Gm Bb F C A7 A7",
        lead: `A5 - - - C6 - A5 - | G5 - - - E5 - C5 - | D5 - G5 - A#5 - G5 - | F5 - - - D5 - - - | A5 - - C6 F6 - C6 - | E6 - - C6 G5 - C6 - | C#6 - - - A5 - G5 - | E5 - - - A5 - . .`,
        arp: "1 5 8 5 1 5 8 5", bass: "1 . 1 . 5 . 1 5", drums: "K H SC H K K SC H" },
      C: { chords: "Gm Dm Gm Dm Bb C A7 A7",
        lead: `G5 . . A#5 . . D6 . | A5 . . F5 . . D5 . | A#5 . . G5 . . D5 . | F5 . . A5 . . D6 . | D6 - A#5 - F5 - A#5 - | E6 - C6 - G5 - C6 - | C#6 . A5 . E5 . A5 . | E6 - - - - - . .`,
        arp: "1 3 5 8 5 3 5 8", bass: ["1 - - - . . . .", "1 - - - . . . .", "1 - - - . . . .", "1 - - - . . . .", "1 1 1 1 1 1 1 1", "1 1 1 1 1 1 1 1", "1 1 1 1 1 1 1 1", "1 1 1 1 5 5 5 5"], drums: ["K . . H . . H .", "K . . H . . H .", "K . . H . . H .", "K . . H . . H .", "K H K H K H K H", "K H K H K H K H", "K S K S K S K S", "S S S S S S S S"] }
    } },

  // One very grumpy planet. When he gets ANGRY, so does the song
  moon: { title: "Grumpy Planet", loud: 1, bpm: 138, angry: 1.18, bar: 8, beat: 2, low: "F2", order: "AABAB",
    band: { lead: ["brass", 0.186, { double: -12 }], arp: ["thin", 0.167], bass: ["tuba", 0.235], drums: [0.311] },
    parts: {
      A: { chords: "Cm Cm Db Cm Cm Ab G7 G7",
        lead: `C5 C5 . C5 . D#5 . C5 | G4 . C5 . D#5 - D5 C5 | C#5 C#5 . C#5 . F5 . C#5 | C5 - G4 . C5 . . . | C5 C5 . D#5 . G5 . C6 | G#5 . D#5 . C5 . G#5 . | G5 - F5 - D5 - B4 - | G4 . B4 . D5 . F5 .`,
        bass: "1 1 . 1 . 1 1 .", drums: "T . K S . K S ." },
      B: { chords: "Ab Bb Cm Cm Ab Bb G7 G7",
        lead: `C6 - - - G#5 - D#5 - | D6 - - - A#5 - F5 - | D#6 - D6 - C6 - G5 - | C6 - - - . . G5 . | C6 - G#5 - D#5 - G#5 - | D6 - A#5 - F5 - A#5 - | B5 - - - D6 - - - | F6 - D6 - B5 - G5 -`,
        arp: "1 3 5 8 5 3 1 5", bass: "1 . 1 1 . 1 5 .", drums: "T H S H K K S S" }
    } },

  // Everybody up! The title screen, and the wait while the fighters are sculpted
  title: { title: "Wake Up, World!", loud: 1, bpm: 164, bar: 8, beat: 2, low: "F2", order: "ABACAB",
    band: { lead: ["reed", 0.2, { harmony: 1 }], answer: ["musicbox", 0.25], arp: ["bell", 0.1], bass: ["tuba", 0.19], chop: ["thin", 0.17], drums: [0.27] },
    parts: {
      A: { chords: "C Am F G C Am F G",
        lead: `G5 . E5 G5 C6 - G5 . | A5 . E5 A5 C6 - . . | A5 . F5 A5 C6 . D6 C6 | B5 - G5 . D5 - . . | E6 . E6 D6 C6 . G5 . | C6 . A5 . E5 . A5 . | C6 D6 C6 A5 F5 . A5 . | B5 . D6 . G6 - . .`,
        arp: [". . . . . . . .", ". . . . . . 8 5'"], bass: "1 . 5 . 8 . 5 .", chop: ". x . x . x . x", drums: ["K H S H K K S H", "K H S H K H SC C"] },
      B: { chords: "F G Em Am F G C G7",
        lead: `A5 - - C6 F6 - C6 . | B5 - - D6 G6 - D6 . | G5 . B5 . E6 . B5 . | C6 - B5 A5 E5 - . . | F5 A5 C6 . F6 . E6 D6 | D6 . B5 . G5 A5 B5 . | C6 . G5 . E6 . D6 . | D6 . B5 G5 F6 . . .`,
        arp: "1 3 5 8 5 3 5 3", bass: "1 . 1 8 . 1 5 .", chop: ". . x . . . x .", drums: "K H SC H K K SC H" },
      C: { chords: "C C F F C C G7 G7",                                                    // the band asks, everybody claps
        lead: `C5 . E5 . G5 . . . | . . . . . . . . | C5 . F5 . A5 . . . | . . . . . . . . | E5 . G5 . C6 . . . | . . . . . . . . | D5 F5 G5 B5 D6 - B5 - | G5 A5 B5 D6 F6 - . .`,
        answer: `. . . . . . . . | C6 . E6 . G6 . E6 . | . . . . . . . . | A5 . C6 . F6 . C6 . | . . . . . . . . | G5 . C6 . E6 . G6 . | . . . . . . . . | . . . . . . . .`,
        bass: "1 . . . 5 . 8 .", drums: ["K . K . K C . C", "KC . C . KC C C ."] }
    } },

  // For staring at the fighters and changing your mind eleven times
  menu: { title: "Pick a Side", loud: 1, bpm: 108, bar: 8, beat: 2, swing: 0.28, low: "F2", order: "AABA",
    band: { lead: ["musicbox", 0.292], arp: ["bell", 0.101], bass: ["round", 0.238], chop: ["thin", 0.16], drums: [0.202] },
    parts: {
      A: { chords: "Cmaj7 Am7 Dm7 G7 Em7 Am7 Dm7 G7",
        lead: `E5 . G5 . B5 - G5 . | E5 . C5 . A4 - . . | F5 . A5 . C6 - A5 . | F5 . D5 . B4 - . . | G5 . B5 . D6 - B5 . | C6 . A5 . E5 - . . | F5 . A5 . D5 . F5 . | G5 - - . . . . .`,
        bass: "1 . . 5 . . 8 .", chop: ". . x . . x . .", drums: "K . H H S . H ." },
      B: { chords: "F G Em Am F G C C",
        lead: `A5 - - C6 A5 . F5 . | B5 - - D6 B5 . G5 . | G5 - - B5 G5 . E5 . | A5 . E5 . C5 - . . | C5 . F5 . A5 . C6 . | D6 . B5 . G5 . B5 . | C6 - G5 . E5 . G5 . | C6 - . . . . . .`,
        arp: "1 3 5 8 5 3 5 3", bass: "1 . 5 . 8 . 5 .", chop: ". . x . . . x .", drums: "K . H H S H K H" }
    } },

  // You won! Somebody roll the credits
  victory: { title: "You Did It!", loud: 1, bpm: 138, bar: 8, beat: 2, low: "F2", order: "AABA",
    band: { lead: ["brass", 0.162, { harmony: 2 }], arp: ["bell", 0.132], bass: ["tuba", 0.205], drums: [0.271] },
    parts: {
      A: { chords: "F G C C F G C C",
        lead: `A5 - F5 . C5 . F5 . | B5 - G5 . D5 . G5 . | C6 - - G5 E5 . G5 . | C6 - - - . . . . | A5 . A5 C6 . A5 F5 . | B5 . B5 D6 . B5 G5 . | E6 - - C6 G5 . C6 . | C6 . C6 C6 C6 - . .`,
        arp: ". . 8 . . . 5' .", bass: "1 . 5 . 1 . 5 .", drums: "K H S H K K S C" },
      B: { chords: "Am F C G F G C C",
        lead: `C6 - A5 - E5 - A5 - | A5 - F5 - C5 - F5 - | G5 - E5 - C5 - G5 - | D6 - B5 - G5 - - - | F5 . A5 . C6 . F6 . | G5 . B5 . D6 . G6 . | E6 - C6 - G5 - E5 - | C6 - - - - - . .`,
        arp: "1 3 5 8 5 3 5 8", bass: "1 - - - 5 - - -", drums: "T . S . K . S S" }
    } }
});
