// sets/props.js — story props and hand-drawn effects: the cracker, crayon strokes, frustration scribbles, heart, hug.
import { E, V, rr, seg, circle, poly, glow, alpha, shade, mix, clamp, prog, ease, rng, noise, lerp } from '/engine/core.js';
import { drawFigure, POSES } from '/engine/rig2d.js';

export const CRACKER = { base: '#e2a54e', light: '#f6cf86', dark: '#b8772e', hole: '#9a5f22' };
const EDGE = [[0, 0], [0.12, 0.08], [0.22, -0.06], [0.34, 0.1], [0.46, -0.04], [0.58, 0.09], [0.7, -0.07], [0.83, 0.06], [1, 0]];
// one cracker piece. part: 'whole' | 'L' | 'R'. size = side length. Jagged break runs top->bottom near the middle.
export function cracker(g, x, y, size, o = {}) {
  const { part = 'whole', rot = 0, gap = 0 } = o, h = size / 2;
  g.save(); g.translate(x, y); g.rotate(rot);
  const brk = (side) => EDGE.map(([v, d]) => [d * size * 0.35 + side * gap, -h + v * size]);
  const shape = (side) => { // side -1 left piece, 1 right piece
    const b = brk(side * 0.5); g.beginPath();
    if (side < 0) { g.moveTo(-h, -h); b.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(-h, h); }
    else { g.moveTo(h, -h); b.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(h, h); }
    g.closePath(); };
  const paint = (side) => {
    g.save(); if (side) { g.translate(side * gap * 0.5, 0); shape(side); } else { g.beginPath(); g.roundRect(-h, -h, size, size, size * 0.06); }
    g.fillStyle = CRACKER.dark; g.save(); g.translate(size * 0.025, size * 0.03); g.fill(); g.restore();
    g.fillStyle = CRACKER.base; g.fill(); g.clip();
    g.fillStyle = alpha(CRACKER.light, 0.6); g.fillRect(-h, -h, size, size * 0.18);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) circle(g, -h + size * (0.25 + i * 0.25), -h + size * (0.25 + j * 0.25), size * 0.03, CRACKER.hole);
    g.restore(); };
  if (part === 'whole') paint(0); else if (part === 'L') paint(-1); else if (part === 'R') paint(1); else { paint(-1); paint(1); }
  g.restore();
}
// crumbs flying from the snap point
export function crumbs(g, x, y, t, s = 1, seed = 3) { const r = rng(seed); for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 2.6, v = (60 + r() * 140) * s; const px = x + Math.cos(a) * v * t, py = y + Math.sin(a) * v * t + 320 * s * t * t; circle(g, px, py, (2 + r() * 4) * s, CRACKER.dark); } }

// wobbly crayon stroke along pts (progress p 0..1). Several jittered passes give the waxy texture.
export function crayon(g, pts, o = {}) {
  const { w = 10, color = '#ffb36b', p = 1, a = 0.85, seed = 1 } = o; if (p <= 0) return;
  const n = Math.max(2, Math.floor(pts.length * p)); const r = rng(seed);
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  for (let pass = 0; pass < 4; pass++) { const j = w * 0.35; g.strokeStyle = alpha(color, a * (pass === 0 ? 0.9 : 0.35)); g.lineWidth = w * (pass === 0 ? 1 : 0.5 + r() * 0.4);
    g.beginPath(); for (let i = 0; i < n; i++) { const [x, y] = pts[i]; const dx = (noise(i * 0.7, seed + pass) - 0.5) * j * 2, dy = (noise(i * 0.7, seed + pass + 5) - 0.5) * j * 2; i ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy); } g.stroke(); }
  g.restore();
}
// generators for crayon paths
export const scribblePts = (cx, cy, r, turns = 4, seed = 1) => { const out = []; const rr_ = rng(seed); for (let i = 0; i <= turns * 18; i++) { const a = i / 18 * Math.PI * 2; const k = 0.6 + 0.4 * Math.sin(i * 0.37); out.push([cx + Math.cos(a) * r * k + (rr_() - 0.5) * r * 0.2, cy + Math.sin(a) * r * 0.55 * k]); } return out; };
export const wavePts = (x0, y0, x1, y1, amp = 20, waves = 3) => { const out = []; for (let i = 0; i <= 40; i++) { const k = i / 40; out.push([lerp(x0, x1, k), lerp(y0, y1, k) + Math.sin(k * Math.PI * 2 * waves) * amp]); } return out; };
export const heartPts = (cx, cy, s) => { const out = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2; out.push([cx + 16 * Math.pow(Math.sin(a), 3) * s, cy - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * s]); } return out; };
// frustration mark: little red scribble cloud + anger cross, popping in at time `at`
export function frustration(g, x, y, t, at, s = 1, seed = 1) {
  const p = ease.out(prog(t, at, at + 0.45)); if (p <= 0) return;
  crayon(g, scribblePts(x, y, 34 * s, 3, seed), { w: 6 * s, color: '#ff6b4a', p, seed });
  const c = [x + 46 * s, y - 34 * s], k = 12 * s * ease.outBack(prog(t, at + 0.2, at + 0.5));
  for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) seg(g, [[c[0] + dx * k * 0.35, c[1] + dy * k * 0.35], [c[0] + dx * k, c[1] + dy * k * 0.3]], 4 * s, '#ff6b4a');
}
// warm crayon highlights blooming across the background (p 0..1)
export function warmBloom(g, p, seed = 9) {
  if (p <= 0) return; const r = rng(seed); const cols = ['#ffc27a', '#ff9f8a', '#ffd98a', '#f7a6c4'];
  for (let i = 0; i < 16; i++) { const cx = r() * E.W, cy = E.H * (0.08 + r() * 0.62), len = 120 + r() * 260, d = i / 16 * 0.6; const q = clamp((p - d) / 0.4);
    crayon(g, wavePts(cx - len / 2, cy, cx + len / 2, cy + (r() - 0.5) * 60, 10 + r() * 16, 1 + r() * 2), { w: 12 + r() * 10, color: cols[i % 4], p: q, a: 0.55, seed: seed + i }); }
}
// mother kneeling, hugging the daughter (who leans in). x = mother hip x, facing right. relax 0..1 softens shoulders.
export function hug(g, o) {
  const { x, y, s, MOM, DAUGHTER, rim, t = 0, momExpr = 'smile', kidExpr = 'sad', lean = 1, wrap = 1 } = o;
  const kx = x + 64 * s, b = Math.sin(t * 1.6) * 1.5;
  const kid = { head: [10 - 8 * lean, -204 + 8 * lean + b], sh: [4 - 6 * lean, -172 + 4 * lean + b], hip: [0, -100], eF: [26, -150], hF: [lerp(20, 50, lean), lerp(-120, -150, lean)], eB: [22, -146], hB: [lerp(14, 44, lean), -140], kF: [6, -50], fF: [6, 0], kB: [-6, -50], fB: [-10, 0] };
  const mom = { ...POSES.kneel, head: [14, -166 + b], sh: [8, -134 + b], eF: [lerp(24, 48, wrap), lerp(-100, -116, wrap)], hF: [lerp(38, 92, wrap), lerp(-76, -104, wrap)], eB: [lerp(-4, 40, wrap), lerp(-100, -122, wrap)], hB: [lerp(-6, 76, wrap), lerp(-66, -112, wrap)] };
  drawFigure(g, { x, y, s, facing: 1, outfit: MOM, pose: { ...mom, eF: mom.eB, hF: mom.hB }, expr: momExpr, rim, blink: (t % 3.4) > 3.3 });
  drawFigure(g, { x: kx, y, s, facing: -1, outfit: DAUGHTER, pose: kid, expr: kidExpr, rim, blink: (t % 2.9) > 2.8, shadow: true });
  // mother's near arm wraps over the child's back
  const P = (pt) => [x + pt[0] * s, y + pt[1] * s];
  seg(g, [P(mom.sh), P(mom.eF), P(mom.hF)], 11 * s, rim?.color ? shade(rim.color, -0.1) : '#000');
  seg(g, [P(mom.sh), P(mom.eF), P(mom.hF)], 9 * s, '#0e0b12');
  seg(g, [P(mom.sh), [lerp(P(mom.sh)[0], P(mom.eF)[0], 0.75), lerp(P(mom.sh)[1], P(mom.eF)[1], 0.75)]], 16.5 * s, MOM.color);
}

// ---------- environmental storytelling: accumulated-stress props (reusable) ----------
// coffee mug at (x, y = surface). o.cold: no steam, a dull skin, a lipstick mark; else steam curls.
export function coffeeMug(g, x, y, s = 1, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#e8e0d4'; rr(g, -20, -44, 40, 44, 7); g.fill();
  g.strokeStyle = '#e8e0d4'; g.lineWidth = 7; g.beginPath(); g.arc(22, -24, 11, -Math.PI / 2, Math.PI / 2); g.stroke();
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(6, -42, 12, 42);
  g.fillStyle = o.cold ? '#5a4030' : '#4a2a1a'; g.beginPath(); g.ellipse(0, -42, 18, 4, 0, 0, 7); g.fill();
  if (o.cold) { g.fillStyle = 'rgba(200,180,150,.35)'; g.beginPath(); g.ellipse(-4, -42, 9, 2, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(200,70,80,.5)'; g.fillRect(-14, -44, 7, 3); }
  else { const t = o.t || 0; g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; for (let i = 0; i < 2; i++) { g.beginPath(); for (let k = 0; k < 10; k++) { const yy = -50 - k * 6, xx = -6 + i * 12 + Math.sin(k * 0.8 + t * 3 + i) * 5; k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); } }
  g.restore();
}
// scattered toys along the floor line (amount 0..1 adds more): blocks, ball, a stuffed bunny, crayons
export function toys(g, y, amount = 1, seed = 1) {
  const r = rng(seed), n = Math.round(4 + 10 * amount), cols = ['#e0504a', '#3a6ea5', '#f2c21a', '#3fb950', '#f29ac0', '#8a5ad6'];
  for (let i = 0; i < n; i++) { const x = E.W * (-0.1 + r() * 1.2), yy = y + r() * 120, c = cols[i % cols.length], kind = i % 4, rot = (r() - 0.5) * 0.8;
    g.save(); g.translate(x, yy); g.rotate(rot);
    if (kind === 0) { rr(g, -16, -32, 32, 32, 4); g.fillStyle = c; g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-16, -32, 32, 6); }
    else if (kind === 1) { circle(g, 0, -18, 18, c); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(0, -18, 18, -2.4, -1.4); g.lineTo(0, -18); g.fill(); }
    else if (kind === 2) { circle(g, 0, -20, 18, '#d8cfc4'); g.fillStyle = '#d8cfc4'; g.beginPath(); g.ellipse(-7, -48, 5, 14, -0.2, 0, 7); g.ellipse(7, -48, 5, 14, 0.2, 0, 7); g.fill(); circle(g, 0, -4, 20, '#d8cfc4'); }
    else { seg(g, [[-22, -4], [22, -4]], 8, c); }
    g.restore(); }
}
// laundry basket with clothes heaped over the rim (overflow 0..1)
export function laundryBasket(g, x, y, s = 1, o = {}) {
  const ov = o.overflow ?? 1; g.save(); g.translate(x, y); g.scale(s, s);
  const cols = ['#c9d6e8', '#e8b4a0', '#f2efe8', '#9ab0d0', '#e0c27a'];
  for (let i = 0; i < 5 * ov; i++) { g.fillStyle = cols[i % 5]; g.beginPath(); g.ellipse(-50 + i * 24, -100 - (i % 2) * 18, 40, 22, (i - 2) * 0.3, 0, 7); g.fill(); }
  g.fillStyle = '#b89a72'; g.beginPath(); g.moveTo(-80, -96); g.lineTo(80, -96); g.lineTo(66, 0); g.lineTo(-66, 0); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 3; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(-80 + k * 3, -96 + k * 19); g.lineTo(80 - k * 3, -96 + k * 19); g.stroke(); }
  if (ov > 0.5) { g.fillStyle = '#e8b4a0'; g.beginPath(); g.moveTo(60, -100); g.quadraticCurveTo(110, -60, 96, 0); g.lineTo(80, 0); g.quadraticCurveTo(90, -60, 50, -90); g.fill(); }
  g.restore();
}
export function clothesPile(g, x, y, s = 1, seed = 2) { const r = rng(seed), cols = ['#c9d6e8', '#e8b4a0', '#f2efe8', '#9ab0d0']; for (let i = 0; i < 6; i++) { g.fillStyle = cols[i % 4]; g.beginPath(); g.ellipse(x + (r() - 0.5) * 110 * s, y - r() * 30 * s, (40 + r() * 30) * s, (14 + r() * 10) * s, (r() - 0.5) * 0.6, 0, 7); g.fill(); } }
// speech bubble of scribbled words that crumbles before it reaches the listener (k 0..1 = travel)
export function fadingWords(g, x0, y0, x1, y1, k, o = {}) {
  const x = lerp(x0, x1, k), y = lerp(y0, y1, k) - Math.sin(k * Math.PI) * 60, a = 1 - clamp((k - 0.55) / 0.4);
  if (a <= 0) return; g.save(); g.globalAlpha *= a; g.translate(x, y); const s = (o.s ?? 1) * (1 - 0.3 * k);
  g.scale(s, s); rr(g, -90, -40, 180, 80, 40); g.fillStyle = '#f4efe6'; g.fill();
  for (let i = 0; i < 3; i++) crayon(g, wavePts(-60, -14 + i * 14, 60 - i * 20, -14 + i * 14, 4, 4), { w: 5, color: '#6a5a6a', a: 0.8, seed: 30 + i });
  if (k > 0.55) for (let i = 0; i < 8; i++) circle(g, -80 + i * 22, 50 + (k - 0.55) * 200 * ((i % 3) + 1), 6, '#f4efe6');
  g.restore();
}
