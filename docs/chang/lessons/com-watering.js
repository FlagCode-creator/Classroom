import { THREE, group, add, many, mat, clear, box, cyl, rbox, lathe, tube, curve, dots, slab, D, clamp, mix, rnd } from '../kit.js';
import { H, TOP, jumper, codeBox } from './board-kit.js';
import { uno, dpin, apin, vpin, coder, relay, module, UNO } from './mcu-kit.js';
import { stream, screen, ink } from './show-kit.js';
import { WATER, soil } from './lab-uno-kit.js';
import { mine, go, typed, idle, pinOut } from './lab-kit.js';

/** เดินเวลาในกระถาง dt ชั่วโมง: ความชื้นลดตามแดด เพิ่มเมื่อปั๊มทำงาน; สองขีดกันปั๊มติดดับถี่ */
export function grow(p, st, dt) {
  const read = st.fault === 'wire' ? 100 : p.wet;
  if (mine(st)) p.pump = pinOut(st, 8) > .5 ? 1 : 0; else if (st.mode === 'auto') { if (read < st.low) p.pump = 1; else if (read > st.low + st.gap) p.pump = 0; } else p.pump = st.hand === 'on' ? 1 : 0;
  const flow = p.pump && p.tank > 0 && st.fault !== 'clog' ? 1 : 0; p.flow = flow; if (p.pump && !p.was) p.starts++; p.was = p.pump;
  p.wet = clamp(p.wet - st.sun * .035 * dt + flow * 60 * dt, 0, 100); p.tank = clamp(p.tank - flow * 9 * dt, 0, 100); p.t += dt;
  p.leaf = clamp(p.leaf + (p.wet > 25 && p.wet < 85 ? .12 : -.16) * dt, 0, 1); return p;
}
export const pot = (wet = 55) => ({ wet, tank: 80, pump: 0, flow: 0, leaf: 1, t: 0, starts: 0, was: 0 });
const CODE = st => ['int PUMP = 8;', '', 'void setup() {', '  pinMode(PUMP, OUTPUT);', '}', 'void loop() {', '  int v = analogRead(A0);', '  int wet = map(v, 850, 380, 0, 100);', `  if (wet < ${st.low})`, '    digitalWrite(PUMP, HIGH);', `  else if (wet > ${+st.low + +st.gap})`, '    digitalWrite(PUMP, LOW);', '  delay(1000);', '}'], act = st => st.p.pump ? [8, 9] : st.p.wet > st.low + st.gap ? [10, 11] : [6, 7];
const FAULTS = { clog: '<b>สายยางตันหรือปั๊มดูดอากาศ</b> ปั๊มหมุนแต่ไม่มีน้ำ ดินแห้งต่อเนื่อง ปั๊มทำงานโดยไม่มีน้ำจนไหม้', wire: '<b>สายเซนเซอร์หลุด</b> อ่านได้ว่าชื้นเต็มตลอด ปั๊มจึงไม่ทำงาน ต้นไม้ตาย โค้ดที่ดีต้องตรวจค่าผิดปกติ' };

function build(root, st) {
  uno(root); const cd = coder(root, [-4.6, 0, -9.6]), R = relay(root, [2.6, 0, -2.2], .78), PX = 9, PZ = 1.6;
  // กระถาง ดิน และต้นไม้
  const pt = group(root, { at: [PX, 0, PZ], part: 'plantpot' }); add(pt, lathe([[0, 0], [1.9, 0], [2.6, 3.2], [2.85, 3.2], [2.85, 3.7], [2.5, 3.7], [2.4, 3.3], [0, 3.3]]), mat(0xc4663a, 'ceramic')); const soilM = mat(0x8a6240, 'paper'); add(root, cyl(2.42, .3), soilM, { at: [PX, 3.35, PZ], part: 'soil' }); many(root, new THREE.SphereGeometry(.13, 8, 6), mat(0x6b4a30, 'paper'), (() => { const r = rnd(4); return Array.from({ length: 60 }, () => { const a = r() * 7, d = Math.sqrt(r()) * 2.2; return [PX + d * Math.cos(a), 3.52, PZ + d * Math.sin(a), 0, 0, 0, .5 + r()]; }); })(), { hull: false, part: 'soil' });
  const pl = group(root, { at: [PX, 3.5, PZ], part: 'plant' }), green = mat(0x3f9a45, 'plastic', { side: 2 }), GC = [new THREE.Color(0xb99a3a), new THREE.Color(0x3f9a45)]; add(pl, tube(curve([[0, 0, 0], [.1, 1.4, .05], [-.05, 2.8, 0], [.05, 4, 0]]), .13), green); const lf = new THREE.Shape(); lf.moveTo(0, 0); lf.quadraticCurveTo(.75, .7, 0, 2.3); lf.quadraticCurveTo(-.75, .7, 0, 0); const leaves = Array.from({ length: 11 }, (_, i) => { const g = group(pl, { at: [0, .8 + i * .3, 0], rot: [0, i * 2.4, 0] }), q = group(g); add(q, slab(lf, .05, .02, .01), green, { rot: [.5, 0, 0] }); add(q, cyl(.02, 2), mat(0x7cc06a), { at: [0, .87, .56], rot: [.5, 0, 0], hull: false }); q.scale.setScalar(1.1 - i * .035); return q; }); const fl = group(pl, { at: [.05, 4.1, 0] }); for (let i = 0; i < 6; i++) add(fl, new THREE.SphereGeometry(.34, 14, 10), mat(0xff6fa0, 'plastic'), { at: [.42 * Math.cos(i * 1.047), 0, .42 * Math.sin(i * 1.047)] }); add(fl, new THREE.SphereGeometry(.28, 16, 12), mat(0xffd34a), { at: [0, .1, 0] });
  // เซนเซอร์ความชื้นปักดิน
  const sn = group(root, { at: [PX - 1.4, 3.5, PZ + 1.1], rot: [0, .5, -.1], part: 'soil-sensor' }); add(sn, box(.95, 1.2, .1, .02), mat(0x15181d, 'gloss'), { at: [0, 1.3, 0] }); for (const s of [-1, 1]) add(sn, box(.26, 2.6, .09, .02), mat(0xe0b54a, 'steel'), { at: [s * .3, -.5, 0] }); add(sn, box(.8, .3, .3, .02), mat(0xf6f4ee), { at: [0, 1.95, 0] });
  // ถังน้ำและปั๊ม
  const tk = group(root, { at: [13.6, 0, -2.6], part: 'tank' }); add(tk, box(4.4, 4.2, 3.6, .08), clear(0x9fd8f5, .24), { at: [0, 2.1, 0], hull: false }); const wt = add(tk, new THREE.BoxGeometry(4.2, 1, 3.4).translate(0, .5, 0), clear(0x2f8fe0, .5), { at: [0, .1, 0], hull: false }); const pm = group(root, { at: [13.2, .1, -2.4], part: 'pump' }); add(pm, cyl(.62, .9), mat(0xf6f4ee), { at: [0, .5, 0] }); add(pm, cyl(.3, .4), mat(0x3f86cf), { at: [0, 1.1, 0] }); const imp = group(pm, { at: [0, .4, .64] }); many(imp, box(.1, .42, .06), mat(0x3f86cf), Array.from({ length: 6 }, (_, i) => [0, 0, 0, 0, 0, i * 1.047]), { hull: false });
  const hc = curve([[13.2, 1.4, -2.4], [13.2, 4.6, -2.4], [12.4, 5.6, -1.4], [11, 5.6, .4], [10.2, 4.6, 1]], .5); add(root, tube(hc, .17, 80), clear(0xd6f0ff, .55), { part: 'hose', hull: false }); const wf = stream(root, hc.getPoints(60).map(v => v.toArray()), 26, .13, 0x2f8fe0), drip = dots(root, 16, .11, 0x2f8fe0);
  jumper(root, vpin('5V'), R.at(0), 0xd8402c, { lift: 1.4, plug: false }); jumper(root, vpin('GND'), R.at(1), 0x23262d, { lift: 1, plug: false }); jumper(root, dpin(8), R.at(2), 0xf08a24, { lift: 2.4, plug: false }); const aw = jumper(root, apin(0), [PX - 1.5, 5.6, PZ + 1.1], 0x3aa65a, { lift: 1.4, plug: false }), as = stream(root, aw.path, 14, .12, 0xb8ffcc); add(root, tube(curve([R.screw(0), [7, 1.2, -3.6], [10.6, .4, -4.8], [12.4, 4.4, -4.2], [13.2, 4.3, -2.7], [13.2, 1.1, -2.7]]), .09, 80), mat(0xd8402c, 'gloss'), { part: 'wires' });
  const sun = group(root, { at: [14.4, 9.6, 2], part: 'sun' }), sm = new THREE.MeshBasicMaterial({ color: 0xffb81a, toneMapped: false }); add(sun, new THREE.SphereGeometry(.95, 28, 20), sm, { hull: false, shadow: false }); const ray = group(sun); many(ray, box(.16, .7, .16), sm, Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return [1.6 * Math.sin(a), 1.6 * Math.cos(a), 0, 0, 0, -a]; }), { hull: false, shadow: false });
  const hist = []; const scr = screen(root, { at: [6.2, 5.6, -8.8], w: 10.4, h: 4.6, px: 90, leg: 2.6, part: 'screen', draw: (g, w, hh, s = st) => { const Y = v => hh - 36 - v / 100 * (hh - 120); g.fillStyle = '#13202c'; g.fillRect(0, 0, w, hh); g.fillStyle = 'rgba(53,176,106,.25)'; if (!mine(s)) g.fillRect(20, Y(+s.low + +s.gap), w - 40, Y(s.low) - Y(+s.low + +s.gap)); ink(g, 'ความชื้นในดิน', 26, 52, 38, '#ffd58a'); ink(g, s.p.wet.toFixed(0) + '%', w - 26, 58, 56, '#fff', 'right'); g.lineWidth = 8; g.lineJoin = 'round'; for (let i = 1; i < hist.length; i++) { g.strokeStyle = hist[i][1] ? '#3fa8ff' : '#ffb33a'; g.beginPath(); g.moveTo(20 + (i - 1) / 160 * (w - 40), Y(hist[i - 1][0])); g.lineTo(20 + i / 160 * (w - 40), Y(hist[i][0])); g.stroke(); } } });
  let t = 0, a = 0, n = 0;
  return { update(dt) { const p = st.p, run = st.playing ? dt : 0; t += run; if (st.fresh) { st.fresh = 0; hist.length = 0; n = 0; } if (run || !hist.length) { if (n++ % 4 === 0) { hist.push([p.wet, p.flow]); if (hist.length > 160) hist.shift(); if (n % 12 === 1) scr(st); } } R.set(p.pump); cd(...mine(st) ? typed(st) : ['รดน้ำต้นไม้', CODE(st), act(st)]); soilM.color.setHex(0xb08a5e).lerp(new THREE.Color(0x4a2f1c), clamp(p.wet / 80)); green.color.lerpColors(GC[0], GC[1], p.leaf); leaves.forEach((q, i) => { q.rotation.x = mix(1.75, .35, p.leaf) + Math.sin(t * 1.6 + i) * .03; }); fl.scale.setScalar(.35 + p.leaf * .65); fl.rotation.x = (1 - p.leaf) * 1.1; wt.scale.y = Math.max(.02, p.tank / 100 * 3.9); a += run * (p.pump ? 16 : 0); imp.rotation.z = a; wf(t * .5, p.flow); drip.set(i => { const u = (i / 16 + t * 1.6) % 1; return [10.1 - u * .5 + (i % 3 - 1) * .1, 4.6 - u * 1, 1 + (i % 2) * .1, p.flow ? 1 : 0]; }); as(t * .3, st.fault === 'wire' ? 0 : 1); sun.scale.setScalar(.5 + st.sun / 100 * .6); ray.rotation.z = t * .3; } };
}

const N = { mode: 'auto', hand: 'off', low: 35, gap: 25, sun: 60, fault: 'none' };
export default {
  id: 'watering', title: 'โครงงานรดน้ำต้นไม้', en: 'Automatic plant watering',
  view: { from: [3, 17, 30], at: [2.6, 3, -2.4], size: [32, 21] },
  state: { ...N, p: pot(), key: '', fresh: 0 }, build,
  lab: { tasks: WATER, io: st => ({ analog: n => n ? 300 : soil(st.p.wet) }), use: [{ type: 'range', label: 'ความชื้นในดิน', get: st => Math.round(st.p.wet), run: (st, v) => { st.p.wet = v; }, min: 0, max: 100, step: 1, fmt: v => v + '%' }, 'sun', 'ถังน้ำ'], set: { fault: 'none', mode: 'auto' }, note: 'บทนี้เวลาในโค้ดเดินเร็วกว่าจริง 10 เท่า จะได้ไม่ต้องรอดินแห้งนาน' },
  tick(st, dt) { const my = mine(st); if (st.playing && (!my || st.sketch)) for (let i = 0; i < 4; i++) { go(st, dt * .25, 10); grow(st.p, st, dt * (my ? .125 : .25)); } const k = [st.fault, st.mode].join(); if (k !== st.key) { st.key = k; st.p = pot(st.p.wet < 20 ? 50 : st.p.wet); st.fresh = 1; } },
  live: st => { if (mine(st) && !st.sketch) return idle; const p = st.p; return `<b>ดินชื้น ${p.wet.toFixed(0)}% ${p.pump ? p.flow ? 'กำลังรดน้ำ' : 'ปั๊มหมุนแต่ไม่มีน้ำ' : 'ปั๊มหยุด'}</b><span>ผ่านไป ${p.t.toFixed(0)} ชั่วโมง น้ำในถัง ${p.tank.toFixed(0)}%</span>`; },
  live_: { code: st => codeBox('โค้ดในบอร์ด', CODE(st), act(st)) },
  parts: [
    { id: 'soil-sensor', key: 1, name: 'เซนเซอร์ความชื้นดิน', en: 'Soil moisture sensor', at: [0, 1.9, .1], text: 'ดินเปียกค่าต่ำ ดินแห้งค่าสูง ต้องวัดค่าสองจุดนี้ของตัวเองก่อนใส่ใน map' },
    { id: 'soil', key: 1, name: 'ดิน', en: 'Soil', at: [10.6, 3.5, 2.6], text: 'สีเข้มขึ้นเมื่อเปียก' },
    { id: 'plant', key: 1, name: 'ต้นไม้', en: 'Plant', at: [.5, 3.6, .3], text: 'แห้งเกินหรือแฉะเกินก็เหี่ยวทั้งคู่' },
    { id: 'plantpot', name: 'กระถาง', en: 'Pot', text: 'ต้องมีรูระบายน้ำ' },
    { id: 'pump', key: 1, name: 'ปั๊มน้ำ 5 โวลต์', en: 'Pump', at: [-.4, .7, .6], text: 'จมน้ำตลอดเวลาทำงาน ถ้าไม่มีน้ำจะไหม้' },
    { id: 'tank', key: 1, name: 'ถังน้ำ', en: 'Tank', at: [1.8, 3.6, 1.8], text: 'น้ำหมดต้องหยุดปั๊ม' },
    { id: 'hose', name: 'สายยาง', en: 'Hose', text: 'ปลายสายสูงกว่าระดับน้ำในถัง กันน้ำไหลเองหลังปั๊มหยุด' },
    { id: 'module', key: 1, name: 'โมดูลรีเลย์', en: 'Relay module', at: [-1.6, 1, .8], text: 'เปิดปิดไฟให้ปั๊ม' },
    { id: 'coil', name: 'คอยล์รีเลย์', en: 'Relay coil', text: 'ดูดหน้าสัมผัสเมื่อขา 8 เป็น HIGH' },
    { id: 'terminal', name: 'ขั้วสกรู', en: 'Terminals', text: 'ต่อสายปั๊มที่ COM และ NO' },
    { id: 'sun', key: 1, name: 'แดด', en: 'Sun', at: [-.9, .4, .3], text: 'แดดแรง น้ำในดินระเหยเร็ว' },
    { id: 'screen', key: 1, name: 'กราฟความชื้น', en: 'Moisture chart', at: [-4.6, 1.6, .2], text: 'แถบสีเขียวคือช่วงที่ต้องการ เส้นสีฟ้าคือช่วงรดน้ำ' },
    ...UNO
  ],
  overview: `<p class="lead">รวมทุกบทที่เรียนมาเป็นชิ้นงานจริง อ่านเซนเซอร์ ตัดสินใจ แล้วสั่งปั๊ม ต้นไม้ในกุฏิไม่ตายแม้ลืมรดน้ำ</p>
  <h3>ทำไมต้องมีสองขีด</h3><p>ถ้าใช้ขีดเดียวที่ 35% ปั๊มจะติดดับรัว ๆ เพราะพอน้ำเข้านิดเดียวก็เกินขีด จึงตั้งให้<b>เริ่ม</b>ที่ 35% และ<b>หยุด</b>ที่ 60%</p>
  <h3>แปลงค่าเซนเซอร์</h3><p>วัดของจริงก่อน เช่น ดินแห้งได้ 850 แช่น้ำได้ 380 แล้วเขียน map(v, 850, 380, 0, 100)</p>
  <h3>รายการของ</h3><table><tbody><tr><td>บอร์ด UNO</td><td>1</td></tr><tr><td>เซนเซอร์ความชื้นแบบคาปาซิทีฟ</td><td>1</td></tr><tr><td>โมดูลรีเลย์ 5 โวลต์</td><td>1</td></tr><tr><td>ปั๊มจุ่ม 5 โวลต์และสายยาง</td><td>1 ชุด</td></tr><tr><td>ไฟเลี้ยงปั๊ม 5 โวลต์ 1 แอมป์</td><td>1</td></tr></tbody></table>
  <div class="danger"><b>ระวัง</b> วางบอร์ดและปลั๊กไฟสูงกว่าถังน้ำ ใช้ไฟ 5 โวลต์เท่านั้น เพิ่มเวลาสูงสุดที่ปั๊มทำงานได้ในโค้ด กันน้ำท่วมเมื่อเซนเซอร์เสีย</div>`,
  steps: [
    { title: 'อ่านความชื้น', text: 'ขา A0 รับแรงดันจากเซนเซอร์', set: { ...N }, focus: 'soil-sensor' },
    { title: 'ดินแห้งถึงขีดล่าง', text: 'ความชื้นต่ำกว่าที่ตั้งไว้ ปั๊มเริ่มทำงาน', set: { ...N, low: 60 }, focus: 'module' },
    { title: 'น้ำไหลเข้ากระถาง', text: 'ปั๊มทำงานจนถึงขีดบน', set: { ...N, low: 60, gap: 25 }, focus: 'pump' },
    { title: 'หยุดที่ขีดบน', text: 'สองขีดห่างกัน ปั๊มจึงไม่ติดดับถี่', set: { ...N }, focus: 'screen' },
    { title: 'สายเซนเซอร์หลุด', text: 'ค่าหลอก ระบบคิดว่าดินเปียก ต้นไม้เหี่ยว', set: { ...N, fault: 'wire', sun: 100 }, focus: 'plant' }
  ],
  controls: [
    { type: 'range', key: 'low', label: 'เริ่มรดเมื่อต่ำกว่า', min: 10, max: 70, step: 5, fmt: v => v + '%' },
    { type: 'range', key: 'gap', label: 'หยุดเมื่อสูงขึ้นอีก', min: 1, max: 30, step: 1, fmt: v => v + '%' },
    { type: 'html', live: 'code' },
    { type: 'range', key: 'sun', label: 'แดด', min: 0, max: 100, step: 10, fmt: v => +v ? v + '%' : 'ไม่มี' },
    { type: 'seg', key: 'mode', label: 'การทำงาน', options: [['auto', 'อัตโนมัติ'], ['hand', 'สั่งเอง']] },
    { type: 'seg', key: 'hand', label: 'ปั๊ม (ตอนสั่งเอง)', options: [['off', 'หยุด'], ['on', 'เดิน']] },
    { type: 'act', label: 'ถังน้ำ', options: [['fill', 'เติมน้ำเต็มถัง']], run: st => { st.p.tank = 100; } },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['clog', 'สายตัน'], ['wire', 'สายเซนเซอร์หลุด']] }
  ],
  readout: st => { const p = st.p, v = 850 - (st.fault === 'wire' ? 100 : p.wet) / 100 * 470; return { big: [p.wet.toFixed(0) + '%', 'ความชื้นจริงในดิน'], rows: [['analogRead(A0)', v.toFixed(0)], ['ช่วงที่ตั้งไว้', `${st.low}–${+st.low + +st.gap}%`], ['ปั๊มติดไปแล้ว', p.starts + ' ครั้ง'], ['น้ำในถัง', p.tank.toFixed(0) + '%']], note: FAULTS[st.fault] || (p.tank <= 0 ? '<b>น้ำหมดถัง</b> ปั๊มทำงานโดยไม่มีน้ำ กดเติมน้ำ' : st.gap < 5 ? 'สองขีดชิดกัน ปั๊มติดดับถี่ รีเลย์และปั๊มสึกเร็ว' : '1 วินาทีในภาพเท่ากับ 1 ชั่วโมงจริง'), warn: st.fault !== 'none' || p.tank <= 0 || p.wet < 20 }; },
  quiz: [
    { q: 'ทำไมต้องตั้งขีดเริ่มและขีดหยุดให้ห่างกัน', c: ['กันปั๊มติดดับถี่', 'ประหยัดสาย', 'ให้โค้ดยาว', 'เพิ่มแดด'], a: 0, why: 'ขีดเดียวทำให้สลับไปมารอบจุดนั้น' },
    { q: 'แห้งได้ 800 เปียกได้ 400 อ่านได้ 600 คิดเป็นความชื้นกี่เปอร์เซ็นต์', c: ['25', '50', '60', '75'], a: 1, why: '(800 − 600) ÷ (800 − 400) = 50%' },
    { q: 'ปั๊มต่อผ่านรีเลย์เพราะอะไร', c: ['ใช้กระแสเกินที่ขาบอร์ดจ่ายได้', 'ให้มีเสียง', 'ให้ปั๊มช้าลง', 'กันแดด'], a: 0, why: 'ขาบอร์ดจ่ายได้ราว 20 มิลลิแอมป์' },
    { q: 'สายเซนเซอร์หลุดแล้วต้นไม้ตาย ควรแก้โค้ดอย่างไร', c: ['ตรวจค่าที่ผิดปกติแล้วแจ้งเตือน', 'ลบ setup', 'เพิ่ม delay', 'ใช้ปั๊มใหญ่ขึ้น'], a: 0, why: 'ระบบที่ดีต้องรู้ว่าเซนเซอร์เชื่อถือไม่ได้' },
    { q: 'ปลายสายยางควรอยู่สูงกว่าระดับน้ำในถัง เพราะอะไร', c: ['กันน้ำไหลเองหลังปั๊มหยุด', 'สวยงาม', 'ให้น้ำอุ่น', 'กันยุง'], a: 0, why: 'ปลายต่ำกว่าถังจะเกิดกาลักน้ำ น้ำไหลไม่หยุด' }
  ]
};
