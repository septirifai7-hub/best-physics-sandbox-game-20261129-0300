// Gravity Workshop — input: mouse tools, keyboard shortcuts, and the
// grab spring that lets the player pick bodies up and fling them.
// The canvas is fixed at 1280x720 and fills the window, so client
// coordinates map straight onto world coordinates.

import { GRAVITY, GRAVITY_ORDER, TOOL_DEFS, WORLD } from './config.js';
import { bodyBounds } from './physics.js';
import {
  explode,
  removeBody,
  spawnBall,
  spawnCar,
  spawnCrate,
  spawnPlank,
  spawnTower,
  spawnWheel,
  updateChallenge,
} from './world.js';
import { toolbarButtons } from './render.js';

export function createInputState() {
  return {
    tool: 'crate',
    gravityName: 'Earth',
    paused: false,
    showHelp: false,
    mouse: { x: 0, y: 0, down: false },
    grabbedBody: null,
    grabOffset: { x: 0, y: 0 },
    keys: new Set(),
  };
}

export function setTool(state, toolId) {
  if (TOOL_DEFS.some((t) => t.id === toolId)) {
    state.tool = toolId;
    state.grabbedBody = null;
  }
}

export function cycleGravity(world, state) {
  const index = GRAVITY_ORDER.indexOf(world.gravityKey);
  const next = GRAVITY_ORDER[(index + 1) % GRAVITY_ORDER.length];
  world.gravityKey = next;
  world.gravity = GRAVITY[next].g;
  state.gravityName = GRAVITY[next].name;
}

function bodyAt(world, x, y) {
  // Topmost body first: later bodies were drawn on top.
  for (let i = world.bodies.length - 1; i >= 0; i--) {
    const body = world.bodies[i];
    if (body.isStatic) continue;
    const bounds = bodyBounds(body);
    if (x < bounds.minX || x > bounds.maxX || y < bounds.minY || y > bounds.maxY) continue;
    if (body.shape === 'circle') {
      if (Math.hypot(x - body.x, y - body.y) <= body.r) return body;
    } else {
      // Rotate the point into the body's frame and test the rectangle.
      const dx = x - body.x;
      const dy = y - body.y;
      const c = Math.cos(-body.angle);
      const s = Math.sin(-body.angle);
      const lx = dx * c - dy * s;
      const ly = dx * s + dy * c;
      if (Math.abs(lx) <= body.w / 2 && Math.abs(ly) <= body.h / 2) return body;
    }
  }
  return null;
}

function useToolAt(world, state, x, y) {
  if (y < 56) return; // the toolbar handles its own clicks
  switch (state.tool) {
    case 'crate':
      spawnCrate(world, x, y);
      break;
    case 'ball':
      spawnBall(world, x, y);
      break;
    case 'plank':
      spawnPlank(world, x, y);
      break;
    case 'wheel':
      spawnWheel(world, x, y);
      break;
    case 'car':
      spawnCar(world, x, Math.min(y, WORLD.groundTop - 17));
      break;
    case 'tower':
      spawnTower(world, x, WORLD.groundTop, null, 5);
      break;
    case 'bomb':
      explode(world, x, y);
      break;
    case 'grab': {
      const body = bodyAt(world, x, y);
      if (body) {
        state.grabbedBody = body;
        state.grabOffset = { x: body.x - x, y: body.y - y };
      }
      break;
    }
    case 'erase': {
      const body = bodyAt(world, x, y);
      if (body) removeBody(world, body);
      break;
    }
    default:
      break;
  }
  updateChallenge(world);
}

// The grab spring: each physics step pulls the grabbed body towards the
// mouse with a stiff spring and damps its spin, so it follows the hand.
export function applyGrabSpring(world, state, dt) {
  const body = state.grabbedBody;
  if (!body || world.bodies.indexOf(body) === -1) {
    state.grabbedBody = null;
    return;
  }
  const targetX = state.mouse.x + state.grabOffset.x;
  const targetY = state.mouse.y + state.grabOffset.y;
  // Spring on velocity: accelerate towards the mouse, damped so the
  // body settles on the hand instead of orbiting it.
  const stiffness = 14;
  const damping = 8;
  body.vx += ((targetX - body.x) * stiffness - body.vx * damping) * dt;
  body.vy += ((targetY - body.y) * stiffness - body.vy * damping) * dt;
  body.angVel *= 0.92;
}

// Drive the car: an engine, not just spinning wheels. The wheels alone
// cannot push the car up a ramp — the contact friction a resting wheel
// can muster in one step is far below the slope's pull — so the motor
// accelerates the whole car towards the target speed (bounded, like a
// real engine), and the wheels are spun to match the road speed.
export function driveCars(world, state, dt) {
  const left = state.keys.has('ArrowLeft') || state.keys.has('a') || state.keys.has('A');
  const right = state.keys.has('ArrowRight') || state.keys.has('d') || state.keys.has('D');
  if (!left && !right) return;
  const direction = right ? 1 : -1;
  const targetSpeed = direction * 480;
  const accel = 1400; // px/s^2 of engine acceleration
  for (const car of world.cars) {
    for (const part of [car.chassis, car.wheelA, car.wheelB]) {
      const dv = Math.max(-accel * dt, Math.min(accel * dt, targetSpeed - part.vx));
      part.vx += dv;
    }
    for (const wheel of [car.wheelA, car.wheelB]) {
      const targetSpin = targetSpeed / wheel.r;
      wheel.angVel += (targetSpin - wheel.angVel) * Math.min(1, 8 * dt);
    }
  }
}

export function attachInput(canvas, world, state, onReset) {
  const toWorld = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * WORLD.width,
      y: ((event.clientY - rect.top) / rect.height) * WORLD.height,
    };
  };

  canvas.addEventListener('pointerdown', (event) => {
    const point = toWorld(event);
    state.mouse.x = point.x;
    state.mouse.y = point.y;
    state.mouse.down = true;
    // Toolbar clicks pick a tool.
    for (const button of toolbarButtons()) {
      if (point.x >= button.x && point.x <= button.x + button.w
        && point.y >= button.y && point.y <= button.y + button.h) {
        setTool(state, button.id);
        return;
      }
    }
    useToolAt(world, state, point.x, point.y);
    event.preventDefault();
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = toWorld(event);
    state.mouse.x = point.x;
    state.mouse.y = point.y;
  });

  const release = () => {
    state.mouse.down = false;
    if (state.grabbedBody) {
      // Fling: keep the body's velocity, it already follows the hand.
      state.grabbedBody = null;
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', release);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    state.keys.add(event.key);
    const tool = TOOL_DEFS.find((t) => t.key === event.key);
    if (tool) {
      setTool(state, tool.id);
      return;
    }
    switch (event.key) {
      case ' ':
        state.paused = !state.paused;
        event.preventDefault();
        break;
      case 'g':
      case 'G':
        cycleGravity(world, state);
        break;
      case 't':
      case 'T':
        spawnTower(world, 300, WORLD.groundTop, null, 5);
        updateChallenge(world);
        break;
      case 'v':
      case 'V':
        spawnCar(world, 880, WORLD.groundTop - 17);
        break;
      case 'c':
      case 'C':
        world.bodies = world.bodies.filter((b) => b.isStatic);
        world.joints = [];
        world.cars = [];
        world.particles = [];
        updateChallenge(world);
        break;
      case 'r':
      case 'R':
        onReset();
        break;
      case 'h':
      case 'H':
        state.showHelp = !state.showHelp;
        break;
      default:
        break;
    }
  });

  window.addEventListener('keyup', (event) => {
    state.keys.delete(event.key);
  });
}
