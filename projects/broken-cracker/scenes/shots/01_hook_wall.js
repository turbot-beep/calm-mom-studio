// shots/01_hook_wall.js — s01–s09: the snap, the failed attempts, the wall.
import { wordTime } from '/engine/core.js';
import { E, V, registerShot, mood, layer, blurLayer, veil, ease, prog, key, clamp, lerp, shake, seg, circle, ring, rr, glow, alpha, shade, text, FONTS, S } from '/engine/core.js';
import { drawFigure, POSES, posesAt, breathe, bigFace } from '/engine/rig2d.js';
import * as FX from '/engine/fx2d.js';
import * as UI from '/engine/ui2d.js';
import { kitchen, kitchenGround, kitchenTable, plate } from '../sets/kitchen.js';
import { cracker, crumbs, crayon, frustration, CRACKER } from '../sets/props.js';
import { MOM, DAUGHTER } from '../cast.js';

const ink = () => S().ink;
// thick capsule hands for inserts (x,y = fingertips centre, dir = which side the arm comes from)
export function kidHand(g, x, y, s, side, sleeve, rimC) {
  const ax = x + side * 420 * s, ay = y + 520 * s;
  if (rimC) { seg(g, [[x - side * 4, y - 5], [ax - side * 4, ay - 5]], 74 * s, rimC); circle(g, x - side * 4, y - 5, 46 * s, rimC); }
  seg(g, [[x, y], [ax, ay]], 70 * s, ink()); circle(g, x, y, 44 * s, ink());
  for (let i = 0; i < 3; i++) seg(g, [[x - side * 10 * s, y - 28 * s + i * 22 * s], [x - side * 46 * s, y - 34 * s + i * 22 * s]], 18 * s, ink());
  seg(g, [[x + side * 160 * s, y + 200 * s], [ax, ay]], 96 * s, sleeve);
}
export function titleTop(g, t, str, a = 1) { // on-screen title line in the upper safe area
  const k = ease.out(prog(t, 0, 0.35)) * a; if (k <= 0) return;
  g.save(); g.globalAlpha *= k; g.translate(E.W / 2, E.H * 0.17); const s = 0.92 + 0.08 * k; g.scale(s, s);
  const lines = Array.isArray(str) ? str : [str];
  lines.forEach((ln, i) => text(g, ln, 0, i * V(70, 84), { size: V(56, 70), color: i === lines.length - 1 ? S().ui.gold : S().ui.cream, glow: 22, glowColor: 'rgba(255,170,90,.55)', font: FONTS.title, weight: 700, align: 'center' }));
  g.restore();
}

// ---- s01 — the snap (insert) ----
registerShot('s01', { draw(g, t, info) {
  const snap = 1.0, frozen = t > 1.9; const tt = frozen ? 1.9 : t;
  const cam = { z: 1.0 + 0.18 * ease.inOut(Math.min(t, 2.4) / 2.4), y: -40 };
  blurLayer(g, 14, (g) => kitchen(g, t, { z: 1.8, y: -260, x: 80 })); veil(g, '#150c12', 0.3);
  const M = mood('interiorWarm');
  layer(g, cam, 1, (g) => {
    const cx = E.W / 2, cy = E.H * 0.47, sz = V(300, 360);
    const k = ease.out(prog(tt, snap, snap + 0.5));
    const gap = k * sz * 0.22, tilt = k * 0.28;
    const [sx, sy] = t > snap && t < snap + 0.35 ? shake(t, 10, 30) : [0, 0];
    g.save(); g.translate(sx, sy);
    glow(g, cx, cy, sz * 1.4, M.key, 0.25);
    if (t < snap) cracker(g, cx, cy, sz, { part: 'whole' });
    else { g.save(); g.translate(cx - gap, cy); g.rotate(-tilt); cracker(g, 0, 0, sz, { part: 'L' }); g.restore();
           g.save(); g.translate(cx + gap, cy + gap * 0.2); g.rotate(tilt); cracker(g, 0, 0, sz, { part: 'R' }); g.restore();
           crumbs(g, cx, cy - sz * 0.2, Math.min(tt - snap, 0.9), V(1.4, 1.6), 5); }
    // little hands on both sides gripping
    kidHand(g, cx - sz * 0.5 - gap - 10, cy + sz * 0.1 + Math.sin(tilt) * 40, V(1, 1.1), -1, DAUGHTER.color, M.rim);
    kidHand(g, cx + sz * 0.5 + gap + 10, cy + sz * 0.1 + Math.sin(tilt) * 40, V(1, 1.1), 1, DAUGHTER.color, M.rim);
    g.restore();
    if (t > snap && t < snap + 0.6) FX.rings(g, cx, cy - sz * 0.2, t - snap, { count: 2, r0: 30, r1: 300, speed: 2.2, color: '#fff3e0', a: 0.7 * (1 - prog(t, snap, snap + 0.6)) });
  });
  FX.dust(g, tt, { count: 40, color: '#ffe2bd', a: 0.3 });
  if (frozen) { veil(g, '#9fb4ff', 0.12 * prog(t, 1.9, 2.1), 'multiply'); FX.drops(g, 0.5, { count: 20, color: '#d8e4ff', rMax: 5, drift: 0 }); }
} });

// ---- s02 — daughter's smile drains (freeze) ----
registerShot('s02', { draw(g, t, info) {
  blurLayer(g, 16, (g) => kitchen(g, 0, { z: 1.7, x: 200, y: -300 })); veil(g, '#101428', 0.45);
  const M = mood('interiorWarm'), r = V(300, 330) * (1 + 0.04 * t);
  const expr = t < 0.35 ? 'happy' : t < 0.8 ? 'surprised' : 'sad';
  bigFace(g, E.W / 2, E.H * 0.55, r, { outfit: DAUGHTER, expr, look: [0, 0.4], rimColor: M.rim, rimSide: -1, tilt: -0.04 });
  if (t > 0.8) { const w = Math.sin(t * 30) * 2; ring(g, E.W / 2, E.H * 0.55 + r * 0.42, 0, 0, '#0000'); seg(g, [[E.W / 2 - 40 + w, E.H * 0.55 + r * 0.48], [E.W / 2 + 40 - w, E.H * 0.55 + r * 0.48]], 0, '#0000'); }
  FX.drops(g, 0.4, { count: 30, color: '#d8e4ff', rMax: 6, drift: 0 });
  veil(g, '#8aa0ff', 0.1, 'multiply');
  titleTop(g, t, ['IT WAS NEVER', 'JUST THE CRACKER.']);
} });

// ---- s03 — mom exhausted ----
registerShot('s03', { draw(g, t, info) {
  blurLayer(g, 16, (g) => kitchen(g, t, { z: 1.7, x: -220, y: -300 })); veil(g, '#150c12', 0.4);
  const M = mood('interiorWarm'), r = V(300, 330) * (1 + 0.05 * t);
  bigFace(g, E.W / 2 + 10 * t, E.H * 0.57, r, { outfit: MOM, expr: t < 0.7 ? 'sleepy' : 'worried', look: [0.3, 0.3], rimColor: M.rim, rimSide: 1, tilt: 0.05 });
  FX.dust(g, t, { count: 30, color: '#ffe2bd', a: 0.25 });
  titleTop(g, t + 1, ['IT WAS NEVER', 'JUST THE CRACKER.'], 1 - prog(t, info.dur - 0.25, info.dur));
} });

// ---- shared two-shot for the three attempts (match cuts: identical framing) ----
function attempts(g, t, info, o) {
  const cam = { z: 1.22 + 0.04 * ease.inOut(t / info.dur), x: -10 + 20 * ease.inOut(t / info.dur), y: V(-60, 90) };
  const { GY, M } = kitchen(g, t, cam, { mood: o.mood });
  const s = V(1.7, 2.3), rim = { color: M.rim, dir: [0, -1], w: 4.5 };
  const mx = E.W / 2 - V(220, 190), kx = E.W / 2 + V(190, 200);
  layer(g, cam, 1, (g) => {
    kitchenTable(g, kx + 160 * s * 0.72, GY, s * 0.72, { w: 260 });
    drawFigure(g, { x: mx, y: GY, s, facing: 1, outfit: MOM, pose: breathe(o.momPose(t), t, 1, 1), expr: o.momExpr(t), rim, blink: (t % 3.4) > 3.3, prop: o.prop });
    const sob = Math.abs(Math.sin(t * 7)) * 4;
    const kp = breathe(o.kidPose ? o.kidPose(t) : POSES.sad, t, 1.6, 3); kp.head = [kp.head[0], kp.head[1] + sob]; kp.sh = [kp.sh[0], kp.sh[1] + sob * 0.5];
    drawFigure(g, { x: kx, y: GY, s, facing: -1, outfit: DAUGHTER, pose: kp, expr: 'cry', rim });
    const [hx, hy] = [kx - 8 * s * 0.72, GY - 200 * s * 0.72];
    FX.rings(g, hx, hy, t, { count: 2, r0: 30, r1: 70 + o.loud * 60, speed: 1.6 + o.loud, color: '#bcd0ff', a: 0.35 + o.loud * 0.15 });
    // frustration marks accumulate over mom's head
    const head = [mx + 6 * s, GY - 250 * s];
    for (let i = 0; i < o.marks; i++) frustration(g, head[0] - 50 + i * 60, head[1] - 30 - (i % 2) * 40, t, i < o.marks - 1 ? -1 : 0.4, 1.1, 10 + i);
    o.extra?.(g, t, { mx, kx, GY, s, M });
  });
  FX.dust(g, t, { count: 30, color: '#ffe2bd', a: 0.25 });
  // blurred foreground: chair back
  blurLayer(g, 10, (g) => { seg(g, [[E.W * 0.06, E.H * 1.1], [E.W * 0.1, E.H * 0.74], [E.W * 0.28, E.H * 0.74]], 40, '#0b080c'); }, cam, 1.6);
}
registerShot('s04', { draw(g, t, info) { attempts(g, t, info, { marks: 1, loud: 0.2,
  momPose: (t) => posesAt(t, [[0, 'talk'], [0.6, 'explain'], [1.3, 'talk']]), momExpr: (t) => 'worried' }); } });
registerShot('s05', { draw(g, t, info) { attempts(g, t, info, { marks: 2, loud: 0.5,
  momPose: (t) => { const p = { ...POSES.wave }; const w = Math.sin(t * 9) * 10; p.hF = [p.hF[0] + w, p.hF[1]]; return p; }, momExpr: (t) => 'smile',
  extra: (g, t, c) => { // toy duck in the waving hand
    const hx = c.mx + (36 + Math.sin(t * 9) * 10) * c.s, hy = c.GY - 246 * c.s; g.fillStyle = '#ffd23a';
    g.beginPath(); g.ellipse(hx + 10, hy - 4, 26, 18, 0, 0, 7); g.fill(); circle(g, hx + 30, hy - 26, 13, '#ffd23a');
    g.fillStyle = '#ff8a2a'; g.beginPath(); g.moveTo(hx + 41, hy - 28); g.lineTo(hx + 54, hy - 24); g.lineTo(hx + 41, hy - 20); g.fill(); circle(g, hx + 33, hy - 30, 2.5, '#111'); } }); } });
registerShot('s06', { draw(g, t, info) { attempts(g, t, info, { marks: 3, loud: 1, mood: 'interiorWarm',
  momPose: (t) => posesAt(t, [[0, 'stand'], [0.3, 'shrug']]), momExpr: (t) => t < 1.2 ? 'smile' : 'nervous',
  extra: (g, t, c) => { const yt = (wordTime("you're", info.shot.start) ?? info.shot.start + 1.0) - info.shot.start; const a = ease.outBack(prog(t, yt - 0.1, yt + 0.2)) * (1 - prog(t, info.dur - 0.3, info.dur)); if (a <= 0) return;
    g.save(); const bx = c.mx + 150, by = c.GY - 660 * (c.s / 1.9); g.translate(bx, by); g.scale(a, a);
    UI.bubble(g, 0, 0, { w: 300, h: 100, dots: false, str: null }); text(g, "YOU'RE FINE.", 0, 2, { size: 46, color: '#2a1a1e', font: FONTS.title, weight: 700, align: 'center' }); g.restore(); } }); } });

// ---- s07 — the wall: wide, cool, pull back, gap widens ----
registerShot('s07', { draw(g, t, info) {
  const p = ease.inOut(t / info.dur); const cam = { z: 1.12 - 0.14 * p, y: V(-60, -120), x: 0 };
  const { GY, M } = kitchen(g, t, cam, { mood: 'interiorCool', lamp: 0.6 });
  const s = V(1.25, 1.35), rim = { color: M.rim, dir: [0, -1], w: 4 };
  const mx = E.W / 2 - V(150, 150) - 60 * p, kx = E.W / 2 + V(240, 230) + 30 * p;
  layer(g, cam, 1, (g) => {
    const tb = kitchenTable(g, kx + 120, GY, s * 0.8, { w: 300 }); plate(g, kx + 140, tb.top, s * 0.8);
    const hold = { ...POSES.holdFront, hF: [40, -150], hB: [34, -144] };
    drawFigure(g, { x: mx, y: GY, s, facing: 1, outfit: MOM, pose: breathe(hold, t, 0.6, 1), expr: 'sad', rim, blink: (t % 3.4) > 3.3 });
    cracker(g, mx + 40 * s, GY - 156 * s, 26 * s, { part: 'L', rot: -0.3 }); cracker(g, mx + 62 * s, GY - 150 * s, 26 * s, { part: 'R', rot: 0.3 });
    const sob = Math.abs(Math.sin(t * 7)) * 4; const kp = breathe(POSES.sad, t, 1.6, 3); kp.head = [kp.head[0], kp.head[1] + sob];
    drawFigure(g, { x: kx, y: GY, s, facing: -1, outfit: DAUGHTER, pose: kp, expr: 'cry', rim });
    FX.rings(g, kx - 8, GY - 150 * s, t, { count: 3, r0: 30, r1: 160, speed: 1.6, color: '#bcd0ff', a: 0.4 });
  });
  FX.dust(g, t, { count: 30, color: '#cfd8ff', a: 0.2 });
  FX.fog(g, GY - 200, 300, M.fog, 0.15);
} });

// ---- s08 — insert: mom's hands holding the two halves ----
registerShot('s08', { draw(g, t, info) {
  blurLayer(g, 16, (g) => kitchen(g, t, { z: 1.8, y: -200 }, { mood: 'interiorCool', lamp: 0.6 })); veil(g, '#0c1020', 0.4);
  const M = mood('interiorCool'), cam = { z: 1 + 0.08 * ease.inOut(t / info.dur) };
  layer(g, cam, 1, (g) => {
    const cy = E.H * 0.5, sz = V(220, 250), apart = V(170, 160) + 10 * t;
    for (const sd of [-1, 1]) { const x = E.W / 2 + sd * apart; g.save(); g.translate(x, cy); g.rotate(sd * 0.2); cracker(g, 0, 0, sz, { part: sd < 0 ? 'L' : 'R' }); g.restore();
      // adult hand: thumb over the front, arm from bottom corner
      const hx = x + sd * sz * 0.35, hy = cy + sz * 0.3; seg(g, [[hx, hy], [hx + sd * 300, E.H + 100]], 90, ink()); circle(g, hx, hy, 58, ink());
      seg(g, [[hx + sd * 200, hy + 330], [hx + sd * 300, E.H + 100]], 120, MOM.color);
      seg(g, [[hx - sd * 20, hy - 30], [hx - sd * 70, hy - 70]], 26, ink());
      seg(g, [[hx + sd * 40, hy - 40], [hx + sd * 60, hy - 50]], 6, alpha(M.rim, 0.8)); }
  });
  FX.dust(g, t, { count: 24, color: '#cfd8ff', a: 0.2 });
} });

// ---- s09 — bigFace daughter wailing, rings grow, shake ----
registerShot('s09', { draw(g, t, info) {
  blurLayer(g, 16, (g) => kitchen(g, t, { z: 1.7, x: 200, y: -300 }, { mood: 'interiorCool' })); veil(g, '#0c1020', 0.4);
  const M = mood('interiorCool'), k = prog(t, 0, info.dur), r = V(300, 340) * (1 + 0.06 * k);
  const [sx, sy] = shake(t, 3 + 9 * k, 6); g.save(); g.translate(sx, sy);
  const cy = E.H * 0.56;
  for (let i = 0; i < 4; i++) FX.rings(g, E.W / 2, cy + r * 0.4, t + i * 0.25, { count: 1, r0: r * 0.6, r1: r * (1.6 + k * 1.2), speed: 0.9 + k, color: '#bcd0ff', a: 0.2 + 0.25 * k, w: 3 + 4 * k });
  bigFace(g, E.W / 2, cy, r, { outfit: DAUGHTER, expr: 'cry', rimColor: M.rim, rimSide: -1, tilt: Math.sin(t * 6) * 0.03 });
  // open wailing mouth over the frown
  g.fillStyle = '#2a0e14'; g.beginPath(); g.ellipse(E.W / 2, cy + r * 0.42, r * (0.16 + 0.04 * Math.abs(Math.sin(t * 8))), r * (0.12 + 0.06 * k), 0, 0, 7); g.fill();
  g.restore();
} });
