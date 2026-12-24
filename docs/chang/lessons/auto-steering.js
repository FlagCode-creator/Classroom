import { THREE, D, add, many, group, mat, clear, box, cyl, ball, poly, slab, rbox, ring, gear, lathe, trough, tube, curve, bolts, dots, clamp } from '../kit.js';
import { ds, metals, even, on } from './engine-kit.js';
import { makeWheel, makeDisc, around, ease } from './chassis-kit.js';

const H = Math.PI / 2, BASE = 2.6, TRACK = 1.5, LOCK = 540;
/** มุมล้อซ้ายและขวา (องศา บวก = ขวา) จากมุมเฉลี่ย: ล้อในโค้งเลี้ยวมากกว่า */
export function ackermann(mid) {
  if (Math.abs(mid) < .01) return { L: 0, R: 0, turn: Infinity };
  const r = BASE / Math.tan(mid * D), f = x => Math.atan(BASE / x) / D;
  return { L: f(r + TRACK / 2), R: f(r - TRACK / 2), turn: Math.abs(r) + TRACK / 2 };
}
/** สภาพจริงของล้อเมื่อหมุนพวงมาลัย st.wheel องศา */
export function steer(st) {
  const play = st.fault === 'rack' ? 30 : 0, w = Math.sign(st.wheel) * Math.max(0, Math.abs(st.wheel) - play), mid = clamp(w / st.ratio, -38, 38), a = ackermann(mid);
  if (st.fault === 'tie') a.L = Math.sign(a.L) * Math.max(0, Math.abs(a.L) - 4);
  if (st.fault === 'toe') a.L += 3;
  return { ...a, mid, rack: w / 360 * 2 * Math.PI * 7, turns: 38 * st.ratio * 2 / 360 };
}
const FAULTS = {
  tie: '<b>ลูกหมากปลายคันชักหลวม</b> ล้อซ้ายขยับตามไม่ครบ พวงมาลัยสั่นและมีเสียงกึกตอนผ่านหลุม หลุดเมื่อไรล้อบังคับไม่ได้ทันที เปลี่ยนก่อนใช้รถ แล้วตั้งศูนย์',
  rack: '<b>แร็คสึก พวงมาลัยมีระยะฟรี</b> หมุน 30 องศาแรกล้อยังไม่ขยับ ตรวจฟันแร็ค บูช และข้อต่อคอพวงมาลัย',
  toe: '<b>ศูนย์ล้อเพี้ยน</b> คันชักซ้ายขวายาวไม่พอดีกัน รถกินข้างและยางสึกด้านเดียว ปรับที่เกลียวคันชักบนเครื่องตั้งศูนย์'
};
const PV = [4.7, 0, -1], ARM = [-.35, -.15, -1.7], RZ = -2.85, RY = -.15, PX = 2;

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu, cut, hole } = metals(), g0 = group(root);
  // พวงมาลัย คอพวงมาลัย และข้อต่อกากบาท
  const C = new THREE.Vector3(PX, 5.3, 4.6), J = new THREE.Vector3(PX, 1.75, -1.35), dir = J.clone().sub(C).normalize(), col = group(root, { at: C.toArray() }); col.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), dir);
  const sw = group(col, { part: 'wheel' }), hide = mat(0x23262c, 'rubber'); add(sw, new THREE.TorusGeometry(1.75, .19, 16, 64), hide); many(sw, new THREE.TorusGeometry(1.75, .205, 12, 10, .5), mat(0x8a3a22, 'rubber'), [[0, 0, 0, 0, 0, -.25], [0, 0, 0, 0, 0, Math.PI - .25]], { hull: false }); add(sw, new THREE.TorusGeometry(1.75, .2, 12, 6, .1), mat(0xff7a1a), { rot: [0, 0, H - .05], hull: false });
  for (const a of [0, Math.PI, -H]) add(sw, slab(poly([[.4, -.22], [1.7, -.13], [1.7, .13], [.4, .22]]), .12, .02), mat(0xaeb6bf, 'brushed'), { rot: [0, 0, a] }); add(sw, slab(poly([[-.75, .35], [.75, .35], [.6, -.5], [.3, -.72], [-.3, -.72], [-.6, -.5]]), .4, .16, .08), hide); add(sw, ring(.24, .17, .05), steel, { at: [0, -.08, .17] });
  const len = C.distanceTo(J), shaft = group(col, { part: 'column' }); add(shaft, cyl(.17, len - .3), mat(0xc3cad1, 'turned'), { at: [0, 0, -len / 2], rot: [H, 0, 0] }); add(col, cyl(.36, len * .42), mat(0x39414d, 'powder'), { at: [0, 0, -len * .36], rot: [H, 0, 0], part: 'column' }); add(col, box(1.5, .3, .5), mat(0x39414d, 'powder'), { at: [0, .35, -len * .3], part: 'column' });
  const uj = (p, ax, m) => { const g = group(p, { part: 'joint', ...ax }); for (const s of [-1, 1]) add(g, box(.12, .42, .5, .05), forged, { at: [s * .25, 0, .12] }), add(g, box(.42, .12, .5, .05), forged, { at: [0, s * .25, -.12] }); add(g, cyl(.09, .62), steel, { rot: [0, 0, H] }); add(g, cyl(.09, .62), steel, {}); return g; };
  const j1 = uj(shaft, { at: [0, 0, -len] }), low = group(root, { at: J.toArray() }), P = new THREE.Vector3(PX, .75, RZ + .62), dl = P.clone().sub(J), low2 = group(low); low.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), dl.clone().normalize()); add(low2, cyl(.16, dl.length()), mat(0xc3cad1, 'turned'), { at: [0, 0, -dl.length() / 2], rot: [H, 0, 0], part: 'column' }); uj(low2, { at: [0, 0, -dl.length()] });
  // แร็คและเฟืองพีเนียน
  const pin = group(root, { at: [PX, RY, RZ + .62], part: 'pinion' }), blue = mat(0x3f86cf, 'steel'), pg = gear(.37, 12, 1, .1, .06); add(pin, pg, blue, { rot: [H, 0, 0] }); add(pin, cyl(.17, 1.9), blue, { at: [0, .1, 0] }); add(root, lathe([[.62, .55], [.62, .95], [.24, 1.05], [.24, .55]]), alu, { at: [PX, RY, RZ + .62], part: 'housing' });
  const rk = group(root, { part: 'rack' }), gold = mat(0xe0a53a, 'steel'); add(rk, cyl(.24, 6.9), mat(0xdfe4e8, 'turned'), { rot: [0, 0, H], at: [0, RY, RZ] }); add(rk, box(3.7, .42, .2, .02), gold, { at: [PX - .1, RY, RZ + .13] }); many(rk, slab(poly([[-.075, 0], [.075, 0], [.035, .13], [-.035, .13]]), .42, .21), gold, Array.from({ length: 19 }, (_, i) => [PX - 1.84 + i * .194, RY, RZ + .22, H, 0, 0]), { hull: false });
  add(g0, trough([[-3.1, RY], [0, RY], [3.1, RY]], .4, .14), [ds(0x9aa3ae, 'cast'), alu, ds(0xe3e7eb, 'cut')], { at: [0, 0, RZ - .02], part: 'housing' }); for (const x of [-2.3, .2]) { add(root, box(.4, .22, .9), alu, { at: [x, RY - .5, RZ - .15], part: 'housing' }); add(root, cyl(.24, .35), rubber, { at: [x, RY - .5, RZ + .45], part: 'housing' }); } for (const x of [-3, 3]) add(root, ring(.5, .26, .16), brass, { at: [x, RY, RZ], rot: [0, H, 0], part: 'housing' });
  // ยางกันฝุ่น คันชัก และลูกหมาก
  const S = [-1, 1], boot = S.map(s => add(root, lathe([[.5, 0], ...Array.from({ length: 7 }, (_, i) => [[.5 - i * .025, .05 + i * .14], [.34 - i * .02, .12 + i * .14]]).flat(), [.2, 1.02], [.18, 1.1]]), ds(0x2a2d33, 'rubber'), { at: [s * 3.08, RY, RZ], rot: [0, 0, -s * H], part: 'boot' }));
  const rod = S.map(() => { const g = group(root, { part: 'tierod' }); add(g, cyl(.11, 1), steel, { rot: [H, 0, 0] }); return g; }), end = S.map(() => { const g = group(root, { part: 'ballend' }); add(g, cyl(.27, .3), mat(0x5b636e, 'oiled')); add(g, cyl(.29, .1), rubber, { at: [0, .19, 0] }); add(g, cyl(.1, .75), steel, { at: [0, .35, 0] }); bolts(g, [[0, .62, 0]], .13); return g; });
  // ดุมล้อและล้อ
  const kn = S.map(s => {
    const g = group(root, { at: [s * PV[0], 0, PV[2]] }), k = group(g, { part: 'knuckle' }); add(k, slab(poly([[-.4, -1.5], [.4, -1.5], [.65, 0], [.35, 1.6], [-.35, 1.6], [-.65, 0]]), .45, .2), mat(0x737c88, 'cast'), { rot: [0, H, 0], at: [s * .15, 0, 0] }); add(k, slab(poly([[-.22, 0], [.22, 0], [.16, 1.75], [-.16, 1.75]]), .3, .15), mat(0x737c88, 'cast'), { rot: [-H, 0, s * .2], at: [0, -.42, -.1] });
    for (const y of [-1.45, 1.6]) add(k, ball(.27), steel, { at: [s * .1, y, 0], part: 'kingpin' }), add(k, cyl(.13, .7), steel, { at: [s * .1, y * 1.12, 0], part: 'kingpin' });
    add(k, cyl(.34, 1.1), steel, { rot: [0, 0, H], at: [s * .7, 0, 0] }); const dk = makeDisc(g, { R: 1.25, ri: .5, t: .24, at: [s * .75, 0, 0], rot: [0, H, 0] }), w = makeWheel(g, { R: 2.15, r: 1.42, w: 1.35, part: 'road', at: [s * 1.55, 0, 0], rot: [0, s * H, 0] }); return { g, w, dk: dk.g };
  });
  // แขนปีกนกและคานหน้า ให้เห็นว่าล้อยึดกับอะไร
  const dark = mat(0x39414d, 'powder'); for (const s of S) { add(root, slab(poly([[0, -.22], [0, .22], [-2.5, 1.3], [-2.5, .8], [-1, 0], [-2.5, -.8], [-2.5, -1.3]].map(([x, y]) => [x * s, y])), .24, .12), dark, { at: [s * 4.75, -1.75, PV[2]], rot: [-H, 0, 0], part: 'arm' }); } add(root, box(4.8, .5, 1.1, .1), dark, { at: [0, -1.7, PV[2]], part: 'arm' });
  const tr = S.map(() => dots(root, 16, .1, 0xff7a1a)), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  let w = st.wheel, sm = { L: 0, R: 0, x: 0 }, t = 0, roll = 0, grab = null, hand = null;
  return {
    drag: {
      through: C, can: id => id === 'wheel',
      start() { st.auto = 'off'; grab = null; return true; },
      move(p) { const q = Math.atan2(p.y - C.y, p.x - C.x); if (grab !== null) { let d = q - grab; d -= Math.round(d / Math.PI / 2) * Math.PI * 2; st.wheel = Math.round(clamp(st.wheel - d / D, -LOCK, LOCK)); } grab = q; },
      end() { grab = null; }
    },
    update(dt) {
      const run = st.playing ? dt : 0; t += run; roll += run * 1.6; w = ease(w, st.wheel, dt, 14); const s = steer({ ...st, wheel: w }), wob = st.fault === 'tie' ? Math.sin(t * 17) * .9 : 0; sm = { L: s.L + wob, R: s.R, x: s.rack / 44 * 1.13 };
      sw.rotation.z = shaft.rotation.z = -w * D; low2.rotation.z = -w * D; pin.rotation.y = -(s.rack / 44 * 1.13) / .37; rk.position.x = sm.x;
      kn[0].g.rotation.y = -sm.L * D; kn[1].g.rotation.y = -sm.R * D; for (const k of kn) k.w.rotation.x = k.dk.rotation.x = 0; kn.forEach((k, i) => { k.w.rotation.set(0, S[i] * H, 0); k.w.rotateZ(-S[i] * roll); k.dk.rotation.set(0, H, 0); k.dk.rotateZ(-roll); });
      S.forEach((q, i) => {
        a.set(q * 3.35 + sm.x, RY, RZ); b.set(q * ARM[0], ARM[1] - .5, ARM[2]).applyAxisAngle(v.set(0, 1, 0), kn[i].g.rotation.y).add(v.set(q * PV[0], 0, PV[2])); if (st.fault === 'tie' && !i) b.y += Math.sin(t * 17) * .05;
        end[i].position.copy(b); b.y -= .02; v.copy(b).sub(a); rod[i].position.copy(a).addScaledVector(v, .5); rod[i].scale.z = v.length(); rod[i].quaternion.setFromUnitVectors(Z, v.normalize()); boot[i].scale.y = Math.max(.45, 1 + q * sm.x * .75);
        const ang = (i ? sm.R : sm.L) * D; tr[i].set(j => { const d = 2.4 + ((j / 16 + t * .12) % 1) * 6, k = ang * d / 9; return [q * 6.25 + Math.sin(ang * .75 + k * .5) * d, -2.05, PV[2] - Math.cos(ang * .75 + k * .5) * d, 1]; });
      });
    }
  };
}

const N = { wheel: 0, ratio: 16, auto: 'off', fault: 'none' }, side = v => Math.abs(v) < 1 ? 'ตรง' : `${v > 0 ? 'ขวา' : 'ซ้าย'} ${Math.abs(v).toFixed(0)}°`;
export default {
  id: 'steering', title: 'ระบบพวงมาลัย', en: 'Rack and pinion steering',
  view: { from: [-9, 14, 22], at: [0, 1.2, -1.2], size: [17, 13], turn: 80 },
  hint: 'จับพวงมาลัยหมุนได้ ลากที่ว่างเพื่อหมุนภาพ',
  state: { ...N, auto: 'on', clock: 0 },
  build,
  tick(st, dt) { if (st.auto === 'on' && st.playing) { st.clock = (st.clock || 0) + dt; st.wheel = Math.round(Math.sin(st.clock * .7) * 420); } },
  live: st => { const s = steer(st); return `<b>พวงมาลัย ${side(st.wheel)}</b><span>ล้อซ้าย ${side(s.L)} ล้อขวา ${side(s.R)}</span>`; },
  parts: [
    { id: 'wheel', key: 1, still: 1, name: 'พวงมาลัย', en: 'Steering wheel', at: [-1.75, 0, .1], text: 'วงใหญ่ช่วยทุ่นแรง ขีดสีส้มบอกตำแหน่งตรง จับที่ 9 และ 3 นาฬิกา' },
    { id: 'column', key: 1, name: 'คอพวงมาลัย', en: 'Steering column', at: [0, .1, -4], text: 'เพลาส่งการหมุนลงไปใต้ท้องรถ ออกแบบให้ยุบได้เมื่อชนด้านหน้า' },
    { id: 'joint', key: 1, name: 'ข้อต่อกากบาท', en: 'Universal joint', at: [.3, .2, 0], text: 'ให้เพลาหักมุมหลบเครื่องยนต์ได้ หลวมแล้วมีเสียงกึกเวลาหมุน' },
    { id: 'pinion', key: 1, name: 'เฟืองพีเนียน', en: 'Pinion', at: [.2, .5, .2], text: 'เฟืองเล็กปลายคอพวงมาลัย หมุนแล้วดันแร็คไปซ้ายขวา' },
    { id: 'rack', key: 1, name: 'แร็ค (เฟืองสะพาน)', short: 'แร็ค', en: 'Rack', at: [.6, 0, -2.6], text: 'แท่งเหล็กมีฟันด้านเดียว เปลี่ยนการหมุนเป็นการเลื่อน' },
    { id: 'housing', key: 1, name: 'เสื้อแร็ค', en: 'Rack housing', at: [-1.5, .35, -2.6], text: 'ยึดกับคานหน้าด้วยบูชยาง บูชเสื่อมแล้วพวงมาลัยไม่คม' },
    { id: 'boot', key: 1, name: 'ยางกันฝุ่นแร็ค', en: 'Rack boot', at: [3.6, .25, -2.5], text: 'ขาดแล้วน้ำกับทรายเข้าไปทำให้แร็คสึก ตรวจทุกครั้งที่ยกรถ' },
    { id: 'tierod', key: 1, name: 'คันชัก', en: 'Tie rod', at: [0, .1, 0], text: 'ดึงและดันล้อ หมุนเกลียวเพื่อปรับมุมโท (toe) ตอนตั้งศูนย์' },
    { id: 'ballend', key: 1, name: 'ลูกหมากปลายคันชัก', short: 'ลูกหมาก', en: 'Tie rod end', at: [0, .6, 0], text: 'ข้อต่อที่ขยับได้ทุกทิศ เพราะล้อเต้นขึ้นลงตลอดเวลา ปลายเกลียวต้องมีปิ่นล็อก' },
    { id: 'knuckle', key: 1, name: 'คอม้า', en: 'Steering knuckle', at: [0, 1.2, .2], text: 'ชิ้นที่ยึดล้อและหมุนเลี้ยวได้ แขนที่ยื่นออกมารับแรงจากคันชัก' },
    { id: 'kingpin', name: 'ลูกหมากปีกนก', en: 'Ball joints', text: 'จุดหมุนบนและล่างของคอม้า รับน้ำหนักรถ หลวมมากล้อพับได้' },
    { id: 'arm', name: 'ปีกนกและคานหน้า', en: 'Control arm and crossmember', text: 'ยึดล้อกับตัวรถและให้ล้อเต้นขึ้นลงได้' },
    { id: 'disc', name: 'จานเบรก', en: 'Brake disc', text: 'หมุนไปกับล้อและเลี้ยวไปพร้อมคอม้า' },
    { id: 'road', key: 1, still: 1, name: 'ล้อหน้า', en: 'Front wheel', at: [0, 1.7, .5], text: 'ล้อในโค้งเลี้ยวมุมมากกว่าล้อนอกโค้งเสมอ' },
    { id: 'tyre', name: 'ยาง', en: 'Tyre', text: 'สึกด้านเดียวเป็นสัญญาณว่าศูนย์ล้อเพี้ยน' }
  ],
  overview: `<p class="lead">หมุนพวงมาลัย เฟืองเล็กดันแท่งเฟืองไปด้านข้าง แท่งเฟืองดึงล้อทั้งสองให้เลี้ยวพร้อมกัน</p>
  <p class="note">ลองจับพวงมาลัยในภาพแล้วหมุนดูได้เลย</p>
  <h3>แรงเดินทางอย่างไร</h3><p>พวงมาลัย คอพวงมาลัย เฟืองพีเนียน แร็ค คันชัก คอม้า แล้วถึงล้อ</p>
  <h3>ทำไมสองล้อเลี้ยวไม่เท่ากัน</h3><p>เวลาเลี้ยว ล้อในโค้งวิ่งเป็นวงเล็กกว่า จึงต้องหักมุมมากกว่า ไม่อย่างนั้นยางจะไถล เรียกว่าเรขาคณิตแบบอัคเคอร์มันน์</p>
  <h3>อัตราทด</h3><p>16 : 1 หมายถึงหมุนพวงมาลัย 16 องศา ล้อเลี้ยว 1 องศา ตัวเลขมากหมุนเบาแต่ต้องหมุนหลายรอบ</p>
  <div class="danger"><b>ความปลอดภัย</b> ระบบบังคับเลี้ยวหลุดคืออุบัติเหตุร้ายแรง ขันด้วยประแจปอนด์ตามค่าคู่มือ ใส่ปิ่นล็อกใหม่ทุกครั้ง และห้ามถอดพวงมาลัยที่มีถุงลมโดยไม่ถอดขั้วแบตเตอรี่และรอตามเวลาที่คู่มือกำหนด</div>`,
  steps: [
    { title: 'หมุนพวงมาลัยขวา', text: 'คอพวงมาลัยและข้อต่อส่งการหมุนลงไปถึงเฟืองพีเนียน', set: { ...N, wheel: 200 }, focus: 'column' },
    { title: 'พีเนียนดันแร็ค', text: 'ฟันขบกัน การหมุนจึงกลายเป็นการเลื่อนไปด้านข้าง', set: { ...N, wheel: 320 }, focus: 'rack' },
    { title: 'คันชักดึงและดันล้อ', text: 'แร็คเลื่อนไปทางหนึ่ง คันชักข้างหนึ่งดัน อีกข้างดึง ล้อจึงเลี้ยวไปทางเดียวกัน', set: { ...N, wheel: 450 }, focus: 'tierod' },
    { title: 'เลี้ยวสุด เทียบสองล้อ', text: 'ล้อขวาอยู่ในโค้ง หักมุมมากกว่าล้อซ้าย จุดสีส้มแสดงทางที่แต่ละล้อจะวิ่ง', set: { ...N, wheel: 540 }, focus: 'road' },
    { title: 'กลับมาตรง', text: 'ขณะรถวิ่ง มุมเอียงของแกนเลี้ยวช่วยให้ล้อกลับมาตรงเอง ประคองพวงมาลัยไว้ ไม่ปล่อยมือ', set: { ...N, wheel: 0 }, focus: 'knuckle' }
  ],
  controls: [
    { type: 'range', key: 'wheel', label: 'หมุนพวงมาลัย', min: -LOCK, max: LOCK, step: 10, fmt: side },
    { type: 'seg', key: 'auto', label: 'หมุนให้ดูเอง', options: [['off', 'หยุด'], ['on', 'หมุนวน']] },
    { type: 'seg', key: 'ratio', label: 'อัตราทดพวงมาลัย', options: [[14, '14 : 1 ไว'], [16, '16 : 1 ทั่วไป'], [20, '20 : 1 เบา']] },
    { type: 'seg', key: 'fault', label: 'จำลองอาการเสีย', options: [['none', 'ปกติ'], ['tie', 'ลูกหมากหลวม'], ['rack', 'แร็คสึก'], ['toe', 'ศูนย์เพี้ยน']] }
  ],
  readout: st => {
    const s = steer(st);
    return { big: [side(s.mid), 'มุมเลี้ยวเฉลี่ยของล้อหน้า'], rows: [['ล้อซ้าย', s.L.toFixed(1) + '°'], ['ล้อขวา', s.R.toFixed(1) + '°'], ['แร็คเลื่อน', Math.abs(s.rack).toFixed(0) + ' มม.'], ['รัศมีวงเลี้ยว', s.turn > 200 ? 'วิ่งตรง' : s.turn.toFixed(1) + ' เมตร'], ['หมุนสุดซ้ายถึงสุดขวา', s.turns.toFixed(1) + ' รอบ']],
      note: FAULTS[st.fault] || 'ตัวเลขคิดจากรถฐานล้อ 2.6 เมตร ระยะล้อซ้ายขวา 1.5 เมตร มุมบวกคือขวา', warn: st.fault !== 'none' };
  },
  quiz: [
    { q: 'แร็คและพีเนียนทำหน้าที่อะไร', c: ['เปลี่ยนการหมุนเป็นการเลื่อนซ้ายขวา', 'เพิ่มความเร็วรถ', 'หยุดล้อ', 'ปั๊มน้ำมัน'], a: 0, why: 'เฟืองเล็กหมุน แท่งเฟืองจึงเลื่อน' },
    { q: 'เลี้ยวขวา ล้อใดหักมุมมากกว่า', c: ['ล้อซ้าย', 'ล้อขวา', 'เท่ากัน', 'ล้อหลัง'], a: 1, why: 'ล้อขวาอยู่ในโค้ง วิ่งเป็นวงเล็กกว่า' },
    { q: 'อัตราทด 16 : 1 หมุนพวงมาลัย 160 องศา ล้อเลี้ยวประมาณกี่องศา', c: ['1', '10', '16', '160'], a: 1, why: '160 ÷ 16 = 10' },
    { q: 'หลังเปลี่ยนลูกหมากปลายคันชักต้องทำอะไรต่อ', c: ['ล้างรถ', 'ตั้งศูนย์ล้อ', 'เปลี่ยนหัวเทียน', 'เติมลมแอร์'], a: 1, why: 'ความยาวคันชักเปลี่ยนไป มุมล้อจึงเพี้ยน' },
    { q: 'รถวิ่งตรงแต่ยางหน้าสึกด้านเดียว ควรสงสัยอะไร', c: ['ศูนย์ล้อเพี้ยน', 'น้ำมันหมดอายุ', 'แตรเสีย', 'ไฟหน้าขาด'], a: 0, why: 'ล้อไม่ขนานกับทางวิ่ง ยางจึงถูกลากไปด้านข้าง' }
  ]
};
