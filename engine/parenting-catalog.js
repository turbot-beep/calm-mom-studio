// engine/parenting-catalog.js — CANONICAL parenting catalog (data only; no drawing code).
// Everything a plan may reference lives here. library/catalog.json is GENERATED from these exports:
//   node tools/compile_parenting.mjs --catalog > library/catalog.json
// Adding an ID = add data here + a drawing/behaviour handler (parenting-art.js / parenting-runtime.js) + a test.
import { POSES, EXPR } from './rig2d.js';

// ---------------------------------------------------------------- characters
// Six skin tones, very light -> deep brown. Never lighten a person's tone for visibility: the rig adds an
// outline, eye whites and contrasting features instead.
export const SKIN = ['#f6dcc6', '#ecc19c', '#d39a6e', '#b07a50', '#7f4f36', '#4e2d22'];
export const HAIR = { black: '#15100e', dark_brown: '#3a2418', brown: '#6a3f24', auburn: '#8a4325', red: '#b5542e', blonde: '#d2a458', gray: '#b9b4ae', silver: '#d7d3cf' };
const P = (role, skin, hair, head, top, color, legs, extra = {}) => ({ role, kid: ['girl', 'boy'].includes(role), skin: SKIN[skin], skinIndex: skin, hair: HAIR[hair], hairName: hair, head, top, color, legs, ...extra });
// head = hair style: long | wavy | coily | puffs | braids | ponytail | bun | curly | short | spiky
export const PROFILES = {
  'caregiver-01': P('mother', 0, 'blonde', 'long', 'tshirt', '#e0875a', '#3d4a66'),
  'caregiver-02': P('father', 4, 'black', 'short', 'hoodie', '#3f7f73', '#2f3542'),
  'caregiver-03': P('mother', 2, 'dark_brown', 'wavy', 'tshirt', '#7fae8e', '#4a3f5c'),
  'caregiver-04': P('grandmother', 1, 'silver', 'bun', 'hoodie', '#a66a8a', '#4b4a58', { face: 'glasses' }),
  'caregiver-05': P('father', 3, 'dark_brown', 'curly', 'tshirt', '#d9a53f', '#33405a'),
  'caregiver-06': P('mother', 5, 'black', 'coily', 'tshirt', '#5a8fd0', '#3a3346'),
  'caregiver-07': P('mother', 4, 'black', 'braids', 'tshirt', '#c45a6a', '#2f3b52'),
  'caregiver-08': P('father', 0, 'red', 'short', 'hoodie', '#566b8a', '#3a3a40', { face: 'glasses' }),
  'caregiver-09': P('mother', 3, 'black', 'ponytail', 'tshirt', '#b49ae0', '#3d4a66'),
  'caregiver-10': P('grandfather', 5, 'gray', 'short', 'tshirt', '#7a8f5a', '#3b3b46', { face: 'glasses' }),
  'caregiver-11': P('mother', 1, 'auburn', 'bun', 'tshirt', '#4fa3a5', '#41395a'),
  'caregiver-12': P('father', 2, 'black', 'short', 'tshirt', '#c8553d', '#2c3a52'),
  'caregiver-13': P('mother', 2, 'black', 'puffs', 'tshirt', '#e0b04a', '#3e3550'),
  'caregiver-14': P('grandmother', 3, 'silver', 'wavy', 'hoodie', '#6e7fb8', '#46424f'),
  'child-01': P('girl', 0, 'blonde', 'ponytail', 'dress', '#f29ac0', null),
  'child-02': P('boy', 4, 'black', 'short', 'tshirt', '#f2c21a', '#3a5a8a'),
  'child-03': P('girl', 2, 'brown', 'curly', 'dress', '#3fb0a8', null),
  'child-04': P('boy', 1, 'brown', 'spiky', 'tshirt', '#d64a33', '#35486e'),
  'child-05': P('girl', 5, 'black', 'puffs', 'dress', '#e0504a', null),
  'child-06': P('boy', 3, 'black', 'curly', 'hoodie', '#4a6fd0', '#3a3346'),
  'child-07': P('girl', 4, 'black', 'braids', 'dress', '#9b6ad6', null),
  'child-08': P('boy', 0, 'red', 'short', 'tshirt', '#3fb950', '#3a4a6a'),
  'child-09': P('girl', 1, 'brown', 'bun', 'dress', '#f2a03a', null),
  'child-10': P('boy', 5, 'black', 'coily', 'tshirt', '#e07a9a', '#2f3b52'),
  'child-11': P('girl', 3, 'black', 'long', 'dress', '#5ab0e0', null),
  'child-12': P('boy', 2, 'dark_brown', 'short', 'tshirt', '#8a5ad6', '#3a3a52'),
};
// Families rotate by the plan's stable `sequence`. Caregiver tones cycle all six in ANY 6 consecutive sequences;
// every window of 10 includes mothers, fathers and a grandparent.
// HARD RULE (owner directive): every member of a family shares ONE skin tone. Never pair a light-skinned caregiver
// with a dark-skinned child (or any other cross-tone pairing). The validator rejects mixed-tone casts.
export const FAMILIES = [
  { id: 'F01', parent: 'caregiver-01', child: 'child-01' }, { id: 'F02', parent: 'caregiver-02', child: 'child-02' },
  { id: 'F03', parent: 'caregiver-03', child: 'child-03' }, { id: 'F04', parent: 'caregiver-06', child: 'child-05' },
  { id: 'F05', parent: 'caregiver-05', child: 'child-06' }, { id: 'F06', parent: 'caregiver-11', child: 'child-09' },
  { id: 'F07', parent: 'caregiver-08', child: 'child-08' }, { id: 'F08', parent: 'caregiver-07', child: 'child-07' },
  { id: 'F09', parent: 'caregiver-12', child: 'child-12' }, { id: 'F10', parent: 'caregiver-10', child: 'child-10' },
  { id: 'F11', parent: 'caregiver-09', child: 'child-11' }, { id: 'F12', parent: 'caregiver-04', child: 'child-04' },
];
// true when every cast member shares one skin tone (the only allowed casting)
export const sameTone = (cast) => new Set(Object.values(cast).map(id => PROFILES[id]?.skinIndex)).size <= 1;
const ROLE_GROUP = { mother: ['mother'], father: ['father'], grandparent: ['grandmother', 'grandfather'], caregiver: ['mother', 'father', 'grandmother', 'grandfather'], girl: ['girl'], boy: ['boy'], child: ['girl', 'boy'] };
// familyFor(sequence, needs) — pure function of the sequence (re-rendering never advances rotation).
// needs = { parent: 'mother'|'father'|'grandparent'|'caregiver', child: 'girl'|'boy'|'child' } picks the next matching family.
export function familyFor(sequence, needs = {}) {
  const n = FAMILIES.length;
  for (let k = 0; k < n; k++) {
    const f = FAMILIES[(sequence - 1 + k) % n];
    const okP = !needs.parent || ROLE_GROUP[needs.parent].includes(PROFILES[f.parent].role);
    const okC = !needs.child || ROLE_GROUP[needs.child].includes(PROFILES[f.child].role);
    if (okP && okC) return { parent: f.parent, child: f.child };
  }
  // no fixed family fits (e.g. mother + boy): build one from the profiles, tone chosen by sequence, ONE tone for both
  for (let k = 0; k < 6; k++) {
    const tone = (sequence - 1 + k) % 6, pick = (kid, grp) => Object.keys(PROFILES).find(id => PROFILES[id].kid === kid && PROFILES[id].skinIndex === tone && (!grp || ROLE_GROUP[grp].includes(PROFILES[id].role)));
    const parent = pick(false, needs.parent), child = pick(true, needs.child);
    if (parent && child) return { parent, child };
  }
  throw Error('no same-tone family matches ' + JSON.stringify(needs));
}

// ---------------------------------------------------------------- objects
// [shape, base colour, label?]. Shapes are drawn in parenting-art.js. Grouped for metadata/category.
const GROUPS = {
  food: { cracker: ['cracker', '#d9ad62'], broken_cracker: ['broken', '#d9ad62'], crumbs: ['crumbs', '#c99a52'], cracker_box: ['box', '#e07a3a', 'CRACKERS'], cookie: ['cookie', '#b77a41'], apple: ['fruit', '#d76058'], banana: ['banana', '#ebc84f'], orange: ['fruit', '#e9a145'], pear: ['fruit', '#a5bf59'], sandwich: ['sandwich', '#d4a45e'], toast: ['toast', '#b98549'], pizza: ['triangle', '#e5b763'], carrot: ['triangle', '#ea8c40'], broccoli: ['tree', '#559455'], egg: ['egg', '#faf2e0'], bread: ['sandwich', '#cf9b59'], cereal: ['bowl', '#d5a55c'], pasta: ['bowl', '#de9d53'], soup: ['bowl', '#dba470'], yogurt: ['cup', '#e9b5c3'], plate: ['plate', '#e7e5dd'], bowl: ['bowl', '#75a59e'], spoon: ['utensil', '#c5c7c7'], fork: ['utensil', '#c5c7c7'], napkin: ['paper', '#e8d8bb'], spill: ['spill', '#f4f1ea'] },
  drinks: { milk: ['carton', '#e4eff4'], juice: ['carton', '#efa654'], juice_box: ['juicebox', '#7fb85a'], water_bottle: ['bottle', '#70a7c5'], baby_bottle: ['bottle', '#e7c7b5'], sippy_cup: ['sippy', '#da7e75'], red_cup: ['sippy', '#d35e55'], blue_cup: ['sippy', '#5f9bc7'], coffee: ['mug', '#a67c62'], coffee_cold: ['mug', '#9aa2b0'], coffee_hot: ['mug', '#e08a5a'], tea: ['mug', '#9ba969'] },
  toys: { teddy: ['bear', '#ad7951'], bunny: ['bunny', '#e8d6cf'], doll: ['doll', '#d8a2ab'], toy_car: ['car', '#d96156'], toy_train: ['train', '#6b94a5'], truck: ['car', '#6c8b64'], blocks: ['blocks', '#7c9fce'], lego: ['blocks', '#e7b847'], puzzle: ['puzzle', '#a8bd9c'], ball: ['ball', '#e7ad54'], balloon: ['balloon', '#d46f83'], kite: ['diamond', '#8c85c5'], book: ['book', '#8b9eb5'], picture_book: ['book', '#db956b', 'STORY'], dragon_book: ['book', '#5aa27a', 'DRAGON'], crayon: ['crayon', '#c66e60'], crayons: ['crayons', '#c66e60'], pencil: ['crayon', '#ddae57'], paper: ['paper', '#f5ead9'], scribble_paper: ['scribble', '#f5ead9'], toy_scatter: ['scatter', '#e0607a'], toy_bin: ['basket', '#b8a7ce'] },
  clothing: { shirt: ['shirt', '#c98791'], pants: ['pants', '#6789ad'], socks: ['socks', '#dba96b'], shoes: ['shoe', '#728ca8'], slippers: ['shoe', '#c88791'], jacket: ['shirt', '#91a89a'], pajamas: ['shirt', '#a994bc'], hat: ['hat', '#c9a65c'], backpack: ['bag', '#7594b9'], lunchbox: ['bag', '#b8a66f'], laundry: ['basket', '#bb9871'], laundry_basket: ['basket', '#bba180'], laundry_pile: ['pile', '#c98791'], towel: ['towel', '#9bbbc0'], blanket: ['towel', '#c9a3b6'], pillow: ['pillow', '#e8d9ca'], diaper: ['pillow', '#f0e8dc'] },
  hygiene: { toothbrush: ['brush', '#699eb0'], toothpaste: ['tube', '#a4bdc7'], soap: ['soap', '#e8b9c4'], shampoo: ['bottle', '#d6b66c'], rubber_duck: ['duck', '#e9bb4b'], potty: ['potty', '#e4d7cd'], tissue: ['paper', '#eee6d9'], tissue_box: ['box', '#a5b5c7'] },
  home: { clock: ['clock', '#f4e6cc'], phone: ['screen', '#48556a'], tablet: ['screen', '#647587'], remote: ['remote', '#526070'], keys: ['keys', '#c3aa76'], wallet: ['wallet', '#8a654c'], shopping_bag: ['bag', '#bca080'], grocery_cart: ['cart', '#98a5a6'], shopping_list: ['paper', '#f6ead3'], plant: ['plant', '#719674'], flower: ['flower', '#d7809b'], candle: ['candle', '#f1dba0'], lamp: ['lamp', '#d4ae72'], night_light: ['nightlight', '#ffd98a'], chair: ['chair', '#a58b77'], high_chair: ['highchair', '#e8d2b0'], table: ['table', '#bca187'], sofa: ['sofa', '#91a7a4'], bed: ['bed', '#a2a4c2'], kid_bed: ['bed', '#e7a3b8'], crib: ['crib', '#c1ad91'], counter: ['counter', '#d7c7b2'], shelf: ['shelf', '#b29a80'], door: ['door', '#a99b86'], window: ['window', '#a2c1d2'], mirror: ['mirror', '#b8c9ce'], sink: ['sink', '#c7d5d6'], bathtub: ['tub', '#d8e1e1'], rug: ['rug', '#cfb6b6'], trash_can: ['bin', '#8b9b9e'], fridge: ['fridge', '#e9ecec'], dishes: ['dishes', '#e4e7ea'], picture_frame: ['frame', '#c9a77a'], nightstand: ['nightstand', '#b99a7c'], car_seat: ['carseat', '#8a95a7'], checkout: ['checkout', '#9fb0b8'], suitcase: ['suitcase', '#7a8fb0'], vase: ['vase', '#3f78a8'], broken_vase: ['shards', '#3f78a8'] },
  outdoor: { slide: ['slide', '#d28c72'], swing: ['swing', '#92aeb4'], tree: ['tree', '#78966c'], grass: ['rug', '#9ebd83'], bench: ['bench', '#ab977e'], car: ['car', '#819fb7'], stroller: ['stroller', '#a7a1bd'], umbrella: ['umbrella', '#b88fac'], sandbox: ['sandbox', '#e2c88e'], fence: ['fence', '#d9c4a5'], bush: ['bush', '#6f9a63'] },
  product: { product_cover: ['product', '#fbf3e6', 'cover'], cheat_sheet: ['product', '#fbf3e6', 'cheat_sheet'], repair_guide: ['product', '#f3e2c6', 'repair_guide'], fridge_cards: ['product', '#fbf3e6', 'fridge_cards'], sample_page: ['product', '#fbf3e6', 'sample_page'] },
};
export const OBJECTS = Object.fromEntries(Object.values(GROUPS).flatMap(g => Object.entries(g)));
export const OBJECT_CATEGORY = Object.fromEntries(Object.entries(GROUPS).flatMap(([c, g]) => Object.keys(g).map(k => [k, c])));
// Optional visual states (prop.state). Unknown states are rejected by the validator.
export const OBJECT_STATES = {
  mug: ['hot', 'cold', 'empty'], cracker: ['whole', 'broken'], basket: ['empty', 'full', 'overflowing'], screen: ['off', 'on', 'buzzing'],
  book: ['closed', 'open'], door: ['closed', 'open'], lamp: ['off', 'on'], nightlight: ['off', 'on'], tub: ['empty', 'bubbles'], bed: ['made', 'messy'],
};

// ---------------------------------------------------------------- sets
// placements: [object, x, y (bottom anchor), size]; positions are normalized to the frame.
// back = drawn behind actors, front = drawn over actors (foreground occluders). Anchors = named actor spots.
const S = (o) => ({ indoor: true, time: 'day', ...o });
export const SETS = {
  kitchen: S({ back: [['window', .24, .44, .24], ['fridge', .86, .66, .30], ['counter', .56, .66, .40], ['clock', .63, .26, .075], ['picture_frame', .82, .27, .09]], clutter: [['coffee_cold', .47, .515, .07], ['dishes', .62, .52, .11], ['toy_scatter', .22, .86, .16], ['laundry_basket', .12, .80, .16], ['crumbs', .55, .88, .1]], anchors: { left: [.30, .82], right: [.68, .82], counter: [.56, .82], fridge: [.80, .82], table: [.5, .84] } }),
  dining_room: S({ back: [['window', .22, .42, .21], ['picture_frame', .72, .26, .1]], mid: [['table', .58, .74, .50], ['chair', .84, .78, .16]], clutter: [['plate', .52, .595, .1], ['crumbs', .62, .6, .08], ['toy_scatter', .2, .87, .14]], anchors: { left: [.28, .84], right: [.78, .84], table: [.58, .84], seat: [.84, .8] } }),
  mealtime: S({ back: [['window', .22, .42, .21], ['clock', .6, .25, .07]], mid: [['table', .45, .74, .44], ['high_chair', .76, .80, .26]], clutter: [['spill', .45, .59, .12], ['crumbs', .75, .89, .1], ['bowl', .38, .595, .08]], anchors: { left: [.22, .84], high_chair: [.76, .66], table: [.45, .84] } }),
  living_room: S({ back: [['window', .22, .43, .23], ['picture_frame', .62, .26, .1], ['lamp', .9, .66, .16]], mid: [['sofa', .68, .70, .42], ['rug', .50, .86, .72]], clutter: [['toy_scatter', .32, .88, .16], ['laundry_pile', .52, .70, .14], ['remote', .6, .86, .05]], anchors: { left: [.26, .84], right: [.72, .84], sofa: [.68, .64] } }),
  bedroom: S({ back: [['window', .20, .42, .22], ['picture_frame', .55, .24, .09]], mid: [['kid_bed', .64, .76, .52], ['nightstand', .22, .76, .14], ['lamp', .22, .61, .11]], clutter: [['picture_book', .3, .86, .07], ['teddy', .82, .88, .09], ['socks', .45, .9, .07]], anchors: { left: [.20, .86], right: [.82, .86], bed: [.62, .66], bedside: [.36, .86] } }),
  nursery: S({ back: [['window', .24, .40, .22], ['picture_frame', .6, .24, .08]], mid: [['crib', .68, .76, .40], ['rug', .45, .87, .6]], clutter: [['teddy', .17, .86, .12], ['diaper', .4, .88, .07]], anchors: { left: [.30, .86], crib: [.68, .7] } }),
  bathroom: S({ back: [['mirror', .22, .40, .20]], mid: [['sink', .23, .70, .27], ['bathtub', .68, .76, .48]], clutter: [['rubber_duck', .62, .555, .06], ['towel', .42, .86, .1], ['toothbrush', .17, .5, .05]], anchors: { left: [.30, .86], tub: [.68, .66], sink: [.23, .86] } }),
  playroom: S({ back: [['window', .2, .40, .2], ['shelf', .78, .68, .32]], mid: [['rug', .52, .87, .72]], clutter: [['blocks', .25, .84, .13], ['toy_bin', .84, .86, .14], ['toy_scatter', .55, .9, .2]], anchors: { left: [.30, .86], right: [.68, .86] } }),
  laundry_room: S({ back: [['window', .78, .38, .18]], mid: [['counter', .62, .70, .42], ['laundry_basket', .18, .82, .18]], clutter: [['laundry_pile', .40, .88, .2], ['towel', .62, .5, .14], ['socks', .8, .89, .07]], anchors: { left: [.30, .86], right: [.72, .86] } }),
  entryway: S({ back: [['door', .70, .72, .30], ['picture_frame', .32, .3, .09]], mid: [['shelf', .16, .72, .2]], clutter: [['shoes', .34, .87, .12], ['backpack', .86, .86, .11], ['keys', .16, .47, .05]], anchors: { left: [.34, .86], door: [.70, .86] } }),
  hallway: S({ back: [['door', .2, .70, .26], ['door', .8, .70, .26], ['picture_frame', .5, .3, .1]], mid: [['rug', .50, .88, .56]], clutter: [['socks', .4, .9, .07], ['toy_car', .62, .9, .06]], anchors: { left: [.34, .86], right: [.66, .86] } }),
  reading_corner: S({ back: [['window', .2, .4, .2]], mid: [['shelf', .78, .7, .3], ['chair', .32, .76, .2], ['lamp', .9, .66, .13], ['rug', .5, .88, .5]], clutter: [['book', .55, .88, .08]], anchors: { seat: [.32, .78], right: [.62, .86] } }),
  home_office: S({ back: [['window', .76, .38, .2]], mid: [['table', .66, .72, .38], ['chair', .80, .78, .14], ['plant', .16, .74, .13]], clutter: [['tablet', .62, .55, .07], ['coffee_cold', .72, .55, .05], ['toy_scatter', .3, .9, .14]], anchors: { left: [.3, .86], desk: [.62, .86] } }),
  dressing_area: S({ back: [['window', .2, .4, .2], ['mirror', .78, .5, .18]], mid: [['shelf', .52, .7, .2]], clutter: [['shoes', .3, .88, .1], ['jacket', .62, .89, .1], ['socks', .45, .9, .06]], anchors: { left: [.3, .86], right: [.7, .86] } }),
  playground: S({ indoor: false, back: [['tree', .12, .62, .28], ['fence', .5, .62, 1.0]], mid: [['slide', .72, .76, .36], ['swing', .32, .72, .28]], clutter: [['ball', .18, .86, .08], ['backpack', .9, .87, .08]], anchors: { left: [.22, .86], slide: [.66, .86], swing: [.32, .86], right: [.86, .86] } }),
  park: S({ indoor: false, back: [['tree', .2, .62, .30], ['tree', .82, .6, .23], ['bush', .5, .63, .2]], mid: [['bench', .7, .76, .3]], clutter: [['stroller', .14, .86, .12], ['ball', .45, .88, .06]], anchors: { left: [.30, .86], bench: [.70, .8], right: [.8, .86] } }),
  backyard: S({ indoor: false, back: [['fence', .5, .62, 1.0], ['tree', .18, .62, .27]], mid: [['sandbox', .66, .82, .32]], clutter: [['ball', .4, .88, .07], ['toy_truck_placeholder', 0, 0, 0]].slice(0, 1), anchors: { left: [.3, .86], sandbox: [.66, .86] } }),
  sidewalk: S({ indoor: false, back: [['tree', .2, .62, .26], ['door', .82, .62, .27], ['bush', .56, .63, .16]], clutter: [['stroller', .7, .87, .14]], anchors: { left: [.3, .86], right: [.7, .86] } }),
  parking_lot: S({ indoor: false, back: [['tree', .46, .58, .2], ['car', .18, .64, .26]], mid: [['car', .72, .78, .48]], clutter: [['shopping_bag', .5, .88, .08]], anchors: { left: [.30, .86], car: [.62, .86] } }),
  car_interior: S({ back: [['window', .50, .44, .58]], mid: [['car_seat', .70, .82, .32], ['car_seat', .26, .82, .26]], clutter: [['juice_box', .44, .88, .05], ['toy_car', .56, .9, .05]], anchors: { seat: [.70, .74], driver: [.26, .78] } }),
  grocery_store: S({ back: [['shelf', .16, .68, .3], ['shelf', .84, .68, .3]], mid: [['grocery_cart', .64, .84, .22]], clutter: [['cracker_box', .4, .9, .07], ['apple', .5, .9, .04]], anchors: { left: [.34, .86], cart: [.62, .86] } }),
  checkout_lane: S({ back: [['shelf', .84, .68, .26]], mid: [['checkout', .35, .78, .46], ['grocery_cart', .74, .84, .2]], clutter: [['cookie', .3, .52, .05], ['shopping_bag', .5, .89, .08]], anchors: { left: [.22, .86], right: [.62, .86] } }),
  restaurant: S({ back: [['window', .20, .41, .22], ['picture_frame', .55, .27, .08]], mid: [['table', .66, .74, .42], ['chair', .86, .78, .15], ['high_chair', .46, .8, .22]], clutter: [['plate', .64, .595, .1], ['crayons', .72, .6, .06], ['spill', .5, .89, .08]], anchors: { left: [.26, .86], table: [.66, .86] } }),
  daycare: S({ back: [['window', .74, .38, .2], ['shelf', .16, .68, .24]], mid: [['rug', .50, .88, .70]], clutter: [['backpack', .30, .86, .1], ['blocks', .7, .87, .1]], anchors: { left: [.3, .86], right: [.7, .86], door: [.9, .86] } }),
  classroom: S({ back: [['clock', .22, .26, .08], ['window', .78, .38, .2]], mid: [['table', .62, .76, .38], ['chair', .80, .79, .13]], clutter: [['book', .58, .6, .08], ['crayons', .68, .6, .06]], anchors: { left: [.3, .86], table: [.62, .86] } }),
  library: S({ back: [['shelf', .18, .68, .3], ['shelf', .82, .68, .3]], mid: [['chair', .5, .78, .16]], clutter: [['picture_book', .62, .89, .06]], anchors: { left: [.36, .86], right: [.64, .86] } }),
  waiting_room: S({ back: [['clock', .50, .26, .08], ['picture_frame', .78, .28, .1]], mid: [['chair', .18, .78, .17], ['chair', .82, .78, .17], ['plant', .92, .76, .12]], clutter: [['picture_book', .4, .89, .06], ['toy_car', .6, .9, .05]], anchors: { seat: [.18, .74], left: [.36, .86], right: [.64, .86] } }),
  doctor_office: S({ back: [['picture_frame', .3, .26, .1], ['clock', .74, .24, .07]], mid: [['bed', .64, .78, .4], ['chair', .18, .78, .15]], clutter: [['tissue_box', .84, .6, .06], ['teddy', .7, .56, .06]], anchors: { left: [.30, .86], exam: [.64, .66] } }),
  airport_gate: S({ back: [['window', .5, .46, .8]], mid: [['bench', .3, .80, .32]], clutter: [['suitcase', .78, .88, .14], ['backpack', .52, .88, .09]], anchors: { left: [.30, .86], right: [.7, .86] } }),
  store: S({ back: [['shelf', .19, .68, .30], ['shelf', .81, .68, .30]], clutter: [['shopping_bag', .66, .88, .1]], anchors: { left: [.36, .86], right: [.64, .86] } }),
  giant_world: S({ indoor: false, painter: 'bigworld', anchors: { child: [.5, .8] } }),
  void: S({ painter: 'void', anchors: { left: [.32, .84], right: [.68, .84], center: [.5, .84] } }),
  product_stage: S({ painter: 'void', anchors: { center: [.5, .84] } }),
};
export const SET_TIMES = ['morning', 'day', 'evening', 'night'];

// ---------------------------------------------------------------- poses + actions
// Extra poses (rig local space: feet y=0, up is -y, facing +x). Reused by actions below.
export const CUSTOM_POSES = {
  kneel_open: { ...POSES.kneel, eF: [40, -126], hF: [72, -140], eB: [26, -130], hB: [56, -150] },
  kneel_reach: { ...POSES.kneel, eF: [33, -123], hF: [65, -128] },
  lean_in: { ...POSES.relaxed, head: [17, -205], sh: [8, -171], eF: [28, -151], hF: [48, -148] },
  offer: { ...POSES.relaxed, eF: [31, -137], hF: [62, -145] },
  bite: { ...POSES.holdFront, eF: [27, -166], hF: [18, -195] },
  slump: { ...POSES.sad, head: [14, -186], sh: [8, -164] },
  hold_basket: { ...POSES.holdFront, eF: [18, -126], hF: [40, -118], eB: [12, -128], hB: [34, -120] },
  frustrated_hand: { ...POSES.stand, head: [2, -208], sh: [0, -174], eF: [24, -150], hF: [46, -170], eB: [-8, -138], hB: [-12, -104] },
  hand_on_chest: { ...POSES.stand, eF: [18, -142], hF: [12, -160] },
  exhale_chest: { ...POSES.stand, head: [6, -200], sh: [2, -170], eF: [16, -140], hF: [24, -170], eB: [-8, -134], hB: [-12, -100] },
  hand_forehead: { ...POSES.stand, head: [8, -200], sh: [3, -171], eF: [26, -170], hF: [16, -206] },
  explain_hard: { ...POSES.explain, eF: [28, -146], hF: [58, -170], eB: [20, -140], hB: [44, -164] },
  kid_tantrum: { ...POSES.stand, head: [6, -198], sh: [2, -168], eF: [26, -150], hF: [20, -128], eB: [-20, -150], hB: [-28, -128], kF: [10, -50], fF: [14, 0], kB: [-10, -50], fB: [-16, 0] },
  kid_floor: { head: [24, -96], sh: [16, -70], hip: [0, -22], eF: [44, -60], hF: [70, -40], eB: [30, -66], hB: [52, -52], kF: [40, -24], fF: [72, -4], kB: [30, -20], fB: [60, 0] },
  kid_hold_up: { ...POSES.stand, eF: [24, -160], hF: [40, -190], eB: [10, -160], hB: [26, -192] },
  high_five: { ...POSES.stand, eF: [22, -196], hF: [36, -236] },
  sit_floor: { head: [10, -128], sh: [6, -96], hip: [0, -24], eF: [24, -66], hF: [42, -48], eB: [-6, -64], hB: [8, -42], kF: [44, -40], fF: [70, 0], kB: [36, -36], fB: [60, -2] },
  brush: { ...POSES.stand, eF: [24, -168], hF: [30, -204] },
  rub_hands: { ...POSES.holdFront, eF: [22, -128], hF: [38, -130], eB: [16, -128], hB: [34, -126] },
  carry_low: { ...POSES.holdFront, eF: [20, -130], hF: [44, -120], eB: [14, -132], hB: [38, -124] },
  push_door: { ...POSES.stand, head: [8, -206], sh: [4, -172], eF: [34, -150], hF: [66, -152] },
  arms_wrap: { ...POSES.stand, eF: [30, -150], hF: [14, -150], eB: [26, -146], hB: [8, -152] },
  turned_away: { ...POSES.crossArms, head: [-2, -204] },
};
// A(poses, expr, motion, tags, dur[min,max], extra). expr may be a timeline [[u, expr], ...].
const A = (poses, expr = 'neutral', motion = 'idle', tags = [], dur = [1, 4], x = {}) => ({ poses, expr, motion, tags, dur, ...x });
const base = Object.fromEntries(Object.keys(POSES).map(p => [p, A([[0, p]], 'neutral', 'idle', ['pose'], [0.5, 8])]));
export const ACTIONS = { ...base,
  // caregiver load / frustration / regulation
  exhausted_sigh: A([[0, 'sad'], [.35, 'slump'], [.85, 'relaxed']], [[0, 'exhausted'], [.4, 'exhale'], [.8, 'exhausted']], 'exhale', ['exhaustion', 'caregiver'], [1.5, 4]),
  shoulder_slump: A([[0, 'stand'], [.5, 'slump']], 'exhausted', 'exhale', ['exhaustion', 'posture'], [1, 3]),
  weight_shift: A([[0, 'relaxed']], 'neutral', 'sway', ['idle', 'posture'], [1, 6]),
  frustrated: A([[0, 'stand'], [.35, 'handsOnHead'], [.8, 'facepalm']], 'frustrated', 'idle', ['frustration'], [1.5, 3]),
  frustrated_freeze: A([[0, 'stand'], [.25, 'frustrated_hand'], [.6, 'frustrated_hand'], [.9, 'hand_on_chest']], [[0, 'frustrated'], [.55, 'hesitant'], [.85, 'exhale']], 'hesitate', ['frustration', 'hesitation', 'self-regulation'], [2, 4]),
  hand_to_forehead: A([[0, 'stand'], [.4, 'hand_forehead']], 'exhausted', 'exhale', ['exhaustion', 'overwhelm'], [1.5, 3]),
  overwhelmed: A([[0, 'sad'], [.3, 'facepalm'], [.8, 'sad']], 'overwhelmed', 'idle', ['overwhelm'], [1.5, 4]),
  hesitate: A([[0, 'reach'], [.28, 'reach'], [.55, 'relaxed']], 'hesitant', 'hesitate', ['hesitation'], [1, 3]),
  pause_before_reply: A([[0, 'relaxed'], [.55, 'relaxed'], [.8, 'talk']], [[0, 'hesitant'], [.55, 'tender']], 'idle', ['hesitation', 'speech'], [1.5, 3]),
  self_regulate: A([[0, 'sad'], [.35, 'exhale_chest'], [.85, 'relaxed']], [[0, 'exhausted'], [.3, 'exhale'], [.85, 'tender']], 'exhale', ['self-regulation', 'breath'], [2, 4]),
  slow_inhale_exhale: A([[0, 'relaxed'], [.45, 'exhale_chest'], [.9, 'relaxed']], [[0, 'neutral'], [.35, 'exhale'], [.9, 'tender']], 'exhale', ['breath', 'self-regulation'], [2, 4]),
  calm_breath: A([[0, 'relaxed']], 'tender', 'exhale', ['breath'], [1.5, 4]),
  eyes_close_open: A([[0, 'relaxed']], [[0, 'neutral'], [.25, 'exhale'], [.7, 'tender']], 'exhale', ['self-regulation', 'face'], [1.5, 3]),
  slow_blink: A([[0, 'relaxed']], 'tender', 'blink', ['face'], [1, 2]),
  brow_soften: A([[0, 'relaxed']], [[0, 'worried'], [.5, 'tender']], 'idle', ['face', 'softening'], [1, 2.5]),
  smile_onset: A([[0, 'relaxed']], [[0, 'neutral'], [.35, 'tender'], [.75, 'content']], 'idle', ['face', 'joy'], [1, 2.5]),
  hand_on_chest: A([[0, 'relaxed'], [.4, 'hand_on_chest']], 'tender', 'exhale', ['self-regulation', 'gesture'], [1, 3]),
  listen: A([[0, 'relaxed'], [.4, 'think'], [.8, 'relaxed']], 'neutral', 'tilt', ['listening'], [1, 4]),
  head_tilt: A([[0, 'relaxed']], 'confused', 'tilt', ['listening', 'face'], [1, 2]),
  head_turn: A([[0, 'relaxed']], 'neutral', 'turn', ['look'], [1, 2]),
  glance_between: A([[0, 'relaxed']], 'uncertain', 'glance', ['look', 'uncertainty'], [1.5, 3]),
  nod: A([[0, 'relaxed']], 'smile', 'nod', ['agree'], [.8, 2]), head_shake: A([[0, 'relaxed']], 'worried', 'shake', ['refuse'], [.8, 2]),
  glance_down: A([[0, 'sad']], 'worried', 'tilt', ['look', 'sadness'], [1, 3]),
  look_up: A([[0, 'relaxed']], 'surprised', 'tilt', ['look'], [1, 2]),
  rub_eyes: A([[0, 'sad'], [.3, 'facepalm'], [.8, 'sad']], 'sleepy', 'idle', ['tired'], [1, 3]),
  rub_forehead: A([[0, 'relaxed'], [.35, 'hand_forehead'], [.8, 'relaxed']], 'worried', 'idle', ['stress'], [1.5, 3]),
  turn_away: A([[0, 'relaxed'], [.5, 'turned_away']], 'sad', 'turn_away', ['refuse', 'boundary'], [1, 3]),
  // posture changes
  kneel_down: A([[0, 'stand'], [.22, 'crouch'], [.65, 'kneel']], 'neutral', 'idle', ['lower', 'connection'], [1, 2.5]),
  kneel_open: A([[0, 'stand'], [.25, 'crouch'], [.6, 'kneel'], [.9, 'kneel_open']], [[0, 'hesitant'], [.5, 'tender']], 'idle', ['lower', 'connection', 'open'], [1.5, 3]),
  rise: A([[0, 'kneel'], [.3, 'crouch'], [.7, 'stand']], 'neutral', 'idle', ['posture'], [1, 2]),
  sit_down: A([[0, 'stand'], [.3, 'crouch'], [.7, 'sit']], 'neutral', 'idle', ['posture'], [1, 2]),
  stand_up: A([[0, 'sit'], [.3, 'crouch'], [.7, 'stand']], 'neutral', 'idle', ['posture'], [1, 2]),
  sit_floor: A([[0, 'sit_floor']], 'neutral', 'idle', ['posture', 'child'], [1, 8]),
  lie_down: A([[0, 'lie']], 'sleepy', 'idle', ['bed', 'sleep'], [1, 8]),
  // connection
  open_arms: A([[0, 'kneel'], [.35, 'kneel_open']], 'tender', 'idle', ['connection', 'hug'], [1, 3]),
  comfort: A([[0, 'kneel_open'], [.35, 'kneel_reach'], [.8, 'kneel_open']], 'tender', 'idle', ['connection', 'comfort'], [1.5, 4]),
  hug_offer: A([[0, 'kneel'], [.35, 'kneel_open']], 'tender', 'idle', ['connection', 'hug'], [1, 3]),
  hug_lean: A([[0, 'relaxed'], [.35, 'reach'], [.65, 'lean_in']], 'content', 'idle', ['hug'], [1, 3]),
  hug_hold: A([[0, 'arms_wrap']], 'content', 'exhale', ['hug', 'connection'], [1, 6]),
  gentle_touch: A([[0, 'kneel'], [.35, 'kneel_reach']], 'tender', 'idle', ['comfort', 'touch'], [1, 3]),
  hand_offer: A([[0, 'relaxed'], [.4, 'offer']], 'tender', 'idle', ['connection', 'hand'], [1, 3]),
  hand_hold: A([[0, 'offer']], 'smile', 'idle', ['connection', 'hand'], [1, 8]),
  reach: A([[0, 'relaxed'], [.45, 'reach']], 'neutral', 'idle', ['gesture'], [.8, 2]),
  give_object: A([[0, 'holdFront'], [.4, 'offer'], [.85, 'relaxed']], 'smile', 'idle', ['object', 'give'], [1, 3]),
  receive_object: A([[0, 'relaxed'], [.35, 'offer'], [.75, 'holdFront']], 'smile', 'idle', ['object', 'receive'], [1, 3]),
  offer_choices: A([[0, 'holdFront'], [.35, 'explain'], [.75, 'holdFront']], 'tender', 'idle', ['choice', 'boundary'], [1.5, 4]),
  explain_gently: A([[0, 'relaxed'], [.25, 'talk'], [.75, 'relaxed']], 'tender', 'idle', ['speech'], [1, 4]),
  explain_hard: A([[0, 'relaxed'], [.25, 'explain_hard'], [.8, 'explain']], 'frustrated', 'idle', ['speech', 'frustration'], [1, 3]),
  set_boundary: A([[0, 'relaxed'], [.3, 'explain'], [.8, 'relaxed']], 'determined', 'idle', ['boundary'], [1, 3]),
  point_direction: A([[0, 'stand'], [.35, 'point'], [.8, 'relaxed']], 'neutral', 'idle', ['point'], [1, 3]),
  wave_goodbye: A([[0, 'relaxed'], [.25, 'wave'], [.8, 'relaxed']], 'smile', 'wave', ['goodbye'], [1, 3]),
  high_five: A([[0, 'relaxed'], [.4, 'high_five'], [.85, 'relaxed']], 'joy', 'idle', ['celebrate'], [.8, 2]),
  // everyday tasks
  pick_up: A([[0, 'stand'], [.4, 'crouch'], [.8, 'holdFront']], 'neutral', 'idle', ['object', 'task'], [1, 2.5]),
  carry: A([[0, 'carry_low']], 'neutral', 'idle', ['object', 'task'], [1, 6]),
  hold_basket: A([[0, 'hold_basket']], 'exhausted', 'idle', ['laundry', 'task'], [1, 6]),
  open_door: A([[0, 'stand'], [.4, 'push_door'], [.9, 'relaxed']], 'neutral', 'idle', ['door', 'task'], [1, 2.5]),
  put_on_shoes: A([[0, 'crouch'], [.3, 'kneel_reach'], [.7, 'kneel_reach'], [1, 'crouch']], 'neutral', 'fidget', ['shoes', 'dressing', 'task'], [1.5, 4]),
  wash_hands: A([[0, 'rub_hands']], 'neutral', 'rub', ['hygiene', 'task'], [1, 4]),
  brush_teeth: A([[0, 'brush']], 'neutral', 'brush', ['hygiene', 'bedtime', 'task'], [1, 4]),
  read_book: A([[0, 'holdFront']], 'tender', 'idle', ['bedtime', 'reading'], [1, 8]),
  tidy_toys: A([[0, 'stand'], [.3, 'crouch'], [.55, 'kneel_reach'], [.85, 'stand']], 'neutral', 'idle', ['toys', 'task'], [1.5, 4]),
  eat: A([[0, 'holdFront'], [.3, 'bite'], [.7, 'holdFront']], 'neutral', 'idle', ['meal'], [1, 3]),
  drink: A([[0, 'holdFront'], [.3, 'bite'], [.7, 'holdFront']], 'neutral', 'idle', ['meal'], [1, 3]),
  phone_check: A([[0, 'phone']], 'worried', 'idle', ['distraction', 'phone'], [1, 4]),
  // child emotions
  cry: A([[0, 'sad']], 'cry', 'sob', ['child', 'sadness'], [1, 6]), sniffle: A([[0, 'sad']], 'sniffle', 'sob_soft', ['child', 'settling'], [1, 4]),
  pout: A([[0, 'crossArms']], 'sad', 'idle', ['child', 'refuse'], [1, 4]),
  tantrum: A([[0, 'kid_tantrum'], [.4, 'handsOnHead'], [.8, 'kid_tantrum']], 'cry', 'sob', ['child', 'meltdown'], [1, 5]),
  tantrum_floor: A([[0, 'kid_floor']], 'cry', 'sob', ['child', 'meltdown'], [1, 6]),
  stomp: A([[0, 'stand']], 'angry', 'stomp', ['child', 'refuse'], [1, 3]), refuse: A([[0, 'stand'], [.3, 'crossArms']], 'angry', 'idle', ['child', 'refuse'], [1, 3]),
  hold_up_pieces: A([[0, 'sad'], [.35, 'kid_hold_up']], 'sniffle', 'sob_soft', ['child', 'disappointment'], [1, 3]),
  reach_for_toy: A([[0, 'stand'], [.4, 'reach']], 'worried', 'idle', ['child', 'want'], [1, 2]),
  settle: A([[0, 'sad'], [.45, 'relaxed']], [[0, 'sniffle'], [.5, 'sad'], [.9, 'neutral']], 'exhale', ['child', 'settling'], [1.5, 4]),
  relieved: A([[0, 'sad'], [.5, 'relaxed']], [[0, 'sad'], [.5, 'content']], 'exhale', ['relief'], [1.5, 3]),
  play: A([[0, 'crouch'], [.45, 'kneel_reach'], [.8, 'crouch']], 'happy', 'idle', ['child', 'play'], [1, 4]),
  bounce: A([[0, 'relaxed']], 'joy', 'bounce', ['child', 'joy'], [1, 3]),
  sleepy: A([[0, 'sad']], 'sleepy', 'sway', ['tired', 'bedtime'], [1, 4]), yawn: A([[0, 'relaxed'], [.3, 'cheer'], [.8, 'relaxed']], [[0, 'sleepy'], [.3, 'surprised'], [.8, 'sleepy']], 'idle', ['tired', 'bedtime'], [1, 2.5]),
  walk: A([[0, 'stand']], 'neutral', 'walk', ['move'], [1, 8]), run: A([[0, 'stand']], 'happy', 'run', ['move', 'child'], [1, 6]),
  celebrate: A([[0, 'relaxed'], [.35, 'cheer']], 'joy', 'bounce', ['joy'], [1, 3]),
  think_then_speak: A([[0, 'think'], [.55, 'talk']], 'thinking', 'idle', ['speech'], [1, 3]),
};
export const MOTIONS = ['idle', 'exhale', 'hesitate', 'blink', 'tilt', 'nod', 'shake', 'sob', 'sob_soft', 'stomp', 'wave', 'walk', 'run', 'sway', 'turn', 'glance', 'turn_away', 'fidget', 'rub', 'brush', 'bounce'];

// Expressions: every rig expression plus readable aliases.
export const EXPRESSION_ALIASES = { tired: 'exhausted', relieved: 'content', disappointed: 'sad', gentle: 'tender', reassuring: 'tender', listening: 'neutral', calm: 'tender', upset: 'cry' };
export const EXPRESSIONS = [...Object.keys(EXPR), ...Object.keys(EXPRESSION_ALIASES)];

// ---------------------------------------------------------------- paired interactions
// a/b = the two actor roles in the shot. Each side runs an action; contacts pin a hand to a joint on the
// other actor between u0..u1 (fraction of the interaction); place puts b relative to a (rig units * scale).
// transfer moves a prop from one actor's hand to the other at u.
const I = (a, b, o = {}) => ({ a, b, contacts: [], ...o });
export const INTERACTIONS = {
  offer_accept_object: I('give_object', 'receive_object', { gap: 88, contacts: [{ who: 'a', hand: 'F', to: 'hF', meet: true, u: [.38, .62] }], transfer: { at: .5 }, tags: ['object', 'cooperation'] }),
  offer_refuse_object: I('hand_offer', 'refuse', { gap: 110, tags: ['object', 'refusal', 'respect'] }),
  hand_hold: I('hand_hold', 'reach', { gap: 70, contacts: [{ who: 'b', hand: 'F', to: 'hF', u: [.15, 1] }], tags: ['connection', 'hand'] }),
  hug_offer_accept: I('hug_offer', 'walk', { gap: 60, approach: 180, then_b: 'hug_lean', contacts: [{ who: 'a', hand: 'F', to: 'sh', dx: -14, dy: 18, u: [.6, 1] }, { who: 'a', hand: 'B', to: 'sh', dx: 6, dy: 8, u: [.62, 1] }], tags: ['hug', 'connection'] }),
  gentle_touch: I('gentle_touch', 'sniffle', { gap: 62, contacts: [{ who: 'a', hand: 'F', to: 'sh', dx: -4, dy: 6, u: [.35, 1] }], tags: ['comfort', 'touch'] }),
  sit_together: I('sit_floor', 'sit_floor', { gap: 70, tags: ['connection', 'calm'] }),
  read_together: I('read_book', 'hug_lean', { gap: 70, prop: 'picture_book', tags: ['bedtime', 'reading', 'connection'] }),
  point_show: I('point_direction', 'look_up', { gap: 90, lookB: 'point', tags: ['attention', 'teaching'] }),
  offer_two_choices: I('offer_choices', 'glance_between', { gap: 105, then_b: 'point_direction', tags: ['choice', 'transition', 'autonomy'] }),
  child_points_parent_responds: I('nod', 'point_direction', { gap: 110, tags: ['attention', 'listening'] }),
  parent_kneels_child_looks: I('kneel_down', 'listen', { gap: 85, lookB: 'a', tags: ['lower', 'eye-level', 'connection'] }),
  walk_together: I('walk', 'walk', { gap: 58, move: true, together: true, contacts: [{ who: 'b', hand: 'B', to: 'hF', meet: true, u: [0, 1] }], tags: ['transition', 'hand'] }),
  comfort_during_crying: I('kneel_open', 'cry', { gap: 60, then_b: 'settle', contacts: [{ who: 'a', hand: 'F', to: 'sh', dx: -6, dy: 6, u: [.55, 1] }], tags: ['comfort', 'meltdown', 'support'] }),
  guide_to_shoes: I('kneel_down', 'sit_floor', { gap: 56, prop: 'shoes', transfer: { at: .6 }, contacts: [{ who: 'a', hand: 'F', to: 'hF', meet: true, u: [.35, .75] }], tags: ['dressing', 'transition'] }),
  hand_over_cup: I('give_object', 'receive_object', { gap: 86, prop: 'sippy_cup', contacts: [{ who: 'a', hand: 'F', to: 'hF', meet: true, u: [.38, .6] }], transfer: { at: .5 }, tags: ['meal', 'object'] }),
  pick_up_toy_together: I('tidy_toys', 'play', { gap: 90, tags: ['toys', 'cooperation'] }),
  goodbye: I('wave_goodbye', 'wave_goodbye', { gap: 140, tags: ['goodbye', 'transition'] }),
  high_five: I('high_five', 'high_five', { gap: 70, contacts: [{ who: 'b', hand: 'F', to: 'hF', u: [.42, .62] }], tags: ['celebrate', 'joy'] }),
  model_slow_breathing: I('slow_inhale_exhale', 'calm_breath', { gap: 90, delayB: .3, breath: true, tags: ['self-regulation', 'co-regulation'] }),
  child_opts_out: I('open_arms', 'turn_away', { gap: 120, then_a: 'nod', tags: ['respect', 'consent', 'boundary'] }),
};

// ---------------------------------------------------------------- camera, transitions, palettes, effects
export const CAMERAS = ['wide', 'medium', 'two_shot', 'push_in', 'pull_back', 'close_up', 'reaction', 'insert', 'child_pov', 'over_shoulder', 'pan_left', 'pan_right', 'still'];
export const TRANSITIONS = ['cut', 'match_cut', 'fade', 'dissolve', 'dip', 'dipWhite', 'flash', 'whip', 'zoom', 'push', 'wipe', 'iris'];
// [wall top, wall bottom, floor, grade colour, grade amount]. Skin is never recoloured by the palette.
export const EMOTIONS = {
  neutral: ['#f3e6d2', '#e7d6bd', '#c9ab88', '#ffffff', 0],
  exhaustion: ['#d9d6d8', '#c3c2c8', '#a89c92', '#5a6680', .12],
  tension: ['#d2c3cc', '#b8a9b6', '#a8908a', '#4a4266', .16],
  realization: ['#f6ead6', '#ead3b2', '#cfae8a', '#ffd9a0', .06],
  connection: ['#fbeedb', '#f1d6b0', '#d5b088', '#ffb27a', .10],
  joy: ['#fbeccb', '#efd7a8', '#cdb58a', '#ffd27a', .08],
};
export const EFFECTS = ['overwhelm', 'emotional_scale', 'crack', 'warm_bloom', 'tally', 'clock_tick', 'fading_words', 'breath', 'heart', 'spotlight', 'stillness', 'smash', 'jolt'];
export const TEXT_STYLES = ['title', 'pill', 'stamp', 'caption_card', 'speech', 'shout'];
export const STORY_BEATS = ['hook', 'identification', 'wall', 'epiphany', 'demonstration', 'transformation', 'product_bridge', 'cta'];
export const PRESENTATIONS = ['cover', 'stack', 'sample_page', 'cheat_sheet', 'fridge_cards', 'repair_guide', 'count_up', 'cta', 'brand', 'end_card'];
export const SPEAKERS = ['narrator', 'mother', 'father', 'son', 'daughter'];
export const MUSIC_MOODS = ['mystery', 'tension', 'action', 'wonder', 'hopeful', 'sad', 'triumph', 'playful', 'calm', 'dark', 'epic'];
export const SFX = ['whoosh', 'swish', 'impact', 'hit', 'riser', 'slowmo', 'freeze', 'tick', 'clock', 'heartbeat', 'pop', 'blip', 'counter', 'ding', 'shimmer', 'stinger', 'footstep', 'kick', 'whistle', 'carpass', 'phonebuzz', 'phonering', 'cheer', 'applause', 'murmur', 'rain', 'thunder', 'wind', 'roomtone', 'city', 'hum', 'powerup', 'glitch', 'flash', 'buzz', 'cracker_snap', 'toy_drop', 'cupboard', 'fabric_rustle', 'bath_water', 'door_close', 'page_turn', 'soft_reveal', 'birds', 'playground', 'glass_smash'];
export const AMBIENCE = ['rain', 'wind', 'city', 'roomtone', 'murmur', 'hum', 'bath_water', 'birds', 'playground', 'glass_smash'];

// ---------------------------------------------------------------- planning presets (resolve to valid actions)
export const STORY_TEMPLATES = {
  anticipation_to_reframe: { beats: STORY_BEATS, use: 'Default sales story: specific hook, recognition, wall, reframe, demo phrase, callback, bridge, CTA.' },
  external_internal_conflict: { beats: ['hook', 'identification', 'wall', 'epiphany', 'demonstration', 'transformation', 'product_bridge', 'cta'], use: 'Pair the visible problem (tantrum) with the caregiver\'s inner one (I hate how I sound).' },
  wrong_right_demo: { beats: ['hook', 'wall', 'demonstration', 'transformation', 'product_bridge', 'cta'], use: 'Show the usual phrase failing, rewind (dipWhite), show the swap working. Same set, same cast.' },
  repair_after_frustration: { beats: ['hook', 'wall', 'epiphany', 'demonstration', 'transformation', 'product_bridge', 'cta'], use: 'Caregiver loses patience, then repairs. Normalize repair; no shame.' },
  two_choice_transition: { beats: ['hook', 'identification', 'wall', 'epiphany', 'demonstration', 'transformation', 'product_bridge', 'cta'], use: 'Leaving/transition fights solved with two acceptable choices (offer_two_choices).' },
  bedtime_resistance: { beats: STORY_BEATS, use: 'Bedtime stalling as connection-seeking; one last snuggle boundary.' },
  recurring_daily_struggle: { beats: ['hook', 'identification', 'identification', 'epiphany', 'demonstration', 'product_bridge', 'cta'], use: 'Montage of the same struggle across days (anaphora), one swap breaks the loop.' },
  caregiver_perspective_shift: { beats: ['hook', 'identification', 'epiphany', 'demonstration', 'transformation', 'product_bridge', 'cta'], use: 'child_pov / giant_world shot reveals how big the feeling is.' },
  boundary_with_empathy: { beats: ['hook', 'wall', 'epiphany', 'demonstration', 'transformation', 'product_bridge', 'cta'], use: 'Name the feeling AND hold the limit (the cracker stays broken).' },
  before_after_callback: { beats: ['hook', 'identification', 'demonstration', 'transformation', 'product_bridge', 'cta'], use: 'Open and close on the same object/phrase; parallelism line at the end.' },
};
// Emotional sequences = ordered actor action tracks. Use them as actor.track presets ("sequence": id).
export const EMOTIONAL_SEQUENCES = {
  frustration_to_calm: ['frustrated_freeze', 'eyes_close_open', 'kneel_open'],
  overwhelm_to_understanding: ['overwhelmed', 'slow_inhale_exhale', 'brow_soften'],
  disappointment_to_support: ['hold_up_pieces', 'sniffle', 'settle'],
  refusal_to_choice: ['refuse', 'glance_between', 'point_direction'],
  exhaustion_to_tenderness: ['exhausted_sigh', 'hand_on_chest', 'smile_onset'],
  meltdown_to_settling: ['tantrum', 'cry', 'settle'],
  hesitation_to_reply: ['hesitate', 'pause_before_reply', 'explain_gently'],
  stress_to_presence: ['phone_check', 'eyes_close_open', 'kneel_down'],
  tired_to_snuggle: ['yawn', 'sleepy', 'lie_down'],
  wanting_to_acceptance: ['reach_for_toy', 'sniffle', 'relieved'],
  worry_to_relief: ['glance_down', 'brow_soften', 'relieved'],
  anger_to_repair: ['explain_hard', 'frustrated_freeze', 'self_regulate'],
  sadness_to_comfort: ['cry', 'sniffle', 'hug_hold'],
  rushing_to_slowing: ['walk', 'shoulder_slump', 'calm_breath'],
  conflict_to_connection: ['set_boundary', 'kneel_open', 'hug_hold'],
};

// ---------------------------------------------------------------- metadata + generated catalog
export const QUALITY = { status: 'gallery-reviewed', note: 'Rendered in docs/gallery contact sheets; IDs that share a shape are variants, not separately designed assets.' };
export const CATALOG = {
  objects: Object.keys(OBJECTS), sets: Object.keys(SETS), profiles: Object.keys(PROFILES), families: FAMILIES.map(f => f.id),
  actions: Object.keys(ACTIONS), interactions: Object.keys(INTERACTIONS), expressions: EXPRESSIONS, cameras: CAMERAS,
  transitions: TRANSITIONS, emotions: Object.keys(EMOTIONS), effects: EFFECTS, text_styles: TEXT_STYLES, story_beats: STORY_BEATS,
  presentations: PRESENTATIONS, speakers: SPEAKERS, music_moods: MUSIC_MOODS, sfx: SFX, ambience: AMBIENCE,
  story_templates: Object.keys(STORY_TEMPLATES), emotional_sequences: Object.keys(EMOTIONAL_SEQUENCES),
};
// Compact per-ID metadata for semantic lookup (catalog_slice --tag / --describe).
export function describe(group, id) {
  switch (group) {
    case 'objects': return { id, category: OBJECT_CATEGORY[id], shape: OBJECTS[id][0], states: OBJECT_STATES[OBJECTS[id][0]] || [], tags: [OBJECT_CATEGORY[id], OBJECTS[id][0]] };
    case 'sets': { const s = SETS[id]; return { id, indoor: s.indoor, anchors: Object.keys(s.anchors || {}), objects: [...(s.back || []), ...(s.mid || [])].map(x => x[0]), clutter: (s.clutter || []).map(x => x[0]), tags: [s.indoor ? 'indoor' : 'outdoor'] }; }
    case 'profiles': { const p = PROFILES[id]; return { id, role: p.role, skin: p.skinIndex, hair: `${p.hairName} ${p.head}`, top: `${p.color} ${p.top}`, tags: [p.role, p.kid ? 'child' : 'caregiver'] }; }
    case 'actions': { const a = ACTIONS[id]; return { id, tags: a.tags, motion: a.motion, duration: a.dur, poses: a.poses.map(x => x[1]), expr: a.expr }; }
    case 'interactions': { const x = INTERACTIONS[id]; return { id, a: x.a, b: x.b, tags: x.tags, contacts: x.contacts.length, prop: x.prop || null }; }
    case 'story_templates': return { id, ...STORY_TEMPLATES[id], tags: ['template'] };
    case 'emotional_sequences': return { id, track: EMOTIONAL_SEQUENCES[id], tags: ['sequence'] };
    default: return { id, tags: [group] };
  }
}
