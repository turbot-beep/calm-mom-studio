// library/text.js — on-screen text presets (upper safe area for 9:16, captions sit at ~79%).
import { E, V, S, ease, prog, text, FONTS, rr } from '/engine/core.js';
export function titleTop(g, t, str, a = 1, y = E.H * 0.17) {
  const k = ease.out(prog(t, 0, 0.35)) * a; if (k <= 0) return;
  g.save(); g.globalAlpha *= k; g.translate(E.W / 2, y); const s = 0.92 + 0.08 * k; g.scale(s, s);
  const lines = Array.isArray(str) ? str : [str];
  // soft dark scrim so titles read over bright windows / skies
  g.save(); g.globalAlpha *= 0.55; g.fillStyle = 'rgba(10,6,12,1)'; g.filter = 'blur(28px)'; g.beginPath(); g.ellipse(0, (lines.length - 1) * V(35, 42), E.W * 0.42, V(60, 70) + lines.length * V(30, 36), 0, 0, 7); g.fill(); g.restore();
  lines.forEach((ln, i) => text(g, ln, 0, i * V(70, 84), { size: V(56, 70), color: i === lines.length - 1 ? S().ui.gold : S().ui.cream, glow: 22, glowColor: 'rgba(255,170,90,.55)', font: FONTS.title, weight: 700, align: 'center' }));
  g.restore();
}
export function pill(g, str, cx, cy, a = 1, o = {}) {
  if (a <= 0) return; const w = o.w ?? V(320, 380), h = o.h ?? 76; g.save(); g.globalAlpha *= a; g.translate(cx, cy); const s = 0.9 + 0.1 * ease.outBack(a); g.scale(s, s);
  rr(g, -w / 2, -h / 2, w, h, h / 2); g.fillStyle = o.color || '#ff8a6a'; g.fill();
  text(g, str, 0, 0, { size: o.size ?? V(36, 40), color: o.ink || '#2a1216', font: FONTS.ui, weight: 900, align: 'center' }); g.restore();
}
