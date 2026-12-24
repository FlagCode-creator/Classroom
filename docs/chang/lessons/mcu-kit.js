/* บอร์ดไมโครคอนโทรลเลอร์และอุปกรณ์รอบข้างที่บท Arduino และ ESP32 ใช้ร่วมกัน */
import { THREE, add, many, group, mat, clear, box, cyl, rbox, lathe, coil, gear, tube, curve, screws, dots, glow, paint, rnd, clamp } from '../kit.js';
import { PITCH, H, TOP, FACE, label, breadboard, jumper, socket, chip, tiny, dotLed, drawCode, laptop } from './board-kit.js';
import { even, on } from './engine-kit.js';

/* บอร์ดขนาดจริง 68.6 × 53.3 มม. ตำแหน่งขาวัดเป็นมิลลิเมตรจากมุมซ้ายล่าง */
export const BX = -5.9, S = .15, PY = .62, X = mm => BX + (mm - 34.3) * S, Z = mm => (26.65 - mm) * S;
export const HEAD = [[['SCL', 'SDA', 'AREF', 'GND', '13', '12', '~11', '~10', '~9', '8'], 18.8, 50.8, 'digital'], [['7', '~6', '~5', '4', '~3', '2', 'TX1', 'RX0'], 45.72, 50.8, 'digital'], [['', 'IOREF', 'RESET', '3.3V', '5V', 'GND', 'GND', 'VIN'], 27.94, 2.54, 'power'], [['A0', 'A1', 'A2', 'A3', 'A4', 'A5'], 50.8, 2.54, 'analog']];
export const pin = (h, i) => [X(HEAD[h][1] + i * 2.54), PY + 1.27, Z(HEAD[h][2])];
/** บอร์ด UNO วางที่ x ราว −11 ถึง −1; คืนไฟบนบอร์ด */
export function uno(root) {
  // แผ่นวงจรพร้อมลายพิมพ์
  const board = group(root, { part: 'board' }), blue = mat(0x0c5a7c, 'gloss');
  const face = label(1372, 1066, (g, w, h) => {
    const x = m => m * 20, y = m => h - m * 20, r = rnd(5), T = (t, a, b, s = 26, rot = 0, al = 'center') => { g.save(); g.translate(x(a), y(b)); g.rotate(rot); g.textAlign = al; g.font = `700 ${s}px "IBM Plex Sans Thai", sans-serif`; g.fillText(t, 0, 0); g.restore(); };
    g.fillStyle = '#0e6d95'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b8db4'; g.lineWidth = 5; g.lineJoin = 'round';
    for (const [hs, x0, y0] of HEAD) hs.forEach((_, i) => { const a = x0 + i * 2.54, up = y0 < 20, b = 14 + r() * 26; g.beginPath(); g.moveTo(x(a), y(y0)); g.lineTo(x(a), y(up ? 7 + i * .35 : 45 - i * .7)); g.lineTo(x(a + (up ? 3 : -3)), y(up ? 10 + i * .35 : 42 - i * .7)); g.lineTo(x(a + (up ? 3 : -3)), y(b)); g.stroke(); });
    for (let i = 0; i < 190; i++) { const a = r() * w, b = r() * h; g.fillStyle = '#d6b25c'; g.beginPath(); g.arc(a, b, 5.5, 0, 7); g.fill(); g.fillStyle = '#083f57'; g.beginPath(); g.arc(a, b, 2.6, 0, 7); g.fill(); }
    g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 4;
    for (const [hs, x0, y0] of HEAD) hs.forEach((n, i) => n && T(n, x0 + i * 2.54 + .45, y0 < 20 ? 5 : 48.2, 23, -H, y0 < 20 ? 'left' : 'right'));
    g.fillStyle = '#0e6d95'; g.fillRect(x(24), y(37), 560, 150); g.fillStyle = '#fff'; T('UNO', 33, 31, 104); T('บอร์ดฝึกเขียนโปรแกรม', 45.5, 33.4, 28); T('ห้องช่าง 3 มิติ', 45.5, 31, 24);
    T('DIGITAL (PWM ~)', 47, 41.5, 26); T('POWER', 36.5, 11.2, 25); T('ANALOG IN', 57, 9.6, 25); T('RESET', 7, 51.3, 20); T('ON', 60.5, 37.8, 22, 0, 'left'); T('L', 27.4, 40.3, 22); T('TX', 27.4, 37.7, 20); T('RX', 27.4, 35.2, 20); T('ICSP', 65.2, 32.8, 20);
    g.strokeRect(x(28.5), y(21), 37 * 20, 11 * 20);
  }, 'gloss');
  add(board, box(68.6 * S, .24, 53.3 * S, .03), FACE(blue, face), { at: [BX, PY - .12, 0] });
  many(board, cyl(.32, .4), mat(0x23262d, 'rubber'), [[14, 2.6], [15.3, 50.8], [66, 7.6], [66, 35.5]].map(([a, b]) => [X(a), .2, Z(b)])); screws(board, [[14, 2.6], [66, 7.6], [66, 35.5]].map(([a, b]) => [X(a), PY, Z(b), -H]), .22);
  for (const [n, x0, y0, part] of HEAD) socket(root, n.length, X(x0), PY, Z(y0), part);

  // ไมโครคอนโทรลเลอร์บนซ็อกเก็ต
  const mcu = group(root, { at: [X(47), PY, Z(15.5)], part: 'mcu' }), mk = label(1024, 200, (g, w, h) => { g.fillStyle = '#1b1d22'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8dce2'; g.font = '700 74px Kanit, sans-serif'; g.textAlign = 'center'; g.fillText('ATmega328P', w / 2, 92); g.font = '600 44px Consolas, monospace'; g.fillText('16 MHz  32 KB', w / 2, 156); g.fillStyle = '#0b0c0f'; g.beginPath(); g.arc(0, h / 2, 44, 0, 7); g.fill(); g.beginPath(); g.arc(70, 160, 13, 0, 7); g.fill(); });
  add(mcu, box(5.4, .5, 1.5, .03), mat(0x2b2e35), { at: [0, .26, 0] }); add(mcu, box(5.25, .5, 1, .04), FACE(mat(0x1b1d22), mk), { at: [0, .82, 0] });
  many(mcu, box(.13, .5, .05, .01), mat(0xcfd4da, 'steel'), Array.from({ length: 28 }, (_, i) => [(i % 14 - 6.5) * PITCH, .66, i < 14 ? .56 : -.56]), { hull: false });
  // USB แจ็กไฟ วงจรจ่ายไฟ และชิ้นส่วนอื่น
  const tin = mat(0xc9ced4, 'brushed'), dark = mat(0x15171b), usb = group(root, { at: [X(1.6), PY, Z(38)], part: 'usb' });
  add(usb, box(2.45, 1.65, 1.82, .04), tin, { at: [0, .83, 0] }); add(usb, box(.04, 1.2, 1.3), dark, { at: [-1.23, .83, 0], hull: false }); add(usb, box(1.9, .8, 1, .08), mat(0x2b2f37), { at: [-2.15, .83, 0] }); many(usb, box(.05, .84, 1.04), mat(0x1b1e24), [-2.7, -2.5, -2.3].map(x => [x, .83, 0]), { hull: false });
  add(usb, tube(curve([[-3.05, .83, 0], [-3.9, .7, -.2], [-4.6, -.2, -1.6], [-4.2, -.45, -4.4], [-1, -.45, -6.6], [3, -.45, -7.6], [5.6, -.42, -7.9], [6.6, -.42, -7.9]]), .17, 80), mat(0x2b2f37, 'rubber'));
  const jk = group(root, { at: [X(5), PY, Z(7.6)], part: 'jack' }); add(jk, box(2.1, 1.6, 1.36, .05), mat(0x1c1f25), { at: [0, .8, 0] }); add(jk, cyl(.48, .3), mat(0x1c1f25), { at: [-1.08, .85, 0], rot: [0, 0, H] }); add(jk, cyl(.36, .04), dark, { at: [-1.24, .85, 0], rot: [0, 0, H], hull: false }); add(jk, cyl(.09, .1), mat(0xe6c36a, 'steel'), { at: [-1.24, .85, 0], rot: [0, 0, H], hull: false });
  const reg = group(root, { part: 'reg' }); add(reg, box(.98, .26, .55, .02), mat(0x1a1c21), { at: [X(17.5), PY + .15, Z(16)] }); add(reg, box(.5, .05, .3, .01), tin, { at: [X(17.5), PY + .05, Z(18.4)] }); many(reg, cyl(.48, .82), mat(0xcdd2d8, 'steel'), [[14.6, 11.2], [21.4, 9.4]].map(([a, b]) => [X(a + 2), PY + .42, Z(b + 1.2)])); many(reg, box(.5, .02, .22, .005), mat(0x22262e), [[14.6, 11.2], [21.4, 9.4]].map(([a, b]) => [X(a + 2) + .2, PY + .835, Z(b + 1.2)]), { hull: false, shadow: false });
  const xt = group(root, { at: [X(23.5), PY, Z(22)], part: 'crystal' }); add(xt, box(1.5, .5, .62, .25), mat(0xd3d8dd, 'steel'), { at: [0, .27, 0] });
  chip(root, .92, .92, .14, [X(20), PY, Z(36)], { pins: 8, part: 'usbchip' });
  const rs = group(root, { at: [X(6.2), PY, Z(49)], part: 'reset' }); add(rs, box(.9, .42, .9, .03), tin, { at: [0, .22, 0] }); add(rs, cyl(.26, .24), mat(0xd8402c), { at: [0, .52, 0] });
  const ic = group(root, { at: [X(65.2), PY, Z(28)], part: 'icsp' }); add(ic, box(PITCH * 2, .36, PITCH * 3, .02), mat(0x1c1f25), { at: [0, .18, 0] }); many(ic, box(.09, .85, .09, .01), mat(0xe6b545, 'steel'), Array.from({ length: 6 }, (_, i) => [(i % 2 - .5) * PITCH, .55, ((i >> 1) - 1) * PITCH]));
  tiny(board, PY, [[24.5, 45], [24.5, 42.6], [31, 26], [34, 26], [37, 26], [40, 26], [44, 27.5], [47, 27.5], [50, 27.5], [27.5, 27, H], [14.5, 33, H], [14.5, 30, H], [17, 29, H], [25.5, 30, H], [54, 27, H], [57, 27, H], [60, 27, H], [21, 27], [12.5, 24], [12.5, 21.6], [26, 13], [26, 15.6], [61.5, 23.4], [58, 23.4]].map(([a, b, c]) => [X(a), Z(b), c]));
  const lOn = dotLed(root, [X(58.8), PY + .05, Z(38)], 0x35e07f, 'leds'), lL = dotLed(root, [X(30), PY + .05, Z(40.7)], 0xffa21a, 'leds'), lTx = dotLed(root, [X(30), PY + .05, Z(38.1)], 0xffc93a, 'leds'), lRx = dotLed(root, [X(30), PY + .05, Z(35.5)], 0xffc93a, 'leds');
  return { lOn, lL, lTx, lRx };
}

const BACK = ['VIN', 'GND', '13', '12', '14', '27', '26', '25', '33', '32', '35', '34', 'VN', 'VP', 'EN'], FRONT = ['3V3', 'GND', '15', '2', '4', '16', '17', '5', '18', '19', '21', 'RX', 'TX', '22', '23'];
export const COL0 = 2;
/** บอร์ด ESP32 เสียบบนโฟโต้บอร์ด; F(i) B(i) = รูข้างขาแถวหน้าและแถวหลัง */
export function esp(root, { cols = 32, x: BB = -4.7 } = {}) {
  const h = breadboard(root, { cols, x: BB }), cx = (h(COL0, 'a')[0] + h(COL0 + 14, 'a')[0]) / 2, Y = TOP + .62;
  // บอร์ดพัฒนา ESP32
  const bd = group(root, { at: [cx, Y, 0], part: 'board' }), W = 7.7, DP = 3.84, face = label(1540, 768, (g, w, hh) => {
    const x = u => (u / W + .5) * w, y = v => (v / DP + .5) * hh, r = rnd(11); g.fillStyle = '#1c2026'; g.fillRect(0, 0, w, hh); g.strokeStyle = '#323a45'; g.lineWidth = 5;
    for (let i = 0; i < 15; i++) for (const s of [-1, 1]) { const u = (i - 7) * PITCH; g.beginPath(); g.moveTo(x(u), y(s * 1.72)); g.lineTo(x(u), y(s * (1.25 - i % 4 * .1))); g.lineTo(x(u + .4), y(s * .7)); g.stroke(); }
    for (let i = 0; i < 70; i++) { g.fillStyle = '#b8964c'; g.beginPath(); g.arc(r() * w, r() * hh, 5, 0, 7); g.fill(); }
    g.textAlign = 'center'; g.font = '700 25px "IBM Plex Sans Thai", sans-serif';
    [[BACK, -1], [FRONT, 1]].forEach(([l, s]) => l.forEach((n, i) => { const u = (i - 7) * PITCH; g.fillStyle = '#e6c36a'; g.beginPath(); g.arc(x(u), y(s * 1.715), 22, 0, 7); g.fill(); g.fillStyle = '#fff'; g.save(); g.translate(x(u), y(s * 1.4)); g.rotate(-H); g.fillText(n, 0, 9); g.restore(); }));
    g.fillStyle = '#fff'; g.font = '700 30px Kanit, sans-serif'; g.fillText('EN', x(-3.35), y(-.62)); g.fillText('BOOT', x(-3.3), y(1.22));
  }, 'gloss');
  add(bd, box(W, .22, DP, .03), FACE(mat(0x1c2026, 'gloss'), face), { at: [0, -.11, 0] });
  const pins = [-1, 1].flatMap(s => Array.from({ length: 15 }, (_, i) => [(i - 7) * PITCH, 0, s * 1.715])); many(bd, box(.1, 1.2, .1, .01), mat(0xe6b545, 'steel'), pins.map(([a, , c]) => [a, -.45, c])); for (const s of [-1, 1]) add(bd, box(15 * PITCH, .36, .36, .02), mat(0x16181c), { at: [0, -.42, s * 1.715] });
  // โมดูลฝาโลหะและเสาอากาศลายวงจร
  const md = group(root, { at: [cx + 2, Y, 0], part: 'module' }), lid = label(720, 640, (g, w, hh) => { g.fillStyle = '#cfd4da'; g.fillRect(0, 0, w, hh); g.fillStyle = '#4a525e'; g.textAlign = 'center'; g.font = '700 120px Kanit, sans-serif'; g.fillText('ESP32', w / 2, 270); g.font = '600 52px "IBM Plex Sans Thai", sans-serif'; g.fillText('Wi-Fi + Bluetooth', w / 2, 360); g.fillText('2 คอร์ 240 MHz', w / 2, 432); }, 'brushed');
  add(md, box(3.8, .12, 2.7, .02), mat(0x15181d, 'gloss'), { at: [0, .06, 0] }); add(md, box(2.6, .38, 2.4, .05), FACE(mat(0xcfd4da, 'brushed'), lid), { at: [-.5, .3, 0] }); many(md, box(.16, .05, .12, .01), mat(0xe6b545, 'steel'), Array.from({ length: 26 }, (_, i) => [-1.7 + (i % 13) * .2, .1, i < 13 ? 1.33 : -1.33]), { hull: false, shadow: false });
  const zig = []; for (let i = 0; i < 7; i++) { const z = -1.05 + i * .33; zig.push(...(i % 2 ? [[1.72, z], [1.1, z]] : [[1.1, z], [1.72, z]])); }
  const ant = group(root, { at: [cx + 2, Y + .13, 0], part: 'antenna' }); zig.slice(1).forEach(([a, b], i) => { const [p, q] = zig[i]; add(ant, box(Math.abs(a - p) + .07, .025, Math.abs(b - q) + .07, .005), mat(0xe6b545, 'steel'), { at: [(a + p) / 2, 0, (b + q) / 2], hull: false, shadow: false }); });
  // พอร์ต USB ปุ่ม และชิป
  const us = group(root, { at: [cx - W / 2 + .35, Y, 0], part: 'usb' }); add(us, box(1.05, .46, 1.3, .16), mat(0xc9ced4, 'brushed'), { at: [-.12, .24, 0] }); add(us, box(1.5, .62, 1.6, .2), mat(0xf1ede4), { at: [-1.4, .26, 0] }); add(us, tube(curve([[-2.1, .26, 0], [-3, .1, .2], [-3.9, -1.2, 1.6], [-4.2, -1.72, 4]]), .15, 50), mat(0xf1ede4, 'rubber'));
  const bt = group(root, { at: [cx - 2.65, Y, 0], part: 'buttons' }); for (const s of [-1, 1]) { add(bt, box(.62, .22, .5, .03), mat(0xc9ced4, 'brushed'), { at: [0, .12, s * .95] }); add(bt, cyl(.14, .1), mat(0x23262d), { at: [0, .27, s * .95] }); }
  chip(root, .8, .8, .13, [cx - 1.55, Y, .55], { pins: 7, part: 'serial' }); const rg = group(root, { at: [cx - 1.5, Y, -.65], part: 'reg' }); add(rg, box(.62, .24, .95, .02), mat(0x1a1c21), { at: [0, .15, 0] }); add(rg, box(.2, .06, .5, .01), mat(0xc9ced4, 'steel'), { at: [.4, .05, 0] });
  tiny(bd, 0, [[-2.05, -.3, H], [-2.05, .15, H], [-.75, -1, H], [-.75, -.55, H], [-.75, .1, H], [-.75, .55, H], [-.75, 1, H], [-2.1, 1.1], [-1.6, 1.1]]);
  const pw = dotLed(root, [cx - 2.05, Y + .05, -1.02], 0xff3a24, 'board'), net = dotLed(root, [cx - 2.65, Y + .05, 0], 0x3f8cff, 'board');
  return { h, cx, Y, pw, net, F: i => h(COL0 + i, 'a'), B: i => h(COL0 + i, 'j') };
}
/** เซนเซอร์อุณหภูมิ DHT22 ที่คอลัมน์ c ต่อขาข้อมูลไป to; คืนเส้นทางสายข้อมูล */
export function dht(root, h, c, to) {
  const g = group(root, { at: [h(c, 'g')[0], TOP, h(c, 'g')[2]], part: 'sensor' }); add(g, box(1.7, 2.1, .85, .05), mat(0xf4f6f7), { at: [0, 1.45, 0] }); many(g, box(1.3, .09, .04, .01), mat(0x9aa3ae, 'rubber'), Array.from({ length: 7 }, (_, i) => [0, .8 + i * .2, .43]), { hull: false, shadow: false }); many(g, box(.06, .6, .06, .01), mat(0xcfd4da, 'steel'), [-1, 0, 1].map(i => [i * PITCH, .2, 0]));
  jumper(root, h(c - 1, 'f'), h(c - 1, 'f+'), 0xd8402c, { lift: .7, plug: false }); jumper(root, h(c + 1, 'f'), h(c + 1, 'f-'), 0x23262d, { lift: .7, plug: false }); return jumper(root, to, h(c, 'j'), 0x3aa65a, { lift: 2.4 }).path;
}
/** สายไฟสองเส้นจากบอร์ดลงรางไฟแถวหน้า */
export const rails = (root, h, F) => { jumper(root, F(0), h(COL0, 'f+'), 0xd8402c, { lift: .4, plug: false }); jumper(root, F(1), h(COL0 + 1, 'f-'), 0x23262d, { lift: .4, plug: false }); };
/** ข้อความในอากาศ: จุดเรืองแสงวิ่งโค้งจาก a ไป b; set(0–1 หรือลบเพื่อซ่อน, สี) */
export function flyer(root, a, b, up = 2, n = 7) {
  const way = even(Array.from({ length: 25 }, (_, i) => { const t = i / 24; return [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t + (k === 1 ? Math.sin(t * Math.PI) * up : 0)); }), 60), m = new THREE.MeshBasicMaterial({ color: 0xff7a1a, toneMapped: false }), o = add(root, new THREE.SphereGeometry(.26, 20, 14), m, { hull: false, shadow: false }), g = glow(0xff9a3a), t = dots(root, n, .13, 0xff9a3a); root.add(g); o.raycast = () => {};
  return (u, c = 0xff7a1a) => { const v = u > 0 && u < 1; o.visible = g.visible = v; if (v) { const p = on(way, u); o.position.set(...p); g.position.set(...p); g.scale.setScalar(1.8); m.color.set(c); g.material.color.set(c); t.mesh.material.color.set(c); } t.set(i => { const s = u - i * .025; return v && s > 0 ? [...on(way, s), 1 - i / (n + 1)] : [0, 0, 0, 0]; }); };
}
/** วงคลื่นวิทยุแผ่จากจุด p; set(เวลา, ความแรง 0–1) */
export function waves(root, p, r = 1.7, color = 0x2f7fe0) {
  const W = [0, 1, 2].map(i => { const m = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, toneMapped: false }), o = add(root, new THREE.TorusGeometry(1, .025, 8, 48), m, { at: p, rot: [-.65, 0, 0], hull: false, shadow: false }); o.raycast = () => {}; return [o, m, i / 3]; });
  return (t, k = 1) => { for (const [o, m, q0] of W) { const q = (q0 + t * .45) % 1; o.scale.setScalar(.3 + q * r); m.opacity = (1 - q) * .75 * k; } };
}
/** เราเตอร์ไวไฟ; คืนไฟสี่ดวง */
export function router(root, at) {
  const rt = group(root, { at, part: 'router' }); add(rt, rbox(5.6, 3.4, .8, .5), mat(0xf4f3ef), { at: [0, .5, 0], rot: [-H, 0, 0] }); many(rt, box(4.4, .03, .09, .01), mat(0xcfcdc6), Array.from({ length: 6 }, (_, i) => [0, .92, -1.1 + i * .3]), { hull: false, shadow: false });
  for (const x of [-2.2, 0, 2.2]) { add(rt, cyl(.17, .5), mat(0x2b2f37), { at: [x, .85, -1.5] }); add(rt, box(.34, 3.2, .16, .07), mat(0x2b2f37), { at: [x * 1.06, 2.6, -1.55], rot: [0, 0, -x * .04] }); }
  return [0, 1, 2, 3].map(i => dotLed(rt, [-1.2 + i * .6, .92, 1.15], 0x35e07f, 'router'));
}
/** มือถือบนแท่น วาดจอด้วย draw(g, กว้าง, สูง, …); คืนผืนผ้าใบที่วาดซ้ำได้ */
export function phone(root, at, draw, rot = [0, -.35, 0]) {
  const ph = group(root, { at, rot, part: 'phone' }), tilt = group(ph, { at: [0, 3.55, 0], rot: [-.26, 0, 0] }); add(tilt, rbox(3.5, 6.9, .36, .42), mat(0x1c1f26, 'gloss'), { at: [0, 0, 0] }); add(ph, rbox(3, 2.6, .24, .3), mat(0x9aa1aa, 'brushed'), { at: [0, .12, -.3], rot: [-H, 0, 0] }); add(ph, box(1.8, 3.2, .16, .05), mat(0x9aa1aa, 'brushed'), { at: [0, 1.6, -1.05], rot: [.2, 0, 0] }); add(ph, box(2.6, .3, .7, .08), mat(0x9aa1aa, 'brushed'), { at: [0, .3, .82] });
  const scr = paint(640, 1290, draw);
  add(tilt, new THREE.PlaneGeometry(3.14, 6.33), new THREE.MeshBasicMaterial({ map: scr.tex, toneMapped: false }), { at: [0, 0, .185], hull: false, shadow: false });
  return scr;
}

/** ขาดิจิทัล n (0–13) และแอนะล็อก n ของบอร์ด UNO; ไฟ '5V' 'GND' '3V3' */
export const dpin = n => n > 7 ? pin(0, 17 - n) : pin(1, 7 - n), apin = n => pin(3, n), vpin = n => pin(2, { '3V3': 3, '5V': 4, GND: 5, GND2: 6, VIN: 7 }[n]);
/** โน้ตบุ๊กแสดงโค้ด; คืน set(ชื่อ, บรรทัด, เลขบรรทัดที่กำลังทำงาน) */
export function coder(root, at = [.6, 0, -9.6]) {
  let key = '', at_ = 0; const s = paint(1024, 616, (g, w, h, l = [''], on = [], n = '') => { const from = l.length > 16 ? Math.max(0, Math.min((on[0] ?? 0) - 6, l.length - 14)) : 0; drawCode(g, w, h, from || l.length > 16 ? l.slice(from, from + 14) : l, on.map(i => i - from), n); }); laptop(root, at, s.tex);
  return (n, l, on) => { const k = n + l.join() + on.join(), now = performance.now(); if (k !== key && now - at_ > 110) { key = k; at_ = now; s.redraw(l, on, n); } };
}
/** แผ่นวงจรโมดูลมีหัวเข็มเรียงแกน x; pins = ชื่อขา; คืน { g, at(i) } จุดปลายเข็มในพิกัดของ root */
export function module(root, { at, w, d, color = 0x1f5fb8, pins = [], side = 1, part, y = .5, text = '' }) {
  const g = group(root, { at, part }), f = label(Math.round(w * 90), Math.round(d * 90), (c, W, HH) => { c.fillStyle = '#' + color.toString(16).padStart(6, '0'); c.fillRect(0, 0, W, HH); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '700 22px "IBM Plex Sans Thai", sans-serif'; pins.forEach((n, i) => { c.save(); c.translate(W / 2 + (i - (pins.length - 1) / 2) * PITCH * 90, side > 0 ? HH - 52 : 52); c.rotate(-H); c.textAlign = side > 0 ? 'left' : 'right'; c.fillText(n, 0, 8); c.restore(); }); c.textAlign = 'center'; c.font = '700 26px "IBM Plex Sans Thai", sans-serif'; c.fillText(text, W / 2, side > 0 ? 40 : HH - 20); }, 'gloss');
  add(g, box(w, .16, d, .02), FACE(mat(color, 'gloss'), f), { at: [0, y, 0] }); many(g, cyl(.13, y), mat(0xd9b45a, 'steel'), [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a * (w / 2 - .25), y / 2, b * (d / 2 - .25)]));
  const P = pins.map((_, i) => [(i - (pins.length - 1) / 2) * PITCH, y + .5, side * (d / 2 - .25)]); if (pins.length) add(g, box(pins.length * PITCH, .3, .34, .02), mat(0x16181c), { at: [0, y + .22, side * (d / 2 - .25)] }), many(g, box(.1, .7, .1, .01), mat(0xe6b545, 'steel'), P.map(([a, , c]) => [a, y + .5, c]));
  return { g, y, at: i => [at[0] + P[i][0], at[1] + y + .55, at[2] + P[i][2]] };
}
/** จอ LCD 16 × 2 มีแผง I2C; คืน { at, set(บรรทัด1, บรรทัด2, ความชัด 0–1, ไฟหลังจอ) } */
export function lcd(root, at, rot = [0, 0, 0]) {
  const g = group(root, { at, rot, part: 'lcd' }); add(g, box(12, .2, 5.4, .03), mat(0x1c7a4a, 'gloss'), { at: [0, .9, 0] }); add(g, box(10.6, .7, 3.7, .06), mat(0x20242b, 'steel'), { at: [0, 1.3, -.2] }); screws(g, [[-5.6, 1, -2.3, -H], [5.6, 1, -2.3, -H], [-5.6, 1, 2.3, -H], [5.6, 1, 2.3, -H]], .2); many(g, cyl(.2, .8), mat(0xd9b45a, 'steel'), [[-5.6, .4, -2.3], [5.6, .4, -2.3], [-5.6, .4, 2.3], [5.6, .4, 2.3]]);
  const s = paint(1280, 330, (c, w, h, a = '', b = '', k = 1, lit = 1) => { c.fillStyle = lit ? '#2f6bff' : '#16305f'; c.fillRect(0, 0, w, h); for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) { const x = 34 + i * 76, y = 26 + r * 144; c.fillStyle = `rgba(10,30,110,${.12 + (k > .85 ? (k - .85) * 5 : 0)})`; c.fillRect(x, y, 68, 132); } c.globalAlpha = clamp(k * 1.5); c.fillStyle = lit ? '#fff' : '#7d92c4'; c.textAlign = 'center'; c.font = '700 112px Consolas, monospace'; [a, b].forEach((t, r) => [...String(t).slice(0, 16)].forEach((ch, i) => c.fillText(ch, 68 + i * 76, 128 + r * 144))); c.globalAlpha = 1; });
  add(g, new THREE.PlaneGeometry(9.8, 2.55), new THREE.MeshBasicMaterial({ map: s.tex, toneMapped: false }), { at: [0, 1.66, -.2], rot: [-H, 0, 0], hull: false, shadow: false });
  let key = ''; return { g, set(...a) { const k = a.join('|'); if (k !== key) { key = k; s.redraw(...a); } } };
}
/** เซอร์โว SG90 ขนาดขยาย เปลือกใส เห็นเฟืองทด; คืน set(องศา) */
export function servo(root, at, k = 1.7) {
  const g = group(root, { at, part: 'servo' }); g.scale.setScalar(k); add(g, box(3.4, 2.4, 1.8, .06), clear(0x3f86ff, .26), { at: [0, 1.4, 0], hull: false }); add(g, box(4.9, .22, 1.8, .03), clear(0x3f86ff, .5), { at: [0, 2.05, 0] }); add(g, cyl(.86, .5), clear(0x3f86ff, .3), { at: [.8, 2.85, 0] });
  add(g, cyl(.6, 1.35), mat(0xc3cad1, 'steel'), { at: [-.75, .95, 0], part: 'motor' }); add(g, cyl(.13, .3), mat(0xe0a53a, 'steel'), { at: [-.75, 1.75, 0], part: 'motor' }); add(g, box(2.9, .1, 1.5, .02), mat(0x1f7a4a, 'gloss'), { at: [0, .22, 0], part: 'driver' }); chip(g, .5, .5, .1, [.7, .27, .3], { pins: 5, part: 'driver' }); const pt = group(g, { at: [.8, .75, 0], part: 'feedback' }); add(pt, cyl(.5, .4), mat(0x2f6fd0)); add(pt, cyl(.1, 1.4), mat(0xc3cad1, 'steel'), { at: [0, .7, 0] });
  const gs = [[-.25, 1.86, .3, .5, 16], [.25, 2.02, -.25, .55, 18], [.8, 2.2, 0, .62, 22]].map(([x, y, z, r, n], i) => { const q = group(g, { at: [x, y, z], part: 'gears' }); add(q, gear(r, n, .14, .1, .05), mat([0xf2efe6, 0xf0c02e, 0xe98a2a][i], 'plastic'), { rot: [H, 0, 0] }); return q; });
  const hn = group(g, { at: [.8, 3.15, 0], part: 'horn' }); add(hn, cyl(.36, .3), mat(0xf6f4ee), { at: [0, 0, 0] }); add(hn, box(2.7, .16, .42, .07), mat(0xf6f4ee), { at: [1.15, .1, 0] }); many(hn, cyl(.05, .02), mat(0x3a3f48), [.7, 1.1, 1.5, 1.9, 2.3].map(x => [x, .19, 0]), { hull: false }); add(hn, cyl(.12, .1), mat(0xc3cad1, 'steel'), { at: [0, .2, 0] });
  const out = [[-1.75, .4, .16], [-1.75, .4, 0], [-1.75, .4, -.16]].map(([x, y, z]) => [at[0] + x * k, at[1] + y * k, at[2] + z * k]);
  return { g, hn, out, set(a) { const r = -(a - 90) * Math.PI / 180; hn.rotation.y = -r - H; gs[2].rotation.y = hn.rotation.y; gs[1].rotation.y = -r * 3; gs[0].rotation.y = r * 9; } };
}
/** โมดูลรีเลย์ผ่าฝา; คืน { at, set(0–1 คอยล์ดูด), com, no, nc } */
export function relay(root, at, k = 1) {
  const m = module(root, { at, w: 6.4 * k, d: 4.6 * k, color: 0x1a4f9c, pins: ['VCC', 'GND', 'IN'], side: 1, part: 'module', text: 'RELAY 5V' }), g = group(m.g, { at: [.6 * k, m.y + .1, -.5 * k] }); g.scale.setScalar(k);
  add(g, box(3.5, 2.5, 2.4, .05), clear(0x3f86ff, .2), { at: [-.1, 1.25, 0], hull: false, part: 'cover' }); add(g, cyl(.34, 1.7), mat(0x8b96a2, 'steel'), { at: [-.9, .95, 0], part: 'coil' }); add(g, coil(.52, 1.35, 13, .06), mat(0xc8742c, 'steel'), { at: [-.9, .25, 0], part: 'coil' }); add(g, cyl(.46, 1.35), mat(0xa85a22, 'steel'), { at: [-.9, .93, 0], part: 'coil' }); add(g, box(.16, 2, .9, .02), mat(0x8b96a2, 'steel'), { at: [-1.7, 1, 0], part: 'arm' });
  const ar = group(g, { at: [-1.7, 2, 0], part: 'arm' }); add(ar, box(1.75, .14, .9, .02), mat(0x8b96a2, 'steel'), { at: [.85, .04, 0] }); add(ar, box(1.7, .05, .5, .01), mat(0xd9863a, 'steel'), { at: [2.35, .02, 0] }); many(ar, cyl(.14, .16), mat(0xf4e2b0, 'steel'), [[3.05, .02, 0]]);
  for (const [y, id] of [[2.24, 'nc'], [1.5, 'no']]) { add(g, box(.8, .06, .5, .01), mat(0xd9863a, 'steel'), { at: [1.45, y, 0], part: id }); add(g, cyl(.13, .12), mat(0xf4e2b0, 'steel'), { at: [1.35, y + (id === 'nc' ? -.07 : .07), 0], part: id }); }
  const tb = group(m.g, { at: [2.5 * k, m.y, -.4 * k], part: 'terminal' }); add(tb, box(1.1 * k, .9 * k, 3 * k, .05), mat(0x2f9a5a, 'plastic'), { at: [0, .5 * k, 0] }); screws(tb, [-1, 0, 1].map(i => [0, .96 * k, i * .95 * k, -H]), .24 * k);
  const led = dotLed(m.g, [-2.6 * k, m.y + .12, .6 * k], 0xff3a24, 'module');
  return { ...m, screw: i => [at[0] + 2.5 * k + .4, at[1] + m.y + .75 * k, at[2] - .4 * k + (i - 1) * .95 * k], set(v) { ar.rotation.z = -v * .15 + .02; led(v > .5 ? 1 : 0); } };
}
/** ชิ้นส่วนของบอร์ดที่ทุกบทใช้คำอธิบายเดียวกัน */
export const UNO = [
  { id: 'mcu', name: 'ไมโครคอนโทรลเลอร์', en: 'ATmega328P', text: 'รันโค้ดทีละบรรทัด' }, { id: 'digital', name: 'ขาดิจิทัล', en: 'Digital pins', text: 'ส่งและรับค่า HIGH หรือ LOW' }, { id: 'analog', name: 'ขาแอนะล็อก', en: 'Analog pins', text: 'อ่านแรงดัน 0–5 โวลต์เป็น 0–1023' }, { id: 'power', name: 'ขาจ่ายไฟ', en: 'Power pins', text: '5V และ GND ของวงจร' }, { id: 'usb', name: 'ช่อง USB', en: 'USB port', text: 'รับไฟและโปรแกรม' }, { id: 'laptop', name: 'โค้ดที่กำลังทำงาน', en: 'Arduino IDE', text: 'แถบสีเหลืองคือบรรทัดที่กำลังทำงาน' }, { id: 'wires', name: 'สายจัมเปอร์', en: 'Jumper wires', text: 'แดงคือไฟบวก ดำคือ GND สีอื่นคือสัญญาณ' }
];
export const ESP = [
  { id: 'module', name: 'โมดูล ESP32', en: 'ESP32 module', text: 'สองคอร์ มี Wi-Fi และ Bluetooth ในตัว' }, { id: 'antenna', name: 'เสาอากาศบนแผ่นวงจร', en: 'PCB antenna', text: 'อย่าวางโลหะหรือสายไฟทับ' }, { id: 'usb', name: 'ช่อง USB', en: 'USB port', text: 'รับไฟและโปรแกรม' }, { id: 'buttons', name: 'ปุ่ม EN และ BOOT', en: 'Buttons', text: 'EN คือรีเซ็ต BOOT ใช้ตอนลงโปรแกรม' }, { id: 'breadboard', name: 'โฟโต้บอร์ด', en: 'Breadboard', text: 'รูห้าช่องในแถวเดียวกันต่อถึงกัน' }, { id: 'wires', name: 'สายจัมเปอร์', en: 'Jumper wires', text: 'แดงคือไฟบวก ดำคือ GND สีอื่นคือสัญญาณ' }
];
