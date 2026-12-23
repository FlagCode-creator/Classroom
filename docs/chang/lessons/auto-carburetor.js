import { THREE, D, add, many, group, mat, clear, box, cyl, poly, slab, rect, holes, disc, ring, coil, lathe, trough, tube, curve, bolts, dots, clamp, mix } from '../kit.js';
import { both, ds, metals, boltHoles, arc, even, on } from './engine-kit.js';
import { makeDial, around, ease } from './chassis-kit.js';

const H = Math.PI / 2, DEP = 1.9;
/** ส่วนผสมที่คาร์บูเรเตอร์จ่าย: v = ความเร็วลมที่คอคอด (ม./วินาที), dp = แรงดูด (กิโลปาสกาล), afr = อากาศต่อน้ำมัน (โดยน้ำหนัก) */
export function blend(st) {
  const u = st.open / 100, v = 12 + 98 * u ** .7, dp = .6 * 1.2 * v * v / 1000, main = clamp((u - .12) / .2), idle = 1 - .85 * main;
  let afr = mix(13.4, u < .75 ? 14.4 : mix(14.4, 12.8, (u - .75) / .25), main);
  if (st.choke === 'on') afr -= 4;
  if (st.fault === 'main') afr += 5.5 * main;
  if (st.fault === 'pilot') afr += 6 * (1 - main);
  if (st.fault === 'flood') afr -= 4.5;
  return { u, v, dp, main, idle, afr, kind: afr < 11.8 ? 'rich' : afr > 16 ? 'lean' : 'ok', stall: st.fault === 'pilot' && u < .12 };
}
const KIND = { rich: ['หนาเกินไป', 'น้ำมันมากเกิน ควันดำ หัวเทียนดำ กินน้ำมัน'], ok: ['พอดี', 'เผาไหม้หมดจด เครื่องเดินเรียบ'], lean: ['บางเกินไป', 'น้ำมันน้อยเกิน เครื่องสะดุดและร้อนจัด'] };
const FAULTS = {
  main: '<b>นมหนูใหญ่ตัน</b> เดินเบาปกติ แต่พอบิดคันเร่งเครื่องไม่มีแรง ถอดล้างแล้วเป่าลม ห้ามใช้ลวดแยงรู เพราะรูจะใหญ่ขึ้น',
  pilot: '<b>นมหนูเดินเบาตัน</b> พบบ่อยในรถจอดนาน น้ำมันแห้งเป็นยางเหนียว ปล่อยคันเร่งแล้วเครื่องดับ',
  flood: '<b>เข็มลูกลอยรั่ว</b> น้ำมันในห้องลูกลอยสูงเกินและล้นออกมา ดับเครื่อง ปิดก๊อกน้ำมัน แล้วตรวจปลายเข็มและความสูงลูกลอย'
};

function build(root, st) {
  const { metal, alu, steel, brass, black, rubber, cut, hole, gasket, deep } = metals(), fuel = clear(0xe09a1c, .74, { roughness: .08 }), pot = mat(0xb9c0c8, 'cast'), potM = [cut, pot];
  // ตัวเรือน: ท่อลมคอคอดผ่าครึ่ง
  const bore = [[-3.3, 1.24], [-3, 1.16], [-2.5, 1.05], [-1.7, .94], [-.8, .86], [0, .84], [.8, .86], [1.7, .94], [2.6, .98], [3.3, .98]];
  add(root, trough(bore.map(p => [p[0], 0]), bore.map(p => p[1]), .1), [ds(0xd3d8dd, 'turned'), pot, ds(0xe3e7eb, 'cut')], { part: 'venturi' });
  const lip = s => bore.map(([x, r]) => [x, s * (r + .06)]);
  add(root, slab(poly([...lip(1).slice(0, 4), [-.99, .98], [-.99, 1.75], [-2.9, 1.75], [-3.3, 1.5]]), DEP), potM, { part: 'body' }); add(root, slab(poly([[.99, .98], ...lip(1).slice(7), [3.3, 1.5], [2.9, 1.75], [.99, 1.75]]), DEP), potM, { part: 'body' });
  add(root, slab(holes(poly([...lip(-1), [3.3, -1.45], [2.6, -1.62], [-2.6, -1.62], [-3.3, -1.45]]), rect(.4, .66, .04, 0, -1.29), rect(.2, .56, .04, 1.5, -1.32)), DEP), potM, { part: 'body' });
  // กระบอกลูกเร่ง ฝาเกลียว และสายคันเร่ง
  for (const s of [-1, 1]) add(root, slab(rect(.22, 2.5, .04, s * 1, 2.95), .5, 0), potM, { part: 'body' });
  add(root, cyl(1.11, 2.5, 1.11, 48, true, H, Math.PI), ds(0xb9c0c8, 'cast'), { at: [0, 2.95, 0], part: 'body' });
  const cap = group(root, { at: [0, 4.2, 0], part: 'cap' }); add(cap, lathe([[0, 0], [1.26, 0], [1.26, .42], [1.05, .56], [.34, .62], [.3, 1], [.16, 1.1], [0, 1.1]]), black); many(cap, box(.09, .36, .09), black, Array.from({ length: 28 }, (_, i) => { const a = i / 14 * Math.PI; return [1.26 * Math.cos(a), .21, 1.26 * Math.sin(a), 0, -a]; }), { hull: false });
  add(root, tube(curve([[0, 5.2, 0], [0, 6, 0], [-.9, 7.1, -.3], [-3, 7.5, -.6]]), .13), rubber, { part: 'cable' }); const wire = add(root, cyl(.035, 1), steel, { part: 'cable' });
  // ลูกเร่งผ่าครึ่ง: เห็นสปริงและเข็มเร่งข้างใน
  const slide = group(root, { part: 'slide' }), chrome = mat(0xdfe4e8, 'steel');
  add(slide, cyl(.86, 1.9, .86, 48, true, H, Math.PI), ds(0xdfe4e8, 'steel'), { at: [0, .95, 0] }); for (const s of [-1, 1]) add(slide, box(.1, 1.9, .12, .01), cut, { at: [s * .81, .95, -.05] });
  add(slide, slab(poly([[-.86, .34], [-.5, 0], [.86, 0], [.86, .3], [.14, .3], [.14, .02], [-.14, .02], [-.14, .3]]), .82, 0), [cut, chrome]);
  add(slide, cyl(.36, .1), brass, { at: [0, .36, -.02], part: 'needle' }); add(slide, lathe([[0, -2.5], [.03, -2.46], [.085, -.6], [.09, .5], [0, .5]].map(([a, b]) => [a, b]), 20), mat(0xf0c55a, 'steel'), { at: [0, 0, 0], part: 'needle' });
  const spring = add(root, coil(.55, 1, 9, .045), mat(0x2f9d85, 'paint'), { part: 'spring' });
  // ห้องลูกลอย
  const bowl = [[-2.35, -1.7], [2.35, -1.7], [2.35, -3.9], [1.9, -4.35], [-1.9, -4.35], [-2.35, -3.9]], inB = [[-2.13, -1.7], [2.13, -1.7], [2.13, -3.8], [1.8, -4.13], [-1.8, -4.13], [-2.13, -3.8]];
  add(root, slab(holes(poly(bowl), poly(inB)), DEP), potM, { part: 'bowl' }); add(root, slab(poly(bowl), .12, -DEP + .1), deep, { part: 'bowl' }); add(root, box(4.8, .07, DEP), gasket, { at: [0, -1.665, -DEP / 2 + .01], part: 'bowl' });
  bolts(root, [[-2.5, -1.62, -.9, Math.PI], [2.5, -1.62, -.9, Math.PI]], .14, { part: 'bowl' }); many(root, box(.3, .3, .5), pot, [[-2.5, -1.5, -.9], [2.5, -1.5, -.9]], { part: 'bowl' });
  add(root, cyl(.24, .3), brass, { at: [0, -4.45, -.8], part: 'bowl' });
  const pool = add(root, slab(poly([[-2.12, 0], [2.12, 0], [2.12, 1], [-2.12, 1]]), DEP - .2, -.03, 0), fuel, { part: 'fuel', hull: false });
  const fl = group(root, { at: [1.75, -2.05, 0], part: 'float' }), fy = mat(0xf2c230, 'plastic'); add(fl, slab(rect(.95, .95, .14, -.95 + -.1, -.55), 1, -.25), fy); add(fl, slab(rect(.95, .95, .14, -3.05, -.55), 1, -.25), fy); add(fl, box(2.3, .1, .14), brass, { at: [-2, -.04, -.6] }); add(fl, box(1.6, .09, .16), brass, { at: [-.7, -.04, -.14] }); add(fl, cyl(.075, 1), steel, { rot: [H, 0, 0], at: [0, 0, -.3] });
  // ทางน้ำมันเข้าและเข็มลูกลอย
  const nv = add(root, lathe([[0, -.34], [.1, -.3], [.1, .05], [.012, .24], [0, .24]], 20), mat(0xd8402c, 'paint'), { at: [1.3, -1.68, -.1], part: 'fneedle' }); add(root, ring(.17, .085, .3), brass, { at: [1.3, -1.48, -.1], rot: [H, 0, 0], part: 'fneedle' });
  add(root, tube(curve([[1.3, -1.4, -.55], [2.4, -1.4, -.55], [3.3, -1.55, -.5], [4.1, -1.6, -.4]]), .12), brass, { part: 'inlet' }); add(root, tube(curve([[3.7, -1.58, -.42], [4.6, -1.55, -.3], [5.4, -.6, -.3], [5.6, .9, -.4]]), .19), clear(0xe9b96a, .72), { part: 'inlet', hull: true }); many(root, new THREE.TorusGeometry(.2, .035, 8, 24), steel, [[3.95, -1.6, -.38, 0, H]], { part: 'inlet', hull: false });
  // นมหนูใหญ่และหลอดผสม
  const emul = lathe([[.13, -1.7], [.17, -1.7], [.17, .72], [.12, .82], [.12, -1.5]], 28); add(root, emul, brass, { at: [0, -1.65, 0], part: 'emulsion' }); many(root, cyl(.035, .04), hole, [-1.95, -2.25, -2.55, -2.85].map(y => [0, y, .17, H]), { part: 'emulsion', hull: false, shadow: false });
  const mj = group(root, { at: [0, -3.42, 0], part: 'mainjet' }); add(mj, cyl(.24, .26, .24, 6), mat(0xf0b63a, 'steel')); add(mj, cyl(.13, .3), brass, { at: [0, .2, 0] }); add(mj, cyl(.05, .02), hole, { at: [0, -.14, 0], hull: false });
  const pj = group(root, { at: [1.5, -2.55, 0], part: 'pilotjet' }); pj.position.x = 1.5; add(pj, cyl(.09, 1.1), brass, { at: [0, .45, 0] }); add(pj, cyl(.15, .2, .15, 6), mat(0xf0b63a, 'steel'), { at: [0, -.15, 0] });
  many(root, cyl(.05, .3), hole, [[1.5, -1.02, -.05]], { part: 'pilotjet', hull: false });
  const plug1 = mat(0xc62f22, 'rubber'), block = { main: add(root, cyl(.13, .12), plug1, { at: [0, -3.6, .02], hull: false }), pilot: add(root, cyl(.1, .1), plug1, { at: [1.5, -2.84, .02], hull: false }) };
  // สกรูปรับ
  const sc = (x, y, name, len) => { const g = group(root, { at: [x, y, .12], part: name }); add(g, lathe([[0, 0], [.05, .1], [.06, len], [0, len]], 18), brass, { rot: [H, 0, 0] }); add(g, coil(.11, len * .5, 6, .02), steel, { rot: [H, 0, 0], at: [0, 0, len * .4], hull: false }); add(g, cyl(.17, .14), brass, { rot: [H, 0, 0], at: [0, 0, len] }); add(g, box(.26, .04, .03), hole, { at: [0, 0, len + .07], hull: false }); };
  sc(2.35, -1.28, 'airscrew', .55); sc(-1.45, 1.35, 'idlescrew', .6);
  // ลิ้นโช้ค
  const ck = group(root, { at: [-2.15, 0, -.02], part: 'choke' }); add(ck, slab(poly(arc(.98, -90, 90, 24)), .06, .03), mat(0xd9893a, 'steel'), { rot: [0, H, 0] }); add(ck, cyl(.07, 2.2), steel, { rot: [H, 0, 0], at: [0, 0, -.9] }); add(ck, cyl(.05, 1.96), steel, {});
  // ไส้กรองอากาศ และท่อเข้าเครื่อง
  const af = group(root, { at: [-5.2, 0, 0], part: 'filter' }), foam = mat(0x3e8fd6, 'rubber', { side: THREE.DoubleSide });
  add(af, trough([[-1.3, 0], [0, 0], [1.25, 0]], 1.3, .5), [foam, foam, ds(0x2f74b2, 'rubber')]); many(af, new THREE.TorusGeometry(1.8, .05, 8, 40, Math.PI), foam, Array.from({ length: 9 }, (_, i) => [-1.15 + i * .28, 0, 0, -H, 0, H]), { hull: false }); add(af, cyl(1.86, .14, 1.86, 40, false, 0, Math.PI), black, { at: [-1.36, 0, 0], rot: [0, 0, H] });
  add(root, trough([[-3.95, 0], [-3.6, 0], [-3.2, 0]], [1.3, 1.28, 1.26], .2), [ds(0x2a2d33, 'rubber'), rubber, ds(0x3a3e46, 'rubber')], { part: 'filter' });
  add(root, trough([[3.3, 0], [3.7, 0], [3.95, 0]], 1, .55), both(ds(0x8a5330, 'turned')), { part: 'manifold' }); add(root, trough([[3.95, 0], [4.8, 0], [5.6, -.1], [6.4, -.35]], 1, .24), [ds(0x9aa3ae, 'cast'), alu, ds(0xe3e7eb, 'cut')], { part: 'manifold' }); boltHoles(root, [[3.62, 1.28], [3.62, -1.28]], .09, 'manifold');
  const dial = makeDial(root, { at: [5.4, 4.3, -.3], k: 1.35, title: 'อากาศต่อ|น้ำมัน', lo: 8, hi: 21, marks: [8, 12, 15, 18, 21], bands: [[8, 11.8, '#c98a1c'], [11.8, 16, '#35b06a'], [16, 21, '#e23b22']] });
  add(root, cyl(.09, 2.2), steel, { at: [5.4, 2, -.6], part: 'gauge' });

  // อากาศสีฟ้า น้ำมันสีเหลือง
  const air = dots(root, 46, .075, 0x2f86c8), mist = dots(root, 70, .055, 0xd97a08), rise = dots(root, 10, .06, 0xb86400), inn = dots(root, 9, .06, 0xb86400), low = dots(root, 14, .045, 0xd97a08), spill = dots(root, 10, .08, 0xb86400);
  const feed = even([[5.55, .6, -.2], [5.3, -.7, -.1], [4.5, -1.5, -.05], [3.3, -1.5, 0], [1.35, -1.42, .08], [1.3, -2.1, .12]]);
  let t = 0, u = st.open / 100, ch = 0, lv = -2.45;
  return {
    update(dt) {
      const b = blend(st), run = st.playing ? dt : 0, v = b.stall ? 0 : b.v; u = ease(u, b.u, dt); ch = ease(ch, st.choke === 'on' ? 1 : 0, dt); lv = ease(lv, st.fault === 'flood' ? -1.72 : -2.45, dt, 2);
      t += run * v * .012; const y = mix(-.72, .82, u);
      slide.position.y = y; spring.position.y = y + .42; spring.scale.y = 4.3 - (y + .42); wire.scale.y = 5.3 - (y + .4); wire.position.y = (5.3 + y + .4) / 2; ck.rotation.z = -H * (1 - ch * .86);
      pool.position.y = -4.12; pool.scale.y = lv + 4.12; fl.rotation.z = (lv + 2.45) * -.28; nv.position.y = st.fault === 'flood' ? -1.8 : -1.68 - (Math.sin(t * 5) > .4 ? .05 : 0);
      block.main.visible = st.fault === 'main'; block.pilot.visible = st.fault === 'pilot'; const gap = (y + .86) / 1.7, ok = b.stall ? 0 : 1;
      air.set(i => { const q = (i / 46 + t * .5) % 1, x = mix(-6.6, 6, q), l = (i * .618 % 1 - .5) * 1.7, near = Math.exp(-(x * x) / 1.1); return [x, mix(l * (x > 3.8 ? .95 : .9), -.84 + (l / 1.7 + .5) * gap * 1.6, near) - (x > 4.8 ? (x - 4.8) * .2 : 0), .05 - .5 * (i * .382 % 1), ok * (st.choke === 'on' && i % 3 ? .0 : 1)]; });
      const rich = clamp((19 - b.afr) / 8, .15, 1.3), wet = b.main * (st.fault === 'main' ? .12 : 1);
      mist.set(i => { const q = (i * .137 + t * .8) % 1, w = i * .618 % 1 - .5; return [.1 + q * 5.9, -.76 + (w + .5) * mix(.1, 1.5, Math.min(1, q * 1.6)) - (q > .8 ? (q - .8) * 1.4 : 0), .1 - .35 * (i * .27 % 1), ok * (i / 70 < rich * wet ? 1 - q * .35 : 0)]; });
      rise.set(i => { const q = (i / 10 + t * .7) % 1; return [0, mix(-3.4, -.84, q), .2, wet * ok]; });
      low.set(i => { const q = (i / 14 + t * .5) % 1; return q < .4 ? [1.5, mix(-2.6, -.95, q / .4), .13, st.fault === 'pilot' ? 0 : b.idle * ok] : [1.5 + (q - .4) * 7, -.9 + (q - .4) * (i % 3) * .7, .1, st.fault === 'pilot' ? 0 : b.idle * ok]; });
      inn.set(i => [...on(feed, i / 9 + t * .3), ok * (.5 + .5 * b.u)]); spill.set(i => { const q = (i / 10 + t * .6) % 1; return [-2.42, -1.75 - q * q * 3, .1, st.fault === 'flood' && lv > -1.9 ? 1 : 0]; });
      dial(b.afr);
    }
  };
}

const N = { open: 0, choke: 'off', fault: 'none' };
export default {
  id: 'carburetor', title: 'คาร์บูเรเตอร์', en: 'Carburetor',
  view: { from: [-1.5, 3.2, 30], at: [-.3, 1.25, 0], size: [14.2, 12.4], turn: 60 },
  state: { open: 35, choke: 'off', fault: 'none' },
  build,
  live: st => { const b = blend(st); return `<b>คันเร่ง ${st.open}%</b><span>${b.stall ? 'เครื่องดับ น้ำมันเดินเบาไม่มา' : `ส่วนผสม ${b.afr.toFixed(1)} : 1 ${KIND[b.kind][0]}`}</span>`; },
  parts: [
    { id: 'venturi', key: 1, name: 'คอคอด', en: 'Venturi', at: [-1.2, .5, 0], text: 'ท่อที่แคบลงตรงกลาง ลมต้องเร่งเร็วขึ้น ความดันจึงต่ำลง กลายเป็นแรงดูดน้ำมัน' },
    { id: 'slide', key: 1, name: 'ลูกเร่ง', en: 'Throttle slide', at: [-.6, 1.5, 0], text: 'กระบอกที่ยกขึ้นเมื่อบิดคันเร่ง เปิดทางลมให้กว้างขึ้น' },
    { id: 'needle', key: 1, name: 'เข็มเร่ง', en: 'Jet needle', at: [0, -.5, .1], text: 'ปลายเรียว ยกขึ้นพร้อมลูกเร่ง ช่องน้ำมันรอบเข็มจึงกว้างขึ้น คุมส่วนผสมช่วงคันเร่งกลาง' },
    { id: 'spring', name: 'สปริงลูกเร่ง', en: 'Slide spring', text: 'ดันลูกเร่งกลับลงทันทีเมื่อปล่อยคันเร่ง' },
    { id: 'mainjet', key: 1, name: 'นมหนูใหญ่', en: 'Main jet', at: [0, 0, .2], text: 'รูทองเหลืองขนาดแม่นยำ เบอร์ยิ่งสูงรูยิ่งใหญ่ คุมน้ำมันช่วงบิดมากถึงสุด' },
    { id: 'emulsion', name: 'หลอดผสม', en: 'Emulsion tube', text: 'มีรูเล็กให้อากาศเข้าไปผสม น้ำมันจึงแตกเป็นฟองและฉีดเป็นฝอยง่าย' },
    { id: 'pilotjet', key: 1, name: 'นมหนูเดินเบา', en: 'Pilot jet', at: [0, .2, .1], text: 'จ่ายน้ำมันตอนเดินเบา รูเล็กที่สุดจึงตันง่ายที่สุดเมื่อจอดรถนาน' },
    { id: 'float', key: 1, name: 'ลูกลอย', en: 'Float', at: [-3.1, -.5, 0], text: 'ลอยตามระดับน้ำมัน พอเต็มก็ดันเข็มขึ้นปิดทางเข้า หลักเดียวกับลูกลอยถังน้ำ' },
    { id: 'fneedle', name: 'เข็มลูกลอย', en: 'Float needle valve', text: 'ปลายยางอุดรูน้ำมันเข้า สึกหรือมีเศษผงติดแล้วน้ำมันจะล้น' },
    { id: 'bowl', key: 1, name: 'ห้องลูกลอย', en: 'Float bowl', at: [-2.2, -3.9, 0], text: 'ถังพักน้ำมันใต้คาร์บูเรเตอร์ ด้านล่างมีสกรูถ่ายน้ำมันเก่าทิ้ง' },
    { id: 'fuel', name: 'น้ำมันเชื้อเพลิง', en: 'Fuel', text: 'ผิวน้ำมันอยู่ต่ำกว่าปากหลอดเล็กน้อย ต้องมีแรงดูดจึงขึ้นไปได้' },
    { id: 'choke', key: 1, name: 'ลิ้นโช้ค', en: 'Choke', at: [0, .75, .1], text: 'ปิดทางลมตอนเครื่องเย็น ส่วนผสมจึงหนาและติดง่าย เครื่องอุ่นแล้วต้องเปิดกลับ' },
    { id: 'airscrew', key: 1, name: 'สกรูปรับอากาศ', en: 'Air screw', at: [0, 0, .6], text: 'ปรับส่วนผสมช่วงเดินเบา หมุนทีละน้อยแล้วฟังรอบเครื่อง' },
    { id: 'idlescrew', name: 'สกรูปรับรอบเดินเบา', en: 'Idle speed screw', text: 'ดันลูกเร่งไม่ให้ปิดสนิท เครื่องจึงไม่ดับตอนปล่อยคันเร่ง' },
    { id: 'filter', key: 1, name: 'กรองอากาศ', en: 'Air filter', at: [-.2, 1.6, 0], text: 'กันฝุ่นไม่ให้เข้าไปขูดกระบอกสูบ ตันแล้วส่วนผสมจะหนา' },
    { id: 'manifold', key: 1, name: 'ท่อไอดี', en: 'Intake manifold', at: [5.2, .8, 0], text: 'พาส่วนผสมเข้าเครื่อง แผ่นสีน้ำตาลกันความร้อนไม่ให้น้ำมันในคาร์บูเรเตอร์เดือด ข้อต่อรั่วแล้วส่วนผสมจะบาง' },
    { id: 'inlet', key: 1, name: 'ท่อน้ำมันเข้า', en: 'Fuel line', at: [5.35, -.7, 0], text: 'มาจากถังผ่านก๊อกและกรองน้ำมัน' },
    { id: 'body', name: 'ตัวเรือน', en: 'Carburetor body', text: 'อะลูมิเนียมหล่อ ขันน็อตแรงเกินแล้วเบี้ยวหรือเกลียวรูดได้' },
    { id: 'cap', name: 'ฝาลูกเร่ง', en: 'Slide cap', text: 'หมุนเปิดด้วยมือเพื่อถอดลูกเร่งและเข็มออกมาตรวจ' },
    { id: 'cable', name: 'สายคันเร่ง', en: 'Throttle cable', text: 'บิดคันเร่ง สายดึงลูกเร่งขึ้น ต้องมีระยะฟรีเล็กน้อย' },
    { id: 'gauge', name: 'เกจส่วนผสม', en: 'Air–fuel gauge', text: 'สีเขียวคือพอดี สีเหลืองหนาเกิน สีแดงบางเกิน รถทั่วไปไม่มีเกจนี้ ช่างดูจากสีหัวเทียนแทน' }
  ],
  overview: `<p class="lead">คาร์บูเรเตอร์ผสมน้ำมันกับอากาศโดยไม่ใช้ไฟฟ้า ใช้แรงดูดจากลมที่วิ่งผ่านท่อแคบ</p>
  <h3>ทำไมน้ำมันขึ้นมาเอง</h3><p>ลมผ่านคอคอดต้องวิ่งเร็วขึ้น ความดันตรงนั้นจึงต่ำกว่าในห้องลูกลอย อากาศข้างนอกกดน้ำมันให้ไหลขึ้นหลอด เหมือนดูดน้ำจากหลอด</p>
  <h3>ส่วนผสม</h3><p>เบนซินล้วนเผาไหม้หมดพอดีที่อากาศราว 14.7 กรัมต่อน้ำมัน 1 กรัม น้ำมันผสมเอทานอลต้องการอากาศน้อยลงเล็กน้อย</p>
  <table><thead><tr><th>บิดคันเร่ง</th><th>ส่วนที่คุมน้ำมัน</th></tr></thead><tbody><tr><td>เดินเบา</td><td>นมหนูเดินเบา สกรูอากาศ</td></tr><tr><td>กลาง</td><td>เข็มเร่ง</td></tr><tr><td>มากถึงสุด</td><td>นมหนูใหญ่</td></tr></tbody></table>
  <div class="danger"><b>อันตราย</b> ถอดคาร์บูเรเตอร์ในที่อากาศถ่ายเท ห่างไฟและประกายไฟ รอให้เครื่องเย็น ปิดก๊อกน้ำมัน และเช็ดน้ำมันที่หกทันที ไอน้ำมันติดไฟได้แม้มองไม่เห็น</div>`,
  steps: [
    { title: 'ลูกลอยรักษาระดับน้ำมัน', text: 'น้ำมันไหลเข้าห้องลูกลอย พอได้ระดับ ลูกลอยดันเข็มปิดรู ใช้ไปเท่าไรก็เติมเท่านั้น', set: { ...N }, focus: 'float' },
    { title: 'เดินเบา', text: 'ลูกเร่งเกือบปิด ลมช้าเกินกว่าจะดูดน้ำมันจากหลอดกลาง น้ำมันจึงมาจากนมหนูเดินเบา', set: { ...N, open: 5 }, focus: 'pilotjet' },
    { title: 'บิดคันเร่งกลาง ๆ', text: 'ลมที่คอคอดเร็วขึ้น ดูดน้ำมันขึ้นหลอดกลาง เข็มเรียวคุมว่าออกมากแค่ไหน', set: { ...N, open: 45 }, focus: 'needle' },
    { title: 'บิดสุด', text: 'เข็มยกพ้นเกือบหมด นมหนูใหญ่เป็นตัวจำกัด ส่วนผสมหนาขึ้นเล็กน้อยเพื่อให้ได้แรงและไม่ร้อนจัด', set: { ...N, open: 100 }, focus: 'mainjet' },
    { title: 'สตาร์ตตอนเครื่องเย็น ใช้โช้ค', text: 'ปิดลมบางส่วน ส่วนผสมหนาขึ้น เพราะน้ำมันระเหยยากตอนเครื่องเย็น เครื่องอุ่นแล้วรีบเปิดกลับ', set: { ...N, open: 8, choke: 'on' }, focus: 'choke' }
  ],
  controls: [
    { type: 'range', key: 'open', label: 'บิดคันเร่ง', min: 0, max: 100, step: 5, fmt: v => v + '%' },
    { type: 'seg', key: 'choke', label: 'โช้ค', options: [['off', 'เปิดลมปกติ'], ['on', 'ดึงโช้ค']] },
    { type: 'seg', key: 'fault', label: 'จำลองอาการเสีย', options: [['none', 'ปกติ'], ['main', 'นมหนูใหญ่ตัน'], ['pilot', 'นมหนูเดินเบาตัน'], ['flood', 'น้ำมันล้น']] }
  ],
  readout: st => {
    const b = blend(st), [name, why] = KIND[b.kind];
    return { big: b.stall ? ['ดับ', 'ไม่มีน้ำมันเดินเบา'] : [b.afr.toFixed(1) + ' : 1', name], rows: [['ลมที่คอคอด', b.v.toFixed(0) + ' ม./วินาที'], ['แรงดูดที่คอคอด', b.dp.toFixed(1) + ' กิโลปาสกาล'], ['น้ำมันมาจาก', b.main < .3 ? 'นมหนูเดินเบา' : b.u < .75 ? 'นมหนูใหญ่ คุมด้วยเข็ม' : 'นมหนูใหญ่']],
      note: FAULTS[st.fault] || (st.choke === 'on' && b.u > .3 ? 'ลืมเปิดโช้คกลับ เครื่องจะอืด ควันดำ และหัวเทียนบอด' : why + ' ตัวเลขเป็นค่าตัวอย่างเพื่อการเรียน'), warn: st.fault !== 'none' || (st.choke === 'on' && b.u > .3) };
  },
  quiz: [
    { q: 'น้ำมันขึ้นจากห้องลูกลอยไปผสมกับลมได้เพราะอะไร', c: ['มีปั๊มไฟฟ้า', 'ความดันที่คอคอดต่ำกว่าในห้องลูกลอย', 'น้ำมันเบากว่าอากาศ', 'ลูกลอยดันขึ้นไป'], a: 1, why: 'ลมเร็วขึ้น ความดันต่ำลง อากาศข้างนอกจึงกดน้ำมันขึ้นมา' },
    { q: 'รถจอดนาน สตาร์ตติดแต่ปล่อยคันเร่งแล้วดับ ควรตรวจอะไรก่อน', c: ['นมหนูใหญ่', 'นมหนูเดินเบา', 'ผ้าเบรก', 'โซ่'], a: 1, why: 'ตอนเดินเบาใช้น้ำมันจากนมหนูเดินเบา ซึ่งรูเล็กและตันง่าย' },
    { q: 'น้ำมันล้นออกจากคาร์บูเรเตอร์ สาเหตุที่เป็นไปได้มากคือ', c: ['เข็มลูกลอยปิดไม่สนิท', 'กรองอากาศใหม่', 'ยางอ่อน', 'หัวเทียนใหม่'], a: 0, why: 'เข็มปิดไม่อยู่ น้ำมันไหลเข้าไม่หยุด' },
    { q: 'ขับไปไกลแล้วลืมเปิดโช้คกลับ ส่วนผสมจะเป็นอย่างไร', c: ['บางเกินไป', 'หนาเกินไป', 'พอดี', 'ไม่มีน้ำมันเลย'], a: 1, why: 'ลมเข้าน้อย น้ำมันยังมาก ส่วนผสมจึงหนา' },
    { q: 'ล้างนมหนูอย่างไรจึงถูกวิธี', c: ['ใช้ลวดแข็งแยง', 'เจาะรูให้ใหญ่ขึ้น', 'แช่น้ำยาแล้วเป่าลม', 'เคาะแรง ๆ'], a: 2, why: 'ลวดทำให้รูใหญ่หรือเบี้ยว ส่วนผสมจะเพี้ยน' }
  ]
};
