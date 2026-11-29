// Gravity Workshop — entry point: canvas setup, the fixed-step loop,
// shot mode for screenshots, and the live game with mouse + keyboard.
//
// Run it:  node serve.ts   then open http://localhost:8080
// Shots:   http://localhost:8080/?shot=play&seed=1  (also build, collapse, vehicle)

import { WORLD } from './config.js';
import { applyGrabSpring, attachInput, createInputState, driveCars } from './input.js';
import { stepWorld } from './physics.js';
import { render } from './render.js';
import { buildShot } from './shots.js';
import { buildStarterScene, createWorld, updateChallenge } from './world.js';
import { makeRng } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  // The world is 1280x720; the canvas fills the window and the renderer
  // draws in world coordinates, scaled to fit.
  const scale = Math.min(window.innerWidth / WORLD.width, window.innerHeight / WORLD.height);
  canvas.width = WORLD.width;
  canvas.height = WORLD.height;
  canvas.style.width = `${Math.floor(WORLD.width * scale)}px`;
  canvas.style.height = `${Math.floor(WORLD.height * scale)}px`;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

let world = createWorld();
const state = createInputState();
let frozen = false;

function resetWorld() {
  world = createWorld();
  buildStarterScene(world, makeRng(7));
  state.grabbedBody = null;
  state.paused = false;
  frozen = false;
}

if (shotName) {
  // Screenshot mode: build the scripted scene, fast-forward, freeze.
  const result = buildShot(world, shotName, seed);
  frozen = result.frozen;
  // Expose the state for the screenshot harness to read.
  window.__gravityWorkshop = {
    shot: shotName,
    seed,
    frozen,
    bodies: world.bodies.length,
    heightPx: world.highestBuildPx,
    aboveLine: world.aboveLine,
    bodyList: () => world.bodies.map((b) => ({
      kind: b.kind, x: Math.round(b.x), y: Math.round(b.y),
      vx: Math.round(b.vx), vy: Math.round(b.vy),
      angle: Math.round((b.angle * 180) / Math.PI),
    })),
    jointGaps: () => world.joints.map((j) => {
      const ax = j.bodyA.x + Math.cos(j.bodyA.angle) * j.anchorALocal.x - Math.sin(j.bodyA.angle) * j.anchorALocal.y;
      const ay = j.bodyA.y + Math.sin(j.bodyA.angle) * j.anchorALocal.x + Math.cos(j.bodyA.angle) * j.anchorALocal.y;
      const gap = Math.hypot(j.bodyB.x - ax, j.bodyB.y - ay);
      return { gap: Math.round(gap), rest: Math.round(j.restLength) };
    }),
  };
} else {
  buildStarterScene(world, makeRng(7));
}

attachInput(canvas, world, state, resetWorld);

// Expose live state for play-testing harnesses.
window.__gravityWorkshop = window.__gravityWorkshop || {};
window.__gravityWorkshop.live = true;
window.__gravityWorkshop.bodyList = () => world.bodies.map((b) => ({
  kind: b.kind, x: Math.round(b.x), y: Math.round(b.y),
  vx: Math.round(b.vx), vy: Math.round(b.vy),
  angle: Math.round((b.angle * 180) / Math.PI),
}));
window.__gravityWorkshop.state = () => ({
  bodies: world.bodies.length,
  parts: world.bodies.filter((b) => !b.isStatic).length,
  tool: state.tool,
  gravity: state.gravityName,
  paused: state.paused,
  heightPx: world.highestBuildPx,
  aboveLine: world.aboveLine,
});

// ------------------------------------------------------------ game loop

const STEP = 1 / WORLD.stepHz;
let lastTime = performance.now();
let accumulator = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  if (!frozen && !state.paused) {
    accumulator += elapsed;
    let steps = 0;
    while (accumulator >= STEP && steps < 12) {
      driveCars(world, state, STEP);
      if (state.grabbedBody) applyGrabSpring(world, state, STEP);
      stepWorld(world, STEP);
      world.time += STEP;
      accumulator -= STEP;
      steps++;
    }
    if (steps >= 12) accumulator = 0; // never spiral after a long pause
    if (world.shake > 0) world.shake = Math.max(0, world.shake - elapsed * 40);
    // Particles age in real time.
    for (const p of world.particles) {
      p.life -= elapsed;
      p.x += p.vx * elapsed;
      p.y += p.vy * elapsed;
      p.vy += 300 * elapsed;
    }
    world.particles = world.particles.filter((p) => p.life > 0);
    updateChallenge(world);
  }

  render(ctx, world, state);
}

requestAnimationFrame(frame);
