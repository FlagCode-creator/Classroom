import { THREE, D, add, many, group, mat, clear, box, cyl, poly, slab, ring, coil, lathe, curve, tube, bolts, dots, clamp, mix } from '../kit.js';
import { ds, metals } from './engine-kit.js';
import { makeDial, ease } from './chassis-kit.js';
import { half, vanes, stream } from './show-kit.js';

const H = Math.PI / 2, SET = { low: .5, mid: .8, high: 1.2 };
/** แรงดันบูสต์ (บาร์) และรอบเทอร์โบเมื่อคงที่; load = คันเร่ง 0–100 */
export function boost(st) {
  const gas = (st.rpm / 6000) * (.15 + .85 * st.load / 100), raw = 2.6 * clamp((gas - .08) / .7) ** 1.3, top = st.fault === 'gate' ? 9 : SET[st.set], leak = { hose: .35, oil: .7 }[st.fault] ?? 1;
  const p = Math.min(raw, top) * leak, hot = 25 + p * 75, out = st.cooler === 'on' ? 25 + p * 18 : hot, dens = (1 + p) * 298 / (273 + out);
  return { gas, p, gate: raw > top ? clamp((raw - top) / 1.2) : 0, krpm: 160 * Math.sqrt(clamp(p / 1.6, 0, 1.2)) + gas * 20, hot, out, dens, danger: p > 1.4 };
}
const FAULTS = { gate: '<b>เวสต์เกตค้างปิด</b> แรงดันขึ้นไม่หยุด เครื่องน็อกและพังได้ในไม่กี่วินาที ถอนคันเร่งทันที', hose: '<b>ท่ออินเตอร์หลุดหรือแตก</b> อากาศอัดรั่ว มีเสียงฟู่ รถอืด ควันดำ ตรวจท่อและเข็มขัดรัด', oil: '<b>ขาดน้ำมันหล่อลื่นเทอร์โบ</b> บูชไหม้ แกนโยก ใบกวาดเสื้อ มีควันขาวหรือน้ำเงิน เปลี่ยนน้ำมันตามระยะและตรวจท่อน้ำมัน' };

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu, cut, bronze, hole } = metals(), iron = ds(0x7a5a48, 'cast'), al = ds(0xb4bcc5, 'cast'), core = ds(0x8b949f, 'cast'), ax = group(root, { rot: [0, 0, -H] });   // แกน y ของกลุ่มนี้คือแนวเพลา ชี้ไปทางขวา
  const arcP = (cx, cy, r, a0, a1, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n) * D; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  const scroll = (y, m, part) => half(ax, [...arcP(3.15, y, 1.05, 205, 515), ...arcP(3.15, y, .84, 510, 210)], m, { part });
  const hotG = scroll(-3, iron, 'turbineHouse'); half(ax, [[2.25, -2.55], [2.25, -2.35], [1, -2.1], [1, -2.35], [1.75, -2.5]], iron, { part: 'turbineHouse' }); half(ax, [[2.2, -3.45], [1.6, -3.65], [1.35, -4.2], [1.35, -6.2], [1.6, -6.2], [1.6, -4.3], [1.85, -3.85], [2.3, -3.7]], iron, { part: 'turbineHouse' });
  scroll(3, al, 'compHouse'); half(ax, [[2.25, 2.55], [2.25, 2.35], [1, 2.1], [1, 2.35], [1.75, 2.5]], al, { part: 'compHouse' }); half(ax, [[2.2, 3.45], [1.5, 3.65], [1.2, 4.2], [1.2, 6.2], [1.45, 6.2], [1.45, 4.3], [1.75, 3.85], [2.3, 3.7]], al, { part: 'compHouse' });
  // เรือนกลาง ช่องน้ำมัน และบูช
  half(ax, [[.42, -2.1], [1.7, -2.1], [1.7, -1.8], [1.15, -1.6], [1.15, 1.6], [1.7, 1.8], [1.7, 2.1], [.42, 2.1], [.42, 1.5], [.62, 1.4], [.62, .75], [.42, .65], [.42, -.65], [.62, -.75], [.62, -1.4], [.42, -1.5]], core, { part: 'center' }); for (const y of [-1.08, 1.08]) half(ax, [[.24, y - .3], [.58, y - .3], [.58, y + .3], [.24, y + .3]], ds(0xc98a3a, 'turned'), { part: 'bush', cut: bronze });
  add(root, cyl(.13, 1.9), steel, { at: [0, 2, 0], part: 'oil' }); add(root, cyl(.3, .5), brass, { at: [0, 1.3, 0], part: 'oil' }); add(root, cyl(.3, 1.4), forged, { at: [0, -1.8, 0], part: 'oil' }); for (const s of [-1, 1]) add(root, box(.06, .1, .02), hole, { at: [s * .4, .9, 0], hull: false });
  // ใบพัดและแกน
  const rot = group(ax), inc = mat(0x8a7d74, 'turned', { side: THREE.DoubleSide }), alum = mat(0xdfe4e9, 'turned', { side: THREE.DoubleSide }); add(rot, cyl(.22, 7), steel, { part: 'shaft' }); add(rot, box(.05, 3.6, .05), mat(0xff5a2c), { at: [0, 0, .21], hull: false, part: 'shaft' });
  const wheel = (s, m, part, tw) => { const g = group(rot, { part, at: [0, s * 2.45, 0], rot: s < 0 ? [Math.PI, 0, 0] : [0, 0, 0] }); add(g, lathe([[0, -.1], [1.72, -.1], [1.72, -.02], [1, .12], [.5, .6], [.34, 1.3], [.3, 1.6], [0, 1.6]]), m); vanes(g, (u, v) => { const y = mix(0, 1.35, v), r0 = v < .1 ? mix(1.65, 1, v * 10) : mix(1, .34, ((v - .1) / .9) ** .55), r1 = mix(1.72, 1.14, clamp(v / .35) ** .7); return [mix(Math.min(r0, r1), r1, u), y, tw * (v ** 1.6) * .9 + (1 - v) * tw * -.35 * (mix(r0, r1, u) - 1)]; }, 12, m, { nu: 4, nv: 12 }); bolts(g, [[0, 1.6, 0]], .16); return g; };
  wheel(-1, inc, 'turbine', -1); wheel(1, alum, 'comp', 1);
  // เวสต์เกตและกระป๋องลม
  const gate = group(root, { at: [-4.6, -2.35, .4], part: 'gate' }), flap = group(gate); add(flap, cyl(.5, .14), forged, { at: [.55, 0, 0] }); add(flap, box(.7, .14, .2), forged, { at: [.2, .1, 0] }); add(gate, cyl(.13, 1.2), steel, { rot: [H, 0, 0] }); const lever = group(gate, { at: [0, 0, .7] }); add(lever, box(.2, 1.1, .12), steel, { at: [0, .45, 0] });
  const act = group(root, { at: [1.2, -3.9, 1.1], part: 'actuator' }); half(act, [[0, -.6], [.9, -.6], [.98, -.05], [.98, .05], [.9, .7], [.2, .7], [.2, .6], [.8, .6], [.86, 0], [.8, -.5], [0, -.5]], ds(0xd9ab4e, 'steel'), { rot: [0, 0, H] }); const rod = group(root, { part: 'actuator' }); add(rod, cyl(.07, 1), steel, { rot: [0, 0, H] }); add(act, coil(.4, 1, 5, .045), steel, { rot: [0, 0, H], at: [.5, 0, 0] }); const sig = curve([[2.05, -3.9, 1.1], [3.4, -4.4, 1.2], [4.6, -4.2, .8], [4.4, -3.3, .3]]); add(root, tube(sig, .08), mat(0xb5231d, 'rubber'), { part: 'actuator' });
  // อินเตอร์คูลเลอร์
  const ic = group(root, { at: [9.2, 3.6, -1], part: 'cooler' }); for (const s of [-1, 1]) add(ic, slab(poly([[-.4, -2.2], [.4, -2.2], [.5, 0], [.4, 2.2], [-.4, 2.2], [-.5, 0]]), 1.1, .55), mat(0xb4bcc5, 'cast'), { at: [s * 2.5, 0, 0] }); for (let i = 0; i < 8; i++) add(ic, box(4.3, .2, .95), mat(0xc9d0d7, 'steel'), { at: [0, -1.9 + i * .54, 0] }); many(ic, box(.03, .3, .8), mat(0xe3e7eb, 'steel'), Array.from({ length: 7 * 44 }, (_, i) => [-2.08 + (i % 44) * .097, -1.63 + (i / 44 | 0) * .54, 0, 0, 0, (i % 2 ? .3 : -.3)]), { hull: false });
  const p1 = curve([[3, 4.2, -.2], [3.2, 5.6, -.6], [4.6, 6.4, -1], [6, 5.9, -1], [6.5, 5.4, -1]]), p2 = curve([[11.9, 2.2, -1], [12.6, .8, -1], [12.2, -1.2, -1], [11.2, -2.4, -1], [10.6, -3.9, -1]]); for (const [c, part] of [[p1, 'hose'], [p2, 'hose']]) add(root, tube(c, .5, 60), mat(0x2f6fb8, 'rubber'), { part }); for (const [c, u] of [[p1, .04], [p1, .97], [p2, .03], [p2, .95]]) { const p = c.getPoint(u), t = c.getTangent(u), r = add(root, new THREE.TorusGeometry(.53, .06, 8, 36), steel, { at: [p.x, p.y, p.z], part: 'hose' }); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), t); }
  const label = (t, at, c) => at; void label;
  // เส้นทางลมและไอเสีย
  const spiral = (x, s, y0) => [...Array.from({ length: 26 }, (_, i) => { const a = i / 25 * Math.PI * 1.9 + (s > 0 ? 0 : 0), r = mix(3.1, 1.9, i / 25); return [x, -Math.cos(a) * r * s * y0, -Math.abs(Math.sin(a)) * r - .1]; })];
  const ex = stream(root, [[-3, -5.6, 0], [-3, -4.2, -.2], ...spiral(-3, 1, 1), [-3.6, .8, -.3], [-4.6, .5, -.1], [-8.6, .3, .1]], 34, .1, 0xff7a2a, .3), inA = stream(root, [[8.6, .2, .2], [5.2, .3, .1], [4, .6, -.1], [3.1, 1.6, -.3], ...spiral(3, -1, 1).reverse().map(p => p).slice(2).reverse(), [3, 4.2, -.2]], 34, .1, 0x4fa8f0, .3), out = stream(root, [...p1.getPoints(20).map(v => [v.x, v.y, v.z + .55]), [6.8, 4.6, -.3], [11.5, 3.2, -.3], ...p2.getPoints(20).map(v => [v.x, v.y, v.z + .55])], 26, .12, 0x2bb3e0, .15), oilD = dots(root, 12, .07, 0xf0b02e), by = stream(root, [[-3, -3.6, .3], [-4, -2.7, .4], [-5.4, -2.6, .4], [-7, -1.4, .3], [-8.4, -.3, .2]], 9, .1, 0xff7a2a), leakD = dots(root, 14, .09, 0x9ad8ff);
  const dial = makeDial(root, { at: [-8.6, 4.4, .2], k: 1.55, title: 'บูสต์|บาร์', lo: 0, hi: 2, marks: [0, .5, 1, 1.5, 2], bands: [[0, 1.4, '#35b06a'], [1.4, 2, '#e0452c']] }); add(root, cyl(.09, 6.2), steel, { at: [-8.6, -.3, -.1], part: 'gauge' });
  const tone = new THREE.Color(0x7a5a48), red = new THREE.Color(0xc8482a); let p = 0, w = 0, t = 0, g0 = 0; const glowM = iron; void hotG;
  return {
    update(dt) {
      const b = boost(st), run = st.playing ? dt : 0; w = ease(w, b.krpm, dt, 1.1); p = ease(p, b.p, dt, 1.2); t += run * mix(.08, .5, b.gas); rot.rotation.y += run * (1.5 + w * .07); dial(p); g0 = ease(g0, b.gate, dt, 4);
      flap.rotation.z = -g0 * .8; lever.rotation.z = g0 * .5; const x0 = 1.8 - g0 * .55, x1 = -4.55 - g0 * .5; rod.position.set((x0 + x1) / 2, mix(-1.45, -3.9, .5), 1.1); rod.scale.x = Math.hypot(x0 - x1, 2.45); rod.rotation.z = Math.atan2(-3.9 + 1.45, x0 - x1);
      glowM.color.lerpColors(tone, red, clamp(b.gas * 1.2)); glowM.emissive.setHex(0xa02a08); glowM.emissiveIntensity = clamp(b.gas - .25) * .9;
      ex(t, 1); by(t * 1.5, g0 > .05 ? 1 : 0); inA(t, 1); out(t * .8, 1); out.mesh.material.color.setHex(st.cooler === 'on' ? 0x2bb3e0 : 0xff9a4a);
      oilD.set(i => { const u = (i / 12 + t) % 1; return [((i % 3) - 1) * .4 * Math.sin(u * Math.PI), mix(2.6, -2.4, u), .12, st.fault === 'oil' ? 0 : 1]; }); leakD.set(i => { const u = (i / 14 + t * 2) % 1; return [12.6 + u * 1.6, .6 + (i % 5 - 2) * .25 * u, -.6, st.fault === 'hose' ? 1 - u : 0]; });
    }
  };
}

const N = { rpm: 3500, load: 70, set: 'mid', cooler: 'on', fault: 'none' };
export default {
  id: 'turbo', title: 'เทอร์โบชาร์จเจอร์', en: 'Turbocharger',
  view: { from: [3, 6, 34], at: [1.7, .6, 0], size: [24.6, 13.4], turn: 60 },
  state: { ...N }, build,
  live: st => { const b = boost(st); return `<b>บูสต์ ${b.p.toFixed(2)} บาร์</b><span>เทอร์โบหมุนราว ${(Math.round(b.krpm / 5) * 5000).toLocaleString()} รอบ/นาที</span>`; },
  parts: [
    { id: 'turbineHouse', key: 1, name: 'โข่งไอเสีย', en: 'Turbine housing', at: [3.9, -3.2, .1], text: 'เหล็กหล่อทนร้อน บีบไอเสียให้วิ่งเร็วเป็นวงเข้าหาใบพัด' },
    { id: 'turbine', key: 1, still: 2, name: 'ใบพัดไอเสีย', en: 'Turbine wheel', at: [-1.1, .5, .3], text: 'โลหะผสมนิกเกิล ทนได้ราว 900 องศา ไอเสียดันให้หมุน' },
    { id: 'shaft', key: 1, name: 'แกนเทอร์โบ', en: 'Shaft', at: [0, .3, .25], text: 'ต่อใบพัดสองข้าง หมุนได้เกินแสนรอบต่อนาที' },
    { id: 'bush', key: 1, name: 'บูชลอยตัว', en: 'Floating bearing', at: [.5, 1.08, .1], text: 'แกนลอยบนฟิล์มน้ำมันบาง ๆ ไม่แตะโลหะ' },
    { id: 'oil', key: 1, name: 'ท่อน้ำมันหล่อลื่น', en: 'Oil feed and drain', at: [0, 2.5, .1], text: 'น้ำมันเครื่องเข้าด้านบน ออกด้านล่าง ทั้งหล่อลื่นและระบายความร้อน' },
    { id: 'center', name: 'เรือนกลาง', en: 'Center housing', text: 'บางรุ่นมีน้ำหล่อเย็นวนรอบด้วย' },
    { id: 'comp', key: 1, still: 2, name: 'ใบพัดอัดอากาศ', en: 'Compressor wheel', at: [1.1, .6, .3], text: 'อะลูมิเนียม ดูดอากาศจากกรองแล้วเหวี่ยงออกด้วยความเร็วสูง' },
    { id: 'compHouse', key: 1, name: 'โข่งไอดี', en: 'Compressor housing', at: [-3.9, 3.2, .1], text: 'เปลี่ยนความเร็วลมเป็นแรงดัน' },
    { id: 'gate', key: 1, name: 'เวสต์เกต', en: 'Wastegate', at: [.6, -.1, .3], text: 'บานพับ เปิดให้ไอเสียอ้อมใบพัด บูสต์จึงไม่เกินค่าที่ตั้ง' },
    { id: 'actuator', key: 1, name: 'กระป๋องเวสต์เกต', en: 'Actuator', at: [.4, -.7, .2], text: 'แรงดันบูสต์ดันแผ่นยางชนะสปริง แล้วดึงก้านเปิดเวสต์เกต' },
    { id: 'cooler', key: 1, name: 'อินเตอร์คูลเลอร์', en: 'Intercooler', at: [1, 1.9, .6], text: 'อากาศอัดแล้วร้อน ทำให้เย็นลงจึงแน่นขึ้น บรรจุออกซิเจนได้มาก' },
    { id: 'hose', key: 1, name: 'ท่ออินเตอร์', en: 'Boost hose', at: [4.8, 6.8, -.6], text: 'รับแรงดัน ต้องรัดแน่นทุกจุด' },
    { id: 'gauge', name: 'เกจบูสต์', en: 'Boost gauge', text: 'บอกแรงดันที่สูงกว่าบรรยากาศ' }
  ],
  overview: `<p class="lead">เทอร์โบใช้ไอเสียที่เคยทิ้งเปล่ามาหมุนใบพัด อัดอากาศเข้าสูบมากขึ้น เครื่องเล็กจึงแรงเท่าเครื่องใหญ่</p>
  <h3>ลำดับการทำงาน</h3><ol><li>ไอเสียหมุนใบพัดด้านร้อน</li><li>แกนพาใบพัดด้านเย็นหมุนตาม</li><li>อากาศถูกอัด แรงดันสูงแต่ร้อน</li><li>อินเตอร์คูลเลอร์ลดความร้อน</li><li>อากาศแน่นเข้าสูบ ฉีดน้ำมันได้มากขึ้น</li></ol>
  <h3>รอรอบคืออะไร</h3><p>ใบพัดต้องใช้เวลาเร่ง กดคันเร่งแล้วแรงมาช้าเล็กน้อย ลองเพิ่มคันเร่งแล้วดูเข็มไต่</p>
  <h3>ดูแลเทอร์โบ</h3><ul><li>ใช้น้ำมันเครื่องตามสเปกและเปลี่ยนตามระยะ</li><li>อย่าเร่งแรงทันทีหลังสตาร์ต</li><li>หลังใช้งานหนัก ปล่อยเดินเบาราว 1 นาทีก่อนดับ</li></ul>
  <div class="danger"><b>อันตรายจากความร้อน</b> โข่งไอเสียร้อนได้หลายร้อยองศา รอให้เย็นก่อนจับ ห้ามเอามือหรือผ้าใกล้ปากดูดขณะเครื่องติด</div>`,
  steps: [
    { title: 'ไอเสียดันใบพัด', text: 'ไอเสียร้อนวนเข้าโข่งซ้ายแล้วออกตรงกลาง', set: { ...N }, focus: 'turbine' },
    { title: 'แกนหมุนไปด้วยกัน', text: 'ใบพัดสองข้างอยู่บนแกนเดียว รอบจึงเท่ากัน', set: { ...N }, focus: 'shaft' },
    { title: 'อัดอากาศ', text: 'อากาศเข้าตรงกลาง ถูกเหวี่ยงออกขอบจนแรงดันขึ้น', set: { ...N }, focus: 'comp' },
    { title: 'ทำให้เย็น', text: 'ผ่านอินเตอร์คูลเลอร์ อากาศหดตัวและแน่นขึ้น', set: { ...N }, focus: 'cooler' },
    { title: 'คุมไม่ให้เกิน', text: 'บูสต์ถึงค่าที่ตั้ง เวสต์เกตเปิดระบายไอเสียทิ้ง', set: { ...N, rpm: 5500, load: 100 }, focus: 'gate' }
  ],
  controls: [
    { type: 'range', key: 'rpm', label: 'รอบเครื่อง', min: 800, max: 6000, step: 100, fmt: v => (+v).toLocaleString() + ' รอบ/นาที' },
    { type: 'range', key: 'load', label: 'คันเร่ง', min: 0, max: 100, step: 5, fmt: v => v + '%' },
    { type: 'seg', key: 'set', label: 'ตั้งเวสต์เกต', options: [['low', '0.5 บาร์'], ['mid', '0.8 บาร์'], ['high', '1.2 บาร์']] },
    { type: 'seg', key: 'cooler', label: 'อินเตอร์คูลเลอร์', options: [['on', 'มี'], ['off', 'ไม่มี']] },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['gate', 'เวสต์เกตค้าง'], ['hose', 'ท่อรั่ว'], ['oil', 'ขาดน้ำมัน']] }
  ],
  readout: st => { const b = boost(st); return { big: [b.p.toFixed(2) + ' บาร์', b.danger ? 'อันตราย' : b.gate ? 'เวสต์เกตเปิด' : 'กำลังสร้างบูสต์'], rows: [['อากาศหลังอัด', b.hot.toFixed(0) + ' °C'], ['อากาศเข้าสูบ', b.out.toFixed(0) + ' °C'], ['ความแน่นอากาศ', b.dens.toFixed(2) + ' เท่าของไม่มีเทอร์โบ'], ['เวสต์เกต', b.gate ? 'เปิด ' + (b.gate * 100).toFixed(0) + '%' : 'ปิด']], note: FAULTS[st.fault] || (st.cooler === 'off' ? 'ไม่มีอินเตอร์คูลเลอร์ อากาศร้อนและบางลง เครื่องเสี่ยงน็อก' : 'กำลังเครื่องเพิ่มใกล้เคียงกับความแน่นของอากาศ ตัวเลขเป็นค่าตัวอย่าง'), warn: st.fault !== 'none' || b.danger }; },
  quiz: [
    { q: 'พลังงานที่หมุนเทอร์โบมาจากอะไร', c: ['แบตเตอรี่', 'ไอเสีย', 'สายพานพวงมาลัย', 'ลมหน้ารถ'], a: 1, why: 'ใช้ความร้อนและความเร็วของไอเสียที่เคยทิ้ง' },
    { q: 'อินเตอร์คูลเลอร์มีไว้ทำอะไร', c: ['ทำให้น้ำมันเย็น', 'ทำให้อากาศอัดเย็นและแน่นขึ้น', 'ลดเสียง', 'กรองฝุ่น'], a: 1, why: 'อากาศเย็นแน่นกว่า มีออกซิเจนมากกว่า' },
    { q: 'เวสต์เกตเปิดเมื่อใด', c: ['บูสต์ถึงค่าที่ตั้ง', 'เครื่องดับ', 'น้ำมันหมด', 'เหยียบเบรก'], a: 0, why: 'ระบายไอเสียอ้อมใบพัด แรงดันจึงไม่เกิน' },
    { q: 'อะไรทำให้เทอร์โบพังบ่อยที่สุด', c: ['ล้างรถบ่อย', 'น้ำมันหล่อลื่นขาดหรือสกปรก', 'ขับช้า', 'เปิดแอร์'], a: 1, why: 'แกนหมุนเกินแสนรอบ ต้องมีฟิล์มน้ำมันตลอด' },
    { q: 'บูสต์ 1 บาร์ แรงดันจริงในท่อไอดีราวเท่าใด', c: ['0 บาร์', '1 บาร์', '2 บาร์', '10 บาร์'], a: 2, why: 'บรรยากาศ 1 บาร์ บวกบูสต์อีก 1 บาร์' }
  ]
};
