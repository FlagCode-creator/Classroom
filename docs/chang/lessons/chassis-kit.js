/* ชิ้นส่วนใต้ท้องรถที่หลายบทใช้ร่วมกัน: ล้อ เฟืองดอกจอก จานเบรก และหน้าปัด */
import { THREE, D, add, many, group, mat, box, cyl, slab, poly, ring, gear, lathe, paint, bolts, mix } from '../kit.js';
import { metals, needle } from './engine-kit.js';

const H = Math.PI / 2;
/** n ตำแหน่งรอบวงกลมรัศมี r ในระนาบ xy; f(มุม) คืนการหมุน */
export const around = (n, r, z = 0, f = () => [0, 0, 0], off = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + off; return [r * Math.cos(a), r * Math.sin(a), z, ...f(a)]; });
/** ดัดรูปทรงทีละจุด: f(x, y, z) คืนตำแหน่งใหม่ */
export function warp(geo, f) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i), p.getY(i), p.getZ(i)));
  geo.computeVertexNormals();
  return geo;
}
/** เฟืองดอกจอก: หน้าใหญ่รัศมี r อยู่ที่ z = 0 สอบเข้าหา +z เหลือสัดส่วน k; twist = ฟันโค้ง (เรเดียน) */
export const bevel = (r, n, depth, k, bore = r * .3, twist = 0, tooth = r * .11) => warp(gear(r, n, depth, bore, tooth), (x, y, z) => {
  const q = z / depth + .5, s = mix(1, k, q), a = twist * q, c = Math.cos(a) * s, d = Math.sin(a) * s;
  return [x * c - y * d, x * d + y * c, q * depth];
});
/** ล้อพร้อมยาง แกนหมุนชี้ตาม z หน้าล้ออยู่ด้าน +z */
export function makeWheel(parent, { R = 2, r = 1.28, w = 1.25, part = 'wheel', tyre = 'tyre', at, rot, spokes = 5 } = {}) {
  const { rubber, steel, hole } = metals(), g = group(parent, { at, rot, part }), t = group(g, { rot: [H, 0, 0], part: tyre }), h = w / 2;
  const rib = [.62, .22, -.22, -.62].flatMap(q => [[R, h * q + .045], [R - .07, h * q + .03], [R - .07, h * q - .03], [R, h * q - .045]]).reverse();
  add(t, lathe([[r - .04, -h * .8], [r + .08, -h * .98], [mix(r, R, .55), -h * 1.08], [R - .12, -h * .96], [R - .02, -h * .8], ...rib, [R - .02, h * .8], [R - .12, h * .96], [mix(r, R, .55), h * 1.08], [r + .08, h * .98], [r - .04, h * .8]], 72), rubber);
  many(t, new THREE.BoxGeometry(.05, .22, .05), hole, [-1, 1].flatMap(s => Array.from({ length: 44 }, (_, i) => { const a = i / 22 * Math.PI; return [(R - .03) * Math.cos(a), s * h * .78, (R - .03) * Math.sin(a), 0, -a, s * .5]; })), { hull: false, shadow: false });
  const alloy = mat(0xd5dade, 'turned'), dark = mat(0x5b636e, 'cast', { side: THREE.DoubleSide });
  add(g, lathe([[r - .16, -h * .78], [r - .02, -h * .84], [r + .02, -h * .74], [r - .14, -h * .5], [r - .14, h * .5], [r + .02, h * .74], [r - .02, h * .86], [r - .1, h * .8]], 60), dark, { rot: [H, 0, 0] });
  add(g, ring(r, r - .12, .1), alloy, { at: [0, 0, h * .8] });
  for (let i = 0; i < spokes; i++) add(g, slab(poly([[.16, .3], [.3, .3], [.22, r - .06], [.07, r - .06]]), .16, h * .72), alloy, { rot: [0, 0, i / spokes * Math.PI * 2] }), add(g, slab(poly([[-.16, .3], [-.3, .3], [-.22, r - .06], [-.07, r - .06]]), .16, h * .72), alloy, { rot: [0, 0, i / spokes * Math.PI * 2] });
  add(g, cyl(.42, .24), alloy, { at: [0, 0, h * .6], rot: [H, 0, 0] }); add(g, cyl(.16, .1), mat(0x23272f, 'gloss'), { at: [0, 0, h * .6 + .16], rot: [H, 0, 0] });
  bolts(g, around(5, .29, h * .6 + .1, () => [H, 0, 0], .3), .05, { mat: steel });
  return g;
}
/** จานเบรกมีครีบระบายความร้อน แกนตาม z กึ่งกลางที่ z = 0; คืนวัสดุหน้าจานไว้เปลี่ยนสีตามความร้อน */
export function makeDisc(parent, { R = 2.6, ri = 1.35, t = .42, part = 'disc', at, rot } = {}) {
  const g = group(parent, { at, rot, part }), face = new THREE.MeshStandardMaterial({ color: 0xc3c9cf, metalness: .85, roughness: .34 }), iron = mat(0x6d747e, 'cast');
  for (const s of [-1, 1]) add(g, ring(R, ri, t * .3), face, { at: [0, 0, s * t * .35] });
  many(g, new THREE.BoxGeometry(R - ri - .06, .05, t * .44), iron, around(40, (R + ri) / 2, 0, a => [0, 0, a]), { hull: false });
  many(g, cyl(.055, t * 1.02, .055, 12), metals().hole, [0, 1, 2].flatMap(k => around(16, ri + (R - ri) * (.25 + k * .25), 0, () => [H, 0, 0], k * .13)), { hull: false, shadow: false });
  return { g, face };
}
/** หน้าปัดกลมบนแท่น; bands = [[จาก, ถึง, สี], …]; คืน set(ค่า) */
export function makeDial(parent, { at, k = 1, title, lo, hi, marks = [], bands = [], part = 'gauge' }) {
  const { black, steel } = metals(), g = group(parent, { at, part }), an = v => (-220 + (v - lo) / (hi - lo) * 260) * D;
  g.scale.setScalar(k);
  const face = paint(512, 512, (c) => {
    c.fillStyle = '#1b2029'; c.beginPath(); c.arc(256, 256, 250, 0, 7); c.fill();
    for (const [a, b, col] of bands) { c.strokeStyle = col; c.lineWidth = 30; c.beginPath(); c.arc(256, 256, 206, an(a), an(b)); c.stroke(); }
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 44px Kanit, sans-serif';
    for (const v of marks) c.fillText(v, 256 + 146 * Math.cos(an(v)), 256 + 146 * Math.sin(an(v)));
    c.font = '600 40px "IBM Plex Sans Thai", sans-serif'; title.split('|').forEach((s, i) => c.fillText(s, 256, 374 + i * 48));
  }).tex;
  add(g, cyl(1.05, .4), black, { rot: [H, 0, 0], at: [0, 0, -.2] }); add(g, new THREE.TorusGeometry(1.01, .08, 12, 48), steel, { at: [0, 0, .03] });
  add(g, new THREE.CircleGeometry(.97, 48), mat(0xffffff, 'paper', { map: face }), { at: [0, 0, .02], hull: false, shadow: false });
  const nd = group(g, { at: [0, 0, .08] });
  add(nd, slab(poly([[-.05, -.18], [.05, -.18], [.014, .74], [-.014, .74]]), .03, .015, 0), mat(0xff5a2c, 'gloss')); add(g, cyl(.11, .1), steel, { at: [0, 0, .09], rot: [H, 0, 0] });
  return v => { nd.rotation.z = needle(v, lo, hi); };
}
/** ตัวเลขวิ่งเข้าหาเป้าหมายอย่างนุ่มนวล */
export const ease = (a, b, dt, k = 6) => a + (b - a) * (dt ? 1 - Math.exp(-dt * k) : 1);
/** หมุนเฟือง n ฟันให้ฟัน (หรือร่อง ถ้า gap) ตรงทิศ dir แล้วหมุนต่ออีก a เรเดียน; ใช้ให้คู่เฟืองขบกันพอดี */
export const mesh = (g, n, dir, gap, a) => { g.rotation.z = dir + a + (gap ? Math.PI / n : 0) - Math.PI / 4 / n; };
/** แท่งยืดหดระหว่างสองจุด; คืน set(a, b) */
export function strut(parent, r, m, opt = {}) {
  const g = group(parent, { part: opt.part }), a = new THREE.Vector3(), b = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  add(g, cyl(r, 1, r, opt.seg || 24), m, { at: [0, .5, 0], hull: opt.hull });
  return (p, q) => { a.set(...p); b.set(...q).sub(a); g.position.copy(a); g.scale.y = b.length(); g.quaternion.setFromUnitVectors(Y, b.normalize()); return g; };
}
/** จุดตัดของวงกลมสองวง (แบบแขนช่วงล่าง); side = เลือกจุดบนหรือล่าง */
export function meet([ax, ay], ra, [bx, by], rb, side = 1) {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy), k = (ra * ra - rb * rb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, ra * ra - k * k)) * side;
  return [ax + (k * dx - h * dy) / d, ay + (k * dy + h * dx) / d];
}
