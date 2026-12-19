// render.js — pixel-art renderer for SKY SHARK.
// Palette V2-03 雲海浮島 (game-lighting-palettes), used as a set:
// HERO #FF7F50 plane, SKY #62B6CB, MID #457B9D, GROUND #1B3A4B,
// ACCENT #FFD166 only on star rings, lamps and lit instruments.
// Everything is drawn as snapped pixel clusters on canvas; no images.

import { VIEW, GOAL_M, MISSIONS, instruments, missionTier } from './world.js';

export const PAL = {
  hero: '#FF7F50', heroDark: '#D95D33', heroLight: '#FFA07E',
  sky: '#62B6CB', skyLight: '#BFE7F2', skyDeep: '#3E8FB0',
  mid: '#457B9D', midDark: '#2E5A78', ground: '#1B3A4B',
  accent: '#FFD166', accentDark: '#E0A83C',
  grass: '#4FAE7C', grassDark: '#35795A', cream: '#FFF6E5',
  shark: '#8FA8B8', sharkDark: '#5E7A8C', scarf: '#E63946',
  ink: '#12303F',
};

const P = 4; // pixel cluster size
function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x / P) * P, Math.round(y / P) * P, Math.max(P, Math.round(w / P) * P), Math.max(P, Math.round(h / P) * P));
}

function hash(n) {
  let x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

function cloud(ctx, x, y, s, color) {
  px(ctx, x, y, 72 * s, 16 * s, color);
  px(ctx, x + 12 * s, y - 12 * s, 44 * s, 14 * s, color);
  px(ctx, x + 26 * s, y - 20 * s, 26 * s, 12 * s, color);
  px(ctx, x + 8 * s, y + 12 * s, 52 * s, 8 * s, color);
}

function pine(ctx, x, y, s) {
  px(ctx, x - 2 * s, y - 10 * s, 4 * s, 10 * s, PAL.ground);
  px(ctx, x - 11 * s, y - 20 * s, 22 * s, 8 * s, PAL.grassDark);
  px(ctx, x - 8 * s, y - 30 * s, 16 * s, 8 * s, PAL.grass);
  px(ctx, x - 5 * s, y - 39 * s, 10 * s, 8 * s, PAL.grass);
}

function islandBody(ctx, isle) {
  const { x, y, w, h, top } = isle;
  const dir = top ? 1 : -1;
  const capY = top ? y + h - 26 : y;
  // Rocky tapering body in MID shades with pixel dither.
  const rows = 9;
  for (let i = 0; i < rows; i++) {
    const t = i / rows;
    const rw = w * (1 - t * 0.78);
    const ry = top ? capY - (i + 1) * (h / rows) + 22 : capY + 18 + i * ((h - 18) / rows);
    px(ctx, x + (w - rw) / 2, ry, rw, h / rows + 4, i % 2 ? PAL.mid : PAL.midDark);
    for (let d = 0; d < 7; d++) {
      const dx = x + (w - rw) / 2 + hash(isle.seed + i * 31 + d) * rw;
      px(ctx, dx, ry + hash(isle.seed + d * 7 + i) * 10, 8, 4, d % 2 ? PAL.skyDeep : PAL.ground);
    }
  }
  // Grass cap.
  px(ctx, x - 6, capY, w + 12, 16, PAL.grass);
  px(ctx, x - 2, capY - 6, w + 4, 8, PAL.grass);
  for (let d = 0; d < 10; d++) {
    px(ctx, x + hash(isle.seed + d * 13) * w, capY - 10 - hash(isle.seed + d) * 5, 5, 7, PAL.grassDark);
  }
  const groundY = capY - 4;
  if (!top) {
    if (isle.kind === 'windmill') drawWindmill(ctx, x + w * 0.42, groundY, isle.spin);
    else if (isle.kind === 'lighthouse') drawLighthouse(ctx, x + w * 0.55, groundY);
    else if (isle.kind === 'pine') { pine(ctx, x + w * 0.3, groundY, 1.15); pine(ctx, x + w * 0.62, groundY, 0.85); }
    else { pine(ctx, x + w * 0.28, groundY, 0.95); drawWaterfall(ctx, x + w * 0.66, capY + 14, h * 0.95); }
    if (isle.kind !== 'waterfall' && hash(isle.seed) > 0.45) {
      drawWaterfall(ctx, x + w * 0.82, capY + 14, h * 0.8);
    }
  } else {
    pine(ctx, x + w * 0.35, capY + 30, -0.9);
  }
  void dir;
}

function drawWaterfall(ctx, x, y, len) {
  for (let i = 0; i < len; i += 12) {
    px(ctx, x + Math.sin(i * 0.2) * 2, y + i, 12, 10, i % 24 ? PAL.skyLight : '#FFFFFF');
    px(ctx, x + 14, y + i + 5, 5, 8, PAL.sky);
  }
  cloud(ctx, x - 22, y + len, 0.65, 'rgba(255,255,255,0.85)');
}

function drawWindmill(ctx, x, groundY, spin) {
  px(ctx, x - 20, groundY - 74, 40, 74, PAL.cream);
  px(ctx, x - 20, groundY - 74, 10, 74, PAL.skyLight);
  px(ctx, x - 26, groundY - 88, 52, 16, PAL.heroDark);
  px(ctx, x - 8, groundY - 34, 16, 34, PAL.ground);
  px(ctx, x + 6, groundY - 58, 10, 12, PAL.accent); // lit window
  const hx = x, hy = groundY - 84;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(spin);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    px(ctx, -5, -72, 10, 66, PAL.cream);
    px(ctx, -5, -72, 10, 14, PAL.hero);
    for (let s = 0; s < 4; s++) px(ctx, -5, -58 + s * 14, 10, 4, PAL.mid);
  }
  ctx.restore();
  px(ctx, hx - 7, hy - 7, 14, 14, PAL.ground);
}

function drawLighthouse(ctx, x, groundY) {
  for (let i = 0; i < 5; i++) {
    const w = 42 - i * 3;
    px(ctx, x - w / 2, groundY - 22 - i * 22, w, 22, i % 2 ? PAL.cream : PAL.hero);
  }
  px(ctx, x - 16, groundY - 146, 32, 14, PAL.ground);
  px(ctx, x - 11, groundY - 140, 22, 20, PAL.accent); // lamp room, lit
  px(ctx, x - 14, groundY - 156, 28, 10, PAL.heroDark);
  // Light beam sweeping the sky.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = PAL.accent;
  ctx.beginPath();
  ctx.moveTo(x, groundY - 130);
  ctx.lineTo(x - 300, groundY - 196);
  ctx.lineTo(x - 300, groundY - 84);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  pine(ctx, x - 52, groundY, 0.9);
  pine(ctx, x + 48, groundY, 0.7);
}

function starRing(ctx, ring, t) {
  const bob = Math.sin(ring.pulse) * 4;
  const x = ring.x, y = ring.y + bob, r = ring.r;
  ctx.save();
  ctx.globalAlpha = 0.28 + Math.sin(ring.pulse * 2) * 0.1;
  ctx.fillStyle = PAL.accent;
  ctx.beginPath(); ctx.arc(x, y, r + 13, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Pixel ring: blocks around a circle.
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + t * 0.7;
    px(ctx, x + Math.cos(a) * r - 5, y + Math.sin(a) * r - 5, 10, 10,
      i % 2 ? PAL.accent : PAL.accentDark);
  }
  // Star in the middle.
  const s = 13 + Math.sin(ring.pulse * 2) * 2;
  px(ctx, x - 4, y - s, 8, s * 2, PAL.accent);
  px(ctx, x - s, y - 4, s * 2, 8, PAL.accent);
  px(ctx, x - s * 0.7, y - s * 0.7, 7, 7, PAL.accent);
  px(ctx, x + s * 0.45, y - s * 0.7, 7, 7, PAL.accent);
  px(ctx, x - s * 0.7, y + s * 0.45, 7, 7, PAL.accent);
  px(ctx, x + s * 0.45, y + s * 0.45, 7, 7, PAL.accent);
}

function bird(ctx, b) {
  const f = Math.sin(b.flap) * 8;
  px(ctx, b.x - 12, b.y - 3, 24, 7, PAL.cream);
  px(ctx, b.x - 18, b.y - 8 - f, 14, 5, PAL.skyLight);
  px(ctx, b.x + 6, b.y - 8 + f * 0.4, 14, 5, PAL.skyLight);
  px(ctx, b.x - 16, b.y - 2, 6, 4, PAL.accentDark); // beak
  px(ctx, b.x - 9, b.y - 5, 4, 4, PAL.ink);
}

export function drawPlane(ctx, x, y, pitch, t, blink) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pitch);
  if (blink && Math.floor(t * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  // Scarf fluttering behind the pilot.
  const fl = Math.sin(t * 13) * 5;
  px(ctx, -58, -34 + fl, 34, 9, PAL.scarf);
  px(ctx, -66, -26 - fl, 24, 8, PAL.scarf);
  // Tail.
  px(ctx, -58, -30, 16, 34, PAL.heroDark);
  px(ctx, -58, -30, 16, 9, PAL.cream);
  px(ctx, -62, 2, 26, 9, PAL.heroDark);
  // Fuselage (HERO coral — brightest thing in frame).
  px(ctx, -52, -14, 96, 26, PAL.hero);
  px(ctx, -52, -14, 96, 8, PAL.heroLight);
  px(ctx, -52, 6, 96, 6, PAL.heroDark);
  px(ctx, 34, -10, 18, 18, PAL.heroDark); // nose
  px(ctx, -30, -6, 52, 6, PAL.cream); // stripe
  // Wing.
  px(ctx, -6, 8, 54, 13, PAL.hero);
  px(ctx, -6, 8, 54, 5, PAL.heroLight);
  px(ctx, 34, 8, 14, 13, PAL.cream);
  px(ctx, -16, 18, 16, 10, PAL.heroDark); // wheel spat
  // Shark pilot: grey head, fin, goggles, grin.
  px(ctx, -34, -46, 12, 18, PAL.sharkDark); // dorsal fin
  px(ctx, -30, -38, 42, 30, PAL.shark);
  px(ctx, -30, -38, 42, 8, PAL.skyLight);
  px(ctx, 2, -24, 16, 12, PAL.cream); // snout / belly
  px(ctx, -16, -36, 34, 10, '#7A4A21'); // goggle strap
  px(ctx, -12, -38, 14, 14, PAL.ground);
  px(ctx, 6, -38, 14, 14, PAL.ground);
  px(ctx, -9, -35, 8, 8, PAL.skyLight); // lenses lit
  px(ctx, 9, -35, 8, 8, PAL.skyLight);
  px(ctx, -2, -16, 16, 5, PAL.ink); // grin
  px(ctx, 2, -11, 4, 5, '#FFFFFF');
  px(ctx, 10, -11, 4, 5, '#FFFFFF');
  px(ctx, -24, -20, 9, 7, '#FFB3A0'); // cheek
  // Propeller blur + hub.
  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.ellipse(56, -1, 7, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  const pa = t * 40;
  px(ctx, 52, -1 + Math.sin(pa) * 26 - 4, 8, 9, PAL.cream);
  px(ctx, 52, -1 - Math.sin(pa) * 26 - 4, 8, 9, PAL.cream);
  px(ctx, 50, -7, 12, 12, PAL.accentDark);
  ctx.restore();
}

function background(ctx, g) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, PAL.skyDeep);
  grad.addColorStop(0.45, PAL.sky);
  grad.addColorStop(1, PAL.skyLight);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Sun with pixel rays.
  px(ctx, 748, 84, 44, 44, PAL.accent);
  px(ctx, 758, 94, 24, 24, '#FFE3A3');
  // Far floating isles (MID silhouettes, slow parallax).
  const far = (g.distance * 6) % 520;
  for (let i = -1; i < 3; i++) {
    const x = i * 520 - far + hash(i + Math.floor(g.distance / 86)) * 90;
    const y = 150 + hash(i * 3 + 1) * 130;
    ctx.save(); ctx.globalAlpha = 0.5;
    px(ctx, x, y, 150, 12, PAL.mid);
    px(ctx, x + 14, y + 12, 122, 22, PAL.mid);
    px(ctx, x + 36, y + 34, 78, 24, PAL.midDark);
    px(ctx, x + 58, y + 58, 34, 22, PAL.midDark);
    pine(ctx, x + 44, y, 0.8); pine(ctx, x + 104, y, 0.6);
    ctx.restore();
  }
  // Cloud sea below + drifting clouds.
  const drift = (g.t * 22 + g.distance * 14) % 340;
  for (let i = -1; i < 4; i++) {
    cloud(ctx, i * 340 - drift + hash(i * 7) * 70, 66 + hash(i * 3) * 90, 0.8, 'rgba(255,255,255,0.75)');
  }
  const sea = (g.distance * 22) % 300;
  for (let i = -1; i < 5; i++) {
    cloud(ctx, i * 300 - sea, VIEW.h - 52 + hash(i * 5) * 22, 1.7, 'rgba(255,255,255,0.95)');
    cloud(ctx, i * 300 - sea + 130, VIEW.h - 26, 1.3, PAL.skyLight);
  }
}

function foreground(ctx, g) {
  // Dark GROUND silhouettes sweeping past at the bottom corners.
  const off = (g.distance * 46) % 720;
  for (let i = -1; i < 3; i++) {
    const x = i * 720 - off;
    px(ctx, x, VIEW.h - 26, 210, 26, PAL.ground);
    px(ctx, x + 30, VIEW.h - 40, 120, 16, PAL.ground);
    pine(ctx, x + 62, VIEW.h - 38, 0.85);
    pine(ctx, x + 118, VIEW.h - 38, 0.65);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.globalAlpha = 0.88;
  px(ctx, x, y, w, h, PAL.ground);
  ctx.restore();
  px(ctx, x, y, w, 5, PAL.accent);
  px(ctx, x, y + h - 5, w, 5, PAL.mid);
  px(ctx, x, y, 5, h, PAL.mid);
  px(ctx, x + w - 5, y, 5, h, PAL.mid);
}

function text(ctx, str, x, y, size, color, align = 'left', bold = true) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700 ' : ''}${size}px "Courier New", monospace`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function gauge(ctx, x, y, w, frac, color, label) {
  px(ctx, x, y, w, 13, PAL.ink);
  px(ctx, x + 2, y + 2, Math.max(0, (w - 4) * Math.max(0, Math.min(1, frac))), 9, color);
  text(ctx, label, x, y - 11, 12, PAL.cream);
}

function hud(ctx, g, L) {
  const ins = instruments(g);
  ctx.save();
  ctx.globalAlpha = 0.82;
  px(ctx, 0, 0, VIEW.w, 62, PAL.ground);
  ctx.restore();
  px(ctx, 0, 62, VIEW.w, 4, PAL.accent);
  // Lit instruments: ALT / SPD / HDG / DIST.
  const cells = [
    [L.alt, `${ins.altFt} FT`],
    [L.spd, `${ins.speedKt} KT`],
    [L.hdg, `${String(ins.heading).padStart(3, '0')}°`],
    [L.dist, `${ins.distM}/${GOAL_M} M`],
  ];
  cells.forEach(([label, value], i) => {
    const x = 22 + i * 148;
    text(ctx, label, x, 16, 12, PAL.skyLight);
    text(ctx, value, x, 40, 24, PAL.accent);
    if (i > 0) px(ctx, x - 14, 10, 3, 44, PAL.mid);
  });
  text(ctx, L.fuel, 692, 46, 12, PAL.cream);
  gauge(ctx, 736, 40, 64, g.fuel / 100, g.fuel < 25 ? PAL.scarf : PAL.accent, '');
  // Hull hearts as pixel planes.
  text(ctx, L.hull, 692, 14, 12, PAL.cream);
  for (let i = 0; i < 3; i++) {
    px(ctx, 736 + i * 24, 8, 17, 12, i < g.hull ? PAL.hero : PAL.midDark);
    px(ctx, 749 + i * 24, 12, 7, 5, i < g.hull ? PAL.cream : PAL.midDark);
  }
  text(ctx, `${L.score} ${g.score}`, 938, 20, 21, PAL.cream, 'right');
  if (g.combo > 1) text(ctx, `${L.combo} x${g.combo}`, 938, 46, 19, PAL.accent, 'right');
  else text(ctx, `★ ${g.ringsGot}`, 938, 46, 18, PAL.accent, 'right');
  // Progress strip to the lighthouse.
  px(ctx, 22, VIEW.h - 16, VIEW.w - 44, 7, 'rgba(27,58,75,0.75)');
  px(ctx, 22, VIEW.h - 16, (VIEW.w - 44) * Math.min(1, g.distance / GOAL_M), 7, PAL.accent);
  px(ctx, 22 + (VIEW.w - 44) * Math.min(1, g.distance / GOAL_M) - 5, VIEW.h - 24, 11, 11, PAL.hero);
}

export const BUTTONS = {
  start: { x: 360, y: 402, w: 240, h: 56 },
  again: { x: 360, y: 408, w: 240, h: 56 },
  lang: { x: 856, y: 74, w: 88, h: 34 },
};

function button(ctx, b, label, t) {
  const pulse = Math.sin(t * 5) * 2;
  px(ctx, b.x, b.y + pulse, b.w, b.h, PAL.hero);
  px(ctx, b.x, b.y + pulse, b.w, 8, PAL.heroLight);
  px(ctx, b.x, b.y + b.h - 8 + pulse, b.w, 8, PAL.heroDark);
  text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + pulse, 27, '#FFFFFF', 'center');
}

function titleScreen(ctx, g, L, best) {
  panel(ctx, 196, 66, 568, 300);
  text(ctx, 'SKY SHARK', 480, 122, 58, PAL.accent, 'center');
  text(ctx, L.subtitle, 480, 166, 19, PAL.cream, 'center');
  drawPlane(ctx, 480, 232, -0.06, g.t, false);
  text(ctx, L.how1, 480, 296, 17, PAL.skyLight, 'center');
  text(ctx, L.how2, 480, 322, 16, PAL.skyLight, 'center');
  text(ctx, L.mission, 480, 348, 15, PAL.accent, 'center');
  button(ctx, BUTTONS.start, L.start, g.t);
  if (best > 0) text(ctx, `${L.best} ${best}`, 480, 492, 17, PAL.cream, 'center');
}

function endScreen(ctx, g, L, best) {
  const win = g.mode === 'win';
  panel(ctx, 248, 92, 464, 292);
  text(ctx, win ? L.win : L.crash, 480, 140, 42, win ? PAL.accent : PAL.hero, 'center');
  text(ctx, L.reasons[g.endReason] || '', 480, 178, 17, PAL.cream, 'center');
  const tier = missionTier(g);
  const lines = [
    `${L.score}  ${g.score}`,
    `★ ${g.ringsGot}   ${L.bestCombo} x${g.bestCombo}`,
    `${L.dist}  ${Math.floor(g.distance)} / ${GOAL_M} M`,
    tier ? `${L.medal} ${L.tiers[tier]} (${MISSIONS.find((m) => m.id === tier).rings}★)` : L.noMedal,
    `${L.best}  ${best}`,
  ];
  lines.forEach((line, i) => text(ctx, line, 480, 218 + i * 31, 20, i === 3 ? PAL.accent : PAL.skyLight, 'center'));
  button(ctx, BUTTONS.again, L.again, g.t);
}

export function render(ctx, g, L, best) {
  ctx.save();
  if (g.shake > 0) {
    ctx.translate((hash(g.t * 91) - 0.5) * g.shake, (hash(g.t * 57) - 0.5) * g.shake);
  }
  background(ctx, g);
  for (const isle of g.islands) islandBody(ctx, isle);
  for (const ring of g.rings) starRing(ctx, ring, g.t);
  for (const b of g.birds) bird(ctx, b);
  for (const p of g.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / (p.max || 1));
    px(ctx, p.x, p.y, p.size, p.size, p.color);
    ctx.restore();
  }
  if (g.mode !== 'title') {
    drawPlane(ctx, g.plane.x, g.plane.y, g.plane.pitch, g.t, g.invuln > 0);
  }
  foreground(ctx, g);
  ctx.restore();

  if (g.flash > 0) {
    ctx.save();
    ctx.globalAlpha = g.flash * 0.55;
    ctx.fillStyle = PAL.scarf;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.restore();
  }
  if (g.mode === 'play' || g.mode === 'win' || g.mode === 'crash') hud(ctx, g, L);
  if (g.mode === 'title') titleScreen(ctx, g, L, best);
  if (g.mode === 'win' || g.mode === 'crash') endScreen(ctx, g, L, best);
  // Language toggle, always reachable.
  const b = BUTTONS.lang;
  ctx.save(); ctx.globalAlpha = 0.85; px(ctx, b.x, b.y, b.w, b.h, PAL.ground); ctx.restore();
  px(ctx, b.x, b.y, b.w, 4, PAL.accent);
  text(ctx, L.langBtn, b.x + b.w / 2, b.y + b.h / 2 + 1, 16, PAL.cream, 'center');
}
