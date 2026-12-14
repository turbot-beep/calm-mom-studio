// library/sets/rooms.js — compact reusable rooms for montage vignettes (bedtime, bath time, front door).
import { E, V, layer, backdrop, rr, seg, circle, linGrad, glow, alpha, shade } from '/engine/core.js';
import * as FX from '/engine/fx2d.js';
import { tempMood } from '../color.js';
import { toys } from '../props.js';
const ground = () => E.H * V(0.8, 0.68);

// night bedroom: moonlit window, small bed, night-light glow
export function bedroom(g, t, cam, o = {}) {
  const M = { ...tempMood(o.temp ?? 0.2) }, GY = ground(), CX = E.W / 2;
  layer(g, cam, 0.15, (g) => backdrop(g, ['#0c1028', '#1a2048', '#2a3060']));
  layer(g, cam, 0.5, (g) => {
    g.fillStyle = linGrad(g, 0, -E.H, 0, GY, ['#141830', '#262a4a']); g.beginPath(); const wx = CX + V(80, 60), wy = GY - V(560, 900), ww = V(380, 340), wh = V(320, 400);
    g.rect(-E.W * 1.5, -E.H, E.W * 4, GY + E.H); g.rect(wx + ww, wy, -ww, wh); g.fill('evenodd');
    FX.windowFrame(g, { x: wx, y: wy, w: ww, h: wh, cols: 2, rows: 2, frame: '#0e1022', bar: 9 }, (g, x, y, w, h) => { g.fillStyle = linGrad(g, 0, y, 0, y + h, ['#101838', '#2a3a70']); g.fillRect(x, y, w, h); FX.stars(g, t, { count: 30, area: [x, y, w, h * 0.7] }); FX.moon(g, x + w * 0.7, y + h * 0.3, 26); });
    FX.godRays(g, wx + ww / 2, wy + wh / 2, { color: '#b8c8ff', a: 0.08, count: 5, len: 900, angle: Math.PI * 0.62, spread: 0.3 });
  });
  layer(g, cam, 0.8, (g) => { g.fillStyle = linGrad(g, 0, GY - 20, 0, GY + 600, ['#20243e', '#0c0e1c']); g.fillRect(-E.W * 1.5, GY - 20, E.W * 4, E.H * 2);
    FX.bed(g, { x: CX - V(80, 70), y: GY, w: V(460, 420), color: '#5a5aa0', frame: '#1a1a30' });
    circle(g, CX + V(380, 300), GY - 40, 14, '#ffd59a'); glow(g, CX + V(380, 300), GY - 40, 160, '#ffd59a', 0.4); });
  return { GY, CX, M: { ...M, rim: '#b8c8ff', key: '#cbd6ff' } };
}
// bathroom: tiled wall, tub with bubbles and splashes
export function bathroom(g, t, cam, o = {}) {
  const M = tempMood(o.temp ?? 0.3), GY = ground(), CX = E.W / 2;
  layer(g, cam, 0.5, (g) => { g.fillStyle = linGrad(g, 0, -E.H, 0, GY, ['#24384a', '#3a5468']); g.fillRect(-E.W * 1.5, -E.H, E.W * 4, GY + E.H);
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 3; for (let y = GY; y > -E.H; y -= 70) { g.beginPath(); g.moveTo(-E.W, y); g.lineTo(E.W * 2, y); g.stroke(); } for (let x = -E.W; x < E.W * 2; x += 70) { g.beginPath(); g.moveTo(x, -E.H); g.lineTo(x, GY); g.stroke(); }
    glow(g, CX, GY - V(700, 1000), 260, '#e8f4ff', 0.35); });
  layer(g, cam, 0.8, (g) => { g.fillStyle = linGrad(g, 0, GY, 0, GY + 600, ['#2a3a48', '#121a22']); g.fillRect(-E.W * 1.5, GY - 10, E.W * 4, E.H * 2); });
  return { GY, CX, M: { ...M, rim: '#cfe8ff', key: '#e8f4ff' }, tub: (g, s = 1) => { // call after drawing the child so the tub hides the legs
    const tw = V(520, 480) * s, th = 170 * s; rr(g, CX - tw / 2, GY - th, tw, th, 40 * s); g.fillStyle = '#e8eef4'; g.fill(); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(CX - tw / 2 + 20, GY - th * 0.4, tw - 40, 10);
    for (let i = 0; i < 14; i++) circle(g, CX - tw / 2 + 40 + i * (tw - 80) / 13, GY - th - 4 + Math.sin(i * 2 + t * 2) * 6, (16 + (i % 3) * 8) * s, '#f6fbff');
    for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * 0.3, k = ((t * 1.3 + i * 0.13) % 1); circle(g, CX + Math.cos(a) * 200 * k, GY - th - 60 * s + Math.sin(a) * 200 * k + 300 * k * k, 7 * (1 - k), '#bfe0ff'); } } };
}
// front door / hallway: shoes, coats, the next meltdown at the door
export function hallway(g, t, cam, o = {}) {
  const M = tempMood(o.temp ?? 0.4), GY = ground(), CX = E.W / 2;
  layer(g, cam, 0.5, (g) => { g.fillStyle = linGrad(g, 0, -E.H, 0, GY, [shade(M.wall, -0.5), shade(M.wall, -0.2)]); g.fillRect(-E.W * 1.5, -E.H, E.W * 4, GY + E.H);
    FX.door(g, { x: CX + V(140, 120), y: GY, w: 200, h: V(440, 520), color: shade(M.wall, -0.6), open: 0.15, light: '#ffe6b0' });
    for (let i = 0; i < 3; i++) { seg(g, [[CX - V(300, 260) + i * 90, GY - V(520, 640)], [CX - V(300, 260) + i * 90, GY - V(470, 590)]], 6, '#1a1214'); rr(g, CX - V(330, 290) + i * 90, GY - V(470, 590), 60, 170, 20); g.fillStyle = ['#7a4a3a', '#3a5a7a', '#6a6a3a'][i]; g.fill(); } });
  layer(g, cam, 0.8, (g) => { g.fillStyle = linGrad(g, 0, GY, 0, GY + 600, [shade(M.floor, 0.05), M.dark]); g.fillRect(-E.W * 1.5, GY - 10, E.W * 4, E.H * 2); toys(g, GY + 40, 0.3, 5);
    for (let i = 0; i < 4; i++) { rr(g, CX - 80 + i * 60, GY + 40 + (i % 2) * 20, 50, 20, 8); g.fillStyle = ['#e0504a', '#e0504a', '#3a6ea5', '#3a6ea5'][i]; g.fill(); } });
  return { GY, CX, M };
}
