import { THREE, D, add, many, group, mat, clear, box, cyl, poly, slab, rbox, rect, disc, holes, ring, coil, lathe, trough, tube, curve, bolts, fanBlades, dots, paint, clamp, mix } from '../kit.js';
import { DEP, both, ds, metals, boltHoles, makePiston, makeRod, makeCrank, makePlug, makeBlock, makeGas, gasTone, strokeOf, pose, even, on, needle } from './engine-kit.js';

const H = Math.PI / 2, AIR = 35, OPEN0 = 82, OPEN1 = 92, FAN_ON = 95, FAN_OFF = 89, HOT = 110;
/** เทอร์โมสตัตเปิดกี่ส่วน (0–1) */
export const stat = (T, fault) => fault === 'stat' ? 0 : clamp((T - OPEN0) / (OPEN1 - OPEN0));
/** ความร้อนเข้าและออกเป็นกิโลวัตต์ */
export function heat(st) {
  const make = 8 + .52 * st.load, o = stat(st.T, st.fault), wind = Math.min(1.2, st.speed / 120 + (st.fan && st.fault !== 'fan' ? .35 : .02)), k = st.fault === 'leak' ? .3 : 1;
  return { make, open: o, wind, lose: (1.1 * wind ** .7 * o * k + .05) * (st.T - AIR) };
}
/** เดินเวลา dt วินาทีบนจอ (เร็วกว่าของจริงราว 5 เท่า) */
export function warm(st, dt) {
  const h = heat(st);
  st.T = clamp(st.T + (h.make - h.lose) / 12 * dt, AIR, 130);
  st.fan = st.T > FAN_ON || (st.fan && st.T > FAN_OFF);
}
const FAULTS = {
  stat: '<b>เทอร์โมสตัตค้างปิด</b> น้ำร้อนไปไม่ถึงหม้อน้ำ เครื่องร้อนเร็วมากทั้งที่หม้อน้ำยังเย็น ช่างตรวจโดยต้มเทอร์โมสตัตในน้ำแล้วดูว่าเปิดที่อุณหภูมิที่ระบุหรือไม่',
  fan: '<b>พัดลมไม่หมุน</b> วิ่งเร็วแล้วปกติเพราะมีลมปะทะ แต่พอรถติดความร้อนขึ้น ตรวจฟิวส์ รีเลย์ มอเตอร์ และเซนเซอร์อุณหภูมิ',
  leak: '<b>น้ำหล่อเย็นรั่ว</b> น้ำเหลือน้อยพาความร้อนออกไม่ทัน ดูคราบตามข้อต่อท่อยาง ปั๊มน้ำ และหม้อน้ำ'
};

function build(root, st) {
  const { metal, alu, steel, forged, black, rubber, brass, gasket } = metals(), casing = group(root), warmM = clear(0xe0603a, .74), coolM = clear(0x3f9be0, .74);
  makeBlock(casing, { water: true });
  casing.traverse(o => { if (o.userData.part === 'jacket' && o.material?.transparent) o.material = warmM; });
  // ฝาสูบ ตัดตรงช่องน้ำ
  const cav = s => [[s * 2.02, 4.78], [s * 1.5, 4.78], [s * 1.12, 5.2], [s * .42, 5.36], [s * .42, 5.86], [s * 2.02, 5.86]], hp = [[-2.3, 4.53], [-1.15, 4.53], [-.94, 4.66], [0, 4.98], [.94, 4.66], [1.15, 4.53], [2.3, 4.53], [2.3, 6.15], [-2.3, 6.15]];
  add(casing, slab(holes(poly(hp), poly(cav(-1)), poly(cav(1))), DEP), metal, { part: 'head' });
  for (const s of [-1, 1]) { add(casing, slab(poly(cav(s)), .9, -.06, 0), warmM, { part: 'jacket' }); add(casing, box(1.12, .05, DEP), gasket, { at: [s * 1.74, 4.515, -DEP / 2 + .02], part: 'gasket' }); }
  many(casing, box(.3, .3, .02), new THREE.MeshBasicMaterial({ color: 0xd2694a }), [[-1.74, 4.52, .02], [1.74, 4.52, .02]], { hull: false, shadow: false, part: 'jacket' });
  boltHoles(casing, [[-2.16, 5.3], [2.16, 5.98], [-2.16, 5.98]], .06, 'head');
  add(casing, slab(rect(4.3, 1.15, .4, 0, 6.76), DEP - .1, -.05), mat(0x2f6f8f, 'paint'), { part: 'cover' }); many(casing, box(.08, .8, .06), mat(0x285f7b, 'paint'), [-1.6, -1.25, 1.25, 1.6].map(x => [x, 6.76, -.03]), { part: 'cover', hull: false }); bolts(casing, [-1.9, 1.9].map(x => [x, 7.33, -.6]), .1, { part: 'cover' });
  makePlug(root, { at: [0, 4.72, .02] });
  const piston = makePiston(root), rod = makeRod(root), crank = makeCrank(root, { fly: false }), gas = makeGas(root);
  add(root, slab(poly([[-1.13, 4.5], [1.13, 4.5], [.94, 4.64], [0, 4.94], [-.94, 4.64]]), .9, -.12, 0), gas.m).raycast = () => {};

  // เรือนเทอร์โมสตัต ผ่าครึ่ง
  const TY = 5.35, ho = group(root, { at: [0, TY, 0], part: 'housing' });
  add(ho, trough([[2.3, 0], [3.4, 0], [4.75, 0]], .46, .11), [ds(0x9aa3ae, 'cast'), alu, ds(0xe3e7eb, 'cut')]); add(ho, trough([[2.3, 0], [2.38, 0], [2.5, 0]], .5, .3), both(ds(0xb9c0c8, 'cut'))); for (const x of [4.35, 4.6]) add(ho, new THREE.TorusGeometry(.58, .03, 8, 24, Math.PI), steel, { at: [x, 0, 0], rot: [-H, 0, H], hull: false });
  const ts = group(root, { at: [3.55, TY, 0], part: 'stat' });
  add(ts, trough([[0, 0], [.04, 0], [.09, 0]], .33, .13), both(ds(0xd9ab4e, 'steel')));
  const plug = group(ts); add(plug, cyl(.36, .05), brass, { at: [.03, 0, 0], rot: [0, 0, H] }); add(plug, lathe([[0, 0], [.12, .02], [.14, .1], [.14, .42], [.08, .48], [0, .48]]), mat(0xc26a35, 'steel'), { at: [.02, 0, 0], rot: [0, 0, H] });
  const sp = add(ts, coil(.23, .5, 5, .022), steel, { at: [-.02, 0, 0], rot: [0, 0, H] }); add(ts, box(.04, .8, .1), brass, { at: [-.58, 0, -.02] }); add(ts, cyl(.03, .4), steel, { at: [.25, 0, 0], rot: [0, 0, H] }); add(ts, box(.04, .8, .1), brass, { at: [.44, 0, -.02] });

  // ท่อบายพาส และปั๊มน้ำ
  const PX = 3.75, PY = 1.75;
  add(root, tube(curve([[2.95, 4.85, -.15], [2.95, 4.2, -.15], [3.05, 3.2, -.15], [3.4, 2.5, -.15]]), .2), mat(0x2a2d33, 'rubber'), { part: 'bypass' }); many(root, new THREE.TorusGeometry(.215, .03, 8, 24), steel, [[2.95, 4.6, -.15, H], [3.33, 2.68, -.15, H, .3]], { part: 'bypass', hull: false });
  const pm = group(root, { at: [PX, PY, 0], part: 'pump' }), vol = []; for (let i = 0; i <= 48; i++) { const a = 200 - i * 7.5, r = .78 + i / 48 * .22; vol.push([r * Math.cos(a * D), r * Math.sin(a * D)]); }
  add(pm, slab(holes(rect(2.3, 2.3, .55), poly(vol)), .7, .1), [mat(0xe1e5ea, 'cut'), alu]); add(pm, slab(rect(2.2, 2.2, .5), .1, -.52), mat(0x59616d, 'cast')); add(pm, slab(poly(vol), .4, -.12, 0), coolM, { hull: false }); add(root, trough([[2.28, 2.05], [2.5, 2.05], [2.75, 2.05]], .28, .1), both(alu), { part: 'pump' });
  const imp = group(pm); add(imp, cyl(.66, .08), mat(0xd3d8dd, 'steel'), { at: [0, 0, -.18], rot: [H, 0, 0] }); add(imp, cyl(.17, .4), brass, { at: [0, 0, 0], rot: [H, 0, 0] });
  many(imp, slab(poly([[.15, -.03], [.4, .02], [.64, .16], [.62, .22], [.36, .09], [.15, .04]]), .22, .06), brass, Array.from({ length: 7 }, (_, i) => [0, 0, 0, 0, 0, i / 7 * Math.PI * 2]));
  bolts(pm, [[-.95, .95], [.95, .95], [-.95, -.95], [.95, -.95]].map(([x, y]) => [x, y, .1, H]), .09);

  // หม้อน้ำ: ถังบน ถังล่าง หลอดแบน และครีบลูกฟูก
  const RX = 9, W = 4.6, Y0 = .5, Y1 = 6, rd = group(root, { at: [RX, 0, 0], part: 'radiator' });
  const fade = paint(16, 128, (g, w, h, a = '#d8402c', b = '#2f7fd0') => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, a); s.addColorStop(1, b); g.fillStyle = s; g.fillRect(0, 0, w, h); }), N = 13, tx = i => (i - (N - 1) / 2) * (W - .3) / (N - 1);
  many(rd, box(.11, Y1 - Y0, .5, .01), mat(0xffffff, 'brushed', { map: fade.tex, metalness: .25 }), Array.from({ length: N }, (_, i) => [tx(i), (Y0 + Y1) / 2, 0]));
  const fins = []; for (let i = 0; i < N - 1; i++) for (let k = 0; k < 44; k++) fins.push([(tx(i) + tx(i + 1)) / 2, Y0 + .08 + k * (Y1 - Y0 - .12) / 44, 0, 0, 0, k % 2 ? .3 : -.3]); many(rd, box(.26, .018, .46, .003), mat(0xc3c9d0, 'brushed'), fins, { hull: false, shadow: false });
  for (const s of [-1, 1]) add(rd, box(.14, Y1 - Y0 + .3, .62), mat(0x8b929b, 'brushed'), { at: [s * (W / 2 + .05), (Y0 + Y1) / 2, 0] });
  const tank = mat(0x23272f, 'plastic'); for (const [y, h] of [[6.4, .85], [.1, .85]]) { add(rd, rbox(W + .4, h, .95, .22), tank, { at: [0, y, 0] }); many(rd, box(.06, h - .15, 1), tank, Array.from({ length: 9 }, (_, i) => [(i - 4) * .52, y, 0]), { hull: false }); add(rd, box(W + .45, .1, 1.02), steel, { at: [0, y > 3 ? 5.98 : .52, 0] }); }
  many(rd, cyl(.34, .5), tank, [[-W / 2 - .35, 6.4, 0, 0, 0, H], [-W / 2 - .35, .1, 0, 0, 0, H]]); for (const s of [-1, 1]) add(rd, box(.3, 2.1, .5), mat(0x39414d, 'powder'), { at: [s * 1.7, -1.4, 0] }); add(rd, box(W + .8, .16, 1.6), mat(0x39414d, 'powder'), { at: [0, -2.5, 0] });
  const cap = group(root, { at: [RX + 1.2, 6.82, 0], part: 'cap' }); add(cap, cyl(.3, .2), alu, { at: [0, .08, 0] }); add(cap, cyl(.42, .14), mat(0xd3d8dd, 'steel'), { at: [0, .25, 0] }); add(cap, box(1.05, .1, .22), mat(0xd3d8dd, 'steel'), { at: [0, .3, 0] }); add(cap, cyl(.2, .1), mat(0xd8402c, 'paint'), { at: [0, .36, 0] });
  // ถังพักน้ำ
  const rs = group(root, { at: [12.35, 3.6, 0], part: 'reserve' }); add(rs, rbox(1.1, 2.3, .8, .2), clear(0xf3f5f6, .45), { hull: true }); const lvl = add(rs, box(1, 1, .7), clear(0x46b07a, .75), { at: [0, -.5, 0] }); add(rs, cyl(.26, .2), mat(0x2f6fd0), { at: [0, 1.24, 0] }); many(rs, box(.34, .035, .02), black, [[-.32, .15, .41], [-.32, -.6, .41]], { hull: false });
  add(root, tube(curve([[RX + 1.5, 6.98, 0], [11.4, 7.4, -.1], [12.1, 6.6, -.1], [12.35, 5, 0]]), .06), rubber, { part: 'reserve' }); add(root, box(.2, 5, .3), mat(0x39414d, 'powder'), { at: [12.35, -.08, -.3], part: 'reserve' });
  // พัดลมไฟฟ้า
  const fn = group(root, { at: [RX, 3.2, .75], part: 'fan' }); add(fn, slab(holes(rect(4.2, 4.3, .4), disc(1.75)), .12, -.15), black); add(fn, ring(1.82, 1.74, .5), black); many(fn, box(1.75, .1, .08), black, [0, 1, 2].map(i => { const a = i / 1.5 * Math.PI + H; return [Math.cos(a) * .95, Math.sin(a) * .95, -.2, 0, 0, a]; }));
  const bl = group(fn); add(bl, fanBlades(1.7, 7), mat(0xe9e6df, 'plastic', { side: THREE.DoubleSide }), { hull: false }); add(bl, cyl(.58, .42), mat(0xe9e6df), { rot: [H, 0, 0] }); add(bl, cyl(.2, .06), steel, { at: [0, 0, .22], rot: [H, 0, 0] });
  // ท่อยางบน ล่าง
  const hose = mat(0x2a2d33, 'rubber'), clamps = l => many(root, new THREE.TorusGeometry(.375, .035, 8, 28), steel, l, { part: 'hoses', hull: false });
  add(root, tube(curve([[4.5, TY, 0], [5.1, 5.4, 0], [5.6, 5.9, 0], [6.1, 6.36, 0], [6.6, 6.4, 0]]), .36), hose, { part: 'hoses' }); add(root, tube(curve([[6.6, .1, 0], [6, .1, .1], [5.4, .5, .5], [4.7, 1.45, .7], [4.1, 1.75, .62], [PX, PY, .3]]), .34), hose, { part: 'hoses' }); clamps([[6.42, 6.4, 0, 0, H], [6.42, .1, 0, 0, H]]);

  // เกจอุณหภูมิ
  const gz = group(root, { at: [5.2, 8.1, -.2], part: 'gauge' }), face = paint(512, 512, (g, w) => { g.fillStyle = '#1b2029'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); const an = v => (-220 + v * 260) * D, band = (a, b, c) => { g.strokeStyle = c; g.lineWidth = 30; g.beginPath(); g.arc(256, 256, 200, an(a), an(b)); g.stroke(); }; band(0, .28, '#3f9be0'); band(.28, .74, '#dfe5ea'); band(.76, 1, '#e23b22'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 76px Kanit, sans-serif'; g.fillText('C', 128, 372); g.fillText('H', 384, 372); g.font = '600 38px "IBM Plex Sans Thai", sans-serif'; g.fillText('อุณหภูมิน้ำ', 256, 435); }).tex;
  add(gz, cyl(1.05, .4), black, { rot: [H, 0, 0], at: [0, 0, -.2] }); add(gz, new THREE.TorusGeometry(1.01, .08, 12, 48), steel, { at: [0, 0, .03] }); add(gz, new THREE.CircleGeometry(.97, 48), mat(0xffffff, 'paper', { map: face }), { at: [0, 0, .02], hull: false, shadow: false });
  const nd = group(gz, { at: [0, 0, .08] }); add(nd, slab(poly([[-.05, -.18], [.05, -.18], [.014, .74], [-.014, .74]]), .03, .015, 0), mat(0xff5a2c, 'gloss')); add(gz, cyl(.11, .1), steel, { at: [0, 0, .09], rot: [H, 0, 0] });
  add(root, tube(curve([[5.1, 7.3, -.35], [4.6, 6.8, -.3], [3, 6.6, -.25], [2.75, 5.95, -.2]]), .045), mat(0xd6402c, 'rubber'), { part: 'gauge' }); add(root, cyl(.12, .35), brass, { at: [2.75, 5.95, -.2], part: 'gauge' });

  const hotC = 0xd8301c, coolC = 0x1c6fc0, P = {
    r: even([[2.7, 2.05], [1.75, 2.2], [1.75, 4.2], [1.78, 5], [1.5, 5.5], [2.1, 5.4], [3.1, TY]]),
    l: even([[2.7, 2.05], [1.7, 2.2, -.4], [0, 2.4, -1.35], [-1.7, 2.3, -.4], [-1.75, 4.2], [-1.75, 5.3], [-.9, 5.6, -.2], [0, 5.65, -1], [.9, 5.6, -.2], [2.1, 5.4], [3.1, TY]]),
    up: even([[3.2, TY], [4.4, TY], [5.1, 5.4], [5.6, 5.9], [6.1, 6.36], [6.6, 6.4], [7.4, 6.4]]), low: even([[7.4, .1], [6.6, .1], [6, .1, .1], [5.4, .5, .5], [4.7, 1.45, .7], [4.1, 1.75, .6]]), by: even([[2.95, 5.2], [2.95, 4.2, -.15], [3.05, 3.2, -.15], [3.5, 2.3, 0]])
  };
  const dr = dots(root, 14, .1, hotC), dl = dots(root, 22, .1, hotC), du = dots(root, 14, .13, hotC), dw = dots(root, 14, .13, coolC), db = dots(root, 8, .1, hotC), dd = dots(root, 52, .085, 0x8a4fb0), wind = dots(root, 26, .06, 0x4fa8d8);
  const cold = new THREE.Color(0x3f9be0), hot = new THREE.Color(0xe0502e), c = new THREE.Color(), cc = new THREE.Color();
  let t = 0, tw = 0, deg = 0, spin = 0, shade = '';
  return {
    update(dt) {
      const h = heat(st), T = st.T, run = st.playing ? dt : 0, fan = st.fan && st.fault !== 'fan', e = clamp((T - 40) / 60);
      deg = (deg + run * (70 + st.load * 1.3)) % 720; t += run * (.1 + st.load * .0012); tw += run * (.15 + h.wind);
      const y = pose(deg, { piston, rod, crank }); gas.fit(y + .5, 4.5); gasTone(gas.m.color, strokeOf(deg), deg % 180 / 180);
      spin += ((fan ? 9 : 0) - spin) * clamp(run * 2); bl.rotation.z -= spin * run; imp.rotation.z -= run * (4 + st.load * .05);
      plug.position.x = -.3 * h.open; sp.scale.y = 1 - .5 * h.open;
      c.lerpColors(cold, hot, e); warmM.color.copy(c); const drop = clamp(e - .45 * h.wind - .1), out = h.open > .02 ? drop : 0; cc.lerpColors(cold, hot, h.open > .02 ? out * .6 : e * .9); coolM.color.copy(cc);
      const top = '#' + c.getHexString(), bot = '#' + cold.clone().lerp(hot, out * .6).getHexString(), s = h.open > .02 ? top + bot : 'x'; if (s !== shade && (t * 60 | 0) % 6 === 0) { shade = s; h.open > .02 ? fade.redraw(top, bot) : fade.redraw('#5aa7de', '#3f9be0'); }
      for (const d of [dr, dl, du, db]) d.mesh.material.color.copy(c).multiplyScalar(.8); dw.mesh.material.color.copy(cold).lerp(hot, out * .6).multiplyScalar(.75); dd.mesh.material.color.lerpColors(cold, hot, (e + out) / 2.4).multiplyScalar(.8);
      const put = (d, n, p, z, k = 1) => d.set(i => { const [a, b, q] = on(p, i / n + t); return [a, b, q + z, k]; }), o = Math.sqrt(h.open), dry = st.fault === 'leak' ? .6 : 1;
      put(dr, 14, P.r, .06, dry); put(dl, 22, P.l, .06, dry); put(du, 14, P.up, .5, o * dry); put(dw, 14, P.low, .42, o * dry); put(db, 8, P.by, .28, clamp(1.2 - h.open) * dry);
      dd.set(i => { const q = (i * .137 + t * .8) % 1; return [RX + tx(i % N), mix(6.1, .4, q), .3, o * dry]; });
      wind.set(i => { const q = (i * .173 + tw) % 1; return [RX + ((i * .618) % 1 - .5) * 3.8, 1.2 + (i * .382 % 1) * 4, mix(-3.4, 3, q), h.wind > .1 ? 1 : 0]; });
      lvl.scale.y = st.fault === 'leak' ? .3 : 1.15; lvl.position.y = st.fault === 'leak' ? -.95 : -.5;
      nd.rotation.z = needle(T, 40, 125);
    }
  };
}

export default {
  id: 'cooling', title: 'ระบบระบายความร้อน', en: 'Cooling system',
  view: { from: [2, 5.4, 30], at: [5.05, 3.2, 0], size: [16, 13], turn: 60 },
  state: { T: 70, fan: false, load: 30, speed: 40, fault: 'none' },
  build,
  tick(st, dt) { if (st.playing) warm(st, dt); },
  live: st => { const h = heat(st); return `<b>น้ำหล่อเย็น ${Math.round(st.T)}°C</b><span>${st.T >= HOT ? 'ร้อนจัด ดับเครื่องทันที' : h.open < .05 ? 'เทอร์โมสตัตปิด วนในเครื่อง' : `เทอร์โมสตัตเปิด ${Math.round(h.open * 100)}%`}</span>`; },
  parts: [
    { id: 'jacket', key: 1, name: 'ช่องน้ำรอบกระบอกสูบ', short: 'ช่องน้ำ', en: 'Water jacket', at: [-1.74, 3.4, 0], text: 'น้ำไหลรอบกระบอกสูบและฝาสูบ รับความร้อนจากโลหะแล้วพาออกไป' },
    { id: 'pump', key: 1, name: 'ปั๊มน้ำ', en: 'Water pump', at: [.3, -.5, .1], text: 'ใบพัดเหวี่ยงน้ำให้ไหลวน ส่วนใหญ่หมุนด้วยสายพานจากเครื่องยนต์' },
    { id: 'stat', key: 1, name: 'เทอร์โมสตัต', en: 'Thermostat', at: [0, 0, .1], text: 'ประตูที่เปิดเองเมื่อร้อน ข้างในมีขี้ผึ้งที่ขยายตัวเมื่อถึงราว 82°C ดันให้วาล์วเปิด' },
    { id: 'housing', name: 'เรือนเทอร์โมสตัต', en: 'Thermostat housing', text: 'ทางออกของน้ำร้อนจากฝาสูบ มีปะเก็นหรือโอริงกันรั่ว' },
    { id: 'bypass', key: 1, name: 'ท่อบายพาส', en: 'Bypass hose', at: [3, 3.5, 0], text: 'ตอนเครื่องเย็น น้ำวนกลับทางนี้โดยไม่ผ่านหม้อน้ำ เครื่องจึงร้อนถึงอุณหภูมิใช้งานเร็ว' },
    { id: 'hoses', key: 1, name: 'ท่อยางหม้อน้ำ', en: 'Radiator hoses', at: [5.5, 5.8, .3], text: 'ท่อบนพาน้ำร้อนไปหม้อน้ำ ท่อล่างพาน้ำที่เย็นลงกลับมา บีบดูแล้วแข็งกรอบหรือบวมต้องเปลี่ยน' },
    { id: 'radiator', key: 1, name: 'หม้อน้ำ', en: 'Radiator', at: [-1.9, 5, .3], text: 'น้ำไหลลงตามหลอดแบน ครีบบาง ๆ เพิ่มพื้นที่ผิวให้ลมพาความร้อนออก' },
    { id: 'fan', key: 1, name: 'พัดลมหม้อน้ำ', en: 'Radiator fan', at: [.5, .3, .2], text: 'ดูดลมผ่านหม้อน้ำตอนรถจอดหรือช้า ทำงานเองเมื่อน้ำร้อนราว 95°C แม้ดับเครื่องแล้วก็อาจหมุนได้' },
    { id: 'cap', key: 1, name: 'ฝาหม้อน้ำ', en: 'Radiator cap', at: [0, .4, .2], text: 'กักความดันไว้ราว 1 บาร์ น้ำจึงเดือดที่ประมาณ 120°C แทนที่จะเป็น 100°C' },
    { id: 'reserve', key: 1, name: 'ถังพักน้ำ', en: 'Expansion tank', at: [.3, .5, .4], text: 'รับน้ำที่ขยายตัวตอนร้อน และส่งกลับเมื่อเย็นลง เติมน้ำที่นี่ให้อยู่ระหว่างขีด' },
    { id: 'gauge', key: 1, name: 'เกจความร้อน', en: 'Temperature gauge', at: [-.5, .5, .1], text: 'เข็มควรอยู่กลาง ๆ ถ้าเข้าใกล้ H ให้หาที่จอด' },
    { id: 'gasket', name: 'ปะเก็นฝาสูบ', en: 'Head gasket', text: 'เครื่องร้อนจัดทำให้ฝาสูบโก่งและปะเก็นไหม้ น้ำจะเข้าไปปนน้ำมันเครื่องเป็นสีกาแฟใส่นม' },
    { id: 'head', name: 'ฝาสูบ', en: 'Cylinder head', text: 'ส่วนที่ร้อนที่สุดของเครื่อง ในโมเดลตัดตรงช่องน้ำ จึงไม่เห็นวาล์ว' },
    { id: 'piston', name: 'ลูกสูบ', en: 'Piston', text: 'รับความร้อนจากการเผาไหม้แล้วส่งผ่านแหวนไปที่ผนังกระบอกสูบ' }
  ],
  overview: `<p class="lead">ความร้อนจากการเผาไหม้มีมากกว่าที่เครื่องใช้ได้ ระบบนี้พาส่วนเกินทิ้งไปกับอากาศ และรักษาเครื่องไว้ที่ราว 85–95°C</p>
  <p>พลังงานในน้ำมันแบ่งได้คร่าว ๆ เป็นสามส่วน คือขับรถ ออกไปกับไอเสีย และระบายผ่านน้ำหล่อเย็น</p>
  <h3>น้ำวน 2 เส้นทาง</h3><table><thead><tr><th>เครื่อง</th><th>เทอร์โมสตัต</th><th>น้ำไหลไปทาง</th></tr></thead><tbody><tr><td>เย็น</td><td>ปิด</td><td>ท่อบายพาส วนในเครื่อง</td></tr><tr><td>ร้อน</td><td>เปิด</td><td>หม้อน้ำ แล้วกลับมา</td></tr></tbody></table>
  <h3>ทำไมไม่ใช้น้ำเปล่าอย่างเดียว</h3><p>น้ำยาหล่อเย็นกันสนิม กันตะกรัน และทำให้จุดเดือดสูงขึ้น ผสมตามฉลาก มักเป็น 50 : 50 กับน้ำกลั่น</p>
  <div class="danger"><b>อันตราย</b> ห้ามเปิดฝาหม้อน้ำตอนเครื่องร้อน น้ำที่เกิน 100°C จะพุ่งออกมาลวกทันที รอให้เย็นอย่างน้อย 30 นาที แล้วใช้ผ้าหนาคลุมค่อย ๆ คลาย</div>`,
  steps: [
    { title: 'เครื่องเย็น วนในเครื่อง', text: 'เทอร์โมสตัตปิด น้ำไหลกลับทางท่อบายพาส เครื่องจึงอุ่นเร็ว ลดการสึกหรอและประหยัดน้ำมัน', set: { T: 45, fan: false, load: 20, speed: 40, fault: 'none' }, focus: 'bypass' },
    { title: 'ร้อนถึง 82°C เทอร์โมสตัตเปิด', text: 'ขี้ผึ้งขยายตัวดันวาล์วเปิดทีละน้อย น้ำร้อนเริ่มไหลไปหม้อน้ำทางท่อยางบน', set: { T: 80, fan: false, load: 50, speed: 60, fault: 'none' }, focus: 'stat' },
    { title: 'หม้อน้ำทิ้งความร้อน', text: 'น้ำไหลลงตามหลอด ลมผ่านครีบพาความร้อนไป น้ำด้านล่างเย็นลงแล้วกลับเข้าปั๊ม', set: { T: 90, fan: false, load: 60, speed: 90, fault: 'none' }, focus: 'radiator' },
    { title: 'รถติด พัดลมช่วย', text: 'รถจอดนิ่งไม่มีลมปะทะ น้ำร้อนถึง 95°C พัดลมไฟฟ้าหมุนเองจนเย็นลงแล้วหยุด', set: { T: 92, fan: false, load: 15, speed: 0, fault: 'none' }, focus: 'fan' }
  ],
  controls: [
    { type: 'range', key: 'load', label: 'ภาระเครื่องยนต์', min: 0, max: 100, step: 5, fmt: v => v + '%' },
    { type: 'range', key: 'speed', label: 'ความเร็วรถ', min: 0, max: 120, step: 5, fmt: v => v + ' กม./ชม.' },
    { type: 'range', key: 'T', label: 'ตั้งอุณหภูมิเริ่มต้น', min: 35, max: 120, step: 1, fmt: v => Math.round(v) + '°C' },
    { type: 'seg', key: 'fault', label: 'จำลองอาการเสีย', options: [['none', 'ปกติ'], ['stat', 'เทอร์โมสตัตค้างปิด'], ['fan', 'พัดลมไม่หมุน'], ['leak', 'น้ำรั่ว']] }
  ],
  readout: st => {
    const h = heat(st), d = h.make - h.lose, over = st.T >= HOT;
    return {
      big: [Math.round(st.T) + '°C', over ? 'ร้อนจัด ดับเครื่องทันที' : Math.abs(d) < 1.5 ? 'อุณหภูมิคงที่' : d > 0 ? 'กำลังร้อนขึ้น' : 'กำลังเย็นลง'],
      rows: [['ความร้อนที่เกิด', h.make.toFixed(0) + ' กิโลวัตต์'], ['ความร้อนที่ระบายได้', h.lose.toFixed(0) + ' กิโลวัตต์'], ['เทอร์โมสตัตเปิด', Math.round(h.open * 100) + '%'], ['พัดลม', st.fault === 'fan' ? 'เสีย' : st.fan ? 'หมุน' : 'หยุด']],
      note: (over ? '<b>เครื่องร้อนจัด</b> จอดในที่ปลอดภัย ดับเครื่อง ห้ามเปิดฝาหม้อน้ำ ' : '') + (FAULTS[st.fault] || (over ? 'ภาระสูงแต่รถวิ่งช้า เช่น ลากของหนักขึ้นเขา ลมผ่านหม้อน้ำไม่พอ ความร้อนที่เกิดจึงมากกว่าที่ระบายได้' : '') || 'อุณหภูมิคงที่เมื่อความร้อนที่เกิดเท่ากับที่ระบายได้ เวลาบนจอเร็วกว่าของจริงราว 5 เท่า ตัวเลขเป็นค่าตัวอย่างเพื่อการเรียน'),
      warn: over || st.fault !== 'none'
    };
  },
  quiz: [
    { q: 'เครื่องเพิ่งสตาร์ตยังเย็น น้ำหล่อเย็นไหลไปทางใด', c: ['เข้าหม้อน้ำทันที', 'วนในเครื่องผ่านท่อบายพาส', 'หยุดนิ่ง', 'ออกทางท่อไอเสีย'], a: 1, why: 'เทอร์โมสตัตยังปิด น้ำจึงวนอยู่ในเครื่องให้ร้อนเร็ว' },
    { q: 'รถความร้อนขึ้นเฉพาะตอนรถติด วิ่งเร็วแล้วปกติ ควรตรวจอะไรก่อน', c: ['พัดลมหม้อน้ำ', 'หัวเทียน', 'ผ้าเบรก', 'กรองอากาศ'], a: 0, why: 'วิ่งเร็วมีลมปะทะช่วย พอจอดต้องพึ่งพัดลม' },
    { q: 'ทำไมฝาหม้อน้ำต้องกักความดัน', c: ['ให้น้ำไหลช้าลง', 'ให้น้ำเดือดที่อุณหภูมิสูงขึ้น', 'ให้น้ำใสขึ้น', 'กันขโมย'], a: 1, why: 'ความดันสูงขึ้น จุดเดือดสูงขึ้น น้ำจึงไม่เดือดที่ 100°C' },
    { q: 'เครื่องร้อนจัด หม้อน้ำกลับเย็น สาเหตุที่เป็นไปได้มากคืออะไร', c: ['น้ำมันหมด', 'เทอร์โมสตัตค้างปิด', 'ยางแบน', 'แบตเตอรี่เสื่อม'], a: 1, why: 'น้ำร้อนไปไม่ถึงหม้อน้ำ เพราะประตูไม่เปิด' },
    { q: 'ข้อใดปลอดภัยเมื่อเครื่องร้อนจัด', c: ['เปิดฝาหม้อน้ำทันที', 'ราดน้ำเย็นใส่เครื่อง', 'ดับเครื่อง รอให้เย็นก่อนเปิดฝา', 'ขับต่อให้ลมช่วย'], a: 2, why: 'น้ำร้อนมีความดัน เปิดทันทีจะลวก ส่วนน้ำเย็นราดทำให้โลหะแตกร้าวได้' }
  ]
};
