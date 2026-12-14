// sets/bigworld.js — the "size of the feeling" storybook world: a giant broken cracker canyon under crayon skies.
import { E, V, mood, layer, backdrop, glow, alpha, shade, rng } from '/engine/core.js';
import * as FX from '/engine/fx2d.js';
import { cracker, crayon, wavePts } from '../props.js';
export const bigGround = () => E.H * V(0.8, 0.7);
export function bigworld(g, t, cam, o = {}) {
  const M = mood('dusk'), GY = bigGround(), CX = E.W / 2;
  layer(g, cam, 0.1, (g) => { backdrop(g, ['#241a3a', '#4a3060', '#a0607a', '#e8a07a']); FX.stars(g, t, { count: 60, area: [-E.W, 0, E.W * 3, E.H * 0.5], color: '#ffe9d0' }); });
  layer(g, cam, 0.3, (g) => { const r = rng(4); for (let i = 0; i < 9; i++) { const y = E.H * (0.1 + i * 0.05), x = -200 + r() * 400; crayon(g, wavePts(x, y, x + E.W + 300, y + 20, 14, 2 + r() * 2), { w: 26, color: ['#6a4a8a', '#8a5a90', '#b0708a'][i % 3], a: 0.35, seed: 20 + i }); } });
  layer(g, cam, 0.6, (g) => { // the giant cracker halves = cliffs
    const sz = V(2600, 2400);
    g.save(); g.translate(CX - V(380, 330), GY + sz * 0.38); g.rotate(-0.08); cracker(g, 0, 0, sz, { part: 'L' }); g.restore();
    g.save(); g.translate(CX + V(380, 330), GY + sz * 0.38); g.rotate(0.08); cracker(g, 0, 0, sz, { part: 'R' }); g.restore();
    glow(g, CX, GY - 300, 700, '#ffb27a', 0.15);
  });
  return { GY, CX, M };
}
