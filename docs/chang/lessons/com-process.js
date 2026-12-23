import { group, add, many, mat, clear, box, cyl, rbox, glow } from '../kit.js';
import { tile, pal, HUES } from './os-kit.js';
import { ease } from './chassis-kit.js';

export const CODE = 4, DATA = 2, STACK1 = .5;
/** ขนาดของโปรเซส (MB): โค้ดอ่านอย่างเดียวจึงใช้ร่วมกันได้ทุกตัว */
export function memory(st) { const own = DATA + +st.heap + st.depth * STACK1, n = +st.n; return { own, each: CODE + own, all: CODE + own * n, noShare: (CODE + own) * n, room: 32 - CODE - own }; }
export const overflow = st => st.depth * STACK1 + +st.heap + DATA + CODE > 32;

function build(root, st) {
  const steel = mat(0xc3cad1, 'steel'), Y = v => v * .26;
  // โปรแกรมบนดิสก์: แบบแปลนที่ยังไม่ทำงาน
  const dk = group(root, { at: [-10, 0, 1], part: 'program' }); add(dk, rbox(4.6, .7, 3.4, .12), mat(0x3a4656, 'brushed'), { at: [0, .36, 0] }); tile(dk, { at: [0, .36, 1.74], w: 2.4, h: .5, d: .06, text: 'SSD', size: .4 }); const doc = group(dk, { at: [0, .8, 0], rot: [-.5, 0, 0] }); add(doc, box(3, 3.6, .12, .03), mat(0xfffaf3, 'paper'), { at: [0, 1.9, 0] }); tile(doc, { at: [0, 3.1, .1], w: 2.6, h: .7, d: .06, text: 'game.exe', size: .44, color: 0xffd08a }); many(doc, box(1, .12, .04), mat(0x5b7fb0), Array.from({ length: 14 }, (_, i) => [-.6 + i % 2 * 1.2, 2.5 - (i >> 1) * .32, .09]), { hull: false });
  // สองถึงสี่โปรเซส: หอแก้วแบ่งชั้น
  const G = Array.from({ length: 4 }, (_, i) => {
    const g = group(root, { at: [-4.4 + i * 4.3, 0, -.6], part: 'proc' }); add(g, rbox(3.4, .3, 3, .08), mat(0x39414d, 'plastic'), { at: [0, .15, 0] }); add(g, box(3, Y(32), 2.4), clear(0xbfe0f5, .16), { at: [0, .3 + Y(16), 0], hull: false, shadow: false }); for (const x of [-1.5, 1.5]) for (const z of [-1.2, 1.2]) add(g, cyl(.06, Y(32)), steel, { at: [x, .3 + Y(16), z] });
    const lay = (h, c, text, part) => { const q = group(g, { part }), b = add(q, box(2.8, 1, 2.2, .03), mat(c, 'plastic').clone()), t = tile(q, { at: [0, 0, 1.24], w: 2.5, h: .5, d: .05, text, size: .36 }); return { q, put(y, hh) { q.position.y = y + hh / 2; b.scale.y = hh; q.visible = hh > .01; }, b, t }; };
    const L = { code: lay(1, HUES[1], 'โค้ด', 'text'), data: lay(1, HUES[2], 'ข้อมูล', 'data'), heap: lay(1, HUES[0], 'ฮีป', 'heap'), stack: lay(1, HUES[3], 'สแตก', 'stack') };
    const p = pal(g, { at: [0, .3 + Y(32) + .1, 0], color: HUES[[1, 4, 6, 5][i]], text: String(1201 + i), k: .8, part: 'thread' }), card = tile(g, { at: [0, .95, 2.5], rot: [-.35, 0, 0], w: 3.3, h: 1.5, d: .1, size: .36, part: 'pcb' }); return { g, L, p, card, h: [0, 0] };
  });
  const gl = glow(0xff3a1a); root.add(gl); let t = 0;
  return { update(dt) { t += st.playing ? dt : 0; const over = overflow(st), n = +st.n; G.forEach((o, i) => { o.g.visible = i < n; if (i >= n) return; const y0 = .3, h = o.h; h[0] = ease(h[0], i ? 6 : +st.heap, dt, 6); h[1] = ease(h[1], i ? 2 : st.depth * STACK1, dt, 6); o.L.code.put(y0, Y(CODE)); o.L.data.put(y0 + Y(CODE), Y(DATA)); o.L.heap.put(y0 + Y(CODE + DATA), Y(h[0])); o.L.stack.put(y0 + Y(32 - h[1]), Y(h[1])); o.L.stack.t.g.visible = h[1] > 1.6; o.L.heap.t.g.visible = h[0] > 1.6; const dead = !i && over; o.p.look(dead ? 0 : 1); o.p.walk(t + i, dead ? 0 : .5); o.p.g.rotation.x = ease(o.p.g.rotation.x, dead ? -1.4 : 0, dt, 6); o.card.set(`PID ${1201 + i}\n${dead ? 'ถูกปิด' : i === Math.floor(t / 1.5) % n ? 'กำลังทำงาน' : 'พร้อม'}\nบรรทัด ${dead ? '—' : 40 + Math.floor(t * 5 + i * 13) % 90}`, dead ? 0xffb8a8 : i === Math.floor(t / 1.5) % n ? 0xffe0a8 : 0xfffaf3); }); gl.visible = over; gl.position.set(-4.4, Y(22), 1); gl.scale.setScalar(3 + Math.sin(t * 9)); } };
}

const N = { n: 1, heap: 8, depth: 6 };
export default {
  id: 'process', title: 'โปรเซสคืออะไร', en: 'What a process is',
  view: { from: [-2, 11, 31], at: [-.6, 5, 0], size: [24.6, 15] },
  state: { ...N, n: 3 }, build,
  live: st => { const m = memory(st); return `<b>${st.n} โปรเซส จากโปรแกรมเดียว</b><span>${overflow(st) ? 'สแตกชนฮีป โปรเซส 1201 ถูกปิด' : `โปรเซสแรกใช้ ${m.each} MB`}</span>`; },
  parts: [
    { id: 'program', key: 1, name: 'โปรแกรม', en: 'Program file', at: [0, 3, .6], text: 'ไฟล์นิ่ง ๆ บนดิสก์ เหมือนตำราอาหาร ยังไม่ทำงาน' }, { id: 'proc', key: 1, name: 'โปรเซส', en: 'Process', at: [1.5, 7, 1.2], text: 'โปรแกรมที่กำลังทำงาน มีแรมและเลขประจำตัวของตัวเอง' },
    { id: 'text', key: 1, name: 'โค้ด', en: 'Text segment', at: [-1.4, 0, 1.1], text: 'คำสั่งเครื่อง อ่านได้อย่างเดียว หลายโปรเซสใช้แผ่นเดียวกันได้' }, { id: 'data', key: 1, name: 'ข้อมูล', en: 'Data segment', at: [-1.4, 0, 1.1], text: 'ตัวแปรส่วนกลาง' }, { id: 'heap', key: 1, name: 'ฮีป', en: 'Heap', at: [-1.4, 0, 1.1], text: 'ของที่ขอเพิ่มตอนทำงาน โตขึ้นด้านบน' }, { id: 'stack', key: 1, name: 'สแตก', en: 'Stack', at: [-1.4, 0, 1.1], text: 'ตัวแปรของฟังก์ชันที่ซ้อนกันอยู่ โตลงด้านล่าง' },
    { id: 'pcb', key: 1, name: 'บัตรประจำตัว PCB', short: 'บัตร PCB', en: 'Process control block', at: [1.4, 0, .1], text: 'เคอร์เนลจดเลข สถานะ และบรรทัดที่ทำค้างไว้' }, { id: 'thread', key: 1, name: 'ผู้ทำงาน', en: 'Thread', at: [0, 2.6, 0], text: 'ตัวที่เดินตามโค้ด โปรเซสหนึ่งมีได้หลายตัว' }
  ],
  overview: `<p class="lead">โปรแกรมคือตำราอาหาร โปรเซสคือการลงมือทำ ตำราเล่มเดียวทำพร้อมกันได้หลายครัว</p>
  <h3>ห้องสี่ส่วน</h3><table><tr><th>ส่วน</th><th>เก็บอะไร</th></tr><tr><td>โค้ด</td><td>คำสั่ง</td></tr><tr><td>ข้อมูล</td><td>ตัวแปรส่วนกลาง</td></tr><tr><td>ฮีป</td><td>ของที่ขอเพิ่ม เช่น รูปที่เปิด</td></tr><tr><td>สแตก</td><td>ฟังก์ชันที่เรียกซ้อนกัน</td></tr></table>
  <h3>สแตกล้น</h3><p>ฟังก์ชันเรียกตัวเองไม่มีวันจบ สแตกโตจนเต็ม เรียกว่า stack overflow โปรเซสถูกปิด</p>
  <h3>ประหยัดแรม</h3><p>เปิด 3 หน้าต่าง โค้ด 4 MB ใช้ร่วมกัน ส่วนตัวตัวละ 13 MB รวม 4 + 3 × 13 = 43 แทนที่จะเป็น 51</p>
  <p class="note">กด Ctrl + Shift + Esc ใน Windows จะเห็นโปรเซสทั้งหมดและ PID ตัวเลขในโมเดลย่อให้เล็กลง</p>`,
  steps: [
    { title: 'เปิดโปรแกรม', text: 'เคอร์เนลสร้างห้องแรมและแจกเลข 1201', set: { ...N }, focus: 'proc' }, { title: 'เปิดซ้ำ', text: 'ได้โปรเซสใหม่ เลขใหม่ แรมแยกกัน', set: { ...N, n: 3 }, focus: 'pcb' }, { title: 'เปิดรูปใหญ่', text: 'ฮีปของโปรเซสแรกโตขึ้น ตัวอื่นไม่เปลี่ยน', set: { ...N, n: 3, heap: 18 }, focus: 'heap' }, { title: 'เรียกซ้อนลึก', text: 'สแตกโตลงมา', set: { ...N, n: 3, depth: 24 }, focus: 'stack' }, { title: 'สแตกล้น', text: 'ชนกับฮีป เคอร์เนลปิดเฉพาะโปรเซสนี้', set: { ...N, n: 3, heap: 14, depth: 40 }, focus: 'stack' }
  ],
  controls: [{ type: 'range', key: 'n', label: 'เปิดกี่หน้าต่าง', min: 1, max: 4, step: 1, fmt: v => v + ' โปรเซส' }, { type: 'range', key: 'heap', label: 'ฮีปของโปรเซสแรก', min: 1, max: 22, step: 1, fmt: v => v + ' MB' }, { type: 'range', key: 'depth', label: 'เรียกฟังก์ชันซ้อนกัน', min: 1, max: 44, step: 1, fmt: v => v + ' ชั้น' }],
  readout: st => { const m = memory(st), o = overflow(st); return { big: [o ? 'สแตกล้น' : m.each + ' MB', 'แรมของโปรเซส 1201'], rows: [['โค้ด + ข้อมูล', `${CODE} + ${DATA} MB`], ['ฮีป + สแตก', `${st.heap} + ${st.depth * STACK1} MB`], ['ที่ว่างเหลือ', Math.max(0, m.room) + ' MB'], [`ถ้าทั้ง ${st.n} ตัวใหญ่เท่านี้`, `${m.all} MB จาก ${m.noShare} ถ้าไม่ใช้โค้ดร่วม`]], note: o ? '<b>stack overflow</b> ตรวจว่าฟังก์ชันที่เรียกตัวเองมีเงื่อนไขหยุดหรือไม่' : 'ปิดโปรเซสหนึ่ง ตัวอื่นยังทำงานต่อ', warn: o }; },
  quiz: [
    { q: 'โปรเซสต่างจากโปรแกรมอย่างไร', c: ['เหมือนกัน', 'โปรเซสคือโปรแกรมที่กำลังทำงาน', 'โปรแกรมเร็วกว่า', 'โปรเซสอยู่บนกระดาษ'], a: 1, why: 'โปรแกรมเป็นไฟล์นิ่ง โปรเซสมีแรมและสถานะ' }, { q: 'ส่วนใดเก็บตัวแปรของฟังก์ชันที่กำลังเรียก', c: ['โค้ด', 'สแตก', 'SSD', 'BIOS'], a: 1, why: 'ฟังก์ชันจบก็คืนพื้นที่ทันที' }, { q: 'เปิดโปรแกรมเดียวกัน 4 ครั้ง ได้กี่โปรเซส (แบบในบทนี้)', c: ['1', '2', '4', '0'], a: 2, why: 'ได้ PID ต่างกันทุกตัว' }, { q: 'โค้ด 10 MB ใช้ร่วมกัน ส่วนตัวตัวละ 20 MB เปิด 3 ตัว รวมเท่าใด', c: ['30', '70', '90', '60'], a: 1, why: '10 + 3 × 20 = 70' }, { q: 'stack overflow มักเกิดจากอะไร', c: ['ฟังก์ชันเรียกตัวเองไม่หยุด', 'เน็ตช้า', 'จอเล็ก', 'ไฟล์ชื่อยาว'], a: 0, why: 'สแตกโตจนไม่มีที่เหลือ' }
  ]
};
