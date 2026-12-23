/* ชิ้นส่วนที่บทระบบปฏิบัติการและเครือข่ายใช้ร่วมกัน: แผ่นป้ายมีตัวหนังสือ หุ่นยนต์แทนโปรเซส ชิปซีพียู และแผนภูมิเวลา */
import { THREE, add, many, group, mat, box, cyl, rbox, screws, paint } from '../kit.js';
import { ink } from './show-kit.js';

const H = Math.PI / 2;
export const HUES = [0xf0803a, 0x2f7fe0, 0x35a56b, 0xc45ad0, 0xe0b020, 0xe0506a, 0x25a5b5, 0x8a6a4a];
export const css = c => '#' + c.toString(16).padStart(6, '0');
/** แผ่นป้าย: กล่องสีมีตัวหนังสือด้านหน้า ขึ้นบรรทัดใหม่ด้วย \n; lie = นอนหงาย; คืน { g, m, set(ข้อความ, สี, สีตัวอักษร) } */
export function tile(parent, { at, rot, w = 2, h = 1, d = .3, color = 0xffffff, text = '', tint = '#1b2233', size = .36, part, finish = 'plastic', px = 110, lie, r = .07 } = {}) {
  const g = group(parent, { at, rot: rot || (lie ? [-H, 0, 0] : undefined), part }), m = mat(color, finish).clone(); add(g, rbox(w, h, d, r), m);
  const s = paint(w * px | 0, h * px | 0, (c, W, HH, t = text, k = tint) => { c.clearRect(0, 0, W, HH); const L = String(t).split('\n'), z0 = size * px; L.forEach((q, i) => { let z = i ? z0 * .78 : z0; c.font = `600 ${z}px "IBM Plex Sans Thai", sans-serif`; z *= Math.min(1, (W * .9) / Math.max(1, c.measureText(q).width)); ink(c, q, W / 2, HH / 2 + z0 * .34 + (i - (L.length - 1) / 2) * z0 * 1.15, z, k, 'center', i ? 500 : 700); }); });
  add(g, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: s.tex, transparent: true, toneMapped: false, depthWrite: false }), { at: [0, 0, d / 2 + .012], hull: false, shadow: false });
  let key = text + tint;
  return { g, m, set(t, c, k = tint) { if (c !== undefined) m.color.set(c); if (t + k !== key) { key = t + k; s.redraw(t, k); } } };
}
/** หุ่นยนต์ตัวเล็กแทนโปรเซสหรือเธรด; คืน { g, name(ข้อความ), look(ตื่น 0–1), walk(เวลา, แรง) } */
export function pal(parent, { at, rot, color = HUES[0], text = '', part, k = 1 } = {}) {
  const g = group(parent, { at, rot, part }), m = mat(color, 'gloss'), dark = mat(0x23272f, 'plastic'), steel = mat(0xc3cad1, 'steel'), b = group(g, { at: [0, .35, 0] }); g.scale.setScalar(k);
  add(b, rbox(1.5, 1.35, 1.1, .28), m, { at: [0, .75, 0] }); add(b, rbox(1.25, .95, 1, .3), mat(0xf4f1ea, 'gloss'), { at: [0, 1.95, 0] }); add(b, rbox(1, .56, .1, .2), dark, { at: [0, 1.96, .5] }); add(b, cyl(.05, .4), steel, { at: [0, 2.6, 0] }); add(b, new THREE.SphereGeometry(.13, 16, 12), m, { at: [0, 2.84, 0] });
  const em = new THREE.MeshBasicMaterial({ color: 0x7fe8ff, toneMapped: false }), eyes = [-.23, .23].map(x => add(b, new THREE.SphereGeometry(.1, 16, 12), em, { at: [x, 1.98, .55], hull: false, shadow: false }));
  const arms = [-1, 1].map(s => { const a = group(b, { at: [s * .84, 1.2, 0] }); add(a, rbox(.24, .8, .3, .1), m, { at: [0, -.32, 0] }); return a; }), feet = [-.36, .36].map(x => add(g, rbox(.46, .34, .7, .12), dark, { at: [x, .17, .06] })), t = tile(b, { at: [0, .78, .56], w: 1.15, h: .72, d: .08, text, size: .4, color: 0xffffff });
  return { g, m, name: t.set, look(v) { em.color.setHex(v > .5 ? 0x7fe8ff : 0x4a5a6a); eyes.forEach(e => e.scale.y = v > .5 ? 1 : .22); }, walk(q, f = 1) { const s = Math.sin(q * 9) * f; arms.forEach((a, i) => { a.rotation.x = (i ? 1 : -1) * s * .7; }); feet.forEach((o, i) => { o.position.z = .06 + (i ? 1 : -1) * s * .22; }); b.position.y = .35 + Math.abs(s) * .08; } };
}
/** ชิปซีพียูแบนบนซ็อกเก็ต ขาทอง; คืน { g, heat(0–1), set(ข้อความ) } ผิวบนสูง .62 */
export function core(parent, { at, w = 4, text = 'CPU', part = 'cpu' } = {}) {
  const g = group(parent, { at, part }), n = Math.round(w * 2.2), P = []; add(g, box(w + .9, .2, w + .9, .04), mat(0x23272f, 'plastic'), { at: [0, .1, 0] }); add(g, box(w, .2, w, .04), mat(0x1c5b44, 'gloss'), { at: [0, .3, 0] });
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u = (i - (n - 1) / 2) * w / n; P.push([u, .24, s * (w / 2 + .2)], [s * (w / 2 + .2), .24, u, 0, H]); } many(g, box(.14, .06, .4, .01), mat(0xe6b545, 'steel'), P, { hull: false });
  const t = tile(g, { at: [0, .5, 0], w: w * .82, h: w * .82, d: .22, lie: 1, color: 0xd3d8dd, finish: 'brushed', text, size: w * .16 }); t.m.emissive = new THREE.Color(0xff5a1a); t.m.emissiveIntensity = 0;
  return { g, heat: v => { t.m.emissiveIntensity = v * .4; }, set: t.set };
}
/** เลื่อนวัตถุเข้าหาจุดหมายอย่างนุ่มนวล */
export const glide = (o, [x, y, z], dt, k = 7) => { const q = dt ? 1 - Math.exp(-dt * k) : 1; o.position.x += (x - o.position.x) * q; o.position.y += (y - o.position.y) * q; o.position.z += (z - o.position.z) * q; };
/** พื้นโซนมีป้ายชื่อที่ขอบหน้า */
export function zone(parent, { at, w, d, color = 0xf3d9c4, text = '', part, h = .16 }) {
  const g = group(parent, { at, part }); add(g, rbox(w, h, d, .06), mat(color, 'paper'), { at: [0, h / 2, 0] }); if (text) tile(g, { at: [0, h + .02, d / 2 - .42], w: Math.min(w - .4, text.length * .32 + .8), h: .6, d: .06, lie: 1, text, size: .38, color: 0xfffaf3 }); return g;
}
/** แถบเวลา: rows = [[ชื่อ, สี css, [[เริ่ม, จบ], …]], …]; now = เวลาปัจจุบัน; end = เวลาสุดท้ายของแกน */
export function gantt(g, w, h, title, rows, now, end) {
  g.fillStyle = '#13202c'; g.fillRect(0, 0, w, h); ink(g, title, 28, 54, 40, '#ffd58a'); const x0 = 150, X = t => x0 + t / end * (w - x0 - 30), y0 = 84, d = (h - y0 - 56) / rows.length;
  rows.forEach(([n, c, seg], i) => { const y = y0 + i * d; g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x0, y + 4, w - x0 - 30, d - 8); ink(g, n, 28, y + d / 2 + 12, Math.min(34, d * .5), '#dbe4ec'); g.fillStyle = c; for (const [a, b] of seg) g.fillRect(X(a), y + 4, Math.max(2, X(Math.min(b, end)) - X(a) - 1), d - 8); });
  const stp = end > 60 ? 20 : end > 30 ? 5 : end > 14 ? 2 : 1; for (let t = 0; t <= end; t += stp) ink(g, t + '', X(t), h - 18, 26, '#8fa3b5', 'center'); if (now >= 0 && now <= end) { g.fillStyle = '#fff'; g.fillRect(X(now) - 2, y0 - 6, 5, h - y0 - 40); }
}
/** กล่องตัวเลขเรียงแถว (ช่องหน่วยความจำ คิว ตาราง); คืนฟังก์ชัน set(i, ข้อความ, สี) */
export function cells(parent, n, { at, w = 1.2, h = .8, d = .3, cols = n, gap = .1, part, lie, color = 0xffffff, size = .34 }) {
  const g = group(parent, { at, part }), T = Array.from({ length: n }, (_, i) => tile(g, { at: [(i % cols - (cols - 1) / 2) * (w + gap), lie ? d / 2 : -Math.floor(i / cols) * (h + gap), lie ? Math.floor(i / cols) * (h + gap) : 0], w, h, d, lie, color, size }));
  return Object.assign((i, t, c, k) => T[i].set(t, c, k), { g, T });
}
/** จอภาพของโมเดลคอมในบทส่วนประกอบ วาดเอง: draw(g, กว้าง, สูง, …) คืนฟังก์ชันวาดซ้ำ */
export function monitor(pc, draw) {
  const s = paint(1280, 760, draw); add(pc.mon, new THREE.PlaneGeometry(6.3, 3.74), new THREE.MeshBasicMaterial({ map: s.tex, toneMapped: false }), { at: [0, 3.95, .152], hull: false, shadow: false }); return s.redraw;
}
