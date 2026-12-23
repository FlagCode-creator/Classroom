import { group, add, mat, box, cyl, rbox, glow } from '../kit.js';
import { tile, cells, pal, glide, HUES } from './os-kit.js';
import { ease } from './chassis-kit.js';

/** เพิ่มข้อมูลหนึ่งบล็อกให้ไฟล์ ต้องแก้สามที่ */
export const W = ['แผนที่บล็อกว่าง', 'บัตรไฟล์', 'ข้อมูล'];
/** ลำดับการเขียน: j = เขียนสมุดก่อน, c = จดว่าครบ, w = เขียนที่จริง, x = ลบบันทึก */
export const plan = jr => jr === 'yes' ? [['j', 0], ['j', 1], ['j', 2], ['c'], ['w', 0], ['w', 1], ['w', 2], ['x']] : [['w', 0], ['w', 1], ['w', 2]];
/** ไฟดับหลังทำไป n ขั้น แล้วเปิดเครื่องใหม่ คืนสภาพก่อนและหลังกู้ */
export function crash(jr, n) {
  const P = plan(jr).slice(0, n), w = [0, 1, 2].map(i => P.some(p => p[0] === 'w' && p[1] === i)), j = [0, 1, 2].map(i => P.some(p => p[0] === 'j' && p[1] === i)), com = P.some(p => p[0] === 'c'), clr = P.some(p => p[0] === 'x'), k = w.filter(Boolean).length;
  const redo = com && !clr, end = redo ? [true, true, true] : w, m = end.filter(Boolean).length;
  return { w, j, com, clr, before: k === 0 ? 'old' : k === 3 ? 'new' : 'bad', redo, end, after: m === 0 ? 'old' : m === 3 ? 'new' : 'bad' };
}
export const why = w => w[0] && !w[1] ? 'บล็อกถูกจองแต่ไม่มีใครใช้ พื้นที่หาย' : w[0] && w[1] && !w[2] ? 'ไฟล์ชี้ไปที่ข้อมูลขยะ' : '';
const SAY = { old: 'เหมือนก่อนเขียน', new: 'เขียนครบ', bad: 'ข้อมูลไม่ตรงกัน' };

function build(root, st) {
  const wood = mat(0x8a6a4a, 'wood'), steel = mat(0xc3cad1, 'steel');
  // สมุดบันทึก
  const jr = group(root, { at: [-7.2, 0, -.6], part: 'journal' }); add(jr, box(7.4, .3, 5, .05), wood, { at: [0, 2.2, 0] }); for (const x of [-3.3, 3.3]) for (const z of [-2.1, 2.1]) add(jr, cyl(.14, 2.1), steel, { at: [x, 1.05, z] }); const bk = group(jr, { at: [0, 2.5, 0], rot: [.5, 0, 0] }); add(bk, box(6.6, .2, 4.2, .05), mat(0xb3441e, 'plastic'), { at: [0, 0, 0] }); add(bk, box(3, .24, 3.9, .04), mat(0xfffaf3, 'paper'), { at: [-1.55, .14, 0] }); add(bk, box(3, .24, 3.9, .04), mat(0xfffaf3, 'paper'), { at: [1.55, .14, 0] }); const ln = cells(bk, 3, { at: [-1.55, .27, -1.15], w: 2.7, h: 1, d: .06, cols: 1, gap: .14, lie: 1, size: .3 }), cm = tile(bk, { at: [1.55, .3, 0], w: 2.5, h: 1.7, d: .08, lie: 1, size: .46, part: 'commit' }); tile(root, { at: [-7.2, 5.9, -2.4], w: 5.2, h: .8, d: .16, text: 'สมุดบันทึก (journal)', size: .42, part: 'journal' });
  // ดิสก์จริงสามตำแหน่ง
  const dk = group(root, { at: [5.6, 0, -.6], part: 'disk' }); add(dk, rbox(12.4, 1, 5.6, .16), mat(0x3a4656, 'brushed'), { at: [0, .5, 0] }); tile(root, { at: [5.6, 5.9, -2.4], w: 5.2, h: .8, d: .16, text: 'ที่จริงในดิสก์', size: .42, part: 'disk' }); const bx = W.map((n, i) => { const id = ['bitmap', 'inode', 'data'][i], g = group(root, { at: [1.8 + i * 3.8, 1, -.6], part: id }); add(g, rbox(3.3, .3, 4, .06), mat([0xf0803a, 0x2f7fe0, 0x35a56b][i], 'gloss'), { at: [0, .15, 0] }); tile(g, { at: [0, .16, 2.02], w: 2.8, h: .4, d: .05, text: n, size: .3 }); return { g, t: tile(g, { at: [0, 1.4, 0], w: 2.8, h: 2.1, d: 1.5, size: .42, part: id }) }; });
  const p = pal(root, { at: [-2.4, 0, 2.6], color: HUES[3], text: 'ระบบ', part: 'fs' }), pk = tile(root, { w: 1.9, h: 1, d: .4, size: .34, part: 'packet' }), gl = glow(0xffb040); root.add(gl);
  // ปลั๊กและหลอดไฟ
  const pw = group(root, { at: [0, 0, -4.4], part: 'power' }); add(pw, cyl(.12, 7.4), steel, { at: [0, 3.7, 0] }); add(pw, cyl(1.4, .7, .4, 40), mat(0xd8402c, 'gloss'), { at: [0, 7.5, 0] }); const bulb = glow(0xffe08a); bulb.position.set(0, 6.9, -4.4); root.add(bulb); const sg = tile(root, { at: [0, 9, -4.2], w: 11, h: 1.3, d: .24, size: .6, part: 'result' }); let t = 0, d = 0;
  return { update(dt) { t += st.playing ? dt : 0; const P = plan(st.jr), n = Math.min(+st.at, P.length), u = +st.u, T = Math.min(n, u), i = Math.floor(T), f = T - i, down = u >= n, back = u >= n + 2, C = crash(st.jr, i), F = crash(st.jr, n), end = back ? F.end : C.w; [0, 1, 2].forEach(k => { ln(k, C.j[k] && !(C.clr) ? `จะเขียน ${W[k]}` : '—', C.j[k] && !C.clr ? 0xffe0a8 : 0xffffff); const done = end[k]; bx[k].t.set(done ? ['บล็อก 7\nถูกจอง', 'ขนาด 2\nชี้ไป 7', 'เนื้อหา\nใหม่'][k] : ['บล็อก 7\nว่าง', 'ขนาด 1', 'ของเก่า'][k], done ? 0xb8f0c8 : 0xf2f4f6); }); cm.set(C.clr ? 'เสร็จ\nลบบันทึก' : C.com ? 'ครบแล้ว ✓' : 'ยังไม่ครบ', C.com && !C.clr ? 0xb8f0c8 : 0xffffff); const op = !down && P[i]; pk.g.visible = gl.visible = !!op || back && F.redo && u < n + 3.4; let to = [-2.4, 0, 2.6]; if (op) { const q = op[0] === 'w' ? [1.8 + op[1] * 3.8, 3.4, .4] : [op[0] === 'j' ? -8.6 : -5.6, 4, .2]; to = op[0] === 'w' ? [1.4 + op[1] * 3.4, 0, 4] : [-4, 0, 3.4]; pk.g.position.set(-2.4 + (q[0] + 2.4) * f, 3.6 + Math.sin(f * Math.PI) * 2, 2.6 + (q[2] - 2.6) * f); pk.set(op[0] === 'c' ? 'ครบ' : op[0] === 'x' ? 'ลบ' : W[op[1]], op[0] === 'w' ? 0xbfe6cb : 0xffe0a8); } else if (pk.g.visible) { const e = Math.min(1, (u - n - 2) / 1.2); pk.g.position.set(-7 + e * 12, 4.4 + Math.sin(e * Math.PI) * 2, .4); pk.set('ทำซ้ำ', 0xb8f0c8); } gl.position.copy(pk.g.position); gl.scale.setScalar(2.4); d = ease(d, down && !back ? 1 : 0, dt, 9); bulb.visible = d < .5; bulb.scale.setScalar(5); glide(p.g, to, dt, 5); p.look(d > .5 ? 0 : 1); p.walk(t, down && !back ? 0 : 1); const s = !down ? ['กำลังเขียน', 0xffffff] : !back ? ['ไฟดับ', 0xffb8a8] : F.redo ? ['เปิดเครื่อง: อ่านสมุดแล้วทำซ้ำจนครบ', 0xb8f0c8] : F.after === 'bad' ? ['เปิดเครื่อง: ' + why(F.end), 0xffb8a8] : [`เปิดเครื่อง: ${SAY[F.after]} ใช้ได้ปกติ`, 0xb8f0c8]; if (n >= P.length && down) { s[0] = 'เขียนครบ ไม่มีอะไรต้องกู้'; s[1] = 0xb8f0c8; } sg.set(s[0], s[1]); } };
}

const N = { jr: 'yes', at: 5, u: 0 };
export default {
  id: 'journal', title: 'กู้ข้อมูลหลังไฟดับ', en: 'Journaling and crash recovery',
  view: { from: [0, 14, 29], at: [0, 4.4, -.6], size: [25.4, 15.6] },
  state: { ...N, u: 3.5 }, build,
  tick(st, dt) { if (st.playing) { const n = Math.min(+st.at, plan(st.jr).length); st.u = +st.u + dt * .8; if (st.u > n + 5.5) st.u = 0; } },
  live: st => { const n = Math.min(+st.at, plan(st.jr).length), F = crash(st.jr, n); return `<b>${st.u < n ? 'กำลังเขียน' : st.u < n + 2 ? 'ไฟดับ' : 'เปิดเครื่องใหม่'}</b><span>${st.u < n + 2 ? `ขั้นที่ ${Math.min(n, Math.floor(st.u) + 1)} จาก ${plan(st.jr).length}` : SAY[F.after]}</span>`; },
  parts: [
    { id: 'journal', key: 1, name: 'สมุดบันทึก', en: 'Journal', at: [-3, 2.6, 2.4], text: 'พื้นที่เล็ก ๆ ในดิสก์ จดว่าจะทำอะไรก่อนลงมือ' }, { id: 'commit', key: 1, name: 'เครื่องหมายครบ', en: 'Commit record', at: [.8, .1, .5], text: 'ถ้ามีแปลว่าบันทึกครบ ถ้าไม่มีให้ทิ้งบันทึก' }, { id: 'bitmap', key: 1, name: 'แผนที่บล็อกว่าง', short: 'แผนที่บล็อก', en: 'Block bitmap', at: [-1, 2.4, .8], text: 'บอกว่าบล็อกใดว่าง' }, { id: 'inode', key: 1, name: 'บัตรไฟล์', en: 'Inode', at: [1, 2.4, .8], text: 'ขนาดและเลขบล็อกของไฟล์' }, { id: 'data', key: 1, name: 'ข้อมูล', en: 'Data block', at: [1, 1, 1.4], text: 'เนื้อหาจริงของไฟล์' }, { id: 'disk', name: 'ดิสก์', en: 'Disk', text: 'เขียนได้ทีละที่ ไฟดับกลางทางได้เสมอ' }, { id: 'fs', key: 1, name: 'ระบบไฟล์', en: 'File system', at: [0, 2.9, 0], text: 'NTFS, ext4, APFS ป้องกันแบบนี้หรือใกล้เคียง' }, { id: 'packet', name: 'งานเขียน', en: 'Write operation', text: 'สีเหลืองคือลงสมุด สีเขียวคือลงที่จริง' }, { id: 'power', key: 1, name: 'ไฟเลี้ยง', en: 'Power', at: [1, 7.4, .4], text: 'เครื่องสำรองไฟช่วยให้มีเวลาปิดเครื่องตามขั้นตอน' }, { id: 'result', name: 'ผลหลังเปิดเครื่อง', en: 'Recovery result', text: 'เขียวใช้ได้ แดงเสียหาย' }
  ],
  overview: `<p class="lead">ก่อนย้ายเงิน จดลงสมุดก่อนว่าจะทำอะไร ถ้าไฟดับกลางทาง เปิดสมุดแล้วทำต่อให้จบ</p>
  <h3>ปัญหา</h3><p>เพิ่มข้อมูลหนึ่งบล็อกต้องแก้สามที่ ไฟดับหลังแก้ไปหนึ่งหรือสองที่ ข้อมูลจะไม่ตรงกัน</p>
  <h3>ลำดับที่ปลอดภัย</h3><ol><li>จดทั้งสามรายการลงสมุด</li><li>เขียนเครื่องหมายครบ</li><li>แก้ที่จริง</li><li>ลบบันทึก</li></ol>
  <h3>เปิดเครื่องแล้วทำอย่างไร</h3><table><tr><th>พบในสมุด</th><th>ทำ</th></tr><tr><td>ไม่มีเครื่องหมายครบ</td><td>ทิ้ง ใช้ของเดิม</td></tr><tr><td>มีเครื่องหมายครบ</td><td>ทำซ้ำทั้งหมด</td></tr></table>
  <p>ทำซ้ำกี่ครั้งก็ได้ผลเท่าเดิม จึงปลอดภัยแม้ไฟดับอีกตอนกู้</p>
  <h3>ป้องกันเอง</h3><p>ถอดแฟลชไดรฟ์ให้กด Eject ก่อน แฟลชไดรฟ์แบบ exFAT ไม่มีสมุดบันทึก จึงเสียง่ายกว่า และสำรองข้อมูลเสมอ เพราะสมุดบันทึกปกป้องโครงสร้าง ไม่ได้กันลบผิด</p>
  <p class="note">โมเดลนี้จดข้อมูลลงสมุดด้วย ระบบจริงหลายตัวตั้งต้นให้จดเฉพาะแผนที่และบัตรไฟล์เพื่อความเร็ว</p>`,
  steps: [
    { title: 'ไม่มีสมุด', text: 'เขียนไปสองที่แล้วไฟดับ ไฟล์ชี้ไปข้อมูลขยะ', set: { jr: 'no', at: 2, u: 0 }, focus: 'inode' }, { title: 'จดก่อนทำ', text: 'ไฟดับตอนจดไม่ครบ ทิ้งบันทึก ของเดิมยังดี', set: { jr: 'yes', at: 2, u: 0 }, focus: 'journal' }, { title: 'จดครบแล้วดับ', text: 'มีเครื่องหมายครบ เปิดเครื่องแล้วทำต่อ', set: { jr: 'yes', at: 4, u: 0 }, focus: 'commit' }, { title: 'ดับกลางการเขียนจริง', text: 'ทำซ้ำทั้งสามรายการ ได้ผลครบ', set: { jr: 'yes', at: 5, u: 0 }, focus: 'data' }, { title: 'ไม่ดับ', text: 'เขียนเสร็จแล้วลบบันทึก', set: { jr: 'yes', at: 8, u: 0 }, focus: 'result' }
  ],
  controls: [{ type: 'seg', key: 'jr', label: 'สมุดบันทึก', options: [['yes', 'มี'], ['no', 'ไม่มี']] }, { type: 'range', key: 'at', label: 'ไฟดับหลังขั้นที่', min: 0, max: 8, step: 1, fmt: v => v + ' ขั้น' }, { type: 'range', key: 'u', label: 'เลื่อนเวลา', min: 0, max: 13, step: .1, fmt: v => (+v).toFixed(1) }],
  readout: st => { const L = plan(st.jr).length, n = Math.min(+st.at, L), F = crash(st.jr, n), bad = Array.from({ length: L + 1 }, (_, i) => crash(st.jr, i)).filter(c => c.after === 'bad').length; return { big: [SAY[F.after], 'หลังเปิดเครื่องใหม่'], rows: [['ก่อนกู้', SAY[F.before]], ['ทำซ้ำจากสมุด', F.redo ? 'ทำ' : 'ไม่ต้อง'], ['จำนวนการเขียน', L + ' ครั้ง'], ['จุดที่ไฟดับแล้วเสียหาย', `${bad} จาก ${L + 1} จุด`]], note: F.after === 'bad' ? `<b>${why(F.end)}</b> ต้องไล่ตรวจทั้งดิสก์` : st.jr === 'yes' ? 'เขียนมากขึ้นแลกกับความปลอดภัย' : 'รอบนี้ไม่เสีย แต่ยังเสี่ยงทุกครั้ง', warn: F.after === 'bad' }; },
  quiz: [
    { q: 'สมุดบันทึกถูกเขียนเมื่อใด', c: ['หลังเขียนที่จริง', 'ก่อนเขียนที่จริง', 'ตอนปิดเครื่อง', 'ปีละครั้ง'], a: 1, why: 'จดก่อนทำ เรียกว่า write-ahead' }, { q: 'เปิดเครื่องพบบันทึกแต่ไม่มีเครื่องหมายครบ ทำอย่างไร', c: ['ทำซ้ำ', 'ทิ้งบันทึก ใช้ของเดิม', 'ฟอร์แมต', 'ซื้อดิสก์ใหม่'], a: 1, why: 'บันทึกอาจขาด เชื่อไม่ได้' }, { q: 'ทำไมทำซ้ำหลายครั้งได้โดยไม่เสีย', c: ['เขียนค่าเดิมลงที่เดิม ผลเท่าเดิม', 'ดิสก์ใหญ่', 'ใช้ไฟน้อย', 'ทำซ้ำไม่ได้'], a: 0, why: 'เรียกว่า idempotent' }, { q: 'สมุดบันทึกกันเรื่องใดไม่ได้', c: ['ไฟดับกลางการเขียน', 'ลบไฟล์ผิด', 'โครงสร้างไม่ตรงกัน', 'เครื่องค้างขณะเขียน'], a: 1, why: 'ต้องใช้การสำรองข้อมูล' }, { q: 'ก่อนถอดแฟลชไดรฟ์ควรทำอะไร', c: ['ดึงเลย', 'กด Eject แล้วรอข้อความ', 'ปิดจอ', 'เป่าฝุ่น'], a: 1, why: 'ให้ระบบเขียนข้อมูลที่ค้างให้ครบ' }
  ]
};
