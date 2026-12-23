import { THREE, D, add, many, group, mat, clear, box, cyl, poly, slab, rbox, ring, coil, lathe, trough, tube, curve, bolts, dots, glow, paint, clamp, mix } from '../kit.js';
import { ds, metals, boltHoles, even, on } from './engine-kit.js';
import { makeDisc, makeDial, around, ease } from './chassis-kit.js';

const H = Math.PI / 2, LEVER = 4, BOOST = 3.5, A1 = Math.PI * 22.2 ** 2 / 4, A2 = Math.PI * 57 ** 2 / 4, MASS = 1400;
/** แรงและความดันในระบบ: foot = แรงเหยียบ (นิวตัน), bar, clamp = แรงบีบต่อข้าง (กิโลนิวตัน), a = ความหน่วง (ม./วินาที²) */
export function brake(st) {
  const push = st.foot * LEVER * (st.fault === 'boost' ? 1 : BOOST), mpa = push / A1 * (st.fault === 'leak' ? 0 : st.fault === 'air' ? .3 : 1), press = mpa * A2 / 1000;
  const mu = (st.fault === 'worn' ? .18 : .4) * (1 - .5 * clamp((st.temp - 350) / 250)), fric = 2 * mu * press, want = fric * 1000 * .12 / .3 * 2 * 1.4 / MASS, a = Math.min(want, 8);
  return { push, bar: mpa * 10, press, mu, fric, a, lock: want > 8 && st.v > 1, travel: Math.min(1, st.foot / 400 * .45 + (st.fault === 'leak' ? .5 : st.fault === 'air' ? .4 : 0) * clamp(st.foot / 60)), dist: a > .05 ? (st.speed / 3.6) ** 2 / 2 / a : Infinity };
}
/** เดินเวลา: เหยียบแล้วรถช้าลงและจานร้อนขึ้น ปล่อยแล้วกลับไปความเร็วที่ตั้งไว้ */
export function roll(st, dt) {
  const b = brake(st), v = st.v / 3.6;
  if (st.foot > 0 && b.a > .05) { st.temp += b.a * v * dt * .75; st.v = Math.max(0, st.v - b.a * 3.6 * dt); } else st.v += clamp(st.speed - st.v, -20 * dt, 20 * dt);
  st.temp += (35 - st.temp) * dt * (.01 + v * .0012);
}
const FAULTS = {
  air: '<b>มีลมในท่อเบรก</b> ลมถูกอัดได้ แป้นนิ่มและจม แรงดันหายไป ต้องไล่ลมจากล้อที่ไกลแม่ปั๊มที่สุดก่อน หรือตามลำดับในคู่มือ',
  leak: '<b>น้ำมันเบรกรั่ว</b> แป้นจมถึงพื้น แรงดันไม่ขึ้น วงจรนี้เบรกไม่อยู่ ห้ามขับ รถจริงแยกเป็นสองวงจร จึงยังเหลือเบรกอีกครึ่ง',
  worn: '<b>ผ้าเบรกหมด</b> เหล็กขูดจาน มีเสียงดังครืด แรงเสียดทานลดลงและจานเป็นรอย เปลี่ยนผ้าเป็นคู่ทั้งสองล้อ',
  boost: '<b>หม้อลมเบรกไม่ทำงาน</b> แป้นแข็งมาก ต้องออกแรงเหยียบเพิ่มราว 3 เท่า ตรวจท่อสุญญากาศ'
};

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu, cut, hole, deep } = metals(), X = 4.6, Y = 2.3, fluid = clear(0xe8a422, .8, { roughness: .08 });
  // จานเบรกและดุมล้อ
  const dk = makeDisc(root, { R: 3.1, ri: 1.35, t: .5, at: [X, 0, 0], rot: [0, H, 0] }), hub = group(dk.g, { part: 'hub' }); add(hub, lathe([[0, -.5], [1.45, -.5], [1.45, .1], [1.25, .3], [1.2, .75], [.55, .85], [.5, 1.2], [0, 1.2]]), mat(0x8b949f, 'cast'), { rot: [H, 0, 0] }); many(hub, cyl(.1, .9), steel, around(5, .88, 1.05, () => [H, 0, 0])); many(hub, cyl(.085, .02), hole, around(5, .88, 1.51, () => [H, 0, 0]), { hull: false });
  add(root, cyl(.5, 2.4), forged, { at: [X - 1.6, 0, 0], rot: [0, 0, H], part: 'hub' });
  const kn = mat(0x59616d, 'cast'); add(root, slab(poly([[-1.6, -1.2], [1.2, -1.2], [1.4, 1], [.8, 4], [-1.6, 4], [-2, 1]]), .4, 0), kn, { at: [X - 1.2, 0, -.3], rot: [0, H, 0], part: 'bracket' });
  // คาลิปเปอร์ผ่าครึ่ง
  const cp = group(root, { at: [X, 0, 0], part: 'caliper' }), red = mat(0xc62f22, 'paint'), cutR = mat(0xeef0f2, 'cut', { map: cut.map });
  add(cp, slab(poly([[-3.35, 1.15], [-3.35, 3.55], [-3, 3.95], [1.35, 3.95], [1.62, 3.65], [1.62, 1.45], [.98, 1.45], [.98, 3.3], [-.98, 3.3], [-.98, 3.12], [-2.9, 3.12], [-2.9, 1.48], [-.98, 1.48], [-.98, 1.15]]), 1.9, 0), [cutR, red]); add(cp, cyl(.82, 1.92, .82, 40, true, H, Math.PI), ds(0x9aa3ae, 'turned'), { at: [-1.94, Y, 0], rot: [0, 0, H], hull: false }); many(cp, box(.4, .1, 1.7), red, [-2.4, -1.6, -.8, 0].map(x => [x, 3.98, -.95]), { hull: false });
  const pool = add(cp, cyl(.8, 1, .8, 40, false, H, Math.PI), fluid, { rot: [0, 0, H], at: [-2.6, Y, -.01], part: 'fluid' }), poolF = add(cp, box(1, 1.6, .02), new THREE.MeshBasicMaterial({ color: 0xe0a035, toneMapped: false }), { at: [-2.6, Y, 0], hull: false, shadow: false, part: 'fluid' });
  const pis = group(cp, { at: [0, Y, 0], part: 'piston' }); add(pis, lathe([[0, -.65], [.76, -.65], [.79, -.6], [.79, .6], [.74, .65], [.56, .65], [.54, -.25], [0, -.25]], 48), mat(0xe3e7eb, 'steel'), { rot: [0, 0, -H] });
  add(cp, new THREE.TorusGeometry(.8, .065, 10, 40), mat(0x2f7fd0, 'rubber'), { at: [-1.35, Y, 0], rot: [0, H, 0], part: 'seal' }); add(cp, new THREE.TorusGeometry(.84, .08, 10, 40), rubber, { at: [-.98, Y, 0], rot: [0, H, 0], part: 'seal' });
  add(cp, cyl(.13, .5), brass, { at: [-3.1, 4.1, -.9], part: 'bleed' }); add(cp, cyl(.17, .2, .17, 6), brass, { at: [-3.1, 4, -.9], part: 'bleed' }); add(cp, cyl(.15, .22), rubber, { at: [-3.1, 4.4, -.9], part: 'bleed' });
  // ผ้าเบรก
  const shape = poly([[-1.35, -.62], [-1.15, .72], [-.5, .9], [.5, .9], [1.15, .72], [1.35, -.62], [.6, -.82], [-.6, -.82]]), lin = [], pads = [-1, 1].map(s => { const g = group(root, { at: [X, Y, -.15], part: 'pads' }), f = group(g, { rot: [0, s * H, 0] }); add(f, slab(shape, .13, .13), mat(0x3a4049, 'powder')); lin.push(add(f, slab(shape, .32, 0), mat(0xb0703a, 'paper'))); add(f, box(.05, 1.6, .02), hole, { at: [0, 0, -.33], hull: false }); return g; });
  // ขายึดและสลักเลื่อน
  for (const z of [-2.05]) { add(root, cyl(.17, 3.3), steel, { at: [X - 1.9, 3.35, z], rot: [0, 0, H], part: 'slide' }); add(root, lathe([[.3, 0], [.34, .1], [.24, .2], [.34, .3], [.24, .4], [.34, .5], [.2, .6]]), rubber, { at: [X - 1.4, 3.35, z], rot: [0, 0, H], part: 'slide' }); add(cp, box(.4, .8, .7), red, { at: [-2.9, 3.35, -1.95] }); bolts(cp, [[-3.12, 3.35, -2.05, 0, 0, H]], .15); }
  // แม่ปั๊มเบรกผ่าครึ่ง
  const my = 3, mc = group(root, { at: [-5.4, my, 0], part: 'master' }); add(mc, trough([[-1.9, 0], [0, 0], [2.1, 0]], .5, .24), [ds(0x9aa3ae, 'turned'), alu, ds(0xe3e7eb, 'cut')]); add(mc, cyl(.74, .3, .74, 32, false, H, Math.PI), alu, { at: [2.2, 0, 0], rot: [0, 0, H] }); boltHoles(mc, [[2.2, .3], [2.2, -.3]], .06, 'master');
  const inside = add(mc, cyl(.48, 4, .48, 32, false, H, Math.PI), fluid, { at: [.05, 0, -.01], rot: [0, 0, H], part: 'fluid' }), mp = [-1.2, .55].map(x => { const g = group(mc, { at: [x, 0, 0], part: 'mpiston' }); add(g, lathe([[0, -.32], [.46, -.32], [.46, -.2], [.26, -.14], [.26, .14], [.46, .2], [.46, .3], [0, .3]]), mat(0xd9ab4e, 'steel'), { rot: [0, 0, -H] }); add(g, new THREE.TorusGeometry(.45, .045, 8, 28), rubber, { at: [.25, 0, 0], rot: [0, H, 0], hull: false }); return g; }), ms = [0, 1].map(() => add(mc, coil(.3, 1, 6, .035), steel, { rot: [0, 0, -H], part: 'mpiston' }));
  const rs = group(root, { at: [-5.4, my + 1.85, 0], part: 'reserve' }); add(rs, rbox(2.9, 1.25, 1.3, .25), clear(0xf6f1e2, .5), { hull: true }); const lvl = add(rs, box(2.65, .8, 1.1), clear(0xe8a422, .82), { at: [0, -.16, 0] }); for (const x of [-.9, .9]) { add(rs, cyl(.62, .3), mat(0x23272f), { at: [x, .75, 0] }); add(rs, cyl(.17, .62), clear(0xf6f1e2, .6), { at: [x, -.9, 0] }); } many(rs, box(.5, .035, .02), black, [[-.9, .2, .66], [-.9, -.3, .66]], { hull: false });
  // หม้อลมและแป้นเบรก
  const bo = group(root, { at: [-8.4, my, 0], rot: [0, 0, -H], part: 'booster' }), blk = mat(0x23272f, 'paint'); add(bo, lathe([[0, -.95], [.6, -.95], [.7, -.75], [1.5, -.65], [1.85, -.25], [1.9, 0], [2, .02], [2, .14], [1.9, .16], [1.8, .4], [1.2, .75], [.75, .85], [.7, 1.05], [0, 1.05]], 56), blk); add(root, tube(curve([[-7.9, my + 1.4, .4], [-7.6, my + 2.4, .4], [-6.7, my + 3.4, 0], [-4.4, my + 3.7, -.4], [-2.6, my + 3.6, -.6]]), .14), rubber, { part: 'booster' });
  const pd = group(root, { at: [-11.3, 6.1, 0], part: 'pedal' }); add(pd, slab(poly([[-.15, .15], [.15, .15], [.2, -3], [-.15, -5.6], [-.5, -5.55], [-.12, -3]]), .28, .14), mat(0x39414d, 'powder')); const pad = group(pd, { at: [-.42, -5.6, 0], rot: [0, 0, -.12] }); add(pad, box(.2, 1.05, 1.5, .06), rubber); many(pad, box(.06, .08, 1.35), black, [-.36, -.12, .12, .36].map(y => [-.12, y, 0]), { hull: false }); add(root, cyl(.18, 1.1), steel, { at: [-11.3, 6.1, 0], rot: [H, 0, 0], part: 'pedal' }); add(root, box(1.5, .3, 1.5), mat(0x39414d, 'powder'), { at: [-11.3, 6.5, 0], part: 'pedal' }); const rod = add(root, cyl(.09, 1), steel, { rot: [0, 0, H], at: [-10.2, my, 0], part: 'pedal' });
  // ท่อเบรก
  const line = [[-3.9, my - .7, -.1], [-3.9, 1.6, 0], [-3, .9, .1], [-1.2, .8, .1], [-.4, 1.6, .1], [.2, 2.25, 0], [1.3, Y, -.1]], pipe = mat(0xb8602f, 'steel'); add(root, tube(curve(line), .11, 80), pipe, { part: 'pipe' }); add(root, tube(curve([[-1.4, .78, .1], [-.7, 1.15, .1], [-.35, 1.7, .1], [.2, 2.25, 0], [1.1, Y, -.1]]), .19), rubber, { part: 'pipe' }); add(root, tube(curve([[-5.9, my - .7, -.1], [-5.9, 1.4, 0], [-6.4, .2, 0], [-7.8, -.9, 0], [-9.2, -1.1, 0]]), .11), pipe, { part: 'pipe2' }); many(root, cyl(.2, .3, .2, 6), brass, [[-3.9, my - .8, -.1], [-5.9, my - .8, -.1]], { part: 'pipe' }); add(root, cyl(.2, .4, .2, 6), brass, { at: [-9.3, -1.1, 0], rot: [0, 0, H], part: 'pipe2' });
  const drip = dots(root, 8, .09, 0xc98412), air = dots(root, 12, .13, 0xffffff), fl = dots(root, 22, .13, 0xc67b06), sparks = dots(root, 26, .055, 0xffb03a), path = even(curve(line).getPoints(40).map(v => v.toArray()));
  const dial = makeDial(root, { at: [-1, 5.6, -.4], k: 1.3, title: 'ความดัน|บาร์', lo: 0, hi: 160, marks: [0, 40, 80, 120, 160], bands: [[0, 100, '#35b06a'], [100, 160, '#e0a02c']] }); add(root, cyl(.08, 3.4), steel, { at: [-1, 2.7, -.6], part: 'gauge' });
  const cold = new THREE.Color(0xc3c9cf), hot = new THREE.Color(0xff5a1c); let spin = 0, p = 0, tr = 0, flow = 0, t = 0, wear = 1;
  return {
    update(dt) {
      const b = brake(st), run = st.playing ? dt : 0; t += run; spin += run * st.v * .055; const p0 = tr; p = ease(p, clamp(b.bar / 60), dt, 10); tr = ease(tr, b.travel, dt, 9); flow += (tr - p0) * 1.2; wear = ease(wear, st.fault === 'worn' ? .12 : 1, dt);
      dk.g.rotation.set(0, H, 0); dk.g.rotateZ(-spin); const h = clamp((st.temp - 250) / 350); dk.face.color.lerpColors(cold, hot, h * .7); dk.face.emissive.setRGB(h * .8, h * .16, 0);
      const c = p > .02 ? clamp(p * 6) : 0, gap = .11 * (1 - c), th = .32 * wear; lin.forEach(m => { m.scale.z = Math.max(wear, .05); });
      pads[0].position.x = X - .25 - gap - th; pads[1].position.x = X + .25 + gap + th; pads.forEach((g, i) => { g.children[0].position.x = 0; });
      cp.position.x = X - (.98 - .25 - .13 - .32) + (pads[1].position.x - X - .25 - .32) + .28; const back = pads[0].position.x - .13 - cp.position.x; pis.position.x = back - .65; const len = pis.position.x - .65 + 2.9; pool.scale.y = poolF.scale.x = Math.max(len, .02); pool.position.x = poolF.position.x = -2.9 + len / 2;
      const m = tr * .62; mp[0].position.x = -1.2 + m * 1.35; mp[1].position.x = .55 + m; [[mp[0].position.x + .3, mp[1].position.x - .32], [mp[1].position.x + .3, 2.05]].forEach(([a, z], i) => { ms[i].position.x = a; ms[i].scale.y = Math.max(z - a, .05); });
      pd.rotation.z = tr * .24; const rx = -11.3 + Math.sin(pd.rotation.z) * 3.1; rod.position.x = (rx - 9.3) / 2; rod.scale.y = -9.3 - rx; dial(b.bar); lvl.scale.y = st.fault === 'leak' ? .25 : 1; lvl.position.y = st.fault === 'leak' ? -.46 : -.16;
      fl.set(i => [...on(path, i / 22 + flow), .85]); air.set(i => { const q = on(path, .12 + i * .062); return [q[0], q[1] + .08, q[2] + .16, st.fault === 'air' ? (.7 + (i % 3) * .25) * (1 - .45 * tr) : 0]; });
      drip.set(i => { const q = (i / 8 + t * .8) % 1; return [-1.1, .7 - q * q * 3.6, .15, st.fault === 'leak' ? 1 : 0]; }); const s = st.fault === 'worn' && b.a > .3 && st.v > 1; sparks.set(i => { const q = (i / 26 + t * 1.8) % 1; return [X + (i % 2 ? .3 : -.3) * (1 + q), Y - .5 - q * 2, .4 + q * (1.5 + i % 4 * .4), s ? 1.4 * (1 - q) : 0]; });
    }
  };
}

const N = { foot: 0, fault: 'none' };
export default {
  id: 'disc-brake', title: 'ดิสก์เบรกไฮดรอลิก', en: 'Hydraulic disc brake',
  view: { from: [-3.5, 6.5, 30], at: [-2.3, 2.3, 0], size: [21.4, 13], turn: 60 },
  state: { ...N, speed: 60, v: 60, temp: 40 },
  build,
  tick(st, dt) { if (st.playing) roll(st, dt); },
  live: st => { const b = brake(st); return `<b>${st.v.toFixed(0)} กม./ชม.</b><span>${st.foot ? `ความดัน ${b.bar.toFixed(0)} บาร์ บีบข้างละ ${b.press.toFixed(1)} กิโลนิวตัน` : 'ยังไม่เหยียบเบรก ล้อหมุนอิสระ'}</span>`; },
  parts: [
    { id: 'pedal', key: 1, name: 'แป้นเบรก', en: 'Brake pedal', at: [-.1, -3.8, .2], text: 'คานงัด ยาวกว่า 4 ต่อ 1 จึงเพิ่มแรงเท้าเป็น 4 เท่าก่อนถึงหม้อลม' },
    { id: 'booster', key: 1, name: 'หม้อลมเบรก', en: 'Brake booster', at: [1.2, .4, .9], text: 'ใช้สุญญากาศจากเครื่องยนต์ช่วยดัน ดับเครื่องแล้วเหลือแรงช่วยแค่ไม่กี่ครั้ง' },
    { id: 'master', key: 1, name: 'แม่ปั๊มเบรก', en: 'Master cylinder', at: [1.4, -.6, .1], text: 'เปลี่ยนแรงดันของก้านเป็นความดันน้ำมัน' },
    { id: 'mpiston', key: 1, name: 'ลูกสูบแม่ปั๊มสองชุด', short: 'ลูกสูบแม่ปั๊ม', en: 'Tandem pistons', at: [0, .2, .45], text: 'แยกเป็นสองวงจร วงจรหนึ่งรั่ว อีกวงจรยังเบรกได้' },
    { id: 'reserve', key: 1, name: 'กระปุกน้ำมันเบรก', en: 'Fluid reservoir', at: [-.9, .3, .7], text: 'ระดับต้องอยู่ระหว่างขีด ลดลงช้า ๆ เพราะผ้าเบรกบางลง ลดเร็วแปลว่ารั่ว' },
    { id: 'fluid', name: 'น้ำมันเบรก', en: 'Brake fluid', text: 'อัดไม่ยุบ จึงส่งแรงได้เต็ม ดูดความชื้นจากอากาศ ควรเปลี่ยนราวทุก 2 ปี กัดสีรถด้วย' },
    { id: 'pipe', key: 1, name: 'ท่อเบรก', en: 'Brake line and hose', at: [-2.2, .85, .2], text: 'ท่อเหล็กต่อกับท่ออ่อนตรงที่ล้อขยับ ท่ออ่อนบวมหรือแตกลายงาต้องเปลี่ยน' },
    { id: 'pipe2', name: 'ท่อไปล้ออื่น', en: 'Second circuit', text: 'วงจรที่สอง ในรถเก๋งมักแบ่งแบบไขว้ หน้าซ้ายคู่หลังขวา' },
    { id: 'caliper', key: 1, name: 'คาลิปเปอร์', en: 'Floating caliper', at: [.6, 3.95, -.5], text: 'ก้ามที่หนีบจาน แบบนี้มีลูกสูบข้างเดียว เมื่อดันต่อไม่ได้ ตัวคาลิปเปอร์จะเลื่อนกลับมาดึงผ้าอีกข้าง' },
    { id: 'piston', key: 1, name: 'ลูกสูบเบรก', en: 'Caliper piston', at: [-.3, -.3, .75], text: 'ใหญ่กว่าลูกสูบแม่ปั๊มราว 6.6 เท่าเมื่อวัดพื้นที่ แรงจึงเพิ่มขึ้นเท่านั้น' },
    { id: 'seal', name: 'ซีลลูกสูบ', en: 'Piston seal', text: 'กันรั่ว และบิดตัวดึงลูกสูบกลับเล็กน้อยเมื่อปล่อยเบรก ผ้าเบรกจึงไม่ค้าง' },
    { id: 'pads', key: 1, name: 'ผ้าเบรก', en: 'Brake pads', at: [0, -.6, .9], text: 'หนีบจานให้เกิดแรงเสียดทาน เหลือบางกว่า 3 มม. ให้เปลี่ยน และเปลี่ยนพร้อมกันทั้งซ้ายขวา' },
    { id: 'disc', key: 1, still: 1, name: 'จานเบรก', en: 'Ventilated disc', at: [-1.9, -1.6, .3], text: 'ช่องระหว่างสองหน้าดูดลมออกมาระบายความร้อน บางกว่าค่าต่ำสุดที่ปั๊มไว้บนจานต้องเปลี่ยน' },
    { id: 'hub', name: 'ดุมล้อ', en: 'Wheel hub', text: 'จานและล้อขันติดกับชิ้นนี้' },
    { id: 'slide', name: 'สลักเลื่อน', en: 'Slide pin', text: 'คาลิปเปอร์เลื่อนบนสลักนี้ แห้งหรือติดขัดแล้วผ้าเบรกสึกข้างเดียว ใช้จาระบีสำหรับเบรกเท่านั้น' },
    { id: 'bleed', key: 1, name: 'หัวไล่ลม', en: 'Bleed screw', at: [0, .4, .1], text: 'อยู่จุดสูงสุดเพราะลมลอยขึ้น คลายเพื่อไล่ลมออก' },
    { id: 'bracket', name: 'ขายึดคาลิปเปอร์', en: 'Caliper bracket', text: 'ยึดกับคอม้า รับแรงเบรกทั้งหมด' },
    { id: 'gauge', name: 'เกจความดัน', en: 'Pressure gauge', text: 'ช่างใช้ต่อที่หัวไล่ลมเพื่อตรวจแม่ปั๊ม' }
  ],
  overview: `<p class="lead">แรงเท้าไม่กี่กิโลกรัมหยุดรถหนักกว่าตันได้ เพราะคานงัด หม้อลม และน้ำมันช่วยกันเพิ่มแรง</p>
  <h3>กฎของปาสกาล</h3><p>ความดันในน้ำมันเท่ากันทุกจุด ลูกสูบที่พื้นที่มากกว่าจึงได้แรงมากกว่า</p>
  <p><b>แรงบีบ = ความดัน × พื้นที่ลูกสูบ</b></p>
  <h3>แรงเพิ่มขึ้นกี่เท่า</h3><table><thead><tr><th>จุด</th><th>เพิ่ม</th></tr></thead><tbody><tr><td>แป้นเบรก</td><td>4 เท่า</td></tr><tr><td>หม้อลม</td><td>3.5 เท่า</td></tr><tr><td>น้ำมัน ลูกสูบเล็กไปใหญ่</td><td>6.6 เท่า</td></tr></tbody></table>
  <h3>ความเร็วหายไปไหน</h3><p>กลายเป็นความร้อนที่จาน เบรกต่อเนื่องลงเขานาน ๆ ผ้าร้อนจัดแล้วลื่น เรียกว่าเบรกเฟด ใช้เกียร์ต่ำช่วย</p>
  <div class="danger"><b>งานเบรกพลาดไม่ได้</b> ยกรถต้องใช้ขาตั้งรับ ห้ามเป่าฝุ่นเบรกด้วยลม ห้ามให้น้ำมันหรือจาระบีโดนผ้าและจาน หลังเปลี่ยนผ้าต้องย้ำแป้นให้แข็งก่อนออกรถทุกครั้ง มือใหม่ต้องมีครูช่างตรวจซ้ำ</div>`,
  steps: [
    { title: 'ก่อนเหยียบ', text: 'ผ้าเบรกห่างจานเล็กน้อย ล้อหมุนอิสระ', set: { ...N, speed: 60 }, focus: 'disc' },
    { title: 'เหยียบ แรงเพิ่มที่แป้นและหม้อลม', text: 'คานและสุญญากาศช่วยกันดันก้านเข้าแม่ปั๊ม', set: { ...N, foot: 60 }, focus: 'booster' },
    { title: 'แม่ปั๊มสร้างความดัน', text: 'ลูกสูบดันน้ำมัน ความดันไปถึงทุกล้อพร้อมกัน', set: { ...N, foot: 100 }, focus: 'mpiston' },
    { title: 'ลูกสูบดันผ้าด้านใน', text: 'ผ้าด้านในแตะจานก่อน แล้วดันต่อไม่ได้', set: { ...N, foot: 140 }, focus: 'piston' },
    { title: 'คาลิปเปอร์เลื่อนมาหนีบอีกด้าน', text: 'แรงปฏิกิริยาดึงคาลิปเปอร์ถอย ผ้าด้านนอกจึงบีบจานด้วยแรงเท่ากัน รถช้าลง จานร้อนขึ้น', set: { ...N, foot: 160 }, focus: 'caliper' },
    { title: 'ปล่อยแป้น', text: 'ความดันหมด ซีลที่บิดตัวอยู่ดึงลูกสูบกลับนิดเดียว ล้อหมุนอิสระอีกครั้ง', set: { ...N }, focus: 'seal' }
  ],
  controls: [
    { type: 'range', key: 'foot', label: 'แรงเหยียบแป้น', min: 0, max: 400, step: 10, fmt: v => `${v} นิวตัน (ราว ${(v / 9.8).toFixed(0)} กก.)` },
    { type: 'range', key: 'speed', label: 'ความเร็วก่อนเบรก', min: 20, max: 120, step: 10, fmt: v => v + ' กม./ชม.' },
    { type: 'range', key: 'temp', label: 'อุณหภูมิจาน', min: 35, max: 600, step: 5, fmt: v => Math.round(v) + '°C' },
    { type: 'seg', key: 'fault', label: 'จำลองอาการเสีย', options: [['none', 'ปกติ'], ['air', 'มีลมในท่อ'], ['leak', 'น้ำมันรั่ว'], ['worn', 'ผ้าเบรกหมด'], ['boost', 'หม้อลมเสีย']] }
  ],
  readout: st => {
    const b = brake(st), fade = st.temp > 380;
    return { big: [b.bar.toFixed(0) + ' บาร์', !st.foot ? 'ยังไม่เหยียบ' : b.a < 1 ? 'แทบไม่ช้าลง' : b.lock ? 'ล้อใกล้ล็อก' : 'รถกำลังช้าลง'], rows: [['แรงที่ก้านดันแม่ปั๊ม', b.push.toLocaleString() + ' นิวตัน'], ['แรงบีบต่อข้าง', b.press.toFixed(1) + ' กิโลนิวตัน'], ['อุณหภูมิจาน', Math.round(st.temp) + '°C'], [`ระยะเบรกจาก ${st.speed} กม./ชม.`, b.dist > 500 ? (st.foot ? 'เกิน 500 เมตร' : 'ยังไม่เบรก') : b.dist.toFixed(0) + ' เมตร']],
      note: FAULTS[st.fault] || (fade ? '<b>จานร้อนจัด</b> ผ้าเบรกเริ่มลื่น แรงเสียดทานลดลง ลดความเร็วด้วยเกียร์ต่ำแล้วพักให้เย็น' : b.lock ? 'แรงเบรกเกินที่ยางเกาะถนนไหว ล้อจะล็อกและไถล รถที่มี ABS จะคลายให้เอง' : 'ระยะเบรกนี้ยังไม่รวมระยะที่รถวิ่งไปก่อนคนขับจะเหยียบ ตัวเลขเป็นค่าตัวอย่างของรถหนัก 1.4 ตัน'), warn: st.fault !== 'none' || fade || b.lock };
  },
  quiz: [
    { q: 'ทำไมลูกสูบที่คาลิปเปอร์ดันแรงกว่าลูกสูบแม่ปั๊ม', c: ['มีมอเตอร์ช่วย', 'พื้นที่มากกว่า ในขณะที่ความดันเท่ากัน', 'น้ำมันร้อน', 'อยู่ใกล้ล้อ'], a: 1, why: 'แรง = ความดัน × พื้นที่' },
    { q: 'เหยียบเบรกแล้วแป้นนิ่มและจม ย้ำหลายครั้งแล้วดีขึ้น น่าจะเกิดจาก', c: ['มีลมในท่อเบรก', 'ยางใหม่', 'จานใหม่', 'น้ำมันเครื่องเต็ม'], a: 0, why: 'ลมอัดตัวได้ แรงจึงหายไปกับการอัดลม' },
    { q: 'คาลิปเปอร์แบบเลื่อนมีลูกสูบข้างเดียว ทำไมบีบได้สองด้าน', c: ['มีสปริงอีกด้าน', 'ตัวคาลิปเปอร์เลื่อนกลับมาดึงผ้าอีกด้าน', 'จานเลื่อนเอง', 'บีบได้ด้านเดียว'], a: 1, why: 'แรงกิริยากับปฏิกิริยาเท่ากัน สองด้านจึงบีบเท่ากัน' },
    { q: 'ขับลงเขายาว ควรทำอย่างไร', c: ['เหยียบเบรกค้างตลอด', 'ใส่เกียร์ว่าง', 'ใช้เกียร์ต่ำช่วย เบรกเป็นช่วง', 'ดับเครื่อง'], a: 2, why: 'เบรกค้างทำให้ร้อนจัดและลื่น ดับเครื่องแล้วหม้อลมไม่ช่วย' },
    { q: 'หลังเปลี่ยนผ้าเบรก ก่อนออกรถต้องทำอะไร', c: ['ย้ำแป้นจนแข็ง', 'ทาจาระบีที่จาน', 'ถอดสลักเลื่อน', 'เทน้ำมันเบรกทิ้ง'], a: 0, why: 'ลูกสูบถูกดันกลับไว้ เหยียบครั้งแรกจะจมถ้าไม่ย้ำก่อน' }
  ]
};
