// =====================================================================
// sounds.js: PUNCHES, POPS AND WHOOSHES
// Made with code, like the first game. No sound files!
// Browsers stay silent until you press or tap something, so startSound()
// is called from the menu buttons.
// =====================================================================

const SOUND_VOLUME = 0.5;
let audio = null, loudness = null, noise = null, soundOn = true;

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
  if (!audio || audio.state !== "running") return;
  const t = audio.currentTime + wait, wave = audio.createOscillator(), gain = audio.createGain();
  wave.type = shape; wave.frequency.setValueAtTime(from, t); wave.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + seconds);
  gain.gain.setValueAtTime(0.0001, t); gain.gain.linearRampToValueAtTime(volume, t + 0.005); gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  wave.connect(gain); gain.connect(loudness); wave.start(t); wave.stop(t + seconds + 0.02);
}
// A puff of static through a filter: whooshes and smacks
function hiss(kind, from, to, seconds, volume, wait = 0) {
  if (!audio || audio.state !== "running") return;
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
  fizzle() { tone("sine", 260, 170, 0.09, 0.12); },
  out() { hiss("lowpass", 5000, 120, 0.9, 0.9); tone("sine", 160, 28, 0.8, 0.9); tone("sawtooth", 900, 60, 0.5, 0.2); },
  back() { [523, 659, 784].forEach((f, i) => tone("triangle", f, f, 0.14, 0.18, i * 0.07)); },
  tick() { tone("square", 440, 440, 0.12, 0.14); },
  start() { tone("square", 880, 880, 0.35, 0.16); tone("square", 1109, 1109, 0.35, 0.12); },
  win() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone("triangle", f, f, i === 5 ? 0.6 : 0.16, 0.3, 0.5 + i * 0.13)); }
};
