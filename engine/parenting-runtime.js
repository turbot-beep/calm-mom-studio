// engine/parenting-runtime.js — ONE renderer for every declarative parenting shot (plan.json -> frames).
// No per-video JavaScript. New behaviour = a reusable, catalogued, tested extension here or in parenting-art.js.
import { E, registerShot, clamp, lerp, ease, key, prog, layer, blurLayer, text, measure, circle, seg, ring, rr, alpha, shade, veil, glow, talkAmount, FONTS } from './core.js';
import { drawFigure, headPos, POSES, blendPose, breathe, walkPose, EXPR } from './rig2d.js';
import { ACTIONS, CUSTOM_POSES, PROFILES, EMOTIONS, SETS, INTERACTIONS, EMOTIONAL_SEQUENCES, EXPRESSION_ALIASES } from './parenting-catalog.js';
import { drawObject, drawRoomBack, drawSetLayer, drawGiantWorld, drawCover, samplePage, cheatSheet, fridgeCard } from './parenting-art.js';
import { frustration, warmBloom, fadingWords, crayon, heartPts, crumbs } from '/library/props.js';
import { breathPuff } from '/library/acting.js';
import { titleTop, pill } from '/library/text.js';

const ALL_POSES = { ...POSES, ...CUSTOM_POSES };
const exprId = (x) => EXPRESSION_ALIASES[x] || x;
let CUR = '';   // shot id + time, so a warning names where to look
const warn = (m) => { m = `${CUR}: ${m}`; window.WARNINGS = window.WARNINGS || []; if (!window.WARNINGS.includes(m) && window.WARNINGS.length < 100) window.WARNINGS.push(m); };
const unit = () => Math.min(E.W, E.H);
const actorScale = (a) => (a.scale ?? 1) * unit() / 385;

// ---------------------------------------------------------------- actions -> pose
function actionPose(name, u, mt, intensity, kid) {
  const act = ACTIONS[name]; if (!act) throw Error('Unknown action ' + name);
  let p = key(u, act.poses.map(([k, n]) => [k, ALL_POSES[n]]), ease.inOut);
  const m = act.motion; p = { ...p };
  const d = (n, dx, dy) => { p[n] = [p[n][0] + dx, p[n][1] + dy]; };
  if (m === 'walk' || m === 'run') p = { ...walkPose(mt * 2 * Math.PI * (m === 'run' ? 2 : 1.4), { run: m === 'run', stride: 20 }) };
  if (m === 'nod') d('head', 0, Math.sin(mt * 5) * 4 * intensity);
  if (m === 'shake') d('head', Math.sin(mt * 6) * 6 * intensity, 0);
  if (m === 'tilt') d('head', ease.inOut(u) * 7 * intensity, 4 * intensity);
  if (m === 'exhale') for (const n of ['head', 'sh', 'eF', 'hF', 'eB', 'hB']) d(n, 0, Math.sin(u * Math.PI) * 6 * intensity);
  if (m === 'sob') for (const n of ['head', 'sh', 'eF', 'eB']) d(n, 0, Math.abs(Math.sin(mt * 7)) * 4 * intensity);
  if (m === 'sob_soft') for (const n of ['head', 'sh']) d(n, 0, Math.max(0, Math.sin(mt * 4)) * 2.2 * intensity);
  if (m === 'stomp') { d('fF', 0, -Math.max(0, Math.sin(mt * 6)) * 19 * intensity); d('kF', 0, -Math.max(0, Math.sin(mt * 6)) * 8 * intensity); }
  if (m === 'wave') d('hF', Math.sin(mt * 7) * 8 * intensity, 0);
  if (m === 'sway') for (const n of ['head', 'sh', 'hip']) d(n, Math.sin(mt * 1.3) * 3 * intensity * (n === 'hip' ? .5 : 1), 0);
  if (m === 'turn') d('head', lerp(-4, 4, ease.inOut(u)) * intensity, 0);
  if (m === 'fidget') d('hF', Math.sin(mt * 9) * 3 * intensity, Math.cos(mt * 9) * 2 * intensity);
  if (m === 'rub') { d('hF', Math.sin(mt * 10) * 5 * intensity, 0); d('hB', -Math.sin(mt * 10) * 5 * intensity, 0); }
  if (m === 'brush') d('hF', Math.sin(mt * 14) * 4 * intensity, 0);
  if (m === 'bounce') { const b = -Math.abs(Math.sin(mt * 6)) * 10 * intensity; for (const n of Object.keys(p)) d(n, 0, b); }
  return p;
}
function actionExpr(name, u) {
  const e = ACTIONS[name].expr; if (!Array.isArray(e)) return e;
  let cur = e[0][1]; for (const [k, x] of e) if (u >= k) cur = x; return cur;
}
// Build an actor's segment list: single action, explicit track, sequence preset, or interaction role.
function segmentsFor(a, dur, inter) {
  if (inter) return a.expression ? inter.map(x => ({ ...x, expression: a.expression })) : inter;   // an explicit actor expression wins over the preset's
  if (a.track) return a.track.map(s => ({ ...s }));
  if (a.sequence) { const seq = EMOTIONAL_SEQUENCES[a.sequence], n = seq.length, start = a.at ?? 0, len = (a.duration ?? dur - start) / n; return seq.map((x, i) => ({ action: x, at: start + i * len, duration: len })); }
  return [{ action: a.action || 'relaxed', at: a.at ?? 0, duration: a.duration, expression: a.expression, speed: a.speed, intensity: a.intensity }];
}
function poseAt(segs, t, dur, a, kid) {
  let i = 0; for (let k = 0; k < segs.length; k++) if (t >= (segs[k].at ?? 0)) i = k;
  const ev = (s, tt, next) => {
    const at = s.at ?? 0, len = s.duration ?? Math.max(.001, (next?.at ?? dur) - at), sp = s.speed ?? a.speed ?? 1;
    const u = clamp((tt - at) * sp / len), mt = Math.max(0, tt - at) * sp;
    return { p: actionPose(s.action, u, mt, s.intensity ?? a.intensity ?? .55, kid), e: s.expression || actionExpr(s.action, u), u };
  };
  const cur = ev(segs[i], t, segs[i + 1]);
  if (i > 0) { const blend = segs[i].blend ?? .4, k = clamp((t - segs[i].at) / blend); if (k < 1) { const prev = ev(segs[i - 1], segs[i].at, segs[i]); cur.p = blendPose(prev.p, cur.p, k); } }
  cur.action = segs[i].action; return cur;
}

// ---------------------------------------------------------------- actors
function profileOutfit(profile) { const { skin, role, kid, top, color, legs, head, hair, face } = profile; return { skin, outfit: { top, color, legs, head, hair, headColor: hair, face, kid } }; }
function basePosition(a, setId) {
  const anc = a.anchor && SETS[setId].anchors?.[a.anchor];
  return [a.x ?? anc?.[0] ?? .5, a.y ?? anc?.[1] ?? .84];
}
// interaction clock: `phase` (0-0.95) opens the shot part-way through the interaction (e.g. already hugging)
function itTime(it, dur) { const at0 = it.at ?? 0, len = it.duration ?? dur - at0; return { at: at0 - (it.phase || 0) * len, len }; }
export function buildActors(p, shot, t, dur) {
  const cast = E.cfg.parentingCast, out = {};
  const interRoles = {}; // actor id -> segments, placement
  for (const it of p.interactions || []) {
    const def = INTERACTIONS[it.id], { at, len } = itTime(it, dur);
    const segA = [{ action: def.a, at, duration: def.then_a ? len * .6 : len }], segB = [{ action: def.approach ? 'walk' : def.b, at: at + (def.delayB || 0) * len, duration: def.then_b || def.approach ? len * .5 : len * (1 - (def.delayB || 0)) }];
    if (def.then_a) segA.push({ action: def.then_a, at: at + len * .6, duration: len * .4 });
    if (def.approach) segB.push({ action: def.b === 'walk' ? (def.then_b || 'relaxed') : def.b, at: at + len * .5, duration: len * .5 });
    else if (def.then_b) segB.push({ action: def.then_b, at: at + len * .5, duration: len * .5 });
    interRoles[it.a] = { segs: segA, it, def, role: 'a', at, len }; interRoles[it.b] = { segs: segB, it, def, role: 'b', at, len };
  }
  for (const a of p.actors || []) {
    const profile = PROFILES[cast[a.id]]; if (!profile) throw Error('Missing cast profile: ' + a.id);
    const ir = interRoles[a.id];
    const segs = segmentsFor(a, dur, ir?.segs);
    const st = poseAt(segs, t, dur, a, profile.kid);
    let [x, y] = basePosition(a, shot.set);
    if (a.to) { const at = a.move_at ?? a.at ?? 0, len = a.move_duration ?? a.duration ?? dur - at; const k = ease.inOut(clamp((t - at) / len)); x = lerp(x, a.to[0], k); y = lerp(y, a.to[1], k); }
    let p0 = breathe(st.p, t, a.breathing ?? .4, profile.kid ? 1.4 : .3);
    let expr = exprId(st.e || 'neutral');
    if (a.expressions) for (const [k, e] of a.expressions) if (t >= k) expr = exprId(e);
    if (!EXPR[expr]) expr = 'neutral';
    const blink = ACTIONS[st.action].motion === 'blink' ? (st.u > .3 && st.u < .5) : ((t + (profile.kid ? 1.1 : 2.1)) % 4.3 < .12);
    let facing = a.facing ?? 1; if (ACTIONS[st.action].motion === 'turn_away' && st.u > .5) facing = -facing;
    const { skin, outfit } = profileOutfit(profile);
    out[a.id] = { id: a.id, plan: a, x: x * E.W, y: y * E.H, s: actorScale(a), facing, skin, outfit, pose: p0, expr, blink, look: a.look || [0, 0], talk: 0, rim: false, shadow: true, prop: a.held, kid: profile.kid, inter: ir, action: st.action };
  }
  // interaction placement, facing and look
  for (const it of p.interactions || []) {
    const A = out[it.a], B = out[it.b], def = INTERACTIONS[it.id]; if (!A || !B) continue;
    if (it.place !== false) {
      const side = it.side ?? (B.plan.x != null && A.plan.x != null ? Math.sign(B.plan.x - A.plan.x) || 1 : 1);
      A.facing = side; if (def.together) B.facing = side; else if (ACTIONS[B.action]?.motion !== 'turn_away') B.facing = -side;   // together: side by side, same direction
      let gap = (def.gap ?? 80) * A.s / E.W;
      if (def.approach) { const { at: ia, len: il } = itTime(it, dur), u = clamp((t - ia) / (il * .5)); gap += def.approach * A.s / E.W * (1 - ease.inOut(u)); }
      B.x = A.x + side * gap * E.W;
    }
    if (def.together) { A.look = [.2, .1]; B.look = [.2, -.2]; continue; }
    if (def.lookB === 'a' || def.approach) B.look = [.8, A.kid === B.kid ? 0 : -.6];
    if (def.lookB === 'point') B.look = [-.8, -.4];
    if (A.kid !== B.kid) A.look = [.8, A.kid ? -.5 : .45];
  }
  for (const a of p.actors || []) if (a.look_at && out[a.look_at]) { const S = out[a.id], T = headPos(out[a.look_at]), H = headPos(S); S.look = [clamp((T[0] - H[0]) * S.facing / 120, -1, 1), clamp((T[1] - H[1]) / 160, -1, 1)]; }
  // speaking
  for (const a of p.actors || []) if (a.speaking) out[a.id].talk = talkAmount(shot.start + t, shot.start + (a.speak_from ?? 0), shot.start + (a.speak_to ?? dur));
  solveContacts(p, out, t, dur);
  return out;
}
// world position of a joint on an actor
function jointWorld(A, j, dx = 0, dy = 0) { const k = A.s * (A.kid ? .72 : 1), q = A.pose[j]; return [A.x + (q[0] + dx) * A.facing * k, A.y + (q[1] + dy) * k]; }
// nearest point to P that actor A's hand can reach (shoulder + 96% arm length)
function inReach(A, hand, P) {
  const k = A.s * (A.kid ? .72 : 1), q = A.pose, sh = jointWorld(A, 'sh'), e = q['e' + hand], h = q['h' + hand];
  const L = ((Math.hypot(e[0] - q.sh[0], e[1] - q.sh[1]) || 36) + (Math.hypot(h[0] - e[0], h[1] - e[1]) || 36)) * k * .96, d = Math.hypot(P[0] - sh[0], P[1] - sh[1]);
  return d <= L ? P : [sh[0] + (P[0] - sh[0]) * L / d, sh[1] + (P[1] - sh[1]) * L / d];
}
// two-bone IK: put actor A's hand on a world point (weight w); keeps upper/lower arm lengths
function reachTo(A, hand, target, w) {
  if (w <= 0) return; const k = A.s * (A.kid ? .72 : 1), p = { ...A.pose };
  const tx = (target[0] - A.x) / (A.facing * k), ty = (target[1] - A.y) / k;
  const e = 'e' + hand, h = 'h' + hand, sh = p.sh, L1 = Math.hypot(p[e][0] - sh[0], p[e][1] - sh[1]) || 36, L2 = Math.hypot(p[h][0] - p[e][0], p[h][1] - p[e][1]) || 36;
  let dx = tx - sh[0], dy = ty - sh[1], d = Math.hypot(dx, dy); const maxD = (L1 + L2) * .995;
  if (d > maxD) { if (w > .6 && d > maxD * 1.08) warn(`contact out of reach for ${A.id} (${(d / maxD).toFixed(1)}x); move actors closer`); dx *= maxD / d; dy *= maxD / d; d = maxD; }
  const a0 = Math.atan2(dy, dx), cosA = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), bend = Math.acos(cosA);
  const sgn = dx >= 0 ? 1 : -1; // elbow bends downward/outward
  const ang = a0 + sgn * bend, eNew = [sh[0] + Math.cos(ang) * L1, sh[1] + Math.sin(ang) * L1], hNew = [sh[0] + dx, sh[1] + dy];
  p[e] = [lerp(p[e][0], eNew[0], w), lerp(p[e][1], eNew[1], w)]; p[h] = [lerp(p[h][0], hNew[0], w), lerp(p[h][1], hNew[1], w)]; A.pose = p;
}
function solveContacts(p, actors, t, dur) {
  for (const it of p.interactions || []) {
    const def = INTERACTIONS[it.id], { at, len } = itTime(it, dur), u = clamp((t - at) / len);
    for (const c of def.contacts) {
      const src = actors[c.who === 'a' ? it.a : it.b], dst = actors[c.who === 'a' ? it.b : it.a]; if (!src || !dst) continue;
      const [u0, u1] = c.u, ramp = .08, w = clamp(Math.min((u - u0) / ramp + 1, (u1 - u) / ramp + 1)) * (u >= u0 - ramp && u <= u1 + ramp ? 1 : 0);
      const goal = jointWorld(dst, c.to, c.dx || 0, c.dy || 0), k = ease.inOut(clamp(w));
      if (c.meet && c.to[0] === 'h') {   // hand-to-hand: both hands travel to the midpoint (e.g. holding hands while walking)
        const mine = jointWorld(src, 'h' + c.hand); let mid = [(mine[0] + goal[0]) / 2, (mine[1] + goal[1]) / 2];
        mid = inReach(src, c.hand, inReach(dst, c.to.slice(1), mid));   // a point both arms can actually reach
        reachTo(src, c.hand, mid, k); reachTo(dst, c.to.slice(1), mid, k); dst.contact = true;
      } else reachTo(src, c.hand, goal, k);
      src.contact = true;
    }
  }
}

// ---------------------------------------------------------------- camera
// retention reframes (tools/retention_pass.py): snap punch-ins/outs and slow pushes layered on the shot camera,
// leaning toward the focus face so a punch-in always lands on it. z is relative to the shot's own framing.
function reframe(cam, p, actors, t) {
  const list = p.reframes; if (!list || !list.length) return cam;
  // kind 'cut' is a hard jump cut (no easing): new zoom, optionally a different face (`on`) and a sideways recompose (`dx`)
  let z = 1, on = p.focus, dx = 0, cut = false;
  for (const r of list) {
    if (t < r.at) break;
    if (r.kind === 'cut') { z = r.z; on = r.on || p.focus; dx = r.dx || 0; cut = true; continue; }
    const len = r.kind === 'push' ? (r.duration ?? 1.2) : .12, u = clamp((t - r.at) / len); z = z + (r.z - z) * (r.kind === 'push' ? ease.inOut(u) : ease.out(u));
  }
  if (Math.abs(z - 1) < 1e-4 && !dx) return cam;
  const F = actors[on] || actors[p.focus] || Object.values(actors)[0], w = cut ? clamp(Math.abs(z - 1) / .3) * .85 : clamp(Math.abs(z - 1) / .25) * .55;
  let x = cam.x, y = cam.y; if (F) { const h = headPos(F); x = lerp(x, h[0] - E.W / 2, w); y = lerp(y, h[1] - E.H * .45, w * .7); }
  return { ...cam, z: cam.z * z, x: x + dx * E.W / (cam.z * z), y };
}
function camera(p, actors, props, t, dur) {
  const type = p.camera || 'wide', still = (p.effects || []).some(e => e.id === 'stillness');
  const k = still ? 0 : ease.inOut(clamp(t / dur)), list = Object.values(actors);
  const focus = actors[p.focus] || list[0];
  const W = E.W, H = E.H, aim = (P, z, sy = .42) => ({ z, x: P[0] - W / 2, y: P[1] - H / 2 + (.5 - sy) * H / z });
  const heads = list.map(headPos);
  if (type === 'still') return { z: 1, x: 0, y: 0 };
  if (type === 'wide') return { z: 1 + .02 * k, x: 0, y: 0 };
  if (type === 'pan_left' || type === 'pan_right') return { z: 1.08, x: W * (type === 'pan_left' ? .06 - .12 * k : -.06 + .12 * k), y: 0 };
  if (!focus && ['close_up', 'reaction', 'over_shoulder', 'two_shot', 'medium', 'push_in', 'pull_back'].includes(type)) return { z: 1 + .03 * k, x: 0, y: 0 };
  if (type === 'medium') { const h = headPos(focus); return aim([lerp(W / 2, h[0], .6), h[1] + H * .1], 1.25 + .03 * k, .45); }
  if (type === 'two_shot') {
    const xs = list.map(a => a.x), ys = heads.map(h => h[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), feet = Math.max(...list.map(a => a.y)), top = Math.min(...ys) - 60;
    const z = clamp(Math.min(W * .78 / Math.max(1, x1 - x0 + W * .1), H * .5 / Math.max(1, feet - top)), 1, 1.8) + .03 * k;
    return aim([(x0 + x1) / 2, (top + feet) / 2], z, .47);
  }
  if (type === 'push_in' || type === 'pull_back') { const h = headPos(focus), q = type === 'push_in' ? k : 1 - k; return aim([lerp(W / 2, h[0], q), lerp(H / 2, h[1] + H * .06, q)], 1 + .45 * q, lerp(.5, .42, q)); }
  if (type === 'close_up' || type === 'reaction') { const h = headPos(focus); return aim([h[0], h[1] + h[2] * .6], (type === 'reaction' ? 2.1 : 2.4) + .12 * k, .4); }
  if (type === 'over_shoulder') { const h = headPos(focus); return aim([h[0] - focus.facing * W * .06, h[1] + H * .02], 1.75 + .04 * k, .4); }
  if (type === 'insert' || type === 'child_pov') {
    const ob = props[p.camera_prop ?? 0];
    if (type === 'child_pov' && !ob) { const h = headPos(focus); return aim([h[0], h[1] + H * .12], 1.55 + .08 * k, .3); }
    if (ob) { const pos = propPos(ob, actors, t), sz = ob.size * unit(); return aim([pos[0], pos[1] - sz * .45], clamp((type === 'child_pov' ? .75 : .5) * H / Math.max(40, sz * 2.4), 1.2, 3.2) * (1 + .06 * k), type === 'child_pov' ? .45 : .48); }
  }
  return { z: 1, x: 0, y: 0 };
}
const toScreen = (cam, P) => [(P[0] - E.W / 2 - cam.x) * cam.z + E.W / 2, (P[1] - E.H / 2 - cam.y) * cam.z + E.H / 2];

// ---------------------------------------------------------------- props
function propPos(pr, actors, t) {
  if (pr.attach && actors[pr.attach.actor]) { const A = actors[pr.attach.actor]; const h = jointWorld(A, 'h' + (pr.attach.hand || 'F')); return [h[0], h[1] + (pr.attach.dy ?? 10) * A.s]; }
  let x = pr.x, y = pr.y;
  if (pr.to) { const at = pr.at ?? 0, k = ease.inOut(clamp((t - at) / (pr.duration ?? 1))); x = lerp(x, pr.to[0], k); y = lerp(y, pr.to[1], k); }
  return [x * E.W, y * E.H];
}
function propVisible(pr, t) { return t >= (pr.from ?? -1) && t < (pr.until ?? 1e9); }
function drawProp(g, pr, actors, t, images) {
  if (!propVisible(pr, t)) return;
  // interaction transfer: hand-over between actors at a given time
  let prr = pr; if (pr.attach?.handoff && t >= pr.attach.handoff.at) prr = { ...pr, attach: { ...pr.attach, actor: pr.attach.handoff.to } };
  const [x, y] = propPos(prr, actors, t); const sz = (pr.size ?? .1) * unit() * (pr.grow ? lerp(1, pr.grow, ease.inOut(clamp((t - (pr.at ?? 0)) / (pr.duration ?? 1)))) : 1);
  drawObject(g, pr.id, x, y, sz, { ...pr, t, image: pr.image && images[pr.image] });
}

// ---------------------------------------------------------------- effects + text
function effect(g, e, t, dur, actors, cam) {
  const at = e.at ?? 0, len = e.duration ?? dur - at, u = clamp((t - at) / len), W = E.W, H = E.H; if (t < at || t > at + len + .01) return;
  const A = actors[e.actor] || Object.values(actors)[0], hs = A ? toScreen(cam, headPos(A)) : [W / 2, H * .35];
  const pos = e.x != null ? [e.x * W, e.y * H] : hs, I = e.intensity ?? 1;
  switch (e.id) {
    case 'overwhelm': for (let i = 0; i < 4; i++) frustration(g, pos[0] + (i - 1.5) * W * .14, pos[1] - H * .08 - (i % 2) * H * .04, t, at + i * .35, .9 * I, 11 + i); veil(g, '#3a4466', .12 * I * ease.out(u), 'multiply'); break;
    case 'emotional_scale': g.save(); g.globalAlpha = .3 * I; ring(g, pos[0], pos[1], unit() * (.2 + .1 * ease.inOut(u)), 8, '#ad7951'); g.restore(); break;
    case 'crack': { const r = rng0(e.seed ?? 3), pts = [[pos[0], pos[1] - H * .25]]; for (let i = 1; i <= 9; i++) pts.push([pos[0] + (r() - .5) * W * .12, pos[1] - H * .25 + i * H * .055]); const n = Math.max(2, Math.ceil(pts.length * ease.out(u * 2))); seg(g, pts.slice(0, n), 5 * I, alpha('#2a1a1e', .8)); break; }
    case 'warm_bloom': {   // soft warm light + rising motes (the legacy crayon warmBloom read as frustration squiggles)
      const q = ease.inOut(clamp(u * 1.6)) * I, cx = W * (e.x ?? .5), cy = H * (e.y ?? .45);
      glow(g, cx, cy, Math.max(W, H) * .55, '#ffd9a0', .32 * q);
      for (let i = 0; i < 14; i++) { const ph = (i * .137 + u * .5) % 1, mx = cx + Math.sin(i * 2.3) * W * .36, my = cy + H * .25 - ph * H * .55;
        g.globalAlpha = q * Math.sin(ph * Math.PI) * .7; circle(g, mx, my, unit() * (.006 + (i % 3) * .003), ['#ffe2b0', '#ffc8a8', '#fff2d0'][i % 3]); }
      g.globalAlpha = 1; break; }
    case 'tally': { const n = Math.min(e.count ?? 5, Math.floor(u * (e.count ?? 5) * 1.15) + 1); for (let i = 0; i < n; i++) { const x0 = pos[0] + (i < 4 ? i * 22 : -10), y0 = pos[1]; seg(g, i < 4 ? [[x0, y0], [x0 + 3, y0 + 60]] : [[x0 - 8, y0 + 50], [x0 + 86, y0 + 8]], 7, '#e0607a'); } break; }
    case 'clock_tick': { g.save(); g.translate(pos[0], pos[1]); const s = 1 + .04 * Math.max(0, Math.sin(t * 2 * Math.PI)); g.scale(s, s); drawObject(g, 'clock', 0, unit() * .08, unit() * .16, { time: (e.time ?? 33240) + t * (e.speed ?? 60) }); g.restore(); break; }
    case 'fading_words': { const B = actors[e.to], bp = B ? toScreen(cam, headPos(B)) : [pos[0] + W * .3, pos[1]]; for (let i = 0; i < (e.count ?? 2); i++) fadingWords(g, hs[0], hs[1] - 40, bp[0], bp[1] - 30, clamp(u * 1.4 - i * .3), { s: .8 }); break; }
    case 'breath': breathPuff(g, hs[0] + (A?.facing ?? 1) * 30, hs[1] + 10, t, at); break;
    case 'heart': crayon(g, heartPts(pos[0], pos[1], (e.size ?? 3.2) * ease.outBack(clamp(u * 2))), { w: 7, color: '#ff7a8a', p: ease.out(clamp(u * 2)), seed: 4 }); break;
    case 'spotlight': { g.save(); const gr = g.createRadialGradient(hs[0], hs[1], unit() * .12, hs[0], hs[1], unit() * .7); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(10,8,16,${.55 * I * ease.out(clamp(u * 3))})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore(); break; }
    // smash: something precious hits the floor. White flash, impact burst, shards flying out under gravity, dust;
    // the camera shake is applied in drawScene (smashShake) so the whole picture jolts.
    case 'smash': { const k = t - at, r = rng0(e.seed ?? 9), col = e.color || '#3f78a8', S = unit();
      if (k < .14) { g.save(); g.globalAlpha = .75 * (1 - k / .14) * I; g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H); g.restore(); }
      if (k < .32) { const q = ease.out(k / .32); g.save(); g.globalAlpha = 1 - k / .32; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + r() * .3, r0 = S * (.04 + .1 * q), r1 = S * (.09 + .22 * q) * (.7 + .5 * r());
        seg(g, [[pos[0] + Math.cos(a) * r0, pos[1] + Math.sin(a) * r0 * .7], [pos[0] + Math.cos(a) * r1, pos[1] + Math.sin(a) * r1 * .7]], S * .008, i % 2 ? '#fff3d6' : '#2a1a1e'); } g.restore(); }
      for (let i = 0; i < 22; i++) { const a = -Math.PI * (.08 + .84 * r()), v = S * (.5 + 1.1 * r()) * I, life = .7 + .5 * r(), sz = S * (.008 + .016 * r()), spin = (r() - .5) * 18;
        if (k > life) continue; const x = pos[0] + Math.cos(a) * v * k, y = pos[1] + Math.sin(a) * v * k + .5 * S * 3.2 * k * k, floor = pos[1] + S * .02;
        g.save(); g.globalAlpha = Math.min(1, (life - k) * 4); g.translate(x, Math.min(y, floor)); g.rotate(spin * k); g.beginPath(); g.moveTo(-sz, 0); g.lineTo(sz * .7, -sz * .6); g.lineTo(sz * .3, sz * .7); g.closePath();
        g.fillStyle = i % 3 ? col : '#f3efe6'; g.fill(); g.lineWidth = S * .002; g.strokeStyle = '#2a1a1e'; g.stroke(); g.restore(); }
      if (k < .8) { g.save(); for (let i = 0; i < 6; i++) { const q = k / .8; g.globalAlpha = .25 * (1 - q); circle(g, pos[0] + (i - 2.5) * S * .045 * (1 + q), pos[1] - S * .02 * q, S * (.03 + .05 * q), '#efe4d2'); } g.restore(); }
      break; }
    // jolt: a shouted word lands. Quick shake (drawScene) + anger lines bursting from the speaker's face
    case 'jolt': { const k = t - at; if (k > .3) break; const q = ease.out(k / .3), S = unit(); g.save(); g.globalAlpha = 1 - k / .3;
      for (let i = 0; i < 8; i++) { const a = -Math.PI * (.1 + .8 * i / 7), r0 = S * (.07 + .03 * q), r1 = S * (.11 + .07 * q); seg(g, [[hs[0] + Math.cos(a) * r0, hs[1] + Math.sin(a) * r0], [hs[0] + Math.cos(a) * r1, hs[1] + Math.sin(a) * r1]], S * .007, '#e0473a'); }
      g.restore(); break; }
    case 'stillness': break; // camera locks (handled in camera())
  }
}
function rng0(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }
function wrapLines(g, s, size, width) { const lines = []; let l = ''; for (const w of String(s).split(/\s+/)) { const n = l ? `${l} ${w}` : w; if (l && measure(g, n, size) > width) { lines.push(l); l = w; } else l = n; } if (l) lines.push(l); return lines; }
function overlayText(g, x, t, actors, cam) {
  const at = x.at ?? 0, until = x.until ?? 1e9; if (t < at || t >= until) return;
  const lt = t - at, a = clamp(lt / .25) * clamp((until - t) / .2), W = E.W, H = E.H, y = (x.y ?? .17) * H;
  switch (x.style || 'title') {
    case 'title': { const size = unit() * (x.size ?? .062), lines = String(x.text).split('\n').flatMap(l => wrapLines(g, l, size, W * .8)), w = Math.max(...lines.map(l => measure(g, l, size))) + size * 1.2, h = lines.length * size * 1.18 + size * .55, k = ease.outBack(clamp(lt / .35));
      g.save(); g.globalAlpha *= a; g.translate(W / 2, y); g.scale(.92 + .08 * k, .92 + .08 * k); rr(g, -w / 2, -size * .85, w, h, size * .45); g.fillStyle = 'rgba(255,250,242,.9)'; g.shadowColor = 'rgba(60,30,20,.25)'; g.shadowBlur = 24; g.fill(); g.shadowBlur = 0;
      lines.forEach((l, i) => text(g, l, 0, i * size * 1.18, { size, color: i === lines.length - 1 && lines.length > 1 ? '#d0573a' : (x.color || '#3a2626'), font: FONTS.title, weight: 700 })); g.restore(); break; }
    case 'pill': pill(g, x.text, W / 2, y, a, { color: x.color || '#ffd98a', w: Math.max(W * .5, measure(g, x.text, unit() * .055, FONTS.ui, 900) + unit() * .12) }); break;
    case 'stamp': { g.save(); g.font = `700 ${unit() * (x.size ?? .1)}px "${FONTS.title}"`; const fit = Math.min(1, W * .88 / Math.max(1, g.measureText(x.text).width)); g.restore(); const s = unit() * (x.size ?? .1) * fit * (1 + .25 * (1 - ease.outBack(clamp(lt / .3)))); g.save(); g.globalAlpha *= a; g.translate(W / 2, y); g.rotate(x.rot ?? -.04); text(g, x.text, 0, 0, { size: s, color: x.color || '#fbf3e6', font: FONTS.title, weight: 700, glow: 18, glowColor: 'rgba(20,10,20,.75)' }); g.restore(); break; }
    case 'caption_card': { const size = unit() * .05, lines = wrapLines(g, x.text, size, W * .78), h = lines.length * size * 1.25 + size; g.save(); g.globalAlpha *= a; rr(g, W * .07, y - size, W * .86, h, 22); g.fillStyle = 'rgba(251,243,230,.94)'; g.fill(); lines.forEach((l, i) => text(g, l, W / 2, y + i * size * 1.25, { size, color: '#2a1a1e', font: FONTS.ui, weight: 900 })); g.restore(); break; }
    case 'speech': { const A = actors[x.actor]; if (!A) break; const hp = toScreen(cam, headPos(A)), size = unit() * .042, lines = wrapLines(g, x.text, size, W * .55), w = Math.min(W * .7, Math.max(...lines.map(l => measure(g, l, size, FONTS.ui, 900))) + size * 1.4), h = lines.length * size * 1.25 + size * .9;
      const bx = clamp(hp[0] - w / 2, W * .04, W * .96 - w), by = Math.max(H * TEXT_TOP, hp[1] - unit() * .2 * cam.z - h);
      g.save(); g.globalAlpha *= a; rr(g, bx, by, w, h, h * .35); g.fillStyle = '#fffaf2'; g.fill(); g.beginPath(); g.moveTo(clamp(hp[0], bx + 20, bx + w - 20) - 12, by + h - 2); g.lineTo(hp[0], by + h + 22); g.lineTo(clamp(hp[0], bx + 20, bx + w - 20) + 12, by + h - 2); g.fill();
      lines.forEach((l, i) => text(g, l, bx + w / 2, by + size * .95 + i * size * 1.25, { size, color: '#2a1a1e', font: FONTS.ui, weight: 900 })); g.restore(); break; }
    // shout: a jagged red burst for a parent's snap (series cold open); pops in, then jitters while it is on screen
    case 'shout': { const A = actors[x.actor]; if (!A) break; const hp = toScreen(cam, headPos(A)), size = unit() * .044, lines = wrapLines(g, x.text, size, W * .66), w = Math.min(W * .78, Math.max(...lines.map(l => measure(g, l, size, FONTS.title, 700))) + size * 2.2), h = lines.length * size * 1.2 + size * 1.6;
      const cx = clamp(hp[0], W * .04 + w / 2, W * .96 - w / 2), cy = Math.max(H * (TEXT_TOP + .04) + h / 2, hp[1] - unit() * .2 * cam.z - h / 2), pop = 1 + .35 * (1 - ease.outBack(clamp(lt / .25))), jit = Math.sin(lt * 47) * unit() * .004;
      g.save(); g.globalAlpha *= a; g.translate(cx + jit, cy - jit); g.scale(pop, pop); g.rotate(-.03);
      const spikes = 18, burst = (k) => { g.beginPath(); for (let i = 0; i <= spikes * 2; i++) { const ang = i / (spikes * 2) * Math.PI * 2, r = i % 2 ? 1 : 1.16 + .06 * Math.sin(i * 2.3); g.lineTo(Math.cos(ang) * (w / 2) * r * k, Math.sin(ang) * (h / 2) * r * k); } g.closePath(); };
      burst(1.04); g.fillStyle = '#2a1a1e'; g.fill(); burst(1); g.fillStyle = '#e0473a'; g.fill();
      g.beginPath(); g.moveTo(-w * .08, h * .45); g.lineTo(hp[0] - cx, hp[1] - cy - unit() * .04); g.lineTo(w * .06, h * .45); g.fillStyle = '#e0473a'; g.fill();
      lines.forEach((l, i) => text(g, l, 0, -((lines.length - 1) * size * 1.2) / 2 + i * size * 1.2, { size, color: '#fff6ea', font: FONTS.title, weight: 700, glow: 6, glowColor: 'rgba(40,10,10,.6)' })); g.restore(); break; }
  }
}

// ---------------------------------------------------------------- product
const PC = { gold: '#ffd98a', cream: '#fbf3e6', ink: '#2a1a1e' };
function productImage(pr, images, kind) { const m = E.cfg.product || {}; const path = pr.image || m.images?.[kind]; return path && images[path]; }
function drawImageFit(g, im, cx, cy, w, h, a = 1) { const s = Math.min(w / im.width, h / im.height); g.save(); g.globalAlpha *= a; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 30; g.drawImage(im, cx - im.width * s / 2, cy - im.height * s / 2, im.width * s, im.height * s); g.restore(); }
// real page close-up: the full page, then a camera push onto pr.focus [x,y,w,h] (0-1 of the page) and a highlighter
// sweep over pr.mark. It only ever shows an unedited image of the real product page; nothing is re-typeset.
function pageFocus(g, im, pr, t, dur) {
  const W = E.W, H = E.H, iw = im.width, ih = im.height, hold = Math.min(1.4, dur * .25), q = ease.inOut(clamp((t - hold) / .9));
  const s0 = Math.min(W * .86 / iw, H * .56 / ih), d0 = { w: iw * s0, h: ih * s0 }; d0.x = W / 2 - d0.w / 2; d0.y = H * .48 - d0.h / 2;
  const [fx, fy, fw, fh] = pr.focus, d1 = { w: W * .94 }; d1.h = d1.w * (fh * ih) / (fw * iw); d1.x = W / 2 - d1.w / 2; d1.y = H * .48 - d1.h / 2;
  const L = (a, b) => a + (b - a) * q, d = { x: L(d0.x, d1.x), y: L(d0.y, d1.y), w: L(d0.w, d1.w), h: L(d0.h, d1.h) };
  const cx = L(iw / 2, (fx + fw / 2) * iw), cy = L(ih / 2, (fy + fh / 2) * ih), sw = L(iw, fw * iw), sh = sw * d.h / d.w, sx = cx - sw / 2, sy = cy - sh / 2;
  g.save(); g.shadowColor = 'rgba(60,30,20,.3)'; g.shadowBlur = 28; rr(g, d.x - 6, d.y - 6, d.w + 12, d.h + 12, 14); g.fillStyle = '#fff'; g.fill(); g.restore();
  g.save(); rr(g, d.x, d.y, d.w, d.h, 10); g.clip(); g.drawImage(im, sx, sy, sw, sh, d.x, d.y, d.w, d.h);
  if (pr.mark) { const [mx, my, mw, mh] = pr.mark, k = ease.out(clamp((t - hold - 1) / .7)); if (k > 0) {
    const px = d.x + (mx * iw - sx) / sw * d.w, py = d.y + (my * ih - sy) / sh * d.h, pw = mw * iw / sw * d.w * k, ph = mh * ih / sh * d.h;
    g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(255,212,80,.55)'; rr(g, px, py, pw, ph, ph * .25); g.fill(); } }
  g.restore();
}
// brand reveal (owner logo, then the real cover) and the closing end card (logo, product name, cover, CTA)
function logoCard(g, im, cx, cy, w, a = 1) { const h = w * im.height / im.width; g.save(); g.globalAlpha *= a; g.shadowColor = 'rgba(60,30,20,.22)'; g.shadowBlur = 26; rr(g, cx - w / 2, cy - h / 2, w, h, w * .06); g.fillStyle = '#fff'; g.fill(); g.restore(); g.save(); g.globalAlpha *= a; g.drawImage(im, cx - w / 2, cy - h / 2, w, h); g.restore(); return h; }
function coverCard(g, im, cx, cy, h, rot = 0, a = 1) { const w = h * im.width / im.height; g.save(); g.globalAlpha *= a; g.translate(cx, cy); g.rotate(rot); g.shadowColor = 'rgba(40,20,10,.35)'; g.shadowBlur = 30; g.fillStyle = '#fff'; g.fillRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8); g.shadowBlur = 0; g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); }
function brandCard(g, kind, images, t) {
  const W = E.W, H = E.H, U = unit(), m = E.cfg.product?.images || {}, logo = images[m.logo], cover = images[m.cover];
  const a1 = clamp(t / .4), k1 = ease.outBack(clamp(t / .5)), a2 = clamp((t - .9) / .5), k2 = ease.out(clamp((t - .9) / .7));
  glow(g, W / 2, H * .45, U * .95, '#ffd9b0', .35);
  if (kind === 'brand') {
    if (logo) logoCard(g, logo, W / 2, H * (.27 - .02 * (1 - k1)), W * .8 * (.9 + .1 * k1), a1);
    if (cover && a2 > 0) coverCard(g, cover, W / 2, H * (.575 + .04 * (1 - k2)), H * .27, -.03, a2);
  } else {
    if (logo) logoCard(g, logo, W / 2, H * .16, W * .66 * (.9 + .1 * k1), a1);
    const a3 = clamp((t - .35) / .4); g.save(); g.globalAlpha *= a3;
    text(g, 'THE CALM MOM', W / 2, H * .335, { size: U * .085, color: '#3a2626', font: FONTS.title, weight: 700 });
    text(g, 'CHEAT CODE', W / 2, H * .335 + U * .1, { size: U * .085, color: '#3a2626', font: FONTS.title, weight: 700 }); g.restore();
    if (cover && a2 > 0) coverCard(g, cover, W / 2, H * (.585 + .03 * (1 - k2)), H * .23, .04, a2);
    // gentle CTA bump every 1.5 s after it lands (retention: the card never sits fully still)
    const ph = t > 2.7 ? ((t - 1.2) % 1.5) / 1.5 : 1, bump = 1 + .06 * Math.sin(Math.PI * clamp(ph / .25)) * (ph < .25 ? 1 : 0);
    g.save(); g.translate(W / 2, H * .8); g.scale(bump, bump); g.translate(-W / 2, -H * .8);
    overlayText(g, { text: "SEE WHAT'S INSIDE\nLINK IN BIO", style: 'title', y: .8, at: 1.2, size: .07 }, t, {}, null); g.restore();
  }
}
function drawProduct(g, pr, images, t, dur) {
  const W = E.W, H = E.H, U = unit(), k = ease.outBack(clamp(t / .5)), kind = pr.kind, facts = E.cfg.product || {};
  g.fillStyle = 'rgba(0,0,0,0)';
  const pop = (fn, a = 1) => { g.save(); g.globalAlpha *= clamp(t / .35) * a; g.translate(W / 2, H * .46); g.scale(.86 + .14 * k, .86 + .14 * k); g.translate(-W / 2, -H * .46); fn(); g.restore(); };
  const im = productImage(pr, images, kind);
  if (kind === 'cover' || kind === 'cta' || kind === 'stack' || kind === 'repair_guide') {
    glow(g, W / 2, H * .44, U * .9, '#ffb27a', .35);
    pop(() => {
      const w = U * (kind === 'cta' ? .5 : .62), h = w * 1.3, cx = W / 2, cy = H * (kind === 'cta' ? .4 : .45);
      if (kind === 'stack') { if (im) drawImageFit(g, im, cx, cy, w * 1.6, h * 1.3); else { g.save(); g.translate(cx - w * .55, cy); g.rotate(-.12); cheatSheet(g, -w * .42, -h * .4, w * .84); g.restore(); g.save(); g.translate(cx + w * .55, cy + h * .05); g.rotate(.12); samplePage(g, -w * .42, -h * .4, w * .84); g.restore(); drawCover(g, cx - w / 2, cy - h / 2, w, h); } }
      else if (im) drawImageFit(g, im, cx, cy, w * 1.2, h * 1.2);
      else { rr(g, cx - w / 2 - 14, cy - h / 2 - 14, w + 28, h + 28, 34); g.fillStyle = '#16121a'; g.fill(); drawCover(g, cx - w / 2, cy - h / 2, w, h); if (kind === 'repair_guide') { rr(g, cx - w / 2, cy + h * .3, w, h * .14, 6); g.fillStyle = '#7fae8e'; g.fill(); text(g, 'REPAIR GUIDE', cx, cy + h * .37, { size: w * .08, color: '#fff', font: FONTS.ui, weight: 900 }); } }
    });
  } else if (kind === 'sample_page' && im && pr.focus) { pop(() => pageFocus(g, im, pr, t, dur)); }
  else if (kind === 'sample_page') { pop(() => { if (im) drawImageFit(g, im, W / 2, H * .44, W * .86, H * .56); else samplePage(g, W * .08, H * .16, W * .84, { heading: pr.heading, tall: true }); }); }
  else if (kind === 'brand' || kind === 'end_card') { brandCard(g, kind, images, t); }
  else if (kind === 'cheat_sheet') { pop(() => { if (im) drawImageFit(g, im, W / 2, H * .44, W * .84, H * .56); else cheatSheet(g, W * .1, H * .17, W * .8); }); }
  else if (kind === 'fridge_cards') {
    g.fillStyle = '#d8dde2'; g.fillRect(-W, -H, W * 3, H * 3); glow(g, W * .3, H * .2, W, '#fff4e0', .25);
    if (im) drawImageFit(g, im, W / 2, H * .4, W * .84, H * .5);
    else { const n = 4, cols = ['#ff7a5c', '#7fae8e', '#f2b84a', '#e0607a']; for (let i = 0; i < n; i++) { const q = ease.outBack(clamp((t - i * .25) / .4)); if (q > 0) { g.save(); g.globalAlpha *= clamp(q); fridgeCard(g, W * (.3 + (i % 2) * .4), H * (.14 + Math.floor(i / 2) * .19), U * .34 * q, t, cols[i], i); g.restore(); } } }
  } else if (kind === 'count_up') {
    glow(g, W / 2, H * .4, U * .8, '#ffb27a', .3); const n = Math.round((facts.phrase_swaps ?? 73) * ease.out(clamp(t / Math.min(1.6, dur * .7))));
    // dark-on-cream: the stage is light, so the number is deep coral and the label dark ink (readable at 480p)
    text(g, String(n), W / 2, H * .38, { size: U * .32, color: '#c4513a', font: FONTS.ui, weight: 900, glow: 10, glowColor: 'rgba(255,200,150,.5)' });
    text(g, pr.detail || 'PHRASE SWAPS', W / 2, H * .5, { size: U * .08, color: '#4a3530', font: FONTS.title, weight: 700 });
  }
  if (pr.title) overlayText(g, { text: pr.title, style: 'title', y: .1, at: 0 }, t, {}, null);
  if (pr.detail) overlayText(g, { text: pr.detail, style: 'caption_card', y: .69, at: .3 }, t, {}, null);
  if (pr.cta) overlayText(g, { text: pr.cta, style: 'pill', y: .66, at: .2, color: PC.gold }, t, {}, null);
  if (!im && kind !== 'brand' && kind !== 'end_card' && E.cfg.markPlaceholders !== false) text(g, 'ILLUSTRATIVE MOCKUP — NOT FINAL PRODUCT ART', W / 2, H * .965, { size: U * .026, color: 'rgba(74,53,48,.72)', font: FONTS.ui, weight: 800 });
}

// interaction props: auto-add the preset's prop in a's hand; hand it to b at the transfer moment
function interactionProps(p, dur) {
  const props = (p.props || []).map(q => ({ ...q }));
  for (const it of p.interactions || []) {
    const def = INTERACTIONS[it.id], { at, len } = itTime(it, dur);
    if (def.prop && !props.some(q => q.attach?.actor === it.a || q.attach?.actor === it.b)) props.push({ id: def.prop, size: .07, attach: { actor: it.a, hand: 'F' } });
    if (def.transfer) for (const q of props) if (q.attach?.actor === it.a && !q.attach.handoff) q.attach = { ...q.attach, handoff: { to: it.b, at: at + def.transfer.at * len } };
  }
  return props;
}
// ---------------------------------------------------------------- shot
const GRADE_OP = 'soft-light';
export function drawParentingShot(g, t, info, images = {}) {
  const p = info.shot.params.parenting;
  if (p.split) return drawSplit(g, t, info, images);
  drawScene(g, t, info.shot, p, info.dur, images);
}
// split screen (series format): the reaction that goes wrong on top, the one that works below, one shared clock.
// The speaking panel is lit with a coloured frame; the other is dimmed. Each panel renders as a full 9:16 scene into
// an offscreen canvas and shows the band crop_y..crop_y+0.5 of it (where the actors stand).
let TEXT_TOP = .06;   // highest y (fraction of H) a speech/shout bubble may reach; split panels raise it to their band
const SPLIT_OFF = {}, SPLIT_COL = { top: '#e0473a', bottom: '#2fb5a3' };
function drawSplit(g, t, info, images) {
  const W = E.W, H = E.H, sp = info.shot.params.parenting.split, cy = sp.crop_y ?? .34, act = sp.active || 'both', labels = sp.labels || ['THE SNAP', 'THE SWAP'];
  for (const [i, k] of ['top', 'bottom'].entries()) {
    const pn = sp[k]; let off = SPLIT_OFF[k];
    if (!off || off.width !== W || off.height !== H) { off = SPLIT_OFF[k] = document.createElement('canvas'); off.width = W; off.height = H; }
    const og = off.getContext('2d'); og.setTransform(1, 0, 0, 1, 0, 0); og.clearRect(0, 0, W, H);
    TEXT_TOP = cy + .085; drawScene(og, t, { id: `${info.shot.id}:${k}`, set: pn.set }, { ...pn, beat: info.shot.params.parenting.beat }, info.dur, images, { safeArea: false }); TEXT_TOP = .06;
    const y0 = i * H / 2, lit = act === 'both' || act === k;
    g.drawImage(off, 0, cy * H, W, H / 2, 0, y0, W, H / 2);
    if (!lit) { g.save(); g.fillStyle = 'rgba(12,8,14,.62)'; g.fillRect(0, y0, W, H / 2); g.restore(); }
    else if (act !== 'both') { g.save(); g.strokeStyle = SPLIT_COL[k]; g.lineWidth = unit() * .012; g.shadowColor = SPLIT_COL[k]; g.shadowBlur = unit() * .03; g.strokeRect(g.lineWidth / 2, y0 + g.lineWidth / 2, W - g.lineWidth, H / 2 - g.lineWidth); g.restore(); }
    const size = unit() * .036, lw = measure(g, labels[i], size, FONTS.ui, 900) + size * 1.4;
    g.save(); g.globalAlpha = lit ? 1 : .55; rr(g, W * .04, y0 + H * .018, lw, size * 1.7, size * .85); g.fillStyle = SPLIT_COL[k]; g.fill();
    text(g, labels[i], W * .04 + lw / 2, y0 + H * .018 + size * 1.2, { size, color: '#fff6ea', font: FONTS.ui, weight: 900 }); g.restore();
  }
  g.save(); g.fillStyle = '#1c1418'; g.fillRect(0, H / 2 - unit() * .006, W, unit() * .012); g.restore();
  if (sp.tag) { const size = unit() * .03, lw = measure(g, sp.tag, size, FONTS.ui, 900) + size * 1.4; g.save(); rr(g, W * .96 - lw, H * .018, lw, size * 1.7, size * .85); g.fillStyle = 'rgba(28,20,24,.78)'; g.fill(); text(g, sp.tag, W * .96 - lw / 2, H * .018 + size * 1.2, { size, color: '#ffd98a', font: FONTS.ui, weight: 900 }); g.restore(); }
}
function drawScene(g, t, shot, p, dur, images = {}, { safeArea = true } = {}) {
  const set = SETS[shot.set], so = p.set_options || {}; CUR = `${shot.id} @${Math.floor(t * 2) / 2}s`;
  const time = so.time || set.time || 'day', emotion = p.emotion;
  const actors = buildActors(p, shot, t, dur);
  const props = interactionProps(p, dur);
  const cam = reframe(camera(p, actors, props, t, dur), p, actors, t);
  const sm = (p.effects || []).find(e => (e.id === 'smash' || e.id === 'jolt') && t >= (e.at ?? 0) && t < (e.at ?? 0) + .45);
  if (sm) { const k = (t - (sm.at ?? 0)) / .45, amp = unit() * (sm.id === 'jolt' ? .014 : .028) * (sm.intensity ?? 1) * (1 - k) ** 2; g.save(); g.translate(Math.sin(t * 91) * amp, Math.cos(t * 77) * amp * .7); }
  // background (slight parallax), set objects, actors + mid props sorted by depth, foreground props
  if (set.painter === 'bigworld') drawGiantWorld(g, t, { ...cam, x: cam.x * .5 });
  else layer(g, cam, .92, () => { drawRoomBack(g, set, emotion, time, t, shot.set); drawSetLayer(g, shot.set, 'back', { ...so, time, t }); });
  layer(g, cam, 1, () => {
    if (set.painter !== 'bigworld') drawSetLayer(g, shot.set, 'mid', { ...so, time, t });
    const items = [...Object.values(actors).map(a => ({ y: a.y + (a.contact ? .5 : 0), draw: () => drawFigure(g, a) })),
      ...props.filter(q => (q.layer || 'mid') === 'mid').map(q => ({ y: q.attach ? 1e6 : q.y * E.H - .1, draw: () => drawProp(g, q, actors, t, images) })),
      ...props.filter(q => q.layer === 'back').map(q => ({ y: -1e6, draw: () => drawProp(g, q, actors, t, images) }))];
    items.sort((a, b) => a.y - b.y).forEach(i => i.draw());
  });
  layer(g, cam, 1.08, () => props.filter(q => q.layer === 'front').forEach(q => drawProp(g, q, actors, t, images)));
  // over-shoulder foreground: the other actor as a soft, darkened near-camera shape
  if (p.camera === 'over_shoulder') { const other = Object.values(actors).find(a => a.id !== p.focus); if (other) blurLayer(g, 6, (gg) => { gg.save(); gg.globalAlpha = .92; drawFigure(gg, { ...other, x: E.W * (other.facing > 0 ? .12 : .88), y: E.H * 1.25, s: other.s * 2.6, outline: false, look: [0, 0] }); gg.restore(); }); }
  if (sm) g.restore();
  // grade: palette mood + time of day, never recolouring skin heavily
  const pal = EMOTIONS[emotion]; if (pal[4] > 0) veil(g, pal[3], pal[4], GRADE_OP);
  if (p.warmth) { veil(g, '#ffb070', .12 * p.warmth, 'soft-light'); glow(g, E.W / 2, E.H * .55, E.W * .9, '#ffb27a', .1 * p.warmth); }
  for (const e of p.effects || []) effect(g, e, t, dur, actors, cam);
  // safe-area check for the focus face (9:16 captions occupy ~72–86%)
  const F = actors[p.focus]; if (safeArea && F && t > .05 && t < dur - .05) { const [sx, sy] = toScreen(cam, headPos(F)); if (sx < E.W * .04 || sx > E.W * .96 || sy < E.H * .04 || sy > E.H * .74) warn(`${shot.id}: focus face outside safe area at ${t.toFixed(2)}s (${(sx / E.W).toFixed(2)}, ${(sy / E.H).toFixed(2)})`); }
  if (p.product) drawProduct(g, p.product, images, t, dur);
  if (p.headline) overlayText(g, { text: p.headline, style: 'title', y: p.headline_y ?? .14, at: 0 }, t, actors, cam);
  for (const x of p.texts || []) overlayText(g, x, t, actors, cam);
}
export function registerParentingShots(images = {}) { for (const s of E.shots) if (s.params?.parenting) registerShot(s.id, { draw(g, t, info) { drawParentingShot(g, t, info, images); } }); }
