import { WIRE, amp, ohm, volt, watt, wire, flow, drift, bench, resistor, psu, dmm, lead, down, pins, scope, plot, S, sch, Q, K, step } from './elec-kit.js';
import { glow } from '../kit.js';

export const RS = [47, 100, 220, 470, 1000], RATED = .5;
export const solve = ({ v, r }) => { const i = v / r; return { i, p: v * i, hot: v * i / RATED }; };

function build(root, st) {
  pins(root, { psu: [-5.6, 3, -1], resistor: [1.6, 1, -2.4], ammeter: [5.6, 1, .6], voltmeter: [1.6, 1, 2.4], screen: [-1, 7, -4.6] }); bench(root, 17, 9.4);
  const P = psu(root, { at: [-5.6, 0, -1] }), R = resistor(root, { at: [1.6, 0, -2.6], v: st.r, k: 1.3 }), A = dmm(root, { at: [5.8, 0, .7], k: .82, part: 'ammeter' }), V = dmm(root, { at: [1.6, 0, 1.8], k: .82, part: 'voltmeter' }), smoke = glow(0xff5a1a); smoke.position.set(1.6, 1.2, -2.6); root.add(smoke);
  const p1 = wire(root, [...down(P.p), [-2.7, .2, 1.48], [-2.7, .2, -2.6], R.a]), p2 = wire(root, [R.b, [7.6, .2, -2.6], [7.6, .2, 3.4], [A.ain[0], .2, 3.4], A.ain]), p3 = wire(root, [A.com, [A.com[0], .2, 4], [-5.5, .2, 4], ...down(P.n).reverse()], WIRE.black);
  lead(root, V.vin, [R.a[0], .4, R.a[2]], WIRE.red, { part: 'voltmeter', r: .07, up: 1.4 }); lead(root, V.com, [R.b[0], .4, R.b[2]], WIRE.black, { part: 'voltmeter', r: .07, up: 1.4 });
  const sc = scope(root, st, { at: [1, 5.2, -4.8], w: 9.6, h: 4.6, leg: 2.6, draw: (g, w, h, s) => { const q = solve(s); plot(g, w, h, { title: 'กราฟ V กับ I', x: [0, 24], y: [0, 250], xl: 'แรงดัน (V)', yl: 'mA', lines: [...RS.filter(r => r !== +s.r).map(r => [v => v / r * 1e3, 'rgba(160,180,200,.35)', '', 3]), [v => v / s.r * 1e3, '#ffb347', ohm(+s.r), 6]], marks: [[Math.min(250, q.i * 1e3), amp(q.i), '#7fe0a8', 'right']], vl: [[+s.v, 'rgba(127,224,168,.7)']] }); } });
  const F = flow(root, [p1, [[-.3, 1, -2.6], [3.4, 1, -2.6]], p2, p3], 46); let t = 0;
  return { update(dt) { const s = solve(st); t += st.playing ? dt * (.25 + Math.min(4, s.i * 22)) : 0; R.set(+st.r); R.heat(s.hot - .8); smoke.scale.setScalar(s.hot > 1 ? 2 + Math.min(3, s.hot) : .01); F(drift(t), s.i ? 1 : 0); P.set(volt(+st.v)); A.set(amp(s.i)); V.set(volt(+st.v)); sc(st); } };
}
const schematic = st => { const s = solve(st); return sch([3, 166], `ผัง ${volt(+st.v)} ${ohm(+st.r)}`, s.i > 0, S.w(50, 60, 50, 40, 310, 40, 310, 150, 50, 150, 50, 60), S.w(130, 40, 130, 90, 230, 90, 230, 40), S.bat(50, 95, volt(+st.v)), S.r(180, 40, ohm(+st.r)), S.m(180, 90, 'V'), S.m(310, 95, 'A'), S.v(180, 154, 'I = ' + amp(s.i))); };
const N = { v: 12, r: 220 };
export default {
  id: 'ohm', title: 'โวลต์ แอมป์ โอห์ม', en: 'Volts, amps, ohms', view: { from: [2, 12, 17], at: [0, 3, 0], size: [18, 14.4] }, state: { ...N }, build, live_: { schematic },
  live: st => `<b>${amp(solve(st).i)}</b><span>${volt(+st.v)} ÷ ${ohm(+st.r)}</span>`,
  parts: [K('psu', 'แหล่งจ่าย', 'Supply', 'ปรับแรงดันได้ 0–24 V'), K('resistor', 'ตัวต้านทาน', 'Resistor', 'ต้านกระแส ค่าอ่านจากแถบสี ตัวนี้ทนได้ 0.5 W'), K('ammeter', 'แอมมิเตอร์', 'Ammeter', 'วัดกระแส ต้องต่ออนุกรมให้กระแสไหลผ่านตัวมัน'), K('voltmeter', 'โวลต์มิเตอร์', 'Voltmeter', 'วัดแรงดัน ต่อขนานคร่อมชิ้นที่จะวัด'), K('screen', 'กราฟ V–I', 'V–I graph', 'เส้นตรงผ่านศูนย์ ความชันยิ่งมาก ความต้านทานยิ่งน้อย')],
  overview: `<p class="lead">สามค่านี้ผูกกันด้วยกฎของโอห์ม รู้สองค่าหาค่าที่สามได้เสมอ</p><div data-live="schematic"></div>
  <table><tr><th>ปริมาณ</th><th>หน่วย</th><th>เทียบกับน้ำ</th></tr><tr><td>แรงดัน V</td><td>โวลต์ (V)</td><td>ความสูงของถังน้ำ</td></tr><tr><td>กระแส I</td><td>แอมป์ (A)</td><td>น้ำที่ไหลต่อวินาที</td></tr><tr><td>ความต้านทาน R</td><td>โอห์ม (Ω)</td><td>ท่อเล็กหรือท่อตัน</td></tr></table>
  <h3>สูตร</h3><p><b>V = I × R</b> · I = V ÷ R · R = V ÷ I</p><p><b>P = V × I</b> กำลังมีหน่วยเป็นวัตต์</p>
  <h3>ระวังหน่วย</h3><p>1,000 mA = 1 A และ 1 kΩ = 1,000 Ω แปลงหน่วยก่อนแทนสูตรทุกครั้ง</p>`,
  steps: [step('เริ่มที่ 12 V 220 Ω', '12 ÷ 220 = 0.0545 A หรือ 54.5 mA', N, 'ammeter'), step('เพิ่มแรงดันเท่าตัว', '24 V กระแสเพิ่มเป็นสองเท่าตามเส้นกราฟ', { v: 24, r: 220 }, 'screen'), step('เพิ่มความต้านทาน', '1 kΩ กระแสเหลือ 12 mA', { v: 12, r: 1000 }, 'resistor'), step('ความต้านทานต่ำ', '47 Ω กระแส 255 mA กำลัง 3 W เกินพิกัด ตัวต้านทานไหม้', { v: 12, r: 47 }, 'resistor'), step('ลดแรงดันแก้ไข', '4 V กำลังเหลือ 0.34 W อยู่ในพิกัด', { v: 4, r: 47 }, 'psu')],
  controls: [{ type: 'html', live: 'schematic' }, { type: 'range', key: 'v', label: 'แรงดัน', min: 0, max: 24, step: .5, fmt: volt }, { type: 'seg', key: 'r', label: 'ความต้านทาน', options: RS.map(r => [r, ohm(r)]) }],
  readout: st => { const s = solve(st); return { big: [amp(s.i), 'กระแส'], rows: [['I = V ÷ R', `${st.v} ÷ ${st.r}`], ['กำลัง P = V × I', watt(s.p)], ['พิกัดตัวต้านทาน', watt(RATED)]], note: s.hot > 1 ? '<b>เกินพิกัด</b> ใช้ตัวต้านทานวัตต์สูงขึ้น หรือลดแรงดัน' : s.hot > .5 ? 'เกินครึ่งพิกัด จะร้อน ช่างมักเผื่อไว้สองเท่า' : 'อยู่ในพิกัด', warn: s.hot > 1 }; },
  quiz: [Q('12 V ต่อกับ 240 Ω กระแสเท่าใด', ['50 mA', '20 A', '0.5 A', '2.88 A'], 0, '12 ÷ 240 = 0.05 A'), Q('กระแส 2 A ผ่าน 5 Ω แรงดันเท่าใด', ['10 V', '2.5 V', '0.4 V', '7 V'], 0, 'V = I × R = 2 × 5'), Q('แอมมิเตอร์ต่ออย่างไร', ['อนุกรมกับโหลด', 'ขนานกับโหลด', 'คร่อมแหล่งจ่าย', 'ต่อลงดิน'], 0, 'กระแสต้องไหลผ่านมิเตอร์'), Q('4.7 kΩ เท่ากับ', ['4,700 Ω', '470 Ω', '47 Ω', '47,000 Ω'], 0, '4.7 × 1,000'), Q('แรงดันเท่าเดิม ความต้านทานเพิ่มสองเท่า กระแสจะ', ['เหลือครึ่ง', 'เพิ่มสองเท่า', 'เท่าเดิม', 'เหลือหนึ่งในสี่'], 0, 'กระแสแปรผกผันกับความต้านทาน')]
};
