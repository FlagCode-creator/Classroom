import { THREE, group, add, many, mat, clear, box, cyl, lathe, glow, tube, curve, dots, clamp } from '../kit.js';
import { H, TOP, jumper, codeBox } from './board-kit.js';
import { uno, dpin, vpin, coder, relay, UNO } from './mcu-kit.js';
import { stream, screen, ink } from './show-kit.js';
import { ease } from './chassis-kit.js';
import { RELAY } from './lab-uno-kit.js';
import { mine, go, typed, idle, pinOut } from './lab-kit.js';

export const COIL = 72, PIN = 20;
/** รีเลย์: คอยล์ติดไหม โหลดติดไหม กระแสที่ขาบอร์ดต้องจ่าย และแรงดันย้อน */
export function sw(st) {
  const cmd = mine(st) ? pinOut(st, 8) > .5 : st.out === 'on', drive = st.drive === 'module', coil = cmd && drive && st.fault !== 'coil', arm = coil || st.fault === 'weld', load = st.side === 'no' ? arm : !arm, amp = st.watt / 12;
  return { cmd, coil, arm, load, amp, pin: !cmd ? 0 : drive ? 2 : COIL, burn: cmd && !drive, over: amp > 10, spike: drive && st.diode === 'yes' ? .7 : 90 };
}
const CODE = ['int RELAY = 8;', '', 'void setup() {', '  pinMode(RELAY, OUTPUT);', '}', 'void loop() {', '  digitalWrite(RELAY, HIGH);  // คอยล์ดูด', '  delay(3000);', '  digitalWrite(RELAY, LOW);   // ปล่อย', '  delay(3000);', '}'];
const FAULTS = { weld: '<b>หน้าสัมผัสเชื่อมติด</b> สั่งดับแล้วโหลดยังติด เกิดจากกระแสเกินพิกัด ต้องเปลี่ยนรีเลย์', coil: '<b>คอยล์ขาด</b> ไม่มีเสียงแต๊ก วัดความต้านทานคอยล์ควรได้ราว 70 โอห์ม' };

function build(root, st) {
  const { lL } = uno(root), cd = coder(root, [-4.6, 0, -9.6]), R = relay(root, [4.4, 0, -.6], 1.35);
  const W = [jumper(root, vpin('5V'), R.at(0), 0xd8402c, { lift: 1.8, plug: false }), jumper(root, vpin('GND'), R.at(1), 0x23262d, { lift: 1.4, plug: false }), jumper(root, dpin(8), R.at(2), 0xf08a24, { lift: 3, plug: false })], sig = stream(root, W[2].path, 12, .13, 0xffe28a), pwr = stream(root, W[0].path, 12, .13, 0xff9a7a);
  // ทรานซิสเตอร์ ไดโอด บนโมดูล
  const tr = group(R.g, { at: [-3, R.y + .1, -1.2], part: 'transistor' }); add(tr, cyl(.36, .7, .36, 30, false, -H, Math.PI * 1.25), mat(0x1b1d22), { at: [0, .75, 0] }); many(tr, box(.07, .5, .07), mat(0xcfd4da, 'steel'), [-1, 0, 1].map(i => [i * .18, .2, 0])); const dd = group(R.g, { at: [-3, R.y + .35, .1], part: 'diode' }); add(dd, cyl(.17, .75), mat(0x1b1d22), { rot: [0, 0, H] }); add(dd, cyl(.175, .12), mat(0xe9edf1), { at: [.25, 0, 0], rot: [0, 0, H], hull: false }); add(dd, cyl(.04, 1.4), mat(0xcfd4da, 'steel'), { rot: [0, 0, H] });
  // แบตเตอรี่ 12 โวลต์และหลอดไฟ
  const bt = group(root, { at: [11.6, 0, 4], part: 'supply' }); add(bt, box(4, 2.6, 2.4, .08), mat(0x23272f, 'plastic'), { at: [0, 1.3, 0] }); add(bt, box(4.02, .5, 2.42, .06), mat(0xd8402c, 'plastic'), { at: [0, 2.35, 0] }); add(bt, box(2.4, .9, .02), mat(0xffd34a, 'paper'), { at: [0, 1.1, 1.22] }); add(bt, cyl(.2, .4), mat(0xd8402c, 'steel'), { at: [1.3, 2.8, 0] }); add(bt, cyl(.2, .4), mat(0x15171b, 'steel'), { at: [-1.3, 2.8, 0] });
  const lp = group(root, { at: [12, 0, -4.4], part: 'lamp' }); add(lp, cyl(1.1, .5), mat(0x39414d, 'powder'), { at: [0, .25, 0] }); add(lp, cyl(.62, 1), mat(0xc3cad1, 'steel'), { at: [0, 1, 0] }); const gm = new THREE.MeshPhysicalMaterial({ color: 0xfff6dc, transparent: true, opacity: .45, roughness: .05, emissive: 0xffc24a, emissiveIntensity: 0 }); add(lp, lathe([[.6, 1.4], [.72, 1.9], [1.35, 2.9], [1.45, 3.6], [1.15, 4.4], [.55, 4.8], [0, 4.9]]), gm); const fil = new THREE.MeshBasicMaterial({ color: 0x6a5a44, toneMapped: false }); add(lp, tube(curve([[-.4, 1.6, 0], [-.45, 3, 0], [-.2, 3.4, 0], [0, 3.1, 0], [.2, 3.4, 0], [.45, 3, 0], [.4, 1.6, 0]]), .035), fil, { hull: false }); const gl = glow(0xffc24a); gl.position.set(0, 3.3, 0); lp.add(gl);
  const hot = (p, c) => { const k = curve(p); add(root, tube(k, .12, 60), mat(c, 'gloss'), { part: 'loadwire' }); return stream(root, k.getPoints(40).map(v => [v.x, v.y + .16, v.z]), 16, .14, 0xfff0a8); }; const F = [hot([[12.9, 3, 4], [11, 3.6, 3], [9.4, 1.8, .4], R.screw(1)], 0xd8402c), hot([R.screw(0), [9.6, 1.6, -2.6], [10.6, .7, -3.6], [11, .8, -4.2]], 0xf0a02c), hot([R.screw(2), [9.8, 1.9, .2], [10.8, 1, -2.8], [11.2, .8, -4]], 0x9a5fd0), hot([[13, .8, -4.2], [14.6, .5, -2], [14.4, .8, 2], [12.6, 3.3, 3.4], [10.3, 3, 4]], 0x23262d)];
  const smoke = dots(root, 18, .16, 0x6a6a6a), spark = dots(root, 10, .09, 0x9fe0ff);
  const scr = screen(root, { at: [7.4, 4.9, -8.6], w: 10, h: 4.2, px: 90, leg: 2, part: 'screen', draw: (g, w, hh, q = sw(N)) => { g.fillStyle = '#13202c'; g.fillRect(0, 0, w, hh); ink(g, 'กระแสที่ขา 8 ต้องจ่าย', 30, 54, 36, '#ffd58a'); const X = v => 30 + v / 80 * (w - 160); g.fillStyle = '#2b3b4b'; g.fillRect(30, 80, w - 160, 60); g.fillStyle = q.pin > PIN ? '#e0452c' : '#35b06a'; g.fillRect(30, 80, X(q.pin) - 30, 60); g.fillStyle = '#fff'; g.fillRect(X(PIN), 70, 5, 80); ink(g, 'ขีดจำกัด 20', X(PIN) + 12, 180, 30, '#9fd8ff'); ink(g, q.pin + ' mA', w - 26, 126, 44, '#fff', 'right'); ink(g, 'แรงดันย้อนตอนปล่อยคอยล์', 30, 250, 36, '#ffd58a'); ink(g, q.spike + ' โวลต์', 30, 320, 54, q.spike > 5 ? '#ff7a5a' : '#7fe0a8'); } });
  let v = 0, t = 0, key = '', off = 0, was = false;
  return { update(dt) { const q = sw(st), run = st.playing ? dt : 0, k = [q.pin, q.spike].join(); t += run; if (k !== key) { key = k; scr(q); } v = ease(v, q.arm ? 1 : 0, dt, 16); R.set(v); const lit = q.load ? 1 : 0, br = clamp(.5 + st.watt / 90, .5, 1.6); gm.emissiveIntensity = lit * br; gl.scale.setScalar(.01 + lit * br * 5); fil.color.setHex(lit ? 0xffe0a0 : 0x6a5a44); cd(...mine(st) ? typed(st) : ['รีเลย์', CODE, q.cmd ? [6, 7] : [8, 9]]); lL(mine(st) ? pinOut(st, 13) : 0); sig(t * .4, q.cmd ? 1 : 0); pwr(t * .5, q.coil ? 1.1 : 0); F[0](t * .4, lit); F[1](t * .4, lit && st.side === 'no' ? 1 : 0); F[2](t * .4, lit && st.side === 'nc' ? 1 : 0); F[3](t * .3, lit); tr.visible = st.drive === 'module'; dd.visible = tr.visible && st.diode === 'yes'; if (was && !q.coil) off = 1; was = q.coil; off = Math.max(0, off - dt * 1.6); spark.set(i => [4.4 - 3 + Math.sin(i * 2.3 + t * 30) * .5, 1.4 + (i % 4) * .15, -1.2 + Math.cos(i * 1.7 + t * 24) * .6, q.spike > 5 && off > 0 ? 1.4 * off : 0]); const pn = dpin(8); smoke.set(i => { const u = (i / 18 + t * .5) % 1; return [pn[0] + (i % 3 - 1) * .2 + u * .4, pn[1] + u * 3, pn[2], q.burn || q.over && q.load ? (.6 + u) * 1.6 * (1 - u) : 0]; }); } };
}

const N = { out: 'off', side: 'no', drive: 'module', diode: 'yes', watt: 24, fault: 'none' };
export default {
  id: 'relay', title: 'รีเลย์และการขับโหลด', en: 'Relay and driving loads',
  view: { from: [3, 20, 27], at: [1.7, 1.9, -2], size: [29, 19] },
  state: { ...N, out: 'on' }, build,
  lab: { tasks: RELAY, io: () => ({}), use: ['side', 'watt'], set: { drive: 'module', diode: 'yes', fault: 'none' } },
  tick: go,
  live: st => { if (mine(st) && !st.sketch) return idle; const q = sw(st); return `<b>${q.burn ? 'ขาบอร์ดจ่ายกระแสเกิน' : q.load ? 'หลอดไฟติด' : 'หลอดไฟดับ'}</b><span>คอยล์${q.coil ? 'ดูด' : 'ปล่อย'} ต่อที่ ${st.side.toUpperCase()}</span>`; },
  live_: { code: st => codeBox('โค้ดในบอร์ด', CODE, sw(st).cmd ? [6, 7] : [8, 9]) },
  parts: [
    { id: 'coil', key: 1, name: 'คอยล์', en: 'Coil', at: [-.4, .9, .6], text: 'มีไฟแล้วเป็นแม่เหล็ก ใช้ราว 72 มิลลิแอมป์ เกินที่ขาบอร์ดจ่ายได้' },
    { id: 'arm', key: 1, name: 'แผ่นเหล็กขยับ', en: 'Armature', at: [.3, 1.1, .4], text: 'ถูกดูดลงแล้วสลับหน้าสัมผัส ได้ยินเสียงแต๊ก' },
    { id: 'no', key: 1, name: 'หน้าสัมผัส NO', en: 'Normally open', at: [1.8, 1.4, .3], text: 'ปกติเปิด ไฟไม่ผ่าน ผ่านเมื่อคอยล์ทำงาน ใช้มากที่สุด' },
    { id: 'nc', key: 1, name: 'หน้าสัมผัส NC', en: 'Normally closed', at: [1.8, 2.3, .3], text: 'ปกติปิด ไฟผ่านอยู่แล้ว ตัดเมื่อคอยล์ทำงาน' },
    { id: 'cover', name: 'ฝาครอบใส', en: 'Cover', text: 'ของจริงทึบสีน้ำเงิน' },
    { id: 'terminal', key: 1, name: 'ขั้วสกรู NO COM NC', short: 'ขั้วสกรู', en: 'Screw terminals', at: [.3, 1, 1.6], text: 'COM คือขากลาง ไฟเข้าที่นี่เสมอ' },
    { id: 'transistor', key: 1, name: 'ทรานซิสเตอร์', en: 'Transistor', at: [0, 1.1, 0], text: 'ขาบอร์ดส่งกระแสน้อย ๆ ไปเปิด ทรานซิสเตอร์จึงจ่ายกระแสมากให้คอยล์' },
    { id: 'diode', key: 1, name: 'ไดโอดกันแรงดันย้อน', short: 'ไดโอด', en: 'Flyback diode', at: [-.3, .1, .2], text: 'ปล่อยคอยล์แล้วเกิดแรงดันพุ่ง ไดโอดเปิดทางให้ไหลวน บอร์ดจึงไม่พัง' },
    { id: 'module', name: 'โมดูลรีเลย์', en: 'Relay module', text: 'รวมรีเลย์ ทรานซิสเตอร์ และไดโอดไว้แล้ว' },
    { id: 'lamp', key: 1, name: 'หลอดไฟ 12 โวลต์', en: '12 V lamp', at: [.6, 4.4, .4], text: 'โหลดตัวอย่าง ใช้ไฟ 12 โวลต์จึงปลอดภัยสำหรับฝึก' },
    { id: 'supply', key: 1, name: 'แบตเตอรี่ 12 โวลต์', en: '12 V supply', at: [-1, 2.5, 1], text: 'วงจรของโหลดแยกจากวงจรบอร์ด ไม่มีสายต่อถึงกัน' },
    { id: 'loadwire', name: 'สายฝั่งโหลด', en: 'Load wiring', text: 'ต้องหนาพอกับกระแส' },
    { id: 'screen', name: 'จอเทียบกระแส', en: 'Readout', text: 'ขาบอร์ดรับได้ 20 มิลลิแอมป์' },
    ...UNO.map(p => p.id === 'digital' ? { ...p, key: 1, name: 'ขา 8', at: [-2, 1.9, -3.6], text: 'สั่งรีเลย์ จ่ายได้ไม่เกิน 20 มิลลิแอมป์' } : p)
  ],
  overview: `<p class="lead">บอร์ดจ่ายไฟได้แค่พอเลี้ยงหลอด LED รีเลย์ทำให้ไฟน้อย ๆ ไปสั่งเปิดปิดไฟแรง ๆ ได้ โดยสองวงจรไม่ต่อถึงกัน</p>
  <h3>ทำงานอย่างไร</h3><ol><li>ขา 8 เป็น HIGH ทรานซิสเตอร์เปิด</li><li>คอยล์กลายเป็นแม่เหล็ก ดูดแผ่นเหล็ก</li><li>COM เปลี่ยนจากแตะ NC ไปแตะ NO</li></ol>
  <h3>NO หรือ NC</h3><p>อยากให้ดับเมื่อบอร์ดไม่ทำงาน ใช้ NO เช่นปั๊มน้ำ อยากให้ติดไว้ก่อน ใช้ NC เช่นไฟฉุกเฉิน</p>
  <h3>คำนวณกระแสโหลด</h3><p>กระแส = วัตต์ ÷ โวลต์ หลอด 24 วัตต์ ที่ 12 โวลต์ ใช้ 24 ÷ 12 = 2 แอมป์ รีเลย์ตัวนี้รับได้ 10 แอมป์</p>
  <div class="danger"><b>อันตรายถึงชีวิต</b> บทนี้ใช้ไฟ 12 โวลต์เท่านั้น ห้ามนักเรียนต่อไฟบ้าน 220 โวลต์กับรีเลย์เอง ขั้วสกรูเปลือยแตะแล้วเสียชีวิตได้ งานไฟบ้านต้องทำโดยช่างไฟฟ้า ตัดไฟก่อน และอยู่ในกล่องปิดมิดชิด</div>`,
  steps: [
    { title: 'ก่อนสั่ง', text: 'COM แตะ NC หลอดที่ต่อ NO ยังดับ', set: { ...N }, focus: 'nc' },
    { title: 'ขา 8 เป็น HIGH', text: 'กระแส 2 มิลลิแอมป์ไปเปิดทรานซิสเตอร์', set: { ...N, out: 'on' }, focus: 'transistor' },
    { title: 'คอยล์ดูดแผ่นเหล็ก', text: 'COM ย้ายไปแตะ NO หลอดติด', set: { ...N, out: 'on' }, focus: 'arm' },
    { title: 'ปล่อยคอยล์', text: 'ไดโอดรับแรงดันย้อนไว้', set: { ...N }, focus: 'diode' },
    { title: 'ถ้าต่อขาบอร์ดตรง ๆ', text: 'คอยล์ดึง 72 มิลลิแอมป์ ขาไหม้', set: { ...N, out: 'on', drive: 'direct' }, focus: 'digital' }
  ],
  controls: [
    { type: 'seg', key: 'out', label: 'สั่งขา 8', options: [['off', 'LOW'], ['on', 'HIGH']] },
    { type: 'html', live: 'code' },
    { type: 'seg', key: 'side', label: 'ต่อหลอดที่', options: [['no', 'NO'], ['nc', 'NC']] },
    { type: 'range', key: 'watt', label: 'กำลังของหลอด', min: 6, max: 144, step: 6, fmt: v => v + ' วัตต์' },
    { type: 'seg', key: 'drive', label: 'วิธีขับคอยล์', options: [['module', 'ผ่านทรานซิสเตอร์'], ['direct', 'ต่อขาตรง']] },
    { type: 'seg', key: 'diode', label: 'ไดโอด', options: [['yes', 'มี'], ['no', 'ไม่มี']] },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['weld', 'หน้าสัมผัสติด'], ['coil', 'คอยล์ขาด']] }
  ],
  readout: st => { const q = sw(st); return { big: [q.load ? 'ติด' : 'ดับ', 'หลอดไฟ'], rows: [['กระแสโหลด', `${st.watt} ÷ 12 = ${q.amp.toFixed(1)} A`], ['พิกัดหน้าสัมผัส', '10 A'], ['ขา 8 จ่าย', q.pin + ' mA'], ['แรงดันย้อน', q.spike + ' V']], note: q.burn ? '<b>ขาบอร์ดจะพัง</b> คอยล์ใช้ 72 มิลลิแอมป์ ขารับได้ 20 ต้องมีทรานซิสเตอร์' : q.over ? '<b>กระแสเกิน 10 แอมป์</b> หน้าสัมผัสร้อนและเชื่อมติด ลดโหลดหรือใช้รีเลย์ใหญ่ขึ้น' : FAULTS[st.fault] || (st.diode === 'no' ? '<b>ไม่มีไดโอด</b> ปล่อยคอยล์แล้วแรงดันพุ่ง บอร์ดรีเซ็ตหรือเสีย' : 'โมดูลบางรุ่นสั่งกลับด้าน LOW คือทำงาน อ่านที่แผ่นวงจรก่อน'), warn: q.burn || q.over || st.fault !== 'none' || st.diode === 'no' }; },
  quiz: [
    { q: 'ต่อหลอดที่ NO เมื่อขา 8 เป็น LOW หลอดจะเป็นอย่างไร', c: ['ติด', 'ดับ', 'กะพริบ', 'ขาด'], a: 1, why: 'NO ปกติเปิดวงจร ต้องให้คอยล์ทำงานก่อน' },
    { q: 'ทำไมต่อคอยล์กับขาบอร์ดตรง ๆ ไม่ได้', c: ['ใช้กระแสเกินที่ขาจ่ายได้', 'แรงดันต่ำไป', 'สายสั้น', 'ไม่มีเสียง'], a: 0, why: '72 มิลลิแอมป์ เทียบกับ 20 มิลลิแอมป์' },
    { q: 'ไดโอดคร่อมคอยล์มีไว้ทำอะไร', c: ['ให้ไฟสว่างขึ้น', 'กันแรงดันย้อนตอนปล่อยคอยล์', 'วัดกระแส', 'เปลี่ยนไฟสลับ'], a: 1, why: 'คอยล์คายพลังงานเป็นแรงดันพุ่ง' },
    { q: 'หลอด 60 วัตต์ ที่ 12 โวลต์ ใช้กระแสเท่าใด', c: ['0.2 แอมป์', '5 แอมป์', '48 แอมป์', '720 แอมป์'], a: 1, why: '60 ÷ 12 = 5' },
    { q: 'สั่ง LOW แล้วโหลดยังติดอยู่ ได้ยินเสียงคอยล์ปล่อยปกติ สาเหตุคืออะไร', c: ['หน้าสัมผัสเชื่อมติด', 'คอยล์ขาด', 'USB หลวม', 'โค้ดยาวไป'], a: 0, why: 'คอยล์ปล่อยแล้วแต่หน้าสัมผัสไม่แยก' }
  ]
};
