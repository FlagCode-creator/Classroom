import { THREE, group, add, many, mat, box, cyl, rbox, glow } from '../kit.js';
import { tile, core, pal, zone, glide, HUES } from './os-kit.js';
import { ease } from './chassis-kit.js';

/** need: 0 ทำเองได้, 1 ต้องขอเคอร์เนล, 2 ไม่มีสิทธิ์ถึงจะขอ */
export const ACT = { calc: { name: 'บวกเลข', need: 0, code: 'c = a + b' }, own: { name: 'อ่านแรมของตัวเอง', need: 0, code: 'x = data[3]' }, disk: { name: 'เขียนไฟล์ลง SSD', need: 1, code: 'write(file)' }, other: { name: 'อ่านแรมโปรแกรมอื่น', need: 2, code: 'x = *(คนอื่น)' }, halt: { name: 'สั่งหยุดซีพียู', need: 2, code: 'HLT' } };
/** ผล: ok = สำเร็จ, kill = ถูกปิดโปรแกรม, deny = เคอร์เนลปฏิเสธแต่โปรแกรมยังอยู่ */
export const result = (act, way) => { const n = ACT[act].need; return !n ? 'ok' : way === 'direct' ? 'kill' : n === 1 ? 'ok' : 'deny'; };
/** โหมดของซีพียู ณ จุด u ของรอบ: 1 ผู้ใช้ 0 เคอร์เนล */
export const bit = (act, way, u) => ACT[act].need && u > .34 && u < (way === 'direct' ? 2 : .8) ? 0 : 1;
const SAY = { ok: 'สำเร็จ', kill: 'โปรแกรมถูกปิด', deny: 'ถูกปฏิเสธ' };

function build(root, st) {
  const stone = mat(0xb9a58e, 'cast'), dark = mat(0x2b2f37, 'plastic'), steel = mat(0xc3cad1, 'steel');
  zone(root, { at: [-6.4, 0, 0], w: 11, d: 11, color: 0xcfe4f7, text: 'โหมดผู้ใช้', part: 'user' }); zone(root, { at: [6.4, 0, 0], w: 11, d: 11, color: 0xffd9bd, text: 'โหมดเคอร์เนล', part: 'kernel', h: .7 });
  // กำแพงอิฐและประตู
  const wl = group(root, { part: 'wall' }), br = []; for (let r = 0; r < 6; r++) for (let i = 0; i < 11; i++) { const z = -5 + i + (r % 2 ? .5 : 0); if (Math.abs(z - 1) > 1.5 && z < 5.3) br.push([0, .3 + r * .56, z]); } many(wl, rbox(.7, .5, .94, .06), stone, br);
  const gt = group(root, { part: 'gate' }); for (const z of [-.7, 2.7]) { add(gt, rbox(1, 4.4, .8, .1), mat(0x8d7763, 'cast'), { at: [0, 2.2, z] }); add(gt, rbox(1.3, .3, 1.1, .06), stone, { at: [0, 4.5, z] }); } const bar = group(gt, { at: [0, 1.7, 2.3] }); add(bar, box(.24, .24, 3), mat(0xf4f1ea, 'gloss'), { at: [0, 0, -1.4] }); many(bar, box(.26, .26, .34), mat(0xd8402c, 'gloss'), [-.3, -1.1, -1.9, -2.7].map(z => [0, 0, z]), { hull: false }); const lampM = new THREE.MeshBasicMaterial({ color: 0x35e07f, toneMapped: false }); add(gt, new THREE.SphereGeometry(.3, 20, 14), lampM, { at: [-.1, 5, 2.7], hull: false }); const gl = glow(0xff3a1a); gl.position.set(-.1, 5, 2.7); root.add(gl);
  // ผู้คน
  const me = pal(root, { at: [-8.4, .16, 1], rot: [0, .7, 0], color: HUES[1], text: 'แอป', part: 'app' }), gd = pal(root, { at: [3, .7, 1], rot: [0, -.9, 0], color: HUES[3], text: 'เคอร์เนล', part: 'guard' }), ot = pal(root, { at: [-9.6, .16, -3.4], rot: [0, .5, 0], color: HUES[2], text: 'แอป 2', part: 'other', k: .85 });
  // แรมแบ่งห้อง ซีพียู และ SSD
  const mem = group(root, { at: [-4.6, .16, -3.4], part: 'ram' }), own = tile(mem, { at: [-2.1, 1.1, 0], w: 2, h: 2, d: 1.3, text: 'แรม\nของแอป', size: .4, color: 0x9fc9f5 }), oth = tile(mem, { at: [.1, 1.1, 0], w: 2, h: 2, d: 1.3, text: 'แรม\nของแอป 2', size: .4, color: 0xa9dcb9 }); tile(mem, { at: [2.3, 1.1, 0], w: 2, h: 2, d: 1.3, text: 'แรม\nเคอร์เนล', size: .4, color: 0xffb98a }); many(mem, box(.1, .2, .7), mat(0xe6b545, 'steel'), Array.from({ length: 22 }, (_, i) => [-3 + i * .29, .06, 0]), { hull: false });
  const cp = core(root, { at: [8.7, .7, -2.6], w: 2.8 }), md = tile(root, { at: [8.7, 3.6, -3.4], w: 4.6, h: 1.7, d: .3, text: '', size: .62, part: 'bit' }); add(root, cyl(.1, 1.9), steel, { at: [8.7, 1.9, -3.7], part: 'bit' });
  const sd = group(root, { at: [8.6, .7, 2.4], part: 'disk' }); add(sd, rbox(3.2, .6, 2.2, .1), mat(0x3a4656, 'brushed'), { at: [0, .32, 0] }); const sl = tile(sd, { at: [0, .66, 0], w: 2.5, h: 1.4, d: .06, lie: 1, text: 'SSD', size: .6 }); add(sd, box(1.2, .2, .3), dark, { at: [0, .3, 1.2] });
  const code = tile(root, { at: [-8.4, 4.4, 1], w: 4, h: 1, d: .16, size: .46, part: 'code', color: 0x1b2836, tint: '#ffd58a' }), res = tile(root, { at: [0, 6.3, 1], w: 5.4, h: 1.1, d: .2, size: .56, part: 'result' }); let b = 0, t = 0;
  return { update(dt) { t += st.playing ? dt : 0; const u = st.u, A = ACT[st.act], R = result(st.act, st.way), need = A.need, ask = need && st.way === 'ask', bt = bit(st.act, st.way, u), end = u > .82; const P = st.act === 'own' ? [-6.7, .16, -.9] : st.act === 'other' && st.way === 'direct' ? [-4.6, .16, -.9] : need ? [-1.7, .16, 1] : [-6.4, .16, 1]; glide(me.g, u > .1 && u < .82 || end && R === 'kill' ? P : [-8.4, .16, 1], dt, 3); me.walk(t, u > .1 && u < .3 || end && u < .95 && R !== 'kill' ? 1 : 0); me.look(R === 'kill' && u > .5 ? 0 : 1); me.g.rotation.z = ease(me.g.rotation.z, R === 'kill' && u > .5 ? 1.35 : 0, dt, 6); me.g.rotation.y = P[2] < 0 && u > .1 && u < .82 ? 2.6 : .9; const work = ask && R === 'ok' && u > .4 && u < .78; glide(gd.g, work ? [6.2, .7, 1.8] : [3, .7, 1], dt, 4); gd.walk(t, ask && u > .4 && u < .55 ? 1 : 0); gd.g.rotation.y = work ? 1.2 : -.9; b = ease(b, ask && R === 'ok' && u > .34 && u < .8 ? 1 : 0, dt, 7); bar.rotation.x = b * 1.35; const bad = R !== 'ok' && u > .34; lampM.color.set(bad ? 0xff3a1a : 0x35e07f); gl.visible = bad; gl.scale.setScalar(2.6 + Math.sin(t * 14)); md.set(bt ? 'บิตโหมด = 1\nผู้ใช้' : 'บิตโหมด = 0\nเคอร์เนล', bt ? 0x9fc9f5 : 0xffb98a); cp.heat(bt ? .3 : 1); sl.set('SSD', work && u > .5 ? 0xffd58a : 0xffffff); own.m.emissive.set(st.act === 'own' && u > .3 ? 0x1f5f9f : 0); oth.m.emissive.set(st.act === 'other' && u > .3 ? 0x7f1a0a : 0); code.set((need && ask && !A.code.includes('write') ? 'ขอ: ' : '') + A.code); res.g.visible = u > (need ? .5 : .4); res.set(R === 'ok' ? SAY.ok : `${SAY[R]}`, R === 'ok' ? 0xc4f0d0 : 0xffb8a8); ot.look(1); } };
}

export default {
  id: 'mode', title: 'โหมดผู้ใช้และเคอร์เนล', en: 'User mode and kernel mode',
  view: { from: [-2, 13, 30], at: [0, 2.5, -.4], size: [23.6, 13.4] },
  state: { act: 'disk', way: 'ask', u: 0 }, build,
  tick(st, dt) { if (st.playing) st.u = (st.u + dt / 7) % 1; },
  live: st => { const r = result(st.act, st.way); return `<b>${ACT[st.act].name}</b><span>${st.u < .34 ? 'กำลังทำคำสั่ง' : SAY[r]} โหมด${bit(st.act, st.way, st.u) ? 'ผู้ใช้' : 'เคอร์เนล'}</span>`; },
  parts: [
    { id: 'app', key: 1, name: 'โปรแกรม', en: 'User program', at: [0, 2.9, 0], text: 'ทำงานในโหมดผู้ใช้เสมอ แตะอุปกรณ์ตรง ๆ ไม่ได้' }, { id: 'guard', key: 1, name: 'เคอร์เนล', en: 'Kernel', at: [0, 2.9, 0], text: 'ตรวจสิทธิ์แล้วทำงานแทนโปรแกรม' },
    { id: 'gate', key: 1, name: 'ประตูซิสเต็มคอล', en: 'System call gate', at: [0, 3.6, 2.9], text: 'ทางเข้าเดียวจากโหมดผู้ใช้ไปโหมดเคอร์เนล' }, { id: 'wall', name: 'กำแพงฮาร์ดแวร์', en: 'Hardware protection', text: 'ซีพียูเป็นผู้ตรวจเอง โปรแกรมแก้ไม่ได้' },
    { id: 'bit', key: 1, name: 'บิตโหมด', en: 'Mode bit', at: [2, .2, .3], text: 'บิตเดียวในซีพียู บอกว่าตอนนี้ใครคุม' }, { id: 'cpu', key: 1, name: 'ซีพียู', en: 'CPU', at: [1.2, .6, 1], text: 'เจอคำสั่งต้องห้ามในโหมดผู้ใช้ จะส่งต่อให้เคอร์เนลทันที' },
    { id: 'ram', key: 1, name: 'แรมแบ่งห้อง', en: 'Protected memory', at: [-2.4, 2, .6], text: 'แต่ละโปรแกรมเห็นเฉพาะห้องของตัวเอง' }, { id: 'disk', key: 1, name: 'SSD', en: 'Storage', at: [1.2, .6, .9], text: 'มีแต่เคอร์เนลที่สั่งได้' },
    { id: 'other', name: 'โปรแกรมอื่น', en: 'Another program', text: 'ไม่กระทบแม้โปรแกรมข้าง ๆ จะพัง' }, { id: 'code', name: 'คำสั่งที่ทำ', en: 'Instruction', text: 'สิ่งที่โปรแกรมพยายามทำ' }, { id: 'result', name: 'ผลลัพธ์', en: 'Result', text: 'สีเขียวคือสำเร็จ สีแดงคือถูกกัน' }, { id: 'user', name: 'พื้นที่ผู้ใช้', en: 'User space', text: 'ที่อยู่ของโปรแกรมทั่วไป' }, { id: 'kernel', name: 'พื้นที่เคอร์เนล', en: 'Kernel space', text: 'ที่อยู่ของระบบปฏิบัติการและไดรเวอร์' }
  ],
  overview: `<p class="lead">ธนาคารให้ลูกค้าอยู่หน้าเคาน์เตอร์ อยากได้เงินต้องขอพนักงาน เครื่องคอมก็กั้นแบบเดียวกัน</p>
  <h3>สองโหมด</h3><table><tr><th>ผู้ใช้ (บิต 1)</th><th>เคอร์เนล (บิต 0)</th></tr><tr><td>คำนวณ อ่านแรมของตัวเอง</td><td>ทำได้ทุกอย่าง</td></tr><tr><td>แตะอุปกรณ์ไม่ได้</td><td>สั่งดิสก์ เครือข่าย จอ</td></tr><tr><td>พังแล้วปิดแค่ตัวเดียว</td><td>พังแล้วทั้งเครื่องค้าง</td></tr></table>
  <h3>ทำผิดกติกาเกิดอะไร</h3><p>ซีพียูจับได้ทันทีแล้วเรียกเคอร์เนล เคอร์เนลปิดโปรแกรมนั้น ข้อความ Segmentation fault หรือ Access violation คือเหตุการณ์นี้</p>
  <h3>จอฟ้าคืออะไร</h3><p>ความผิดพลาดเกิดในโหมดเคอร์เนลเอง เช่น ไดรเวอร์เสีย ไม่มีใครคุมต่อ ระบบจึงหยุดทั้งเครื่องเพื่อกันข้อมูลเสีย</p>
  <p class="note">การกด Run as administrator ไม่ได้ทำให้โปรแกรมเข้าโหมดเคอร์เนล แค่ให้เคอร์เนลยอมทำตามคำขอมากขึ้น</p>`,
  steps: [
    { title: 'คำนวณธรรมดา', text: 'ทำเองได้ ไม่ต้องผ่านประตู', set: { act: 'calc', way: 'direct', u: 0 }, focus: 'app' },
    { title: 'แตะดิสก์ตรง ๆ', text: 'ซีพียูจับได้ โปรแกรมถูกปิด', set: { act: 'disk', way: 'direct', u: 0 }, focus: 'gate' },
    { title: 'ขอผ่านประตู', text: 'บิตโหมดเปลี่ยนเป็น 0 เคอร์เนลเขียนแทน แล้วกลับเป็น 1', set: { act: 'disk', way: 'ask', u: 0 }, focus: 'guard' },
    { title: 'แอบอ่านแรมคนอื่น', text: 'ห้องแรมของแอป 2 ถูกกัน', set: { act: 'other', way: 'direct', u: 0 }, focus: 'ram' },
    { title: 'ขอสิ่งที่ไม่มีสิทธิ์', text: 'เคอร์เนลตอบปฏิเสธ โปรแกรมยังทำงานต่อได้', set: { act: 'other', way: 'ask', u: 0 }, focus: 'guard' }
  ],
  controls: [
    { type: 'seg', key: 'act', label: 'โปรแกรมอยากทำ', options: Object.entries(ACT).map(([k, a]) => [k, a.name]) }, { type: 'seg', key: 'way', label: 'วิธี', options: [['direct', 'ทำเองตรง ๆ'], ['ask', 'ขอเคอร์เนล']] },
    { type: 'range', key: 'u', label: 'เลื่อนดูทีละจังหวะ', min: 0, max: .99, step: .01, fmt: v => Math.round(v * 100) + '%' }
  ],
  readout: st => { const r = result(st.act, st.way), n = ACT[st.act].need; return { big: [SAY[r], ACT[st.act].name], rows: [['ต้องใช้โหมด', n ? 'เคอร์เนล' : 'ผู้ใช้ก็พอ'], ['สลับโหมด', n ? '2 ครั้ง ไปและกลับ' : 'ไม่ต้อง'], ['บิตโหมดตอนนี้', bit(st.act, st.way, st.u)], ['โปรแกรมอื่น', 'ไม่กระทบ']], note: r === 'kill' ? '<b>โปรแกรมถูกปิด</b> แต่เครื่องยังทำงานต่อ นี่คือประโยชน์ของการแยกโหมด' : r === 'deny' ? 'ได้รหัสผิดพลาดกลับไป เช่น Permission denied' : n ? 'เคอร์เนลทำแทนแล้วส่งผลกลับ' : 'คำสั่งส่วนใหญ่เป็นแบบนี้ จึงเร็ว', warn: r === 'kill' }; },
  quiz: [
    { q: 'โปรแกรมทั่วไปทำงานในโหมดใด', c: ['เคอร์เนล', 'ผู้ใช้', 'ปลอดภัย', 'สแตนด์บาย'], a: 1, why: 'เพื่อกันไม่ให้แตะอุปกรณ์และแรมของคนอื่น' }, { q: 'ใครเป็นผู้ตรวจว่าคำสั่งต้องห้ามหรือไม่', c: ['ซีพียู', 'คีย์บอร์ด', 'จอภาพ', 'ผู้ใช้'], a: 0, why: 'ตรวจด้วยฮาร์ดแวร์ทุกคำสั่ง จึงเลี่ยงไม่ได้' }, { q: 'โปรแกรมอ่านแรมของโปรแกรมอื่นตรง ๆ จะเกิดอะไร', c: ['ได้ข้อมูล', 'โปรแกรมนั้นถูกปิด', 'เครื่องไหม้', 'แรมหาย'], a: 1, why: 'เรียกว่า segmentation fault' }, { q: 'จอฟ้ามักเกิดจากข้อใด', c: ['ความผิดพลาดในโหมดเคอร์เนล', 'พิมพ์ผิด', 'จอเสีย', 'เน็ตช้า'], a: 0, why: 'เช่นไดรเวอร์เสีย ระบบคุมต่อไม่ได้' }, { q: 'โปรแกรมอยากบันทึกไฟล์ต้องทำอย่างไร', c: ['เขียนลงดิสก์เอง', 'ขอเคอร์เนลผ่านซิสเต็มคอล', 'ปิดเครื่องก่อน', 'เปลี่ยนบิตโหมดเอง'], a: 1, why: 'เป็นทางเข้าเดียวที่ถูกกติกา' }
  ]
};
