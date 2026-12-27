// =====================================================================
// sounds.js: PUNCHES, POPS AND WHOOSHES
// Made with code, like the first game. No sound files!
// Browsers stay silent until you press or tap something, so startSound()
// is called from the menu buttons.
// =====================================================================

const SOUND_VOLUME = 0.5;
let audio = null, loudness = null, noise = null, soundOn = true, hushed = false;

function startSound() {
  if (!audio) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audio = new Audio();
    loudness = audio.createGain(); loudness.gain.value = soundOn ? SOUND_VOLUME : 0;
    const safety = audio.createDynamicsCompressor();     // stops many sounds at once from crackling
    loudness.connect(safety); safety.connect(audio.destination);
    noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  audio.resume();
}
function toggleSound() { soundOn = !soundOn; if (loudness) loudness.gain.value = soundOn ? SOUND_VOLUME : 0; }

// A tone that slides from one pitch to another
function tone(shape, from, to, seconds, volume, wait = 0) {
  if (!audio || hushed || audio.state !== "running") return;
  const t = audio.currentTime + wait, wave = audio.createOscillator(), gain = audio.createGain();
  wave.type = shape; wave.frequency.setValueAtTime(from, t); wave.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + seconds);
  gain.gain.setValueAtTime(0.0001, t); gain.gain.linearRampToValueAtTime(volume, t + 0.005); gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  wave.connect(gain); gain.connect(loudness); wave.start(t); wave.stop(t + seconds + 0.02);
}
// A puff of static through a filter: whooshes and smacks
function hiss(kind, from, to, seconds, volume, wait = 0) {
  if (!audio || hushed || audio.state !== "running") return;
  const t = audio.currentTime + wait, source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
  source.buffer = noise; source.loop = true; filter.type = kind; filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(from, t); filter.frequency.exponentialRampToValueAtTime(to, t + seconds);
  gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  source.connect(filter); filter.connect(gain); gain.connect(loudness); source.start(t, Math.random() * 0.5); source.stop(t + seconds + 0.02);
}

const SOUNDS = {
  jump() { tone("sine", 300, 620, 0.14, 0.22); },
  doubleJump() { tone("sine", 420, 900, 0.17, 0.22); hiss("bandpass", 900, 2600, 0.15, 0.12); },
  land() { tone("sine", 130, 60, 0.09, 0.3); hiss("lowpass", 700, 200, 0.08, 0.16); },
  swing() { hiss("bandpass", 700, 2200, 0.11, 0.2); },
  bigSwing() { hiss("bandpass", 400, 2800, 0.2, 0.36); },
  charging() { tone("triangle", 220, 700, 0.6, 0.13); },
  // power: 0 = tap, 1 = huge
  hit(power) {
    tone("sine", 230 - power * 90, 45, 0.13 + power * 0.22, 0.6 + power * 0.4);
    hiss("lowpass", 2200 + power * 2600, 260, 0.09 + power * 0.16, 0.45 + power * 0.4);
    if (power > 0.45) { tone("square", 170, 40, 0.3, 0.2); hiss("highpass", 3000, 900, 0.3, 0.2); }
  },
  block() { tone("triangle", 880, 640, 0.12, 0.28); tone("sine", 1320, 1000, 0.1, 0.12); },
  shieldBreak() { [1200, 900, 1500, 700].forEach((f, i) => tone("triangle", f, f * 0.5, 0.25, 0.25, i * 0.05)); hiss("highpass", 2000, 5000, 0.4, 0.3); },
  dodge() { hiss("bandpass", 1600, 500, 0.18, 0.2); },
  ledge() { tone("square", 500, 700, 0.06, 0.1); },
  glueBomb() { tone("sine", 260, 520, 0.18, 0.25); },
  arcaneBolt() { tone("sawtooth", 900, 240, 0.24, 0.12); tone("sine", 1300, 500, 0.24, 0.16); },
  glueTrap() { tone("sine", 420, 180, 0.2, 0.25); },
  trapSet() { tone("sine", 190, 90, 0.14, 0.35); hiss("lowpass", 900, 200, 0.16, 0.25); },
  stuck() { [150, 210, 150].forEach((f, i) => tone("sine", f, f * 1.7, 0.09, 0.35, i * 0.08)); },
  cartwheel() { hiss("bandpass", 500, 2600, 0.28, 0.32); },
  glitterRocket() { tone("sine", 380, 1500, 0.4, 0.2); hiss("bandpass", 900, 4500, 0.4, 0.22); },
  arcaneWhip() { hiss("bandpass", 1200, 5200, 0.09, 0.4); tone("sawtooth", 1300, 180, 0.12, 0.14); },
  mirror() { tone("triangle", 660, 990, 0.25, 0.18); tone("triangle", 990, 1320, 0.25, 0.12, 0.05); },
  counter() { [990, 1320, 1980].forEach((f, i) => tone("triangle", f, f, 0.16, 0.25, i * 0.04)); },
  portalIn() { tone("sine", 700, 160, 0.25, 0.25); hiss("bandpass", 2500, 500, 0.25, 0.2); },
  portalOut() { tone("sine", 160, 760, 0.22, 0.25); hiss("bandpass", 500, 2800, 0.22, 0.2); },
  grab() { tone("triangle", 260, 190, 0.08, 0.35); hiss("lowpass", 1500, 500, 0.06, 0.3); },
  tickle() { [900, 1100, 950, 1200].forEach((f, i) => tone("sine", f, f * 1.2, 0.05, 0.16, i * 0.05)); },
  throw() { hiss("bandpass", 400, 2400, 0.2, 0.34); },
  escape() { tone("sine", 300, 700, 0.12, 0.22); },
  burrito() { hiss("bandpass", 500, 1600, 0.16, 0.3); tone("sine", 220, 330, 0.14, 0.2); },
  wrapped() { hiss("lowpass", 2600, 300, 0.22, 0.4); tone("sine", 260, 120, 0.2, 0.3); },
  knuckleSandwich() { hiss("bandpass", 300, 1900, 0.32, 0.42); tone("sine", 90, 190, 0.28, 0.3); },
  fartRocket() { for (let i = 0; i < 9; i++) tone("sawtooth", 95 + Math.random() * 60 + i * 5, 62, 0.055, 0.3, i * 0.045); hiss("lowpass", 700, 220, 0.4, 0.2); },
  eggCrack() { hiss("bandpass", 600, 2000, 0.12, 0.25); },
  mixed() { hiss("highpass", 3500, 1800, 0.06, 0.4); [700, 520, 640, 460].forEach((f, i) => tone("sine", f, f * 0.8, 0.1, 0.18, 0.08 + i * 0.09)); },
  cornThrow() { hiss("bandpass", 600, 1900, 0.15, 0.3); tone("triangle", 300, 420, 0.1, 0.2); },
  cornLob() { [330, 415, 520].forEach((f, i) => tone("triangle", f, f * 1.4, 0.1, 0.16, i * 0.05)); },
  bellySlide() { hiss("lowpass", 1400, 500, 0.45, 0.4); tone("sine", 170, 80, 0.4, 0.25); },
  stinkGeyser() { hiss("lowpass", 400, 2400, 0.5, 0.45); for (let i = 0; i < 6; i++) tone("sawtooth", 70 + Math.random() * 40, 50, 0.07, 0.26, i * 0.06); },
  stinkSlam() { tone("sine", 900, 220, 0.3, 0.22); },
  slam() { tone("sine", 110, 32, 0.4, 0.6); hiss("lowpass", 900, 120, 0.4, 0.5); },
  canePoke() { hiss("highpass", 1500, 4500, 0.09, 0.3); tone("triangle", 880, 660, 0.07, 0.16); },
  hatCopter() { for (let i = 0; i < 12; i++) hiss("bandpass", 700, 350, 0.045, 0.32, i * 0.062); },
  bounceBarrage() { hiss("bandpass", 400, 1200, 0.12, 0.2); },
  boing() { tone("sine", 170, 520, 0.2, 0.34); tone("triangle", 340, 900, 0.14, 0.1, 0.04); },
  rainbowBomb() { [523, 659, 784].forEach((f, i) => tone("triangle", f, f * 1.2, 0.08, 0.18, i * 0.04)); },
  field() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone("triangle", f, f, 0.16, 0.2, i * 0.035)); hiss("bandpass", 500, 3500, 0.3, 0.3); },
  zap() { tone("square", 1200, 700, 0.05, 0.07); },
  slingshot() { tone("sine", 240, 1100, 0.18, 0.34); hiss("bandpass", 700, 3600, 0.2, 0.36); },
  stretch() { for (let i = 0; i < 5; i++) tone("sawtooth", 150 + i * 45, 190 + i * 45, 0.05, 0.07, i * 0.055); },
  puffUp() { hiss("lowpass", 500, 2400, 0.35, 0.3); tone("sine", 180, 420, 0.4, 0.22); },
  squishShield() { tone("sine", 420, 150, 0.16, 0.3); hiss("lowpass", 900, 250, 0.12, 0.25); },
  honeyBlob() { tone("sine", 320, 140, 0.2, 0.3); hiss("lowpass", 900, 300, 0.15, 0.2); },
  honeyed() { tone("sine", 200, 90, 0.3, 0.3); hiss("lowpass", 1200, 200, 0.3, 0.3); },
  tumbleRoll() { [260, 330, 260, 330].forEach((f, i) => tone("triangle", f, f * 1.2, 0.08, 0.18, i * 0.07)); },
  beeLift() { for (let i = 0; i < 8; i++) tone("sawtooth", 210 + i % 2 * 30, 235, 0.09, 0.09, i * 0.085); },
  plantFlower() { tone("sine", 500, 260, 0.1, 0.2); },
  planted() { [392, 523, 659, 784].forEach((f, i) => tone("triangle", f, f, 0.1, 0.17, i * 0.05)); },
  soapThrow() { tone("sine", 700, 1300, 0.12, 0.2); hiss("highpass", 2500, 5000, 0.12, 0.18); },
  blenderDash() { for (let i = 0; i < 10; i++) tone("sawtooth", 130 + i * 9, 150 + i * 9, 0.05, 0.13, i * 0.04); hiss("bandpass", 900, 2600, 0.45, 0.35); },
  swirlPortal() { tone("sine", 700, 160, 0.3, 0.26); tone("sine", 710, 170, 0.3, 0.2, 0.03); },
  sneakySwap() { [330, 311, 294, 277].forEach((f, i) => tone("triangle", f, f, 0.09, 0.18, i * 0.075)); },
  swap() { tone("sine", 300, 1500, 0.12, 0.28); tone("sine", 1500, 300, 0.14, 0.24, 0.1); },
  bark() { for (const wait of [0, 0.02]) tone("sawtooth", 260, 110, 0.13, 0.26, wait); hiss("bandpass", 900, 400, 0.12, 0.45); tone("square", 150, 80, 0.14, 0.14); },
  dazed() { [900, 1100, 900, 1100].forEach((f, i) => tone("sine", f, f, 0.08, 0.12, i * 0.08)); },
  chargingTackle() { for (let i = 0; i < 5; i++) { tone("sine", 110, 60, 0.07, 0.35, i * 0.065); } tone("sawtooth", 90, 140, 0.35, 0.14); },
  superLeap() { tone("triangle", 180, 620, 0.25, 0.3); hiss("bandpass", 500, 1800, 0.25, 0.22); },
  bigLick() { hiss("bandpass", 500, 1800, 0.22, 0.4); tone("sine", 240, 620, 0.2, 0.22); },
  lick() { hiss("bandpass", 1600, 500, 0.16, 0.4); [660, 880].forEach((f, i) => tone("triangle", f, f, 0.1, 0.16, 0.08 + i * 0.08)); },
  howlWave() { tone("triangle", 330, 660, 0.22, 0.28); tone("triangle", 660, 600, 0.35, 0.28, 0.2); tone("triangle", 600, 380, 0.25, 0.22, 0.54); },
  lickChase() { for (let i = 0; i < 6; i++) hiss("bandpass", 900 + i % 2 * 700, 500, 0.06, 0.28, i * 0.08); },
  earCopter() { for (let i = 0; i < 11; i++) hiss("lowpass", 500, 200, 0.06, 0.4, i * 0.08); },
  digPop() { SOUNDS.bigSwing(); },
  dig() { for (let i = 0; i < 6; i++) hiss("lowpass", 1100, 300, 0.07, 0.4, i * 0.09); },
  popUp() { hiss("lowpass", 2200, 300, 0.25, 0.5); tone("sine", 160, 640, 0.18, 0.35); },
  // The six new fighters
  latch() { tone("sine", 500, 180, 0.12, 0.35); hiss("lowpass", 1800, 400, 0.12, 0.35); },
  chew() { hiss("bandpass", 1300, 500, 0.06, 0.4); tone("sine", 300, 220, 0.06, 0.2); },
  faceHugger() { hiss("bandpass", 500, 2000, 0.2, 0.34); tone("triangle", 220, 520, 0.16, 0.18); },
  scuttleSnatch() { for (let i = 0; i < 8; i++) hiss("highpass", 2600, 1800, 0.025, 0.24, i * 0.035); },
  whiskerLasso() { hiss("bandpass", 700, 3200, 0.22, 0.34); tone("sine", 260, 780, 0.2, 0.18); },
  rugTrap() { hiss("lowpass", 1100, 260, 0.2, 0.4); },
  eatFlakes() { for (let i = 0; i < 4; i++) hiss("highpass", 3200, 2200, 0.04, 0.22, i * 0.09); },
  finDash() { hiss("lowpass", 700, 2200, 0.26, 0.42); tone("sine", 260, 640, 0.2, 0.2); },
  bubbleLift() { for (let i = 0; i < 9; i++) tone("sine", 300 + i * 50, 620 + i * 60, 0.07, 0.17, i * 0.05); },
  bubbleNest() { [520, 680, 600].forEach((f, i) => tone("sine", f, f * 1.6, 0.07, 0.18, i * 0.05)); },
  whirlpool() { hiss("lowpass", 500, 1500, 0.6, 0.45); for (let i = 0; i < 7; i++) tone("sine", 200 + i % 3 * 60, 420, 0.08, 0.15, i * 0.07); },
  soapSpray() { for (let i = 0; i < 3; i++) hiss("highpass", 3500, 2500, 0.07, 0.32, i * 0.06); },
  vacuumCharge() { tone("sawtooth", 130, 260, 0.42, 0.10); hiss("bandpass", 700, 1500, 0.42, 0.4); },
  broomRide() { hiss("bandpass", 500, 2600, 0.4, 0.34); [523, 659, 784, 1047].forEach((f, i) => tone("triangle", f, f, 0.08, 0.12, i * 0.07)); },
  wetFloor() { hiss("lowpass", 1700, 500, 0.24, 0.45); tone("sine", 300, 140, 0.16, 0.2); },
  miniBlock() { tone("square", 330, 220, 0.08, 0.12); tone("triangle", 440, 330, 0.08, 0.2); },
  blockSlide() { tone("square", 110, 180, 0.26, 0.12); hiss("lowpass", 1200, 500, 0.26, 0.32); },
  stackUp() { [262, 330, 392, 523].forEach((f, i) => tone("square", f, f, 0.07, 0.11, i * 0.06)); },
  heavyBlock() { tone("square", 700, 180, 0.24, 0.12); },
  gumdrop() { tone("sine", 420, 880, 0.12, 0.26); },
  bounced() { tone("sine", 260, 620, 0.1, 0.24); },
  cantCatchMe() { for (let i = 0; i < 7; i++) hiss("lowpass", 1500, 500, 0.035, 0.3, i * 0.06); [784, 988, 784, 988].forEach((f, i) => tone("triangle", f, f, 0.06, 0.13, i * 0.08)); },
  candyCaneVault() { tone("sine", 200, 940, 0.22, 0.32); hiss("bandpass", 600, 2400, 0.2, 0.25); },
  cookieCrumble() { for (let i = 0; i < 6; i++) hiss("bandpass", 2400 - i * 200, 900, 0.03, 0.4, i * 0.025); },
  buttCannon() { tone("sawtooth", 150, 48, 0.26, 0.4); hiss("lowpass", 1100, 200, 0.24, 0.5); },
  cheekyCharge() { tone("sawtooth", 90, 150, 0.24, 0.2); hiss("bandpass", 400, 1500, 0.22, 0.3); },
  fartFart() { SOUNDS.fartRocket(); },
  again() { for (let i = 0; i < 6; i++) tone("sawtooth", 140 - i * 9, 66, 0.06, 0.32, i * 0.04); },
  buttSlam() { tone("sine", 900, 200, 0.32, 0.22); },
  slip() { tone("sine", 500, 1500, 0.22, 0.34); hiss("bandpass", 1600, 3600, 0.16, 0.2); },
  itemPaper() { hiss("lowpass", 1500, 500, 0.1, 0.3); },
  // Final Smashes
  ready() { [659, 784, 988, 1319].forEach((f, i) => tone("triangle", f, f, 0.14, 0.24, i * 0.06)); },
  smash() { hiss("bandpass", 200, 4200, 0.8, 0.4); [262, 330, 392, 523, 659, 784].forEach((f, i) => tone("sawtooth", f, f * 1.01, 0.5 - i * 0.05, 0.08, i * 0.06)); tone("sine", 60, 40, 0.8, 0.5); },
  puppy() { [[784, 0], [740, 0.32], [659, 0.64], [622, 0.96], [659, 1.28]].forEach(([f, at]) => { tone("triangle", f * 0.97, f, 0.42, 0.16, at); tone("sine", f / 2, f / 2, 0.42, 0.10, at); }); tone("sine", 900, 1300, 0.12, 0.08, 1.62); },   // the world's smallest violin
  wail() { tone("sawtooth", 520, 820, 0.14, 0.13); tone("sawtooth", 820, 430, 0.46, 0.14, 0.13); tone("triangle", 1040, 860, 0.5, 0.10, 0.10); hiss("bandpass", 1200, 700, 0.5, 0.10, 0.05); },
  aww() { tone("sine", 620, 500, 0.5, 0.2); tone("sine", 780, 630, 0.5, 0.14, 0.03); },
  sniff() { hiss("bandpass", 1800, 3600, 0.09, 0.16); },
  faint() { tone("sine", 900, 180, 0.38, 0.16); tone("sine", 110, 40, 0.3, 0.6, 0.02); hiss("lowpass", 900, 200, 0.2, 0.3, 0.02); },
  smashCaught() { SOUNDS.hit(1); tone("sine", 120, 700, 0.3, 0.3); },
  smashTick() { hiss("lowpass", 2600, 500, 0.07, 0.42); tone("square", 260, 160, 0.05, 0.1); },
  smashEnd() { SOUNDS.hit(1); tone("sine", 90, 26, 0.9, 0.8); hiss("lowpass", 4200, 120, 0.8, 0.7); },
  thud() { tone("sine", 130, 42, 0.18, 0.45); hiss("lowpass", 1400, 200, 0.14, 0.4); },
  flush() { hiss("lowpass", 1700, 500, 0.24, 0.32); tone("sine", 180, 110, 0.2, 0.18); },
  blender() { tone("sawtooth", 170, 185, 0.18, 0.09); hiss("bandpass", 1400, 2200, 0.18, 0.28); },
  megaWoof() { for (const wait of [0, 0.02, 0.04]) tone("sawtooth", 170, 60, 0.24, 0.3, wait); hiss("lowpass", 1500, 300, 0.24, 0.7); },
  cookieRun() { for (let i = 0; i < 4; i++) hiss("lowpass", 1700, 600, 0.03, 0.3, i * 0.035); },
  // Stages and items
  thunder() { hiss("lowpass", 900, 60, 1.6, 0.7); hiss("lowpass", 300, 50, 1.2, 0.5, 0.25); },
  bubbling() { for (let i = 0; i < 9; i++) tone("sine", 160 + i % 3 * 70, 420 + i * 25, 0.09, 0.2, i * 0.19); },
  sploosh() { hiss("lowpass", 2600, 200, 0.6, 0.6); tone("sine", 90, 320, 0.3, 0.4); },
  itemLand() { tone("triangle", 520, 780, 0.08, 0.16); },
  pickUp() { [523, 784].forEach((f, i) => tone("triangle", f, f, 0.09, 0.22, i * 0.06)); },
  eat() { for (let i = 0; i < 3; i++) hiss("bandpass", 1500, 500, 0.07, 0.5, i * 0.11); [523, 659, 784].forEach((f, i) => tone("triangle", f, f, 0.12, 0.2, 0.34 + i * 0.07)); },
  itemSoap() { hiss("bandpass", 700, 1900, 0.2, 0.4); tone("sine", 420, 900, 0.14, 0.2); },
  itemCorn() { tone("square", 700, 240, 0.05, 0.16); hiss("highpass", 2500, 1500, 0.05, 0.4); },
  fizzle() { tone("sine", 260, 170, 0.09, 0.12); },
  out() { hiss("lowpass", 5000, 120, 0.9, 0.9); tone("sine", 160, 28, 0.8, 0.9); tone("sawtooth", 900, 60, 0.5, 0.2); },
  back() { [523, 659, 784].forEach((f, i) => tone("triangle", f, f, 0.14, 0.18, i * 0.07)); },
  tick() { tone("square", 440, 440, 0.12, 0.14); },
  start() { tone("square", 880, 880, 0.35, 0.16); tone("square", 1109, 1109, 0.35, 0.12); },
  win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone("triangle", f, f, i === 5 ? 0.6 : 0.16, 0.3, 0.5 + i * 0.13)); }
};
