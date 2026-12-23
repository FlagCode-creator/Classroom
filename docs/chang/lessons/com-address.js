import { THREE, group, add, many, mat, box, cyl, rbox, glow } from '../kit.js';
import { tile, pal, HUES } from './os-kit.js';
import { ease } from './chassis-kit.js';

export const hex = v => '0x' + Math.round(v).toString(16).toUpperCase().padStart(4, '0');
/** ฐานและขอบเขต: แปลงที่อยู่เสมือนเป็นที่อยู่จริง เกินขอบเขต = ถูกกัน */
export const translate = (base, limit, v) => v >= 0 && v < limit ? { ok: true, phys: base + v } : { ok: false, phys: null };
export const PROC = { A: { size: 0x3000, name: 'เกม' }, B: { size: 0x2000, name: 'เพลง' }, C: { size: 0x4000, name: 'เว็บ' } };
export const LAY = { pack: { name: 'เรียงชิดกัน', A: 0x2000, B: 0x5000, C: 0x7000 }, gap: { name: 'มีช่องว่าง', A: 0x3000, B: 0x9000, C: 0xB000 }, move: { name: 'ย้ายที่ใหม่', A: 0xC000, B: 0x2000, C: 0x6000 } };
/** n บิตอ้างได้กี่ไบต์ */
export const reach = b => { const g = 2 ** (b - 30); return g >= 1024 ** 2 ? (g / 1024 ** 3 >= 1 ? (g / 1024 ** 3).toLocaleString() + ' EB' : (g / 1024 ** 2).toLocaleString() + ' PB') : g >= 1024 ? g / 1024 + ' TB' : g >= 1 ? g + ' GB' : g * 1024 >= 1 ? g * 1024 + ' MB' : g * 1024 ** 2 + ' KB'; };

function build(root, st) {
  const S = .62, H = 16 * S, steel = mat(0xc3cad1, 'steel'), Y = a => .5 + a / 0x1000 * S;
  // หอแรม 16 ชั้น ชั้นละ 4 KB
  const ram = group(root, { at: [6.4, 0, -1], part: 'ram' }); add(ram, rbox(5.4, .5, 3.6, .1), mat(0x14503c, 'gloss'), { at: [0, .25, 0] }); many(ram, box(.12, .22, .3), mat(0xe6b545, 'steel'), Array.from({ length: 20 }, (_, i) => [-2.4 + i * .25, .12, 1.8]), { hull: false }); for (const x of [-2.4, 2.4]) for (const z of [-1.5, 1.5]) add(ram, cyl(.08, H), steel, { at: [x, .5 + H / 2, z] }); many(ram, box(4.7, .04, 2.9), mat(0x9fb0bd, 'steel'), Array.from({ length: 17 }, (_, i) => [0, .5 + i * S, 0]), { hull: false }); const ad = group(root, { at: [6.4, 0, -1], part: 'phys' }); for (let i = 0; i < 16; i++) tile(ad, { at: [3.5, .5 + (i + .5) * S, 1.5], w: 1.7, h: S * .84, d: .06, text: hex(i * 0x1000), size: .34 });
  const blk = {}; const mk = (k, c, t, part) => { const g = group(root, { at: [6.4, 0, -1], part }), b = add(g, box(4.3, 1, 2.6, .03), mat(c, 'plastic').clone()), l = tile(g, { at: [0, 0, 1.36], w: 3.4, h: .56, d: .05, text: t, size: .38 }); blk[k] = { g, b, l, y: 0, put(y, h) { g.position.y = y + h / 2; b.scale.y = h * .96; } }; }; mk('K', 0x8a94a0, 'เคอร์เนล', 'kernel'); blk.K.put(Y(0), 2 * S); mk('A', HUES[0], 'เกม', 'procs'); mk('B', HUES[2], 'เพลง', 'procs'); mk('C', HUES[1], 'เว็บ', 'procs'); for (const k in PROC) blk[k].y = Y(LAY.pack[k]);
  // โปรเซสมองเห็นหอของตัวเองที่เริ่มจากศูนย์
  const vw = group(root, { at: [-8, 0, -1], part: 'virt' }); add(vw, rbox(4, .5, 3, .1), mat(0x39414d, 'plastic'), { at: [0, .25, 0] }); const vb = add(vw, box(3, 1, 2.2, .03), mat(HUES[0], 'plastic').clone(), { at: [0, 1, 0] }), va = Array.from({ length: 5 }, (_, i) => tile(vw, { at: [-2.4, .5 + i * S, 1.2], w: 1.6, h: S * .84, d: .06, text: hex(i * 0x1000), size: .34 })), p = pal(root, { at: [-11.6, 0, 1.6], rot: [0, .5, 0], color: HUES[0], text: 'เกม', part: 'app' });
  // หน่วยแปลงที่อยู่: เทียบขอบเขต แล้วบวกฐาน
  const mm = group(root, { at: [-1.2, 0, .6], part: 'mmu' }); add(mm, rbox(4.8, 6.6, 1.2, .14), mat(0x2b3a4a, 'plastic'), { at: [0, 3.5, 0] }); add(mm, rbox(5.4, .3, 2.4, .08), mat(0x1d2026), { at: [0, .15, 0] }); const T = ['v', 'l', 'b', 'r'].map((_, i) => tile(mm, { at: [0, 5.9 - i * 1.5, .66], w: 4.2, h: 1.2, d: .1, size: .44, part: ['mmu', 'limit', 'base', 'mmu'][i] })); tile(mm, { at: [0, 7.1, 0], w: 3.4, h: .6, d: .3, text: 'หน่วยแปลงที่อยู่', size: .36 });
  const ball = add(root, new THREE.SphereGeometry(.3, 24, 16), mat(0xff5a1f, 'gloss').clone(), { part: 'req' }), gl = glow(0xff7a3a); root.add(gl); let t = 0;
  return { update(dt) { t += st.playing ? dt : 0; const P = PROC[st.p], base = LAY[st.lay][st.p], R = translate(base, P.size, +st.v), u = st.u, c = HUES[{ A: 0, B: 2, C: 1 }[st.p]]; for (const k in PROC) { const b = blk[k]; b.y = ease(b.y, Y(LAY[st.lay][k]), dt, 5); b.put(b.y, PROC[k].size / 0x1000 * S); b.b.material.emissive.set(k === st.p ? 0x331800 : 0); } vb.material.color.set(c); vb.scale.y = P.size / 0x1000 * S; vb.position.y = .5 + vb.scale.y / 2; va.forEach((q, i) => { q.g.visible = i * 0x1000 <= P.size; }); p.m.color.set(c); p.name(P.name); p.walk(t, u < .2 ? 1 : 0); T[0].set('ขอที่อยู่\n' + hex(st.v), 0xffffff); T[1].set(`น้อยกว่า ${hex(P.size)}?\n${R.ok ? 'ผ่าน' : 'เกินขอบเขต'}`, u < .35 ? 0xffffff : R.ok ? 0xb8f0c8 : 0xffb8a8); T[2].set(`บวกฐาน\n+ ${hex(base)}`, u > .5 && R.ok ? 0xffe0a8 : 0xffffff); T[3].set(R.ok ? 'ที่อยู่จริง\n' + hex(R.phys) : 'ไม่ส่งไปแรม', u > .62 ? R.ok ? 0xb8f0c8 : 0xffb8a8 : 0xffffff); const a = [-6.4, Y(Math.min(+st.v, 0x5000)), .4], m = [-3.7, 4.5, 1.2], n = [1.4, 1.6, 1.2], z = [4.1, R.ok ? Y(R.phys) : 1.6, .5], L = u < .3 ? [a, m, u / .3] : u < .62 ? [m, R.ok ? n : m, (u - .3) / .32] : R.ok ? [n, z, Math.min(1, (u - .62) / .22)] : [m, [-3.7, 1, 2.4], Math.min(1, (u - .62) / .2)]; const q = L[0].map((v, i) => v + (L[1][i] - v) * L[2]); ball.position.set(...q); ball.material.color.set(R.ok || u < .35 ? 0xff5a1f : 0xc0251a); gl.position.set(...q); gl.scale.setScalar(2 + Math.sin(t * 8) * .3); } };
}

const N = { p: 'A', lay: 'gap', v: 0x1800, u: 0, bits: 32 };
export default {
  id: 'address', title: 'ที่อยู่ในหน่วยความจำ', en: 'Memory addresses',
  view: { from: [-2, 11, 30], at: [-.6, 5.2, 0], size: [26, 14.6] },
  state: { ...N }, build,
  tick(st, dt) { if (st.playing) st.u = (st.u + dt / 5.5) % 1; },
  live: st => { const P = PROC[st.p], R = translate(LAY[st.lay][st.p], P.size, +st.v); return `<b>${P.name} ขอ ${hex(st.v)}</b><span>${R.ok ? 'อยู่จริงที่ ' + hex(R.phys) : 'เกินขอบเขต ถูกกัน'}</span>`; },
  parts: [
    { id: 'app', key: 1, name: 'โปรเซส', en: 'Process', at: [0, 2.9, 0], text: 'คิดว่าแรมเริ่มจาก 0 และเป็นของตัวเองทั้งหมด' }, { id: 'virt', key: 1, name: 'ที่อยู่เสมือน', en: 'Virtual addresses', at: [-1, 1.6, 1.1], text: 'เลขที่โปรแกรมใช้ เริ่มจาก 0x0000 เสมอ' }, { id: 'mmu', key: 1, name: 'หน่วยแปลงที่อยู่', en: 'MMU', at: [2.4, 6.2, .3], text: 'วงจรในซีพียู แปลงทุกครั้งที่อ่านเขียนแรม' }, { id: 'limit', key: 1, name: 'ขอบเขต', en: 'Limit register', at: [-2, 0, .1], text: 'ขนาดห้องของโปรเซส เกินแล้วถูกกัน' }, { id: 'base', key: 1, name: 'ฐาน', en: 'Base register', at: [-2, 0, .1], text: 'จุดเริ่มห้องในแรมจริง ย้ายห้องแค่แก้เลขนี้' }, { id: 'ram', key: 1, name: 'แรมจริง', en: 'Physical memory', at: [-2.4, 9.6, 1.5], text: 'ในโมเดลมี 64 KB แบ่ง 16 ชั้น ชั้นละ 4 KB' }, { id: 'phys', key: 1, name: 'ที่อยู่จริง', en: 'Physical addresses', at: [4.2, 7, 1.5], text: 'เขียนด้วยเลขฐานสิบหก' }, { id: 'procs', key: 1, name: 'ห้องของแต่ละโปรเซส', short: 'ห้องโปรเซส', en: 'Process regions', at: [-2, .4, 1.3], text: 'แยกกันสนิท' }, { id: 'req', name: 'คำขอ', en: 'Memory access', text: 'ลูกบอลสีส้มคือที่อยู่ที่กำลังแปลง' }, { id: 'kernel', name: 'ห้องเคอร์เนล', en: 'Kernel region', text: 'โปรแกรมทั่วไปแตะไม่ได้' }
  ],
  overview: `<p class="lead">แรมเหมือนตู้ล็อกเกอร์เรียงเลข แต่ละช่องเก็บ 1 ไบต์ โปรแกรมบอกเลข เครื่องไปหยิบให้</p>
  <h3>เลขฐานสิบหก</h3><p>ใช้ 0–9 และ A–F หนึ่งหลักเท่ากับ 4 บิต</p><p>0x1800 = 1 × 4,096 + 8 × 256 = 6,144</p>
  <h3>ที่อยู่เสมือนและที่อยู่จริง</h3><p>เกมขอ 0x1800 ฐานคือ 0x3000 ที่อยู่จริงคือ 0x4800</p><p>ย้ายเกมไปห้องอื่น เปลี่ยนแค่ฐาน โปรแกรมไม่ต้องแก้</p>
  <h3>กี่บิตอ้างได้เท่าใด</h3><p>2<sup>32</sup> ไบต์ = 4 GB ระบบ 32 บิตจึงใช้แรมเกิน 4 GB ได้ลำบาก ระบบ 64 บิตในปัจจุบันใช้ที่อยู่ 48 บิต ได้ 256 TB</p>
  <h3>ช่องว่างกระจาย</h3><p>ห้องต่อเนื่องทำให้เกิดช่องว่างเล็ก ๆ รวมกันพอแต่ใส่ห้องใหม่ไม่ได้ บทถัดไปแก้ด้วยการแบ่งหน้า</p>`,
  steps: [
    { title: 'ขอที่อยู่', text: 'เกมขอช่อง 0x1800 ของตัวเอง', set: { ...N }, focus: 'virt' }, { title: 'ตรวจขอบเขต', text: '0x1800 น้อยกว่า 0x3000 ผ่าน', set: { ...N, u: .36 }, focus: 'limit' }, { title: 'บวกฐาน', text: '0x1800 + 0x3000 = 0x4800', set: { ...N, u: .52 }, focus: 'base' }, { title: 'ย้ายห้อง', text: 'ฐานเปลี่ยนเป็น 0xC000 เกมไม่รู้ตัว', set: { ...N, lay: 'move' }, focus: 'procs' }, { title: 'เกินขอบเขต', text: 'ขอ 0x3400 ถูกกัน ไม่ไปรบกวนห้องอื่น', set: { ...N, v: 0x3400 }, focus: 'limit' }
  ],
  controls: [{ type: 'seg', key: 'p', label: 'โปรเซส', options: Object.entries(PROC).map(([k, p]) => [k, p.name]) }, { type: 'range', key: 'v', label: 'ที่อยู่เสมือนที่ขอ', min: 0, max: 0x4C00, step: 0x100, fmt: v => `${hex(v)} (${(+v).toLocaleString()})` }, { type: 'seg', key: 'lay', label: 'การวางห้องในแรม', options: Object.entries(LAY).map(([k, l]) => [k, l.name]) }, { type: 'range', key: 'bits', label: 'จำนวนบิตของที่อยู่ (คำนวณ)', min: 8, max: 64, step: 1, fmt: v => v + ' บิต' }],
  readout: st => { const P = PROC[st.p], b = LAY[st.lay][st.p], R = translate(b, P.size, +st.v); return { big: [R.ok ? hex(R.phys) : 'ถูกกัน', 'ที่อยู่จริงในแรม'], rows: [['ฐานสิบ', R.ok ? `${(+st.v).toLocaleString()} + ${b.toLocaleString()} = ${R.phys.toLocaleString()}` : '—'], ['ขนาดห้อง', P.size / 1024 + ' KB'], [`${st.bits} บิตอ้างได้`, reach(+st.bits)]], note: R.ok ? 'แปลงทุกครั้งที่อ่านหรือเขียน เร็วระดับนาโนวินาที' : '<b>เกินขอบเขต</b> เคอร์เนลปิดโปรแกรม (segmentation fault)', warn: !R.ok }; },
  quiz: [
    { q: '0x20 เท่ากับเลขฐานสิบใด', c: ['20', '32', '200', '16'], a: 1, why: '2 × 16 = 32' }, { q: 'ฐาน 5000 ขอ 1200 (ขนาดห้อง 2000) ที่อยู่จริงคือ', c: ['1200', '5000', '6200', 'ถูกกัน'], a: 2, why: '5000 + 1200' }, { q: 'ฐาน 5000 ขอ 2500 ขนาดห้อง 2000 ได้ผลใด', c: ['7500', '2500', 'ถูกกัน', '5000'], a: 2, why: '2500 เกิน 2000' }, { q: '16 บิตอ้างได้กี่ไบต์', c: ['16', '256', '65,536', '4 GB'], a: 2, why: '2 ยกกำลัง 16' }, { q: 'ข้อดีของที่อยู่เสมือนคืออะไร', c: ['ย้ายห้องได้โดยไม่ต้องแก้โปรแกรม', 'แรมเพิ่ม', 'จอสว่าง', 'ไม่ต้องใช้ซีพียู'], a: 0, why: 'และกันโปรแกรมรบกวนกัน' }
  ]
};
