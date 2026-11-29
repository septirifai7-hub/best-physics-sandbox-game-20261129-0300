// Gravity Workshop — rendering: sky, ground, bodies with material
// texture drawn procedurally on the canvas, the toolbar, the target
// line, the height meter, and the banners. No images, no fonts loaded
// over the network: everything is canvas shapes and system fonts.

import { PALETTE, TOOL_DEFS, WORLD } from './config.js';
import { bodyVertices } from './physics.js';

const TOOLBAR_HEIGHT = 56;

// ------------------------------------------------------------ backdrop

function drawSky(ctx, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.55, PALETTE.skyMid);
  grad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  // Soft drifting clouds, placed from the world clock so screenshots
  // taken at a frozen time always show the same sky.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  const clouds = [
    { x: 180, y: 96, s: 1.0 },
    { x: 620, y: 64, s: 1.3 },
    { x: 1020, y: 120, s: 0.9 },
    { x: 420, y: 160, s: 0.7 },
  ];
  for (const cloud of clouds) {
    const drift = (world.time * 6) % 1400;
    const cx = ((cloud.x + drift) % 1400) - 60;
    const cy = cloud.y;
    const s = cloud.s;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 34 * s, cy + 6 * s, 34 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 36 * s, cy + 6 * s, 36 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant hills so the horizon is not a hard line.
  ctx.fillStyle = '#9ec98a';
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundTop);
  ctx.quadraticCurveTo(220, WORLD.groundTop - 66, 470, WORLD.groundTop);
  ctx.quadraticCurveTo(700, WORLD.groundTop - 44, 940, WORLD.groundTop);
  ctx.quadraticCurveTo(1120, WORLD.groundTop - 58, WORLD.width, WORLD.groundTop);
  ctx.lineTo(WORLD.width, WORLD.groundTop + 4);
  ctx.lineTo(0, WORLD.groundTop + 4);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx) {
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, WORLD.groundTop, WORLD.width, WORLD.height - WORLD.groundTop);
  // Grass strip on top.
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, WORLD.groundTop, WORLD.width, 10);
  ctx.fillStyle = '#4c7527';
  for (let x = 8; x < WORLD.width; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, WORLD.groundTop + 10);
    ctx.lineTo(x + 5, WORLD.groundTop - 4);
    ctx.lineTo(x + 10, WORLD.groundTop + 10);
    ctx.closePath();
    ctx.fill();
  }
  // Dirt speckles.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 137) % WORLD.width;
    const y = WORLD.groundTop + 22 + ((i * 53) % 44);
    ctx.fillRect(x, y, 4, 3);
  }
}

// ------------------------------------------------------- target line

function drawTargetLine(ctx, world) {
  const y = WORLD.targetLineY;
  ctx.save();
  ctx.strokeStyle = PALETTE.targetLine;
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(WORLD.width, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.targetLine;
  ctx.textAlign = 'left';
  ctx.fillText('TARGET LINE — build above it!', 14, y - 10);
  ctx.restore();
}

// ------------------------------------------------------------ bodies

function drawCrate(ctx, body) {
  const verts = bodyVertices(body);
  ctx.beginPath();
  ctx.moveTo(verts[0].x, verts[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(verts[i].x, verts[i].y);
  ctx.closePath();
  ctx.fillStyle = body.color;
  ctx.fill();
  ctx.strokeStyle = '#7c4a1e';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Frame + cross planks.
  ctx.strokeStyle = 'rgba(124, 74, 30, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(verts[0].x, verts[0].y);
  ctx.lineTo(verts[2].x, verts[2].y);
  ctx.moveTo(verts[1].x, verts[1].y);
  ctx.lineTo(verts[3].x, verts[3].y);
  ctx.stroke();
  // Nails at the corners.
  ctx.fillStyle = '#5d3a16';
  for (const v of verts) {
    ctx.beginPath();
    ctx.arc(v.x, v.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlank(ctx, body) {
  const verts = bodyVertices(body);
  ctx.beginPath();
  ctx.moveTo(verts[0].x, verts[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(verts[i].x, verts[i].y);
  ctx.closePath();
  ctx.fillStyle = body.color;
  ctx.fill();
  ctx.strokeStyle = '#8a5a22';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Wood grain along the long axis.
  ctx.strokeStyle = 'rgba(138, 90, 34, 0.6)';
  ctx.lineWidth = 1;
  const c = Math.cos(body.angle);
  const s = Math.sin(body.angle);
  for (const off of [-3, 0, 3]) {
    ctx.beginPath();
    ctx.moveTo(body.x - c * (body.w / 2 - 4) - s * off, body.y - s * (body.w / 2 - 4) + c * off);
    ctx.lineTo(body.x + c * (body.w / 2 - 4) - s * off, body.y + s * (body.w / 2 - 4) + c * off);
    ctx.stroke();
  }
  // Flag on the tower-top plank.
  if (body.color === '#e33d2e') {
    ctx.fillStyle = '#e33d2e';
    ctx.beginPath();
    ctx.moveTo(body.x, body.y);
    ctx.lineTo(body.x + 26, body.y - 8);
    ctx.lineTo(body.x, body.y - 16);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBall(ctx, body) {
  const grad = ctx.createRadialGradient(
    body.x - body.r * 0.35, body.y - body.r * 0.4, body.r * 0.15,
    body.x, body.y, body.r,
  );
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.25, body.color);
  grad.addColorStop(1, shade(body.color, -0.35));
  ctx.beginPath();
  ctx.arc(body.x, body.y, body.r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // A seam so spin is visible.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(body.x, body.y, body.r * 0.55, body.angle, body.angle + Math.PI * 1.2);
  ctx.stroke();
}

function drawWheel(ctx, body) {
  ctx.beginPath();
  ctx.arc(body.x, body.y, body.r, 0, Math.PI * 2);
  ctx.fillStyle = body.color;
  ctx.fill();
  ctx.strokeStyle = '#101318';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Hub + spokes so rotation reads.
  ctx.beginPath();
  ctx.arc(body.x, body.y, body.r * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = '#9aa3ad';
  ctx.fill();
  ctx.strokeStyle = '#c8cfd6';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const a = body.angle + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.moveTo(body.x + Math.cos(a) * body.r * 0.42, body.y + Math.sin(a) * body.r * 0.42);
    ctx.lineTo(body.x + Math.cos(a) * body.r * 0.92, body.y + Math.sin(a) * body.r * 0.92);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(body.x, body.y, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#d92626';
  ctx.fill();
}

function drawCar(ctx, body) {
  const verts = bodyVertices(body);
  ctx.beginPath();
  ctx.moveTo(verts[0].x, verts[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(verts[i].x, verts[i].y);
  ctx.closePath();
  const grad = ctx.createLinearGradient(body.x, body.y - 16, body.x, body.y + 16);
  grad.addColorStop(0, '#ef4444');
  grad.addColorStop(1, '#991b1b');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Cabin + window, placed in the body's own frame.
  ctx.save();
  ctx.translate(body.x, body.y);
  ctx.rotate(body.angle);
  ctx.fillStyle = '#7dd3fc';
  ctx.fillRect(-14, -24, 30, 16);
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 2;
  ctx.strokeRect(-14, -24, 30, 16);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(40, 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRamp(ctx, body) {
  const verts = bodyVertices(body);
  ctx.beginPath();
  ctx.moveTo(verts[0].x, verts[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(verts[i].x, verts[i].y);
  ctx.closePath();
  ctx.fillStyle = body.color;
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Chevrons pointing up the ramp.
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 3;
  const c = Math.cos(body.angle);
  const s = Math.sin(body.angle);
  for (const off of [-48, 0, 48]) {
    const px = body.x + c * off;
    const py = body.y + s * off;
    ctx.beginPath();
    ctx.moveTo(px - c * 12 - s * 5, py - s * 12 + c * 5);
    ctx.lineTo(px, py - s * 12 - c * 5);
    ctx.lineTo(px + c * 12 - s * 5, py + s * 12 + c * 5);
    ctx.stroke();
  }
}

// Darken a #rrggbb colour by a fraction (negative darkens).
export function shade(hex, fraction) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const mix = (v) => Math.max(0, Math.min(255, Math.round(v + (fraction < 0 ? v * fraction : (255 - v) * fraction))));
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

export function drawBody(ctx, body) {
  if (body.kind === 'ground' || body.kind === 'wall') return; // ground is drawn by drawGround
  if (body.kind === 'crate') return drawCrate(ctx, body);
  if (body.kind === 'plank') return drawPlank(ctx, body);
  if (body.kind === 'ball') return drawBall(ctx, body);
  if (body.kind === 'wheel') return drawWheel(ctx, body);
  if (body.kind === 'car') return drawCar(ctx, body);
  if (body.kind === 'ramp') return drawRamp(ctx, body);
  // Fallback: plain shape.
  ctx.fillStyle = body.color;
  if (body.shape === 'circle') {
    ctx.beginPath();
    ctx.arc(body.x, body.y, body.r, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const verts = bodyVertices(body);
    ctx.beginPath();
    ctx.moveTo(verts[0].x, verts[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(verts[i].x, verts[i].y);
    ctx.closePath();
    ctx.fill();
  }
}

// ---------------------------------------------------------- particles

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * alpha + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------ toolbar

export function toolbarButtons() {
  const buttons = [];
  const width = 104;
  const gap = 6;
  const startX = 12;
  TOOL_DEFS.forEach((tool, i) => {
    buttons.push({
      id: tool.id,
      key: tool.key,
      name: tool.name,
      x: startX + i * (width + gap),
      y: 8,
      w: width,
      h: 40,
    });
  });
  return buttons;
}

function drawToolbar(ctx, state) {
  ctx.fillStyle = PALETTE.toolbarBg;
  ctx.fillRect(0, 0, WORLD.width, TOOLBAR_HEIGHT);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, TOOLBAR_HEIGHT - 2, WORLD.width, 2);

  for (const button of toolbarButtons()) {
    const active = state.tool === button.id;
    ctx.fillStyle = active ? PALETTE.accent : '#2b3648';
    ctx.strokeStyle = active ? '#7c4a03' : '#4b5b70';
    ctx.lineWidth = 2;
    roundRect(ctx, button.x, button.y, button.w, button.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = active ? '#1f2937' : PALETTE.toolbarText;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${button.key} ${button.name}`, button.x + button.w / 2, button.y + 25);
  }

  // Gravity switch + pause, right side — clear of the tool buttons.
  ctx.fillStyle = PALETTE.toolbarText;
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Gravity: ${state.gravityName}  (G)`, WORLD.width - 16, 22);
  ctx.fillText(state.paused ? 'PAUSED — Space to resume' : 'Space pause · C clear · H help', WORLD.width - 16, 42);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ------------------------------------------------------------------ HUD

function drawHeightMeter(ctx, world, heightPx) {
  const x = WORLD.width - 66;
  const top = WORLD.groundTop - 340;
  const bottom = WORLD.groundTop;
  // Rail.
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  roundRect(ctx, x, top, 46, bottom - top, 8);
  ctx.fill();
  // Fill up to the current height.
  const fillH = Math.min(1, heightPx / 340) * (bottom - top);
  ctx.fillStyle = world.aboveLine ? '#22c55e' : '#facc15';
  roundRect(ctx, x + 6, bottom - fillH, 34, fillH, 6);
  ctx.fill();
  // Target line marker on the rail.
  const targetY = WORLD.targetLineY;
  ctx.strokeStyle = '#e33d2e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 4, targetY);
  ctx.lineTo(x + 50, targetY);
  ctx.stroke();
  // Number below the rail, clear of the target-line label.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${heightPx}px`, x + 23, bottom + 18);
}

function drawBanner(ctx, world, heightPx) {
  if (!world.aboveLine) return;
  const text = `STRUCTURE ABOVE THE LINE — ${heightPx}px tall!`;
  ctx.save();
  ctx.font = 'bold 26px system-ui, sans-serif';
  const textW = ctx.measureText(text).width;
  const boxW = textW + 36;
  const boxX = (WORLD.width - boxW) / 2;
  const boxY = 78;
  ctx.fillStyle = 'rgba(34, 197, 94, 0.92)';
  roundRect(ctx, boxX, boxY, boxW, 44, 10);
  ctx.fill();
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(text, WORLD.width / 2, boxY + 30);
  ctx.restore();
}

function drawHelp(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 16, 26, 0.82)';
  roundRect(ctx, 300, 150, 680, 380, 14);
  ctx.fill();
  ctx.fillStyle = '#f2f6fa';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Gravity Workshop — how to play', WORLD.width / 2, 196);
  ctx.font = '16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    '1–9  pick a tool: Crate, Ball, Plank, Wheel, Car, Tower, Bomb, Grab, Erase',
    'Mouse  click to place a part, drag with Grab to fling bodies, Bomb to blast',
    'A / D or ← / →  drive the car — launch it off the ramp',
    'G  cycle gravity: Moon → Earth → Jupiter',
    'Space  pause ·  T  tower  ·  V  car  ·  C  clear the board  ·  R  reset',
    '',
    'Challenge: build a structure taller than the red TARGET LINE.',
    'The height meter on the right shows how tall your build is.',
    'Press H to close this help.',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, 340, 238 + i * 34);
  });
  ctx.restore();
}

function drawStatusLine(ctx, world, state, heightPx) {
  ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
  roundRect(ctx, 12, WORLD.height - 34, 560, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const tool = TOOL_DEFS.find((t) => t.id === state.tool);
  ctx.fillText(
    `${tool ? tool.name : ''} — ${tool ? tool.hint : ''}   ·   ${world.bodies.length} parts   ·   height ${heightPx}px`,
    22, WORLD.height - 17,
  );
}

function drawGrabLine(ctx, state) {
  if (!state.grabbedBody || !state.mouse.down) return;
  ctx.strokeStyle = 'rgba(255, 176, 32, 0.9)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(state.grabbedBody.x, state.grabbedBody.y);
  ctx.lineTo(state.mouse.x, state.mouse.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffb020';
  ctx.beginPath();
  ctx.arc(state.mouse.x, state.mouse.y, 6, 0, Math.PI * 2);
  ctx.fill();
}

// --------------------------------------------------------------- render

export function render(ctx, world, state) {
  ctx.save();
  if (world.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawSky(ctx, world);
  drawGround(ctx);
  drawTargetLine(ctx, world);
  for (const body of world.bodies) drawBody(ctx, body);
  drawParticles(ctx, world);
  ctx.restore();

  const heightPx = world.highestBuildPx;
  drawHeightMeter(ctx, world, heightPx);
  drawBanner(ctx, world, heightPx);
  drawToolbar(ctx, state);
  drawGrabLine(ctx, state);
  drawStatusLine(ctx, world, state, heightPx);
  if (state.showHelp) drawHelp(ctx);

  // Title watermark, small, bottom right.
  ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('GRAVITY WORKSHOP', WORLD.width - 14, WORLD.height - 14);
}
