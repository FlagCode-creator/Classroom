import { breadboard, jumper, resistor, led, PITCH, TOP } from './board-kit.js';
import { group, add, mat, box, rbox, many } from '../kit.js';
import { pins, swap, tile, amp, S, sch, Q, K, step } from './elec-kit.js';

/** ช่องที่ต่อถึงกันภายในได้ชื่อเดียวกัน: a–e กับ f–j แยกกันตามคอลัมน์ รางไฟต่อยาวทั้งแถว */
export const net = (c, r) => r.length > 1 ? r : ('abcde'.includes(r) ? 'F' : 'B') + c;
export const CASE = {
  ok: ['ถูกต้อง', [[4, 'c'], [9, 'c']], [[9, 'd'], [10, 'd']], [10, 'b']], shift: ['เสียบผิดคอลัมน์', [[4, 'c'], [9, 'c']], [[10, 'd'], [11, 'd']], [11, 'b']], same: ['สองขาคอลัมน์เดียวกัน', [[4, 'c'], [9, 'c']], [[9, 'e'], [9, 'd']], [9, 'a']],
  flip: ['LED กลับขั้ว', [[4, 'c'], [9, 'c']], [[10, 'd'], [9, 'd']], [10, 'b']], gap: ['ข้ามร่องกลาง', [[4, 'c'], [9, 'c']], [[9, 'g'], [10, 'g']], [10, 'i']]
};
/** ไล่ตามรู: + → R → LED → − */
export function check(k) { const [, r, l, g] = CASE[k], a = net(...r[1]), A = net(...l[0]), C = net(...l[1]), G = net(...g), i = (5 - 2) / 220; if (A === C) return { on: false, i: a === G ? 5 / 220 : 0, why: 'ขา LED ทั้งสองอยู่ช่องที่ต่อถึงกัน กระแสผ่านแผ่นโลหะข้างใน ไม่ผ่าน LED' }; if (a === C && A === G) return { on: false, i: 0, why: 'LED กลับขั้ว ขายาวต้องอยู่ฝั่งบวก' }; if (a !== A) return { on: false, i: 0, why: `ตัวต้านทานออกที่ ${r[1].join('')} แต่ LED เริ่มที่ ${l[0].join('')} ช่องไม่ต่อถึงกัน` }; return { on: C === G, i: C === G ? i : 0, why: 'ไล่ได้ครบวงจร แถวบวก ตัวต้านทาน LED แถวลบ' }; }

function build(root, st) {
  pins(root, { rail: [-2.5, TOP, 3.1], column: [4.6, TOP, 1.4], gap: [2.6, TOP, 0], resistor: [-1.3, 1.9, 1.3], led: [.4, 3, 1], wires: [-3.7, 2.4, 2.4], supply: [-6.6, 1.6, 0] }); const h = breadboard(root, { cols: 24, x: 0 });
  const ps = group(root, { at: [-7.2, 0, 0], part: 'supply' }); add(ps, rbox(2.4, 1.5, 4.2, .2), mat(0x23272f), { at: [0, .75, 0] }); tile(ps, { at: [0, 1.52, 0], w: 2, h: 1.1, lie: 1, d: .04, color: 0xe5b62c, text: '5 V', size: .7 }); jumper(root, [-6.5, 1.5, 1.4], h(0, 'f+'), 0xd8402c, { lift: .5, part: 'supply' }); jumper(root, [-7.3, 1.5, 1.6], h(1, 'f-'), 0x23262d, { lift: .9, part: 'supply' });
  jumper(root, h(4, 'f+'), h(4, 'a'), 0xd8402c, { lift: .3 }); const V = swap(root, (g, k) => { const [, r, l, q] = CASE[k]; resistor(g, h(...r[0]), h(...r[1])); jumper(g, h(...q), h(13, 'f-'), 0x23262d, { lift: .6 }); return { L: led(g, h(...l[0]), h(...l[1])) }; });
  const gold = mat(0xf2b430, 'steel', { emissive: 0xff8a00, emissiveIntensity: .5 }), col = part => { const g = group(root, { part }); return g; }, C = col('column'), Rr = col('rail'), a = h(0, 'a'), e = h(0, 'e'), dz = Math.abs(a[2] - e[2]) + .3; const cf = add(C, box(.26, .05, dz, .02), gold, { at: [0, TOP + .02, (a[2] + e[2]) / 2] }), cb = add(C, box(.26, .05, dz, .02), gold, { at: [0, TOP + .02, -(a[2] + e[2]) / 2] }), rl = add(Rr, box(23.8 * PITCH, .05, .24, .02), gold, { at: [0, TOP + .02, 0] }); let t = 0;
  return { update(dt) { t += dt; const c = +st.col - 1, r = check(st.k), v = V(st.k); v.L.set(r.on ? 1 : 0); cf.visible = st.see === 'f'; cb.visible = st.see === 'b'; rl.visible = st.see === 'rail'; cf.position.x = cb.position.x = h(c, 'a')[0]; rl.position.z = h(0, 'f+')[2]; gold.emissiveIntensity = .5 + Math.sin(t * 5) * .3; } };
}
const N = { k: 'ok', see: 'f', col: 10 };
export default {
  id: 'breadboard', title: 'ใช้โฟโต้บอร์ด', en: 'Using a breadboard', view: { from: [1, 15, 12], at: [-1.4, .8, 0], size: [15.4, 9.6] }, state: { ...N }, build,
  live: st => { const r = check(st.k); return `<b>${r.on ? 'LED ติด' : 'LED ไม่ติด'}</b><span>${CASE[st.k][0]}</span>`; },
  parts: [K('rail', 'รางไฟ', 'Power rails', 'แถวยาวริมบอร์ด ต่อถึงกันตลอดแนวนอน แดงบวก น้ำเงินลบ'), K('column', 'คอลัมน์ห้ารู', 'Tie strip', 'ห้ารูแนวตั้งต่อถึงกัน คอลัมน์ข้าง ๆ ไม่ต่อกัน'), K('gap', 'ร่องกลาง', 'Centre gap', 'แยกสองฝั่งออกจากกัน ใช้คร่อมไอซี'), K('resistor', 'ตัวต้านทาน 220 Ω', 'Resistor', 'จำกัดกระแสให้ LED'), K('led', 'LED', 'LED', 'ขายาวคือบวก'), K('wires', 'สายจัมเปอร์', 'Jumpers', 'เชื่อมคอลัมน์กับรางไฟ'), K('supply', 'แหล่งจ่าย', 'Supply', 'จ่าย 5 V เข้ารางบวกและลบ')],
  overview: `<p class="lead">โฟโต้บอร์ดต่อวงจรได้โดยไม่บัดกรี ถ้ารู้ว่ารูไหนต่อถึงกันข้างใน</p>
  <h3>กฎสามข้อ</h3><ol><li>ห้ารูในคอลัมน์เดียวกันต่อถึงกัน</li><li>คอลัมน์ข้างกันไม่ต่อกัน</li><li>ร่องกลางตัดสองฝั่งขาดจากกัน</li></ol>
  <h3>เหตุที่ไฟไม่ติดบ่อยที่สุด</h3><p>เสียบเหลื่อมหนึ่งคอลัมน์ เสียบสองขาในคอลัมน์เดียวกัน และ LED กลับขั้ว</p>
  <p>บอร์ดบางรุ่นรางไฟขาดตรงกลาง วัดด้วยโหมดเสียงก่อนใช้</p><p class="danger"><b>ห้ามใช้กับไฟบ้าน 230 V</b> โฟโต้บอร์ดเหมาะกับไฟต่ำและกระแสไม่เกินประมาณ 1 A</p>`,
  steps: [step('ดูคอลัมน์', 'แถบทองคือห้ารูที่ต่อถึงกัน', { ...N, see: 'f', col: 18 }, 'column'), step('ดูรางไฟ', 'รางต่อยาวทั้งแถว', { ...N, see: 'rail' }, 'rail'), step('ต่อถูก', 'ตัวต้านทานและขายาว LED อยู่คอลัมน์ 10 เหมือนกัน', N, 'led'), step('เหลื่อมหนึ่งคอลัมน์', 'LED เริ่มคอลัมน์ 11 วงจรขาด', { ...N, k: 'shift' }, 'led'), step('ขาคอลัมน์เดียวกัน', 'กระแสอ้อม LED ไปหมด', { ...N, k: 'same' }, 'column'), step('ข้ามร่อง', 'คอลัมน์ 10 ฝั่งบนไม่ต่อกับฝั่งล่าง', { ...N, k: 'gap', see: 'b' }, 'gap')],
  controls: [{ type: 'seg', key: 'k', label: 'วิธีเสียบ', options: Object.entries(CASE).map(([k, v]) => [k, v[0]]) }, { type: 'seg', key: 'see', label: 'ส่องรูที่ต่อกัน', options: [['f', 'คอลัมน์ฝั่งล่าง'], ['b', 'คอลัมน์ฝั่งบน'], ['rail', 'รางไฟ']] }, { type: 'range', key: 'col', label: 'คอลัมน์', min: 1, max: 24, step: 1, fmt: v => 'คอลัมน์ ' + v }],
  readout: st => { const r = check(st.k), [, a, l] = CASE[st.k], nm = ([c, w]) => `${w}${c + 1}`; return { big: [amp(r.i), 'กระแส'], rows: [['ตัวต้านทาน', `${nm(a[0])} ถึง ${nm(a[1])}`], ['LED ขายาว', nm(l[0])], ['LED ขาสั้น', nm(l[1])]], note: r.why.replace(/(\d+)([a-j])/g, (_, n, c) => c + (+n + 1)), warn: !r.on }; },
  quiz: [Q('รู a5 กับ e5 ต่อถึงกันไหม', ['ต่อถึงกัน', 'ไม่ต่อ', 'ต่อเมื่อเสียบไอซี', 'ต่อเฉพาะตอนมีไฟ'], 0, 'คอลัมน์เดียวกัน ฝั่งเดียวกัน'), Q('รู e5 กับ f5 ต่อถึงกันไหม', ['ไม่ต่อ มีร่องกั้น', 'ต่อถึงกัน', 'ต่อเฉพาะไฟบวก', 'ต่อผ่านรางไฟ'], 0, 'ร่องกลางแยกสองฝั่ง'), Q('ไอซีควรเสียบตรงไหน', ['คร่อมร่องกลาง', 'ในรางไฟ', 'ฝั่งเดียวทั้งหมด', 'คอลัมน์เดียว'], 0, 'ขาสองแถวต้องไม่ต่อถึงกัน'), Q('เสียบตัวต้านทานสองขาในคอลัมน์เดียวกัน ผลคือ', ['ถูกลัด ไม่มีผลในวงจร', 'ค่าเพิ่มสองเท่า', 'ไหม้ทันที', 'ทำงานปกติ'], 0, 'สองขาอยู่จุดไฟฟ้าเดียวกัน'), Q('โฟโต้บอร์ดเหมาะกับ', ['วงจรไฟต่ำกระแสน้อย', 'ไฟบ้าน 230 V', 'มอเตอร์ 10 A', 'งานถาวรกลางแจ้ง'], 0, 'หน้าสัมผัสเล็กและฉนวนไม่พอ')]
};
