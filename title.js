// =====================================================================
// title.js: THE TITLE SCREEN, AND WAKING EVERYBODY UP
// This is the first thing you see. Press Start, and the fighters get
// sculpted one by one while the title song plays. The people here are just
// pictures (pictures/title-...), so the page shows up right away.
// How it looks is in index.html. The song is "title" in songs.js.
// =====================================================================

// ----- Part 1. What everybody's doing while you wait -----
const GETTING_READY = {
  sage: "Tying Sage's ponytail...", phoenix: "Ironing Phoenix's cape...", unclePoop: "Opening a window for Uncle Poop...", poopiest: "Polishing Poopiest's crown...", pooperton: "Bowing to Pooperton...",
  redy: "Blowing up Redy...", babyBear: "Waking Baby Bear... shhh...", uncleEd: "Scrubbing Uncle Ed...", otis: "Telling Otis he's a good boy...", daisy: "Throwing Daisy's ball...", beard: "Combing My Beard...", bumblebee: "Filling Bumblebee's bubble...",
  cleanQueen: "Finding Clean Queen's sponge...", blocky: "Stacking Blocky...", gingy: "Baking Gingy...", butt: "Finding clean pants for My Butt...", theWorld: "Making The World grumpy..."
};

// ----- Part 2. Decorating -----
let atTitle = true;
{
  // The name drops in one letter at a time
  const name = $("title-name"); name.setAttribute("aria-label", name.textContent); name.textContent = ""; let i = 0;
  for (const [row, words] of [["row1", ["Sage", "&", "Phoenix"]], ["small", ["vs.", "The", "World"]]]) {
    const line = document.createElement("span"); line.className = row; line.setAttribute("aria-hidden", "true"); name.append(line);
    words.forEach((word, n) => {
      if (n) { const gap = document.createElement("i"); gap.className = "gap"; line.append(gap); }
      const box = document.createElement("b"); if (word === "&") box.className = "and"; line.append(box);
      for (const letter of word) { const one = document.createElement("i"); one.textContent = letter; one.style.setProperty("--i", i++); box.append(one); }
    });
  }
  for (let n = 0; n < 26; n++) {
    const star = document.createElement("i"), put = (what, value) => star.style.setProperty(what, value);
    put("left", (n * 61.8 + 4) % 100 + "%"); put("top", (n * 23.7 + 5) % 62 + "%"); put("--big", 1 + (n * 7 % 5) * 0.55); put("--slow", 0.9 + (n % 5) * 0.35 + "s"); put("--wait", -(n % 7) * 0.4 + "s"); $("title-stars").append(star);
  }
}

// ----- Part 3. Start! -----
// Tapping anywhere but Start just wakes up the band, so you can enjoy the song first
function lightsOn() { document.body.classList.toggle("singing", !!audio && audio.state === "running"); if (atTitle) setTimeout(lightsOn, 200); }
const breathe = ms => new Promise(done => setTimeout(done, ms));
let starting = false;
async function pressStart() {
  if (starting) return; starting = true;
  startSound(); $("start").hidden = $("title-tip").hidden = true; $("title-step").hidden = $("title-bar").hidden = false; document.body.classList.add("sculpting");
  const everyone = [...new Set([...picks, ...Object.keys(LOOKS), BOSS])].filter(kind => kind !== SECRET || unlocked);
  const jobs = [["Building Coachwood...", setUpShow], ...everyone.map(kind => [GETTING_READY[kind], () => getFighter(kind)]), ["Places, everybody!", openUp]];
  await breathe(150);                                          // let the band get their first notes out
  for (let i = 0; i < jobs.length; i++) {
    $("title-step").textContent = jobs[i][0]; $("title-bar").style.setProperty("--done", 6 + 94 * i / (jobs.length - 1) + "%");
    conduct(); await breathe(30); jobs[i][1]();                // the little rest lets the picture move and the bar grow
  }
  atTitle = false; SOUNDS.win(); $("title-screen").classList.add("leaving"); setTimeout(() => $("title-screen").remove(), 700);
  requestAnimationFrame(now => { lastTime = now; loop(now); }); acceptInvite();
}
function setUpShow() { effects = new Effects(scene); itemShow = new ItemShow(scene); finalShow = new FinalShow(scene); setStage(place); setQuality(quality); }
function openUp() {
  openMenu("pick"); for (let i = 0; i < 60; i++) advance();    // let the hair and cape settle
  draw(); document.body.classList.remove("sculpting"); document.body.classList.add("ready");
}

if (/[?&]still/.test(location.search)) { atTitle = false; $("title-screen").remove(); setTimeout(() => { setUpShow(); picks.forEach(getFighter); openUp(); }, 60); }    // for tests/pictures.js: no title, nothing moves
else {
  document.body.classList.add("awake"); $("start").onclick = pressStart; window.addEventListener("keydown", e => { if (atTitle && !e.repeat && (e.code === "Enter" || e.code === "Space")) pressStart(); });
  $("start").focus({ preventScroll: true });
  // Browsers only allow sound after you touch something, so say so. A few let us play right away!
  $("title-tip").textContent = (matchMedia("(pointer: coarse)").matches ? "Tap" : "Click") + " anywhere for music"; $("title-tip").hidden = false;
  startSound(); lightsOn();
}
