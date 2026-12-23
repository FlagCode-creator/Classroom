import { add, mat, cyl } from '../kit.js';
import { resistor, CODE, GOLD, SILVER, ohm, bench, pins, tile, Q, K, step } from './elec-kit.js';

export const TOL = { 1: ['น้ำตาล', 0x7a4a22], 2: ['แดง', 0xc62a22], 5: ['ทอง', GOLD], 10: ['เงิน', SILVER] };
export const val = ({ a, b, e }) => +((a * 10 + +b) * 10 ** e).toPrecision(3), range = st => { const v = val(st), d = v * st.tol / 100; return [v - d, v + d]; };
const mulName = e => e === -2 ? ['เงิน', SILVER] : e === -1 ? ['ทอง', GOLD] : CODE[e], css = c => '#' + c.toString(16).padStart(6, '0'), dark = c => ((c >> 16) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11) < 130;
export const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];

function build(root, st) {
  pins(root, { b1: [-2.4, 3.4, 1], b2: [-.95, 3.1, 1], b3: [.2, 3.1, 1], b4: [2.4, 3.4, 1], lead: [-5, 2.7, 0], result: [5.4, 5.8, -1.9] }); bench(root, 15, 8, { color: 0xdfe7e4, finish: 'powder' });
  const R = resistor(root, { at: [0, 0, 0], k: 3.4, part: 'lead' }), T = [0, 1, 2, 3].map(i => tile(root, { at: [[-4.6, -1.6, 1.4, 4.6][i], .06, 2.75], w: 2.7, h: 1.5, d: .2, lie: 1, size: .5, part: 'b' + (i + 1) }));
  R.bands.forEach((m, i) => R.g.traverse(o => { if (o.material === m) o.userData.part = 'b' + (i + 1); })); const res = tile(root, { at: [0, 6.6, -2.2], w: 12.4, h: 2, d: .3, color: 0x16222e, tint: '#ffd58a', size: .95, part: 'result' }); for (const x of [-4, 4]) add(root, cyl(.12, 5.6), mat(0xb9c0c8, 'steel'), { at: [x, 2.8, -2.35], part: 'result' });
  return { update() { const e = +st.e, L = [[CODE[st.a], st.a + ''], [CODE[st.b], st.b + ''], [mulName(e), '× ' + (e < 0 ? 10 ** e : '1' + '0'.repeat(e))], [TOL[st.tol], '± ' + st.tol + '%']]; L.forEach(([[n, c], t], i) => { R.bands[i].color.set(c); T[i].set(t + '\n' + n, c, dark(c) ? '#fff' : '#1b2233'); }); res.set(`${st.a} ${st.b} × ${e < 0 ? 10 ** e : (10 ** e).toLocaleString('en')} = ${ohm(val(st))} ± ${st.tol}%`); },
    pick: p => p === 'b1' ? { a: +st.a % 9 + 1 } : p === 'b2' ? { b: (+st.b + 1) % 10 } : p === 'b3' ? { e: (+st.e + 3) % 9 - 2 } : p === 'b4' ? { tol: { 1: 2, 2: 5, 5: 10, 10: 1 }[st.tol] } : undefined };
}
const table = st => `<table><tr><th>สี</th><th>เลข</th><th>ตัวคูณ</th></tr>${CODE.map(([n, c], i) => `<tr${i === +st.a || i === +st.b ? ' style="font-weight:700"' : ''}><td><i style="display:inline-block;width:16px;height:16px;border-radius:4px;border:1px solid #888;vertical-align:-3px;margin-right:6px;background:${css(c)}"></i>${n}</td><td>${i}</td><td>${i > 7 ? '—' : i > 5 ? 10 ** (i - 6) + ' M' : i > 2 ? 10 ** (i - 3) + ' k' : 10 ** i}</td></tr>`).join('')}</table>`;
const N = { a: 4, b: 7, e: 2, tol: 5 };
export default {
  id: 'bands', title: 'อ่านแถบสีตัวต้านทาน', en: 'Resistor colour code', view: { from: [0, 11, 16], at: [0, 3.1, 0], size: [15.4, 11.4] }, state: { ...N }, build, live_: { table },
  live: st => `<b>${ohm(val(st))} ± ${st.tol}%</b><span>${CODE[st.a][0]} ${CODE[st.b][0]} ${mulName(+st.e)[0]} ${TOL[st.tol][0]}</span>`, hint: 'แตะแถบสีเพื่อเปลี่ยน',
  parts: [K('b1', 'แถบที่ 1', 'First digit', 'หลักแรก อยู่ใกล้ปลายที่สุด'), K('b2', 'แถบที่ 2', 'Second digit', 'หลักที่สอง'), K('b3', 'แถบที่ 3 ตัวคูณ', 'Multiplier', 'บอกจำนวนศูนย์ที่ต่อท้าย ทองคูณ 0.1 เงินคูณ 0.01'), K('b4', 'แถบที่ 4 ความคลาดเคลื่อน', 'Tolerance', 'เว้นห่างจากสามแถบแรก มักเป็นทองหรือเงิน'), K('lead', 'ตัวถังและขา', 'Body and leads', 'ขนาดตัวบอกกำลังวัตต์ ไม่มีขั้ว ใส่กลับข้างได้'), K('result', 'ค่าที่อ่านได้', 'Reading', 'สองหลักแรกคูณตัวคูณ')],
  overview: `<p class="lead">ตัวต้านทานเล็กเกินจะพิมพ์ตัวเลข จึงบอกค่าด้วยสี เริ่มอ่านจากด้านที่แถบชิดกัน</p>
  <h3>วิธีอ่านสี่แถบ</h3><p><b>หลักหนึ่ง หลักสอง × ตัวคูณ ± ความคลาดเคลื่อน</b></p><p>เหลือง ม่วง แดง ทอง = 4 7 × 100 = 4,700 Ω ± 5%</p><div data-live="table"></div>
  <h3>ห้าแถบ</h3><p>แบบละเอียด 1% มีสามหลักแล้วจึงตัวคูณ เช่น เหลือง ม่วง ดำ น้ำตาล น้ำตาล = 470 × 10 = 4.7 kΩ</p><p>สีซีดหรือไหม้อ่านผิดง่าย ใช้มิเตอร์วัดยืนยันทุกครั้ง</p>`,
  steps: [step('4.7 kΩ', 'เหลือง 4 ม่วง 7 แดง เติมศูนย์สองตัว', N, 'b1'), step('220 Ω', 'แดง แดง น้ำตาล ใช้กับ LED บ่อยที่สุด', { a: 2, b: 2, e: 1, tol: 5 }, 'b3'), step('10 kΩ', 'น้ำตาล ดำ ส้ม', { a: 1, b: 0, e: 3, tol: 5 }, 'b3'), step('4.7 Ω', 'ตัวคูณสีทองคือคูณ 0.1', { a: 4, b: 7, e: -1, tol: 5 }, 'b3'), step('แม่นกว่า', 'แถบท้ายน้ำตาล คลาดได้แค่ 1%', { a: 1, b: 0, e: 3, tol: 1 }, 'b4')],
  controls: [{ type: 'range', key: 'a', label: 'แถบที่ 1', min: 1, max: 9, step: 1, fmt: v => `${v} ${CODE[v][0]}` }, { type: 'range', key: 'b', label: 'แถบที่ 2', min: 0, max: 9, step: 1, fmt: v => `${v} ${CODE[v][0]}` }, { type: 'range', key: 'e', label: 'ตัวคูณ', min: -2, max: 6, step: 1, fmt: v => mulName(+v)[0] }, { type: 'seg', key: 'tol', label: 'ความคลาดเคลื่อน', options: Object.entries(TOL).map(([k, v]) => [+k, `${k}% ${v[0]}`]) }],
  readout: st => { const [lo, hi] = range(st), std = E12.includes(st.a * 10 + +st.b); return { big: [ohm(val(st)), `± ${st.tol}%`], rows: [['ต่ำสุดที่ยอมรับ', ohm(lo)], ['สูงสุดที่ยอมรับ', ohm(hi)], ['ค่ามาตรฐาน E12', std ? 'ใช่ หาซื้อง่าย' : 'ไม่ใช่']], note: std ? 'วัดได้ในช่วงนี้ถือว่าดี' : 'ค่านี้ไม่อยู่ในชุด E12 ตรวจว่าอ่านกลับด้านหรือไม่' }; },
  quiz: [Q('น้ำตาล ดำ แดง ทอง เท่ากับ', ['1 kΩ', '100 Ω', '10 kΩ', '12 Ω'], 0, '10 × 100 = 1,000 Ω'), Q('330 Ω มีแถบสีใด', ['ส้ม ส้ม น้ำตาล', 'ส้ม ส้ม แดง', 'ส้ม ส้ม ดำ', 'แดง แดง น้ำตาล'], 0, '33 × 10'), Q('ตัวต้านทาน 100 Ω ± 5% วัดได้ 97 Ω แปลว่า', ['อยู่ในเกณฑ์', 'เสีย', 'ขาด', 'อ่านสีผิด'], 0, 'ช่วงคือ 95–105 Ω'), Q('แถบที่ 3 สีทอง หมายถึง', ['คูณ 0.1', 'คูณ 10', '± 5%', 'คูณ 1,000'], 0, 'แถบที่ 3 เป็นตัวคูณ'), Q('เริ่มอ่านจากด้านใด', ['ด้านที่แถบอยู่ชิดปลายและชิดกัน', 'ด้านที่มีสีทอง', 'ด้านใดก็ได้', 'ด้านขายาว'], 0, 'แถบความคลาดเคลื่อนอยู่ท้ายสุด')]
};
