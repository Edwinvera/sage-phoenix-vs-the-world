// =====================================================================
// puppet.js: SKELETONS, JOINTS AND THINGS THAT SWING
// Part 1. Materials: what things look like they're made of
// Part 2. The kid skeleton that Sage and Phoenix share
// Part 3. Posing it: say where the hands and feet go, and the elbows and
//         knees work themselves out ("inverse kinematics")
// Part 4. Swinging hair and capes
// This file never decides what a fighter DOES. It only shows it.
// =====================================================================


// ----- Part 1. Materials -----
// rim = the bright glowing edge that Wii-era games loved
// matte = simpler light with no reflections. Much faster, so scenery uses it.
function toyMaterial(color, options = {}) {
  const rim = options.rim === undefined ? 0.35 : options.rim;
  const rimColor = new THREE.Color(options.rimColor || "#fff2dc").multiplyScalar(rim);
  const settings = Object.assign({ color, roughness: 0.55, metalness: 0 }, options);
  delete settings.rim; delete settings.rimColor; delete settings.matte;
  if (options.matte) delete settings.roughness, delete settings.metalness;
  const material = options.matte ? new THREE.MeshLambertMaterial(settings) : new THREE.MeshStandardMaterial(settings);
  material.onBeforeCompile = shader => {
    shader.uniforms.rimColor = { value: rimColor };
    shader.fragmentShader = "uniform vec3 rimColor;\n" + shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
       float fromAbove = 0.35 + 0.65 * clamp(inverseTransformDirection(normal, viewMatrix).y * 0.7 + 0.5, 0.0, 1.0);
       outgoingLight += rimColor * (0.25 + diffuseColor.rgb) * pow(edge, 2.6) * fromAbove;
       #include <opaque_fragment>`);
  };
  return material;
}

function drawnTexture(width, height, paint) {
  const picture = document.createElement("canvas");
  picture.width = width; picture.height = height;
  paint(picture.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(picture);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}


// ----- Part 2. The kid skeleton -----
// Where every joint is while the kid stands with their arms out a bit.
// x = their left (+) or right (-), y = up, z = forward. A kid is 2 tall.
const KID_JOINTS = {
  hips:   { at: [0, 0.68, 0] },
  chest:  { at: [0, 0.86, 0], parent: "hips" },
  head:   { at: [0, 1.17, 0], parent: "chest" },
  armL:   { at: [0.175, 1.05, 0], parent: "chest" },
  foreL:  { at: [0.335, 0.89, 0], parent: "armL" },
  handL:  { at: [0.475, 0.75, 0], parent: "foreL" },
  armR:   { at: [-0.175, 1.05, 0], parent: "chest" },
  foreR:  { at: [-0.335, 0.89, 0], parent: "armR" },
  handR:  { at: [-0.475, 0.75, 0], parent: "foreR" },
  legL:   { at: [0.092, 0.66, 0], parent: "hips" },
  shinL:  { at: [0.100, 0.39, 0.012], parent: "legL" },
  footL:  { at: [0.105, 0.115, 0], parent: "shinL" },
  legR:   { at: [-0.092, 0.66, 0], parent: "hips" },
  shinR:  { at: [-0.100, 0.39, 0.012], parent: "legR" },
  footR:  { at: [-0.105, 0.115, 0], parent: "shinR" }
};

class Puppet {
  constructor(joints) {
    this.root = new THREE.Group();   // put this in the scene
    this.bones = {}; this.boneIndex = {}; this.joints = joints;
    const list = [];
    for (const [name, joint] of Object.entries(joints)) {
      const bone = new THREE.Bone();
      const from = joint.parent ? joints[joint.parent].at : [0, 0, 0];
      bone.position.set(...joint.at.map((v, i) => v - from[i]));
      (joint.parent ? this.bones[joint.parent] : this.root).add(bone);
      this.boneIndex[name] = list.length;
      this.bones[name] = bone;
      list.push(bone);
    }
    this.root.updateMatrixWorld(true);
    this.skeleton = new THREE.Skeleton(list);
    this.swings = [];
  }

  // Clay that bends with the bones
  addSkin(parts, material, options = {}) {
    return this.addBending(sculpt(parts, Object.assign({ detail: 0.019, boneIndex: this.boneIndex }, options)), material);
  }
  addBending(geometry, material) {
    const mesh = new THREE.SkinnedMesh(geometry, material);
    mesh.bind(this.skeleton, new THREE.Matrix4());
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.root.add(mesh);
    return mesh;
  }
  // Something stiff stuck to one bone: a head, a shoe
  addStiff(geometry, material, boneName) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...this.joints[boneName].at.map(v => -v));
    mesh.castShadow = mesh.receiveShadow = true;
    this.bones[boneName].add(mesh);
    return mesh;
  }

  // ----- Part 3. Posing -----
  // pose: see poses.js. Hands are placed relative to the chest, feet relative to the floor.
  applyPose(pose) {
    if (this.adapt) pose = this.adapt(pose);   // poses are made for kids. Other bodies stretch them to fit.
    const { bones, joints } = this;
    bones.hips.position.set(pose.hips[0], joints.hips.at[1] + pose.hips[1], pose.hips[2]);
    bones.hips.rotation.set(...pose.hipsTurn);
    bones.chest.rotation.set(...pose.chestTurn);
    bones.head.rotation.set(...pose.headTurn);
    const hipsBack = bones.hips.quaternion.clone().invert();
    for (const side of ["L", "R"]) {
      const s = side === "L" ? 1 : -1;
      const chest = joints.chest.at;
      const hand = V(...pose["hand" + side]).sub(V(...chest));
      this.bend("arm" + side, "fore" + side, "hand" + side, hand, V(s * 0.7, -0.45, -0.8));
      bones["hand" + side].rotation.set(...(pose["wrist" + side] || [0, 0, 0]));

      const foot = V(...pose["foot" + side]).sub(bones.hips.position).applyQuaternion(hipsBack);
      // Knees point forward when you stand, but UP when your leg is straight out in front, so turn "forward" along with the leg
      const leg = V(...pose["foot" + side]).sub(bones.hips.position).sub(bones["leg" + side].position.clone().applyQuaternion(bones.hips.quaternion)).normalize();
      this.bend("leg" + side, "shin" + side, "foot" + side, foot, V(s * 0.22, leg.z, -leg.y).applyQuaternion(hipsBack));
      const flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(pose["toe" + side] || 0, s * 0.16, 0));
      const legNow = bones.hips.quaternion.clone().multiply(bones["leg" + side].quaternion)
        .multiply(bones["shin" + side].quaternion);
      bones["foot" + side].quaternion.copy(legNow.invert().multiply(flat));
    }
  }

  // Bend two bones so the end reaches target. "toward" is the way the elbow or knee points.
  bend(upper, lower, end, target, toward) {
    const { bones } = this;
    const start = bones[upper].position, a = bones[lower].position, b = bones[end].position;
    const la = a.length(), lb = b.length();
    const reach = target.clone().sub(start);
    const far = THREE.MathUtils.clamp(reach.length(), Math.abs(la - lb) + 0.01, (la + lb) * 0.997);
    reach.normalize();
    const side = toward.clone().addScaledVector(reach, -toward.dot(reach)).normalize();
    const cos = (la * la + far * far - lb * lb) / (2 * la * far);
    const elbow = reach.clone().multiplyScalar(cos * la)
      .addScaledVector(side, Math.sqrt(Math.max(0, 1 - cos * cos)) * la);
    const rest = reach.clone().multiplyScalar(far).sub(elbow);
    // The way each bone points at rest, and the way its hinge faces
    const restSide = upper.startsWith("leg") ? V(0, 0, 1) : V(0, 0, -1);
    const turnUpper = turnBetween(a, restSide, elbow, side);
    const turnLower = turnBetween(b, restSide, rest, side);
    bones[upper].quaternion.copy(turnUpper);
    bones[lower].quaternion.copy(turnUpper.clone().invert().multiply(turnLower));
  }

  worldSpot(boneName, x = 0, y = 0, z = 0) {
    return this.bones[boneName].localToWorld(V(x, y, z));
  }
}

function facingFrame(along, side) {
  const y = along.clone().normalize();
  const x = side.clone().addScaledVector(y, -side.dot(y)).normalize();
  return new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y));
}
function turnBetween(fromAlong, fromSide, toAlong, toSide) {
  const from = facingFrame(fromAlong, fromSide), to = facingFrame(toAlong, toSide);
  return new THREE.Quaternion().setFromRotationMatrix(to.multiply(from.transpose()));
}


// ----- Part 4. Swinging things -----
// A chain of dots joined by string: ponytails (and later, dog ears and tails).
// The dots drift with gravity, then get pulled back into shape.
class SwingingChain {
  constructor(puppet, anchorBone, dots, parts, material, options = {}) {
    Object.assign(this, { puppet, anchorBone, stiff: 0.1, gravity: 7, drag: 0.93 }, options);
    this.rest = dots.map(d => V(...d));
    this.lengths = this.rest.slice(1).map((d, i) => d.distanceTo(this.rest[i]));
    this.bones = this.rest.slice(0, -1).map(d => {
      const bone = new THREE.Bone(); bone.position.copy(d); puppet.root.add(bone); return bone;
    });
    puppet.root.updateMatrixWorld(true);
    const boneIndex = {};
    this.bones.forEach((_, i) => { boneIndex["dot" + i] = i; });
    const geometry = sculpt(parts, Object.assign({ boneIndex, soft: 0.05, detail: 0.021 }, options.sculpt));
    this.mesh = new THREE.SkinnedMesh(geometry, material);
    this.mesh.bind(new THREE.Skeleton(this.bones), new THREE.Matrix4());
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    puppet.root.add(this.mesh);
    puppet.swings.push(this);
  }
  goals() {   // where the dots would be if nothing ever swung
    const bone = this.puppet.bones[this.anchorBone], at = V(...this.puppet.joints[this.anchorBone].at);
    return this.rest.map((d, i) => bone.localToWorld((this.place && this.place(i, d) || d.clone()).sub(at)));   // place = a tail wag, or a helicopter ear
  }
  update(dt) {
    const goals = this.goals();
    if (!this.dots) { this.dots = goals.map(g => g.clone()); this.old = goals.map(g => g.clone()); }
    const dots = this.dots;
    for (let i = 0; i < dots.length; i++) {
      if (i < 2) { dots[i].copy(goals[i]); this.old[i].copy(goals[i]); continue; }
      const drift = dots[i].clone().sub(this.old[i]).multiplyScalar(this.drag);
      this.old[i].copy(dots[i]);
      dots[i].add(drift); dots[i].y -= this.gravity * dt * dt;
      dots[i].lerp(goals[i], this.stiff * (1 - i / dots.length * 0.6));
    }
    // Balls that push the dots away, so hair doesn't go through your back
    const bumps = (this.bumps || [["head", 0, 0.33, 0, 0.48], ["chest", 0, 0.05, 0, 0.30]]).map(([bone, x, y, z, r]) => [this.puppet.worldSpot(bone, x, y, z), r * (this.puppet.size || 1)]);
    for (let again = 0; again < 4; again++) for (let i = 2; i < dots.length; i++) {
      for (const [middle, r] of bumps) pushOut(dots[i], middle, r);
      const string = dots[i].clone().sub(dots[i - 1]);
      dots[i].copy(dots[i - 1]).addScaledVector(string.normalize(), this.lengths[i - 1] * (this.puppet.size || 1));
    }
    const local = dots.map(d => this.puppet.root.worldToLocal(d.clone()));
    this.bones.forEach((bone, i) => {
      bone.position.copy(local[i]);
      bone.quaternion.setFromUnitVectors(this.rest[i + 1].clone().sub(this.rest[i]).normalize(),
        local[i + 1].clone().sub(local[i]).normalize());
    });
  }
}

function pushOut(dot, center, radius) {
  const x = dot.x - center.x, y = dot.y - center.y, z = dot.z - center.z, d2 = x * x + y * y + z * z;
  if (d2 >= radius * radius || d2 === 0) return;
  const push = radius / Math.sqrt(d2);
  dot.set(center.x + x * push, center.y + y * push, center.z + z * push);
}

// A sheet of dots joined by string: capes
class Cape {
  constructor(puppet, scene, material) {
    this.puppet = puppet;
    this.across = 11; this.down = 14; this.length = 0.8;
    this.geometry = new THREE.PlaneGeometry(1, 1, this.across - 1, this.down - 1);
    this.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    this.time = 0;
    puppet.swings.push(this);
  }
  // Pinned along the shoulders, and wider at the bottom
  restSpot(i, j) {
    const a = (i / (this.across - 1) - 0.5) * 2, t = j / (this.down - 1);
    const bend = a * 1.25;
    const top = V(Math.sin(bend) * 0.185, 1.105 - Math.abs(a) * 0.028, -Math.cos(bend) * 0.125);
    const bottom = V(a * 0.36, 1.105 - this.length, -0.30 + Math.abs(a) * 0.08);
    return top.lerp(bottom, t).sub(V(...this.puppet.joints.chest.at));
  }
  update(dt) {
    this.time += dt;
    const chest = this.puppet.bones.chest, { across, down } = this;
    if (!this.dots) {
      this.dots = [];
      for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) this.dots.push(chest.localToWorld(this.restSpot(i, j)));
      this.old = this.dots.map(d => d.clone());
      this.strings = [];
      const join = (a, b, give) => this.strings.push([a, b, this.dots[a].distanceTo(this.dots[b]), give]);
      for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
        const me = j * across + i;
        if (i + 1 < across) join(me, me + 1, 0.5);
        if (j + 1 < down) join(me, me + across, 0.5);
        if (i + 1 < across && j + 1 < down) { join(me, me + across + 1, 0.25); join(me + 1, me + across, 0.25); }
        if (i + 2 < across) join(me, me + 2, 0.12);
        if (j + 2 < down) join(me, me + across * 2, 0.12);
      }
    }
    const { dots, old } = this, gap = V(0, 0, 0), drift = V(0, 0, 0);
    if (!this.rests) this.rests = dots.map((_, d) => this.restSpot(d % across, Math.floor(d / across)));
    chest.updateWorldMatrix(true, false);
    const toWorld = chest.matrixWorld, toChest = toWorld.clone().invert();   // worked out once, used for every dot
    const breeze = Math.sin(this.time * 1.7) * 0.5 + Math.sin(this.time * 3.1) * 0.25;
    for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
      const me = j * across + i, dot = dots[me];
      if (j === 0) { old[me].copy(dot); dot.copy(this.rests[me]).applyMatrix4(toWorld); continue; }
      drift.copy(dot).sub(old[me]).multiplyScalar(0.965);
      old[me].copy(dot);
      dot.add(drift);
      dot.y -= 6.5 * dt * dt;
      const flutter = Math.sin(this.time * 5 + j * 0.6 + i * 0.9) * 0.35;
      dot.x += (breeze * 0.5 + flutter * 0.4) * dt * dt;
      dot.z += (flutter * 0.6 - 0.1) * dt * dt;
      dot.lerp(gap.copy(this.rests[me]).applyMatrix4(toWorld), 0.014);   // remembers its shape a little
    }
    const balls = [["chest", 0, 0.12, 0.0, 0.20], ["chest", 0, 0.0, 0.0, 0.19], ["hips", 0, 0.03, 0, 0.19],
      ["hips", 0, -0.09, 0, 0.18], ["legL", 0, -0.13, 0, 0.115], ["legR", 0, -0.13, 0, 0.115],
      ["shinL", 0, 0, 0, 0.105], ["shinR", 0, 0, 0, 0.105], ["shinL", 0, -0.13, 0, 0.10], ["shinR", 0, -0.13, 0, 0.10]]
      .map(([bone, x, y, z, r]) => [this.puppet.worldSpot(bone, x, y, z), r * (this.puppet.size || 1)]);
    for (let again = 0; again < 5; again++) {
      for (const [a, b, length, give] of this.strings) {
        gap.copy(dots[b]).sub(dots[a]);
        const now = gap.length() || 1e-6;
        gap.multiplyScalar((now - length) / now * give);
        const heldA = a < across, heldB = b < across;
        if (!heldA) dots[a].addScaledVector(gap, heldB ? 2 : 1);
        if (!heldB) dots[b].addScaledVector(gap, heldA ? -2 : -1);
      }
      for (let d = across; d < dots.length; d++) for (const [center, r] of balls) pushOut(dots[d], center, r);
      // However fast he spins, the cape has to stay behind him
      for (let d = across; d < dots.length; d++) {
        const down1 = Math.floor(d / across) / (down - 1), behind = gap.copy(dots[d]).applyMatrix4(toChest);
        const limit = -0.07 + down1 * 0.10;
        if (behind.z > limit) { behind.z = limit; dots[d].copy(behind.applyMatrix4(toWorld)); }
      }
    }
    const spots = this.geometry.attributes.position;
    dots.forEach((d, i) => spots.setXYZ(i, d.x, d.y, d.z));
    spots.needsUpdate = true;
    this.moved = true;
  }
  // Smooth shading only matters when we draw, so main.js calls this once per picture
  beforeDraw() { if (this.moved) { this.geometry.computeVertexNormals(); this.moved = false; } }
}
