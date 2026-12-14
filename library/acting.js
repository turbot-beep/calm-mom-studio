// library/acting.js — reusable character-acting presets: poses, gesture beats with hesitation, stillness.
// Pose coords: rig local space (feet y=0, up -y, facing +x). Combine with posesAt / breathe from the rig.
import { lerp, clamp, ease, prog, key } from '/engine/core.js';
import { POSES, posesAt, breathe, blendPose } from '/engine/rig2d.js';

export const ACT = {
  ...POSES,
  slump:      { ...POSES.sad, head: [14, -186], sh: [8, -164] },                                     // shoulders down, defeated
  holdBasket: { ...POSES.holdFront, eF: [18, -126], hF: [40, -118], eB: [12, -128], hB: [34, -120] },
  raiseHand:  { ...POSES.stand, head: [0, -210], sh: [-2, -175], eF: [10, -206], hF: [28, -246], eB: [-8, -138], hB: [-12, -104] }, // hand up in frustration
  stopHand:   { ...POSES.stand, head: [-4, -206], sh: [-3, -173], eF: [14, -190], hF: [22, -222], eB: [-8, -138], hB: [-12, -104] }, // freezes mid-air
  exhale:     { ...POSES.stand, head: [6, -200], sh: [2, -170], eF: [16, -140], hF: [24, -170], eB: [-8, -134], hB: [-12, -100] },    // hand to chest, head drops
  handOnChest:{ ...POSES.stand, eF: [18, -142], hF: [12, -160] },
  explainHard:{ ...POSES.explain, eF: [28, -146], hF: [58, -170], eB: [20, -140], hB: [44, -164] },
  kneelOpen:  { ...POSES.kneel, eF: [40, -126], hF: [72, -140], eB: [26, -130], hB: [56, -150] },
  kidTantrum: { ...POSES.stand, head: [6, -198], sh: [2, -168], eF: [26, -150], hF: [20, -128], eB: [-20, -150], hB: [-28, -128], kF: [10, -50], fF: [14, 0], kB: [-10, -50], fB: [-16, 0] },
  kidFloor:   { head: [24, -96], sh: [16, -70], hip: [0, -22], eF: [44, -60], hF: [70, -40], eB: [30, -66], hB: [52, -52], kF: [40, -24], fF: [72, -4], kB: [30, -20], fB: [60, 0] }, // tantrum on the floor
};

// act(t, beats): a gesture timeline with HOLDS. beats = [[t, poseName|pose, blendSeconds?], …].
// Long blends read as hesitation; equal consecutive poses read as stillness. Adds breathing unless still=true.
export function act(t, beats, o = {}) {
  let cur = beats[0][1]; let p = typeof cur === 'string' ? ACT[cur] : cur;
  for (let i = 1; i < beats.length; i++) {
    const [ti, pi, bl = 0.35] = beats[i]; if (t < ti) break;
    const to = typeof pi === 'string' ? ACT[pi] : pi; const k = clamp((t - ti) / bl);
    p = blendPose(p, to, k);
  }
  return o.still ? p : breathe(p, t, o.breath ?? 1, o.seed ?? 0);
}
// sob: rhythmic head/shoulder hitch for crying characters (amount 0..1)
export function sob(p, t, amount = 1) { const h = Math.abs(Math.sin(t * 7)) * 4 * amount; return { ...p, head: [p.head[0], p.head[1] + h], sh: [p.sh[0], p.sh[1] + h * 0.5] }; }
// exhale breath: visible soft breath puffs from the mouth (use with ACT.exhale + expr 'exhale')
export function breathPuff(g, x, y, t, start, color = 'rgba(255,240,225,.5)') {
  const k = prog(t, start, start + 1.4); if (k <= 0 || k >= 1) return;
  for (let i = 0; i < 3; i++) { const q = clamp(k * 1.3 - i * 0.15); if (q <= 0) continue; g.fillStyle = color.replace(/[\d.]+\)$/, `${0.5 * (1 - q)})`); g.beginPath(); g.ellipse(x + q * 90 + i * 10, y - q * 20, 12 + q * 26, 8 + q * 14, 0, 0, 7); g.fill(); }
}
// expression timeline: exprAt(t, [[0,'exhausted'],[1.2,'frustrated'],[2,'exhale']])
export const exprAt = (t, keys) => { let e = keys[0][1]; for (const [ti, ex] of keys) if (t >= ti) e = ex; return e; };
// stillness helper: camera drift amount that collapses toward 0 for intentional stillness moments
export const stillCam = (t, dur, amt = 1) => amt * 0.02 * ease.inOut(clamp(t / dur));
