// library/color.js — colour psychology presets. Tension = cool, desaturated; connection = warm, glowing.
import { E, mood, mix, veil, glow, clamp } from '/engine/core.js';
// blend two moods colour by colour (k 0 -> a, 1 -> b)
export function moodMix(a, b, k) {
  const A = typeof a === 'string' ? mood(a) : a, B = typeof b === 'string' ? mood(b) : b, out = {};
  for (const key of Object.keys(A)) out[key] = Array.isArray(A[key]) ? A[key].map((c, i) => mix(c, B[key]?.[i] ?? B[key]?.[B[key].length - 1] ?? c, k)) : mix(A[key], B[key] ?? A[key], k);
  return out;
}
// emotional temperature: 0 = tense (interiorCool), 0.5 = neutral evening, 1 = warm connection (interiorWarm)
export const tempMood = (temp) => moodMix('interiorCool', 'interiorWarm', clamp(temp));
// stress grade: desaturating cool veil for overwhelm (k 0..1); keep it subtle (0.2–0.5)
export function stressGrade(g, k) { if (k <= 0) return; veil(g, '#3a4466', 0.22 * k, 'color'); veil(g, '#101426', 0.18 * k); }
// warmth grade: soft amber lift for connection moments (k 0..1)
export function warmGrade(g, k) { if (k <= 0) return; veil(g, '#ffb070', 0.1 * k, 'soft-light'); glow(g, E.W / 2, E.H * 0.55, E.W * 0.9, '#ffb27a', 0.12 * k); }
