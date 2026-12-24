import { group, add, many, mat, box, cyl, slab, poly, D, clamp } from '../kit.js';
import { H, TOP, breadboard, jumper, codeBox } from './board-kit.js';
import { uno, dpin, apin, vpin, coder, servo, UNO } from './mcu-kit.js';
import { stream, screen, ink } from './show-kit.js';
import { ease } from './chassis-kit.js';
import { SERVO } from './lab-uno-kit.js';
import { mine, go, typed, idle } from './lab-kit.js';

/** ความกว้างพัลส์ (ไมโครวินาที) ของมุม 0–180 ตามไลบรารี Servo */
export const pulse = a => 544 + (2400 - 544) * a / 180;
export const HOLD = 1.8;
/** เป้าหมายของเซอร์โว แรงบิดที่ใช้ (กก.·ซม.) และอาการ */
export function aim(st) {
  const s = (st.ms / 1000 * 60) % 360, want = mine(st) ? st.sketch?.servo?.angle ?? 90 : st.program === 'sweep' ? s < 180 ? s : 360 - s : st.program === 'gate' ? (st.ms % 6000 < 3000 ? 90 : 0) : Math.round(st.pot * 180 / 1023), torque = st.load / 1000 * st.arm, stall = torque > HOLD, brown = st.power === 'usb' && torque > 1;
  return { want, torque, stall, brown, us: pulse(want), ma: 10 + torque / HOLD * 640 };
}
const CODE = st => ['#include <Servo.h>', 'Servo s;', '', 'void setup() {', '  s.attach(9);', '}', 'void loop() {', ...{ pot: ['  int v = analogRead(A0);       // 0-1023', '  int a = map(v, 0, 1023, 0, 180);', '  s.write(a);', '  delay(15);'], sweep: ['  for (int a = 0; a <= 180; a++)', '    { s.write(a); delay(15); }', '  for (int a = 180; a >= 0; a--)', '    { s.write(a); delay(15); }'], gate: ['  s.write(90);   // เปิดไม้กั้น', '  delay(3000);', '  s.write(0);    // ปิดไม้กั้น', '  delay(3000);'] }[st.program], '}'], act = st => st.program === 'pot' ? [7 + Math.floor(st.ms / 300) % 4] : st.program === 'sweep' ? (st.ms / 1000 * 60) % 360 < 180 ? [7, 8] : [9, 10] : st.ms % 6000 < 3000 ? [7, 8] : [9, 10];

function build(root, st) {
  uno(root); const cd = coder(root, [-4.6, 0, -9.6]), S = servo(root, [5, .1, -1]), h = breadboard(root, { cols: 16, x: 5.6, z: 5.9 });
  const o = S.out, W = [jumper(root, dpin(9), [o[0][0] - .2, o[0][1], o[0][2]], 0xf08a24, { lift: 2.4, plug: false }), jumper(root, vpin('5V'), [o[1][0] - .2, o[1][1], o[1][2]], 0xd8402c, { lift: 2, plug: false }), jumper(root, vpin('GND'), [o[2][0] - .2, o[2][1], o[2][2]], 0x6b3f22, { lift: 1.6, plug: false })], sig = stream(root, W[0].path, 10, .14, 0xffe28a), pw = stream(root, W[1].path, 12, .13, 0xff9a7a);
  // น้ำหนักที่ปลายแขนและไม้กั้น
  const ld = group(S.hn, { at: [2.3, 0, 0], part: 'load' }), str = add(ld, cyl(.025, 1), mat(0x3a3f48, 'rubber'), { hull: false }), wt = group(ld); add(wt, cyl(.3, .5, .36), mat(0xe0a53a, 'steel')); add(wt, cyl(.09, .18), mat(0xe0a53a, 'steel'), { at: [0, .32, 0] }); str.position.y = -.4; wt.position.y = -1.05; const bar = group(S.hn, { at: [2.3, .2, 0], part: 'gate' }); add(bar, box(5, .2, .34, .04), mat(0xf6f4ee), { at: [1.4, 0, 0] }); many(bar, box(.55, .21, .35, .04), mat(0xd8402c), [0, 1.2, 2.4, 3.6].map(x => [x - .4, 0, 0]), { hull: false });
  const pt = group(root, { at: [h(8, 'c')[0], TOP, 5.9 + 1.2], part: 'pot' }); add(pt, cyl(.72, .5), mat(0x2f6fd0), { at: [0, .45, 0] }); const kn = group(pt); add(kn, cyl(.5, .8, .42), mat(0xf1ede4), { at: [0, 1.05, 0] }); add(kn, box(.07, .03, .4), mat(0xd8402c), { at: [0, 1.46, -.2], hull: false }); jumper(root, apin(0), h(8, 'a'), 0x7a4fc0, { lift: 2 }); jumper(root, h(6, 'a'), h(6, 'f+'), 0xd8402c, { lift: .4, plug: false }); jumper(root, h(10, 'a'), h(10, 'f-'), 0x23262d, { lift: .4, plug: false });
  const bat = group(root, { at: [10.2, 0, 2.6], part: 'battery' }); add(bat, box(2.6, 1.1, 3.4, .08), mat(0x23272f, 'plastic'), { at: [0, .55, 0] }); for (const x of [-.8, 0, .8]) add(bat, cyl(.36, 3), mat(0x35a56b, 'gloss'), { at: [x, 1.1, 0], rot: [H, 0, 0] }), add(bat, cyl(.14, .16), mat(0xc3cad1, 'steel'), { at: [x, 1.1, 1.58], rot: [H, 0, 0] });
  const scr = screen(root, { at: [6.6, 4.4, -8.4], w: 9, h: 4.6, px: 100, leg: 1.6, part: 'scope', draw: (g, w, hh, us = 1500) => { g.fillStyle = '#13202c'; g.fillRect(0, 0, w, hh); ink(g, 'สัญญาณขา 9 (คาบ 20 มิลลิวินาที)', 26, 50, 34, '#ffd58a'); const y0 = hh - 110, y1 = 120; g.strokeStyle = '#ff9a3a'; g.lineWidth = 9; g.beginPath(); g.moveTo(40, y0); g.lineTo(60, y0); g.lineTo(60, y1); const e = 60 + us / 2400 * 300; g.lineTo(e, y1); g.lineTo(e, y0); g.lineTo(w - 60, y0); g.lineTo(w - 60, y1); g.lineTo(w - 30, y1); g.stroke(); ink(g, (us / 1000).toFixed(2) + ' มิลลิวินาที', (60 + e) / 2 + 20, y1 - 14, 40, '#fff'); ink(g, 'กว้างขึ้น = มุมมากขึ้น', 40, hh - 36, 34, '#9fd8ff'); } });
  let a = 90, t = 0, last = 0;
  return { update(dt) { const q = aim(st), run = st.playing ? dt : 0; t += run; const tgt = q.stall ? a + (q.want < a ? -1 : 0) * dt * 20 : q.want; if (!dt) a = q.want; else { const v = (q.brown ? 90 : 340) * dt; a += clamp(tgt - a, -v, v); } const j = q.brown && run ? Math.sin(t * 47) * 5 : 0; S.set(clamp(a + j, 0, 180)); cd(...mine(st) ? typed(st) : ['เซอร์โว', CODE(st), act(st)]); kn.rotation.y = -(st.pot / 1023 - .5) * 4.7; ld.visible = st.program !== 'gate' && st.load > 0; bar.visible = st.program === 'gate'; ld.position.x = .7 + st.arm / 4 * 1.6; ld.rotation.y = -S.hn.rotation.y; wt.scale.setScalar(.7 + st.load / 1000 * .8); sig(t * .5, 1); pw(t * .5, .7 + q.ma / 900); bat.visible = st.power === 'ext'; const u = Math.round(q.us / 20) * 20; if (u !== last) { last = u; scr(u); } } };
}

const N = { program: 'pot', pot: 512, load: 0, arm: 2, power: 'ext', ms: 0 };
export default {
  id: 'servo', title: 'เซอร์โวมอเตอร์', en: 'Servo motor',
  view: { from: [4, 20, 26], at: [.9, 2.1, -2.4], size: [26, 19] },
  state: { ...N, pot: 700 }, build,
  lab: { tasks: SERVO, io: st => ({ analog: n => n ? 300 : st.pot }), use: ['pot', 'load'], set: { load: 0, arm: 2, power: 'ext' } },
  tick(st, dt) { go(st, dt); if (st.playing) st.ms = (st.ms + dt * 1000) % 36e5; },
  live: st => { if (mine(st) && !st.sketch) return idle; const q = aim(st); return `<b>${q.stall ? 'หนักเกิน แขนยกไม่ขึ้น' : `หมุนไปที่ ${q.want.toFixed(0)}°`}</b><span>พัลส์กว้าง ${(q.us / 1000).toFixed(2)} มิลลิวินาที</span>`; },
  live_: { code: st => codeBox('โค้ดในบอร์ด', CODE(st), act(st)) },
  parts: [
    { id: 'servo', key: 1, name: 'เซอร์โว SG90', en: 'SG90 servo', at: [1.8, 2.1, .6], text: 'ขยายจากของจริงและทำเปลือกให้ใส หมุนได้ 0–180 องศา' },
    { id: 'motor', key: 1, name: 'มอเตอร์ไฟตรง', en: 'DC motor', at: [-.75, 1.2, .5], text: 'หมุนเร็วแต่แรงน้อย' },
    { id: 'gears', key: 1, name: 'ชุดเฟืองทด', en: 'Gear train', at: [0, .1, .3], text: 'ลดความเร็วและเพิ่มแรง ห้ามใช้มือบิดแขน เฟืองพลาสติกจะแตก' },
    { id: 'feedback', key: 1, name: 'ตัววัดมุม', en: 'Position sensor', at: [.4, .1, .4], text: 'บอกวงจรว่าแกนอยู่มุมใด จึงหยุดตรงเป้าได้' },
    { id: 'driver', key: 1, name: 'วงจรควบคุม', en: 'Control board', at: [1.2, .3, .7], text: 'เทียบมุมที่สั่งกับมุมจริง แล้วหมุนมอเตอร์จนต่างกันเป็นศูนย์' },
    { id: 'horn', key: 1, name: 'แขนเซอร์โว', en: 'Servo horn', at: [1.6, .2, 0], text: 'ถอดเปลี่ยนทรงได้ ใส่หลังสั่งไปที่ 90 องศาแล้ว' },
    { id: 'load', name: 'ตุ้มน้ำหนัก', en: 'Load', text: 'แรงบิด = น้ำหนัก × ระยะจากแกน' },
    { id: 'gate', name: 'ไม้กั้น', en: 'Barrier arm', text: 'ตัวอย่างงานจริง ที่กั้นรถเข้าออก' },
    { id: 'battery', key: 1, name: 'ไฟเลี้ยงแยก 4.8–6 โวลต์', en: 'Separate supply', at: [.6, 1.5, .8], text: 'เซอร์โวกินกระแสถึงครึ่งแอมป์ แยกไฟแล้วต้องต่อ GND ร่วมกับบอร์ด' },
    { id: 'pot', name: 'ตัวปรับค่า', en: 'Potentiometer', text: 'หมุนเพื่อเลือกมุม' },
    { id: 'scope', key: 1, name: 'จอดูสัญญาณ', en: 'Pulse view', at: [-3.6, 1.6, .2], text: 'พัลส์มาทุก 20 มิลลิวินาที ความกว้างคือมุมที่สั่ง' },
    { id: 'breadboard', name: 'โฟโต้บอร์ด', en: 'Breadboard', text: 'ต่อวงจรโดยไม่บัดกรี' },
    ...UNO.map(p => p.id === 'wires' ? { ...p, text: 'สีส้มคือสัญญาณจากขา 9 สีแดงคือไฟบวก น้ำตาลคือ GND' } : p)
  ],
  overview: `<p class="lead">มอเตอร์ทั่วไปรู้แค่หมุนหรือหยุด เซอร์โวสั่งได้ว่าให้หยุดที่มุมไหน ใช้ทำแขนกล ไม้กั้น และหางเสือเครื่องบินบังคับ</p>
  <h3>สั่งด้วยความกว้างของพัลส์</h3><table><thead><tr><th>มุม</th><th>พัลส์</th></tr></thead><tbody><tr><td>0°</td><td>0.54 มิลลิวินาที</td></tr><tr><td>90°</td><td>1.47 มิลลิวินาที</td></tr><tr><td>180°</td><td>2.40 มิลลิวินาที</td></tr></tbody></table>
  <h3>แปลงช่วงตัวเลขด้วย map</h3><p>analogRead ให้ 0–1023 แต่ต้องการ 0–180 จึงใช้ v × 180 ÷ 1023</p>
  <h3>คำนวณแรงบิด</h3><p>SG90 ยกได้ราว 1.8 กก.·ซม. ของหนัก 0.6 กก. ที่ระยะ 3 ซม. ใช้ 0.6 × 3 = 1.8 พอดีขีดจำกัด</p>
  <div class="danger"><b>ระวัง</b> อย่าจ่ายไฟเซอร์โวหลายตัวจากขา 5V ของบอร์ด บอร์ดจะรีเซ็ตเองหรือพอร์ต USB เสีย แขนที่ค้างยกไม่ขึ้นทำให้มอเตอร์ร้อนไหม้</div>`,
  steps: [
    { title: 'สั่งมุมด้วยพัลส์', text: 'ความกว้างพัลส์บอกมุมที่ต้องการ', set: { ...N }, focus: 'scope' },
    { title: 'มอเตอร์ผ่านเฟืองทด', text: 'หมุนเร็วกลายเป็นหมุนช้าแต่แรง', set: { ...N, program: 'sweep' }, focus: 'gears' },
    { title: 'ตรวจมุมจริง', text: 'ตัววัดมุมหมุนไปพร้อมแกน ถึงเป้าแล้วหยุด', set: { ...N, pot: 1000 }, focus: 'feedback' },
    { title: 'ยกของหนัก', text: 'ห่างแกนมากขึ้นต้องใช้แรงบิดมากขึ้น', set: { ...N, pot: 800, load: 400, arm: 3 }, focus: 'horn' },
    { title: 'ใช้งานจริง ไม้กั้นรถ', text: 'เปิด 3 วินาที ปิด 3 วินาที', set: { ...N, program: 'gate' }, focus: 'servo' }
  ],
  controls: [
    { type: 'seg', key: 'program', label: 'โปรแกรม', options: [['pot', 'หมุนตามมือ'], ['sweep', 'กวาดไปมา'], ['gate', 'ไม้กั้น']] },
    { type: 'html', live: 'code' },
    { type: 'range', key: 'pot', label: 'หมุนตัวปรับค่า (A0)', min: 0, max: 1023, step: 1, fmt: v => v + '' },
    { type: 'range', key: 'load', label: 'น้ำหนักที่แขน', min: 0, max: 1000, step: 50, fmt: v => +v ? v + ' กรัม' : 'ไม่มี' },
    { type: 'range', key: 'arm', label: 'ระยะจากแกน', min: 1, max: 4, step: .5, fmt: v => v + ' ซม.' },
    { type: 'seg', key: 'power', label: 'ไฟเลี้ยงเซอร์โว', options: [['ext', 'แบตเตอรี่แยก'], ['usb', 'ขา 5V บอร์ด']] }
  ],
  readout: st => { const q = aim(st); return { big: [q.want.toFixed(0) + '°', 'มุมที่สั่ง'], rows: [['พัลส์', q.us.toFixed(0) + ' ไมโครวินาที'], ['แรงบิดที่ใช้', `${st.load / 1000} × ${st.arm} = ${q.torque.toFixed(2)} กก.·ซม.`], ['ขีดจำกัด', HOLD + ' กก.·ซม.'], ['กระแสโดยประมาณ', q.ma.toFixed(0) + ' มิลลิแอมป์']], note: q.stall ? '<b>เกินแรงบิด</b> ลดน้ำหนักหรือเลื่อนเข้าใกล้แกน ปล่อยค้างไว้มอเตอร์ไหม้' : q.brown ? '<b>ไฟไม่พอ</b> แขนสั่นและบอร์ดอาจรีเซ็ต ใช้ไฟเลี้ยงแยก' : 'หน่วย กก.·ซม. คือยกกี่กิโลกรัมได้ที่ระยะ 1 เซนติเมตร', warn: q.stall || q.brown }; },
  quiz: [
    { q: 'เซอร์โวรู้มุมที่ต้องหมุนจากอะไร', c: ['ความกว้างของพัลส์', 'สีของสาย', 'แรงดันแบตเตอรี่', 'น้ำหนัก'], a: 0, why: 'พัลส์กว้างขึ้น มุมมากขึ้น' },
    { q: 'map(v, 0, 1023, 0, 180) เมื่อ v = 512 ได้ประมาณเท่าใด', c: ['45', '90', '128', '512'], a: 1, why: '512 × 180 ÷ 1023 ≈ 90' },
    { q: 'ของหนัก 0.5 กก. ที่ระยะ 4 ซม. SG90 (1.8 กก.·ซม.) ยกไหวหรือไม่', c: ['ไหว ใช้ 0.125', 'ไหว ใช้ 1.2', 'ไม่ไหว ต้องใช้ 2.0', 'ไม่ไหว ต้องใช้ 20'], a: 2, why: '0.5 × 4 = 2.0 เกิน 1.8' },
    { q: 'ใช้แบตเตอรี่แยกเลี้ยงเซอร์โว ต้องทำอะไรเพิ่ม', c: ['ต่อ GND ร่วมกับบอร์ด', 'ถอดสายสัญญาณ', 'ใช้ไฟ 220 โวลต์', 'ไม่ต้องทำอะไร'], a: 0, why: 'ไม่มี GND ร่วม สัญญาณไม่มีจุดอ้างอิง' },
    { q: 'เหตุใดไม่ควรใช้มือบิดแขนเซอร์โว', c: ['เฟืองพลาสติกแตกได้', 'ไฟรั่ว', 'โปรแกรมหาย', 'สายขาด'], a: 0, why: 'เฟืองทดสูงมาก แรงบิดย้อนทำให้ฟันรูด' }
  ]
};
