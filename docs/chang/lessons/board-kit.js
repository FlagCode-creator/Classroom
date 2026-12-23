/* ชิ้นส่วนอิเล็กทรอนิกส์สำหรับบท Arduino และ ESP32; 1 หน่วย = 6.67 มม. ระยะรู 2.54 มม. = PITCH */
import { THREE, add, many, group, mat, box, cyl, lathe, curve, tube, paint, glow } from '../kit.js';

export const PITCH = .381, H = Math.PI / 2, TOP = 1.27;
export const FACE = (m, f, i = 2) => Array.from({ length: 6 }, (_, k) => k === i ? f : m);
const FONT = '"IBM Plex Sans Thai", sans-serif';
/** ภาพพิมพ์บนชิ้นงาน */
export const label = (w, h, draw, finish = 'plastic') => mat(0xffffff, finish, { map: paint(w, h, draw).tex });

/** บอร์ดทดลอง (โฟโต้บอร์ด); hole(คอลัมน์, แถว) คืนตำแหน่งรู; แถว a–j, รางหน้า 'f+' 'f-' รางหลัง 'b+' 'b-' */
export function breadboard(root, { cols, x, z = 0, part = 'breadboard' }) {
  const W = cols * PITCH + .7, DP = 21 * PITCH, Z = { 'f-': 3.3, 'f+': 2.92, 'b-': -2.92, 'b+': -3.3 };
  'abcde'.split('').forEach((r, i) => { Z[r] = (5.5 - i) * PITCH; Z['jihgf'[i]] = -(5.5 - i) * PITCH; });
  const hole = (c, r) => [x + (c - (cols - 1) / 2) * PITCH, TOP, z + Z[r]], k = 48 / PITCH;
  const top = label(Math.round(W * k), Math.round(DP * k), (g, w, h) => {
    g.fillStyle = '#f6f3ec'; g.fillRect(0, 0, w, h);
    const X = c => w / 2 + (c - (cols - 1) / 2) * 48, Y = r => h / 2 + Z[r] * k;
    g.fillStyle = '#d9d4c8'; g.fillRect(0, h / 2 - 24, w, 48); g.fillStyle = '#c8c2b4'; g.fillRect(0, h / 2 - 24, w, 6);
    for (const r in Z) for (let c = 0; c < cols; c++) { g.fillStyle = '#e2ddd1'; g.fillRect(X(c) - 15, Y(r) - 15, 30, 30); g.fillStyle = '#2b2d33'; g.fillRect(X(c) - 9, Y(r) - 9, 18, 18); }
    g.lineWidth = 6; for (const [r, c, d] of [['f-', '#2b6fd0', 27], ['f+', '#d8402c', -27], ['b-', '#2b6fd0', 27], ['b+', '#d8402c', -27]]) { g.strokeStyle = c; g.beginPath(); g.moveTo(X(0) - 20, Y(r) + d); g.lineTo(X(cols - 1) + 20, Y(r) + d); g.stroke(); }
    g.fillStyle = '#6a6457'; g.textAlign = 'center'; g.font = `600 20px ${FONT}`;
    for (let c = 0; c < cols; c += 5) for (const y of [Y('j') - 24, Y('a') + 37]) g.fillText(c + 1, X(c), y);
    for (const r of 'abcdefghij') { g.fillText(r, X(0) - 30, Y(r) + 7); g.fillText(r, X(cols - 1) + 30, Y(r) + 7); }
  });
  const m = mat(0xf1ede4); add(root, box(W, TOP, DP, .06), FACE(m, top), { at: [x, TOP / 2, z], part });
  return hole;
}

/** สายจัมเปอร์; คืนจุดตามแนวสายไว้ให้จุดกระแสวิ่ง */
export function jumper(root, a, b, color, { lift = 1.6, part = 'wires', plug = true } = {}) {
  const up = plug ? .95 : .1, g = group(root, { part }), d = Math.hypot(a[0] - b[0], a[2] - b[2]), h = Math.max(a[1], b[1]) + up + lift * Math.min(1, .35 + d / 9);
  const c = curve([[a[0], a[1] + up, a[2]], [a[0], a[1] + up + .35, a[2]], [a[0] * .72 + b[0] * .28, h, a[2] * .72 + b[2] * .28], [a[0] * .28 + b[0] * .72, h, a[2] * .28 + b[2] * .72], [b[0], b[1] + up + .35, b[2]], [b[0], b[1] + up, b[2]]], .5);
  add(g, tube(c, .075, 70), mat(color, 'gloss'));
  if (plug) many(g, box(.33, .95, .33, .04), mat(0x1f2228), [a, b].map(p => [p[0], p[1] + .48, p[2]]));
  return { g, path: [[a[0], a[1] + .1, a[2]], ...c.getSpacedPoints(40).map(p => p.toArray()), [b[0], b[1] + .1, b[2]]] };
}

const BANDS = { 220: [0xc62a22, 0xc62a22, 0x7a4a22, 0xd2a540] };
/** ตัวต้านทานขาเสียบระหว่างรู a กับ b */
export function resistor(root, a, b, value = 220, part = 'resistor') {
  const m = [(a[0] + b[0]) / 2, a[1] + .35, (a[2] + b[2]) / 2], g = group(root, { at: m, rot: [0, -Math.atan2(b[2] - a[2], b[0] - a[0]), 0], part }), L = Math.hypot(b[0] - a[0], b[2] - a[2]);
  add(g, lathe([[0, -.5], [.13, -.5], [.19, -.44], [.19, -.3], [.145, -.24], [.145, .24], [.19, .3], [.19, .44], [.13, .5], [0, .5]]), mat(0xd9bd8c, 'ceramic'), { rot: [0, 0, H] });
  BANDS[value].forEach((c, i) => add(g, cyl([.196, .152, .152, .196][i], .07), mat(c), { at: [[-.37, -.13, .06, .37][i], 0, 0], rot: [0, 0, H], hull: false }));
  add(g, tube(curve([[-L / 2, -.4, 0], [-L / 2, -.1, 0], [-L / 2 + .12, 0, 0], [L / 2 - .12, 0, 0], [L / 2, -.1, 0], [L / 2, -.4, 0]], .2), .032, 50), mat(0xcfd4da, 'steel'));
  return g;
}
/** หลอด LED 5 มม. ขายาว (บวก) อยู่ที่ a; set(ความสว่าง 0–1) */
export function led(root, a, b, color = 0xff2a1a, part = 'led') {
  const g = group(root, { at: [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2], part }), dx = (b[0] - a[0]) / 2, m = new THREE.MeshStandardMaterial({ color, transparent: true, opacity: .8, roughness: .12, emissive: color, emissiveIntensity: 0 });
  const s = group(g); add(s, box(.045, 1, .045, .01), mat(0xcfd4da, 'steel'), { at: [-dx, .4, 0] }); add(s, box(.045, .8, .045, .01), mat(0xcfd4da, 'steel'), { at: [dx, .3, 0] });
  add(s, box(.26, .2, .06, .01), mat(0xb9c0c8, 'steel'), { at: [.05, 1.15, 0], hull: false }); add(s, box(.1, .26, .05, .01), mat(0xb9c0c8, 'steel'), { at: [-.12, 1.12, 0], hull: false });
  add(s, lathe([[0, .72], [.42, .72], [.42, .86], [.36, .88], [.36, 1.5], ...Array.from({ length: 9 }, (_, i) => [.36 * Math.cos(i / 8 * H), 1.5 + .36 * Math.sin(i / 8 * H)])]), m, { hull: true });
  const h = glow(color); h.position.set(0, 1.35, 0); g.add(h);
  return { g, s, set(v) { m.emissiveIntensity = v * 2.6; h.scale.setScalar(.01 + v * 3.4); } };
}
/** ปุ่มกดสี่ขาคร่อมร่องกลาง; set(กดอยู่ไหม) */
export function button(root, at, color = 0xe8b021, part = 'button') {
  const g = group(root, { at, part });
  add(g, box(.92, .5, .92, .04), mat(0x23262d), { at: [0, .35, 0] }); add(g, box(.86, .05, .86, .01), mat(0xc6ccd3, 'brushed'), { at: [0, .62, 0] });
  many(g, cyl(.05, .04), mat(0x23262d), [[-.33, .65, -.33], [.33, .65, -.33], [-.33, .65, .33], [.33, .65, .33]], { hull: false }); many(g, box(.06, .4, .1, .01), mat(0xcfd4da, 'steel'), [-1, 1].flatMap(x => [-1, 1].map(z => [x * PITCH, .1, z * .5])));
  const c = add(g, cyl(.3, .36), mat(color), { at: [0, .8, 0] });
  return down => { c.position.y = down ? .68 : .8; };
}

/** แถวขาตัวเมีย n ช่อง เรียงตามแกน x เริ่มที่ x0 */
export function socket(p, n, x0, y, z, part, h = 1.27) {
  add(p, box(n * PITCH, h, .38, .02), mat(0x1c1f25), { at: [x0 + (n - 1) / 2 * PITCH, y + h / 2, z], part });
  many(p, box(.17, .02, .17, .004), mat(0x6d6a60, 'steel'), Array.from({ length: n }, (_, i) => [x0 + i * PITCH, y + h, z]), { part, hull: false, shadow: false }); many(p, box(.1, .03, .1, .004), mat(0x0c0d10, 'rubber'), Array.from({ length: n }, (_, i) => [x0 + i * PITCH, y + h + .002, z]), { part, hull: false, shadow: false });
}
/** ไอซีแบบติดผิวมีขารอบด้านหรือสองด้าน */
export function chip(p, w, d, h, at, { pins = 8, sides = 4, face = null, part } = {}) {
  const g = group(p, { at, part }), m = mat(0x1a1c21), pin = [];
  add(g, box(w, h, d, .02), face ? FACE(m, face) : m, { at: [0, h / 2 + .03, 0] });
  for (let i = 0; i < pins; i++) { const u = (i - (pins - 1) / 2) / pins; for (const s of [-1, 1]) { pin.push([u * w, .05, s * (d / 2 + .05), 0, 0]); if (sides === 4) pin.push([s * (w / 2 + .05), .05, u * d, 0, H]); } }
  many(g, box(Math.min(.09, w / pins * .5), .04, .16, .006), mat(0xc9ced4, 'steel'), pin, { hull: false, shadow: false });
  return g;
}
/** ตัวต้านทานและตัวเก็บประจุจิ๋ว วางตามรายการ [x, z, หมุน] */
export function tiny(p, y, list) {
  many(p, box(.2, .09, .12, .012), mat(0x23262d), list.filter((_, i) => i % 2).map(([x, z, r = 0]) => [x, y + .045, z, 0, r]), { hull: false }); many(p, box(.2, .11, .12, .012), mat(0xb28a5d, 'ceramic'), list.filter((_, i) => i % 2 === 0).map(([x, z, r = 0]) => [x, y + .055, z, 0, r]), { hull: false });
  many(p, box(.24, .07, .125, .012), mat(0xd3d8dd, 'steel'), list.map(([x, z, r = 0]) => [x, y + .035, z, 0, r]), { hull: false, shadow: false });
}
/** ไฟดวงเล็กบนบอร์ด */
export function dotLed(p, at, color, part) {
  const m = new THREE.MeshStandardMaterial({ color: 0xf2efe6, emissive: color, emissiveIntensity: 0, roughness: .3 }), h = glow(color);
  add(p, box(.22, .1, .13, .015), m, { at, part }); h.position.set(at[0], at[1] + .12, at[2]); p.add(h);
  return v => { m.emissiveIntensity = v * 2.5; h.scale.setScalar(.01 + v * .95); };
}
/** กล่องโค้ดบนหน้าเว็บ; on = เลขบรรทัดที่กำลังทำงาน */
export const codeBox = (title, lines, on = []) => `<figcaption>${title}</figcaption><div class="code" role="img" aria-label="โค้ดของโปรแกรม">${lines.map((l, i) => { const [a, b] = l.replace(/&/g, '&amp;').replace(/</g, '&lt;').split('//'); return `<span${on.includes(i) ? ' class="on"' : ''}>${a || ' '}${b ? `<i>//${b}</i>` : ''}</span>`; }).join('')}</div>`;
/** จอโค้ดบนโมเดล */
export function drawCode(g, w, h, lines, on, name) {
  g.fillStyle = '#1b2130'; g.fillRect(0, 0, w, h); g.fillStyle = '#0f766e'; g.fillRect(0, 0, w, 62); g.fillStyle = '#fff'; g.font = `600 32px ${FONT}`; g.textAlign = 'left'; g.fillText(name, 28, 42); g.fillStyle = '#f7c21e'; g.beginPath(); g.arc(w - 44, 31, 17, 0, 7); g.fill();
  const s = Math.min(46, (h - 100) / lines.length); g.font = `600 ${(s * .74).toFixed(0)}px Consolas, monospace`;
  lines.forEach((l, i) => { const y = 78 + i * s; if (on.includes(i)) { g.fillStyle = '#f7c21e'; g.fillRect(0, y, w, s); } const c = l.split('//')[0]; g.fillStyle = on.includes(i) ? '#1b2130' : /^\s*(void|if|\})/.test(c) ? '#8fc7ff' : '#e8ecf4'; g.fillText(c, 30, y + s * .74); });
}
/** โน้ตบุ๊กที่จอวาดใหม่ได้ */
export function laptop(root, at, tex, part = 'laptop') {
  const g = group(root, { at, part }), body = mat(0xb9bfc7, 'brushed'), key = mat(0x2b2f37);
  add(g, box(10, .32, 6.2, .12), body, { at: [0, .18, 0] }); many(g, box(.6, .08, .55, .03), key, Array.from({ length: 56 }, (_, i) => [-4.2 + (i % 14) * .646, .37, -2 + (i / 14 | 0) * .66]), { hull: false }); add(g, box(2.8, .03, 1.7, .02), mat(0x9aa1aa, 'brushed'), { at: [0, .35, 1.9], hull: false });
  const s = group(g, { at: [0, .35, -3], rot: [-.24, 0, 0] }); add(s, box(10, 6.3, .2, .1), body, { at: [0, 3.15, -.05] }); add(s, box(9.8, 6.1, .06, .03), mat(0x14161b), { at: [0, 3.15, .05] });
  add(s, new THREE.PlaneGeometry(9.3, 5.6), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), { at: [0, 3.2, .09], hull: false, shadow: false });
  return g;
}
