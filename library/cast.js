// library/cast.js — The Calm Mom Cheat Code cast.
// Rule: appearances stay IDENTICAL within a video; vary them ACROSS videos by picking a different family look.
// Voices are fixed (voices/<name>/ref.wav) whatever the look.
// Usage in an episode: import { family } from '/library/cast.js'; export const { MOM, DAUGHTER, DAD, SON } = family('A');
const F = {
  // A: terracotta mom with bun, pink-dress toddler with ponytail (The Broken Cracker)
  A: { MOM: { top: 'tshirt', color: '#e0875a', head: 'bun', headColor: '#4a2c1e' },
       DAUGHTER: { top: 'dress', color: '#f29ac0', head: 'ponytail', headColor: '#6a3a22', kid: true },
       DAD: { top: 'tshirt', color: '#3a6ea5', head: 'none' },
       SON: { top: 'tshirt', color: '#2c2833', head: 'cap', headColor: '#3fb950', kid: true } },
  // B: curly-haired mom in a sage sweater, toddler in a yellow romper with curls
  B: { MOM: { top: 'hoodie', color: '#7fae8e', head: 'curly', headColor: '#2a1a12' },
       DAUGHTER: { top: 'dress', color: '#f2c21a', head: 'curly', headColor: '#3a2418', kid: true },
       DAD: { top: 'tshirt', color: '#8a5ad6', head: 'none', face: 'glasses' },
       SON: { top: 'hoodie', color: '#d64a33', head: 'spiky', headColor: '#1a1210', kid: true } },
  // C: headband mom in a mustard cardigan, toddler in a teal dress with a bun
  C: { MOM: { top: 'tshirt', color: '#e0b04a', head: 'headband', headColor: '#d64a6a' },
       DAUGHTER: { top: 'dress', color: '#3fb0a8', head: 'bun', headColor: '#2a1a12', kid: true },
       DAD: { top: 'hoodie', color: '#4a5a7a', head: 'beanie', headColor: '#c96a3a' },
       SON: { top: 'tshirt', color: '#f29ac0', head: 'curly', headColor: '#2a1a12', kid: true } },
  // D: ponytail mom in a lavender top with glasses, toddler in a red dress with a hood
  D: { MOM: { top: 'tshirt', color: '#b49ae0', head: 'ponytail', headColor: '#1a1210', face: 'glasses' },
       DAUGHTER: { top: 'dress', color: '#e0504a', head: 'curly', headColor: '#4a2c1e', kid: true },
       DAD: { top: 'suit', color: '#2a3a4a', head: 'none' },
       SON: { top: 'jersey', color: '#3a6ea5', head: 'capBack', headColor: '#f2c21a', kid: true } },
};
export const FAMILY_IDS = Object.keys(F);
export const family = (id = 'A') => F[id] || F.A;
