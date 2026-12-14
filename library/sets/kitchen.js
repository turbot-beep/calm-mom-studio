// library/sets/kitchen.js — family kitchen. Key light: pendant lamp over the table; window behind.
// o.temp 0..1 (cool tension -> warm connection), o.clutter 0..1 (stress props), o.lamp 0..1, o.warmth extra glow.
import { E, V, layer, backdrop, rr, seg, poly, linGrad, glow, alpha, shade } from '/engine/core.js';
import * as FX from '/engine/fx2d.js';
import { tempMood } from '../color.js';
import { coffeeMug, toys, laundryBasket, clothesPile } from '../props.js';

export const kitchenGround = () => E.H * V(0.8, 0.68);
export function kitchen(g, t, cam, o = {}) {
  const M = o.mood ? tempMood(o.mood === 'interiorCool' ? 0 : 1) : tempMood(o.temp ?? 1);
  const GY = kitchenGround(), CX = E.W / 2, lampOn = o.lamp ?? 1, clutter = o.clutter ?? 0;
  const wall = shade(M.wall, -0.25), wallDark = shade(M.wall, -0.55);
  layer(g, cam, 0.15, (g) => { backdrop(g, M.sky); FX.stars(g, t, { count: 30, area: [-E.W, 0, E.W * 3, E.H * 0.4], color: '#fff2e0' }); });
  layer(g, cam, 0.5, (g) => {
    const wx = CX - V(560, 430), wy = GY - V(620, 1000), ww = V(520, 420), wh = V(380, 520);
    g.fillStyle = linGrad(g, 0, -E.H, 0, GY, [wallDark, wall]);
    g.beginPath(); g.rect(-E.W * 1.5, -E.H, E.W * 4, GY + E.H); g.rect(wx + ww, wy, -ww, wh); g.fill('evenodd');
    FX.windowFrame(g, { x: wx, y: wy, w: ww, h: wh, cols: 2, rows: 2, frame: wallDark, bar: 10 }, (g, x, y, w, h) => {
      g.fillStyle = linGrad(g, 0, y, 0, y + h, M.sky); g.fillRect(x, y, w, h);
      FX.sun(g, x + w * 0.62, y + h * 0.78, 34, '#fff1d8', M.key, 4);
      FX.skyline(g, { x, y: y + h, w, maxH: h * 0.35, color: alpha(wallDark, 0.85), windowColor: alpha(M.practical, 0.7), seed: 12 });
      FX.tree(g, x + w * 0.15, y + h, 1.3, alpha(wallDark, 0.9));
    });
    glow(g, wx + ww / 2, wy + wh / 2, ww * 0.9, M.key, 0.12);
    const shy = GY - V(560, 880);
    rr(g, CX + V(120, 80), shy, V(420, 360), 12, 4); g.fillStyle = wallDark; g.fill();
    [0, 1, 2, 3].forEach(i => { rr(g, CX + V(150, 105) + i * V(90, 78), shy - 54 - (i % 2) * 14, 44, 54 + (i % 2) * 14, 8); g.fillStyle = alpha(shade(M.practical, -0.35), 0.8); g.fill(); });
    const px = CX + V(360, 320), py = GY - V(470, 760);   // child's heart drawing on the wall
    rr(g, px, py, 110, 130, 6); g.fillStyle = '#efe2cf'; g.fill(); g.save(); g.translate(px + 55, py + 70);
    g.strokeStyle = '#e0607a'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 30); g.bezierCurveTo(-60, -10, -20, -50, 0, -18); g.bezierCurveTo(20, -50, 60, -10, 0, 30); g.stroke(); g.restore();
    if (o.clock) FX.clock(g, CX - V(60, 10), GY - V(700, 1100), 34, o.clockTime ?? (9 * 3600 + 14 * 60 + t * 2), { face: '#e9e2ea' });
  });
  layer(g, cam, 0.7, (g) => {
    const cx0 = CX + V(220, 200), ctop = GY - 120;
    FX.counter(g, { x: cx0, y: ctop, w: V(900, 700), h: 120, color: shade(M.wall, -0.5), top: shade(M.wall, -0.15), doors: 5 });
    if (clutter > 0) { coffeeMug(g, cx0 + 70, ctop, 1.1, { cold: true, t }); if (clutter > 0.4) { rr(g, cx0 + 140, ctop - 40, 90, 40, 6); g.fillStyle = alpha('#d8d0c4', 0.85); g.fill(); rr(g, cx0 + 150, ctop - 62, 70, 22, 6); g.fill(); } }
    g.fillStyle = linGrad(g, 0, GY - 30, 0, GY + 700, [shade(M.floor, 0.05), M.dark]); g.fillRect(-E.W * 1.5, GY - 30, E.W * 4, E.H * 2);
    FX.floorLines(g, GY - 30, GY + 700, 'rgba(0,0,0,.2)', 0.07);
  });
  const lx = CX + (o.lampX ?? 0), ly = GY - V(560, 880);
  layer(g, cam, 0.92, (g) => {
    seg(g, [[lx, -E.H], [lx, ly - 40]], 4, '#120c10');
    poly(g, [[lx - 70, ly + 10], [lx + 70, ly + 10], [lx + 30, ly - 44], [lx - 30, ly - 44]], '#1c1418');
    if (lampOn > 0) { rr(g, lx - 54, ly + 6, 108, 10, 5); g.fillStyle = alpha('#fff2d6', lampOn); g.fill();
      FX.lightCone(g, lx, ly + 10, { angle: Math.PI / 2, spread: 0.55, len: V(700, 1000), color: M.key, a: 0.16 * lampOn });
      glow(g, lx, ly + 14, 180, M.key, 0.55 * lampOn); FX.pool(g, lx, GY + 10, V(520, 440), 70, M.key, 0.25 * lampOn); }
    if (o.warmth) glow(g, CX, GY - V(300, 420), V(1100, 900), '#ffb27a', 0.22 * o.warmth);
  });
  if (clutter > 0) layer(g, cam, 1.0, (g) => {   // floor clutter: toys + laundry
    toys(g, GY + 30, clutter, 21); if (clutter > 0.3) laundryBasket(g, CX - V(380, 330), GY + 40, 1.1, { overflow: clutter });
    if (clutter > 0.6) clothesPile(g, CX + V(380, 320), GY + 60, 1, 7);
  });
  return { GY, CX, M, lamp: [lx, ly] };
}
export function kitchenTable(g, x, GY, s = 1, o = {}) {
  const top = GY - 112 * s, w = (o.w ?? 300) * s, c = o.color || '#2a1c1e';
  seg(g, [[x - w / 2 + 20 * s, top], [x - w / 2 + 26 * s, GY]], 10 * s, shade(c, -0.2)); seg(g, [[x + w / 2 - 20 * s, top], [x + w / 2 - 26 * s, GY]], 10 * s, shade(c, -0.2));
  rr(g, x - w / 2, top - 12 * s, w, 16 * s, 6 * s); g.fillStyle = c; g.fill();
  g.fillStyle = 'rgba(255,214,160,.35)'; g.fillRect(x - w / 2 + 6, top - 12 * s, w - 12, 3 * s);
  return { top: top - 12 * s };
}
export function plate(g, x, y, s = 1) { g.fillStyle = '#e9e1d6'; g.beginPath(); g.ellipse(x, y - 3 * s, 46 * s, 9 * s, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(x, y - 4 * s, 30 * s, 5 * s, 0, 0, 7); g.fill(); }
