import { THREE, D, add, many, group, mat, clear, box, cyl, poly, slab, rbox, ring, gear, lathe, curve, tube, bolts, dots, clamp, mix } from '../kit.js';
import { ds, metals } from './engine-kit.js';
import { bevel, makeWheel, around, ease } from './chassis-kit.js';
import { screen, ink } from './show-kit.js';

const H = Math.PI / 2, LOW = 2.5, CAP = { dry: 1400, wet: 700, mud: 260 };
/** แรงบิดที่ล้อหน้าและหลัง (รวมสองข้าง) และรถไปได้หรือไม่ */
export function drive(st) {
  const four = st.mode !== '2H', low = st.mode === '4L', want = 260 * (low ? LOW : 1) * 3.7 * (st.throttle / 100), f = CAP[st.front] * 2, r = CAP[st.rear] * 2;
  const F = four ? Math.min(want / 2 + Math.max(0, want / 2 - r), f) : 0, R = Math.min(four ? want - F : want, r), sum = F + R, need = { flat: 250, hill: 1700 }[st.slope];
  return { four, low, F, R, sum, need, ok: sum >= need, slipR: (four ? want / 2 : want) > r, slipF: four && want / 2 > f, kmh: low ? 25 : 80, bind: four && st.front === 'dry' && st.rear === 'dry' && st.turn === 'on' };
}

function build(root, st) {
  const { steel, forged, black, alu, cut, brass, rubber } = metals(), X = 7.2, Y = 4.3;   // หัวรถไปทาง -x
  const frame = mat(0x2f3740, 'powder'); for (const z of [-2, 2]) { add(root, rbox(19, .5, .42, .06), frame, { at: [0, .75, z], part: 'frame' }); } for (const x of [-9, -4.6, 1.5, 5.2, 9]) add(root, rbox(.42, .4, 4, .05), frame, { at: [x, .75, 0], part: 'frame' });
  // เครื่องและเกียร์
  const en = group(root, { at: [-7.4, 1.7, 0], part: 'engine' }); add(en, rbox(3, 1.7, 1.9, .14), mat(0x59697a, 'cast')); add(en, rbox(2.7, .5, 1.3, .12), mat(0xb5231d, 'paint'), { at: [0, 1.05, 0] }); for (const x of [-.9, -.3, .3, .9]) { add(en, cyl(.16, .3), black, { at: [x, 1.42, 0] }); add(en, rbox(.34, .34, .9, .06), alu, { at: [x, .3, 1.2] }); } add(en, cyl(.75, .2), black, { at: [-1.62, -.1, 0], rot: [0, 0, H] }); const gb = group(root, { at: [-4.2, 1.3, 0], part: 'gearbox' }); add(gb, lathe([[.0, -1.7], [1.05, -1.7], [1, -1.1], [.72, -.8], [.62, 1.6], [0, 1.6]]), mat(0xaab3bd, 'cast'), { rot: [0, 0, -H] }); add(gb, cyl(.07, 1.7), steel, { at: [.6, 1.4, 0], rot: [0, 0, -.2] }); add(gb, cyl(.2, .26, .16), black, { at: [.78, 2.3, 0] });
  // กล่องทรานสเฟอร์ผ่าให้เห็นโซ่
  const tc = group(root, { at: [-1.7, .95, 0], part: 'transfer' }); add(tc, slab(poly([[-1.2, 1.1], [1.2, 1.1], [1.2, -.9], [-1.2, -.9]]), 3.6, 1.8), clear(0xaab3bd, .26, { side: 2 })); for (const z of [-1.8, 1.82]) add(tc, slab(poly([[-1.25, 1.15], [1.25, 1.15], [1.25, -.95], [-1.25, -.95]]), .08, z), clear(0x8b96a2, .3)); const gA = group(tc, { at: [.35, .2, -.6], rot: [0, H, 0], part: 'chain' }), gB = group(tc, { at: [.35, -.1, 1.05], rot: [0, H, 0], part: 'chain' }); for (const g of [gA, gB]) add(g, gear(.55, 16, .3, .2, .07), mat(0xf0c02e, 'steel')); const ch = many(tc, box(.34, .1, .16), black, Array.from({ length: 34 }, () => [0, 0, 0]), { part: 'chain' }), O = new THREE.Object3D(); ch.frustumCulled = false; const pl = group(tc, { at: [-.6, .2, -.6], rot: [0, H, 0], part: 'low' }); add(pl, ring(.78, .62, .4), mat(0x3f86cf, 'steel')); const pls = [0, 1, 2].map(i => add(pl, gear(.21, 9, .3, .08, .04), mat(0xd9512f, 'steel'), { at: [.4 * Math.cos(i * 2.09), .4 * Math.sin(i * 2.09), .06] })); void pls; const slv = add(tc, ring(.42, .24, .26), steel, { at: [0, .2, -.6], rot: [0, H, 0], part: 'low' });
  // เพลากลางหน้าและหลัง
  const prop = (x1, y1, z1, x2, y2, z2, c, part) => { const L = Math.hypot(x2 - x1, y2 - y1, z2 - z1), g = group(root, { at: [(x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2], part }); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x2 - x1, y2 - y1, z2 - z1).normalize()); const s = group(g); add(s, cyl(.22, L - .7), c); add(s, box(.04, L - .9, .1), mat(0xffffff), { at: [.22, 0, 0], hull: false }); for (const q of [-1, 1]) { add(s, cyl(.3, .22), forged, { at: [0, q * (L / 2 - .3), 0] }); add(s, box(.5, .3, .16), forged, { at: [0, q * (L / 2 - .1), 0] }); add(s, box(.16, .3, .5), forged, { at: [0, q * (L / 2 + .1), 0] }); } return s; };
  const pr = prop(-.4, 1.15, -.6, X - 1, .15, -.3, mat(0xd9512f, 'steel'), 'rearshaft'), pf = prop(-3.1, .85, 1.05, -X + 1, .15, .95, mat(0x35a56b, 'steel'), 'frontshaft');
  // เพลาหน้าและเพลาหลัง
  const wheels = []; for (const [x, s, c, pt, z0] of [[-X, -1, 0x35a56b, 'frontdiff', .95], [X, 1, 0xd9512f, 'reardiff', -.3]]) { const g = group(root, { at: [x, 0, 0] }), hs = mat(0x59697a, 'cast'); add(g, new THREE.SphereGeometry(.95, 40, 28), hs, { at: [0, 0, z0], part: pt }); add(g, lathe([[.95, -.1], [1.02, 0], [.95, .1]]), steel, { at: [s * .35, 0, z0], rot: [0, 0, H], part: pt }); add(g, cyl(.36, .8, .5), hs, { at: [-s * .95, .05, z0], rot: [0, 0, s * H], part: pt }); add(g, cyl(.32, 7.2), hs, { rot: [H, 0, 0], part: pt }); bolts(g, around(8, .82, 0).map(([a, b]) => [s * .85, a * .7, z0 + b * .7, 0, 0, -s * H]), .07, { part: pt }); for (const q of [-1, 1]) { const st0 = group(g, { at: [0, 0, q * Y] }), w = makeWheel(st0, { R: 1.75, r: 1.05, w: 1.35, rot: [0, q < 0 ? Math.PI : 0, 0] }); add(w, box(.24, .05, 1.1), mat(0xffd34a), { at: [0, 1.75, 0], hull: false }); wheels.push({ st0, w, q, front: s < 0 }); } }
  add(root, cyl(.07, 7.6), steel, { at: [-X + 1.2, .1, 0], rot: [H, 0, 0], part: 'frame' });
  // พื้น
  const colr = { dry: new THREE.Color(0x50565f), wet: new THREE.Color(0x46627a), mud: new THREE.Color(0x7a5232) }, gm = ['front', 'rear'].map((k, i) => { const m = new THREE.MeshStandardMaterial({ color: 0x50565f, roughness: .9 }); add(root, box(9.8, .2, 11.4), m, { at: [i ? 5 : -5, -1.86, 0], part: 'ground' }); return { m, k }; }), flow = dots(root, 60, .15, 0xff7a1a), splash = dots(root, 60, .15, 0x8a6038);
  const scr = screen(root, { at: [1.4, 5.9, -4.6], w: 9.6, h: 3.3, px: 100, draw: (g, w, h) => { const d = drive(st); g.fillStyle = '#16222e'; g.fillRect(0, 0, w, h); const bar = (y, n, v, c) => { ink(g, n, 30, y + 34, 38, '#cfd8e2'); g.fillStyle = '#2b3b4b'; g.fillRect(240, y, 560, 44); g.fillStyle = c; g.fillRect(240, y, 560 * clamp(v / 2600), 44); ink(g, v.toFixed(0), 820, y + 36, 38); }; ink(g, { '2H': 'ขับสองล้อหลัง', '4H': 'ขับสี่ล้อ ความเร็วสูง', '4L': 'ขับสี่ล้อ เกียร์ต่ำ' }[st.mode], 30, 56, 46, '#ffd58a'); ink(g, 'N·m', w - 30, 56, 34, '#9fb4c8', 'right'); bar(86, 'ล้อหน้า', d.F, '#35a56b'); bar(146, 'ล้อหลัง', d.R, '#d9512f'); bar(206, 'รวม', d.sum, d.ok ? '#35c07a' : '#ff6a4a'); g.fillStyle = '#fff'; g.fillRect(240 + 560 * d.need / 2600 - 3, 78, 6, 180); ink(g, 'ขีดสีขาวคือแรงที่ต้องใช้', 30, h - 24, 34, '#9fb4c8'); } });
  let a = 0, f = 0, r = 0, s = 0, t = 0, last = '', stg = 0, tilt = 0;
  return {
    update(dt) {
      const d = drive(st), run = st.playing ? dt * (st.throttle > 5 ? 1 : 0) : 0, base = d.low ? 1 : 2.6, go = d.ok ? base : 0; const wr = d.slipR ? Math.max(go, base * 1.9) : go, wf = d.slipF ? base * 1.9 : go; r -= run * wr * -1; f += run * wf; a += run * base * 3; t += run; void s; stg = ease(stg, st.turn === 'on' ? .45 : 0, dt); tilt = ease(tilt, st.slope === 'hill' ? -.2 : 0, dt, 3); root.rotation.z = tilt;
      for (const w of wheels) { w.st0.rotation.y = w.front ? stg : 0; w.w.rotation.set(0, w.q < 0 ? Math.PI : 0, (w.front ? f : r) * w.q, 'YXZ'); } pr.rotation.y = -r * 3.7; pf.rotation.y = -(d.four ? f * 3.7 : f * 3.7); gA.rotation.set(0, H, (d.four ? a : r * 3.7) * .8, 'YXZ'); gB.rotation.set(0, H, f * 3.7 * .8, 'YXZ'); pl.rotation.set(0, H, d.low ? a : 0, 'YXZ'); slv.position.x = ease(slv.position.x, d.low ? -.32 : .05, dt);
      for (let i = 0; i < 34; i++) { const L = 1.68, per = 2 * L + 2 * Math.PI * .58; let u = ((i / 34 * per + (d.four ? a * .3 : 0)) % per); let z, y, an; const R = .58; if (u < L) { z = -.6 + u; y = .2 + R - u * .18; an = -.18; } else if ((u -= L) < Math.PI * R) { const q = u / R; z = 1.05 + R * Math.sin(q); y = -.1 + R * Math.cos(q); an = -q; } else if ((u -= Math.PI * R) < L) { z = 1.05 - u; y = -.1 - R + u * .18; an = -.18; } else { u -= L; const q = u / R; z = -.6 - R * Math.sin(q); y = .2 - R * Math.cos(q); an = -q; } O.position.set(.35, y, z); O.rotation.set(-an, 0, 0); O.updateMatrix(); ch.setMatrixAt(i, O.matrix); } ch.instanceMatrix.needsUpdate = true;
      gm.forEach(g => { g.m.color.lerp(colr[st[g.k]], dt ? 1 - Math.exp(-dt * 5) : 1); g.m.roughness = st[g.k] === 'wet' ? .15 : .9; });
      flow.set(i => { const u = (i / 60 + t * .22) % 1, fr = i % 2, on = st.throttle > 5 ? 1 : 0; if (u < .3) return [mix(-7.4, -1.7, u / .3), 2.5 - u * 2, .1, on]; const k = (u - .3) / .7; if (fr && !d.four) return [0, 0, 0, 0]; const x = fr ? -X : X, side = i % 4 < 2 ? 1 : -1; return k < .55 ? [mix(-1.7, x, k / .55), mix(1.5, .8, k / .55), fr ? .95 : -.4, on] : [x, .55, side * mix(.3, 3.6, (k - .55) / .45), on]; });
      splash.set(i => { const fr = i % 2, slip = fr ? d.slipF : d.slipR, kd = st[fr ? 'front' : 'rear'], u = (i / 60 * 7 + t * 1.6) % 1; return slip && kd !== 'dry' ? [(fr ? -X : X) + .8 + u * 2.6, -1.6 + Math.sin(u * 3) * 1.5, (i % 4 < 2 ? 1 : -1) * Y + (i * .618 % 1 - .5), 1.2 * (1 - u)] : [0, 0, 0, 0]; }); const now = [st.mode, st.front, st.rear, st.throttle, st.slope].join(); if (now !== last) { last = now; scr(); }
    }
  };
}

const N = { mode: '4H', front: 'dry', rear: 'mud', slope: 'flat', throttle: 60, turn: 'off' };
export default {
  id: 'fourwd', title: 'ขับเคลื่อนสี่ล้อ', en: 'Four-wheel drive',
  view: { from: [-9, 17, 25], at: [0, 1.7, -.6], size: [23, 16.4], turn: 70 },
  state: { ...N }, build,
  live: st => { const d = drive(st); return `<b>${d.ok ? 'รถไปได้' : 'รถติด ล้อหมุนฟรี'}</b><span>แรงบิดลงพื้น ${d.sum.toFixed(0)} ต้องการ ${d.need} N·m</span>`; },
  parts: [
    { id: 'engine', key: 1, name: 'เครื่องยนต์', en: 'Engine', at: [0, 1.2, .5], text: 'วางตามยาว หัวรถอยู่ทางซ้าย' },
    { id: 'gearbox', key: 1, name: 'เกียร์หลัก', en: 'Gearbox', at: [.2, .7, .3], text: 'ส่งกำลังต่อไปยังกล่องทรานสเฟอร์' },
    { id: 'transfer', key: 1, name: 'กล่องทรานสเฟอร์', en: 'Transfer case', at: [.4, 1.1, 1.2], text: 'แบ่งกำลังไปเพลาหน้าและหลัง เลือก 2H 4H หรือ 4L ที่นี่' },
    { id: 'chain', key: 1, still: 1, name: 'โซ่ส่งเพลาหน้า', en: 'Transfer chain', at: [-1.1, -0.2, 0.1], text: 'พากำลังไปเพลากลางหน้าเมื่อเข้า 4H หรือ 4L' },
    { id: 'low', key: 1, name: 'ชุดเกียร์ต่ำ', en: 'Low range set', at: [0, .8, .2], text: 'เฟืองสุริยะทดเพิ่ม 2.5 เท่า ช้าลงแต่แรงขึ้น ใช้ปีนหรือลากรถติดหล่ม' },
    { id: 'frontshaft', key: 1, still: 1, name: 'เพลากลางหน้า', en: 'Front propeller shaft', at: [0, .3, .2], text: 'สีเขียว ไม่ได้รับกำลังตอน 2H' },
    { id: 'rearshaft', key: 1, still: 1, name: 'เพลากลางหลัง', en: 'Rear propeller shaft', at: [0, .3, .2], text: 'สีแดง รับกำลังตลอด' },
    { id: 'frontdiff', key: 1, name: 'เฟืองหน้า', en: 'Front axle', at: [0, .8, 1.4], text: 'ล้อหน้าต้องทั้งขับและเลี้ยว ปลายเพลาจึงใช้ข้อต่อ CV' },
    { id: 'reardiff', key: 1, name: 'เฟืองท้าย', en: 'Rear axle', at: [0, .8, .3], text: 'แบ่งกำลังให้ล้อหลังซ้ายขวา' },
    { id: 'wheel', name: 'ล้อ', en: 'Wheel', text: 'ยางสี่เส้นต้องขนาดเท่ากัน' },
    { id: 'tyre', name: 'ยาง', en: 'Tyre', text: 'ดอกยางสำคัญพอ ๆ กับระบบขับสี่ล้อ' },
    { id: 'frame', name: 'แชสซี', en: 'Ladder frame', text: 'โครงเหล็กรับน้ำหนัก' },
    { id: 'ground', name: 'พื้น', en: 'Ground', text: 'เลือกพื้นใต้ล้อหน้าและหลังแยกกัน' },
    { id: 'screen', key: 1, name: 'กราฟแรงบิด', en: 'Torque chart', at: [-4.6, 1.2, .2], text: 'เมื่อแรงรวมถึงขีดสีขาว รถจึงไปได้' }
  ],
  overview: `<p class="lead">แรงเครื่องเท่าเดิม แต่ลงพื้นผ่านสี่ล้อแทนสองล้อ โอกาสที่ล้อจะหมุนฟรีจึงลดลงมาก</p>
  <h3>เลือกโหมดให้ถูก</h3><table><thead><tr><th>โหมด</th><th>ใช้เมื่อ</th></tr></thead><tbody><tr><td>2H</td><td>ถนนปกติ ประหยัด</td></tr><tr><td>4H</td><td>ถนนลื่น ลูกรัง ฝนตก</td></tr><tr><td>4L</td><td>หล่ม ทางชัน ไม่เกิน 25–30 กม./ชม.</td></tr></tbody></table>
  <h3>ห้ามใช้ 4H หรือ 4L บนถนนแห้ง</h3><p>เวลาเลี้ยว ล้อหน้าวิ่งไกลกว่าล้อหลัง รถกระบะทั่วไปไม่มีเฟืองกลาง เพลาหน้าหลังจึงบิดสู้กัน พวงมาลัยหนัก รถกระตุก และเฟืองพังได้ รถที่มีเฟืองกลาง (AWD) ไม่มีปัญหานี้</p>
  <div class="danger"><b>ความปลอดภัย</b> สี่ล้อช่วยให้ออกตัว ไม่ได้ช่วยให้หยุดเร็วขึ้น บนถนนลื่นต้องลดความเร็วเท่าเดิม ลากรถติดหล่มให้คนอยู่ห่างสายลากอย่างน้อย 1.5 เท่าของความยาวสาย สายที่ขาดฟาดคนจนเสียชีวิตได้</div>`,
  steps: [
    { title: 'ขับสองล้อ ติดหล่ม', text: 'ล้อหลังอยู่ในโคลน หมุนฟรี', set: { ...N, mode: '2H', slope: 'hill' }, focus: 'rearshaft' },
    { title: 'เข้า 4H', text: 'โซ่ส่งกำลังไปเพลาหน้า', set: { ...N }, focus: 'chain' },
    { title: 'ล้อหน้าช่วยลาก', text: 'ล้อหน้าเกาะพื้นแห้ง แรงรวมจึงพอ', set: { ...N }, focus: 'frontdiff' },
    { title: 'ทางชัน ใช้ 4L', text: 'ทดเพิ่ม 2.5 เท่า ช้าแต่แรง', set: { ...N, mode: '4L', slope: 'hill', rear: 'wet' }, focus: 'low' },
    { title: 'อย่าใช้บนถนนแห้ง', text: 'เลี้ยวแล้วเพลาหน้าหลังบิดสู้กัน', set: { ...N, rear: 'dry', turn: 'on' }, focus: 'transfer' }
  ],
  controls: [
    { type: 'seg', key: 'mode', label: 'โหมด', options: [['2H', '2H'], ['4H', '4H'], ['4L', '4L']] },
    { type: 'seg', key: 'front', label: 'พื้นใต้ล้อหน้า', options: [['dry', 'แห้ง'], ['wet', 'เปียก'], ['mud', 'โคลน']] },
    { type: 'seg', key: 'rear', label: 'พื้นใต้ล้อหลัง', options: [['dry', 'แห้ง'], ['wet', 'เปียก'], ['mud', 'โคลน']] },
    { type: 'seg', key: 'slope', label: 'ทาง', options: [['flat', 'ราบ'], ['hill', 'ชันราว 20%']] },
    { type: 'range', key: 'throttle', label: 'คันเร่ง', min: 0, max: 100, step: 5, fmt: v => v + '%' },
    { type: 'seg', key: 'turn', label: 'พวงมาลัย', options: [['off', 'ตรง'], ['on', 'เลี้ยว']] }
  ],
  readout: st => { const d = drive(st); return { big: [d.ok ? 'ไปได้' : 'ติด', `แรงบิดรวม ${d.sum.toFixed(0)} N·m`], rows: [['ล้อหน้า', d.F.toFixed(0) + ' N·m'], ['ล้อหลัง', d.R.toFixed(0) + ' N·m'], ['แรงที่ต้องใช้', d.need + ' N·m'], ['ล้อหมุนฟรี', d.slipF && d.slipR ? 'หน้าและหลัง' : d.slipF ? 'หน้า' : d.slipR ? 'หลัง' : 'ไม่มี']], note: d.bind ? '<b>เพลาบิดสู้กัน</b> ใช้ขับสี่ล้อเลี้ยวบนถนนแห้ง ปลดเป็น 2H ทันที' : !d.ok ? 'เร่งเพิ่มไม่ช่วยถ้าล้อหมุนฟรีอยู่แล้ว ต้องเพิ่มล้อที่ขับหรือเพิ่มแรงยึด' : 'ตัวเลขเป็นตัวอย่างสำหรับเรียน ไม่ใช่ค่าของรถรุ่นใด', warn: d.bind || !d.ok }; },
  quiz: [
    { q: 'กล่องทรานสเฟอร์ทำหน้าที่ใด', c: ['แบ่งกำลังไปเพลาหน้าและหลัง', 'ผลิตไฟ', 'ระบายความร้อน', 'เบรกรถ'], a: 0, why: 'อยู่ต่อจากเกียร์หลัก' },
    { q: 'แรงบิด 260 นิวตันเมตร เข้า 4L ทด 2.5 เท่า ได้เท่าใด', c: ['104', '260', '650', '2,600'], a: 2, why: '260 × 2.5 = 650' },
    { q: 'รถกระบะทั่วไปห้ามใช้ 4H บนถนนแห้งเพราะอะไร', c: ['เปลืองยางอย่างเดียว', 'เพลาหน้าหลังบิดสู้กันตอนเลี้ยว', 'รถเร็วเกินไป', 'ไฟหน้าดับ'], a: 1, why: 'ล้อหน้ากับล้อหลังวิ่งไกลไม่เท่ากันตอนเลี้ยว' },
    { q: 'ลากรถขึ้นจากหล่มควรใช้โหมดใด', c: ['2H', '4H ความเร็วสูง', '4L', 'เกียร์ว่าง'], a: 2, why: 'ช้าและแรงบิดสูง ควบคุมง่าย' },
    { q: 'ขับสี่ล้อช่วยให้เบรกบนถนนลื่นสั้นลงหรือไม่', c: ['สั้นลงครึ่งหนึ่ง', 'ไม่ช่วย', 'สั้นลงสี่เท่า', 'ไม่ต้องเบรก'], a: 1, why: 'ทุกคันเบรกสี่ล้ออยู่แล้ว ระยะขึ้นกับแรงยึดของยาง' }
  ]
};
