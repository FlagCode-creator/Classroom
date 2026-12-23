import { THREE, D, add, many, group, mat, box, cyl, poly, slab, ring, gear, coil, lathe, bolts, dots, clamp, mix } from '../kit.js';
import { ds, metals, bearing } from './engine-kit.js';
import { bevel, makeWheel, around, ease } from './chassis-kit.js';
import { half } from './show-kit.js';

const H = Math.PI / 2, MU = { ice: 60, wet: 220, dry: 900 };
/** แรงบิดที่แต่ละล้อได้; kind: open = ธรรมดา, clutch = แผ่นคลัตช์, lock = ล็อกตาย */
export function grip(st) {
  const cap = MU[st.road], worn = st.fault === 'worn', want = +st.torque, bias = st.kind === 'open' || (st.kind === 'clutch' && worn) ? 1 : st.kind === 'lock' ? 1e9 : 3, pre = st.kind === 'clutch' && !worn ? 60 : 0;
  let L = Math.min(want / 2, cap), R = want / 2; const spin = want / 2 > cap; if (spin) R = Math.min(want - L, L * bias + pre, 900);
  const slip = spin && L + R < want - 1;
  return { L, R, spin: slip, sum: L + R, kn: (L + R) / .3 / 1000, ok: (L + R) / .3 > 900 };
}
const NAME = { open: 'เฟืองท้ายธรรมดา', clutch: 'ลิมิเต็ดสลิป', lock: 'ล็อกตาย' };

function build(root, st) {
  const { steel, forged, alu, cut, brass, hole } = metals(), ca = group(root, { rot: [0, 0, -H] });    // แกน y ของ ca ชี้ขวา
  // เสื้อเฟืองผ่าครึ่ง
  half(ca, [[.75, -3.2], [1.1, -3.2], [1.1, -2.45], [2.35, -2.3], [2.35, 2.3], [1.1, 2.45], [1.1, 3.2], [.75, 3.2], [.75, 2.25], [2.05, 2.1], [2.05, -2.1], [.75, -2.25]], ds(0x77828e, 'cast'), { part: 'carrier' });
  const rg = group(root, { part: 'ring', at: [-1.7, 0, 0], rot: [0, H, 0] }), gold = mat(0xd99a34, 'steel', { clippingPlanes: [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)], side: 2 }); add(rg, bevel(3.7, 41, .5, .84, 2.36, .16, .12), gold, { hull: false }); add(rg, ring(3.6, 2.36, .4), gold, { at: [0, 0, -.35], hull: false }); const pn = group(root, { at: [0, 0, -4.1], part: 'pinion' }); add(pn, bevel(.85, 11, 1.2, .66, .2, .5, .12), mat(0x3f86cf, 'steel')); add(pn, cyl(.4, 3), mat(0x3f86cf, 'steel'), { at: [0, 0, -1.8], rot: [H, 0, 0] });
  const spin = group(root), rs = .95, rp = .78, k = .55, yel = mat(0xf0c02e, 'steel'); add(root, cyl(.18, 3.9), steel, { part: 'pin' });
  const sp = [1, -1].map(s => { const g = group(root, { at: [0, s * 1.05, 0], rot: [s * H, 0, 0], part: 'spider' }), q = group(g); add(q, bevel(rp, 10, .55, k, .2, 0, .1), yel); add(q, cyl(.52, .3), yel, { at: [0, 0, -.35], rot: [H, 0, 0] }); return q; }); void spin;
  // เฟืองข้างและแผ่นคลัตช์
  const sides = [-1, 1].map(s => { const c = s < 0 ? mat(0x35a56b, 'steel') : mat(0xd9512f, 'steel'), g = group(root, { at: [s * .8, 0, 0], rot: [0, -s * H, 0], part: 'side' }), q = group(g); add(q, bevel(rs, 14, .5, k, .3, 0, .1), c); add(q, cyl(.62, 1.3), c, { at: [0, 0, -.8], rot: [H, 0, 0] }); many(q, box(.09, .1, 1), c, around(18, .63, -.8, a => [0, 0, a])); return q; });
  const plates = [-1, 1].map(s => { const g = group(root), fr = new THREE.MeshStandardMaterial({ color: 0xa8743c, roughness: .8, emissive: 0xff5a1a, emissiveIntensity: 0 }), ps = Array.from({ length: 8 }, (_, i) => { const p = group(g, { at: [s * (1.28 + i * .12), 0, 0], rot: [0, H, 0], part: i % 2 ? 'steelp' : 'friction' }); add(p, ring(i % 2 ? 2.02 : 1.75, i % 2 ? .85 : .7, i % 2 ? .055 : .07), i % 2 ? steel : fr); if (i % 2) many(p, box(.3, .4, .055), steel, around(4, 1.98, 0, a => [0, 0, a], .78)); else add(p, box(.6, .1, .01), mat(0xffffff), { at: [0, 1.3, 0], hull: false }); return p; }); return { ps, fr, s }; });
  // สปริงกดล่วงหน้า
  const sg = [-1, 1].flatMap(x => [-1, 1].map(z => add(root, coil(.14, .95, 6, .035), mat(0x3f86cf, 'paint'), { at: [-.48, x * .42, z * .38], rot: [0, 0, -H], part: 'preload' })));
  void sg;
  // เพลาข้างและล้อ
  const ax = [-1, 1].map(s => { const c = s < 0 ? mat(0x35a56b, 'steel') : mat(0xd9512f, 'steel'), g = group(root); add(g, cyl(.29, 6.6), c, { at: [s * 4.4, 0, 0], rot: [0, 0, H], part: 'axle' }); add(g, box(4, .04, .05), mat(0xffffff), { at: [s * 5.3, .29, 0], hull: false, part: 'axle' }); const w = makeWheel(g, { R: 2.9, r: 1.85, w: 1.7, at: [s * 8.4, 0, 0], rot: [0, s * H, 0] }); add(w, box(.34, .06, 1.4), mat(0xffd34a), { at: [0, 2.89, 0], hull: false }); bearing(root, [s * 2.85, 0, 0], 1.05, 'bearing').rotation.y = H; return g; });
  const roadM = [-1, 1].map(s => { const m = new THREE.MeshStandardMaterial({ color: 0x50565f, roughness: .9 }); add(root, box(3, .2, 7.5), m, { at: [s * 8.4, -3.02, 0], part: 'road' }); return m; }), cT = { ice: new THREE.Color(0xbfe4f5), wet: new THREE.Color(0x4a6076), dry: new THREE.Color(0x50565f) };
  // แท่งแรงบิดเหนือล้อ
  const bar = [-1, 1].map(s => { const g = group(root, { at: [s * 8.4, 3.5, 0], part: 'meter' }); add(g, box(1, .1, 1), forged); const m = add(g, new THREE.BoxGeometry(.7, 1, .7).translate(0, .5, 0), mat(s < 0 ? 0x35a56b : 0xd9512f, 'gloss')); return m; }); const flow = dots(root, 40, .12, 0xff7a1a), smoke = dots(root, 20, .1, 0xe9f7ff);
  let a = 0, l = 0, r = 0, t = 0, h = [0, 0], sq = 0;
  return {
    update(dt) {
      const q = grip(st), run = st.playing ? dt : 0, v = 1.6, L = q.spin ? 2 * v : v, R = q.spin ? 0 : v; const kR = st.kind === 'clutch' && q.spin ? .35 : 0; a += run * v; l += run * (L - kR * v); r += run * (R + kR * v); t += run;
      ca.rotation.set(0, 0, -H); rg.rotation.set(0, H, a, 'YXZ'); pn.rotation.z = -a * 41 / 11; const dg = (l - a) * rs / rp; sp[0].rotation.z = dg; sp[1].rotation.z = dg; sides[0].rotation.z = -(l - a); sides[1].rotation.z = (r - a);
      ax[0].rotation.x = l; ax[1].rotation.x = r; const on = st.kind !== 'open', load = on ? clamp(q.sum / 600 + .15) : 0; sq = ease(sq, st.kind === 'open' ? 0 : 1, dt); plates.forEach((p, j) => { p.fr.emissiveIntensity = st.fault === 'worn' || st.kind !== 'clutch' ? 0 : load * (q.spin ? 1 : .35); p.ps.forEach((g, i) => { g.visible = st.kind !== 'open'; g.position.x = p.s * (1.3 + i * mix(.13, .105, st.fault === 'worn' ? 0 : load)); if (i % 2 === 0) g.rotation.set(0, H, (j ? r : l) - a, 'YXZ'); }); });
      h = h.map((x, i) => ease(x, (i ? q.R : q.L) / 300 + .02, dt)); bar.forEach((m, i) => { m.scale.y = h[i]; }); roadM[0].color.lerp(cT[st.road], dt ? 1 - Math.exp(-dt * 5) : 1); roadM[0].roughness = st.road === 'dry' ? .9 : .2;
      flow.set(i => { const u = (i / 40 + t * .28) % 1, s = i % 2 ? 1 : -1, w = clamp((s < 0 ? q.L : q.R) / 250, .12, 1.3); return u < .4 ? [0, .9, mix(-7, -4, u / .4), 1] : [s * mix(2.6, 7.2, (u - .4) / .6), .55, .2, w]; }); smoke.set(i => { const u = (i / 20 + t) % 1; return [-8.4 + (i * .618 % 1 - .5) * 1.4, -2.8 + Math.sin(u * 3), 1 + u * 3, q.spin ? 1.3 * (1 - u) : 0]; });
    }
  };
}

const N = { kind: 'clutch', road: 'ice', torque: 300, fault: 'none' };
export default {
  id: 'lsd', title: 'ลิมิเต็ดสลิป', en: 'Limited-slip differential',
  view: { from: [3, 9, 29], at: [0, .1, 0], size: [21, 12.6], turn: 60 },
  state: { ...N }, build,
  live: st => { const g = grip(st); return `<b>${g.ok ? 'รถขยับได้' : 'รถติดอยู่กับที่'}</b><span>แรงบิดล้อซ้าย ${g.L.toFixed(0)} ล้อขวา ${g.R.toFixed(0)} N·m</span>`; },
  parts: [
    { id: 'carrier', key: 1, name: 'เสื้อเฟือง', en: 'Case', at: [-2.35, .4, .1], text: 'หุ้มเฟืองดอกจอกและชุดแผ่นคลัตช์ ผ่าครึ่งให้เห็นข้างใน' },
    { id: 'ring', key: 1, still: 1, name: 'เฟืองบายศรี', en: 'Ring gear', at: [.5, 3.5, 0], text: 'รับกำลังจากเพลากลาง พาเสื้อเฟืองหมุน' },
    { id: 'pinion', name: 'เฟืองเดือยหมู', en: 'Pinion', text: 'ขับเฟืองบายศรี' },
    { id: 'spider', key: 1, name: 'เฟืองดอกจอก', en: 'Spider gear', at: [.4, .3, .2], text: 'เหมือนเฟืองท้ายธรรมดา ยังให้ล้อสองข้างหมุนต่างกันได้ตอนเลี้ยว' },
    { id: 'pin', name: 'แกนเฟืองดอกจอก', en: 'Cross shaft', text: 'รับแรงจากเสื้อเฟือง' },
    { id: 'side', key: 1, name: 'เฟืองข้าง', en: 'Side gear', at: [.3, .7, -.1], text: 'มีร่องด้านหลังให้แผ่นฝืดสวม แรงบิดยิ่งมาก เฟืองยิ่งถ่างออกไปกดแผ่นคลัตช์' },
    { id: 'friction', key: 1, name: 'แผ่นฝืด', en: 'Friction plates', at: [0, -1.4, .2], text: 'หมุนไปกับเฟืองข้าง เรืองแสงเมื่อรับแรง' },
    { id: 'steelp', key: 1, name: 'แผ่นเหล็ก', en: 'Steel plates', at: [0, 1.8, .2], text: 'หูเกี่ยวเสื้อเฟือง หมุนไปกับเสื้อ สองแบบเรียงสลับกัน' },
    { id: 'preload', key: 1, name: 'สปริงกดล่วงหน้า', en: 'Preload springs', at: [0, -.42, .4], text: 'กดแผ่นไว้ตลอด แม้ล้อหนึ่งไม่มีแรงยึดเลยก็ยังส่งแรงได้บ้าง' },
    { id: 'axle', name: 'เพลาข้าง', en: 'Axle shafts', text: 'เขียวซ้าย แดงขวา' },
    { id: 'bearing', name: 'ลูกปืน', en: 'Bearings', text: 'รองรับเสื้อเฟือง' },
    { id: 'wheel', key: 1, still: 2, name: 'ล้อ', en: 'Wheel', at: [0, 1.9, .6], text: 'ล้อซ้ายอยู่บนพื้นที่เลือก ล้อขวาอยู่บนถนนแห้งเสมอ' },
    { id: 'tyre', name: 'ยาง', en: 'Tyre', text: 'แรงยึดของยางเป็นตัวกำหนดว่าแรงบิดลงพื้นได้เท่าใด' },
    { id: 'meter', key: 1, name: 'แท่งแรงบิด', en: 'Torque bar', at: [-.45, .15, .3], text: 'ความสูงของแท่งคือแรงบิดที่ล้อนั้นได้จริง' },
    { id: 'road', name: 'พื้นถนน', en: 'Road', text: 'พื้นใต้ล้อซ้ายเปลี่ยนได้' }
  ],
  overview: `<p class="lead">เฟืองท้ายธรรมดาแบ่งแรงบิดเท่ากันเสมอ ล้อหนึ่งอยู่บนโคลนได้แรง 60 อีกล้อก็ได้แค่ 60 รถจึงติดหล่ม ลิมิเต็ดสลิปเพิ่มแผ่นคลัตช์เพื่อโอนแรงไปล้อที่ยังเกาะถนน</p>
  <h3>เทียบสามแบบ</h3><table><thead><tr><th>แบบ</th><th>ล้อหนึ่งลื่น</th><th>เลี้ยวบนถนนแห้ง</th></tr></thead><tbody><tr><td>ธรรมดา</td><td>ติดหล่ม</td><td>ดีที่สุด</td></tr><tr><td>ลิมิเต็ดสลิป</td><td>ไปต่อได้</td><td>ดี</td></tr><tr><td>ล็อกตาย</td><td>ดีที่สุด</td><td>ยางไถล เพลาเครียด</td></tr></tbody></table>
  <h3>ตัวคูณแรงบิด</h3><p>แบบแผ่นคลัตช์ทั่วไปส่งแรงให้ล้อที่เกาะได้ราว 2–4 เท่าของล้อที่ลื่น ในบทนี้ใช้ 3 เท่า บวกแรงกดของสปริง 60 นิวตันเมตร</p>
  <h3>น้ำมันต้องถูกชนิด</h3><p>ใช้น้ำมันเฟืองท้ายที่ระบุ LS หรือเติมสารลดเสียงสั่น ใช้ผิดแล้วเลี้ยวมีเสียงกึกกัก</p>
  <div class="danger"><b>อันตราย</b> รถลิมิเต็ดสลิปที่ยกล้อเดียว ถ้าติดเครื่องเข้าเกียร์ ล้อที่ยังแตะพื้นจะขับรถพุ่งตกแม่แรง ต้องยกให้ล้อขับลอยทั้งสองข้างบนขาตั้ง</div>`,
  steps: [
    { title: 'แบบธรรมดาบนน้ำแข็ง', text: 'ล้อซ้ายหมุนฟรี ล้อขวาได้แรงเท่าล้อที่ลื่น', set: { ...N, kind: 'open' }, focus: 'spider' },
    { title: 'ใส่แผ่นคลัตช์', text: 'แผ่นฝืดกับแผ่นเหล็กเรียงสลับสองข้าง', set: { ...N }, focus: 'friction' },
    { title: 'ล้อหมุนต่างกัน แผ่นเสียดสี', text: 'แรงเสียดทานฉุดล้อที่หมุนฟรี โอนแรงไปล้อขวา', set: { ...N }, focus: 'steelp' },
    { title: 'สปริงช่วยตั้งต้น', text: 'แม้พื้นลื่นมาก สปริงยังกดแผ่นไว้', set: { ...N, torque: 200 }, focus: 'preload' },
    { title: 'แผ่นคลัตช์สึก', text: 'กลับไปเหมือนเฟืองท้ายธรรมดา', set: { ...N, fault: 'worn' }, focus: 'meter' }
  ],
  controls: [
    { type: 'seg', key: 'kind', label: 'แบบเฟืองท้าย', options: [['open', 'ธรรมดา'], ['clutch', 'ลิมิเต็ดสลิป'], ['lock', 'ล็อกตาย']] },
    { type: 'seg', key: 'road', label: 'พื้นใต้ล้อซ้าย', options: [['ice', 'น้ำแข็งหรือโคลน'], ['wet', 'เปียก'], ['dry', 'แห้ง']] },
    { type: 'range', key: 'torque', label: 'แรงบิดที่เพลา', min: 100, max: 800, step: 20, fmt: v => v + ' N·m' },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['worn', 'แผ่นคลัตช์สึก']] }
  ],
  readout: st => { const g = grip(st); return { big: [g.sum.toFixed(0) + ' N·m', 'แรงบิดรวมที่ลงพื้นได้'], rows: [['แบบ', NAME[st.kind]], ['ล้อซ้าย', g.L.toFixed(0) + ' N·m'], ['ล้อขวา', g.R.toFixed(0) + ' N·m'], ['แรงผลักรถ', (g.kn * 1000).toFixed(0) + ' N']], note: st.fault === 'worn' && st.kind === 'clutch' ? '<b>แผ่นคลัตช์สึก</b> ไม่มีแรงกด ทำงานเหมือนเฟืองท้ายธรรมดา เปลี่ยนชุดแผ่นและตั้งระยะใหม่' : g.ok ? 'บทนี้กำหนดให้รถต้องการแรงผลักอย่างน้อย 900 นิวตันจึงขึ้นจากหล่มได้' : 'แรงผลักไม่ถึง 900 นิวตัน รถไม่ขยับ ลองเปลี่ยนแบบเฟืองท้าย', warn: !g.ok || st.fault === 'worn' }; },
  quiz: [
    { q: 'เฟืองท้ายธรรมดา ล้อซ้ายบนน้ำแข็งรับได้ 60 นิวตันเมตร ล้อขวาได้เท่าใด', c: ['0', '60', '180', '600'], a: 1, why: 'แบบธรรมดาแบ่งแรงบิดเท่ากันเสมอ' },
    { q: 'อะไรทำให้ลิมิเต็ดสลิปโอนแรงบิดได้', c: ['แผ่นคลัตช์เสียดสีกัน', 'น้ำมันเบรก', 'ลมยาง', 'สายพาน'], a: 0, why: 'แรงเสียดทานฉุดล้อที่หมุนฟรีและส่งไปอีกข้าง' },
    { q: 'ตัวคูณ 3 เท่า ล้อลื่นรับ 60 สปริงเพิ่มอีก 60 ล้อที่เกาะได้เท่าใด', c: ['120', '180', '240', '360'], a: 2, why: '60 × 3 + 60 = 240' },
    { q: 'ทำไมไม่ใช้แบบล็อกตายกับรถถนนทั่วไป', c: ['แพงเกินไป', 'เลี้ยวแล้วยางไถลและเพลาเครียด', 'เบาเกินไป', 'ถอยหลังไม่ได้'], a: 1, why: 'ล้อนอกกับล้อในต้องหมุนไม่เท่ากันตอนเลี้ยว' },
    { q: 'ซ่อมรถลิมิเต็ดสลิปที่ต้องหมุนล้อด้วยเครื่อง ต้องยกอย่างไร', c: ['ยกล้อเดียว', 'ยกล้อขับทั้งสองข้างบนขาตั้ง', 'ไม่ต้องยก', 'ยกเฉพาะด้านหน้า'], a: 1, why: 'ล้อที่แตะพื้นยังมีแรงขับ รถอาจพุ่งตกแม่แรง' }
  ]
};
