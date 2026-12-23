import { THREE, D, add, many, group, mat, clear, box, cyl, poly, slab, rbox, ring, gear, coil, lathe, trough, tube, curve, bolts, dots, clamp, mix } from '../kit.js';
import { ds, metals, bearing, sector, even, on } from './engine-kit.js';
import { around, ease } from './chassis-kit.js';

const H = Math.PI / 2, MAX = 180;
/** แรงบิดที่คลัตช์ส่งได้ (นิวตันเมตร) ตามการเหยียบแป้น 0–100 */
export function grip(st) {
  const move = st.pedal / 100 * (st.fault === 'air' ? .6 : 1), hold = 1 - clamp((move - .35) / .4), cap = MAX * hold * (st.fault === 'worn' ? .4 : 1);
  return { move, hold, cap, lock: cap >= st.load, target: cap >= st.load ? st.rpm : st.rpm * cap / st.load * .85 };
}
export const slip = st => Math.max(0, 1 - st.w / st.rpm);
const mode = st => { const g = grip(st), s = slip(st); return g.cap === 0 ? 'cut' : s < .02 ? 'lock' : 'slip'; };
const MODE = { cut: ['ตัดกำลัง', 'เข้าเกียร์ได้'], slip: ['กำลังลื่น', 'ผ้าคลัตช์เสียดสีและร้อน'], lock: ['จับสนิท', 'ส่งกำลังเต็ม'] };
const FAULTS = {
  worn: '<b>ผ้าคลัตช์หมด</b> แรงจับลดลง เร่งแล้วรอบขึ้นแต่รถไม่พุ่ง ขึ้นเขามีกลิ่นไหม้ เปลี่ยนเป็นชุด คือแผ่นคลัตช์ หวีคลัตช์ และลูกปืน',
  air: '<b>มีลมในระบบน้ำมันคลัตช์</b> เหยียบสุดแล้วยังจากไม่หมด เข้าเกียร์ยากและมีเสียงครืด ต้องไล่ลมและหาจุดรั่ว'
};

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu, cut, hole, iron } = metals();
  /** ชิ้นที่หมุนรอบแกน x: วาดในระนาบ xy แล้วหันหน้าไปทางเกียร์ */
  const axle = (x, part) => { const o = group(root, { at: [x, 0, 0], rot: [0, H, 0], part }), s = group(o); return { o, s, x }; };
  // เสื้อคลัตช์ผ่าครึ่ง
  add(root, trough([[-4.9, 0], [-3.6, 0], [-1.6, 0], [.4, 0], [2, 0], [3.1, 0], [4.2, 0]], [3.95, 3.95, 3.9, 3.5, 2.4, 1.35, 1.2], .16), [ds(0xaab2bb, 'cast'), alu, ds(0xe3e7eb, 'cut')], { part: 'housing' }); add(root, trough([[-5.05, 0], [-4.95, 0], [-4.8, 0]], 3.95, .5), [alu, alu, ds(0xe3e7eb, 'cut')], { part: 'housing' });
  for (let i = 1; i < 6; i++) { const a = i / 6 * Math.PI; add(root, slab(poly([[-4.6, 4.1], [.2, 3.66], [2.6, 2], [2.6, 1.9], [.2, 3.5], [-4.6, 3.95]]), .12, .06), alu, { rot: [-a, 0, 0], part: 'housing', hull: false }); }
  // เพลาข้อเหวี่ยงและล้อช่วยแรง
  const fw = axle(-2.1, 'flywheel'), fs = fw.s; add(fs, ring(3.05, .55, .5), mat(0x8b949f, 'turned')); add(fs, gear(3.2, 96, .3, 3, .07), mat(0xc9ab62, 'steel'), { at: [0, 0, -.1], part: 'ringgear' }); add(fs, ring(2.4, 1.35, .04), mat(0xd3d8dd, 'turned'), { at: [0, 0, .26] }); add(fs, cyl(.62, .3), forged, { at: [0, 0, -.2], rot: [H, 0, 0] }); bolts(fs, around(6, .9, .24, () => [H, 0, 0]), .13); many(fs, cyl(.09, .03), hole, around(9, 2.78, .255, () => [H, 0, 0]), { hull: false, shadow: false });
  add(fs, cyl(.55, 2.4), mat(0xb9c1ca, 'turned'), { at: [0, 0, -1.4], rot: [H, 0, 0], part: 'crank' }); bearing(fs, [0, 0, .15], .55, 'pilot');
  // แผ่นคลัตช์
  const dk = axle(-1.45, 'disc'), ds1 = dk.s, face = mat(st.fault === 'worn' ? 0x6b4a35 : 0xb5723c, 'paper'), fm = face.clone();
  for (const z of [-.12, .12]) for (let i = 0; i < 16; i++) add(ds1, slab(sector(1.42, 2.36, i * 22.5 + .9, i * 22.5 + 21.6), .1, z + .05, .01), fm, { part: 'facing' });
  many(ds1, cyl(.05, .3), brass, [1.62, 2.15].flatMap((r, k) => around(16, r, 0, () => [H, 0, 0], .2 + k * .06)), { part: 'facing', hull: false }); add(ds1, ring(2.3, .55, .06), mat(0x7d8691, 'brushed'));
  add(ds1, ring(1.3, .5, .2), mat(0x3f7f9f, 'paint')); for (let i = 0; i < 6; i++) { const g = group(ds1, { rot: [0, 0, i / 3 * Math.PI], part: 'damper' }); add(g, box(.68, .34, .3, .03), hole, { at: [0, .95, 0], hull: false }); add(g, coil(.14, .6, 6, .035), mat(i % 2 ? 0xd8402c : 0xf0b63a, 'steel'), { at: [.3, .95, .02], rot: [0, 0, H] }); }
  add(ds1, gear(.46, 22, .7, .3, .03), steel, { at: [0, 0, .1] }); bolts(ds1, around(6, .7, .1, () => [H, 0, 0], .5), .06);
  // แผ่นกด สปริงแผ่น (หวีคลัตช์) และฝาครอบ
  const pp = axle(-.95, 'pressure'); add(pp.s, ring(2.45, 1.38, .34), mat(0x7f8893, 'turned')); many(pp.s, box(.5, .3, .26), iron, around(3, 2.5, .05, a => [0, 0, a]), {}); add(pp.s, ring(2.2, 2.02, .16), iron, { at: [0, 0, .22] });
  const cv = axle(-1.85, 'cover'), zinc = mat(0xd9b04a, 'steel'); add(cv.s, ring(3.02, 2.62, .12), zinc, { at: [0, 0, .06] }); bolts(cv.s, around(9, 2.8, .1, () => [H, 0, 0]), .1);
  add(cv.s, lathe([[2.62, .02], [2.72, .02], [2.66, 1.22], [2.4, 1.42], [1.95, 1.46], [1.95, 1.38], [2.36, 1.34], [2.58, 1.18]], 60), zinc, { rot: [H, 0, 0] }); many(cv.s, box(.62, .06, .5), hole, around(3, 2.7, .62, a => [0, 0, a + H]), { hull: false, shadow: false }); many(cv.s, cyl(.09, .16), steel, around(9, 2.1, 1.46, () => [H, 0, 0], .17));
  const dp = axle(-.62, 'spring'), blue = mat(0x4b7fae, 'steel', { side: THREE.DoubleSide }), fing = []; for (let i = 0; i < 18; i++) { const g = group(dp.s, { rot: [0, 0, i / 9 * Math.PI] }), f = group(g, { at: [1.95, 0, 0] }); add(f, slab(poly([[.18, -.33], [.18, .33], [-.25, .3], [-.35, .17], [-1.22, .09], [-1.22, -.09], [-.35, -.17], [-.25, -.3]]), .06, .03), blue); fing.push(f); }
  // ลูกปืนกดคลัตช์ ก้ามปู และเพลาเกียร์
  const rb = group(root, { at: [.2, 0, 0], rot: [0, H, 0], part: 'bearing' }); add(rb, ring(.82, .42, .42), mat(0x2f6fd0, 'paint')); add(rb, ring(.74, .5, .1), steel, { at: [0, 0, -.24] }); add(rb, ring(.6, .4, .8), mat(0xaeb6bf, 'turned'), { at: [0, 0, .5] }); add(root, lathe([[.4, 0], [.4, 2.6], [.9, 2.7], [.9, 2.85], [.34, 2.85], [.34, 0]]), mat(0x9aa3ae, 'turned'), { at: [3.4, 0, 0], rot: [0, 0, H], part: 'sleeve' });
  const sh = axle(0, 'shaft'); add(sh.s, cyl(.27, 7.6), mat(0xdfe4e8, 'turned'), { at: [0, 0, 1.6], rot: [H, 0, 0] }); add(sh.s, gear(.3, 22, 1.9, .1, .022), steel, { at: [0, 0, -1] }); add(sh.s, gear(.85, 26, .55, .2, .07), mat(0xd58a3a, 'steel'), { at: [0, 0, 5.1], part: 'gearbox' });
  const fk = group(root, { at: [1.05, -1.7, .5], part: 'fork' }); add(fk, box(.24, 3.3, .5, .08), forged, { at: [0, -.6, 0] }); for (const z of [-.95, .1]) add(fk, box(.22, 1.2, .2), forged, { at: [-.05, 1.3, z] }); add(fk, box(.22, .24, 1.25), forged, { at: [0, .75, -.42] }); add(root, cyl(.16, .5), steel, { at: [1.35, -1.7, .5], rot: [0, 0, H], part: 'fork' });
  // แม่ปั๊มล่าง ท่อน้ำมัน แม่ปั๊มบน และแป้นเหยียบ
  const sl = group(root, { at: [2.6, -3.75, .5], part: 'slave' }); add(sl, cyl(.42, 1.5), alu, { rot: [0, 0, H] }); add(sl, box(.5, .9, .5), alu, { at: [.2, .1, 0] }); add(sl, cyl(.09, .22), brass, { at: [.55, .52, 0] }); const pr = add(sl, cyl(.09, 1), steel, { at: [-1.1, 0, 0], rot: [0, 0, H] });
  const px = 8.3, mc = group(root, { at: [6.2, 1.1, .5], part: 'master' }); add(mc, cyl(.4, 1.7), alu, { rot: [0, 0, H] }); add(mc, box(.12, 1.2, 1), steel, { at: [.85, 0, 0] }); add(mc, rbox(.85, .8, .8, .15), clear(0xf5f0df, .6), { at: [-.2, .85, 0], hull: true }); add(mc, box(.7, .38, .66), clear(0xe0a53a, .8), { at: [-.2, .7, 0] }); add(mc, cyl(.3, .16), black, { at: [-.2, 1.33, 0] }); const rod = add(mc, cyl(.08, 1.3), steel, { at: [1.35, 0, 0], rot: [0, 0, H] });
  const oilP = [[5.3, 1.1, .5], [4.8, .9, .5], [4.6, -.6, .5], [4.5, -2.9, .5], [4, -3.7, .5], [3.35, -3.75, .5]]; add(root, tube(curve(oilP), .1), mat(0xb8602f, 'steel'), { part: 'pipe' });
  const pd = group(root, { at: [px, 3.6, .5], part: 'pedal' }); add(pd, slab(poly([[-.14, .1], [.14, .1], [.18, -2.4], [.62, -4.9], [.36, -5], [-.1, -2.5]]), .26, .13), mat(0x39414d, 'powder')); const pad = group(pd, { at: [.55, -5, 0], rot: [0, 0, .5] }); add(pad, box(.2, 1.1, 1.25, .06), rubber); many(pad, box(.06, .07, 1.1), black, [-.36, -.12, .12, .36].map(y => [.12, y, 0]), { hull: false }); add(root, cyl(.16, 1), steel, { at: [px, 3.6, .5], rot: [H, 0, 0], part: 'pedal' }); add(root, box(1.4, .3, 1.4), mat(0x39414d, 'powder'), { at: [px, 3.95, .5], part: 'pedal' });
  const oil = dots(root, 12, .13, 0xd98a10), pathO = even(oilP), pow = dots(root, 18, .12, 0xff7a1a), smoke = dots(root, 16, .13, 0x8d8a86);
  let a = 0, b = 0, e = st.gap / 100, p = 0, t = 0, off = 0, heat = 0; const hot = new THREE.Color(0xd8401c), cool = new THREE.Color(0xb5723c), old = new THREE.Color(0x6b4a35);
  return {
    update(dt) {
      const g = grip(st), run = st.playing ? dt : 0, K = .0011; a += run * st.rpm * K; b += run * st.w * K; e = ease(e, st.gap / 100, dt); const p0 = p; p = ease(p, st.pedal / 100, dt, 9); const mv = p * (st.fault === 'air' ? .6 : 1), rel = clamp((mv - .3) / .5); off += (p - p0) * 1.6;
      fw.s.rotation.z = pp.s.rotation.z = cv.s.rotation.z = dp.s.rotation.z = a; dk.s.rotation.z = sh.s.rotation.z = b;
      fw.o.position.x = fw.x - e * 1.9; dk.o.position.x = dk.x - e * .7 + rel * .06; pp.o.position.x = pp.x + e * .25 + rel * .16; cv.o.position.x = cv.x + e * .95; dp.o.position.x = dp.x + e * .8; rb.position.x = 1.12 + e * .95 - mv * .52;
      for (const f of fing) f.rotation.y = -.36 + mv * .42 + (st.fault === 'worn' ? -.05 : 0);
      fk.rotation.z = -.12 - e * .2 + mv * .2; sl.position.x = 2.75 + e * .1; pr.scale.y = 1 + mv * .35; pr.position.x = -1.1 - mv * .17; pd.rotation.z = -p * .3; rod.position.x = 1.35 - p * .45; t += run;
      oil.set(i => [...on(pathO, i / 12 + off * .35), .9]); const m = slip(st) * (g.cap > 0 ? 1 : 0), work = clamp(m * g.cap / 60); heat = ease(heat, work, run, 1.2);
      fm.color.copy(st.fault === 'worn' ? old : cool).lerp(hot, heat * .8);
      const flow = g.cap > 0 ? clamp(st.w / 900) : 0; pow.set(i => { const q = (i / 18 + t * .35) % 1, x = mix(-5, 5.2, q), an = q * 9 + i; return [x, .75 * Math.sin(an), .75 * Math.cos(an), x < dk.o.position.x ? .9 : flow]; });
      smoke.set(i => { const q = (i / 16 + t * .4) % 1; return [dk.o.position.x + (i % 5 - 2) * .1, 2.5 + q * 2.4, Math.sin(i * 2.4) * (1 + q), heat > .25 ? heat * (1 - q) * 1.4 : 0]; });
    }
  };
}

const N = { pedal: 0, rpm: 1500, load: 80, fault: 'none', gap: 45 };
export default {
  id: 'clutch', title: 'คลัตช์', en: 'Dry clutch',
  view: { from: [15, 9, 27], at: [1.3, .1, 0], size: [16.6, 11.6], turn: 70 },
  state: { ...N, w: 1500 },
  build,
  tick(st, dt) { if (!st.playing) return; const g = grip(st); st.w = Math.abs(g.target - st.w) < 3 ? g.target : ease(st.w, g.target, dt, g.lock ? .8 + 2.4 * (g.cap - st.load) / MAX : 1.6); },
  live: st => { const m = MODE[mode(st)]; return `<b>${m[0]}</b><span>เครื่อง ${st.rpm.toLocaleString()} เพลาเกียร์ ${Math.round(st.w).toLocaleString()} รอบ/นาที</span>`; },
  parts: [
    { id: 'flywheel', key: 1, name: 'ล้อช่วยแรง', en: 'Flywheel', at: [2.2, 1.9, .2], text: 'หมุนติดกับเพลาข้อเหวี่ยงตลอดเวลา ผิวเรียบด้านหลังคือหน้าสัมผัสของแผ่นคลัตช์' },
    { id: 'ringgear', name: 'เฟืองริงเกียร์', en: 'Ring gear', text: 'มอเตอร์สตาร์ตขบกับฟันชุดนี้เพื่อหมุนเครื่อง' },
    { id: 'facing', key: 1, still: 1, name: 'ผ้าคลัตช์', en: 'Friction facing', at: [-1.2, 1.5, 0], text: 'วัสดุเสียดทานสองหน้า สึกตามการใช้งาน ถ้าบางถึงหมุดย้ำต้องเปลี่ยนก่อนขูดล้อช่วยแรง' },
    { id: 'disc', key: 1, name: 'แผ่นคลัตช์', en: 'Clutch disc', at: [0, -1.25, .15], text: 'สวมบนร่องฟันของเพลาเกียร์ เลื่อนหน้าหลังได้แต่หมุนไปด้วยกัน' },
    { id: 'damper', key: 1, still: 2, name: 'สปริงซับแรง', en: 'Damper springs', at: [0, .95, .2], text: 'ดูดซับการกระชากของเครื่องยนต์ หลวมแล้วมีเสียงดังตอนเดินเบา' },
    { id: 'pressure', key: 1, name: 'แผ่นกด', en: 'Pressure plate', at: [-.6, -2.2, .1], text: 'บีบแผ่นคลัตช์เข้ากับล้อช่วยแรง' },
    { id: 'spring', key: 1, name: 'หวีคลัตช์ (สปริงแผ่น)', short: 'หวีคลัตช์', en: 'Diaphragm spring', at: [.8, .8, .3], text: 'สปริงทรงจานมีซี่เหมือนหวี ปกติกดแผ่นกดไว้ตลอด พอซี่ถูกดันเข้า แผ่นกดจะถอย' },
    { id: 'cover', key: 1, name: 'ฝาครอบคลัตช์', en: 'Clutch cover', at: [1.7, 2.1, 1], text: 'ขันติดกับล้อช่วยแรง คลายและขันน็อตทีละน้อยแบบทแยงมุม กันฝาบิด' },
    { id: 'bearing', key: 1, name: 'ลูกปืนกดคลัตช์', en: 'Release bearing', at: [0, .75, .1], text: 'กดซี่หวีที่หมุนอยู่ด้วยตัวที่ไม่หมุน ถ้าเหยียบแล้วมีเสียงหอนมักเป็นตัวนี้' },
    { id: 'fork', key: 1, name: 'ก้ามปูคลัตช์', en: 'Release fork', at: [0, -1.6, .25], text: 'คานงัด รับแรงจากแม่ปั๊มล่างไปดันลูกปืน' },
    { id: 'shaft', key: 1, name: 'เพลารับกำลังเกียร์', short: 'เพลาเกียร์', en: 'Input shaft', at: [0, 0, 3.6], text: 'รับแรงหมุนจากแผ่นคลัตช์เข้าเกียร์' },
    { id: 'slave', key: 1, name: 'แม่ปั๊มคลัตช์ตัวล่าง', short: 'แม่ปั๊มล่าง', en: 'Slave cylinder', at: [.2, -.4, .3], text: 'แรงดันน้ำมันดันก้านออกมาดันก้ามปู' },
    { id: 'master', key: 1, name: 'แม่ปั๊มคลัตช์ตัวบน', short: 'แม่ปั๊มบน', en: 'Master cylinder', at: [-.3, 1.2, .3], text: 'เปลี่ยนแรงเหยียบเป็นแรงดันน้ำมัน ใช้น้ำมันเบรก' },
    { id: 'pedal', key: 1, name: 'แป้นคลัตช์', en: 'Clutch pedal', at: [.3, -3.4, .2], text: 'ต้องมีระยะฟรีเล็กน้อยก่อนเริ่มมีแรงต้าน ไม่วางเท้าพักบนแป้นขณะขับ' },
    { id: 'pipe', name: 'ท่อน้ำมันคลัตช์', en: 'Hydraulic line', text: 'ถ้ามีลมในท่อ แรงเหยียบจะหายไปกับการอัดลม' },
    { id: 'housing', name: 'เสื้อคลัตช์', en: 'Bell housing', text: 'ยึดเกียร์เข้ากับเครื่องยนต์ ต้องยกเกียร์ลงก่อนจึงเปลี่ยนคลัตช์ได้' },
    { id: 'crank', name: 'เพลาข้อเหวี่ยง', en: 'Crankshaft', text: 'ต้นกำลังจากเครื่องยนต์' },
    { id: 'pilot', name: 'ลูกปืนปลายเพลา', en: 'Pilot bearing', text: 'รองรับปลายเพลาเกียร์ให้ตรงศูนย์กลางล้อช่วยแรง' },
    { id: 'sleeve', name: 'ปลอกนำลูกปืน', en: 'Guide sleeve', text: 'ลูกปืนกดคลัตช์เลื่อนไปมาบนปลอกนี้' },
    { id: 'gearbox', name: 'เฟืองตัวแรกในเกียร์', en: 'First gear pair', text: 'รับกำลังต่อไปยังชุดเกียร์' }
  ],
  overview: `<p class="lead">คลัตช์คือตัวต่อและตัดกำลังระหว่างเครื่องยนต์กับเกียร์ ทำให้ออกรถได้นุ่มนวลและเปลี่ยนเกียร์ได้โดยไม่ต้องดับเครื่อง</p>
  <h3>หลักการ</h3><p>แผ่นคลัตช์ถูกหนีบเหมือนขนมปังแซนด์วิช ด้านหนึ่งคือล้อช่วยแรง อีกด้านคือแผ่นกด หนีบแน่นก็หมุนไปด้วยกัน คลายออกก็หมุนแยกกัน</p>
  <table><thead><tr><th>แป้น</th><th>แผ่นคลัตช์</th><th>ผล</th></tr></thead><tbody><tr><td>ไม่เหยียบ</td><td>ถูกหนีบแน่น</td><td>ส่งกำลังเต็ม</td></tr><tr><td>เหยียบครึ่ง</td><td>ลื่นบางส่วน</td><td>ออกตัวนุ่ม แต่ร้อน</td></tr><tr><td>เหยียบสุด</td><td>หลุดเป็นอิสระ</td><td>ตัดกำลัง เปลี่ยนเกียร์</td></tr></tbody></table>
  <p>แรงหนีบมาจากสปริง ไม่ได้มาจากเท้า เท้าทำหน้าที่ <b>คลาย</b> เท่านั้น</p>
  <div class="danger"><b>ความปลอดภัย</b> เกียร์หนักหลายสิบกิโลกรัม ต้องใช้แม่แรงเกียร์และขาตั้งรองรถ ห้ามเป่าฝุ่นผ้าคลัตช์ด้วยลม ฝุ่นรถเก่าอาจมีแร่ใยหิน ใช้ผ้าชุบน้ำยาเช็ดและใส่หน้ากาก</div>`,
  steps: [
    { title: 'ไม่เหยียบ จับสนิท', text: 'หวีคลัตช์กดแผ่นกดไว้ แผ่นคลัตช์หมุนเท่าเครื่องยนต์ กำลังไปถึงเกียร์ครบ', set: { ...N }, focus: 'pressure' },
    { title: 'เหยียบ ลูกปืนดันหวี', text: 'แรงดันน้ำมันดันก้ามปู ลูกปืนเลื่อนไปกดปลายซี่หวี', set: { ...N, pedal: 50 }, focus: 'bearing' },
    { title: 'เหยียบสุด ตัดกำลัง', text: 'ปลายซี่ถูกกดเข้า ขอบนอกงัดกลับ แผ่นกดถอย แผ่นคลัตช์เป็นอิสระแล้วช้าลงจนหยุด', set: { ...N, pedal: 100 }, focus: 'spring' },
    { title: 'ปล่อยช้า ๆ ออกรถ', text: 'แผ่นคลัตช์ลื่นอยู่ครู่หนึ่ง เพลาเกียร์จึงเร่งขึ้นทีละน้อย ไม่กระชาก', set: { ...N, pedal: 55, w: 0 }, focus: 'facing' },
    { title: 'แยกชิ้นดูลำดับ', text: 'จากเครื่องไปเกียร์: ล้อช่วยแรง แผ่นคลัตช์ แผ่นกด หวีคลัตช์และฝาครอบ ลูกปืน', set: { ...N, gap: 100 }, focus: 'disc' }
  ],
  leaveSteps: { gap: 45 },
  controls: [
    { type: 'range', key: 'pedal', label: 'เหยียบแป้นคลัตช์', min: 0, max: 100, step: 5, fmt: v => v + '%' },
    { type: 'range', key: 'rpm', label: 'รอบเครื่องยนต์', min: 800, max: 5000, step: 100, fmt: v => v.toLocaleString() + ' รอบ/นาที' },
    { type: 'range', key: 'load', label: 'แรงบิดที่ต้องส่ง', min: 20, max: 160, step: 10, fmt: v => v + ' นิวตันเมตร' },
    { type: 'range', key: 'gap', label: 'แยกชิ้นส่วน', min: 0, max: 100, step: 5, fmt: v => v + '%' },
    { type: 'seg', key: 'fault', label: 'จำลองอาการเสีย', options: [['none', 'ปกติ'], ['worn', 'ผ้าคลัตช์หมด'], ['air', 'มีลมในระบบ']] }
  ],
  readout: st => {
    const g = grip(st), k = mode(st), m = MODE[k];
    return { big: [m[0], k === 'cut' && st.w > 60 ? 'เพลาเกียร์กำลังช้าลง' : m[1]], rows: [['แรงบิดที่คลัตช์รับได้', g.cap.toFixed(0) + ' นิวตันเมตร'], ['แรงบิดที่ต้องส่ง', st.load + ' นิวตันเมตร'], ['ลื่น', Math.round(slip(st) * 100) + '%']],
      note: FAULTS[st.fault] || (k === 'slip' && !g.lock ? 'เลี้ยงคลัตช์ค้างไว้แบบนี้ผ้าคลัตช์ร้อนและหมดเร็ว' : 'แผ่นคลัตช์ถูกหนีบด้วยแรงสปริง เหยียบแป้นเพื่อคลาย ตัวเลขเป็นค่าตัวอย่างเพื่อการเรียน'), warn: st.fault !== 'none' || (k === 'slip' && !g.lock) };
  },
  quiz: [
    { q: 'ขณะไม่เหยียบคลัตช์ แผ่นคลัตช์อยู่ในสภาพใด', c: ['ลอยอิสระ', 'ถูกหนีบแน่นระหว่างล้อช่วยแรงกับแผ่นกด', 'หยุดนิ่ง', 'หมุนกลับทาง'], a: 1, why: 'แรงสปริงของหวีคลัตช์หนีบไว้ตลอดเวลา' },
    { q: 'เร่งแล้วรอบขึ้นแต่รถไม่พุ่ง มีกลิ่นไหม้ น่าจะเกิดจาก', c: ['ผ้าคลัตช์หมด', 'น้ำมันเต็มถัง', 'ลมยางแข็ง', 'แบตเตอรี่ใหม่'], a: 0, why: 'แรงจับไม่พอ แผ่นคลัตช์จึงลื่นและร้อน' },
    { q: 'เหยียบคลัตช์สุดแล้วยังเข้าเกียร์ยาก มีเสียงครืด ควรตรวจอะไรก่อน', c: ['กรองอากาศ', 'น้ำมันคลัตช์และลมในระบบ', 'หัวเทียน', 'หม้อน้ำ'], a: 1, why: 'แรงดันไม่พอ คลัตช์จากไม่สุด' },
    { q: 'ชิ้นใดกดปลายซี่หวีคลัตช์โดยตรง', c: ['ผ้าคลัตช์', 'ลูกปืนกดคลัตช์', 'เฟืองริงเกียร์', 'สปริงซับแรง'], a: 1, why: 'ตัวลูกปืนแยกส่วนหมุนกับส่วนที่ไม่หมุนออกจากกัน' },
    { q: 'พฤติกรรมใดทำให้คลัตช์หมดเร็ว', c: ['เหยียบสุดตอนเปลี่ยนเกียร์', 'เลี้ยงคลัตช์ค้างบนทางชัน', 'ใช้เบรกมือช่วยออกตัว', 'ปล่อยแป้นหลังเปลี่ยนเกียร์'], a: 1, why: 'แผ่นคลัตช์ลื่นตลอดเวลา ความร้อนสะสมสูง' }
  ]
};
