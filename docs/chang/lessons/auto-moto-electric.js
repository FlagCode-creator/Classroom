import { THREE, D, add, many, group, mat, clear, box, cyl, ball, poly, slab, rbox, ring, lathe, curve, tube, bolts, clamp, mix } from '../kit.js';
import { ds, metals } from './engine-kit.js';
import { makeDial, around, ease } from './chassis-kit.js';
import { half, stream } from './show-kit.js';

const H = Math.PI / 2, LOAD = { head: 35, tail: 5, turn: 20, brake: 21, horn: 18, ecu: 22 };
/** ไฟทั้งคัน: กำลังที่ใช้ กระแส แรงดัน และสิ่งที่ทำงาน */
export function moto(st) {
  const key = st.key === 'on' && st.fault !== 'fuse', run = key && +st.rpm > 0, on = { ecu: key, head: run && st.fault !== 'bulb', tail: run, turn: key && st.turn !== 'off', brake: key && st.press === 'brake', horn: key && st.press === 'horn' };
  const watt = Object.keys(on).reduce((s, k) => s + (on[k] ? LOAD[k] : 0), 0), gen = run && st.fault !== 'noreg' ? 15 * (1 - Math.exp(-Math.max(0, st.rpm - 700) / 2200)) : 0, use = watt / 12.6, extra = gen - use, volt = !key ? 12.6 : st.fault === 'over' && run ? 13 + st.rpm / 1100 : extra > 0 ? Math.min(14.4, 12.8 + extra * .5) : 12.6 + extra * .12;
  return { key, run, on, watt, gen, use, charge: st.fault === 'over' ? extra : clamp(extra, -50, 3), volt: volt - (st.fault === 'ground' ? 2.4 : 0), hours: extra < 0 ? 5 / -extra : Infinity };
}
const FAULTS = { fuse: '<b>ฟิวส์ขาด</b> ไฟดับทั้งคัน หาจุดลัดวงจรก่อน แล้วใส่ฟิวส์ขนาดเดิม ห้ามใช้ลวดแทน', noreg: '<b>แผ่นชาร์จไม่จ่ายไฟ</b> แบตเตอรี่หมดเรื่อย ๆ วัดที่ขั้วแบตเตอรี่ขณะเร่ง ควรได้ 13.5–14.5 โวลต์', over: '<b>แผ่นชาร์จคุมไฟไม่ได้</b> แรงดันเกิน 15 โวลต์ หลอดขาดบ่อย แบตเตอรี่เดือด กล่องควบคุมพัง หยุดใช้ทันที', ground: '<b>สายดินหลวมหรือเป็นสนิม</b> ไฟหรี่ทั้งคัน กะพริบตามกัน ขัดขั้วแล้วขันใหม่', bulb: '<b>หลอดไฟหน้าขาด</b> เปลี่ยนหลอดกำลังวัตต์เท่าเดิม อย่าจับแก้วด้วยมือเปล่า' };

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu, copper, cut } = metals(), red = mat(0xc62f22, 'gloss'), dark = mat(0x2f3740, 'powder'), chrome = mat(0xdfe4e8, 'steel');
  // ล้อซี่ลวดสองล้อ
  for (const x of [-7.6, 7.2]) { const g = group(root, { at: [x, 0, 0], part: 'bike' }); add(g, lathe([[2.35, -.3], [2.5, -.42], [2.85, -.4], [3, -.16], [3, .16], [2.85, .4], [2.5, .42], [2.35, .3]], 72), rubber, { rot: [H, 0, 0] }); add(g, lathe([[2.2, -.22], [2.42, -.32], [2.42, .32], [2.2, .22]], 60), chrome, { rot: [H, 0, 0] }); add(g, cyl(.45, .9), alu, { rot: [H, 0, 0] }); many(g, cyl(.022, 1.9, .022, 6), steel, Array.from({ length: 28 }, (_, i) => { const a = i / 14 * Math.PI, t = (i % 4 < 2 ? 1 : -1) * .2; return [1.33 * Math.cos(a + t * .4), 1.33 * Math.sin(a + t * .4), (i % 2 ? .2 : -.2), 0, 0, a - H + t]; }), { hull: false }); }
  const fr = (pts, r = .16, m = dark) => add(root, tube(curve(pts), r, 60), m, { part: 'bike' }); fr([[5.2, 5.4, 0], [3.4, 3.6, 0], [1, 2.6, 0], [-2.4, 3.6, 0], [-6.6, 4.4, 0], [-9, 4.7, 0]], .22); fr([[-2, 3.4, 0], [-1.6, 1.6, 0], [-1.4, 0, 0]], .2); for (const z of [-.55, .55]) { fr([[5.1, 5.4, z], [6.1, 2.8, z], [7.2, 0, z]], .15, chrome); fr([[-1.4, .1, z], [-4.4, .1, z], [-7.6, 0, z]], .16); const s = [[-6.4, 4.2, z], [-7.5, .5, z]]; fr([s[0], [-6.95, 2.4, z], s[1]], .11, chrome); } fr([[4.6, 6.4, -1.7], [4.95, 6.3, -.8], [5.1, 5.9, 0], [4.95, 6.3, .8], [4.6, 6.4, 1.7]], .12, chrome); for (const z of [-2.1, 2.1]) add(root, cyl(.18, .9), black, { at: [4.5, 6.42, z], rot: [H, 0, 0], part: 'bike' });
  add(root, slab(poly([[-9, 4.8], [-8.4, 5.3], [-5, 5.35], [-1.4, 5], [-.8, 4.6], [-1.6, 4.2], [-6, 4.55]]), 1.5, .75, .2), mat(0x23262c, 'rubber'), { part: 'bike' }); add(root, slab(poly([[-9.6, 4.7], [-8.6, 4.5], [-6.6, 3.2], [-5.2, 3], [-3.4, 3.4], [-4, 4.3], [-8.4, 5]]), .16, -.62, .04), red, { part: 'bike' }); add(root, slab(poly([[5.5, 5.8], [4.2, 5.6], [2.8, 3.6], [3.4, 1.4], [4.2, 1.6], [4.6, 3.6]]), .16, -.7, .04), red, { part: 'bike' }); const mg = new THREE.Shape(); mg.absarc(7.2, 0, 3.4, 1.2, 2.7, false); mg.absarc(7.2, 0, 3.2, 2.7, 1.2, true); add(root, slab(mg, .9, .45, .05), red, { part: 'bike' });
  // เครื่องยนต์กับจานไฟผ่าหน้า
  add(root, slab(poly([[-2.6, -.6], [1.6, -.8], [2.4, 0], [2.2, 1.9], [1, 2.3], [-1.8, 2.1], [-2.8, 1]]), 1.5, .1, .25), mat(0x9ca5af, 'cast'), { part: 'engine' }); for (let i = 0; i < 6; i++) add(root, rbox(.12, 1.6 - i * .03, 1.5, .03), mat(0xaeb6bf, 'cast'), { at: [2.4 + i * .27, 1 + i * .01, -.5], part: 'engine' }); add(root, rbox(.8, 1.5, 1.5, .1), mat(0x7d8792, 'cast'), { at: [4.3, 1.05, -.5], part: 'engine' }); const fw = group(root, { at: [-.4, .75, .5], part: 'magnet' }); add(fw, ring(1.35, 1.16, .55), mat(0x59697a, 'steel')); for (let i = 0; i < 8; i++) { const s = new THREE.Shape(), a = i / 4 * Math.PI; s.absarc(0, 0, 1.16, a, a + .66, false); s.absarc(0, 0, 1.03, a + .66, a, true); add(fw, slab(s, .46, .24), mat(i % 2 ? 0xd8402c : 0x2f6fb8, 'paint'), { hull: false }); } add(fw, box(.18, .3, .1), mat(0xffd34a), { at: [0, 1.4, 0], hull: false }); const stt = group(root, { at: [-.4, .75, .5], part: 'stator' }); add(stt, ring(.42, .2, .4), forged); Array.from({ length: 12 }, (_, i) => { const g = group(stt, { rot: [0, 0, i / 6 * Math.PI] }); add(g, rbox(.17, .52, .36, .03), steel, { at: [0, .66, 0] }); add(g, rbox(.29, .4, .5, .08), copper, { at: [0, .66, 0] }); add(g, box(.3, .07, .38), steel, { at: [0, .95, 0] }); return g; });
  // ชิ้นส่วนไฟ
  const at = { stator: [-.4, .75, .9], reg: [-3.4, 1.7, .9], batt: [-4.1, 3.05, .8], fuse: [-2.3, 4, .9], key: [3.5, 4.9, .9], head: [6.3, 5.4, .3], tail: [-9.5, 4.6, .3], fr: [5.8, 5.1, 1.5], rr: [-9, 4.1, 1.3], relay: [2, 4.2, .8], hand: [4.5, 6.75, 2], horn: [5.4, 3.9, .7], ecu: [-1, 3.95, .8], brake: [-1.2, -.7, 1.2] };
  const rg = group(root, { at: at.reg, part: 'reg' }); add(rg, rbox(1.2, .9, .4, .06), alu); for (let i = 0; i < 6; i++) add(rg, box(.07, .9, .26), alu, { at: [-.5 + i * .2, 0, .3] }); const bt = group(root, { at: at.batt, part: 'batt' }); add(bt, rbox(1.7, 1.25, 1, .06), mat(0x23272f, 'plastic')); add(bt, rbox(1.72, .3, 1.02, .05), mat(0x3f86cf, 'plastic'), { at: [0, .55, 0] }); add(bt, box(1.2, .4, .02), mat(0xffd34a, 'paper'), { at: [0, -.1, .52] }); add(bt, cyl(.12, .22), mat(0xd8402c, 'steel'), { at: [.6, .8, .2] }); add(bt, cyl(.12, .22), black, { at: [-.6, .8, .2] });
  const fu = group(root, { at: at.fuse, part: 'fuse' }); add(fu, rbox(.7, .55, .4, .06), black); add(fu, rbox(.46, .4, .16, .04), clear(0x3f86ff, .7), { at: [0, .12, .26] }); const fuseW = add(fu, tube(curve([[-.14, 0, .27], [0, .16, .27], [.14, 0, .27]]), .025), steel, { hull: false }); const ky = group(root, { at: at.key, part: 'key' }); add(ky, cyl(.4, .5), chrome, { rot: [H, 0, 0] }); const kt = group(ky, { at: [0, 0, .35] }); add(kt, box(.1, .55, .12), brass); add(kt, rbox(.5, .5, .16, .1), black, { at: [0, 0, .24] });
  const lens = (p, w, h, d, c, em, part, rot) => { const m = new THREE.MeshPhysicalMaterial({ color: c, emissive: em, emissiveIntensity: 0, roughness: .15, clearcoat: 1, transparent: true, opacity: .92 }); add(root, rbox(w, h, d, .12), m, { at: p, part, rot }); return m; };
  const hd = group(root, { at: at.head, part: 'head' }); add(hd, lathe([[.25, -.7], [.8, -.3], [1, .2], [1.02, .3], [.94, .3], [.72, -.22], [.25, -.5]]), red, { rot: [0, 0, -H] }); const hl = new THREE.MeshPhysicalMaterial({ color: 0xf7f3e2, emissive: 0xfff0b8, emissiveIntensity: 0, roughness: .1, clearcoat: 1 }); add(hd, new THREE.SphereGeometry(1.15, 32, 12, 0, 7, 0, 1), hl, { at: [-.4, 0, 0], rot: [0, 0, -H] }); const beam = add(root, new THREE.ConeGeometry(1.7, 5, 40, 1, true).translate(0, -2.5, 0), new THREE.MeshBasicMaterial({ color: 0xffe28a, transparent: true, opacity: 0, side: 2, depthWrite: false }), { at: [7, 5.4, .3], rot: [0, 0, H - .06], hull: false, shadow: false, part: 'head' });
  const tl = lens(at.tail, .4, .8, 1.3, 0xb81f18, 0xff2a14, 'tail'), FT = [1, -1].map(s => lens([at.fr[0], at.fr[1], s * at.fr[2]], .55, .42, .5, 0xf08a1c, 0xff8a10, 'turn')), RT = [1, -1].map(s => lens([at.rr[0], at.rr[1], s * at.rr[2]], .5, .42, .5, 0xf08a1c, 0xff8a10, 'turn')); const rl = group(root, { at: at.relay, part: 'relay' }); add(rl, rbox(.7, .8, .55, .08), mat(0x2f3a46, 'plastic')); const rlL = add(rl, new THREE.SphereGeometry(.1, 14, 10), new THREE.MeshStandardMaterial({ color: 0x6a3a08, emissive: 0xffa01a, emissiveIntensity: 0 }), { at: [0, .2, .3], hull: false }).material;
  const hs = group(root, { at: at.hand, part: 'switch' }); add(hs, rbox(.8, .75, .7, .14), black); const bts = [[-.18, .16, 0xf0c02e], [.18, .16, 0xe9edf1], [0, -.18, 0xd8402c]].map(([x, y, c]) => add(hs, cyl(.12, .16), mat(c, 'plastic'), { at: [x, y, .4], rot: [H, 0, 0] })); const hn = group(root, { at: at.horn, part: 'horn' }); add(hn, cyl(.62, .3), black, { rot: [H, 0, 0] }); add(hn, new THREE.TorusGeometry(.42, .05, 8, 30), chrome, { at: [0, 0, .17] }); add(hn, cyl(.2, .1), chrome, { at: [0, 0, .2], rot: [H, 0, 0] }); const wave = [0, 1, 2].map(i => add(hn, new THREE.TorusGeometry(.8 + i * .3, .03, 6, 40), new THREE.MeshBasicMaterial({ color: 0x3f86ff, transparent: true, opacity: 0 }), { at: [0, 0, .3 + i * .25], hull: false, shadow: false })); const ec = group(root, { at: at.ecu, part: 'ecu' }); add(ec, rbox(1.1, .6, .4, .06), mat(0x39414d, 'plastic')); many(ec, box(.08, .12, .04), brass, Array.from({ length: 7 }, (_, i) => [-.36 + i * .12, -.3, .12]), { hull: false }); const bs = group(root, { at: at.brake, part: 'brakesw' }); add(bs, slab(poly([[-1.6, .1], [.4, .1], [.4, -.1], [-1.4, -.12], [-1.9, .1], [-1.9, .3]]), .2, .1), chrome); add(root, cyl(.16, .7), mat(0xe9edf1, 'plastic'), { at: [-1.6, .1, 1], part: 'brakesw' }); add(root, box(.3, .12, 1), rubber, { at: [.6, -.7, 1.4], part: 'brakesw' });
  // สายไฟตามสีจริงที่นิยมใช้
  const W = (pts, c, id, r = .06) => { const k = curve(pts); add(root, tube(k, r, 70), mat(c, 'gloss'), { part: id, hull: false }); return stream(root, k.getPoints(36).map(v => [v.x, v.y, v.z + r + .03]), Math.max(5, Math.round(k.getLength() * 1.3)), .075, 0xfff2b0); }; const Z = 1.1, F = {
    ac: [0, 1, 2].map(i => W([[-1, 1.1 + i * .1, .9], [-1.8, 1.9 + i * .12, Z], [-2.8, 1.75 + i * .1, 1.2]], 0xf6d73a, 'wAc')), chg: W([[-3.5, 2.15, 1.1], [-3.3, 2.7, 1.5], [-3.5, 3.6, 1.4], [-3.5, 3.95, 1.1]], 0xd8262a, 'wRed', .08), main: W([[-3.5, 3.95, 1], [-3, 4.2, 1.1], [-2.5, 4.1, 1.1]], 0xd8262a, 'wRed', .08), key: W([[-2, 4.05, 1.1], [0, 4.6, Z], [2, 4.9, Z], [3.2, 4.9, 1]], 0xd8262a, 'wRed'), feed: W([[3.4, 4.55, 1], [3, 4.05, Z], [2.4, 4.2, Z]], 0x22262c, 'wBlack'), sw: W([[3.8, 4.9, 1.1], [4.2, 5.8, 1.6], [4.4, 6.4, 2]], 0x22262c, 'wBlack'), ecu: W([[3.2, 4.6, 1.05], [1.6, 3.6, Z], [.2, 3.6, Z], [-.6, 3.7, 1]], 0x22262c, 'wBlack'), head: W([[4.7, 6.4, 2.1], [5.4, 6, 1.6], [5.9, 5.5, .9]], 0x3f6fe0, 'wBlue'), tail: W([[3.3, 4.7, 1.2], [1, 4.25, 1.3], [-2.8, 4.75, 1.35], [-6.6, 4.3, 1], [-9.2, 4.6, .7]], 0x8a5a34, 'wBrown'), brk: W([[-1.7, .4, 1.1], [-2.3, 2.3, 1.5], [-5.4, 3.9, 1.3], [-9.2, 4.45, .9]], 0x4fae5a, 'wGY'), tR: W([[2.3, 4.4, Z], [4, 5.4, 1.5], [5.6, 5.1, 1.6]], 0xff8a1c, 'wTurn'), tR2: W([[1.7, 4.1, Z], [-2, 4.45, 1.2], [-6, 3.9, 1.2], [-8.8, 4.1, 1.5]], 0xff8a1c, 'wTurn'), horn: W([[4.4, 6.4, 2.2], [4.9, 5, 1.7], [5.2, 4.1, 1.1]], 0x8fd16a, 'wHorn') };
  add(root, tube(curve([[-4.7, 3.95, 1], [-5.1, 3.3, 1.3], [-4.6, 2.2, 1.1], [-2.6, 1, .5]]), .085), mat(0x2f9a4a, 'gloss'), { part: 'wGround' }); add(root, cyl(.2, .14, .2, 6), brass, { at: [-2.55, .95, .5], rot: [H, 0, 0], part: 'wGround' });
  const dial = makeDial(root, { at: [-1.6, 7.7, 0], k: 1.35, title: 'แรงดัน|โวลต์', lo: 8, hi: 18, marks: [8, 10, 12, 14, 16, 18], bands: [[8, 12, '#e0452c'], [12, 13.2, '#e0a02c'], [13.2, 14.8, '#35b06a'], [14.8, 18, '#e0452c']] }); let t = 0, v = 12.6, a = 0, hb = 0;
  return {
    update(dt) {
      const q = moto(st), run = st.playing ? dt : 0, o = q.on; t += run; v = ease(v, q.key ? q.volt : 12.6, dt, 4); dial(v); a += run * st.rpm / 900 * (q.run ? 1 : 0); fw.rotation.z = a; kt.rotation.z = q.key || st.key === 'on' ? -H : 0; fuseW.visible = st.fault !== 'fuse'; const L = clamp((q.volt - 7) / 6, .2, 1.3), bl = t * (q.volt < 11 ? 1 : 1.5) % 1 < .5 ? 1 : 0; hb = o.head ? L : 0; hl.emissiveIntensity = hb * 1.5; beam.material.opacity = hb * .22; tl.emissiveIntensity = o.brake ? 2.6 * L : o.tail ? .7 * L : 0; const tn = o.turn ? bl * 2.2 * L : 0; [FT, RT].forEach(m => { m[0].emissiveIntensity = st.turn === 'R' ? tn : 0; m[1].emissiveIntensity = st.turn === 'L' ? tn : 0; }); rlL.emissiveIntensity = tn; wave.forEach((m, i) => { m.material.opacity = o.horn ? .3 + .5 * Math.sin(t * 24 - i * 1.4) ** 2 : 0; }); bts[2].position.z = o.horn ? .34 : .4; bts[0].position.x = st.turn === 'L' ? -.26 : st.turn === 'R' ? -.1 : -.18; bs.rotation.z = st.press === 'brake' ? -.1 : 0;
      const g = q.gen > .2 ? 1 : 0; F.ac.forEach((f, i) => f(Math.sin(t * 9 + i * 2.1) * .05, g)); F.chg(t * .7 * (q.charge > 0 ? 1 : 0), g); const k = q.key ? 1 : 0; F.main(t * .6, k); F.key(t * .35, k); F.feed(t * .6, o.turn ? 1 : 0); F.sw(t * .5, o.head || o.horn ? 1 : 0); F.ecu(t * .4, o.ecu ? 1 : 0); F.head(t * .6, o.head ? 1 : 0); F.tail(t * .15, o.tail ? 1 : 0); F.brk(t * .2, o.brake ? 1 : 0); F.tR(t * .5, tn ? 1 : 0); F.tR2(t * .2, tn ? 1 : 0); F.horn(t * .5, o.horn ? 1 : 0);
    }
  };
}

const N = { key: 'on', rpm: 0, turn: 'off', press: 'none', fault: 'none' };
export default {
  id: 'moto-electric', title: 'ระบบไฟรถจักรยานยนต์', en: 'Motorcycle electrical system',
  view: { from: [1, 4, 30], at: [-1.1, 3.1, 0], size: [20.6, 13.8], turn: 60 },
  state: { ...N, rpm: 3000, turn: 'R' }, build,
  live: st => { const q = moto(st); return `<b>${!q.key ? 'ไม่มีไฟ' : `${q.volt.toFixed(1)} โวลต์`}</b><span>${q.key ? `ใช้ ${q.watt} วัตต์ ${q.charge > .05 ? `ชาร์จเข้า ${q.charge.toFixed(1)} แอมป์` : 'ดึงไฟจากแบตเตอรี่'}` : st.fault === 'fuse' ? 'ฟิวส์ขาด' : 'กุญแจปิด'}</span>`; },
  parts: [
    { id: 'stator', key: 1, name: 'ขดลวดจานไฟ', en: 'Stator', at: [0, -.66, .3], text: 'สิบสองขด อยู่กับที่ แม่เหล็กหมุนผ่านแล้วเกิดไฟฟ้ากระแสสลับ' },
    { id: 'magnet', key: 1, still: 1, name: 'ล้อแม่เหล็ก', en: 'Flywheel magnet', at: [.9, .95, .3], text: 'หมุนกับข้อเหวี่ยง สีแดงและน้ำเงินคือขั้วเหนือใต้สลับกัน' },
    { id: 'reg', key: 1, name: 'แผ่นชาร์จ', en: 'Regulator-rectifier', at: [-.3, -.3, .4], text: 'แปลงไฟสลับเป็นไฟตรง และคุมไม่ให้เกินราว 14.5 โวลต์ มีครีบเพราะร้อนมาก' },
    { id: 'batt', key: 1, name: 'แบตเตอรี่ 12 โวลต์', en: 'Battery', at: [-.6, .1, .55], text: 'จ่ายไฟตอนสตาร์ตและตอนรอบต่ำ ถอดขั้วลบก่อนเสมอ' },
    { id: 'fuse', key: 1, name: 'ฟิวส์', en: 'Fuse', at: [0, .3, .3], text: 'จุดอ่อนที่ตั้งใจให้ขาดก่อนสายไหม้' },
    { id: 'key', key: 1, name: 'สวิตช์กุญแจ', en: 'Ignition switch', at: [0, .1, .5], text: 'ตัดต่อไฟไปทั้งคัน' },
    { id: 'head', key: 1, name: 'ไฟหน้า', en: 'Headlight', at: [.6, .5, .4], text: '35 วัตต์ รุ่นใหม่ติดเองเมื่อเครื่องทำงาน' },
    { id: 'tail', key: 1, name: 'ไฟท้ายและไฟเบรก', en: 'Tail and brake light', at: [-9.6, 4.9, .6], text: 'หลอดเดียวสองไส้ หรี่ 5 วัตต์ เบรก 21 วัตต์' },
    { id: 'turn', key: 1, name: 'ไฟเลี้ยว', en: 'Turn signals', at: [5.9, 5, 1.7], text: 'ข้างละสองดวง ดวงละ 10 วัตต์ ขาดหนึ่งดวงแล้วกะพริบเร็วผิดปกติ' },
    { id: 'relay', key: 1, name: 'แฟลชเชอร์', en: 'Flasher relay', at: [0, .3, .3], text: 'ตัดต่อไฟเลี้ยวราว 90 ครั้งต่อนาที' },
    { id: 'switch', key: 1, name: 'สวิตช์มือซ้าย', en: 'Handlebar switches', at: [0, .4, .3], text: 'ไฟเลี้ยว ไฟสูงต่ำ และแตร' },
    { id: 'horn', key: 1, name: 'แตร', en: 'Horn', at: [.4, -.3, .3], text: 'แผ่นเหล็กสั่นด้วยแม่เหล็กไฟฟ้า' },
    { id: 'ecu', name: 'กล่องควบคุม', en: 'ECU', text: 'คุมหัวฉีดและไฟจุดระเบิด แรงดันเกินแล้วพังง่าย' },
    { id: 'brakesw', name: 'สวิตช์ไฟเบรก', en: 'Brake switch', text: 'ถูกดึงเมื่อเหยียบเบรกหลัง ตั้งระยะด้วยน็อตพลาสติก' },
    { id: 'wAc', name: 'สายเหลือง', en: 'Yellow: AC', text: 'ไฟสลับจากขดลวดสามเส้น ยังใช้กับหลอดไม่ได้' },
    { id: 'wRed', name: 'สายแดง', en: 'Red: battery', text: 'มีไฟตลอดเวลา แม้ปิดกุญแจ' },
    { id: 'wBlack', name: 'สายดำ', en: 'Black: switched', text: 'มีไฟเมื่อเปิดกุญแจ' },
    { id: 'wBlue', name: 'สายน้ำเงิน', en: 'Blue: high beam', text: 'ไปไฟสูง ส่วนไฟต่ำมักเป็นสีขาว' },
    { id: 'wBrown', name: 'สายน้ำตาล', en: 'Brown: tail', text: 'ไฟหรี่และไฟท้าย' },
    { id: 'wGY', name: 'สายเขียวคาดเหลือง', en: 'Green/yellow: brake', text: 'จากสวิตช์เบรกไปหลอดเบรก' },
    { id: 'wTurn', name: 'สายส้ม', en: 'Orange: turn', text: 'ไฟเลี้ยวข้างหนึ่ง อีกข้างมักเป็นฟ้าอ่อน' },
    { id: 'wHorn', name: 'สายเขียวอ่อน', en: 'Light green: horn', text: 'จากปุ่มแตรไปแตร' },
    { id: 'wGround', key: 1, name: 'สายดินสีเขียว', en: 'Green: ground', at: [-5, 2.9, 1.3], text: 'ขั้วลบต่อกับโครงรถ ทุกดวงใช้โครงรถเป็นทางกลับ' },
    { id: 'gauge', name: 'โวลต์มิเตอร์', en: 'Voltmeter', text: 'วัดคร่อมขั้วแบตเตอรี่' },
    { id: 'engine', name: 'เครื่องยนต์', en: 'Engine', text: 'หมุนล้อแม่เหล็ก' },
    { id: 'bike', name: 'โครงรถ', en: 'Frame', text: 'เป็นทางเดินไฟกลับสู่ขั้วลบ' }
  ],
  overview: `<p class="lead">ไฟทั้งคันเริ่มที่แม่เหล็กหมุนผ่านขดลวด แปลงเป็นไฟตรงที่แผ่นชาร์จ เก็บในแบตเตอรี่ แล้วแจกผ่านฟิวส์และกุญแจ</p>
  <h3>ทางเดินไฟ</h3><p>ขดลวด (เหลือง) → แผ่นชาร์จ → แบตเตอรี่ (แดง) → ฟิวส์ → กุญแจ → สายดำ → สวิตช์ → หลอดไฟ → โครงรถ → ขั้วลบ</p>
  <h3>สีสายที่พบบ่อย</h3><table><thead><tr><th>สี</th><th>หน้าที่</th></tr></thead><tbody><tr><td>แดง</td><td>จากแบตเตอรี่ มีไฟตลอด</td></tr><tr><td>ดำ</td><td>มีไฟเมื่อเปิดกุญแจ</td></tr><tr><td>เขียว</td><td>สายดิน</td></tr><tr><td>น้ำตาล</td><td>ไฟหรี่และไฟท้าย</td></tr><tr><td>ส้ม / ฟ้าอ่อน</td><td>ไฟเลี้ยวซ้าย / ขวา</td></tr></tbody></table><p>สีเหล่านี้พบในหลายรุ่นของฮอนด้า ยี่ห้ออื่นต่างกัน ต้องดูผังวงจรของรุ่นนั้น</p>
  <h3>คำนวณกระแส</h3><p>กระแส = กำลัง ÷ แรงดัน ไฟหน้า 35 วัตต์ ÷ 12 โวลต์ = 2.9 แอมป์</p>
  <div class="danger"><b>ความปลอดภัย</b> ถอดขั้วลบก่อน ใส่ขั้วลบทีหลังสุด ห้ามใช้ลวดหรือฟิวส์ใหญ่กว่าเดิม สายจะไหม้ ห้ามถอดแบตเตอรี่ขณะเครื่องติด แรงดันพุ่งจนกล่องพังได้ แบตเตอรี่มีกรดและก๊าซติดไฟ ห้ามมีประกายใกล้</div>`,
  steps: [
    { title: 'เปิดกุญแจ', text: 'ไฟจากแบตเตอรี่ผ่านฟิวส์และกุญแจมารอที่สายดำ', set: { ...N }, focus: 'key' },
    { title: 'ติดเครื่อง', text: 'แม่เหล็กหมุนผ่านขดลวด เกิดไฟสลับ', set: { ...N, rpm: 1500 }, focus: 'stator' },
    { title: 'แปลงและคุมไฟ', text: 'แผ่นชาร์จทำเป็นไฟตรงราว 14 โวลต์', set: { ...N, rpm: 4000 }, focus: 'reg' },
    { title: 'เปิดไฟเลี้ยว', text: 'แฟลชเชอร์ตัดต่อไฟเป็นจังหวะ', set: { ...N, rpm: 4000, turn: 'R' }, focus: 'relay' },
    { title: 'เหยียบเบรก', text: 'สวิตช์ต่อไฟไปไส้หลอดที่สว่างกว่า', set: { ...N, rpm: 4000, press: 'brake' }, focus: 'tail' }
  ],
  controls: [
    { type: 'seg', key: 'key', label: 'กุญแจ', options: [['off', 'ปิด'], ['on', 'เปิด']] },
    { type: 'range', key: 'rpm', label: 'รอบเครื่อง', min: 0, max: 7000, step: 250, fmt: v => +v ? (+v).toLocaleString() + ' รอบ/นาที' : 'เครื่องดับ' },
    { type: 'seg', key: 'turn', label: 'ไฟเลี้ยว', options: [['L', 'ฝั่งไกล'], ['off', 'ปิด'], ['R', 'ฝั่งใกล้']] },
    { type: 'seg', key: 'press', label: 'กด', options: [['none', 'ไม่กด'], ['brake', 'เบรก'], ['horn', 'แตร']] },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['fuse', 'ฟิวส์ขาด'], ['noreg', 'ไม่ชาร์จ'], ['over', 'ไฟเกิน'], ['ground', 'ดินหลวม'], ['bulb', 'หลอดขาด']] }
  ],
  readout: st => { const q = moto(st); return { big: [q.key ? q.volt.toFixed(1) + ' V' : '0 V', q.key ? 'แรงดันที่อุปกรณ์ได้รับ' : 'ไฟไม่ออกจากกุญแจ'], rows: [['กำลังที่ใช้', q.watt + ' W'], ['กระแสที่ใช้', q.key ? q.use.toFixed(1) + ' A' : '0 A'], ['จานไฟจ่ายได้', q.gen.toFixed(1) + ' A'], ['แบตเตอรี่', !q.key ? 'พัก' : q.charge > .05 ? `ชาร์จ ${q.charge.toFixed(1)} A` : `หมดใน ${q.hours.toFixed(1)} ชม.`]], note: FAULTS[st.fault] || (q.key && !q.run ? 'เปิดกุญแจทิ้งไว้โดยไม่ติดเครื่อง แบตเตอรี่จะหมด' : 'แบตเตอรี่ตัวอย่าง 5 แอมป์ชั่วโมง'), warn: st.fault !== 'none' }; },
  quiz: [
    { q: 'แผ่นชาร์จทำหน้าที่ใด', c: ['แปลงไฟสลับเป็นไฟตรงและคุมแรงดัน', 'จุดระเบิด', 'กะพริบไฟเลี้ยว', 'เก็บไฟ'], a: 0, why: 'หลอดและแบตเตอรี่ต้องการไฟตรงราว 14 โวลต์' },
    { q: 'ไฟหน้า 36 วัตต์ ที่ 12 โวลต์ ใช้กระแสเท่าใด', c: ['0.33 แอมป์', '3 แอมป์', '24 แอมป์', '432 แอมป์'], a: 1, why: '36 ÷ 12 = 3' },
    { q: 'วัดที่ขั้วแบตเตอรี่ขณะเร่งได้ 16.5 โวลต์ แปลว่าอะไร', c: ['ปกติ', 'แผ่นชาร์จเสีย คุมแรงดันไม่ได้', 'แบตเตอรี่ใหม่', 'ฟิวส์ขาด'], a: 1, why: 'ควรอยู่ราว 13.5–14.5' },
    { q: 'ไฟหรี่ทั้งคันและกะพริบพร้อมกัน ควรตรวจอะไรก่อน', c: ['ขั้วแบตเตอรี่และสายดิน', 'ลมยาง', 'โซ่', 'หัวเทียน'], a: 0, why: 'ทุกดวงใช้ทางกลับเดียวกัน' },
    { q: 'ถอดแบตเตอรี่ต้องถอดขั้วใดก่อน', c: ['บวก', 'ลบ', 'พร้อมกัน', 'ใดก็ได้'], a: 1, why: 'ประแจแตะโครงขณะถอดขั้วบวกจะลัดวงจร' }
  ]
};
