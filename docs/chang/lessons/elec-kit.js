/* ชิ้นส่วนที่บทช่างไฟฟ้าใช้ร่วมกัน: โต๊ะทดลอง อุปกรณ์สองขา มิเตอร์ จอคลื่น ของในบ้าน และผังวงจร
   อุปกรณ์บนโต๊ะคืน { g, a, b } โดย a, b คือจุดต่อสายในพิกัดของ root */
import { THREE, add, many, group, mat, clear, sheen, box, cyl, ball, rbox, ring, lathe, coil, tube, curve, screws, dots, glow, paint, clamp, mix } from '../kit.js';
import { stream, screen, ink } from './show-kit.js';
import { tile } from './os-kit.js';

const H = Math.PI / 2;
/* สีสายตามมาตรฐานไทย มอก. 11-2553: L น้ำตาล ดำ เทา, N ฟ้า, PE เขียวแถบเหลือง */
export const WIRE = { red: 0xc42b20, black: 0x22262e, L: 0x7a4526, L2: 0x24272e, L3: 0x8b929a, N: 0x3f9ddb, PE: 0x3fa04a, orange: 0xe07b28, yellow: 0xe5b62c, white: 0xf1eee6 };
const fix = (v, d) => +v.toFixed(d) + '';
export const amp = i => Math.abs(i) >= 1 ? fix(i, 2) + ' A' : Math.abs(i) >= 1e-3 ? fix(i * 1e3, Math.abs(i) < .01 ? 2 : 1) + ' mA' : fix(i * 1e6, 1) + ' µA';
export const ohm = r => !isFinite(r) ? 'วงจรขาด' : r >= 1e6 ? fix(r / 1e6, 2) + ' MΩ' : r >= 1e3 ? fix(r / 1e3, 2) + ' kΩ' : fix(r, 1) + ' Ω';
export const volt = v => fix(v, 2) + ' V';
export const watt = p => p >= 1e3 ? fix(p / 1e3, 2) + ' kW' : p >= 1 ? fix(p, 1) + ' W' : fix(p * 1e3, 0) + ' mW';
export const par = (...r) => { const g = r.reduce((s, x) => s + 1 / x, 0); return g ? 1 / g : Infinity; };

/* ---------- สาย ---------- */
/** มุมมนตามรัศมี r บนแนวเส้นหัก */
export function bend(pts, r = .45) {
  const L = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])) || 1e-6, to = (a, b, d) => { const k = d / L(a, b); return a.map((v, i) => v + (b[i] - v) * k); }, out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) { const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], p = to(b, a, Math.min(r, L(a, b) / 2)), q = to(b, c, Math.min(r, L(b, c) / 2)); for (let k = 0; k <= 5; k++) { const t = k / 5; out.push(p.map((v, j) => (1 - t) ** 2 * v + 2 * t * (1 - t) * b[j] + t * t * q[j])); } }
  return [...out, pts.at(-1)];
}
let stripe;
/** สายไฟหุ้มฉนวนเดินตามแนวเส้นหัก; คืนจุดตามแนวสายไว้ให้กระแสวิ่ง */
export function wire(parent, pts, color = WIRE.red, { r = .1, part = 'wire', bend: b = .45, rot } = {}) {
  const p = bend(pts, b), c = new THREE.CurvePath(); for (let i = 1; i < p.length; i++) if (Math.hypot(...p[i].map((v, j) => v - p[i - 1][j])) > 1e-4) c.add(new THREE.LineCurve3(new THREE.Vector3(...p[i - 1]), new THREE.Vector3(...p[i])));
  const m = color === WIRE.PE ? mat(0xffffff, 'gloss', { map: stripe ??= paint(8, 64, (g, w, h) => { g.fillStyle = '#2f9a45'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2d02c'; g.fillRect(0, 0, w, h * .22); g.fillRect(0, h / 2, w, h * .22); }).tex }) : mat(color, 'gloss');
  add(parent, new THREE.TubeGeometry(c, Math.min(400, Math.ceil(c.getLength() / .13) + 4), r, 10), m, { part }); return p;
}
/** สายหย่อนระหว่างสองจุด */
export const lead = (parent, a, b, color, { up = 1.2, ...o } = {}) => wire(parent, curve([a, [a[0], a[1] + up * .7, a[2]], [mix(a[0], b[0], .5), Math.max(a[1], b[1]) + up, mix(a[2], b[2], .5)], [b[0], b[1] + up * .7, b[2]], b], .5).getPoints(26).map(p => p.toArray()), color, { bend: .01, ...o });
/** กระแสวิ่งตามสายที่ต่อกัน; คืน (เวลา, ขนาด) */
export const flow = (parent, paths, n = 30, color = 0xffd83a, r = .15) => stream(parent, paths.flat(), n, r, color);
/** ระยะเลื่อนของจุดกระแส: DC เดินหน้า AC ขยับไปกลับ */
export const drift = (t, ac, k = 1) => ac ? .018 * Math.sin(t * 5) : t * .07 * k;

/* ---------- โต๊ะทดลอง ---------- */
export function bench(root, w, d, { color = 0xe6bd84, finish = 'wood', part = 'bench' } = {}) {
  add(root, rbox(w, d, .4, .4), mat(color, finish), { at: [0, -.2, 0], rot: [H, 0, 0], part });
  const q = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a * (w / 2 - .5), b * (d / 2 - .5)]);
  many(root, cyl(.34, .18), mat(0x26282d, 'rubber'), q.map(([x, z]) => [x, -.48, z]), { part }); screws(root, q.map(([x, z]) => [x, .01, z, -H]), .14, undefined, { part });
}
/** หลักต่อสายทองเหลือง */
export function posts(p, list, part) {
  many(p, cyl(.2, .06), mat(0xd3d8dd, 'steel'), list.map(([x, y, z]) => [x, y + .03, z]), { part });
  many(p, lathe([[0, 0], [.17, 0], [.18, .04], [.18, .2], [.12, .24], [0, .24]], 14), mat(0xe0b04a, 'steel'), list.map(([x, y, z]) => [x, y + .06, z]), { part });
}
function two(root, { at = [0, 0, 0], ry = 0, part, k = 1 }, w) {
  const g = group(root, { at, rot: [0, ry, 0], part }), c = Math.cos(ry) * w * k, s = Math.sin(ry) * w * k, [x, y, z] = at, h = y + .2 * k; g.scale.setScalar(k); posts(g, [[-w, 0, 0], [w, 0, 0]]);
  return { g, a: [x - c, h, z + s], b: [x + c, h, z - s] };
}
const legs = (g, w, y, r = .05, inn = .5) => { for (const s of [-1, 1]) add(g, tube(curve([[s * w, .15, 0], [s * w, y - .15, 0], [s * (w - .15), y, 0], [s * inn, y, 0]], .15), r, 30), mat(0xcfd4da, 'steel')); };
/** หลอดไฟขั้วเกลียวบนฐาน; set(ความสว่าง 0–1.5) */
export function bulb(root, o = {}) {
  const T = two(root, { part: 'bulb', ...o }, 1.1), g = T.g, brass = mat(0xe0b04a, 'steel'), G = clear(0xffffff, .14, { roughness: .05, side: THREE.DoubleSide }), f = new THREE.MeshBasicMaterial({ color: 0x5b4634, toneMapped: false }), h = glow(0xffd24a);
  add(g, cyl(.78, .32), mat(0x2b211d, 'gloss'), { at: [0, .16, 0] }); add(g, lathe([[0, .3], [.5, .3], [.46, .6], [.36, .62], [0, .62]]), mat(0x24272e)); add(g, lathe([[0, .6], [.33, .6], ...[0, 1, 2, 3].flatMap(i => [[.33, .66 + i * .1], [.375, .71 + i * .1]]), [.33, 1.06], [0, 1.1]]), brass);
  const s = new THREE.LatheGeometry(new THREE.SplineCurve([[.32, 1.04], [.42, 1.3], [.68, 1.58], [.8, 1.86], [.78, 2.1], [.6, 2.42], [.3, 2.6], [0, 2.64]].map(p => new THREE.Vector2(...p))).getPoints(30), 36); add(g, s, G, { hull: true }).renderOrder = 2; const sh = add(g, s, sheen(), { hull: false }); sh.renderOrder = 4; sh.raycast = () => {};
  for (const q of [-1, 1]) add(g, tube(curve([[q * .06, 1.1, 0], [q * .1, 1.5, 0], [q * .32, 1.9, 0]]), .02, 20), brass, { hull: false }); add(g, coil(.05, .66, 12, .016), f, { at: [.33, 1.92, 0], rot: [0, 0, H], hull: false }); h.position.set(0, 1.95, 0); h.renderOrder = 3; g.add(h);
  return { ...T, set(b) { const v = clamp(b, 0, 1.6); h.scale.setScalar(.01 + v * 4.6); h.material.opacity = clamp(v * .85, 0, .95); G.color.set(v > .02 ? 0xffe27a : 0xffffff); G.opacity = .14 + clamp(v) * .36; f.color.set(v > .02 ? 0xfff6c8 : 0x5b4634); } };
}
export const CODE = [['ดำ', 0x16181c], ['น้ำตาล', 0x7a4a22], ['แดง', 0xc62a22], ['ส้ม', 0xe8741e], ['เหลือง', 0xf0cf2a], ['เขียว', 0x2f8f3e], ['น้ำเงิน', 0x2b5fc0], ['ม่วง', 0x7d3fb0], ['เทา', 0x8b9097], ['ขาว', 0xf6f4ee]], GOLD = 0xc9a03a, SILVER = 0xb9c0c8;
/** เลขแถบสี 4 แถบของค่า r: [หลักหนึ่ง, หลักสอง, จำนวนศูนย์] */
export const band = r => { let e = Math.floor(Math.log10(r) + 1e-9) - 1, m = Math.round(r / 10 ** e); if (m === 100) { m = 10; e++; } return [m / 10 | 0, m % 10, e]; };
/** ตัวต้านทาน; set(โอห์ม) เปลี่ยนแถบสี heat(0–1) แดงร้อน */
export function resistor(root, { v = 220, ...o } = {}) {
  const T = two(root, { part: 'resistor', ...o }, 1.5), g = T.g, y = .8, body = mat(0xd9bd8c, 'ceramic').clone(); body.emissive = new THREE.Color(0xff3a10); body.emissiveIntensity = 0; legs(g, 1.5, y, .05, .8);
  add(g, lathe([[0, -.95], [.25, -.95], [.36, -.84], [.36, -.58], [.28, -.46], [.28, .46], [.36, .58], [.36, .84], [.25, .95], [0, .95]]), body, { at: [0, y, 0], rot: [0, 0, H] });
  const B = [-.7, -.28, .06, .7].map((x, i) => { const m = mat(GOLD, i === 3 ? 'steel' : 'gloss').clone(); add(g, cyl([.372, .292, .292, .372][i], .15), m, { at: [x, y, 0], rot: [0, 0, H], hull: false }); return m; }), set = r => { const [a, b, e] = band(r); B[0].color.set(CODE[a][1]); B[1].color.set(CODE[b][1]); B[2].color.set(e < 0 ? e < -1 ? SILVER : GOLD : CODE[Math.min(9, e)][1]); }; set(v);
  return { ...T, set, body, bands: B, heat: k => { body.emissiveIntensity = clamp(k) * .9; } };
}
/** หลอด LED ขายาว (บวก) อยู่ด้าน a; set(ความสว่าง 0–1) */
export function led(root, { color = 0xff2a1a, ...o } = {}) {
  const T = two(root, { part: 'led', ...o }, .75), g = T.g, m = new THREE.MeshStandardMaterial({ color, transparent: true, opacity: .78, roughness: .12, emissive: color, emissiveIntensity: 0 }), st = mat(0xcfd4da, 'steel'), h = glow(color);
  for (const [s, y] of [[-1, 1.12], [1, 1]]) add(g, tube(curve([[s * .75, .15, 0], [s * .75, .5, 0], [s * .16, y - .2, 0], [s * .16, y + .1, 0]], .3), .045, 30), st); add(g, box(.3, .22, .08, .01), st, { at: [.1, 1.42, 0], hull: false }); add(g, box(.12, .3, .06, .01), st, { at: [-.16, 1.38, 0], hull: false });
  add(g, lathe([[0, .98], [.54, .98], [.54, 1.14], [.46, 1.16], [.46, 1.9], ...Array.from({ length: 9 }, (_, i) => [.46 * Math.cos(i / 8 * H), 1.9 + .46 * Math.sin(i / 8 * H)])]), m, { hull: true }); h.position.set(0, 1.75, 0); g.add(h);
  return { ...T, tint(c) { m.color.set(c); m.emissive.set(c); h.material.color.set(c); }, set(v) { v = clamp(v, 0, 1.5); m.emissiveIntensity = v * 2.4; h.scale.setScalar(.01 + v * 4); } };
}
/** ไดโอด 1N4007; แอโนดด้าน a แถบแคโทดด้าน b; glass = ซีเนอร์แก้ว */
export function diode(root, { glass, ...o } = {}) {
  const T = two(root, { part: 'diode', ...o }, 1.3), g = T.g, y = .75; legs(g, 1.3, y, .07, .6); add(g, cyl(.33, 1.3), glass ? mat(0xd8653a, 'gloss') : mat(0x22252b), { at: [0, y, 0], rot: [0, 0, H] }); add(g, cyl(.338, .22), mat(glass ? 0x1c1f25 : 0xdfe3e7), { at: [.42, y, 0], rot: [0, 0, H], hull: false }); return T;
}
/** ตัวเก็บประจุอิเล็กโทรไลต์ ขั้วบวกด้าน a; set(ข้อความ) */
export function cap(root, { text = '1000 µF\n25 V', color = 0x1f3f7a, ...o } = {}) {
  const T = two(root, { part: 'cap', ...o }, .8), g = T.g; for (const s of [-1, 1]) add(g, tube(curve([[s * .8, .15, 0], [s * .8, .4, 0], [s * .3, .6, 0], [s * .3, .8, 0]], .3), .05, 20), mat(0xcfd4da, 'steel'));
  add(g, lathe([[0, .8], [.76, .8], [.8, .86], [.8, .98], [.75, 1.04], [.8, 1.1], [.8, 2.86], [.72, 2.94], [0, 2.94]]), mat(color, 'gloss')); add(g, cyl(.66, .02), mat(0xc3cad1, 'brushed'), { at: [0, 2.95, 0], hull: false }); add(g, new THREE.CylinderGeometry(.807, .807, 1.76, 14, 1, true, .95, .6), mat(0xdfe5ee), { at: [0, 1.98, 0], hull: false }); many(g, box(.02, .3, .09, .008), mat(0x1f3f7a), [1.5, 2, 2.5].map(q => [.8 * Math.sin(1.25), q, .8 * Math.cos(1.25), 0, 1.25]), { hull: false });
  const t = tile(g, { at: [-.12, 1.98, .79], w: 1.05, h: 1, d: .04, color, tint: '#fff', text, size: .27 }); return { ...T, set: t.set, can: g };
}
/** สวิตช์โยก; set(0–1 ต่อวงจร) */
export function toggle(root, o = {}) {
  const T = two(root, { part: 'switch', ...o }, 1.1), g = T.g; add(g, rbox(1.5, 1.1, .5, .12), mat(0x23272f), { at: [0, .25, 0], rot: [H, 0, 0] }); add(g, cyl(.26, .3), mat(0xc9ced4, 'steel'), { at: [0, .6, 0] }); const l = group(g, { at: [0, .66, 0] }); add(l, lathe([[0, 0], [.09, 0], [.15, .85], [.12, .98], [0, 1]]), mat(0xe9edf0, 'steel')); const on = tile(g, { at: [0, .53, .4], w: 1.2, h: .26, d: .03, lie: 1, text: 'เปิด', size: .2 });
  return { ...T, set(v) { l.rotation.z = mix(.5, -.5, v); on.set(v > .5 ? 'ต่อ' : 'ตัด', v > .5 ? 0xbfe6cb : 0xf2cfc6); } };
}
/** มอเตอร์กระแสตรงตัวเล็กมีใบพัด; spin(มุม) */
export function motor(root, o = {}) {
  const T = two(root, { part: 'motor', ...o }, 1.1), g = T.g; add(g, rbox(1.6, 1.3, .3, .1), mat(0x23272f), { at: [0, .15, 0], rot: [H, 0, 0] }); add(g, cyl(.62, 1.5), mat(0xc3cad1, 'steel'), { at: [0, 1, 0] }); add(g, cyl(.24, .16), mat(0xe9edf0), { at: [0, 1.82, 0] }); const r = group(g, { at: [0, 2.1, 0] }); add(r, cyl(.05, .6), mat(0x8b96a2, 'steel'), { at: [0, -.1, 0] }); add(r, cyl(.2, .24), mat(0xe8762c, 'gloss')); for (let i = 0; i < 3; i++) add(group(r, { rot: [0, i * 2.094, 0] }), rbox(1.15, .42, .05, .18), mat(0xe8762c, 'gloss'), { at: [.72, 0, 0], rot: [H - .4, 0, 0] });
  return { ...T, spin: a => { r.rotation.y = a; } };
}
/** แผ่นกลมสองขา (LDR, NTC, เซรามิก); face(g, กว้าง, สูง) วาดหน้า */
export function puck(root, { color = 0x2f6fe8, face, r = .8, ...o } = {}) {
  const T = two(root, { part: 'sensor', ...o }, .75), g = T.g, y = .9 + r; for (const s of [-1, 1]) add(g, tube(curve([[s * .75, .15, 0], [s * .7, .6, 0], [s * .35, 1.05, 0]], .3), .05, 20), mat(0xcfd4da, 'steel')); add(g, cyl(r, .3), mat(color, 'gloss'), { at: [0, y, 0], rot: [H, 0, 0] });
  if (face) add(g, new THREE.CircleGeometry(r * .93, 40), mat(0xffffff, 'gloss', { map: paint(256, 256, face).tex }), { at: [0, y, .156], hull: false }); return T;
}
/** กล่องแหล่งจ่ายเตี้ย ขั้วบวกซ้าย (flip = บวกขวา); set(ข้อความ, สี) */
export function pack(root, { at = [0, 0, 0], w = 3, d = 1.9, text = '', part = 'pack', flip, color = 0x23272f } = {}) {
  const g = group(root, { at, part }), s = flip ? -1 : 1, x = w / 2 - .55; add(g, rbox(w, 1.1, d, .18), mat(color), { at: [0, .55, 0] }); const t = tile(g, { at: [0, 1.11, 0], w: w - .4, h: d - .6, lie: 1, d: .05, text, size: .52, color: 0xe5b62c }); posts(g, [[-x, 0, d / 2 + .35], [x, 0, d / 2 + .35]]); for (const q of [-1, 1]) { add(g, cyl(.17, .1), mat(q * s < 0 ? 0xc42b20 : 0x16181c, 'gloss'), { at: [q * x, .55, d / 2 + .03], rot: [H, 0, 0], hull: false }); wire(g, [[q * x, .55, d / 2], [q * x, .55, d / 2 + .35], [q * x, .2, d / 2 + .35]], q * s < 0 ? WIRE.red : WIRE.black, { r: .06, part, bend: .15 }); }
  const e = q => [at[0] + q * x, at[1] + .2, at[2] + d / 2 + .35]; return { g, set: t.set, p: e(-s), n: e(s) };
}
/** ทรานซิสเตอร์ TO-92; คืนจุดขา e b c และหลักต่อสายห่าง s */
export function npn(root, { at = [0, 0, 0], part = 'transistor', text = 'BC337', s = 1.1, k = 1 } = {}) {
  const g = group(root, { at, part }), P = [[-s, 0, 0], [0, 0, .9], [s, 0, 0]]; posts(g, P); P.forEach(([x, , z], i) => add(g, tube(curve([[x, .15, z], [x, .45, z], [(i - 1) * .28, .8, 0], [(i - 1) * .28, 1.2, 0]], .3), .05, 30), mat(0xcfd4da, 'steel')));
  add(g, new THREE.CylinderGeometry(.62, .62, 1.25, 30, 1, false, H, Math.PI), mat(0x1c1f25), { at: [0, 1.8, 0], hull: false }); add(g, box(1.24, 1.25, .5, .05), mat(0x1c1f25), { at: [0, 1.8, .06] }); tile(g, { at: [0, 1.85, .32], w: 1.05, h: .8, d: .03, color: 0x1c1f25, tint: '#dfe5ee', text, size: .27 }); 'EBC'.split('').forEach((c, i) => tile(g, { at: [P[i][0] + (i - 1) * .42, .1, P[i][2] + (i === 1 ? .42 : 0)], w: .4, h: .4, d: .05, lie: 1, text: c, size: .3 }));
  const q = i => [at[0] + P[i][0], at[1] + .2, at[2] + P[i][2]]; return { g, e: q(0), b: q(1), c: q(2) };
}
/** ไอซีสองแถว n ขา; pin(เลขขา) = จุดต่อสาย */
export function dip(root, { at = [0, 0, 0], n = 8, text = '', part = 'chip', p = .8, d = 1.9 } = {}) {
  const g = group(root, { at, part }), h = n / 2, L = i => i <= h ? [(i - (h + 1) / 2) * p, d / 2 + .3] : [((h + 1) / 2 - (i - h)) * p, -d / 2 - .3], w = h * p + .3; add(g, box(w, .62, d, .06), mat(0x1c1f25), { at: [0, .75, 0] }); add(g, cyl(.16, .03), mat(0x3a3f48), { at: [-w / 2 + .3, 1.06, .0], hull: false });
  tile(g, { at: [.1, 1.07, 0], w: w - .9, h: .8, d: .02, lie: 1, color: 0x1c1f25, tint: '#dfe5ee', text, size: .4 }); const P = Array.from({ length: n }, (_, i) => L(i + 1)); many(g, box(.24, .7, .07, .02), mat(0xcfd4da, 'steel'), P.map(([x, z]) => [x, .42, z - Math.sign(z) * .28])); many(g, box(.24, .07, .34, .02), mat(0xcfd4da, 'steel'), P.map(([x, z]) => [x, .74, z - Math.sign(z) * .4]), { hull: false }); posts(g, P.map(([x, z]) => [x, 0, z])); P.forEach(([x, z], i) => tile(g, { at: [x, .04, z + Math.sign(z) * .42], w: .4, h: .34, d: .04, lie: 1, text: i + 1 + '', size: .26 }));
  return { g, pin: i => [at[0] + L(i)[0], at[1] + .2, at[2] + L(i)[1]] };
}
/* ---------- เครื่องมือ ---------- */
/** แหล่งจ่ายไฟตั้งโต๊ะ; p = ขั้วบวก n = ขั้วลบ; set(ข้อความ) */
export function psu(root, { at = [0, 0, 0], part = 'psu', text = '0.0 V', title = 'DC' } = {}) {
  const g = group(root, { at, part }), k = mat(0x2b303a); add(g, rbox(4.4, 3.2, 2.8, .2), mat(0xe8e4da, 'powder'), { at: [0, 1.75, 0] }); add(g, rbox(4.1, 2.9, .12, .15), k, { at: [0, 1.75, 1.42] }); for (const x of [-1.7, 1.7]) add(g, box(.5, .2, 2.4), mat(0x26282d, 'rubber'), { at: [x, .08, 0] });
  const s = tile(g, { at: [0, 2.5, 1.5], w: 3.6, h: 1.05, d: .08, color: 0x0d211b, tint: '#7ff0b0', text, size: .46 }); add(g, cyl(.34, .3), mat(0xc3cad1, 'turned'), { at: [-1.3, 1.1, 1.6], rot: [H, 0, 0] }); add(g, box(.06, .3, .05, .01), k, { at: [-1.3, 1.22, 1.77], hull: false }); tile(g, { at: [-1.3, .56, 1.49], w: .8, h: .3, d: .02, color: 0x2b303a, tint: '#fff', text: title, size: .24 });
  [[.1, 0x22262e, '−'], [1.3, 0xc42b20, '+']].forEach(([x, c, t]) => { add(g, cyl(.27, .3), mat(c, 'gloss'), { at: [x, 1.05, 1.62], rot: [H, 0, 0] }); add(g, cyl(.12, .3), mat(0xe0b04a, 'steel'), { at: [x, 1.05, 1.86], rot: [H, 0, 0] }); tile(g, { at: [x, 1.6, 1.49], w: .4, h: .4, d: .02, color: 0x2b303a, tint: '#fff', text: t, size: .4 }); });
  return { g, p: [at[0] + 1.3, at[1] + 1.05, at[2] + 1.98], n: [at[0] + .1, at[1] + 1.05, at[2] + 1.98], set: s.set };
}
/** มัลติมิเตอร์ดิจิทัล; set(ค่า, หน่วย); com, vin = รูเสียบสาย; turn(มุม) */
export function dmm(root, { at = [0, 0, 0], rot = [-H, 0, 0], part = 'meter', k = 1, text = '0.00' } = {}) {
  const g = group(root, { at, rot, part }), y = mat(0xf0a81e, 'rubber'), d = mat(0x2b303a); g.scale.setScalar(k); add(g, rbox(3.2, 5.4, .9, .4), y, { at: [0, 0, .45] }); add(g, rbox(2.75, 4.95, .12, .3), d, { at: [0, 0, .94] }); const s = tile(g, { at: [0, 1.62, 1.02], w: 2.4, h: 1.15, d: .06, color: 0xc9d8bd, text, size: .6 }); const n = group(g, { at: [0, -.35, 1.05] }); add(n, cyl(.72, .22), mat(0x3b414d), { rot: [H, 0, 0] }); add(n, box(.13, 1.2, .14, .04), mat(0xf4f1ea), { at: [0, .05, .15] });
  const J = [[-.8, 0x22262e], [0, 0xc42b20], [.8, 0xc42b20]]; for (const [x, c] of J) add(g, ring(.24, .11, .12), mat(c, 'gloss'), { at: [x, -2, 1.04] });
  const v = new THREE.Vector3(), jack = x => { g.updateMatrix(); return v.set(x, -2, 1.1).applyMatrix4(g.matrix).toArray(); }; return { g, set: s.set, dial: n, com: jack(-.8), vin: jack(0), ain: jack(.8) };
}
/** จอคลื่น: lines = [[f(x), สี, ชื่อ], …]; x = [เริ่ม, จบ], y = [ต่ำ, สูง]; now = เส้นเวลา */
export function plot(g, w, h, { title = '', x = [0, 1], y = [-1, 1], lines = [], xl = '', yl = '', now, marks = [], bg = '#13202c', vl = [] }) {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); const z = h / 340, x0 = 74 * z, x1 = w - 24 * z, y0 = 74 * z, y1 = h - 44 * z, X = v => x0 + (v - x[0]) / (x[1] - x[0]) * (x1 - x0), Y = v => y1 - (v - y[0]) / (y[1] - y[0]) * (y1 - y0); ink(g, title, 22 * z, 46 * z, 34 * z, '#ffd58a');
  g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 2 * z; for (let i = 0; i <= 8; i++) { const q = x0 + i / 8 * (x1 - x0); g.beginPath(); g.moveTo(q, y0); g.lineTo(q, y1); g.stroke(); } for (let i = 0; i <= 4; i++) { const v = y[0] + i / 4 * (y[1] - y[0]); g.beginPath(); g.moveTo(x0, Y(v)); g.lineTo(x1, Y(v)); g.stroke(); ink(g, fix(v, Math.abs(y[1] - y[0]) < 4 ? 1 : 0), x0 - 10 * z, Y(v) + 8 * z, 22 * z, '#9fb0c0', 'right', 500); }
  if (y[0] < 0 && y[1] > 0) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(x0, Y(0)); g.lineTo(x1, Y(0)); g.stroke(); } ink(g, xl, x1, h - 12 * z, 24 * z, '#9fb0c0', 'right', 500); if (yl) ink(g, yl, x0 + 8 * z, y0 + 24 * z, 24 * z, '#9fb0c0', 'left', 500);
  for (const [v, t, c = '#ffb070', side = 'left'] of marks) { g.strokeStyle = c; g.setLineDash([10 * z, 8 * z]); g.beginPath(); g.moveTo(x0, Y(v)); g.lineTo(x1, Y(v)); g.stroke(); g.setLineDash([]); ink(g, t, side === 'left' ? x0 + 10 * z : x1 - 6 * z, Y(v) - 8 * z, 24 * z, c, side); } for (const [v, c] of vl) { g.strokeStyle = c; g.beginPath(); g.moveTo(X(v), y0); g.lineTo(X(v), y1); g.stroke(); }
  g.save(); g.beginPath(); g.rect(x0, y0 - 4, x1 - x0, y1 - y0 + 8); g.clip(); lines.forEach(([f, c, , wd = 4]) => { g.strokeStyle = c; g.lineWidth = wd * z; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= 260; i++) { const q = x[0] + i / 260 * (x[1] - x[0]), v = f(q); i ? g.lineTo(X(q), Y(v)) : g.moveTo(X(q), Y(v)); } g.stroke(); });
  if (now != null) { g.fillStyle = '#fff'; g.fillRect(X(now) - 1.5 * z, y0, 3 * z, y1 - y0); for (const [f, c] of lines) { g.fillStyle = c; g.beginPath(); g.arc(X(now), Y(f(now)), 9 * z, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2 * z; g.stroke(); } } g.restore(); let r = w - 22 * z; lines.slice().reverse().forEach(([, c, t]) => { if (!t) return; ink(g, t, r, 44 * z, 26 * z, c, 'right', 700); r -= g.measureText(t).width + 24 * z; });
}
/** จอบนขาตั้งที่วาดใหม่เมื่อ key เปลี่ยน; draw(g, กว้าง, สูง, st, เวลา) */
export function scope(root, st, { draw, ...o }) { let key = ''; const f = screen(root, { px: 90, part: 'screen', ...o, draw: (g, w, h, s = st, t = 0) => draw(g, w, h, s, t) }); return (s, t = 0, fps = 14) => { const q = Math.floor(t * fps), k = JSON.stringify(s) + q + document.fonts.status; if (k !== key) { key = k; f(s, t); } }; }

/* ---------- ของในบ้าน ---------- */
export function wall(root, w, h, { at = [0, 0, 0], color = 0xf2e8d8, floor = 5, part = 'wall' } = {}) { const g = group(root, { at, part }); add(g, box(w, h, .4, .04), mat(color, 'powder'), { at: [0, h / 2, -.2] }); if (floor) { add(g, box(w, .3, floor, .04), mat(0xc79a68, 'wood'), { at: [0, -.15, floor / 2 - .4] }); add(g, box(w, .5, .12, .03), mat(0xfaf6ee), { at: [0, .25, .06] }); } return g; }
/** ฝาเต้ารับมีสายดิน n ช่อง; คืนตำแหน่งรู hole(ช่อง) = { L, N, PE } */
export function outlet(root, { at = [0, 0, 0], n = 1, k = 1, part = 'outlet', color = 0xfbfaf6 } = {}) {
  const g = group(root, { at, part }), dk = mat(0x23262d, 'rubber'); g.scale.setScalar(k); add(g, rbox(.7 + n * 2, 2.9, .3, .2), mat(color, 'gloss'), { at: [0, 0, .15] }); const X = i => (i - (n - 1) / 2) * 1.95;
  for (let i = 0; i < n; i++) { add(g, rbox(1.75, 2, .1, .3), mat(0xf0ede4, 'gloss'), { at: [X(i), 0, .33] }); many(g, box(.17, .5, .05, .02), dk, [[X(i) - .38, .22, .38], [X(i) + .38, .22, .38]], { hull: false }); many(g, cyl(.14, .05), dk, [[X(i) - .38, .22, .381, H], [X(i) + .38, .22, .381, H], [X(i), -.5, .381, H]], { hull: false }); }
  return { g, hole: i => Object.fromEntries([['L', .38, .22], ['N', -.38, .22], ['PE', 0, -.5]].map(([q, x, y]) => [q, [at[0] + (X(i) + x) * k, at[1] + y * k, at[2] + .42 * k]])) };
}
/** สวิตช์ผนัง n ช่อง; set(ช่อง, เปิดไหม) */
export function rocker(root, { at = [0, 0, 0], n = 1, k = 1, part = 'switch' } = {}) {
  const g = group(root, { at, part }), m = mat(0xffffff, 'gloss'); g.scale.setScalar(k); add(g, rbox(1.1 + n * 1, 2.7, .3, .2), mat(0xfbfaf6, 'gloss'), { at: [0, 0, .15] }); const R = Array.from({ length: n }, (_, i) => { const q = group(g, { at: [(i - (n - 1) / 2) * 1.02, 0, .33] }); add(q, rbox(.92, 1.8, .2, .1), m); add(q, box(.4, .07, .02, .008), mat(0xd8402c), { at: [0, .62, .11], hull: false }); return q; }); return { g, set: (i, on) => { R[i].rotation.x = on ? .13 : -.13; } };
}
/** เบรกเกอร์ติดราง p ขั้ว; set(0 ดับ, 1 ต่อ, .5 ทริป) */
export function mcb(root, { at = [0, 0, 0], p = 1, text = 'C16', part = 'mcb', k = 1, test, tint = 0x2b303a } = {}) {
  const g = group(root, { at, part }), w = p * .95 + (test ? .75 : 0); g.scale.setScalar(k); add(g, box(w - .05, 3.3, 1, .05), mat(0xf4f2ec), { at: [0, 0, .5] }); add(g, box(w - .05, 1.7, .5, .05), mat(0xf4f2ec), { at: [0, 0, 1.2] }); screws(g, Array.from({ length: p }, (_, i) => (i - (p - 1) / 2) * .95).flatMap(x => [[x, 1.3, 1.01], [x, -1.3, 1.01]]), .17); tile(g, { at: [test ? -.36 : 0, -.55, 1.46], w: Math.min(w - .15, p * .86), h: .42, d: .02, color: 0xf4f2ec, text, size: .3 });
  const l = group(g, { at: [test ? -.36 : 0, .3, 1.32] }); add(l, box(p * .95 - .4, .28, .62, .06), mat(tint, 'gloss'), { at: [0, 0, .3] }); const f = tile(g, { at: [test ? -.36 : 0, .72, 1.46], w: Math.min(.6, w), h: .2, d: .02, color: 0x2fae66 }); if (test) { add(g, cyl(.2, .16), mat(0xe5b62c, 'gloss'), { at: [w / 2 - .42, .3, 1.5], rot: [H, 0, 0], part: 'test' }); tile(g, { at: [w / 2 - .42, -.2, 1.46], w: .5, h: .3, d: .02, color: 0xf4f2ec, text: 'TEST', size: .17 }); }
  return { g, w: w * k, top: i => [at[0] + ((i - (p - 1) / 2) * .95) * k, at[1] + 1.62 * k, at[2] + .6 * k], bot: i => [at[0] + ((i - (p - 1) / 2) * .95) * k, at[1] - 1.62 * k, at[2] + .6 * k], set(v) { l.rotation.x = v > .75 ? -.55 : v > .25 ? 0 : .55; f.set('', v > .75 ? 0xd8402c : v > .25 ? 0xe5b62c : 0x2fae66); } };
}
/** หลอด LED แขวนเพดานหรือติดผนัง หัวคว่ำ; set(0–1) */
export function globe(root, { at = [0, 0, 0], k = 1, part = 'lamp', cord = 0 } = {}) {
  const g = group(root, { at, part }), m = new THREE.MeshStandardMaterial({ color: 0xf7f5ee, roughness: .4, emissive: 0xffe2a0, emissiveIntensity: 0 }), h = glow(0xffdf8a); g.scale.setScalar(k); if (cord) add(g, cyl(.06, cord), mat(0x23262d), { at: [0, .9 + cord / 2, 0] }); add(g, lathe([[0, .95], [.3, .95], [.42, .8], [.42, .3], [0, .3]]), mat(0x2b303a)); add(g, lathe([[0, .32], [.4, .32], [.52, 0], [.5, -.1], [0, -.1]]), mat(0xe3e6e9, 'plastic')); add(g, lathe([[.5, -.08], [.72, -.4], [.78, -.72], [.66, -1.08], [.36, -1.3], [0, -1.36]].reverse()), m); h.position.set(0, -.75, 0); g.add(h);
  return { g, m, top: [at[0], at[1] + (.9 + cord) * k, at[2]], set(v) { m.emissiveIntensity = clamp(v) * 1.5; h.scale.setScalar(.01 + clamp(v) * 6.4); h.material.opacity = clamp(v * .9); } };
}
/** หุ่นคนยืน สูงราว 5.6; reach(มุม) ยกแขนขวาหน้า; hand = จุดปลายมือเมื่อยกแนวราบ */
export function person(root, { at = [0, 0, 0], ry = 0, k = 1, part = 'person', shirt = 0xe8762c } = {}) {
  const g = group(root, { at, rot: [0, ry, 0], part }), sk = mat(0xe9b98e, 'rubber'), sh = mat(shirt, 'rubber'), pt = mat(0x35507a, 'rubber'); g.scale.setScalar(k); add(g, ball(.55), sk, { at: [0, 5, 0] }); add(g, new THREE.SphereGeometry(.58, 24, 12, 0, 7, 0, 1.35), mat(0x2b211d), { at: [0, 5.05, -.03], hull: false }); add(g, rbox(1.3, 1.9, .8, .3), sh, { at: [0, 3.4, 0] }); for (const s of [-1, 1]) { add(g, cyl(.27, 2.3), pt, { at: [s * .34, 1.4, 0] }); add(g, rbox(.46, .3, .85, .12), mat(0x3a2c26), { at: [s * .34, .15, .15] }); } add(g, cyl(.17, 1.7), sh, { at: [-.8, 3.4, 0] }); add(g, ball(.2), sk, { at: [-.8, 2.5, 0] });
  const a = group(g, { at: [.8, 4.15, 0] }); add(a, cyl(.17, 1.8), sh, { at: [0, -.85, 0] }); add(a, ball(.22), sk, { at: [0, -1.85, 0] }); const z = glow(0xff3a1a); z.position.set(0, 3.4, .5); z.scale.setScalar(.01); g.add(z);
  return { g, reach: v => { a.rotation.z = v; }, look: v => { a.rotation.x = v; }, shock: v => { z.scale.setScalar(.01 + v * 7); } };
}
/** กล่องเครื่องใช้มีหน้าต่างบอกค่า */
export const box3 = (root, { at, w, h, d, color = 0xf4f2ec, part, r = .2, finish = 'powder' }) => { const g = group(root, { at, part }); add(g, rbox(w, h, d, r), mat(color, finish), { at: [0, h / 2, 0] }); return g; };

/* ---------- ผังวงจร: พิกัดกว้าง 360 ---------- */
const P = 'var(--panel)', T = (x, y, s, a = 'middle', c = '#1b2233') => `<text x="${x}" y="${y}" text-anchor="${a}" fill="${c}" stroke="none" font-size="13">${s}</text>`;
const el = (x, y, v, s) => `<g transform="translate(${x} ${y})${v ? ` rotate(${v === true || v === 1 ? 90 : v})` : ''}">${s}</g>`, lab = (x, y, t, v, d = 16) => t ? v ? T(x + d, y + 5, t, 'start') : T(x, y - d + 1, t) : '';
export const S = {
  w: (...p) => `<path d="M${p.map((v, i) => i % 2 ? v + (i < p.length - 1 ? ' L' : '') : v + ' ').join('')}"/>`, t: T, dot: (x, y) => `<circle cx="${x}" cy="${y}" r="3.6" fill="currentColor"/>`,
  r: (x, y, t, v) => el(x, y, v, '<rect x="-20" y="-8" width="40" height="16" rx="2" fill="#fff"/>') + lab(x, y, t, v), pot: (x, y, t, v) => el(x, y, v, '<rect x="-20" y="-8" width="40" height="16" rx="2" fill="#fff"/><path d="M-16 16L16-16M16-16l-9 2M16-16l-2 9"/>') + lab(x, y, t, v, 24),
  bat: (x, y, t) => `<path d="M${x} ${y - 6}V${y + 6}" stroke="${P}" stroke-width="6"/><path d="M${x - 15} ${y - 6}h30"/><path d="M${x - 8} ${y + 6}h16" stroke-width="5"/>` + T(x + 22, y + 5, t, 'start') + T(x - 22, y - 6, '+', 'end'), ac: (x, y, t) => `<circle cx="${x}" cy="${y}" r="16" fill="#fff"/><path d="M${x - 9} ${y}q4.500-10 9 0t9 0"/>` + T(x + 22, y + 5, t, 'start'),
  sw: (x, y, on, t, v) => el(x, y, v, `<path d="M-15 0H15" stroke="${P}" stroke-width="7"/><path d="M-15 0L${on ? '15 0' : '12 -14'}"/><circle cx="-15" cy="0" r="3" fill="#fff"/><circle cx="15" cy="0" r="3" fill="#fff"/>`) + lab(x, y, t, v, 20), lamp: (x, y, on, t, v = 1) => `<circle cx="${x}" cy="${y}" r="15" fill="${on ? '#ffd84d' : '#fff'}"/><path d="M${x - 10.6} ${y - 10.6}l21.200 21.200M${x + 10.6} ${y - 10.6}l-21.200 21.200"/>` + lab(x, y, t, v, 22),
  d: (x, y, t, v, led, z) => el(x, y, v, `<path d="M-9-9V9L8 0Z" fill="${led || '#fff'}"/><path d="${z ? 'M12-13L8-9V9L4 13' : 'M8-9V9'}"/>${led ? '<path d="M0-13l6-8M7-11l6-8" stroke-width="1.800"/>' : ''}`) + lab(x, y, t, v, led ? 24 : 17), c: (x, y, t, v = 1, pol) => el(x, y, v === 1 ? 0 : 90, `<path d="M0-4V4" stroke="${P}" stroke-width="6"/><path d="M-13-4H13M-13 4H13" stroke-width="3.500"/>`) + lab(x, y, t, v === 1, v === 1 ? 20 : 20) + (pol ? T(x - 18, y - 6, '+', 'end') : ''),
  m: (x, y, s, t, v = 1) => `<circle cx="${x}" cy="${y}" r="15" fill="#fff"/>` + T(x, y + 5, s) + lab(x, y, t, v, 22), gnd: (x, y) => `<path d="M${x} ${y}v8M${x - 11} ${y + 8}h22M${x - 7} ${y + 13}h14M${x - 3} ${y + 18}h6"/>`, q: (x, y, t) => `<circle cx="${x}" cy="${y}" r="19" fill="#fff"/><path d="M${x - 30} ${y}h22M${x - 8} ${y - 12}v24M${x - 8} ${y - 5}L${x + 8} ${y - 16}V${y - 30}M${x - 8} ${y + 5}L${x + 8} ${y + 16}V${y + 30}M${x + 8} ${y + 16}l-8-1M${x + 8} ${y + 16}l-3-7"/>` + T(x + 26, y + 5, t, 'start'), coil: (x, y, t, v) => el(x, y, v, `<path d="M-20 0H20" stroke="${P}" stroke-width="5"/><path d="M-20 0a5 5 0 0 1 10 0a5 5 0 0 1 10 0a5 5 0 0 1 10 0a5 5 0 0 1 10 0"/>`) + lab(x, y, t, v),
  box: (x, y, w, h, t) => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="5" fill="#fff"/>` + T(x, y + 5, t), c2: (c, s) => `<g stroke="${c}" color="${c}">${s}</g>`
};
/** ประกอบผัง: สูง h, คำอ่าน aria, มีกระแสไหม live, ชิ้นส่วน… */
export const sch = (h, aria, live, ...s) => `<svg viewBox="0 0 360 ${h}" role="img" aria-label="${aria}" fill="none" stroke="${live ? 'var(--acc)' : '#1b2233'}" color="${live ? 'var(--acc)' : '#1b2233'}" stroke-width="2.5">${s.join('')}</svg>`;
export const Q = (q, c, a, why) => ({ q, c, a, why }), K = (id, name, en, text, o = {}) => ({ id, key: 1, name, en, at: [0, 0, 0], text, ...o }), step = (title, text, set, focus) => ({ title, text, set, focus });
/** จุดชี้ป้ายชื่อในพิกัดของ root; เรียกก่อนสร้างชิ้นอื่น แล้วใช้กับ K() */
/** ขดลวดที่จุดกำเนิดอยู่กึ่งกลางความยาว (coil ใน kit.js เริ่มจากปลาย) */
export const wind = (r, h, turns, w) => coil(r, h, turns, w).translate(0, -h / 2, 0);
/** ท่อหรือลวดพับไปมา n แถว */
export const zig = (x0, x1, y, dy, n, z) => Array.from({ length: n * 2 }, (_, i) => [(i + 1 >> 1) % 2 ? x1 : x0, y + (i >> 1) * dy, z]);
export const pins = (root, o) => { for (const k in o) group(root, { at: o[k], part: k }); };
/** ชุดโมเดลที่สลับกันแสดงตามกุญแจ สร้างเมื่อใช้ครั้งแรก; make(กลุ่ม, กุญแจ) คืนของที่ต้องใช้ */
export function swap(root, make) { const C = {}; let cur; return k => { if (cur !== k) { if (C[cur]) C[cur].g.visible = false; if (!C[k]) { const g = group(root); C[k] = { g, ...make(g, k) }; } C[k].g.visible = true; cur = k; } return C[k]; }; }
/** ควันลอยขึ้นจากจุด at; set(เวลา, ปริมาณ 0–1) */
export function smoke(root, at, part = 'smoke', n = 34) { const g = group(root, { at, part }), d = dots(g, n, .3, 0x6a6f78); d.mesh.material.transparent = true; d.mesh.material.opacity = .42; return (t, v) => d.set(i => { const q = (i / n + t * .32) % 1, a = i * 2.4; return [Math.cos(a) * (.4 + q), q * 4.6, Math.sin(a) * (.3 + q * .8), v > 0 ? (.4 + q * 1.5) * (1 - q * .7) * (.4 + Math.min(1, v)) : 0]; }); }
/** จากขั้วแหล่งจ่ายลงมาที่โต๊ะ */
export const down = (p, dz = .5) => [p, [p[0], p[1], p[2] + dz], [p[0], .2, p[2] + dz]];
export { screen, ink, tile };
