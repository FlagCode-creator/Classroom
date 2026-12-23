import { THREE, add, group, mat, box, cyl, ball, slab, poly, ring, clear } from '../kit.js';
import { pins, swap, tile, step, screen, ink, Q, K } from './elec-kit.js';
import { strip, M } from './weld-kit.js';

/* ภาพตัด: 1 หน่วย = 2.8 มม. แผ่นหนา 6 มม. */
export const FLAW = {
  ok: ['แนวดี', '–', 'ขอบเรียบ ซึมถึงราก', 'ตั้งค่าและเดินแบบนี้ต่อไป'], pore: ['รูพรุน', 'Porosity', 'อาร์กยาว ลวดชื้น ชิ้นงานมีสนิมหรือน้ำมัน', 'อบลวด ขัดผิว ลดระยะอาร์ก'],
  under: ['กัดขอบ', 'Undercut', 'กระแสสูง อาร์กยาว หรือเดินเร็วเกิน', 'ลดกระแส พักหัวเชื่อมที่ขอบสั้น ๆ'], shallow: ['ซึมลึกไม่พอ', 'Incomplete penetration', 'กระแสต่ำ เดินเร็ว หรือร่องแคบเกิน', 'เพิ่มกระแส เว้นช่องรากและบากร่องให้พอ'],
  lap: ['แนวเกย', 'Overlap', 'เดินช้า กระแสต่ำ มุมลวดผิด', 'เดินเร็วขึ้น ปรับมุมลวด'], slag: ['สแลกฝังใน', 'Slag inclusion', 'เคาะสแลกไม่หมดก่อนเชื่อมทับ', 'เคาะและแปรงทุกชั้นก่อนเชื่อมต่อ'], crack: ['รอยแตก', 'Crack', 'เย็นเร็วเกิน ลวดชื้น เหล็กคาร์บอนสูง', 'อุ่นชิ้นงานก่อน ใช้ลวดไฮโดรเจนต่ำ ให้เย็นช้า']
};
export const TOOL = { vt: 'ตาและแว่นขยาย', gauge: 'เกจวัดแนวเชื่อม', pt: 'น้ำยาแทรกซึม', rt: 'เอกซเรย์' };
/* 2 เห็นชัด 1 อาจเห็น 0 ไม่เห็น */
export const FIND = { ok: { vt: 2, gauge: 2, pt: 2, rt: 2 }, pore: { vt: 1, gauge: 0, pt: 1, rt: 2 }, under: { vt: 2, gauge: 2, pt: 1, rt: 1 }, shallow: { vt: 0, gauge: 0, pt: 0, rt: 2 }, lap: { vt: 2, gauge: 1, pt: 1, rt: 0 }, slag: { vt: 0, gauge: 0, pt: 0, rt: 2 }, crack: { vt: 1, gauge: 0, pt: 2, rt: 1 } };
const SAY = ['มองไม่เห็นด้วยวิธีนี้', 'อาจเห็น ไม่แน่นอน', 'เห็นชัด'];
/** รูปตัดของเนื้อเชื่อม [x, y] และจุดบกพร่อง */
export function shape(k) {
  const W = k === 'lap' ? 2.5 : 1.8, H = k === 'lap' ? 1 : .55, n = 16, cap = Array.from({ length: n + 1 }, (_, i) => { const x = -W + 2 * W * i / n; return [x, k === 'lap' ? H * (1 - (x / W) ** 4) + .02 : H * (1 - (x / W) ** 2)]; });
  const toe = k === 'lap' ? [[1.75, 0]] : [], deep = k === 'shallow' ? [[.5, -1.05], [0, -1.25], [-.5, -1.05]] : [[.38, -2.1], [.22, -2.32], [-.22, -2.32], [-.38, -2.1]];
  const at = { ok: [0, .55], pore: [.45, -.55], under: [1.95, -.12], shallow: [0, -1.7], lap: [2.35, .1], slag: [-.45, -.9], crack: [.08, -.3] }[k];
  return { W, H, poly: [...cap, ...toe, ...deep, ...toe.map(([x, y]) => [-x, y])], at };
}
const PORES = [[.45, -.55, .17], [-.5, -.2, .13], [.1, -1.1, .12], [-.2, .18, .1], [.8, .05, .1], [-.75, -.6, .09]];
function film(g, w, h, k) {
  g.fillStyle = '#1c2227'; g.fillRect(0, 0, w, h); const b = g.createLinearGradient(0, h * .3, 0, h * .7); b.addColorStop(0, '#2c343b'); b.addColorStop(.25, '#aab4bb'); b.addColorStop(.75, '#aab4bb'); b.addColorStop(1, '#2c343b'); g.fillStyle = b; g.fillRect(0, h * .3, w, h * .4); g.fillStyle = '#111'; g.strokeStyle = '#111';
  const dot = (x, y, r) => { g.beginPath(); g.arc(w * x, h * y, r, 0, 7); g.fill(); };
  if (k === 'pore') [[.2, .45, 9], [.26, .55, 6], [.41, .5, 11], [.5, .42, 6], [.63, .56, 8], [.7, .47, 10], [.85, .52, 6]].forEach(p => dot(...p)); if (k === 'shallow') g.fillRect(0, h * .485, w, h * .03); if (k === 'slag') [[.15, .44, .14], [.42, .54, .2], [.72, .46, .12]].forEach(([x, y, l]) => { g.beginPath(); g.ellipse(w * (x + l / 2), h * y, w * l / 2, 7, .05, 0, 7); g.fill(); });
  if (k === 'crack') { g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 20; i++) g.lineTo(w * (.2 + i * .03), h * (.5 + Math.sin(i * 2.3) * .015)); g.stroke(); } if (k === 'under') { g.globalAlpha = .55; g.fillRect(0, h * .29, w, 5); g.fillRect(0, h * .7, w, 5); g.globalAlpha = 1; }
  ink(g, 'ฟิล์มเอกซเรย์', 20, 40, 30, '#e8eef2');
}
function build(root, st) {
  pins(root, { base: [-4.4, .02, -1.5], bead: [0, .55, -3], root: [.1, -2.25, .06], haz: [1.75, -.9, .06], toe: [-1.85, .03, -.6] });
  const D = 7, weldM = [mat(0xdbe1e6, 'cut'), M.bead()], hazM = mat(0x9a8f7e, 'cut'), dark = mat(0x120f0d), steel = [M.cut(), M.steel()];
  add(root, box(13.4, .3, 9, .06), mat(0xe6bd84, 'wood'), { at: [0, -2.85, -3.2], part: 'table' }); for (const x of [-4, 4]) add(root, box(1, .42, 7.4), mat(0x3a4250, 'powder'), { at: [x, -2.4, -3.5], part: 'table' });
  const V = swap(root, (g, k) => {
    const s = shape(k), n = k === 'under' ? [[1.75, 0], [1.86, -.3], [2.06, -.34], [2.25, 0]] : [];
    for (const q of [-1, 1]) { const P = [[.02, -2.1], [.02, 0], ...n, [5.4, 0], [5.4, -2.1]].map(([x, y]) => [x * q, y]); add(g, slab(poly(q < 0 ? P.reverse() : P), D, 0, .015), steel, { part: 'base' }); }
    const y0 = k === 'shallow' ? -1.55 : -2.12; add(g, slab(poly([[-2.3, 0], [2.3, 0], [.85, y0], [-.85, y0]]), .04, .02, 0), hazM, { part: 'haz', hull: false });
    add(g, slab(poly(s.poly), .1, .05, .01), weldM, { part: 'bead' }); const b = strip(g, D - .05, { at: [0, 0, -D / 2], rot: [0, Math.PI / 2, 0], n: 260, pitch: .42 }); b.set(() => [s.W * 2, s.H]);
    const F = group(g, { part: 'flaw' });
    if (k === 'pore') { for (const [x, y, r] of PORES) add(F, cyl(r, .03), dark, { at: [x, y, .06], rot: [Math.PI / 2, 0, 0], hull: false }); for (let i = 0; i < 9; i++) add(F, ball(.1 + i % 3 * .03, 12), dark, { at: [Math.sin(i * 2.7) * .8, .5 - Math.sin(i * 2.7) ** 2 * .36, -.6 - i * .68], hull: false }); }
    if (k === 'shallow') add(F, box(.07, .86, .03, .005), dark, { at: [0, -1.67, .06], hull: false }); if (k === 'slag') for (const [x, y, a] of [[-.5, -.95, .9], [.42, -.62, -.8]]) { const o = add(F, cyl(.17, .03), M.slag(), { at: [x, y, .06], rot: [Math.PI / 2, 0, 0], hull: false }); o.scale.set(.7, 1, 1.9); o.rotation.y = a; }
    if (k === 'crack') { const z = [.02, .1, -.04, .09, -.02, .06, 0]; for (let i = 0; i < 6; i++) { const a = [z[i], .5 - i * .32], c = [z[i + 1], .5 - (i + 1) * .32], l = Math.hypot(a[0] - c[0], a[1] - c[1]); add(F, box(.05, l + .03, .03, .004), dark, { at: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, .065], rot: [0, 0, Math.atan2(c[0] - a[0], a[1] - c[1])], hull: false }); } for (let i = 0; i < 12; i++) add(F, box(.04, .03, .54, .004), dark, { at: [Math.sin(i * 2.3) * .05, .56, -.5 - i * .5], rot: [0, i % 2 ? .16 : -.16, 0], hull: false }); }
    if (k === 'under') for (const q of [-1, 1]) add(F, box(.2, .02, D - .2, .004), dark, { at: [q * 1.98, -.3, -D / 2], hull: false }); if (k === 'lap') for (const q of [-1, 1]) add(F, box(.62, .03, .03, .004), dark, { at: [q * 2.1, -.005, .07], hull: false });
    if (k === 'ok') add(F, box(.01, .01, .01, .001), weldM[0], { at: [0, .5, 0], hull: false }); return {};
  });
  const cover = group(root); for (const q of [-1, 1]) add(cover, box(5.4, 2.12, .08, .01), M.steel(), { at: [q * 2.71, -1.06, .13], part: 'base' }); add(cover, box(5.2, 1.05, .1, .02), M.steel(), { at: [0, .5, .13], part: 'base' });
  const flaw = group(root, { part: 'flaw' }), dye = group(root), VT = group(root, { part: 'lens' }), GA = group(root, { part: 'gauge' });
  // แว่นขยาย
  add(VT, ring(1.35, 1.14, .24), M.brass(), { at: [0, 2.3, -1.6], rot: [-1.05, 0, 0] }); add(VT, cyl(1.16, .05), clear(0xcfe8ff, .26), { at: [0, 2.3, -1.6], rot: [-1.05 + Math.PI / 2, 0, 0], hull: false }); add(VT, cyl(.17, 2.4), mat(0x5a3420, 'wood'), { at: [2.1, 1.75, -.6], rot: [.52, 0, 1.06] });
  // เกจวัด
  add(GA, slab(poly([[-3.4, .02], [-2, .02], [-2, .75], [2, .75], [2, .02], [3.4, .02], [3.4, 2.4], [-3.4, 2.4]]), .16, 0), mat(0xd3d9df, 'brushed'), { at: [0, .02, -1.5] }); const probe = group(GA, { at: [0, 0, -1.38] }); add(probe, slab(poly([[-.16, 0], [0, -.2], [.16, 0], [.16, 2.9], [-.16, 2.9]]), .1, 0), mat(0xd6a748, 'steel')); const gs = tile(GA, { at: [2.2, 1.7, -1.4], w: 2, h: .66, d: .05, text: '', size: .38 });
  // น้ำยาแทรกซึม: พื้นขาวกับรอยแดง
  const white = add(dye, box(6.4, .02, 6.6, .005), mat(0xf4f3ee, 'paper'), { at: [0, .03, -3.6], part: 'dye', hull: false }), redM = mat(0xd21f3c), dw = strip(dye, 6.6, { at: [0, .02, -3.6], rot: [0, Math.PI / 2, 0], m: mat(0xf4f3ee, 'paper'), part: 'dye' }), R = {};
  for (const k of ['pore', 'crack', 'under', 'lap']) { const g = R[k] = group(dye, { part: 'dye' }); if (k === 'pore') for (let i = 0; i < 9; i++) add(g, cyl(.2, .02), redM, { at: [Math.sin(i * 2.7) * .8, .6 - Math.sin(i * 2.7) ** 2 * .36, -.7 - i * .66], hull: false }); if (k === 'crack') for (let i = 0; i < 12; i++) add(g, box(.12, .03, .56, .01), redM, { at: [Math.sin(i * 2.3) * .05, .61, -.5 - i * .5], rot: [0, i % 2 ? .16 : -.16, 0], hull: false }); if (k === 'under' || k === 'lap') for (const q of [-1, 1]) add(g, box(.1, .02, 6.4, .01), redM, { at: [q * (k === 'lap' ? 2.52 : 1.95), .05, -3.6], hull: false }); }
  const RT = group(root, { part: 'film' }), fl = screen(RT, { at: [0, 3.1, -6.6], w: 6.4, h: 2.7, px: 110, part: 'film', leg: 1.3, draw: (g, w, h, k = 'ok') => film(g, w, h, k) }), sign = tile(root, { at: [-5.2, 1.1, -5.9], w: 3, h: 1.1, d: .12, size: .42, part: 'sign' });
  let key = '';
  return { settled: () => st.k + st.tool, update() {
    const k = st.k, s = shape(k), f = FIND[k][st.tool]; V(k); flaw.position.set(...s.at, .1); cover.visible = st.cut === 'off'; VT.visible = st.tool === 'vt'; GA.visible = st.tool === 'gauge'; dye.visible = st.tool === 'pt'; RT.visible = st.tool === 'rt';
    if (key !== k + st.tool) { key = k + st.tool; for (const q in R) R[q].visible = q === k; if (st.tool === 'pt') dw.set(() => [s.W * 2 + .06, s.H + .03]); if (st.tool === 'rt') fl(k); }
    probe.position.y = k === 'under' ? -.02 : s.H + .2; probe.position.x = k === 'under' ? 1.98 : 0; gs.set(k === 'under' ? 'ลึก 0.9 มม.' : `สูง ${(s.H * 2.8).toFixed(1)} มม.`, k === 'ok' ? 0xbfe6cb : k === 'under' || k === 'lap' ? 0xf5bcae : 0xffffff);
    sign.set(k === 'ok' ? 'ไม่พบข้อบกพร่อง' : SAY[f], k === 'ok' || f === 2 ? 0xbfe6cb : f ? 0xf5d9a8 : 0xf5bcae); white.position.y = .03;
  } };
}
const N = { k: 'ok', tool: 'vt', cut: 'on' }, KS = Object.keys(FLAW);
export default {
  id: 'inspect', title: 'ตรวจแนวเชื่อม', en: 'Weld inspection', view: { from: [4.5, 7.5, 15], at: [0, .55, -1.6], size: [14.4, 9], turn: 75 }, state: { ...N, k: 'pore' }, build, live_: {},
  live: st => `<b>${FLAW[st.k][0]}</b><span>${TOOL[st.tool]}: ${st.k === 'ok' ? 'ผ่าน' : ['ไม่เห็น', 'อาจเห็น', 'เห็นชัด'][FIND[st.k][st.tool]]}</span>`,
  parts: [K('bead', 'เนื้อเชื่อม', 'Weld metal', 'ลวดกับชิ้นงานที่หลอมรวมแล้วแข็งตัว'), K('toe', 'ขอบแนว', 'Weld toe', 'จุดที่แนวเชื่อมพบผิวแผ่น แรงกระจุกตรงนี้ จึงต้องเรียบ'), K('root', 'ราก', 'Root', 'ก้นรอยต่อ ต้องหลอมถึง'), K('haz', 'เขตกระทบร้อน', 'Heat-affected zone', 'ไม่ละลาย แต่ร้อนจนเนื้อเหล็กเปลี่ยน มักแตกบริเวณนี้'), K('base', 'เนื้อชิ้นงาน', 'Base metal', 'แผ่นเหล็กหนา 6 มม. ผ่าให้เห็นหน้าตัด'), K('flaw', 'จุดที่ต้องดู', 'Flaw', 'ตำแหน่งข้อบกพร่องของแบบที่เลือก'), K('lens', 'แว่นขยาย', 'Magnifier', 'ตรวจด้วยตาทำก่อนวิธีอื่นเสมอ ถูกและเร็ว', { at: [0, 2.3, -1.6], show: { tool: 'vt' } }), K('gauge', 'เกจวัดแนวเชื่อม', 'Weld gauge', 'วัดความสูงแนว ขนาดขา และความลึกรอยกัดขอบ', { at: [-2.6, 1.8, -1.5], show: { tool: 'gauge' } }), K('film', 'ฟิล์มเอกซเรย์', 'Radiograph', 'ส่วนที่เนื้อหายไปจะดำกว่ารอบข้าง ต้องกั้นเขตรังสีและทำโดยผู้มีใบอนุญาต', { at: [2.6, 4, -6.4], show: { tool: 'rt' } })],
  overview: `<p class="lead">แนวที่ดูสวยข้างนอกอาจกลวงข้างใน การตรวจจึงมีหลายวิธี เริ่มจากตาก่อนเสมอ</p>
  <h3>ข้อบกพร่องที่เจอบ่อย</h3><table><tr><th>ชื่อ</th><th>สาเหตุ</th><th>แก้</th></tr>${KS.slice(1).map(k => `<tr><td><b>${FLAW[k][0]}</b></td><td>${FLAW[k][2]}</td><td>${FLAW[k][3]}</td></tr>`).join('')}</table>
  <h3>วิธีไหนเห็นอะไร</h3><table><tr><th></th><th>ตา</th><th>เกจ</th><th>น้ำยา</th><th>เอกซเรย์</th></tr>${KS.slice(1).map(k => `<tr><td>${FLAW[k][0]}</td>${Object.keys(TOOL).map(t => `<td>${['ไม่เห็น', 'อาจเห็น', 'เห็น'][FIND[k][t]]}</td>`).join('')}</tr>`).join('')}</table>
  <h3>ตรวจด้วยตาห้าข้อ</h3><ol><li>แนวกว้างและสูงเท่ากันตลอด</li><li>ขอบแนวเรียบ ไม่เป็นร่อง ไม่เกย</li><li>ไม่มีรูและรอยแตก</li><li>ปลายแนวเติมเต็ม ไม่เป็นหลุม</li><li>เคาะสแลกและสะเก็ดออกหมด</li></ol>
  <p class="note">เกณฑ์ว่ายอมรับได้แค่ไหนขึ้นกับมาตรฐานของงาน เช่น ISO 5817 หรือ AWS D1.1 รอยแตกไม่ผ่านทุกกรณี รูปร่างในภาพขยายให้เห็นชัดกว่าของจริง</p>`,
  steps: [step('แนวที่ดี', 'นูนพอดี ขอบเรียบ เนื้อเชื่อมลงไปถึงราก', { ...N }, 'bead'), step('รูพรุน', 'แก๊สหนีไม่ทันก่อนเหล็กแข็ง เหลือเป็นโพรง', { ...N, k: 'pore' }, 'flaw'), step('กัดขอบ', 'ขอบแผ่นละลายแล้วไม่มีเนื้อเติม วัดความลึกด้วยเกจ', { ...N, k: 'under', tool: 'gauge' }, 'gauge'), step('ซึมลึกไม่พอ', 'ผิวบนดูปกติ แต่รากยังแยกกันอยู่ ต้องใช้เอกซเรย์', { ...N, k: 'shallow', tool: 'rt' }, 'film'), step('สแลกฝังใน', 'เห็นเป็นรอยดำยาวบนฟิล์ม มองจากข้างนอกไม่เจอ', { ...N, k: 'slag', tool: 'rt' }, 'flaw'), step('รอยแตก', 'น้ำยาแดงซึมเข้ารอยแล้วซึมกลับขึ้นมาบนพื้นขาว', { ...N, k: 'crack', tool: 'pt' }, 'flaw')],
  controls: [{ type: 'seg', key: 'k', label: 'ชิ้นตัวอย่าง', options: KS.map(k => [k, FLAW[k][0]]) }, { type: 'seg', key: 'tool', label: 'วิธีตรวจ', options: Object.entries(TOOL) }, { type: 'seg', key: 'cut', label: 'หน้าตัด', options: [['on', 'ผ่าให้เห็น'], ['off', 'ปิดไว้ ลองเดา']] }],
  readout: st => { const f = FIND[st.k][st.tool], x = FLAW[st.k], can = Object.keys(TOOL).filter(t => FIND[st.k][t] === 2).map(t => TOOL[t]); return { big: [st.k === 'ok' ? 'ผ่าน' : SAY[f].split(' ')[0], TOOL[st.tool]], rows: [['ชื่อ', x[0]], ['สาเหตุ', x[2]], ['วิธีแก้', x[3]]], note: st.k === 'ok' ? 'ตรวจทุกวิธีแล้วไม่พบข้อบกพร่อง' : `วิธีที่เห็นชัด: <b>${can.join(' · ')}</b>`, warn: st.k !== 'ok' }; },
  quiz: [Q('แนวเชื่อมผิวสวย แต่สงสัยว่ารากไม่ซึม ควรใช้วิธีใด', ['เอกซเรย์', 'มองด้วยตา', 'เกจวัดความสูง', 'เคาะฟังเสียง'], 0, 'ข้อบกพร่องอยู่ข้างใน มองจากผิวไม่เห็น'), Q('ร่องลึกตามขอบแนวทั้งสองข้าง เรียกว่า', ['กัดขอบ', 'แนวเกย', 'รูพรุน', 'สแลกฝังใน'], 0, 'ขอบแผ่นละลายแล้วไม่ถูกเติม'), Q('รูพรุนลดได้ด้วยวิธีใด', ['อบลวดและขัดผิวให้สะอาด', 'เพิ่มระยะอาร์ก', 'พรมน้ำก่อนเชื่อม', 'เดินให้เร็วที่สุด'], 0, 'ความชื้นและน้ำมันกลายเป็นแก๊สในบ่อหลอม'), Q('ข้อบกพร่องใดไม่ยอมรับทุกกรณี', ['รอยแตก', 'แนวนูนเล็กน้อย', 'สะเก็ดที่ผิว', 'สีผิวคล้ำ'], 0, 'รอยแตกขยายต่อได้เมื่อรับแรง'), Q('ควรตรวจวิธีใดก่อนเสมอ', ['ตรวจด้วยตา', 'เอกซเรย์', 'น้ำยาแทรกซึม', 'ตัดชิ้นงาน'], 0, 'เร็ว ถูก และตัดชิ้นที่ไม่ผ่านออกได้ก่อน')]
};
