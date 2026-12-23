import { THREE, D, add, many, group, mat, clear, box, cyl, poly, slab, rbox, rect, ring, lathe, curve, tube, fanBlades, bolts, dots, glow, paint, clamp, mix } from '../kit.js';
import { ds, metals, bearing, makeChain } from './engine-kit.js';
import { makeDial, ease, around } from './chassis-kit.js';
import { half, stream, screen, bars } from './show-kit.js';

const H = Math.PI / 2;
/** ไดชาร์จจ่ายได้ แบตเตอรี่รับหรือจ่าย และแรงดัน; load = แอมป์ที่อุปกรณ์ใช้ */
export function charge(st) {
  const load = 8 + (st.lamp === 'on' ? 12 : 0) + (st.fan === 'on' ? 22 : 0), rpm = st.rpm * 2.5, dead = { belt: .25, brush: 0, diode: .45, cell: 1 }[st.fault] ?? 1, max = st.rpm < 300 ? 0 : 100 * (1 - Math.exp(-(rpm - 900) / 2200)) * dead, want = load + (100 - st.soc) * .35;
  const out = clamp(want, 0, Math.max(0, max)), bat = out - load, rest = (st.fault === 'cell' ? 10.2 : 11.9 + st.soc * .008), v = bat >= 0 && out > 1 ? 14.2 : rest + bat * .018;
  return { load, rpm, max: Math.max(0, max), out, bat, v, ripple: st.fault === 'diode', lamp: out < load * .5 };
}
const FAULTS = { belt: '<b>สายพานหย่อนหรือลื่น</b> มีเสียงเอี๊ยด ไดชาร์จหมุนไม่เต็มรอบ ตั้งความตึงหรือเปลี่ยนสายพาน', brush: '<b>แปรงถ่านหมด</b> ไฟเข้าโรเตอร์ไม่ได้ ไม่เป็นแม่เหล็ก จึงไม่ผลิตไฟเลย เปลี่ยนชุดแปรงถ่าน', diode: '<b>ไดโอดขาด</b> ไฟไม่ครบทุกคลื่น ชาร์จได้น้อยและไฟกระเพื่อม แบตเตอรี่หมดตอนจอด', cell: '<b>แบตเตอรี่เซลล์เสียหนึ่งช่อง</b> เหลือราว 10.5 โวลต์ สตาร์ตไม่ไหวแม้ชาร์จแล้ว ต้องเปลี่ยน' };

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu, cut, copper, hole, bronze } = metals(), cast = ds(0xb4bcc5, 'cast');
  // ไดชาร์จผ่าครึ่ง แกนนอน
  const AX = [2.2, 1.6], al = group(root, { at: [AX[0], AX[1], 0], rot: [0, 0, -H] }), rot = group(al); for (const s of [-1, 1]) half(al, [[.6, s * 2.6], [2.4, s * 2.5], [3, s * 1.8], [3, s * 1.05], [2.8, s * 1.05], [2.8, s * 1.7], [2.3, s * 2.25], [.6, s * 2.35]].map(p => p), cast, { part: 'case' });
  half(al, [[2.05, -1.02], [2.82, -1.02], [2.82, 1.02], [2.05, 1.02]], ds(0x6d747e, 'steel'), { part: 'stator', cut: mat(0x8e98a3, 'cut') }); many(al, new THREE.TorusGeometry(.36, .1, 8, 18, Math.PI), copper, Array.from({ length: 17 }, (_, i) => { const a = Math.PI + (i + .5) / 17 * Math.PI; return [2.42 * Math.cos(a), 1.02, 2.42 * Math.sin(a), 0, -a + H, 0]; }), { part: 'coils' }); many(al, new THREE.TorusGeometry(.36, .1, 8, 18, Math.PI), copper, Array.from({ length: 17 }, (_, i) => { const a = Math.PI + (i + .5) / 17 * Math.PI; return [2.42 * Math.cos(a), -1.02, 2.42 * Math.sin(a), Math.PI, a - H, 0]; }), { part: 'coils' });
  add(rot, cyl(.24, 7.4), steel, { part: 'shaft' }); const claw = (s, c) => { const g = group(rot, { rot: s < 0 ? [Math.PI, 0, 0] : [0, 0, 0], part: 'rotor' }); add(g, cyl(1.5, .3), c, { at: [0, -.95, 0] }); many(g, slab(poly([[-.5, -1.1], [.5, -1.1], [.2, .85], [-.2, .85]]), .34, .17), c, Array.from({ length: 6 }, (_, i) => { const a = (i + (s < 0 ? .5 : 0)) / 6 * Math.PI * 2; return [1.72 * Math.sin(a), 0, 1.72 * Math.cos(a), 0, a, 0]; })); return c; };
  const north = new THREE.MeshStandardMaterial({ color: 0xc9544a, metalness: .5, roughness: .4 }), south = new THREE.MeshStandardMaterial({ color: 0x4a7fc9, metalness: .5, roughness: .4 }); claw(1, north); claw(-1, south); add(rot, cyl(1.25, 1.5), copper, { part: 'rotor' }); for (const [y, s] of [[-1.35, 1], [1.35, -1]]) add(rot, fanBlades(1.75, 11), mat(0xc3cad1, 'steel', { side: THREE.DoubleSide }), { at: [0, y, 0], rot: [H, 0, 0], part: 'fan' });
  for (const y of [-2.75, -3.05]) add(rot, cyl(.42, .2), bronze, { at: [0, y, 0], part: 'slip' }); for (const y of [2.45, -2.35]) { const b = bearing(al, [0, y, 0], 1.05, 'bearing'); b.rotation.x = H; }
  const pulley = group(rot, { at: [0, 3.35, 0], part: 'pulley' }); add(pulley, lathe([[.24, -.45], [1.15, -.45], [1.2, -.38], ...Array.from({ length: 5 }, (_, i) => [[1.02, -.3 + i * .15], [1.12, -.23 + i * .15]]).flat(), [1.2, .42], [1.15, .5], [.24, .5]]), forged); bolts(pulley, [[0, .5, 0]], .26); add(pulley, box(.12, .04, .9), mat(0xffd34a), { at: [0, .52, .62], hull: false });
  // แปรงถ่าน เรกูเลเตอร์ ไดโอด
  const rg = group(root, { at: [AX[0] - 2.9, AX[1] + 1.05, .1], part: 'regulator' }); add(rg, rbox(1.2, .75, .7, .1), black, { at: [0, .3, 0] }); add(rg, box(1, .1, .5), mat(0x2c8f54, 'gloss'), { at: [0, .72, 0] }); const br = [-.15, .15].map(x => { const g = group(rg, { at: [x, 0, 0], part: 'brush' }); add(g, box(.18, .62, .3), mat(0x2f3238, 'cast'), { at: [0, -.28, 0] }); add(g, box(.03, .03, .3), copper, { at: [0, .05, 0] }); return g; });
  const rc = group(root, { at: [AX[0] - 2.95, AX[1] - 1.55, .15], part: 'diode' }); add(rc, slab(poly([[-.75, -.8], [.75, -.8], [.75, .8], [-.75, .8]]), .14, 0), alu); many(rc, cyl(.17, .2), steel, [0, 1, 2, 3, 4, 5].map(i => [-.42 + i % 3 * .42, i < 3 ? .35 : -.35, .08, H, 0, 0])); const dl = Array.from({ length: 6 }, (_, i) => add(rc, cyl(.1, .06), new THREE.MeshStandardMaterial({ color: 0x333a44, emissive: 0xffa02c, emissiveIntensity: 0 }), { at: [-.42 + i % 3 * .42, i < 3 ? .35 : -.35, .2], rot: [H, 0, 0], hull: false }));
  // สายพานและพูลเลย์เครื่อง
  const bx = AX[0] + 3.35, bg = group(root, { at: [bx, 0, 0], rot: [0, H, 0] }), cp = group(bg, { at: [0, -3.4, 0], part: 'crank' }); add(cp, lathe([[.3, -.42], [1.85, -.42], [1.9, -.34], ...Array.from({ length: 5 }, (_, i) => [[1.72, -.28 + i * .14], [1.82, -.21 + i * .14]]).flat(), [1.9, .4], [1.4, .42], [1.3, .2], [.6, .2], [.5, .5], [.3, .5]]), forged, { rot: [H, 0, 0] }); bolts(cp, [[0, 0, .45, H]], .3); add(cp, box(.16, 1, .04), mat(0xffd34a), { at: [0, 1.1, .3], hull: false }); const run2 = makeChain(bg, [[0, -3.4, 1.88], [0, AX[1], 1.16]], { gap: .16, size: [.17, .1, .74], part: 'belt', m: mat(0x24262b, 'rubber') });
  // แบตเตอรี่ผ่าให้เห็นแผ่น
  const bt = group(root, { at: [-7.4, -2.1, 0], part: 'battery' }); add(bt, slab(rect(5.2, 3.2, .16), 2.3, 1.1), clear(0xd8e2ea, .28, { side: THREE.DoubleSide })); add(bt, slab(rect(5.36, .3, .06), 2.5, 1.2), black, { at: [0, 1.6, 0] }); add(bt, slab(rect(5.36, .2, .06), 2.5, 1.2), black, { at: [0, -1.6, 0] }); for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) add(bt, box(.045, 2.3, 1.7), mat(j % 2 ? 0x7a4a36 : 0x8d96a1, 'cast'), { at: [-2.5 + i * .86 + j * .105, -.25, 0], hull: false, part: 'plates' }); for (let i = 1; i < 6; i++) add(bt, box(.05, 3, 2.1), clear(0xf4f7fa, .5), { at: [-2.6 + i * .86 - .03, 0, 0] }); many(bt, box(.62, .12, .2), forged, Array.from({ length: 6 }, (_, i) => [-2.18 + i * .86, 1.02, .5]), { part: 'plates' });
  const acid = add(bt, box(5, 1, 2.05, .02), clear(0x9fd8c0, .32), { part: 'acid' }), bad = add(bt, box(.8, 2.6, 2.1, .02), clear(0x7a3a2a, .5), { at: [-2.18 + .86 * 3, -.2, 0], hull: false, part: 'acid' }); for (const [x, c] of [[-2, 0xd8402c], [2, 0x23272f]]) { add(bt, cyl(.24, .5), forged, { at: [x, 1.98, .3], part: 'post' }); add(bt, ring(.42, .24, .26), mat(c, 'gloss'), { at: [x, 2, .3], rot: [H, 0, 0], part: 'post' }); } many(bt, cyl(.2, .1), mat(0xf0c02e, 'plastic'), Array.from({ length: 6 }, (_, i) => [-2.18 + i * .86, 1.8, -.5]));
  // โหลดไฟหน้าและพัดลม
  const ld = group(root, { at: [-7.6, 4, 0], part: 'load' }); add(ld, slab(rect(5, 3, .2), .3, -.5), mat(0x21475c, 'powder')); half(ld, [[.3, -.6], [.95, .35], [1.05, .35], [1.05, .45], [.85, .4], [.2, -.5]], ds(0xe8edf2, 'steel'), { at: [-1.3, .1, .1], rot: [H, 0, 0] }); add(ld, new THREE.CircleGeometry(1, 36), clear(0xffffff, .3), { at: [-1.3, .1, .55], hull: false }); const hl = glow(0xfff0b0); hl.position.set(-1.3, .1, .6); ld.add(hl); const fn = group(ld, { at: [1.3, .1, 0] }); add(ld, ring(1.12, 1, .5), black, { at: [1.3, .1, 0] }); add(fn, fanBlades(1, 6), mat(0x3f86cf, 'plastic', { side: THREE.DoubleSide })); add(fn, cyl(.3, .3), black, { rot: [H, 0, 0] });
  // สายไฟ
  const pos = curve([[AX[0] - 3.5, AX[1] - 1.4, .3], [-2.6, .6, 1], [-4.6, 1.4, 1.2], [-8.4, 1.4, 1], [-9.4, .3, .5]]), lp = curve([[-9.4, .3, .5], [-10.4, 1.2, .6], [-10.6, 3.2, .4], [-9.8, 3.6, .1]]), ng = curve([[-5.4, .2, .3], [-4.4, -.2, .6], [-3.4, -2.6, .7], [-1.6, -3.6, .6], [.6, -3.2, .5], [1.4, -1.5, .3]]); for (const [c, m] of [[pos, 0xd8402c], [lp, 0xd8402c], [ng, 0x23272f]]) add(root, tube(c, .12, 70), mat(m, 'rubber'), { part: 'wire' });
  const Z = c => c.getPoints(40).map(v => [v.x, v.y, v.z + .12]), f1 = stream(root, Z(pos), 14, .12, 0xffe04a), f2 = stream(root, Z(lp), 8, .12, 0xffe04a);
  const dial = makeDial(root, { at: [-2.6, 5.4, 0], k: 1.45, title: 'แรงดัน|โวลต์', lo: 8, hi: 16, marks: [8, 10, 12, 14, 16], bands: [[8, 11.8, '#e0452c'], [11.8, 13.2, '#e0a02c'], [13.2, 14.8, '#35b06a'], [14.8, 16, '#e0452c']] }); const warn = add(root, cyl(.4, .16), new THREE.MeshStandardMaterial({ color: 0x5a1c18, emissive: 0xff2a1a, emissiveIntensity: 0 }), { at: [-.3, 4.6, 0], rot: [H, 0, 0], part: 'warn' }); add(root, ring(.52, .4, .3), black, { at: [-.3, 4.6, -.05], part: 'warn' });
  const flux = [-1, 1].map(s => add(root, new THREE.TorusGeometry(2.55, .03, 6, 60), new THREE.MeshBasicMaterial({ color: 0x58b8f0, transparent: true, opacity: 0 }), { at: [AX[0], AX[1], .2], hull: false })); void flux;
  let a = 0, t = 0, v = 12;
  return {
    update(dt) {
      const c = charge(st), run = st.playing ? dt : 0, w = st.rpm / 6000 * 9; a += run * w; t += run; cp.rotation.z = -a; run2(st.fault === 'belt' ? a * 1.88 * .5 : a * 1.88); rot.rotation.y = -a * 1.62 * (st.fault === 'belt' ? .35 : 1); v = ease(v, c.v + (c.ripple ? Math.sin(t * 40) * .25 : 0), dt, 8); dial(v);
      const on = c.out > .5, ex = st.fault === 'brush' ? 0 : .7; for (const m of [north, south]) { m.emissive.copy(m.color); m.emissiveIntensity = on ? .35 * ex : 0; } dl.forEach((d, i) => { const dead = st.fault === 'diode' && i % 3 === 1; d.material.emissiveIntensity = on && !dead && Math.sin(a * 6 + i % 3 * 2.1 + (i > 2 ? Math.PI : 0)) > 0 ? 1.8 : 0; }); br.forEach(b => { b.position.y = st.fault === 'brush' ? .22 : 0; b.scale.y = st.fault === 'brush' ? .5 : 1; });
      f1(c.bat >= 0 || c.out > 1 ? t * .5 : 0, on ? 1 : 0); f2(t * .5, 1); hl.scale.setScalar(st.lamp === 'on' ? 1.4 + (c.v - 9) * .35 : .01); fn.rotation.z -= run * (st.fan === 'on' ? 9 : 0); warn.material.emissiveIntensity = c.lamp ? 1.6 : 0; acid.scale.y = 2.7; acid.position.y = -.2; acid.material.opacity = .16 + st.soc * .003; bad.visible = st.fault === 'cell';
    }
  };
}

const N = { rpm: 2000, soc: 80, lamp: 'on', fan: 'off', fault: 'none' };
export default {
  id: 'charging', title: 'แบตเตอรี่และไดชาร์จ', en: 'Battery and alternator',
  view: { from: [7, 6, 32], at: [-2, .8, 0], size: [23.4, 13.4], turn: 55 },
  state: { ...N }, build,
  tick(st, dt) { if (st.playing) st.soc = clamp(st.soc + charge(st).bat * dt * .012, 5, 100); },
  live: st => { const c = charge(st); return `<b>${c.v.toFixed(1)} โวลต์ ${c.bat >= .5 ? 'กำลังชาร์จ' : c.bat < -.5 ? 'แบตเตอรี่จ่ายไฟ' : 'พอดีกับที่ใช้'}</b><span>ผลิต ${c.out.toFixed(0)} ใช้ ${c.load} แอมป์</span>`; },
  parts: [
    { id: 'battery', key: 1, name: 'แบตเตอรี่', en: 'Lead-acid battery', at: [-1, .4, 1.2], text: 'เก็บไฟไว้สตาร์ต มี 6 เซลล์ เซลล์ละราว 2.1 โวลต์ รวม 12.6' },
    { id: 'plates', key: 1, name: 'แผ่นธาตุ', en: 'Lead plates', at: [.8, -.5, 1], text: 'แผ่นบวกสีน้ำตาลสลับแผ่นลบสีเทา ปล่อยไฟหมดบ่อย ๆ แผ่นจะเสื่อม' },
    { id: 'acid', name: 'น้ำกรดแบตเตอรี่', en: 'Electrolyte', text: 'กรดซัลฟิวริกเจือจาง กัดผิวและผ้า เติมเฉพาะน้ำกลั่น' },
    { id: 'post', key: 1, name: 'ขั้วแบตเตอรี่', en: 'Terminals', at: [-2, 2.3, .4], text: 'แดงบวก ดำลบ ถอดลบก่อน ใส่บวกก่อน ขี้เกลือขึ้นแล้วไฟเดินไม่ดี' },
    { id: 'pulley', key: 1, still: 1, name: 'พูลเลย์ไดชาร์จ', en: 'Pulley', at: [1, .2, .6], text: 'เล็กกว่าพูลเลย์เครื่อง ไดชาร์จจึงหมุนเร็วกว่าเครื่องราว 2.5 เท่า' },
    { id: 'belt', key: 1, name: 'สายพาน', en: 'Drive belt', at: [-1.6, -1.2, .3], text: 'แตกลายงาหรือหย่อนต้องเปลี่ยน' },
    { id: 'crank', name: 'พูลเลย์เครื่อง', en: 'Crank pulley', text: 'ติดกับเพลาข้อเหวี่ยง' },
    { id: 'rotor', key: 1, still: 2, name: 'โรเตอร์', en: 'Claw-pole rotor', at: [.6, .5, 1.9], text: 'แม่เหล็กไฟฟ้าหมุนได้ สีแดงขั้วเหนือ สีน้ำเงินขั้วใต้ สลับกัน 12 ขั้ว' },
    { id: 'stator', key: 1, name: 'สเตเตอร์', en: 'Stator core', at: [-2.4, .3, .1], text: 'แกนเหล็กอยู่กับที่ ล้อมรอบโรเตอร์' },
    { id: 'coils', key: 1, name: 'ขดลวดสเตเตอร์', en: 'Stator windings', at: [-2.4, 1.3, -.1], text: 'ขั้วแม่เหล็กวิ่งผ่านแล้วเกิดไฟสลับสามเฟส' },
    { id: 'shaft', name: 'เพลา', en: 'Shaft', text: 'รอบสูงได้เกิน 15,000 รอบต่อนาที' },
    { id: 'fan', name: 'พัดลมใน', en: 'Cooling fan', text: 'ไดชาร์จร้อนมาก ต้องมีลมผ่านตลอด' },
    { id: 'slip', name: 'สลิปริง', en: 'Slip rings', text: 'วงแหวนทองแดง รับไฟจากแปรงถ่านเข้าโรเตอร์ขณะหมุน' },
    { id: 'brush', key: 1, name: 'แปรงถ่าน', en: 'Brushes', at: [-.1, -.3, .2], text: 'สึกตามอายุ หมดแล้วไดชาร์จหยุดผลิต' },
    { id: 'regulator', key: 1, name: 'เรกูเลเตอร์', en: 'Voltage regulator', at: [-.3, .7, .3], text: 'คุมแรงดันราว 13.8–14.5 โวลต์ โดยปรับไฟที่เข้าโรเตอร์' },
    { id: 'diode', key: 1, name: 'ชุดไดโอด', en: 'Rectifier', at: [-.5, -.5, .2], text: 'ไดโอด 6 ตัวเปลี่ยนไฟสลับเป็นไฟตรง' },
    { id: 'bearing', name: 'ลูกปืน', en: 'Bearings', text: 'เสียแล้วมีเสียงหอน' },
    { id: 'case', name: 'เสื้อไดชาร์จ', en: 'Housing', text: 'อะลูมิเนียม ช่วยระบายความร้อน' },
    { id: 'load', key: 1, name: 'อุปกรณ์ไฟฟ้า', en: 'Electrical loads', at: [-1.6, 1, .1], text: 'ไฟหน้าและพัดลม ลองเปิดแล้วดูว่าไดชาร์จผลิตเพิ่ม' },
    { id: 'wire', name: 'สายไฟหลัก', en: 'Main cables', text: 'เส้นใหญ่เพราะกระแสสูง' },
    { id: 'gauge', name: 'โวลต์มิเตอร์', en: 'Voltmeter', text: 'ช่างวัดที่ขั้วแบตเตอรี่ ทั้งตอนดับและตอนติดเครื่อง' },
    { id: 'warn', key: 1, name: 'ไฟเตือนชาร์จ', en: 'Charge lamp', at: [-.1, 4.8, .1], text: 'ติดค้างขณะเครื่องเดิน แปลว่าไม่ชาร์จ ขับต่อได้ไม่นาน' }
  ],
  overview: `<p class="lead">แบตเตอรี่มีไว้สตาร์ต หลังจากนั้นไดชาร์จเป็นคนเลี้ยงไฟทั้งคันและเติมไฟคืนแบตเตอรี่</p>
  <h3>ไดชาร์จผลิตไฟอย่างไร</h3><ol><li>ไฟน้อย ๆ ผ่านแปรงถ่านเข้าโรเตอร์ โรเตอร์เป็นแม่เหล็ก</li><li>สายพานหมุนโรเตอร์</li><li>ขดลวดรอบ ๆ เกิดไฟสลับ</li><li>ไดโอดเปลี่ยนเป็นไฟตรง</li></ol>
  <h3>ค่าที่ช่างต้องจำ</h3><table><thead><tr><th>สภาพ</th><th>แรงดันที่ขั้ว</th></tr></thead><tbody><tr><td>ดับเครื่อง ไฟเต็ม</td><td>12.6 โวลต์</td></tr><tr><td>ดับเครื่อง ไฟอ่อน</td><td>ต่ำกว่า 12.2</td></tr><tr><td>ติดเครื่อง</td><td>13.8–14.5</td></tr></tbody></table>
  <div class="danger"><b>อันตราย แบตเตอรี่ระเบิดได้</b> ขณะชาร์จมีก๊าซไฮโดรเจน ห้ามมีเปลวไฟหรือประกายไฟ สวมแว่นและถุงมือ กรดโดนตาให้ล้างน้ำสะอาดอย่างน้อย 15 นาทีแล้วไปโรงพยาบาล ห้ามวางเครื่องมือพาดสองขั้ว ห้ามถอดขั้วขณะเครื่องติด</div>`,
  steps: [
    { title: 'ก่อนสตาร์ต', text: 'ไฟทั้งหมดมาจากแบตเตอรี่', set: { ...N, rpm: 0 }, focus: 'battery' },
    { title: 'สายพานหมุนไดชาร์จ', text: 'เครื่องติดแล้ว พูลเลย์เล็กหมุนเร็วกว่าเครื่อง', set: { ...N }, focus: 'belt' },
    { title: 'แม่เหล็กหมุน', text: 'ขั้วเหนือและใต้วิ่งผ่านขดลวดสลับกัน', set: { ...N }, focus: 'rotor' },
    { title: 'เปลี่ยนเป็นไฟตรง', text: 'ไดโอดให้ไฟผ่านทางเดียว', set: { ...N }, focus: 'diode' },
    { title: 'ชาร์จแบตเตอรี่', text: 'ผลิตเกินที่ใช้ ส่วนเกินไหลเข้าแบตเตอรี่', set: { ...N, soc: 50, rpm: 3000 }, focus: 'plates' }
  ],
  controls: [
    { type: 'range', key: 'rpm', label: 'รอบเครื่อง', min: 0, max: 6000, step: 100, fmt: v => +v ? (+v).toLocaleString() + ' รอบ/นาที' : 'ดับเครื่อง' },
    { type: 'range', key: 'soc', label: 'ไฟในแบตเตอรี่', min: 5, max: 100, step: 1, fmt: v => (+v).toFixed(0) + '%' },
    { type: 'seg', key: 'lamp', label: 'ไฟหน้า', options: [['on', 'เปิด'], ['off', 'ปิด']] },
    { type: 'seg', key: 'fan', label: 'พัดลมแอร์', options: [['on', 'เปิด'], ['off', 'ปิด']] },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['belt', 'สายพานลื่น'], ['brush', 'แปรงถ่านหมด'], ['diode', 'ไดโอดขาด'], ['cell', 'เซลล์แบตเสีย']] }
  ],
  readout: st => { const c = charge(st); return { big: [c.v.toFixed(1) + ' V', c.v > 13.5 ? 'ชาร์จปกติ' : c.v > 12.2 ? 'ยังไม่ชาร์จ' : 'ไฟอ่อน'], rows: [['ไดชาร์จหมุน', c.rpm.toLocaleString() + ' รอบ/นาที'], ['ไดชาร์จจ่าย', c.out.toFixed(0) + ' A'], ['อุปกรณ์ใช้', c.load + ' A'], ['เข้าแบตเตอรี่', (c.bat > 0 ? '+' : '') + c.bat.toFixed(0) + ' A']], note: FAULTS[st.fault] || (c.bat < 0 && st.rpm > 0 ? 'รอบต่ำแต่ใช้ไฟมาก แบตเตอรี่ต้องช่วยจ่าย เร่งรอบขึ้นแล้วจะกลับมาชาร์จ' : 'วัดตอนดับเครื่องและตอนติดเครื่อง เทียบกันแล้วรู้ว่าเสียที่แบตเตอรี่หรือไดชาร์จ'), warn: st.fault !== 'none' || c.lamp }; },
  quiz: [
    { q: 'ติดเครื่องแล้ววัดที่ขั้วแบตเตอรี่ได้ 12.1 โวลต์ แปลว่าอะไร', c: ['ชาร์จปกติ', 'ไดชาร์จไม่จ่ายไฟ', 'ไฟเกิน', 'แบตเตอรี่ใหม่'], a: 1, why: 'ปกติต้องได้ราว 13.8–14.5 โวลต์' },
    { q: 'ถอดแบตเตอรี่ต้องถอดขั้วใดก่อน', c: ['บวก', 'ลบ', 'พร้อมกัน', 'ขั้วใดก็ได้'], a: 1, why: 'ถอดลบก่อน ประแจพลาดโดนตัวถังจะไม่ลัดวงจร' },
    { q: 'ไดโอดในไดชาร์จทำหน้าที่อะไร', c: ['เก็บไฟ', 'เปลี่ยนไฟสลับเป็นไฟตรง', 'หมุนพูลเลย์', 'ระบายความร้อน'], a: 1, why: 'แบตเตอรี่รับได้เฉพาะไฟตรง' },
    { q: 'แบตเตอรี่ 12 โวลต์มีกี่เซลล์', c: ['2', '4', '6', '12'], a: 2, why: '6 × 2.1 = 12.6 โวลต์' },
    { q: 'ทำไมห้ามจุดไฟใกล้แบตเตอรี่ที่กำลังชาร์จ', c: ['มีก๊าซไฮโดรเจนติดไฟได้', 'ไฟจะดับ', 'แบตเตอรี่จะเย็น', 'ไม่มีเหตุผล'], a: 0, why: 'ไฮโดรเจนผสมอากาศแล้วระเบิด กรดกระเด็น' }
  ]
};
