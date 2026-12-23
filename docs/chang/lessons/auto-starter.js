import { THREE, D, add, many, group, mat, box, cyl, poly, slab, rbox, ring, gear, coil, lathe, curve, tube, bolts, dots, glow, clamp, mix } from '../kit.js';
import { ds, metals, bearing } from './engine-kit.js';
import { makeDial, ease, around } from './chassis-kit.js';
import { half, stream } from './show-kit.js';

const H = Math.PI / 2, PIN = 10, RINGT = 120;
/** กระแส แรงดัน และผลของการบิดกุญแจ; x = ระยะเฟืองยื่น 0–1 */
export function crank(st) {
  const on = st.key === 'start', has = { none: 1, batt: .55, relay: 0, brush: 1, clutch: 1 }[st.fault], pull = on && has > .3 ? 1 : 0, spin = pull && st.x > .92 && st.fault !== 'brush', cold = st.temp === 'cold' ? 1.45 : 1;
  const amp = spin ? 160 * cold * (st.fault === 'batt' ? .6 : 1) * (st.fault === 'clutch' ? .35 : 1) : pull ? 35 : on && st.fault !== 'relay' ? 8 : 0, v = 12.6 - amp * .012 - (st.fault === 'batt' ? 2.4 : 0), motor = spin ? 2600 / cold * has * (st.fault === 'clutch' ? 1.7 : 1) : 0;
  return { pull, spin, amp, v, motor, engine: st.fault === 'clutch' ? 0 : motor * PIN / RINGT, click: pull && !spin && st.fault === 'brush' };
}
const FAULTS = { batt: '<b>แบตเตอรี่อ่อน</b> หมุนช้า เสียงครืดช้า ๆ หรือดังแชะรัว ๆ วัดแรงดันขณะสตาร์ต ถ้าต่ำกว่า 9.6 โวลต์ให้ชาร์จหรือเปลี่ยน', relay: '<b>ไฟไม่เข้าโซลินอยด์</b> บิดแล้วเงียบสนิท ตรวจรีเลย์ ฟิวส์ สวิตช์คลัตช์หรือสวิตช์เกียร์ว่าง', brush: '<b>แปรงถ่านหมด</b> ดังแชะครั้งเดียวแล้วเงียบ เฟืองยื่นแต่มอเตอร์ไม่หมุน', clutch: '<b>คลัตช์ทางเดียวลื่น</b> มอเตอร์หมุนเสียงวี้ดแต่เครื่องไม่หมุน เปลี่ยนชุดเฟืองสตาร์ต' };

function build(root, st) {
  const { steel, forged, brass, black, alu, cut, copper, hole, bronze } = metals(), body = ds(0x3a4654, 'paint'), nose = ds(0xb4bcc5, 'cast'), Y = -.6, ax = group(root, { at: [0, Y, 0], rot: [0, 0, -H] });   // แกน y ของ ax ชี้ไปทางขวา
  half(ax, [[1.72, -4.6], [1.95, -4.6], [1.95, 1.7], [1.72, 1.7]], body, { part: 'yoke' }); half(ax, [[.35, -5.15], [1.6, -5.1], [1.95, -4.75], [1.95, -4.6], [1.6, -4.6], [1.5, -4.85], [.35, -4.9]], nose, { part: 'end' }); half(ax, [[.4, 1.7], [1.95, 1.7], [1.95, 2.2], [1.6, 2.7], [1.45, 3.4], [1.25, 3.4], [1.4, 2.6], [1.7, 2.05], [1.7, 1.95], [.4, 1.95]], nose, { part: 'nose' }); add(root, slab(poly([[3.35, Y - 1.35], [6.4, Y - 1.35], [6.7, Y - 1], [6.7, Y - .3], [6.2, Y - .3], [6.2, Y - .85], [3.35, Y - .95]]), 1.7, 0), [cut, alu], { part: 'nose' }); bearing(root, [6.45, Y, 0], .6, 'nose').rotation.y = H;
  half(ax, [[1.18, -3.1], [1.7, -3.1], [1.7, .9], [1.18, .9]], ds(0x8b5a3a, 'cast'), { part: 'magnet', cut: mat(0xa8683c, 'cut') });
  // อาร์เมเจอร์
  const arm = group(ax), am = mat(0x727b87, 'steel'); add(arm, cyl(.2, 11.8), steel, { at: [0, .8, 0], part: 'shaft' }); add(arm, gear(1.03, 16, 3.6, .2, .07), am, { at: [0, -1.1, 0], rot: [H, 0, 0], part: 'armature' }); many(arm, box(.12, 3.9, .16), copper, Array.from({ length: 16 }, (_, i) => { const a = (i + .5) / 16 * Math.PI * 2; return [1.02 * Math.cos(a), -1.1, 1.02 * Math.sin(a), 0, -a, 0]; }), { hull: false, part: 'armature' }); for (const y of [.95, -3.1]) add(arm, lathe([[.3, -.2], [.95, -.15], [1, 0], [.95, .15], [.3, .25]]), copper, { at: [0, y, 0], part: 'armature' });
  add(arm, cyl(.62, .85), bronze, { at: [0, -3.95, 0], part: 'commutator' }); many(arm, box(.04, .86, .02), hole, Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2; return [.62 * Math.cos(a), -3.95, .62 * Math.sin(a), 0, -a, 0]; }), { hull: false, part: 'commutator' });
  const br = [-1, 1].map(s => { const g = group(root, { at: [-3.95, Y + s * .95, .1], part: 'brush' }); add(g, box(.5, .62, .5), mat(0x2f3238, 'cast'), { at: [0, 0, 0] }); add(g, box(.72, .5, .66), brass, { at: [0, s * .3, -.1] }); add(g, coil(.16, .4, 4, .04), steel, { at: [0, s > 0 ? .55 : -.95, .1] }); add(g, tube(curve([[.2, s * .1, .28], [.6, s * .3, .4], [.8, s * .62, .2]]), .06), copper); return g; }), spk = br.map((b, i) => { const g = glow(0x9fd0ff); g.position.set(-3.95, Y + (i ? .62 : -.62), .5); root.add(g); return g; });
  // เฟืองสตาร์ตและคลัตช์ทางเดียว
  const dr = group(ax), dc = group(dr, { at: [0, 0, 0], part: 'clutch' }); half(dc, [[.28, 3], [1.02, 3], [1.02, 3.85], [.28, 3.85], [.28, 3.75], [.85, 3.75], [.85, 3.1], [.28, 3.1]], ds(0xc3cad1, 'turned')); many(dc, cyl(.12, .55), steel, Array.from({ length: 5 }, (_, i) => { const a = Math.PI + (i + .5) / 5 * Math.PI; return [.65 * Math.cos(a), 3.43, .65 * Math.sin(a)]; })); add(dc, ring(.72, .24, .12), forged, { at: [0, 2.55, 0], rot: [H, 0, 0] }); add(dc, ring(.72, .24, .12), forged, { at: [0, 2.15, 0], rot: [H, 0, 0] }); add(dc, cyl(.34, .9), forged, { at: [0, 2.5, 0] }); const pg = group(dr, { part: 'pinion' }); add(pg, gear(.6, PIN, .95, .22, .12), mat(0xd99a34, 'steel'), { at: [0, 4.4, 0], rot: [H, 0, 0] });
  // ล้อช่วยแรง
  const RR = .6 * RINGT / PIN, fw = group(root, { at: [5.9, Y - .6 - RR, 0], rot: [0, H, 0] }), fs = group(fw, { part: 'flywheel' }); add(fs, gear(RR, RINGT, .75, RR - .75, .11), mat(0xc79a46, 'steel')); add(fs, ring(RR - .7, 1.2, .5), forged, { at: [0, 0, -.05] }); bolts(fs, around(8, 2.2, .22, () => [H, 0, 0]), .2); add(fs, box(.3, .7, .04), mat(0xffffff), { at: [0, RR - .42, .4], hull: false }); many(fs, cyl(.32, .54), hole, around(12, RR - 1.7, 0, () => [H, 0, 0]), { hull: false });
  // โซลินอยด์
  const so = group(root, { at: [0, Y + 3.15, 0], rot: [0, 0, -H] }); half(so, [[.62, -2.9], [1.05, -2.9], [1.05, 1.3], [.4, 1.3], [.4, 1.15], [.9, 1.15], [.9, -1.6], [.62, -1.6]], body, { part: 'solenoid' }); half(so, [[.5, -1.4], [.86, -1.4], [.86, 1.05], [.5, 1.05]], ds(0xb0652e, 'steel'), { part: 'solenoid', cut: mat(0xc26a35, 'steel') }); half(so, [[0, -3.5], [.95, -3.4], [1.05, -2.9], [.7, -2.9], [.6, -3.2], [0, -3.25]], ds(0x23272f, 'plastic'), { part: 'contact' });
  const plg = group(so, { part: 'plunger' }); add(plg, cyl(.46, 2.1), mat(0xd3dae1, 'steel'), { at: [0, .7, 0] }); add(plg, cyl(.13, 1.6), steel, { at: [0, -1.1, 0] }); add(plg, cyl(.62, .12), copper, { at: [0, -1.95, 0] }); add(plg, cyl(.16, .9), steel, { at: [0, 2.1, 0] }); const spr = add(so, coil(.56, 1, 6, .05), steel, { at: [0, 1.32, 0], part: 'plunger' }); const terms = [-.42, .42].map(x => { const g = group(so, { at: [x, -2.65, .05], part: 'contact' }); add(g, cyl(.2, .5), copper); add(g, cyl(.13, 1.2), copper, { at: [0, -.7, 0] }); bolts(g, [[0, -1.1, 0, Math.PI]], .17); return g; }); void terms;
  const lev = group(root, { at: [2.75, Y + 1.55, .1], part: 'fork' }); add(lev, slab(poly([[-.16, 1.75], [.16, 1.75], [.24, 0], [.2, -1.55], [-.2, -1.55], [-.24, 0]]), .3, .15), mat(0xe0e4e8, 'steel')); add(lev, cyl(.17, .7), forged, { rot: [H, 0, 0] });
  // แบตเตอรี่ กุญแจ สาย
  const bt = group(root, { at: [-9, -3.4, 0], part: 'battery' }); add(bt, rbox(3.6, 2.6, 2.2, .12), black); add(bt, rbox(3.7, .3, 2.3, .08), mat(0x3a4049, 'plastic'), { at: [0, 1.3, 0] }); add(bt, box(2.4, .9, .04), mat(0xf0c02e, 'gloss'), { at: [0, 0, 1.12] }); add(bt, box(.7, .9, .05), mat(0xd8402c, 'gloss'), { at: [.86, 0, 1.12] }); for (const [x, c] of [[-1.2, 0xd8402c], [1.2, 0x5b636e]]) { add(bt, cyl(.2, .45), forged, { at: [x, 1.65, .3] }); add(bt, ring(.36, .2, .22), mat(c, 'gloss'), { at: [x, 1.68, .3], rot: [H, 0, 0] }); }
  const kk = group(root, { at: [-8.8, 3.4, .2], part: 'key' }), kt = group(kk, { at: [0, 0, .25] }); add(kk, cyl(1, .4), black, { rot: [H, 0, 0] }); add(kk, ring(1.08, .92, .5), steel); add(kt, cyl(.5, .24), steel, { rot: [H, 0, 0] }); add(kt, box(.16, .8, .7), steel, { at: [0, 0, .4] }); add(kt, slab(ringShape(), .16, .08), mat(0x23272f, 'plastic'), { at: [0, 0, 1.1], rot: [0, H, 0] });
  const main = curve([[-10.2, -1.6, .3], [-10.4, .6, .5], [-8, 1.5, .6], [-5.2, 3.7, .5], [-4.4, 3.4, .3], [-3.75, Y + 3.57, .1]]), jump = curve([[-3.75, Y + 2.73, .1], [-4.6, Y + 2.4, .4], [-4.7, Y + 1.7, .5], [-4.1, Y + 1.35, .3]]), sig = curve([[-7.8, 3.4, .1], [-6, 5.2, .3], [-3, 5, .3], [-1, Y + 5, .1], [-.6, Y + 4.2, 0]]); add(root, tube(main, .17, 70), mat(0xd8402c, 'rubber'), { part: 'cable' }); add(root, tube(jump, .14, 40), mat(0xd8402c, 'rubber'), { part: 'cable' }); add(root, tube(sig, .07, 60), mat(0x35a56b, 'gloss'), { part: 'signal' });
  const Z = (c, d) => c.getPoints(40).map(v => [v.x, v.y, v.z + d]), f1 = stream(root, Z(main, .16), 14, .13, 0xffe04a), f2 = stream(root, Z(jump, .14), 6, .13, 0xffe04a), f3 = stream(root, Z(sig, .06), 8, .1, 0xc8ff9a);
  const dial = makeDial(root, { at: [-3.4, 6.4, -.4], k: 1.35, title: 'กระแส|แอมป์', lo: 0, hi: 300, marks: [0, 100, 200, 300], bands: [[0, 200, '#35b06a'], [200, 300, '#e0a02c']] }); let a = 0, m = 0, e = 0, t = 0, amp = 0, prev = 0;
  return {
    update(dt) {
      const c = crank(st), run = st.playing ? dt : 0, x = st.x; t += run; m = ease(m, c.motor / 2600, dt, 5); e = ease(e, c.engine / 217, dt, c.spin ? 5 : 1.6); amp = ease(amp, c.amp, dt, 8); dial(amp); const wm = m * 7; a += run * wm; const wf = st.fault === 'clutch' ? 0 : e * 7 * PIN / RINGT; prev += run * wf;
      arm.rotation.y = a; const slip = st.fault === 'clutch' ? 0 : prev * RINGT / PIN; dr.position.y = x * 1.52; pg.rotation.y = x > .5 ? slip : a; dc.rotation.y = 0; fs.rotation.z = prev; plg.position.y = -x * .62; spr.scale.y = 1 - x * .55; lev.rotation.z = mix(-.17, .3, x) * 1; kt.rotation.z = -(st.key === 'start' ? 80 : st.key === 'on' ? 40 : 0) * D;
      spk.forEach(s => s.scale.setScalar(m > .1 && st.fault !== 'brush' ? .4 + Math.random() * .7 : .01)); br.forEach((b, i) => b.children[0].scale.set(1, st.fault === 'brush' ? .25 : 1, 1)); f1(t * (.3 + m), c.amp > 60 ? 1 : 0); f2(t * (.3 + m), c.amp > 60 ? 1 : 0); f3(t * .8, st.key === 'start' && st.fault !== 'relay' ? 1 : 0);
    }
  };
}
function ringShape() { const s = new THREE.Shape(); s.absarc(0, 0, .55, 0, 7); const h = new THREE.Path(); h.absarc(0, .22, .16, 0, 7); s.holes.push(h); return s; }

const N = { key: 'start', temp: 'warm', fault: 'none' };
export default {
  id: 'starter', title: 'มอเตอร์สตาร์ต', en: 'Starter motor',
  view: { from: [6, 6, 32], at: [-1.6, .9, 0], size: [21, 15.4], turn: 55 },
  state: { ...N, x: 0 }, build,
  tick(st, dt) { if (st.playing) { const c = crank(st), d = st.fault === 'batt' ? 3 : 5; st.x = clamp(st.x + (c.pull ? d : -d) * dt * .5); } },
  live: st => { const c = crank(st); return `<b>${c.spin ? (c.engine ? `เครื่องหมุน ${c.engine.toFixed(0)} รอบ/นาที` : 'มอเตอร์หมุนเปล่า') : c.pull ? 'เฟืองกำลังยื่น' : st.key === 'start' ? 'เงียบ ไม่ทำงาน' : 'รอสตาร์ต'}</b><span>กระแส ${c.amp.toFixed(0)} A แบตเตอรี่ ${c.v.toFixed(1)} V</span>`; },
  parts: [
    { id: 'key', key: 1, name: 'สวิตช์กุญแจ', en: 'Ignition switch', at: [-.6, .6, .3], text: 'ส่งไฟกระแสน้อยไปสั่งโซลินอยด์ ไม่ได้จ่ายไฟเข้ามอเตอร์ตรง ๆ' },
    { id: 'battery', key: 1, name: 'แบตเตอรี่', en: 'Battery', at: [-1.4, .5, 1.1], text: 'จ่ายกระแสเกินร้อยแอมป์ในไม่กี่วินาที' },
    { id: 'cable', key: 1, name: 'สายไฟเส้นใหญ่', en: 'Heavy cable', at: [-8, 1.5, .7], text: 'กระแสสูงต้องใช้สายใหญ่ ขั้วหลวมแล้วร้อนและสตาร์ตไม่ไหว' },
    { id: 'signal', name: 'สายสั่งงาน', en: 'Control wire', text: 'เส้นเล็ก กระแสน้อย' },
    { id: 'solenoid', key: 1, name: 'โซลินอยด์', en: 'Solenoid', at: [-1, .6, .1], text: 'ขดลวดแม่เหล็ก ทำสองอย่างพร้อมกัน ดันเฟืองและต่อไฟเข้ามอเตอร์' },
    { id: 'plunger', key: 1, name: 'แกนดูด', en: 'Plunger', at: [.3, 1, .3], text: 'ถูกดูดไปทางซ้าย ดึงก้ามปูและดันแผ่นทองแดงไปแตะขั้ว' },
    { id: 'contact', key: 1, name: 'หน้าสัมผัสทองแดง', en: 'Contacts', at: [.6, -3, .3], text: 'รับกระแสสูง ไหม้แล้วดังแชะแต่ไม่หมุน' },
    { id: 'fork', key: 1, name: 'ก้ามปู', en: 'Shift fork', at: [0, .7, .2], text: 'คานงัด เปลี่ยนทิศแรงดึงให้ดันเฟืองออก' },
    { id: 'clutch', key: 1, name: 'คลัตช์ทางเดียว', en: 'Overrunning clutch', at: [.6, 3.5, .1], text: 'เครื่องติดแล้วหมุนเร็วกว่า คลัตช์ปล่อยฟรี มอเตอร์จึงไม่พัง' },
    { id: 'pinion', key: 1, still: 1, name: 'เฟืองสตาร์ต', en: 'Pinion', at: [-.5, 4.6, .2], text: '10 ฟัน ยื่นออกไปขบล้อช่วยแรงเฉพาะตอนสตาร์ต' },
    { id: 'flywheel', key: 1, still: 1, name: 'เฟืองล้อช่วยแรง', en: 'Ring gear', at: [-1.4, 6.6, .3], text: '120 ฟัน ทดรอบ 12 เท่า มอเตอร์เล็กจึงหมุนเครื่องใหญ่ได้' },
    { id: 'armature', key: 1, still: 1, name: 'อาร์เมเจอร์', en: 'Armature', at: [-1, -.6, .3], text: 'แกนเหล็กพันลวด มีไฟแล้วผลักกับแม่เหล็กจนหมุน' },
    { id: 'magnet', key: 1, name: 'แม่เหล็กรอบตัว', en: 'Field magnets', at: [-1.45, .5, .1], text: 'สร้างสนามแม่เหล็กอยู่กับที่' },
    { id: 'commutator', name: 'คอมมิวเตเตอร์', en: 'Commutator', text: 'สลับทิศกระแสให้หมุนต่อเนื่อง ผิวต้องเรียบและสะอาด' },
    { id: 'brush', key: 1, name: 'แปรงถ่าน', en: 'Brushes', at: [0, -.2, .3], text: 'ส่งไฟเข้าคอมมิวเตเตอร์ที่กำลังหมุน สึกได้' },
    { id: 'shaft', name: 'เพลามอเตอร์', en: 'Shaft', text: 'มีร่องเกลียวให้เฟืองเลื่อนและหมุนเข้าขบง่าย' },
    { id: 'yoke', name: 'เสื้อมอเตอร์', en: 'Yoke', text: 'เหล็ก ช่วยให้เส้นแรงแม่เหล็กครบวง' },
    { id: 'nose', name: 'เสื้อหัวสตาร์ต', en: 'Nose cone', text: 'ยึดกับเสื้อคลัตช์' },
    { id: 'end', name: 'ฝาท้าย', en: 'End cover', text: 'เปิดฝานี้เพื่อเปลี่ยนแปรงถ่าน' },
    { id: 'gauge', name: 'แอมป์มิเตอร์', en: 'Ammeter', text: 'กระแสสูงสุดตอนเริ่มหมุนแล้วลดลง' }
  ],
  overview: `<p class="lead">เครื่องยนต์เริ่มเองไม่ได้ ต้องมีมอเตอร์หมุนให้ก่อนราว 200 รอบต่อนาที แล้วเฟืองต้องถอยออกทันทีเมื่อเครื่องติด</p>
  <h3>ลำดับในเสี้ยววินาที</h3><ol><li>บิดกุญแจ ไฟกระแสน้อยไปโซลินอยด์</li><li>แกนดูดดึงก้ามปู เฟืองยื่นไปขบ</li><li>หน้าสัมผัสต่อ ไฟกระแสสูงเข้ามอเตอร์</li><li>เครื่องหมุนจนติด</li><li>ปล่อยกุญแจ สปริงดึงเฟืองกลับ</li></ol>
  <h3>ทดรอบ 12 เท่า</h3><p>120 ÷ 10 = 12 มอเตอร์หมุน 2,600 รอบ เครื่องหมุนราว 217 รอบ แต่แรงบิดเพิ่มราว 12 เท่า</p>
  <h3>ฟังเสียงแล้วเดาอาการ</h3><table><thead><tr><th>เสียง</th><th>สงสัย</th></tr></thead><tbody><tr><td>เงียบ</td><td>ไฟสั่งงานขาด</td></tr><tr><td>แชะครั้งเดียว</td><td>แปรงถ่านหรือหน้าสัมผัส</td></tr><tr><td>แชะรัว ๆ หมุนยาน</td><td>แบตเตอรี่อ่อน</td></tr><tr><td>วี้ด เครื่องไม่หมุน</td><td>คลัตช์ทางเดียว</td></tr></tbody></table>
  <div class="danger"><b>ความปลอดภัย</b> เข้าเกียร์ว่างและดึงเบรกมือก่อนสตาร์ต สตาร์ตครั้งละไม่เกิน 5–10 วินาที พัก 30 วินาที ถอดขั้วลบแบตเตอรี่ก่อนถอดมอเตอร์ เพราะสายใหญ่มีไฟตลอด</div>`,
  steps: [
    { title: 'บิดกุญแจ', text: 'ไฟเล็กวิ่งไปโซลินอยด์', set: { ...N, x: 0 }, focus: 'key' },
    { title: 'เฟืองยื่นไปขบ', text: 'แกนดูดดึงก้ามปู ก้ามปูดันเฟืองออก', set: { ...N, x: .2 }, focus: 'fork' },
    { title: 'หน้าสัมผัสต่อ', text: 'กระแสร้อยกว่าแอมป์ไหลเข้ามอเตอร์', set: { ...N, x: .9 }, focus: 'contact' },
    { title: 'เครื่องหมุน', text: 'เฟืองเล็กขับเฟืองใหญ่ ช้าลงแต่แรงขึ้น', set: { ...N, x: 1 }, focus: 'flywheel' },
    { title: 'เครื่องติด ปล่อยกุญแจ', text: 'สปริงดึงแกนกลับ เฟืองถอยออก', set: { ...N, key: 'on', x: 1 }, focus: 'plunger' }
  ],
  controls: [
    { type: 'seg', key: 'key', label: 'กุญแจ', options: [['off', 'ปิด'], ['on', 'เปิด'], ['start', 'สตาร์ต']] },
    { type: 'seg', key: 'temp', label: 'เครื่องยนต์', options: [['warm', 'อุ่น'], ['cold', 'เย็นจัด น้ำมันหนืด']] },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['batt', 'แบตอ่อน'], ['relay', 'ไฟไม่เข้า'], ['brush', 'แปรงถ่านหมด'], ['clutch', 'คลัตช์ลื่น']] }
  ],
  readout: st => { const c = crank(st); return { big: [c.engine.toFixed(0) + ' รอบ/นาที', c.engine > 150 ? 'พอให้เครื่องติด' : c.engine ? 'ช้าเกินไป' : 'เครื่องไม่หมุน'], rows: [['มอเตอร์หมุน', c.motor.toFixed(0) + ' รอบ/นาที'], ['กระแส', c.amp.toFixed(0) + ' A'], ['แรงดันขณะสตาร์ต', c.v.toFixed(1) + ' V'], ['อัตราทด', '120 ÷ 10 = 12']], note: FAULTS[st.fault] || (st.temp === 'cold' ? 'น้ำมันเครื่องหนืด ใช้แรงมาก กระแสสูงขึ้นและหมุนช้าลง' : 'ปล่อยกุญแจทันทีที่เครื่องติด ห้ามบิดซ้ำขณะเครื่องเดิน เฟืองจะรูดกัน'), warn: st.fault !== 'none' }; },
  quiz: [
    { q: 'โซลินอยด์ทำหน้าที่ใด', c: ['ดันเฟืองและต่อไฟเข้ามอเตอร์', 'ชาร์จแบตเตอรี่', 'จุดระเบิด', 'ฉีดน้ำมัน'], a: 0, why: 'แกนดูดตัวเดียวทำสองงานพร้อมกัน' },
    { q: 'เฟืองสตาร์ต 10 ฟัน ล้อช่วยแรง 120 ฟัน มอเตอร์หมุน 2,400 รอบ เครื่องหมุนเท่าใด', c: ['100', '200', '240', '1,200'], a: 1, why: '2,400 ÷ 12 = 200 รอบต่อนาที' },
    { q: 'บิดกุญแจแล้วดังแชะรัว ๆ ไฟหน้าหรี่ ควรสงสัยอะไร', c: ['แบตเตอรี่อ่อน', 'น้ำมันหมด', 'หม้อน้ำรั่ว', 'ยางแบน'], a: 0, why: 'ไฟไม่พอ โซลินอยด์ดูดแล้วหลุดซ้ำ ๆ' },
    { q: 'คลัตช์ทางเดียวป้องกันอะไร', c: ['เครื่องที่ติดแล้วหมุนมอเตอร์จนพัง', 'ไฟรั่ว', 'น้ำเข้า', 'สายพานขาด'], a: 0, why: 'เครื่องเร็วกว่า เฟืองจึงหมุนฟรี' },
    { q: 'ก่อนถอดมอเตอร์สตาร์ตต้องทำอะไร', c: ['ถอดขั้วลบแบตเตอรี่', 'เติมน้ำมัน', 'บิดกุญแจค้าง', 'ถอดยาง'], a: 0, why: 'สายเส้นใหญ่มีไฟตลอด ประแจแตะตัวถังจะลัดวงจร' }
  ]
};
