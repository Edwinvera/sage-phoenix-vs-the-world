// =====================================================================
// sculpt.js: THE VIRTUAL CLAY
// Every smooth shape in the game is made here, in code (no model files).
//
// How it works: you list simple shapes (balls, limbs, tubes) and they melt
// together like clay. Each shape is a "distance function": a little formula
// that answers "how far is this point from my surface?" (negative = inside).
// sculpt() then wraps a skin of triangles around wherever the answer is 0.
//
// Each shape can also name a BONE. When that bone moves, the clay near it
// moves too. That's what lets an elbow bend without a gap.
// =====================================================================

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ----- The shapes -----
// Shared options:  melt = how softly it blends in,  cut = carve it away instead

// A ball or an egg. size is one number, or [x, y, z]. tilt is a turn in radians.
function ball(bone, at, size, options = {}) {
  const r = Array.isArray(size) ? size : [size, size, size];
  const big = Math.max(...r);
  const turn = options.tilt
    ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...options.tilt)).transpose().elements : null;
  return Object.assign({
    bone, low: at.map(v => v - big), high: at.map(v => v + big),
    distance(px, py, pz) {
      let x = px - at[0], y = py - at[1], z = pz - at[2];
      if (turn) {
        const tx = turn[0] * x + turn[4] * y + turn[8] * z;
        const ty = turn[1] * x + turn[5] * y + turn[9] * z;
        z = turn[2] * x + turn[6] * y + turn[10] * z; x = tx; y = ty;
      }
      const a = Math.hypot(x / r[0], y / r[1], z / r[2]);
      const b = Math.hypot(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2]));
      return b < 1e-6 ? -Math.min(...r) : a * (a - 1) / b;
    }
  }, options);
}

// A rounded stick from a to b that can be fatter at one end: arms, legs, hair
function limb(bone, a, b, ra, rb, options = {}) {
  const ax = a[0], ay = a[1], az = a[2];
  const bx = b[0] - ax, by = b[1] - ay, bz = b[2] - az;
  const l2 = bx * bx + by * by + bz * bz, rr = ra - rb, a2 = l2 - rr * rr, il2 = 1 / l2;
  const big = Math.max(ra, rb);
  return Object.assign({
    bone, low: a.map((v, i) => Math.min(v, b[i]) - big), high: a.map((v, i) => Math.max(v, b[i]) + big),
    distance(px, py, pz) {
      const x = px - ax, y = py - ay, z = pz - az;
      const along = x * bx + y * by + z * bz, beyond = along - l2;
      const cx = x * l2 - bx * along, cy = y * l2 - by * along, cz = z * l2 - bz * along;
      const x2 = cx * cx + cy * cy + cz * cz;
      const y2 = along * along * l2, z2 = beyond * beyond * l2;
      const k = Math.sign(rr) * rr * rr * x2;
      if (Math.sign(beyond) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - rb;
      if (Math.sign(along) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - ra;
      return (Math.sqrt(x2 * a2 * il2) + along * rr) * il2 - ra;
    }
  }, options);
}

// Like a limb, but with flat ends: sleeves, trouser legs, cuffs
function tube(bone, a, b, ra, rb, options = {}) {
  const round = options.round === undefined ? 0.012 : options.round;
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const length = Math.hypot(bx, by, bz), big = Math.max(ra, rb) + round;
  const squash = options.squash || 1;   // under 1 = flatter from front to back
  return Object.assign({
    bone, low: a.map((v, i) => Math.min(v, b[i]) - big), high: a.map((v, i) => Math.max(v, b[i]) + big),
    distance(px, py, pz) {
      const x = px - a[0], y = py - a[1], z = (pz - a[2]) / squash;
      const h = (x * bx + y * by + z * bz) / length;
      const side = Math.sqrt(Math.max(0, x * x + y * y + z * z - h * h));
      const t = Math.min(1, Math.max(0, h / length));
      const slope = length / Math.hypot(length, rb - ra);
      const dSide = (side - (ra + (rb - ra) * t)) * slope;
      const dEnd = Math.abs(h - length / 2) - length / 2;
      return Math.min(Math.max(dSide, dEnd), 0) + Math.hypot(Math.max(dSide, 0), Math.max(dEnd, 0)) - round;
    }
  }, options);
}

// A flat, rounded slab from a to b (lying down): shoe soles
function slab(bone, a, b, ra, rb, halfHeight, options = {}) {
  const round = Math.min(halfHeight * 0.9, 0.02), big = Math.max(ra, rb);
  return Object.assign({
    bone, low: [Math.min(a[0], b[0]) - big, a[1] - halfHeight, Math.min(a[2], b[2]) - big],
    high: [Math.max(a[0], b[0]) + big, a[1] + halfHeight, Math.max(a[2], b[2]) + big],
    distance(px, py, pz) {
      const bx = b[0] - a[0], bz = b[2] - a[2], x = px - a[0], z = pz - a[2];
      const t = Math.min(1, Math.max(0, (x * bx + z * bz) / (bx * bx + bz * bz)));
      const dSide = Math.hypot(x - bx * t, z - bz * t) - (ra + (rb - ra) * t) + round;
      const dUp = Math.abs(py - a[1]) - halfHeight + round;
      return Math.min(Math.max(dSide, dUp), 0) + Math.hypot(Math.max(dSide, 0), Math.max(dUp, 0)) - round;
    }
  }, options);
}

// A rounded box. half is [x, y, z], from the middle to each side.
function box(bone, at, half, round, options = {}) {
  return Object.assign({
    bone, low: at.map((v, i) => v - half[i]), high: at.map((v, i) => v + half[i]),
    distance(px, py, pz) {
      const x = Math.abs(px - at[0]) - half[0] + round;
      const y = Math.abs(py - at[1]) - half[1] + round;
      const z = Math.abs(pz - at[2]) - half[2] + round;
      return Math.min(Math.max(x, y, z), 0) + Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) - round;
    }
  }, options);
}

// ----- Melting the shapes together -----
function clayDistance(parts, wobble) {
  for (const part of parts) {               // the smallest ball that holds each shape, for a quick "too far away?" test
    part.mid = part.low.map((v, i) => (v + part.high[i]) / 2);
    part.reach = Math.hypot(...part.low.map((v, i) => (part.high[i] - v) / 2));
  }
  // nearby (optional) = only check these shapes, to save time
  return function (x, y, z, nearby = parts) {
    let d = 1e3;
    for (let i = 0; i < nearby.length; i++) {
      const part = nearby[i], k = part.melt === undefined ? 0.02 : part.melt;
      const mx = x - part.mid[0], my = y - part.mid[1], mz = z - part.mid[2];
      const room = part.reach + (part.cut ? k - d : d + k);
      if (room < 0 || mx * mx + my * my + mz * mz > room * room) continue;   // too far away to matter
      let p = part.distance(x, y, z);
      if (part.cut) {                       // carve
        p = -p;
        const h = Math.max(0, k - Math.abs(d - p));
        d = Math.max(d, p) + (k ? h * h / (4 * k) : 0);
      } else {                              // add
        const h = Math.max(0, k - Math.abs(d - p));
        d = Math.min(d, p) - (k ? h * h / (4 * k) : 0);
      }
    }
    return wobble ? d + wobble(x, y, z) : d;
  };
}

// Which bones does this spot follow, and how much? (up to 4)
function boneWeightsAt(parts, boneIndex, x, y, z, soft) {
  const pull = {};
  let nearest = 1e9;
  const list = parts.filter(part => !part.cut).map(part => {
    const d = part.distance(x, y, z);
    nearest = Math.min(nearest, d);
    return [boneIndex[part.bone], d];
  });
  for (const [bone, d] of list) {
    const w = Math.exp(-(d - nearest) / soft);
    pull[bone] = Math.max(pull[bone] || 0, w);
  }
  const best = Object.entries(pull).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const total = best.reduce((sum, b) => sum + b[1], 0);
  while (best.length < 4) best.push([0, 0]);
  return { bones: best.map(b => +b[0]), weights: best.map(b => b[1] / total) };
}

// ----- Turning clay into triangles -----
//   detail     size of each triangle (smaller = smoother and slower)
//   wobble     extra bumps: grooves in hair, ruffles in a scrunchie
//   boneIndex  { boneName: number }, if this shape bends
//   color      (x, y, z) => THREE.Color, to paint it
function sculpt(parts, options = {}) {
  const step = options.detail || 0.02;
  const at = clayDistance(parts, options.wobble);
  const low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9];
  for (const part of parts) if (!part.cut) for (let i = 0; i < 3; i++) {
    low[i] = Math.min(low[i], part.low[i]); high[i] = Math.max(high[i], part.high[i]);
  }
  const pad = step * 3 + (options.pad || 0.02);
  const n = low.map((v, i) => Math.ceil((high[i] - v + pad * 2) / step / 4) * 4 + 1);
  const origin = low.map(v => v - pad);
  const [nx, ny, nz] = n;
  const grid = new Float32Array(nx * ny * nz).fill(1);
  const index = (i, j, k) => i + nx * (j + ny * k);

  // Skip the empty space: only look closely at blocks near the surface.
  // Each block also remembers which shapes are close enough to matter there.
  const far = step * 4 * 0.87 * 1.7 + (options.pad || 0);
  const bx = Math.ceil(nx / 4), by = Math.ceil(ny / 4);
  const nearbyIn = new Array(bx * by * Math.ceil(nz / 4));
  const nearbyAt = (i, j, k) => nearbyIn[(i >> 2) + bx * ((j >> 2) + by * (k >> 2))];
  for (let k = 0; k < nz; k += 4) for (let j = 0; j < ny; j += 4) for (let i = 0; i < nx; i += 4) {
    const mx = origin[0] + (i + 1.5) * step, my = origin[1] + (j + 1.5) * step, mz = origin[2] + (k + 1.5) * step;
    // Quick check first: whose box is this block even near? (Phoenix has 400 bits of hair!)
    const boxed = parts.filter(part => {
      const x = Math.max(part.low[0] - mx, mx - part.high[0], 0), y = Math.max(part.low[1] - my, my - part.high[1], 0), z = Math.max(part.low[2] - mz, mz - part.high[2], 0);
      return Math.hypot(x, y, z) < far * 1.3 + (part.melt === undefined ? 0.02 : part.melt);
    });
    const d = boxed.some(part => !part.cut) ? at(mx, my, mz, boxed) : 1, close = Math.abs(d) < far;
    let nearby;
    if (close) {
      nearby = boxed.filter(part => part.distance(mx, my, mz) < far * 1.3 + (part.melt === undefined ? 0.02 : part.melt));
      nearbyIn[(i >> 2) + bx * ((j >> 2) + by * (k >> 2))] = nearby;
    }
    for (let c = k; c < Math.min(k + 4, nz); c++) for (let b = j; b < Math.min(j + 4, ny); b++)
      for (let a = i; a < Math.min(i + 4, nx); a++)
        grid[index(a, b, c)] = close ? at(origin[0] + a * step, origin[1] + b * step, origin[2] + c * step, nearby) : d;
  }

  // One point in every little cube that the surface passes through
  const spot = new Int32Array(nx * ny * nz).fill(-1);
  const points = [], nearbyFor = [], g = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let inside = 0, sx = 0, sy = 0, sz = 0, crossings = 0;
    for (let c = 0; c < 8; c++) {
      g[c] = grid[index(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))];
      if (g[c] < 0) inside++;
    }
    if (inside === 0 || inside === 8) continue;
    for (let c = 0; c < 8; c++) for (let axis = 0; axis < 3; axis++) {
      const e = c | (1 << axis);
      if (e === c || (g[c] < 0) === (g[e] < 0)) continue;
      const t = g[c] / (g[c] - g[e]);
      sx += (c & 1) + (axis === 0 ? t : 0);
      sy += (c >> 1 & 1) + (axis === 1 ? t : 0);
      sz += (c >> 2) + (axis === 2 ? t : 0);
      crossings++;
    }
    spot[index(i, j, k)] = points.length / 3;
    nearbyFor.push(nearbyAt(i, j, k) || parts);
    points.push(origin[0] + (i + sx / crossings) * step, origin[1] + (j + sy / crossings) * step,
      origin[2] + (k + sz / crossings) * step);
  }

  // Slide each point onto the exact surface, and work out which way it faces
  const normals = new Float32Array(points.length), e = step * 0.35;
  const slope = [0, 0, 0];
  const findSlope = (x, y, z, near) => {
    slope[0] = at(x + e, y, z, near) - at(x - e, y, z, near);
    slope[1] = at(x, y + e, z, near) - at(x, y - e, z, near);
    slope[2] = at(x, y, z + e, near) - at(x, y, z - e, near);
    const size = Math.hypot(...slope) || 1;
    slope[0] /= size; slope[1] /= size; slope[2] /= size;
    return size / (2 * e);
  };
  for (let p = 0; p < points.length; p += 3) {
    const near = nearbyFor[p / 3];
    const steep = findSlope(points[p], points[p + 1], points[p + 2], near);
    const d = at(points[p], points[p + 1], points[p + 2], near) / Math.max(0.5, steep);
    const move = Math.max(-step * 0.6, Math.min(step * 0.6, d));
    for (let a = 0; a < 3; a++) points[p + a] -= slope[a] * move;
    findSlope(points[p], points[p + 1], points[p + 2], near);
    normals[p] = slope[0]; normals[p + 1] = slope[1]; normals[p + 2] = slope[2];
  }

  // Join the points up
  const faces = [];
  const addFace = (a, b, c) => {
    if (a < 0 || b < 0 || c < 0) return;
    const [ax, ay, az] = [points[a * 3], points[a * 3 + 1], points[a * 3 + 2]];
    const ux = points[b * 3] - ax, uy = points[b * 3 + 1] - ay, uz = points[b * 3 + 2] - az;
    const vx = points[c * 3] - ax, vy = points[c * 3 + 1] - ay, vz = points[c * 3 + 2] - az;
    const facing = (uy * vz - uz * vy) * (normals[a * 3] + normals[b * 3] + normals[c * 3]) +
      (uz * vx - ux * vz) * (normals[a * 3 + 1] + normals[b * 3 + 1] + normals[c * 3 + 1]) +
      (ux * vy - uy * vx) * (normals[a * 3 + 2] + normals[b * 3 + 2] + normals[c * 3 + 2]);
    if (facing >= 0) faces.push(a, b, c); else faces.push(a, c, b);
  };
  const strideOf = [1, nx, nx * ny];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const here = index(i, j, k), sign = grid[here] < 0;
    for (let axis = 0; axis < 3; axis++) {
      if ((grid[here + strideOf[axis]] < 0) === sign) continue;
      const u = strideOf[(axis + 1) % 3], v = strideOf[(axis + 2) % 3];
      const a = spot[here], b = spot[here - u], c = spot[here - u - v], d = spot[here - v];
      addFace(a, b, c); addFace(a, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(points), 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geometry.setIndex(faces);
  if (options.boneIndex) addBoneWeights(geometry, parts, options.boneIndex, options.soft);
  if (options.color) {
    const colors = new Float32Array(points.length);
    for (let p = 0; p < points.length; p += 3) {
      const c = options.color(points[p], points[p + 1], points[p + 2], normals[p + 1]);
      colors[p] = c.r; colors[p + 1] = c.g; colors[p + 2] = c.b;
    }
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  }
  return geometry;
}

function addBoneWeights(geometry, parts, boneIndex, soft = 0.022) {
  const spots = geometry.attributes.position;
  const bones = new Uint16Array(spots.count * 4), weights = new Float32Array(spots.count * 4);
  for (let i = 0; i < spots.count; i++) {
    const w = boneWeightsAt(parts, boneIndex, spots.getX(i), spots.getY(i), spots.getZ(i), soft);
    bones.set(w.bones, i * 4); weights.set(w.weights, i * 4);
  }
  geometry.setAttribute("skinIndex", new THREE.BufferAttribute(bones, 4));
  geometry.setAttribute("skinWeight", new THREE.BufferAttribute(weights, 4));
}

// ----- Stickers -----
// A picture wrapped onto the front of some clay: faces and shirt badges.
// area = { x: [left, right], y: [bottom, top] }
function sticker(parts, area, options = {}) {
  const across = options.across || 40, up = options.up || 40, at = clayDistance(parts, options.wobble);
  const geometry = new THREE.PlaneGeometry(1, 1, across, up);
  const spots = geometry.attributes.position, normals = geometry.attributes.normal, e = 0.004;
  for (let i = 0; i < spots.count; i++) {
    const x = area.x[0] + (spots.getX(i) + 0.5) * (area.x[1] - area.x[0]);
    const y = area.y[0] + (spots.getY(i) + 0.5) * (area.y[1] - area.y[0]);
    let z = options.from || 1;
    for (let s = 0; s < 60; s++) {           // walk backward until we touch the clay
      const d = at(x, y, z);
      if (d < 0.0004 || z < -0.1) break;
      z -= d * 0.85;
    }
    const n = V(at(x + e, y, z) - at(x - e, y, z), at(x, y + e, z) - at(x, y - e, z),
      at(x, y, z + e) - at(x, y, z - e)).normalize();
    spots.setXYZ(i, x + n.x * 0.003, y + n.y * 0.003, z + n.z * 0.003);
    normals.setXYZ(i, n.x, n.y, n.z);
  }
  if (options.boneIndex) addBoneWeights(geometry, parts, options.boneIndex, options.soft);
  return geometry;
}
