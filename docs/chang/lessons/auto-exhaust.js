import { THREE, D, add, many, group, mat, clear, box, cyl, ball, poly, slab, rbox, ring, lathe, curve, tube, trough, bolts, dots, paint, clamp, mix } from '../kit.js';
import { ds, metals } from './engine-kit.js';
import { ease } from './chassis-kit.js';
import { half, stream, screen, ink } from './show-kit.js';

const H = Math.PI / 2, RAW = { ok: [8000, 1500, 2200], rich: [32000, 3200, 900], lean: [2500, 1100, 3800] };
/** ไอเสียก่อนและหลังแคต (ppm): [CO, HC, NOx]; eff = ประสิทธิภาพแต่ละตัว back = แรงดันย้อน (กิโลปาสกาล) */
export function clean(st) {
  const hot = clamp((st.temp - 180) / 170), dead = { none: 1, melt: .15, gut: 0, leak: 1 }[st.fault], win = { ok: [.97, .96, .95], rich: [.35, .4, .97], lean: [.98, .97, .1] }[st.mix], eff = win.map(e => e * hot * dead), raw = RAW[st.mix];
  return { raw, eff, out: raw.map((v, i) => v * (1 - eff[i])), back: { none: 9, melt: 62, gut: 4, leak: 7 }[st.fault] * (st.rpm / 3000) ** 1.6, hot, noise: st.fault === 'leak' ? 104 : 74 + st.rpm / 600 };
}
const NAME = ['คาร์บอนมอนอกไซด์', 'น้ำมันเผาไม่หมด', 'ไนโตรเจนออกไซด์'], COL = ['#ff7a5a', '#f0b83a', '#b98cf0'];
const FAULTS = { melt: '<b>แคตละลายอุดตัน</b> มักเกิดจากหัวเทียนไม่จุด น้ำมันที่ยังไม่เผาไหม้ไปไหม้ในแคต รถอืดเหมือนมีคนดึง ไอเสียดันกลับ แก้ต้นเหตุก่อนเปลี่ยนแคต', gut: '<b>ถอดไส้แคตออก</b> มลพิษออกเต็มที่ ไม่ผ่านตรวจสภาพ และผิดกฎหมาย', leak: '<b>ท่อไอเสียรั่ว</b> เสียงดังและแก๊สพิษเข้าห้องโดยสารได้ คาร์บอนมอนอกไซด์ไม่มีกลิ่น ซ่อมทันที' };

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu, cut, hole } = metals(), pipe = ds(0x9b9088, 'turned'), shellM = ds(0xb4b0aa, 'turned'), lip = ds(0xe3e7eb, 'cut'), Y = 0, tubeIn = ds(0x6b6058, 'cast');
  // เฮดเดอร์สี่ท่อ
  const hd = group(root, { part: 'manifold' }); add(hd, rbox(.4, 6.2, 1.7, .1), forged, { at: [-10.6, 1.4, -.6] }); const ys = [3.8, 2.2, .6, -1], runs = ys.map(y => curve([[-10.5, y, -.6], [-9.4, y, -.6], [-8, mix(y, .3, .55), -.5], [-7, .1 + (y - 1.4) * .1, -.4], [-6.2, Y, -.3]])); runs.forEach((c, i) => { add(hd, tube(c, .42, 50), mat(0x8d7a6c, 'turned')); bolts(hd, [[-10.3, ys[i] + .62, -.1, 0, 0, -H], [-10.3, ys[i] - .62, -.1, 0, 0, -H]], .13); add(hd, cyl(.6, .12), forged, { at: [-10.35, ys[i], -.6], rot: [0, 0, H] }); });
  add(root, trough([[-6.3, Y], [-5.9, Y], [-4.4, Y]], [.62, .6, .6], .1), [tubeIn, pipe, lip], { part: 'down' }); add(root, trough([[-4.5, Y], [-4.3, Y]], .7, .4), [pipe, pipe, lip], { part: 'down' }); bolts(root, [[-4.25, Y + 1, -.3, 0, 0, -H], [-4.25, Y - 1, -.3, 0, 0, -H]], .13, { part: 'down' });
  const sensor = (x, c) => { const g = group(root, { at: [x, .55, -.05], part: 'o2' }); add(g, cyl(.16, .7), mat(0xc9b37a, 'steel'), { at: [0, .05, 0] }); add(g, cyl(.28, .3, .28, 6), steel, { at: [0, .5, 0] }); add(g, cyl(.2, .8), steel, { at: [0, 1.05, 0] }); add(g, cyl(.15, .4), black, { at: [0, 1.6, 0] }); add(root, tube(curve([[x, 2.3, -.05], [x + .2, 3, -.2], [x + .9, 3.5, -.8], [x + 1.6, 3.6, -1.6]]), .07), mat(c, 'gloss'), { part: 'o2' }); }; sensor(-5.2, 0x3f86cf); sensor(1.2, 0x35a56b);
  // แคตตาไลติก ผ่าครึ่งเห็นรังผึ้ง
  const cat = group(root, { at: [-1.7, Y, 0], rot: [0, 0, -H], part: 'cat' }); half(cat, [[.6, -2.6], [.72, -2.6], [1.62, -1.75], [1.62, 1.75], [.72, 2.6], [.6, 2.6], [1.5, 1.7], [1.5, -1.7]], shellM);
  const comb = paint(512, 512, (g, w, h) => { g.fillStyle = '#d8c7a4'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a3f30'; for (let i = 0; i < 16; i++) g.fillRect(i * 32 + 5, 0, 22, h); g.fillStyle = 'rgba(216,199,164,.55)'; for (let j = 0; j < 9; j++) g.fillRect(0, j * 57, w, 3); }).tex, face = paint(512, 512, (g, w, h) => { g.fillStyle = '#d8c7a4'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a3f30'; for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) g.fillRect(i * 25.6 + 4, j * 25.6 + 4, 18, 18); }).tex, mc = mat(0xffffff, 'paper', { map: comb }), mf = mat(0xffffff, 'paper', { map: face, side: THREE.DoubleSide }), bricks = [];
  for (const y of [-.86, .86]) { const b = group(cat, { at: [0, y, 0], part: 'brick' }); add(b, new THREE.CylinderGeometry(1.46, 1.46, 1.5, 48, 1, true, H, Math.PI), ds(0xcdbb96, 'paper')); add(b, new THREE.PlaneGeometry(2.92, 1.5), mc, { at: [0, 0, .005], hull: false }); for (const s of [-1, 1]) add(b, new THREE.CircleGeometry(1.46, 40, Math.PI, Math.PI), mf, { at: [0, s * .75, 0], rot: [H, 0, 0], hull: false }); bricks.push(b); }
  const melt = group(cat, { part: 'brick' }); for (let i = 0; i < 22; i++) add(melt, ball(.22 + (i * 7 % 5) * .06, 12), mat(0x5a4636, 'cast'), { at: [((i * .618) % 1 - .5) * 2.4, -1.2 + (i * .377 % 1) * 1.6, -.15 - (i % 3) * .25] }); const heat = clear(0xff5a1a, .3); add(cat, new THREE.PlaneGeometry(2.9, 3.3), heat, { at: [0, 0, .02], hull: false });
  add(root, slab(poly([[-3.5, 1.72], [.1, 1.72], [.5, 1.85], [.1, 1.98], [-3.5, 1.98], [-3.9, 1.85]]), 1.6, -.1), mat(0xc3cad1, 'steel'), { part: 'shield' });
  // ท่อกลางและหม้อพัก
  add(root, trough([[.8, Y], [3.6, Y]], .5, .1), [tubeIn, pipe, lip], { part: 'mid' }); add(root, trough([[2.1, Y], [2.3, Y], [2.5, Y], [2.7, Y], [2.9, Y]], [.62, .7, .62, .7, .62], .08), both(0xb9c1ca), { part: 'mid' }); function both(c) { const m = ds(c, 'steel'); return [m, m, lip]; }
  const mf2 = group(root, { at: [6.3, Y, 0], rot: [0, 0, -H], part: 'muffler' }); half(mf2, [[.5, -2.9], [1.75, -2.9], [1.9, -2.7], [1.9, 2.7], [1.75, 2.9], [.5, 2.9], [.5, 2.78], [1.7, 2.78], [1.78, 2.6], [1.78, -2.6], [1.7, -2.78], [.5, -2.78]], shellM); for (const y of [-.9, 1.1]) half(mf2, [[0, y - .05], [1.78, y - .05], [1.78, y + .05], [0, y + .05]], ds(0xaab2bb, 'steel'), { part: 'baffle' });
  const pt = (x0, x1, y) => { add(root, trough([[x0, y], [x1, y]], .4, .08), [tubeIn, pipe, lip], { part: 'perf' }); const n = Math.round((x1 - x0) / .3); many(root, cyl(.055, .06), hole, Array.from({ length: n * 3 }, (_, i) => { const a = (i % 3 + .7) / 3.4 * Math.PI; return [x0 + .15 + (i / 3 | 0) * .3, y + Math.cos(a) * .4, -Math.sin(a) * .4, a, 0, 0]; }), { hull: false, part: 'perf' }); }; pt(3.4, 7.2, .75); pt(5.6, 9.2, -.75); add(root, trough([[3.2, .05], [3.5, .75]], [.5, .42], .08), [tubeIn, pipe, lip], { part: 'perf' });
  add(root, trough([[9.2, -.75], [9.8, -.7], [10.6, -.45], [11.8, -.4]], .42, .1), [tubeIn, ds(0xd8dde2, 'steel'), lip], { part: 'tail' }); for (const x of [2.9, 8.6]) { add(root, tube(curve([[x - .35, 2.6, -.8], [x - .35, 3.2, -.8], [x, 3.5, -.8], [x + .35, 3.2, -.8], [x + .35, 2.6, -.8], [x, 2.3, -.8], [x - .35, 2.6, -.8]]), .13), rubber, { part: 'hanger' }); add(root, cyl(.07, 1.4), steel, { at: [x, x > 5 ? 2 : 1.4, -.8], part: 'hanger' }); }
  const crack = add(root, slab(poly([[1.35, .12], [1.55, .3], [1.6, .08], [1.8, .22], [1.75, -.05], [1.95, -.2], [1.6, -.12], [1.5, -.3], [1.45, -.05]]), .04, -.45), hole, { hull: false, part: 'mid' });
  // จอเทียบก่อนและหลัง
  const scr = screen(root, { at: [-1.4, 6.9, -2.4], w: 9, h: 4.1, px: 130, draw: (g, w, h) => { const d = clean(st); g.fillStyle = '#16222e'; g.fillRect(0, 0, w, h); ink(g, 'ก่อนแคต', 560, 56, 36, '#c3ccd6', 'center'); ink(g, 'หลังแคต', 970, 56, 36, '#8ff0b8', 'center'); NAME.forEach((n, i) => { const y = 92 + i * 145; ink(g, n, 30, y + 74, 36, COL[i]); for (const [x, v] of [[390, d.raw[i]], [810, d.out[i]]]) { g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x, y + 60, 330, 26); g.fillStyle = COL[i]; g.fillRect(x, y + 60, 330 * Math.min(1, v / [32000, 3200, 3800][i]), 26); ink(g, Math.round(v).toLocaleString() + ' ppm', x + 330, y + 46, 34, '#fff', 'right'); } }); } });
  add(root, cyl(.09, 5), steel, { at: [-5, 3, -2.6], part: 'screen' });
  // อนุภาคแก๊ส
  const heads = runs.map(c => stream(root, c.getPoints(24).map(v => [v.x, v.y, v.z + .48]), 5, .09, 0xff8a3a)), CO = COL.map(c => new THREE.Color(c)), good = new THREE.Color(0x58c98a), gas = Array.from({ length: 3 }, (_, i) => [dots(root, 16, .1, CO[i]), dots(root, 16, .1, 0x58c98a), dots(root, 16, .1, CO[i])]), leakD = dots(root, 12, .1, 0x8a6a5a); let t = 0, h = 0, last = '';
  const route = u => u < .72 ? [mix(-6, 3.4, u / .72), 0] : u < .82 ? [mix(3.4, 7.4, (u - .72) / .1), .75] : u < .86 ? [mix(7.4, 7.9, (u - .82) / .04), mix(.75, -.75, (u - .82) / .04)] : u < .9 ? [mix(7.9, 5.9, (u - .86) / .04), -.75] : [mix(5.9, 11.8, (u - .9) / .1), mix(-.75, -.4, (u - .9) / .1)];
  return {
    update(dt) {
      const d = clean(st), run = st.playing ? dt : 0; t += run * (.05 + st.rpm / 30000) * (st.fault === 'melt' ? .5 : 1); h = ease(h, st.temp, dt, 3); heat.opacity = clamp((h - 220) / 500) * .55; bricks.forEach((b, i) => { b.visible = st.fault !== 'gut' && !(st.fault === 'melt' && i === 0); }); melt.visible = st.fault === 'melt'; crack.visible = st.fault === 'leak'; heads.forEach((f, i) => f(t * 3 + i * .1, 1));
      gas.forEach(([a, b, c], k) => { const at = i => { const u = ((i / 16 + k / 48 + t) % 1 + 1) % 1, [x, y] = route(u), w = x > -3.3 && x < 0 ? 1.1 : .38; return [x, y + ((i * .618 + k * .33) % 1 - .5) * 2 * w, -.12, x]; }, bad = i => (i * .37 + k * .21) % 1 >= d.eff[k]; a.set(i => { const p = at(i); p[3] = p[3] < -1.7 ? 1 : 0; return p; }); b.set(i => { const p = at(i); p[3] = p[3] >= -1.7 && !bad(i) ? 1 : 0; return p; }); c.set(i => { const p = at(i); p[3] = p[3] >= -1.7 && bad(i) ? 1 : 0; return p; }); });
      leakD.set(i => { const u = (i / 12 + t * 4) % 1; return [1.65 + (i % 4 - 1.5) * .3 * u, .2 + u * 2.2, .1, st.fault === 'leak' ? 1.4 - u : 0]; });
      const now = [st.temp, st.mix, st.fault].join(); if (now !== last) { last = now; scr(); }
    }
  };
}

const N = { temp: 450, mix: 'ok', rpm: 2500, fault: 'none' };
export default {
  id: 'exhaust', title: 'ระบบไอเสียและแคตตาไลติก', en: 'Exhaust and catalytic converter',
  view: { from: [2, 7, 33], at: [.4, 2.8, -.4], size: [24, 14], turn: 55 },
  state: { ...N }, build,
  live: st => { const d = clean(st); return `<b>ฟอกไอเสียได้ ${(d.eff.reduce((a, b) => a + b) / 3 * 100).toFixed(0)}%</b><span>แคต ${st.temp} °C แรงดันย้อน ${d.back.toFixed(0)} kPa</span>`; },
  parts: [
    { id: 'manifold', key: 1, name: 'ท่อร่วมไอเสีย', en: 'Exhaust manifold', at: [-9.2, 3.3, 0], text: 'รวมไอเสียสี่สูบเป็นท่อเดียว ร้อนได้ราว 700–900 องศา' },
    { id: 'down', name: 'ท่อหน้า', en: 'Down pipe', text: 'ต่อด้วยหน้าแปลนและปะเก็น รั่วแล้วมีเสียงแต้ก ๆ ตอนเครื่องเย็น' },
    { id: 'o2', key: 1, name: 'ออกซิเจนเซนเซอร์', en: 'Oxygen sensor', at: [0, 1.4, .1], text: 'ตัวหน้าบอกกล่องว่าส่วนผสมหนาหรือบาง ตัวหลังตรวจว่าแคตยังทำงาน' },
    { id: 'cat', key: 1, name: 'แคตตาไลติก', en: 'Catalytic converter', at: [1.5, .4, .1], text: 'ห้องเปลี่ยนแก๊สพิษให้เป็นแก๊สที่อันตรายน้อยลง ใช้ความร้อนและโลหะเร่งปฏิกิริยา' },
    { id: 'brick', key: 1, name: 'รังผึ้งเคลือบโลหะ', en: 'Ceramic honeycomb', at: [-.8, .2, .1], text: 'ช่องเล็กนับพัน เคลือบแพลทินัม พัลลาเดียม และโรเดียม กระแทกแรงแล้วแตก' },
    { id: 'shield', key: 1, name: 'แผ่นกันความร้อน', en: 'Heat shield', at: [-.4, 1.9, 0], text: 'กันพื้นรถร้อน ห้ามจอดทับหญ้าแห้ง' },
    { id: 'mid', key: 1, name: 'ท่อกลางและท่ออ่อน', short: 'ท่ออ่อน', en: 'Flex pipe', at: [2.5, .75, .1], text: 'รับการสั่นของเครื่อง ไม่ให้ท่อแตก' },
    { id: 'muffler', key: 1, name: 'หม้อพักไอเสีย', en: 'Muffler', at: [-1.75, 1.6, .1], text: 'ลดเสียงด้วยการให้คลื่นเสียงสะท้อนหักล้างกัน' },
    { id: 'baffle', key: 1, name: 'แผ่นกั้นห้อง', en: 'Baffle', at: [1.3, 1.1, .1], text: 'แบ่งหม้อพักเป็นห้อง แต่ละห้องลดเสียงคนละความถี่' },
    { id: 'perf', key: 1, name: 'ท่อพรุน', en: 'Perforated tube', at: [8, -.4, .1], text: 'ไอเสียซึมผ่านรู เสียงจึงกระจายและเบาลง' },
    { id: 'tail', key: 1, name: 'ปลายท่อ', en: 'Tail pipe', at: [11.2, 0, .1], text: 'หยดน้ำใสตอนเช้าเป็นเรื่องปกติ มาจากการเผาไหม้' },
    { id: 'hanger', key: 1, name: 'ยางแขวนท่อ', en: 'Rubber hanger', at: [2.9, 3.2, -.7], text: 'แขวนท่อให้ขยับได้ ขาดแล้วท่อห้อยกระแทก' },
    { id: 'screen', name: 'จอวัดไอเสีย', en: 'Gas analyser', text: 'เทียบค่าก่อนและหลังแคต หน่วย ppm คือส่วนในล้านส่วน' }
  ],
  overview: `<p class="lead">ระบบไอเสียทำสามอย่าง พาไอเสียออก ฟอกแก๊สพิษ และลดเสียง</p>
  <h3>แคตเปลี่ยนอะไรเป็นอะไร</h3><table><thead><tr><th>เข้า</th><th>ออก</th></tr></thead><tbody><tr><td>คาร์บอนมอนอกไซด์ (CO)</td><td>คาร์บอนไดออกไซด์</td></tr><tr><td>น้ำมันเผาไม่หมด (HC)</td><td>คาร์บอนไดออกไซด์และน้ำ</td></tr><tr><td>ไนโตรเจนออกไซด์ (NOx)</td><td>ไนโตรเจนและออกซิเจน</td></tr></tbody></table>
  <h3>ต้องร้อนและส่วนผสมพอดี</h3><p>แคตเริ่มทำงานราว 250–300 องศา และทำครบทั้งสามอย่างเฉพาะตอนส่วนผสมใกล้ 14.7 : 1</p>
  <p>แคตไม่ได้ลดแก๊สเรือนกระจก คาร์บอนไดออกไซด์ยังออกมาเหมือนเดิม</p>
  <div class="danger"><b>อันตรายถึงชีวิต คาร์บอนมอนอกไซด์</b> ไม่มีสีและไม่มีกลิ่น ห้ามติดเครื่องในห้องปิด ท่อไอเสียร้อนจัด รอให้เย็นก่อนซ่อม และใช้ขาตั้งรับรถทุกครั้งที่มุดใต้ท้อง</div>`,
  steps: [
    { title: 'รวมไอเสีย', text: 'ไอเสียร้อนจากแต่ละสูบไหลมารวมกัน', set: { ...N }, focus: 'manifold' },
    { title: 'เพิ่งสตาร์ต แคตยังเย็น', text: 'แก๊สพิษผ่านไปเกือบหมด ช่วงนี้มลพิษมากที่สุด', set: { ...N, temp: 120 }, focus: 'cat' },
    { title: 'แคตร้อนแล้ว', text: 'จุดสีเขียวคือแก๊สที่ฟอกแล้ว', set: { ...N }, focus: 'brick' },
    { title: 'ลดเสียง', text: 'ไอเสียผ่านท่อพรุนและวกกลับในหม้อพัก', set: { ...N }, focus: 'muffler' },
    { title: 'แคตอุดตัน', text: 'รังผึ้งละลาย ไอเสียออกไม่ทัน เครื่องไม่มีแรง', set: { ...N, fault: 'melt' }, focus: 'brick' }
  ],
  controls: [
    { type: 'range', key: 'temp', label: 'อุณหภูมิแคต', min: 50, max: 800, step: 10, fmt: v => v + ' °C' },
    { type: 'seg', key: 'mix', label: 'ส่วนผสม', options: [['rich', 'หนา'], ['ok', 'พอดี'], ['lean', 'บาง']] },
    { type: 'range', key: 'rpm', label: 'รอบเครื่อง', min: 800, max: 6000, step: 100, fmt: v => (+v).toLocaleString() + ' รอบ/นาที' },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['melt', 'แคตตัน'], ['gut', 'ถอดไส้แคต'], ['leak', 'ท่อรั่ว']] }
  ],
  readout: st => { const d = clean(st); return { big: [d.back.toFixed(0) + ' kPa', d.back > 30 ? 'แรงดันย้อนสูงเกิน' : 'ไอเสียไหลสะดวก'], rows: [...NAME.map((n, i) => [n, (d.eff[i] * 100).toFixed(0) + '% ถูกฟอก']), ['ความดังโดยประมาณ', d.noise.toFixed(0) + ' เดซิเบล']], note: FAULTS[st.fault] || (d.hot < .5 ? 'แคตยังเย็น ปฏิกิริยาแทบไม่เกิด ขับออกไปช้า ๆ ร้อนเร็วกว่าจอดติดเครื่อง' : st.mix !== 'ok' ? `<b>ส่วนผสม${st.mix === 'rich' ? 'หนา' : 'บาง'}</b> แคตฟอกได้ไม่ครบสามชนิด` : 'ตัวเลขเป็นค่าตัวอย่าง ใช้เทียบก่อนและหลังเท่านั้น'), warn: st.fault !== 'none' }; },
  quiz: [
    { q: 'แคตเปลี่ยนคาร์บอนมอนอกไซด์เป็นอะไร', c: ['ออกซิเจน', 'คาร์บอนไดออกไซด์', 'น้ำมัน', 'ไนโตรเจน'], a: 1, why: 'เติมออกซิเจนให้ครบ พิษเฉียบพลันจึงหายไป' },
    { q: 'ช่วงใดรถปล่อยมลพิษมากที่สุด', c: ['เพิ่งสตาร์ต แคตยังเย็น', 'วิ่งทางไกล', 'จอดดับเครื่อง', 'ลงเขา'], a: 0, why: 'แคตต้องร้อนราว 250–300 องศาจึงทำงาน' },
    { q: 'ทำไมห้ามติดเครื่องในโรงรถปิด', c: ['เสียงดัง', 'คาร์บอนมอนอกไซด์สะสมทำให้เสียชีวิต', 'เปลืองน้ำมัน', 'ยางเสื่อม'], a: 1, why: 'แก๊สนี้ไม่มีกลิ่น รู้ตัวเมื่อสายไปแล้ว' },
    { q: 'รถอืด รอบขึ้นช้า ไอเสียออกน้อย ควรสงสัยอะไร', c: ['แคตอุดตัน', 'แตรเสีย', 'ยางใหม่', 'ไฟหน้าขาด'], a: 0, why: 'ไอเสียระบายไม่ทัน อากาศใหม่จึงเข้าได้น้อย' },
    { q: 'หม้อพักลดเสียงด้วยวิธีใด', c: ['อัดไอเสียให้แรงขึ้น', 'ให้คลื่นเสียงสะท้อนหักล้างกัน', 'เติมน้ำ', 'ปิดท่อ'], a: 1, why: 'ท่อพรุนและห้องกั้นทำให้คลื่นเสียงหักล้างและกระจาย' }
  ]
};
