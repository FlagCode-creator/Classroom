/* รถจักรยานยนต์แบบครอบครัวทั้งคัน แยกเป็นชิ้นได้: หน้ารถชี้ไปทาง -x ข้างซ้ายรถคือ +z พื้นถนนอยู่ที่ y = 0 */
import { THREE, D, add, many, group, mat, box, rbox, cyl, ball, lathe, slab, poly, disc, holes, ring, gear, coil, curve, tube, bolts, crease, mix, clamp, ink, glow, paint } from '../kit.js';
import { metals, wholePiston, makeRod, webShape, makeChain, lobe } from './engine-kit.js';
import { around } from './chassis-kit.js';
import { decal, word, dial, F } from './car-trim-kit.js';
import { bake, boxes } from './explode-kit.js';

const H = Math.PI / 2, FX = -4, RX = 4, AY = 1.84, T = 26.5 * D;   // เพลาหน้า เพลาหลัง ความสูงเพลา มุมคอ
const CX = -.25, CY = 1.95, PH = 80 * D;                           // ศูนย์ข้อเหวี่ยง มุมกระบอกสูบ (เกือบนอน)
const MAIN = [.62, 2.15], OUT = [1, 1.65], PIV = [1.95, 2.25];     // เพลาคลัตช์ เพลาสเตอร์หน้า จุดหมุนสวิงอาร์ม
const V = (...a) => new THREE.Vector3(...a);
const brick = (w, h, d) => new THREE.BoxGeometry(w, h, d);
/** จุดบนแนวโช้คหน้า: o = ถอยหลังจากแนวขาโช้ค, t = สูงจากเพลา */
const FK = (o, t) => [FX + t * Math.sin(T) + o * Math.cos(T), AY + t * Math.cos(T) - o * Math.sin(T)];
/** ค่าต่อเนื่องผ่านทุกแถว rows ที่ t = 0–1 */
const cat = (rows, t) => { const n = rows.length - 1, f = clamp(t) * n, i = Math.min(n - 1, f | 0), k = f - i, q = j => rows[clamp(j, 0, n)]; return rows[0].map((_, m) => { const [a, b, c, d] = [q(i - 1)[m], q(i)[m], q(i + 1)[m], q(i + 2)[m]]; return b + .5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a))); }); };
/** ปิดผิวตาข่าย: หันออกด้านนอกเสมอโดยดูจากปริมาตร */
function solid(q) {
  let vol = 0; for (let i = 0; i < q.length; i += 3) { const [a, b, c] = [q[i], q[i + 1], q[i + 2]]; vol += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]); }
  if (vol < 0) for (let i = 0; i < q.length; i += 3) [q[i + 1], q[i + 2]] = [q[i + 2], q[i + 1]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.flat(), 3)); return crease(g, 34);
}
/** แนวตั้งฉากของผิว P ที่ (u, v) หันไปทาง hint */
const normal = (P, hint, u, v) => { const e = .004, d = (a, b, c, f) => V(...P(clamp(c), clamp(f))).sub(V(...P(clamp(a), clamp(b)))), n = d(u - e, v, u + e, v).cross(d(u, v - e, u, v + e)).normalize(), p = P(u, v); return n.dot(V(...hint(p, u, v))) < 0 ? n.negate() : n; };
/** เปลือกบางหนา th ตามผิว P; lift = ลอยเหนือผิว, area = [u0, u1, v0, v1] เฉพาะบางส่วน */
function shell(P, hint, { nu = 24, nv = 12, th = .06, lift = 0, area: [u0, u1, v0, v1] = [0, 1, 0, 1] } = {}) {
  const A = [], B = [], q = [], id = (i, j) => i * (nv + 1) + j, quad = (a, b, c, d) => q.push(a, b, c, a, c, d);
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = mix(u0, u1, i / nu), v = mix(v0, v1, j / nv), p = V(...P(u, v)), n = normal(P, hint, u, v); A.push(p.clone().addScaledVector(n, lift).toArray()); B.push(p.addScaledVector(n, lift - th).toArray()); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const [a, b, c, d] = [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)]; quad(A[a], A[b], A[c], A[d]); quad(B[a], B[d], B[c], B[b]); }
  const edge = l => { for (let i = 0; i + 1 < l.length; i++) quad(A[l[i]], B[l[i]], B[l[i + 1]], A[l[i + 1]]); }, U = [...Array(nu + 1).keys()], W = [...Array(nv + 1).keys()];
  edge(U.map(i => id(i, 0)).reverse()); edge(U.map(i => id(i, nv))); edge(W.map(j => id(0, j))); edge(W.map(j => id(nu, j)).reverse());
  return solid(q);
}
/** แผ่นลายแนบผิว P มีพิกัดภาพ; flip = กลับซ้ายขวาสำหรับข้างขวาของรถ */
function patch(P, hint, [u0, u1, v0, v1], flip, lift = .012, nu = 24, nv = 6) {
  const g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const a = uv.getX(i), u = mix(u0, u1, flip ? 1 - a : a), v = mix(v1, v0, uv.getY(i)), n = normal(P, hint, u, v), q = P(u, v); p.setXYZ(i, q[0] + n.x * lift, q[1] + n.y * lift, q[2] + n.z * lift); }
  g.computeVertexNormals(); return g;
}
/** ก้อนโค้งมนจากหน้าตัดหลายจุด [ระยะ, a, b, ครึ่งกว้าง a, ครึ่งกว้าง b]; axis x: a = y, b = z; axis z: a = x, b = y */
function loft(rows, { axis = 'x', e = 2.6, n = 24, m = 28 } = {}) {
  const pw = c => Math.sign(c) * Math.abs(c) ** (2 / e), R = Array.from({ length: n + 1 }, (_, i) => { const [s, a, b, ha, hb] = cat(rows, i / n); return Array.from({ length: m }, (_, j) => { const t = j / m * 2 * Math.PI, A = a + ha * pw(Math.cos(t)), B = b + hb * pw(Math.sin(t)); return axis === 'x' ? [s, A, B] : [A, B, s]; }); }), q = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = (j + 1) % m; q.push(R[i][j], R[i + 1][j], R[i + 1][k], R[i][j], R[i + 1][k], R[i][k]); }
  for (const [r, f] of [[R[0], 0], [R[n], 1]]) { const c = r[0].map((_, k) => r.reduce((s, p) => s + p[k], 0) / m); for (let j = 0; j < m; j++) { const k = (j + 1) % m; q.push(...(f ? [c, r[k], r[j]] : [c, r[j], r[k]])); } }
  return solid(q);
}
/** รูปหุ้มวงกลมสองวง */
const hull = ([x, y, r], [X, Y, R]) => { const d = Math.atan2(Y - y, X - x), k = Math.acos((r - R) / Math.hypot(X - x, Y - y)), p = []; for (let i = 0; i <= 30; i++) { const a = d + k + (2 * Math.PI - 2 * k) * i / 30; p.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } for (let i = 0; i <= 30; i++) { const a = d - k + 2 * k * i / 30; p.push([X + R * Math.cos(a), Y + R * Math.sin(a)]); } return poly(p); };
const plate = (c, w, h) => { c.fillStyle = '#fbfaf4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#20242c'; c.lineWidth = h * .035; c.strokeRect(h * .05, h * .05, w - h * .1, h * .9); c.fillStyle = '#20242c'; c.font = F(h * .3); c.fillText('ช่าง', w / 2, h * .27); c.font = F(h * .44); c.fillText('2569', w / 2, h * .68); };
/** ลายข้างรถ วาดด้วยสีขาว ให้วัสดุเป็นตัวกำหนดสี */
const swoosh = (c, w, h) => { c.fillStyle = '#fff'; const s = (y0, y1, t, a) => { c.globalAlpha = a; c.beginPath(); c.moveTo(0, h * y0); c.bezierCurveTo(w * .35, h * (y0 + .05), w * .6, h * y1, w, h * (y1 - .12)); c.bezierCurveTo(w * .62, h * (y1 + t), w * .35, h * (y0 + t + .06), 0, h * (y0 + t * .4)); c.fill(); }; s(.72, .3, .2, 1); s(.9, .52, .12, .75); c.globalAlpha = 1; c.font = 'italic ' + F(h * .34); c.textAlign = 'left'; c.fillText('KRUFLAG', w * .12, h * .36); };
const badge = s => (c, w, h) => { c.fillStyle = '#fff'; c.font = 'italic ' + F(h * .7); c.textAlign = 'center'; c.fillText(s, w / 2, h * .55); };

/** สร้างรถ คืนรายการชิ้นแบบเดียวกับ makeCar */
export function makeBike(car) {
  ink.later = true;
  const { steel, forged, rubber, black, hole, alu, brass, copper, iron } = metals(), list = [];
  const coat = { metalness: .45, roughness: .32, clearcoat: 1, clearcoatRoughness: .04, name: 'car' }, paintC = mat(0xc4241c, 'paint', coat);
  const chrome = mat(0xe4e8ec, 'steel'), dark = mat(0x2b303a, 'powder'), trim = mat(0x343a45, 'plastic'), silver = mat(0xb4bbc3, 'cast'), leather = mat(0x2a2c31, 'rubber'), red = mat(0xc62a20, 'paint'), yellow = mat(0xf2b01e, 'paint'), white = mat(0xf4f2ea, 'ceramic'), smoke = mat(0x1a2029, 'gloss');
  const L = (c, o) => mat(c, 'gloss', { emissive: 0, name: 'bikelamp', ...o }), lamp = { lens: L(0xf2f6f9), drl: L(0xffffff), tail: L(0xb3150f), amber: L(0xf08a1c), words: [] };
  const piece = (id, grp, off, t0, make, pair) => { for (const s of pair ? [1, -1] : [1]) { const g = group(car, { part: id }); make(g, s); bake(g); list.push({ id, grp, g, s, t0, off: V(off[0], off[1], off[2] * s) }); } };
  const line = (g, pts, r, m, seg = 30, opt) => add(g, tube(curve(pts), r, seg), m, opt);
  const rod = (g, a, b, r, m, seg = 14, opt) => { const A = V(...a), B = V(...b).sub(A), o = add(g, cyl(r, +B.length().toFixed(3), r, seg), m, opt); o.position.copy(A).addScaledVector(B, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), B.normalize()); return o; };
  const egg = (g, at, [x, y, z], m, opt) => { const o = add(g, ball(1, 20), m, { at, ...opt }); o.scale.set(x, y, z); return o; };
  /** ลายบนผิว สีเปลี่ยนตามสีรถ */
  const print = (g, P, hint, area, s, draw, w = 1024, h = 256) => { const { tex } = paint(w, h, (c, a, b) => { c.textBaseline = 'middle'; draw(c, a, b); }), m = mat(0xffffff, 'plastic', { map: tex, transparent: true }); lamp.words.push(m); add(g, patch(P, hint, area, s < 0), m, { hull: false, shadow: false }); };
  const fork = g => group(g, { at: [FX, AY, 0], rot: [0, 0, -T] }), eng = g => group(g, { at: [CX, CY, 0], rot: [0, 0, PH] });
  const Zr = [H, 0, 0], out = s => () => [0, 0, s];

  /* ---------- เปลือกรถและเบาะ ---------- */
  const noseP = (u, v) => { const n = u * 2 - 1, [x, y, w] = cat([[-2.3, 6.02, .66], [-2.98, 5.58, .86], [-3.12, 5.05, .94], [-2.86, 4.5, .8]], v); return [x + .72 * Math.abs(n) ** 2.3, y, n * w]; }, noseH = ([, , z]) => [-1, .2, z * 1.4];
  piece('nose', 'body', [-5.6, 2.7, 0], .02, g => {
    add(g, shell(noseP, noseH, { nu: 34, nv: 18 }), paintC); add(g, shell(noseP, noseH, { area: [.3, .7, .42, .6], lift: .02, th: .05, nu: 14, nv: 4 }), black); for (const v of [.46, .51, .56]) add(g, shell(noseP, noseH, { area: [.33, .67, v - .008, v + .008], lift: .045, th: .04, nu: 12, nv: 1 }), chrome, { hull: false });
    print(g, noseP, noseH, [.38, .62, .66, .84], -1, badge('KF'), 256, 160);
  });
  const shF = [[-1.9, 5.75, .72], [-2.3, 5, .92], [-2.1, 4.2, .82], [-1.75, 3.1, .68], [-1.5, 2.2, .62]], shB = [[-1.2, 5.6, 1], [-1.05, 4.9, 1.5], [-.78, 3.9, 1.76], [-.6, 2.9, 1.66], [-.42, 1.72, 1.22]];
  const shieldP = s => (u, v) => { const a = cat(shF, v), b = cat(shB, v), k = Math.sin(u * Math.PI); return [mix(a[0], b[0], u) - .16 * k, mix(a[1], b[1], u), s * (mix(a[2], b[2], u) + .1 * k)]; }, shieldH = s => () => [-1, 0, s * .8];
  piece('shield', 'body', [-3.6, 2.4, 2.6], .04, (g, s) => {
    const P = shieldP(s), h = shieldH(s); add(g, shell(P, h, { nu: 16, nv: 30 }), paintC); add(g, shell(P, h, { area: [.86, 1, .02, .98], lift: .025, th: .08, nu: 4, nv: 30 }), trim);
    add(g, shell(P, h, { area: [.22, .62, .55, .72], lift: .015, th: .04, nu: 8, nv: 8 }), black); for (const v of [.575, .61, .645, .68]) add(g, shell(P, h, { area: [.24, .6, v, v + .012], lift: .05, th: .05, nu: 8, nv: 1 }), trim, { hull: false });
    print(g, P, h, [.04, .84, .06, .54], s, (c, w, H) => { c.fillStyle = '#fff'; for (const [y, t, o] of [[.62, .1, 1], [.78, .055, .8], [.9, .03, .6]]) { c.globalAlpha = o; c.beginPath(); c.moveTo(0, H * y); c.quadraticCurveTo(w * .55, H * (y - .04), w, H * (y - .5)); c.quadraticCurveTo(w * .62, H * (y + t), 0, H * (y + t)); c.fill(); } c.globalAlpha = 1; }, 512, 512);
  }, 1);
  const midP = (u, v) => { const [x, y, w, h] = cat([[-1.62, 5.72, .46, .5], [-.9, 4.98, .5, .62], [0, 4.5, .55, .62], [1.1, 4.62, .6, .6]], u), a = v * 2 - 1, k = Math.abs(a), q = Math.min(1, k / .5) * H; return [x, y - .34 * (1 - Math.cos(q)) - Math.max(0, k - .5) * 2 * h, Math.sign(a) * (w * Math.sin(q) + Math.max(0, k - .5) * .14)]; }, midH = ([, , z], u, v) => [0, Math.max(0, .5 - Math.abs(v * 2 - 1)) * 4, z * 2];
  piece('mid', 'body', [-.2, 4.6, 0], .06, g => {
    add(g, shell(midP, midH, { nu: 26, nv: 28 }), paintC); add(g, shell(midP, midH, { area: [.12, .95, .4, .6], lift: .02, th: .05, nu: 22, nv: 6 }), trim); bolts(g, [.3, .7].flatMap(u => [.1, .9].map(v => { const p = midP(u, v); return [p[0], p[1], p[2], p[2] > 0 ? H : -H, 0, 0]; })), .035);
  });
  const tlT = [[.75, 4.72, .62], [1.9, 4.68, .84], [3.3, 4.85, .86], [4.6, 5.15, .6], [5.25, 5.42, .3]], tlB = [[.95, 3.15, .6], [2, 3.4, .98], [3.3, 4.2, 1], [4.5, 4.85, .66], [5.25, 5.18, .3]];
  const tailP = s => (u, v) => { const a = cat(tlT, u), b = cat(tlB, u); return [mix(a[0], b[0], v), mix(a[1], b[1], v), s * (mix(a[2], b[2], v) + .1 * Math.sin(v * Math.PI))]; };
  piece('side', 'body', [3.2, 1.5, 3.2], .06, (g, s) => { const P = tailP(s), h = out(s); add(g, shell(P, h, { nu: 36, nv: 14 }), paintC); add(g, shell(P, h, { area: [.02, .34, .72, .97], lift: .02, th: .05, nu: 12, nv: 4 }), trim); print(g, P, h, [.1, .92, .12, .7], s, swoosh); add(g, cyl(.09, .06), chrome, { at: [1.35, 3.72, s * .9], rot: Zr }); }, 1);
  piece('seat', 'body', [2.4, 4.3, 0], .02, g => {
    const rows = [[.85, 4.74, 0, .08, .34], [1.15, 4.86, 0, .19, .55], [2, 4.9, 0, .24, .8], [2.9, 5, 0, .27, .84], [3.4, 5.2, 0, .28, .82], [4.3, 5.34, 0, .22, .7], [4.8, 5.38, 0, .07, .4]]; add(g, loft(rows, { e: 3.2, n: 40, m: 36 }), leather);
    const top = (x, k) => { const i = rows.findIndex(r => r[0] >= x), r = cat(rows, (i - 1 + (x - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0])) / (rows.length - 1)); return [x, r[1] + r[3] * (1 - Math.abs(k) ** 3.2) ** (1 / 3.2) + .005, k * r[4]]; };
    for (const x of [1.7, 2.1, 2.5, 3.6, 4]) line(g, [-.85, -.6, -.3, 0, .3, .6, .85].map(k => top(x, k)), .016, mat(0x6b7280, 'plastic'), 24, { hull: false }); for (const s of [-1, 1]) line(g, [1.2, 1.7, 2.3, 2.9, 3.4, 3.9, 4.5].map(x => top(x, s * .8)), .018, red, 40, { hull: false });
    add(g, box(3, .06, 1), dark, { at: [2.6, 4.72, 0], rot: [0, 0, .11] }); decal(g, .9, .22, word('KRUFLAG', '#e9e7df'), { at: [4.86, 5.38, 0], rot: [0, H, 0] }, 96);
  });
  const arcF = (cx, r, a0, a1, w, drop) => (u, v) => { const a = mix(a0, a1, u) * D, n = v * 2 - 1, q = r - drop * Math.abs(n) ** 2.6; return [cx + q * Math.cos(a), AY + q * Math.sin(a), n * w]; }, arcH = cx => ([x, y, z]) => [x - cx, y - AY, z * 2];
  piece('ffender', 'body', [-7.2, 2.6, 0], .02, g => {
    const P = arcF(FX, 2.12, 158, 4, .46, .3), h = arcH(FX); add(g, shell(P, h, { nu: 48, nv: 14 }), paintC); add(g, shell(P, h, { area: [.8, 1, .02, .98], lift: .02, th: .05, nu: 12, nv: 12 }), trim); for (const s of [-1, 1]) { const q = fork(g); add(q, rbox(.16, .9, .04, .05), trim, { at: [0, 1.45, s * .5] }); }
    print(g, P, h, [.3, .62, .3, .7], -1, (c, w, H) => { c.fillStyle = '#fff'; c.fillRect(0, H * .3, w, H * .1); c.fillRect(0, H * .6, w, H * .1); }, 256, 64);
  });
  const rfT = [[2.12, 2.85], [2.5, 3.6], [3.2, 4.06], [4.1, 4.14], [5, 3.98], [5.6, 3.5], [5.98, 2.72]], rfP = (u, v) => { const [x, y] = cat(rfT, u), n = v * 2 - 1, k = .24 * Math.abs(n) ** 2.6, l = Math.hypot(x - RX, y - AY); return [x - (x - RX) / l * k, y - (y - AY) / l * k, n * .44]; };
  piece('rfender', 'body', [5.6, 2.1, 0], .06, g => {
    add(g, shell(rfP, arcH(RX), { nu: 44, nv: 12 }), black); const q = group(g, { at: [5.62, 3.86, 0], rot: [0, 0, -52 * D] }); add(q, rbox(.06, 1, 1.3, .02), dark); decal(q, 1.2, .92, plate, { at: [.05, 0, 0], rot: [0, H, 0] });
    add(q, cyl(.13, .06), lamp.tail, { at: [.06, -.68, 0], rot: [0, 0, H] }); rod(g, [4.9, 4.7, 0], [5.45, 3.95, 0], .09, dark);
  });
  piece('rail', 'body', [4.8, 3.7, 0], .06, g => { line(g, [[2.9, 4.98, 1.0], [4, 5.32, 1.02], [4.9, 5.74, .82], [5.4, 5.92, .4], [5.48, 5.94, 0], [5.4, 5.92, -.4], [4.9, 5.74, -.82], [4, 5.32, -1.02], [2.9, 4.98, -1]], .085, alu, 70); for (const s of [-1, 1]) { rod(g, [3.4, 5.13, s * 1.01], [3.4, 4.8, s * .72], .06, alu); rod(g, [4.55, 5.56, s * .92], [4.45, 5.1, s * .52], .06, alu); } });
  piece('cguard', 'body', [3.6, 1.6, 2.6], .06, g => { add(g, slab(poly([[2.1, 2.5], [2.5, 2.82], [4.1, 2.78], [4.55, 2.5], [4.4, 2.42], [4, 2.56], [2.5, 2.56], [2.2, 2.38]]), .26, .76, .03), trim); bolts(g, [2.6, 3.9].map(x => [x, 2.69, .76, H]), .04); });

  /* ---------- แฮนด์และระบบไฟ ---------- */
  const cw = [[-1.2, 6.78, .1, .1], [-1.39, 6.69, .44, .32], [-1.58, 6.62, .64, .47], [-1.63, 6.6, .7, .51]], cowS = z => cat([...cw, ...cw.slice(0, 3).reverse()], (z + 1.45) / 2.9);
  const cowP = (z, a) => { const [x, y, hx, hy] = cowS(z); return [x + hx * Math.cos(a * D), y + hy * Math.sin(a * D), z]; }, cowH = ([x, y, z]) => [x + 1.6, y - 6.6, z * .3];
  /** โคมไฟหน้าทรงรี ปลายสองข้างเรียวขึ้น; k = ขยาย */
  const lensP = k => (u, v) => { const n = u * 2 - 1, h = 34 * k * Math.sqrt(Math.max(.02, 1 - Math.abs(n) ** 2.6)); return cowP(n * .84 * k, 160 - 14 * n * n + (v * 2 - 1) * h); };
  piece('cowl', 'elec', [-1.6, 4, 0], .04, g => { add(g, loft(Array.from({ length: 61 }, (_, i) => { const z = -1.45 + i * 2.9 / 60; return [z, ...cowS(z)]; }), { axis: 'z', e: 2, n: 60, m: 48 }), paintC); add(g, shell((u, v) => lensP(1.12)(u, v), cowH, { lift: .02, th: .05, nu: 40, nv: 14 }), black); });
  piece('headlight', 'elec', [-5, 3.6, 0], .02, g => {
    const P = lensP(1); add(g, shell(P, cowH, { lift: .06, th: .07, nu: 40, nv: 14 }), lamp.lens); for (const s of [-1, 1]) add(g, shell((u, v) => P(s > 0 ? mix(.62, .93, u) : mix(.07, .38, u), mix(.8, .92, v)), cowH, { lift: .075, th: .04, nu: 10, nv: 3 }), lamp.drl, { hull: false });
    add(g, lathe([[.1, 0], [.3, .12], [.42, .34], [.44, .4]], 32), chrome, { at: [-1.86, 6.62, 0], rot: [0, 0, H] }); add(g, cyl(.09, .3), black, { at: [-1.72, 6.62, 0], rot: [0, 0, H] });
  });
  piece('meter', 'elec', [-.7, 4.9, 0], .02, g => {
    const P = (u, v) => cowP(mix(-.62, .62, u), mix(88, 34, v)); add(g, shell(P, cowH, { lift: .05, th: .1, nu: 20, nv: 8 }), smoke);
    const n = normal(P, cowH, .5, .5), o = V(...P(.5, .5)).addScaledVector(n, .062), up = V(-n.y, n.x, 0), q = group(g); q.matrixAutoUpdate = true; q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, -1), up, n)); q.position.copy(o);
    decal(q, .66, .66, dial(140, 'กม./ชม.', 7), { at: [0, 0, .01] }); decal(q, .24, .24, (c, w, h) => { c.fillStyle = '#5ad17a'; c.font = F(h * .7); c.fillText('N', w / 2, h / 2); }, { at: [-.46, .08, .012] }, 96); decal(q, .3, .3, (c, w, h) => { c.strokeStyle = '#fff'; c.lineWidth = w * .07; c.beginPath(); c.arc(w / 2, h * .7, w * .38, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); c.fillStyle = '#fff'; c.font = F(h * .26, 600); c.fillText('E', w * .16, h * .8); c.fillText('F', w * .84, h * .8); c.strokeStyle = '#ff5a36'; c.beginPath(); c.moveTo(w / 2, h * .74); c.lineTo(w * .7, h * .42); c.stroke(); }, { at: [.46, .02, .012] }, 128);
  });
  const tip = [[-1.36, 6.32, 0], [-1.32, 6.42, .4], [-1.12, 6.74, 1], [-.9, 6.86, 1.5], [-.64, 6.8, 2.4]];
  piece('bar', 'elec', [-.9, 3, 0], .1, g => { line(g, [...tip.slice(1).reverse().map(([x, y, z]) => [x, y, -z]), ...tip], .1, dark, 80); add(g, rbox(.5, .22, .5, .06), forged, { at: [-1.38, 6.28, 0], rot: [0, 0, -T] }); });
  piece('grip', 'elec', [-.6, 3.2, 1.6], .06, (g, s) => {
    const a = [-.85, 6.85, s * 1.68], b = [-.64, 6.8, s * 2.42]; rod(g, a, b, .15, rubber, 20); for (let i = 1; i < 9; i++) { const k = i / 9, o = add(g, new THREE.TorusGeometry(.15, .016, 6, 20), black, { at: a.map((v, j) => mix(v, b[j], k)), rot: [0, s * .28, 0], hull: false }); o.updateMatrix(); }
    add(g, cyl(.13, .12), chrome, { at: [-.62, 6.795, s * 2.47], rot: Zr }); add(g, rbox(.36, .36, .32, .08), black, { at: [-.9, 6.85, s * 1.5] });
    if (s > 0) { add(g, box(.05, .09, .12), yellow, { at: [-.7, 6.92, 1.5] }); add(g, box(.05, .08, .1), white, { at: [-.7, 6.8, 1.44] }); add(g, cyl(.05, .06), red, { at: [-.7, 6.76, 1.58], rot: [0, 0, H] }); } else add(g, cyl(.055, .06), red, { at: [-.7, 6.84, -1.5], rot: [0, 0, H] });
  }, 1);
  piece('lever', 'elec', [-4.2, 2.4, -2], .06, g => { add(g, rbox(.34, .26, .5, .06), dark, { at: [-1.1, 6.9, -1.42] }); add(g, rbox(.36, .2, .44, .06), smoke, { at: [-1.1, 7.08, -1.42] }); line(g, [[-1.16, 6.86, -1.55], [-1.3, 6.84, -1.75], [-1.2, 6.82, -2.1], [-1.12, 6.8, -2.5]], .06, alu, 30); add(g, ball(.085), alu, { at: [-1.12, 6.8, -2.52] }); line(g, [[-1.28, 6.88, -1.35], [-1.9, 6.5, -1.1], [-2.35, 5.7, -.6], [-2.5, 5, -.3]], .035, rubber, 30); });
  piece('mirror', 'elec', [-.5, 4.3, 1.4], .02, (g, s) => { line(g, [[-1, 6.94, s * 1.36], [-1, 7.35, s * 1.4], [-1.08, 7.75, s * 1.7], [-1.14, 7.98, s * 2.05]], .045, black, 30); add(g, cyl(.08, .16), black, { at: [-1, 7, s * 1.36] }); add(g, loft([[-1.38, 8.05, s * 2.2, .08, .14], [-1.3, 8.05, s * 2.2, .24, .4], [-1.16, 8.05, s * 2.2, .33, .54], [-1.04, 8.05, s * 2.2, .35, .57]], { e: 2.4, n: 12 }), trim); add(g, loft([[-1.05, 8.05, s * 2.2, .3, .52], [-1.02, 8.05, s * 2.2, .3, .52]], { e: 2.4, n: 1 }), mat(0xbfd3df, 'gloss'), { hull: false }); }, 1);
  const lensN = s => (u, v) => { const n = s > 0 ? u : 1 - u, h = .1 * Math.sqrt(Math.max(.03, 1 - Math.abs(n * 2 - 1) ** 3)) * (1 - .35 * n); return noseP(.5 + s * mix(.2, .48, n), .4 - .05 * n + (v * 2 - 1) * h); };
  piece('turn', 'elec', [-6.4, 2.2, 1.7], .04, (g, s) => add(g, shell(lensN(s), noseH, { lift: .035, th: .05, nu: 24, nv: 8 }), lamp.amber), 1);
  piece('turn', 'elec', [5.8, 2.3, 1.3], .04, (g, s) => { rod(g, [5.1, 4.66, s * .1], [5.14, 4.66, s * .62], .05, black); egg(g, [5.16, 4.66, s * .78], [.14, .15, .24], black); egg(g, [5.22, 4.66, s * .78], [.13, .12, .2], lamp.amber, { hull: false }); }, 1);
  piece('taillight', 'elec', [6, 2.9, 0], .04, g => { add(g, loft([[-.62, 5.02, 5.27, .06, .06], [-.4, 5.22, 5.3, .16, .17], [0, 5.32, 5.3, .22, .19], [.4, 5.22, 5.3, .16, .17], [.62, 5.02, 5.27, .06, .06]], { axis: 'z', n: 30 }), lamp.tail); add(g, box(.3, .26, .5), black, { at: [5.05, 5.28, 0] }); });
  piece('key', 'elec', [.2, 2.5, -1.2], .08, g => { add(g, cyl(.15, .3), chrome, { at: [-1.35, 5.42, -.62], rot: [0, 0, H] }); add(g, cyl(.19, .06), black, { at: [-1.2, 5.42, -.62], rot: [0, 0, H] }); add(g, box(.3, .05, .1), brass, { at: [-1.05, 5.42, -.62] }); add(g, rbox(.26, .3, .08, .08), black, { at: [-.84, 5.42, -.62] }); });
  piece('battery', 'elec', [.7, 2.5, .9], .12, g => { add(g, rbox(.74, .46, .56, .04), black, { at: [.92, 4.14, 0] }); add(g, rbox(.76, .1, .58, .03), mat(0x3f86cf, 'plastic'), { at: [.92, 4.36, 0] }); for (const [x, c] of [[-.24, 0xd3261c], [.24, 0x20242c]]) add(g, box(.14, .08, .14), mat(c), { at: [.92 + x, 4.44, .16] }); add(g, box(.5, .2, .01), yellow, { at: [.92, 4.1, .285] }); decal(g, .42, .16, word('12V 5Ah', '#20242c'), { at: [.92, 4.1, .295] }, 96); });
  piece('ecu', 'elec', [-.2, 2.6, 1.5], .14, g => { add(g, rbox(.62, .16, .5, .04), dark, { at: [.05, 4.2, 0] }); many(g, brick(.5, .03, .03), alu, [-.15, -.05, .05, .15].map(z => [.05, 4.29, z]), { hull: false }); add(g, box(.2, .12, .36), black, { at: [.42, 4.2, 0] }); });
  piece('reg', 'elec', [-5.4, 1.3, 1.6], .14, g => { add(g, rbox(.5, .4, .12, .04), alu, { at: [-1.72, 4.72, .32] }); many(g, brick(.04, .38, .12), alu, [-2, -1, 0, 1, 2].map(i => [-1.72 + i * .09, 4.72, .43]), { hull: false }); add(g, box(.24, .14, .1), black, { at: [-1.72, 4.48, .32] }); });
  piece('horn', 'elec', [-5, .4, 1.5], .14, g => { add(g, cyl(.27, .16), black, { at: [-2.02, 4.3, .42], rot: Zr }); add(g, new THREE.TorusGeometry(.19, .025, 8, 28), chrome, { at: [-2.02, 4.3, .5], hull: false }); add(g, cyl(.1, .06), chrome, { at: [-2.02, 4.3, .52], rot: Zr }); add(g, box(.08, .34, .04), steel, { at: [-2.02, 4.62, .36] }); });

  /* ---------- เครื่องยนต์: กระบอกสูบเกือบนอน ชี้ไปหน้ารถ ---------- */
  const d = k => [-.985 * k, .174 * k, 0], fins = (g, y0, n, w, dep) => many(g, brick(w, .035, dep), silver, Array.from({ length: n }, (_, i) => [0, y0 + i * .075, 0]), { hull: false });
  piece('hcover', 'engine', d(3.9), .18, g => { const q = eng(g); add(q, rbox(.8, .16, .82, .05), silver, { at: [0, 1.58, 0] }); add(q, rbox(.5, .08, .5, .04), paintC, { at: [0, 1.68, 0] }); bolts(q, [-1, 1].flatMap(x => [-1, 1].map(z => [x * .32, 1.66, z * .33])), .035); });
  piece('cam', 'engine', d(3.3), .2, g => { const q = eng(g); add(q, cyl(.055, .86), steel, { at: [0, 1.4, 0], rot: Zr }); add(q, gear(.2, 24, .05, .06, .012), forged, { at: [0, 1.4, .4] }); for (const [z, a] of [[-.12, .9], [.12, -.9]]) add(q, slab(lobe(.1, .055, 65), .1, .05, .012), forged, { at: [0, 1.4, z], rot: [0, 0, a] }); for (const s of [-1, 1]) { add(q, box(.32, .07, .1), alu, { at: [s * .18, 1.5, s * -.12], rot: [0, 0, -s * .25] }); add(q, cyl(.035, .3), steel, { at: [s * .18, 1.5, s * -.12], rot: Zr }); } });
  piece('valve', 'engine', d(2.75), .22, g => { const q = eng(g); for (const s of [-1, 1]) { const w = group(q, { at: [s * .13, 1.13, 0], rot: [0, 0, -s * .42] }); const r = s > 0 ? .14 : .11; add(w, lathe([[0, 0], [r, 0], [r, .02], [.03, .08], [.022, .12], [.022, .42], [0, .42]], 24), s > 0 ? steel : copper); add(w, coil(.07, .2, 5, .012), mat(0x2f9d85, 'paint'), { at: [0, .2, 0] }); add(w, cyl(.085, .03), forged, { at: [0, .41, 0] }); } });
  piece('head', 'engine', d(2.15), .24, g => { const q = eng(g); add(q, rbox(.84, .36, .82, .05), silver, { at: [0, 1.31, 0] }); fins(q, 1.17, 4, 1.04, 1.02); add(q, cyl(.19, .3), silver, { at: [.5, 1.3, 0], rot: [0, 0, H] }); add(q, cyl(.14, .02), hole, { at: [.655, 1.3, 0], rot: [0, 0, H], hull: false }); add(q, cyl(.17, .2), silver, { at: [-.47, 1.3, 0], rot: [0, 0, H] }); add(q, cyl(.12, .02), hole, { at: [-.575, 1.3, 0], rot: [0, 0, H], hull: false }); });
  piece('gasket', 'engine', d(1.75), .26, g => { const q = eng(g); add(q, slab(holes(poly([[-.42, -.41], [.42, -.41], [.42, .5], [-.42, .5]]), disc(.29)), .025, .0125, .004), copper, { at: [0, 1.115, 0], rot: [H, 0, 0] }); });
  piece('cyl', 'engine', d(1.25), .28, g => { const q = eng(g), pl = (w, dp, y, h, m) => add(q, slab(holes(poly([[-w, -dp], [w, -dp], [w, dp], [-w, dp]]), disc(.29)), h, h / 2, .01), m, { at: [0, y, 0], rot: [H, 0, 0] }); pl(.4, .42, .86, .46, silver); for (let i = 0; i < 5; i++) pl(.53, .52, .7 + i * .085, .035, silver); add(q, ring(.3, .275, .52), iron, { at: [0, .84, 0], rot: Zr }); });
  const K = .25;
  piece('piston', 'engine', d(.7), .3, g => { const q = eng(g); q.scale.setScalar(K); const a = 100 * D, pin = [.9 * Math.sin(a), .9 * Math.cos(a)], y = pin[1] + Math.sqrt(9 - pin[0] ** 2), p = wholePiston(q); p.position.y = y; const r = makeRod(q); r.position.set(...pin, 0); r.rotation.z = Math.atan2(pin[0], y - pin[1]); r.traverse(o => { o.userData.ink = false; }); });
  piece('camchain', 'engine', [-1.6, 1.5, 1.9], .2, g => { const q = eng(g); makeChain(q, [[0, 1.4, .2], [0, 0, .12]], { z: .42, gap: .075, size: [.055, .045, .07] })(0); });
  piece('crank', 'engine', [-.9, 2.6, 0], .32, g => { const q = eng(g), w = mat(0x9aa3ae, 'brushed'), k = group(q, { rot: [0, 0, -100 * D] }); k.scale.setScalar(K); for (const z of [.72, -.42]) add(k, slab(webShape(), .3, z, .04), w); add(k, cyl(.24, 1), steel, { at: [0, .9, 0], rot: Zr }); for (const s of [-1, 1]) { rod(g, [CX, CY, s * .16], [CX, CY, s * .7], .07, steel); add(g, ring(.2, .075, .1), mat(0xd9dee3, 'steel'), { at: [CX, CY, s * .3] }); } add(g, gear(.12, 14, .06, .05, .012), forged, { at: [CX, CY, .42] }); });
  piece('gears', 'engine', [.9, 2.5, 0], .3, g => { const [a, b] = [MAIN, OUT], gap = Math.hypot(a[0] - b[0], a[1] - b[1]); rod(g, [...a, -.62], [...a, .42], .065, steel); rod(g, [...b, -.42], [...b, .72], .07, steel); [.19, .25, .3, .34].forEach((r, i) => { const z = -.3 + i * .19; add(g, gear(r, 12 + i * 4, .11, .06, .022), i % 2 ? forged : mat(0xb1b8c0, 'turned'), { at: [...a, z] }); add(g, gear(gap - r, 30 - i * 4, .11, .06, .022), i % 2 ? mat(0xb1b8c0, 'turned') : forged, { at: [...b, z] }); }); });
  piece('case', 'engine', [.2, -1, 0], .34, g => {
    add(g, slab(hull([CX, CY, .76], [.85, 1.92, .74]), .98, .49, .06), silver); const q = eng(g); add(q, rbox(.9, .34, .92, .06), silver, { at: [0, .5, 0] }); add(g, box(1.3, .3, .5), silver, { at: [.5, 2.62, 0] });
    for (const s of [-1, 1]) { add(g, cyl(.6, .02, .6, 48), hole, { at: [CX, CY, s * .49], rot: Zr, hull: false }); add(g, s > 0 ? cyl(.3, .02) : cyl(.56, .02, .56, 48), hole, { at: [...(s > 0 ? OUT : MAIN), s * .49], rot: Zr, hull: false }); } bolts(g, [[1.3, 1.2], [.3, 1.3], [1.5, 2.2]].map(([x, y]) => [x, y, .49, H]), .045); add(g, cyl(.1, .1), brass, { at: [.35, 1.13, 0] }); for (const x of [.2, 1.35]) add(g, ring(.13, .06, .6), silver, { at: [x, 2.78, 0] });
  });
  piece('magneto', 'engine', [-.3, -.2, 1.7], .24, g => { add(g, lathe([[.1, 0], [.5, 0], [.53, .04], [.53, .26], [.47, .26], [.47, .06], [.1, .06]], 48), mat(0x59697a, 'steel'), { at: [CX, CY, .5], rot: Zr }); many(g, brick(.13, .2, .13), mat(0xc26a35, 'steel'), around(9, .29, .68, a => [0, 0, a + H]).map(([x, y, ...r]) => [CX + x, CY + y, ...r])); add(g, cyl(.17, .16), forged, { at: [CX, CY, .68], rot: Zr }); });
  piece('mcover', 'engine', [-.3, -.2, 3], .16, g => { add(g, slab(hull([CX, CY, .68], [OUT[0], OUT[1], .42]), .3, .86, .07), silver); add(g, cyl(.4, .06, .37), alu, { at: [CX, CY, .88], rot: Zr }); add(g, cyl(.09, .04), forged, { at: [CX, CY, .93], rot: Zr }); decal(g, .46, .22, word('KRUFLAG', '#3b414c'), { at: [CX, CY + .22, .915] }, 96); bolts(g, [[-.75, 2.35], [-.78, 1.55], [.1, 1.32], [1.28, 1.42], [.9, 2.02], [.25, 2.42]].map(([x, y]) => [x, y, .85, H]), .04); });
  piece('cclutch', 'engine', [-.9, -.2, -1.8], .24, g => { add(g, lathe([[.1, 0], [.36, 0], [.36, .2], [.32, .2], [.32, .04], [.1, .04]], 40), forged, { at: [CX, CY, -.54], rot: [-H, 0, 0] }); add(g, gear(.3, 26, .06, .08, .014), steel, { at: [CX, CY, -.55] }); for (let i = 0; i < 3; i++) add(g, slab((() => { const s = new THREE.Shape(), a = i / 3 * 2 * Math.PI; s.absarc(0, 0, .3, a, a + 1.7, false); s.absarc(0, 0, .2, a + 1.7, a, true); return s; })(), .12, 0, .015), copper, { at: [CX, CY, -.63] }); });
  piece('clutch', 'engine', [.7, -.2, -1.8], .24, g => { const at = z => [...MAIN, z]; add(g, gear(.54, 54, .07, .1, .014), forged, { at: at(-.55) }); for (let i = 0; i < 5; i++) add(g, ring(.42, .2, .035), i % 2 ? steel : copper, { at: at(-.62 - i * .042) }); add(g, ring(.44, .1, .05), alu, { at: at(-.84) }); many(g, cyl(.05, .08), steel, around(4, .26).map(([x, y]) => [MAIN[0] + x, MAIN[1] + y, -.88, H])); });
  piece('ccover', 'engine', [.2, -.2, -3.2], .16, g => { add(g, slab(hull([CX, CY, .7], [MAIN[0], MAIN[1], .68]), .42, -.52, .08), silver); add(g, cyl(.46, .06, .43), alu, { at: [...MAIN, -.96], rot: Zr }); add(g, cyl(.1, .16), black, { at: [1.05, 2.72, -.72] }); bolts(g, [[-.8, 2.3], [-.8, 1.6], [0, 1.28], [.8, 1.52], [1.24, 2.35], [.2, 2.72]].map(([x, y]) => [x, y, -.93, -H]), .04); });
  piece('plug', 'engine', [-2.6, 0, -1.8], .16, g => { const q = eng(g), y = 1.28; add(q, cyl(.07, .16), steel, { at: [0, y, -.48], rot: Zr }); add(q, cyl(.11, .08, .11, 6), steel, { at: [0, y, -.6], rot: Zr }); add(q, cyl(.055, .18), white, { at: [0, y, -.72], rot: Zr }); add(q, cyl(.09, .22), black, { at: [0, y, -.86], rot: Zr }); add(q, box(.09, .2, .09), black, { at: [0, y - .1, -.93] }); });
  piece('coil', 'engine', [2.5, 2.4, .9], .16, g => { add(g, rbox(.42, .3, .28, .05), black, { at: [.35, 3.32, 0] }); many(g, brick(.46, .03, .3), steel, [-.06, 0, .06].map(y => [.35, 3.32 + y, 0]), { hull: false }); line(g, [[.14, 3.3, -.05], [-.15, 3.22, -.4], [-.7, 2.95, -.75], [-1.05, 2.6, -.95]], .04, rubber, 30); });
  piece('starter', 'engine', [1.4, 3.4, 0], .16, g => { add(g, cyl(.2, .66), dark, { at: [-.18, 2.95, -.05], rot: Zr }); add(g, cyl(.17, .1), alu, { at: [-.18, 2.95, .33], rot: Zr }); add(g, gear(.07, 9, .1, .02, .016), steel, { at: [-.18, 2.95, .43] }); add(g, cyl(.04, .12), copper, { at: [-.18, 3.18, -.25] }); });
  piece('inj', 'engine', [.2, 2.3, 0], .14, g => { line(g, [[-1.44, 2.62, 0], [-1.5, 2.9, 0], [-1.42, 3.15, 0]], .13, alu, 14); add(g, cyl(.23, .32), alu, { at: [-1.36, 3.3, 0], rot: [0, 0, -.35] }); add(g, cyl(.08, .3), mat(0x2d6cdf, 'plastic'), { at: [-1.66, 2.98, 0], rot: [0, 0, .7] }); add(g, box(.16, .22, .2), black, { at: [-1.36, 3.32, .28] }); add(g, cyl(.17, .06), brass, { at: [-1.36, 3.32, -.26], rot: Zr }); });
  piece('airbox', 'engine', [.5, 3.6, 0], .1, g => { add(g, rbox(.86, .36, .9, .08), black, { at: [-.84, 3.5, 0] }); add(g, rbox(.86, .28, .9, .08), trim, { at: [-.84, 3.8, 0] }); add(g, box(.9, .05, .94), yellow, { at: [-.84, 3.67, 0] }); add(g, cyl(.15, .2), rubber, { at: [-1.28, 3.52, 0], rot: [0, 0, .9] }); bolts(g, [-.34, .34].flatMap(x => [-.36, .36].map(z => [-.84 + x, 3.94, z])), .03); });
  piece('kick', 'engine', [1.5, .2, -3.4], .1, g => { add(g, cyl(.1, .3), steel, { at: [1.12, 1.55, -.92], rot: Zr }); line(g, [[1.12, 1.55, -1.04], [1.3, 1.95, -1.12], [1.62, 2.55, -1.14], [1.72, 2.72, -1.16]], .07, chrome, 24); add(g, cyl(.09, .5), rubber, { at: [1.74, 2.76, -1.4], rot: Zr }); });

  /* ---------- โครงรถและช่วงล่าง ---------- */
  piece('frame', 'under', [.9, 1.3, 0], .3, g => {
    const h = fork(g); add(h, cyl(.2, 1), dark, { at: [.35, 4.32, 0] }); for (const t of [3.86, 4.8]) add(h, ring(.24, .14, .08), steel, { at: [.35, t, 0], rot: Zr });
    line(g, [[-1.62, 5.36, 0], [-.9, 4.55, 0], [0, 3.88, 0], [1, 3.6, 0], [1.9, 3.45, 0]], .19, dark, 50); line(g, [[-1.5, 5.1, 0], [-1.1, 4.5, 0], [-.55, 4.1, 0]], .1, dark, 14);
    for (const s of [-1, 1]) { line(g, [[1.1, 3.62, s * .14], [1.55, 3.85, s * .55], [2.5, 4.25, s * .6], [3.6, 4.6, s * .6], [4.9, 5.02, s * .4]], .095, dark, 50); line(g, [[2, 3.3, s * .6], [2.5, 3.9, s * .66], [3.1, 4.38, s * .64]], .08, dark, 20); add(g, slab(poly([[1.62, 3.6], [2.12, 3.6], [2.2, 1.35], [1.85, 1], [1.62, 1.3]]), .08, s * .62 + .04), dark); add(g, ring(.17, .1, .1), forged, { at: [...PIV, s * .68] }); add(g, cyl(.09, .3), forged, { at: [3.1, 4.38, s * .8], rot: Zr }); }
    for (const [x, y] of [[2.5, 4.25], [4.5, 4.9]]) rod(g, [x, y, -.58], [x, y, .58], .07, dark); rod(g, [1.86, 3.4, -.6], [1.86, 3.4, .6], .09, dark); for (const x of [.2, 1.35]) add(g, box(.1, .85, .3), dark, { at: [x, 3.2, 0] });
  });
  piece('tank', 'under', [2.2, 3.2, 0], .16, g => { add(g, loft([[1.42, 4.2, 0, .06, .24], [1.55, 4.2, 0, .32, .42], [2.3, 4.3, 0, .34, .45], [3.1, 4.46, 0, .2, .45], [3.25, 4.47, 0, .05, .3]], { e: 4, n: 26 }), mat(0x8d969f, 'cast')); add(g, cyl(.17, .1), chrome, { at: [2, 4.64, 0] }); add(g, box(.18, .04, .04), black, { at: [2, 4.71, 0] }); add(g, cyl(.2, .05), black, { at: [2.6, 4.63, 0], rot: [0, 0, .15] }); });
  piece('fork', 'under', [-6.2, 1.3, 0], .14, g => {
    const q = fork(g); for (const s of [-1, 1]) { add(q, cyl(.17, 1.75), alu, { at: [0, .72, s * .72] }); add(q, cyl(.12, 2.1), chrome, { at: [0, 2.65, s * .72] }); add(q, lathe([.19, .17, .21, .165, .205, .16, .2, .155, .19, .15].map((r, i) => [r, i * .075]), 24), rubber, { at: [0, 1.58, s * .72] }); add(q, ring(.24, .09, .22), alu, { at: [0, 0, s * .72] }); add(q, box(.1, .08, .06), lamp.amber, { at: [-.17, .9, s * .72] }); }
    add(q, rbox(.7, .26, 1.8, .1), dark, { at: [.12, 3.7, 0] }); add(q, cyl(.1, 1.5), steel, { at: [.35, 4.45, 0] }); add(q, cyl(.18, .07, .18, 6), steel, { at: [.35, 4.98, 0] });
  });
  /** ล้อซี่ลวด: w = ครึ่งความกว้างยาง, hr = รัศมีดุม */
  const { tex: word17 } = paint(1024, 1024, (c, w) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#d9d7cf'; for (let k = 0; k < 2; k++) [...'KRUFLAG'].forEach((ch, i) => { c.save(); c.translate(w / 2, w / 2); c.rotate(k * Math.PI + (i - 3) * .115); c.font = F(56); c.fillText(ch, 0, -470); c.restore(); }); }), side17 = mat(0xffffff, 'plastic', { map: word17, transparent: true });
  const wheel = (g, x, w, hr, hw) => {
    const q = group(g, { at: [x, AY, 0] }); add(q, lathe([[1.42, -w * .55], [1.5, -w * .82], [1.62, -w], [1.73, -w * .86], [1.81, -w * .45], [1.84, 0], [1.81, w * .45], [1.73, w * .86], [1.62, w], [1.5, w * .82], [1.42, w * .55]], 72), rubber, { rot: Zr });
    for (const s of [-1, 1]) { many(q, brick(.03, .05, w * .62), hole, Array.from({ length: 40 }, (_, i) => { const a = (i + (s > 0 ? .5 : 0)) / 20 * Math.PI; return [1.818 * Math.cos(a), 1.818 * Math.sin(a), s * w * .36, s * .42 * Math.sin(a), -s * .42 * Math.cos(a), a]; }), { hull: false, shadow: false }); add(q, new THREE.RingGeometry(1.5, 1.72, 72), side17, { at: [0, 0, s * (w + .006)], rot: [0, s > 0 ? 0 : Math.PI, 0], hull: false, shadow: false }); }
    add(q, ring(1.5, 1.36, w * 1.3), chrome); add(q, cyl(hr * .72, hw * 2), silver, { rot: Zr });
    for (const s of [-1, 1]) { add(q, ring(hr, hr * .5, .06), alu, { at: [0, 0, s * (hw - .04)] }); for (let i = 0; i < 18; i++) { const a = i / 9 * Math.PI + (s > 0 ? 0 : .17), b = a + (i % 2 ? .75 : -.75) * (.42 / hr) ** .7 * .8; rod(q, [hr * .92 * Math.cos(a), hr * .92 * Math.sin(a), s * (hw - .04)], [1.38 * Math.cos(b), 1.38 * Math.sin(b), s * .04], .014, chrome, 5, { hull: false }); } }
    return q;
  };
  piece('wheel', 'under', [-7, -.1, 0], .02, g => { const q = wheel(g, FX, .25, .36, .36); add(q, cyl(.08, 1.9), steel, { rot: Zr }); for (const s of [-1, 1]) add(q, cyl(.15, .1, .15, 6), steel, { at: [0, 0, s * .93], rot: Zr }); });
  piece('wheel', 'under', [5.4, -.1, 0], .02, g => { const q = wheel(g, RX, .3, .56, .3); add(q, cyl(.08, 2.2), steel, { rot: Zr }); for (const s of [-1, 1]) add(q, cyl(.16, .1, .16, 6), steel, { at: [0, 0, s * 1.06], rot: Zr }); });
  piece('disc', 'under', [-7, -.1, 1.9], .1, g => {
    const q = group(g, { at: [FX, AY, .47] }); add(q, ring(.8, .52, .05), mat(0xc9ced4, 'turned')); many(q, cyl(.035, .056, .035, 10), hole, [0, 1].flatMap(k => around(18, .6 + k * .12, 0, () => [H, 0, 0], k * .17)), { hull: false, shadow: false }); for (let i = 0; i < 5; i++) add(q, box(.3, .1, .05), dark, { at: [.42 * Math.cos(i * 1.257), .42 * Math.sin(i * 1.257), 0], rot: [0, 0, i * 1.257] }); add(q, ring(.3, .12, .05), dark);
    const c = fork(g); add(c, rbox(.36, .62, .3, .08), red, { at: [.62, .42, .52] }); many(c, cyl(.07, .06), steel, [.26, .58].map(t => [.64, t, .69, H])); add(c, box(.4, .16, .08), forged, { at: [.32, .42, .62] });
  });
  piece('drum', 'under', [5.4, -.1, -1.9], .1, g => { const q = group(g, { at: [RX, AY, -.36] }); add(q, cyl(.52, .1, .5), silver, { rot: Zr }); for (const s of [-1, 1]) add(q, slab((() => { const p = new THREE.Shape(), a = s > 0 ? -1.2 : Math.PI - 1.2; p.absarc(0, 0, .45, a, a + 2.4, false); p.absarc(0, 0, .37, a + 2.4, a, true); return p; })(), .2, .24, .015), mat(0x8a6148, 'cast')); add(q, box(.1, .5, .06), steel, { at: [.2, -.35, -.1], rot: [0, 0, .5] }); add(q, cyl(.07, .12), steel, { at: [.08, -.14, -.08], rot: Zr }); });
  piece('swing', 'under', [3.2, -1.2, 0], .2, g => { rod(g, [...PIV, -.95], [...PIV, .95], .11, forged); for (const s of [-1, 1]) { line(g, [[PIV[0], PIV[1], s * .55], [2.35, 2.17, s * .72], [2.9, 2.05, s * .84], [RX + .1, AY, s * .84]], .13, dark, 30); add(g, rbox(.56, .34, .1, .06), dark, { at: [RX, AY, s * .84] }); add(g, rbox(.3, .12, .04, .04), hole, { at: [RX, AY, s * .9], hull: false }); add(g, cyl(.08, .22), forged, { at: [3.62, 2.1, s * .95], rot: Zr }); } });
  piece('shock', 'under', [4, .9, 1.6], .14, (g, s) => { const a = V(3.62, 2.1, 0), b = V(3.1, 4.38, 0), l = a.distanceTo(b), q = group(g, { at: [a.x, a.y, s * .97] }); q.rotation.z = Math.atan2(a.x - b.x, b.y - a.y); for (const y of [0, l]) add(q, ring(.15, .08, .14), forged, { at: [0, y, 0] }); add(q, cyl(.13, 1), dark, { at: [0, .65, 0] }); add(q, cyl(.05, 1.3), chrome, { at: [0, 1.5, 0] }); add(q, coil(.21, 1.6, 9, .042), red, { at: [0, .42, 0] }); add(q, cyl(.25, .06), forged, { at: [0, .4, 0] }); add(q, cyl(.24, .16), black, { at: [0, 2.08, 0] }); }, 1);
  const sproc = (g, r, n, at, m, cut) => { const s = holes(poly(Array.from({ length: n * 4 }, (_, i) => { const q = r + (i % 4 < 2 ? .045 : -.03), a = i / n / 4 * 2 * Math.PI; return [q * Math.cos(a), q * Math.sin(a)]; })), disc(r * .28), ...(cut ? around(5, r * .62).map(([x, y]) => disc(r * .15, x, y)) : [])); add(g, slab(s, .06, .03, .01), m, { at }); };
  piece('sprocket', 'under', [1.4, -1.7, 2.6], .14, g => { sproc(g, .23, 14, [...OUT, .62], forged); bolts(g, [[...OUT, .66, H]], .07); });
  piece('sprocket', 'under', [5.6, -.1, 1.9], .1, g => { sproc(g, .62, 36, [RX, AY, .62], mat(0xb9c0c8, 'turned'), 1); add(g, cyl(.28, .24), silver, { at: [RX, AY, .46], rot: Zr }); bolts(g, around(4, .24).map(([x, y]) => [RX + x, AY + y, .66, H]), .04); });
  piece('chain', 'under', [3.4, -1.7, 2.6], .12, g => makeChain(g, [[RX, AY, .62], [...OUT, .23]], { z: .62, gap: .1, size: [.075, .06, .1], m: mat(0xa7afb9, 'steel') })(0));
  piece('exhaust', 'under', [.4, -1.5, -2.6], .1, g => {
    line(g, [[-1.6, 1.62, 0], [-1.72, 1.2, -.08], [-1.45, .86, -.35], [-.6, .72, -.62], [.6, .72, -.82], [1.5, .92, -1.18], [2.1, 1.1, -1.42]], .1, chrome, 70); add(g, cyl(.19, .06), forged, { at: [-1.6, 1.66, 0], rot: [0, 0, -.17] });
    const q = group(g, { at: [2, 1.06, -1.42], rot: [0, 0, -H + .27] }); add(q, lathe([[.1, 0], [.12, .1], [.28, .5], [.32, .8], [.32, 2.7], [.27, 2.95], [.1, 3], [.1, 2.9]], 36), mat(0x353b45, 'powder')); add(q, slab(poly([[-.2, .75], [.2, .75], [.2, 2.5], [.05, 2.65], [-.2, 2.6]]), .05, .025), chrome, { at: [0, 0, -.33] }); many(q, brick(.26, .06, .03), hole, [1, 1.25, 1.5, 1.75, 2, 2.25].map(y => [0, y, -.36]), { hull: false }); add(q, cyl(.33, .06), chrome, { at: [0, 2.7, 0] }); add(g, box(.12, .6, .06), dark, { at: [3.5, 1.86, -1.1] });
  });
  piece('peg', 'under', [-.4, -1.9, 0], .1, g => { rod(g, [.35, .98, -1.75], [.35, .98, 1.75], .075, dark); for (const s of [-1, 1]) { add(g, rbox(.3, .16, .66, .06), rubber, { at: [.35, 1, s * 1.45] }); many(g, brick(.24, .03, .03), black, [0, 1, 2, 3].map(i => [.35, 1.09, s * (1.24 + i * .14)]), { hull: false }); add(g, box(.12, .22, .1), dark, { at: [.35, 1.04, s * .4] }); } });
  piece('stand', 'under', [1.8, -2, .3], .12, g => { rod(g, [1.9, 1.08, -.75], [1.9, 1.08, .75], .08, dark); for (const s of [-1, 1]) { line(g, [[1.9, 1.08, s * .5], [2.4, .8, s * .6], [3.1, .62, s * .72]], .08, dark, 16); add(g, box(.34, .06, .22), dark, { at: [3.2, .6, s * .74] }); } line(g, [[1.45, 1.02, .75], [2, .86, .95], [2.9, .84, 1.08]], .065, chrome, 16); add(g, box(.24, .05, .2), chrome, { at: [2.95, .83, 1.1] }); line(g, [[2.3, .85, .58], [2.6, .95, .9], [2.7, 1, 1.2]], .06, dark, 12); });
  piece('shift', 'under', [-1.2, -1.3, 2.7], .08, g => { rod(g, [.35, 1.45, .8], [.35, 1.45, 1.1], .06, steel); line(g, [[-.62, 1.26, 1.12], [-.2, 1.36, 1.1], [.35, 1.45, 1.1], [.9, 1.4, 1.1], [1.25, 1.44, 1.12]], .055, chrome, 30); for (const [x, y] of [[-.66, 1.27], [1.28, 1.46]]) add(g, rbox(.24, .12, .4, .05), rubber, { at: [x, y, 1.26] }); });
  piece('rbrake', 'under', [-.6, -2.4, -2.4], .08, g => { line(g, [[-.62, 1.3, -1.4], [-.2, 1.2, -1.35], [.5, 1.14, -1.15], [1.6, 1.2, -1]], .06, chrome, 30); add(g, rbox(.32, .1, .34, .05), rubber, { at: [-.64, 1.36, -1.42] }); rod(g, [1.6, 1.24, -1], [3.95, 1.34, -.62], .035, steel, 8); add(g, coil(.07, .5, 8, .014), steel, { at: [1.7, 1.27, -.98], rot: [0, 0, -H] }); });

  ink.later = false;
  boxes(car, list);
  const at = (id, i, p, col, k, set) => { const q = list.filter(o => o.id === id)[i], o = glow(col); o.position.set(...p); o.scale.setScalar(k); o.userData.fx = true; o.visible = false; q.g.add(o); set.push(o); };
  const front = [], haz = []; at('headlight', 0, [-2.5, 6.6, 0], 0xfff3d0, 2.2, front); at('taillight', 0, [5.65, 5.3, 0], 0xff3020, 1.5, front); [1, -1].forEach((s, i) => { at('turn', i, [-2.85, 5.45, s * .95], 0xffa030, 1.1, haz); at('turn', i + 2, [5.4, 4.66, s * .82], 0xffa030, 1.1, haz); });
  const E = (m, c, k) => { m.emissive.set(c); m.emissiveIntensity = k; };
  return {
    list,
    paint(c) { paintC.color.set(c); const k = paintC.color.getHSL({}).l > .8 ? 0xc4241c : 0xf4f6f8; lamp.words.forEach(m => m.color.set(k)); },
    lights(on, blink) { front.forEach(o => { o.visible = on; }); haz.forEach(o => { o.visible = blink; }); E(lamp.lens, 0xfff0c8, on ? 1.5 : .1); E(lamp.drl, 0xffffff, on ? 1.3 : .4); E(lamp.tail, 0xff1a10, on ? .9 : .06); E(lamp.amber, 0xff9010, blink ? 1.5 : .08); }
  };
}
