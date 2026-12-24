import { THREE, D, add, many, group, mat, box, cyl, poly, slab, ring, coil, lathe, curve, tube, trough, bolts, dots, glow, paint, clamp, mix } from '../kit.js';
import { ds, metals, sector, makePiston, makeRod, makeCrank, makeBlock, makeHead, makePlug, makeGas, makeValve, gasTone, pose, strokeOf, A, SX, SY, STEM } from './engine-kit.js';
import { ease } from './chassis-kit.js';
import { half, screen, ink } from './show-kit.js';

const H = Math.PI / 2;
/** องศาจุดก่อนศูนย์ตายบนที่เหมาะสม; load 0–100 */
export const ideal = (rpm, load) => 8 + 24 * clamp((rpm - 800) / 3200) + 12 * (1 - load / 100) * clamp((rpm - 800) / 1500);
export function timing(st) {
  const best = ideal(st.rpm, st.load), adv = st.fault === 'weight' ? 8 : st.mode === 'auto' ? best : +st.adv, off = adv - best;
  return { best, adv, off, peak: 15 - off, power: clamp(1 - (off / 42) ** 2, .2), knock: off > 7 && st.load > 45, kind: off > 7 ? 'early' : off < -7 ? 'late' : 'ok' };
}
const SAY = { early: ['ไฟแก่เกินไป', 'แรงดันมาก่อนลูกสูบถึงบนสุด'], ok: ['จังหวะพอดี', 'แรงดันสูงสุดหลังผ่านบนสุดราว 15°'], late: ['ไฟอ่อนเกินไป', 'ลูกสูบเลื่อนลงไปแล้ว แรงดันเพิ่งมา'] };
/** แรงดันในสูบ (บาร์) ที่องศา x จากศูนย์ตายบน */
export function press(x, t) { const cold = 18 / (1 + (x / 32) ** 2), k = clamp((x + t.adv) / Math.max(12, t.peak + t.adv)), burn = x < -t.adv ? 0 : (k < 1 ? Math.sin(k * H) ** 2 : 1 / (1 + ((x - t.peak) / 34) ** 2)); return cold + burn * 44 * clamp(1 + t.off / 40, .35, 1.6); }

function build(root, st) {
  const { steel, forged, brass, black, alu, cut, hole, rubber } = metals(), casing = group(root); makeBlock(casing, { water: true }); makeHead(casing);
  makePlug(root, { at: [0, 4.8, .02] }); makeValve(root, { x: -SX, y: SY, tilt: A, part: 'valve', color: 0x5f9fd8, lift: .38, half: 110, stem: STEM }).set(0, 200); makeValve(root, { x: SX, y: SY, tilt: -A, part: 'valve', color: 0xc7604a, lift: .38, half: 110, stem: STEM }).set(0, 200);
  const piston = makePiston(root), rod = makeRod(root), crank = makeCrank(root), gas = makeGas(root), spark = glow(0xfff2a0), flame = glow(0xff7a1a); for (const s of [spark, flame]) root.add(s);
  // วงแหวนองศาหน้าเพลา
  const dg = paint(1024, 1024, (g, w) => { g.clearRect(0, 0, w, w); g.translate(512, 512); for (let a = -60; a <= 60; a += 5) { const q = (a - 90) * D, b = a % 10 === 0; g.strokeStyle = a < 0 ? '#c2410c' : a > 0 ? '#2563eb' : '#111'; g.lineWidth = b ? 9 : 5; g.beginPath(); g.moveTo(Math.cos(q) * 418, Math.sin(q) * 418); g.lineTo(Math.cos(q) * (b ? 462 : 445), Math.sin(q) * (b ? 462 : 445)); g.stroke(); if (a % 20 === 0) { g.fillStyle = g.strokeStyle; g.font = '700 38px Kanit, sans-serif'; g.textAlign = 'center'; g.fillText(Math.abs(a), Math.cos(q) * 490, Math.sin(q) * 490 + 12); } } g.setTransform(1, 0, 0, 1, 0, 0); });
  add(root, slab(sector(1.62, 2.12, 25, 155), .05, .72), mat(0xf7f3e6, 'gloss'), { part: 'scale' }); add(root, new THREE.PlaneGeometry(4.2, 4.2), new THREE.MeshBasicMaterial({ map: dg.tex, transparent: true }), { at: [0, 0, .74], hull: false, part: 'scale' }); const ptr = group(root, { at: [0, 0, .8], part: 'scale' }); add(ptr, slab(poly([[-.09, .3], [.09, .3], [.03, 1.72], [-.03, 1.72]]), .05, 0), mat(0x1d2430, 'gloss')); const fire = group(root, { at: [0, 0, .78], part: 'scale' }); add(fire, slab(poly([[-.14, 2.3], [.14, 2.3], [0, 2.04]]), .06, 0), mat(0xff5a1c, 'gloss'));
  // จานจ่ายขยายใหญ่ มองจากด้านบน
  const dist = group(root, { at: [7.2, 1.7, .4], rot: [58 * D, 0, 0] }); half(dist, [[1.9, -1.1], [2.2, -1.1], [2.2, .5], [2.35, .55], [2.35, .75], [2.05, .75], [2.05, .5], [1.9, .4]], ds(0x9aa3ae, 'cast'), { part: 'housing' }); add(dist, cyl(2, .2), alu, { at: [0, -1.05, 0], part: 'housing' }); add(dist, cyl(.5, 1.5), alu, { at: [0, -1.8, 0], part: 'housing' }); add(dist, cyl(.24, 3.4), steel, { at: [0, -1.2, 0], part: 'shaft' });
  const base = group(dist, { at: [0, -.75, 0] }); add(base, cyl(1.7, .12), mat(0xc9b37a, 'steel'), { part: 'weights' }); const ws = [0, 1].map(i => { const a = group(base, { rot: [0, i * Math.PI, 0] }), w = group(a, { at: [1.15, .18, .55], part: 'weights' }); add(w, slab(poly([[-.2, .2], [.2, .25], [.25, -.5], [.05, -1.25], [-.5, -1.55], [-1.05, -1.45], [-.75, -1.05], [-.35, -.75]]), .26, .13), forged, { rot: [-H, 0, 0] }); add(w, cyl(.12, .5), steel); const s = group(a, { at: [.95, .5, -.85], part: 'pull' }); add(s, coil(.13, 1, 8, .032), mat(0xe0a02c, 'steel'), { rot: [0, 0, H] }); return { w, s }; });
  const cam = group(dist, { at: [0, -.2, 0], part: 'lobe' }); add(cam, slab(poly(Array.from({ length: 72 }, (_, i) => { const a = i * 5 * D, r = .52 + .16 * Math.max(0, Math.cos(a * 4)) ** 2; return [r * Math.cos(a), r * Math.sin(a)]; })), .45, .22), mat(0xd3dae1, 'steel'), { rot: [-H, 0, 0] }); add(cam, box(1.7, .1, .34), mat(0xc9b37a, 'steel'), { at: [0, -.3, 0] });
  const pl = group(dist, { at: [0, .2, 0], part: 'plate' }); add(pl, slab(sector(.85, 1.85, 175, 365), .08, .04), brass, { rot: [-H, 0, 0] }); add(pl, box(.75, .14, .2), forged, { at: [1.1, .14, -.35], rot: [0, .5, 0] }); add(pl, cyl(.12, .3), mat(0x8a5a30, 'plastic'), { at: [.72, .14, -.16] });
  const vac = group(dist, { at: [-3.3, .15, -.4], part: 'vacuum' }); half(vac, [[0, -.45], [.75, -.4], [.85, -.05], [.85, .05], [.75, .45], [.2, .5], [.2, .8], [0, .8]], ds(0xd9ab4e, 'steel'), { rot: [0, 0, H] }); add(vac, coil(.3, .55, 4, .04), steel, { at: [-.05, 0, .05], rot: [0, 0, H] }); const link = group(dist, { part: 'vacuum' }); add(link, cyl(.05, 1.5), steel, { rot: [0, 0, H] }); add(vac, tube(curve([[-.8, 0, 0], [-1.3, 0, .1], [-1.6, 0, .9], [-1.4, 0, 2]]), .1), rubber);
  // กราฟแรงดัน
  const W = 6.6, HH = 3.9, scr = screen(root, { at: [7.3, 7, -1.6], w: W, h: HH, leg: 0, draw: (g, w, h) => {
    const t = timing(st), X = x => (x + 90) / 180 * (w - 80) + 40, Y = p => h - 70 - p * (h - 150) / 82; g.fillStyle = '#16222e'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(53,192,122,.22)'; g.fillRect(X(10), 70, X(20) - X(10), h - 140); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(0), 60); g.lineTo(X(0), h - 66); g.moveTo(40, h - 66); g.lineTo(w - 40, h - 66); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.setLineDash([12, 12]); g.beginPath(); for (let x = -90; x <= 90; x += 3) g[x > -90 ? 'lineTo' : 'moveTo'](X(x), Y(18 / (1 + (x / 32) ** 2))); g.stroke(); g.setLineDash([]); g.strokeStyle = t.kind === 'ok' ? '#35c07a' : '#ff6a4a'; g.lineWidth = 9; g.beginPath(); for (let x = -90; x <= 90; x += 2) g[x > -90 ? 'lineTo' : 'moveTo'](X(x), Y(press(x, t)) + (t.knock && x > t.peak && x < t.peak + 30 ? Math.sin(x * 2.6) * 16 : 0)); g.stroke(); g.fillStyle = '#ffb33a'; g.beginPath(); g.arc(X(-t.adv), Y(press(-t.adv, t)), 14, 0, 7); g.fill();
    ink(g, 'แรงดันในสูบ', 40, 50, 38, '#ffd58a'); ink(g, 'บนสุด', X(0), h - 22, 34, '#fff', 'center'); ink(g, 'ก่อน', 44, h - 22, 32, '#ff9a6a'); ink(g, 'หลัง', w - 44, h - 22, 32, '#7ab8ff', 'right'); } }); const mark = add(root, new THREE.SphereGeometry(.12, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), { hull: false, part: 'screen' });
  add(root, cyl(.1, 3.4), steel, { at: [10.2, 4, -1.8], part: 'screen' }); let a = 0, last = '', open = 0, v = 0; const C = new THREE.Color();
  return {
    update(dt) {
      const t = timing(st), deg = st.deg, y = pose(deg, { piston, rod, crank }), s = strokeOf(deg), x = ((deg % 720) + 720) % 720 - 360; a = ease(a, t.adv, dt); gas.fit(y + .5, 4.5); gasTone(gas.m.color, s, (deg % 180) / 180); const k = clamp((x + a) / Math.max(10, t.peak + a)); if (x > -a && x < 30) gas.m.color.lerp(C.set(t.knock ? 0xffe08a : 0xff7a1a), k); gas.m.opacity = s === 1 || s === 2 ? .85 : .5;
      const sp = clamp(1 - Math.abs(x + a - 4) / 10); spark.position.set(0, 4.75, .35); spark.scale.setScalar(.01 + sp * 2.6); flame.position.set(0, mix(4.6, y + 1, .4), .3); flame.scale.setScalar(x > -a && x < 60 ? k * 2.8 * (1 - clamp((x - 20) / 40)) + .01 : .01);
      ptr.rotation.z = -x * D; fire.rotation.z = a * D; mark.visible = Math.abs(x) < 90; if (mark.visible) mark.position.set(7.3 + (x / 180) * (W - .47), 7 - HH / 2 + .41 + press(x, t) * (HH - .88) / 82, -1.4);
      const cen = st.fault === 'weight' ? 0 : 24 * clamp((st.rpm - 800) / 3200), va = 12 * (1 - st.load / 100) * clamp((st.rpm - 800) / 1500); open = ease(open, cen / 24, dt); v = ease(v, va / 12, dt); base.rotation.y = -deg / 2 * D; ws.forEach(q => { q.w.rotation.y = open * .42; q.s.scale.x = 1 + open * .35; }); cam.rotation.y = -deg / 2 * D - open * 24 * D / 2; pl.rotation.y = v * 14 * D; link.position.set(-2.2 - v * .25, .15, -.4);
      const now = [st.rpm, st.load, st.mode, st.adv, st.fault].join(); if (now !== last) { last = now; scr(); }
    }
  };
}

const N = { mode: 'auto', rpm: 2500, load: 70, adv: 25, fault: 'none' };
export default {
  id: 'advance', title: 'จังหวะจุดระเบิดล่วงหน้า', en: 'Ignition timing and advance',
  view: { from: [6, 6, 31], at: [3.7, 4.1, 0], size: [18, 13.6], turn: 50 },
  state: { ...N, deg: 300 }, build,
  tick(st, dt) { if (st.playing) st.deg = (st.deg + dt * mix(70, 210, st.rpm / 6000)) % 720; },
  live: st => { const t = timing(st), s = SAY[t.kind]; return `<b>จุดก่อนบนสุด ${t.adv.toFixed(0)}°</b><span>${s[0]}</span>`; },
  parts: [
    { id: 'plug', key: 1, name: 'หัวเทียน', en: 'Spark plug', at: [.1, 2.2, .2], text: 'ต้องจุดก่อนลูกสูบถึงบนสุด เพราะเปลวไฟต้องใช้เวลาลาม' },
    { id: 'piston', key: 1, name: 'ลูกสูบ', en: 'Piston', at: [-.7, .1, .3], text: 'รับแรงดันได้คุ้มที่สุดหลังผ่านบนสุดราว 15 องศา' },
    { id: 'valve', name: 'วาล์ว', en: 'Valves', text: 'ปิดสนิททั้งคู่ในช่วงจุดระเบิด' },
    { id: 'rod', name: 'ก้านสูบ', en: 'Connecting rod', text: 'ไฟแก่เกินไป ก้านสูบโดนกระแทกสวนทาง' },
    { id: 'crank', name: 'เพลาข้อเหวี่ยง', en: 'Crankshaft', text: 'องศาจุดระเบิดวัดจากเพลานี้' },
    { id: 'scale', key: 1, name: 'ขีดบอกองศา', en: 'Timing marks', at: [-1.2, 1.4, .1], text: 'สีส้มคือก่อนบนสุด สีน้ำเงินคือหลัง ลูกศรสีส้มคือจุดที่หัวเทียนจุด ช่างส่องด้วยไฟไทม์มิ่ง' },
    { id: 'housing', key: 1, name: 'เสื้อจานจ่าย', en: 'Distributor housing', at: [1.7, .4, -1.2], text: 'รถรุ่นเก่าหมุนเสื้อนี้เพื่อตั้งไฟ รถใหม่ใช้กล่องคุมแทน' },
    { id: 'shaft', name: 'เพลาจานจ่าย', en: 'Distributor shaft', text: 'หมุนครึ่งหนึ่งของเพลาข้อเหวี่ยง' },
    { id: 'weights', key: 1, still: 2, name: 'ตุ้มเหวี่ยง', en: 'Centrifugal weights', at: [.5, .1, 1], text: 'รอบสูงขึ้น ตุ้มกางออก ดันลูกเบี้ยวให้จุดเร็วขึ้น' },
    { id: 'pull', key: 1, still: 3, name: 'สปริงตุ้ม', en: 'Return spring', at: [-.4, .1, .1], text: 'ดึงตุ้มกลับเมื่อรอบต่ำ ล้าแล้วไฟแก่เร็วเกินไป' },
    { id: 'lobe', key: 1, still: 1, name: 'ลูกเบี้ยวจานจ่าย', en: 'Breaker cam', at: [.2, .3, .2], text: 'สี่มุมสำหรับสี่สูบ มุมผ่านทีไรจุดหนึ่งครั้ง' },
    { id: 'plate', name: 'แผ่นรองหน้าทองขาว', en: 'Breaker plate', text: 'ขยับหมุนได้ ชุดสุญญากาศเป็นตัวดึง' },
    { id: 'vacuum', key: 1, name: 'หม้อสุญญากาศ', en: 'Vacuum advance', at: [-.3, .5, .3], text: 'คันเร่งเปิดน้อย ส่วนผสมบางและไหม้ช้า จึงดึงให้จุดเร็วขึ้นอีก' },
    { id: 'screen', key: 1, name: 'กราฟแรงดัน', en: 'Pressure trace', at: [3, 1.6, .2], text: 'ยอดกราฟควรอยู่ในแถบสีเขียว เส้นประคือแรงดันถ้าไม่จุดระเบิด' }
  ],
  overview: `<p class="lead">ไฟจากหัวเทียนต้องใช้เวลาลามราว 2 มิลลิวินาที จึงต้องจุดก่อนลูกสูบถึงบนสุด รอบยิ่งสูงยิ่งต้องจุดเร็วขึ้น</p>
  <h3>ทำไมรอบสูงต้องจุดเร็วขึ้น</h3><p>เวลาเผาไหม้แทบเท่าเดิม แต่เพลาหมุนไปไกลกว่า ที่ 1,000 รอบ เวลา 2 มิลลิวินาทีเพลาหมุน 12 องศา ที่ 3,000 รอบหมุน 36 องศา</p>
  <table><thead><tr><th>จังหวะ</th><th>อาการ</th></tr></thead><tbody><tr><td>แก่เกินไป</td><td>น็อก เสียงเขก ลูกสูบทะลุ</td></tr><tr><td>พอดี</td><td>แรงและประหยัด</td></tr><tr><td>อ่อนเกินไป</td><td>อืด ร้อน กินน้ำมัน</td></tr></tbody></table>
  <h3>ใครเป็นคนเลื่อน</h3><p>รถเก่าใช้ตุ้มเหวี่ยงกับสุญญากาศ รถใหม่ใช้กล่อง ECU กับเซนเซอร์จับน็อก หลักการเหมือนกัน</p>
  <div class="danger"><b>ความปลอดภัย</b> ตั้งไฟต้องติดเครื่อง ระวังพัดลมและสายพาน เก็บชายผ้าและแขนเสื้อ ห้ามจับสายหัวเทียนขณะเครื่องติด</div>`,
  steps: [
    { title: 'อัดส่วนผสม', text: 'ลูกสูบขึ้น วาล์วปิดหมด', set: { ...N, deg: 250 }, focus: 'piston' },
    { title: 'จุดก่อนถึงบนสุด', text: 'หัวเทียนจุดที่ลูกศรสีส้ม เปลวไฟเริ่มลาม', set: { ...N, deg: 320 }, focus: 'plug' },
    { title: 'แรงดันสูงสุด', text: 'เกิดหลังผ่านบนสุดราว 15 องศา ดันลูกสูบได้เต็มแรง', set: { ...N, deg: 355 }, focus: 'screen' },
    { title: 'รอบสูงขึ้น ตุ้มกาง', text: 'ตุ้มเหวี่ยงกางออก จังหวะเลื่อนเร็วขึ้นเอง', set: { ...N, rpm: 4500 }, focus: 'weights' },
    { title: 'ไฟแก่เกิน เครื่องน็อก', text: 'แรงดันพุ่งก่อนถึงบนสุด กระแทกสวนลูกสูบ', set: { ...N, mode: 'hand', adv: 50, load: 100 }, focus: 'rod' }
  ],
  controls: [
    { type: 'range', key: 'rpm', label: 'รอบเครื่อง', min: 800, max: 6000, step: 100, fmt: v => (+v).toLocaleString() + ' รอบ/นาที' },
    { type: 'range', key: 'load', label: 'คันเร่ง', min: 10, max: 100, step: 5, fmt: v => v + '%' },
    { type: 'seg', key: 'mode', label: 'การเลื่อนไฟ', options: [['auto', 'อัตโนมัติ'], ['hand', 'ตั้งเอง']] },
    { type: 'range', key: 'adv', label: 'องศาที่ตั้งเอง', min: 0, max: 60, step: 1, fmt: v => v + '° ก่อนบนสุด' },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['weight', 'ตุ้มเหวี่ยงติด']] }
  ],
  readout: st => { const t = timing(st), s = SAY[t.kind]; return { big: [t.adv.toFixed(0) + '°', s[0]], rows: [['ค่าที่เหมาะสม', t.best.toFixed(0) + '° ก่อนบนสุด'], ['แรงดันสูงสุดที่', (t.peak >= 0 ? 'หลังบนสุด ' : 'ก่อนบนสุด ') + Math.abs(t.peak).toFixed(0) + '°'], ['กำลังเทียบค่าที่ดีที่สุด', (t.power * 100).toFixed(0) + '%'], ['เพลาหมุนใน 2 ms', (st.rpm * .012).toFixed(0) + '°']], note: t.knock ? '<b>เครื่องน็อก</b> ส่วนผสมระเบิดเองจากแรงดันสูง ได้ยินเสียงเขก ลดองศาหรือใช้น้ำมันออกเทนสูงขึ้นตามคู่มือ' : st.fault === 'weight' ? '<b>ตุ้มเหวี่ยงขึ้นสนิมติด</b> ไฟไม่เลื่อนตามรอบ รอบสูงแล้วอืด ถอดล้างและหยอดน้ำมันจุดหมุน' : s[1], warn: t.kind !== 'ok' }; },
  quiz: [
    { q: 'ทำไมต้องจุดระเบิดก่อนลูกสูบถึงบนสุด', c: ['ประหยัดไฟ', 'เปลวไฟต้องใช้เวลาลาม', 'ให้เสียงดัง', 'ลดน้ำมันเครื่อง'], a: 1, why: 'ให้แรงดันสูงสุดเกิดหลังผ่านบนสุดเล็กน้อย' },
    { q: 'ที่ 3,000 รอบต่อนาที เวลา 2 มิลลิวินาที เพลาหมุนกี่องศา', c: ['6', '18', '36', '90'], a: 2, why: '3,000 รอบต่อนาที = 18 องศาต่อมิลลิวินาที คูณ 2 = 36' },
    { q: 'ไฟแก่เกินไปมีอาการใด', c: ['เครื่องน็อก เสียงเขก', 'ไฟหน้าหรี่', 'เบรกไม่อยู่', 'ยางสึก'], a: 0, why: 'แรงดันพุ่งสวนลูกสูบที่กำลังขึ้น' },
    { q: 'ตุ้มเหวี่ยงทำหน้าที่อะไร', c: ['เลื่อนไฟตามรอบเครื่อง', 'ปั๊มน้ำมัน', 'เปิดวาล์ว', 'ชาร์จแบตเตอรี่'], a: 0, why: 'แรงเหวี่ยงมากขึ้นตามรอบ ตุ้มจึงกางออก' },
    { q: 'คันเร่งเปิดน้อย ควรจุดอย่างไร', c: ['เร็วขึ้น เพราะไหม้ช้า', 'ช้าลง', 'ไม่ต้องจุด', 'จุดสองครั้ง'], a: 0, why: 'ส่วนผสมเบาบาง เปลวไฟลามช้า' }
  ]
};
