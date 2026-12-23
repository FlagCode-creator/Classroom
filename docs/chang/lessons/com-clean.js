import { THREE, group, add, many, mat, clear, box, cyl, rbox, slab, holes, rect, disc, fanBlades, tube, curve, screws, dots, rnd, clamp, D } from '../kit.js';
import { screen, ink } from './show-kit.js';
import { ease } from './chassis-kit.js';
import { tile } from './os-kit.js';

/** แบบทาซิลิโคน: พื้นที่สัมผัสหลังกด (%) และความต้านทานความร้อน (°C ต่อวัตต์) */
export const PASTE = { pea: { name: 'เม็ดถั่วตรงกลาง', cover: 95, r: .1 }, line: { name: 'เส้นตรง', cover: 90, r: .11 }, much: { name: 'มากเกินไป', cover: 100, r: .17 }, thin: { name: 'น้อยเกินไป', cover: 45, r: .28 }, old: { name: 'เก่าแห้งแตก', cover: 60, r: .32 }, none: { name: 'ไม่ทา', cover: 12, r: .55 } };
export const AMB = 32;
/** อุณหภูมิซีพียู; เกิน 95 เครื่องลดความเร็ว เกิน 105 ดับ */
export function heat(st) {
  const p = PASTE[st.paste], sink = .28 + st.dust / 100 * .34, grip = 1 + (100 - st.press) / 100 * 1.6, raw = AMB + st.watt * (p.r * grip + sink), t = Math.min(raw, 108);
  return { t, raw, drop: { paste: st.watt * p.r * grip, sink: st.watt * sink }, slow: raw > 95, off: raw > 105, ghz: raw > 95 ? Math.max(1.2, 4.2 - (raw - 95) * .12) : 4.2 };
}

function build(root, st) {
  const steel = mat(0xc3cad1, 'steel'), cop = mat(0xcf7f4c, 'steel'), al = mat(0xd3d8dd, 'brushed'), black = mat(0x1d2026, 'plastic');
  // เมนบอร์ดบางส่วนและซีพียูขยาย
  add(root, rbox(13, .3, 11, .08), mat(0x14503c, 'gloss'), { at: [0, .15, 0], part: 'mb' }); const r = rnd(8); many(root, box(.3, .16, .16, .02), mat(0xb28a5d, 'ceramic'), Array.from({ length: 70 }, () => { const x = (r() - .5) * 12, z = (r() - .5) * 10; return [Math.abs(x) < 3.6 && Math.abs(z) < 3.6 ? x + Math.sign(x) * 3.6 : x, .36, z, 0, r() < .5 ? 0 : 90 * D, 0]; }).filter(p => Math.abs(p[0]) < 6.2), { hull: false, part: 'mb' });
  for (let i = 0; i < 4; i++) add(root, box(.34, .7, 8.6, .04), mat(i % 2 ? 0x23262d : 0x596274), { at: [4.6 + i * .5, .6, 0], part: 'mb' });
  const cp = group(root, { at: [0, .3, 0], part: 'cpu' }); add(cp, slab(holes(rect(5.6, 5.6, .2), rect(4.1, 4.1, .1)), .3, .15), steel, { at: [0, .15, 0], rot: [-90 * D, 0, 0] }); add(cp, box(4, .2, 4, .04), mat(0x1c5b44, 'gloss'), { at: [0, .26, 0] }); const lid = tile(cp, { at: [0, .5, 0], w: 3.4, h: 3.4, d: .34, lie: 1, color: 0xdfe3e8, finish: 'brushed', text: 'CPU', size: .7 }); lid.m.emissive = new THREE.Color(0xff3a10); lid.m.emissiveIntensity = 0;
  many(root, cyl(.24, 1), steel, [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a * 3.1, .8, b * 3.1]), { part: 'screws' });
  // ซิลิโคน
  const pg = group(root, { at: [0, .98, 0], part: 'paste' }), pm = mat(0xb9bfc4, 'plastic').clone(), blob = add(pg, new THREE.SphereGeometry(1, 36, 20), pm, { hull: false }), bar = add(pg, new THREE.CapsuleGeometry(.24, 2.1, 10, 24), pm, { rot: [90 * D, 0, 0], hull: false }), dry = group(pg); many(dry, cyl(.34, .05, .3, 7), mat(0x8b8478, 'paper'), Array.from({ length: 26 }, () => [(r() - .5) * 2.9, .02, (r() - .5) * 2.9, 0, r() * 6, 0, .5 + r() * .8]), { hull: false });
  // ชุดระบายความร้อนแบบหอ
  const ck = group(root, { part: 'cooler' }), fins = group(ck, { part: 'fins' }); many(fins, box(5, .06, 2.5, .01), al, Array.from({ length: 24 }, (_, i) => [0, 2.7 + i * .22, 0]), { hull: false }); add(ck, rbox(3.6, .55, 3.6, .08), cop, { at: [0, .28, 0], part: 'base' }); add(ck, box(6.8, .16, .7, .04), steel, { at: [0, .66, 3.1], part: 'base' }); add(ck, box(6.8, .16, .7, .04), steel, { at: [0, .66, -3.1], part: 'base' }); add(ck, box(1.4, .16, 6.6, .04), steel, { at: [0, .62, 0], part: 'base' });
  for (const x of [-1.8, -.65, .65, 1.8]) for (const s of [-1, 1]) add(ck, tube(curve([[x * .5, .3, s * .3], [x * .8, .7, s * .55], [x, 1.9, s * .6], [x, 8.05, s * .6]], .2), .17, 50), cop, { part: 'pipes' });
  const scw = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const g = group(ck, { at: [a * 3.1, .9, b * 3.1], part: 'screws' }); add(g, cyl(.3, .24), steel); add(g, box(.42, .04, .08), black, { at: [0, .13, 0], hull: false }); add(g, box(.08, .04, .42), black, { at: [0, .13, 0], hull: false }); add(g, cyl(.13, .7), steel, { at: [0, -.4, 0] }); return g; });
  const fg = group(ck, { at: [0, 5.2, 1.65], part: 'fan' }); add(fg, slab(holes(rect(5.3, 5.3, .5), disc(2.42)), .7, .35), black); screws(fg, [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a * 2.3, b * 2.3, .34]), .16, steel); const bl = group(fg); add(bl, fanBlades(2.36), mat(0xf08a45, 'gloss', { side: THREE.DoubleSide }), { hull: false }); add(bl, cyl(.85, .6), black, { rot: [90 * D, 0, 0] });
  // ฝุ่นเกาะครีบและใบพัด
  const DN = 420, dp = Array.from({ length: DN }, () => [(r() - .5) * 5, 2.6 + r() * 5.4, 1.25 + r() * .15, .5 + r()]), dust = dots(ck, DN, .1, 0x9a8f80), fly = dots(root, 40, .1, 0x9a8f80), air = dots(root, 46, .1, 0x7fc4ff);
  // เทอร์โมมิเตอร์และแผนที่การแผ่ของซิลิโคน
  const scr = screen(root, { at: [11.4, 5.6, -1.4], rot: [0, -.3, 0], w: 8.6, h: 8, px: 100, leg: 1.4, part: 'screen', draw: (g, w, h, s = st) => { const q = heat(s), p = PASTE[s.paste]; g.fillStyle = '#13202c'; g.fillRect(0, 0, w, h); ink(g, 'อุณหภูมิซีพียู', 30, 60, 42, '#ffd58a'); ink(g, q.off ? 'ดับ' : q.t.toFixed(0) + '°C', w - 30, 78, 86, q.slow ? '#ff7a5a' : '#7fe0a8', 'right', 700); const X = v => 30 + clamp((v - 20) / 90) * (w - 60); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(30, 104, w - 60, 40); let x = X(AMB); g.fillStyle = '#5a7a94'; g.fillRect(30, 104, x - 30, 40); for (const [v, c] of [[q.drop.sink, '#3f9fe0'], [q.drop.paste, '#f0803a']]) { const a = Math.min((w - 60) * v / 90, w - 30 - x); g.fillStyle = c; g.fillRect(x, 104, a, 40); x += a; } g.fillStyle = '#ff5a3a'; g.fillRect(X(95), 94, 5, 60); ink(g, `อากาศ ${AMB}°`, 30, 190, 32, '#9fb0c0'); ink(g, `ครีบ +${q.drop.sink.toFixed(0)}°`, 230, 190, 32, '#7fc4ff'); ink(g, `ซิลิโคน +${q.drop.paste.toFixed(0)}°`, 430, 190, 32, '#ffb07a'); ink(g, 'รอยแผ่บนซีพียูหลังกด', 30, 270, 38, '#ffd58a'); const S = 440, x0 = (w - S) / 2, y0 = 300; g.fillStyle = '#cfd4da'; g.fillRect(x0, y0, S, S); const rr = rnd(5); g.fillStyle = '#6d757d'; if (s.paste === 'none') return ink(g, 'มีแต่อากาศคั่น', w / 2, y0 + S / 2, 44, '#b3241c', 'center', 700); if (s.paste === 'old') { for (let i = 0; i < 46; i++) { g.beginPath(); g.arc(x0 + rr() * S, y0 + rr() * S, 14 + rr() * 30, 0, 7); g.fill(); } } else { const k = Math.sqrt(p.cover / 100) * (.35 + .65 * s.press / 100); g.beginPath(); if (s.paste === 'line') g.ellipse(w / 2, y0 + S / 2, S * .5 * k, S * .56 * k, 0, 0, 7); else g.roundRect(w / 2 - S * k / 2, y0 + S / 2 - S * k / 2, S * k, S * k, S * k * (s.paste === 'much' ? .04 : .4)); g.fill(); if (s.paste === 'much') { g.fillStyle = '#8b939b'; g.fillRect(x0 - 26, y0 + 60, 26, 300); g.fillRect(x0 + S, y0 + 100, 26, 260); } } ink(g, s.press < 60 ? 'กดไม่แน่น' : `สัมผัส ${p.cover}%`, w / 2, y0 + S / 2 + 16, 46, '#fff', 'center', 700); } });
  let t = 0, key = '', y = 4, spin = 0, dv = st.dust, blow = 0;
  return { update(dt) { const q = heat(st), run = st.playing ? dt : 0; t += run; const k = [st.paste, st.dust, st.press, st.watt].join(); if (k !== key) { key = k; scr(st); } y = ease(y, st.lift / 100 * 5.5, dt, 6); ck.position.set(0, .98 + y + (100 - st.press) / 100 * .25, 0); if (st.dust < dv - .5) blow = 1; dv = ease(dv, st.dust, dt, 3); blow = Math.max(0, blow - dt * .5); dust.set(i => { const p = dp[i]; return [p[0], p[1], p[2], i / DN < dv / 100 ? p[3] * 1.4 : 0]; }); fly.set(i => { const u = (i / 40 + t * .8) % 1, a = i * 2.4; return [Math.cos(a) * (1 + u * 4), 6 + Math.sin(i * 1.7) * 2.4 + u * 1.5, 2 + u * 5, blow > 0 ? (1 - u) * 1.6 : 0]; }); const on = y < .2 && !q.off; spin += run * (on ? 9 + (q.t - 40) * .22 : 0); bl.rotation.z = -spin; air.set(i => { const u = (i / 46 + t * .7) % 1, a = i * 2.4, rd = .6 + (i % 7) / 7 * 1.8; return [Math.cos(a) * rd, ck.position.y + 5.2 + Math.sin(a) * rd, 6 - u * 9, on ? Math.sin(u * Math.PI) * (1 - st.dust / 140) : 0]; }); lid.m.emissiveIntensity = on ? clamp((q.t - 55) / 50) * .7 : 0; const sq = clamp(1 - y / .6) * (st.press / 100), P = st.paste; blob.visible = ['pea', 'much', 'thin'].includes(P); bar.visible = P === 'line'; dry.visible = P === 'old'; const b = { pea: .42, much: 1.05, thin: .2 }[P] || .3; blob.scale.set(b + sq * (P === 'thin' ? .7 : 1.7 - b), Math.max(.05, b * .7 * (1 - sq)), b + sq * (P === 'thin' ? .7 : 1.7 - b)); bar.scale.set(1 + sq * 5, 1 + sq * .2, Math.max(.12, 1 - sq)); scw.forEach((g, i) => { g.position.y = .9 + clamp(1 - st.press / 100 - i * .1) * .7; g.rotation.y = -st.press / 8; }); } };
}

const N = { dust: 0, paste: 'pea', lift: 0, press: 100, watt: 95 };
export default {
  id: 'clean', title: 'ทำความสะอาดและซิลิโคน', en: 'Cleaning and thermal paste',
  view: { from: [9, 12, 27], at: [3.6, 5.2, 0], size: [23, 15.6] },
  state: { ...N, dust: 60, paste: 'old', lift: 45 }, build,
  live: st => { const q = heat(st); return `<b>${st.lift > 5 ? 'ยกชุดระบายความร้อนออก' : q.off ? 'ร้อนเกิน เครื่องดับ' : `ซีพียู ${q.t.toFixed(0)}°C`}</b><span>${PASTE[st.paste].name} ฝุ่น ${st.dust}%</span>`; },
  parts: [
    { id: 'fins', key: 1, name: 'ครีบระบายความร้อน', en: 'Fins', at: [-2.4, 6.6, .8], text: 'ยิ่งมีผิวมากยิ่งคายความร้อนดี ฝุ่นอุดแล้วลมผ่านไม่ได้' },
    { id: 'fan', key: 1, name: 'พัดลม', en: 'Fan', at: [2, 2, .4], text: 'ล็อกใบพัดด้วยนิ้วก่อนเป่าลม กันลูกปืนเสีย' },
    { id: 'pipes', key: 1, name: 'ท่อความร้อน', en: 'Heat pipes', at: [1.8, 1.5, .7], text: 'ของเหลวข้างในระเหยที่ฐาน แล้วไปควบแน่นที่ครีบ' },
    { id: 'base', key: 1, name: 'ฐานทองแดง', en: 'Cold plate', at: [-1.8, .3, 1.8], text: 'แตะซีพียูผ่านซิลิโคน ต้องเช็ดให้เงาก่อนทาใหม่' },
    { id: 'paste', key: 1, name: 'ซิลิโคนนำความร้อน', en: 'Thermal paste', at: [.3, .2, .4], text: 'อุดร่องเล็ก ๆ ที่มีแต่อากาศ ใช้แค่เม็ดถั่วเขียว 1 เม็ด เปลี่ยนทุก 2–3 ปี' },
    { id: 'cpu', key: 1, name: 'ซีพียู', en: 'CPU', at: [1.6, .7, 1.6], text: 'จับที่ขอบเท่านั้น ห้ามแตะหน้าสัมผัส' },
    { id: 'screws', key: 1, name: 'สกรูยึด', en: 'Mounting screws', at: [-3.1, 1, 3.1], text: 'ขันไขว้ทีละครึ่งรอบ ให้แรงกดเท่ากันทุกมุม' },
    { id: 'screen', name: 'จออุณหภูมิ', en: 'Temperature display', text: 'แยกให้เห็นว่าความร้อนติดที่ครีบหรือที่ซิลิโคน' },
    { id: 'mb', name: 'เมนบอร์ด', en: 'Mainboard', text: 'ใช้แปรงขนนุ่มปัด ห้ามใช้น้ำ' }, { id: 'cooler', name: 'ชุดระบายความร้อน', en: 'CPU cooler', text: 'บิดเบา ๆ ก่อนยก ซิลิโคนแห้งอาจดึงซีพียูติดขึ้นมา' }
  ],
  overview: `<p class="lead">เครื่องที่ช้าลงและเสียงดังมักไม่ได้เสีย แค่ฝุ่นอุดกับซิลิโคนแห้ง ทำความสะอาดปีละครั้งก็เหมือนใหม่</p>
  <h3>ขั้นตอน</h3><ol><li>ปิดเครื่อง ถอดปลั๊ก แตะโลหะคายไฟฟ้าสถิต</li><li>ล็อกใบพัดแล้วเป่าลมทีละสั้น ๆ นอกอาคาร สวมหน้ากาก</li><li>ถอดชุดระบายความร้อน เช็ดซิลิโคนเก่าด้วยไอโซโพรพิล 90% ขึ้นไป</li><li>รอให้แห้ง ทาซิลิโคนใหม่ขนาดเม็ดถั่วเขียว</li><li>วางตรง ๆ แล้วขันสกรูไขว้ อย่าลืมเสียบสายพัดลม</li></ol>
  <h3>คำนวณอุณหภูมิ</h3><p>อุณหภูมิ = อากาศ + กำลังวัตต์ × ความต้านทานความร้อนรวม</p><p>32 + 95 × (0.10 + 0.28) = 32 + 36 = 68 องศา</p><p>ซิลิโคนแห้งและฝุ่น 60%: 32 + 95 × (0.32 + 0.48) = 108 องศา เครื่องดับ</p>
  <div class="danger"><b>ระวัง</b> ไอโซโพรพิลติดไฟง่าย ใช้ในที่อากาศถ่ายเท ห้ามใกล้เปลวไฟ และห้ามเป่าฝุ่นด้วยปาก น้ำลายทำให้วงจรลัด</div>`,
  steps: [
    { title: 'ก่อนทำความสะอาด', text: 'ฝุ่น 60% ซิลิโคนแห้ง ร้อนจนเครื่องดับ', set: { ...N, dust: 60, paste: 'old' }, focus: 'fins' },
    { title: 'เป่าฝุ่น', text: 'ล็อกใบพัดไว้ เป่าย้อนทางลม', set: { ...N, paste: 'old' }, focus: 'fan' },
    { title: 'ถอดและเช็ด', text: 'บิดเบา ๆ แล้วยก เช็ดซีพียูและฐานให้เงา', set: { ...N, paste: 'none', lift: 60, press: 0 }, focus: 'base' },
    { title: 'ทาซิลิโคน', text: 'เม็ดถั่วเขียวตรงกลาง', set: { ...N, lift: 60, press: 0 }, focus: 'paste' },
    { title: 'วางและขันไขว้', text: 'แรงกดทำให้ซิลิโคนแผ่เต็มเอง', set: { ...N }, focus: 'screws' }
  ],
  controls: [
    { type: 'seg', key: 'paste', label: 'ซิลิโคน', options: Object.entries(PASTE).map(([k, p]) => [k, p.name]) },
    { type: 'range', key: 'dust', label: 'ฝุ่นที่ครีบ', min: 0, max: 100, step: 5, fmt: v => v + '%' },
    { type: 'range', key: 'press', label: 'ขันสกรู', min: 0, max: 100, step: 10, fmt: v => +v === 100 ? 'แน่นพอดี' : v + '%' },
    { type: 'range', key: 'lift', label: 'ยกชุดระบายความร้อน', min: 0, max: 100, step: 5, fmt: v => v + '%' },
    { type: 'range', key: 'watt', label: 'กำลังที่ซีพียูใช้', min: 35, max: 150, step: 5, fmt: v => v + ' วัตต์' }
  ],
  readout: st => { const q = heat(st), p = PASTE[st.paste]; return { big: [q.off ? 'ดับ' : q.t.toFixed(0) + '°C', 'อุณหภูมิซีพียู'], rows: [['จากครีบและฝุ่น', '+' + q.drop.sink.toFixed(0) + '°C'], ['จากซิลิโคน', '+' + q.drop.paste.toFixed(0) + '°C'], ['ความเร็วซีพียู', q.off ? '—' : q.ghz.toFixed(1) + ' GHz'], ['พื้นที่สัมผัส', p.cover + '%']], note: q.off ? '<b>เกิน 105 องศา</b> เครื่องดับเพื่อป้องกันซีพียูไหม้' : q.slow ? '<b>เกิน 95 องศา</b> ซีพียูลดความเร็วตัวเอง เครื่องจึงช้า' : st.paste === 'much' ? 'มากไปไม่ร้อนขึ้นมาก แต่ล้นเลอะ ซิลิโคนที่ผสมโลหะทำให้ลัดวงจรได้' : 'ค่าที่คำนวณเป็นแบบจำลองอย่างง่าย', warn: q.slow }; },
  quiz: [
    { q: 'ซิลิโคนมีหน้าที่อะไร', c: ['ยึดซีพียูให้ติด', 'อุดช่องอากาศให้ความร้อนผ่านได้ดี', 'กันน้ำ', 'หล่อลื่นพัดลม'], a: 1, why: 'อากาศนำความร้อนได้แย่มาก' },
    { q: 'ควรทาปริมาณเท่าใด', c: ['ทั้งหลอด', 'เม็ดถั่วเขียว', 'ไม่ต้องทา', 'ทาหนาครึ่งเซนติเมตร'], a: 1, why: 'แรงกดจะแผ่ให้บางและทั่ว' },
    { q: 'ทำไมต้องล็อกใบพัดก่อนเป่าลม', c: ['กันหมุนเร็วเกินจนลูกปืนเสีย', 'ให้เสียงเบา', 'ประหยัดลม', 'กันฝุ่นหาย'], a: 0, why: 'ลมแรงปั่นใบเร็วกว่าปกติมาก' },
    { q: 'อากาศ 30 องศา ซีพียู 100 วัตต์ ความต้านทานรวม 0.45 °C/W อุณหภูมิเท่าใด', c: ['45', '55', '75', '130'], a: 2, why: '30 + 100 × 0.45 = 75' },
    { q: 'ใช้อะไรเช็ดซิลิโคนเก่า', c: ['น้ำเปล่า', 'ไอโซโพรพิลแอลกอฮอล์ 90% ขึ้นไป', 'น้ำมันเบนซิน', 'น้ำสบู่'], a: 1, why: 'ระเหยเร็วและไม่ทิ้งคราบ' }
  ]
};
