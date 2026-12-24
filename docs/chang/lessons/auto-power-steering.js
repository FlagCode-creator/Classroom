import { THREE, D, add, many, group, mat, clear, box, cyl, poly, slab, rbox, ring, gear, coil, lathe, curve, tube, trough, bolts, dots, clamp, mix } from '../kit.js';
import { ds, metals, bearing } from './engine-kit.js';
import { makeWheel, makeDial, strut, around, ease } from './chassis-kit.js';
import { half, stream } from './show-kit.js';

const H = Math.PI / 2;
/** แรงที่มือออกและแรงที่ระบบช่วย (นิวตันที่แร็ค) */
export function assist(st) {
  const need = 7000 / (1 + st.speed / 14) + 900, turn = Math.abs(st.wheel) / 180, dead = { none: 0, belt: st.sys === 'hyd' ? .9 : 0, fluid: st.sys === 'hyd' ? .8 : 0, motor: st.sys === 'eps' ? 1 : 0 }[st.fault], load = need * turn, help = load * .8 * (1 - dead) * (st.engine === 'on' ? 1 : 0), hand = load - help;
  return { load, help, hand: hand * .008 / .19, bar: st.sys === 'hyd' ? 4 + help / 60 : 0, amp: st.sys === 'eps' ? help / 90 : 0, dead: turn > 0 && help < load * .3 };
}
const FAULTS = { belt: '<b>สายพานปั๊มลื่น</b> ร้องเอี๊ยดตอนหมุนสุด พวงมาลัยหนักเป็นช่วง', fluid: '<b>น้ำมันเพาเวอร์รั่ว</b> มีเสียงหอน พวงมาลัยหนัก หาจุดรั่วก่อนเติม', motor: '<b>มอเตอร์ช่วยไม่ทำงาน</b> ไฟเตือน EPS ติด พวงมาลัยหนักแต่ยังเลี้ยวได้' };

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu, cut, hole } = metals(), RY = -2.2, L = 5.2, HI = 0xff6a3a, LO = 0x5aa9e8;
  // พวงมาลัยและคอ
  const col = group(root, { at: [-2.4, 4.6, 1.6], rot: [-.42, 0, 0] }), sw = group(col, { part: 'wheel' }), hide = mat(0x23262c, 'rubber'); add(sw, new THREE.TorusGeometry(1.7, .19, 16, 60), hide); for (const a of [0, Math.PI, -H]) add(sw, slab(poly([[.4, -.2], [1.62, -.12], [1.62, .12], [.4, .2]]), .12, .03), mat(0xaeb6bf, 'brushed'), { rot: [0, 0, a] }); add(sw, slab(poly([[-.7, .35], [.7, .35], [.56, -.5], [-.56, -.5]]), .4, .16, .08), hide); add(sw, new THREE.TorusGeometry(1.7, .2, 12, 6, .12), mat(0xff7a1a), { rot: [0, 0, H - .06], hull: false });
  const setCol = strut(root, .17, mat(0xc3cad1, 'turned'), { part: 'column' }), eps = group(root, { at: [-2.4, 2.45, .72], part: 'motor' }); add(eps, rbox(1.3, .9, .9, .12), alu); add(eps, cyl(.62, 1.7), black, { at: [1.45, 0, 0], rot: [0, 0, H] }); add(eps, cyl(.64, .1), steel, { at: [.8, 0, 0], rot: [0, 0, H] }); add(eps, rbox(.9, .3, .7, .06), mat(0x2f6fb8, 'plastic'), { at: [1.5, .68, 0] }); add(eps, tube(curve([[1.9, .7, 0], [2.6, 1.1, 0], [3.4, .9, -.4]]), .1), mat(0xf0c02e, 'rubber'));
  // วาล์วหมุนและเฟืองพีเนียน
  const vb = group(root, { at: [-2.4, RY + 1.7, .35], part: 'valve' }); half(vb, [[.5, -1], [.85, -1], [.85, 1.1], [.5, 1.1]], ds(0xaab3bd, 'cast')); const vs = group(vb), vi = group(vb); add(vs, cyl(.48, 1.5, .48, 36, true), mat(0xd9ab4e, 'steel', { side: 2, transparent: true, opacity: .6 }), { hull: false }); add(vi, cyl(.3, 2.4), steel); many(vi, box(.1, 1.3, .5), forged, [[0, 0, .16], [0, 0, -.16]]); add(vi, cyl(.09, 2.6), brass, { at: [0, .3, 0] }); const pg = group(root, { at: [-2.4, RY + .2, .55], part: 'pinion' }); add(pg, gear(.36, 11, .9, .1, .06), mat(0x3f86cf, 'steel'), { rot: [H, 0, 0] }); const vg = [0, 1, 2, 3].map(i => add(vb, cyl(.16, .3), mat([HI, LO, 0xc9d0d7, 0xc9d0d7][i], 'paint'), { at: [.98, .8 - i * .48, 0], rot: [0, 0, H] })); void vg;
  // แร็คและกระบอกน้ำมัน
  const rk = group(root, { part: 'rack' }); add(rk, cyl(.24, 11), mat(0xdfe4e8, 'turned'), { rot: [0, 0, H], at: [0, RY, 0] }); add(rk, box(3.4, .4, .2), mat(0xe0a53a, 'steel'), { at: [-2.4, RY, .14] }); many(rk, slab(poly([[-.07, 0], [.07, 0], [.03, .12], [-.03, .12]]), .4, .2), mat(0xe0a53a, 'steel'), Array.from({ length: 17 }, (_, i) => [-4 + i * .2, RY, .23, H, 0, 0]), { hull: false }); const ps = group(rk, { at: [2, RY, 0], part: 'piston' }); add(ps, cyl(.72, .36), mat(0xb8c0c8, 'steel'), { rot: [0, 0, H] }); add(ps, new THREE.TorusGeometry(.72, .06, 8, 40), black, { rot: [0, H, 0] });
  half(root, [[.74, -2.1], [.94, -2.1], [.94, 2.1], [.74, 2.1]], ds(0x8b96a2, 'turned'), { at: [2, RY, 0], rot: [0, 0, -H], part: 'cylinder' }); for (const x of [-.1, 4.1]) add(root, ring(.94, .27, .2), black, { at: [x, RY, 0], rot: [0, H, 0], part: 'cylinder' }); const oilM = [HI, LO].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .62, toneMapped: false })), room = oilM.map(m => add(root, new THREE.CylinderGeometry(.71, .71, 1, 36, 1, false, H, Math.PI), m, { rot: [0, 0, H], hull: false, shadow: false, part: 'fluid' })), C = [new THREE.Color(HI), new THREE.Color(LO)];
  const S = [-1, 1], bt = S.map(s => add(root, lathe([[.5, 0], ...Array.from({ length: 6 }, (_, i) => [[.5 - i * .025, .05 + i * .16], [.33 - i * .02, .13 + i * .16]]).flat(), [.18, 1.05]]), ds(0x2a2d33, 'rubber'), { at: [s * 5, RY, 0], rot: [0, 0, -s * H], part: 'boot' })), tr = S.map(() => strut(root, .13, steel, { part: 'tierod' })), wh = S.map(s => { const g = group(root, { at: [s * 8, RY + .2, -.4] }), w = makeWheel(g, { R: 2.1, r: 1.35, w: 1.3, part: 'road', rot: [0, s * H, 0] }); add(g, slab(poly([[-.18, 0], [.18, 0], [.14, 1.3], [-.14, 1.3]]), .26, .13), forged, { at: [-s * .8, -.2, 0], rot: [H, 0, 0], part: 'road' }); return { g, w }; });
  // ปั๊มและกระปุก
  const pm = group(root, { at: [4.6, 3.4, 0], part: 'pump' }); add(pm, cyl(1, 1), alu, { rot: [H, 0, 0], at: [0, 0, -.4] }); bolts(pm, around(6, .8, .14, () => [H, 0, 0]), .11); const pl = group(pm, { at: [0, 0, .5] }); add(pl, ring(1.25, .3, .36), forged); many(pl, cyl(.19, .38), hole, around(5, .8, 0, () => [H, 0, 0]), { hull: false }); add(pl, box(.1, .5, .02), mat(0xffd34a), { at: [0, .85, .19], hull: false }); const blt = [-1, 1].map(s => add(root, box(.1, 5, .34), mat(0x24262b, 'rubber'), { at: [4.6 + s * 1.27, 6, .5], part: 'belt' })); void blt; add(root, new THREE.TorusGeometry(1.27, .06, 6, 30, Math.PI).scale(1, 1, 3), mat(0x24262b, 'rubber'), { at: [4.6, 3.4, .5], rot: [0, 0, Math.PI], part: 'belt' });
  const rs = group(root, { at: [1.5, 4.6, 0], part: 'reserve' }); add(rs, cyl(.8, 1.6), clear(0xf6f1e2, .5)); const lv = add(rs, cyl(.74, 1.2), clear(0xd8323a, .8), { at: [0, -.15, 0], hull: false }); add(rs, cyl(.62, .3), black, { at: [0, .95, 0] });
  // ท่อ
  const pipe = (pts, c, r = .12) => { const k = curve(pts); add(root, tube(k, r, 70), c, { part: 'hose' }); return stream(root, k.getPoints(40).map(v => [v.x, v.y, v.z + r + .03]), 9, .11, 0xffffff); }; const F = [pipe([[3.8, 2.8, .1], [2.4, 1.7, .5], [.2, 1.2, .6], [-1.4, RY + 2.5, .35]], mat(HI, 'rubber'), .15), pipe([[-1.4, RY + 2.02, .35], [0, .6, .2], [1, 2.4, 0], [1.4, 3.8, 0]], mat(LO, 'rubber'), .15), pipe([[-1.4, RY + 1.54, .35], [-.6, RY + 1.4, .4], [-.1, RY + 1.3, .3], [.2, RY + .95, .2]], mat(0xc9b37a, 'steel'), .09), pipe([[-1.4, RY + 1.06, .35], [-.4, RY + .5, .9], [2, RY + 1.7, .6], [3.9, RY + 1.3, .3], [3.8, RY + .95, .2]], mat(0xc9b37a, 'steel'), .09)]; add(root, tube(curve([[2, 3.9, 0], [2.9, 3.6, 0], [3.7, 3.6, -.2]]), .16), rubber, { part: 'hose' });
  const dial = makeDial(root, { at: [-7.2, 4.4, 0], k: 1.4, title: 'แรงมือ|นิวตัน', lo: 0, hi: 320, marks: [0, 100, 200, 300], bands: [[0, 60, '#35b06a'], [60, 150, '#e0a02c'], [150, 320, '#e0452c']] });
  let w = 0, hand = 0, t = 0, roll = 0;
  return {
    update(dt) {
      const q = assist(st), run = st.playing ? dt : 0, hyd = st.sys === 'hyd'; t += run; w = ease(w, st.wheel, dt, 7); hand = ease(hand, q.hand, dt, 6); dial(hand); sw.rotation.z = -w * D; const x = w / 540 * 1.5 * 1, tw = clamp(w / 180, -1, 1) * .22; rk.position.x = x; pg.rotation.y = x / .36; vi.rotation.y = x / .36 + tw; vs.rotation.y = x / .36;
      setCol([-2.4, 4.6, 1.5], [-2.4, RY + 2.7, .35]); eps.visible = !hyd; for (const o of [pm, rs, vb]) o.visible = hyd || o === vb; root.traverse(o => { if (['belt', 'hose'].includes(o.userData.part)) o.visible = hyd; }); room.forEach(m => { m.visible = hyd; });
      const px = 2 + x, a = [-.02, px - .18], b = [px + .18, 4]; room.forEach((m, i) => { const [p0, p1] = i ? b : a; m.position.set((p0 + p1) / 2, RY, -.01); m.scale.y = Math.max(.02, p1 - p0); const hot = Math.sign(w) === (i ? -1 : 1) && Math.abs(w) > 4 && q.help > 0; oilM[i].color.lerpColors(C[1], C[0], hot ? clamp(q.bar / 60) : 0); oilM[i].opacity = st.fault === 'fluid' ? .2 : .6; });
      S.forEach((s, i) => { const an = w / 540 * .62; wh[i].g.rotation.y = -an; tr[i]([s * 5.4 + x, RY, 0], [s * 8 - s * .8 * Math.cos(an) + x * .9, RY, .9]); bt[i].scale.y = clamp(1 + s * x * .5, .5, 1.6); wh[i].w.rotation.set(0, s * H, -s * roll, 'YXZ'); }); roll += run * st.speed / 25; pl.rotation.z -= run * (st.engine === 'on' ? 5 : 0) * (st.fault === 'belt' ? .25 : 1); lv.scale.y = st.fault === 'fluid' ? .25 : 1; lv.position.y = st.fault === 'fluid' ? -.62 : -.15;
      const on = hyd && st.engine === 'on' && st.fault !== 'fluid' ? 1 : 0, mv = Math.abs(w) > 4 ? 1 : 0; F[0](t * .5, on); F[1](t * .5, on); F[2]((w > 0 ? 1 : -1) * t * .5, on * mv); F[3]((w > 0 ? -1 : 1) * t * .5, on * mv);
    }
  };
}


const N = { wheel: 120, speed: 5, sys: 'hyd', engine: 'on', fault: 'none' };
export default {
  id: 'power-steering', title: 'พวงมาลัยเพาเวอร์', en: 'Power steering',
  view: { from: [2, 6, 30], at: [-.2, 1.2, 0], size: [21, 12.6], turn: 55 },
  state: { ...N }, build,
  live: st => { const q = assist(st); return `<b>ออกแรงมือ ${q.hand.toFixed(0)} นิวตัน</b><span>${st.sys === 'hyd' ? `ความดันน้ำมัน ${q.bar.toFixed(0)} บาร์` : `มอเตอร์ใช้ ${q.amp.toFixed(0)} แอมป์`}</span>`; },
  parts: [
    { id: 'wheel', key: 1, still: 1, name: 'พวงมาลัย', en: 'Steering wheel', at: [-1.2, 1.2, .2], text: 'หมุนแล้วบิดแกนเล็ก ๆ ในวาล์ว ระบบจึงรู้ว่าต้องช่วยข้างไหน' },
    { id: 'column', name: 'คอพวงมาลัย', en: 'Steering column', text: 'เพลาต่อลงไปถึงเฟืองพีเนียน ระบบช่วยเสียก็ยังเลี้ยวได้เพราะต่อกันด้วยเหล็ก' },
    { id: 'valve', key: 1, name: 'วาล์วหมุน', en: 'Rotary valve', at: [-.8, .4, .2], text: 'บิดเพียงไม่กี่องศาก็เปิดทางให้น้ำมันแรงดันไปห้องที่ถูกต้อง' },
    { id: 'pinion', key: 1, name: 'เฟืองพีเนียน', en: 'Pinion', at: [0, .1, .3], text: 'หมุนแล้วดันแร็คไปซ้ายขวา' },
    { id: 'rack', key: 1, name: 'แร็ค', en: 'Rack', at: [-3.8, -2.1, .3], text: 'แท่งฟันตรง ต่อกับคันชักทั้งสองข้าง' },
    { id: 'piston', key: 1, name: 'ลูกสูบช่วยแรง', en: 'Assist piston', at: [0, .6, .2], text: 'ติดกับแร็ค น้ำมันดันข้างไหน แร็คไปทางนั้น' },
    { id: 'cylinder', key: 1, name: 'กระบอกช่วยแรง', en: 'Power cylinder', at: [.85, 1.7, 0], text: 'แบ่งเป็นสองห้อง สีส้มแรงดันสูง สีฟ้าไหลกลับ' },
    { id: 'fluid', name: 'น้ำมันเพาเวอร์', en: 'Power steering fluid', text: 'ใช้ชนิดตามคู่มือ ห้ามใช้น้ำมันเบรกแทน' },
    { id: 'pump', key: 1, name: 'ปั๊มเพาเวอร์', en: 'Pump', at: [.9, .3, .4], text: 'เครื่องยนต์หมุนผ่านสายพาน กินแรงเครื่องตลอดแม้ไม่ได้เลี้ยว' },
    { id: 'belt', name: 'สายพานปั๊ม', en: 'Belt', text: 'หย่อนแล้วร้องเอี๊ยดตอนหมุนสุด' },
    { id: 'reserve', key: 1, name: 'กระปุกน้ำมัน', en: 'Reservoir', at: [-.5, .5, .7], text: 'ดูระดับระหว่างขีด MIN กับ MAX' },
    { id: 'hose', name: 'ท่อน้ำมัน', en: 'Hoses', text: 'เส้นสีส้มแรงดันสูง ต้องเป็นท่ออัดหัว เส้นสีฟ้าไหลกลับ' },
    { id: 'motor', key: 1, name: 'มอเตอร์ช่วยแรง', en: 'EPS motor', at: [1.8, .4, .5], text: 'ระบบไฟฟ้า ใช้ไฟเฉพาะตอนเลี้ยว จึงประหยัดน้ำมันกว่า' },
    { id: 'boot', name: 'ยางหุ้มแร็ค', en: 'Boot', text: 'กันฝุ่นและน้ำ มีน้ำมันขังในยางแปลว่าซีลแร็ครั่ว' },
    { id: 'tierod', name: 'คันชัก', en: 'Tie rod', text: 'ดันดุมล้อให้หมุน' },
    { id: 'road', key: 1, still: 1, name: 'ล้อหน้า', en: 'Front wheel', at: [0, 1.5, .8], text: 'รถจอดนิ่งหมุนพวงมาลัยหนักที่สุด เพราะยางถูกับพื้น' },
    { id: 'tyre', name: 'ยาง', en: 'Tyre', text: 'ลมยางอ่อนทำให้พวงมาลัยหนักขึ้นมาก ตรวจก่อนเสมอ' },
    { id: 'gauge', key: 1, name: 'แรงที่มือ', en: 'Hand effort', at: [.2, -.9, .1], text: 'เทียบได้ว่ายกของหนักกี่กิโลกรัม หารด้วย 10' }
  ],
  overview: `<p class="lead">รถหนักตันกว่า แต่หมุนพวงมาลัยด้วยนิ้วเดียวได้ เพราะมีน้ำมันแรงดันหรือมอเตอร์ช่วยดันแร็คราว 80%</p>
  <h3>สองระบบ</h3><table><thead><tr><th></th><th>น้ำมัน</th><th>ไฟฟ้า (EPS)</th></tr></thead><tbody><tr><td>กำลังจาก</td><td>ปั๊มหมุนกับเครื่อง</td><td>แบตเตอรี่</td></tr><tr><td>กินกำลัง</td><td>ตลอดเวลา</td><td>เฉพาะตอนเลี้ยว</td></tr><tr><td>ดูแล</td><td>น้ำมัน ท่อ สายพาน</td><td>แทบไม่ต้องดูแล</td></tr></tbody></table>
  <h3>ทำไมความเร็วสูงแล้วต้องช่วยน้อยลง</h3><p>ล้อที่หมุนอยู่เลี้ยวง่ายอยู่แล้ว ถ้าเบาเกินไปจะวูบวาบ รถจึงลดแรงช่วยตามความเร็ว</p>
  <div class="danger"><b>ความปลอดภัย</b> ระบบช่วยเสียแล้วพวงมาลัยหนักขึ้นหลายเท่า แต่ยังเลี้ยวได้ จับสองมือ ลดความเร็ว จอดข้างทาง ห้ามดับเครื่องขณะรถยังวิ่ง ห้ามหมุนพวงมาลัยค้างสุดเกิน 5 วินาที น้ำมันร้อนจัด ท่อแตกได้</div>`,
  steps: [
    { title: 'หมุนพวงมาลัย', text: 'แกนในวาล์วบิดเล็กน้อย', set: { ...N, wheel: 60 }, focus: 'valve' },
    { title: 'น้ำมันไปห้องซ้าย', text: 'ดันลูกสูบไปทางขวา', set: { ...N, wheel: 180 }, focus: 'cylinder' },
    { title: 'หมุนกลับอีกทาง', text: 'วาล์วสลับ น้ำมันไปห้องขวา', set: { ...N, wheel: -180 }, focus: 'piston' },
    { title: 'ดับเครื่อง ไม่มีแรงช่วย', text: 'แรงมือเพิ่มหลายเท่า แต่ยังเลี้ยวได้', set: { ...N, wheel: 180, engine: 'off' }, focus: 'gauge' },
    { title: 'แบบไฟฟ้า', text: 'มอเตอร์ช่วยหมุนคอพวงมาลัย ไม่มีน้ำมัน', set: { ...N, wheel: 180, sys: 'eps' }, focus: 'motor' }
  ],
  controls: [
    { type: 'range', key: 'wheel', label: 'หมุนพวงมาลัย', min: -540, max: 540, step: 10, fmt: v => +v ? Math.abs(v) + '° ' + (v > 0 ? 'ขวา' : 'ซ้าย') : 'ตรง' },
    { type: 'range', key: 'speed', label: 'ความเร็วรถ', min: 0, max: 120, step: 5, fmt: v => v + ' กม./ชม.' },
    { type: 'seg', key: 'sys', label: 'ระบบช่วย', options: [['hyd', 'น้ำมัน'], ['eps', 'ไฟฟ้า']] },
    { type: 'seg', key: 'engine', label: 'เครื่องยนต์', options: [['on', 'ติด'], ['off', 'ดับ']] },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['belt', 'สายพานลื่น'], ['fluid', 'น้ำมันรั่ว'], ['motor', 'มอเตอร์เสีย']] }
  ],
  readout: st => { const q = assist(st), off = { belt: 'hyd', fluid: 'hyd', motor: 'eps' }[st.fault]; return { big: [q.hand.toFixed(0) + ' N', `เหมือนดึงของหนัก ${(q.hand / 9.8).toFixed(1)} กก.`], rows: [['แรงที่แร็คต้องการ', q.load.toFixed(0) + ' N'], ['ระบบช่วย', q.help.toFixed(0) + ' N'], [st.sys === 'hyd' ? 'ความดัน' : 'กระแส', st.sys === 'hyd' ? q.bar.toFixed(0) + ' บาร์' : q.amp.toFixed(0) + ' A'], ['สัดส่วนที่ช่วย', q.load ? (q.help / q.load * 100).toFixed(0) + '%' : '0%']], note: off && off !== st.sys ? 'อาการนี้เกิดกับระบบอีกแบบ สลับระบบเพื่อดูผล' : FAULTS[st.fault] || (st.engine === 'off' ? 'ดับเครื่องแล้วไม่มีแรงช่วย ห้ามดับเครื่องขณะรถไหล' : st.speed < 10 ? 'ความเร็วต่ำ ยางถูพื้นมาก ระบบช่วยเต็มที่' : 'วิ่งเร็วขึ้น เลี้ยวเบาลงเอง ระบบช่วยน้อยลง'), warn: q.dead }; },
  quiz: [
    { q: 'ส่วนใดเลือกว่าน้ำมันจะไปดันข้างไหน', c: ['วาล์วหมุน', 'ปั๊ม', 'กระปุก', 'คันชัก'], a: 0, why: 'แกนบิดตามแรงหมุนพวงมาลัยแล้วเปิดช่อง' },
    { q: 'ระบบเพาเวอร์เสียขณะขับ พวงมาลัยจะเป็นอย่างไร', c: ['หมุนไม่ได้เลย', 'หนักขึ้นมากแต่ยังเลี้ยวได้', 'หมุนเอง', 'หลุด'], a: 1, why: 'พวงมาลัยยังต่อกับแร็คด้วยเพลาเหล็ก' },
    { q: 'แรงที่แร็คต้องการ 5,000 นิวตัน ระบบช่วย 80% มือต้องออกแรงผ่านเฟืองเท่าใด', c: ['1,000', '2,500', '4,000', '5,000'], a: 0, why: '5,000 × 20% = 1,000 นิวตันที่แร็ค' },
    { q: 'พวงมาลัยหนักผิดปกติ ควรตรวจสิ่งที่ง่ายที่สุดก่อน คืออะไร', c: ['ลมยางหน้า', 'เปลี่ยนแร็ค', 'เปลี่ยนเครื่อง', 'ผ่ากระบอก'], a: 0, why: 'ลมยางอ่อนเป็นสาเหตุที่พบบ่อยและตรวจฟรี' },
    { q: 'ระบบไฟฟ้าประหยัดกว่าระบบน้ำมันเพราะอะไร', c: ['ใช้กำลังเฉพาะตอนเลี้ยว', 'ไม่มีพวงมาลัย', 'ล้อเล็กกว่า', 'ใช้น้ำแทน'], a: 0, why: 'ปั๊มน้ำมันหมุนกินแรงเครื่องตลอดเวลา' }
  ]
};
