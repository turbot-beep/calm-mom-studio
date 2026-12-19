// engine/parenting-art.js — vector drawing for parenting catalog objects, rooms and product presentations.
// Browser-only (imports shared /library drawing for product mockups and the giant-world metaphor).
import { E, circle, ring, seg, poly, rr, shade, mix, alpha, text, linGrad, glow, rng, clamp, ease, FONTS } from './core.js';
import * as FX from './fx2d.js';
import { OBJECTS, SETS, EMOTIONS } from './parenting-catalog.js';
import { drawCover, samplePage, cheatSheet, fridgeCard } from '/library/product.js';
import { bigworld } from '/library/sets/bigworld.js';

const fill = (g, c) => { g.fillStyle = c; g.fill(); };
const box = (g, x, y, w, h, c, r = 5) => { rr(g, x, y, w, h, r); fill(g, c); };
const oval = (g, x, y, rx, ry, c) => { g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, Math.PI * 2); fill(g, c); };
const ink = '#5a463c';
const DEFAULT_STATE = { coffee_cold: 'cold', coffee_hot: 'hot', coffee: 'cold', tea: 'hot', laundry_basket: 'full', laundry: 'overflowing', night_light: 'on', lamp: 'on', broken_cracker: 'broken', bathtub: 'empty', kid_bed: 'made' };

// drawObject(g, id, x, y, size, {color, rotation, state, flip, t, time, label}) — bottom-centre anchored at (x, y).
export function drawObject(g, id, x, y, size, opts = {}) {
  const spec = OBJECTS[id]; if (!spec) throw Error(`Unknown object: ${id}`);
  const [shape, baseC, label] = spec, c = opts.color || baseC, st = opts.state || DEFAULT_STATE[id], t = opts.t || 0;
  g.save(); g.translate(x, y); g.rotate(opts.rotation || 0); g.scale((opts.flip ? -1 : 1) * size / 100, size / 100);
  const b = (x, y, w, h, co = c, r = 5) => box(g, x, y, w, h, co, r), o = (x, y, rx, ry, co = c) => oval(g, x, y, rx, ry, co), l = (a, bb, co = ink, w = 3) => seg(g, [a, bb], w, co);
  const shadow = (w = 46) => oval(g, 0, -1, w, 5, 'rgba(40,25,20,.16)');
  switch (shape) {
    case 'cracker': shadow(42); b(-44, -58, 88, 57, c, 8); for (let a = -29; a <= 29; a += 19) for (let j = -45; j <= -12; j += 16) circle(g, a, j, 2.6, shade(c, -.32)); break;
    case 'broken': shadow(50); for (const d of [-1, 1]) { g.save(); g.translate(d * 6, 0); g.rotate(d * .08); g.scale(d, 1); poly(g, [[4, -57], [44, -57], [44, -1], [7, -1], [13, -13], [3, -25], [12, -39]], c); for (let a = 22; a < 40; a += 13) for (let j = -44; j < -8; j += 15) circle(g, a, j, 2.4, shade(c, -.32)); g.restore(); } circle(g, -2, -4, 3, shade(c, -.1)); circle(g, 5, -8, 2, shade(c, -.1)); break;
    case 'crumbs': { const r = rng(7); for (let i = 0; i < 16; i++) circle(g, (r() - .5) * 90, -2 - r() * 6, 2 + r() * 3.5, shade(c, (r() - .5) * .3)); break; }
    case 'toast': shadow(40); b(-40, -62, 80, 61, shade(c, -.2), 18); b(-33, -54, 66, 50, shade(c, .35), 12); break;
    case 'cookie': shadow(34); circle(g, 0, -36, 36, c); for (const [a, j] of [[-15, -41], [12, -50], [17, -27], [-8, -19], [0, -34]]) circle(g, a, j, 4, '#70503b'); break;
    case 'fruit': shadow(30); o(0, -32, 30, 32); l([0, -59], [4, -73], ink, 5); o(12, -65, 12, 5, '#6b9b66'); o(-10, -42, 7, 10, alpha('#ffffff', .25)); break;
    case 'banana': g.strokeStyle = c; g.lineWidth = 17; g.lineCap = 'round'; g.beginPath(); g.arc(0, -43, 31, .16, 2.8); g.stroke(); break;
    case 'egg': o(0, -31, 24, 31); break;
    case 'triangle': poly(g, [[-38, -57], [38, -57], [0, 0]], c); l([-38, -57], [38, -57], shade(c, -.25), 7); break;
    case 'sandwich': shadow(42); b(-42, -54, 84, 52, c, 12); b(-36, -39, 72, 12, '#8aaa67'); b(-36, -30, 72, 8, '#d57961'); break;
    case 'bowl': shadow(40); o(0, -34, 42, 11, shade(c, -.2)); poly(g, [[-42, -33], [42, -33], [27, -2], [-27, -2]], c); break;
    case 'plate': o(0, -7, 46, 10, '#b6b2aa'); o(0, -9, 36, 7, c); break;
    case 'spill': o(0, -4, 48, 9, alpha(c, .9)); o(30, -3, 16, 5, alpha(c, .9)); o(-14, -6, 22, 4, alpha('#ffffff', .6)); break;
    case 'cup': shadow(28); b(-26, -54, 52, 53, c, 9); o(0, -53, 24, 6, shade(c, -.2)); break;
    case 'sippy': shadow(24); b(-20, -50, 40, 49, c, 10); b(-22, -62, 44, 14, shade(c, .45), 6); b(-6, -74, 12, 14, shade(c, .45), 4); ring(g, 26, -30, 9, 5, shade(c, .2)); break;
    case 'juicebox': shadow(22); b(-20, -66, 40, 65, c, 3); b(-15, -50, 30, 26, '#f6efd9', 2); l([10, -66], [16, -84], '#e07a5a', 3); break;
    case 'mug': {
      shadow(32); b(-26, -54, 52, 53, c, 9); ring(g, 32, -33, 15, 7, c);
      o(0, -53, 24, 6, st === 'empty' ? shade(c, -.35) : st === 'cold' ? '#5a4a42' : '#6b4b3d');
      if (st === 'cold') { o(0, -53, 20, 4, '#7a6a5e'); g.strokeStyle = '#c45a6a'; g.lineWidth = 4; g.beginPath(); g.arc(-15, -52, 6, Math.PI * .2, Math.PI * .9); g.stroke(); }
      if (st === 'hot') for (let i = 0; i < 3; i++) { g.strokeStyle = alpha('#ffffff', .55); g.lineWidth = 4; g.beginPath(); const sx = -10 + i * 10; g.moveTo(sx, -62); g.bezierCurveTo(sx - 8, -75 - Math.sin(t * 2 + i) * 3, sx + 8, -86, sx, -100); g.stroke(); }
      break; }
    case 'bottle': shadow(22); b(-17, -62, 34, 61, c, 11); b(-10, -72, 20, 13, shade(c, -.2)); b(-15, -44, 30, 20, '#eee2cf'); break;
    case 'carton': shadow(26); b(-23, -65, 46, 64, c); poly(g, [[-23, -65], [0, -81], [23, -65]], shade(c, .1)); b(-19, -47, 38, 23, '#f9f0df'); break;
    case 'utensil': l([0, 0], [0, -62], c, 7); o(0, -67, 9, 17, c); break;
    case 'paper': b(-34, -67, 68, 66, c, 3); for (let j = -48; j < -9; j += 13) l([-23, j], [24, j], '#b5a78e', 2); break;
    case 'scribble': { b(-40, -78, 80, 77, c, 3); const r = rng(3); g.strokeStyle = '#e0607a'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-28, -40); for (let i = 0; i < 14; i++) g.lineTo(-28 + r() * 56, -70 + r() * 60); g.stroke(); circle(g, 18, -58, 10, '#f2b84a'); break; }
    case 'book': {
      shadow(34);
      if (st === 'open') { poly(g, [[0, -10], [-46, -2], [-46, -60], [0, -68]], shade(c, .5)); poly(g, [[0, -10], [46, -2], [46, -60], [0, -68]], shade(c, .6)); l([0, -10], [0, -68], shade(c, -.3), 3); for (let j = -52; j < -20; j += 10) { l([-38, j + 3], [-8, j], '#bba', 2); l([8, j], [38, j + 3], '#bba', 2); } }
      else { b(-32, -78, 64, 77, c, 4); b(-32, -78, 7, 77, shade(c, -.25), 2); b(-23, -67, 46, 43, shade(c, .25)); if (label) text(g, label, 4, -45, { size: 11, color: ink, weight: 900 }); if (label === 'DRAGON') { poly(g, [[-12, -30], [14, -30], [4, -22]], '#2f6a4a'); } }
      break; }
    case 'bear': shadow(36); o(0, -27, 23, 26); circle(g, -17, -64, 11, c); circle(g, 17, -64, 11, c); circle(g, 0, -51, 23, c); circle(g, -7, -52, 2.8, ink); circle(g, 7, -52, 2.8, ink); o(0, -42, 8, 5, '#dbb38b'); o(-26, -26, 10, 16); o(26, -26, 10, 16); o(-13, -5, 13, 9); o(13, -5, 13, 9); break;
    case 'bunny': shadow(30); o(0, -25, 22, 24); circle(g, 0, -55, 19, c); o(-9, -88, 6, 18); o(9, -88, 6, 18); o(-9, -88, 3, 12, '#f2b5c0'); o(9, -88, 3, 12, '#f2b5c0'); circle(g, -6, -57, 2.6, ink); circle(g, 6, -57, 2.6, ink); break;
    case 'doll': circle(g, 0, -66, 16, '#e8bba0'); poly(g, [[-15, -48], [15, -48], [29, -10], [-29, -10]], c); l([-12, -10], [-12, 0], ink, 5); l([12, -10], [12, 0], ink, 5); break;
    case 'car': shadow(46); b(-47, -31, 94, 25, c, 8); b(-23, -51, 49, 24, c, 12); b(-17, -47, 34, 14, '#e1e7e6'); circle(g, -27, -6, 10, ink); circle(g, 27, -6, 10, ink); break;
    case 'train': shadow(46); b(-48, -40, 60, 34, c, 4); b(-48, -62, 26, 24, shade(c, -.15), 3); b(14, -30, 32, 24, '#e0b04a', 3); circle(g, -34, -6, 8, ink); circle(g, -4, -6, 8, ink); circle(g, 30, -6, 7, ink); b(-12, -54, 10, 16, shade(c, -.3), 2); break;
    case 'blocks': b(-44, -35, 39, 35, c, 2); b(4, -35, 39, 35, '#d0a26d', 2); b(-17, -73, 39, 35, '#8fae88', 2); text(g, 'A', -24, -17, { size: 20, color: '#fff', weight: 900 }); break;
    case 'puzzle': b(-40, -10, 80, 9, shade(c, -.2), 2); b(-26, -26, 22, 16, '#e07a5a', 3); b(2, -24, 24, 14, '#7c9fce', 3); break;
    case 'ball': circle(g, 0, -30, 30, c); ring(g, 0, -30, 22, 2, shade(c, -.2)); g.strokeStyle = shade(c, -.25); g.lineWidth = 3; g.beginPath(); g.arc(-20, -30, 28, -1, 1); g.stroke(); break;
    case 'balloon': o(0, -63, 26, 33); l([0, -30], [5, 0], ink, 2); break;
    case 'diamond': poly(g, [[0, -88], [34, -52], [0, -17], [-34, -52]], c); l([0, -88], [0, -17], ink, 1); l([0, -17], [13, 0], ink, 2); break;
    case 'crayon': b(-6, -69, 12, 68, c, 2); poly(g, [[-6, -69], [6, -69], [0, -83]], c); b(-6, -48, 12, 28, shade(c, .4)); break;
    case 'crayons': ['#e0607a', '#f2b84a', '#7fae8e', '#5a8fd0'].forEach((cc, i) => { g.save(); g.translate(-27 + i * 18, 0); g.rotate((i - 1.5) * .12); b(-6, -60, 12, 59, cc, 2); poly(g, [[-6, -60], [6, -60], [0, -72]], cc); g.restore(); }); break;
    case 'scatter': { const r = rng(5); for (let i = 0; i < 6; i++) { const xx = -45 + i * 18 + r() * 6, cc = ['#e0607a', '#f2b84a', '#5a8fd0', '#7fae8e'][i % 4]; if (i % 3 === 0) b(xx - 8, -16, 16, 16, cc, 2); else if (i % 3 === 1) circle(g, xx, -9, 9, cc); else poly(g, [[xx - 9, 0], [xx + 9, 0], [xx, -16]], cc); } break; }
    case 'bag': shadow(36); b(-35, -54, 70, 53, c, 8); g.strokeStyle = shade(c, -.25); g.lineWidth = 5; g.beginPath(); g.arc(0, -54, 16, Math.PI, 0); g.stroke(); break;
    case 'wallet': b(-30, -36, 60, 35, c, 6); b(6, -28, 24, 14, shade(c, -.2), 4); break;
    case 'shirt': poly(g, [[-15, -69], [-40, -54], [-27, -32], [-17, -37], [-17, 0], [17, 0], [17, -37], [27, -32], [40, -54], [15, -69]], c); break;
    case 'pants': poly(g, [[-24, -65], [24, -65], [28, 0], [6, 0], [0, -34], [-6, 0], [-28, 0]], c); break;
    case 'shoe': shadow(46); b(-40, -25, 43, 24, c, 9); b(4, -25, 43, 24, shade(c, .1), 9); l([-37, -5], [0, -5], '#eee1cf', 3); l([7, -5], [44, -5], '#eee1cf', 3); break;
    case 'socks': poly(g, [[-30, -60], [-14, -60], [-14, -18], [4, -14], [4, 0], [-30, 0]], c); poly(g, [[6, -54], [22, -54], [22, -14], [40, -10], [40, 2], [6, 2]], shade(c, .2)); break;
    case 'hat': o(0, -14, 40, 9); b(-25, -49, 50, 36, c, 15); break;
    case 'basket': {
      shadow(46); const full = st === 'full' || st === 'overflowing' || id.includes('laundry');
      if (full) { b(-34, -60, 30, 24, '#c98791', 8); b(-6, -66, 30, 28, '#91aabf', 8); b(14, -58, 26, 20, '#f2efe8', 8); }
      if (st === 'overflowing') { poly(g, [[36, -50], [56, -20], [50, 0], [40, 0], [42, -24]], '#e8b4a0'); b(-56, -10, 30, 10, '#9ab0d0', 5); }
      poly(g, [[-44, -42], [44, -42], [33, 0], [-33, 0]], c); for (let i = -25; i < 30; i += 12) l([i, -31], [i, -7], shade(c, -.18), 2); break; }
    case 'pile': { const r = rng(2), cols = ['#c9d6e8', '#e8b4a0', '#f2efe8', '#9ab0d0', c]; for (let i = 0; i < 7; i++) oval(g, (r() - .5) * 70, -6 - r() * 26, 24 + r() * 16, 9 + r() * 6, cols[i % 5]); break; }
    case 'towel': b(-34, -70, 68, 69, c, 6); for (const j of [-16, -10]) l([-34, j], [34, j], shade(c, .35), 3); break;
    case 'pillow': b(-40, -37, 80, 37, c, 12); break;
    case 'brush': l([0, 0], [0, -63], c, 7); for (let j = -78; j < -60; j += 4) l([0, j], [11, j], '#e7e6d8', 2); break;
    case 'tube': b(-34, -22, 62, 20, c, 6); b(28, -18, 10, 12, '#f2efe8', 2); break;
    case 'soap': shadow(30); b(-30, -24, 60, 23, c, 10); circle(g, 18, -32, 6, alpha('#ffffff', .8)); circle(g, 8, -38, 4, alpha('#ffffff', .8)); break;
    case 'duck': o(0, -18, 36, 17); circle(g, -19, -39, 18, c); poly(g, [[-35, -39], [-48, -45], [-34, -50]], '#db8544'); circle(g, -23, -43, 2.8, ink); break;
    case 'potty': shadow(40); poly(g, [[-36, -40], [36, -40], [26, 0], [-26, 0]], c); o(0, -42, 40, 10, shade(c, -.1)); o(0, -42, 28, 6, '#b9d2dc'); break;
    case 'box': shadow(44); b(-39, -54, 78, 53, c, 3); b(-30, -44, 60, 22, '#fbf3e6', 2); if (label) text(g, label, 0, -33, { size: 10, color: ink, weight: 900 }); break;
    case 'clock': FX.clock(g, 0, -40, 39, opts.time ?? 33240, { face: c, ink: '#3a2c28' }); break;
    case 'screen': {
      b(-30, -80, 60, 79, '#2c2f3a', 7); b(-25, -73, 50, 59, st === 'off' ? '#3d4a58' : '#cfe6ee', 3);
      if (st === 'buzzing') { for (const d of [-1, 1]) for (let k = 0; k < 2; k++) { g.strokeStyle = alpha('#ffffff', .8); g.lineWidth = 3; g.beginPath(); g.arc(0, -40, 46 + k * 12, d > 0 ? -0.5 : Math.PI - 0.5, d > 0 ? 0.5 : Math.PI + 0.5); g.stroke(); } b(-18, -60, 36, 12, '#e0607a', 4); }
      circle(g, 0, -7, 3, '#8a97a6'); break; }
    case 'remote': b(-10, -50, 20, 49, c, 6); circle(g, 0, -40, 4, '#e0607a'); for (let j = -28; j < -6; j += 8) circle(g, 0, j, 2.5, '#9aa4b0'); break;
    case 'keys': ring(g, -12, -39, 12, 4, c); l([-2, -28], [25, -4], c, 7); l([18, -11], [23, -23], c, 4); break;
    case 'cart': poly(g, [[-43, -56], [39, -56], [26, -22], [-31, -22]], c); l([-43, -56], [-50, -69], ink, 4); l([-31, -22], [23, -9], ink, 4); circle(g, -23, -5, 7, ink); circle(g, 24, -5, 7, ink); break;
    case 'plant': b(-22, -27, 44, 26, '#bc8a70'); for (const a of [-20, 0, 20]) { l([0, -27], [a, -71], c, 4); o(a, -68, 12, 19, c); } break;
    case 'flower': l([0, 0], [0, -55], '#6c9c6a', 4); for (let i = 0; i < 6; i++) circle(g, Math.cos(i * Math.PI / 3) * 13, -64 + Math.sin(i * Math.PI / 3) * 13, 10, c); circle(g, 0, -64, 9, '#d8b35c'); break;
    case 'vase': shadow(30); poly(g, [[-14, 0], [14, 0], [26, -30], [24, -56], [11, -76], [11, -88], [17, -94], [-17, -94], [-11, -88], [-11, -76], [-24, -56], [-26, -30]], c);
      seg(g, [[-25, -40], [25, -40]], 4, shade(c, .45)); seg(g, [[-24, -50], [24, -50]], 2.5, shade(c, .45)); for (const a of [-12, 0, 12]) circle(g, a, -26, 4, shade(c, .5)); o(-12, -62, 4, 12, alpha('#ffffff', .25));
      for (const [a, h, fc] of [[-10, -128, '#e07a8f'], [4, -138, '#f0c25e'], [14, -122, '#e9a0b4']]) { l([0, -92], [a, h + 10], '#6c9c6a', 3); for (let i = 0; i < 5; i++) circle(g, a + Math.cos(i * 1.26) * 7, h + Math.sin(i * 1.26) * 7, 6, fc); circle(g, a, h, 4, '#f6e2a0'); } break;
    case 'shards': { shadow(70); const r = rng(13); for (let i = 0; i < 9; i++) { const x0 = (r() - .5) * 130, s0 = 9 + r() * 14, rot = r() * 6; g.save(); g.translate(x0, -4 - r() * 6); g.rotate(rot); poly(g, [[-s0, 0], [s0 * .6, -s0 * .4], [s0 * .2, s0 * .5]], i % 3 ? c : shade(c, .35)); if (i % 2) seg(g, [[-s0 * .6, 0], [s0 * .3, -s0 * .1]], 2, shade(c, .5)); g.restore(); }
      for (const [a, fc] of [[-48, '#e07a8f'], [40, '#f0c25e']]) { l([a - 14, -4], [a + 10, -12], '#6c9c6a', 3); for (let i = 0; i < 5; i++) circle(g, a + 12 + Math.cos(i * 1.26) * 6, -14 + Math.sin(i * 1.26) * 6, 5, fc); } break; }
    case 'candle': b(-11, -45, 22, 45, c); o(0, -53, 5, 12, '#d99a4f'); break;
    case 'lamp': if (st === 'on') glow(g, 0, -78, 90, '#ffd59a', .35); l([0, 0], [0, -75], ink, 4); poly(g, [[-24, -94], [24, -94], [35, -63], [-35, -63]], st === 'on' ? shade(c, .3) : c); l([-15, 0], [15, 0], ink, 5); break;
    case 'nightlight': if (st === 'on') glow(g, 0, -22, 70, c, .5); b(-14, -34, 28, 33, '#f2efe8', 10); oval(g, 0, -20, 9, 9, st === 'on' ? c : '#cfc6b8'); break;
    case 'chair': FX.chair(g, 0, 0, .57, c); break;
    case 'highchair': shadow(36); l([-26, 0], [-18, -60], shade(c, -.3), 5); l([26, 0], [18, -60], shade(c, -.3), 5); b(-26, -66, 52, 12, c, 4); b(-22, -100, 8, 36, c, 3); b(14, -100, 8, 36, c, 3); b(-30, -72, 60, 6, shade(c, -.15), 3); break;
    case 'table': shadow(48); b(-47, -49, 94, 12, c); l([-36, -37], [-36, 0], shade(c, -.35), 5); l([36, -37], [36, 0], shade(c, -.35), 5); break;
    case 'bench': shadow(48); b(-48, -40, 96, 9, c, 3); b(-48, -62, 96, 8, c, 3); l([-38, -31], [-38, 0], shade(c, -.35), 5); l([38, -31], [38, 0], shade(c, -.35), 5); break;
    case 'sofa': shadow(48); b(-47, -51, 94, 45, c, 13); b(-49, -28, 98, 27, shade(c, -.08), 7); b(-50, -34, 13, 34, c, 7); b(37, -34, 13, 34, c, 7); b(-36, -46, 22, 16, '#e8c87a', 6); break;
    case 'bed': {
      shadow(50); b(-48, -34, 96, 30, shade(c, -.28), 6); b(-48, -60, 10, 56, shade(c, -.3), 3); b(38, -48, 10, 44, shade(c, -.3), 3);
      b(-40, -42, 80, 14, '#f5ece0', 6); b(-38, -56, 22, 14, '#fbf6ee', 6);
      if (st === 'messy') poly(g, [[-14, -44], [40, -46], [44, -28], [-4, -24], [-20, -34]], c); else b(-14, -46, 54, 18, c, 6);
      break; }
    case 'crib': b(-48, -58, 96, 55, c, 4); for (let j = -39; j <= 39; j += 13) l([j, -54], [j, -4], shade(c, -.25), 4); break;
    case 'counter': b(-48, -70, 96, 70, c, 2); b(-50, -75, 100, 8, shade(c, -.18)); for (const xx of [-24, 24]) { l([xx, -66], [xx, -2], shade(c, -.2), 2); circle(g, xx - 6, -40, 2.5, shade(c, -.4)); } break;
    case 'shelf': b(-48, -98, 96, 98, shade(c, -.1), 3); for (let j = -67; j < 0; j += 31) { b(-43, j, 86, 4, c); for (let k = -37; k < 36; k += 13) b(k, j - 22, 10, 21, ['#d3ad77', '#8aa69a', '#a8a4bf'][(k + 37) / 13 % 3 | 0], 1); } break;
    case 'door': b(-43, -100, 86, 100, shade(c, -.2), 3); if (st === 'open') { b(-38, -95, 76, 95, '#3d3a40'); poly(g, [[-38, -95], [-14, -88], [-14, -6], [-38, 0]], c); } else { b(-38, -95, 76, 95, c); b(-28, -86, 56, 34, shade(c, .08), 3); b(-28, -46, 56, 38, shade(c, .08), 3); circle(g, 26, -48, 4, ink); } break;
    case 'window': {
      const sky = SKY[opts.timeOfDay || 'day'];
      b(-49, -83, 98, 83, '#f4e4cc', 3); g.save(); rr(g, -43, -77, 86, 70, 2); g.clip(); g.fillStyle = linGrad(g, 0, -77, 0, -7, sky); g.fillRect(-43, -77, 86, 70);
      if (opts.timeOfDay === 'night') { circle(g, 20, -58, 7, '#eef0ff'); } else { circle(g, -18, -52, 8, alpha('#fff6dc', .9)); FX.tree(g, 28, -7, .32, alpha('#6f9a63', .9)); }
      g.restore(); l([0, -77], [0, -7], '#f4e4cc', 4); l([-43, -42], [43, -42], '#f4e4cc', 4); b(-54, -10, 108, 7, shade('#f4e4cc', -.1), 3); break; }
    case 'mirror': o(0, -47, 34, 45, '#e9ded0'); o(0, -47, 29, 39, c); l([-16, -62], [12, -84], '#eef4f3', 3); break;
    case 'sink': b(-10, -42, 20, 42, c); o(0, -44, 44, 14, c); l([12, -57], [12, -78], ink, 4); l([12, -78], [1, -78], ink, 4); break;
    case 'tub': shadow(52); b(-49, -40, 98, 39, c, 14); o(0, -40, 49, 9, shade(c, -.15)); if (st === 'bubbles') for (let i = 0; i < 9; i++) circle(g, -36 + i * 9, -44 - (i % 3) * 5, 7 + (i % 2) * 3, alpha('#ffffff', .9)); for (const xx of [-36, 36]) b(xx - 4, -4, 8, 6, shade(c, -.3), 2); break;
    case 'rug': o(0, -3, 49, 9, c); o(0, -3, 40, 6, shade(c, .15)); break;
    case 'bin': poly(g, [[-30, -60], [30, -60], [24, 0], [-24, 0]], c); b(-33, -66, 66, 8, shade(c, -.2), 3); break;
    case 'fridge': { shadow(40); b(-36, -100, 72, 100, c, 8); l([-36, -62], [36, -62], shade(c, -.15), 3); b(24, -92, 5, 22, '#b8bfc2', 2); b(24, -54, 5, 30, '#b8bfc2', 2); const ac = ['#e0607a', '#f2b84a', '#7fae8e']; for (let i = 0; i < 3; i++) { g.save(); g.translate(-20 + i * 14, -44 + (i % 2) * 10); g.rotate((i - 1) * .08); b(-8, -10, 16, 13, '#fbf3e6', 2); circle(g, 0, -10, 2.2, ac[i]); g.restore(); } break; }
    case 'dishes': for (let i = 0; i < 4; i++) o(0, -4 - i * 6, 40 - i * 2, 6, i % 2 ? '#d5dbe0' : c); b(16, -40, 22, 22, '#e8eef2', 6); l([28, -40], [40, -66], '#b8c0c8', 3); break;
    case 'frame': b(-42, -60, 84, 60, c, 3); b(-35, -53, 70, 46, '#fbf3e6', 2); { g.strokeStyle = '#e0607a'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -14); g.bezierCurveTo(-22, -28, -12, -48, 0, -34); g.bezierCurveTo(12, -48, 22, -28, 0, -14); g.stroke(); } break;
    case 'nightstand': shadow(40); b(-40, -70, 80, 69, c, 4); l([-36, -36], [36, -36], shade(c, -.2), 2); circle(g, 0, -52, 3, ink); circle(g, 0, -18, 3, ink); break;
    case 'carseat': b(-30, -90, 60, 50, c, 18); b(-36, -46, 72, 40, shade(c, -.1), 12); l([-14, -80], [-6, -40], '#2c2f3a', 4); l([14, -80], [6, -40], '#2c2f3a', 4); break;
    case 'checkout': shadow(50); b(-48, -60, 96, 59, c, 4); b(-50, -66, 100, 8, '#3c4a52', 3); b(28, -96, 18, 30, '#2c2f3a', 3); b(31, -92, 12, 12, '#7fd0d6', 2); break;
    case 'suitcase': shadow(40); b(-34, -70, 68, 68, c, 8); l([-16, -70], [-16, -84], ink, 4); l([16, -70], [16, -84], ink, 4); l([-16, -84], [16, -84], ink, 4); circle(g, -22, -1, 5, ink); circle(g, 22, -1, 5, ink); break;
    case 'slide': l([-36, -75], [-36, 0], ink, 6); l([-40, -75], [-6, -75], ink, 6); l([-6, -75], [40, -5], c, 13); for (let j = -60; j < 0; j += 16) l([-36, j], [-16, j], ink, 3); break;
    case 'swing': l([-45, 0], [-30, -84], ink, 5); l([45, 0], [30, -84], ink, 5); l([-30, -84], [30, -84], ink, 5); l([-11, -82], [-11, -28], ink, 2); l([11, -82], [11, -28], ink, 2); l([-16, -27], [16, -27], c, 6); break;
    case 'tree': l([0, 0], [0, -63], '#987659', 9); for (const [a, j, r] of [[-20, -55, 23], [20, -55, 23], [0, -77, 28]]) circle(g, a, j, r, c); circle(g, -8, -82, 10, shade(c, .15)); break;
    case 'bush': for (const [a, j, r] of [[-26, -18, 20], [0, -28, 26], [26, -18, 20]]) circle(g, a, j, r, c); break;
    case 'stroller': o(0, -36, 35, 25, c); l([-25, -28], [-20, -5], ink, 5); l([25, -28], [20, -5], ink, 5); l([25, -50], [40, -71], ink, 4); circle(g, -23, -5, 9, ink); circle(g, 23, -5, 9, ink); break;
    case 'umbrella': g.beginPath(); g.arc(0, -48, 40, Math.PI, 0); g.closePath(); fill(g, c); l([0, -48], [0, 0], ink, 4); break;
    case 'sandbox': b(-48, -20, 96, 19, shade(c, -.35), 3); o(0, -20, 44, 6, c); circle(g, 22, -28, 8, '#e0607a'); break;
    case 'fence': for (let i = -48; i <= 48; i += 8) b(i - 3, -30, 6, 30, c, 2); b(-50, -22, 100, 4, shade(c, -.1)); b(-50, -10, 100, 4, shade(c, -.1)); break;
    case 'product': drawProductObject(g, label, opts); break;
    default: throw Error(`No drawing for ${shape}`);
  }
  g.restore();
}
// product object (catalog prop): drawn in a 100-unit box from the shared product mockups
function drawProductObject(g, kind, o) {
  if (o.image) { const im = o.image, s = Math.min(100 / im.width, 100 / im.height); g.drawImage(im, -im.width * s / 2, -im.height * s, im.width * s, im.height * s); return; }
  if (kind === 'cover') drawCover(g, -38, -100, 76, 100);
  else if (kind === 'sample_page') samplePage(g, -38, -100, 76);
  else if (kind === 'cheat_sheet') cheatSheet(g, -38, -100, 76);
  else if (kind === 'repair_guide') { drawCover(g, -38, -100, 76, 100); box(g, -38, -26, 76, 16, '#7fae8e', 2); text(g, 'REPAIR GUIDE', 0, -18, { size: 8, color: '#fff', weight: 900 }); }
  else if (kind === 'fridge_cards') for (let i = 0; i < 3; i++) fridgeCard(g, -26 + i * 26, -80 + (i % 2) * 18, 30, 0, ['#ff7a5c', '#7fae8e', '#f2b84a'][i], i);
}

// ---------------------------------------------------------------- rooms
export const SKY = { morning: ['#ffd9b0', '#bfe0f2'], day: ['#8fc9ee', '#d6eef8'], evening: ['#f2965f', '#7a5f9a'], night: ['#141c38', '#2e3a66'] };
const TIME_TINT = { morning: ['#fff2dc', .10], day: ['#ffffff', 0], evening: ['#e8925a', .16], night: ['#1c2550', .42] };
// drawRoomBack: walls/sky + floor + window light. Returns ground y (pixels).
// per-room wall tints (mixed into the emotion palette) so locations read as different rooms
export const WALL_TINT = { kitchen: '#cfe3d2', dining_room: '#f1d9b8', mealtime: '#f6e1b0', living_room: '#f0d3c2', bedroom: '#d9d3ef', nursery: '#f6d3dc', bathroom: '#cde6ea', playroom: '#f9e2a8', laundry_room: '#d8e4ee', entryway: '#e9d6c0', hallway: '#e6dccd', reading_corner: '#e3d9c6', home_office: '#d6e0e8', dressing_area: '#f0dde8', car_interior: '#c8cdd6', grocery_store: '#e8efe2', checkout_lane: '#e8efe2', restaurant: '#f2d6c4', daycare: '#e2f0d6', classroom: '#eef0d6', library: '#e6d9c2', waiting_room: '#dfe7ea', doctor_office: '#dceef0', airport_gate: '#dde4ec', store: '#efe6dc' };
export function drawRoomBack(g, set, emotion, time, t, setId) {
  const wt = WALL_TINT[setId], base = EMOTIONS[emotion], pal = wt ? [mix(base[0], wt, .45), mix(base[1], wt, .4), base[2], base[3], base[4]] : base, W = E.W, H = E.H, GY = H * .62, [tint, ta] = TIME_TINT[time] || TIME_TINT.day;
  const T = (c) => (ta ? mix(c, tint, ta) : c);
  if (set.painter === 'void') { g.fillStyle = linGrad(g, 0, 0, 0, H, [T(pal[0]), T(pal[1])]); g.fillRect(-W, -H, W * 3, H * 3); glow(g, W / 2, H * .45, W * .8, '#ffffff', .18); return H * .84; }
  if (!set.indoor) {
    const sky = SKY[time] || SKY.day; g.fillStyle = linGrad(g, 0, -H, 0, GY, [sky[0], sky[1]]); g.fillRect(-W, -H, W * 3, GY + H);
    if (time === 'evening') { FX.sun(g, W * .78, GY - H * .05, W * .07, '#fff0d0', '#ffb070', 3); }
    else if (time === 'night') { FX.stars(g, t, { count: 40, area: [-W, -H, W * 3, GY + H * .8], color: '#fff' }); FX.moon(g, W * .78, H * .14, W * .04); }
    else { FX.sun(g, W * .8, H * .12, W * .05, '#fffbe8', '#ffe2a0', 3); FX.clouds(g, { y: H * .16, h: H * .06, color: '#ffffff', a: .5, count: 4 }); }
    g.fillStyle = T(mix('#86b06a', pal[2], .25)); g.beginPath(); g.moveTo(-W, GY); for (let x = -W; x <= W * 2; x += 40) g.lineTo(x, GY - 26 - Math.sin(x * .004) * 18); g.lineTo(W * 2, H * 2); g.lineTo(-W, H * 2); g.fill();
    g.fillStyle = linGrad(g, 0, GY, 0, H, [T(mix('#9cc47a', pal[2], .2)), T(mix('#7aa860', pal[2], .2))]); g.fillRect(-W, GY, W * 3, H * 2);
    g.fillStyle = alpha('#e8d8b8', .55); g.beginPath(); g.ellipse(W * .5, H * .9, W * .55, H * .06, 0, 0, Math.PI * 2); g.fill();
    return GY;
  }
  g.fillStyle = linGrad(g, 0, 0, 0, GY, [T(pal[0]), T(pal[1])]); g.fillRect(-W, -H, W * 3, GY + H);
  g.fillStyle = T(shade(pal[1], -.06)); g.fillRect(-W, GY - H * .12, W * 3, H * .12);           // wainscot
  g.fillStyle = T(shade(pal[1], -.18)); g.fillRect(-W, GY - H * .12, W * 3, 4);
  g.fillStyle = linGrad(g, 0, GY, 0, H, [T(pal[2]), T(shade(pal[2], -.18))]); g.fillRect(-W, GY, W * 3, H * 2);
  g.fillStyle = T(shade(pal[2], -.3)); g.fillRect(-W, GY, W * 3, 7);                              // baseboard
  g.strokeStyle = alpha(shade(pal[2], -.35), .35); g.lineWidth = 2;
  for (let i = -12; i <= 24; i++) { g.beginPath(); g.moveTo(W / 2 + i * W * .09, GY + 7); g.lineTo(W / 2 + i * W * .26, H * 1.05); g.stroke(); }
  if (time === 'morning' || time === 'day') { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = alpha('#ffe8c0', time === 'morning' ? .16 : .1); g.beginPath(); g.moveTo(W * .1, GY + 6); g.lineTo(W * .38, GY + 6); g.lineTo(W * .62, H); g.lineTo(W * .2, H); g.fill(); g.restore(); }
  if (time === 'night') { g.fillStyle = alpha('#0a1030', .25); g.fillRect(-W, -H, W * 3, H * 3); }
  return GY;
}
// set objects by layer. clutter 0..3 adds the set's clutter list (environmental storytelling).
export function drawSetLayer(g, setId, which, o = {}) {
  const set = SETS[setId], W = E.W, H = E.H, unit = Math.min(W, H), hide = new Set(o.hide || []);
  let list = which === 'back' ? set.back || [] : which === 'mid' ? set.mid || [] : [];
  if (which === 'mid' && o.clutter) list = [...list, ...(set.clutter || []).slice(0, Math.ceil((set.clutter || []).length * Math.min(1, o.clutter / 2)))];
  for (const [name, x, y, s] of list) if (!hide.has(name) && s > 0) drawObject(g, name, x * W, y * H, s * unit, { time: o.clock ?? 33240, timeOfDay: o.time, t: o.t, state: name === 'lamp' || name === 'night_light' ? (o.time === 'night' || o.time === 'evening' ? 'on' : 'off') : undefined });
}
export function drawGiantWorld(g, t, cam) { bigworld(g, t, cam); }
export { drawCover, samplePage, cheatSheet, fridgeCard };
