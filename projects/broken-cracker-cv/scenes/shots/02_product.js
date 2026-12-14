// shots/02_product.js — conversion version, c18–c25: recurring struggles (desire) → product reveal → CTA
import { E, V, registerShot, layer, blurLayer, veil, ease, prog, clamp, lerp, shake, rr, circle, glow, alpha, text, FONTS, S, wordTime, linGrad } from '/engine/core.js';
import { drawFigure, bigFace } from '/engine/rig2d.js';
import * as FX from '/engine/fx2d.js';
import { kitchen } from '/library/sets/kitchen.js';
import { bedroom, bathroom, hallway } from '/library/sets/rooms.js';
import { crayon, wavePts, hug } from '/library/props.js';
import { ACT, act, sob, exprAt } from '/library/acting.js';
import { stressGrade, warmGrade, tempMood } from '/library/color.js';
import { titleTop, pill } from '/library/text.js';
import { tablet, samplePage, cheatSheet, fridgeCard, fridgeDoor, countUp, drawCover } from '/library/product.js';
import { MOM, DAUGHTER } from '../cast.js';
const at = (word, info, fb) => { const w = wordTime(word, info.shot.start - 0.3); return w == null ? fb : w - info.shot.start; };

// matched vignette framing (parallelism): mom left, child right, same scale, same quick push + shake
function vignette(g, t, info, room, o) {
  const cam = { z: 1.25 + 0.12 * ease.out(t / info.dur), y: 100 }; const [sx, sy] = shake(t, 3, 4); g.save(); g.translate(sx, sy);
  const r = room(g, t, cam, { temp: 0.25 }); const s = V(1.6, 2.0), rim = { color: r.M.rim, dir: [0, -1], w: 4.5 };
  layer(g, cam, 1, (g) => { o.draw(g, { ...r, s, rim, mx: E.W / 2 - V(220, 200), kx: E.W / 2 + V(120, 110) }); });
  g.restore(); stressGrade(g, 0.4); titleTop(g, t - 0.05, o.label, 1 - prog(t, info.dur - 0.15, info.dur), E.H * 0.13);
}
registerShot('c18', { draw(g, t, info) { vignette(g, t, info, bedroom, { label: 'BEDTIME?', draw: (g, c) => {
  drawFigure(g, { x: c.mx, y: c.GY, s: c.s, facing: 1, outfit: MOM, pose: act(t, [[0, 'slump']]), expr: 'exhausted', rim: c.rim });
  const j = Math.abs(Math.sin(t * 6)) * 60; drawFigure(g, { x: c.kx + 40, y: c.GY - 70 - j, s: c.s, facing: -1, outfit: DAUGHTER, pose: ACT.jump, expr: 'angry', rim: c.rim, shadow: false }); } }); } });
registerShot('c19', { draw(g, t, info) { vignette(g, t, info, bathroom, { label: 'BATH TIME?', draw: (g, c) => {
  drawFigure(g, { x: c.mx - 40, y: c.GY, s: c.s, facing: 1, outfit: MOM, pose: ACT.kneel, expr: 'overwhelmed', rim: c.rim });
  drawFigure(g, { x: E.W / 2 + 40, y: c.GY - 40, s: c.s, facing: -1, outfit: { ...DAUGHTER, top: 'none' }, pose: sob(ACT.handsOnHead, t), expr: 'cry', rim: c.rim, shadow: false }); c.tub(g, 1); } }); } });
registerShot('c20', { draw(g, t, info) { vignette(g, t, info, hallway, { label: 'THE NEXT MELTDOWN?', draw: (g, c) => {
  drawFigure(g, { x: c.mx, y: c.GY, s: c.s, facing: 1, outfit: MOM, pose: act(t, [[0, 'explain'], [0.5, 'facepalm', 0.4]]), expr: 'exhausted', rim: c.rim });
  drawFigure(g, { x: c.kx, y: c.GY, s: c.s, facing: -1, outfit: DAUGHTER, pose: sob(ACT.kidFloor, t, 1.5), expr: 'cry', rim: c.rim }); } }); } });
// c21 — "What do you say when you don't know what to say?": uncertainty, an empty bubble
registerShot('c21', { draw(g, t, info) {
  blurLayer(g, 16, (g) => kitchen(g, t, { z: 1.7, x: -220, y: -200 }, { temp: 0.3, clutter: 1 })); veil(g, '#120c14', 0.4);
  const M = tempMood(0.3), r = V(290, 320), cx = E.W / 2 - 40, cy = E.H * 0.6;
  bigFace(g, cx, cy, r, { outfit: MOM, expr: 'uncertain', rimColor: M.rim, rimSide: 1, tilt: 0.04 + 0.02 * Math.sin(t) });
  const a = ease.outBack(prog(t, 0.6, 1.0)); if (a > 0) { g.save(); g.translate(cx + r * 0.75, cy - r * 1.25); g.scale(a, a); rr(g, -120, -60, 240, 120, 60); g.fillStyle = '#f4efe6'; g.fill();
    for (let i = 0; i < 3; i++) circle(g, -50 + i * 50, 0, 12 * (0.6 + 0.4 * Math.abs(Math.sin(t * 3 - i * 0.6))), '#6a5a6a'); g.restore(); }
  stressGrade(g, 0.3);
} });
// product background: warm cream-to-coral glow, crayon strokes
function productBg(g, t) { g.fillStyle = linGrad(g, 0, 0, 0, E.H, ['#2a1620', '#5a2a30', '#a0504a']); g.fillRect(-E.W, -E.H, E.W * 3, E.H * 3); glow(g, E.W / 2, E.H * 0.45, E.W * 0.9, '#ffb27a', 0.35);
  for (let i = 0; i < 6; i++) crayon(g, wavePts(-50, E.H * (0.08 + i * 0.16), E.W + 50, E.H * (0.1 + i * 0.16), 12, 2), { w: 18, color: ['#ff9a7a', '#ffd98a', '#f7a6c4'][i % 3], a: 0.18, seed: 90 + i }); FX.dust(g, t, { count: 40, color: '#ffe2bd', a: 0.35 }); }
// c22 — "That's why we created The Calm Mom Cheat Code.": the digital guide pops in on its name
registerShot('c22', { draw(g, t, info) {
  productBg(g, t); const nt = at('calm', info, 0.8); tablet(g, E.W / 2, E.H * 0.47, V(420, 520), prog(t, nt - 0.3, nt + 0.25), t);
  if (t > nt) FX.rings(g, E.W / 2, E.H * 0.47, t - nt, { count: 2, r0: 200, r1: 700, speed: 1.2, color: '#ffe0c0', a: 0.4 * (1 - prog(t, nt, nt + 1.2)) });
} });
// c23 — "Seventy-three phrase swaps": count-up + sample pages fanning
registerShot('c23', { draw(g, t, info) {
  productBg(g, t); const k = prog(t, 0, Math.min(1.4, info.dur * 0.6));
  for (let i = 0; i < 3; i++) { const a = ease.outBack(prog(t, 0.4 + i * 0.25, 0.8 + i * 0.25)); if (a <= 0) continue; g.save(); g.translate(E.W / 2 + (i - 1) * 190 * a, E.H * 0.6); g.rotate((i - 1) * 0.16 * a); g.scale(0.8 * a, 0.8 * a); samplePage(g, -200, -260, 400, { legible: i === 1 }); g.restore(); }
  countUp(g, E.W / 2, E.H * 0.2, k);
} });
// c24 — "for those moments when words fail you.": the featured swap legible, cheat sheet + fridge cards
registerShot('c24', { draw(g, t, info) {
  const half = info.dur * 0.5;
  if (t < half) { productBg(g, t); const cam = { z: 1.05 + 0.08 * ease.inOut(t / half) }; layer(g, cam, 1, (g) => samplePage(g, E.W / 2 - V(330, 380), E.H * 0.18, V(660, 760))); return; }
  const tt = t - half; fridgeDoor(g, tt); const cam = { z: 1 + 0.04 * tt };
  layer(g, cam, 1, (g) => { g.save(); g.translate(E.W * 0.06, E.H * 0.12); g.rotate(-0.03); cheatSheet(g, 0, 0, V(420, 560)); g.restore();
    ['#ff7a5c', '#7fae8e', '#f2b84a', '#e0607a'].forEach((c, i) => { const a = ease.outBack(prog(tt, i * 0.15, i * 0.15 + 0.3)); if (a > 0) { g.save(); g.translate(E.W * (0.3 + (i % 2) * 0.38), E.H * (0.47 + Math.floor(i / 2) * 0.13)); g.scale(a, a); fridgeCard(g, 0, 0, V(240, 300), tt, c, i); g.restore(); } }); });
  veil(g, '#ffb070', 0.08, 'soft-light');
} });
// c25 — CTA: "Grab yours through the link in our bio."  THE CALM MOM CHEAT CODE — LINK IN BIO
registerShot('c25', { draw(g, t, info) {
  productBg(g, t); tablet(g, E.W / 2, E.H * 0.48, V(360, 430), 1, t);
  const ui = S().ui, a1 = ease.out(prog(t, 0.1, 0.5));
  text(g, 'THE CALM MOM', E.W / 2, E.H * 0.1, { size: V(66, 80), color: ui.cream, glow: 22, glowColor: 'rgba(255,170,90,.55)', font: FONTS.title, weight: 700, align: 'center', alpha: a1 });
  text(g, 'CHEAT CODE', E.W / 2, E.H * 0.1 + V(76, 92), { size: V(76, 96), color: ui.gold, glow: 26, glowColor: 'rgba(255,170,90,.6)', font: FONTS.title, weight: 700, align: 'center', alpha: a1 });
  const pa = ease.out(prog(t, at('link', info, 0.8) - 0.2, at('link', info, 0.8) + 0.2)); pill(g, 'LINK IN BIO', E.W / 2, E.H * 0.83, pa, { w: V(380, 460), h: 90, size: V(42, 48), color: '#ffd98a' });
  if (pa >= 1) { const b = 1 + 0.04 * Math.sin(t * 5); g.save(); g.globalAlpha *= 0.4; g.translate(E.W / 2, E.H * 0.83); g.scale(b * 1.06, b * 1.12); rr(g, -V(190, 230), -45, V(380, 460), 90, 45); g.strokeStyle = '#ffd0b8'; g.lineWidth = 4; g.stroke(); g.restore(); }
} });
