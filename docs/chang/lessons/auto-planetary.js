import { THREE, D, add, many, group, mat, box, cyl, poly, slab, holes, disc, rbox, ring, gear, lathe, curve, tube, bolts, dots, paint, clamp, mix } from '../kit.js';
import { ds, metals } from './engine-kit.js';
import { around, ease, mesh } from './chassis-kit.js';
import { screen, ink } from './show-kit.js';

const H = Math.PI / 2, S = 24, P = 18, G = 60, M = .068;
/** สี่แบบการต่อชุดเฟืองสุริยะ: ใครรับกำลัง ใครถูกจับ ใครส่งออก */
export const MODE = {
  1: { name: 'เกียร์ต่ำ', in: 'sun', hold: 'ring', out: 'carrier', c1: 1, c2: 0, b1: 0, b2: 1 },
  2: { name: 'เกียร์ตรง', in: 'sun', hold: '', out: 'carrier', c1: 1, c2: 1, b1: 0, b2: 0 },
  3: { name: 'โอเวอร์ไดรฟ์', in: 'carrier', hold: 'sun', out: 'ring', c1: 0, c2: 1, b1: 1, b2: 0 },
  R: { name: 'ถอยหลัง', in: 'sun', hold: 'carrier', out: 'ring', c1: 1, c2: 0, b1: 0, b2: 0 },
  N: { name: 'ว่าง', in: 'sun', hold: '', out: '', c1: 1, c2: 0, b1: 0, b2: 0 }
};
/** ความเร็วของ sun carrier ring เมื่อเพลาเข้าหมุน 1; S·s + G·r = (S+G)·c */
export function speeds(k) {
  if (k === '1') return { s: 1, r: 0, c: S / (S + G) };
  if (k === '2') return { s: 1, r: 1, c: 1 };
  if (k === '3') return { s: 0, c: 1, r: (S + G) / G };
  if (k === 'R') return { s: 1, c: 0, r: -S / G };
  return { s: 1, c: 0, r: -S / G };   // ว่าง: ไม่มีใครถูกจับ ตัวออกไม่ต่อกับล้อ
}
export const out = k => k === 'N' ? 0 : speeds(k)[{ carrier: 'c', ring: 'r' }[MODE[k].out]];
/** เกียร์ที่กล่องเลือกให้จากความเร็วและคันเร่ง */
export const auto = (kmh, thr) => kmh < 18 + thr * .32 ? '1' : kmh < 45 + thr * .75 ? '2' : '3';
const pick = st => st.sel === 'D' ? auto(st.kmh, st.thr) : st.sel;
const COL = { sun: 0xf0c02e, carrier: 0x35a56b, ring: 0x3f86cf }, WHO = { sun: 'เฟืองกลาง', carrier: 'โครงเฟืองบริวาร', ring: 'เฟืองวงแหวน', '': 'ไม่มี (ล็อกหมุนด้วยกัน)' };

function build(root, st) {
  const { steel, forged, black, alu, cut, brass, hole } = metals(), rs = S * M, rp = P * M, rr = G * M, rc = rs + rp, g0 = group(root, { at: [-3.6, .4, 0] });
  // เสื้อและแถบเบรกวงนอก
  add(g0, ring(5.75, 5.2, 1.4), [cut, ds(0x8b96a2, 'cast')], { at: [0, 0, -.5], part: 'case' }); add(g0, slab(poly([[-5, -5.6], [5, -5.6], [4.4, -4], [-4.4, -4]]), 1.3, 0), alu, { part: 'case' }); bolts(g0, around(12, 5.48, .22, () => [H, 0, 0]), .16, { part: 'case' });
  const bandM = new THREE.MeshStandardMaterial({ color: 0x8a5a30, roughness: .8 }), band = group(g0, { part: 'band' }); add(band, slab(arcRing(4.75, 4.95, 20, 340), .7, .15), bandM, { rot: [0, 0, -H] }); add(band, slab(arcRing(4.95, 5.03, 20, 340), .7, .15), steel, { rot: [0, 0, -H] });
  // เฟืองวงแหวนฟันใน
  const rg = group(g0, { part: 'ring' }), rs2 = new THREE.Shape(); rs2.absarc(0, 0, 4.6, 0, Math.PI * 2); const hp = new THREE.Path(); for (let i = 0; i < G * 4; i++) { const q = rr + (i % 4 < 2 ? -.09 : .1), a = (i + (i % 4 === 0 ? .3 : i % 4 === 1 ? -.3 : 0)) / G / 4 * Math.PI * 2; hp[i ? 'lineTo' : 'moveTo'](q * Math.cos(a), q * Math.sin(a)); } rs2.holes.push(hp); const ringM = mat(COL.ring, 'steel'); add(rg, slab(rs2, .75, .2), ringM); many(rg, box(.26, .16, .7), ringM, around(24, 4.62, -.2, a => [0, 0, a])); add(rg, box(.42, .16, .03), mat(0xffffff), { at: [4.32, 0, .22], hull: false });
  // โครงและเฟืองบริวาร
  const ca = group(g0, { part: 'carrier' }), cm = mat(COL.carrier, 'steel'), pl = new THREE.Shape(); for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 2, r = 2.05 + 1.15 * Math.max(0, Math.cos(a * 3)) ** 1.4; pl[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a)); } add(ca, slab(holes(pl, disc(1.1)), .2, -.62), cm); add(ca, slab(holes(tri(rc), disc(1.95)), .16, .52), cm); const pn = [0, 1, 2].map(i => { const a = i * 2 * Math.PI / 3, g = group(ca, { at: [rc * Math.cos(a), rc * Math.sin(a), 0], part: 'planet' }), q = group(g); add(q, gear(rp, P, .7, .3, .09), mat(0xd9512f, 'steel'), { at: [0, 0, -.13] }); many(q, cyl(.13, .74), hole, around(5, .72, -.13, () => [H, 0, 0]), { hull: false }); add(g, cyl(.29, 1.4), steel, { rot: [H, 0, 0] }); add(g, cyl(.4, .1), forged, { at: [0, 0, .58], rot: [H, 0, 0] }); add(q, box(.4, .1, .02), mat(0xffffff), { at: [.9, 0, .23], hull: false }); return { q, a }; });
  const sn = group(g0, { part: 'sun' }); add(sn, gear(rs, S, .9, .55, .09), mat(COL.sun, 'steel')); add(sn, ring(.95, .5, .5), mat(COL.sun, 'steel'), { at: [0, 0, .55] }); add(sn, box(.42, .1, .02), mat(0x23272f), { at: [1.25, 0, .46], hull: false }); const sh = group(g0, { part: 'shaft' }); add(sh, cyl(.5, 2.6), steel, { at: [0, 0, -.2], rot: [H, 0, 0] }); many(sh, box(.09, .06, 1), forged, around(16, .5, .6, a => [0, 0, a]));
  // ตัวจับ: แสดงว่าใครถูกยึด
  const grip = {}, gm = mat(0xe0452c, 'paint'); for (const [k, at, rot, s] of [['ring', [0, 5.05, .3], 0, 1], ['sun', [0, 0, 1.3], 0, 1.1], ['carrier', [rc * .5, rc * .87, 1.1], 0, .9]]) { const g = grip[k] = group(g0, { at, rot: [0, 0, rot], part: 'lock' }); g.scale.setScalar(s); add(g, rbox(.9, .7, .3, .08), gm); add(g, new THREE.TorusGeometry(.27, .08, 10, 24, Math.PI), steel, { at: [0, .35, 0] }); add(g, cyl(.09, .04), hole, { at: [0, .03, .16], rot: [H, 0, 0], hull: false }); }
  // ชุดคลัตช์ผ่าข้าง
  const pk = group(root, { at: [6.2, -3.1, 0] }), packs = [['c1', 'คลัตช์หน้า', -2.5], ['c2', 'คลัตช์หลัง', 2.5]].map(([k, name, x]) => { const g = group(pk, { at: [x, 0, 0], part: 'pack' }), lamp = new THREE.MeshStandardMaterial({ color: 0x4a525d, emissive: 0xff7a1a, emissiveIntensity: 0, roughness: .5 }); add(g, slab(poly([[-1.7, -1.35], [-1.5, -1.35], [-1.5, 1.1], [1.7, 1.1], [1.7, 1.35], [-1.7, 1.35]]), 1.6, 0), [cut, alu]); const ps = add(g, box(.36, 2.1, 1.4, .06), lamp, { at: [-1.2, -.1, -.7] }), d = Array.from({ length: 8 }, (_, i) => add(g, box(i % 2 ? .1 : .13, 1.9, 1.3, .01), i % 2 ? steel : mat(0x9a6a3c, 'cast'), { at: [-.7 + i * .2, i % 2 ? .1 : -.25, -.7] })); add(g, cyl(.35, 3.2), steel, { at: [.3, -1.5, -.7], rot: [0, 0, H] }); const tg = paint(320, 96, c => { c.fillStyle = '#23303d'; c.fillRect(0, 0, 320, 96); ink(c, name, 160, 66, 52, '#fff', 'center'); }); add(g, new THREE.PlaneGeometry(2.2, .66), new THREE.MeshBasicMaterial({ map: tg.tex, toneMapped: false }), { at: [0, 1.85, 0], hull: false }); return { k, ps, d, lamp }; });
  const pump = group(root, { at: [6.2, -5.4, 0], part: 'fluid' }); add(pump, rbox(8.2, .5, 1.6, .1), mat(0x77828e, 'cast')); add(pump, box(7.6, .1, 1.62), mat(0xd8323a, 'gloss'), { at: [0, .1, 0] });
  // ตารางการต่อ
  const scr = screen(root, { at: [6.2, 3.2, -.6], w: 8.2, h: 5.4, px: 120, draw: (g, w, h) => { const k = pick(st), m = MODE[k]; g.fillStyle = '#16222e'; g.fillRect(0, 0, w, h); ink(g, `${st.sel === 'D' ? 'D เลือก: ' : ''}${m.name}`, 40, 84, 60, '#ffd58a'); const row = (y, a, b, c) => { ink(g, a, 40, y, 44, '#9fb4c8'); g.fillStyle = c; g.beginPath(); g.arc(270, y - 14, 18, 0, 7); g.fill(); ink(g, b, 304, y, 44); }, hex = c => '#' + c.toString(16).padStart(6, '0'); row(170, 'รับกำลัง', WHO[m.in], hex(COL[m.in])); row(240, 'ถูกจับ', k === 'N' ? 'ไม่มี' : WHO[m.hold], m.hold ? hex(COL[m.hold]) : '#667'); row(310, 'ส่งออก', k === 'N' ? 'ไม่ต่อกับล้อ' : WHO[m.out], m.out ? hex(COL[m.out]) : '#667'); const o = out(k), bar = (y, t, v, c) => { ink(g, t, 40, y + 32, 38, '#9fb4c8'); g.fillStyle = '#2b3b4b'; g.fillRect(200, y, 640, 42); g.fillStyle = c; g.fillRect(200, y, 640 * Math.min(1, Math.abs(v) / 1.45), 42); ink(g, v ? (v < 0 ? 'กลับทาง ' : '') + Math.abs(v).toFixed(2) : 'หยุด', 856, y + 34, 38, '#fff'); }; bar(380, 'เข้า', 1, '#f0c02e'); bar(450, 'ออก', o, '#ff7a3a'); ink(g, o ? `อัตราทด ${Math.abs(1 / o).toFixed(2)}` : 'ไม่มีการส่งกำลัง', 40, 580, 52, '#8fe0b0'); } });
  let s = 0, c = 0, r = 0, sp = { ...speeds('N') }, last = ''; const act = { c1: 0, c2: 0, b1: 0, b2: 0 };
  return {
    update(dt) {
      const k = pick(st), m = MODE[k], q = speeds(k), run = st.playing ? dt * mix(.5, 2.6, st.rpm / 5000) : 0; for (const x of 'src') sp[x] = ease(sp[x], q[x], dt, 4); s -= run * sp.s; c -= run * sp.c; r -= run * sp.r;
      sn.rotation.z = s; ca.rotation.z = c; rg.rotation.z = r; const pr = -(s - c) * S / P; pn.forEach(p => mesh(p.q, P, p.a + Math.PI, 1, pr - 0 + p.a * S / P * 1)); sh.rotation.z = m.in === 'sun' ? s : c;
      for (const n in grip) grip[n].visible = m.hold === n; for (const n in act) act[n] = ease(act[n], m[n], dt, 6); band.scale.setScalar(1 - act.b2 * .025); bandM.emissive.set(0xff5a1c); bandM.emissiveIntensity = act.b2 * .45;
      packs.forEach(p => { const a = act[p.k]; p.ps.position.x = -1.2 + a * .22; p.lamp.emissiveIntensity = a * .9; p.d.forEach((d, i) => { d.position.x = mix(-.72 + i * .235, -.62 + i * .16, a); }); }); const now = k + st.sel; if (now !== last) { last = now; scr(); }
    }
  };
}
function arcRing(ri, ro, a, b) { const s = new THREE.Shape(); s.absarc(0, 0, ro, a * D, b * D, false); s.absarc(0, 0, ri, b * D, a * D, true); return s; }
function tri(rc) { const s = new THREE.Shape(); for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 2, r = 2.2 + (rc + .5 - 2.2) * Math.max(0, Math.cos(a * 3)) ** 3; s[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a)); } return s; }

const N = { sel: 'D', kmh: 10, thr: 30, rpm: 2000 };
export default {
  id: 'planetary', title: 'เกียร์อัตโนมัติ', en: 'Automatic gearbox',
  view: { from: [3, 3, 34], at: [.4, .3, 0], size: [21.4, 14.4], turn: 50 },
  state: { ...N }, build,
  live: st => { const k = pick(st), o = out(k); return `<b>${MODE[k].name}${o ? ` ทด ${Math.abs(1 / o).toFixed(2)}` : ''}</b><span>${k === 'N' ? 'ไม่มีกำลังไปล้อ' : MODE[k].hold ? `จับ${WHO[MODE[k].hold]}ไว้` : 'ล็อกทั้งชุดหมุนด้วยกัน'}</span>`; },
  parts: [
    { id: 'sun', key: 1, still: 1, name: 'เฟืองกลาง', en: 'Sun gear', at: [-.6, .9, .5], text: '24 ฟัน อยู่ใจกลาง เหมือนดวงอาทิตย์' },
    { id: 'planet', key: 1, still: 2, name: 'เฟืองบริวาร', en: 'Planet gear', at: [.3, .7, .3], text: '18 ฟัน สามตัว ขบทั้งเฟืองกลางและวงแหวน' },
    { id: 'carrier', key: 1, still: 1, name: 'โครงเฟืองบริวาร', en: 'Planet carrier', at: [-1.7, 1.2, .5], text: 'จับแกนของเฟืองบริวารทั้งสาม หมุนพาโคจร' },
    { id: 'ring', key: 1, still: 1, name: 'เฟืองวงแหวน', en: 'Ring gear', at: [-3.4, 2.8, .3], text: '60 ฟัน ฟันอยู่ด้านใน' },
    { id: 'band', key: 1, name: 'แถบเบรก', en: 'Brake band', at: [-4.2, -2.4, .2], text: 'รัดเฟืองวงแหวนให้หยุด เรืองแสงเมื่อทำงาน' },
    { id: 'lock', key: 1, name: 'เครื่องหมายจับ', en: 'Held member', at: [.4, .2, .2], text: 'แม่กุญแจสีแดงบอกว่าตอนนี้ชิ้นไหนถูกยึดไว้' },
    { id: 'shaft', name: 'เพลาเข้า', en: 'Input shaft', text: 'รับกำลังจากทอร์กคอนเวอร์เตอร์' },
    { id: 'pack', key: 1, name: 'ชุดคลัตช์แผ่น', en: 'Clutch pack', at: [.4, .6, 0], text: 'แผ่นฝืดสลับแผ่นเหล็ก แรงดันน้ำมันดันลูกสูบบีบแผ่นติดกัน' },
    { id: 'fluid', key: 1, name: 'ชุดวาล์วและน้ำมันเกียร์', en: 'Valve body and ATF', at: [3, .1, .8], text: 'ส่งแรงดันน้ำมันไปยังคลัตช์หรือเบรกที่ต้องการ น้ำมันเป็นทั้งตัวกด ตัวหล่อลื่น และตัวระบายความร้อน' },
    { id: 'case', name: 'เสื้อเกียร์', en: 'Case', text: 'ยึดอยู่กับที่ เป็นที่เกาะของแถบเบรก' },
    { id: 'screen', key: 1, name: 'ตารางการต่อ', en: 'Power flow', at: [3.9, 1.6, .2], text: 'บอกว่าใครรับ ใครถูกจับ ใครส่งออก' }
  ],
  overview: `<p class="lead">ชุดเฟืองสุริยะชุดเดียวให้ได้หลายเกียร์ แค่เปลี่ยนว่าจะจับชิ้นไหนไว้ จึงเปลี่ยนเกียร์ได้โดยไม่ต้องตัดกำลัง</p>
  <h3>กติกาสามข้อ</h3><table><thead><tr><th>จับ</th><th>เข้า</th><th>ออก</th><th>ผล</th></tr></thead><tbody><tr><td>วงแหวน</td><td>กลาง</td><td>โครง</td><td>ช้าลง 3.50 เท่า</td></tr><tr><td>กลาง</td><td>โครง</td><td>วงแหวน</td><td>เร็วขึ้น ทด 0.71</td></tr><tr><td>โครง</td><td>กลาง</td><td>วงแหวน</td><td>กลับทาง ทด 2.50</td></tr></tbody></table><p>ถ้าล็อกสองชิ้นเข้าด้วยกัน ทั้งชุดหมุนเป็นก้อนเดียว ทด 1.00</p>
  <h3>สูตรเดียวใช้ได้ทุกเกียร์</h3><p>24 × รอบเฟืองกลาง + 60 × รอบวงแหวน = 84 × รอบโครง</p>
  <h3>ใครสั่งเปลี่ยนเกียร์</h3><p>กล่องดูความเร็วรถกับคันเร่ง กดคันเร่งลึกจะลากเกียร์ต่ำนานขึ้น ของจริงใช้ชุดสุริยะสองถึงสี่ชุดต่อกันจึงได้ 6–10 เกียร์</p>
  <div class="danger"><b>ความปลอดภัย</b> น้ำมันเกียร์ร้อนเกิน 80 องศา ลวกได้ ห้ามเข้า P ขณะรถยังเคลื่อน จอดบนทางลาดให้ดึงเบรกมือก่อนแล้วจึงเข้า P ห้ามลากรถเกียร์อัตโนมัติโดยล้อขับแตะพื้น</div>`,
  steps: [
    { title: 'เกียร์ต่ำ', text: 'แถบเบรกจับวงแหวน โครงหมุนช้าแต่แรง', set: { ...N, sel: '1' }, focus: 'band' },
    { title: 'เกียร์ตรง', text: 'คลัตช์สองชุดบีบพร้อมกัน ทั้งชุดหมุนเป็นก้อนเดียว', set: { ...N, sel: '2' }, focus: 'pack' },
    { title: 'โอเวอร์ไดรฟ์', text: 'จับเฟืองกลาง วงแหวนหมุนเร็วกว่าเครื่อง ประหยัดน้ำมัน', set: { ...N, sel: '3' }, focus: 'sun' },
    { title: 'ถอยหลัง', text: 'จับโครงไว้ เฟืองบริวารกลับทิศให้วงแหวน', set: { ...N, sel: 'R' }, focus: 'planet' },
    { title: 'ให้กล่องเลือกเอง', text: 'ลองเลื่อนความเร็วและคันเร่ง ดูจังหวะเปลี่ยนเกียร์', set: { ...N, kmh: 60 }, focus: 'screen' }
  ],
  controls: [
    { type: 'seg', key: 'sel', label: 'เลือกเกียร์', options: [['D', 'D อัตโนมัติ'], ['1', 'ต่ำ'], ['2', 'ตรง'], ['3', 'โอเวอร์ไดรฟ์'], ['N', 'N'], ['R', 'R']] },
    { type: 'range', key: 'kmh', label: 'ความเร็วรถ (ใช้กับ D)', min: 0, max: 140, step: 5, fmt: v => v + ' กม./ชม.' },
    { type: 'range', key: 'thr', label: 'คันเร่ง (ใช้กับ D)', min: 0, max: 100, step: 5, fmt: v => v + '%' },
    { type: 'range', key: 'rpm', label: 'รอบเพลาเข้า', min: 500, max: 5000, step: 100, fmt: v => (+v).toLocaleString() + ' รอบ/นาที' }
  ],
  readout: st => { const k = pick(st), o = out(k); return { big: [o ? Math.abs(1 / o).toFixed(2) + ' : 1' : 'ว่าง', MODE[k].name], rows: [['เพลาออก', o ? Math.abs(o * st.rpm).toFixed(0) + ' รอบ/นาที' : '0 รอบ/นาที'], ['ทิศทาง', o < 0 ? 'กลับทาง' : o ? 'ทางเดียวกัน' : 'หยุด'], ['แรงบิดออกเทียบเข้า', o ? Math.abs(1 / o).toFixed(2) + ' เท่า' : '0'], ['จุดเปลี่ยน 1 ไป 2', (18 + st.thr * .32).toFixed(0) + ' กม./ชม.']], note: st.sel === 'D' ? 'เหยียบคันเร่งลึก จุดเปลี่ยนเกียร์จะเลื่อนไปที่ความเร็วสูงขึ้น' : k === 'N' ? 'ไม่มีชิ้นไหนถูกจับ กำลังจึงไม่ไปถึงล้อ' : 'ดูขีดสีขาวบนแต่ละชิ้น จะเห็นว่าชิ้นที่ถูกจับไม่หมุน', warn: false }; },
  quiz: [
    { q: 'จับเฟืองวงแหวน 60 ฟัน ให้เฟืองกลาง 24 ฟันขับ โครงส่งออก ทดเท่าใด', c: ['1.40', '2.50', '3.50', '60'], a: 2, why: '1 + 60/24 = 3.5' },
    { q: 'ต้องการถอยหลัง ต้องจับชิ้นใด', c: ['เฟืองกลาง', 'เฟืองวงแหวน', 'โครงเฟืองบริวาร', 'ไม่ต้องจับ'], a: 2, why: 'โครงนิ่ง เฟืองบริวารเป็นตัวกลับทาง' },
    { q: 'เกียร์ตรง 1:1 ได้จากอะไร', c: ['ล็อกสองชิ้นเข้าด้วยกัน', 'ถอดเฟืองกลาง', 'ปล่อยทุกชิ้น', 'จับทุกชิ้น'], a: 0, why: 'ทั้งชุดหมุนเป็นก้อนเดียว' },
    { q: 'อะไรกดแผ่นคลัตช์ในเกียร์อัตโนมัติ', c: ['สายเคเบิล', 'แรงดันน้ำมันเกียร์', 'ลมยาง', 'แม่เหล็กถาวร'], a: 1, why: 'ชุดวาล์วส่งน้ำมันแรงดันไปดันลูกสูบ' },
    { q: 'กดคันเร่งลึก กล่องจะทำอย่างไร', c: ['เปลี่ยนเกียร์สูงเร็วขึ้น', 'ลากเกียร์ต่ำนานขึ้น', 'เข้าเกียร์ว่าง', 'ดับเครื่อง'], a: 1, why: 'ผู้ขับต้องการแรง กล่องจึงเปลี่ยนที่ความเร็วสูงขึ้น' }
  ]
};
