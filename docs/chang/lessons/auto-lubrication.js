import { THREE, D, add, many, group, mat, clear, box, cyl, ball, poly, slab, rbox, rect, holes, ring, gear, coil, lathe, trough, tube, curve, bolts, dots, glow, paint, clamp, mix } from '../kit.js';
import { bump, both, ds, metals, arc, makePiston, makeRod, makeCrank, makeValve, makePlug, makeBlock, makeHead, makeCover, makeChain, slabGear, pose, turn, even, on, needle, A, SX, SY, STEM } from './engine-kit.js';

const H = Math.PI / 2, RELIEF = 4.5, LAMP = .5;
/** ความหนืดเทียบกับที่ 90°C: เย็นแล้วข้น ร้อนแล้วใส */
export const visc = t => Math.exp((90 - t) * .0115);
/** สภาพระบบน้ำมันเครื่อง; ระดับ 0 = ขีดล่าง 100 = ขีดบนของก้านวัด */
export function oil(st) {
  const starve = st.level < -30, froth = st.level > 115, raw = (.35 + .00095 * st.rpm) * visc(st.temp) * (st.fault === 'worn' ? .4 : 1) * (froth ? .7 : 1);
  const p = st.fault === 'pump' ? 0 : starve ? Math.min(raw, .2) : Math.min(raw, RELIEF);
  return { p, starve, froth, relief: !starve && st.fault !== 'pump' && raw >= RELIEF, lamp: p < LAMP };
}
const FAULTS = {
  clog: '<b>ไส้กรองตัน</b> วาล์วบายพาสในกรองเปิดให้น้ำมันไหลผ่านโดยไม่ผ่านไส้กรอง เครื่องยังได้น้ำมัน แต่เศษโลหะและคราบไปถึงแบริ่ง จึงต้องเปลี่ยนกรองพร้อมน้ำมันเครื่อง',
  worn: '<b>แบริ่งสึก</b> ช่องว่างกว้างขึ้น น้ำมันรั่วออกง่าย แรงดันจึงตก โดยเฉพาะตอนเครื่องร้อนและเดินเบา มักมีเสียงเคาะจากด้านล่าง',
  pump: '<b>ปั๊มไม่ทำงาน</b> ไม่มีแรงดันเลย ไฟเตือนรูปกาน้ำมันติด ต้องดับเครื่องทันที เดินต่อไม่กี่นาทีแบริ่งก็ละลายได้'
};

function build(root, st) {
  const { alu, steel, forged, black, brass, iron } = metals(), casing = group(root), gold = mat(0xf0a92a, 'gloss');
  makeBlock(casing, { water: true, oil: false }); makeHead(casing); makeCover(casing, { color: 0x3d4653, back: 0x2a313b });
  const pool = add(casing, slab(poly([[-1.96, 0], [1.96, 0], [1.97, 1], [-1.97, 1]]), 1.55, -.015, 0), clear(0xc87f14, .82, { roughness: .06 }), { at: [0, -2.04, 0], part: 'sump', hull: true });
  const valve = (s, part, color) => makeValve(root, { x: s * SX, y: SY, tilt: -s * A, part, color, lift: .36, half: 110, stem: STEM });
  const vi = valve(-1, 'valve', 0x9fb2c6), ve = valve(1, 'valve', 0x9fb2c6);
  makePlug(root, { at: [0, 4.8, .02] });
  const piston = makePiston(root), rod = makeRod(root), crank = makeCrank(root);
  add(crank, slabGear(.27, 10), forged, { at: [0, 0, -1.4], part: 'chain' });
  const cx = SX + Math.sin(A) * (STEM + .34), cy = SY + Math.cos(A) * (STEM + .34), chain = makeChain(root, [[0, 0, .29], [-cx, cy, .56], [cx, cy, .56]], { z: -1.4 });

  // ทางน้ำมันในเสื้อสูบ เพลา และก้านสูบ
  const line = (pts, r = .07, part = 'gallery', p = root) => add(p, tube(curve(pts, .15), r, 90), gold, { part });
  line([[3.3, 1.75, .02], [2.15, 1.75, .02], [2.15, 3.2, .02], [2.15, 4.6, .02], [2.15, 6.25, .02], [2.05, 6.7, .05], [2.02, 7.35, .1]]);
  line([[2.15, 1.75, 0], [1.75, 1.35, -.7], [1.1, .8, -1.35], [.2, .15, -1.42]], .08);
  add(root, ring(.36, .335, .3), gold, { at: [0, 0, -.98], part: 'gallery' });
  line([[0, 0, -.27], [0, .45, -.27], [0, .68, -.27]], .055, 'drill', crank); add(crank, new THREE.TorusGeometry(.265, .03, 8, 36), gold, { at: [0, .9, .15], part: 'drill' });
  line([[0, .44, .12], [0, 1.5, .12], [0, 2.74, .12]], .035, 'drill', rod);
  // ท่อพ่นลูกเบี้ยว และหัวพ่นใต้ลูกสูบ
  const bar = group(root, { part: 'spraybar' }); add(bar, tube(curve([[2.02, 7.35, .1], [1.7, 7.86, .1], [0.9, 7.98, .1], [-.9, 7.98, .1], [-1.9, 7.86, .1]], .2), .075, 90), mat(0xd9ab4e, 'steel')); many(bar, cyl(.05, .1), brass, [-1.46, 1.46].map(x => [x, 7.86, .1]));
  const jet = group(root, { at: [1.62, 1.5, -.05], rot: [0, 0, .42], part: 'jet' }); add(jet, cyl(.11, .22), brass, { at: [0, -.08, 0] }); add(jet, cyl(.05, .3, .035), brass, { at: [0, .16, 0] });

  // กรองดูดในอ่าง และท่อไปปั๊ม
  const pick = group(root, { at: [.95, -1.88, -.25], part: 'pickup' }), mesh = paint(256, 256, (g, w) => { g.fillStyle = '#d6dbe0'; g.fillRect(0, 0, w, w); g.fillStyle = '#3a4048'; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) g.fillRect(x * 16 + 4, y * 16 + 4, 8, 8); }).tex;
  add(pick, lathe([[.1, .42], [.14, .42], [.2, .25], [.46, .1], [.46, 0], [0, 0]].reverse()), steel); add(pick, new THREE.CircleGeometry(.42, 32), mat(0xffffff, 'brushed', { map: mesh, side: THREE.DoubleSide }), { at: [0, -.006, 0], rot: [H, 0, 0], hull: false });
  add(root, tube(curve([[.95, -1.5, -.25], [1.05, -1.22, -.2], [1.6, -1.12, 0], [2.4, -1.12, .02], [3.6, -1.12, .02]], .3), .13, 60), mat(0xb9c0c8, 'brushed'), { part: 'pickup' });

  // ปั๊มเฟือง ผ่าฝาหน้า
  const PX = 4.35, PY = -1.12, pump = group(root, { at: [PX, PY, 0], part: 'pump' }), lobeR = .56;
  const cav = [...arc(lobeR, -59, 239, 30).map(([x, y]) => [x, y + .48]), [-.7, .13], [-.7, -.13], ...arc(lobeR, 121, 419, 30).map(([x, y]) => [x, y - .48]), [.7, -.13], [.7, .13]];
  add(pump, slab(holes(rect(1.75, 2.45, .3), poly(cav)), .8, .1), [mat(0xe1e5ea, 'cut'), alu]); add(pump, slab(rect(1.7, 2.4, .3), .1, -.62), mat(0x59616d, 'cast')); add(pump, slab(poly(cav), .1, -.5, 0), mat(0xc87f14, 'gloss'), { hull: false });
  const g1 = group(pump, { at: [0, .48, 0] }), g2 = group(pump, { at: [0, -.48, 0] }); for (const g of [g1, g2]) { add(g, gear(.48, 12, .42, .13, .07), mat(0xd3d8dd, 'steel')); add(g, cyl(.13, .8), forged, { at: [0, 0, -.1], rot: [H, 0, 0] }); }
  bolts(pump, [[-.72, 1.06], [.72, 1.06], [-.72, -1.06], [.72, -1.06]].map(([x, y]) => [x, y, .1, H]), .08);
  // วาล์วระบายแรงดัน: ลูกปืนกับสปริง
  const rv = group(root, { at: [6.05, -1.3, 0], part: 'relief' }); add(rv, trough([[0, .3], [0, -.4], [0, -1.15]], .2, .09), [ds(0x59616d, 'cast'), alu, ds(0xe3e7eb, 'cut')]);
  const rb = add(rv, ball(.18), mat(0xeef1f4, 'steel'), { at: [0, 0, 0] }), rs = add(rv, coil(.13, .8, 7, .025), mat(0x2f9d85, 'paint'), { at: [0, -1, 0] }); add(rv, box(.5, .1, .4), alu, { at: [0, -1.12, -.05] });
  add(root, tube(curve([[6.05, -1.95, -.35], [5.6, -2.45, -.35], [4, -2.5, -.35], [3.2, -2.2, -.3], [3.15, -1.3, -.05]], .3), .09, 60), mat(0x8c7038, 'steel'), { part: 'relief' });

  // กรองน้ำมันเครื่อง ผ่าครึ่ง
  const FX = 5.75, fl = group(root, { at: [FX, .6, 0], part: 'filter' });
  add(fl, trough([[0, 0], [0, 1.2], [0, 2.35]], .86, .06), both(ds(0xd96a1e, 'paint'))); add(fl, slab(poly([[-.92, 2.33], [.92, 2.33], [.72, 2.55], [-.72, 2.55]]), .9, 0), mat(0xd96a1e, 'paint'));
  add(fl, box(2.05, .4, 1.1), alu, { at: [0, -.2, -.5] }); add(fl, box(1.9, .08, .95), black, { at: [0, .03, -.45] });
  const paper = mat(0xf0dcae, 'paper'); many(fl, box(.03, 1.85, .2, .005), paper, Array.from({ length: 34 }, (_, i) => { const a = Math.PI + (i + .5) / 34 * Math.PI; return [.56 * Math.cos(a), 1.12, .56 * Math.sin(a), 0, -a + H, 0]; }), { hull: false });
  many(fl, box(.2, 1.85, .04), paper, [[-.56, 1.12, 0], [.56, 1.12, 0]]); for (const y of [.15, 2.08]) add(fl, slab(poly([...arc(.7, 180, 360)]), .06, .03, 0), steel, { at: [0, y, 0], rot: [-H, 0, 0] });
  add(fl, trough([[0, -.1], [0, 1], [0, 2.05]], .26, .04), both(ds(0xb9c0c8, 'steel'))); many(fl, cyl(.04, .05), metals().hole, Array.from({ length: 21 }, (_, i) => { const a = Math.PI * (1.2 + (i % 3) * .3); return [.255 * Math.cos(a), .3 + (i / 3 | 0) * .26, .255 * Math.sin(a), H, 0, a]; }), { hull: false, shadow: false });
  const byp = group(fl, { at: [0, 2.2, -.05] }); add(byp, cyl(.22, .05), brass); add(byp, cyl(.05, .2), brass, { at: [0, .08, 0] });
  // ท่อแรงดัน ปั๊ม → กรอง → เสื้อสูบ
  const pipe = mat(0xc9a24a, 'steel');
  add(root, tube(curve([[5.05, PY, .02], [6.05, PY, .02], [6.95, -1, .02], [7.12, -.2, .02], [6.8, .38, .02]], .35), .13, 70), pipe, { part: 'gallery' });
  add(root, tube(curve([[5.55, .28, .06], [4.9, .15, .06], [4.3, .9, .06], [3.75, 1.7, .04], [3.2, 1.75, .02]], .35), .12, 70), pipe, { part: 'gallery' });

  // เกจวัดแรงดันและไฟเตือน
  const gz = group(root, { at: [5, 5.5, 0], part: 'gauge' }), face = paint(512, 512, (g, w) => {
    g.fillStyle = '#fbfaf6'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); g.lineCap = 'butt';
    const an = v => (-220 + v / 7 * 260) * D, band = (a, b, c) => { g.strokeStyle = c; g.lineWidth = 26; g.beginPath(); g.arc(256, 256, 205, an(a), an(b)); g.stroke(); }; band(0, .5, '#d8402c'); band(1, 5, '#3aa65a');
    g.fillStyle = g.strokeStyle = '#1b2233'; g.textAlign = 'center'; for (let i = 0; i <= 14; i++) { const a = an(i / 2), r = i % 2 ? 212 : 196; g.lineWidth = i % 2 ? 4 : 8; g.beginPath(); g.moveTo(256 + 232 * Math.cos(a), 256 + 232 * Math.sin(a)); g.lineTo(256 + r * Math.cos(a), 256 + r * Math.sin(a)); g.stroke(); if (i % 2 === 0) { g.font = '700 44px Kanit, sans-serif'; g.fillText(i / 2, 256 + 152 * Math.cos(a), 272 + 152 * Math.sin(a)); } }
    g.font = '600 34px "IBM Plex Sans Thai", sans-serif'; g.fillText('แรงดันน้ำมัน', 256, 425); g.font = '700 40px Kanit, sans-serif'; g.fillText('bar', 256, 466);
  }).tex;
  add(gz, cyl(1.12, .4), black, { rot: [H, 0, 0], at: [0, 0, -.2] }); add(gz, new THREE.TorusGeometry(1.08, .08, 12, 48), steel, { at: [0, 0, .03] }); add(gz, new THREE.CircleGeometry(1.03, 48), mat(0xffffff, 'paper', { map: face }), { at: [0, 0, .02], hull: false, shadow: false });
  const nd = group(gz, { at: [0, 0, .08] }); add(nd, slab(poly([[-.045, -.2], [.045, -.2], [.012, .8], [-.012, .8]]), .03, .015, 0), mat(0xd8301c, 'gloss')); add(gz, cyl(.1, .1), black, { at: [0, 0, .09], rot: [H, 0, 0] });
  add(root, tube(curve([[5, 4.45, -.25], [4.95, 3.9, -.3], [4.1, 3.2, -.3], [3.7, 1.9, -.05]], .4), .05, 60), mat(0xc26a35, 'steel'), { part: 'gauge' });
  const lampM = new THREE.MeshStandardMaterial({ color: 0x7a2018, roughness: .2, emissive: 0xff2a12, emissiveIntensity: 0 }), lamp = group(root, { at: [6.75, 5.1, 0], part: 'lamp' });
  add(lamp, rbox(.95, .95, .3, .16), black, { at: [0, 0, -.15] }); add(lamp, cyl(.34, .12), lampM, { at: [0, 0, .05], rot: [H, 0, 0] }); add(lamp, slab(poly([[-.2, -.08], [.08, -.08], [.24, .06], [.2, .09], [.06, .03], [.04, .09], [-.14, .09], [-.2, .03]]), .02, .13, 0), mat(0xffffff), { hull: false }); const halo = glow(0xff3a1c); halo.position.set(6.75, 5.1, .35); root.add(halo);

  // เส้นทางน้ำมัน
  const f = [.12, .16], P = {
    suck: even([[.95, -1.95], [.95, -1.45], [1.15, -1.18], [1.7, -1.12], [3.7, -1.12]]),
    push: even([[5, PY], [6.05, PY], [6.95, -1], [7.12, -.2], [6.75, .4], [6.45, .8], [6.45, 2]]),
    out: even([[FX, 2.3], [FX, .5], [5.5, .28], [4.9, .15], [4.3, .9], [3.75, 1.7], [3.2, 1.75], [2.15, 1.75]]),
    up: even([[2.15, 1.75], [2.15, 6.3], [2.05, 6.7], [2.02, 7.35], [1.7, 7.86], [.9, 7.98], [-.9, 7.98], [-1.46, 7.9]]),
    down: even([[2.15, 1.75, .1], [1.75, 1.35, -.6], [1.1, .8, -1.25], [.4, .3, -1.3]]),
    back: even([[-1.9, 6.4], [-2.15, 6], [-2.15, 1.7], [-1.9, .6], [-1.85, -1.3]]), ret: even([[6.05, -1.6, -.2], [6.05, -2], [5.6, -2.45], [4, -2.5], [3.2, -2.2], [3.15, -1.15]])
  };
  const D1 = dots(root, 14, .09, 0xffc53d), D2 = dots(root, 18, .09, 0xffc53d), D3 = dots(root, 20, .085, 0xffc53d), D4 = dots(root, 26, .075, 0xffc53d), D5 = dots(root, 10, .08, 0xffc53d), D6 = dots(root, 16, .075, 0xb9761a), D7 = dots(root, 10, .08, 0xffc53d), drip = dots(root, 14, .07, 0xffc53d), sprayD = dots(root, 14, .06, 0xffc53d), sling = dots(root, 12, .06, 0xffc53d);
  let t = 0, v = 0, press = 1;
  return {
    update(dt) {
      const O = oil(st), deg = st.deg, th = deg * D, y = pose(deg, { piston, rod, crank }), go = O.p > .05 ? 1 : 0;
      press += (O.p - press) * (clamp(dt * 5) || 1);
      vi.set(bump(deg, 100, 110) * .36, deg - 100); ve.set(bump(deg, 620, 110) * .36, deg - 620); vi.k.rotation.z = ve.k.rotation.z = -th / 2; chain(th * .29);
      if (st.playing) { t += dt * (.18 + st.rpm / 9000) * clamp(.35 + O.p / 3); v += dt * st.rpm * .06 * D * (st.fault === 'pump' ? 0 : 1); }
      g1.rotation.z = -v; g2.rotation.z = v + 15 * D;
      pool.scale.y = mix(.18, .78, clamp((st.level + 60) / 190));
      const z = go ? 1 : 0, open = O.relief ? 1 : 0, clog = st.fault === 'clog';
      rb.position.y = -.24 * open; rs.scale.y = 1 - .3 * open; byp.position.y = clog ? 1.95 : 2.2;
      const put = (S, n, path, dz = f[0], k = z) => S.set(i => { const [a, b, c] = on(path, i / n + t); return [a, b, c + dz, k]; });
      put(D1, 14, P.suck, .2, z * (O.starve ? .4 : 1)); put(D3, 20, P.out); put(D4, 26, P.up); put(D5, 10, P.down); put(D6, 16, P.back, .05); put(D7, 10, P.ret, .1, open);
      D2.set(i => { const q = (i / 18 + t) % 1, [a, b] = on(P.push, q); if (q < .8) return [a, b, f[1], z]; const u = (q - .8) / .2; return clog ? [mix(6.45, FX, u), mix(1.6, 2.85, Math.sin(u * 3.14)), .1, z] : [mix(6.45, FX + .2, u), 1 + (i * .37) % 1.3, .1, z]; });
      drip.set(i => { const u = (i / 14 + t * 2) % 1, x = i % 2 ? 1.46 : -1.46; return [x, 7.82 - u * .45, .2, z]; });
      sprayD.set(i => { const u = (i / 14 + t * 3) % 1, h = Math.max(y - .05 - 1.75, .1); return [1.55 - u * 1.2 + (i % 3 - 1) * .1 * u, 1.75 + h * u, -.35, O.p > 1.2 ? 1 : 0]; });
      sling.set(i => { const u = (i / 12 + t * 2) % 1, a = -th + H + (i % 4 - 1.5) * .5 * u, r = 1.05 + u * .8; return [r * Math.cos(a), r * Math.sin(a), .15, z * (1 - u * .6)]; });
      nd.rotation.z = needle(press, 0, 7);
      const blink = O.lamp ? 1 : 0; lampM.emissiveIntensity = blink * 2.4; halo.scale.setScalar(.01 + blink * 1.7);
    }
  };
}

/** ก้านวัดน้ำมันเครื่อง */
function stick(st) {
  const y = 132 - clamp((st.level + 60) / 190) * 106, ok = st.level >= 0 && st.level <= 100, Y = v => 132 - (v + 60) / 190 * 106;
  return `<figcaption>ก้านวัดน้ำมันเครื่อง</figcaption><svg viewBox="0 0 340 150" role="img" aria-label="ระดับน้ำมันบนก้านวัด ${st.level} เปอร์เซ็นต์"><rect x="70" y="8" width="26" height="130" rx="8" fill="#d6dbe0" stroke="#1b2233" stroke-width="2"/><rect x="72" y="${y.toFixed(1)}" width="22" height="${(136 - y).toFixed(1)}" rx="6" fill="#c87f14"/>
  <path d="M62 ${Y(100)}h42M62 ${Y(0)}h42" stroke="#1b2233" stroke-width="3"/><text x="50" y="${Y(100) + 5}" font-size="15" font-weight="700" text-anchor="middle">H</text><text x="50" y="${Y(0) + 5}" font-size="15" font-weight="700" text-anchor="middle">L</text>
  <text x="130" y="60" font-size="16" font-weight="600">${ok ? 'ระดับพอดี' : st.level < 0 ? 'ต่ำกว่าขีด L' : 'เกินขีด H'}</text><text x="130" y="84" font-size="13">${ok ? 'อยู่ระหว่างขีด L กับ H' : st.level < 0 ? 'เติมทีละน้อยแล้ววัดซ้ำ' : 'ถ่ายออกให้เหลือไม่เกิน H'}</text></svg>`;
}

export default {
  id: 'lubrication', title: 'ระบบหล่อลื่น', en: 'Lubrication system',
  view: { from: [6, 4.4, 26], at: [2.3, 2.75, 0], size: [12.2, 12], turn: 60 },
  state: { deg: 40, rpm: 1500, temp: 90, level: 90, fault: 'none' },
  build,
  tick: turn(720),
  live: st => { const O = oil(st); return `<b>แรงดัน ${O.p.toFixed(1)} บาร์</b><span>${O.lamp ? 'ไฟเตือนติด ดับเครื่องทันที' : O.relief ? 'วาล์วระบายแรงดันเปิด' : 'น้ำมันไหลเวียนปกติ'}</span>`; },
  live_: { stick },
  parts: [
    { id: 'sump', key: 1, name: 'อ่างน้ำมันเครื่อง', en: 'Oil sump', at: [-1.4, .3, 0], text: 'เก็บน้ำมันไว้ด้านล่าง น้ำมันที่ใช้แล้วไหลกลับมาพักและคลายความร้อนที่นี่' },
    { id: 'pickup', key: 1, name: 'กรองดูด', en: 'Oil pickup', at: [-.3, .05, .3], text: 'ตะแกรงหยาบกันเศษชิ้นใหญ่ ต้องจมอยู่ในน้ำมันตลอด ถ้าน้ำมันต่ำจะดูดอากาศ' },
    { id: 'pump', key: 1, name: 'ปั๊มน้ำมันเครื่อง', en: 'Oil pump', at: [0, .5, .2], text: 'เฟืองสองตัวหมุนสวนกัน พาน้ำมันอ้อมตามขอบไปอีกด้าน เพลาข้อเหวี่ยงเป็นตัวหมุน' },
    { id: 'relief', key: 1, name: 'วาล์วระบายแรงดัน', en: 'Pressure relief valve', at: [0, -.6, .15], text: 'สปริงดันลูกปืนปิดไว้ พอแรงดันถึงราว 4.5 บาร์จะเปิด ปล่อยน้ำมันส่วนเกินกลับไปทางดูด' },
    { id: 'filter', key: 1, name: 'กรองน้ำมันเครื่อง', en: 'Oil filter', at: [.4, 1.4, .05], text: 'น้ำมันผ่านกระดาษจีบจากด้านนอกเข้าด้านใน เศษโลหะและเขม่าติดอยู่ที่กระดาษ' },
    { id: 'gallery', key: 1, name: 'ทางน้ำมันหลัก', en: 'Main oil gallery', at: [2.15, 3.6, .1], text: 'รูที่เจาะในเสื้อสูบและฝาสูบ ส่งน้ำมันไปทุกจุด ในโมเดลวาดเป็นท่อสีทองให้เห็นชัด' },
    { id: 'drill', key: 1, name: 'รูน้ำมันในเพลาและก้านสูบ', short: 'รูน้ำมันในเพลา', en: 'Crank drilling', at: [0, .45, -.2], text: 'น้ำมันจากแบริ่งหลักวิ่งในเพลาข้อเหวี่ยงไปถึงแบริ่งก้านสูบ ก้านสูบบางแบบเจาะต่อขึ้นไปถึงสลักลูกสูบ' },
    { id: 'jet', key: 1, name: 'หัวพ่นใต้ลูกสูบ', en: 'Piston oil jet', at: [0, .2, .1], text: 'พ่นน้ำมันใส่ใต้หัวลูกสูบเพื่อระบายความร้อน พบในเครื่องที่ให้กำลังสูง' },
    { id: 'spraybar', key: 1, name: 'ท่อหล่อลื่นลูกเบี้ยว', en: 'Cam spray bar', at: [-.6, 7.98, .15], text: 'หยดน้ำมันลงบนลูกเบี้ยวและวาล์ว เป็นจุดที่ไกลปั๊มที่สุด จึงได้น้ำมันช้าสุดตอนสตาร์ต' },
    { id: 'gauge', key: 1, name: 'เกจแรงดันน้ำมัน', en: 'Oil pressure gauge', at: [.6, .6, .1], text: 'ช่วงสีเขียวคือปกติ สีแดงต่ำกว่า 0.5 บาร์' },
    { id: 'lamp', key: 1, name: 'ไฟเตือนรูปกาน้ำมัน', en: 'Oil warning light', at: [0, .3, .1], text: 'ติดตอนบิดกุญแจแล้วต้องดับหลังเครื่องติด ถ้าติดขณะขับให้จอดและดับเครื่องทันที' },
    { id: 'bearing', name: 'แบริ่งเพลาข้อเหวี่ยง', en: 'Main bearing', text: 'เครื่องรถยนต์ส่วนใหญ่ใช้แบริ่งปลอก เพลาลอยอยู่บนฟิล์มน้ำมันบาง ๆ โลหะจึงไม่แตะกัน' },
    { id: 'crank', name: 'เพลาข้อเหวี่ยง', en: 'Crankshaft', text: 'เหวี่ยงน้ำมันกระเด็นไปหล่อลื่นผนังกระบอกสูบด้วย' },
    { id: 'piston', key: 1, name: 'ลูกสูบ', en: 'Piston', at: [-.85, -.2, .1], text: 'แหวนกวาดน้ำมันให้เหลือฟิล์มบาง ๆ บนผนัง ส่วนที่เกินไหลกลับลงอ่าง' },
    { id: 'cam', key: 1, name: 'เพลาลูกเบี้ยว', en: 'Camshaft', at: [0, .1, .3], text: 'ผิวถูกกดแรงมาก ขาดน้ำมันแล้วสึกเร็ว' }
  ],
  overview: `<p class="lead">ชิ้นส่วนในเครื่องถูกันหลายพันครั้งต่อนาที น้ำมันเครื่องคั่นไว้ไม่ให้โลหะแตะกันโดยตรง</p>
  <h3>น้ำมันเครื่องทำงาน 5 อย่าง</h3><ul><li><b>หล่อลื่น</b> ลดแรงเสียดทาน</li><li><b>ระบายความร้อน</b> จากลูกสูบและแบริ่ง</li><li><b>ทำความสะอาด</b> พาเขม่าและเศษโลหะไปที่กรอง</li><li><b>กันรั่ว</b> ช่วยแหวนลูกสูบปิดแนบผนัง</li><li><b>กันสนิม</b> เคลือบผิวโลหะ</li></ul>
  <h3>เส้นทางน้ำมัน</h3><p>อ่าง → กรองดูด → ปั๊ม → กรอง → ทางน้ำมันหลัก → แบริ่ง ลูกสูบ ลูกเบี้ยว → ไหลกลับลงอ่าง</p>
  <h3>อ่านเบอร์น้ำมัน 10W-40</h3><table><tbody><tr><td><b>10W</b></td><td>ความหนืดตอนเครื่องเย็น เลขน้อยไหลง่ายตอนสตาร์ต</td></tr><tr><td><b>40</b></td><td>ความหนืดตอนเครื่องร้อนที่ 100°C เลขมากฟิล์มหนา</td></tr></tbody></table>
  <p class="note">ใช้เบอร์ตามคู่มือรถ เบอร์ที่หนืดกว่าไม่ได้ดีกว่าเสมอ วัดระดับตอนรถจอดพื้นราบ ดับเครื่องแล้วรอ 5–10 นาที</p>`,
  steps: [
    { title: 'ปั๊มดูดจากอ่าง', text: 'น้ำมันผ่านตะแกรงกรองดูด ขึ้นท่อไปยังปั๊มเฟือง ระดับน้ำมันต้องท่วมตะแกรง', set: { rpm: 1500, temp: 90, level: 90, fault: 'none' }, focus: 'pickup' },
    { title: 'กรองให้สะอาด', text: 'น้ำมันแรงดันสูงเข้าด้านนอกไส้กรอง ซึมผ่านกระดาษเข้าแกนกลาง แล้วออกไปยังเครื่องยนต์', set: { rpm: 1500, temp: 90, level: 90, fault: 'none' }, focus: 'filter' },
    { title: 'ไปถึงแบริ่งและก้านสูบ', text: 'น้ำมันเข้าแบริ่งหลัก วิ่งในรูของเพลาข้อเหวี่ยงไปแบริ่งก้านสูบ เกิดฟิล์มบางรองรับแรงระเบิด', set: { rpm: 1500, temp: 90, level: 90, fault: 'none' }, focus: 'drill' },
    { title: 'ขึ้นไปหล่อลื่นด้านบน', text: 'อีกทางขึ้นไปฝาสูบ หยดลงลูกเบี้ยวและวาล์ว แล้วไหลกลับลงอ่างตามช่องด้านซ้าย', set: { rpm: 1500, temp: 90, level: 90, fault: 'none' }, focus: 'spraybar' },
    { title: 'คุมไม่ให้แรงดันเกิน', text: 'เครื่องเย็นน้ำมันหนืด รอบสูงปั๊มส่งมาก แรงดันถึง 4.5 บาร์ วาล์วระบายจึงเปิด', set: { rpm: 3500, temp: 20, level: 90, fault: 'none' }, focus: 'relief' }
  ],
  controls: [
    { type: 'html', live: 'stick' },
    { type: 'range', key: 'level', label: 'ระดับน้ำมัน (L = 0, H = 100)', min: -60, max: 130, step: 5, fmt: v => v + '%' },
    { type: 'range', key: 'rpm', label: 'ความเร็วรอบ', min: 700, max: 6000, step: 100, fmt: v => v.toLocaleString() + ' รอบ/นาที' },
    { type: 'range', key: 'temp', label: 'อุณหภูมิน้ำมันเครื่อง', min: 20, max: 130, step: 5, fmt: v => v + '°C' },
    { type: 'seg', key: 'fault', label: 'จำลองอาการเสีย', options: [['none', 'ปกติ'], ['clog', 'กรองตัน'], ['worn', 'แบริ่งสึก'], ['pump', 'ปั๊มเสีย']] }
  ],
  readout: st => {
    const O = oil(st);
    return {
      big: [O.p.toFixed(1), 'บาร์ แรงดันน้ำมันเครื่อง'],
      rows: [['ความหนืดเทียบกับ 90°C', visc(st.temp).toFixed(1) + ' เท่า'], ['วาล์วระบายแรงดัน', O.relief ? 'เปิด' : 'ปิด'], ['ไฟเตือน', O.lamp ? 'ติด' : 'ดับ']],
      note: O.starve && st.fault !== 'pump' ? '<b>น้ำมันต่ำเกินไป</b> กรองดูดโผล่พ้นน้ำมัน ปั๊มจึงดูดอากาศ แรงดันหายไปทันที' : FAULTS[st.fault] || (O.froth ? '<b>เติมน้ำมันเกิน</b> เพลาข้อเหวี่ยงตีน้ำมันจนเป็นฟอง ฟองอากาศทำให้แรงดันตกและฟิล์มน้ำมันขาด' : 'รอบสูงขึ้นปั๊มหมุนเร็วขึ้น แรงดันจึงเพิ่ม น้ำมันร้อนแล้วใส ไหลง่าย แรงดันจึงลด ตัวเลขเป็นค่าตัวอย่างเพื่อการเรียน'),
      warn: O.lamp || O.froth || st.fault !== 'none'
    };
  },
  quiz: [
    { q: 'ไฟเตือนรูปกาน้ำมันติดขณะขับ ต้องทำอย่างไร', c: ['ขับต่อไปอู่ใกล้ ๆ', 'จอดในที่ปลอดภัยแล้วดับเครื่องทันที', 'เร่งเครื่องให้ไฟดับ', 'เปิดแอร์ช่วย'], a: 1, why: 'ไม่มีแรงดันน้ำมัน แบริ่งเสียหายได้ในไม่กี่นาที' },
    { q: 'น้ำมันเครื่องเย็นมีแรงดันสูงกว่าตอนร้อนเพราะอะไร', c: ['หนืดกว่า ไหลยาก', 'เบากว่า', 'มีน้ำปน', 'ปั๊มหมุนเร็วกว่า'], a: 0, why: 'น้ำมันหนืดไหลผ่านช่องแคบได้ช้า แรงดันก่อนถึงช่องจึงสูง' },
    { q: 'วาล์วระบายแรงดันมีไว้ทำอะไร', c: ['เพิ่มแรงดัน', 'กรองเศษโลหะ', 'กันแรงดันสูงเกินจนกรองหรือซีลเสียหาย', 'วัดระดับน้ำมัน'], a: 2, why: 'แรงดันเกินจะเปิดปล่อยน้ำมันส่วนเกินกลับทางดูด' },
    { q: 'น้ำมันเบอร์ 10W-40 ตัวเลข 40 บอกอะไร', c: ['ความหนืดตอนเครื่องเย็น', 'ความหนืดตอนเครื่องร้อน', 'ปริมาณเป็นลิตร', 'อายุการใช้งาน'], a: 1, why: 'เลขหลังคือความหนืดที่ 100°C เลขหน้าตัว W คือความหนืดตอนเครื่องเย็น' },
    { q: 'เติมน้ำมันเครื่องเกินขีด H มาก ๆ มีผลอย่างไร', c: ['เครื่องเย็นลง', 'เพลาตีน้ำมันเป็นฟอง แรงดันตก', 'ไม่มีผล', 'ประหยัดน้ำมันเชื้อเพลิง'], a: 1, why: 'ฟองอากาศหล่อลื่นไม่ได้ และอาจดันซีลรั่ว' }
  ]
};
