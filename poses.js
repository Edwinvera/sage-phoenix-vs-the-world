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
const RUN_STRIDE_SECONDS = 0.46, RUN_REACH = 0.36, RUN_ON_FLOOR = 0.34;
const RUN_SPEED = RUN_REACH * 2 / (RUN_ON_FLOOR * RUN_STRIDE_SECONDS); // so feet grip instead of sliding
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

// ----- Attacks -----
// act = the moment the bomb or bolt leaves their hand
const ATTACKS = {
  glueBomb: {
    act: 0.23, length: 0.62,
    keys: [
      [0.13, makePose({ hips: [-0.03, -0.09, -0.07], hipsTurn: [-0.05, -0.55, 0], chestTurn: [-0.16, -0.6, -0.08],
        headTurn: [0.05, 0.95, 0], handR: [-0.33, 1.30, -0.22], handL: [0.24, 1.06, 0.33],
        footL: [0.12, 0.20, 0.22], footR: [-0.14, 0.115, -0.18], toeL: -0.4 })],
      [0.22, makePose({ hips: [0.02, -0.08, 0.10], hipsTurn: [0.14, 0.25, 0], chestTurn: [0.22, 0.5, 0.08],
        headTurn: [-0.2, -0.5, 0], handR: [-0.12, 1.20, 0.42], handL: [0.32, 0.86, -0.05],
        footL: [0.12, 0.115, 0.34], footR: [-0.12, 0.17, -0.24], toeR: 0.7 })],
      [0.34, makePose({ hips: [0.02, -0.11, 0.12], hipsTurn: [0.2, 0.4, 0], chestTurn: [0.34, 0.65, 0.1],
        headTurn: [-0.42, -0.75, 0], handR: [0.10, 0.82, 0.36], handL: [0.36, 0.92, -0.20],
        footL: [0.12, 0.115, 0.34], footR: [-0.12, 0.21, -0.26], toeR: 0.9 })]
    ]
  },
  arcaneBolt: {
    act: 0.25, length: 0.70,
    keys: [
      [0.15, makePose({ hips: [-0.02, -0.11, -0.06], hipsTurn: [0.02, -0.5, 0], chestTurn: [0.02, -0.5, 0],
        headTurn: [0.04, 0.85, 0], handR: [-0.25, 0.88, -0.02], handL: [0.02, 0.96, 0.27],
        footL: [0.14, 0.115, 0.17], footR: [-0.16, 0.115, -0.20] })],
      [0.24, makePose({ hips: [0, -0.10, 0.09], hipsTurn: [0.10, 0.3, 0], chestTurn: [0.10, 0.5, 0],
        headTurn: [-0.12, -0.65, 0], handR: [-0.11, 1.07, 0.50], handL: [0.36, 0.95, -0.18], wristR: [-1.0, 0, 0],
        footL: [0.13, 0.115, 0.30], footR: [-0.14, 0.14, -0.26], toeR: 0.4 })],
      [0.42, makePose({ hips: [0, -0.10, 0.06], hipsTurn: [0.05, 0.28, 0], chestTurn: [0.02, 0.45, 0],
        headTurn: [-0.05, -0.6, 0], handR: [-0.13, 1.10, 0.46], handL: [0.36, 0.93, -0.16], wristR: [-1.1, 0, 0],
        footL: [0.13, 0.115, 0.30], footR: [-0.14, 0.14, -0.26], toeR: 0.4 })]
    ]
  }
};
function attackPose(attack, time, resting) {
  const keys = [[0, resting], ...attack.keys, [attack.length, resting]];
  for (let i = 1; i < keys.length; i++) {
    if (time > keys[i][0]) continue;
    const t = (time - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]);
    return blendPoses(keys[i - 1][1], keys[i][1], i === keys.length - 1 ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 2);
  }
  return resting;
}
