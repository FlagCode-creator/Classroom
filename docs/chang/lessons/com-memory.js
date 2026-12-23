import { THREE, group, add, many, mat, box, cyl, rbox, glow } from '../kit.js';
import { screen, ink } from './show-kit.js';
import { tile, core, HUES } from './os-kit.js';

/** ชั้นหน่วยความจำ: ชื่อ เวลาเข้าถึง (นาโนวินาที) ความจุที่ใช้คิด (MB) ความจุที่แสดง ราคาคร่าว ๆ */
export const LV = [
  { id: 'reg', name: 'รีจิสเตอร์', ns: .3, mb: .001, cap: '1 KB', human: '1 วินาที' }, { id: 'l1', name: 'แคช L1', ns: 1, mb: .064, cap: '64 KB', human: '3 วินาที' }, { id: 'l2', name: 'แคช L2', ns: 4, mb: 1, cap: '1 MB', human: '13 วินาที' }, { id: 'l3', name: 'แคช L3', ns: 15, mb: 32, cap: '32 MB', human: '50 วินาที' },
  { id: 'ram', name: 'แรม', ns: 80, mb: 16384, cap: '16 GB', human: '4 นาทีครึ่ง' }, { id: 'ssd', name: 'SSD', ns: 80000, mb: 5e5, cap: '500 GB', human: '3 วัน' }, { id: 'hdd', name: 'ฮาร์ดดิสก์', ns: 8e6, mb: 2e6, cap: '2 TB', human: '10 เดือน' }
];
/** สัดส่วนที่เจอข้อมูลในแต่ละชั้น เมื่อใช้ข้อมูลชุด mb เมกะไบต์ วนแบบสุ่ม และแบบเรียงติดกัน */
export function hits(mb, order) {
  let left = 1; return LV.map((l, i) => { const p = i === 6 ? 1 : i === 0 ? .05 : Math.min(1, l.mb / mb), q = order === 'seq' && i === 1 ? Math.max(p, .94) : p, h = left * q; left -= h; return h; });
}
export const mean = (mb, order) => hits(mb, order).reduce((s, h, i) => s + h * LV[i].ns, 0);
const nice = ns => ns < 1000 ? ns.toFixed(ns < 10 ? 1 : 0) + ' นาโนวินาที' : ns < 1e6 ? (ns / 1000).toFixed(1) + ' ไมโครวินาที' : (ns / 1e6).toFixed(1) + ' มิลลิวินาที', size = mb => mb < 1 ? Math.round(mb * 1024) + ' KB' : mb < 1024 ? mb + ' MB' : mb / 1024 + ' GB';
export const SIZES = [.032, .5, 8, 128, 4096, 65536];

function build(root, st) {
  const wood = mat(0xc98a4c, 'wood'), X = i => -9.4 + i * 3.15, top = i => 5.6 - i * .84;
  // บันไดเจ็ดขั้น: สูงคือใกล้ซีพียูและเร็ว กว้างลึกคือจุมาก
  const T = LV.map((l, i) => { const h = top(i), d = 2.4 + i * .85, g = group(root, { at: [X(i), 0, 0], part: l.id }); add(g, rbox(2.95, h, d, .1), wood, { at: [0, h / 2, 0] }); add(g, rbox(2.97, .22, d + .02, .06), mat(HUES[i], 'gloss'), { at: [0, h - .06, 0] }); const t = tile(g, { at: [0, h - .82, d / 2 + .06], w: 2.6, h: 1, d: .1, text: `${l.name}\n${l.cap}`, size: .38 }); return { g, h, d, t }; });
  const Y = i => T[i].h;
  core(T[0].g, { at: [0, Y(0), 0], w: 1.5, part: 'cpu', text: 'CPU' });
  const gold = mat(0xe6b545, 'steel'), chip = mat(0x1a1c21, 'plastic'), pcb = mat(0x14503c, 'gloss');
  for (const [i, n, s] of [[1, 2, .8], [2, 4, .8], [3, 8, .72]]) for (let k = 0; k < n; k++) { const g = group(T[i].g, { at: [(k % 2 - .5) * 1.15, Y(i) + .16, (Math.floor(k / 2) - (n / 2 - 1) / 2) * .86] }); add(g, box(s, .24, s * .8, .03), chip); add(g, box(s * .7, .02, .1), mat(HUES[i]), { at: [0, .13, 0], hull: false }); }
  for (const z of [-1.3, -.4, .5, 1.4]) { const g = group(T[4].g, { at: [0, Y(4), z] }); add(g, box(2.7, 1.25, .12, .02), pcb, { at: [0, .72, 0] }); many(g, box(.4, .62, .14, .02), chip, [-1, -.5, 0, .5, 1].map(x => [x, .78, .1])); many(g, box(.07, .2, .14), gold, Array.from({ length: 26 }, (_, k) => [-1.25 + k * .1, .16, 0]), { hull: false }); }
  { const g = group(T[5].g, { at: [0, Y(5) + .06, 0] }); for (const z of [-1.5, 0, 1.5]) { add(g, box(2.7, .1, 1, .02), mat(0x14406b, 'gloss'), { at: [0, .08, z] }); many(g, box(.68, .16, .7, .02), chip, [-.75, .05].map(x => [x, .2, z])); add(g, box(.36, .14, .36, .02), chip, { at: [.8, .2, z] }); many(g, box(.12, .04, .05), gold, Array.from({ length: 9 }, (_, k) => [1.3, .15, z - .4 + k * .1]), { hull: false }); } }
  const hd = group(T[6].g, { at: [0, Y(6), .2] }); add(hd, rbox(2.8, .5, 3.9, .1), mat(0x8b96a2, 'cast'), { at: [0, .28, 0] }); const pl = add(hd, cyl(1.25, .08), mat(0xe2e7ec, 'steel'), { at: [0, .62, -.55] }); add(pl, cyl(.34, .16), mat(0x9aa3ae, 'steel')); add(pl, box(.12, .02, .5), mat(0x5b6673), { at: [.8, .05, 0], hull: false }); const arm = group(hd, { at: [.95, .74, 1.4] }); add(arm, box(.22, .08, 1.9, .03), mat(0xc3cad1, 'steel'), { at: [0, 0, -.85] }); add(arm, cyl(.26, .3), mat(0x5b6673, 'steel'));
  const ball = add(root, new THREE.SphereGeometry(.3, 24, 16), new THREE.MeshBasicMaterial({ color: 0xff5a1f, toneMapped: false }), { hull: false, shadow: false }), gl = glow(0xff9a3a); ball.raycast = () => {}; root.add(gl);
  const scr = screen(root, { at: [1.8, 9.4, -5.6], w: 16, h: 5, px: 85, leg: 6.6, part: 'screen', draw: (g, w, h, mb = 8, order = 'rand') => { g.fillStyle = '#13202c'; g.fillRect(0, 0, w, h); ink(g, 'เจอข้อมูลที่ชั้นไหน', 30, 54, 40, '#ffd58a'); ink(g, `เฉลี่ย ${nice(mean(mb, order))}`, w - 30, 54, 44, '#fff', 'right', 700); const H = hits(mb, order), cw = (w - 60) / 7; H.forEach((p, i) => { const x = 30 + i * cw, y = Math.max(p > .0005 ? 5 : 0, p * 230); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x, 96, cw - 14, 230); g.fillStyle = '#' + HUES[i].toString(16).padStart(6, '0'); g.fillRect(x, 326 - y, cw - 14, y); ink(g, p > .0005 ? (p * 100).toFixed(p < .1 ? 1 : 0) + '%' : '0', x + cw / 2 - 7, Math.min(310, 316 - y < 130 ? 140 : 316 - y), 36, '#fff', 'center', 700); ink(g, LV[i].name, x + cw / 2 - 7, 370, 32, '#dbe4ec', 'center'); ink(g, nice(LV[i].ns).replace(' นาโนวินาที', ' ns').replace(' ไมโครวินาที', ' µs').replace(' มิลลิวินาที', ' ms'), x + cw / 2 - 7, 408, 28, '#8fa3b5', 'center'); }); } });
  let key = '', t = 0;
  return { update(dt) { const run = st.playing ? dt : 0, k = st.size + st.order; t += run; if (k !== key) { key = k; scr(SIZES[st.size], st.order); } const L = st.at, u = st.u, go = u < .5 ? u * 2 : 2 - u * 2, p = go * L, i = Math.min(6, Math.floor(p)), f = p - i, n = Math.min(6, i + 1), y = Y(i) + (Y(n) - Y(i)) * f + 1.3 + Math.abs(Math.sin(p * Math.PI)) * 1.1 + (i >= 4 || n >= 4 ? .5 : 0); ball.position.set(X(p), y, 1.1); gl.position.copy(ball.position); gl.scale.setScalar(2); ball.material.color.setHex(u < .5 ? 0xff5a1f : 0x2fae5f); gl.material.color.setHex(u < .5 ? 0xff9a3a : 0x7fe0a8); T.forEach((o, j) => o.t.set(`${LV[j].name}\n${LV[j].cap}`, j === L ? 0xffd9a0 : 0xffffff)); pl.rotation.y = t * 9; arm.rotation.y = L === 6 ? .35 + Math.sin(t * 3) * .25 : .1; } };
}

const N = { size: 2, order: 'rand' };
let n = 0;
/** สุ่มชั้นที่เจอข้อมูลครั้งถัดไปตามสัดส่วนจริง (ลำดับคงที่ จึงทดสอบซ้ำได้) */
export const pickLevel = (h, r) => { let s = 0; for (let i = 0; i < 7; i++) { s += h[i]; if (r < s) return i; } return 6; };
export default {
  id: 'memory', title: 'ลำดับชั้นหน่วยความจำ', en: 'Memory hierarchy',
  view: { from: [6, 13, 32], at: [.5, 4.7, -1], size: [25, 17.6] },
  hint: 'เวลาวิ่งของลูกบอลย่อส่วนแล้ว ของจริงต่างกันล้านเท่า',
  state: { ...N, at: 3, u: 0, force: -1 }, build,
  tick(st, dt) { if (!st.playing) return; st.u += dt / (.9 + st.at * .38); if (st.u >= 1) { st.u = 0; n = (n + .6180339887) % 1; st.at = st.force >= 0 ? st.force : pickLevel(hits(SIZES[st.size], st.order), n); } },
  live: st => `<b>เจอข้อมูลที่${LV[st.at].name}</b><span>ใช้ ${nice(LV[st.at].ns)}</span>`,
  parts: [
    { id: 'reg', key: 1, name: 'รีจิสเตอร์', en: 'Registers', at: [-1.2, 5.4, 1.2], text: 'อยู่ในแกนซีพียู เร็วที่สุด แต่จุได้ไม่กี่ร้อยค่า' },
    { id: 'l1', key: 1, name: 'แคช L1', en: 'L1 cache', at: [.6, 5.2, .4], text: 'แยกของแต่ละคอร์ เก็บสิ่งที่เพิ่งใช้' },
    { id: 'l2', key: 1, name: 'แคช L2', en: 'L2 cache', at: [.6, 4.4, .8], text: 'ใหญ่กว่า L1 ราว 16 เท่า ช้ากว่าราว 4 เท่า' },
    { id: 'l3', key: 1, name: 'แคช L3', en: 'L3 cache', at: [.6, 3.5, 1.4], text: 'ทุกคอร์ใช้ร่วมกัน' },
    { id: 'ram', key: 1, name: 'แรม', en: 'RAM', at: [1, 3.2, 1.4], text: 'เก็บโปรแกรมที่เปิดอยู่ ปิดเครื่องแล้วหาย' },
    { id: 'ssd', key: 1, name: 'SSD', en: 'SSD', at: [1, 1.8, 1.6], text: 'เก็บถาวร ช้ากว่าแรมราว 1,000 เท่า' },
    { id: 'hdd', key: 1, name: 'ฮาร์ดดิสก์', en: 'Hard disk', at: [1, 1.2, 1.6], text: 'จานหมุนและหัวอ่าน รอหัวอ่านเคลื่อนที่จึงช้าที่สุด' },
    { id: 'cpu', name: 'ซีพียู', en: 'CPU', text: 'ขอข้อมูลจากชั้นบนสุดก่อนเสมอ' },
    { id: 'screen', name: 'กราฟสัดส่วน', en: 'Hit chart', text: 'แท่งสูงคือเจอบ่อยที่ชั้นนั้น' }
  ],
  overview: `<p class="lead">หน่วยความจำที่เร็วมีราคาแพงและจุได้น้อย เครื่องจึงใช้หลายชั้นร่วมกัน ของที่ใช้บ่อยวางใกล้มือ</p>
  <h3>ถ้ารีจิสเตอร์ใช้ 1 วินาที</h3><table><thead><tr><th>ชั้น</th><th>เวลาเปรียบเทียบ</th></tr></thead><tbody>${LV.map(l => `<tr><td>${l.name}</td><td>${l.human}</td></tr>`).join('')}</tbody></table>
  <h3>เหมือนโต๊ะเรียน</h3><p>ปากกาในมือคือรีจิสเตอร์ หนังสือบนโต๊ะคือแคช ชั้นในห้องคือแรม ห้องสมุดกลางคือ SSD</p>
  <h3>คำนวณเวลาเฉลี่ย</h3><p>เวลาเฉลี่ย = ผลรวมของ สัดส่วนที่เจอ × เวลาของชั้นนั้น</p><p>เจอในแคช 95% ใช้ 1 ns และแรม 5% ใช้ 80 ns ได้ 0.95 + 4 = 4.95 ns พลาดแค่ 5% ก็ช้าลงเกือบห้าเท่า</p>
  <p class="note">โปรแกรมที่อ่านข้อมูลเรียงติดกันเร็วกว่าอ่านแบบสุ่ม เพราะแคชดึงข้อมูลข้างเคียงมารอไว้</p>`,
  steps: [
    { title: 'หาที่ใกล้มือก่อน', text: 'ข้อมูลชุดเล็ก เจอในแคช L1', set: { ...N, size: 0, force: 1, at: 1, u: 0 }, focus: 'l1' },
    { title: 'ไม่เจอก็ลงไปชั้นถัดไป', text: 'ข้อมูล 8 MB ใหญ่เกิน L2 จึงเจอที่ L3', set: { ...N, size: 2, force: 3, at: 3, u: 0 }, focus: 'l3' },
    { title: 'ต้องไปถึงแรม', text: 'ช้ากว่ารีจิสเตอร์ราว 270 เท่า', set: { ...N, size: 4, force: 4, at: 4, u: 0 }, focus: 'ram' },
    { title: 'แรมไม่พอ', text: 'ข้อมูล 64 GB ต้องอ่านจาก SSD เครื่องช้าอย่างเห็นได้ชัด', set: { ...N, size: 5, force: 5, at: 5, u: 0 }, focus: 'ssd' },
    { title: 'ฮาร์ดดิสก์', text: 'ช้ากว่า SSD ราว 100 เท่า', set: { ...N, size: 5, force: 6, at: 6, u: 0 }, focus: 'hdd' }
  ],
  leaveSteps: { force: -1 },
  controls: [
    { type: 'range', key: 'size', label: 'ขนาดข้อมูลที่ใช้วนซ้ำ', min: 0, max: 5, step: 1, fmt: v => size(SIZES[v]) },
    { type: 'seg', key: 'order', label: 'วิธีอ่าน', options: [['rand', 'สุ่ม'], ['seq', 'เรียงติดกัน']] }
  ],
  readout: st => { const mb = SIZES[st.size], m = mean(mb, st.order), h = hits(mb, st.order), c = h[0] + h[1] + h[2] + h[3]; return { big: [nice(m), 'เวลาเฉลี่ยต่อครั้ง'], rows: [['เจอในแคช', (c * 100).toFixed(1) + '%'], ['ต้องไปถึงแรมหรือต่ำกว่า', ((1 - c) * 100).toFixed(1) + '%'], ['ช้ากว่ารีจิสเตอร์', (m / .3).toFixed(0) + ' เท่า'], ['ขนาดข้อมูล', size(mb)]], note: m > 1000 ? 'แรมไม่พอ เครื่องอ่าน SSD แทบทุกครั้ง เพิ่มแรมช่วยได้ตรงจุด' : 'ตัวเลขเป็นค่าโดยประมาณของคอมตั้งโต๊ะทั่วไป', warn: m > 1000 }; },
  quiz: [
    { q: 'เรียงจากเร็วไปช้า ข้อใดถูก', c: ['แรม แคช SSD', 'แคช แรม SSD', 'SSD แรม แคช', 'แรม SSD แคช'], a: 1, why: 'แคชอยู่ในซีพียู แรมอยู่บนเมนบอร์ด' },
    { q: 'ทำไมไม่ทำแคชให้ใหญ่เท่า SSD', c: ['แพงมากและยิ่งใหญ่ยิ่งช้า', 'ผิดกฎหมาย', 'ร้อนน้อยไป', 'ไม่มีคนใช้'], a: 0, why: 'ความเร็ว ราคา และขนาดต้องแลกกัน' },
    { q: 'เจอในแคช 90% (1 ns) ที่เหลือแรม (81 ns) เวลาเฉลี่ยเท่าใด', c: ['1 ns', '9 ns', '41 ns', '82 ns'], a: 1, why: '0.9 + 8.1 = 9' },
    { q: 'เปิดโปรแกรมมากจนแรมเต็ม เครื่องช้าลงมากเพราะอะไร', c: ['ต้องย้ายข้อมูลไปมากับ SSD', 'ซีพียูพัก', 'จอภาพช้า', 'พัดลมหยุด'], a: 0, why: 'SSD ช้ากว่าแรมราว 1,000 เท่า' },
    { q: 'อ่านข้อมูลเรียงติดกันเร็วกว่าอ่านแบบสุ่มเพราะอะไร', c: ['แคชดึงข้อมูลข้างเคียงมารอ', 'ข้อมูลเล็กลง', 'ใช้ไฟน้อย', 'ไม่ใช้แรม'], a: 0, why: 'แคชโหลดเป็นช่วงละ 64 ไบต์' }
  ]
};
