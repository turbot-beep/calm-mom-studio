// shots/01_story.js — conversion version, c01–c17 (hook → identification → conflict → epiphany → transformation)
import { E, V, registerShot, mood, layer, blurLayer, veil, ease, prog, clamp, lerp, shake, seg, circle, ring, rr, glow, alpha, shade, text, FONTS, S, talkAmount, wordTime, linGrad } from '/engine/core.js';
import { drawFigure, POSES, bigFace, blendPose } from '/engine/rig2d.js';
import * as FX from '/engine/fx2d.js';
import { kitchen, kitchenGround, kitchenTable, plate } from '/library/sets/kitchen.js';
import { bigworld } from '/library/sets/bigworld.js';
import { cracker, crumbs, crayon, wavePts, scribblePts, frustration, warmBloom, hug, coffeeMug, laundryBasket, fadingWords } from '/library/props.js';
import { ACT, act, sob, breathPuff, exprAt } from '/library/acting.js';
import { stressGrade, warmGrade, tempMood } from '/library/color.js';
import { titleTop } from '/library/text.js';
import { MOM, DAUGHTER } from '../cast.js';

const ink = () => S().ink;
const at = (word, info, fb) => { const w = wordTime(word, info.shot.start - 0.3); return w == null ? fb : w - info.shot.start; };   // word time within the shot
function kidHand(g, x, y, s, side, sleeve, rimC) {
  const ax = x + side * 420 * s, ay = y + 520 * s;
  if (rimC) { seg(g, [[x - side * 4, y - 5], [ax - side * 4, ay - 5]], 74 * s, rimC); circle(g, x - side * 4, y - 5, 46 * s, rimC); }
  seg(g, [[x, y], [ax, ay]], 70 * s, ink()); circle(g, x, y, 44 * s, ink());
  for (let i = 0; i < 3; i++) seg(g, [[x - side * 10 * s, y - 28 * s + i * 22 * s], [x - side * 46 * s, y - 34 * s + i * 22 * s]], 18 * s, ink());
  seg(g, [[x + side * 160 * s, y + 200 * s], [ax, ay]], 96 * s, sleeve);
}
const bgBlur = (g, t, o = {}) => { blurLayer(g, 16, (g) => kitchen(g, t, { z: 1.7, x: o.x ?? 0, y: o.y ?? -260 }, { temp: o.temp ?? 0.2, clutter: o.clutter ?? 1, clock: true })); veil(g, o.veil ?? '#120c14', 0.38); };

// c01 — "It wasn't the broken cracker": the snap, chaotic and fast
registerShot('c01', { draw(g, t, info) {
  const snap = Math.min(0.7, info.dur * 0.4), cam = { z: 1.05 + 0.25 * ease.out(prog(t, 0, info.dur)) };
  bgBlur(g, t, { x: 80, temp: 0.3 }); const M = tempMood(0.3);
  layer(g, cam, 1, (g) => { const cx = E.W / 2, cy = E.H * 0.47, sz = V(300, 360), k = ease.out(prog(t, snap, snap + 0.4)), gap = k * sz * 0.22, tilt = k * 0.28;
    const [sx, sy] = t > snap && t < snap + 0.35 ? shake(t, 14, 30) : [0, 0]; g.save(); g.translate(sx, sy); glow(g, cx, cy, sz * 1.4, M.key, 0.2);
    if (t < snap) cracker(g, cx, cy, sz); else { g.save(); g.translate(cx - gap, cy); g.rotate(-tilt); cracker(g, 0, 0, sz, { part: 'L' }); g.restore(); g.save(); g.translate(cx + gap, cy + gap * 0.2); g.rotate(tilt); cracker(g, 0, 0, sz, { part: 'R' }); g.restore(); crumbs(g, cx, cy - sz * 0.2, t - snap, 1.6, 5); }
    kidHand(g, cx - sz * 0.5 - gap - 10, cy + sz * 0.1 + Math.sin(tilt) * 40, 1.1, -1, DAUGHTER.color, M.rim); kidHand(g, cx + sz * 0.5 + gap + 10, cy + sz * 0.1 + Math.sin(tilt) * 40, 1.1, 1, DAUGHTER.color, M.rim);
    g.restore(); if (t > snap) FX.rings(g, cx, cy - sz * 0.2, t - snap, { count: 2, r0: 30, r1: 320, speed: 2.4, color: '#fff3e0', a: 0.7 * (1 - prog(t, snap, snap + 0.6)) }); });
  stressGrade(g, 0.3);
} });
// c02 — "that nearly broke her patience": mom exhausted; a crack splits the world behind her (open loop)
registerShot('c02', { draw(g, t, info) {
  bgBlur(g, t, { x: -220, temp: 0.15 }); const M = tempMood(0.15), r = V(300, 330) * (1 + 0.04 * t), cx = E.W / 2, cy = E.H * 0.57;
  const ck = ease.inOut(prog(t, at('broke', info, 1.0) - 0.2, at('broke', info, 1.0) + 0.5));   // crack draws across on "broke"
  const pts = []; for (let i = 0; i <= 24; i++) { const k = i / 24; pts.push([lerp(-40, E.W + 40, k), E.H * 0.3 + (i % 2 ? -40 : 40) * (0.5 + 0.5 * Math.sin(i))]); }
  crayon(g, pts, { w: 9, color: '#ffe8d0', p: ck, a: 0.7, seed: 8 });
  bigFace(g, cx, cy, r, { outfit: MOM, expr: exprAt(t, [[0, 'exhausted'], [ck > 0.6 ? 0 : 99, 'overwhelmed']]), look: [0.2, 0.4], rimColor: M.rim, rimSide: 1, tilt: 0.05, blink: (t % 2.9) > 2.8 });
  stressGrade(g, 0.4); FX.dust(g, t, { count: 24, color: '#cfd8ff', a: 0.2 });
} });
// c03 — "It was the fifth meltdown that morning.": wide chaos, clutter, tally marks
registerShot('c03', { draw(g, t, info) {
  const cam = { z: 1.12 + 0.05 * ease.inOut(t / info.dur), y: 60, x: -20 + 40 * ease.inOut(t / info.dur) }; const [sx, sy] = shake(t, 4, 2.5);
  g.save(); g.translate(sx, sy); const { GY, M } = kitchen(g, t, cam, { temp: 0.15, clutter: 1, clock: true });
  const s = V(1.5, 1.9), rim = { color: M.rim, dir: [0, -1], w: 4 }, mx = E.W / 2 - V(170, 190), kx = E.W / 2 + V(150, 170);
  layer(g, cam, 1, (g) => {
    drawFigure(g, { x: mx, y: GY, s, facing: 1, outfit: MOM, pose: act(t, [[0, 'holdBasket'], [0.6, 'slump', 0.8]]), expr: 'exhausted', rim, blink: (t % 2.7) > 2.6 });
    laundryBasket(g, mx + 46 * s, GY - 96 * s, 0.55 * s, { overflow: 1 });
    drawFigure(g, { x: kx, y: GY, s, facing: -1, outfit: DAUGHTER, pose: sob(ACT.kidFloor, t, 1.4), expr: 'cry', rim });
    FX.rings(g, kx - 30, GY - 90 * s * 0.72, t, { count: 3, r0: 20, r1: 140, speed: 2, color: '#bcd0ff', a: 0.4 });
    // five tally marks on the wall, the fifth slashing across on "fifth"
    const tx = E.W / 2 + V(140, 120), ty = GY - V(640, 980), ft = at('fifth', info, 0.6);
    for (let i = 0; i < 4; i++) crayon(g, [[tx + i * 22, ty], [tx + i * 22 + 3, ty + 34], [tx + i * 22 + 4, ty + 70]], { w: 8, color: '#ff7a5c', seed: 40 + i });
    crayon(g, [[tx - 12, ty + 52], [tx + 30, ty + 40], [tx + 90, ty + 18]], { w: 9, color: '#ff4a3a', p: ease.out(prog(t, ft, ft + 0.3)), seed: 45 });
  }); g.restore(); stressGrade(g, 0.45);
} });
// c04 — "The cold coffee.": insert, stillness, clock ticks
registerShot('c04', { draw(g, t, info) {
  bgBlur(g, 0, { x: 260, y: -120, temp: 0.2 }); const cam = { z: 1 + 0.05 * ease.inOut(t / info.dur) };
  layer(g, cam, 1, (g) => { const y = E.H * 0.64; g.fillStyle = linGrad(g, 0, y - 10, 0, E.H, ['#2e2a36', '#141218']); g.fillRect(-E.W, y, E.W * 3, E.H); coffeeMug(g, E.W / 2, y + 4, V(4.2, 5), { cold: true });
    FX.clock(g, E.W * 0.8, E.H * 0.24, 60, 9 * 3600 + 14 * 60 + Math.floor(t) , { face: '#d8d4e0' }); });
  stressGrade(g, 0.45);
} });
// c05 — "The unfinished laundry.": insert, a sock slides off the heap
registerShot('c05', { draw(g, t, info) {
  bgBlur(g, t, { x: -260, y: -100, temp: 0.2 }); const cam = { z: 1.03 + 0.05 * ease.inOut(t / info.dur), x: -10 * t };
  layer(g, cam, 1, (g) => { const y = E.H * 0.7; g.fillStyle = linGrad(g, 0, y - 10, 0, E.H, ['#2a2632', '#121016']); g.fillRect(-E.W, y, E.W * 3, E.H); laundryBasket(g, E.W / 2, y + 10, V(2.6, 3));
    const k = ease.in(prog(t, 0.4, 1.4)); g.fillStyle = '#9ab0d0'; g.save(); g.translate(E.W / 2 + 240, y - 280 + k * 280); g.rotate(k * 1.2); rr(g, -18, -40, 36, 80, 16); g.fill(); g.restore(); });
  stressGrade(g, 0.45);
} });
// c06 — "And the feeling that nothing she said was getting through.": words crumble mid-air
registerShot('c06', { draw(g, t, info) {
  const cam = { z: 1.3 + 0.04 * ease.inOut(t / info.dur), y: 120 }; const { GY, M } = kitchen(g, t, cam, { temp: 0.12, clutter: 1 });
  const s = V(1.7, 2.2), rim = { color: M.rim, dir: [0, -1], w: 4.5 }, mx = E.W / 2 - V(190, 180), kx = E.W / 2 + V(170, 170);
  layer(g, cam, 1, (g) => {
    drawFigure(g, { x: mx, y: GY, s, facing: 1, outfit: MOM, pose: act(t, [[0, 'explainHard'], [0.8, 'explain'], [1.6, 'explainHard'], [2.6, 'slump', 0.6]]), expr: exprAt(t, [[0, 'worried'], [2.6, 'exhausted']]), rim, talk: t < 2.5 ? 0.4 + 0.4 * Math.abs(Math.sin(t * 9)) : 0 });
    drawFigure(g, { x: kx, y: GY, s, facing: -1, outfit: DAUGHTER, pose: sob(ACT.handsOnHead, t), expr: 'cry', rim });
    for (let i = 0; i < 3; i++) fadingWords(g, mx + 70 * s, GY - 250 * s, kx - 10, GY - 180 * s * 0.72, prog(t, i * 0.8, i * 0.8 + 1.4), { s: 0.8 });
  }); stressGrade(g, 0.5);
} });
// c07 — "She loved being a mom.": STILLNESS, a warm memory: mom smiling at the child's heart drawing
registerShot('c07', { draw(g, t, info) {
  const cam = { z: 1.5 + 0.02 * ease.inOut(t / info.dur), x: 180, y: -140 }; const { GY, M } = kitchen(g, t, cam, { temp: 0.75, warmth: 0.4 });
  layer(g, cam, 1, (g) => { const s = V(1.7, 2.1); drawFigure(g, { x: E.W / 2 + V(130, 120), y: GY, s, facing: 1, outfit: MOM, pose: act(t, [[0, 'handOnChest']], { breath: 0.5 }), expr: 'tender', look: [0.6, -0.5], rim: { color: M.rim, dir: [1, -0.4], w: 4.5 } }); });
  warmGrade(g, 0.6); FX.dust(g, t, { count: 30, color: '#ffe2bd', a: 0.35 });
} });
// c08 — "She just didn't love the way she sounded": the hand rises (chaos), then FREEZES mid-air
registerShot('c08', { draw(g, t, info) {
  const stop = Math.max(0.9, info.dur - 0.9); const cam = { z: 1.4, y: 100, x: -60 }; const [sx, sy] = t < stop ? shake(t, 6, 5) : [0, 0];
  g.save(); g.translate(sx, sy); const { GY, M } = kitchen(g, t < stop ? t : stop, cam, { temp: 0.08, clutter: 0.8 });
  const s = V(1.8, 2.3), rim = { color: '#ff9a7a', dir: [0, -1], w: 4.5 }, mx = E.W / 2 - V(140, 130), kx = E.W / 2 + V(220, 210);
  layer(g, cam, 1, (g) => {
    const pose = act(t, [[0, 'stand'], [0.25, 'raiseHand', 0.35], [stop, 'stopHand', 0.25]], { still: t > stop });
    drawFigure(g, { x: mx, y: GY, s, facing: 1, outfit: MOM, pose, expr: t < stop ? 'frustrated' : 'shocked', rim, talk: t > 0.4 && t < stop ? 0.8 : 0 });
    drawFigure(g, { x: kx, y: GY, s, facing: -1, outfit: DAUGHTER, pose: t < stop ? sob(ACT.crouch, t) : ACT.crouch, expr: 'scared', rim });
    if (t < stop) for (let i = 0; i < 3; i++) frustration(g, mx - 40 + i * 70, GY - 290 * s - (i % 2) * 40, t, 0.3 + i * 0.15, 1.4, 60 + i);
  }); g.restore();
  if (t > stop) { veil(g, '#9fb4ff', 0.15, 'multiply'); FX.drops(g, 0.3, { count: 26, color: '#d8e4ff', rMax: 5, drift: 0 }); }
  stressGrade(g, 0.4); veil(g, '#ff3a2a', 0.08 * (t < stop ? 1 : 0), 'soft-light');
} });
// c09 — "when she was overwhelmed.": eyes close, a long exhale — stillness
registerShot('c09', { draw(g, t, info) {
  bgBlur(g, 0, { x: -200, temp: 0.25, veil: '#0c1020' }); const M = tempMood(0.3), r = V(310, 340), cx = E.W / 2, cy = E.H * 0.56;
  bigFace(g, cx, cy + 4 * Math.sin(t * 1.2), r, { outfit: MOM, expr: exprAt(t, [[0, 'overwhelmed'], [0.5, 'exhale']]), rimColor: M.rim, rimSide: 1, tilt: 0.04 - 0.02 * prog(t, 0.5, 2) });
  breathPuff(g, cx + r * 0.1, cy + r * 0.45, t, 0.7, 'rgba(230,240,255,.5)');
  stressGrade(g, 0.3 * (1 - prog(t, 0.6, info.dur)));
} });
// c10 — "But what if her toddler didn't need another explanation?": explanation bubbles pile over the tiny child
registerShot('c10', { draw(g, t, info) {
  const cam = { z: 1.25 + 0.1 * ease.inOut(t / info.dur), y: 180 }; const { GY, M } = kitchen(g, t, cam, { temp: 0.3, clutter: 0.6 });
  layer(g, cam, 1, (g) => { const s = V(1.7, 2.2), kx = E.W / 2; drawFigure(g, { x: kx, y: GY, s, facing: -1, outfit: DAUGHTER, pose: sob(ACT.sad, t, 0.6), expr: 'sniffle', look: [0, -0.8], rim: { color: M.rim, dir: [0, -1], w: 4.5 } });
    for (let i = 0; i < 7; i++) { const a = ease.outBack(prog(t, 0.2 + i * 0.3, 0.5 + i * 0.3)); if (a <= 0) continue; const bx = kx + Math.sin(i * 2.3) * 210, by = GY - 460 * s * 0.72 - i * 70;
      g.save(); g.translate(bx, by); g.scale(a, a); rr(g, -120, -40, 240, 80, 40); g.fillStyle = alpha('#f4efe6', 0.92); g.fill(); for (let j = 0; j < 2; j++) crayon(g, wavePts(-90, -10 + j * 18, 80 - j * 30, -10 + j * 18, 4, 4), { w: 5, color: '#6a5a6a', seed: 70 + i * 3 + j }); g.restore(); } });
} });
// c11 — "What if she simply needed to feel understood?": POV — cracker grows enormous → canyon
registerShot('c11', { draw(g, t, info) {
  const sw = info.dur * 0.45;
  if (t < sw) { const p = ease.in(prog(t, 0, sw)); const { M } = kitchen(g, t, { z: 1.3, y: lerp(-100, 160, p) }, { temp: 0.6, lamp: 0.8 });
    const cy = E.H * 0.55, sz = lerp(V(180, 200), V(1400, 1600), p); g.fillStyle = '#2a1c1e'; g.fillRect(-E.W, cy + sz * 0.25, E.W * 3, 60 + sz * 0.1); glow(g, E.W / 2, cy, sz, M.key, 0.25);
    g.save(); g.translate(E.W / 2 - sz * 0.1, cy); g.rotate(-0.12); cracker(g, 0, 0, sz, { part: 'L' }); g.restore(); g.save(); g.translate(E.W / 2 + sz * 0.12, cy + sz * 0.04); g.rotate(0.14); cracker(g, 0, 0, sz, { part: 'R' }); g.restore(); veil(g, '#fff4e0', 0.6 * prog(t, sw - 0.25, sw)); return; }
  const tt = t - sw, cam = { z: 1.05 - 0.04 * ease.inOut(tt / (info.dur - sw)) }; const { GY } = bigworld(g, t, cam);
  layer(g, cam, 0.8, (g) => { const k = ease.out(prog(tt, 0.1, 1.6)); for (let i = 0; i < 6; i++) crayon(g, scribblePts(E.W / 2 + Math.sin(t + i) * 30, GY - 200 - i * 170 * k, (120 + i * 70) * k, 2, 40 + i), { w: 22, color: ['#6f7ad8', '#8a6ad0', '#5a8ad8'][i % 3], a: 0.55, p: k, seed: 50 + i }); });
  layer(g, cam, 1, (g) => drawFigure(g, { x: E.W / 2 - V(260, 200), y: GY, s: V(0.9, 1.0), facing: 1, outfit: DAUGHTER, pose: ACT.sad, expr: 'sniffle', look: [0.5, -1], rim: { color: '#ffc8a0', dir: [1, -0.5], w: 4 } }));
  veil(g, '#fff4e0', 0.6 * (1 - prog(tt, 0, 0.3)));
} });
// shared warm two-shot (kneel / arms open) — temp ramps with o.temp
function connect(g, t, info, o) {
  const cam = { z: (o.z ?? 1.3) + 0.05 * ease.inOut(t / info.dur), x: o.x ?? 0, y: o.y ?? 120 };
  const { GY, M } = kitchen(g, t, cam, { temp: o.temp, warmth: o.warmth || 0, clutter: o.clutter ?? 0.3 });
  const s = V(1.7, 2.2), rim = { color: M.rim, dir: [0, -1], w: 4.5 }, mx = E.W / 2 - V(170, 150), kx = E.W / 2 + V(160, 150);
  layer(g, cam, 1, (g) => o.draw(g, { mx, kx, GY, s, rim, M })); FX.dust(g, t, { count: 34, color: '#ffe2bd', a: 0.3 });
}
// c12 — "Instead of raising her voice, she lowered herself.": antithesis staged — hand half-rises, then she kneels
registerShot('c12', { draw(g, t, info) {
  const lw = at('lowered', info, info.dur * 0.6), temp = lerp(0.3, 0.85, ease.inOut(prog(t, lw - 0.3, info.dur)));
  connect(g, t, info, { temp, draw: (g, c) => {
    const pose = act(t, [[0, 'stand'], [0.2, 'stopHand', 0.6], [lw - 0.8, 'stand', 0.5], [lw - 0.1, 'kneel', 0.9]]);
    drawFigure(g, { x: c.mx + 40 * prog(t, lw - 0.1, lw + 0.8), y: c.GY, s: c.s, facing: 1, outfit: MOM, pose, expr: exprAt(t, [[0, 'frustrated'], [lw - 0.9, 'exhale'], [lw, 'tender']]), rim: c.rim });
    drawFigure(g, { x: c.kx, y: c.GY, s: c.s, facing: -1, outfit: DAUGHTER, pose: sob(ACT.sad, t, 1 - prog(t, lw, lw + 1.5)), expr: 'cry', rim: c.rim, look: [0, t > lw + 0.5 ? 0 : -0.6] });
  } });
} });
// c13 — mom's line, bigFace, tender (lip-synced)
registerShot('c13', { draw(g, t, info) {
  blurLayer(g, 16, (g) => kitchen(g, t, { z: 1.7, x: -220, y: -200 }, { temp: 0.95, warmth: 0.4 })); veil(g, '#150c12', 0.32);
  const M = mood('interiorWarm'), r = V(300, 330) * (1 + 0.03 * t), cx = E.W / 2, cy = E.H * 0.56, talk = talkAmount(info.globalT, info.shot.start, info.shot.end);
  bigFace(g, cx, cy, r, { outfit: MOM, expr: 'tender', talk, look: [0.3, 0.35], rimColor: M.rim, rimSide: 1, tilt: 0.06, blink: (t % 3.2) > 3.1 });
  FX.dust(g, t, { count: 30, color: '#ffe2bd', a: 0.3 }); warmGrade(g, 0.4);
} });
// c14 — "I'm right here.": arms open, child looks up
registerShot('c14', { draw(g, t, info) {
  connect(g, t, info, { temp: 0.95, warmth: 0.3, z: 1.35, draw: (g, c) => {
    drawFigure(g, { x: c.mx + 40, y: c.GY, s: c.s, facing: 1, outfit: MOM, pose: act(t, [[0, 'kneel'], [0.3, 'kneelOpen', 0.7]]), expr: 'tender', rim: c.rim, talk: talkAmount(info.globalT, info.shot.start, info.shot.end) });
    drawFigure(g, { x: c.kx - 20 * ease.inOut(prog(t, 0.8, 2)), y: c.GY, s: c.s, facing: -1, outfit: DAUGHTER, pose: act(t, [[0, 'sad'], [0.9, 'stand', 0.8]]), expr: exprAt(t, [[0, 'sniffle'], [1, 'worried']]), rim: c.rim, look: [0, -0.3] });
  } }); warmGrade(g, 0.3);
} });
// c15–c17 — anaphora on screen: SAME CRACKER. / SAME DISAPPOINTMENT. / DIFFERENT CONNECTION.
registerShot('c15', { draw(g, t, info) {
  const cam = { z: 1 + 0.06 * ease.inOut(t / info.dur) }; blurLayer(g, 14, (g) => kitchen(g, t, { z: 1.9, y: -320 }, { temp: 0.9, warmth: 0.3 })); veil(g, '#150c12', 0.3);
  const M = mood('interiorWarm');
  layer(g, cam, 1, (g) => { const y = E.H * 0.6; g.fillStyle = linGrad(g, 0, y - 80, 0, E.H, ['#3a2624', '#1a1012']); g.fillRect(-E.W, y - 80, E.W * 3, E.H); glow(g, E.W / 2, y - 40, 520, M.key, 0.3);
    g.fillStyle = '#e9e1d6'; g.beginPath(); g.ellipse(E.W / 2, y, 330, 80, 0, 0, 7); g.fill();
    g.save(); g.translate(E.W / 2 - 80, y - 20); g.scale(1, 0.55); g.rotate(-0.3); cracker(g, 0, 0, 190, { part: 'L' }); g.restore(); g.save(); g.translate(E.W / 2 + 90, y - 12); g.scale(1, 0.55); g.rotate(0.4); cracker(g, 0, 0, 190, { part: 'R' }); g.restore(); });
  titleTop(g, t - 0.1, 'SAME CRACKER.', 1 - prog(t, info.dur - 0.2, info.dur));
} });
registerShot('c16', { draw(g, t, info) {
  blurLayer(g, 16, (g) => kitchen(g, t, { z: 1.7, x: 200, y: -260 }, { temp: 0.95, warmth: 0.4 })); veil(g, '#150c12', 0.35);
  const M = mood('interiorWarm'), r = V(300, 330) * (1 + 0.03 * t);
  bigFace(g, E.W / 2, E.H * 0.56, r, { outfit: DAUGHTER, expr: 'sniffle', look: [-0.6, -0.1], rimColor: M.rim, rimSide: -1, tilt: -0.05 });
  titleTop(g, t - 0.1, 'SAME DISAPPOINTMENT.', 1 - prog(t, info.dur - 0.2, info.dur));
} });
registerShot('c17', { draw(g, t, info) {
  const k = prog(t, 0.1, 1.6), cam = { z: 1.35 + 0.2 * ease.inOut(t / info.dur), y: 160, x: -30 };
  const r = kitchen(g, t, cam, { temp: 1, warmth: 0.5 + 0.5 * k }); warmBloom(g, ease.inOut(prog(t, 0.5, info.dur * 0.8)), 9);
  layer(g, cam, 1, (g) => hug(g, { x: E.W / 2 - 60, y: r.GY, s: V(1.7, 2.2), MOM, DAUGHTER, rim: { color: r.M.rim, dir: [0, -1], w: 4.5 }, t, lean: ease.inOut(k), wrap: ease.inOut(prog(t, 0.4, 1.8)), momExpr: 'tender', kidExpr: t < 2.2 ? 'sniffle' : 'content' }));
  warmGrade(g, 0.6 * k); FX.dust(g, t, { count: 34, color: '#ffe2bd', a: 0.3 });
  titleTop(g, t - 0.1, ['DIFFERENT', 'CONNECTION.'], 1 - prog(t, info.dur - 0.3, info.dur));
} });
