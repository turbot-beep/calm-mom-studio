// Static loader shared by every declarative parenting project (copied as scenes/parenting.js by the compiler).
// It never evaluates plan text as code: it only preloads referenced images and registers the shared renderer.
import { E } from '/engine/core.js';
import { registerParentingShots } from '/engine/parenting-runtime.js';
const images = {}, want = new Set(Object.values(E.cfg.product?.images || {}));
for (const s of E.shots) { const p = s.params?.parenting; if (p?.product?.image) want.add(p.product.image); for (const q of p?.props || []) if (q.image) want.add(q.image); }
for (const path of want) { const im = new Image(); im.src = '/project/' + path; await im.decode(); images[path] = im; }
registerParentingShots(images);
