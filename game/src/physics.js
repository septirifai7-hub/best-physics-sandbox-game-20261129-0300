// Gravity Workshop — a small 2D rigid-body engine written from scratch.
// Circles and boxes only, SAT narrow-phase, sequential-impulse solver
// with friction and restitution, distance joints for the car's axles.
// No libraries, no network: everything here is plain arithmetic.
//
// Units: pixels, seconds. +y is down, angles are radians clockwise
// (canvas convention), so gravity is a positive y acceleration.

import { WORLD } from './config.js';

// ---------------------------------------------------------------- vectors

export function vec(x, y) {
  return { x, y };
}

export function add(a, b) {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a, b) {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(a, s) {
  return { x: a.x * s, y: a.y * s };
}

export function dot(a, b) {
  return a.x * b.x + a.y * b.y;
}

export function cross(a, b) {
  return a.x * b.y - a.y * b.x;
}

export function length(a) {
  return Math.hypot(a.x, a.y);
}

export function normalize(a) {
  const len = length(a);
  if (len < 1e-9) return { x: 0, y: 0 };
  return { x: a.x / len, y: a.y / len };
}

// A perpendicular (rotated 90 degrees clockwise, matching +y-down angles).
export function perp(a) {
  return { x: -a.y, y: a.x };
}

export function rotate(p, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
}

// ------------------------------------------------------------------ bodies

let nextBodyId = 1;

export function makeBody(options) {
  const shape = options.shape;
  const body = {
    id: nextBodyId++,
    shape,
    x: options.x,
    y: options.y,
    vx: options.vx || 0,
    vy: options.vy || 0,
    angle: options.angle || 0,
    angVel: options.angVel || 0,
    restitution: options.restitution ?? 0.2,
    friction: options.friction ?? 0.5,
    isStatic: !!options.isStatic,
    kind: options.kind || 'part', // crate | ball | plank | wheel | car | ground | wall
    color: options.color || '#c98f4e',
    label: options.label || '',
    sleep: 0,
  };
  if (shape === 'circle') {
    body.r = options.r;
    const area = Math.PI * body.r * body.r;
    body.mass = options.density * area;
    body.inertia = 0.5 * body.mass * body.r * body.r;
  } else {
    body.w = options.w;
    body.h = options.h;
    body.mass = options.density * body.w * body.h;
    body.inertia = (body.mass * (body.w * body.w + body.h * body.h)) / 12;
  }
  if (body.isStatic) {
    body.mass = Infinity;
    body.inertia = Infinity;
  }
  body.invMass = body.isStatic ? 0 : 1 / body.mass;
  body.invInertia = body.isStatic ? 0 : 1 / body.inertia;
  return body;
}

export function bodyVertices(body) {
  const hw = body.w / 2;
  const hh = body.h / 2;
  const local = [
    { x: -hw, y: -hh },
    { x: hw, y: -hh },
    { x: hw, y: hh },
    { x: -hw, y: hh },
  ];
  return local.map((p) => {
    const r = rotate(p, body.angle);
    return { x: body.x + r.x, y: body.y + r.y };
  });
}

export function bodyAxes(body) {
  const c = Math.cos(body.angle);
  const s = Math.sin(body.angle);
  return [
    { x: c, y: s },
    { x: -s, y: c },
  ];
}

// Axis-aligned bounding box, for the broad phase.
export function bodyBounds(body) {
  if (body.shape === 'circle') {
    return {
      minX: body.x - body.r, maxX: body.x + body.r,
      minY: body.y - body.r, maxY: body.y + body.r,
    };
  }
  const verts = bodyVertices(body);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const v of verts) {
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
    if (v.y < minY) minY = v.y;
    if (v.y > maxY) maxY = v.y;
  }
  return { minX, maxX, minY, maxY };
}

function boundsOverlap(a, b) {
  return a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY;
}

// Velocity of a point on a body (linear + rotational part).
export function pointVelocity(body, point) {
  const r = { x: point.x - body.x, y: point.y - body.y };
  const spin = body.angVel;
  return {
    x: body.vx - spin * r.y,
    y: body.vy + spin * r.x,
  };
}

export function applyImpulse(body, impulse, point) {
  if (body.isStatic) return;
  body.vx += impulse.x * body.invMass;
  body.vy += impulse.y * body.invMass;
  if (point) {
    const r = { x: point.x - body.x, y: point.y - body.y };
    body.angVel += cross(r, impulse) * body.invInertia;
  }
}

// ------------------------------------------------------- narrow-phase SAT

// Project a body's vertices (or circle extremes) onto an axis.
function projectOnto(body, axis) {
  if (body.shape === 'circle') {
    const centre = dot({ x: body.x, y: body.y }, axis);
    return { min: centre - body.r, max: centre + body.r };
  }
  let min = Infinity;
  let max = -Infinity;
  for (const v of bodyVertices(body)) {
    const d = dot(v, axis);
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { min, max };
}

function overlapOnAxis(a, b, axis) {
  const pa = projectOnto(a, axis);
  const pb = projectOnto(b, axis);
  return Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
}

function pointInBox(point, box) {
  const local = rotate(sub(point, { x: box.x, y: box.y }), -box.angle);
  return Math.abs(local.x) <= box.w / 2 + 0.5 && Math.abs(local.y) <= box.h / 2 + 0.5;
}

function closestPointOnBox(point, box) {
  const local = rotate(sub(point, { x: box.x, y: box.y }), -box.angle);
  const clamped = {
    x: Math.max(-box.w / 2, Math.min(box.w / 2, local.x)),
    y: Math.max(-box.h / 2, Math.min(box.h / 2, local.y)),
  };
  const world = rotate(clamped, box.angle);
  return { x: box.x + world.x, y: box.y + world.y };
}

// Contact points for two boxes: vertices of each that lie inside the other,
// plus the midpoint of the deepest edge pair when nothing is inside.
function boxBoxContacts(a, b) {
  const points = [];
  for (const v of bodyVertices(a)) {
    if (pointInBox(v, b)) points.push(v);
  }
  for (const v of bodyVertices(b)) {
    if (pointInBox(v, a)) points.push(v);
  }
  if (points.length > 0) return points;
  return [{ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }];
}

function collideCircleCircle(a, b) {
  const delta = sub({ x: b.x, y: b.y }, { x: a.x, y: a.y });
  const dist = length(delta);
  const penetration = a.r + b.r - dist;
  if (penetration <= 0) return null;
  const normal = dist < 1e-9 ? { x: 0, y: -1 } : scale(delta, 1 / dist);
  const contact = {
    x: a.x + normal.x * (a.r - penetration / 2),
    y: a.y + normal.y * (a.r - penetration / 2),
  };
  return { a, b, normal, penetration, contacts: [contact] };
}

function collideCircleBox(circle, box) {
  const closest = closestPointOnBox({ x: circle.x, y: circle.y }, box);
  const delta = sub({ x: circle.x, y: circle.y }, closest);
  const dist = length(delta);
  if (dist >= circle.r) {
    // The centre itself may be inside the box: then push out along the
    // shortest box axis instead.
    if (!pointInBox({ x: circle.x, y: circle.y }, box)) return null;
    const local = rotate(sub({ x: circle.x, y: circle.y }, { x: box.x, y: box.y }), -box.angle);
    const px = box.w / 2 - Math.abs(local.x);
    const py = box.h / 2 - Math.abs(local.y);
    let normal;
    let penetration;
    if (px < py) {
      // The circle leaves through the nearest side face: the normal
      // points from the circle towards the box, so the circle moves out.
      normal = rotate({ x: -(Math.sign(local.x) || 1), y: 0 }, box.angle);
      penetration = circle.r + px;
    } else {
      normal = rotate({ x: 0, y: -(Math.sign(local.y) || 1) }, box.angle);
      penetration = circle.r + py;
    }
    return { a: circle, b: box, normal, penetration, contacts: [closest] };
  }
  // The normal points from the circle (A) towards the box (B): the
  // circle sits above the box's top face, so the normal points down,
  // and the solver pushes the circle back up, away from the box.
  const normal = dist < 1e-9 ? { x: 0, y: 1 } : scale(delta, -1 / dist);
  return {
    a: circle, b: box, normal,
    penetration: circle.r - dist,
    contacts: [closest],
  };
}

function collideBoxBox(a, b) {
  const axes = [...bodyAxes(a), ...bodyAxes(b)];
  let minOverlap = Infinity;
  let minAxis = null;
  for (const axis of axes) {
    const overlap = overlapOnAxis(a, b, axis);
    if (overlap <= 0) return null;
    if (overlap < minOverlap) {
      minOverlap = overlap;
      minAxis = axis;
    }
  }
  // Face the normal from A towards B.
  let normal = minAxis;
  const delta = sub({ x: b.x, y: b.y }, { x: a.x, y: a.y });
  if (dot(delta, normal) < 0) normal = scale(normal, -1);
  return {
    a, b, normal,
    penetration: minOverlap,
    contacts: boxBoxContacts(a, b),
  };
}

export function collide(a, b) {
  if (a.isStatic && b.isStatic) return null;
  const boundsA = bodyBounds(a);
  const boundsB = bodyBounds(b);
  if (!boundsOverlap(boundsA, boundsB)) return null;
  if (a.shape === 'circle' && b.shape === 'circle') return collideCircleCircle(a, b);
  if (a.shape === 'circle') return collideCircleBox(a, b);
  if (b.shape === 'circle') {
    const hit = collideCircleBox(b, a);
    if (!hit) return null;
    // Swap so `a` stays first and the normal still points A -> B.
    return { a, b, normal: scale(hit.normal, -1), penetration: hit.penetration, contacts: hit.contacts };
  }
  return collideBoxBox(a, b);
}

// ------------------------------------------------------------ solver

const RESTITUTION_VELOCITY = 60; // below this impact speed, no bounce
const SLOP = 0.4;                // allowed penetration before correction
const BAUMGARTE = 0.25;          // positional correction strength

function resolveContact(hit, dt) {
  const { a, b, normal } = hit;
  const restitution = Math.min(a.restitution, b.restitution);
  const friction = Math.sqrt(a.friction * b.friction);
  const invMassSum = a.invMass + b.invMass;
  if (invMassSum === 0) return;

  for (const contact of hit.contacts) {
    const ra = { x: contact.x - a.x, y: contact.y - a.y };
    const rb = { x: contact.x - b.x, y: contact.y - b.y };
    const va = pointVelocity(a, contact);
    const vb = pointVelocity(b, contact);
    const rel = sub(vb, va);
    const velAlongNormal = dot(rel, normal);

    // Restitution: only bounce on a real impact, not on resting contact.
    let impulseMag = 0;
    if (velAlongNormal < 0) {
      const rnA = cross(ra, normal);
      const rnB = cross(rb, normal);
      const kn = invMassSum + a.invInertia * rnA * rnA + b.invInertia * rnB * rnB;
      const bounce = velAlongNormal < -RESTITUTION_VELOCITY ? restitution : 0;
      impulseMag = (-(1 + bounce) * velAlongNormal) / kn;
    }
    const impulse = scale(normal, impulseMag);
    applyImpulse(a, scale(impulse, -1), contact);
    applyImpulse(b, impulse, contact);

    // Friction: tangent impulse, clamped by Coulomb's law.
    const va2 = pointVelocity(a, contact);
    const vb2 = pointVelocity(b, contact);
    const rel2 = sub(vb2, va2);
    const tangent = normalize(perp(normal));
    const velAlongTangent = dot(rel2, tangent);
    if (Math.abs(velAlongTangent) > 1e-6) {
      const rtA = cross(ra, tangent);
      const rtB = cross(rb, tangent);
      const kt = invMassSum + a.invInertia * rtA * rtA + b.invInertia * rtB * rtB;
      let jt = -velAlongTangent / kt;
      const maxFriction = friction * Math.abs(impulseMag);
      jt = Math.max(-maxFriction, Math.min(maxFriction, jt));
      const frictionImpulse = scale(tangent, jt);
      applyImpulse(a, scale(frictionImpulse, -1), contact);
      applyImpulse(b, frictionImpulse, contact);
    }
  }
}

function correctPositions(hit, dt) {
  const { a, b, normal, penetration } = hit;
  const invMassSum = a.invMass + b.invMass;
  if (invMassSum === 0) return;
  const correction = Math.max(penetration - SLOP, 0) * BAUMGARTE / invMassSum;
  const shift = scale(normal, correction);
  if (!a.isStatic) {
    a.x -= shift.x * a.invMass;
    a.y -= shift.y * a.invMass;
  }
  if (!b.isStatic) {
    b.x += shift.x * b.invMass;
    b.y += shift.y * b.invMass;
  }
}

// ------------------------------------------------------------- joints

// A distance joint pins two anchor points (local to each body) at a fixed
// rest length. The car's axles use it so wheels stay attached to the
// chassis while still spinning freely.
export function makeDistanceJoint(bodyA, bodyB, anchorALocal, anchorBLocal) {
  const worldA = add({ x: bodyA.x, y: bodyA.y }, rotate(anchorALocal, bodyA.angle));
  const worldB = add({ x: bodyB.x, y: bodyB.y }, rotate(anchorBLocal, bodyB.angle));
  return {
    bodyA,
    bodyB,
    anchorALocal,
    anchorBLocal,
    restLength: length(sub(worldB, worldA)),
  };
}

function solveJoint(joint) {
  const { bodyA, bodyB } = joint;
  const worldA = add({ x: bodyA.x, y: bodyA.y }, rotate(joint.anchorALocal, bodyA.angle));
  const worldB = add({ x: bodyB.x, y: bodyB.y }, rotate(joint.anchorBLocal, bodyB.angle));
  const delta = sub(worldB, worldA);
  const dist = length(delta);
  if (dist < 1e-9) return;
  const normal = scale(delta, 1 / dist);
  const error = dist - joint.restLength;
  const va = pointVelocity(bodyA, worldA);
  const vb = pointVelocity(bodyB, worldB);
  const relVel = dot(sub(vb, va), normal);
  const ra = sub(worldA, { x: bodyA.x, y: bodyA.y });
  const rb = sub(worldB, { x: bodyB.x, y: bodyB.y });
  const rnA = cross(ra, normal);
  const rnB = cross(rb, normal);
  const k = bodyA.invMass + bodyB.invMass
    + bodyA.invInertia * rnA * rnA + bodyB.invInertia * rnB * rnB;
  if (k === 0) return;
  // Baumgarte-style bias pulls the anchors back to the rest length.
  // The bias is a velocity (px/s) per px of error, applied once per
  // solver pass, so a stretched joint re-seats within a few steps. It
  // is deliberately stiff: a car's wheels must stay under its chassis
  // even while the car is airborne at speed.
  const bias = 1.5 * error;
  const lambda = (-relVel - bias) / k;
  const impulse = scale(normal, lambda);
  applyImpulse(bodyA, scale(impulse, -1), worldA);
  applyImpulse(bodyB, impulse, worldB);
}

// -------------------------------------------------------------- stepping

export function stepWorld(world, dt) {
  const gravity = world.gravity;
  const bodies = world.bodies;

  // Integrate forces.
  for (const body of bodies) {
    if (body.isStatic) continue;
    body.vy += gravity * dt;
    // Gentle air drag keeps wild spins from lasting forever.
    body.vx *= 0.9995;
    body.vy *= 0.9995;
    body.angVel *= 0.998;
    // A car chassis resists spinning much harder than a loose part: it
    // should stay drivable and land level, not tumble end over end.
    // The launch off a ramp otherwise spins it nose-up past vertical.
    if (body.kind === 'car') {
      body.angVel *= 0.97;
      // Self-levelling: ease the chassis back towards level flight.
      const levelTorque = -body.angle * 10 - body.angVel * 6;
      body.angVel += levelTorque * dt;
    }
    // Speed cap: nothing may leave the world at escape velocity, however
    // hard it was hit (a bomb, a fling, a bad stack).
    const speed = Math.hypot(body.vx, body.vy);
    if (speed > 1600) {
      body.vx = (body.vx / speed) * 1600;
      body.vy = (body.vy / speed) * 1600;
    }
    if (body.angVel > 20) body.angVel = 20;
    if (body.angVel < -20) body.angVel = -20;
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    body.angle += body.angVel * dt;
  }

  // Broad phase: sweep and prune on the x axis.
  const sorted = [...bodies].sort((p, q) => bodyBounds(p).minX - bodyBounds(q).minX);
  const hits = [];
  for (let i = 0; i < sorted.length; i++) {
    const boundsI = bodyBounds(sorted[i]);
    for (let j = i + 1; j < sorted.length; j++) {
      const boundsJ = bodyBounds(sorted[j]);
      if (boundsJ.minX > boundsI.maxX) break;
      const hit = collide(sorted[i], sorted[j]);
      if (hit) hits.push(hit);
    }
  }

  // Solve contacts, then joints, a few passes each.
  for (let pass = 0; pass < WORLD.velocityIterations; pass++) {
    for (const hit of hits) resolveContact(hit, dt);
  }
  for (let pass = 0; pass < WORLD.positionIterations; pass++) {
    for (const hit of hits) correctPositions(hit, dt);
  }
  for (let pass = 0; pass < WORLD.maxSubSteps; pass++) {
    for (const joint of world.joints) solveJoint(joint);
  }

  // Sleep: bodies that barely move for a while stop being re-checked hard.
  // (Kept simple: only the counter is tracked; the solver still runs.)
  for (const body of bodies) {
    if (body.isStatic) continue;
    const speed = Math.hypot(body.vx, body.vy) + Math.abs(body.angVel) * 20;
    body.sleep = speed < 4 ? body.sleep + dt : 0;
  }
}

// Run the world forward by a fixed number of 120 Hz steps.
export function fastForward(world, seconds) {
  const dt = 1 / WORLD.stepHz;
  const steps = Math.round(seconds * WORLD.stepHz);
  for (let i = 0; i < steps; i++) stepWorld(world, dt);
}
