import { THREE, group, add, many, mat, box, cyl, rbox, glow, D } from '../kit.js';
import { screen, ink } from './show-kit.js';
import { tile } from './os-kit.js';
import { ease } from './chassis-kit.js';

export const bits = n => Array.from({ length: 8 }, (_, i) => n >> (7 - i) & 1);
export const signed = n => n > 127 ? n - 256 : n;
/** ความหมายของไบต์เดียวกันในสี่แบบ */
export const mean = (n, as) => as === 'text' ? n > 32 && n < 127 ? String.fromCharCode(n) : '—' : as === 'signed' ? signed(n) + '' : as === 'hex' ? n.toString(16).toUpperCase().padStart(2, '0') : n + '';
const AS = { number: 'จำนวนไม่ติดลบ', signed: 'จำนวนติดลบได้', text: 'ตัวอักษร ASCII', hex: 'เลขฐานสิบหก' };

function build(root, st) {
  const alu = mat(0x2f3743, 'powder'), cream = mat(0xf4ead9, 'powder'), steel = mat(0xc3cad1, 'steel'), X = i => (i - 3.5) * 1.95;
  const bx = group(root, { part: 'panel' }); add(bx, rbox(16.6, 6.6, 1, .3), cream, { at: [0, 4.4, 0] }); add(bx, rbox(16.9, .5, 5, .2), alu, { at: [0, .25, .2] }); for (const x of [-7.6, 7.6]) add(bx, box(.5, 2, .8, .05), alu, { at: [x, 1.2, -.1] }); many(bx, cyl(.14, .1), steel, [[-7.9, 7.3], [7.9, 7.3], [-7.9, 1.5], [7.9, 1.5]].map(([x, y]) => [x, y, .52, Math.PI / 2]));
  const lamps = [], sw = [], tag = []; for (let i = 0; i < 8; i++) {
    const g = group(root, { at: [X(i), 6.2, .55], part: 'lamps' }); add(g, cyl(.72, .22), steel, { rot: [Math.PI / 2, 0, 0] }); const m = new THREE.MeshPhysicalMaterial({ color: 0x7a3a22, emissive: 0xff7a1a, emissiveIntensity: 0, roughness: .15, clearcoat: 1 }); add(g, new THREE.SphereGeometry(.58, 28, 18), m, { at: [0, 0, .14] }); const h = glow(0xff9a3a); h.position.set(0, 0, .9); g.add(h); lamps.push([m, h]);
    tag.push(tile(root, { at: [X(i), 4.75, .56], w: 1.6, h: .82, d: .12, text: 2 ** (7 - i) + '', size: .46, part: 'weights' }));
    const s = group(group(root, { at: [X(i), 2.9, .5], part: 'switch' }), { part: 'b' + i }); add(s, rbox(1.15, 1.9, .2, .14), alu); add(s, cyl(.26, .3), steel, { at: [0, 0, .15], rot: [Math.PI / 2, 0, 0] }); const lv = group(s, { at: [0, 0, .25] }); add(lv, cyl(.13, 1.1, .1), steel, { at: [0, .5, 0] }); add(lv, new THREE.SphereGeometry(.24, 18, 12), mat(0xd8402c, 'gloss'), { at: [0, 1.05, 0] }); sw.push({ g: s, lv, v: 0 });
  }
  const scr = screen(root, { at: [0, 10.4, -1.2], w: 13.6, h: 3.7, px: 95, part: 'screen', draw: (g, w, h, n = 0, as = 'number') => { g.fillStyle = '#13202c'; g.fillRect(0, 0, w, h); const b = bits(n), on = b.map((v, i) => v && (as === 'signed' && !i ? -128 : 2 ** (7 - i))).filter(Boolean); ink(g, AS[as], 36, 60, 40, '#ffd58a'); ink(g, as === 'hex' ? `${b.slice(0, 4).join('')} = ${n.toString(16).toUpperCase().padStart(2, '0')[0]}   ${b.slice(4).join('')} = ${n.toString(16).toUpperCase().padStart(2, '0')[1]}` : on.length ? on.join(' + ').replace(/-/g, '−') : '0', 36, 150, 50, '#9fd8ff'); ink(g, (as === 'text' ? `รหัส ${n} คือ ` : '= ') + mean(n, as).replace('-', '−'), 36, 290, 124, '#fff', 'left', 700); g.fillStyle = `rgb(${n},${n},${n})`; g.fillRect(w - 230, 120, 180, 180); g.strokeStyle = '#8fa3b5'; g.lineWidth = 5; g.strokeRect(w - 230, 120, 180, 180); ink(g, 'ความสว่าง', w - 140, 96, 34, '#8fa3b5', 'center'); } });
  add(root, box(.5, 2.2, .3, .04), alu, { at: [0, 8.4, -.9], part: 'screen' }); let key = '';
  return { update(dt) { const b = bits(st.n), k = st.n + st.as; if (k !== key) { key = k; scr(st.n, st.as); } b.forEach((v, i) => { const [m, h] = lamps[i], s = sw[i]; s.v = ease(s.v, v, dt, 16); s.lv.rotation.x = (18 + (1 - s.v) * 144) * D; m.emissiveIntensity = s.v * 1.1; m.color.setHex(v ? 0xff9a4a : 0x7a3a22); h.scale.setScalar(.01 + s.v * 2.3); tag[i].set((st.as === 'signed' && !i ? '−128' : 2 ** (7 - i)) + '', v ? 0xffd9a0 : 0xffffff); }); }, pick: id => /^b\d$/.test(id) ? { n: st.n ^ 1 << 7 - id[1] } : null };
}

const N = { n: 77, as: 'number' };
export default {
  id: 'binary', title: 'เลขฐานสอง', en: 'Binary numbers',
  view: { from: [3, 9, 32], at: [0, 6, 0], size: [18, 13.4] },
  hint: 'แตะสวิตช์เพื่อเปิดหรือปิดทีละหลัก',
  state: { ...N, auto: 'off', t: 0 }, build,
  tick(st, dt) { if (st.playing && st.auto === 'on') { st.t += dt; if (st.t > .5) { st.t = 0; st.n = (st.n + 1) % 256; } } },
  live: st => `<b>${bits(st.n).join('')} = ${st.n}</b><span>เปิดอยู่ ${bits(st.n).filter(Boolean).length} จาก 8 หลัก</span>`,
  parts: [
    { id: 'switch', key: 1, name: 'สวิตช์', en: 'Switch', at: [0, .9, .5], text: 'หนึ่งตัวมีสองสถานะ เปิดคือ 1 ปิดคือ 0 ในชิปใช้ทรานซิสเตอร์นับพันล้านตัวแทน' },
    { id: 'lamps', key: 1, name: 'หลอดไฟแทนบิต', en: 'Bits', at: [-.2, .6, .3], text: 'ติดคือ 1 ดับคือ 0 แปดบิตรวมเป็นหนึ่งไบต์' },
    { id: 'weights', key: 1, name: 'ค่าประจำหลัก', en: 'Place values', at: [-.6, 0, .1], text: 'จากขวาไปซ้ายเพิ่มทีละสองเท่า 1 2 4 8 16 32 64 128' },
    { id: 'screen', key: 1, name: 'จอแปลค่า', en: 'Decoder', at: [5, 1.3, .2], text: 'บิตชุดเดียวกัน แปลได้หลายความหมาย ขึ้นกับว่าโปรแกรมอ่านเป็นอะไร' },
    { id: 'panel', name: 'แผงสวิตช์', en: 'Panel', text: 'คอมพิวเตอร์ยุคแรกป้อนโปรแกรมด้วยแผงแบบนี้จริง' }
  ],
  overview: `<p class="lead">คอมพิวเตอร์รู้จักแค่เปิดกับปิด แต่เมื่อเรียงกันหลายหลัก ก็แทนตัวเลข ตัวอักษร รูปภาพ และเสียงได้ทั้งหมด</p>
  <h3>แปลงฐานสองเป็นฐานสิบ</h3><p>บวกค่าประจำหลักของหลักที่เป็น 1</p><p>01001101 = 64 + 8 + 4 + 1 = 77</p>
  <h3>แปลงฐานสิบเป็นฐานสอง</h3><p>หารด้วย 2 ไปเรื่อย ๆ แล้วอ่านเศษจากล่างขึ้นบน</p><table><tbody><tr><td>13 ÷ 2</td><td>6 เศษ 1</td></tr><tr><td>6 ÷ 2</td><td>3 เศษ 0</td></tr><tr><td>3 ÷ 2</td><td>1 เศษ 1</td></tr><tr><td>1 ÷ 2</td><td>0 เศษ 1</td></tr></tbody></table><p>13 = 1101</p>
  <h3>จำนวนแบบที่เป็นไปได้</h3><p>n บิตแทนได้ 2ⁿ แบบ 8 บิตได้ 256 แบบ คือ 0 ถึง 255</p>
  <h3>ฐานสิบหก</h3><p>สี่บิตเขียนเป็นหนึ่งหลัก 0–9 แล้วต่อด้วย A–F ใช้เขียนรหัสสีและที่อยู่ MAC</p>`,
  steps: [
    { title: 'ปิดทุกหลัก', text: '00000000 คือศูนย์', set: { ...N, n: 0 }, focus: 'lamps' },
    { title: 'เปิดหลักขวาสุด', text: 'มีค่า 1', set: { ...N, n: 1 }, focus: 'weights' },
    { title: 'ขยับไปทางซ้าย', text: 'ค่าเพิ่มสองเท่าทุกหลัก หลักที่ห้ามีค่า 16', set: { ...N, n: 16 }, focus: 'weights' },
    { title: 'เปิดหลายหลัก', text: '64 + 8 + 4 + 1 = 77', set: { ...N }, focus: 'screen' },
    { title: 'อ่านเป็นตัวอักษร', text: 'รหัส 77 ในตาราง ASCII คือ M', set: { ...N, as: 'text' }, focus: 'screen' },
    { title: 'เปิดครบทุกหลัก', text: '255 คือค่ามากที่สุดของหนึ่งไบต์', set: { ...N, n: 255 }, focus: 'lamps' }
  ],
  controls: [
    { type: 'range', key: 'n', label: 'ค่าฐานสิบ', min: 0, max: 255, step: 1, fmt: v => v + '' },
    { type: 'act', label: 'สับสวิตช์ทีละหลัก', options: [128, 64, 32, 16, 8, 4, 2, 1].map(v => [v, v + '']), on: (st, v) => !!(st.n & v), run: (st, v) => { st.n ^= v; } },
    { type: 'act', label: 'คำนวณ', options: [['inc', '+ 1'], ['shl', '× 2'], ['shr', '÷ 2'], ['not', 'กลับทุกบิต']], run: (st, k) => { st.n = { inc: st.n + 1, shl: st.n * 2, shr: st.n >> 1, not: 255 - st.n }[k] & 255; } },
    { type: 'seg', key: 'as', label: 'อ่านไบต์นี้เป็น', options: [['number', 'จำนวน'], ['signed', 'ติดลบได้'], ['text', 'ตัวอักษร'], ['hex', 'ฐานสิบหก']] },
    { type: 'seg', key: 'auto', label: 'นับขึ้นเอง', options: [['off', 'หยุด'], ['on', 'นับ']] }
  ],
  readout: st => ({ big: [st.n + '', 'ฐานสิบ'], rows: [['ฐานสอง', bits(st.n).join('')], ['ฐานสิบหก', mean(st.n, 'hex')], ['ตัวอักษร', mean(st.n, 'text')], ['แบบติดลบได้', signed(st.n) + '']], note: st.n === 255 ? 'บวกอีก 1 จะล้นกลับเป็น 0 เรียกว่า overflow' : '× 2 คือเลื่อนทุกบิตไปซ้ายหนึ่งหลัก', warn: false }),
  quiz: [
    { q: '00010110 เท่ากับเท่าใดในฐานสิบ', c: ['16', '20', '22', '26'], a: 2, why: '16 + 4 + 2 = 22' },
    { q: '25 เขียนเป็นฐานสองได้อย่างไร', c: ['11001', '10101', '11010', '10011'], a: 0, why: '16 + 8 + 1 = 25' },
    { q: '10 บิตแทนค่าได้กี่แบบ', c: ['20', '100', '512', '1,024'], a: 3, why: '2¹⁰ = 1,024' },
    { q: '1111 0000 เขียนเป็นฐานสิบหกได้อย่างไร', c: ['F0', '0F', '150', 'FF'], a: 0, why: '1111 = F และ 0000 = 0' },
    { q: 'ไบต์มีค่า 255 บวก 1 โดยเก็บแค่ 8 บิต ได้เท่าใด', c: ['256', '0', '254', '1'], a: 1, why: 'บิตที่เก้าไม่มีที่เก็บ ค่าล้นกลับเป็น 0' }
  ]
};
