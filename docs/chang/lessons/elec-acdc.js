import { WIRE, volt, wire, flow, bench, bulb, psu, down, pins, scope, plot, S, sch, Q, K, step } from './elec-kit.js';
import { add, cyl, clear, dots } from '../kit.js';

export const peak = v => v * Math.SQRT2, period = f => 1000 / f;
/** แรงดันขณะเวลา t (มิลลิวินาที) */
export const at = ({ mode, v, f }, t) => mode === 'dc' ? +v : peak(v) * Math.sin(2 * Math.PI * f * t / 1000);
const SLOW = 14;   // มิลลิวินาทีจริงต่อหนึ่งวินาทีบนจอ

function build(root, st) {
  pins(root, { psu: [-5.8, 3, -.6], bulb: [5, 2.2, -.6], electron: [1, 1.4, 2.8], screen: [2, 6.4, -4.5] }); bench(root, 16, 8.8);
  const P = psu(root, { at: [-5.6, 0, -1] }), B = bulb(root, { at: [5, 0, -.4], ry: -Math.PI / 2, k: 1.2 }), p1 = wire(root, [...down(P.p), [-3, .2, 1.48], [-3, .2, -2.8], [5, .2, -2.8], B.a]), n0 = [[2.9, 1, 2.8], [-.9, 1, 2.8]], p2 = wire(root, [B.b, [5, .2, 2.8], [3.4, .2, 2.8], [2.9, 1, 2.8]], WIRE.black), p3 = wire(root, [[-.9, 1, 2.8], [-1.4, .2, 2.8], [-5.5, .2, 2.8], ...down(P.n).reverse()], WIRE.black);
  add(root, cyl(.66, 3.8), clear(0xffc48a, .3), { at: [1, 1, 2.8], rot: [0, 0, Math.PI / 2], part: 'electron' });
  const E = dots(root, 26, .13, 0x3f8cff), F = flow(root, [p1, p2, ...[n0], p3], 40);
  const sc = scope(root, st, { at: [0, 5.2, -4.8], w: 12, h: 4.6, leg: 2.6, draw: (g, w, h, s, t) => { const top = s.v > 100 ? 400 : 24, T = t * SLOW % 60; plot(g, w, h, { title: s.mode === 'ac' ? 'ไฟกระแสสลับ' : 'ไฟกระแสตรง', x: [0, 60], y: [-top, top], xl: 'เวลา (ms)', yl: 'V', lines: [[x => at(s, x), '#ffb347', s.mode === 'ac' ? `${s.f} Hz` : '', 5]], marks: s.mode === 'ac' ? [[+s.v, 'ค่า RMS ' + s.v, '#7fe0a8', 'right'], [peak(s.v), 'ยอด ' + peak(s.v).toFixed(0), '#ff9a8a']] : [], now: T }); } });
  let t = 0, x = 0; return { update(dt) { t += st.playing ? dt : 0; const u = at(st, t * SLOW) / peak(st.v); x += st.playing ? dt * (st.mode === 'dc' ? 1 : u * 2.6) * .9 : 0; B.set(st.mode === 'dc' ? 1 : .35 + .75 * u * u); P.set((st.mode === 'ac' ? '~ ' : '⎓ ') + st.v + ' V'); F(x * .07, 1); E.set(i => { const q = ((i / 26 - x * .16) % 1 + 1) % 1, a = i * 2.4, r = .14 + (i % 4) * .11; return [-.8 + q * 3.6, 1 + Math.cos(a) * r, 2.8 + Math.sin(a) * r, 1]; }); sc(st, t, 20); } };
}
const schematic = st => sch([6, 142], st.mode === 'ac' ? 'ผังไฟกระแสสลับ' : 'ผังไฟกระแสตรง', 1, S.w(60, 85, 60, 35, 300, 35, 300, 140, 60, 140, 60, 85), st.mode === 'ac' ? S.ac(60, 88, `${st.v} V~`) : S.bat(60, 88, `${st.v} V`), S.lamp(300, 88, true, ''), S.t(180, 28, st.mode === 'ac' ? 'กระแสกลับทิศตลอดเวลา' : 'กระแสไหลทางเดียว'), st.mode === 'ac' ? '<path d="M150 50h60M202 44l8 6-8 6M158 44l-8 6 8 6"/>' : '<path d="M150 50h60M202 44l8 6-8 6"/>');
const N = { mode: 'ac', v: 230, f: 50 };
export default {
  id: 'acdc', title: 'ไฟกระแสตรงและกระแสสลับ', en: 'DC & AC', view: { from: [2, 11, 17], at: [0, 3.1, 0], size: [17, 14.6] }, state: { ...N }, build, live_: { schematic },
  live: st => `<b>${st.mode === 'ac' ? 'กระแสสลับ AC' : 'กระแสตรง DC'}</b><span>${st.mode === 'ac' ? `${st.v} V ${st.f} Hz ยอด ${peak(st.v).toFixed(0)} V` : st.v + ' V คงที่'}</span>`,
  parts: [K('psu', 'แหล่งจ่าย', 'Source', 'DC จากแบตเตอรี่และอะแดปเตอร์ AC จากการไฟฟ้า'), K('bulb', 'หลอดไส้', 'Lamp', 'ร้อนได้ทั้งสองแบบ เพราะความร้อนไม่ขึ้นกับทิศกระแส'), K('electron', 'สายขยาย', 'Magnified wire', 'จุดสีน้ำเงินคืออิเล็กตรอน เคลื่อนสวนทางกับกระแสสมมติสีเหลือง'), K('screen', 'จอคลื่น', 'Oscilloscope', 'แรงดันเทียบกับเวลา ภาพช้ากว่าจริงประมาณ 70 เท่า')],
  overview: `<p class="lead">ถ่านไฟฉายดันกระแสทางเดียว ไฟบ้านสลับทิศไปกลับ 50 รอบทุกวินาที</p><div data-live="schematic"></div>
  <table><tr><th></th><th>DC</th><th>AC</th></tr><tr><td>ทิศ</td><td>ทางเดียว</td><td>สลับไปมา</td></tr><tr><td>แหล่ง</td><td>แบตเตอรี่ โซลาร์</td><td>โรงไฟฟ้า เครื่องปั่นไฟ</td></tr><tr><td>จุดเด่น</td><td>เก็บในแบตเตอรี่ได้</td><td>แปลงแรงดันด้วยหม้อแปลงได้</td></tr></table>
  <h3>ค่า RMS</h3><p>230 V คือค่าที่ให้ความร้อนเท่ากับ DC 230 V ยอดคลื่นจริงสูงกว่า</p><p><b>V ยอด = V rms × 1.414</b> จึงได้ 230 × 1.414 = 325 V</p>
  <div class="danger"><b>ฉนวนและอุปกรณ์ต้องทนแรงดันยอด</b> ไม่ใช่แค่ 230 V จึงเลือกตัวเก็บประจุหลังวงจรเรียงกระแสที่ 400 V</div>`,
  steps: [step('ไฟตรง 12 V', 'เส้นเรียบ กระแสไปทางเดียว', { mode: 'dc', v: 12 }, 'screen'), step('ไฟสลับ 12 V', 'แรงดันขึ้นลง ยอด 17 V', { ...N, v: 12 }, 'screen'), step('ไฟบ้าน 230 V', 'หนึ่งรอบใช้เวลา 20 ms ยอด 325 V', N, 'screen'), step('ดูอิเล็กตรอน', 'ไฟสลับ อิเล็กตรอนแค่ขยับไปกลับ ไม่ได้วิ่งจากโรงไฟฟ้า', N, 'electron'), step('ลองความถี่ต่ำ', '25 Hz คลื่นยืดออก หลอดกะพริบชัด', { ...N, f: 25 }, 'bulb')],
  controls: [{ type: 'html', live: 'schematic' }, { type: 'seg', key: 'mode', label: 'ชนิดไฟ', options: [['dc', 'กระแสตรง'], ['ac', 'กระแสสลับ']] }, { type: 'seg', key: 'v', label: 'แรงดัน', options: [[12, '12 V'], [230, '230 V']] }, { type: 'range', key: 'f', label: 'ความถี่', min: 20, max: 60, step: 5, fmt: v => v + ' Hz' }],
  readout: st => st.mode === 'dc' ? { big: [st.v + ' V', 'คงที่'], rows: [['ความถี่', '0 Hz'], ['ยอดคลื่น', st.v + ' V']], note: 'ขั้วบวกและลบสำคัญ ต่อกลับขั้วอุปกรณ์อาจเสีย' } : { big: [peak(st.v).toFixed(0) + ' V', 'แรงดันยอด'], rows: [['ค่า RMS', st.v + ' V'], ['ความถี่', st.f + ' Hz'], ['หนึ่งรอบ', period(st.f).toFixed(1) + ' ms']], note: `คาบ = 1 ÷ ${st.f} = ${period(st.f).toFixed(1)} ms` + (+st.f === 50 ? ' ไทยใช้ 50 Hz' : '') },
  quiz: [Q('ไฟบ้านไทยมีความถี่เท่าใด', ['50 Hz', '60 Hz', '220 Hz', '0 Hz'], 0, 'ไทยใช้ระบบ 50 Hz'), Q('230 V rms มีแรงดันยอดประมาณ', ['325 V', '230 V', '163 V', '460 V'], 0, '230 × 1.414'), Q('ความถี่ 50 Hz หนึ่งรอบใช้เวลา', ['20 ms', '50 ms', '2 ms', '0.5 s'], 0, '1 ÷ 50 = 0.02 s'), Q('ข้อใดจ่ายไฟกระแสตรง', ['แบตเตอรี่รถ', 'เต้ารับในบ้าน', 'หม้อแปลงบนเสา', 'สายส่งแรงสูงทั่วไป'], 0, 'แบตเตอรี่มีขั้วคงที่'), Q('เหตุที่ระบบไฟฟ้าใช้ AC ส่งไกล', ['เพิ่มลดแรงดันด้วยหม้อแปลงได้ง่าย', 'ปลอดภัยกว่าเสมอ', 'เก็บในแบตเตอรี่ได้', 'ไม่มีการสูญเสีย'], 0, 'แรงดันสูง กระแสต่ำ จึงสูญเสียในสายน้อยลง')]
};
