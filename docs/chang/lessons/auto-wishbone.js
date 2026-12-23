import { THREE, D, add, many, group, mat, box, cyl, ball, poly, slab, rbox, ring, coil, lathe, curve, tube, bolts, clamp, mix } from '../kit.js';
import { ds, metals } from './engine-kit.js';
import { makeWheel, makeDisc, strut, meet, ease } from './chassis-kit.js';
import { half, screen, ink } from './show-kit.js';
import { pose as mac } from './auto-strut.js';

const H = Math.PI / 2, LO = [1.7, -1.35], UP = [2.3, 1.75], LB = [4.75, -1.5], UB = [4.45, 2.05], La = Math.hypot(LB[0] - LO[0], LB[1] - LO[1]), KH = Math.hypot(LB[0] - UB[0], LB[1] - UB[1]), A0 = Math.atan2(UB[0] - LB[0], UB[1] - LB[1]);
/** ท่าของปีกนกคู่เมื่อล้อยุบ z หน่วยภาพ; short = ปีกนกบนสั้น equal = ยาวเท่ากัน */
export function pose(z, kind = 'short') {
  const up = kind === 'equal' ? [UB[0] - La, UB[1] - .1] : UP, Lu = Math.hypot(UB[0] - up[0], UB[1] - up[1]), y = LB[1] + z, x = LO[0] + Math.sqrt(La ** 2 - (y - LO[1]) ** 2), ub = meet(up, Lu, [x, y], KH, 1), hi = ub[1] > y ? ub : meet(up, Lu, [x, y], KH, -1), a = Math.atan2(hi[0] - x, hi[1] - y);
  return { up, lb: [x, y], ub: hi, tilt: -(a - A0), camber: (a - A0) / D };
}
const FAULTS = { ball: '<b>ลูกหมากล่างหลวม</b> ดังกุกกัก ยางสึกขอบเดียว หลุดแล้วล้อพับ ห้ามใช้รถ', bush: '<b>บูชปีกนกแตก</b> เบรกแล้วรถดึง พวงมาลัยไม่นิ่ง', spring: '<b>สปริงล้า</b> รถเตี้ยข้างหนึ่ง มุมล้อเพี้ยน ต้องเปลี่ยนเป็นคู่แล้วตั้งศูนย์' };

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu, cut } = metals(), R = 2.6, dark = mat(0x3d4652, 'powder'), S = [-1, 1], blue = mat(0x3f86cf, 'paint'), gold = mat(0xe0a53a, 'paint');
  for (const z of [-1, 1]) add(root, rbox(4.2, .6, .5, .08), dark, { at: [0, -1.4, z * .9], part: 'frame' }); for (const s of S) { add(root, rbox(.6, 5.4, 2.6, .1), dark, { at: [s * 1.75, .9, -.1], part: 'frame' }); add(root, rbox(1.9, .5, 1.5, .1), dark, { at: [s * 2.4, 3.7, -.1], part: 'frame' }); } add(root, rbox(4, .5, 1.6, .1), dark, { at: [0, 3.4, -.4], part: 'frame' }); add(root, rbox(2.5, 2.2, 1.6, .25), mat(0x7d8792, 'cast'), { at: [0, .9, -1], part: 'engine' }); for (const x of [-.8, 0, .8]) add(root, rbox(.55, 1.7, .3, .08), mat(0x5b636e, 'cast'), { at: [x, .9, -.1], part: 'engine' }); add(root, cyl(.24, 4.4), steel, { at: [0, .05, 1.35], rot: [0, 0, H], part: 'tie' });
  const vee = (g, L, s, w, m) => { add(g, slab(poly([[-.16, -w - .16], [.2, -w - .1], [L * .8, -.3], [L + .3, -.24], [L + .3, .24], [L * .8, .3], [.2, w + .1], [-.16, w + .16], [-.02, w - .22], [L * .62, 0], [-.02, -w + .22]].map(([x, y]) => [x * s, y])), .3, .15), m, { rot: [-H, 0, 0] }); for (const z of [-w, w]) { add(g, cyl(.29, .5), rubber, { at: [0, 0, z], rot: [H, 0, 0], part: 'bush' }); add(g, cyl(.12, .72), steel, { at: [0, 0, z], rot: [H, 0, 0], part: 'bush' }); } };
  const cor = S.map(s => {
    const lo = group(root, { part: 'lower' }), up = group(root, { part: 'upper' }), uq = group(root, { part: 'upper' }), kn = group(root), k = group(kn, { part: 'knuckle' }); vee(lo, La, s, 1.15, blue); vee(up, Math.hypot(UB[0] - UP[0], UB[1] - UP[1]), s, .85, gold); vee(uq, La, s, .85, gold);
    add(k, slab(poly([[-s * .25, 0], [s * .3, -.05], [s * .75, 1.1], [s * .75, 2], [s * .2, KH], [-s * .25, KH], [s * .1, 2], [s * .1, 1.1]]), .7, .35), mat(0x8b96a2, 'cast')); add(k, cyl(.62, .9), mat(0x8b96a2, 'cast'), { at: [s * .7, 1.5, 0], rot: [0, 0, H] }); add(k, slab(poly([[-.18, 0], [.18, 0], [.14, 1.3], [-.14, 1.3]]), .26, .13), mat(0x8b96a2, 'cast'), { at: [s * .1, 1.5, .1], rot: [H, 0, 0] }); for (const y of [0, KH]) { add(kn, ball(.3), steel, { at: [0, y, 0], part: 'ball' }); add(kn, lathe([[.18, 0], [.36, .12], [.3, .3], [.16, .36]]), rubber, { at: [0, y + (y ? -.5 : .15), 0], part: 'ball' }); bolts(kn, [[0, y + (y ? .3 : -.3), 0, y ? 0 : Math.PI]], .14, { part: 'ball' }); }
    const dk = makeDisc(kn, { R: 1.75, ri: .7, t: .3, at: [s * 1.3, 1.5, 0], rot: [0, H, 0] }), w = makeWheel(kn, { R, r: 1.72, w: 1.7, at: [s * 2.05, 1.5, 0], rot: [0, s * H, 0] }); add(kn, rbox(.9, 1.1, .8, .12), mat(0xc62f22, 'paint'), { at: [s * 1.2, 2.5, -1.05], part: 'disc' }); const line = add(kn, cyl(.045, 7), new THREE.MeshBasicMaterial({ color: 0xff5a2c }), { at: [s * 3, 1.5, 0], hull: false, part: 'line' }); void line; many(root, box(.05, .3, .05), new THREE.MeshBasicMaterial({ color: 0x23303d }), Array.from({ length: 12 }, (_, i) => [s * 7.75, -3 + i * .56, 0]), { hull: false, part: 'line' });
    // คอยล์โอเวอร์
    const cg = group(root), low = group(cg, { part: 'damper' }); half(low, [[.3, 0], [.42, 0], [.42, 2.1], [.3, 2.1]], ds(0x2f3740, 'paint')); add(low, cyl(.29, 1.9, .29, 28, false, H, Math.PI), mat(0xe09a2a, 'gloss'), { at: [0, 1, -.01] }); add(low, ring(.3, .12, .4), forged, { at: [0, -.15, 0] }); add(low, lathe([[.42, .5], [.85, .5], [.9, .62], [.42, .6]]), steel); const rod = group(cg, { part: 'damper' }); add(rod, cyl(.1, 2.6), mat(0xeef1f4, 'steel'), { at: [0, -1.3, 0] }); add(rod, cyl(.28, .16), brass, { at: [0, -2.55, 0] }); add(rod, lathe([[.1, -.3], [.82, -.3], [.86, -.18], [.4, -.1], [.1, -.05]]), steel); add(rod, ring(.28, .11, .4), forged, { at: [0, .15, 0] }); const spr = add(cg, coil(.66, 2.4, 7, .09), mat(0xd8402c, 'paint'), { part: 'spring' });
    return { s, lo, up, uq, kn, w, dk, cg, rod, spr, tie: strut(root, .11, steel, { part: 'tie' }), link: strut(root, .07, steel, { part: 'bar' }) };
  });
  add(root, tube(curve([[-3.2, -.9, 2.1], [-2.5, -1.3, 2.2], [-1.6, -1.9, 1.6], [1.6, -1.9, 1.6], [2.5, -1.3, 2.2], [3.2, -.9, 2.1]]), .12, 80), mat(0x35a56b, 'paint'), { part: 'bar' }); add(root, box(18.5, .2, 7), mat(0x7d8590, 'rubber'), { at: [0, -2.7, 0], part: 'road' }); const bump = S.map(s => add(root, new THREE.CylinderGeometry(.5, .8, 1, 30).translate(0, .5, 0), mat(0x59626d, 'rubber'), { at: [s * 6.8, -2.6, 0], part: 'road' }));
  const scr = screen(root, { at: [0, 7.3, -2], w: 9, h: 3.6, px: 100, draw: (g, w, h) => { const X = v => 70 + (v + 40) / 100 * (w - 110), Y = c => h / 2 + 10 - c * 62; g.fillStyle = '#16222e'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(60, Y(0)); g.lineTo(w - 30, Y(0)); g.moveTo(X(0), 70); g.lineTo(X(0), h - 50); g.stroke(); const line = (f, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); for (let v = -40; v <= 60; v += 2) g[v > -40 ? 'lineTo' : 'moveTo'](X(v), clamp(Y(f(v / 118)), 60, h - 40)); g.stroke(); }; line(z => mac(z).camber, '#7f93a8', 5); line(z => pose(z, 'equal').camber, st.kind === 'equal' ? '#ffb33a' : '#8a6a3a', st.kind === 'equal' ? 9 : 4); line(z => pose(z).camber, st.kind === 'short' ? '#35c07a' : '#2c6d4d', st.kind === 'short' ? 9 : 4); g.fillStyle = '#fff'; for (const v of [st.L, st.R]) { g.beginPath(); g.arc(X(v), clamp(Y(pose(v / 118, st.kind).camber), 60, h - 40), 11, 0, 7); g.fill(); } ink(g, 'แคมเบอร์เมื่อล้อขยับ', 24, 44, 34, '#ffd58a'); ink(g, 'บนสั้น', w - 420, 44, 30, '#35c07a'); ink(g, 'เท่ากัน', w - 310, 44, 30, '#ffb33a'); ink(g, 'สตรัต', w - 190, 44, 30, '#9fb4c8'); ink(g, 'ยืด', 30, h - 14, 30, '#9fb4c8'); ink(g, 'ยุบ', w - 30, h - 14, 30, '#9fb4c8', 'right'); } });
  let z = [0, 0], roll = 0, t = 0, last = '', bank = 0;
  return {
    update(dt) {
      const run = st.playing ? dt : 0; t += run; roll += run * 1.5; bank = ease(bank, st.lean, dt, 4); z = z.map((v, i) => ease(v, (i ? st.R + bank * 7 : st.L - bank * 7) / 40 - (st.fault === 'spring' && !i ? -.6 : 0), dt, 7));
      cor.forEach((c, i) => {
        const p = pose(z[i], st.kind), s = c.s, sh = st.fault === 'ball' ? Math.sin(t * 15) * .03 : 0; c.kn.position.set(p.lb[0] * s, p.lb[1], 0); c.kn.rotation.z = Math.atan2(-(p.ub[0] - p.lb[0]) * s, p.ub[1] - p.lb[1]) + sh; const eq = st.kind === 'equal'; c.up.visible = !eq; c.uq.visible = eq; c.lo.position.set(LO[0] * s, LO[1], 0); c.lo.rotation.z = Math.atan2(p.lb[1] - LO[1], p.lb[0] - LO[0]) * s; for (const u of [c.up, c.uq]) { u.position.set(p.up[0] * s, p.up[1], 0); u.rotation.z = Math.atan2(p.ub[1] - p.up[1], p.ub[0] - p.up[0]) * s; }
        const a = [mix(LO[0], p.lb[0], .58) * s, mix(LO[1], p.lb[1], .58) + .35, 0], b = [2.75 * s, 3.35, 0], L = Math.hypot(b[0] - a[0], b[1] - a[1]); c.cg.position.set(...a); c.cg.rotation.z = Math.atan2(-(b[0] - a[0]), b[1] - a[1]); c.rod.position.y = L - .15; c.spr.position.y = .62; c.spr.scale.y = (L - .45 - .62) / 2.4;
        c.w.rotation.set(0, s * H, -s * roll, 'YXZ'); c.dk.g.rotation.set(0, H, -roll, 'YXZ'); const q = root.worldToLocal(c.kn.localToWorld(new THREE.Vector3(s * .1, 1.5, 1.35))); c.tie([s * 2.2, .05, 1.35], q.toArray()); c.link([s * 3.2, -.9 + z[i] * .4, 2.1], [mix(LO[0], p.lb[0], .7) * s, mix(LO[1], p.lb[1], .7) + .1, .6]); bump[i].scale.y = Math.max(.02, z[i] + .02);
      });
      const now = [st.L, st.R, st.kind].join(); if (now !== last) { last = now; scr(); }
    }
  };
}

const N = { L: 0, R: 0, lean: 0, kind: 'short', fault: 'none' };
export default {
  id: 'wishbone', title: 'ปีกนกคู่', en: 'Double wishbone',
  view: { from: [3, 7, 30], at: [0, 2.8, 0], size: [18.4, 15.6], turn: 60 },
  hint: 'ภาพขยายการขยับของล้อ 3 เท่า ค่าที่อ่านเป็นขนาดจริง',
  state: { ...N, R: 40 }, build,
  live: st => { const a = pose(st.L / 118, st.kind), b = pose(st.R / 118, st.kind); return `<b>${st.kind === 'short' ? 'ปีกนกบนสั้นกว่า' : 'ปีกนกยาวเท่ากัน'}</b><span>แคมเบอร์ ${a.camber.toFixed(1)}° และ ${b.camber.toFixed(1)}°</span>`; },
  parts: [
    { id: 'upper', key: 1, name: 'ปีกนกบน', en: 'Upper arm', at: [-.9, .2, .6], text: 'สั้นกว่าตัวล่างอย่างตั้งใจ พอล้อยุบจึงดึงหัวล้อเข้าใน' },
    { id: 'lower', key: 1, name: 'ปีกนกล่าง', en: 'Lower arm', at: [-1.5, .2, .8], text: 'รับน้ำหนักมากกว่า จึงใหญ่กว่า' },
    { id: 'knuckle', key: 1, name: 'ดุมเลี้ยว', en: 'Knuckle', at: [-.5, 2.3, .4], text: 'อยู่ระหว่างลูกหมากบนกับล่าง' },
    { id: 'ball', key: 1, name: 'ลูกหมาก', en: 'Ball joints', at: [0, 3.6, .3], text: 'บนและล่างข้างละสองตัว ลากเส้นผ่านคือแกนเลี้ยว' },
    { id: 'spring', key: 1, name: 'สปริง', en: 'Coil spring', at: [-.6, 1.8, .3], text: 'รับน้ำหนักลงปีกนกล่าง' },
    { id: 'damper', key: 1, name: 'โช้คอัพ', en: 'Damper', at: [.4, 1.4, .1], text: 'ไม่ต้องรับแรงด้านข้าง จึงลื่นกว่าแบบสตรัต' },
    { id: 'bush', key: 1, name: 'บูชยาง', en: 'Bushes', at: [0, 0, 1.4], text: 'จุดหมุนของปีกนก ซับแรงสั่น' },
    { id: 'tie', name: 'คันชัก', en: 'Tie rod', text: 'บังคับเลี้ยว ต้องยาวพอดี ไม่อย่างนั้นมุมโทจะเปลี่ยนเมื่อล้อยุบ' },
    { id: 'bar', name: 'เหล็กกันโคลง', en: 'Anti-roll bar', text: 'ต้านการเอียงของรถ' },
    { id: 'line', key: 1, name: 'แนวล้อเทียบแนวดิ่ง', en: 'Camber line', at: [-3, 4.6, 0], text: 'เส้นสีส้มคือแนวล้อ เส้นประคือแนวดิ่ง' },
    { id: 'wheel', name: 'ล้อ', en: 'Wheel', text: 'ควรตั้งตรงกับถนนให้มากที่สุดเมื่อเข้าโค้ง' },
    { id: 'tyre', name: 'ยาง', en: 'Tyre', text: 'หน้ายางเต็มพื้นคือแรงยึดเต็มที่' },
    { id: 'disc', name: 'เบรก', en: 'Brake', text: 'ยึดกับดุม' },
    { id: 'frame', name: 'แชสซี', en: 'Chassis', text: 'รับจุดหมุนปีกนกและหัวโช้ค' },
    { id: 'engine', name: 'เครื่องยนต์', en: 'Engine', text: 'มักวางตามยาว เพราะปีกนกกินที่ด้านข้าง' },
    { id: 'road', name: 'พื้นและลูกระนาด', en: 'Road and bump', text: 'ดันล้อทีละข้าง' },
    { id: 'screen', key: 1, name: 'กราฟแคมเบอร์', en: 'Camber curve', at: [-4.2, 1, .2], text: 'เทียบปีกนกบนสั้น ปีกนกเท่ากัน และสตรัต' }
  ],
  overview: `<p class="lead">ใช้แขนสองชั้นจับล้อไว้ทั้งบนและล่าง ผู้ออกแบบกำหนดได้ว่าล้อจะเอียงอย่างไรเมื่อยุบ รถกระบะและรถสมรรถนะสูงจึงนิยมใช้</p>
  <h3>ทำไมปีกนกบนต้องสั้น</h3><p>เข้าโค้งแล้วตัวรถเอียง ล้อนอกโค้งจะเอนออกตามรถ ปีกนกบนที่สั้นดึงหัวล้อเข้าใน ชดเชยพอดี หน้ายางจึงยังเต็มพื้น ถ้ายาวเท่ากัน ล้อจะเอนไปพร้อมรถ</p>
  <table><thead><tr><th></th><th>ปีกนกคู่</th><th>สตรัต</th></tr></thead><tbody><tr><td>คุมมุมล้อ</td><td>ดีมาก</td><td>พอใช้</td></tr><tr><td>จำนวนชิ้น</td><td>มาก แพง</td><td>น้อย ถูก</td></tr><tr><td>กินที่ด้านข้าง</td><td>มาก</td><td>น้อย</td></tr></tbody></table>
  <h3>ตรวจลูกหมาก</h3><p>ยกปีกนกล่างให้สปริงไม่กดลูกหมาก แล้วงัดล้อขึ้นลง ขยับเกินค่าคู่มือต้องเปลี่ยน</p>
  <div class="danger"><b>อันตราย</b> ก่อนถอดลูกหมากล่างต้องใช้แม่แรงรองปีกนกล่างไว้ สปริงดันปีกนกลงแรงมาก หลุดแล้วฟาดคนจนเสียชีวิตได้ รถต้องอยู่บนขาตั้งเสมอ</div>`,
  steps: [
    { title: 'แขนสองชั้น', text: 'ปีกนกบนและล่างจับดุมไว้ด้วยลูกหมาก', set: { ...N }, focus: 'upper' },
    { title: 'ล้อขึ้นลูกระนาด', text: 'ล้อยุบแล้วหัวล้อเอนเข้าใน', set: { ...N, R: 60 }, focus: 'line' },
    { title: 'รถเอียงเข้าโค้ง', text: 'ข้างหนึ่งยุบ ข้างหนึ่งยืด มุมชดเชยกัน', set: { ...N, lean: 5 }, focus: 'knuckle' },
    { title: 'ถ้ายาวเท่ากัน', text: 'แคมเบอร์แทบไม่เปลี่ยน ล้อจึงเอนตามรถ', set: { ...N, kind: 'equal', R: 60 }, focus: 'screen' },
    { title: 'สปริงลงปีกนกล่าง', text: 'แรงทั้งหมดผ่านปีกนกล่าง ลูกหมากล่างจึงสึกก่อน', set: { ...N, R: 30 }, focus: 'spring' }
  ],
  controls: [
    { type: 'range', key: 'L', label: 'ล้อซ้ายในภาพ', min: -40, max: 60, step: 5, fmt: v => +v ? (v > 0 ? 'ยุบ ' : 'ยืด ') + Math.abs(v) + ' มม.' : 'ปกติ' },
    { type: 'range', key: 'R', label: 'ล้อขวาในภาพ', min: -40, max: 60, step: 5, fmt: v => +v ? (v > 0 ? 'ยุบ ' : 'ยืด ') + Math.abs(v) + ' มม.' : 'ปกติ' },
    { type: 'range', key: 'lean', label: 'แรงเข้าโค้ง', min: -6, max: 6, step: 1, fmt: v => +v ? 'เอียง ' + Math.abs(v) + '°' : 'วิ่งตรง' },
    { type: 'seg', key: 'kind', label: 'ปีกนกบน', options: [['short', 'สั้นกว่า'], ['equal', 'ยาวเท่ากัน']] },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['ball', 'ลูกหมากหลวม'], ['bush', 'บูชแตก'], ['spring', 'สปริงล้า']] }
  ],
  readout: st => { const b = pose(st.R / 118, st.kind), m = mac(st.R / 118); return { big: [b.camber.toFixed(1) + '°', 'แคมเบอร์ล้อขวาที่เปลี่ยนไป'], rows: [['ล้อขวาขยับ', st.R + ' มม.'], ['ปีกนกบนสั้น', pose(st.R / 118).camber.toFixed(1) + '°'], ['ปีกนกเท่ากัน', pose(st.R / 118, 'equal').camber.toFixed(1) + '°'], ['สตรัตที่ระยะเดียวกัน', m.camber.toFixed(1) + '°']], note: FAULTS[st.fault] || 'ค่าลบคือหัวล้อเอนเข้าหารถ ช่วยให้หน้ายางเต็มพื้นตอนเข้าโค้ง', warn: st.fault !== 'none' }; },
  quiz: [
    { q: 'ปีกนกบนสั้นกว่าปีกนกล่างเพื่ออะไร', c: ['ประหยัดเหล็ก', 'ให้หัวล้อเอนเข้าในเมื่อยุบ', 'ให้รถสูงขึ้น', 'ให้ถอดง่าย'], a: 1, why: 'ชดเชยการเอียงของตัวรถตอนเข้าโค้ง' },
    { q: 'ปีกนกคู่ดีกว่าสตรัตด้านใด', c: ['ราคาถูก', 'คุมมุมล้อได้ดีกว่า', 'ชิ้นส่วนน้อย', 'กินที่น้อย'], a: 1, why: 'กำหนดมุมได้จากความยาวและตำแหน่งแขน' },
    { q: 'ลูกหมากใดรับน้ำหนักมากในแบบที่สปริงกดปีกนกล่าง', c: ['บน', 'ล่าง', 'คันชัก', 'เท่ากัน'], a: 1, why: 'น้ำหนักรถผ่านสปริงลงปีกนกล่าง' },
    { q: 'ก่อนถอดลูกหมากล่างต้องทำอะไร', c: ['รองปีกนกล่างด้วยแม่แรง', 'คลายสปริงด้วยค้อน', 'ถอดพวงมาลัย', 'ไม่ต้องทำอะไร'], a: 0, why: 'สปริงดันปีกนกลงแรงมาก' },
    { q: 'เบรกแล้วรถดึงและพวงมาลัยไม่นิ่ง ควรตรวจอะไร', c: ['บูชปีกนก', 'ไดชาร์จ', 'หัวเทียน', 'ไส้กรองแอร์'], a: 0, why: 'บูชแตก ปีกนกขยับได้เองตอนเบรก' }
  ]
};
