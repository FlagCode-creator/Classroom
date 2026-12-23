import { group, add, mat, box, glow } from '../kit.js';
import { WIRE, amp, ohm, volt, wire, flow, drift, bench, bulb, toggle, psu, dmm, lead, down, pins, swap, S, sch, Q, K, step } from './elec-kit.js';

const VS = 3, RB = 10, RI = .5;
export const FAULT = { none: 'ปกติ', wire: 'สายหลุด', fil: 'ไส้หลอดขาด', short: 'ลัดวงจร' };
/** กระแสและแรงดันคร่อมแต่ละจุด; จุดที่ขาดจุดเดียวจะรับแรงดันทั้งหมด */
export function solve({ on, fault }) {
  const gap = [!on && 'sw', fault === 'wire' && 'wire', fault === 'fil' && 'bulb'].filter(Boolean), at = k => gap.length === 1 && gap[0] === k ? VS : 0;
  if (fault === 'short' && on) return { i: VS / RI, gap, v: { bat: 0, sw: 0, wire: 0, bulb: 0 }, short: true };
  const i = gap.length ? 0 : VS / (RB + RI); return { i, gap, v: { bat: VS - i * RI, sw: at('sw'), wire: at('wire'), bulb: gap.length ? at('bulb') : i * RB } };
}
const PT = { bat: 'แหล่งจ่าย', sw: 'คร่อมสวิตช์', wire: 'คร่อมสายเส้นล่าง', bulb: 'คร่อมหลอด' };

function build(root, st) {
  pins(root, { psu: [-6, 3, .6], switch: [.4, 1.3, -2.6], bulb: [5, 2.2, -.4], wire: [1.4, .3, -2.6], meter: [.6, 1, 6.6], fault: [2.6, .3, 3] });
  bench(root, 15.4, 8.4); const P = psu(root, { at: [-5.2, 0, -.6], text: '3.0 V' }), sw = toggle(root, { at: [.4, 0, -2.6] }), B = bulb(root, { at: [5, 0, .1], ry: -Math.PI / 2, k: 1.2 });
  const p1 = wire(root, [...down(P.p), [-2.4, .2, 1.88], [-2.4, .2, -2.6], sw.a]), p2 = wire(root, [sw.b, [5, .2, -2.6], B.a]), n1 = wire(root, [B.b, [5, .2, 3], [2.9, .2, 3]], WIRE.black), n3 = wire(root, [[.9, .2, 3], [-5.1, .2, 3], ...down(P.n).reverse()], WIRE.black);
  const fix = group(root, { part: 'wire' }), bad = group(root, { part: 'fault' }), n2 = wire(fix, [[2.9, .2, 3], [.9, .2, 3]], WIRE.black); wire(bad, [[2.9, .2, 3], [2.5, .2, 3], [2.2, .8, 3.5]], WIRE.black, { part: 'fault' }); wire(bad, [[.9, .2, 3], [1.3, .2, 3], [1.6, .3, 2.5]], WIRE.black, { part: 'fault' });
  const sh = group(root, { part: 'fault' }), ps = wire(sh, [[2.6, .2, -2.6], [2.6, .45, -2], [2.6, .45, 2.4], [2.6, .2, 3]], 0xff5a1a, { r: .14, part: 'fault' }), hot = glow(0xff4a1a); hot.position.set(2.6, .7, .2); sh.add(hot);
  const M = dmm(root, { at: [.6, 0, 6.6], k: .62 }), J = { bat: [[...P.p.slice(0, 2), 1.2], [...P.n.slice(0, 2), 1.2]], sw: [sw.a, sw.b], wire: [[2.9, .3, 3], [.9, .3, 3]], bulb: [B.a, B.b] }, pr = swap(root, (g, k) => { lead(g, M.vin, J[k][0], WIRE.red, { part: 'meter', up: 1.6, r: .07 }); lead(g, M.com, J[k][1], WIRE.black, { part: 'meter', up: 1.6, r: .07 }); return {}; });
  const F = flow(root, [p1, p2, [[5, .4, -1], [5, 2.4, -.2], [5, 2.4, .5], [5, .4, 1.2]], n1, n2, n3], 40), Fs = flow(root, [p1, [sw.b, [2.6, .2, -2.6]], ps, n3], 46, 0xff7a3a); let t = 0;
  return { update(dt) { const s = solve(st); t += st.playing ? dt * Math.min(s.i, 1.6) * 3 : 0; sw.set(st.on ? 1 : 0); B.set(s.i * 3.3 * (s.short ? 0 : 1)); fix.visible = st.fault !== 'wire'; bad.visible = !fix.visible; sh.visible = st.fault === 'short'; hot.scale.setScalar(s.short ? 5 : .01); F(drift(t), s.i && !s.short ? 1 : 0); Fs(drift(t), s.short ? 1.2 : 0); pr(st.at); M.set(s.v[st.at].toFixed(2) + ' V'); P.set(s.short ? 'OVERLOAD' : '3.0 V'); },
    pick: p => p === 'switch' ? { on: !st.on } : undefined };
}
const schematic = st => { const s = solve(st), f = st.fault; return sch([-11, 181], `ผังวงจร กระแส ${amp(s.i)}`, s.i > 0, S.w(50, 60, 50, 30, 310, 30, 310, 75), S.w(310, 105, 310, 150, 50, 150, 50, 100), S.w(50, 60, 50, 100), S.bat(50, 82, '3 V'), S.sw(140, 30, st.on, 'สวิตช์'), S.lamp(310, 90, s.i > 0 && !s.short, ''), S.t(285, 95, f === 'fil' ? 'ไส้ขาด' : '10 Ω', 'end'), f === 'wire' ? '<path d="M165 150h30" stroke="var(--panel)" stroke-width="7"/><path d="M165 150l14 12M195 150l-12-10"/>' : '', f === 'short' ? S.c2('#d8402c', S.w(230, 30, 230, 150)) + S.t(222, 95, 'ลัด', 'end', '#d8402c') : ''); };

const N = { on: true, fault: 'none', at: 'bulb' };
export default {
  id: 'circuit', title: 'วงจรเปิดและวงจรปิด', en: 'Open & closed circuits', view: { from: [3, 14, 15], at: [0, .6, 1.4], size: [16.4, 11.6] }, state: { ...N }, build, live_: { schematic },
  live: st => { const s = solve(st); return `<b>${s.short ? 'ลัดวงจร' : s.i ? 'วงจรปิด ไฟติด' : 'วงจรเปิด ไฟดับ'}</b><span>กระแส ${amp(s.i)}</span>`; }, hint: 'แตะสวิตช์เพื่อเปิดปิด',
  parts: [K('psu', 'แหล่งจ่ายไฟ', 'Power supply', 'จ่ายแรงดัน 3 V คงที่ ขั้วแดงบวก ขั้วดำลบ'), K('switch', 'สวิตช์', 'Switch', 'ตัดหรือต่อเส้นทาง ต่ออนุกรมกับโหลดเสมอ'), K('bulb', 'หลอดไฟ', 'Lamp', 'โหลดของวงจร ความต้านทาน 10 Ω'), K('wire', 'สายไฟ', 'Wires', 'พากระแสไปและกลับ ต้องครบทั้งสองเส้น'), K('fault', 'จุดเสีย', 'Fault point', 'ตำแหน่งสายหลุดหรือสายแตะกัน'), K('meter', 'มัลติมิเตอร์', 'Multimeter', 'ตั้งโวลต์ วัดคร่อมทีละจุดเพื่อหาที่ขาด')],
  overview: `<p class="lead">ไฟติดได้ต้องมีทางไปและทางกลับครบวง ขาดจุดเดียวดับทั้งวง</p><div data-live="schematic"></div>
  <h3>สามสภาพของวงจร</h3><table><tr><th>สภาพ</th><th>กระแส</th><th>ผล</th></tr><tr><td>วงจรปิด</td><td>ปกติ</td><td>โหลดทำงาน</td></tr><tr><td>วงจรเปิด</td><td>0</td><td>โหลดหยุด</td></tr><tr><td>ลัดวงจร</td><td>สูงมาก</td><td>สายร้อน ไฟไหม้ได้</td></tr></table>
  <h3>หาจุดขาดด้วยโวลต์มิเตอร์</h3><p>เมื่อไม่มีกระแส แรงดันทั้งหมดไปตกที่<b>จุดขาด</b> วัดคร่อมจุดใดได้เท่าแหล่งจ่าย จุดนั้นคือที่ขาด</p>
  <div class="danger"><b>ห้ามใช้สายต่อคร่อมแหล่งจ่ายโดยไม่มีโหลด</b> แบตเตอรี่ลิเทียมลัดวงจรแล้วลุกไหม้ได้ในไม่กี่วินาที</div>`,
  steps: [step('วงจรปิด', 'ทางครบ กระแสไหล หลอดได้แรงดันเกือบทั้งหมด', N, 'bulb'), step('เปิดสวิตช์', 'กระแสเป็นศูนย์ แรงดัน 3 V ไปอยู่คร่อมสวิตช์', { ...N, on: false, at: 'sw' }, 'switch'), step('สายหลุด', 'สวิตช์ต่ออยู่แต่ไฟดับ วัดคร่อมสายเส้นล่างได้ 3 V แสดงว่าขาดที่นี่', { ...N, fault: 'wire', at: 'wire' }, 'fault'), step('ไส้หลอดขาด', 'วัดคร่อมหลอดได้ 3 V แต่ไม่มีกระแส หลอดเสีย', { ...N, fault: 'fil', at: 'bulb' }, 'meter'), step('ลัดวงจร', 'กระแสเลี่ยงหลอดไปทางลัด พุ่งจาก 0.29 A เป็น 6 A', { ...N, fault: 'short', at: 'bat' }, 'fault')],
  controls: [{ type: 'html', live: 'schematic' }, { type: 'seg', key: 'on', label: 'สวิตช์', options: [[true, 'ต่อ'], [false, 'ตัด']] }, { type: 'seg', key: 'fault', label: 'อาการเสีย', options: Object.entries(FAULT) }, { type: 'seg', key: 'at', label: 'วัดแรงดันที่', options: Object.entries(PT) }],
  readout: st => { const s = solve(st), v = s.v[st.at]; return { big: [volt(v), PT[st.at]], rows: [['กระแส', amp(s.i)], ['ความต้านทานรวม', s.short ? ohm(RI) : s.gap.length ? 'วงจรขาด' : ohm(RB + RI)], ['จำนวนจุดขาด', s.gap.length + ' จุด']], note: s.short ? '<b>ลัดวงจร</b> ต้องมีฟิวส์หรือเบรกเกอร์ตัดทันที' : s.gap.length > 1 ? 'ขาดมากกว่าหนึ่งจุด มิเตอร์อ่านได้ 0 V ทุกจุด ให้ต่อสวิตช์ก่อนแล้ววัดใหม่' : s.gap.length ? v ? 'พบแล้ว จุดนี้ขาด' : 'จุดนี้ไม่ขาด ย้ายไปวัดจุดถัดไป' : 'วงจรปกติ', warn: !!s.short }; },
  quiz: [Q('ไฟไม่ติด วัดคร่อมสวิตช์ที่กดต่อแล้วได้ 3 V เท่าแหล่งจ่าย หมายความว่า', ['หน้าสัมผัสสวิตช์เสีย', 'สวิตช์ปกติ', 'หลอดขาด', 'แบตเตอรี่หมด'], 0, 'สวิตช์ที่ต่อดีมีแรงดันคร่อมเกือบ 0 V'), Q('วงจรเปิดมีกระแสเท่าใด', ['0 A', 'มากที่สุด', 'เท่าปกติ', 'ครึ่งหนึ่ง'], 0, 'ทางขาด กระแสไหลไม่ได้'), Q('ลัดวงจรอันตรายเพราะ', ['ความต้านทานต่ำ กระแสสูงมาก', 'แรงดันสูงขึ้น', 'หลอดสว่างเกิน', 'สายเย็นลง'], 0, 'I = V ÷ R เมื่อ R เล็กมาก I จึงสูงมาก'), Q('สวิตช์ควรต่อกับหลอดแบบใด', ['อนุกรม', 'ขนาน', 'คร่อมแหล่งจ่าย', 'แบบใดก็ได้'], 0, 'ต่ออนุกรมจึงตัดกระแสได้'), Q('หลอดไส้ขาด วัดแรงดันคร่อมหลอดจะได้', ['เท่าแหล่งจ่าย', '0 V', 'ครึ่งหนึ่ง', 'ติดลบเสมอ'], 0, 'แรงดันทั้งหมดตกที่จุดขาด')]
};
