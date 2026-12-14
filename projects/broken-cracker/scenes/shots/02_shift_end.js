// shots/02_shift_end.js — s10–s20: the belief shift, kneeling, connection, the hug, the end card.
import { E, V, registerShot, mood, layer, blurLayer, veil, ease, prog, key, clamp, lerp, shake, seg, circle, ring, rr, glow, alpha, shade, text, FONTS, S, talkAmount, linGrad } from '/engine/core.js';
import { drawFigure, POSES, posesAt, breathe, bigFace, blendPose } from '/engine/rig2d.js';
import * as FX from '/engine/fx2d.js';
import { kitchen, kitchenGround, kitchenTable, plate } from '../sets/kitchen.js';
import { bigworld } from '../sets/bigworld.js';
import { cracker, crayon, wavePts, heartPts, warmBloom, hug, scribblePts } from '../sets/props.js';
import { titleTop } from './01_hook_wall.js';
import { MOM, DAUGHTER } from '../cast.js';

// ---- s10 — camera drops to toddler eye level; the cracker grows to fill the frame ----
registerShot('s10', { draw(g, t, info) {
  const p = ease.inOut(prog(t, 0, info.dur)); const GY = kitchenGround();
  const cam = { z: 1.3 + 0.5 * p, y: lerp(-200, 120, p) };
  const { M } = kitchen(g, t, { ...cam, z: 1.3 }, { mood: 'interiorWarm', lamp: 0.8 });
  veil(g, '#1a1020', 0.25 * p);
  layer(g, { z: 1 }, 1, (g) => {
    const cy = lerp(E.H * 0.62, E.H * 0.52, p), sz = lerp(V(160, 180), V(900, 1000), ease.in(prog(t, 0.3, info.dur)));
    // table edge at the child's eye line
    g.fillStyle = '#2a1c1e'; g.fillRect(-E.W, cy + sz * 0.25, E.W * 3, 40 + sz * 0.1); g.fillStyle = 'rgba(255,214,160,.3)'; g.fillRect(-E.W, cy + sz * 0.25, E.W * 3, 4);
    glow(g, E.W / 2, cy, sz * 1.2, M.key, 0.25);
    g.save(); g.translate(E.W / 2 - sz * 0.1, cy); g.rotate(-0.12); cracker(g, 0, 0, sz, { part: 'L' }); g.restore();
    g.save(); g.translate(E.W / 2 + sz * 0.12, cy + sz * 0.04); g.rotate(0.14); cracker(g, 0, 0, sz, { part: 'R' }); g.restore();
  });
  FX.dust(g, t, { count: 40, color: '#ffe2bd', a: 0.3 });
} });

// ---- s11 — tiny daughter before the canyon; a huge crayon storm of feeling rises ----
registerShot('s11', { draw(g, t, info) {
  const p = ease.inOut(t / info.dur); const cam = { z: 1.05 - 0.05 * p, y: -40 * p };
  const { GY, M } = bigworld(g, t, cam);
  layer(g, cam, 0.8, (g) => { // the feeling: a towering crayon cloud swirling up from the crack
    const k = ease.out(prog(t, 0.5, 3.2)), cx = E.W / 2;
    for (let i = 0; i < 6; i++) { const r = (120 + i * 70) * k, cy = GY - 200 - i * 170 * k; crayon(g, scribblePts(cx + Math.sin(t + i) * 30, cy, r, 2, 40 + i), { w: 22, color: ['#6f7ad8', '#8a6ad0', '#5a8ad8'][i % 3], a: 0.55, p: k, seed: 50 + i }); }
  });
  layer(g, cam, 1, (g) => {
    const s = V(0.9, 1.0), x = E.W / 2 - V(260, 200);
    drawFigure(g, { x, y: GY, s, facing: 1, outfit: DAUGHTER, pose: breathe(POSES.sad, t, 1.4, 3), expr: t < 1 ? 'sad' : 'awe', look: [0.5, -1], rim: { color: '#ffc8a0', dir: [1, -0.5], w: 4 } });
  });
  FX.dust(g, t, { count: 40, color: '#ffd9c0', a: 0.3 });
} });

// ---- shared kitchen medium shot for the connection scenes ----
function connect(g, t, info, o) {
  const cam = { z: (o.z ?? 1.3) + (o.dz ?? 0.06) * ease.inOut(t / info.dur), x: o.x ?? 0, y: o.y ?? 100 };
  const { GY, M } = kitchen(g, t, cam, { mood: 'interiorWarm', warmth: o.warmth || 0 });
  const s = V(1.7, 2.2), rim = { color: M.rim, dir: [0, -1], w: 4.5 };
  const mx = E.W / 2 - V(170, 150), kx = E.W / 2 + V(160, 150);
  layer(g, cam, 1, (g) => {
    const tb = kitchenTable(g, kx + 150 * s * 0.72, GY, s * 0.72, { w: 260 }); plate(g, kx + 170 * s * 0.72, tb.top, s * 0.72);
    cracker(g, kx + 156 * s * 0.72, tb.top - 10 * s, 14 * s, { part: 'L', rot: -0.4 }); cracker(g, kx + 186 * s * 0.72, tb.top - 8 * s, 14 * s, { part: 'R', rot: 0.5 });
    o.draw(g, { mx, kx, GY, s, rim, M });
  });
  FX.dust(g, t, { count: 34, color: '#ffe2bd', a: 0.3 });
  return { GY, M, cam };
}
const kneelOpen = { ...POSES.kneel, eF: [40, -126], hF: [72, -140], eB: [26, -130], hB: [56, -150] };

// ---- s12 — mom stands tall, then lowers herself ----
registerShot('s12', { draw(g, t, info) {
  connect(g, t, info, { z: 1.25, draw: (g, c) => {
    const k = prog(t, 1.85, 2.9); const pose = blendPose(POSES.stand, POSES.kneel, k);
    drawFigure(g, { x: c.mx + 40 * k, y: c.GY, s: c.s, facing: 1, outfit: MOM, pose: breathe(pose, t, 1, 1), expr: k < 0.5 ? 'worried' : 'smile', rim: c.rim, blink: (t % 3.4) > 3.3 });
    drawFigure(g, { x: c.kx, y: c.GY, s: c.s, facing: -1, outfit: DAUGHTER, pose: breathe(POSES.sad, t, 1.6, 3), expr: 'cry', rim: c.rim, look: [0, k > 0.6 ? 0 : -0.6] });
  } });
} });
// ---- s13 — eye level; a warm crayon thread connects them ----
registerShot('s13', { draw(g, t, info) {
  connect(g, t, info, { z: 1.55, y: 200, x: 30, draw: (g, c) => {
    const mx = c.mx + 40;
    drawFigure(g, { x: mx, y: c.GY, s: c.s, facing: 1, outfit: MOM, pose: breathe(POSES.kneel, t, 1, 1), expr: 'smile', rim: c.rim, blink: (t % 3.4) > 3.3 });
    drawFigure(g, { x: c.kx, y: c.GY, s: c.s, facing: -1, outfit: DAUGHTER, pose: breathe(POSES.sad, t, 1.2, 3), expr: t < 1 ? 'cry' : 'sad', rim: c.rim });
    const a = [mx + 30 * c.s, c.GY - 172 * c.s], b = [c.kx - 18 * c.s, c.GY - 140 * c.s];
    const pts = []; for (let i = 0; i <= 30; i++) { const k = i / 30; pts.push([lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * 30 + Math.sin(k * 20 + t * 3) * 3]); }
    crayon(g, pts, { w: 8, color: '#ffc27a', p: ease.inOut(prog(t, 0.7, 1.6)), a: 0.9, seed: 3 });
    if (t > 1.6) { glow(g, a[0], a[1], 60, '#ffc27a', 0.4); glow(g, b[0], b[1], 60, '#ffc27a', 0.4); }
  } });
} });
// ---- s14 — bigFace mom, talking ----
registerShot('s14', { draw(g, t, info) {
  blurLayer(g, 16, (g) => kitchen(g, t, { z: 1.7, x: -220, y: -200 }, { warmth: 0.4 })); veil(g, '#150c12', 0.35);
  const M = mood('interiorWarm'), r = V(300, 330) * (1 + 0.04 * t), cx = E.W / 2, cy = E.H * 0.56;
  const talk = talkAmount(info.globalT, info.shot.start + 0.1, info.shot.end - 0.1);
  bigFace(g, cx, cy, r, { outfit: MOM, expr: 'smile', talk, look: [0.3, 0.35], rimColor: M.rim, rimSide: 1, tilt: 0.06, blink: (t % 3.2) > 3.1 });
  FX.rings(g, cx + r * 0.9, cy, t, { count: 2, r0: 30, r1: 120, speed: 1, color: '#ffe0c0', a: 0.3 * talk });
  FX.dust(g, t, { count: 30, color: '#ffe2bd', a: 0.3 });
} });
// ---- s15 — "I'm right here." arms open ----
registerShot('s15', { draw(g, t, info) {
  connect(g, t, info, { z: 1.35, y: 140, warmth: 0.3, draw: (g, c) => {
    const pose = posesAt(t, [[0, POSES.kneel], [0.4, kneelOpen]], 0.6);
    drawFigure(g, { x: c.mx + 40, y: c.GY, s: c.s, facing: 1, outfit: MOM, pose: breathe(pose, t, 1, 1), expr: 'smile', rim: c.rim, talk: talkAmount(info.globalT, info.shot.start, info.shot.start + 1.4) });
    drawFigure(g, { x: c.kx, y: c.GY, s: c.s, facing: -1, outfit: DAUGHTER, pose: breathe(POSES.sad, t, 1.2, 3), expr: t < 1.2 ? 'sad' : 'worried', rim: c.rim, look: [0, -0.3] });
  } });
} });
// ---- s16 — insert: the cracker still broken on the plate ----
registerShot('s16', { draw(g, t, info) {
  const cam = { z: 1 + 0.07 * ease.inOut(t / info.dur), x: 20 * t };
  blurLayer(g, 14, (g) => kitchen(g, t, { z: 1.9, y: -320 }, { warmth: 0.3 })); veil(g, '#150c12', 0.3);
  const M = mood('interiorWarm');
  layer(g, cam, 1, (g) => {
    const y = E.H * 0.6; g.fillStyle = linGrad(g, 0, y - 80, 0, E.H, ['#3a2624', '#1a1012']); g.fillRect(-E.W, y - 80, E.W * 3, E.H);
    glow(g, E.W / 2, y - 40, 520, M.key, 0.3);
    g.fillStyle = '#e9e1d6'; g.beginPath(); g.ellipse(E.W / 2, y, 330, 80, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.1)'; g.beginPath(); g.ellipse(E.W / 2, y, 230, 52, 0, 0, 7); g.fill();
    g.save(); g.translate(E.W / 2 - 80, y - 20); g.scale(1, 0.55); g.rotate(-0.3); cracker(g, 0, 0, 190, { part: 'L' }); g.restore();
    g.save(); g.translate(E.W / 2 + 90, y - 12); g.scale(1, 0.55); g.rotate(0.4); cracker(g, 0, 0, 190, { part: 'R' }); g.restore();
    for (let i = 0; i < 7; i++) circle(g, E.W / 2 - 40 + i * 22, y + 20 + (i % 3) * 8, 4, '#b8772e');
  });
  FX.dust(g, t, { count: 30, color: '#ffe2bd', a: 0.3 });
} });
// ---- s17 — daughter, sad but calmer, looking at mom ----
registerShot('s17', { draw(g, t, info) {
  blurLayer(g, 16, (g) => kitchen(g, t, { z: 1.7, x: 200, y: -260 }, { warmth: 0.4 })); veil(g, '#150c12', 0.35);
  const M = mood('interiorWarm'), r = V(300, 330) * (1 + 0.04 * t);
  bigFace(g, E.W / 2, E.H * 0.56, r, { outfit: DAUGHTER, expr: 'sad', look: [-0.6, -0.1], rimColor: M.rim, rimSide: -1, tilt: -0.05, blink: (t % 2.6) > 2.5 });
  const ta = 1 - prog(t, 0.5, 2.2); if (ta > 0) { g.fillStyle = alpha('#8fd0ff', ta); g.beginPath(); g.ellipse(E.W / 2 - r * 0.3, E.H * 0.56 + r * (0.15 + 0.2 * prog(t, 0, 2)), r * 0.04, r * 0.07, 0, 0, 7); g.fill(); }
  FX.dust(g, t, { count: 30, color: '#ffe2bd', a: 0.3 });
} });
// ---- s18 — the hug; warm crayon bloom ----
registerShot('s18', { draw(g, t, info) {
  const k = prog(t, 0.2, 2.0);
  const { M } = (() => { const cam = { z: 1.35 + 0.25 * ease.inOut(t / info.dur), y: 160, x: -30 };
    const r = kitchen(g, t, cam, { warmth: 0.5 + 0.5 * k }); warmBloom(g, ease.inOut(prog(t, 0.8, info.dur)), 9);
    layer(g, cam, 1, (g) => { const s = V(1.7, 2.2); hug(g, { x: E.W / 2 - 60, y: r.GY, s, MOM, DAUGHTER, rim: { color: r.M.rim, dir: [0, -1], w: 4.5 }, t, lean: ease.inOut(k), wrap: ease.inOut(prog(t, 0.6, 2.2)), momExpr: 'smile', kidExpr: t < 2 ? 'sad' : 'sleepy' }); });
    return r; })();
  FX.dust(g, t, { count: 34, color: '#ffe2bd', a: 0.3 });
} });
// ---- s19 — close hug, hand-drawn heart, CONNECTION BEFORE CORRECTION ----
registerShot('s19', { draw(g, t, info) {
  const cam = { z: 2.1 + 0.08 * ease.inOut(t / info.dur), y: -40, x: 40 };
  const r = kitchen(g, t, cam, { warmth: 1 }); warmBloom(g, 1, 9);
  layer(g, cam, 1, (g) => { hug(g, { x: E.W / 2 - 60, y: r.GY, s: V(1.7, 2.2), MOM, DAUGHTER, rim: { color: r.M.rim, dir: [0, -1], w: 4.5 }, t, lean: 1, wrap: 1, momExpr: 'sleepy', kidExpr: 'sleepy' }); });
  const hp = ease.inOut(prog(t, 1.8, 3.4)), hx = E.W / 2 + V(250, 300), hy = E.H * 0.33 + Math.sin(t) * 6;
  crayon(g, heartPts(hx, hy, 5.5), { w: 10, color: '#ff7a8a', p: hp, a: 0.95, seed: 4 }); if (hp >= 1) glow(g, hx, hy, 140, '#ff9aa8', 0.25 + 0.05 * Math.sin(t * 2));
  FX.dust(g, t, { count: 30, color: '#ffe2bd', a: 0.35 });
  if (t > 3.2) titleTop(g, t - 3.2, ['CONNECTION', 'BEFORE CORRECTION.'], 1 - prog(t, info.dur - 0.4, info.dur));
} });
// ---- s20 — end card ----
registerShot('s20', { draw(g, t, info) {
  const cam = { z: 1.15 + 0.05 * ease.inOut(t / info.dur), y: 40 };
  const r = kitchen(g, t, cam, { warmth: 0.8, lamp: 0.7 }); veil(g, '#120a10', 0.45);
  layer(g, cam, 1, (g) => { hug(g, { x: E.W / 2 - 40, y: r.GY, s: V(1.2, 1.4), MOM, DAUGHTER, rim: { color: r.M.rim, dir: [0, -1], w: 4 }, t, lean: 1, wrap: 1, momExpr: 'smile', kidExpr: 'smile' }); });
  const ui = S().ui, a1 = ease.out(prog(t, 0.3, 0.9)), a2 = ease.out(prog(t, 1.4, 2.0)), a3 = ease.out(prog(t, 2.6, 3.2));
  text(g, 'THE CALM MOM', E.W / 2, E.H * 0.16, { size: V(70, 86), color: ui.cream, glow: 22, glowColor: 'rgba(255,170,90,.55)', font: FONTS.title, weight: 700, align: 'center', alpha: a1 });
  text(g, 'CHEAT CODE', E.W / 2, E.H * 0.16 + V(80, 98), { size: V(80, 100), color: ui.gold, glow: 26, glowColor: 'rgba(255,170,90,.6)', font: FONTS.title, weight: 700, align: 'center', alpha: a1 });
  crayon(g, wavePts(E.W * 0.22, E.H * 0.16 + V(150, 175), E.W * 0.78, E.H * 0.16 + V(150, 175), 6, 3), { w: 8, color: '#ff9a8a', p: a1, seed: 7 });
  text(g, 'SAVE THIS FOR THE', E.W / 2, E.H * 0.8, { size: V(44, 52), color: ui.cream, font: FONTS.title, weight: 700, align: 'center', alpha: a2 });
  text(g, 'NEXT HARD MOMENT', E.W / 2, E.H * 0.8 + V(56, 66), { size: V(44, 52), color: ui.cream, font: FONTS.title, weight: 700, align: 'center', alpha: a2 });
  g.save(); g.globalAlpha *= a3; const pw = V(320, 360), py = E.H * 0.9; rr(g, E.W / 2 - pw / 2, py - 38, pw, 76, 38); g.fillStyle = '#ff8a6a'; g.fill();
  text(g, 'LINK IN BIO', E.W / 2, py, { size: V(36, 40), color: '#2a1216', font: FONTS.ui, weight: 900, align: 'center' }); g.restore();
  FX.dust(g, t, { count: 30, color: '#ffe2bd', a: 0.3 });
} });
