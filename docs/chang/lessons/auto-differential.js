import { THREE, D, add, many, group, mat, clear, box, cyl, poly, slab, ring, gear, lathe, trough, bolts, dots, glow, clamp, mix } from '../kit.js';
import { ds, metals, bearing } from './engine-kit.js';
import { bevel, makeWheel, around, ease } from './chassis-kit.js';

const H = Math.PI / 2, RING = 41, PIN = 11, TRACK = 1.5, BASE = 2.6, TYRE = .3;
/** ความเร็วและแรงบิดของสองล้อ; steer = มุมเลี้ยว องศา (บวก = ขวา) คืนรอบต่อนาทีของล้อ เฟืองบายศรี และเพลากลาง */
export function split(st) {
  const c = st.speed / 3.6 / (2 * Math.PI * TYRE) * 60, k = st.road === 'ice' || !st.steer ? 0 : TRACK / 2 * Math.tan(st.steer * D) / BASE;
  let L = c * (1 + k), R = c * (1 - k);
  if (st.road === 'ice') { L = 2 * c; R = 0; }
  const max = st.road === 'ice' ? 40 : 600;   // แรงบิดที่ล้อซ้ายรับได้ก่อนฟรี
  return { c, L, R, prop: c * RING / PIN, tq: Math.min(150, max), km: v => v * 2 * Math.PI * TYRE * .06 };
}
const say = st => st.road === 'ice' ? ['ล้อซ้ายหมุนฟรี', 'ล้อขวาไม่ขยับ รถติดอยู่กับที่'] : Math.abs(st.steer) < 3 ? ['วิ่งตรง', 'เฟืองดอกจอกไม่หมุนรอบตัวเอง'] : [st.steer > 0 ? 'เลี้ยวขวา' : 'เลี้ยวซ้าย', `ล้อ${st.steer > 0 ? 'ซ้าย' : 'ขวา'}อยู่นอกโค้ง หมุนเร็วกว่า`];

function build(root, st) {
  const { steel, forged, brass, alu, cut, hole, rubber } = metals(), cast = mat(0x59697a, 'cast'), castD = ds(0x59697a, 'cast'), lip = ds(0xe3e7eb, 'cut');
  // เสื้อเพลาท้าย เหลือครึ่งล่างเป็นราง
  const tray = (pts, rs, rot) => { const g = group(root, { rot: [0, rot, 0] }); return add(group(g, { rot: [-H, 0, 0] }), trough(pts.map(x => [x, 0]), rs, .16), [ds(0x7d8a99, 'cast'), castD, lip], { part: 'housing' }); };
  tray([-6.1, -4, -3.1, -2.6, -2, -1, 0, 1, 2, 2.6, 3.1, 4, 6.1], [.52, .52, .7, 1.35, 2.35, 2.72, 2.8, 2.72, 2.35, 1.35, .7, .52, .52], 0); tray([2.6, 3, 3.6, 4.5, 5], [1.15, 1.05, .9, .85, .85], H);
  add(root, cyl(2.45, .1), clear(0xb07a1c, .78, { roughness: .08 }), { at: [0, -1.55, 0], part: 'oil', shadow: false }); bolts(root, [[0, -3.03, .4, Math.PI]], .2, { part: 'housing' });
  for (const s of [-1, 1]) { add(root, box(1.3, .18, 1.5), forged, { at: [s * 4.6, -.75, 0], part: 'housing' }); bearing(root, [s * 1.95, 0, 0], .95, 'bearing').rotation.y = H; }
  // เพลากลางและเฟืองเดือยหมู
  const pn = group(root, { part: 'pinion' }), blue = mat(0x3f86cf, 'steel'); add(pn, bevel(.62, PIN, .95, .62, .2, .55, .1), blue, { at: [0, 0, -2.35] }); add(pn, cyl(.3, 2.4), blue, { at: [0, 0, -3.5], rot: [H, 0, 0] }); for (const z of [-2.85, -4.1]) bearing(root, [0, 0, z], 1.15, 'bearing');
  const ps = group(root, { part: 'prop' }), tubeM = mat(0xb8c0c8, 'turned'); add(ps, lathe([[0, 0], [.85, 0], [.85, .22], [.4, .3], [.4, .7], [0, .7]]), forged, { at: [0, 0, -4.7], rot: [-H, 0, 0] }); bolts(ps, around(4, .62, -4.68, () => [H, 0, 0]), .1); for (const [z, r] of [[-5.75, 0], [-5.95, H]]) { const y = group(ps, { at: [0, 0, z], rot: [0, 0, r] }); for (const s of [-1, 1]) add(y, box(.22, .5, .7, .08), forged, { at: [s * .42, 0, r ? -.12 : .12] }); add(y, cyl(.13, 1), steel, { rot: [0, 0, H] }); } add(ps, cyl(.5, 3.4), tubeM, { at: [0, 0, -8], rot: [H, 0, 0] }); add(ps, box(.05, .04, 3.3), mat(0xf2c230), { at: [0, .5, -8], hull: false });
  // เฟืองบายศรีและเสื้อเฟืองดอกจอก
  const ca = group(root), rg = group(ca, { rot: [0, H, 0], part: 'ring' }), gold = mat(0xd99a34, 'steel'); add(rg, bevel(2.42, RING, .34, .8, 1.32, .16, .09), gold, { at: [0, 0, -.98] }); add(rg, ring(2.36, 1.3, .3), gold, { at: [0, 0, -1.12] }); bolts(rg, around(10, 1.6, -.72, () => [H, 0, 0]), .1); bolts(rg, around(10, 1.6, -1.27, () => [-H, 0, 0]), .12);
  const cg = group(ca, { rot: [0, H, 0], part: 'carrier' }), grey = mat(0x8e98a3, 'cast'); add(cg, ring(1.78, .42, .24), grey, { at: [0, 0, -1.02] }); add(cg, ring(1.35, .42, .24), grey, { at: [0, 0, 1.06] }); for (const s of [-1, 1]) add(cg, ring(.6, .42, .75), mat(0xb9c1ca, 'turned'), { at: [0, 0, s * 1.45] });
  for (const s of [-1, 1]) { add(cg, box(.9, .26, 2, .06), grey, { at: [0, s * 1.24, 0] }); for (const q of [-1, 1]) add(cg, box(.2, .3, 2, .06), grey, { at: [q * 1.22, s * .42, 0] }); }
  // เฟืองดอกจอกและเฟืองข้าง
  const rs = .84, rp = .6, k = .58, yel = mat(0xf0c02e, 'steel'); add(ca, cyl(.15, 2.7), steel, { part: 'pin' });
  const sp = [1, -1].map(s => { const g = group(ca, { at: [0, s * rs, 0], rot: [s * H, 0, 0], part: 'spider' }), q = group(g); add(q, bevel(rp, 10, rs * (1 - k), k, .17, 0, .09), yel); add(q, cyl(.4, .16), yel, { at: [0, 0, -.07], rot: [H, 0, 0] }); return q; });
  const ax = [-1, 1].map(s => { const g = group(root), c = s < 0 ? mat(0x35a56b, 'steel') : mat(0xd9512f, 'steel'), q = group(g, { at: [s * rp, 0, 0], rot: [0, -s * H, 0], part: 'side' }); add(q, bevel(rs, 14, rp * (1 - k), k, .24, 0, .09), c); add(q, cyl(.42, .5), c, { at: [0, 0, -.25], rot: [H, 0, 0] }); add(g, cyl(.23, 5.9), c, { at: [s * 3.9, 0, 0], rot: [0, 0, H], part: 'axle' }); add(g, box(5.2, .035, .035), mat(0xffffff), { at: [s * 3.9, .235, 0], hull: false, part: 'axle' }); add(g, cyl(.85, .2), forged, { at: [s * 6.6, 0, 0], rot: [0, 0, H], part: 'axle' });
    const w = makeWheel(g, { R: 2.5, r: 1.6, w: 1.5, at: [s * 7.5, 0, 0], rot: [0, s * H, 0] }); add(w, box(.3, .06, 1.2), mat(0xffd34a), { at: [0, 2.49, 0], hull: false }); return g; });
  // พื้นถนนใต้ล้อ
  const roadM = [-1, 1].map(s => { const m = new THREE.MeshStandardMaterial({ color: 0x50565f, roughness: .9 }); add(root, box(2.6, .2, 9), m, { at: [s * 7.5, -2.62, 0], part: 'road' }); return m; }), dash = many(root, box(.16, .02, .9), mat(0xffffff), Array.from({ length: 10 }, () => [0, -2.51, 0]), { hull: false, shadow: false, part: 'road' }), q = new THREE.Object3D(), ice = new THREE.Color(0xbfe4f5), tar = new THREE.Color(0x50565f), spray = dots(root, 26, .07, 0xe9f7ff), flow = dots(root, 30, .11, 0xff7a1a);
  dash.frustumCulled = false;
  let a = 0, l = 0, r = 0, t = 0, dl = 0, dr = 0, f = 0;
  return {
    update(dt) {
      const s = split(st), run = st.playing ? dt * .022 : 0; a += s.c * run; l += s.L * run; r += s.R * run; t += run ? dt : 0;
      ca.rotation.x = -a; ax[0].rotation.x = -l; ax[1].rotation.x = -r; pn.rotation.z = ps.rotation.z = a * RING / PIN;
      const sg = -(l - a) * rs / rp; sp[0].rotation.z = -sg; sp[1].rotation.z = -sg;
      f = ease(f, st.road === 'ice' ? 1 : 0, dt, 4); roadM[0].color.lerpColors(tar, ice, f); roadM[0].roughness = mix(.9, .12, f);
      dl += (st.road === 'ice' ? 0 : s.L) * run * 2.5; dr += s.R * run * 2.5; for (let i = 0; i < 10; i++) { const m = i < 5 ? dl : dr; q.position.set(i < 5 ? -8.6 : 8.6, -2.51, ((i % 5) * 1.8 + m) % 9 - 4.5); q.updateMatrix(); dash.setMatrixAt(i, q.matrix); } dash.instanceMatrix.needsUpdate = true;
      spray.set(i => { const u = (i / 26 + t * 1.4) % 1; return [-7.5 + (i * .618 % 1 - .5) * 1.4, -2.4 + Math.sin(u * 3) * 1.1, 1 + u * 3.4, f > .5 && s.L > 5 ? 1.2 * (1 - u) : 0]; });
      const go = s.c > 1 ? 1 : 0; flow.set(i => { const u = (i / 30 + t * .3) % 1, side = i % 2 ? 1 : -1; return u < .5 ? [0, .75, mix(-9, -2.6, u * 2), go] : [side * mix(1.2, 6.4, u * 2 - 1), .5, 0, go * (st.road === 'ice' && side > 0 ? .5 : 1)]; });
    }
  };
}

const N = { speed: 20, steer: 0, road: 'dry' };
export default {
  id: 'differential', title: 'เฟืองท้าย', en: 'Differential',
  view: { from: [6, 17, 20], at: [0, -.5, -1.1], size: [18.6, 11.6], turn: 70 },
  state: { ...N },
  build,
  live: st => { const s = say(st), d = split(st); return `<b>${s[0]}</b><span>ล้อซ้าย ${d.L.toFixed(0)} ล้อขวา ${d.R.toFixed(0)} รอบ/นาที</span>`; },
  parts: [
    { id: 'prop', key: 1, name: 'เพลากลาง', en: 'Propeller shaft', at: [.3, .3, -8.4], text: 'พากำลังจากเกียร์หน้ารถมาที่เพลาท้าย ข้อต่อกากบาทให้เพลาหักมุมได้ตามช่วงล่าง' },
    { id: 'pinion', key: 1, still: 1, name: 'เฟืองเดือยหมู', en: 'Drive pinion', at: [.3, .4, -2.6], text: 'เฟืองเล็ก 11 ฟัน เปลี่ยนทิศการหมุน 90 องศา และขับเฟืองใหญ่' },
    { id: 'ring', key: 1, still: 2, name: 'เฟืองบายศรี', en: 'Ring gear', at: [-1.2, 1.9, -1], text: 'เฟืองใหญ่ 41 ฟัน หมุนช้าลง 41 ÷ 11 = 3.73 เท่า แรงบิดจึงเพิ่มเท่ากัน' },
    { id: 'carrier', key: 1, still: 2, name: 'เสื้อเฟืองดอกจอก', en: 'Differential case', at: [.3, 1.3, .8], text: 'ขันติดกับเฟืองบายศรี หมุนพาเฟืองดอกจอกไปทั้งชุด' },
    { id: 'spider', key: 1, still: 2, name: 'เฟืองดอกจอก', en: 'Spider gear', at: [.35, .2, -.1], text: 'ชิ้นสำคัญของบทนี้ วิ่งตรงจะไม่หมุนรอบตัวเอง เลี้ยวแล้วหมุนเพื่อให้สองล้อเร็วไม่เท่ากัน' },
    { id: 'pin', name: 'แกนเฟืองดอกจอก', en: 'Pinion shaft', text: 'รับแรงบิดทั้งหมดของรถ ขาดหรือสึกแล้วเฟืองพังทั้งชุด' },
    { id: 'side', key: 1, still: 2, name: 'เฟืองข้าง', en: 'Side gear', at: [.3, .75, 0], text: 'ข้างละตัว สวมกับเพลาข้าง สีเขียวคือซ้าย สีแดงคือขวา' },
    { id: 'axle', key: 1, name: 'เพลาข้าง', en: 'Axle shaft', at: [-4.6, .25, 0], text: 'ส่งแรงหมุนไปถึงล้อ แต่ละข้างแยกจากกัน' },
    { id: 'wheel', key: 1, still: 2, name: 'ล้อ', en: 'Wheel', at: [0, 1.6, .5], text: 'แถบสีเหลืองช่วยให้เห็นว่าล้อไหนหมุนเร็วกว่า' },
    { id: 'tyre', name: 'ยาง', en: 'Tyre', text: 'ขนาดยางหน้าหลังซ้ายขวาต้องเท่ากัน ไม่อย่างนั้นเฟืองดอกจอกทำงานตลอดเวลาและสึกเร็ว' },
    { id: 'bearing', name: 'ลูกปืนเฟืองท้าย', en: 'Bearings', text: 'รับแรงหนักมาก เสียแล้วมีเสียงหอนตามความเร็วรถ' },
    { id: 'housing', key: 1, name: 'เสื้อเพลาท้าย', en: 'Axle housing', at: [2.6, 0, 1.4], text: 'หุ้มเฟืองและกักน้ำมัน ในโมเดลตัดครึ่งบนออก' },
    { id: 'oil', key: 1, name: 'น้ำมันเฟืองท้าย', en: 'Gear oil', at: [.6, .05, 1.9], text: 'เฟืองบายศรีวักน้ำมันขึ้นมาหล่อลื่น ใช้น้ำมันเกียร์ตามเบอร์ในคู่มือ เปลี่ยนตามระยะ' },
    { id: 'road', name: 'พื้นถนน', en: 'Road', text: 'เลือกพื้นลื่นใต้ล้อซ้ายเพื่อดูจุดอ่อนของเฟืองท้ายธรรมดา' }
  ],
  overview: `<p class="lead">ตอนเลี้ยว ล้อนอกโค้งวิ่งไกลกว่าล้อในโค้ง ถ้าสองล้อต่อกันด้วยเพลาตัน ล้อหนึ่งต้องไถลไปกับถนน เฟืองท้ายแก้ปัญหานี้</p>
  <h3>ทำงาน 3 อย่างพร้อมกัน</h3><ol><li>เปลี่ยนทิศการหมุน 90 องศา</li><li>ลดรอบ เพิ่มแรงบิด</li><li>ให้สองล้อหมุนเร็วต่างกันได้</li></ol>
  <h3>กฎที่จริงเสมอ</h3><p>รอบล้อซ้าย + รอบล้อขวา = 2 × รอบเฟืองบายศรี ล้อหนึ่งเร็วขึ้นเท่าไร อีกล้อช้าลงเท่านั้น</p>
  <h3>จุดอ่อน</h3><p>แรงบิดแบ่งให้สองล้อเท่ากันเสมอ ถ้าล้อหนึ่งอยู่บนโคลน รับแรงได้นิดเดียว อีกล้อก็ได้แรงแค่นั้น รถจึงติดหล่ม ลิมิเต็ดสลิปช่วยเรื่องนี้</p>
  <div class="danger"><b>ความปลอดภัย</b> ยกรถต้องมีขาตั้งรับ ล้อที่ลอยอยู่ข้างเดียวหมุนเร็วเป็น 2 เท่าของที่มาตรวัดบอก ห้ามเร่งเครื่องขณะมีคนอยู่ใกล้ล้อหรือเพลากลาง</div>`,
  steps: [
    { title: 'กำลังมาจากเพลากลาง', text: 'เฟืองเดือยหมูหมุนเฟืองบายศรี ทิศเปลี่ยนไป 90 องศา รอบลดลง 3.73 เท่า', set: { ...N }, focus: 'pinion' },
    { title: 'วิ่งตรง', text: 'เสื้อเฟืองพาเฟืองดอกจอกหมุนไปทั้งชุด เฟืองดอกจอกไม่หมุนรอบตัวเอง สองล้อจึงเร็วเท่ากัน', set: { ...N }, focus: 'carrier' },
    { title: 'เลี้ยวขวา', text: 'ล้อขวาอยู่ในโค้งจึงช้าลง เฟืองดอกจอกหมุนรอบตัวเอง ส่งความเร็วที่หายไปให้ล้อซ้าย', set: { ...N, steer: 35 }, focus: 'spider' },
    { title: 'เลี้ยวซ้าย', text: 'กลับกัน ล้อขวาเร็วขึ้น ผลรวมของสองล้อเท่าเดิม', set: { ...N, steer: -35 }, focus: 'side' },
    { title: 'ล้อซ้ายอยู่บนพื้นลื่น', text: 'ล้อซ้ายหมุนฟรีเร็วเป็น 2 เท่า ล้อขวาอยู่นิ่ง รถไม่ไปไหน ค่อย ๆ เร่งและหาวัสดุรองล้อ ไม่เร่งจนล้อขุดลึก', set: { ...N, road: 'ice' }, focus: 'wheel' }
  ],
  controls: [
    { type: 'range', key: 'speed', label: 'ความเร็วรถตามมาตรวัด', min: 0, max: 60, step: 5, fmt: v => v + ' กม./ชม.' },
    { type: 'range', key: 'steer', label: 'มุมเลี้ยว', min: -40, max: 40, step: 5, fmt: v => +v ? `${v > 0 ? 'ขวา' : 'ซ้าย'} ${Math.abs(v)}°` : 'ตรง' },
    { type: 'seg', key: 'road', label: 'พื้นใต้ล้อซ้าย', options: [['dry', 'ถนนแห้ง'], ['ice', 'โคลนหรือพื้นลื่น']] }
  ],
  readout: st => {
    const d = split(st), s = say(st), ice = st.road === 'ice';
    return { big: s, rows: [['เพลากลาง', d.prop.toFixed(0) + ' รอบ/นาที'], ['เฟืองบายศรี', d.c.toFixed(0) + ' รอบ/นาที'], ['ล้อซ้าย', d.L.toFixed(0) + ' รอบ/นาที'], ['ล้อขวา', d.R.toFixed(0) + ' รอบ/นาที'], ['แรงบิดต่อล้อ', `${d.tq} นิวตันเมตร เท่ากันสองข้าง`]],
      note: ice ? '<b>มาตรวัดบอกว่ารถวิ่ง แต่รถอยู่กับที่</b> แรงบิดสองล้อเท่ากันเสมอ ล้อลื่นรับได้น้อย ล้อที่เกาะถนนจึงได้น้อยตาม' : `${d.L.toFixed(0)} + ${d.R.toFixed(0)} = 2 × ${d.c.toFixed(0)} (ปัดเศษ) ตัวเลขคิดจากยางรัศมี 30 ซม. ภาพหมุนช้ากว่าของจริง`, warn: ice && st.speed > 0 };
  },
  quiz: [
    { q: 'ทำไมรถต้องมีเฟืองท้าย', c: ['ให้รถเบาลง', 'ให้ล้อซ้ายและขวาหมุนเร็วต่างกันได้ตอนเลี้ยว', 'ให้เบรกดีขึ้น', 'ให้แอร์เย็น'], a: 1, why: 'ล้อนอกโค้งวิ่งไกลกว่า จึงต้องหมุนมากกว่า' },
    { q: 'วิ่งทางตรง เฟืองดอกจอกเป็นอย่างไร', c: ['หมุนรอบตัวเองเร็วมาก', 'ถูกพาไปทั้งชุด ไม่หมุนรอบตัวเอง', 'หยุดนิ่งกับพื้น', 'หลุดออก'], a: 1, why: 'สองล้อเร็วเท่ากัน เฟืองดอกจอกจึงไม่ต้องหมุนชดเชย' },
    { q: 'เฟืองบายศรีหมุน 100 รอบ ล้อซ้ายหมุน 120 รอบ ล้อขวาหมุนกี่รอบ', c: ['80', '100', '120', '220'], a: 0, why: 'ผลรวมเท่ากับ 2 × 100 = 200 จึงเหลือ 200 − 120 = 80' },
    { q: 'ล้อซ้ายจมโคลนหมุนฟรี ทำไมล้อขวาไม่ช่วยดันรถ', c: ['ล้อขวาเสีย', 'แรงบิดสองล้อเท่ากัน จึงได้น้อยตามล้อที่ลื่น', 'น้ำมันหมด', 'เบรกติด'], a: 1, why: 'เฟืองท้ายธรรมดาแบ่งแรงบิดเท่ากันเสมอ' },
    { q: 'เฟืองเดือยหมู 11 ฟัน เฟืองบายศรี 41 ฟัน อัตราทดประมาณเท่าใด', c: ['0.27', '3.73', '11', '52'], a: 1, why: '41 ÷ 11 = 3.73 รอบลดลงและแรงบิดเพิ่มขึ้นเท่านี้' }
  ]
};
