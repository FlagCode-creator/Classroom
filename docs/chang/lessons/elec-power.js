import { group } from '../kit.js';
import { WIRE, amp, ohm, volt, watt, wire, flow, drift, bench, resistor, psu, down, pins, scope, plot, tile, smoke, S, sch, Q, K, step } from './elec-kit.js';

const R = 100; export const SIZE = { .25: [.62, '¼ W'], .5: [.8, '½ W'], 1: [1.05, '1 W'], 5: [1.45, '5 W'] }, WS = [.25, .5, 1, 5];
/** อุณหภูมิผิวโดยประมาณ: ที่พิกัดเต็มร้อนขึ้นราว 130 °C จากอากาศ 30 °C */
export const solve = ({ v, w }) => { const i = v / R, p = v * i, k = p / w; return { i, p, k, temp: 30 + 130 * k, state: k > 1.8 ? 'burn' : k > 1 ? 'over' : k > .5 ? 'warm' : 'ok' }; };
export const kwh = (w, h) => w * h / 1000;

function build(root, st) {
  pins(root, { psu: [-7.2, 3, -.8], resistor: [2, 1.8, 1], smoke: [2.6, 4, -.2], shelf: [-1.6, .9, 3.2], screen: [2.4, 7, -4.8] }); bench(root, 19, 9.6); const P = psu(root, { at: [-7, 0, -1.2] }), y = .2, keys = WS, G = {};
  const a = wire(root, [...down(P.p), [-3.8, y, 1.28], [-3.8, y, -2.6], [-1.6, y, -2.6], [-1.6, y, -.4]]), b = wire(root, [[5.8, y, -.4], [5.8, y, 2], [-6.9, y, 2], ...down(P.n).reverse()], WIRE.black);
  keys.forEach((w, i) => { const g = G[w] = group(root), r = resistor(g, { at: [2.1, 0, -.4], v: R, k: w === 5 ? 1.7 : SIZE[w][0] * 1.4 }); wire(g, [[-1.6, y, -.4], r.a]); wire(g, [r.b, [5.8, y, -.4]], WIRE.black); g.r = r; resistor(root, { at: [-4.4 + i * 3.5, 0, 3.6], v: R, k: SIZE[w][0] * .78, part: 'shelf' }); tile(root, { at: [-4.4 + i * 3.5, .05, 4.4], w: 1.4, h: .5, lie: 1, d: .06, text: SIZE[w][1], size: .36, part: 'shelf' }); });
  const sm = smoke(root, [2.1, 1.4, -.4]);
  const sc = scope(root, st, { at: [1.4, 5.4, -5], w: 11, h: 4.6, leg: 2.8, draw: (g, w, h, s) => { const q = solve(s), top = Math.max(1, s.w * 2.4), xm = 24; plot(g, w, h, { title: 'กำลังตามแรงดัน P = V² ÷ R', x: [0, xm], y: [0, 6], xl: 'V', yl: 'W', lines: [[v => v * v / R, '#ffb347', '', 6]], marks: [[+s.w, 'พิกัด ' + SIZE[s.w][1], '#7fe0a8']], vl: [[+s.v, q.k > 1 ? '#ff6a4a' : '#7fe0a8']] }); } });
  const F = flow(root, [a, [[-1.6, .4, -.4], [2, 1.4, -.4], [5.8, .4, -.4]], b], 44); let t = 0;
  return { update(dt) { const s = solve(st); t += st.playing ? dt : 0; for (const w of keys) { G[w].visible = w === +st.w; } G[st.w].r.heat((s.k - .6) * .8); F(drift(t * (.2 + s.i * 14)), s.i ? 1 : 0); P.set(volt(+st.v)); sm(t, s.k - 1); sc(st); } };
}
const schematic = st => { const s = solve(st); return sch([17, 121], `100 โอห์ม กำลัง ${watt(s.p)}`, 1, S.w(60, 80, 60, 36, 300, 36, 300, 130, 60, 130, 60, 80), S.bat(60, 84, volt(+st.v)), S.r(300, 84, '', 1), S.t(284, 89, ohm(R), 'end'), S.v(180, 40, 'I = ' + amp(s.i)), S.v(180, 89, 'P = ' + watt(s.p), 'middle', s.k > 1 ? '#c2321f' : 'var(--acc)')); };
const N = { v: 5, w: .5 };
export default {
  id: 'power', title: 'กำลังไฟฟ้าและความร้อน', en: 'Power & heat', view: { from: [1, 12, 18], at: [0, 2.8, 0], size: [19.4, 13.6] }, state: { ...N, v: 8, w: .5 }, build, live_: { schematic },
  live: st => { const s = solve(st); return `<b>${watt(s.p)}</b><span>${s.state === 'burn' ? 'ไหม้' : s.state === 'over' ? 'เกินพิกัด' : 'ผิวราว ' + s.temp.toFixed(0) + ' °C'}</span>`; },
  parts: [K('psu', 'แหล่งจ่าย', 'Supply', 'ปรับแรงดัน กำลังเพิ่มตามกำลังสอง'), K('resistor', 'ตัวต้านทาน 100 Ω', 'Resistor under test', 'เปลี่ยนไฟฟ้าเป็นความร้อนทั้งหมด'), K('smoke', 'ควัน', 'Smoke', 'เกินพิกัดเคลือบผิวไหม้ก่อน แล้วขาด'), K('shelf', 'ขนาดต่าง ๆ', 'Power ratings', 'ค่าโอห์มเท่ากัน ตัวใหญ่ระบายความร้อนได้มากกว่า'), K('screen', 'กราฟกำลัง', 'Power curve', 'เส้นประคือพิกัด ห้ามข้าม')],
  overview: `<p class="lead">ค่าโอห์มถูกอย่างเดียวไม่พอ ต้องเลือกวัตต์ให้ทนความร้อนด้วย</p><div data-live="schematic"></div>
  <h3>สูตรกำลัง</h3><p><b>P = V × I</b> · <b>P = I² × R</b> · <b>P = V² ÷ R</b></p><p>แรงดันเพิ่มสองเท่า กำลังเพิ่ม<b>สี่เท่า</b></p>
  <h3>กฎเผื่อ</h3><p>เลือกพิกัดอย่างน้อยสองเท่าของที่คำนวณได้ เช่น คำนวณได้ 0.25 W ใช้ ½ W</p>
  <h3>พลังงานและค่าไฟ</h3><p>1,000 W ใช้ 1 ชั่วโมง = 1 หน่วย (kWh)</p>
  <div class="danger"><b>จุดต่อหลวมก็เป็นตัวต้านทาน</b> สายหลวม 0.5 Ω กระแส 15 A เกิดความร้อน 15² × 0.5 = 112 W ในจุดเล็กนิดเดียว เต้ารับไหม้จากเหตุนี้</div>`,
  steps: [step('5 V', '0.25 W ตัว ½ W รับได้สบาย', N, 'resistor'), step('10 V', 'แรงดันสองเท่า กำลัง 1 W สี่เท่า เกินพิกัด', { v: 10, w: .5 }, 'smoke'), step('เปลี่ยนเป็น 1 W', 'พอดีพิกัด ยังร้อนจัด', { v: 10, w: 1 }, 'resistor'), step('เผื่อเป็น 5 W', 'ใช้ได้นาน', { v: 10, w: 5 }, 'shelf'), step('20 V กับ 5 W', '4 W ใกล้พิกัด ต้องมีที่ระบายอากาศ', { v: 20, w: 5 }, 'screen')],
  controls: [{ type: 'html', live: 'schematic' }, { type: 'range', key: 'v', label: 'แรงดัน', min: 0, max: 24, step: .5, fmt: volt }, { type: 'seg', key: 'w', label: 'พิกัดกำลัง', options: WS.map(k => [k, SIZE[k][1]]) }],
  readout: st => { const s = solve(st); return { big: [watt(s.p), 'ความร้อนที่เกิด'], rows: [['P = V² ÷ R', `${st.v}² ÷ 100`], ['ใช้พิกัดไป', (s.k * 100).toFixed(0) + '%'], ['อุณหภูมิผิว (ประมาณ)', s.k > 1.8 ? 'ไหม้' : s.temp.toFixed(0) + ' °C']], note: { ok: 'เผื่อเกินสองเท่า ใช้ได้', warm: 'ใช้ได้แต่ร้อน ควรเลือกวัตต์สูงขึ้น', over: '<b>เกินพิกัด</b> ค่าจะเพี้ยนและเสียในไม่ช้า', burn: '<b>ไหม้</b> ตัดไฟทันที' }[s.state], warn: s.k > 1 }; },
  quiz: [Q('10 V คร่อม 50 Ω กำลังเท่าใด', ['2 W', '0.2 W', '500 W', '5 W'], 0, '100 ÷ 50'), Q('แรงดันเพิ่ม 3 เท่า กำลังเพิ่มกี่เท่า', ['9', '3', '6', '1.5'], 0, 'กำลังสองของ 3'), Q('คำนวณได้ 0.4 W ควรใช้ตัวต้านทานขนาด', ['1 W', '¼ W', '½ W', '⅛ W'], 0, 'เผื่ออย่างน้อยสองเท่า'), Q('เตารีด 1,000 W ใช้ 2 ชั่วโมง กี่หน่วย', ['2', '0.5', '2,000', '20'], 0, '1 kW × 2 h'), Q('เต้ารับหลวมแล้วร้อน เพราะ', ['จุดต่อมีความต้านทาน เกิด I²R', 'แรงดันสูงขึ้น', 'ไฟเป็น AC', 'สายใหญ่ไป'], 0, 'ความร้อนเกิดตรงจุดที่ต้านทาน')]
};
