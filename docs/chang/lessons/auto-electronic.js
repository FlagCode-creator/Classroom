import { THREE, D, add, many, group, mat, clear, box, cyl, poly, slab, rbox, ring, coil, lathe, curve, tube, bolts, screws, dots, glow, paint, clamp, mix } from '../kit.js';
import { ds, metals, makePlug } from './engine-kit.js';
import { ease, around } from './chassis-kit.js';
import { half, stream, screen, ink } from './show-kit.js';

const H = Math.PI / 2, TEETH = 36, ORDER = [1, 3, 4, 2];
/** สัญญาณเซนเซอร์ที่มุม a องศา: 36 ฟันหัก 1 ซี่ */
export const signal = (a, ok = true) => { if (!ok) return 0; const q = ((a % 360) + 360) % 360; return q > 350 ? 0 : Math.sin(q / 10 * Math.PI * 2); };
/** สูบที่จุดและสภาพ: a = มุมเพลา 0–720 */
export function fire(st) {
  const k = Math.floor((((st.deg % 720) + 720) % 720) / 180), cyl = ORDER[k], into = ((st.deg % 180) + 180) % 180, dead = st.fault === 'sensor' || st.fault === 'module' || (st.fault === 'coil' && cyl === 2);
  const dwell = clamp(3 / (30000 / st.rpm)) * 180;
  return { cyl, into, dwell, amp: dead || into < 180 - dwell ? 0 : (into - 180 + dwell) / dwell * 7.5, spark: !dead && into < 14, dead, run: st.fault === 'none' ? 4 : st.fault === 'coil' ? 3 : 0 };
}
const FAULTS = { sensor: '<b>เซนเซอร์เพลาข้อเหวี่ยงเสีย</b> กล่องไม่รู้ตำแหน่งลูกสูบจึงไม่จุดเลย เครื่องหมุนแต่ไม่ติด หรือดับตอนเครื่องร้อน แล้วติดใหม่เมื่อเครื่องเย็น', coil: '<b>คอยล์สูบ 2 เสีย</b> สูบนั้นไม่จุด เครื่องสั่น ไฟรูปเครื่องกะพริบ สลับคอยล์กับสูบอื่น ถ้าอาการย้ายตามคือคอยล์เสีย', module: '<b>ทรานซิสเตอร์กำลังเสีย</b> ไม่มีใครตัดต่อกระแสขดปฐมภูมิ ไม่มีไฟแรงสูงทุกสูบ' };

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu, cut, copper, hole } = metals(), Z = 0;
  // จานฟันและเซนเซอร์
  const wh = group(root, { at: [-7, -1.1, 0], part: 'wheel' }), s = new THREE.Shape(); for (let i = 0; i < TEETH; i++) { const miss = i === TEETH - 1; [[0, 2.35], [.24, 2.35], [.26, miss ? 2.35 : 2.68], [.74, miss ? 2.35 : 2.68], [.76, 2.35]].forEach(([q, r], j) => { const a = (i + q) / TEETH * Math.PI * 2; s[i + j ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a)); }); } for (let i = 0; i < 6; i++) { const h = new THREE.Path(); h.absarc(1.5 * Math.cos(i / 3 * Math.PI), 1.5 * Math.sin(i / 3 * Math.PI), .42, 0, 7); s.holes.push(h); }
  add(wh, slab(s, .3, .15), mat(0xb4bcc5, 'steel')); add(wh, cyl(.7, .7), forged, { rot: [H, 0, 0] }); bolts(wh, [[0, 0, .35, H], ...around(5, .48, .33, () => [H, 0, 0])], .1); add(root, cyl(.4, 2.4), steel, { at: [-7, -1.1, -1.3], rot: [H, 0, 0], part: 'wheel' });
  const sn = group(root, { at: [-7, 1.75, 0], part: 'sensor' }); half(sn, [[.16, 0], [.42, 0], [.42, 1.6], [.16, 1.6]], ds(0x2b3038, 'plastic')); add(sn, cyl(.14, .7), forged, { at: [0, .35, .02] }); add(sn, cyl(.14, .55), mat(0xd8402c, 'paint'), { at: [0, 1, .02] }); add(sn, cyl(.14, .35), mat(0x3f86cf, 'paint'), { at: [0, 1.42, .02] }); for (let i = 0; i < 9; i++) for (const q of [-1, 1]) add(sn, cyl(.032, .05), copper, { at: [q * .24, .1 + i * .08, .02], rot: [H, 0, 0], hull: false }); add(sn, rbox(1.5, .3, .5, .08), black, { at: [.35, 1.7, 0] }); bolts(sn, [[.85, 1.85, 0]], .14); add(sn, rbox(.6, .7, .5, .1), black, { at: [-.05, 2.1, 0] }); const field = [0, 1, 2].map(i => add(sn, new THREE.TorusGeometry(.32 + i * .2, .018, 6, 40, Math.PI * 1.3), new THREE.MeshBasicMaterial({ color: 0x58b8f0, transparent: true, opacity: .8 }), { at: [0, .1, .06], rot: [0, 0, Math.PI * .85], hull: false }));
  // กล่องและทรานซิสเตอร์
  const ec = group(root, { at: [-1.5, 1.6, .2], part: 'ecu' }); add(ec, rbox(4, 3.2, .5, .2), mat(0x8b96a2, 'cast'), { at: [0, 0, -.35] }); add(ec, slab(poly([[-1.8, -1.4], [1.8, -1.4], [1.8, 1.4], [-1.8, 1.4]]), .1, .02), mat(0x1f7a4d, 'gloss')); add(ec, box(.95, .95, .14), black, { at: [-.8, .5, .1] }); many(ec, box(.05, .16, .03), steel, Array.from({ length: 18 }, (_, i) => [-1.2 + i % 9 * .1, i < 9 ? 1.05 : -.05, .06]), { hull: false }); many(ec, box(.13, .07, .06), mat(0xc9a56b, 'gloss'), Array.from({ length: 14 }, (_, i) => [-1.5 + i % 7 * .22, -.45 - (i / 7 | 0) * .22, .05]), { hull: false }); add(ec, cyl(.2, .4), mat(0x2f6fb8, 'gloss'), { at: [.3, .95, .2], rot: [H, 0, 0] });
  const tr = [0, 1, 2, 3].map(i => { const g = group(ec, { at: [1.35, 1 - i * .66, .1], part: 'module' }), lamp = new THREE.MeshStandardMaterial({ color: 0x3a4049, emissive: 0xff7a1a, emissiveIntensity: 0, roughness: .5 }); add(g, box(.5, .42, .16), lamp); add(g, box(.12, .42, .05), steel, { at: [.3, 0, -.02] }); many(g, box(.2, .04, .03), steel, [-.13, 0, .13].map(y => [-.33, y, -.02]), { hull: false }); return lamp; }); add(ec, box(2.6, .45, .5), black, { at: [-.2, -1.75, 0] });
  // คอยล์สวมหัวเทียน 4 ชุด
  const xs = [2.6, 4.7, 6.8, 8.9], cps = xs.map((x, i) => { const g = group(root, { at: [x, 0, 0] }); add(g, rbox(1.35, 1.05, 1, .14), black, { at: [0, 3.3, 0], part: 'coil' }); if (i === 0) { half(g, [[.1, .9], [.5, .9], [.5, 2.85], [.1, 2.85], [.1, 2.75], [.42, 2.7], [.42, 1.02], [.1, 1]], ds(0x2b3038, 'plastic'), { part: 'coil' }); add(g, cyl(.1, 1.7), forged, { at: [0, 1.85, 0], part: 'core' }); add(g, coil(.2, 1.6, 26, .025), mat(0xd98a4a, 'steel'), { at: [0, 1.05, 0], part: 'second' }); add(g, coil(.34, 1.6, 11, .05), copper, { at: [0, 1.05, 0], part: 'primary' }); } else add(g, cyl(.5, 2), black, { at: [0, 1.85, 0], part: 'coil' }); add(g, cyl(.32, .9), rubber, { at: [0, .5, 0], part: 'boot' }); makePlug(g, { at: [0, -2.35, 0], boot: false }); add(g, box(.5, .4, .4), mat(0x5b636e, 'plastic'), { at: [-.8, 3.35, 0], part: 'coil' }); bolts(g, [[.5, 3.83, .2]], .13, { part: 'coil' }); const gl = glow(0xbfe0ff); gl.position.set(.02, -2.32, .3); g.add(gl); return gl; });
  add(root, slab(poly([[1.5, -1.5], [10, -1.5], [10, -1], [1.5, -1]]), 2, -.35), [cut, alu], { part: 'head' }); add(root, slab(poly([[1.5, .3], [10, .3], [10, .75], [1.5, .75]]), 2, -.45), mat(0xb5231d, 'paint'), { part: 'head' }); const num = xs.map((x, i) => { const p = paint(128, 128, g => { g.fillStyle = '#ffd34a'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.fillStyle = '#23272f'; g.font = '700 84px Kanit, sans-serif'; g.textAlign = 'center'; g.fillText(i + 1, 64, 94); }); return add(root, new THREE.PlaneGeometry(.62, .62), new THREE.MeshBasicMaterial({ map: p.tex, transparent: true }), { at: [x, 3.35, .52], hull: false, part: 'coil' }); }); void num;
  // สายไฟ
  const wS = curve([[-7, 4, 0], [-6.4, 4.7, .3], [-4.6, 3, .6], [-4.2, .4, .7], [-2.6, -.6, .5], [-2.2, -.3, .3]]); add(root, tube(wS, .08, 60), mat(0x3f86cf, 'gloss'), { part: 'wire' }); const wc = xs.map((x, i) => { const c = curve([[-.1, 1.6 + 1 - i * .66, .4], [.9, 2.6 - i * .5, .9], [1.3, 4.4 + i * .12, .4], [x - 1.4, 4.7 + i * .12, .2], [x - .85, 3.9, .1], [x - .8, 3.5, .1]]); add(root, tube(c, .06, 70), mat([0xe0453a, 0xf0c02e, 0x35a56b, 0xb98cf0][i], 'gloss'), { part: 'wire' }); return stream(root, c.getPoints(40).map(v => [v.x, v.y, v.z + .05]), 7, .1, 0xfff27a); }), wd = stream(root, wS.getPoints(50).map(v => [v.x, v.y, v.z + .06]), 9, .11, 0x9fd8ff);
  // ออสซิลโลสโคป
  const scr = screen(root, { at: [-2, 6.9, -1.4], w: 8.6, h: 3.1, px: 110, draw: (g, w, h) => { const f0 = st.deg - 360; g.fillStyle = '#0f1a24'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,200,255,.15)'; g.lineWidth = 2; for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo(i * w / 10, 0); g.lineTo(i * w / 10, h); g.stroke(); } const ok = st.fault !== 'sensor'; g.lineWidth = 5; g.strokeStyle = '#58c8ff'; g.beginPath(); for (let x = 0; x <= w; x += 4) g[x ? 'lineTo' : 'moveTo'](x, 118 - signal(f0 + x / w * 360, ok) * 42); g.stroke(); g.strokeStyle = '#ffb33a'; g.beginPath(); for (let x = 0; x <= w; x += 4) g[x ? 'lineTo' : 'moveTo'](x, 300 - fire({ ...st, deg: f0 + x / w * 360 + 720 }).amp * 13); g.stroke(); ink(g, 'สัญญาณเซนเซอร์', 24, 46, 32, '#58c8ff'); ink(g, 'กระแสในคอยล์', 24, 208, 32, '#ffb33a'); } }); add(root, cyl(.1, 4.2), steel, { at: [-4.6, 3.6, -1.6], part: 'screen' });
  let t = 0, last = 0;
  return {
    update(dt) {
      const f = fire(st), run = st.playing ? dt : 0; t += run; wh.rotation.z = -st.deg * D + H + Math.PI / TEETH; const near = signal(st.deg, st.fault !== 'sensor'); field.forEach((m, i) => { m.material.opacity = st.fault === 'sensor' ? 0 : .35 + .5 * Math.abs(near) - i * .1; });
      cps.forEach((g, i) => { g.scale.setScalar(f.spark && f.cyl === i + 1 ? 1.9 : .01); }); const next = f.into >= 180 - f.dwell ? ORDER[(ORDER.indexOf(f.cyl) + 0) % 4] : 0; tr.forEach((m, i) => { m.emissiveIntensity = next === i + 1 && f.amp ? 1.6 : 0; }); wc.forEach((w, i) => w(t * .8, next === i + 1 && f.amp ? 1 : 0)); wd(t * .7, st.fault === 'sensor' ? 0 : 1); last += dt; if (last > .07) { last = 0; scr(); }
    }
  };
}

const N = { rpm: 1500, fault: 'none' };
export default {
  id: 'electronic', title: 'จุดระเบิดอิเล็กทรอนิกส์', en: 'Electronic ignition',
  view: { from: [2, 5, 33], at: [.1, 2.4, 0], size: [23, 13.4], turn: 55 },
  state: { ...N, deg: 0 }, build,
  tick(st, dt) { if (st.playing) st.deg = (st.deg + dt * mix(60, 260, st.rpm / 6000)) % 720; },
  live: st => { const f = fire(st); return `<b>${f.run ? `กำลังจุดสูบ ${f.cyl}` : 'ไม่มีไฟจุดระเบิด'}</b><span>ลำดับ 1-3-4-2 ทำงาน ${f.run} จาก 4 สูบ</span>`; },
  parts: [
    { id: 'wheel', key: 1, still: 1, name: 'จานฟันจับจังหวะ', en: 'Trigger wheel', at: [-1.2, -1.1, .3], text: 'มี 36 ตำแหน่ง ฟันหายไป 1 ซี่ ช่องว่างนี้บอกกล่องว่าลูกสูบอยู่ตรงไหน' },
    { id: 'sensor', key: 1, name: 'เซนเซอร์เพลาข้อเหวี่ยง', en: 'Crankshaft sensor', at: [-.4, .8, .1], text: 'แม่เหล็กพันขดลวด ฟันเหล็กผ่านทีไรเกิดคลื่นไฟฟ้าหนึ่งลูก ไม่มีอะไรสัมผัสกันจึงไม่สึก' },
    { id: 'ecu', key: 1, name: 'กล่องควบคุม', en: 'Control unit', at: [-.8, .5, .3], text: 'นับฟัน คำนวณองศา แล้วสั่งทรานซิสเตอร์ให้ตัดกระแสตรงเวลา' },
    { id: 'module', key: 1, name: 'ทรานซิสเตอร์กำลัง', en: 'Igniter transistor', at: [.1, 0, .2], text: 'สวิตช์ไฟฟ้าแทนหน้าทองขาว ตัดต่อได้หลายร้อยครั้งต่อวินาทีโดยไม่สึก' },
    { id: 'coil', key: 1, name: 'คอยล์สวมหัวเทียน', en: 'Coil-on-plug', at: [0, 3.5, .5], text: 'สูบละตัว ไม่มีสายหัวเทียนยาว ไฟจึงแรงและรั่วยาก ตัวแรกผ่าให้เห็นข้างใน' },
    { id: 'core', name: 'แกนเหล็กคอยล์', en: 'Iron core', text: 'รวมเส้นแรงแม่เหล็กให้เข้ม' },
    { id: 'primary', key: 1, name: 'ขดปฐมภูมิ', en: 'Primary winding', at: [-.34, 1.4, .1], text: 'ลวดเส้นใหญ่ รับไฟ 12 โวลต์' },
    { id: 'second', key: 1, name: 'ขดทุติยภูมิ', en: 'Secondary winding', at: [.2, 2.3, .1], text: 'ลวดเส้นเล็กหลายหมื่นรอบ ได้ไฟ 30,000–40,000 โวลต์' },
    { id: 'boot', name: 'ยางสวมหัวเทียน', en: 'Boot', text: 'ฉีกหรือมีน้ำมันแล้วไฟรั่วลงฝาสูบ' },
    { id: 'plug', key: 1, name: 'หัวเทียน', en: 'Spark plug', at: [.1, .5, .3], text: 'ปลายเขี้ยวจุดประกายในห้องเผาไหม้' },
    { id: 'head', name: 'ฝาสูบและฝาครอบ', en: 'Cylinder head', text: 'คอยล์เสียบลงรูกลางฝาครอบ' },
    { id: 'wire', name: 'สายสัญญาณ', en: 'Harness', text: 'ไฟต่ำทั้งหมด ไฟแรงสูงอยู่ในคอยล์เท่านั้น' },
    { id: 'screen', key: 1, name: 'จอดูสัญญาณ', en: 'Oscilloscope', at: [-3.9, -1.2, .2], text: 'เส้นสีฟ้ามีช่องแบนตรงฟันที่หายไป เส้นสีส้มค่อย ๆ ขึ้นแล้วตัดทันที จุดที่ตัดคือจุดที่เกิดประกาย' }
  ],
  overview: `<p class="lead">หลักการยังเหมือนคอยล์เดิม คือเก็บกระแสแล้วตัดทันที แต่ใช้เซนเซอร์กับทรานซิสเตอร์แทนหน้าทองขาวที่สึกได้</p>
  <h3>เทียบกัน</h3><table><thead><tr><th></th><th>หน้าทองขาว</th><th>อิเล็กทรอนิกส์</th></tr></thead><tbody><tr><td>ตัดกระแส</td><td>หน้าสัมผัสโลหะ</td><td>ทรานซิสเตอร์</td></tr><tr><td>รู้จังหวะจาก</td><td>ลูกเบี้ยว</td><td>เซนเซอร์</td></tr><tr><td>ดูแล</td><td>ตั้งทุกไม่กี่พันกิโลเมตร</td><td>แทบไม่ต้องตั้ง</td></tr></tbody></table>
  <h3>ลำดับจุดระเบิด 1-3-4-2</h3><p>เพลาหมุน 2 รอบจุดครบทั้งสี่สูบ ห่างกันสูบละ 180 องศา</p>
  <p>รถจักรยานยนต์หลายรุ่นใช้ CDI ซึ่งเก็บประจุราว 200–300 โวลต์ในคาปาซิเตอร์แล้วปล่อยเข้าคอยล์</p>
  <div class="danger"><b>อันตรายจากไฟแรงสูง</b> ระบบนี้แรงกว่าแบบเก่ามาก ห้ามถอดคอยล์ขณะเครื่องติด ห้ามใช้วิธีดึงสายให้ประกายกระโดดลงตัวถัง เพราะอาจถูกไฟดูดและทำให้กล่องพัง</div>`,
  steps: [
    { title: 'นับฟัน', text: 'ฟันเหล็กผ่านเซนเซอร์ เกิดคลื่นไฟฟ้า', set: { ...N }, focus: 'sensor' },
    { title: 'หาตำแหน่ง', text: 'เจอช่องฟันหาย กล่องรู้ทันทีว่าลูกสูบอยู่ตรงไหน', set: { ...N, deg: 330 }, focus: 'wheel' },
    { title: 'ต่อกระแส', text: 'ทรานซิสเตอร์เปิด กระแสในขดปฐมภูมิค่อย ๆ เพิ่ม', set: { ...N, deg: 130 }, focus: 'module' },
    { title: 'ตัดกระแส เกิดประกาย', text: 'สนามแม่เหล็กยุบทันที ขดทุติยภูมิได้ไฟแรงสูง', set: { ...N, deg: 175 }, focus: 'plug' },
    { title: 'หาสูบที่เสีย', text: 'คอยล์สูบ 2 เสีย เครื่องสั่น สลับคอยล์เพื่อพิสูจน์', set: { ...N, fault: 'coil' }, focus: 'coil' }
  ],
  controls: [
    { type: 'range', key: 'rpm', label: 'รอบเครื่อง', min: 300, max: 6000, step: 100, fmt: v => (+v).toLocaleString() + ' รอบ/นาที' },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['sensor', 'เซนเซอร์เสีย'], ['coil', 'คอยล์สูบ 2 เสีย'], ['module', 'ทรานซิสเตอร์เสีย']] }
  ],
  readout: st => { const f = fire(st); return { big: [`${f.run} / 4 สูบ`, f.run === 4 ? 'จุดครบทุกสูบ' : f.run ? 'เครื่องสั่น' : 'สตาร์ตไม่ติด'], rows: [['จุดต่อวินาที (ทั้งเครื่อง)', (st.rpm / 30 * f.run / 4).toFixed(0) + ' ครั้ง'], ['เวลาระหว่างจุด', (30000 / st.rpm).toFixed(1) + ' ms'], ['เวลาเก็บกระแส', Math.min(3, 30000 / st.rpm).toFixed(1) + ' ms'], ['ฟันที่นับได้ต่อวินาที', st.fault === 'sensor' ? '0' : (st.rpm / 60 * 35).toFixed(0)]], note: FAULTS[st.fault] || 'กล่องคุมเวลาเก็บกระแสให้เท่ากันทุกรอบ ไฟจึงแรงสม่ำเสมอ ภาพหมุนช้ากว่าของจริงมาก', warn: st.fault !== 'none' }; },
  quiz: [
    { q: 'อะไรมาแทนหน้าทองขาว', c: ['ฟิวส์', 'ทรานซิสเตอร์', 'รีเลย์แตร', 'หลอดไฟ'], a: 1, why: 'ตัดต่อกระแสได้เร็วและไม่สึก' },
    { q: 'ฟันที่หายไปบนจานมีไว้ทำไม', c: ['ลดน้ำหนัก', 'บอกตำแหน่งอ้างอิงของเพลา', 'ระบายความร้อน', 'ผลิตไม่ครบ'], a: 1, why: 'กล่องเห็นช่องว่างแล้วรู้ตำแหน่งลูกสูบ' },
    { q: 'เครื่องสี่สูบ 3,000 รอบต่อนาที จุดกี่ครั้งต่อวินาที', c: ['25', '50', '100', '200'], a: 2, why: '3,000 ÷ 60 = 50 รอบต่อวินาที รอบละ 2 สูบ = 100' },
    { q: 'สลับคอยล์สูบ 2 กับสูบ 3 แล้วอาการย้ายไปสูบ 3 แปลว่าอะไร', c: ['คอยล์ตัวนั้นเสีย', 'กล่องเสีย', 'น้ำมันหมด', 'เซนเซอร์เสีย'], a: 0, why: 'อาการตามคอยล์ไป จึงชี้ที่คอยล์' },
    { q: 'เครื่องหมุนแต่ไม่ติดและไม่มีไฟทุกสูบ ควรตรวจอะไรก่อน', c: ['เซนเซอร์เพลาข้อเหวี่ยง', 'ยางอะไหล่', 'โช้คอัพ', 'ที่ปัดน้ำฝน'], a: 0, why: 'ไม่มีสัญญาณ กล่องจะไม่สั่งจุดเลย' }
  ]
};
