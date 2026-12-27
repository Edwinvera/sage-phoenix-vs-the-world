// =====================================================================
// poses.js: HOW THE KIDS MOVE
// A pose says where the body parts are. Moves are a few key poses with
// times, and the game glides between them, like a flip book.
//   hips       [left, up, forward] shift from standing
//   ...Turn    [lean forward, twist to their left, tip sideways], in radians
//   handL/R    where each hand goes: [left, up, forward]. Shoulders are at y 1.05.
//   footL/R    where each ankle goes. 0.115 is flat on the floor.
//   toeL/R     foot tilt: positive = toes down
// =====================================================================

const STANDING = {
  hips: [0, -0.02, 0], hipsTurn: [0, 0, 0], chestTurn: [0, 0, 0], headTurn: [0, 0, 0],
  handL: [0.27, 0.68, 0.06], handR: [-0.27, 0.68, 0.06], wristL: [0, 0, 0], wristR: [0, 0, 0],
  footL: [0.12, 0.115, 0.03], footR: [-0.12, 0.115, -0.03], toeL: 0, toeR: 0
};
const makePose = changes => Object.assign({}, STANDING, changes);

function blendPoses(a, b, t) {
  const result = {};
  for (const part in STANDING) {
    const from = a[part], to = b[part];
    result[part] = Array.isArray(from) ? from.map((v, i) => v + (to[i] - v) * t) : from + (to - from) * t;
  }
  return result;
}

// ----- Standing around -----
// Sage bounces on her toes with her fists up, ready to tumble
function sageIdle(time) {
  const beat = Math.sin(time * 4.6), sway = Math.sin(time * 2.3);
  return makePose({
    hips: [sway * 0.012, -0.055 + beat * 0.016, 0], hipsTurn: [0.06, -0.22, 0],
    chestTurn: [0.05 + beat * 0.02, -0.12, sway * 0.02], headTurn: [-0.08 - beat * 0.015, 0.2, sway * 0.03],
    handL: [0.17, 0.98 + beat * 0.014, 0.27], handR: [-0.24, 0.92 + beat * 0.018, 0.17],
    wristL: [-0.3, 0, 0], wristR: [-0.3, 0, 0],
    footL: [0.13, 0.115, 0.13], footR: [-0.15, 0.125, -0.13], toeR: 0.12
  });
}
// Phoenix plays it cool: one fist on his hip, the ring floating in the other hand
function phoenixIdle(time) {
  const breath = Math.sin(time * 2.4), sway = Math.sin(time * 1.2);
  return makePose({
    hips: [-0.02 + sway * 0.006, -0.018 + breath * 0.005, 0], hipsTurn: [0, -0.12, 0.03],
    chestTurn: [-0.03 + breath * 0.018, -0.06, -0.03], headTurn: [0.02 - breath * 0.012, 0.16, 0.03 + sway * 0.02],
    handL: [0.255, 0.80, -0.02], handR: [-0.25, 0.93 + breath * 0.02, 0.29],
    wristL: [0, 0, -0.5], wristR: [-0.5, 0, 0],
    footL: [0.15, 0.115, 0.08], footR: [-0.13, 0.115, -0.05]
  });
}

// ----- Running -----
// step goes from 0 to 1 for one full stride (left foot, then right foot)
const RUN_REACH = 0.40, RUN_ON_FLOOR = 0.34;
const RUN_STRIDE = RUN_REACH * 2 / RUN_ON_FLOOR;   // how far one stride goes, so feet grip instead of sliding
function runFoot(step) {
  step -= Math.floor(step);
  if (step < RUN_ON_FLOOR) {
    const t = step / RUN_ON_FLOOR;
    return { z: RUN_REACH * (1 - 2 * t), y: 0.115 + Math.pow(t, 4) * 0.10, toe: -0.25 * (1 - t) ** 3 + Math.pow(t, 3) * 0.8 };
  }
  const t = (step - RUN_ON_FLOOR) / (1 - RUN_ON_FLOOR), ease = t * t * (3 - 2 * t);
  return { z: -RUN_REACH + 2 * RUN_REACH * ease, y: 0.115 + 0.10 * (1 - t) + Math.sin(t * Math.PI) * 0.24,
    toe: 0.8 + Math.sin(t * Math.PI) * 0.35 - t * 1.05 };
}
function runPose(step, style) {
  const left = runFoot(step), right = runFoot(step + 0.5);
  const swing = Math.cos(step * Math.PI * 2);            // +1 when the left foot is in front
  const bounce = -Math.cos((step - 0.17) * Math.PI * 4); // up in the air twice per stride
  const lean = style === "sage" ? 0.24 : 0.16;
  const pose = makePose({
    hips: [0, -0.035 + bounce * 0.035, 0], hipsTurn: [lean * 0.5, -swing * 0.2, 0],
    chestTurn: [lean, swing * 0.42, 0], headTurn: [-lean * 1.3, -swing * 0.2, 0],
    handL: [0.26, 0.90 - swing * 0.04, 0.08 - swing * 0.30], handR: [-0.26, 0.90 + swing * 0.04, 0.08 + swing * 0.30],
    footL: [0.075, left.y, left.z], footR: [-0.075, right.y, right.z], toeL: left.toe, toeR: right.toe
  });
  if (style === "sage") {             // a gymnast's run: arms higher, more spring
    pose.handL[1] += 0.03; pose.handR[1] += 0.03; pose.hips[1] += bounce * 0.012;
  } else {                            // Phoenix holds the ring up and out of the way
    pose.handR = [-0.32, 1.0 + bounce * 0.02, 0.16 + swing * 0.12];
  }
  return pose;
}

// ----- Everything else a body can do -----
const POSES = {
  squat: makePose({ hips: [0, -0.24, 0.02], chestTurn: [0.35, 0, 0], headTurn: [-0.25, 0, 0], handL: [0.30, 0.76, -0.22], handR: [-0.30, 0.76, -0.22], footL: [0.13, 0.115, 0.05], footR: [-0.13, 0.115, -0.07] }),
  rise: makePose({ hips: [0, 0.02, 0], chestTurn: [-0.10, 0, 0], headTurn: [-0.15, 0.1, 0], handL: [0.28, 1.36, 0.10], handR: [-0.30, 1.28, 0.02], footL: [0.09, 0.34, 0.20], footR: [-0.09, 0.16, -0.12], toeL: 0.5, toeR: 0.9 }),
  fall: makePose({ hips: [0, 0, 0], chestTurn: [0.10, 0, 0], headTurn: [0.10, 0.1, 0], handL: [0.44, 1.18, 0.04], handR: [-0.44, 1.18, 0.04], footL: [0.14, 0.26, 0.16], footR: [-0.14, 0.18, -0.10], toeL: 0.3, toeR: 0.6 }),
  tuck: makePose({ hips: [0, 0.02, 0], chestTurn: [0.62, 0, 0], headTurn: [0.3, 0, 0], handL: [0.17, 0.76, 0.32], handR: [-0.17, 0.76, 0.32], footL: [0.09, 0.46, 0.27], footR: [-0.09, 0.46, 0.27], toeL: 0.5, toeR: 0.5 }),
  hover: makePose({ hips: [0, 0.03, 0], chestTurn: [-0.06, 0, 0], headTurn: [0.12, 0.1, 0], handL: [0.52, 0.92, 0.14], handR: [-0.52, 0.92, 0.14], wristL: [0, 0, 0.7], wristR: [0, 0, -0.7], footL: [0.06, 0.19, 0.0], footR: [-0.07, 0.30, -0.12], toeL: 0.8, toeR: 0.9 }),
  crouch: makePose({ hips: [0, -0.27, 0], hipsTurn: [0.1, -0.2, 0], chestTurn: [0.22, 0, 0], headTurn: [-0.22, 0.2, 0], handL: [0.20, 0.88, 0.27], handR: [-0.24, 0.84, 0.20], footL: [0.15, 0.115, 0.10], footR: [-0.15, 0.115, -0.11] }),
  shield: makePose({ hips: [0, -0.13, -0.02], hipsTurn: [0.05, -0.2, 0], chestTurn: [0.12, 0, 0], headTurn: [0.05, 0.1, 0], handL: [0.06, 1.12, 0.32], handR: [-0.06, 1.04, 0.33], footL: [0.15, 0.115, 0.12], footR: [-0.15, 0.115, -0.13] }),
  dodge: makePose({ hips: [0.02, -0.10, -0.12], hipsTurn: [-0.15, 0.7, 0], chestTurn: [-0.28, 0.6, 0.1], headTurn: [0.1, -0.9, 0], handL: [0.30, 0.98, -0.1], handR: [-0.2, 0.95, 0.28], footL: [0.14, 0.115, 0.06], footR: [-0.14, 0.115, -0.14] }),
  hurt: makePose({ hips: [0, -0.02, -0.08], hipsTurn: [-0.25, 0, 0], chestTurn: [-0.32, 0.2, 0], headTurn: [-0.35, 0, 0.1], handL: [0.42, 1.16, 0.24], handR: [-0.42, 1.10, 0.28], footL: [0.12, 0.24, 0.28], footR: [-0.12, 0.20, 0.14], toeL: -0.4 }),
  tumble: makePose({ hips: [0, 0, 0], chestTurn: [-0.35, 0, 0], headTurn: [-0.3, 0, 0], handL: [0.44, 1.32, 0.12], handR: [-0.46, 1.24, 0.0], footL: [0.24, 0.24, 0.22], footR: [-0.24, 0.20, 0.10], toeL: 0.5, toeR: 0.5 }),
  down: makePose({ hips: [0, 0, 0], chestTurn: [-0.05, 0, 0], headTurn: [0.05, 0.2, 0], handL: [0.50, 0.95, -0.05], handR: [-0.50, 1.10, -0.05], footL: [0.20, 0.13, 0.03], footR: [-0.16, 0.16, 0.08], toeL: 0.4, toeR: 0.4 }),
  dizzy: makePose({ hips: [0, -0.10, 0], chestTurn: [0.30, 0, 0.1], headTurn: [0.25, 0, 0.2], handL: [0.24, 0.62, 0.18], handR: [-0.24, 0.62, 0.18], footL: [0.16, 0.115, 0.05], footR: [-0.16, 0.115, -0.05] }),
  ledge: makePose({ hips: [0, 0, 0.02], chestTurn: [0.05, 0, 0], headTurn: [-0.35, 0, 0], handL: [0.15, 1.45, 0.20], handR: [-0.15, 1.45, 0.20], footL: [0.08, 0.16, 0.06], footR: [-0.08, 0.24, 0.16], toeL: 0.6, toeR: 0.4 }),
  // Sage's Final Smash: hands together under her chin, then a proper meltdown
  plead: makePose({ hips: [0, -0.05, 0], chestTurn: [0.10, 0, 0], headTurn: [-0.06, 0, 0.20], handL: [0.055, 1.02, 0.25], handR: [-0.055, 1.02, 0.25], footL: [0.075, 0.115, 0.05], footR: [-0.075, 0.115, 0.05] }),
  wail: makePose({ hips: [0, -0.04, 0], chestTurn: [-0.10, 0, 0.05], headTurn: [-0.20, 0, 0.10], handL: [0.42, 0.98, 0.12], handR: [-0.42, 0.98, 0.12], footL: [0.15, 0.115, 0.04], footR: [-0.15, 0.115, 0.04] }),
  sob: makePose({ hips: [0, -0.13, 0], chestTurn: [0.14, 0, -0.05], headTurn: [0.02, 0, -0.12], handL: [0.36, 0.80, 0.16], handR: [-0.36, 0.80, 0.16], footL: [0.15, 0.115, 0.04], footR: [-0.15, 0.115, 0.04] }),
  cheer: makePose({ hips: [0, 0.0, 0], chestTurn: [-0.12, 0, 0], headTurn: [-0.15, 0, 0], handL: [0.26, 1.42, 0.06], handR: [-0.26, 1.42, 0.06], footL: [0.14, 0.115, 0.04], footR: [-0.14, 0.115, -0.04] })
};


// ----- Attacks -----
// Times are in frames, matching MOVES in fight.js: the strike pose should arrive when "from" does.
// spin / flip = whole turns of the body between two frames (spin = like a top, flip = heels over head)
// swoosh = the streak of color: [middle x, middle y, size, start angle, end angle] in degrees, 0 = ahead, 90 = up
const reachR = (up, forward, lean = 0.12) => makePose({ hips: [0, -0.07, 0.10], hipsTurn: [0.08, 0.3, 0], chestTurn: [lean, 0.55, 0], headTurn: [-lean, -0.7, 0],
  handR: [-0.08, up, forward], handL: [0.32, 0.90, -0.16], footL: [0.13, 0.115, 0.28], footR: [-0.13, 0.14, -0.24], toeR: 0.4 });
const kick = (up, forward, lean = -0.35) => makePose({ hips: [0, 0.0, 0.14], hipsTurn: [-0.28, 0.35, 0], chestTurn: [lean, 0.15, 0], headTurn: [0.35, -0.4, 0],
  handR: [-0.42, 0.95, -0.10], handL: [0.40, 1.08, 0.12], footL: [0.08, 0.115, 0.0], footR: [-0.05, up, forward], toeR: -0.35 });
const pullBack = makePose({ hips: [-0.02, -0.13, -0.10], hipsTurn: [0, -0.5, 0], chestTurn: [0.05, -0.7, 0], headTurn: [0, 1.0, 0],
  handR: [-0.32, 1.02, -0.28], handL: [0.14, 1.02, 0.30], footL: [0.14, 0.115, 0.16], footR: [-0.15, 0.115, -0.20] });
const lowWind = makePose({ hips: [0, -0.26, -0.02], hipsTurn: [0.1, -0.4, 0], chestTurn: [0.35, -0.4, 0], headTurn: [-0.3, 0.6, 0], handR: [-0.30, 0.76, -0.20], handL: [0.30, 0.80, 0.2] });
const star = makePose({ hips: [0, 0.02, 0], chestTurn: [-0.05, 0, 0], handL: [0.55, 1.22, 0.02], handR: [-0.55, 1.22, 0.02], footL: [0.40, 0.30, 0.03], footR: [-0.40, 0.30, 0.03], toeL: 0.6, toeR: 0.6 });

// Two hands out: grabbing, holding and throwing
const twoHands = (up, forward, lean, wide = 0.15) => makePose({ hips: [0, -0.08, 0.04], hipsTurn: [0.05, 0, 0], chestTurn: [lean, 0, 0], headTurn: [-lean * 0.8, 0.1, 0],
  handL: [wide, up, forward], handR: [-wide, up, forward], footL: [0.14, 0.115, 0.20], footR: [-0.14, 0.13, -0.20], toeR: 0.2 });
Object.assign(POSES, {
  reach: twoHands(1.12, 0.50, 0.32, 0.20), pullIn: twoHands(1.02, 0.12, -0.1, 0.30),
  hold: twoHands(1.08, 0.46, 0.05), throwWind: twoHands(0.98, 0.20, -0.18),
  throwForward: twoHands(1.16, 0.52, 0.35), throwUp: twoHands(1.47, 0.08, -0.25), throwDown: twoHands(0.74, 0.36, 0.60),
  held: makePose({ hips: [0, 0, 0], chestTurn: [-0.15, 0, 0], headTurn: [-0.2, 0, 0.15], handL: [0.40, 1.22, 0.10], handR: [-0.40, 1.16, 0.10], footL: [0.12, 0.24, 0.16], footR: [-0.12, 0.18, -0.06], toeL: 0.5, toeR: 0.7 }),
  stuckA: makePose({ hips: [0.05, -0.10, 0.05], chestTurn: [0.30, 0, 0.15], headTurn: [0.2, 0, 0], handL: [0.46, 1.25, 0.10], handR: [-0.42, 0.78, 0.15], footL: [0.13, 0.115, 0.05], footR: [-0.13, 0.115, -0.05] }),
  stuckB: makePose({ hips: [-0.05, -0.10, -0.05], chestTurn: [-0.20, 0, -0.15], headTurn: [-0.1, 0, 0], handL: [0.42, 0.78, 0.15], handR: [-0.46, 1.25, 0.10], footL: [0.13, 0.115, 0.05], footR: [-0.13, 0.115, -0.05] })
});

const SHARED_POSES = {
  jab1: { keys: [[2, pullBack], [4, makePose({ hips: [0, -0.06, 0.05], hipsTurn: [0.05, -0.35, 0], chestTurn: [0.1, -0.5, 0], headTurn: [-0.1, 0.8, 0], handL: [0.06, 1.14, 0.52], handR: [-0.24, 0.98, 0.10], footL: [0.13, 0.115, 0.20], footR: [-0.14, 0.115, -0.18] })], [8, null]], swoosh: [0.35, 1.1, 0.85, -14, 14] },
  jab2: { keys: [[2, pullBack], [4, reachR(1.14, 0.52)], [8, null]], swoosh: [0.35, 1.15, 0.85, -14, 14] },
  jab3: { keys: [[3, pullBack], [6, kick(0.98, 0.58)], [12, null]], swoosh: [0.2, 0.8, 1.2, -55, 35] },
  airNeutral: { keys: [[4, POSES.tuck], [7, star], [18, null]], swoosh: [0, 0.95, 1.05, 0, 330] },
  airDown: { keys: [[8, makePose({ hips: [0, 0.10, 0], chestTurn: [0.3, 0, 0], handL: [0.3, 1.42, 0], handR: [-0.3, 1.42, 0], footL: [0.09, 0.50, 0.24], footR: [-0.09, 0.50, 0.24] })],
    [11, makePose({ hips: [0, 0, 0], chestTurn: [0.12, 0, 0], headTurn: [0.35, 0, 0], handL: [0.40, 1.34, -0.1], handR: [-0.40, 1.34, -0.1], footL: [0.05, 0.10, 0.03], footR: [-0.05, 0.10, 0.03], toeL: 0.3, toeR: 0.3 })], [20, null]], swoosh: [0, 0.8, 1.0, -120, -60] }
};
// Sage fights like a gymnast: kicks, flips and cartwheels
const SAGE_POSES = Object.assign({}, SHARED_POSES, {
  side: { keys: [[7, pullBack], [10, kick(1.02, 0.60, -0.55)], [17, null]], spin: [7, 11, 1], swoosh: [0.1, 1.0, 1.45, -70, 40] },
  up: { keys: [[5, lowWind], [8, makePose({ hips: [0, 0.14, 0], hipsTurn: [-0.2, 0, 0], chestTurn: [-0.5, 0, 0], headTurn: [0.2, 0, 0], handL: [0.40, 0.9, -0.3], handR: [-0.40, 0.9, -0.3], footL: [0.07, 0.20, -0.12], footR: [-0.05, 1.27, 0.22], toeL: 0.8, toeR: -0.2 })], [14, null]], flip: [9, 24, -1], swoosh: [0, 1.05, 1.5, -20, 150] },
  down: { keys: [[4, lowWind], [7, makePose({ hips: [0, -0.34, 0], hipsTurn: [0.1, 0, 0], chestTurn: [0.25, 0, 0], headTurn: [-0.2, 0, 0], handL: [0.42, 0.72, -0.16], handR: [-0.36, 0.72, -0.2], footL: [0.12, 0.115, -0.06], footR: [-0.05, 0.17, 0.53], toeR: -0.2 })], [16, null]], spin: [6, 16, 1], swoosh: [0, 0.3, 1.2, -175, 15] },
  airSide: { keys: [[5, POSES.tuck], [8, kick(0.86, 0.58, -0.2)], [15, null]], swoosh: [0.1, 0.85, 1.3, -65, 30] },
  airUp: { keys: [[3, POSES.tuck], [6, makePose({ hips: [0, 0.10, 0], hipsTurn: [-0.2, 0, 0], chestTurn: [-0.4, 0, 0], handL: [0.4, 0.95, -0.2], handR: [-0.4, 0.95, -0.2], footL: [0.07, 1.02, 0.42], footR: [-0.05, 1.18, 0.30] })], [13, null]], flip: [7, 21, -1], swoosh: [0, 1.0, 1.4, 10, 170] },
  cartwheel: { keys: [[6, lowWind], [9, makePose({ hips: [0, 0, 0], handL: [0.36, 1.42, 0], handR: [-0.36, 1.42, 0], footL: [0.44, 0.24, 0], footR: [-0.44, 0.24, 0], toeL: 0.6, toeR: 0.6 })], [22, null], [26, POSES.squat], [32, null]], wheel: [6, 23, 1] },
  glitterRocket: { keys: [[5, POSES.squat], [8, makePose({ hips: [0, 0.04, 0], chestTurn: [-0.05, 0, 0], headTurn: [-0.3, 0, 0], handL: [0.09, 1.48, 0.05], handR: [-0.09, 1.48, 0.05], footL: [0.04, 0.13, 0], footR: [-0.05, 0.36, 0.14], toeL: 0.9, toeR: 0.9 })], [24, null]], spin: [6, 30, 3] },
  glueTrap: { keys: [[6, makePose({ hips: [0, -0.02, 0], chestTurn: [-0.15, 0, 0], handR: [-0.12, 1.44, 0.10], handL: [0.12, 1.44, 0.10] })], [12, twoHands(0.70, 0.34, 0.60)], [20, null]] },
  glueBomb: { keys: [[7, makePose({ hips: [-0.03, -0.09, -0.07], hipsTurn: [-0.05, -0.55, 0], chestTurn: [-0.16, -0.6, -0.08], headTurn: [0.05, 0.95, 0], handR: [-0.33, 1.30, -0.22], handL: [0.24, 1.06, 0.33], footL: [0.12, 0.20, 0.22], footR: [-0.14, 0.115, -0.18], toeL: -0.4 })],
    [14, reachR(1.20, 0.42, 0.22)], [21, makePose({ hips: [0.02, -0.11, 0.12], hipsTurn: [0.2, 0.4, 0], chestTurn: [0.34, 0.65, 0.1], headTurn: [-0.42, -0.75, 0], handR: [0.10, 0.82, 0.36], handL: [0.36, 0.92, -0.20], footL: [0.12, 0.115, 0.34], footR: [-0.12, 0.21, -0.26], toeR: 0.9 })]] }
});
// Phoenix lets the ring do the work
const thrust = makePose({ hips: [0, -0.10, 0.09], hipsTurn: [0.10, 0.3, 0], chestTurn: [0.10, 0.5, 0], headTurn: [-0.12, -0.65, 0], handR: [-0.11, 1.07, 0.50], handL: [0.36, 0.95, -0.18], wristR: [-1.0, 0, 0], footL: [0.13, 0.115, 0.30], footR: [-0.14, 0.14, -0.26], toeR: 0.4 });
const PHOENIX_POSES = Object.assign({}, SHARED_POSES, {
  side: { keys: [[7, pullBack], [10, thrust], [18, null]], swoosh: [0.1, 1.1, 1.45, -45, 45] },
  up: { keys: [[5, lowWind], [8, makePose({ hips: [0, 0.03, 0], hipsTurn: [0, 0.3, 0], chestTurn: [-0.15, 0.4, 0], headTurn: [-0.45, -0.4, 0], handR: [-0.08, 1.47, 0.10], handL: [0.36, 0.80, -0.1], footL: [0.12, 0.115, 0.10], footR: [-0.12, 0.17, -0.12], toeR: 0.6 })], [15, null]], spin: [6, 14, 1], swoosh: [0, 1.0, 1.55, 10, 170] },
  down: { keys: [[4, lowWind], [7, makePose({ hips: [0, -0.32, 0.02], hipsTurn: [0.2, 0.2, 0], chestTurn: [0.45, 0.4, 0], headTurn: [-0.4, -0.3, 0], handR: [-0.16, 0.86, 0.46], handL: [0.44, 0.86, -0.2], footL: [0.17, 0.115, 0.14], footR: [-0.17, 0.115, -0.14] })], [16, null]], spin: [6, 16, 1], swoosh: [0, 0.35, 1.2, -175, 15] },
  airSide: { keys: [[5, pullBack], [8, reachR(1.05, 0.50, 0.3)], [15, null]], swoosh: [0.1, 1.0, 1.35, -50, 50] },
  airUp: { keys: [[3, POSES.tuck], [6, makePose({ hips: [0, 0.05, 0], chestTurn: [-0.2, 0.3, 0], headTurn: [-0.5, 0, 0], handR: [-0.06, 1.48, 0.06], handL: [0.3, 1.36, -0.05], footL: [0.09, 0.34, 0.14], footR: [-0.09, 0.18, -0.10], toeL: 0.6, toeR: 0.8 })], [13, null]], swoosh: [0, 1.0, 1.45, 25, 155] },
  arcaneWhip: { keys: [[8, pullBack], [13, thrust], [18, null], [25, pullBack]] },
  portal: { keys: [[8, makePose({ hips: [0, -0.10, 0], chestTurn: [0.05, 0, 0], handL: [0.44, 1.24, 0.18], handR: [-0.44, 1.24, 0.18] })], [18, POSES.tuck], [21, star], [28, null]], swoosh: [0, 0.95, 1.0, 0, 330] },
  mirror: { keys: [[4, twoHands(1.10, 0.46, 0.05, 0.12)], [30, null]] },
  arcaneBolt: { keys: [[9, makePose({ hips: [-0.02, -0.11, -0.06], hipsTurn: [0.02, -0.5, 0], chestTurn: [0.02, -0.5, 0], headTurn: [0.04, 0.85, 0], handR: [-0.25, 0.88, -0.02], handL: [0.02, 0.96, 0.27], footL: [0.14, 0.115, 0.17], footR: [-0.16, 0.115, -0.20] })], [14, thrust], [27, null]] }
});

// ----- Uncle Poop: big slow swings and a lot of belly -----
function poopIdle(time) {
  const breath = Math.sin(time * 2.1), sway = Math.sin(time * 1.05);
  return makePose({
    hips: [sway * 0.03, -0.02 + breath * 0.012, 0], hipsTurn: [0, -0.1, sway * 0.03], chestTurn: [0.02 + breath * 0.02, -0.05, -sway * 0.05],
    headTurn: [0.02, 0.05, -sway * 0.07], handL: [0.30, 0.76 + breath * 0.02, 0.12], handR: [-0.30, 0.76 - breath * 0.02, 0.12],
    footL: [0.13, 0.115, 0.05], footR: [-0.13, 0.115, -0.04]
  });
}
function waddlePose(step) {
  const pose = runPose(step, "poop"), swing = Math.cos(step * Math.PI * 2);
  return Object.assign(pose, { hipsTurn: [0.06, -swing * 0.14, swing * 0.13], chestTurn: [0.10, swing * 0.16, -swing * 0.10], headTurn: [-0.08, 0, -swing * 0.12],
    handL: [0.42, 0.95 - swing * 0.05, 0.05 - swing * 0.18], handR: [-0.42, 0.95 + swing * 0.05, 0.05 + swing * 0.18] });
}
const haymakerBack = makePose({ hips: [-0.04, -0.05, -0.10], hipsTurn: [-0.05, -0.6, -0.08], chestTurn: [-0.1, -0.5, 0], headTurn: [0, 0.2, 0], handR: [-0.42, 1.15, -0.34], handL: [0.26, 1.02, 0.30], footL: [0.14, 0.2, 0.14], footR: [-0.15, 0.115, -0.12] });
const haymaker = makePose({ hips: [0.02, -0.06, 0.16], hipsTurn: [0.14, 0.30, 0.05], chestTurn: [0.12, 0.10, 0], headTurn: [0, -0.1, 0], handR: [0.0, 1.08, 0.56], handL: [0.42, 0.95, -0.24], footL: [0.13, 0.115, 0.26], footR: [-0.13, 0.15, -0.24], toeR: 0.4 });
const bellyOut = makePose({ hips: [0, 0.0, 0.24], hipsTurn: [-0.28, 0, 0], chestTurn: [-0.24, 0, 0], headTurn: [-0.1, 0, 0], handL: [0.46, 0.98, -0.18], handR: [-0.46, 0.98, -0.18], footL: [0.14, 0.115, 0.10], footR: [-0.14, 0.115, 0.0] });
const squashed = makePose({ hips: [0, -0.16, 0], hipsTurn: [0.10, 0, 0], chestTurn: [0.2, 0, 0], headTurn: [0.1, 0, 0], handL: [0.45, 0.72, 0.0], handR: [-0.45, 0.72, 0.0] });
const holdUp = makePose({ hips: [0, 0, -0.03], chestTurn: [-0.12, -0.2, 0], headTurn: [-0.05, 0, 0], handR: [-0.26, 1.46, 0.10], handL: [0.36, 0.85, 0.12] });
const POOP_POSES = {
  jab1: { keys: [[4, haymakerBack], [8, makePose({ hips: [0, -0.03, 0.08], hipsTurn: [0.06, -0.35, 0], chestTurn: [0.05, -0.3, 0], handL: [0.10, 1.05, 0.52], handR: [-0.36, 0.95, -0.05], footL: [0.13, 0.115, 0.18], footR: [-0.14, 0.115, -0.14] })], [13, null]], swoosh: [0.45, 1.0, 1.0, -16, 16] },
  jab2: { keys: [[4, haymakerBack], [8, haymaker], [13, null]], swoosh: [0.45, 1.05, 1.0, -16, 16] },
  jab3: { keys: [[6, squashed], [11, bellyOut], [18, null]], swoosh: [0.2, 0.85, 1.35, -50, 45] },
  side: { keys: [[10, haymakerBack], [18, haymaker], [26, null]], swoosh: [0.2, 1.0, 1.75, -60, 50] },
  up: { keys: [[8, squashed], [14, makePose({ hips: [0, 0.12, 0], chestTurn: [0.1, 0, 0], headTurn: [0.1, 0, 0], handL: [0.42, 0.78, -0.12], handR: [-0.42, 0.78, -0.12], footL: [0.12, 0.2, 0], footR: [-0.12, 0.2, 0], toeL: 0.6, toeR: 0.6 })], [21, null]], swoosh: [0, 1.4, 1.35, 20, 160] },
  down: { keys: [[7, makePose({ hips: [0, 0.06, 0], handL: [0.4, 1.42, 0], handR: [-0.4, 1.42, 0] })], [13, squashed], [21, null]], spin: [9, 20, 1], swoosh: [0, 0.35, 1.35, -175, 15] },
  airNeutral: { keys: [[8, POSES.tuck], [11, star], [24, null]], spin: [8, 24, 2], swoosh: [0, 0.95, 1.3, 0, 330] },
  airSide: { keys: [[11, haymakerBack], [14, haymaker], [22, null]], swoosh: [0.2, 1.0, 1.6, -60, 50] },
  airUp: { keys: [[7, squashed], [10, makePose({ hips: [0, 0.10, 0], handL: [0.24, 1.46, 0], handR: [-0.24, 1.46, 0] })], [18, null]], swoosh: [0, 1.2, 1.4, 20, 160] },
  airDown: { keys: [[14, POSES.tuck], [17, makePose({ hips: [0, -0.10, 0], hipsTurn: [-0.15, 0, 0], handL: [0.46, 1.35, 0], handR: [-0.46, 1.35, 0], footL: [0.22, 0.3, 0.3], footR: [-0.22, 0.3, 0.3], toeL: -0.4, toeR: -0.4 })], [32, null]], swoosh: [0, 0.75, 1.2, -135, -45] },
  burrito: { keys: [[12, haymakerBack], [18, haymaker], [26, null]] },
  knuckleSandwich: { keys: [[14, haymakerBack], [18, haymaker], [36, null]], swoosh: [0.3, 1.0, 1.5, -40, 40] },
  fartRocket: { keys: [[7, squashed], [10, makePose({ hips: [0, 0.05, 0], chestTurn: [-0.1, 0, 0], headTurn: [-0.15, 0, 0], handL: [0.40, 1.40, 0], handR: [-0.40, 1.40, 0], footL: [0.12, 0.2, -0.1], footR: [-0.12, 0.2, -0.1], toeL: 0.8, toeR: 0.8 })], [32, null]] },
  eggCrack: { keys: [[8, holdUp], [12, holdUp], [15, makePose({ hips: [0, -0.06, 0.14], hipsTurn: [0.15, 0.3, 0], chestTurn: [0.25, 0.3, 0], handR: [-0.10, 1.22, 0.50], handL: [0.42, 0.95, -0.2], footL: [0.13, 0.115, 0.2], footR: [-0.13, 0.14, -0.2] })], [26, null]], swoosh: [0.3, 1.25, 1.15, -30, 75] }
};
Object.assign(POSES, { wrapped: makePose({ hips: [0, -0.03, 0], handL: [0.12, 0.74, 0.10], handR: [-0.12, 0.74, 0.10], footL: [0.07, 0.115, 0.02], footR: [-0.07, 0.115, 0.0] }) });

// Redy borrows the kids' moves. redy.js makes them squishy.
const REDY_POSES = Object.assign({}, PHOENIX_POSES, {
  rainbowBomb: { keys: [[9, makePose({ hips: [0, -0.06, -0.06], chestTurn: [-0.2, -0.3, 0], handR: [-0.30, 1.50, -0.10], handL: [0.24, 1.10, 0.25] })], [14, makePose({ hips: [0, 0, 0.12], chestTurn: [0.25, 0.3, 0], handR: [-0.10, 1.10, 0.50], handL: [0.34, 0.90, -0.15] })], [24, null]] },
  slingshot: { keys: [[17, makePose({ hips: [0, -0.04, -0.12], chestTurn: [-0.25, 0, 0], handL: [0.16, 1.0, 0.60], handR: [-0.16, 1.0, 0.60], footL: [0.12, 0.115, 0.30], footR: [-0.12, 0.115, 0.30] })], [21, makePose({ hips: [0, 0.10, 0.1], hipsTurn: [0.35, 0, 0], handL: [0.30, 0.95, -0.45], handR: [-0.30, 0.95, -0.45], footL: [0.10, 0.30, -0.50], footR: [-0.10, 0.30, -0.50], toeL: 1, toeR: 1 })], [36, null]] },
  puffUp: { keys: [[10, makePose({ hips: [0, 0.04, 0], handL: [0.42, 1.06, 0.05], handR: [-0.42, 1.06, 0.05], footL: [0.14, 0.12, 0.05], footR: [-0.14, 0.12, 0.05] })], [72, null]] },
  squishShield: { keys: [[4, makePose({ hips: [0, -0.02, 0], handL: [0.34, 0.82, 0.15], handR: [-0.34, 0.82, 0.15], footL: [0.16, 0.115, 0], footR: [-0.16, 0.115, 0] })], [30, null]] }
});

// Baby Bear is Phoenix-sized trouble in a tiny body
const BEAR_POSES = Object.assign({}, PHOENIX_POSES, {
  honeyBlob: { keys: [[8, makePose({ hips: [0, -0.04, -0.06], chestTurn: [-0.25, 0, 0], handL: [0.14, 1.42, -0.05], handR: [-0.14, 1.42, -0.05] })], [13, twoHands(1.02, 0.50, 0.35)], [22, null]] },
  tumbleRoll: { keys: [[7, POSES.squat], [10, POSES.tuck], [32, null], [38, POSES.squat]], flip: [8, 32, 2] },
  beeLift: { keys: [[7, POSES.squat], [11, makePose({ hips: [0, 0.03, 0], headTurn: [-0.25, 0, 0], handL: [0.15, 1.47, 0.04], handR: [-0.15, 1.47, 0.04], footL: [0.09, 0.18, 0.10], footR: [-0.09, 0.26, -0.08], toeL: 0.7, toeR: 0.9 })], [56, null]] },
  plantFlower: { keys: [[6, POSES.squat], [13, twoHands(0.62, 0.36, 0.55, 0.10)], [24, null]] }
});
// Uncle Ed: big sweeping gestures, like a stage magician who's up to no good
const snap = (up, forward) => makePose({ hips: [0, -0.03, 0.02], hipsTurn: [0, 0.2, 0], chestTurn: [-0.06, 0.25, 0], headTurn: [0.12, -0.3, 0.08], handR: [-0.22, up, forward], handL: [0.30, 0.84, -0.14], footL: [0.14, 0.115, 0.14], footR: [-0.14, 0.115, -0.12] });
const ED_POSES = Object.assign({}, PHOENIX_POSES, {
  soapThrow: { keys: [[8, pullBack], [14, reachR(1.12, 0.48, 0.2)], [22, null]] },
  blenderDash: { keys: [[12, twoHands(1.02, 0.14, -0.2, 0.13)], [17, twoHands(1.06, 0.48, 0.28, 0.13)], [38, null]] },
  swirlPortal: { keys: [[7, makePose({ hips: [0, -0.08, 0], chestTurn: [-0.1, 0, 0], handL: [0.44, 1.30, 0.10], handR: [-0.44, 1.30, 0.10] })], [18, POSES.tuck], [21, star], [28, null]] },
  sneakySwap: { keys: [[10, snap(1.30, 0.20)], [17, snap(1.34, 0.24)], [19, snap(1.18, 0.40)], [32, null]] }
});

// null in a key list means "hold the pose before it"
function attackPose(kind, moves, name, frame, resting) {
  const { keys } = moves[name], length = (OWN_MOVES[kind] && OWN_MOVES[kind][name] || MOVES[name]).length;
  let fromTime = 0, from = resting;
  for (const [time, pose] of keys) {
    const to = pose || from;
    if (frame <= time) { const t = (frame - fromTime) / (time - fromTime); return blendPoses(from, to, 1 - (1 - t) ** 2); }
    fromTime = time; from = to;
  }
  const t = Math.min(1, (frame - fromTime) / (length - fromTime));
  return blendPoses(from, resting, t * t * (3 - 2 * t));
}
function wholeTurn(turn, frame) {       // how far around a spin or flip is, in radians
  if (!turn) return 0;
  const t = Math.min(1, Math.max(0, (frame - turn[0]) / (turn[1] - turn[0])));
  return t >= 1 ? 0 : t * (2 - t) * Math.PI * 2 * turn[2];
}
// Poopiest: everything with his whole weight behind it
const armsUp = makePose({ hips: [0, 0.05, 0], chestTurn: [-0.15, 0, 0], headTurn: [-0.1, 0, 0], handL: [0.38, 1.46, 0.05], handR: [-0.38, 1.46, 0.05], footL: [0.16, 0.2, 0], footR: [-0.16, 0.2, 0] });
const cannonball = makePose({ hips: [0, -0.10, 0], hipsTurn: [-0.15, 0, 0], handL: [0.46, 1.35, 0], handR: [-0.46, 1.35, 0], footL: [0.22, 0.3, 0.3], footR: [-0.22, 0.3, 0.3], toeL: -0.4, toeR: -0.4 });
const onBelly = makePose({ hips: [0, 0.10, -0.1], hipsTurn: [1.12, 0, 0], chestTurn: [0.12, 0, 0], headTurn: [-0.35, 0, 0], handL: [0.30, 1.55, 0.10], handR: [-0.30, 1.55, 0.10], footL: [0.16, 0.55, -0.85], footR: [-0.16, 0.55, -0.85], toeL: 1.3, toeR: 1.3 });
const POOPIEST_POSES = {
  cornThrow: { keys: [[12, haymakerBack], [17, haymaker], [25, null]] },
  bellySlide: { keys: [[10, squashed], [14, onBelly], [38, null]], swoosh: [0.3, 0.6, 1.3, -40, 60] },
  stinkGeyser: { keys: [[9, squashed], [12, armsUp], [32, null]] },
  stinkSlam: { keys: [[8, squashed], [14, armsUp], [24, POSES.tuck], [28, cannonball], [80, null]], swoosh: [0, 0.75, 1.3, -150, -30] }
};
// Pooperton: a gentleman, even while hitting you
const enGarde = makePose({ hips: [-0.03, 0, -0.10], hipsTurn: [0, -0.3, 0], chestTurn: [-0.05, -0.25, 0], handR: [-0.34, 1.12, -0.10], handL: [0.36, 1.30, -0.20], footL: [0.13, 0.115, 0.14], footR: [-0.13, 0.115, -0.12] });
const lunge = makePose({ hips: [0, -0.08, 0.20], hipsTurn: [0.10, 0.2, 0], chestTurn: [0.10, 0.1, 0], headTurn: [-0.05, -0.1, 0], handR: [-0.10, 1.05, 0.55], handL: [0.40, 1.32, -0.28], footL: [0.13, 0.115, 0.32], footR: [-0.13, 0.15, -0.30], toeR: 0.5 });
const POOPERTON_POSES = {
  cornLob: { keys: [[10, makePose({ hips: [0, -0.10, -0.05], chestTurn: [0.15, -0.4, 0], handR: [-0.35, 0.72, -0.30], handL: [0.32, 1.0, 0.2] })], [15, holdUp], [24, null]] },
  canePoke: { keys: [[9, enGarde], [12, lunge], [20, null]], swoosh: [1.55, 0.95, 0.95, -28, 28] },
  hatCopter: { keys: [[7, squashed], [11, makePose({ hips: [0, 0.04, 0], handL: [0.22, 1.60, 0], handR: [-0.22, 1.60, 0], footL: [0.10, 0.16, -0.12], footR: [-0.10, 0.16, -0.12], toeL: 0.8, toeR: 0.8 })], [52, null]] },
  bounceBarrage: { keys: [[7, squashed], [12, cannonball], [96, null]] }
};
