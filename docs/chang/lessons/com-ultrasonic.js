import { THREE, group, add, many, mat, box, cyl, dots, D, clamp } from '../kit.js';
import { H, TOP, breadboard, jumper, codeBox, led, resistor } from './board-kit.js';
import { uno, dpin, vpin, coder, module, UNO } from './mcu-kit.js';
import { screen, ink } from './show-kit.js';
import { ease } from './chassis-kit.js';
import { SONAR, echo } from './lab-uno-kit.js';
import { mine, go, typed, idle, pinOut } from './lab-kit.js';

/** ความเร็วเสียง (เซนติเมตรต่อไมโครวินาที) ที่อุณหภูมิ T */
export const sound = T => (331.3 + .606 * T) / 10000;
/** ผลการวัด: เวลาไปกลับจริง ระยะที่โค้ดคำนวณ (ใช้ 0.0343 เสมอ) และสาเหตุถ้าอ่านไม่ได้ */
export function measure(st) {
  const why = st.dist < 2 ? 'near' : st.dist > 400 ? 'far' : st.face === 'soft' && st.dist > 60 ? 'soft' : st.tilt > 25 ? 'tilt' : '', us = why ? 0 : 2 * st.dist / sound(st.temp), read = us * .0343 / 2;
  return { why, us, read, err: why ? 0 : read - st.dist, zone: why ? 'none' : read < 15 ? 'red' : read < 40 ? 'yellow' : 'green' };
}
const CODE = ['int TRIG = 7, ECHO = 6;', '', 'void setup() {', '  pinMode(TRIG, OUTPUT);', '  pinMode(ECHO, INPUT);', '}', 'void loop() {', '  digitalWrite(TRIG, HIGH);', '  delayMicroseconds(10);', '  digitalWrite(TRIG, LOW);', '  long us = pulseIn(ECHO, HIGH);', '  float cm = us * 0.0343 / 2;', '  digitalWrite(12, cm < 15);   // ใกล้เกิน', '  delay(60);', '}'], act = st => st.t < .08 ? [7, 8, 9] : st.t < .8 ? [10] : [11, 12];
const WHY = { near: '<b>ใกล้เกิน 2 เซนติเมตร</b> เสียงสะท้อนกลับมาก่อนตัวรับพร้อมฟัง', far: '<b>ไกลเกิน 4 เมตร</b> เสียงสะท้อนอ่อนจนไม่ได้ยิน pulseIn คืนค่า 0', soft: '<b>พื้นผิวนุ่มดูดเสียง</b> ผ้าหรือฟองน้ำสะท้อนน้อย ลองวางใกล้ขึ้น', tilt: '<b>พื้นผิวเอียง</b> เสียงสะท้อนไปทางอื่น หันให้ตั้งฉากกับเซนเซอร์' };

function build(root, st) {
  uno(root); const cd = coder(root, [-5.4, 0, -9.6]), h = breadboard(root, { cols: 16, x: 3.8, z: 5.2 }), SX = 2.8, m = module(root, { at: [SX, 0, -.4], w: 2.6, d: 5.4, color: 0x1f5fb8, part: 'sonar', y: 1.4 });
  // ตาส่งและตารับ หันไปทาง +x
  const eye = (z, id) => { const g = group(root, { at: [SX + 1.3, 2.4, z - .4], part: id }); add(g, cyl(1.05, 1.5), mat(0xc3cad1, 'steel'), { rot: [0, 0, H] }); add(g, cyl(.92, .06), mat(0x23262d, 'rubber'), { at: [.76, 0, 0], rot: [0, 0, H] }); for (const r of [.3, .55, .8]) add(g, new THREE.TorusGeometry(r, .03, 6, 40), mat(0x8b96a2, 'steel'), { at: [.8, 0, 0], rot: [0, H, 0], hull: false }); return g; }; eye(-1.35, 'trig'); eye(1.35, 'echo'); add(root, box(1, .6, .5, .04), mat(0xd3d8dd, 'steel'), { at: [SX - .3, 1.75, -.4], part: 'sonar' }); for (let i = 0; i < 4; i++) add(root, box(.09, .1, .7), mat(0xe6b545, 'steel'), { at: [SX - .57 + i * .381, 1.45, 2.6], part: 'sonar' });
  const P = i => [SX - .57 + i * .381, 1, 2.85]; jumper(root, vpin('5V'), P(0), 0xd8402c, { lift: 1.6, plug: false }); jumper(root, dpin(7), P(1), 0xf08a24, { lift: 2.6, plug: false }); jumper(root, dpin(6), P(2), 0x3aa65a, { lift: 3, plug: false }); jumper(root, vpin('GND'), P(3), 0x23262d, { lift: 1.2, plug: false });
  // ไม้บรรทัดและวัตถุ
  const X0 = SX + 2.1, K = .036; add(root, box(16, .1, 2.6, .02), mat(0xf6d04a, 'plastic'), { at: [X0 + 7.6, .06, -.4], part: 'ruler' }); many(root, box(.05, .02, 1), mat(0x2b2f37), Array.from({ length: 43 }, (_, i) => [X0 + i * 10 * K, .12, .3 + (i % 5 ? .25 : 0)]), { hull: false, part: 'ruler' });
  const ob = group(root, { part: 'target' }), hard = add(ob, box(.5, 5, 5.4, .06), mat(0xd98a3a, 'wood'), { at: [.25, 2.6, 0] }), soft = group(ob); for (let i = 0; i < 7; i++) add(soft, cyl(.42, 5), mat(0xb48ad8, 'paper'), { at: [.35, 2.6, -2.4 + i * .8] }); add(ob, box(1.6, .2, 3, .04), mat(0x39414d, 'powder'), { at: [.4, .2, 0] });
  // วงคลื่นเสียง
  const ring = (n, c) => Array.from({ length: n }, () => { const q = new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, toneMapped: false }); return add(root, new THREE.TorusGeometry(1, .035, 8, 48), q, { rot: [0, H, 0], hull: false, shadow: false, part: 'wave' }); }), go = ring(4, 0xff7a1a), bk = ring(4, 0x2f8fff);
  const L = [[3, 0x35e07f, 'g'], [7, 0xffc21a, 'y'], [11, 0xff2a1a, 'r']].map(([c, col]) => { const l = led(root, h(c, 'e'), h(c + 1, 'e'), col, 'leds'); resistor(root, h(c, 'c'), h(c - 2 < 0 ? 0 : c - 2, 'c'), 220, 'leds'); return l; }); [10, 11, 12].forEach((p, i) => jumper(root, dpin(p), h([1, 5, 9][i], 'a'), [0x35a56b, 0xf0c02e, 0xd8402c][i], { lift: 3.4 + i * .3 }));
  const scr = screen(root, { at: [8.6, 4.8, -8.6], w: 11, h: 4.4, px: 90, leg: 2, part: 'screen', draw: (g, w, hh, q = { read: 0, us: 0, why: '' }) => { g.fillStyle = '#13202c'; g.fillRect(0, 0, w, hh); ink(g, q.mine ? 'ระยะจริงของวัตถุ' : 'ระยะที่วัดได้', 30, 56, 38, '#ffd58a'); ink(g, q.why ? 'อ่านไม่ได้' : q.read.toFixed(1) + ' ซม.', 30, 190, 110, q.why ? '#ff7a5a' : '#fff'); ink(g, q.mine ? 'โค้ดต้องวัดให้ได้ค่านี้' : q.why ? 'เวลา 0' : `${q.us.toFixed(0)} × 0.0343 ÷ 2`, 30, 280, 46, '#9fd8ff'); const c = { red: '#e0452c', yellow: '#e0a02c', green: '#35b06a', none: '#4a5a6a' }[q.zone]; g.fillStyle = c || '#4a5a6a'; g.fillRect(30, hh - 70, (w - 60) * clamp((q.read || 0) / 400), 34); } });
  let d = st.dist, key = '';
  return { update(dt) { const q = measure(st), my = mine(st); d = ease(d, st.dist, dt, 8); const x = X0 + d * K, k = [st.dist, st.temp, st.face, st.tilt, my].join(); if (k !== key) { key = k; scr(my ? { ...q, mine: 1, read: st.dist, zone: 'none' } : q); } ob.position.set(x, 0, -.4); ob.rotation.y = -st.tilt * D; hard.visible = st.face === 'hard'; soft.visible = !hard.visible; cd(...my ? typed(st) : ['วัดระยะ', CODE, act(st)]); const T = st.t / .8, out = clamp(T * 2), back = clamp(T * 2 - 1), draw = (r, i, xx, on, o) => { r.visible = on; r.position.set(xx, 2.4, -.4); r.scale.setScalar(.8 + o * 1.7); r.material.opacity = (1 - o * .5) * (1 - i * .2); }; go.forEach((r, i) => { const s = out - i * .06; draw(r, i, X0 + s * d * K, st.t < .8 && s > 0 && out < 1, s * Math.min(1, d / 120)); }); bk.forEach((r, i) => { const s = back - i * .06, x1 = X0 + (1 - s) * d * K; draw(r, i, x1, st.t < .8 && s > 0 && back < 1 && !q.why, .6 * (1 - s) * Math.min(1, d / 120)); if (st.tilt > 25 && s > 0 && back < 1) { r.visible = true; r.position.set(x1, 2.4, -.4 + s * 6); r.material.opacity = 1 - s; } }); ['green', 'yellow', 'red'].forEach((z, i) => L[i].set(my ? pinOut(st, 10 + i) : q.zone === z ? 1 : 0)); } };
}

const N = { dist: 60, temp: 25, face: 'hard', tilt: 0, t: 0 };
export default {
  id: 'ultrasonic', title: 'วัดระยะด้วยคลื่นเสียง', en: 'Ultrasonic distance',
  view: { from: [2, 18, 28], at: [3.6, 2, -2.4], size: [31, 19] },
  hint: 'คลื่นในภาพช้ากว่าจริงหลายร้อยเท่า',
  state: { ...N, dist: 120 }, build,
  lab: { tasks: SONAR, io: st => ({ pulse: (n, v, S) => echo(measure(st).us, n, v, S) }), use: ['dist'], set: { face: 'hard', tilt: 0, temp: 20 } },
  tick(st, dt) { go(st, dt); const S = st.sketch; if (st.playing) st.t = mine(st) && !(S && S.time - S.pins[7].fell < 400) ? .9 : (st.t + dt / 2.4) % 1; },
  live: st => { if (mine(st)) return st.sketch ? `<b>วัตถุห่าง ${st.dist} เซนติเมตร</b><span>ไฟที่ติด: ${['เขียว', 'เหลือง', 'แดง'].filter((_, i) => pinOut(st, 10 + i)).join(' ') || 'ไม่มี'}</span>` : idle; const q = measure(st); return `<b>${q.why ? 'อ่านค่าไม่ได้' : q.read.toFixed(1) + ' เซนติเมตร'}</b><span>${st.t < .4 ? 'เสียงกำลังวิ่งไป' : st.t < .8 ? 'เสียงกำลังวิ่งกลับ' : 'คำนวณระยะ'}</span>`; },
  live_: { code: st => codeBox('โค้ดในบอร์ด', CODE, act(st)) },
  parts: [
    { id: 'sonar', key: 1, name: 'เซนเซอร์ HC-SR04', en: 'HC-SR04', at: [2.6, 3.2, -3.3], text: 'ขยายจากของจริง วัดได้ 2–400 เซนติเมตร' },
    { id: 'trig', key: 1, name: 'ตัวส่งเสียง', en: 'Transmitter', at: [0, 1.1, 0], text: 'ส่งเสียงความถี่ 40,000 เฮิรตซ์ 8 ลูก หูคนไม่ได้ยิน' },
    { id: 'echo', key: 1, name: 'ตัวรับเสียง', en: 'Receiver', at: [0, 1.1, 0], text: 'ฟังเสียงสะท้อน ขา ECHO จะเป็น HIGH นานเท่าเวลาที่เสียงเดินทาง' },
    { id: 'wave', name: 'คลื่นเสียง', en: 'Sound pulse', text: 'สีส้มคือขาไป สีน้ำเงินคือขากลับ' },
    { id: 'target', key: 1, name: 'วัตถุ', en: 'Target', at: [.3, 5.2, 0], text: 'ผิวแข็งและตั้งฉากสะท้อนได้ดี ผ้านุ่มดูดเสียง' },
    { id: 'ruler', key: 1, name: 'ไม้บรรทัด', en: 'Ruler', at: [15, .1, 1], text: 'ขีดละ 10 เซนติเมตร' },
    { id: 'leds', key: 1, name: 'ไฟเตือนสามสี', en: 'Warning LEDs', at: [0, 1.4, 0], text: 'สีแดงใกล้กว่า 15 ซม. สีเหลืองใกล้กว่า 40 ซม. เหมือนเซนเซอร์ถอยรถ' },
    { id: 'screen', key: 1, name: 'จอแสดงระยะ', en: 'Readout', at: [4.6, 1.4, .2], text: 'แสดงสูตรและคำตอบ' },
    { id: 'breadboard', name: 'โฟโต้บอร์ด', en: 'Breadboard', text: 'ต่อไฟเตือน' },
    ...UNO
  ],
  overview: `<p class="lead">ค้างคาวและรถถอยหลังใช้วิธีเดียวกัน ส่งเสียงออกไป จับเวลาที่เสียงสะท้อนกลับ แล้วคำนวณระยะ</p>
  <h3>สูตร</h3><p>ระยะ = เวลา × ความเร็วเสียง ÷ 2</p><p>เสียงวิ่ง 0.0343 เซนติเมตรต่อไมโครวินาที หารสองเพราะเสียงเดินทางไปและกลับ</p>
  <h3>ตัวอย่าง</h3><p>จับเวลาได้ 1,166 ไมโครวินาที ระยะ = 1,166 × 0.0343 ÷ 2 = 20 เซนติเมตร</p>
  <h3>อากาศร้อนมีผล</h3><p>เสียงวิ่งเร็วขึ้นเมื่ออากาศร้อน ที่ 40 องศา ค่าที่อ่านจะน้อยกว่าจริงราว 3%</p>
  <p class="note">ใช้วัดระดับน้ำในถัง นับคนผ่านประตู หรือกันหุ่นยนต์ชนได้ ถ้าใช้กับ ESP32 ต้องลดแรงดันขา ECHO จาก 5 เป็น 3.3 โวลต์</p>`,
  steps: [
    { title: 'สั่งให้ส่งเสียง', text: 'ขา TRIG เป็น HIGH นาน 10 ไมโครวินาที', set: { ...N, t: 0 }, focus: 'trig' },
    { title: 'เสียงวิ่งไปชนวัตถุ', text: 'ผิวแข็งสะท้อนกลับ', set: { ...N, dist: 200, t: .15 }, focus: 'target' },
    { title: 'รับเสียงสะท้อน', text: 'ขา ECHO เป็น HIGH ตั้งแต่ส่งจนรับได้', set: { ...N, dist: 200, t: .5 }, focus: 'echo' },
    { title: 'คำนวณระยะ', text: 'เวลา × 0.0343 ÷ 2', set: { ...N, dist: 100, t: .85 }, focus: 'screen' },
    { title: 'เตือนเมื่อใกล้', text: 'ต่ำกว่า 15 เซนติเมตร ไฟแดงติด', set: { ...N, dist: 10 }, focus: 'leds' }
  ],
  controls: [
    { type: 'range', key: 'dist', label: 'ระยะของวัตถุ', min: 1, max: 420, step: 1, fmt: v => v + ' ซม.' },
    { type: 'html', live: 'code' },
    { type: 'range', key: 'temp', label: 'อุณหภูมิอากาศ', min: 0, max: 45, step: 1, fmt: v => v + ' °C' },
    { type: 'seg', key: 'face', label: 'ผิววัตถุ', options: [['hard', 'แข็ง'], ['soft', 'ผ้านุ่ม']] },
    { type: 'range', key: 'tilt', label: 'วัตถุเอียง', min: 0, max: 45, step: 5, fmt: v => v + '°' }
  ],
  readout: st => { const q = measure(st); return { big: [q.why ? '—' : q.read.toFixed(1) + ' ซม.', 'ระยะที่โค้ดคำนวณได้'], rows: [['เวลาไปกลับ', q.us.toFixed(0) + ' ไมโครวินาที'], ['คิดจาก', q.why ? '—' : `${q.us.toFixed(0)} × 0.0343 ÷ 2`], ['ระยะจริง', st.dist + ' ซม.'], ['คลาดเคลื่อน', q.why ? '—' : (q.err > 0 ? '+' : '') + q.err.toFixed(1) + ' ซม.']], note: WHY[q.why] || (Math.abs(q.err) > 1 ? 'คลาดเพราะอุณหภูมิ โค้ดใช้ความเร็วเสียงที่ 20 องศา' : 'ลองเอียงวัตถุหรือเปลี่ยนเป็นผ้านุ่ม'), warn: !!q.why }; },
  quiz: [
    { q: 'ทำไมต้องหารสอง', c: ['มีสองตา', 'เสียงเดินทางไปและกลับ', 'ใช้ไฟ 2 ขั้ว', 'ปัดเศษ'], a: 1, why: 'เวลาที่จับได้เป็นเวลารวมทั้งสองเที่ยว' },
    { q: 'จับเวลาได้ 2,000 ไมโครวินาที ระยะเท่าใด', c: ['17.2 ซม.', '34.3 ซม.', '68.6 ซม.', '343 ซม.'], a: 1, why: '2,000 × 0.0343 ÷ 2 = 34.3' },
    { q: 'วัตถุแบบใดวัดยากที่สุด', c: ['แผ่นไม้', 'กำแพง', 'ผ้าม่านหนา', 'กล่องกระดาษแข็ง'], a: 2, why: 'ผ้าดูดเสียง สะท้อนกลับน้อย' },
    { q: 'หูคนไม่ได้ยินเสียงของเซนเซอร์เพราะอะไร', c: ['เบามาก', 'ความถี่ 40,000 เฮิรตซ์ เกินที่หูรับได้', 'ไม่มีเสียงจริง', 'เร็วเกินไป'], a: 1, why: 'คนได้ยินราว 20–20,000 เฮิรตซ์' },
    { q: 'pulseIn คืนค่า 0 แปลว่าอะไร', c: ['ระยะ 0 พอดี', 'รอจนหมดเวลาแล้วไม่ได้ยินเสียงสะท้อน', 'บอร์ดเสีย', 'วัตถุร้อน'], a: 1, why: 'โค้ดควรเช็ก 0 แยกจากระยะใกล้' }
  ]
};
