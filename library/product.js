// library/product.js — The Calm Mom Cheat Code product presets (digital guide, sample pages, cheat sheet, fridge cards).
// Mockups drawn in code: swap in real artwork later by editing COVER / drawCover only.
import { E, V, rr, seg, circle, glow, alpha, shade, text, FONTS, ease, prog, clamp, lerp } from '/engine/core.js';
import { crayon, wavePts, heartPts } from './props.js';

export const PRODUCT = { title: ['THE CALM MOM', 'CHEAT CODE'], count: 73, sub: 'PHRASE SWAPS',
  // featured swap: the line demonstrated in the episode (keep legible); other rows render as placeholder lines
  swap: { from: "You're fine.", to: "That's disappointing. I'm right here." } };
const C = { paper: '#fbf3e6', ink: '#2a1a1e', coral: '#ff7a5c', gold: '#f2b84a', rose: '#e0607a', sage: '#7fae8e' };

export function drawCover(g, x, y, w, h) {   // the guide's cover, top-left at x,y
  rr(g, x, y, w, h, w * 0.04); g.fillStyle = C.paper; g.fill();
  g.save(); g.beginPath(); rr(g, x, y, w, h, w * 0.04); g.clip();
  g.fillStyle = alpha(C.coral, 0.9); g.beginPath(); g.ellipse(x + w * 0.5, y + h * 1.05, w * 0.9, h * 0.42, 0, 0, 7); g.fill();
  crayon(g, wavePts(x + w * 0.1, y + h * 0.12, x + w * 0.9, y + h * 0.12, 5, 3), { w: w * 0.02, color: C.gold, seed: 2 });
  g.restore();
  text(g, PRODUCT.title[0], x + w / 2, y + h * 0.27, { size: w * 0.11, color: C.ink, font: FONTS.title, weight: 700, align: 'center' });
  text(g, PRODUCT.title[1], x + w / 2, y + h * 0.39, { size: w * 0.14, color: C.coral, font: FONTS.title, weight: 700, align: 'center' });
  text(g, `${PRODUCT.count} ${PRODUCT.sub}`, x + w / 2, y + h * 0.5, { size: w * 0.065, color: C.ink, font: FONTS.ui, weight: 900, align: 'center' });
  // mom + child line art (kneeling hug) in a heart
  crayon(g, heartPts(x + w / 2, y + h * 0.7, w * 0.012), { w: w * 0.018, color: C.paper, seed: 6 });
}
// tablet showing the cover (the "digital guide"); a = 0..1 pop-in
export function tablet(g, cx, cy, w, a = 1, t = 0) {
  if (a <= 0) return; const h = w * 1.33; g.save(); g.translate(cx, cy); const s = 0.85 + 0.15 * ease.outBack(a); g.scale(s, s); g.rotate(-0.04 + Math.sin(t * 0.8) * 0.01); g.globalAlpha *= clamp(a * 1.5);
  glow(g, 0, 0, w * 1.2, '#ffb27a', 0.35);
  rr(g, -w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 34); g.fillStyle = '#16121a'; g.fill();
  drawCover(g, -w / 2, -h / 2, w, h); g.restore();
}
// sample page with phrase-swap rows; row 0 is the legible featured swap
export function samplePage(g, x, y, w, o = {}) {
  const h = w * 1.3; rr(g, x, y, w, h, 12); g.fillStyle = C.paper; g.fill(); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x, y, 10, h);
  text(g, o.heading || 'WHEN THEY MELT DOWN', x + w / 2, y + h * 0.08, { size: w * 0.06, color: C.coral, font: FONTS.title, weight: 700, align: 'center' });
  // o.tall: the legible first row gets double height so its five text lines never overlap (parenting runtime)
  const rows = 4, unitH = (h * 0.82) / (o.tall ? rows + 1 : rows);
  for (let i = 0; i < rows; i++) { const tall = o.tall && i === 0, rh = tall ? unitH * 2 : unitH, ry = y + h * 0.15 + (i && o.tall ? i + 1 : i) * unitH;
    rr(g, x + w * 0.06, ry, w * 0.88, rh * 0.86, 10); g.fillStyle = i === 0 ? '#fff' : alpha('#ffffff', 0.6); g.fill();
    if (i === 0 && o.legible !== false) { text(g, 'INSTEAD OF', x + w * 0.1, ry + rh * 0.16, { size: w * 0.042, color: '#9a8a8a', font: FONTS.ui, weight: 900, align: 'left' });
      text(g, `"${PRODUCT.swap.from}"`, x + w * 0.1, ry + rh * 0.32, { size: w * 0.068, color: '#b0505a', font: FONTS.ui, weight: 900, align: 'left' });
      text(g, 'TRY', x + w * 0.1, ry + rh * 0.52, { size: w * 0.042, color: '#9a8a8a', font: FONTS.ui, weight: 900, align: 'left' });
      text(g, `"That's disappointing.`, x + w * 0.1, ry + rh * 0.66, { size: w * 0.068, color: '#3a7a5a', font: FONTS.ui, weight: 900, align: 'left' });
      text(g, `I'm right here."`, x + w * 0.1, ry + rh * 0.79, { size: w * 0.068, color: '#3a7a5a', font: FONTS.ui, weight: 900, align: 'left' }); }
    else { seg(g, [[x + w * 0.12, ry + rh * 0.3], [x + w * 0.6, ry + rh * 0.3]], 7, '#e2c8c0'); seg(g, [[x + w * 0.12, ry + rh * 0.58], [x + w * 0.82, ry + rh * 0.58]], 7, '#c8dccf'); } }
}
// one-page cheat sheet (grid of short placeholder swaps)
export function cheatSheet(g, x, y, w) {
  const h = w * 1.3; rr(g, x, y, w, h, 10); g.fillStyle = '#fff8ee'; g.fill();
  text(g, 'CHEAT SHEET', x + w / 2, y + h * 0.08, { size: w * 0.08, color: C.ink, font: FONTS.title, weight: 700, align: 'center' });
  for (let r = 0; r < 8; r++) for (let c = 0; c < 2; c++) { const xx = x + w * (0.08 + c * 0.47), yy = y + h * (0.17 + r * 0.1);
    circle(g, xx + 8, yy, 6, [C.coral, C.sage, C.gold, C.rose][(r + c) % 4]); seg(g, [[xx + 22, yy], [xx + w * 0.36, yy]], 6, '#d8c8c0'); }
}
// fridge card with a magnet, gently swinging
export function fridgeCard(g, x, y, w, t = 0, color = C.coral, i = 0) {
  g.save(); g.translate(x, y); g.rotate(Math.sin(t * 1.5 + i) * 0.03 + (i % 2 ? 0.05 : -0.05));
  rr(g, -w / 2, 0, w, w * 0.62, 8); g.fillStyle = C.paper; g.fill(); g.fillStyle = color; g.fillRect(-w / 2, 0, w, w * 0.12);
  seg(g, [[-w * 0.36, w * 0.3], [w * 0.3, w * 0.3]], 6, '#d8c8c0'); seg(g, [[-w * 0.36, w * 0.45], [w * 0.16, w * 0.45]], 6, '#c8dccf');
  circle(g, 0, 2, w * 0.07, shade(color, -0.2)); g.restore();
}
// fridge door background for the fridge-cards shot
export function fridgeDoor(g, t) {
  g.fillStyle = '#d8dde2'; g.fillRect(-E.W, -E.H, E.W * 3, E.H * 3); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(E.W * 0.86, -E.H, 24, E.H * 3);
  glow(g, E.W * 0.3, E.H * 0.2, E.W, '#fff4e0', 0.25);
}
// animated count-up "73 PHRASE SWAPS" (k 0..1)
export function countUp(g, cx, cy, k, size = V(150, 190)) {
  const n = Math.round(PRODUCT.count * ease.out(clamp(k))); const pop = 1 + 0.08 * Math.sin(clamp(k) * Math.PI);
  g.save(); g.translate(cx, cy); g.scale(pop, pop);
  text(g, String(n), 0, 0, { size, color: C.gold, font: FONTS.ui, weight: 900, align: 'center', glow: 24, glowColor: 'rgba(255,180,90,.6)' });
  text(g, PRODUCT.sub, 0, size * 0.62, { size: size * 0.28, color: '#fbf3e6', font: FONTS.title, weight: 700, align: 'center' });
  g.restore();
}
