/* ชิ้นส่วนเครื่องยนต์ที่หลายบทใช้ร่วมกัน (หน่วยสมมติ: รัศมีกระบอกสูบ 1.15) */
import { THREE, D, add, many, group, mat, box, cyl, ball, poly, slab, rect, disc as circle, holes, ring, gear, lathe, coil, trough, tube, curve, belt, bolts, clear, paint, mix, clamp } from '../kit.js';

export const R = .9, L = 3;                       // รัศมีข้อเหวี่ยง, ความยาวก้านสูบ
/** ความสูงของสลักลูกสูบเหนือแกนข้อเหวี่ยง; องศา 0 = ศูนย์ตายบน */
export const pinY = (deg, r = R, l = L) => { const t = deg * D; return r * Math.cos(t) + Math.sqrt(l * l - (r * Math.sin(t)) ** 2); };
/** รูปการยกของลูกเบี้ยว 0–1 ในรอบ 720 องศา */
export const bump = (deg, mid, half) => { const d = ((deg - mid) % 720 + 1080) % 720 - 360; return Math.abs(d) < half ? Math.cos(d / half * Math.PI / 2) ** 2 : 0; };
export const strokeOf = deg => Math.floor(((deg % 720) + 720) % 720 / 180);
export const STROKES = ['ดูด', 'อัด', 'ระเบิด', 'คาย'];
export const sector = (r0, r1, a0, a1) => poly([...arc(r1, a0, a1), ...arc(r0, a1, a0)]);
export const arc = (r, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n) * D; return [r * Math.cos(a), r * Math.sin(a)]; });
export const DEP = 1.7;
export const both = m => [m, m, m];
export const ds = (c, f) => mat(c, f, { side: THREE.DoubleSide });
export const slabGear = (r, n, d = .14) => gear(r, n, d, r * .2, .055);

let set = null;
/** ชุดวัสดุเครื่องยนต์ */
export function metals() {
  if (set) return set;
  const hatch = paint(256, 256, (g, w) => {
    g.fillStyle = '#e3e7eb'; g.fillRect(0, 0, w, w);
    g.strokeStyle = '#b9c1ca'; g.lineWidth = 7;
    for (let i = -256; i < 512; i += 42.667) { g.beginPath(); g.moveTo(i, 256); g.lineTo(i + 256, 0); g.stroke(); }
  }).tex;
  hatch.wrapS = hatch.wrapT = THREE.RepeatWrapping; hatch.repeat.set(1.1, 1.1);
  const cut = mat(0xffffff, 'cut', { map: hatch }), alu = mat(0xaab2bb, 'cast');
  return set = {
    cut, alu, metal: [cut, alu], inner: ds(0x59616d, 'cast'), deep: mat(0x78818d, 'cast', { metalness: .2 }), steel: mat(0xcfd4da, 'steel'), forged: mat(0x9aa3af, 'oiled'),
    black: mat(0x23272f, 'plastic'), rubber: mat(0x24262b, 'rubber'), brass: mat(0xd9ab4e, 'steel'), bronze: mat(0xb87a45, 'turned'), hole: mat(0x15181e, 'rubber'), copper: mat(0xc26a35, 'steel'),
    liner: ds(0x868f9b, 'turned'), iron: mat(0x737c88, 'cut'), gasket: mat(0x9c5b2f, 'turned')
  };
}
/** รูน็อตบนหน้าตัด */
export const boltHoles = (p, list, r = .075, part = 'case') => many(p, cyl(r, .04), metals().hole, list.map(([x, y]) => [x, y, .003, Math.PI / 2]), { part, hull: false, shadow: false });
/** ปลอกหรือหน้าแปลนผ่าครึ่งรอบท่อแนวนอน */
export const jacket = (p, x0, x1, r0, r1, m, part, y = 5.75) => add(p, trough([[x0, y], [(x0 + x1) / 2, y], [x1, y]], r0, r1 - r0), both(m), { part });
/** ลูกปืนรองเพลา หน้าอยู่ในระนาบ xy */
export function bearing(p, at, k = 1, part = 'bearing') {
  const { steel } = metals(), br = group(p, { at, part });
  br.scale.setScalar(k);
  add(br, ring(.7, .585, .24), steel); add(br, ring(.46, .345, .24), steel);
  many(br, ball(.085, 14), mat(0xeef1f4, 'steel'), Array.from({ length: 11 }, (_, i) => { const a = i / 11 * Math.PI * 2; return [.522 * Math.cos(a), .522 * Math.sin(a), .03]; }), { hull: false });
  return br;
}

/** ลูกสูบผ่าครึ่ง; rings = ความสูงร่องแหวน, bowl = หลุมห้องเผาไหม้บนหัวลูกสูบ (ดีเซล) */
export function makePiston(root, { rings = [.33, .19, .05], bowl = false, skirt = .55 } = {}) {
  const { cut, steel } = metals(), alu = mat(0xc6ccd3, 'turned');
  const side = s => [[s * 1.1, .5], ...rings.flatMap(y => [[s * 1.1, y + .04], [s * 1, y + .04], [s * 1, y - .04], [s * 1.1, y - .04]]), [s * 1.1, -skirt]];
  const dish = [[-.68, .5], [-.66, .24], [-.5, .13], [-.3, .15], [0, .31], [.3, .15], [.5, .13], [.66, .24], [.68, .5]];
  const under = bowl ? -.02 : .16;
  const piston = group(root, { part: 'piston' });
  add(piston, slab(poly([...side(1), [.94, -skirt], [.9, -.1], [.7, under], [-.7, under], [-.9, -.1], [-.94, -skirt], ...side(-1).reverse(), ...(bowl ? dish : [])]), .14, .03, .012), [cut, alu]);
  add(piston, cyl(1.1, .5 + skirt, 1.1, 48, true, Math.PI / 2, Math.PI), ds(0xc6ccd3, 'turned'), { at: [0, (.5 - skirt) / 2, 0] });
  if (bowl) {
    // หลุมกลึงครึ่งวงบนหัวลูกสูบ
    const pr = [[1.1, .5], ...dish.slice(4).reverse()].map(([x, y]) => new THREE.Vector2(Math.max(x, .001), y));
    add(piston, new THREE.LatheGeometry(pr, 40, Math.PI / 2, Math.PI), ds(0x8c8781, 'cast'), { hull: false });
  } else add(piston, new THREE.CylinderGeometry(1.1, 1.1, .05, 48, 1, false, Math.PI / 2, Math.PI), mat(0x8c8781, 'cast'), { at: [0, .475, 0], hull: false });
  add(piston, new THREE.CylinderGeometry(1.02, 1.02, .05, 40, 1, false, Math.PI / 2, Math.PI), mat(0x8b939d, 'cast'), { at: [0, under, 0], hull: false });
  rings.forEach((y, i) => {
    const m = ds(i === 2 ? 0xd9a552 : i ? 0x6f7885 : 0xe6eaee, 'steel');
    add(piston, cyl(1.135, .065, 1.135, 48, true, Math.PI / 2, Math.PI), m, { at: [0, y, 0], part: 'rings' });
    many(piston, box(.12, .062, .05), m, [[-1.075, y, .02], [1.075, y, .02]], { part: 'rings' });
  });
  add(piston, cyl(.34, .5), mat(0xa9b1bb, 'cast'), { at: [0, 0, -.6], rot: [Math.PI / 2, 0, 0] });
  add(piston, ring(.155, .075, .75), steel, { at: [0, 0, -.18], part: 'pin' });
  return piston;
}
/** ลูกสูบเต็มลูก ใช้ในเครื่องหลายสูบ */
export function wholePiston(root) {
  const p = group(root, { part: 'piston' }), side = [.33, .19, .05].flatMap(y => [[1.1, y - .04], [1, y - .04], [1, y + .04], [1.1, y + .04]].reverse());
  add(p, lathe([[0, .46], [.8, .46], [.86, .5], [1.08, .5], [1.1, .47], ...side, [1.1, -.55], [.95, -.55], [.93, .1], [0, .1]].reverse(), 48), mat(0xc6ccd3, 'turned'));
  [.33, .19, .05].forEach((y, i) => add(p, lathe([[1, y - .032], [1.125, y - .032], [1.125, y + .032], [1, y + .032]], 48), mat(i === 2 ? 0xd9a552 : i ? 0x6f7885 : 0xe6eaee, 'steel'), { part: 'rings', hull: false }));
  add(p, cyl(.15, 2.16), metals().steel, { rot: [Math.PI / 2, 0, 0], part: 'pin' });
  return p;
}
/** ก้านสูบหน้าตัดตัว I ฝาประกับ และบูชทองเหลือง */
export function makeRod(root) {
  const { forged, brass } = metals(), rod = group(root, { part: 'rod' });
  for (const s of [-1, 1]) add(rod, slab(poly([[s * .26, .36], [s * .15, .36], [s * .07, L - .24], [s * .15, L - .24]]), .2, .1), forged);
  add(rod, slab(poly([[-.17, .3], [.17, .3], [.08, L - .22], [-.08, L - .22]]), .07, .035), mat(0x7f8894, 'cast'));
  add(rod, ring(.45, .29, .26), forged); add(rod, ring(.295, .24, .27), brass);
  add(rod, ring(.28, .19, .26), forged, { at: [0, L, 0] }); add(rod, ring(.195, .155, .27), brass, { at: [0, L, 0] });
  for (const s of [-1, 1]) add(rod, box(.18, .52, .24), forged, { at: [s * .44, 0, 0] });
  add(rod, box(1.08, .018, .27), mat(0x20242b), { hull: false });
  bolts(rod, [[-.44, -.26, 0, Math.PI, 0, 0], [.44, -.26, 0, Math.PI, 0, 0]], .085);
  return rod;
}
/** รูปตุ้มถ่วงของเพลาข้อเหวี่ยง */
export function webShape() {
  const w = new THREE.Shape();
  w.moveTo(-.38, .95); w.absarc(0, .9, .4, Math.PI, 0, true); w.lineTo(.62, 0);
  w.lineTo(1.3, -.35); w.absarc(0, 0, 1.35, -15 * D, -165 * D, true); w.lineTo(-.62, 0); w.closePath();
  return w;
}
/** เพลาข้อเหวี่ยง: disc = รัศมีล้อกลมเต็มวง (เครื่อง 2 จังหวะ), fly = ล้อช่วยแรง */
export function makeCrank(root, { disc = 0, fly = true } = {}) {
  const { hole } = metals(), crank = group(root, { part: 'crank' }), web = disc ? circle(disc) : webShape();
  add(crank, slab(web, .35, -.3, .05), [mat(0x9aa3ae, 'brushed'), mat(0x737c88, 'cast')]);
  many(crank, cyl(.15, .02), mat(0x2b3038, 'rubber'), (disc ? [[-.8, .35], [.8, .35], [-.62, .72], [.62, .72]] : [[-.62, -.78], [0, -1], [.62, -.78]]).map(([x, y]) => [x, y, -.295, Math.PI / 2]), { hull: false, shadow: false });
  add(crank, cyl(.24, .8), mat(0xe2e6ea, 'steel'), { at: [0, .9, -.22], rot: [Math.PI / 2, 0, 0] });
  add(crank, cyl(.07, .02), hole, { at: [0, .9, .182], rot: [Math.PI / 2, 0, 0], hull: false });
  add(crank, cyl(.33, 2.2), mat(0xc3cad1, 'turned'), { at: [0, 0, -1.42], rot: [Math.PI / 2, 0, 0] });
  if (!fly) return crank;
  const f = group(crank, { at: [0, 0, -2.15], part: 'flywheel' });
  add(f, ring(1.95, 1.45, .42), mat(0xa2abb6, 'turned')); add(f, ring(1.5, .3, .16), mat(0x7a838f, 'cast'));
  many(f, cyl(.2, .19), hole, Array.from({ length: 6 }, (_, i) => { const a = i / 3 * Math.PI; return [.95 * Math.cos(a), .95 * Math.sin(a), 0, Math.PI / 2]; }), { hull: false, shadow: false });
  return crank;
}
/** วางกลไกให้ตรงกับมุมข้อเหวี่ยง คืนความสูงสลักลูกสูบ */
export function pose(deg, { piston, rod, crank }) {
  const th = deg * D, y = pinY(deg);
  piston.position.y = y; crank.rotation.z = -th;
  rod.position.set(R * Math.sin(th), R * Math.cos(th), 0);
  rod.rotation.z = Math.atan2(R * Math.sin(th), y - R * Math.cos(th));
  return y;
}

/** รูปลูกเบี้ยว: รัศมีฐาน + ระยะยก; half = ครึ่งช่วงเปิด (องศาเพลาข้อเหวี่ยง) */
export function lobe(base, lift, half) {
  const s = new THREE.Shape();
  for (let i = 0; i < 90; i++) {
    const d = i * 4 - 180, k = base + lift * bump(d * 2, 0, half), a = -Math.PI / 2 + d * D;
    s[i ? 'lineTo' : 'moveTo'](k * Math.cos(a), k * Math.sin(a));
  }
  return s;
}
/** ชุดวาล์ว สปริง และลูกเบี้ยว; tilt = มุมเอียง (เรเดียน) */
export function makeValve(root, { x, y, tilt = 0, part, color, lift, half, r = .375, base = .28, stem = 2.1, wheel = true, thick = 1, camColor = 0xc9b27a }) {
  const { steel, forged, bronze, hole } = metals(), q = r / .375, g = group(root, { at: [x, y, 0], rot: [0, 0, tilt] }), v = group(g, { part });
  add(v, lathe([[0, -.05], [.35 * q, -.05], [.375 * q, 0], [.36 * q, .05], [.2, .13], [.1, .27], [.065, .5], [.065, stem], [0, stem]], 40), mat(color, 'steel'));
  add(v, lathe([[.07, stem - .16], [.14, stem - .14], [.3, stem - .1], [.3, stem - .03], [.12, stem], [0, stem]]), steel);
  add(v, cyl(.17, .06), forged, { at: [0, stem + .02, 0] });
  add(g, cyl(.125, .62), bronze, { at: [0, stem - 1.04, 0], part: 'spring' });
  add(g, cyl(.29, .05), forged, { at: [0, stem - .77, 0], part: 'spring' });
  const sp = group(g, { at: [0, stem - .74, 0], part: 'spring' });
  add(sp, coil(.225, .72, 6, .034), mat(0x2f9d85, 'paint'));
  const at = [0, stem + .06 + base, -.3];
  const c = group(g, { at, part: 'cam' });
  add(c, slab(lobe(base, lift, half), .42 * thick, .22), mat(camColor, 'steel'));
  add(c, cyl(.15, 1.4), mat(0x8f98a4, 'turned'), { at: [0, 0, -.4], rot: [Math.PI / 2, 0, 0] });
  bolts(c, [[0, 0, .3, Math.PI / 2]], .1);
  let k = null;
  if (wheel) {
    k = group(g, { at, part: 'chain' });
    add(k, slabGear(.54, 20), forged, { at: [0, 0, -1.05] });
    many(k, cyl(.085, .13), hole, Array.from({ length: 5 }, (_, i) => { const a = i / 2.5 * Math.PI; return [.31 * Math.cos(a), .31 * Math.sin(a), -1.05, Math.PI / 2]; }), { hull: false, shadow: false });
  }
  /** ตั้งระยะยกจริง และมุมลูกเบี้ยว (องศาข้อเหวี่ยงนับจากจุดยกสูงสุด) */
  const set = (up, off) => { v.position.y = -up; sp.scale.y = 1 - up / .72; c.rotation.z = -off / 2 * D; };
  return { g, v, sp, c, k, set };
}
/** หัวเทียน ปลายเขี้ยวอยู่ที่ y = 0 */
export function makePlug(parent, { at = [0, 0, 0], rot, k = 1, boot = true } = {}) {
  const { steel, copper, rubber } = metals(), p = group(parent, { at, rot, part: 'plug' });
  p.scale.setScalar(k);
  add(p, lathe([[0, .18], [.11, .18], ...Array.from({ length: 9 }, (_, i) => [[.115, .23 + i * .07], [.145, .265 + i * .07]]).flat(), [.115, .88], [.2, .9], [.2, 1], [0, 1]]), steel);
  add(p, new THREE.TorusGeometry(.18, .035, 8, 28), copper, { at: [0, .92, 0], rot: [Math.PI / 2, 0, 0], hull: false });
  add(p, cyl(.26, .26, .26, 6), steel, { at: [0, 1.14, 0] });
  add(p, lathe([[0, 1.25], [.17, 1.25], [.15, 1.4], ...Array.from({ length: 5 }, (_, i) => [[.125, 1.46 + i * .16], [.16, 1.52 + i * .16], [.16, 1.56 + i * .16], [.125, 1.6 + i * .16]]).flat(), [.11, 2.3], [.1, 2.6], [0, 2.6]]), mat(0xfbf9f4, 'ceramic'));
  add(p, cyl(.05, .1), mat(0xe9d9b0, 'steel'), { at: [0, .15, 0] }); add(p, box(.05, .22, .07), steel, { at: [.115, .12, 0] }); add(p, box(.17, .04, .07), steel, { at: [.06, .025, 0] });
  if (boot) add(p, lathe([[0, 2.48], [.2, 2.48], [.22, 2.6], [.18, 2.66], [.22, 2.74], [.18, 2.8], [.2, 2.9], [.17, 3.25], [.11, 3.4], [0, 3.4]]), rubber);
  return p;
}

/* ---------- เสื้อสูบ ฝาสูบ และฝาครอบ แบบผ่าครึ่งที่ระนาบ z = 0 ---------- */
export const A = 20 * D, SX = .62, SY = 4.78, STEM = 2.1, W = .34;
/** water = เสื้อน้ำหล่อเย็นแทนครีบ, oil = น้ำมันเครื่องในอ่าง */
export function makeBlock(casing, { water = false, oil = true } = {}) {
  const { alu, metal, deep, steel, iron } = metals(), hole = (l, r, p) => boltHoles(casing, l, r, p);
  // เสื้อสูบ + ครีบระบายความร้อน + ปลอกสูบเหล็กหล่อ
  for (const s of [-1, 1]) {
    if (water) {
      // ช่องน้ำหล่อเย็นรอบกระบอกสูบ
      add(casing, slab(holes(rect(1.05, 2.9, .06, s * 1.795, 3.05), rect(.46, 2.3, .12, s * 1.74, 3.1)), DEP), metal, { part: 'jacket' });
      add(casing, slab(rect(.46, 2.3, .12, s * 1.74, 3.1), .9, -.06, 0), clear(0x3f9be0, .72), { part: 'jacket' });
      add(casing, box(.13, 3.15, .3), iron, { at: [s * 1.212, 2.93, -.135], part: 'cylinder' });
      continue;
    }
    const pts = [[s * 1.27, 1.6], [s * 1.5, 1.6]];
    for (let y = 1.9; y < 4.2; y += .3) pts.push([s * 1.5, y], [s * 2.38, y + .02], [s * 2.38, y + .1], [s * 1.5, y + .13]);
    pts.push([s * 1.5, 4.5], [s * 1.27, 4.5]);
    add(casing, slab(poly(pts), DEP, 0, .018), metal, { part: 'fins' });
    add(casing, box(.13, 3.15, .3), iron, { at: [s * 1.212, 2.93, -.135], part: 'cylinder' });
  }
  add(casing, cyl(1.15, 3.15, 1.15, 48, true, Math.PI / 2, Math.PI), mat(0x868f9b, 'turned', { side: THREE.DoubleSide }), { at: [0, 2.93, 0], part: 'cylinder', hull: false });

  // ห้องข้อเหวี่ยง: ผนัง แผ่นหลังมีครีบเสริม เบ้าแบริ่ง และหูยึดรอบขอบ
  const wall = [...arc(2.3, 49, 0), [2.3, -2], [2, -2.35], [-2, -2.35], [-2.3, -2], ...arc(2.3, 180, 131),
    ...arc(1.98, 125.5, 180), [-1.98, -1.85], [-1.8, -2.05], [1.8, -2.05], [1.98, -1.85], ...arc(1.98, 0, 54.5)];
  add(casing, slab(poly(wall), DEP), metal, { part: 'case' });
  add(casing, slab(poly([...arc(2.1, 0, 180, 24), [-2.1, -2.2], [2.1, -2.2]]), .12, -DEP + .02), deep, { part: 'case' });
  many(casing, box(.12, 1.2, .16), deep, [20, 65, 115, 160, 215, 325].map(a => [1.3 * Math.cos(a * D), 1.3 * Math.sin(a * D), -1.6, 0, 0, (a - 90) * D]), { part: 'case', hull: false });
  const lugs = [[2.42, .15], [-2.42, .15], [2.05, 1.35], [-2.05, 1.35], [2.4, -1.5], [-2.4, -1.5], [1.1, -2.42], [-1.1, -2.42]];
  many(casing, cyl(.2, DEP - .02), alu, lugs.map(([x, y]) => [x, y, -DEP / 2 - .012, Math.PI / 2]), { part: 'case' });
  hole(lugs);
  add(casing, ring(.86, .62, .5), alu, { at: [0, 0, -1.4], part: 'case' });
  bearing(casing, [0, 0, -1.16]);
  if (oil) add(casing, slab(poly([[-1.96, -2.04], [1.96, -2.04], [1.97, -1.45], [-1.97, -1.45]]), DEP - .12, -.015, 0), clear(0xc87f14, .82, { roughness: .06 }), { part: 'oil', hull: true });
  bolts(casing, [[0, -2.36, -.8, Math.PI, 0, 0]], .2, { part: 'case' });
  add(casing, tube(curve([[2.2, -1.3, -1.1], [2.65, -.6, -1.1], [2.75, .5, -1.1]]), .07), steel, { part: 'case' });
  add(casing, new THREE.TorusGeometry(.15, .045, 10, 28), mat(0xf2b01e, 'plastic'), { at: [2.76, .74, -1.1], part: 'case' });
}
/** inn, ex = ทางพอร์ตจาก port(); flat = ฝาแบนของเครื่องดีเซล */
export function makeHead(casing, { inn = IN, ex = EX, flat = false } = {}) {
  const { metal, inner, rubber } = metals(), hole = (l, r, p) => boltHoles(casing, l, r, p);
  // ฝาสูบ แบ่งเป็นสามชิ้นเพื่อเว้นช่องพอร์ต + ปะเก็น
  for (const [s, w] of [[-1, inn], [1, ex]]) {
    add(casing, slab(poly([[s * 1.15, 4.52], ...w.low, [s * 2.3, 4.52]]), DEP), metal, { part: 'head' });
    add(casing, box(1.24, .05, DEP), mat(0x9c5b2f, 'turned'), { at: [s * 1.79, 4.5, -DEP / 2 + .02], part: 'gasket' });
    add(casing, box(.32, .06, DEP), rubber, { at: [s * 2.3, 6.16, -DEP / 2 + .02], part: 'gasket' });
  }
  add(casing, slab(poly([...(flat ? [] : [[0, 5.02]]), ...inn.up, [-2.3, 6.13], [2.3, 6.13], ...[...ex.up].reverse()]), DEP), metal, { part: 'head' });
  if (!flat) add(casing, slab(poly([[-1.15, 4.4], [1.15, 4.4], [1.15, 4.7], [0, 5.1], [-1.15, 4.7]]), .1, -1.1), inner, { part: 'head', hull: false });
  hole([[-2.1, 4.72], [2.1, 4.72], [-.42, 5.95], [.42, 5.95], [-2.12, 5.95 + .06], [2.12, 6.01]], .06, 'head');
}
export function makeCover(casing, { color = 0xb5231d, back = 0x7c1a17 } = {}) {
  const { cut, black } = metals();
  // ฝาครอบเพลาลูกเบี้ยว พ่นสีแดง
  const cap = (x, y, r) => [[-x, 6.19], [-x, y], ...arc(r, 180, 90, 8).map(([a, b]) => [a - x + r, b + y]), ...arc(r, 90, 0, 8).map(([a, b]) => [a + x - r, b + y]), [x, y], [x, 6.19]];
  const red = mat(color, 'paint');
  add(casing, slab(poly([...cap(2.45, 7.35, .8), ...cap(2.27, 7.32, .66).reverse()]), DEP), [cut, red], { part: 'cover' });
  add(casing, slab(poly(cap(2.3, 7.33, .68)), .1, -DEP + .02), mat(back, 'paint'), { part: 'cover' });
  many(casing, box(.09, .07, DEP - .1), red, [-1.25, -.95, -.65, .65, .95, 1.25].map(x => [x, 8.17, -DEP / 2]), { part: 'cover', hull: false });
  for (const s of [-1, 1]) add(casing, box(.42, .16, DEP), red, { at: [s * 2.6, 6.28, -DEP / 2], part: 'cover' });
  bolts(casing, [-1, 1].flatMap(s => [-.4, -1.3].map(z => [s * 2.64, 6.36, z])), .1, { part: 'cover' });
  const fill = group(casing, { at: [1.75, 8.02, -1], rot: [0, 0, -.12], part: 'cover' });
  add(fill, cyl(.36, .26), black, { at: [0, .12, 0] }); many(fill, box(.08, .24, .08), black, Array.from({ length: 12 }, (_, i) => { const a = i / 6 * Math.PI; return [.36 * Math.cos(a), .12, .36 * Math.sin(a), 0, -a]; }), { hull: false }); add(fill, box(.44, .12, .1), black, { at: [0, .29, 0] });
}
/** โซ่หรือสายพานรอบเฟือง; คืนฟังก์ชันเลื่อนโซ่ตามระยะทาง */
export function makeChain(parent, circles, { z = 0, gap = .13, part = 'chain', size = [.1, .075, .12], m = mat(0x5b636e, 'oiled') } = {}) {
  const way = belt(circles, gap), q = new THREE.Object3D();
  const links = many(parent, box(...size, .02), m, Array.from({ length: way.n }, () => [0, 0, 0]), { part, hull: false });
  links.frustumCulled = false; links.position.z = z;
  return s => {
    for (let i = 0; i < way.n; i++) {
      const t = i / way.n + s / way.len, p = way.at(t), p2 = way.at(t + .003);
      q.position.copy(p); q.rotation.z = Math.atan2(p2.y - p.y, p2.x - p.x); q.updateMatrix(); links.setMatrixAt(i, q.matrix);
    }
    links.instanceMatrix.needsUpdate = true;
  };
}
/** เดินมุมเพลาตามเวลา; full = องศาต่อหนึ่งรอบการทำงาน */
export const turn = full => (st, dt) => {
  if (!st.playing) return;
  st.deg += dt * st.rpm * .06;
  const [a, b] = st.loop || [0, full];
  if (st.deg >= b) st.deg = a + (st.deg - b) % (b - a);
  if (st.deg < a) st.deg = a;
};

const TONE = { air: 0x8cc8f0, press: 0x2f7fd0, fire: 0xffb020, hot: 0xe0603a, ash: 0xb98a84 }, tc = new THREE.Color();
/** สีแก๊สตามจังหวะ (0–3) และสัดส่วนในจังหวะ k */
export function gasTone(c, s, k, fire = true) {
  if (s === 0) return c.set(TONE.air);
  if (s === 1) return c.set(TONE.air).lerp(tc.set(TONE.press), k);
  if (s === 2) return fire ? c.set(TONE.fire).lerp(tc.set(TONE.hot), clamp(k * 1.5)) : c.set(TONE.press).lerp(tc.set(TONE.air), k);
  return c.set(fire ? TONE.hot : TONE.air).lerp(tc.set(fire ? TONE.ash : TONE.air), k);
}
/** แก๊สในกระบอกสูบ: กล่องที่ยืดตามลูกสูบ; fit(ล่าง, บน) */
export function makeGas(root, w = 1.13, d = 1, z = -.12) {
  const m = clear(0x8cc8f0, .62, { side: THREE.DoubleSide, roughness: .6 }), g = add(root, slab(poly([[-w, -.5], [w, -.5], [w, .5], [-w, .5]]), d, z, 0), m);
  g.raycast = () => {};
  return { m, g, fit(a, b) { const h = Math.max(b - a, .02); g.scale.y = h; g.position.y = a + h / 2; } };
}
/** ตำแหน่งบนเส้นทาง [[x, y], …] ที่สัดส่วน t */
export const along = (path, t) => { const f = clamp(t, 0, .9999) * (path.length - 1), i = f | 0, k = f - i; return [mix(path[i][0], path[i + 1][0], k), mix(path[i][1], path[i + 1][1], k)]; };
/** แปลงเส้นทางให้จุดห่างเท่ากัน จุดที่วิ่งจึงเร็วสม่ำเสมอ; รับจุด 2 หรือ 3 มิติ */
export function even(pts, n = 80) {
  const v = pts.map(p => [p[0], p[1], p[2] ?? 0]), a = [0];
  for (let i = 1; i < v.length; i++) a.push(a[i - 1] + Math.hypot(...v[i].map((q, j) => q - v[i - 1][j])));
  return Array.from({ length: n + 1 }, (_, k) => { const s = k / n * a.at(-1); let i = 1; while (i < a.length - 1 && a[i] < s) i++; const t = (s - a[i - 1]) / (a[i] - a[i - 1] || 1); return v[i].map((q, j) => mix(v[i - 1][j], q, t)); });
}
export const on = (path, q) => { const f = (((q % 1) + 1) % 1) * (path.length - 1), i = f | 0, k = f - i, a = path[i], b = path[Math.min(i + 1, path.length - 1)]; return a.map((v, j) => mix(v, b[j], k)); };

/* ท่อพอร์ตโค้งจากบ่าวาล์วออกข้างฝาสูบ และขอบเนื้อโลหะรอบท่อ */
export function port(s, { sx, sy, tilt = 0, out = 2.3, ey = 5.75, w = .34, reach = .9 }, far = []) {
  const x = s * sx, ux = s * Math.sin(tilt), uy = Math.cos(tilt), cx = x + ux * reach, cy = sy + uy * reach, p = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14, a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t; p.push([a * x + b * cx + c * s * out, a * sy + b * cy + c * ey]); }
  const up = [], low = [];
  p.forEach(([px, py], i) => {
    const a = p[Math.max(i - 1, 0)], b = p[Math.min(i + 1, p.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l * -s, ny = (b[0] - a[0]) / l * s;
    up.push([px + nx * w, py + ny * w]); low.push([px - nx * w, py - ny * w]);
  });
  return { path: p.concat(far), up, low };
}
/** ภาพประกอบหน้าปัดกลม: เข็มชี้ค่า v ในช่วง [a, b] */
export const needle = (v, a, b) => mix(130, -130, clamp((v - a) / (b - a))) * D;
export const IN = port(-1, { sx: SX, sy: SY, tilt: A }, [[-3, 5.75], [-3.8, 5.75], [-4.4, 5.75]]), EX = port(1, { sx: SX, sy: SY, tilt: A });
