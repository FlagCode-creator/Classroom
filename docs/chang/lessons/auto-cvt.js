import { THREE, D, add, many, group, mat, box, cyl, poly, slab, rbox, ring, gear, coil, lathe, bolts, dots, rnd, clamp, mix } from '../kit.js';
import { ds, metals, bearing } from './engine-kit.js';
import { makeWheel, around, ease } from './chassis-kit.js';
import { half, vanes } from './show-kit.js';

const H = Math.PI / 2, FY = -2.7, BY = 3.5, W = 1, K = .27, C = BY - FY;
/** ความยาวสายพานรอบชามสองใบ (หน่วยภาพ) */
export const length = (a, b) => { const q = Math.asin((b - a) / C); return 2 * Math.sqrt(C * C - (b - a) ** 2) + a * (Math.PI - 2 * q) + b * (Math.PI + 2 * q); };
const LEN = length(.95, 2.2);
/** รัศมีสายพานที่ชามหลังเมื่อรู้รัศมีชามหน้า สายพานยาวคงที่ */
export function rear(a) { let lo = .4, hi = 3; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; length(a, m) < LEN ? lo = m : hi = m; } return lo; }
/** สถานะทั้งระบบจากรอบเครื่องและน้ำหนักเม็ดตุ้ม (กรัม) */
export function cvt(st) {
  const g = +st.weight, from = 5200 + (11 - g) * 260, top = st.fault === 'belt' ? .72 : st.fault === 'roller' ? .55 : 1, u = clamp((st.rpm - from) / 2300, 0, top), rf = mix(.95, 1.85, u) - (st.fault === 'belt' ? .12 : 0), rr = rear(rf), ratio = rr / rf, grip = clamp((st.rpm - 2800) / 1100) * (st.fault === 'clutch' ? .7 : 1), back = st.rpm / ratio, kmh = back * grip / 10 * 1.35 * .06;
  return { u, rf, rr, ratio, grip, back, kmh, from };
}
const FAULTS = { roller: '<b>เม็ดตุ้มสึกเป็นเหลี่ยม</b> เร่งแล้วสะดุด ความเร็วปลายหาย เปลี่ยนทั้งชุด 6 เม็ด', belt: '<b>สายพานบาง</b> จมลงในร่องชาม รอบสูงแต่รถไม่วิ่ง ใกล้ขาด วัดความกว้างเทียบคู่มือ', clutch: '<b>ผ้าคลัตช์สึกหรือเปื้อนน้ำมัน</b> ออกตัวอืด มีกลิ่นไหม้ ชามคลัตช์ร้อนจนสีเปลี่ยน' };

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu, cut } = metals(), P = new THREE.Plane(new THREE.Vector3(0, 0, -1), .02), clip = { side: 2, clippingPlanes: [P] }, ax = [0, 0, -H], both = [];
  // ชิ้นหมุนสมมาตร: ครึ่งหลังเห็นตลอด ครึ่งหน้าเห็นเมื่อประกอบเต็ม
  const body = (g, pts, m, part) => { half(g, pts, m, { rot: ax, part, cut: mat(0xd9dee2, 'cut') }); const f = group(g, { rot: [Math.PI, 0, 0], part }); half(f, pts, m, { rot: ax, part }); both.push(f); };
  const shaft = (y, x0, x1, r = .3) => add(root, cyl(r, x1 - x0), mat(0xdfe4e8, 'turned'), { at: [(x0 + x1) / 2, y, 0], rot: ax, part: 'shaft' }), blue = mat(0x3f86cf, 'steel'), gold = mat(0xe0a53a, 'steel'), green = mat(0x35a56b, 'paint');
  shaft(FY, -5.2, 2.5); shaft(BY, -4.6, 5.1, .27);
  // ชามหน้า: ใบพัดอยู่กับที่ขวา ชามเลื่อนซ้าย แผ่นรองเม็ดตุ้ม
  const ff = group(root, { at: [0, FY, 0], part: 'fixed' }), RF = 2.35; body(ff, [[.31, .05], [RF, RF * K], [RF, RF * K + .14], [.8, .42], [.6, .75], [.31, .75]], mat(0xb8c0c8, 'turned'), 'fixed'); const fan = group(ff); for (let i = 0; i < 16; i++) { const g = group(fan, { rot: [i / 16 * Math.PI * 2, 0, 0] }); add(g, box(.42, 1.25, .07), mat(0xaeb6bf, 'cast', clip), { at: [.78, 1.6, 0], rot: [0, 0, .25], hull: false, part: 'fixed' }); } add(fan, cyl(.36, .3, .36, 6), forged, { at: [1, 0, 0], rot: ax, hull: false, part: 'fixed' });
  const mv = group(root, { at: [0, FY, 0], part: 'variator' }); body(mv, [[.5, -.05], [RF, -RF * K], [RF, -RF * K - .14], [2.1, -.98], [1.55, -.78], [.95, -.42], [.72, -.42], [.72, -1.25], [.5, -1.25]], blue, 'variator'); const rp = group(root, { at: [-2.35, FY, 0], part: 'ramp' }); body(rp, [[.31, -.12], [1.1, -.1], [2.1, .42], [2.1, .56], [1.05, .06], [.31, .08]], mat(0x8b96a2, 'steel'), 'ramp');
  const spinF = group(root, { at: [0, FY, 0] }), rol = Array.from({ length: 6 }, (_, i) => { const g = group(spinF, { rot: [i / 6 * Math.PI * 2 + H * .34, 0, 0] }), r = group(g, { part: 'roller' }); add(r, cyl(.33, .62), mat(0xff8a2a, 'plastic'), { rot: [H, 0, 0] }); add(r, cyl(.19, .64), brass, { rot: [H, 0, 0], hull: false }); return r; });
  // ชามหลัง: ใบซ้ายอยู่กับที่ ใบขวาเลื่อน มีสปริงดัน
  const rf = group(root, { at: [0, BY, 0], part: 'rear' }), RB = 2.6; body(rf, [[.3, -.05], [RB, -RB * K], [RB, -RB * K - .13], [.75, -.32], [.6, -.6], [.3, -.6]], mat(0xb8c0c8, 'turned'), 'rear'); body(rf, [[.3, -.05], [.46, -.05], [.46, 3.2], [.3, 3.2]], steel, 'rear'); const rm = group(root, { at: [0, BY, 0], part: 'rearmove' }); body(rm, [[.48, .05], [RB, RB * K], [RB, RB * K + .13], [.85, .38], [.85, 1.05], [.48, 1.05]], blue, 'rearmove'); const sp = add(root, coil(.72, 1, 6, .085), mat(0xd8402c, 'paint'), { at: [0, BY, 0], rot: ax, part: 'spring' });
  // คลัตช์แรงเหวี่ยงและชามคลัตช์
  const cl = group(root, { at: [3.25, BY, 0] }); add(cl, cyl(1.5, .12), mat(0x8b96a2, 'steel', clip), { rot: ax, at: [-.25, 0, 0], hull: false, part: 'shoe' }); const shoes = [0, 1, 2].map(i => { const g = group(cl, { rot: [i / 3 * Math.PI * 2, 0, 0] }), q = group(g, { part: 'shoe' }), s = new THREE.Shape(); s.absarc(0, 0, 1.78, H - .82, H + .82, false); s.absarc(0, 0, 1.05, H + .72, H - .72, true); add(q, slab(s, .62, .31), mat(0x59697a, 'cast', clip), { rot: [0, H, 0], hull: false }); const l = new THREE.Shape(); l.absarc(0, 0, 1.9, H - .78, H + .78, false); l.absarc(0, 0, 1.78, H + .78, H - .78, true); add(q, slab(l, .6, .3), mat(0xb0703a, 'paper', clip), { rot: [0, H, 0], hull: false }); add(g, coil(.09, .7, 9, .025), mat(0xffd34a, 'paint', clip), { at: [.35, 1.12, 1.3], rot: [-.6, 0, 0], hull: false, part: 'shoe' }); return q; });
  const bell = group(root, { at: [3.25, BY, 0], part: 'bell' }), bm = mat(0xaeb6bf, 'turned'); body(bell, [[2.02, -.5], [2.16, -.5], [2.16, .8], [.27, .8], [.27, .62], [2.02, .62]], bm, 'bell'); add(bell, box(.9, .06, .3), mat(0xffd34a, 'plastic', clip), { at: [.1, 2.17, 0], hull: false });
  // เฟืองท้ายและล้อ
  const g1 = add(root, gear(.55, 14, .6, .27, .12), gold, { at: [-3.6, BY, 0], rot: [0, H, 0], part: 'final' }), g2 = add(root, gear(1.55, 40, .55, .3, .12), gold, { at: [-3.6, BY - 2.12, 0], rot: [0, H, 0], part: 'final' }); add(root, cyl(.3, 5.4), steel, { at: [-5.4, BY - 2.12, 0], rot: ax, part: 'final' }); const wh = makeWheel(root, { R: 2.7, r: 1.55, w: 1.4, at: [-7.3, BY - 2.12, 0], rot: [0, -H, 0] }); bearing(root, [-2.6, BY, 0], .55, 'shaft').rotation.y = H; bearing(root, [-3.5, FY, 0], .62, 'shaft').rotation.y = H;
  // ข้อเหวี่ยง ก้านสูบ และลูกสูบ
  const ck = group(root, { at: [-5.2, FY, 0], part: 'crank' }); for (const x of [-.62, .42]) add(ck, slab(poly(Array.from({ length: 30 }, (_, i) => { const a = i / 30 * Math.PI * 2, r = Math.sin(a) > .2 ? 1.05 : 1.45; return [r * Math.cos(a), r * Math.sin(a)]; })), .4, .2), mat(0x8b96a2, 'cast'), { at: [x, 0, 0], rot: [0, H, 0] }); add(ck, cyl(.24, .9), steel, { at: [-.1, .72, 0], rot: ax }); add(root, cyl(.3, 1.4), steel, { at: [-6.4, FY, 0], rot: ax, part: 'crank' }); const rod = group(root, { part: 'crank' }); add(rod, slab(poly([[-.26, 0], [.26, 0], [.16, 2.1], [-.16, 2.1]]), .3, .15), forged, { rot: [0, H, 0] }); const ps = group(root, { part: 'crank' }); add(ps, cyl(.86, 1), mat(0xc3cad1, 'steel')); many(ps, new THREE.TorusGeometry(.86, .03, 6, 40), black, [[0, .3, 0, H], [0, .12, 0, H]], { hull: false });
  // สายพาน: แถบหน้าตัดสี่เหลี่ยมคางหมู คำนวณใหม่เมื่อรัศมีเปลี่ยน
  const N = 128, ix = []; for (let i = 0; i < N; i++) for (let q = 0; q < 4; q++) { const a = i * 4 + q, b = i * 4 + (q + 1) % 4; ix.push(a, b, a + 4, b, b + 4, a + 4); } const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ix.length * 3), 3)); const belt = add(root, bg, mat(0x3a3f47, 'rubber', { side: 2, flatShading: true }), { hull: false, part: 'belt' }), cog = many(root, box(.8, .1, .2), mat(0x2a2e34, 'rubber', clip), Array.from({ length: 58 }, () => [0, 0, 0]), { hull: false, part: 'belt' }), stripe = add(root, box(1.02, .03, .3), mat(0xffd34a, 'plastic', clip), { hull: false, part: 'belt' }); belt.frustumCulled = cog.frustumCulled = false; const cap = [0, 1].map(() => add(root, new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3)), mat(0x7b4a2c, 'rubber', { side: 2 }), { hull: false, part: 'belt' })); cap.forEach(c => { c.frustumCulled = false; }); let path = [], total = 1, key = '';
  const route = (a, b, x) => { const q = Math.asin((b - a) / C), P0 = []; const arc = (cy, r, t0, t1, n) => { for (let i = 0; i <= n; i++) { const t = mix(t0, t1, i / n); P0.push([cy + r * Math.sin(t), r * Math.cos(t), t]); } }; arc(FY, a, -H, -Math.PI + q, 20); arc(BY, b, Math.PI + q, H, 42); const back = P0.slice(); const line = back.map(([y, z, t]) => [y, -z, Math.PI - t]).reverse(); path = [...back, ...line.slice(1)]; const pos = bg.attributes.position, V = path.map(([y, z, t]) => { const o = .16, s = Math.sin(t), c = Math.cos(t); return [[x - W / 2 - o * K, y + o * s, z + o * c], [x + W / 2 + o * K, y + o * s, z + o * c], [x + W / 2 - o * K, y - o * s, z - o * c], [x - W / 2 + o * K, y - o * s, z - o * c]]; }), flat = V.flat(), n = V.length - 1; for (let i = 0; i < n * 24; i++) pos.setXYZ(i, ...flat[ix[i]]); pos.needsUpdate = true; bg.computeVertexNormals(); bg.userData.n = n * 24; bg.userData.half = (back.length - 1) * 24; [V[0], V[back.length - 1]].forEach((v, j) => { const p = cap[j].geometry.attributes.position; [0, 1, 2, 0, 2, 3].forEach((k, i) => p.setXYZ(i, v[k][0], v[k][1], v[k][2] + .015)); p.needsUpdate = true; cap[j].geometry.computeVertexNormals(); }); let l = 0; path.forEach((p, i) => { if (i) l += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]); p[3] = l; }); total = l; };
  const at = s => { s = ((s % total) + total) % total; let i = 1; while (path[i][3] < s) i++; const a = path[i - 1], b = path[i], k = (s - a[3]) / (b[3] - a[3] || 1); return [mix(a[0], b[0], k), mix(a[1], b[1], k), Math.atan2(b[0] - a[0], b[1] - a[1])]; };
  const dust = dots(root, 24, .06, 0xffb35a), o = new THREE.Object3D(), cool = new THREE.Color(0xaeb6bf), hot = new THREE.Color(0xc0603a); let u = 0, s = 0, a = 0, b = 0, w = 0, k = 0, t = 0, x = 0;
  return {
    update(dt) {
      const q = cvt(st), run = st.playing ? dt : 0, v = st.rpm / 1500 * run, full = st.look === 'full'; t += run; u = ease(u, q.rf, dt, 5); k = ease(k, q.grip, dt, 6); const r2 = rear(u), bx = u * K - W / 2 + .05, id = u.toFixed(3); P.constant = full ? 99 : .02; both.forEach(g => { g.visible = full; }); cap.forEach(c => { c.visible = !full; });
      if (id !== key) { key = id; x = bx; route(u, r2, bx); } bg.setDrawRange(0, full ? bg.userData.n : bg.userData.half);
      // ตำแหน่งชามเลื่อนมาจากรัศมีสายพาน
      const wob = st.fault === 'roller' && run ? Math.sin(t * 22) * .03 : 0; mv.position.x = bx - W / 2 + u * K + wob; const D0 = bx - W / 2 + r2 * K; rf.position.x = D0; rm.position.x = bx + W / 2 - r2 * K; const sx = rm.position.x + .4, sl = 2.85 - sx; sp.position.set(sx, BY, 0); sp.scale.y = sl; const rr0 = mix(1.05, 1.72, (u - .95) / .9), rx = -2.35 + .42 + mix(.02, .34, (u - .95) / .9); rol.forEach((g, i) => { g.position.set(rx, rr0, 0); g.scale.set(st.fault === 'roller' ? .78 : 1, 1, 1); });
      a += v; b += v * u / r2; w += v * u / r2 * k; s += v * u; fan.rotation.x = -a; spinF.rotation.x = -a; cl.rotation.x = -b; shoes.forEach(g => { g.position.y = mix(0, .11, clamp(k * 1.5)); }); g1.rotation.set(0, H, w, 'YXZ'); g2.rotation.set(0, H, -w * 14 / 40, 'YXZ'); wh.rotation.set(0, -H, -w * 14 / 40, 'YXZ'); ck.rotation.x = -a; const cy = FY + .72 * Math.cos(a), cz = -.72 * Math.sin(a), py = cy + Math.sqrt(2.1 ** 2 - cz * cz); rod.position.set(-5.3, cy, cz); rod.rotation.x = Math.asin(-cz / 2.1); ps.position.set(-5.3, py + .1, 0);
      for (let i = 0; i < 58; i++) { const [y, z, g] = at(s + i / 58 * total); o.position.set(x, y, z); o.rotation.set(-g, 0, 0); o.translateY(-.2); o.updateMatrix(); cog.setMatrixAt(i, o.matrix); } cog.instanceMatrix.needsUpdate = true; { const [y, z, g] = at(s); stripe.position.set(x, y, z); stripe.rotation.set(-g, 0, 0); stripe.translateY(.17); }
      const slip = st.rpm > 2800 && k < .95; bm.color.lerpColors(cool, hot, st.fault === 'clutch' && slip ? .9 : 0); dust.set(i => { const e = (i / 24 + t) % 1, g = i * 2.4; return [3.1 + (i % 3) * .3, BY + (1.95 + e * .5) * Math.cos(g), -Math.abs((1.95 + e * .5) * Math.sin(g)), slip ? (1 - e) * 1.6 : 0]; });
    }
  };
}

const N0 = { rpm: 1700, weight: 11, look: 'cut', fault: 'none' };
export default {
  id: 'cvt', title: 'สายพานและชามรถออโต้', en: 'Scooter CVT',
  view: { from: [6, 5, 30], at: [-1.8, .6, 0], size: [17.6, 13.6], turn: 65 },
  hint: 'ภาพผ่าครึ่ง จัดชามหน้าไว้ล่าง ชามหลังไว้บน',
  state: { ...N0, rpm: 6500 }, build,
  live: st => { const q = cvt(st); return `<b>${q.kmh < 1 ? 'เดินเบา คลัตช์ยังไม่จับ' : q.kmh.toFixed(0) + ' กม./ชม.'}</b><span>อัตราทดสายพาน ${q.ratio.toFixed(2)} : 1</span>`; },
  parts: [
    { id: 'belt', key: 1, name: 'สายพาน', en: 'Drive belt', at: [-.6, .4, -.8], text: 'หน้าตัดคางหมู ด้านข้างเป็นด้านที่จับชาม ตรวจทุก 8,000 กม. เปลี่ยนราว 24,000 กม. หรือตามคู่มือ' },
    { id: 'variator', key: 1, name: 'ชามเลื่อนหน้า', en: 'Movable drive face', at: [-.9, -1.9, .1], text: 'ถูกเม็ดตุ้มดันเข้าหาอีกใบ บีบสายพานให้ลอยออกขอบ' },
    { id: 'fixed', key: 1, name: 'ชามใบพัด', en: 'Fixed face with fan', at: [.8, -1.8, .1], text: 'ยึดกับข้อเหวี่ยง มีใบพัดเป่าลมระบายความร้อนสายพาน' },
    { id: 'roller', key: 1, still: 3, name: 'เม็ดตุ้ม', en: 'Roller weights', at: [0.0, -0.19, 0.72], text: 'หกเม็ด รอบสูงแล้วเหวี่ยงออก เม็ดหนักเปลี่ยนอัตราทดเร็ว เม็ดเบาออกตัวแรงแต่รอบจัด' },
    { id: 'ramp', key: 1, name: 'แผ่นรองเม็ดตุ้ม', en: 'Ramp plate', at: [.2, -1.6, .1], text: 'เอียงบังคับให้เม็ดตุ้มที่เหวี่ยงออกดันชามไปทางขวา' },
    { id: 'rear', key: 1, name: 'ชามหลัง', en: 'Driven face', at: [-.8, 2.2, .1], text: 'สายพานจมลงเมื่อชามถูกถ่างออก' },
    { id: 'rearmove', name: 'ชามเลื่อนหลัง', en: 'Movable driven face', text: 'ถ่างออกได้เมื่อสายพานดึงแรงกว่าสปริง' },
    { id: 'spring', key: 1, name: 'สปริงชามหลัง', en: 'Contra spring', at: [0, .5, .8], text: 'บีบชามหลังไว้ให้สายพานอยู่ขอบ และดึงกลับเมื่อผ่อนคันเร่ง' },
    { id: 'shoe', key: 1, still: 1, name: 'ผ้าคลัตช์แรงเหวี่ยง', en: 'Centrifugal clutch', at: [0, 1.3, .1], text: 'สามก้อน เหวี่ยงออกจับชามคลัตช์ตั้งแต่ราว 2,800 รอบ' },
    { id: 'bell', key: 1, name: 'ชามคลัตช์', en: 'Clutch bell', at: [.7, 2.1, .1], text: 'ต่อกับเพลาไปล้อ ร้อนจนเป็นสีรุ้งแปลว่าคลัตช์ลื่น' },
    { id: 'final', key: 1, name: 'เฟืองท้าย', en: 'Final reduction', at: [0, .6, .9], text: 'ทดรอบลงอีกก่อนถึงล้อ มีน้ำมันเฟืองท้ายแยกต่างหาก ต้องเปลี่ยนตามระยะ' },
    { id: 'shaft', name: 'เพลาและลูกปืน', en: 'Shafts and bearings', text: 'ล่างคือเพลาข้อเหวี่ยง บนคือเพลาคลัตช์' },
    { id: 'crank', key: 1, still: 1, name: 'ข้อเหวี่ยงและลูกสูบ', en: 'Crank and piston', at: [0.45, -0.2, 0.9], text: 'ต้นกำลัง' },
    { id: 'wheel', name: 'ล้อหลัง', en: 'Rear wheel', text: 'ต่อกับเฟืองท้าย' },
    { id: 'tyre', name: 'ยาง', en: 'Tyre', text: 'ยกขาตั้งคู่แล้วเร่งเครื่อง ล้อจะหมุน ระวังจีวรและมือ' }
  ],
  overview: `<p class="lead">รถออโต้ไม่มีเฟืองเปลี่ยนเกียร์ ใช้ชามสองใบบีบสายพานให้วิ่งวงเล็กวงใหญ่ต่างกัน อัตราทดจึงเปลี่ยนได้ต่อเนื่องไม่กระตุก</p>
  <h3>ทำงานเอง ไม่ต้องสั่ง</h3><ol><li>รอบเดินเบา คลัตช์ยังไม่จับ รถไม่เคลื่อน</li><li>เร่งราว 2,800 รอบ ผ้าคลัตช์เหวี่ยงออกจับชาม</li><li>รอบสูงขึ้น เม็ดตุ้มเหวี่ยงออก บีบชามหน้า สายพานลอยออกขอบ</li><li>สายพานยาวเท่าเดิม จึงดึงให้จมลงที่ชามหลัง รถวิ่งเร็วขึ้น</li></ol>
  <h3>คิดอัตราทด</h3><p>อัตราทด = รัศมีชามหลัง ÷ รัศมีชามหน้า ออกตัว 2.20 ÷ 0.95 = 2.3 วิ่งเร็วเหลือราว 0.7</p>
  <div class="danger"><b>ความปลอดภัย</b> ห้ามเร่งเครื่องขณะเปิดฝาครอบสายพาน ชายผ้าและนิ้วถูกดูดเข้าไปได้ ก่อนถอดชามให้ถอดปลั๊กหัวเทียน ใช้เครื่องมือล็อกชาม อย่าใช้ไขควงงัดครีบใบพัด ฝุ่นสายพานห้ามเป่าด้วยปาก</div>`,
  steps: [
    { title: 'เดินเบา', text: 'สายพานหมุน แต่ผ้าคลัตช์ยังไม่แตะชาม', set: { ...N0 }, focus: 'shoe' },
    { title: 'ออกตัว', text: 'ผ้าคลัตช์เหวี่ยงออกจับชาม สายพานชามหน้าวงเล็กสุด แรงดี', set: { ...N0, rpm: 4300 }, focus: 'bell' },
    { title: 'เม็ดตุ้มเหวี่ยงออก', text: 'ดันชามเลื่อนไปทางขวา บีบสายพาน', set: { ...N0, rpm: 6200 }, focus: 'roller' },
    { title: 'สายพานลอยขึ้น', text: 'ชามหน้าวงใหญ่ขึ้น ชามหลังวงเล็กลง', set: { ...N0, rpm: 7000 }, focus: 'belt' },
    { title: 'ความเร็วสูงสุด', text: 'อัตราทดต่ำสุด ล้อหมุนเร็วแต่แรงน้อย', set: { ...N0, rpm: 8000 }, focus: 'rear' }
  ],
  controls: [
    { type: 'range', key: 'rpm', label: 'รอบเครื่อง', min: 1500, max: 8500, step: 100, fmt: v => (+v).toLocaleString() + ' รอบ/นาที' },
    { type: 'seg', key: 'weight', label: 'เม็ดตุ้ม', options: [[9, '9 กรัม'], [11, '11 กรัม'], [13, '13 กรัม']] },
    { type: 'seg', key: 'look', label: 'การมอง', options: [['cut', 'ผ่าครึ่ง'], ['full', 'ประกอบเต็ม']] },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['roller', 'เม็ดตุ้มสึก'], ['belt', 'สายพานบาง'], ['clutch', 'คลัตช์ลื่น']] }
  ],
  readout: st => { const q = cvt(st); return { big: [q.kmh.toFixed(0) + ' กม./ชม.', 'ความเร็วรถ'], rows: [['อัตราทดสายพาน', q.ratio.toFixed(2) + ' : 1'], ['ชามหลังหมุน', q.back.toFixed(0) + ' รอบ/นาที'], ['คลัตช์จับ', (q.grip * 100).toFixed(0) + '%'], ['เริ่มเปลี่ยนอัตราทดที่', q.from.toFixed(0) + ' รอบ']], note: FAULTS[st.fault] || (st.weight < 11 ? 'เม็ดเบา: รอบขึ้นสูงก่อนเปลี่ยน ออกตัวแรง กินน้ำมันมากกว่า' : st.weight > 11 ? 'เม็ดหนัก: เปลี่ยนเร็ว รอบต่ำ นุ่มและประหยัด แต่ขึ้นเขาอืด' : 'น้ำหนักเม็ดตุ้มเป็นตัวอย่าง ใช้ตามรุ่นรถ'), warn: st.fault !== 'none' }; },
  quiz: [
    { q: 'รอบเครื่องสูงขึ้น เม็ดตุ้มทำอะไร', c: ['เหวี่ยงออกแล้วดันชามให้บีบสายพาน', 'หลุดออก', 'หยุดหมุน', 'ดึงสายพานให้หย่อน'], a: 0, why: 'แรงเหวี่ยงดันเม็ดออกไปตามแผ่นเอียง' },
    { q: 'รัศมีชามหลัง 2 หน่วย ชามหน้า 1 หน่วย เครื่อง 4,000 รอบ ชามหลังหมุนกี่รอบ', c: ['1,000', '2,000', '4,000', '8,000'], a: 1, why: '4,000 ÷ (2 ÷ 1) = 2,000' },
    { q: 'เดินเบาแล้วรถไม่เคลื่อน เพราะอะไร', c: ['คลัตช์แรงเหวี่ยงยังไม่จับ', 'สายพานหยุด', 'เบรกติด', 'ไม่มีน้ำมัน'], a: 0, why: 'รอบต่ำ สปริงดึงผ้าคลัตช์กลับไว้' },
    { q: 'รอบเครื่องสูงแต่รถไม่ค่อยวิ่งและมีกลิ่นไหม้ ควรตรวจอะไร', c: ['ผ้าคลัตช์และสายพาน', 'ไฟเลี้ยว', 'กระจกมอง', 'แตร'], a: 0, why: 'ลื่นที่จุดใดจุดหนึ่ง แรงกลายเป็นความร้อน' },
    { q: 'เปลี่ยนเม็ดตุ้มให้เบาลงจะได้อะไร', c: ['ออกตัวแรงขึ้น รอบสูงขึ้น', 'ประหยัดขึ้นเสมอ', 'ความเร็วปลายไม่จำกัด', 'ไม่ต้องใช้สายพาน'], a: 0, why: 'ต้องใช้รอบสูงกว่าจึงเริ่มเปลี่ยนอัตราทด' }
  ]
};
