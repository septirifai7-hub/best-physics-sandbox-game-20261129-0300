// Gravity Workshop — scripted screenshot scenes. A shot is chosen with
// ?shot=<name>&seed=<n>: the scene is built from the seeded RNG, the
// physics is fast-forwarded a fixed number of 120 Hz steps, and then the
// world freezes, so the screenshot is an exact, reproducible render of
// the game's own code — never edited or composited afterwards.
//
//   play     starter scene, tower tipping and the car mid-flight
//   build    a plank bridge deck across two crate stacks, balls rolling
//   collapse a tall tower blown apart, crates and planks in the air
//   vehicle  the car launched off the ramp, level in mid-air

import { WORLD } from './config.js';
import { fastForward } from './physics.js';
import { makeRng } from './random.js';
import {
  addBoundaries,
  addRamp,
  buildStarterScene,
  explode,
  spawnBall,
  spawnBridge,
  spawnCar,
  spawnCrate,
  spawnTower,
  updateChallenge,
} from './world.js';

export const SHOT_NAMES = ['play', 'build', 'collapse', 'vehicle'];

function freezeAfter(world, seconds) {
  fastForward(world, seconds);
  updateChallenge(world);
  return { frozen: true };
}

// Drive a car forwards in chunks: the engine accelerates the whole car
// towards road speed every tenth of a second, the way holding a drive
// key powers it in live play, so the car climbs the ramp under power
// instead of coasting to a stop on the slope.
function driveCarToRamp(world, car, seconds) {
  const chunk = 0.1;
  const steps = Math.round(seconds / chunk);
  const targetSpeed = 480;
  const accel = 1400;
  for (let i = 0; i < steps; i++) {
    for (const part of [car.chassis, car.wheelA, car.wheelB]) {
      const dv = Math.max(-accel * chunk, Math.min(accel * chunk, targetSpeed - part.vx));
      part.vx += dv;
    }
    car.wheelA.angVel = targetSpeed / car.wheelA.r;
    car.wheelB.angVel = targetSpeed / car.wheelB.r;
    fastForward(world, chunk);
  }
}

export function buildShot(world, name, seed) {
  const rng = makeRng(seed || 1);
  switch (name) {
    case 'build': {
      addBoundaries(world);
      const deckY = spawnBridge(world, rng);
      // A spare tower and a ramp on the sides so the scene feels full.
      spawnTower(world, 150, WORLD.groundTop, rng, 4);
      addRamp(world, 1080, 610, -24);
      spawnCar(world, 980, WORLD.groundTop - 17);
      // Let the deck settle first, then drop the balls gently onto it
      // so their landing does not knock the planks off.
      fastForward(world, 0.4);
      spawnBall(world, 470, deckY - 35, rng);
      spawnBall(world, 830, deckY - 35, rng);
      return freezeAfter(world, 0.7);
    }
    case 'collapse': {
      addBoundaries(world);
      spawnTower(world, 640, WORLD.groundTop, rng, 7);
      spawnCrate(world, 500, WORLD.groundTop - 24, rng);
      spawnCrate(world, 790, WORLD.groundTop - 24, rng);
      spawnBall(world, 420, 300, rng);
      spawnBall(world, 860, 240, rng);
      // Blow the tower apart from the side, then catch it mid-fall.
      explode(world, 560, 540);
      return freezeAfter(world, 0.6);
    }
    case 'vehicle': {
      addBoundaries(world);
      addRamp(world, 560, 610, -24);
      const car = spawnCar(world, 400, WORLD.groundTop - 17);
      spawnTower(world, 180, WORLD.groundTop, rng, 4);
      spawnCrate(world, 1050, WORLD.groundTop - 24, rng);
      // Drive at the ramp under power, then drop the balls in late so
      // they are still in the air when the car is caught mid-flight.
      // The balls start below the target line so the height banner does
      // not fire for a ball in flight — this shot is about the car.
      // Freeze just after the launch, while the car is still level
      // with the ramp and has not started tumbling.
      driveCarToRamp(world, car, 0.8);
      spawnBall(world, 900, 420, rng);
      spawnBall(world, 1000, 380, rng);
      return freezeAfter(world, 0.12);
    }
    case 'play':
    default: {
      buildStarterScene(world, rng);
      // Nudge the tower and drive the car so the cover shows action:
      // the tower is already tipping and the car is already airborne.
      const towerTop = world.bodies.find((b) => b.kind === 'crate' && b.x > 250 && b.x < 350 && b.y < 460);
      if (towerTop) towerTop.vx += 120;
      const towerSecond = world.bodies.find((b) => b.kind === 'crate' && b.x > 250 && b.x < 350 && b.y >= 460 && b.y < 510);
      if (towerSecond) towerSecond.vx += 50;
      const car = world.cars[0];
      if (car) driveCarToRamp(world, car, 0.55);
      // A short free flight after the launch, before the car has time
      // to tumble.
      fastForward(world, 0.1);
      updateChallenge(world);
      return { frozen: true };
    }
  }
}
