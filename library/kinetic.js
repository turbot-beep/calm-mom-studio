// Kinetic captions (retention style): one word at a time in the middle of the frame; keywords flagged `pop: true`
// on the word (tools/retention_pass.py) land big with a gradient fill and stay up while the next words run beneath,
// with the word before them riding small on top ("over / 5 MILLION / every month"). Reference: owner's retention
// references (Dec 2026). Pure drawing: reads E.words only.
import { E, clamp, ease, text, measure, FONTS } from '../engine/core.js';

const GRADS = [['#fff36b', '#ffb21c'], ['#ff7ad9', '#b84dff'], ['#7ff0c8', '#2fb8ff'], ['#ffc06b', '#ff6a3d']];
const HOLD = 1.7;      // how long a popped keyword stays up
const BREAK = .6;      // a pause this long between words ends the phrase (and clears the keyword)

function gradText(g, s, x, y, size, k, a) {
  const [c0, c1] = GRADS[k % GRADS.length], gr = g.createLinearGradient(0, y - size * .5, 0, y + size * .5);
  gr.addColorStop(0, c0); gr.addColorStop(1, c1);
  text(g, s, x, y, { size, font: FONTS.ui, weight: 900, color: gr, stroke: size * .14, strokeColor: 'rgba(40,20,30,.78)', glow: size * .25, glowColor: 'rgba(0,0,0,.35)', alpha: a });
}
const fit = (g, s, size, maxW, weight = 900, font = FONTS.ui) => size * Math.min(1, maxW / Math.max(1, measure(g, s, size, font, weight)));

export function kinetic(g, t, o = {}, yOverride) {
  const words = E.words; if (!words || !words.length) return;
  let i = -1; for (let k = words.length - 1; k >= 0; k--) if (t >= words[k].start - .04) { i = k; break; }
  if (i < 0) return; const w = words[i], next = words[i + 1];
  if (t > Math.min(w.end + .45, next ? next.start + .02 : 1e9)) return;
  const W = E.W, H = E.H, U = Math.min(W, H), cy = H * (yOverride ?? o.y ?? .6), clean = s => s.trim().replace(/^["“]+|["”,.;:!?]+$/g, '');
  // keyword still on screen? (popped within HOLD, same phrase)
  let p = -1; for (let k = i; k >= 0 && k > i - 6; k--) { if (k < i && words[k + 1].start - words[k].end > BREAK) break; if (words[k].pop) { p = k; break; } }
  if (p >= 0 && t - words[p].start > HOLD && p !== i) p = -1;
  const pops = words.slice(0, (p >= 0 ? p : i) + 1).filter(x => x.pop).length;   // colour rotates per keyword
  if (p >= 0) {
    const kw = clean(words[p].word).toUpperCase(), lt = t - words[p].start, big = fit(g, kw, U * .16, W * .86), k = ease.outBack(clamp(lt / .22));
    const ky = cy - U * .03;
    g.save(); g.translate(W / 2, ky); g.scale(1.45 - .45 * k, 1.45 - .45 * k); gradText(g, kw, 0, 0, big, pops - 1, clamp(lt / .1)); g.restore();
    const lead = p > 0 && words[p].start - words[p - 1].end < BREAK ? clean(words[p - 1].word) : '';
    if (lead) text(g, lead.toLowerCase(), W / 2, ky - big * .62, { size: U * .055, font: FONTS.ui, weight: 800, color: '#fff', stroke: U * .012, strokeColor: 'rgba(40,20,30,.75)', alpha: clamp(lt / .1) });
    if (i !== p) word(g, clean(w.word), W / 2, ky + big * .66, t - w.start, U * .062);
  } else word(g, clean(w.word), W / 2, cy, t - w.start, U * .075);
}
function word(g, s, x, y, lt, size) {
  const k = ease.out(clamp(lt / .12)), sz = fit(g, s, size, E.W * .86, 800);
  g.save(); g.translate(x, y); g.scale(1.18 - .18 * k, 1.18 - .18 * k);
  text(g, s, 0, 0, { size: sz, font: FONTS.ui, weight: 800, italic: true, color: '#ffffff', stroke: sz * .16, strokeColor: 'rgba(40,20,30,.8)', alpha: clamp(lt / .08) });
  g.restore();
}
