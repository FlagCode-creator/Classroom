import { group, add, mat, box, cyl, rbox, glow } from '../kit.js';
import { tile, pal, glide, HUES } from './os-kit.js';
import { screen, ink } from './show-kit.js';

/** คำสั่งเดียว balance += x แยกเป็นสามขั้น: อ่าน บวก เขียน */
export const OPS = ['อ่านยอด', 'บวกในหัว', 'เขียนยอด'];
export const ORDER = { seq: { name: 'ทำทีละคน', s: 'AAABBB' }, mix: { name: 'สลับกลางคัน', s: 'ABABAB' }, late: { name: 'A หลับกลางทาง', s: 'ABBBAA' } };
export const START = 100;
/** เดินตามลำดับ s ไป n ขั้น; lock = ห้ามแทรก (B รอจน A เสร็จ) */
export function run(s, a, b, n = 6) {
  const add = { A: a, B: b }, reg = { A: null, B: null }, at = { A: 0, B: 0 }, log = []; let bal = START;
  for (const w of s.slice(0, n)) { const k = at[w]++; if (k === 0) reg[w] = bal; else if (k === 1) reg[w] += add[w]; else bal = reg[w]; log.push([w, k, bal]); }
  return { bal, reg, at, log, want: START + a + b };
}
export const seq = st => st.lock === 'yes' ? 'AAABBB' : ORDER[st.ord].s;
/** โอกาสผิดอย่างน้อยหนึ่งครั้งเมื่อทำ n ครั้ง ครั้งละ p */
export const risk = (p, n) => 1 - (1 - p) ** n;

function build(root, st) {
  const steel = mat(0xc3cad1, 'steel'), gold = mat(0xe6b545, 'steel');
  // แท่นยอดเงินกลาง ใช้ร่วมกัน
  const v = group(root, { part: 'shared' }); add(v, rbox(6, 1.2, 3.6, .12), mat(0x39414d, 'cast'), { at: [0, .6, -.6] }); const bd = tile(v, { at: [0, 3, -1.6], w: 5.6, h: 2.6, d: .3, size: .9, color: 0xfff3d6 }); for (const x of [-2, 2]) add(v, cyl(.12, 1), steel, { at: [x, 1.6, -1.7] }); const coins = Array.from({ length: 24 }, (_, i) => add(v, cyl(.36, .13), gold, { at: [(i % 6 - 2.5) * .84, 1.27 + ((i / 12) | 0) * .14, -.2 + (((i / 6) | 0) % 2) * .84] }));
  // ตู้กดสองตู้
  const side = (s, k, c) => { const x = s * 8.4, g = group(root, { at: [x, 0, 0], part: 'atm' + k }); add(g, rbox(3, 5, 2, .16), mat(c, 'gloss'), { at: [s * 1.2, 2.5, -1.2] }); add(g, box(2.2, 1.3, .1, .03), mat(0x10202c, 'gloss'), { at: [s * 1.2, 3.7, -.16] }); add(g, box(1.8, .16, .1), mat(0x1d2026), { at: [s * 1.2, 1.7, -.16] }); tile(g, { at: [s * 1.2, 4.62, -.16], w: 2.4, h: .46, d: .06, text: 'เธรด ' + k, size: .34 }); const p = pal(root, { at: [x - s * 1.6, 0, 1], rot: [0, -s * .5, 0], color: c, text: k, k: 1.1, part: 'th' + k }), r = tile(root, { at: [x - s * 1.6, 4.4, 1], w: 3.2, h: 1.2, d: .2, size: .5, part: 'reg' + k }); return { p, r, x: x - s * 1.6, s }; }; const A = side(-1, 'A', HUES[0]), B = side(1, 'B', HUES[1]);
  const scr = screen(root, { at: [0, 7.4, -4.6], w: 17, h: 4.4, px: 84, leg: 5, part: 'screen', draw: (g, w, h, s = seq(st), n = 0, a = +st.a, b = +st.b) => { g.fillStyle = '#13202c'; g.fillRect(0, 0, w, h); ink(g, 'ลำดับที่เกิดขึ้นจริง', 28, 52, 40, '#ffd58a'); const R = run(s, a, b, n), W = (w - 150) / 6, c = { A: 0, B: 0 }; ink(g, 'A', 36, 140, 46, '#ffb07a', 'left', 700); ink(g, 'B', 36, 250, 46, '#8fc4ff', 'left', 700); [...s].forEach((k, i) => { const y = k === 'A' ? 84 : 194, j = c[k]++; g.fillStyle = i < n ? k === 'A' ? '#f0803a' : '#2f7fe0' : 'rgba(255,255,255,.12)'; g.fillRect(100 + i * W, y, W - 10, 84); ink(g, OPS[j], 100 + i * W + W / 2 - 5, y + 54, 34, '#fff', 'center'); if (i < n && j === 2) ink(g, '= ' + R.log[i][2], 100 + i * W + W / 2 - 5, 326, 40, '#dbe4ec', 'center', 700); }); if (n >= 6) ink(g, R.bal === R.want ? 'ถูกต้อง' : `หายไป ${R.want - R.bal} บาท`, w - 28, 52, 44, R.bal === R.want ? '#7fe0a8' : '#ff7a5a', 'right', 700); } });
  const lk = group(root, { at: [0, 1.2, 1.9], part: 'lock' }); add(lk, rbox(1.3, 1.1, .5, .12), gold, { at: [0, .55, 0] }); add(lk, cyl(.42, .16, .42, 32), steel, { at: [0, 1.2, 0], rot: [1.571, 0, 0] }); add(lk, cyl(.12, .1), mat(0x1d2026), { at: [0, .6, .24], rot: [1.571, 0, 0] }); const gl = glow(0xff3a1a); gl.position.set(0, 3, -1); root.add(gl); let key = '', t = 0;
  return { update(dt) { t += st.playing ? dt : 0; const s = seq(st), n = Math.min(6, Math.floor(st.n)), R = run(s, +st.a, +st.b, n), now = n < 6 ? s[n] : '', k = [s, n, st.a, st.b].join(); if (k !== key) { key = k; scr(s, n, +st.a, +st.b); bd.set(`ยอดเงิน\n${R.bal} บาท`, n >= 6 && R.bal !== R.want ? 0xffb8a8 : 0xfff3d6); } coins.forEach((c, i) => c.visible = i < Math.min(24, R.bal / 10)); for (const [o, w, q] of [[A, 'A', +st.a], [B, 'B', +st.b]]) { const j = R.at[w], go = now === w && j !== 1; glide(o.p.g, go ? [o.s * 3.9, 0, .6] : [o.x, 0, 1], dt, 5); o.p.walk(t, now === w ? 1 : 0); o.p.look(now === w || n >= 6 ? 1 : 0); o.r.g.position.x = o.p.g.position.x; o.r.set(`จำไว้ ${R.reg[w] ?? '—'}\nจะฝาก ${q}`, now === w ? 0xffe0a8 : 0xffffff); } lk.visible = st.lock === 'yes'; gl.visible = n >= 6 && R.bal !== R.want; gl.scale.setScalar(5 + Math.sin(t * 8)); } };
}

const N = { ord: 'mix', lock: 'no', a: 50, b: 30, n: 0, tries: 1000 };
export default {
  id: 'race', title: 'แย่งข้อมูลกัน', en: 'Race condition',
  view: { from: [0, 12, 29], at: [0, 4.4, -1], size: [25, 15.4] },
  state: { ...N }, build,
  tick(st, dt) { if (st.playing) { st.n = +st.n + dt * .62; if (st.n > 8.6) st.n = 0; } },
  live: st => { const R = run(seq(st), +st.a, +st.b, Math.min(6, Math.floor(st.n))); return `<b>ยอดเงิน ${R.bal} บาท</b><span>ควรได้ ${R.want} ${st.n >= 6 ? R.bal === R.want ? 'ถูกต้อง' : 'เงินหาย' : ''}</span>`; },
  parts: [
    { id: 'shared', key: 1, name: 'ยอดเงินกลาง', en: 'Shared variable', at: [2.6, 3.4, -1.4], text: 'ตัวแปรเดียวในแรม ทั้งสองเธรดอ่านและเขียนได้' }, { id: 'thA', key: 1, name: 'เธรด A', en: 'Thread A', at: [0, 2.9, 0], text: 'ฝากเงินเข้าบัญชีเดียวกัน' }, { id: 'thB', key: 1, name: 'เธรด B', en: 'Thread B', at: [0, 2.9, 0], text: 'ฝากพร้อมกับ A' }, { id: 'regA', key: 1, name: 'ค่าที่ A จำ', en: 'Register of A', at: [-1.4, 0, .1], text: 'สำเนาที่อ่านมา อาจเก่าแล้วตอนเขียนกลับ' }, { id: 'regB', key: 1, name: 'ค่าที่ B จำ', en: 'Register of B', at: [1.4, 0, .1], text: 'B ไม่รู้ว่า A กำลังทำอยู่' }, { id: 'atmA', name: 'ตู้ A', en: 'ATM A', text: 'ต้นทางของคำสั่งฝาก' }, { id: 'atmB', name: 'ตู้ B', en: 'ATM B', text: 'ต้นทางของคำสั่งฝาก' }, { id: 'lock', name: 'กุญแจ', en: 'Lock', text: 'ให้เข้าทีละคน' }, { id: 'screen', key: 1, name: 'ลำดับจริง', en: 'Interleaving', at: [7.8, 1.2, .2], text: 'ลำดับนี้เปลี่ยนทุกครั้งที่รัน' }
  ],
  overview: `<p class="lead">สองคนฝากเงินพร้อมกัน โค้ดถูกทุกบรรทัด แต่เงินหาย เพราะลำดับแทรกกัน</p>
  <h3>คำสั่งเดียว แต่ทำสามขั้น</h3><p><code>balance += 50</code> คือสามขั้น อ่าน บวก เขียน ระบบสลับงานแทรกตรงไหนก็ได้</p>
  <h3>เงินหายอย่างไร</h3><ol><li>A อ่านได้ 100</li><li>B อ่านได้ 100 เช่นกัน</li><li>A เขียน 150</li><li>B เขียน 130 ทับของ A</li></ol><p>ควรได้ 180 แต่เหลือ 130</p>
  <h3>ทำไมหายาก</h3><p>เกิดไม่ทุกครั้ง ถ้าโอกาสครั้งละ 0.1% ทำ 1,000 ครั้ง โอกาสเจออย่างน้อยหนึ่งครั้งคือ 1 − 0.999<sup>1000</sup> = 63%</p>
  <p class="note">ช่วงโค้ดที่แตะข้อมูลร่วมเรียกว่า critical section ต้องให้เข้าทีละคน บทถัดไปสอนวิธีล็อก</p>`,
  steps: [
    { title: 'ทำทีละคน', text: '100 + 50 + 30 = 180 ถูกต้อง', set: { ...N, ord: 'seq' }, focus: 'shared' }, { title: 'อ่านพร้อมกัน', text: 'ทั้งคู่จำ 100', set: { ...N, n: 2 }, focus: 'regB' }, { title: 'เขียนทับ', text: 'ค่าของ A หายไป', set: { ...N, n: 5 }, focus: 'screen' }, { title: 'A หลับกลางทาง', text: 'A ตื่นมาเขียนค่าเก่าทับ B', set: { ...N, ord: 'late' }, focus: 'regA' }, { title: 'ใส่กุญแจ', text: 'B ต้องรอจน A เขียนเสร็จ', set: { ...N, lock: 'yes' }, focus: 'lock' }
  ],
  controls: [{ type: 'seg', key: 'ord', label: 'ลำดับที่ระบบสลับ', options: Object.entries(ORDER).map(([k, o]) => [k, o.name]) }, { type: 'seg', key: 'lock', label: 'กุญแจ', options: [['no', 'ไม่ใช้'], ['yes', 'ใช้']] }, { type: 'range', key: 'a', label: 'A ฝาก', min: 10, max: 100, step: 10, fmt: v => v + ' บาท' }, { type: 'range', key: 'b', label: 'B ฝาก', min: 10, max: 100, step: 10, fmt: v => v + ' บาท' }, { type: 'range', key: 'n', label: 'เลื่อนทีละขั้น', min: 0, max: 6, step: 1, fmt: v => Math.floor(v) + ' จาก 6' }, { type: 'range', key: 'tries', label: 'ทำซ้ำ (โอกาสพลาดครั้งละ 0.1%)', min: 1, max: 5000, step: 1, fmt: v => (+v).toLocaleString() + ' ครั้ง' }],
  readout: st => { const R = run(seq(st), +st.a, +st.b); return { big: [R.bal + ' บาท', 'ยอดสุดท้ายของลำดับนี้'], rows: [['ควรได้', `100 + ${st.a} + ${st.b} = ${R.want}`], ['หายไป', R.want - R.bal + ' บาท'], [`โอกาสพลาดใน ${(+st.tries).toLocaleString()} ครั้ง`, (risk(.001, +st.tries) * 100).toFixed(1) + '%']], note: st.lock === 'yes' ? 'ล็อกแล้วลำดับใดก็ได้ผลเท่ากัน' : R.bal === R.want ? 'รอบนี้โชคดี แต่ไม่มีอะไรรับประกัน' : '<b>เงินหาย</b> ทั้งที่ไม่มีข้อความแจ้งข้อผิดพลาด', warn: R.bal !== R.want }; },
  quiz: [
    { q: 'race condition คืออะไร', c: ['แข่งรถ', 'ผลลัพธ์ขึ้นกับลำดับที่แทรกกัน', 'เครื่องเร็วเกินไป', 'แรมเต็ม'], a: 1, why: 'รันสองครั้งอาจได้ผลต่างกัน' }, { q: 'x = 10 สองเธรดทำ x += 1 พร้อมกัน ผลที่เป็นไปได้คือ', c: ['12 เท่านั้น', '11 หรือ 12', '10 เท่านั้น', '13'], a: 1, why: 'ถ้าอ่านพร้อมกันจะได้ 11' }, { q: 'x += 1 แยกเป็นกี่ขั้น', c: ['1', '2', '3', '10'], a: 2, why: 'อ่าน บวก เขียน' }, { q: 'ทำไมบั๊กแบบนี้หายาก', c: ['เกิดเป็นบางครั้ง', 'โค้ดหาย', 'จอมืด', 'เกิดทุกครั้ง'], a: 0, why: 'ลำดับสลับงานเปลี่ยนทุกครั้ง' }, { q: 'แก้อย่างไร', c: ['รันใหม่', 'ให้เข้าช่วงข้อมูลร่วมทีละเธรด', 'เพิ่มแรม', 'เปลี่ยนจอ'], a: 1, why: 'ใช้ล็อกหรือคำสั่งที่แยกไม่ได้' }
  ]
};
