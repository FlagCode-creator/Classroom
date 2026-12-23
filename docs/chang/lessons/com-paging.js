import { THREE, group, add, many, mat, box, rbox, glow } from '../kit.js';
import { tile, cells, pal, HUES } from './os-kit.js';
import { even, on } from './engine-kit.js';

/** ตารางหน้า: หน้าเสมือน → กรอบจริง; -1 = ไม่มีในแรม */
export const TABLE = { A: [5, 9, 2, 12, -1, -1], B: [7, 1, 14, 5, -1, 10] }, FRAMES = 16;
/** แยกที่อยู่เป็นเลขหน้าและระยะในหน้า */
export const split = (v, size) => ({ page: Math.floor(v / size), off: v % size });
export function look(v, size, table) { const { page, off } = split(v, size), f = table[page] ?? -1; return { page, off, frame: f, phys: f < 0 ? null : f * size + off, hit: f >= 0 }; }
/** จำนวนหน้าและที่เสียเปล่าในหน้าสุดท้าย */
export const pages = (bytes, size) => { const n = Math.ceil(bytes / size); return { n, waste: n * size - bytes }; };

function build(root, st) {
  const steel = mat(0xc3cad1, 'steel'), wood = mat(0x8a6a4a, 'wood');
  const frame = (at, w, h, part) => { const g = group(root, { at, part }); add(g, box(w, .3, 1.3, .04), wood, { at: [0, .15, 0] }); for (const x of [-w / 2 + .12, w / 2 - .12]) add(g, box(.16, h, .3), steel, { at: [x, h / 2 + .3, -.2] }); return g; };
  frame([-8.4, 0, 0], 4.2, 7.4, 'pages'); const pg = cells(root, 6, { at: [-8.4, 6.9, .1], w: 3.4, h: .98, d: .5, cols: 1, gap: .16, part: 'pages', size: .46 }); tile(root, { at: [-8.4, 8.2, .1], w: 3.8, h: .8, d: .14, text: 'หน้าของโปรเซส', size: .42, part: 'pages' });
  frame([-.6, 0, 0], 5.2, 7.4, 'table'); const tb = cells(root, 6, { at: [-.6, 6.9, .1], w: 4.4, h: .98, d: .3, cols: 1, gap: .16, part: 'table', size: .44 }), th = tile(root, { at: [-.6, 8.2, .1], w: 4.6, h: .8, d: .14, text: 'ตารางหน้า', size: .42, part: 'table' });
  const rm = group(root, { at: [8.6, 0, 0], part: 'ram' }); add(rm, rbox(8.2, .5, 1.6, .08), mat(0x14503c, 'gloss'), { at: [0, .25, 0] }); add(rm, box(8, 7.6, .16), mat(0x14503c, 'gloss'), { at: [0, 4.1, -.3] }); many(rm, box(.14, .24, .3), mat(0xe6b545, 'steel'), Array.from({ length: 28 }, (_, i) => [-3.8 + i * .28, .12, .8]), { hull: false }); const fr = cells(root, FRAMES, { at: [8.6, 6.9, .1], w: 1.72, h: 1.4, d: .44, cols: 4, gap: .2, part: 'frames', size: .46 }); tile(root, { at: [8.6, 8.5, .1], w: 5, h: .8, d: .14, text: 'กรอบในแรมจริง 16 กรอบ', size: .4, part: 'ram' });
  const w1 = new THREE.MeshBasicMaterial({ color: 0xff7a2a, toneMapped: false }), beads = Array.from({ length: 34 }, () => add(root, new THREE.SphereGeometry(.09, 10, 8), w1, { hull: false, shadow: false, part: 'path' })), ball = add(root, new THREE.SphereGeometry(.3, 24, 16), new THREE.MeshBasicMaterial({ color: 0xff5a1f, toneMapped: false }), { hull: false, shadow: false, part: 'path' }), gl = glow(0xff9a3a); root.add(gl);
  const p = pal(root, { at: [-12.2, 0, 1], rot: [0, .5, 0], color: HUES[0], text: 'A', part: 'app' }), va = tile(root, { at: [-8.4, .9, 2.6], rot: [-.4, 0, 0], w: 6.4, h: 1.1, d: .2, size: .44, part: 'addr' }), pa = tile(root, { at: [8.4, .9, 2.6], rot: [-.4, 0, 0], w: 6.4, h: 1.1, d: .2, size: .44, part: 'phys' }); let key = '', t = 0, W = null;
  return { update(dt) { t += st.playing ? dt : 0; const T = TABLE[st.p], sz = +st.size, v = Math.min(+st.v, sz * 6 - 1), R = look(v, sz, T), k = [st.p, st.v, st.size].join(), c = HUES[st.p === 'A' ? 0 : 1], L = st.p === 'A' ? 'A' : 'B', o = st.p === 'A' ? 'B' : 'A'; if (k !== key) { key = k; for (let i = 0; i < 6; i++) { pg(i, `หน้า ${i}`, i === R.page ? 0xffc48a : 0xffffff); tb(i, T[i] < 0 ? `${i}   ไม่อยู่ในแรม` : `${i}   กรอบ ${T[i]}`, i === R.page ? R.hit ? 0xffc48a : 0xffb8a8 : T[i] < 0 ? 0xdadde1 : 0xffffff); } for (let f = 0; f < FRAMES; f++) { const a = TABLE[L].indexOf(f), b = TABLE[o].indexOf(f); fr(f, `กรอบ ${f}\n${a >= 0 && b >= 0 ? 'ใช้ร่วม' : a >= 0 ? L + a : b >= 0 ? o + b : 'ว่าง'}`, R.frame === f ? 0xffc48a : a >= 0 && b >= 0 ? 0xe3cdf5 : a >= 0 ? (L === 'A' ? 0xffe2cc : 0xcfe2fb) : b >= 0 ? (o === 'A' ? 0xffe2cc : 0xcfe2fb) : 0xeef0f2); } th.set(`ตารางหน้าของ ${L}`); p.m.color.set(c); p.name(L); va.set(`${v.toLocaleString()} = หน้า ${R.page} ระยะ ${R.off.toLocaleString()}`, 0xfff3d6); pa.set(R.hit ? `กรอบ ${R.frame} × ${sz.toLocaleString()} + ${R.off.toLocaleString()} = ${R.phys.toLocaleString()}` : 'page fault ต้องไปโหลดจาก SSD', R.hit ? 0xb8f0c8 : 0xffb8a8); const y = 6.9 - R.page * 1.14, f = R.frame, e = R.hit ? [8.6 + (f % 4 - 1.5) * 1.92 - .5, 6.9 - (f >> 2) * 1.6, .9] : [2.6, y, 1]; W = even(R.hit ? [[-6.6, y, .6], [-3, y, .6], [1.6, y, .6], [3.4, (y + e[1]) / 2, 1.3], e] : [[-6.6, y, .6], [-3, y, .6], [1.6, y, .6], e], 60); beads.forEach((b, i) => b.position.set(...on(W, i / 33.01))); w1.color.set(R.hit ? 0xff7a2a : 0xd8301c); } const u = Math.min(.999, st.u * 1.25), q = on(W, u); ball.position.set(...q); gl.position.set(...q); gl.scale.setScalar(2.2); p.walk(t, st.u < .3 ? 1 : 0); } };
}

const N = { p: 'A', v: 5000, size: 4096, u: 0, mb: 10 };
export default {
  id: 'paging', title: 'เพจจิง', en: 'Paging',
  view: { from: [-1, 10, 31], at: [.4, 4.4, .4], size: [28.6, 15] },
  state: { ...N }, build,
  tick(st, dt) { if (st.playing) st.u = (st.u + dt / 5) % 1; },
  live: st => { const R = look(Math.min(+st.v, st.size * 6 - 1), +st.size, TABLE[st.p]); return `<b>หน้า ${R.page} ระยะ ${R.off.toLocaleString()}</b><span>${R.hit ? `อยู่กรอบ ${R.frame}` : 'ไม่อยู่ในแรม'}</span>`; },
  parts: [
    { id: 'pages', key: 1, name: 'หน้าเสมือน', en: 'Virtual pages', at: [-1.6, 0, .3], text: 'โปรเซสถูกหั่นเป็นแผ่นขนาดเท่ากัน ปกติ 4,096 ไบต์' }, { id: 'table', key: 1, name: 'ตารางหน้า', en: 'Page table', at: [-2.4, 7, .2], text: 'บอกว่าหน้าไหนอยู่กรอบไหน แต่ละโปรเซสมีเล่มของตัวเอง' }, { id: 'ram', key: 1, name: 'แรม', en: 'RAM', at: [3.9, 6, .1], text: 'หั่นเป็นกรอบขนาดเท่าหน้า' }, { id: 'frames', key: 1, name: 'กรอบ', en: 'Frames', at: [2.9, -3.2, .3], text: 'หน้าไหนวางกรอบไหนก็ได้ จึงไม่มีช่องว่างกระจาย' }, { id: 'app', key: 1, name: 'โปรเซส', en: 'Process', at: [0, 2.9, 0], text: 'เห็นหน้าเรียงกันสวยงาม ทั้งที่จริงกระจายอยู่' }, { id: 'addr', key: 1, name: 'ที่อยู่ที่ขอ', en: 'Virtual address', at: [-2.8, 0, .1], text: 'แยกเป็นเลขหน้าและระยะในหน้า' }, { id: 'phys', key: 1, name: 'ที่อยู่จริง', en: 'Physical address', at: [2.8, 0, .1], text: 'เลขกรอบ × ขนาดหน้า + ระยะเดิม' }, { id: 'path', name: 'เส้นทางแปลง', en: 'Translation path', text: 'สีส้มคือพบ สีแดงคือไม่พบในแรม' }
  ],
  overview: `<p class="lead">หั่นโปรแกรมเป็นหน้าเท่ากัน หั่นแรมเป็นกรอบเท่ากัน แล้ววางหน้าลงกรอบไหนก็ได้ ขอแค่จดไว้ในสารบัญ</p>
  <h3>แปลงที่อยู่</h3><ol><li>เลขหน้า = ที่อยู่ ÷ ขนาดหน้า (เอาส่วนเต็ม)</li><li>ระยะ = เศษที่เหลือ</li><li>เปิดตารางหากรอบ</li><li>ที่อยู่จริง = กรอบ × ขนาดหน้า + ระยะ</li></ol>
  <h3>ตัวอย่าง</h3><p>5,000 ÷ 4,096 = 1 เศษ 904 หน้า 1 อยู่กรอบ 9</p><p>9 × 4,096 + 904 = 37,768</p>
  <h3>ใช้ร่วมกันได้</h3><p>สองโปรเซสชี้ไปกรอบเดียวกันได้ เช่น โค้ดของไลบรารี ในโมเดลคือกรอบ 5</p>
  <h3>TLB</h3><p>เปิดตารางทุกครั้งช้า ซีพียูจึงจำคำตอบล่าสุดไว้ใน TLB พบเกิน 99% ของครั้งทั้งหมด</p>`,
  steps: [
    { title: 'แยกเลขหน้า', text: '5,000 อยู่หน้า 1 ระยะ 904', set: { ...N }, focus: 'addr' }, { title: 'เปิดตาราง', text: 'หน้า 1 ของ A อยู่กรอบ 9', set: { ...N, u: .35 }, focus: 'table' }, { title: 'ไปที่กรอบ', text: 'ระยะ 904 เท่าเดิม', set: { ...N, u: .7 }, focus: 'frames' }, { title: 'อีกโปรเซส', text: 'ที่อยู่เดียวกัน แต่ B ไปกรอบ 1', set: { ...N, p: 'B' }, focus: 'app' }, { title: 'ไม่อยู่ในแรม', text: 'หน้า 4 ยังอยู่ใน SSD เกิด page fault', set: { ...N, v: 17000 }, focus: 'path' }
  ],
  controls: [{ type: 'seg', key: 'p', label: 'โปรเซส', options: [['A', 'A'], ['B', 'B']] }, { type: 'range', key: 'v', label: 'ที่อยู่เสมือน', min: 0, max: 24500, step: 100, fmt: v => (+v).toLocaleString() }, { type: 'seg', key: 'size', label: 'ขนาดหน้า', options: [[1024, '1 KB'], [4096, '4 KB']] }, { type: 'range', key: 'mb', label: 'โปรแกรมใหญ่ (คำนวณ)', min: 1, max: 500, step: 1, fmt: v => v + ' MB' }],
  readout: st => { const v = Math.min(+st.v, st.size * 6 - 1), R = look(v, +st.size, TABLE[st.p]), n = pages(st.mb * 1048576 + 100, +st.size); return { big: [R.hit ? R.phys.toLocaleString() : 'page fault', 'ที่อยู่จริง'], rows: [['เลขหน้า', `${v.toLocaleString()} ÷ ${(+st.size).toLocaleString()} = ${R.page} เศษ ${R.off.toLocaleString()}`], ['กรอบ', R.hit ? R.frame : 'ไม่มี'], [`โปรแกรม ${st.mb} MB + 100 ไบต์`, n.n.toLocaleString() + ' หน้า'], ['เสียเปล่าในหน้าสุดท้าย', n.waste.toLocaleString() + ' ไบต์']], note: v < +st.v ? 'ที่อยู่เกินหน้าที่มี จึงใช้ค่าสูงสุดแทน' : R.hit ? 'หน้าติดกันไม่จำเป็นต้องอยู่กรอบติดกัน' : 'เคอร์เนลไปอ่านหน้านั้นจาก SSD แล้วให้ทำคำสั่งเดิมใหม่', warn: !R.hit }; },
  quiz: [
    { q: 'หน้า 4,096 ไบต์ ที่อยู่ 9,000 อยู่หน้าใด', c: ['1', '2', '3', '9'], a: 1, why: '9,000 ÷ 4,096 = 2 เศษ 808' }, { q: 'หน้า 2 อยู่กรอบ 3 ระยะ 100 ขนาดหน้า 1,000 ที่อยู่จริงคือ', c: ['2,100', '3,100', '5,100', '300'], a: 1, why: '3 × 1,000 + 100' }, { q: 'ทำไมเพจจิงแก้ช่องว่างกระจายได้', c: ['กรอบไหนก็ใส่ได้', 'แรมใหญ่ขึ้น', 'ลบโปรแกรมเก่า', 'ใช้ไฟน้อย'], a: 0, why: 'ไม่ต้องมีที่ว่างติดกัน' }, { q: 'ข้อมูล 10,000 ไบต์ หน้าละ 4,096 ใช้กี่หน้า', c: ['2', '3', '4', '10'], a: 1, why: 'ปัดขึ้น 2.44 เป็น 3' }, { q: 'TLB คืออะไร', c: ['ที่จำคำตอบจากตารางหน้า', 'พัดลม', 'ชนิดของ SSD', 'สายไฟ'], a: 0, why: 'ช่วยไม่ต้องเปิดตารางทุกครั้ง' }
  ]
};
