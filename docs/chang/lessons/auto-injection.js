import { THREE, D, add, many, group, mat, clear, box, cyl, ball, poly, slab, rbox, ring, coil, lathe, curve, tube, trough, bolts, dots, paint, clamp, mix } from '../kit.js';
import { ds, metals, makePlug } from './engine-kit.js';
import { ease } from './chassis-kit.js';
import { half, stream, screen, bars } from './show-kit.js';

const H = Math.PI / 2;
/** เวลาเปิดหัวฉีด (มิลลิวินาที) และส่วนผสมที่ได้จริง; open = คันเร่ง 0–100 */
export function inject(st) {
  const load = .18 + .82 * (st.open / 100) ** .8, air = load * .5, guess = st.fault === 'maf' ? .3 : air, cold = st.temp === 'cold' ? 1.35 : 1;
  const pulse = 1 + guess * 20 * cold, flow = { clog: .72, leak: 1.35 }[st.fault] ?? 1, cycle = 120000 / st.rpm;
  const afr = 14.7 * air / (guess * cold * flow);
  return { load, pulse, cycle, duty: Math.min(1, pulse / cycle), afr, kind: afr < 12.6 && st.temp !== 'cold' ? 'rich' : afr > 16.2 ? 'lean' : 'ok' };
}
const KIND = { rich: ['หนาเกินไป', 'น้ำมันมากเกิน ควันดำ'], ok: ['พอดี', 'กล่องสั่งน้ำมันได้ถูกต้อง'], lean: ['บางเกินไป', 'น้ำมันน้อย เครื่องสะดุด'] };
const FAULTS = { clog: '<b>หัวฉีดอุดตัน</b> สั่งเปิดนานเท่าเดิมแต่น้ำมันออกน้อย เครื่องสั่น เร่งไม่ขึ้น ล้างหัวฉีดด้วยเครื่องล้าง', leak: '<b>หัวฉีดรั่ว</b> เข็มปิดไม่สนิท น้ำมันหยดตลอด สตาร์ตยาก กินน้ำมัน เปลี่ยนหัวฉีดและโอริง', maf: '<b>เซนเซอร์อากาศสกปรก</b> กล่องคิดว่าอากาศน้อยจึงสั่งน้ำมันน้อย ใช้สเปรย์ล้างเซนเซอร์โดยเฉพาะ ห้ามเช็ดเส้นลวด' };

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu, cut, copper, hole } = metals(), cast = ds(0x9aa3ae, 'cast'), inn = ds(0xc4ccd4, 'cast'), lip = ds(0xe3e7eb, 'cut'), Y = 2;
  // ท่อไอดีผ่าครึ่งจากซ้ายไปขวา
  add(root, trough([[-10.6, Y], [-9.2, Y], [-8.9, Y], [-6.8, Y]], [1.02, 1.02, .9, .9], .16), [ds(0x4a525e, 'plastic'), ds(0x2b3038, 'plastic'), lip], { part: 'maf' });
  add(root, trough([[-6.8, Y], [-6.3, Y], [-5.8, Y], [-5.5, Y]], [.86, .92, .84, .9], .14), [rubber, rubber, lip].map(m => ds(0x24262b, 'rubber')), { part: 'hose' }); for (const x of [-6.7, -5.65]) add(root, new THREE.TorusGeometry(1.06, .05, 8, 40), steel, { at: [x, Y, -.02], rot: [0, H, 0], part: 'hose' });
  add(root, trough([[-5.5, Y], [-3, Y]], .9, .3), [inn, cast, lip], { part: 'throttle' });
  add(root, trough([[-3, Y], [-1, Y], [1, Y], [2.6, Y - .05], [3.7, Y - .5], [4.5, Y - 1.3], [4.9, Y - 2.3]], [.9, .88, .84, .8, .76, .74, .72], .22), [inn, cast, lip], { part: 'manifold' }); for (const x of [-3, .4]) { add(root, trough([[x - .12, Y], [x + .12, Y]], 1.1, .5), [cast, cast, lip], { part: 'manifold' }); bolts(root, [[x, Y + 1.35, -.35], [x, Y - 1.35, -.35, Math.PI]], .12, { part: 'manifold' }); }
  // เซนเซอร์อากาศ ลิ้นเร่ง
  const maf = group(root, { at: [-8, Y, 0], part: 'maf' }); add(maf, rbox(1.1, .7, .9, .1), black, { at: [0, 1.4, -.1] }); add(maf, box(.4, 1.3, .3), mat(0x3a4049, 'plastic'), { at: [0, .5, -.1] }); add(maf, box(.3, .5, .05), mat(0x2c8f54, 'gloss'), { at: [0, .15, .07] }); const hot = new THREE.MeshStandardMaterial({ color: 0xff8a3a, emissive: 0xff5a10, emissiveIntensity: .8 }); for (const x of [-.08, .08]) add(maf, cyl(.018, .42), hot, { at: [x, .13, .13], hull: false });
  const tp = group(root, { at: [-4.3, Y, 0], part: 'throttle' }), plate = group(tp); add(plate, cyl(.86, .07, .86, 40, false, H, Math.PI), brass, { rot: [0, 0, H] }); add(plate, cyl(.86, .07, .86, 40), brass, { rot: [0, 0, H], at: [0, 0, 0] }); add(plate, cyl(.09, 2.2), steel, { rot: [H, 0, 0] }); add(tp, rbox(1.5, 1.2, .9, .12), black, { at: [0, 1.75, -.5] }); add(tp, cyl(.42, .3), mat(0x3a4049, 'plastic'), { at: [0, 0, -1.3], rot: [H, 0, 0] });
  // หัวฉีดผ่าครึ่ง ขยายใหญ่
  const inj = group(root, { at: [2.15, Y + .78, .02], rot: [0, 0, -24 * D], part: 'injector' }), body = ds(0x2f6fb8, 'plastic'), k = 1.05; inj.scale.setScalar(k);
  half(inj, [[.12, 0], [.34, 0], [.34, .7], [.52, .8], [.52, 2.2], [.34, 2.35], [.34, 3.1], [.2, 3.1], [.2, 2.2], [.24, 2.1], [.24, .75], [.12, .6]], body); for (const y of [.35, 2.85]) half(inj, [[.34, y - .1], [.46, y - .06], [.46, y + .06], [.34, y + .1]], ds(0x24262b, 'rubber'), { part: 'oring', cut: rubber });
  const win = group(inj, { part: 'coil' }); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) for (const q of [0, 1]) add(win, cyl(.05, .1), copper, { at: [s * (.33 + q * .11), 1.05 + i * .13, .03], rot: [H, 0, 0], hull: false }); add(win, rbox(.7, .4, .5, .06), black, { at: [.75, 1.95, -.1] }); for (const z of [-.18, .02]) add(win, box(.3, .05, .05), brass, { at: [1.15, 1.95, z] });
  const nd = group(inj, { part: 'needle' }); add(nd, cyl(.06, 1.2), steel, { at: [0, .66, 0] }); add(nd, lathe([[0, -.02], [.1, .1], [.06, .2], [0, .2]]), steel); add(nd, cyl(.17, .62), forged, { at: [0, 1.5, 0] }); const sp = add(inj, coil(.13, .55, 5, .025), mat(0xe0a02c, 'steel'), { at: [0, 1.85, 0], part: 'needle' });
  // รางหัวฉีด ท่อน้ำมัน
  const rail = group(root, { at: [3.55, Y + 4.05, 0], part: 'rail' }); half(rail, [[.3, -2.6], [.46, -2.6], [.46, 2.6], [.3, 2.6]], ds(0xb9c1ca, 'turned'), { rot: [0, 0, H] }); add(rail, cyl(.3, 5.2, .3, 28, false, H, Math.PI), clear(0xe8a02c, .8), { rot: [0, 0, H] }); add(rail, cyl(.42, .8), alu, { at: [-.05, -.55, 0], rot: [0, 0, -24 * D] }); add(rail, cyl(.5, .3), steel, { at: [2.7, 0, 0], rot: [0, 0, H] });
  const reg = group(root, { at: [6.75, Y + 4.05, 0], part: 'regulator' }); add(reg, lathe([[0, -.35], [.62, -.35], [.7, -.1], [.7, .1], [.62, .35], [.2, .5], [0, .5]]), mat(0xd9ab4e, 'steel'), { rot: [0, 0, -H] }); add(reg, cyl(.12, .6), steel, { at: [.7, 0, 0], rot: [0, 0, H] });
  const feed = curve([[.95, Y + 4.05, 0], [-.6, Y + 4.1, -.3], [-2.6, Y + 3.6, -1.6], [-3.2, Y + .5, -2], [-3.6, -1.5, -1.6], [-4.2, -2.1, -.6], [-5.3, -2.2, 0]]); add(root, tube(feed, .13, 90), mat(0x2b3038, 'rubber'), { part: 'line' });
  // ถังน้ำมันและปั๊ม
  const tank = group(root, { at: [-7.6, -3.1, 0], part: 'tank' }); add(tank, slab(rect2(4.8, 2.7, .5), 2.4, .2), clear(0xb8c4d0, .35, { side: THREE.DoubleSide })); add(tank, slab(rect2(4.6, 1.6, .4), 2.2, .1), clear(0xe8a02c, .72), { at: [0, -.48, 0] }); add(tank, slab(rect2(4.9, .16, .06), 2.5, .26), mat(0x3a4049, 'powder'), { at: [0, -1.4, 0] });
  const pump = group(root, { at: [-6.2, -3.3, .5], part: 'pump' }); half(pump, [[.3, -.8], [.48, -.8], [.48, .9], [.3, .9]], ds(0xc3cad1, 'turned')); const imp = group(pump, { at: [0, -.55, 0] }); add(imp, cyl(.27, .16), brass); add(pump, cyl(.2, .8), copper, { at: [0, .1, 0] }); add(pump, cyl(.07, 1.5), steel); add(pump, cyl(.62, .3), mat(0xf4f1e6, 'paper'), { at: [0, -1, 0], part: 'filter' }); add(pump, cyl(.62, .16), black, { at: [0, 1.95, -.3] }); add(pump, cyl(.12, 1.1), steel, { at: [0, 1.4, -.1] }); add(pump, cyl(.12, .9), steel, { at: [.45, 1.1, -.4], rot: [0, 0, H] });
  // สูบและวาล์ว
  const cyl0 = group(root, { part: 'engine' }); add(cyl0, trough([[5.1, -.6], [5.1, -4.6]], 1.35, .5), [ds(0xaab2bb, 'turned'), cast, lip]); add(cyl0, slab(poly([[5.75, -.65], [5.6, .3], [6.1, 1.3], [7, 1.3], [7, -.65]]), 1.3, 0), [cut, alu]); add(cyl0, slab(poly([[3.3, -.65], [3.3, .1], [4.05, -.05], [4.15, -.65]]), 1.3, 0), [cut, alu]); makePlug(root, { at: [6.15, -.75, .15], rot: [0, 0, -14 * D], k: .8 });
  const valve = group(root, { at: [4.95, -.62, 0], rot: [0, 0, 14 * D], part: 'valve' }); add(valve, lathe([[0, -.12], [.72, -.12], [.76, 0], [.3, .22], [.1, .5], [.1, 3.6], [0, 3.6]]), steel); const pis = group(root, { part: 'piston' }); half(pis, [[0, 0], [1.31, 0], [1.31, -1.2], [1.1, -1.2], [1.1, -.35], [0, -.35]], ds(0xc3cad1, 'turned')); for (const y of [-.16, -.36]) add(pis, new THREE.TorusGeometry(1.31, .035, 6, 40, Math.PI), black, { at: [0, y, 0], rot: [-H, 0, 0] });
  // กล่องควบคุมและสายไฟ
  const ecu = group(root, { at: [.4, -2.7, .4], part: 'ecu' }), lab = paint(700, 420, (g, w, h) => { g.fillStyle = '#eef2f5'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f6fb5'; g.fillRect(0, 0, w, 90); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '700 60px Kanit, sans-serif'; g.fillText('กล่อง ECU', w / 2, 66); g.fillStyle = '#26323e'; g.font = '600 46px "IBM Plex Sans Thai", sans-serif'; g.fillText('รับค่าเซนเซอร์', w / 2, 190); g.fillText('คำนวณเวลาเปิดหัวฉีด', w / 2, 260); g.fillText('แล้วสั่งงาน', w / 2, 330); });
  add(ecu, rbox(3.6, 2.4, .7, .18), mat(0xaab4be, 'cast')); many(ecu, box(3.2, .05, .12), mat(0x8b96a2, 'cast'), [-1, 1].flatMap(s => [0, 1, 2].map(i => [0, s * (1.24 + i * .09), 0]))); add(ecu, new THREE.PlaneGeometry(2.7, 1.62), mat(0xffffff, 'paper', { map: lab.tex }), { at: [0, .1, .36], hull: false }); add(ecu, box(2.6, .4, .5), black, { at: [0, -1.35, 0] });
  const wires = [['#f0c02e', [[-1.2, -1.5, 0], [-3.4, -1.2, 1.4], [-6.9, .1, 1.3], [-8.1, 2.8, .7], [-8, 3.55, .3]]], ['#35a56b', [[-1.2, -1.5, .1], [-2.8, -.2, 1.6], [-3.4, 2.4, 1.2], [-4, 3.6, .2]]], ['#3f86cf', [[1.9, -1.5, 0], [2.6, .2, 1.3], [3.7, 2.2, 1], [4.05, 4, .3], [3.95, 4.35, 0]]]].map(([c, p]) => { add(root, tube(curve(p), .055, 60), mat(c, 'gloss'), { part: 'wire' }); return stream(root, curve(p).getPoints(40).map(v => [v.x, v.y, v.z + .02]), 5, .1, 0xfff27a); });
  const scr = screen(root, { at: [9.2, 1.3, -1], w: 3.9, h: 4.2, leg: 3.6, draw: (g, w, h) => { const d = inject(st); bars(g, w, h, 'กล่องอ่านค่า', [['คันเร่ง', st.open / 100, '#35c07a', st.open + '%'], ['รอบ', st.rpm / 6500, '#4fb4e8', (+st.rpm).toLocaleString()], ['เปิดหัวฉีด', d.pulse / 14, '#ffb33a', d.pulse.toFixed(1) + ' ms'], ['อากาศต่อน้ำมัน', d.afr / 25, d.kind === 'ok' ? '#35c07a' : '#ff6a5a', d.afr.toFixed(1)]]); } });
  const air = dots(root, 46, .055, 0x3f9be8), fuel = stream(root, feed.getPoints(60).map(v => [v.x, v.y, v.z + .15]), 16, .075, 0xffb33a), spray = dots(root, 40, .05, 0xf08a1c); let t = 0, ph = 0, th = 0, last = '';
  return {
    update(dt) {
      const d = inject(st), run = st.playing ? dt : 0, sp0 = mix(.35, 1.2, st.rpm / 6500); t += run * (.12 + d.load * .5); ph = (ph + run * sp0) % 1; th = ease(th, st.open, dt);
      plate.rotation.z = (80 - th * .8) * -D; hot.emissiveIntensity = st.fault === 'maf' ? .1 : .5 + d.load;
      const on = ph < clamp(d.duty * .9, .08, .8), lift = on ? .13 : 0; nd.position.y = ease(nd.position.y, lift, dt, 30); sp.position.y = 1.85 + nd.position.y; sp.scale.y = 1 - nd.position.y * 1.6; imp.rotation.y += run * 9;
      const v = Math.max(0, Math.sin((ph - .12) * Math.PI * 2 / 1.1)) * (ph < .7 ? 1 : 0); valve.position.set(4.95 + v * .1, -.62 - v * .42, 0); pis.position.set(5.1, -2.5 + 1.15 * Math.cos((ph - .12) * Math.PI * 4), 0);
      air.set(i => { const u = (i / 46 + t) % 1, x = mix(-10.4, 2.6, Math.min(u / .8, 1)), r = ((i * .618) % 1 - .5) * 1.3, z = -.35 - (i * .37 % 1) * .3; if (u < .8) return [x, Y + r * (Math.abs(x + 4.3) < .8 ? mix(1.25, .9, th / 100) : 1), z, 1]; const q = (u - .8) / .2; return [mix(2.6, 4.9, Math.sin(q * H)), Y + r * .8 - 2.4 * (1 - Math.cos(q * H)), z, 1]; });
      fuel(-t * -1.2 % 1, 1); const amt = { clog: .45, leak: 1 }[st.fault] ?? .8, drip = st.fault === 'leak' && !on;
      spray.set(i => { const u = (i / 40 + ph * 7) % 1, a = ((i * .618) % 1 - .5) * (st.fault === 'clog' ? .16 : .62), go = on ? (i % 10 < amt * 10 ? 1 : 0) : drip && i % 13 === 0 ? 1.4 : 0; const L = u * 2.7, dir = -24 * D - H + a + .22 * u; return [2.15 + Math.cos(dir + .75) * L * .95 + .05, Y + .75 + Math.sin(dir + .55) * L * .95, .05, go * (1 - u * .5)]; });
      wires[0](t * 2, 1); wires[1](t * 2, 1); wires[2](-t * 2, 0); wires[2]((t * 2) % 1, on ? 1.2 : 0); const now = [st.open, st.rpm, st.fault, st.temp].join(); if (now !== last) { last = now; scr(); }
    }
  };
}
function rect2(w, h, r) { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; }

const N = { open: 30, rpm: 2000, temp: 'warm', fault: 'none' };
export default {
  id: 'injection', title: 'ระบบหัวฉีด', en: 'Electronic fuel injection',
  view: { from: [1, 5, 32], at: [1, .95, 0], size: [25.6, 13], turn: 55 },
  state: { ...N }, build,
  live: st => { const d = inject(st); return `<b>เปิดหัวฉีด ${d.pulse.toFixed(1)} มิลลิวินาที</b><span>ส่วนผสม ${d.afr.toFixed(1)} : 1 ${KIND[d.kind][0]}</span>`; },
  parts: [
    { id: 'maf', key: 1, name: 'เซนเซอร์วัดอากาศ', en: 'Air flow sensor', at: [-8, 3.4, .3], text: 'ลวดร้อนถูกลมเป่าให้เย็นลง กล่องวัดกระแสที่ต้องเติมแล้วรู้ปริมาณอากาศ' },
    { id: 'hose', name: 'ท่อยางไอดี', en: 'Intake hose', text: 'แตกหรือหลวมแล้วอากาศรั่วเข้าโดยเซนเซอร์วัดไม่ได้ เครื่องเดินไม่เรียบ' },
    { id: 'throttle', key: 1, name: 'ลิ้นเร่ง', en: 'Throttle body', at: [-3.4, 1, .1], text: 'คันเร่งเปิดลิ้นให้อากาศเข้า ไม่ได้เติมน้ำมันโดยตรง' },
    { id: 'manifold', key: 1, name: 'ท่อร่วมไอดี', en: 'Intake manifold', at: [-1, .95, .1], text: 'พาอากาศไปทุกสูบเท่ากัน' },
    { id: 'injector', key: 1, name: 'หัวฉีด', en: 'Fuel injector', at: [-.5, 1.4, .1], text: 'วาล์วไฟฟ้าความเร็วสูง ในภาพขยายใหญ่กว่าจริงหลายเท่า' },
    { id: 'coil', key: 1, name: 'ขดลวดหัวฉีด', en: 'Solenoid coil', at: [.44, 1.3, .1], text: 'มีไฟแล้วเป็นแม่เหล็ก ดูดเข็มขึ้น' },
    { id: 'needle', key: 1, name: 'เข็มหัวฉีด', en: 'Needle valve', at: [0, .5, .1], text: 'ยกขึ้นไม่ถึง 0.1 มิลลิเมตร น้ำมันก็พ่นออก สปริงดันปิดเมื่อหมดไฟ' },
    { id: 'oring', name: 'โอริง', en: 'O-ring', text: 'กันน้ำมันและอากาศรั่ว ถอดหัวฉีดแล้วต้องเปลี่ยนใหม่' },
    { id: 'rail', key: 1, name: 'รางหัวฉีด', en: 'Fuel rail', at: [1.4, .3, .3], text: 'เก็บน้ำมันแรงดันราว 3 บาร์ จ่ายให้ทุกหัวฉีด' },
    { id: 'regulator', key: 1, name: 'ตัวคุมแรงดัน', en: 'Pressure regulator', at: [0, -.4, .4], text: 'รักษาแรงดันคงที่ น้ำมันจึงขึ้นกับเวลาที่เปิดเท่านั้น' },
    { id: 'line', key: 1, name: 'ท่อน้ำมัน', en: 'Fuel line', at: [-3.1, .3, -1.9], text: 'มีแรงดันค้างแม้ดับเครื่อง ต้องคลายแรงดันก่อนถอด' },
    { id: 'tank', key: 1, name: 'ถังน้ำมัน', en: 'Fuel tank', at: [-1.6, -.4, .2], text: 'น้ำมันในถังช่วยระบายความร้อนให้ปั๊ม อย่าปล่อยให้แห้งบ่อย' },
    { id: 'pump', key: 1, name: 'ปั๊มติ๊ก', en: 'Electric fuel pump', at: [.3, .4, .2], text: 'มอเตอร์จุ่มอยู่ในถัง บิดกุญแจแล้วได้ยินเสียงวี้ดราว 2 วินาที' },
    { id: 'filter', name: 'กรองน้ำมัน', en: 'Fuel strainer', text: 'กันผงเข้าปั๊มและหัวฉีด' },
    { id: 'ecu', key: 1, name: 'กล่อง ECU', en: 'Engine control unit', at: [1.4, -1, .3], text: 'คอมพิวเตอร์ อ่านเซนเซอร์แล้วคำนวณเวลาเปิดหัวฉีดใหม่ทุกรอบ' },
    { id: 'wire', name: 'สายสัญญาณ', en: 'Signal wires', text: 'เหลืองจากเซนเซอร์อากาศ เขียวจากลิ้นเร่ง น้ำเงินไปหัวฉีด' },
    { id: 'valve', key: 1, name: 'วาล์วไอดี', en: 'Intake valve', at: [0, 1.7, .1], text: 'เปิดรับละอองน้ำมันกับอากาศเข้าสูบ' },
    { id: 'piston', name: 'ลูกสูบ', en: 'Piston', text: 'เลื่อนลงแล้วดูดอากาศเข้ามา' },
    { id: 'plug', name: 'หัวเทียน', en: 'Spark plug', text: 'จุดส่วนผสมที่หัวฉีดเตรียมให้' },
    { id: 'engine', name: 'กระบอกสูบ', en: 'Cylinder', text: 'เครื่องสี่สูบมีหัวฉีดสูบละหนึ่งหัว' },
    { id: 'screen', name: 'จอค่ากล่อง', en: 'Live data', text: 'ช่างอ่านค่าเหล่านี้ได้ด้วยเครื่องสแกน OBD' }
  ],
  overview: `<p class="lead">ระบบหัวฉีดใช้คอมพิวเตอร์วัดอากาศ แล้วสั่งพ่นน้ำมันให้พอดีทุกรอบ</p>
  <h3>ทำงานเป็นวง</h3><ol><li>เซนเซอร์บอกปริมาณอากาศ รอบ และอุณหภูมิ</li><li>กล่องคำนวณน้ำมันที่ต้องใช้</li><li>กล่องจ่ายไฟให้หัวฉีดนานตามที่คำนวณ</li><li>น้ำมันพ่นเป็นละอองหน้าวาล์วไอดี</li></ol>
  <h3>แรงดันคงที่ เวลาเปลี่ยน</h3><p>หัวฉีดมีแค่เปิดกับปิด <b>อยากได้น้ำมันมากก็เปิดนานขึ้น</b> เดินเบาเปิดราว 3–5 มิลลิวินาที เร่งเต็มที่อาจเกิน 10</p>
  <h3>ดีกว่าคาร์บูเรเตอร์ตรงไหน</h3><ul><li>ปรับตามอากาศและความร้อนเอง</li><li>ประหยัดและไอเสียสะอาดกว่า</li><li>สตาร์ตตอนเครื่องเย็นได้ง่าย</li></ul>
  <div class="danger"><b>อันตรายจากไฟ</b> ท่อน้ำมันมีแรงดันแม้ดับเครื่อง คลายแรงดันก่อนถอด สวมแว่น เตรียมถังดับเพลิง ห้ามมีประกายไฟ และทำในที่อากาศถ่ายเท</div>`,
  steps: [
    { title: 'ปั๊มส่งน้ำมัน', text: 'บิดกุญแจ ปั๊มในถังอัดน้ำมันขึ้นรางจนได้แรงดัน', set: { ...N }, focus: 'pump' },
    { title: 'วัดอากาศ', text: 'อากาศผ่านลวดร้อน กล่องรู้ทันทีว่าเข้ามาเท่าไร', set: { ...N }, focus: 'maf' },
    { title: 'กล่องคำนวณ', text: 'อากาศ 14.7 ส่วนใช้น้ำมัน 1 ส่วนโดยน้ำหนัก', set: { ...N }, focus: 'ecu' },
    { title: 'หัวฉีดเปิด', text: 'ขดลวดดูดเข็มขึ้น น้ำมันพ่นเป็นละออง', set: { ...N }, focus: 'needle' },
    { title: 'เหยียบคันเร่ง', text: 'อากาศมากขึ้น กล่องสั่งเปิดนานขึ้นทันที', set: { ...N, open: 85, rpm: 4000 }, focus: 'throttle' }
  ],
  controls: [
    { type: 'range', key: 'open', label: 'คันเร่ง', min: 0, max: 100, step: 5, fmt: v => v + '%' },
    { type: 'range', key: 'rpm', label: 'รอบเครื่อง', min: 800, max: 6500, step: 100, fmt: v => (+v).toLocaleString() + ' รอบ/นาที' },
    { type: 'seg', key: 'temp', label: 'อุณหภูมิเครื่อง', options: [['warm', 'ร้อนแล้ว'], ['cold', 'เพิ่งสตาร์ต']] },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['clog', 'หัวฉีดตัน'], ['leak', 'หัวฉีดรั่ว'], ['maf', 'เซนเซอร์อากาศสกปรก']] }
  ],
  readout: st => { const d = inject(st), k = KIND[d.kind]; return { big: [d.pulse.toFixed(1) + ' ms', 'เวลาเปิดหัวฉีด'], rows: [['ส่วนผสม', `${d.afr.toFixed(1)} : 1 ${k[0]}`], ['หนึ่งรอบการทำงาน', d.cycle.toFixed(0) + ' ms'], ['สัดส่วนเวลาเปิด', (d.duty * 100).toFixed(0) + '%'], ['ผลที่เกิด', k[1]]], note: FAULTS[st.fault] || (st.temp === 'cold' ? 'เครื่องเย็น น้ำมันระเหยยาก กล่องจึงจ่ายหนาขึ้นชั่วคราว' : 'ตัวเลขเป็นค่าตัวอย่าง รถแต่ละรุ่นไม่เท่ากัน ภาพช้ากว่าของจริงมาก'), warn: st.fault !== 'none' }; },
  quiz: [
    { q: 'กล่อง ECU เพิ่มน้ำมันด้วยวิธีใด', c: ['เพิ่มแรงดันมาก ๆ', 'เปิดหัวฉีดนานขึ้น', 'เปิดฝาถัง', 'เร่งปั๊มอย่างเดียว'], a: 1, why: 'แรงดันคงที่ ปริมาณจึงขึ้นกับเวลาเปิด' },
    { q: 'เซนเซอร์อากาศแบบลวดร้อนวัดจากอะไร', c: ['เสียง', 'ลมทำให้ลวดเย็นลง', 'น้ำหนักรถ', 'สีของอากาศ'], a: 1, why: 'ลมมาก ลวดเย็นมาก ต้องใช้กระแสมากขึ้น' },
    { q: 'หัวฉีดอุดตัน ส่วนผสมจะเป็นอย่างไร', c: ['หนา', 'บาง', 'เท่าเดิม', 'ไม่มีอากาศ'], a: 1, why: 'น้ำมันออกน้อยกว่าที่สั่ง' },
    { q: 'ก่อนถอดท่อน้ำมันต้องทำอะไร', c: ['เร่งเครื่อง', 'คลายแรงดันในระบบ', 'เติมน้ำมันให้เต็ม', 'ถอดยาง'], a: 1, why: 'แรงดันค้างทำให้น้ำมันพุ่งใส่และติดไฟได้' },
    { q: 'รอบ 3,000 รอบต่อนาที หนึ่งรอบการทำงาน (2 รอบเพลา) ใช้เวลาเท่าใด', c: ['20 ms', '40 ms', '60 ms', '120 ms'], a: 1, why: '120,000 ÷ 3,000 = 40 มิลลิวินาที' }
  ]
};
