// Gravity Workshop — the world: bodies, joints, particles, the starter
// scene, and everything the tools spawn. The physics engine owns motion;
// this file owns what exists.

import { GRAVITY, MATERIALS, WORLD } from './config.js';
import { makeBody, makeDistanceJoint } from './physics.js';
import { jitter, range } from './random.js';

export function createWorld() {
  return {
    bodies: [],
    joints: [],
    particles: [],
    gravityKey: 'earth',
    gravity: GRAVITY.earth.g,
    time: 0,
    spawnCount: 0,
    bombsUsed: 0,
    highestBuildPx: 0,   // tallest structure height above the ground, in px
    aboveLine: false,    // any dynamic body currently above the target line
    cars: [],            // { chassis, wheelA, wheelB } for driving
    shake: 0,
  };
}

export function addBody(world, body) {
  world.bodies.push(body);
  world.spawnCount++;
  return body;
}

export function removeBody(world, body) {
  const index = world.bodies.indexOf(body);
  if (index !== -1) world.bodies.splice(index, 1);
  // Drop any joint that held this body.
  world.joints = world.joints.filter((j) => j.bodyA !== body && j.bodyB !== body);
  world.cars = world.cars.filter((c) => c.chassis !== body && c.wheelA !== body && c.wheelB !== body);
}

export function clearDynamic(world) {
  world.bodies = world.bodies.filter((b) => b.isStatic);
  world.joints = [];
  world.cars = [];
  world.particles = [];
  world.highestBuildPx = 0;
  world.aboveLine = false;
}

// ------------------------------------------------------------ boundaries

export function addBoundaries(world) {
  const ground = makeBody({
    shape: 'box', x: WORLD.width / 2, y: WORLD.groundTop + 40,
    w: WORLD.width + 400, h: 80,
    density: 1, restitution: 0.1, friction: 0.8,
    isStatic: true, kind: 'ground', color: '#8a6b46',
  });
  addBody(world, ground);
  const leftWall = makeBody({
    shape: 'box', x: -WORLD.wallThickness / 2, y: WORLD.height / 2,
    w: WORLD.wallThickness, h: WORLD.height * 2,
    density: 1, restitution: 0.2, friction: 0.3,
    isStatic: true, kind: 'wall', color: '#334155',
  });
  addBody(world, leftWall);
  const rightWall = makeBody({
    shape: 'box', x: WORLD.width + WORLD.wallThickness / 2, y: WORLD.height / 2,
    w: WORLD.wallThickness, h: WORLD.height * 2,
    density: 1, restitution: 0.2, friction: 0.3,
    isStatic: true, kind: 'wall', color: '#334155',
  });
  addBody(world, rightWall);
  return ground;
}

// A sloped launch ramp: a static plank tilted up to the right.
export function addRamp(world, x, y, angleDeg) {
  const angle = (angleDeg * Math.PI) / 180;
  const ramp = makeBody({
    shape: 'box', x, y, w: 190, h: 16, angle,
    density: 1, restitution: 0.05, friction: 0.55,
    isStatic: true, kind: 'ramp', color: '#b45309',
  });
  addBody(world, ramp);
  // A short support leg so the ramp reads as built, not floating.
  const leg = makeBody({
    shape: 'box', x: x + 62, y: y + 58, w: 14, h: 110, angle: 0,
    density: 1, restitution: 0.05, friction: 0.5,
    isStatic: true, kind: 'ramp', color: '#92400e',
  });
  addBody(world, leg);
  return ramp;
}

// ---------------------------------------------------------------- spawners

const CRATE_COLORS = ['#c98f4e', '#b97d3f', '#d9a55f', '#a96f35'];
const BALL_COLORS = ['#e2483d', '#2f7fe0', '#2fae5f', '#f2b01e', '#8b5cf6', '#ec4899'];

export function spawnCrate(world, x, y, rng) {
  const size = 46;
  const body = makeBody({
    shape: 'box', x, y, w: size, h: size,
    angle: rng ? jitter(rng, 0.04) : 0,
    density: MATERIALS.crate.density,
    restitution: MATERIALS.crate.restitution,
    friction: MATERIALS.crate.friction,
    kind: 'crate',
    color: rng ? CRATE_COLORS[Math.floor(rng() * CRATE_COLORS.length)] : CRATE_COLORS[0],
  });
  return addBody(world, body);
}

export function spawnBall(world, x, y, rng) {
  const r = rng ? range(rng, 16, 24) : 20;
  const body = makeBody({
    shape: 'circle', x, y, r,
    density: MATERIALS.ball.density,
    restitution: MATERIALS.ball.restitution,
    friction: MATERIALS.ball.friction,
    kind: 'ball',
    color: rng ? BALL_COLORS[Math.floor(rng() * BALL_COLORS.length)] : BALL_COLORS[0],
  });
  return addBody(world, body);
}

export function spawnPlank(world, x, y, rng) {
  const body = makeBody({
    shape: 'box', x, y, w: 120, h: 14,
    angle: rng ? jitter(rng, 0.2) : 0,
    density: MATERIALS.wood.density,
    restitution: MATERIALS.wood.restitution,
    friction: MATERIALS.wood.friction,
    kind: 'plank',
    color: '#d9a55f',
  });
  return addBody(world, body);
}

export function spawnWheel(world, x, y, rng) {
  const body = makeBody({
    shape: 'circle', x, y, r: 26,
    density: MATERIALS.wheel.density,
    restitution: MATERIALS.wheel.restitution,
    friction: MATERIALS.wheel.friction,
    kind: 'wheel',
    color: '#2b2f36',
  });
  return addBody(world, body);
}

// A drivable car: a red chassis box with two motor wheels held on by
// distance joints. Arrow keys / A and D drive it; it launches off ramps.
export function spawnCar(world, x, y) {
  // y is the height the wheels rest at: wheel centres sit one radius
  // above the ground so nothing spawns sunk into it.
  const chassis = makeBody({
    shape: 'box', x, y: y - 26, w: 96, h: 26,
    density: MATERIALS.steel.density * 0.6,
    restitution: 0.1, friction: 0.4,
    kind: 'car', color: '#d92626',
  });
  addBody(world, chassis);
  const wheelA = makeBody({
    shape: 'circle', x: x - 30, y, r: 17,
    density: MATERIALS.wheel.density,
    restitution: 0.2, friction: MATERIALS.rubber.friction,
    kind: 'wheel', color: '#22262d',
  });
  addBody(world, wheelA);
  const wheelB = makeBody({
    shape: 'circle', x: x + 30, y, r: 17,
    density: MATERIALS.wheel.density,
    restitution: 0.2, friction: MATERIALS.rubber.friction,
    kind: 'wheel', color: '#22262d',
  });
  addBody(world, wheelB);
  world.joints.push(makeDistanceJoint(chassis, wheelA, { x: -30, y: 12 }, { x: 0, y: 0 }));
  world.joints.push(makeDistanceJoint(chassis, wheelB, { x: 30, y: 12 }, { x: 0, y: 0 }));
  const car = { chassis, wheelA, wheelB };
  world.cars.push(car);
  return car;
}

// A stack of crates with a little flag on top — the tower the player
// builds, knocks over, and rebuilds taller.
export function spawnTower(world, x, baseY, rng, levels) {
  const size = 46;
  const count = levels || 5;
  let top = null;
  for (let level = 0; level < count; level++) {
    const y = baseY - size / 2 - level * size;
    const body = spawnCrate(world, x + (rng ? jitter(rng, 1.5) : 0), y, rng);
    top = body;
  }
  if (top) {
    // A small flag plank on the very top so the tower reads as finished.
    const flag = makeBody({
      shape: 'box', x: top.x + 14, y: top.y - size / 2 - 5, w: 34, h: 8,
      density: MATERIALS.wood.density, restitution: 0.1, friction: 0.4,
      kind: 'plank', color: '#e33d2e',
    });
    addBody(world, flag);
  }
  return top;
}

// A flat plank bridge deck across two tall crate stacks — the build shot.
// The stacks are nine crates high, so the deck sits well above the
// target line and the height banner shows. Every plank rests exactly on
// the stack tops (no drop, no bounce) and overlaps its neighbours, so the
// deck stays flat. Returns the deck's centre height, so the caller can
// drop balls gently onto it.
export function spawnBridge(world, rng) {
  const leftX = 430;
  const rightX = 830;
  const stackLevels = 9;
  const stackTop = WORLD.groundTop - stackLevels * 46;
  const deckY = stackTop - 7;
  // Two stacks of eight crates each.
  for (let i = 0; i < stackLevels; i++) {
    spawnCrate(world, leftX, WORLD.groundTop - 23 - i * 46, rng);
    spawnCrate(world, rightX, WORLD.groundTop - 23 - i * 46, rng);
  }
  // The deck: one long plank laid across both stacks — a single rigid
  // beam, so it stays flat instead of sagging between supports. (Deck
  // planks laid end to end would interpenetrate where they overlap and
  // push each other off.)
  const deckPlank = makeBody({
    shape: 'box', x: (leftX + rightX) / 2, y: deckY, w: 460, h: 14, angle: 0,
    density: MATERIALS.wood.density, restitution: 0.05, friction: 0.55,
    kind: 'plank', color: '#d9a55f',
  });
  addBody(world, deckPlank);
  return deckY;
}

// ------------------------------------------------------------------- bomb

export function explode(world, x, y) {
  const radius = 260;
  const kick = 520; // px/s of velocity change at the centre, fading out
  for (const body of world.bodies) {
    if (body.isStatic) continue;
    const dx = body.x - x;
    const dy = body.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist > radius || dist < 1) continue;
    const falloff = 1 - dist / radius;
    const dirX = dx / dist;
    const dirY = dy / dist;
    body.vx += dirX * kick * falloff;
    body.vy += dirY * kick * falloff;
    body.angVel += (Math.random() - 0.5) * 6 * falloff;
  }
  world.bombsUsed++;
  world.shake = 14;
  // Fireball + smoke particles for the render loop.
  for (let i = 0; i < 26; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 260;
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 0.5 + Math.random() * 0.5,
      maxLife: 1,
      size: 6 + Math.random() * 14,
      color: i % 3 === 0 ? '#f97316' : i % 3 === 1 ? '#facc15' : '#78716c',
    });
  }
}

// ------------------------------------------------------------- challenge

// How tall is the tallest thing the player built, measured from the
// ground up? Also tracks whether anything is above the target line.
// Only structural parts count — crates, planks and cars. Balls and
// wheels merely fly past the line; a ball bouncing near it is not a
// structure, so it must not trip the banner.
const STRUCTURAL_KINDS = new Set(['crate', 'plank', 'car']);
export function updateChallenge(world) {
  let top = WORLD.groundTop;
  let above = false;
  for (const body of world.bodies) {
    if (body.isStatic) continue;
    if (!STRUCTURAL_KINDS.has(body.kind)) continue;
    let bodyTop;
    if (body.shape === 'circle') bodyTop = body.y - body.r;
    else {
      const verts = [
        { x: -body.w / 2, y: -body.h / 2 },
        { x: body.w / 2, y: -body.h / 2 },
        { x: body.w / 2, y: body.h / 2 },
        { x: -body.w / 2, y: body.h / 2 },
      ];
      bodyTop = Infinity;
      for (const v of verts) {
        const c = Math.cos(body.angle);
        const s = Math.sin(body.angle);
        const wy = body.y + v.x * s + v.y * c;
        if (wy < bodyTop) bodyTop = wy;
      }
    }
    if (bodyTop < top) top = bodyTop;
    if (bodyTop < WORLD.targetLineY) above = true;
  }
  const height = Math.max(0, Math.round(WORLD.groundTop - top));
  if (height > world.highestBuildPx) world.highestBuildPx = height;
  world.aboveLine = above;
  return height;
}

// ------------------------------------------------------------ starter scene

// The scene a player sees on load: a crate tower with a flag, a car
// parked before a launch ramp, and a few balls scattered on the ground.
export function buildStarterScene(world, rng) {
  addBoundaries(world);
  addRamp(world, 1010, 610, -24);
  spawnTower(world, 300, WORLD.groundTop, rng, 5);
  spawnCar(world, 880, WORLD.groundTop - 17);
  spawnBall(world, 560, 420, rng);
  spawnBall(world, 620, 300, rng);
  spawnBall(world, 700, 500, rng);
  spawnCrate(world, 1080, WORLD.groundTop - 24, rng);
  spawnPlank(world, 1140, WORLD.groundTop - 8, rng);
  updateChallenge(world);
}
