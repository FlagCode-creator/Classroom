import { THREE, D, add, many, group, mat, clear, box, cyl, ball, poly, slab, rbox, ring, coil, lathe, tube, curve, bolts, dots, glow, paint, clamp, mix, rnd } from '../kit.js';
import { both, ds, metals, makePlug, even, on } from './engine-kit.js';
import { makeDial, ease } from './chassis-kit.js';

const H = Math.PI / 2, R1 = 3, L1 = .008, CLOSED = 216;
/** กระแสขดปฐมภูมิ (แอมแปร์) หลังหน้าทองขาวปิดนาน ms */
export const charge = (ms, volt) => volt / R1 * (1 - Math.exp(-ms / 1000 * R1 / L1));
/** แรงดันที่คอยล์ทำได้และที่หัวเทียนต้องการ (กิโลโวลต์) */
export function spark(st) {
  const volt = st.fault === 'batt' ? 9 : 12.6, dwell = 60000 / st.rpm * CLOSED / 360, i = charge(dwell, volt), raw = i * 6.2;
  const have = st.fault === 'foul' ? raw * .2 : st.fault === 'wire' ? Math.min(raw, 7) : st.fault === 'cond' ? raw * .35 : raw, need = 3 + 10 * st.gap;
  return { volt, dwell, i, have, need, ok: have >= need, leak: st.fault === 'wire' };
}
const FAULTS = {
  foul: '<b>หัวเทียนบอด</b> เขม่าหรือน้ำมันเครื่องเคลือบฉนวน ไฟรั่วลงดินก่อนจะกระโดดข้ามเขี้ยว ทำความสะอาดหรือเปลี่ยน แล้วหาสาเหตุที่ส่วนผสมหนา',
  wire: '<b>สายหัวเทียนรั่ว</b> ฉนวนแตก ไฟกระโดดลงตัวถังแทน ในที่มืดเห็นประกายสีฟ้าตามสาย ห้ามจับสายขณะเครื่องติด',
  batt: '<b>แบตเตอรี่อ่อน</b> กระแสเข้าขดปฐมภูมิน้อย สนามแม่เหล็กอ่อน ไฟแรงสูงจึงตก สังเกตได้ตอนสตาร์ต',
  cond: '<b>คอนเดนเซอร์เสีย</b> กระแสไม่หยุดทันที เกิดประกายที่หน้าทองขาวแทน หน้าทองขาวไหม้เร็วและไฟหัวเทียนอ่อน'
};

function build(root, st) {
  const { steel, brass, black, rubber, copper, alu, cut, hole } = metals(), red = mat(0xc62f22, 'rubber'), blue = mat(0x2f6fd0, 'rubber'), white = mat(0xf4efe4, 'ceramic');
  // แผงฝึกพิมพ์ชื่ออุปกรณ์
  const pan = paint(2048, 1000, (g, w, h) => { g.fillStyle = '#21475c'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 2; for (let i = 0; i < w; i += 50) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } g.strokeStyle = '#ffd58a'; g.lineWidth = 6; g.strokeRect(24, 24, w - 48, h - 48); g.fillStyle = '#fff'; g.font = '700 54px Kanit, sans-serif'; g.fillText('แผงฝึกระบบจุดระเบิด', 70, 104); }).tex, frame = mat(0x16303f, 'powder');
  add(root, box(19.6, 9.6, .3, .1), [frame, frame, frame, frame, mat(0xffffff, 'powder', { map: pan }), frame], { at: [1.4, 2, -1.9], part: 'board' }); for (const x of [-6.8, 9.6]) add(root, box(.6, 1.2, 2.4), frame, { at: [x, -3.1, -1.5], part: 'board' });
  // แบตเตอรี่
  const bt = group(root, { at: [-6, -1.1, -.4], part: 'battery' }); add(bt, rbox(3, 2, 1.7, .12), black); add(bt, box(3.1, .3, 1.8), mat(0x2f3a48, 'plastic'), { at: [0, 1.05, 0] }); add(bt, box(2.5, 1, .02), mat(0xffffff, 'gloss', { map: paint(500, 200, g => { g.fillStyle = '#e8b01c'; g.fillRect(0, 0, 500, 200); g.fillStyle = '#1b2029'; g.font = '800 96px Kanit, sans-serif'; g.fillText('12 V', 34, 112); g.font = '600 34px "IBM Plex Sans Thai", sans-serif'; g.fillText('แบตเตอรี่รถยนต์', 36, 168); g.fillStyle = '#c62f22'; g.fillRect(400, 0, 100, 200); }).tex }), { at: [0, -.1, .86] }); many(bt, cyl(.14, .06), mat(0x4a5666), [-1, -.6, -.2, .2, .6, 1].map(x => [x, 1.23, -.35]), { hull: false }); add(bt, cyl(.17, .34), mat(0xaeb4bb, 'steel'), { at: [-1.05, 1.35, .4] }); add(bt, cyl(.17, .34), mat(0xaeb4bb, 'steel'), { at: [1.05, 1.35, .4] }); add(bt, ring(.27, .16, .16), red, { at: [-1.05, 1.36, .4], rot: [H, 0, 0] }); add(bt, ring(.27, .16, .16), mat(0x24262b), { at: [1.05, 1.36, .4], rot: [H, 0, 0] });
  // สวิตช์กุญแจ
  const sw = group(root, { at: [-4.6, 4.1, -1.3], part: 'switch' }); add(sw, cyl(.85, .6), black, { rot: [H, 0, 0] }); add(sw, ring(.72, .3, .12), steel, { at: [0, 0, .33] }); const key = group(sw, { at: [0, 0, .4] }); add(key, box(.12, .4, .5), brass, { at: [0, 0, .1] }); add(key, rbox(.55, .85, .2, .2), mat(0x23272f, 'gloss'), { at: [0, 0, .62], rot: [0, H, 0] });
  // คอยล์ผ่าครึ่ง
  const CX = -.4, cl = group(root, { at: [CX, 0, 0] }), can = mat(0x3565a8, 'paint');
  add(cl, cyl(1.5, 4.6, 1.5, 48, true, H, Math.PI), ds(0x3565a8, 'paint'), { at: [0, 2.6, 0], part: 'case' }); add(cl, cyl(1.42, 4.5, 1.42, 48, true, H, Math.PI), ds(0x8d99a6, 'steel'), { at: [0, 2.6, 0], part: 'case', hull: false }); for (const s of [-1, 1]) add(cl, box(.1, 4.6, .06), cut, { at: [s * 1.46, 2.6, 0], part: 'case' }); add(cl, cyl(1.5, .16), can, { at: [0, .28, 0], part: 'case' });
  add(cl, cyl(1.38, 3.9, 1.38, 40, false, H, Math.PI), mat(0xc9a25c, 'gloss'), { at: [0, 2.4, 0], part: 'oil', hull: false });
  add(cl, lathe([[0, 4.55], [1.55, 4.55], [1.55, 4.95], [1.1, 5.1], [.55, 5.2], [.48, 6.1], [.36, 6.2], [.3, 5.9], [0, 5.9]]), mat(0x1f232a, 'gloss'), { part: 'tower' }); add(cl, ring(1.57, 1.45, .12), steel, { at: [0, 4.6, 0], rot: [H, 0, 0], part: 'case' });
  many(cl, box(.05, 3.9, .6, .008), mat(0x7d8691, 'brushed'), Array.from({ length: 9 }, (_, i) => [(i - 4) * .06, 2.45, 0]), { part: 'core' });
  add(cl, coil(.5, 3.3, 46, .03), mat(0xd9552e, 'gloss'), { at: [0, .8, 0], part: 'second' }); add(cl, coil(1, 3.2, 15, .085), mat(0xe08a3a, 'steel'), { at: [0, .85, 0], part: 'primary' });
  for (const [x, n] of [[-1, '+'], [1, '−']]) { add(cl, cyl(.11, .5), brass, { at: [x, 5.2, .35], part: 'tower' }); add(cl, cyl(.2, .12, .2, 6), brass, { at: [x, 5.28, .35], part: 'tower' }); add(cl, new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ transparent: true, map: paint(64, 64, g => { g.fillStyle = '#fff'; g.font = '800 60px Kanit, sans-serif'; g.textAlign = 'center'; g.fillText(n, 32, 52); }).tex }), { at: [x * .98, 4.76, 1.25], hull: false, part: 'tower' }); }
  // เส้นแรงแม่เหล็ก
  const fm = new THREE.MeshBasicMaterial({ color: 0x5fd0ff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  for (const s of [-1, 1]) for (const k of [.75, 1.25, 1.8]) { const pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2; pts.push([s * (k * .62 + .12 + k * .62 * Math.cos(a)), 2.45 + (1.9 + k * .35) * Math.sin(a), .75]); } const m = add(cl, tube(curve(pts), .028, 64), fm, { hull: false }); m.raycast = () => {}; }
  // ชุดหน้าทองขาว: ลูกเบี้ยว แขน และหน้าสัมผัส
  const px = 3.9, py = .4, pg = group(root, { at: [px, py, -.9], part: 'points' }); add(pg, cyl(1.75, .16), mat(0xa9b2bc, 'turned'), { rot: [H, 0, 0] }); bolts(pg, [30, 150, 270].map(a => [1.5 * Math.cos(a * D), 1.5 * Math.sin(a * D), .08, H]), .1);
  const cm = group(pg, { at: [-.35, -.35, .34], part: 'cam' }), cs = new THREE.Shape(); for (let i = 0; i < 120; i++) { const a = i * 3, k = .46 + .16 * clamp(Math.min((a - CLOSED) / 14, (360 - a) / 14)); cs[i ? 'lineTo' : 'moveTo'](k * Math.cos(a * D), k * Math.sin(a * D)); } add(cm, slab(cs, .4, .2), mat(0xdfe4e8, 'steel')); add(cm, cyl(.17, .8), steel, { rot: [H, 0, 0] }); add(cm, box(.05, .3, .03), mat(0xd8402c), { at: [.2, 0, .22], rot: [0, 0, H], hull: false });
  const arm = group(pg, { at: [1.05, -.75, .36] }); add(arm, cyl(.15, .5), brass, { rot: [H, 0, 0] }); add(arm, slab(poly([[-.12, 0], [.12, 0], [.1, 1.75], [-.1, 1.75]]), .16, .08), mat(0xc9a86a, 'steel')); add(arm, slab(poly([[-.1, .28], [-.1, .56], [-.86, .46], [-.86, .38]]), .2, .1), mat(0x8a3b1e, 'wood')); add(arm, cyl(.13, .1), mat(0xf1f3f5, 'steel'), { at: [.14, 1.6, 0], rot: [0, 0, H] });
  add(pg, box(.22, .56, .34), alu, { at: [1.45, .85, .36] }); add(pg, cyl(.13, .1), mat(0xf1f3f5, 'steel'), { at: [1.3, .85, .36], rot: [0, 0, H] });
  const cd = group(root, { at: [3.1, 2.75, -1], part: 'cond' }); add(cd, cyl(.34, 1.3), mat(0xcfd4da, 'brushed'), { rot: [0, 0, H] }); add(cd, box(.24, .5, .1), steel, { at: [0, -.4, 0] });
  // หัวเทียนจริง ขันอยู่กับฝาสูบ และภาพขยายเขี้ยว
  const X = 7.35, pl = makePlug(root, { at: [X, -1.35, 0], k: 1.75, boot: false }); for (const s of [-1, 1]) add(root, slab(poly([[s * .27, -.95], [s * .27, .25], [s * 1.5, .25], [s * 1.5, -1.6], [s * .9, -1.15]].map(([a, b]) => [X + a, b])), 1.3, .05), [cut, alu], { part: 'head' });
  add(root, lathe([[.05, 0], [.3, 0], [.33, .2], [.27, .3], [.33, .42], [.27, .54], [.3, .7], [.24, 1.1], [.17, 1.3], [0, 1.3]]), rubber, { at: [X, 2.55, 0], part: 'lead' });
  const zx = 9.9, zy = 3.6, zg = group(root, { at: [zx, zy, -.2], part: 'gap' }); add(zg, cyl(1.42, .16), mat(0x10202a, 'powder'), { rot: [H, 0, 0], at: [0, 0, -.1] }); add(zg, new THREE.TorusGeometry(1.42, .1, 12, 48), mat(0xffd58a, 'steel'));
  add(zg, cyl(.5, .55), white, { at: [0, .98, .3] }); add(zg, cyl(.26, .8), mat(0xe9d9b0, 'steel'), { at: [0, .42, .3] }); const gnd = group(zg); add(gnd, box(1.15, .2, .42), steel, { at: [.28, -.1, .3] }); add(gnd, box(.2, 1.35, .42), steel, { at: [.8, .5, .3] });
  add(root, tube(curve([[X + .3, -1.2, .3], [8.7, -.6, .4], [9.3, 2.3, .1]]), .025), mat(0xffd58a), { part: 'gap', hull: false });
  // สายไฟ
  const W = { a: [[-7.05, .35, 0], [-7.1, 2.2, -.8], [-6.4, 4, -1.4], [-5.4, 4.1, -1.4]], b: [[-3.8, 4.1, -1.4], [-2.7, 4.4, -1.1], [-2.2, 5.6, -.2], [CX - 1, 5.45, .35]], c: [[CX + 1, 5.45, .35], [1.7, 5.6, 0], [2.6, 4.6, -1], [4.7, 3.6, -1.2], [5.3, 2.4, -.8], [4.95, 1.3, -.5]], e: [[4, -1.3, -.8], [3, -2.1, -.9], [0, -2.2, -1], [-3.6, -2, -.6], [-4.1, -.6, -.2], [-4.95, .35, 0]], hv: [[CX, 6.1, 0], [.2, 7, .1], [2.6, 7.2, .1], [5.6, 6.6, .1], [7.1, 5.4, 0], [X, 3.7, 0]] };
  for (const [k, m, r, p] of [['a', red, .07, 'low'], ['b', red, .07, 'low'], ['c', blue, .07, 'low'], ['e', black, .08, 'low'], ['hv', mat(0xc9481f, 'rubber'), .17, 'lead']]) add(root, tube(curve(W[k]), r, 60), m, { part: p }); add(root, tube(curve([[3.75, 2.75, -1], [4.4, 2.9, -1.1], [5.1, 2.6, -.9]]), .05), blue, { part: 'cond' });
  const smooth = p => even(curve(p).getPoints(40).map(v => v.toArray())), turns = Array.from({ length: 90 }, (_, i) => { const q = 1 - i / 89, a = q * 15 * Math.PI * 2; return [CX + Math.cos(a), .85 + 3.2 * q, Math.sin(a)]; }), loop = [...smooth(W.a), ...smooth(W.b), ...even(turns, 160), ...smooth(W.c), ...smooth(W.e)], hv = smooth(W.hv);
  const cur = dots(root, 60, .1, 0xffe14d), hi = dots(root, 18, .13, 0x9fe0ff), arc = dots(root, 26, .05, 0xe8f7ff), flash = glow(0x9fd8ff), tiny = glow(0xbfe6ff), bad = glow(0x7fc8ff); flash.position.set(zx, zy - .1, .5); tiny.position.set(X, -1.25, .3); root.add(flash, tiny, bad);
  const dial = makeDial(root, { at: [2.6, -2.75, 1.1], k: 1.1, title: 'ไฟแรงสูง|กิโลโวลต์', lo: 0, hi: 30, marks: [0, 10, 20, 30], bands: [[0, 11, '#c98a1c'], [11, 30, '#4fb4e8']] });
  let a = 20, fire = 0, t = 0, kv = 0, rand = rnd(7), gp = st.gap;
  return {
    update(dt) {
      const s = spark(st), run = st.playing ? dt : 0, was = a; t += run; a += run * (150 + st.rpm * .06); gp = ease(gp, st.gap, dt);
      if (was < CLOSED && a >= CLOSED) { fire = 1; kv = Math.min(s.have, s.ok ? s.need : s.have); } a %= 360;
      fire = Math.max(0, fire - run * 3.2); kv *= run ? Math.exp(-run * 1.6) : 1; dial(kv);
      const open = a >= CLOSED, lift = open ? clamp(Math.min((a - CLOSED) / 14, (360 - a) / 14)) : 0, i = open ? 0 : clamp(charge(a / CLOSED * s.dwell, s.volt) / 4.2);
      cm.rotation.z = (180 - a) * D; arm.rotation.z = lift * .085 - .01; key.rotation.z = -.7; fm.opacity = i * .85; gnd.position.y = -.02 - (gp - .4) * .35;
      cur.set(k => [...on(loop, k / 60 + t * .09), open ? 0 : .35 + i * .8]);
      const good = fire > .25 && s.ok; hi.set(k => [...on(hv, k / 18 + t * 1.6), fire > .25 && !s.leak ? (s.ok ? 1 : .4) : 0]);
      const top = .02, bot = gnd.position.y; arc.set(k => { const q = k / 25; return [zx + (rand() - .5) * .16, zy + mix(top, bot, q), .34 + (rand() - .5) * .1, good ? 1.2 : 0]; });
      flash.scale.setScalar(good ? 1.6 + rand() * .7 : .001); tiny.scale.setScalar(good ? 1 + rand() * .4 : .001);
      const lk = fire > .25 && (s.leak || st.fault === 'cond'); if (s.leak) bad.position.set(5.6, 6.35, .4); else bad.position.set(px + 1.22, py + .85, -.2); bad.scale.setScalar(lk ? .9 + rand() * .5 : .001);
    }
  };
}

const N = { rpm: 1500, gap: .8, fault: 'none' };
export default {
  id: 'coil', title: 'คอยล์และหัวเทียน', en: 'Ignition coil and spark plug',
  view: { from: [1, 4.4, 30], at: [1.6, 1.9, 0], size: [20.6, 12.6], turn: 60 },
  state: { ...N },
  build,
  live: st => { const s = spark(st); return `<b>${s.ok ? 'ไฟกระโดดข้ามเขี้ยว' : 'ไฟไม่กระโดด'}</b><span>คอยล์ทำได้ ${s.have.toFixed(0)} ต้องการ ${s.need.toFixed(0)} กิโลโวลต์</span>`; },
  parts: [
    { id: 'battery', key: 1, name: 'แบตเตอรี่', en: 'Battery', at: [-.9, .3, .9], text: 'ให้ไฟ 12 โวลต์ ซึ่งน้อยเกินกว่าจะกระโดดข้ามเขี้ยวหัวเทียนได้ ต้องให้คอยล์แปลงก่อน' },
    { id: 'switch', key: 1, name: 'สวิตช์กุญแจ', en: 'Ignition switch', at: [-.5, .5, .4], text: 'บิดเปิดแล้วไฟจึงไปถึงคอยล์ บิดทิ้งไว้โดยไม่ติดเครื่องนาน ๆ คอยล์ร้อนได้' },
    { id: 'primary', key: 1, name: 'ขดปฐมภูมิ', en: 'Primary winding', at: [-.95, 1.1, .3], text: 'ลวดเส้นใหญ่ไม่กี่ร้อยรอบ กระแสไหลผ่านแล้วเกิดสนามแม่เหล็ก' },
    { id: 'second', key: 1, name: 'ขดทุติยภูมิ', en: 'Secondary winding', at: [.45, 2.7, .2], text: 'ลวดเส้นเล็กมากหลายหมื่นรอบ มากกว่าขดปฐมภูมิราว 100 เท่า จึงได้แรงดันสูงระดับหมื่นโวลต์' },
    { id: 'core', name: 'แกนเหล็ก', en: 'Laminated core', text: 'แผ่นเหล็กบางซ้อนกัน รวมสนามแม่เหล็กให้เข้มและลดความร้อน' },
    { id: 'oil', name: 'น้ำมันฉนวน', en: 'Insulating oil', text: 'กันไฟรั่วและระบายความร้อน คอยล์รุ่นใหม่ใช้เรซินแทน' },
    { id: 'tower', key: 1, name: 'ขั้วคอยล์', en: 'Coil terminals', at: [.4, 5.8, .3], text: 'ขั้วเล็กสองข้างคือไฟ 12 โวลต์ ขั้วกลางคือไฟแรงสูง' },
    { id: 'case', name: 'ตัวถังคอยล์', en: 'Coil case', text: 'ในโมเดลผ่าครึ่งให้เห็นขดลวด ของจริงปิดสนิทและซ่อมไม่ได้ เสียแล้วเปลี่ยนทั้งลูก' },
    { id: 'points', key: 1, name: 'หน้าทองขาว', en: 'Contact points', at: [1.4, 1.1, .4], text: 'สวิตช์ที่เปิดปิดตามลูกเบี้ยว จังหวะที่เปิดคือจังหวะที่เกิดประกายไฟ รถรุ่นใหม่ใช้ทรานซิสเตอร์แทน' },
    { id: 'cam', key: 1, name: 'ลูกเบี้ยวจุดระเบิด', short: 'ลูกเบี้ยว', en: 'Breaker cam', at: [-.3, -.3, .3], text: 'หมุนตามเครื่องยนต์ นูนมาถึงแล้วดันแขนให้หน้าทองขาวเปิด' },
    { id: 'cond', key: 1, name: 'คอนเดนเซอร์', en: 'Condenser', at: [-.4, .3, .2], text: 'รับกระแสช่วงที่หน้าทองขาวเปิด กระแสจึงหยุดทันทีและหน้าสัมผัสไม่ไหม้' },
    { id: 'lead', key: 1, name: 'สายหัวเทียน', en: 'Spark plug lead', at: [5.6, 6.7, .2], text: 'ฉนวนหนาเพราะไฟแรงดันสูงมาก แตกลายงาแล้วไฟรั่วได้ โดยเฉพาะวันฝนตก' },
    { id: 'plug', key: 1, name: 'หัวเทียน', en: 'Spark plug', at: [.15, 1.8, .1], text: 'ส่งไฟผ่านแกนกลางในกระเบื้องไปโผล่ในห้องเผาไหม้' },
    { id: 'gap', key: 1, name: 'เขี้ยวหัวเทียน (ขยาย)', short: 'เขี้ยวหัวเทียน', en: 'Electrode gap', at: [1, 1, .2], text: 'ช่องที่ไฟกระโดดข้าม วัดด้วยฟิลเลอร์เกจ มักอยู่ที่ 0.6–1.1 มม. ตามคู่มือรถ' },
    { id: 'head', name: 'ฝาสูบ', en: 'Cylinder head', text: 'เกลียวหัวเทียนต่อกับฝาสูบ ไฟจึงกลับลงดินครบวงจร' },
    { id: 'low', name: 'สายไฟแรงต่ำ', en: 'Low-voltage wiring', text: 'แดงมาจากแบตเตอรี่ น้ำเงินไปหน้าทองขาว ดำคือสายดิน' },
    { id: 'gauge', name: 'มิเตอร์แรงดันสูง', en: 'High-voltage meter', text: 'ค่าพุ่งขึ้นตอนหน้าทองขาวเปิด ของจริงต้องใช้ออสซิลโลสโคปกับหัววัดเฉพาะ' },
    { id: 'board', name: 'แผงฝึก', en: 'Training board', text: 'แยกอุปกรณ์ออกมาให้เห็นวงจรครบ ในรถจริงติดกระจายอยู่ตามเครื่องยนต์' }
  ],
  overview: `<p class="lead">แบตเตอรี่มีแค่ 12 โวลต์ แต่ไฟต้องแรงเกินหมื่นโวลต์จึงกระโดดข้ามเขี้ยวหัวเทียนได้ คอยล์คือตัวเปลี่ยนไฟต่ำให้เป็นไฟสูง</p>
  <h3>เก็บแล้วปล่อย</h3><ol><li>หน้าทองขาวปิด กระแสไหลผ่านขดปฐมภูมิ เกิดสนามแม่เหล็ก</li><li>หน้าทองขาวเปิด กระแสหยุดทันที สนามยุบเร็วมาก</li><li>สนามที่ยุบตัดผ่านลวดหลายหมื่นรอบ เกิดไฟแรงสูง</li><li>ไฟกระโดดข้ามเขี้ยว จุดส่วนผสม</li></ol>
  <p><b>จำให้แม่น:</b> ไฟเกิดตอนหน้าทองขาว <b>เปิด</b> ไม่ใช่ตอนปิด</p>
  <h3>อ่านสีหัวเทียน</h3><table><thead><tr><th>สีที่ปลาย</th><th>ความหมาย</th></tr></thead><tbody><tr><td>น้ำตาลอ่อน</td><td>ปกติ</td></tr><tr><td>ดำแห้ง</td><td>ส่วนผสมหนา</td></tr><tr><td>ดำเปียกน้ำมันเครื่อง</td><td>แหวนหรือซีลวาล์วสึก</td></tr><tr><td>ขาวซีด</td><td>ร้อนเกินหรือส่วนผสมบาง</td></tr></tbody></table>
  <div class="danger"><b>อันตราย ไฟแรงสูง</b> ห้ามจับสายหัวเทียนหรือคอยล์ขณะเครื่องติด ผู้ใช้เครื่องกระตุ้นหัวใจห้ามเข้าใกล้ ปิดสวิตช์และถอดขั้วลบก่อนถอดอุปกรณ์ และห้ามลองประกายไฟใกล้ไอน้ำมัน</div>`,
  steps: [
    { title: 'หน้าทองขาวปิด', text: 'กระแสไหลจากแบตเตอรี่ผ่านสวิตช์ ขดปฐมภูมิ และหน้าทองขาวลงดิน เห็นเป็นจุดสีเหลืองวิ่งรอบวงจร', set: { ...N }, focus: 'points' },
    { title: 'สนามแม่เหล็กโตขึ้น', text: 'กระแสไม่ได้ขึ้นเต็มทันที ต้องใช้เวลาไม่กี่มิลลิวินาที เส้นสีฟ้าเข้มขึ้นตามกระแส', set: { ...N }, focus: 'primary' },
    { title: 'หน้าทองขาวเปิด สนามยุบ', text: 'ลูกเบี้ยวดันแขนให้เปิด กระแสหยุด สนามยุบตัดขดทุติยภูมิ แรงดันพุ่งขึ้นหลายพันเท่า', set: { ...N }, focus: 'second' },
    { title: 'ประกายไฟข้ามเขี้ยว', text: 'ไฟวิ่งตามสายไปหัวเทียน กระโดดข้ามช่องที่แคบที่สุด แล้วลงดินผ่านฝาสูบ', set: { ...N }, focus: 'gap' },
    { title: 'เขี้ยวห่างเกินไป', text: 'ช่องกว้างต้องใช้แรงดันสูงขึ้น เมื่อรอบสูงคอยล์มีเวลาชาร์จน้อย ไฟจึงไม่พอ เครื่องสะดุด', set: { rpm: 8000, gap: 1.6, fault: 'none' }, focus: 'plug' }
  ],
  controls: [
    { type: 'range', key: 'rpm', label: 'รอบเครื่อง', min: 500, max: 8000, step: 500, fmt: v => v.toLocaleString() + ' รอบ/นาที' },
    { type: 'range', key: 'gap', label: 'ระยะเขี้ยวหัวเทียน', min: .4, max: 1.6, step: .1, fmt: v => (+v).toFixed(1) + ' มม.' },
    { type: 'seg', key: 'fault', label: 'จำลองอาการเสีย', options: [['none', 'ปกติ'], ['foul', 'หัวเทียนบอด'], ['wire', 'สายรั่ว'], ['batt', 'แบตอ่อน'], ['cond', 'คอนเดนเซอร์เสีย']] }
  ],
  readout: st => {
    const s = spark(st);
    return { big: [s.ok ? 'ไฟแรงพอ' : 'ไฟไม่พอ', s.ok ? 'จุดระเบิดได้' : 'เครื่องสะดุดหรือไม่ติด'], rows: [['เวลาชาร์จต่อครั้ง', s.dwell.toFixed(1) + ' มิลลิวินาที'], ['กระแสขดปฐมภูมิ', s.i.toFixed(1) + ' แอมแปร์'], ['แรงดันที่ไปถึงหัวเทียน', s.have.toFixed(1) + ' กิโลโวลต์'], ['แรงดันที่เขี้ยวต้องการ', s.need.toFixed(1) + ' กิโลโวลต์']],
      note: FAULTS[st.fault] || (s.ok ? 'คอยล์จ่ายเท่าที่เขี้ยวต้องการ ส่วนที่เหลือเป็นกำลังสำรอง ภาพช้ากว่าของจริงมาก ตัวเลขเป็นค่าตัวอย่าง' : 'เขี้ยวห่างเกินไปสำหรับรอบนี้ ปรับเขี้ยวให้ตรงตามคู่มือ'), warn: !s.ok };
  },
  quiz: [
    { q: 'ประกายไฟที่หัวเทียนเกิดตอนใด', c: ['หน้าทองขาวเพิ่งปิด', 'หน้าทองขาวเปิด', 'บิดกุญแจ', 'เหยียบเบรก'], a: 1, why: 'กระแสหยุด สนามแม่เหล็กยุบ จึงเกิดไฟแรงสูง' },
    { q: 'ขดลวดใดมีจำนวนรอบมากกว่า', c: ['ปฐมภูมิ', 'ทุติยภูมิ', 'เท่ากัน', 'ไม่มีขดลวด'], a: 1, why: 'จำนวนรอบมากกว่าราว 100 เท่า แรงดันจึงสูงขึ้นมาก' },
    { q: 'เขี้ยวหัวเทียนห่างเกินไปมีผลอย่างไร', c: ['ใช้แรงดันน้อยลง', 'ต้องใช้แรงดันสูงขึ้น ไฟอาจไม่กระโดด', 'ประหยัดน้ำมัน', 'ไม่มีผล'], a: 1, why: 'ช่องยิ่งกว้าง ยิ่งต้องใช้แรงดันมากในการข้าม' },
    { q: 'ปลายหัวเทียนดำแห้งบอกอะไร', c: ['ปกติดี', 'ส่วนผสมหนาเกินไป', 'น้ำมันหมด', 'แบตเตอรี่ใหม่'], a: 1, why: 'น้ำมันเผาไหม้ไม่หมด เหลือเป็นเขม่า' },
    { q: 'ข้อใดปลอดภัยที่สุดเมื่อจะถอดสายหัวเทียน', c: ['ดึงขณะเครื่องติด', 'ดับเครื่อง ปิดสวิตช์ รอเย็น แล้วจับที่ปลั๊กยาง', 'ดึงที่ตัวสายแรง ๆ', 'ใช้มือเปียก'], a: 1, why: 'ไฟแรงสูงทำให้สะดุ้งและบาดเจ็บได้ ดึงที่ตัวสายทำให้สายขาดใน' }
  ]
};
