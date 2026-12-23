/* ของที่บทหลัง ๆ ใช้ร่วมกัน: เปลือกผ่าครึ่ง ผิวโค้งจากสูตร จุดวิ่งตามท่อ และจอแสดงกราฟ */
import { THREE, add, many, group, mat, box, cyl, slab, poly, rbox, lathe, dots, paint } from '../kit.js';
import { metals, even, on, ds } from './engine-kit.js';

const PI = Math.PI;
/** ทรงกลึงรอบแกน y ที่ตัดครึ่งหน้าออก; pts = เส้นรอบหน้าตัด [[รัศมี, สูง], …] วนครบรูป */
export function half(parent, pts, m, { at, rot, part, cut = metals().cut, seg = 32 } = {}) {
  const g = group(parent, { at, rot, part });
  add(g, lathe([...pts, pts[0]], seg, PI / 2, PI), m);
  for (const s of [1, -1]) add(g, slab(poly(pts.map(([r, y]) => [r * s, y])), .02, .01, 0), cut, { hull: false });
  return g;
}
/** ผิวโค้งจากสูตร f(u, v) → [x, y, z]; u, v อยู่ในช่วง 0–1 ใช้กับวัสดุสองด้าน */
export function sheet(f, nu = 6, nv = 8) {
  const v = [], ix = [], uv = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { v.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); if (i && j) { const o = i * (nv + 1) + j, p = o - nv - 1; ix.push(p - 1, o - 1, p, p, o - 1, o); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}
/** ใบพัดเหมือนกัน n ใบรอบแกน y; f(u, v) → [รัศมี, สูง, มุม] */
export const vanes = (parent, f, n, m, opt = {}) => many(parent, sheet((u, v) => { const [r, y, a] = f(u, v); return [r * Math.cos(a), y, r * Math.sin(a)]; }, opt.nu, opt.nv), m, Array.from({ length: n }, (_, i) => [0, 0, 0, 0, i / n * PI * 2, 0]), { hull: false, ...opt });
/** จุดวิ่งตามเส้นทาง; คืน (เวลา, ขนาด 0–1, ความกระจาย) */
export function stream(parent, pts, n, r, color, wide = 0) {
  const path = even(pts), d = dots(parent, n, r, color);
  const f = (t, s = 1) => d.set(i => { const p = on(path, i / n + t), a = i * 2.4; return [p[0] + Math.cos(a) * wide * (i % 5 / 5), p[1] + Math.sin(a) * wide * (i % 7 / 7), p[2], s]; });
  f.mesh = d.mesh; f.path = path;
  return f;
}
/** จอหรือป้ายบนขาตั้ง; draw(g, กว้าง, สูง) วาดด้วยผืนผ้าใบ คืนฟังก์ชันวาดซ้ำ; leg = ความยาวขา */
export function screen(parent, { at, rot, w = 5, h = 3.4, part = 'screen', leg = 0, px = 170, frame = 0x23272f, draw }) {
  const g = group(parent, { at, rot, part }), c = paint(w * px | 0, h * px | 0, draw), k = mat(frame, 'plastic');
  add(g, rbox(w + .3, h + .3, .24, .16), k); add(g, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: c.tex, toneMapped: false }), { at: [0, 0, .13], hull: false });
  if (leg) { add(g, cyl(.09, leg), metals().steel, { at: [0, -h / 2 - leg / 2, -.05] }); add(g, rbox(w * .5, .16, 1.5, .07), k, { at: [0, -h / 2 - leg, 0] }); }
  return c.redraw;
}
/** ตัวอักษรบนจอ: ชุดแบบอักษรเดียวกันทั้งเว็บ */
export const ink = (g, s, x, y, size = 40, color = '#fff', align = 'left', w = 600) => { g.font = `${w} ${size}px "IBM Plex Sans Thai", sans-serif`; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y); };
/** กราฟแท่งแนวนอน; rows = [[ชื่อ, สัดส่วน 0–1, สี, ข้อความ], …] */
export function bars(g, w, h, title, rows) {
  g.fillStyle = '#16222e'; g.fillRect(0, 0, w, h); ink(g, title, 36, 64, 44, '#ffd58a');
  const y0 = 96, d = (h - y0 - 20) / rows.length;
  rows.forEach(([n, v, c, s], i) => { const y = y0 + i * d; ink(g, n, 36, y + d * .42, Math.min(38, d * .4), '#dbe4ec'); ink(g, s, w - 36, y + d * .42, Math.min(38, d * .4), c, 'right'); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(36, y + d * .55, w - 72, d * .22); g.fillStyle = c; g.fillRect(36, y + d * .55, (w - 72) * Math.max(0, Math.min(1, v)), d * .22); });
}
export { ds };
