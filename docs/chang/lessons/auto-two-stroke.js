import { THREE, D, add, many, group, mat, clear, box, cyl, poly, slab, disc, ring, trough, tube, curve, bolts, dots, glow, clamp, mix } from '../kit.js';
import { pinY, DEP, arc, both, ds, metals, boltHoles, jacket, bearing, makePiston, makeRod, makeCrank, makePlug, makeGas, pose, turn, gasTone, even, on } from './engine-kit.js';

/* พอร์ตอยู่บนผนังกระบอกสูบ ลูกสูบเป็นตัวเปิดปิด; ความสูงวัดจากแกนข้อเหวี่ยง */
export const EX_TOP = 3.3, TR_TOP = 2.95, PORT_LOW = 2.65, SKIRT = 1.25;
export const crown = deg => pinY(deg) + .5;
const open = (deg, top) => clamp((top - crown(deg)) / (top - PORT_LOW));
export const exOpen = deg => open(deg, EX_TOP), trOpen = deg => open(deg, TR_TOP);
/** ลิ้นรีดเปิดตอนลูกสูบเลื่อนขึ้น เพราะความดันในห้องข้อเหวี่ยงต่ำกว่าภายนอก */
export const reedOpen = deg => { const d = (deg % 360 + 360) % 360; return d > 190 ? Math.sin((d - 190) / 170 * Math.PI) : 0; };
/** น้ำมัน 2T ที่ต้องผสม (มิลลิลิตร) */
export const oilMl = (litre, ratio) => litre * 1000 / ratio;
export const phase = deg => {
  const d = (deg % 360 + 360) % 360;
  if (trOpen(d) > 0) return ['ไอดีเข้า ไล่ไอเสียออก', 'พอร์ตเปิดทั้งสองช่อง'];
  if (exOpen(d) > 0) return d < 180 ? ['ไอเสียเริ่มออก', 'พอร์ตไอเสียเปิดก่อน'] : ['ปิดพอร์ต', 'กำลังเริ่มอัด'];
  return d < 180 ? ['ระเบิด', 'ลูกสูบถูกดันลง'] : ['อัด และดูดเข้าห้องข้อเหวี่ยง', 'ลูกสูบเลื่อนขึ้น'];
};
const FAULTS = {
  none: '',
  reed: '<b>ลิ้นรีดแตก</b> ห้องข้อเหวี่ยงปิดไม่สนิท ตอนลูกสูบลง ไอดีจึงพ่นย้อนกลับทางคาร์บูเรเตอร์แทนที่จะขึ้นไปในกระบอกสูบ เครื่องสตาร์ตยากและไม่มีแรง',
  oil: '<b>ลืมผสมน้ำมัน 2T</b> เครื่องแบบนี้ไม่มีอ่างน้ำมันเครื่อง ลูกสูบกับผนังจึงเสียดสีกันแห้ง ร้อนจนโลหะติดกัน เรียกว่าลูกสูบติด ต้องดับเครื่องทันที'
};

function build(root, st) {
  const { cut, alu, metal, inner, deep, steel, rubber, brass, iron, hole, gasket } = metals(), casing = group(root), Y = -.28;
  // ครีบระบายความร้อนข้างกระบอกสูบ
  const fins = (s, a, b) => { const p = []; for (let y = a; y < b; y += .28) p.push([s * 1.5, y], [s * 2.4, y + .02], [s * 2.4, y + .1], [s * 1.5, y + .13]); return p; };
  add(casing, slab(poly([[1.27, 3.3], [2.3, 3.22], [2.3, 3.5], [1.5, 3.6], ...fins(1, 3.68, 4.3), [1.5, 4.5], [1.27, 4.5]]), DEP, 0, .018), metal, { part: 'fins' });
  add(casing, slab(poly([[1.27, 2.65], [2.3, 2.54], [2.3, 2.26], [1.5, 2.18], ...fins(1, 1.42, 2.05).reverse(), [1.5, 1.2], [1.27, 1.1]].reverse()), DEP, 0, .018), metal, { part: 'fins' });
  add(casing, slab(poly([[-1.27, 2.95], [-1.5, 2.97], [-1.78, 2.88], [-1.98, 2.6], [-2.02, 1.9], [-1.95, 1.2], ...arc(1.55, 162, 180, 5), [-2.62, 0], [-2.62, .3], [-2.15, .46], [-2.25, 1.2], [-2.28, 2.6], [-2.05, 3.12], [-1.5, 3.28], ...fins(-1, 3.4, 4.3), [-1.5, 4.5], [-1.27, 4.5]]), DEP, 0, .018), metal, { part: 'cylinder' });
  add(casing, slab(poly([[-1.27, 2.65], [-1.42, 2.65], [-1.6, 2.5], [-1.66, 1.9], [-1.6, 1.3], ...arc(1.55, 147, 138, 3), [-1.27, 1.12]]), DEP, 0, .018), metal, { part: 'cylinder' });
  // ปลอกสูบ เว้นช่องพอร์ตสองข้าง
  const win = .46, H = Math.PI / 2, liner = (a, b, l, r) => add(casing, cyl(1.15, b - a, 1.15, 48, true, H + (r ? win : 0), Math.PI - (r ? win : 0) - (l ? win : 0)), ds(0x868f9b, 'turned'), { at: [0, (a + b) / 2, 0], part: 'cylinder', hull: false });
  liner(1.04, 2.65); liner(2.65, 2.95, 1, 1); liner(2.95, 3.3, 0, 1); liner(3.3, 4.5);
  for (const [s, a, b] of [[1, 1.06, 2.65], [1, 3.3, 4.5], [-1, 1.06, 2.65], [-1, 2.95, 4.5]]) add(casing, box(.13, b - a, .3), iron, { at: [s * 1.212, (a + b) / 2, -.135], part: 'cylinder' });
  // ช่องถ่ายไอดี (ทรานสเฟอร์พอร์ต)
  add(casing, slab(poly([[-1.16, 2.65], [-1.42, 2.65], [-1.6, 2.5], [-1.66, 1.9], [-1.6, 1.3], [-1.3, .84], [-1.47, .48], [-1.95, 1.2], [-2.02, 1.9], [-1.98, 2.6], [-1.78, 2.88], [-1.5, 2.97], [-1.16, 2.95]]), .06, -.42, 0), ds(0x7fb4dd, 'cast'), { part: 'transfer' });

  // ห้องข้อเหวี่ยงปิดสนิท
  add(casing, slab(poly([...arc(1.55, 42, -159, 40), [-2.62, -.56], [-2.62, -.86], ...arc(1.86, -153, 40, 40)]), DEP), metal, { part: 'case' });
  add(casing, slab(disc(1.7), .12, -DEP + .02), deep, { part: 'case' });
  many(casing, box(.1, .9, .14), deep, [20, 65, 115, 160, 215, 270, 325].map(a => [1.15 * Math.cos(a * D), 1.15 * Math.sin(a * D), -1.58, 0, 0, (a - 90) * D]), { part: 'case', hull: false });
  const lugs = [[1.95, .5], [1.75, -1], [0, -2], [-1.45, -1.42]];
  many(casing, cyl(.19, DEP - .02), alu, lugs.map(([x, y]) => [x, y, -DEP / 2 - .012, H]), { part: 'case' }); boltHoles(casing, lugs);
  add(casing, ring(.86, .62, .5), alu, { at: [0, 0, -1.4], part: 'case' }); bearing(casing, [0, 0, -1.16]);
  add(casing, ring(.42, .33, .12), mat(0xb5402f, 'rubber'), { at: [0, 0, -.95], part: 'seal' });

  // ฝาสูบครีบตั้ง ห้องเผาไหม้ทรงโดม
  const top = []; for (let i = 5; i >= -5; i--) { const x = i * .4; if (Math.abs(i) < 1) top.push([.3, 5.6], [-.3, 5.6]); else top.push([x + .075, 5.08], [x + .06, 6 - Math.abs(i) * .07], [x - .06, 6 - Math.abs(i) * .07], [x - .075, 5.08]); }
  const dome = [[-1.15, 4.53], [-.92, 4.62], [-.58, 4.84], [-.22, 4.95], [.22, 4.95], [.58, 4.84], [.92, 4.62], [1.15, 4.53]];
  add(casing, slab(poly([...dome, [2.35, 4.53], [2.35, 4.86], ...top, [-2.35, 4.86], [-2.35, 4.53]]), DEP, 0, .018), metal, { part: 'head' });
  for (const s of [-1, 1]) add(casing, box(1.1, .05, DEP), gasket, { at: [s * 1.72, 4.515, -DEP / 2 + .02], part: 'gasket' });
  add(casing, slab(poly(dome), .1, -1.1), inner, { part: 'head', hull: false });
  bolts(casing, [-1, 1].flatMap(s => [-.35, -1.35].map(z => [s * 2.2, 4.86, z])), .1, { part: 'head' });
  const plug = group(root, { part: 'plug' }); makePlug(plug, { at: [0, 4.72, .02] });
  add(plug, tube(curve([[0, 8, 0], [0, 8.35, -.1], [.8, 8.6, -.6], [2.2, 8.5, -1.2]]), .09), mat(0x25282f, 'gloss'));
  const spark = glow(0xfff2a0); spark.position.set(0, 4.72, .3); root.add(spark);

  // ทางไอดี: ชุดลิ้นรีด ยางต่อ คาร์บูเรเตอร์ และกรองฟองน้ำ
  add(root, trough([[-1.5, Y], [-3, Y], [-4.3, Y]], .27, .07), [ds(0x8fbbe0, 'cast'), ds(0xb4bcc5, 'cast'), ds(0xdfe5ea, 'cut')], { part: 'inpipe' });
  jacket(root, -2.64, -2.82, .34, .56, ds(0xc3cad1, 'cut'), 'inpipe', Y);
  jacket(root, -2.8, -3.15, .34, .45, ds(0x2a2d33, 'rubber'), 'inpipe', Y);
  const reed = group(root, { at: [-2.45, Y, 0], part: 'reed' }), leaf = mat(0xf08a24, 'gloss');
  add(reed, box(.12, .5, .5, .02), mat(0x2f343d), { at: [-.03, 0, -.27] });
  const leaves = [1, -1].map(s => { const g = group(reed, { at: [.03, s * .22, 0] }); add(g, box(.62, .03, .48, .008), leaf, { at: [.31, 0, -.27] }); many(g, cyl(.03, .02), steel, [[.05, s * .02, -.14], [.05, s * .02, -.4]], { hull: false }); return [g, s]; });
  const cb = group(root, { part: 'carb' });
  add(cb, trough([[-3.12, Y], [-3.3, Y], [-3.6, Y], [-3.9, Y], [-4.15, Y]], [.27, .22, .19, .23, .27], .2), [ds(0x8fbbe0, 'cast'), ds(0xc9ced4, 'cast'), ds(0xe1e5ea, 'cut')]);
  add(cb, trough([[-3.62, .16], [-3.62, .7], [-3.62, 1.3]].map(([x, y]) => [x, y]), .25, .07), both(ds(0xc9ced4, 'cast')));
  add(cb, cyl(.33, .16), mat(0x23272f), { at: [-3.62, 1.36, 0] });
  const slide = add(cb, cyl(.23, .72), brass, { at: [-3.62, .3, -.02] });
  add(cb, box(1, .1, .9), mat(0xc9ced4, 'cast'), { at: [-3.62, -.72, -.45] });
  add(cb, box(.92, .7, .8, .1), clear(0xe7b54a, .5), { at: [-3.62, -1.12, -.45], hull: true });
  add(cb, box(.5, .22, .5, .05), mat(0xf4f1ea), { at: [-3.72, -.98, -.42] }); add(cb, cyl(.05, .5), brass, { at: [-3.62, -.72, 0] });
  const foam = mat(0x3b6fb6, 'rubber', { side: THREE.DoubleSide });
  add(root, trough([[-4.2, Y], [-4.4, Y], [-5, Y], [-5.5, Y]], [.36, .62, .58, .42], .16), [ds(0x9fc3ea, 'rubber'), foam, ds(0x2f588f, 'rubber')], { part: 'filter' });
  add(root, box(.12, .9, .42), foam, { at: [-5.52, Y, -.25], part: 'filter' });

  // ท่อไอเสียทรงพอง: ปลายบาน ท้องกว้าง ปลายสอบ
  const u = [.74, -.672], from = [3.8, 1.9], cone = [[0, .33], [.6, .38], [1.2, .56], [1.9, .8], [2.6, .84], [3.2, .8], [3.8, .5], [4.2, .22], [4.5, .17], [5.4, .17]];
  const exPts = [[1.18, 2.97], [1.7, 2.93], [2.3, 2.88], [2.85, 2.73], [3.35, 2.36], ...cone.map(([s]) => [from[0] + u[0] * s, from[1] + u[1] * s])];
  add(root, trough(exPts, [.3, .3, .31, .32, .33, ...cone.map(c => c[1])], .06), [ds(0xc25a49, 'cast'), ds(0xb1a79f, 'oiled'), ds(0xded6d0, 'cut')], { part: 'expipe' });
  add(root, trough([[2.32, 2.88], [2.4, 2.86], [2.5, 2.84]], .37, .26), both(ds(0xb9b0a8, 'cut')), { part: 'expipe' });
  bolts(root, [[2.52, 3.32, -.2, 0, 0, -H], [2.5, 2.36, -.2, 0, 0, -H]], .08, { part: 'expipe', mat: brass });

  const piston = makePiston(root, { rings: [.33, .17], skirt: SKIRT }), rod = makeRod(root), crank = makeCrank(root, { disc: 1.25, fly: false });
  const gas = makeGas(root), low = makeGas(root, 1.1, .7, -.35), base = add(root, slab(disc(1.52), .2, -.72, 0), low.m); base.raycast = () => {};
  add(root, slab(poly([[-1.13, 4.5], [1.13, 4.5], ...dome.slice(1, -1).reverse()]), .9, -.12, 0), gas.m).raycast = () => {};

  const inWay = even([[-6, Y], [-2.2, Y], [-1.5, Y], [-1.2, -.6], [-.6, -1.35], [.6, -1.35], [1.25, -.5]]), trWay = even([[-1, .3], [-1.45, .75], [-1.78, 1.3], [-1.84, 2], [-1.75, 2.55], [-1.5, 2.8], [-1.1, 2.84], [-.5, 3.1], [-.35, 3.8], [0, 4.4], [.4, 3.8]]);
  const exWay = even([[-.2, 3.4], [.7, 3.1], ...exPts]), back = even([[-1.3, Y], [-6.2, Y]]);
  const inD = dots(root, 14, .09, 0x1c6fc0), trD = dots(root, 12, .09, 0x1c6fc0), exD = dots(root, 20, .1, 0xa32d20);
  // ลูกสูบร้อนจัดเมื่อขาดน้ำมันหล่อลื่น
  const heat = clear(0xff5a1f, 0), hot = add(root, slab(poly([[-1.12, .5], [1.12, .5], [1.12, -SKIRT], [.94, -SKIRT], [.9, -.1], [-.9, -.1], [-.94, -SKIRT], [-1.12, -SKIRT]]), .02, .07, 0), heat); hot.raycast = () => {};
  let flow = 0;
  return {
    update(dt) {
      const deg = st.deg, y = pose(deg, { piston, rod, crank }), d = deg % 360, fire = st.fault !== 'reed', ex = exOpen(d), tr = trOpen(d), rd = reedOpen(d);
      if (st.playing) flow += dt * (.35 + st.rpm / 9000);
      const burn = d < 180 && ex === 0, k = d < 180 ? clamp(d / 94) : clamp((d - 266) / 94);
      if (burn) gasTone(gas.m.color, 2, k, fire); else if (tr > 0) gasTone(gas.m.color, 0, 0); else if (ex > 0 && d < 180) gasTone(gas.m.color, 3, .2, fire); else gasTone(gas.m.color, 1, k);
      gas.m.opacity = burn && fire ? .85 : .6; gas.fit(y + .5, 4.5);
      low.fit(1, Math.max(y - SKIRT, 1.02)); gasTone(low.m.color, 1, clamp((3.9 - y) / 1.8) * (1 - tr * .7)); low.m.opacity = fire ? .5 : .22;
      const bent = fire ? rd : Math.max(rd, .85);
      leaves.forEach(([g, s]) => g.rotation.z = -s * mix(.33, .02, bent));
      slide.position.y = mix(.2, .6, clamp((st.rpm - 800) / 8000));
      spark.scale.setScalar(.01 + clamp(1 - Math.min(Math.abs(d - 356), d + 4) / 14) * 2.6);
      const leak = !fire && d > 20 && d < 180;
      inD.set(i => { const q = i / 14 + flow; return leak ? [...on(back, q).slice(0, 2), -.1, .8] : [...on(inWay, q).slice(0, 2), -.1, clamp(rd * 3)]; });
      trD.set(i => [...on(trWay, i / 12 + flow * 1.4).slice(0, 2), -.1, fire ? clamp(tr * 2) : clamp(tr * 2) * (i % 3 === 0 ? 1 : 0)]);
      exD.set(i => [...on(exWay, i / 20 + flow).slice(0, 2), -.12, clamp(ex * 3)]);
      heat.opacity = st.fault === 'oil' ? .45 + .25 * Math.sin(flow * 9) : 0; hot.position.y = y;
    }
  };
}

const ports = (() => {
  const row = (x, name, a, b, c) => `<g transform="translate(${x} 0)"><rect x="8" y="14" width="86" height="92" fill="#f7f2e6" stroke="#1b2233" stroke-width="2.5"/><path d="M94 52h26v18H94" fill="${b ? '#e59184' : '#ded6c6'}" stroke="#1b2233" stroke-width="2"/><path d="M8 60H-10v16H8" fill="${c ? '#9fd0f2' : '#ded6c6'}" stroke="#1b2233" stroke-width="2"/><rect x="10" y="${a}" width="82" height="${104 - a}" fill="#c3ccd6" stroke="#1b2233" stroke-width="2"/>${b ? '<path d="M98 61h15m-5-5l5 5-5 5" fill="none" stroke="#1b2233" stroke-width="2.2"/>' : ''}${c ? '<path d="M-8 68H5m-5-5l5 5-5 5" fill="none" stroke="#1b2233" stroke-width="2.2"/>' : ''}<text x="52" y="128" text-anchor="middle" font-size="13" font-weight="600">${name}</text></g>`;
  return `<svg viewBox="0 0 470 138" role="img" aria-label="ลูกสูบปิดและเปิดพอร์ต">${row(20, 'ปิดทั้งสอง', 30, 0, 0)}${row(180, 'ไอเสียเปิดก่อน', 59, 1, 0)}${row(340, 'เปิดทั้งสอง', 76, 1, 1)}</svg>`;
})();

export default {
  id: 'two-stroke', title: 'เครื่องยนต์ 2 จังหวะ', en: 'Two-stroke engine',
  view: { from: [3, 4, 25], at: [.95, 3, 0], size: [15.4, 11.6], turn: 65 },
  state: { deg: 30, rpm: 1500, fault: 'none', ratio: '40', litre: 4, loop: null },
  build,
  tick: turn(360),
  live: st => { const [a, b] = phase(st.deg); return `<b>${a}</b><span>${b} · ${Math.round(st.deg % 360)}°</span>`; },
  parts: [
    { id: 'piston', key: 1, name: 'ลูกสูบ', en: 'Piston', at: [.7, -.4, .1], text: 'นอกจากรับแรงระเบิดแล้ว ผนังข้างลูกสูบยังทำหน้าที่เปิดปิดพอร์ตแทนวาล์ว จึงมีชายยาวกว่าเครื่อง 4 จังหวะ' },
    { id: 'rings', name: 'แหวนลูกสูบ', en: 'Piston rings', text: 'มักมี 1–2 เส้น ไม่มีแหวนกวาดน้ำมัน เพราะน้ำมันหล่อลื่นปนมากับเชื้อเพลิง' },
    { id: 'transfer', key: 1, name: 'พอร์ตถ่ายไอดี', en: 'Transfer port', at: [-1.84, 1.9, 0], text: 'ช่องจากห้องข้อเหวี่ยงขึ้นไปกระบอกสูบ ไอดีที่ถูกอัดไว้ด้านล่างพุ่งขึ้นทางนี้' },
    { id: 'expipe', key: 1, name: 'ท่อไอเสียทรงพอง', short: 'ท่อไอเสีย', en: 'Expansion chamber', at: [5.6, .3, 0], text: 'รูปทรงพองทำให้คลื่นความดันสะท้อนกลับมาที่พอร์ตไอเสีย ช่วยดันไอดีที่กำลังจะหลุดออกให้กลับเข้ากระบอกสูบ' },
    { id: 'reed', key: 1, name: 'ลิ้นรีด', en: 'Reed valve', at: [.3, .1, 0], text: 'แผ่นบางยืดหยุ่น ยอมให้ไอดีเข้าห้องข้อเหวี่ยงทางเดียว ไม่ให้ไหลย้อนกลับ' },
    { id: 'carb', key: 1, name: 'คาร์บูเรเตอร์', en: 'Carburettor', at: [-3.62, .9, .1], text: 'ผสมน้ำมันกับอากาศ คันเร่งดึงลูกเร่งทองเหลืองขึ้น อากาศและน้ำมันจึงเข้าได้มากขึ้น' },
    { id: 'filter', key: 1, name: 'กรองอากาศ', en: 'Air filter', at: [-5, .3, 0], text: 'ฟองน้ำชุบน้ำมันบาง ๆ ดักฝุ่นก่อนเข้าคาร์บูเรเตอร์' },
    { id: 'inpipe', name: 'ท่อไอดี', en: 'Intake manifold', text: 'ทางเดินส่วนผสมจากคาร์บูเรเตอร์ไปยังลิ้นรีด' },
    { id: 'case', key: 1, name: 'ห้องข้อเหวี่ยง', en: 'Crankcase', at: [1.45, -1, 0], text: 'ต้องปิดสนิท เพราะใช้เป็นปั๊มดูดและอัดไอดีก่อนส่งขึ้นกระบอกสูบ' },
    { id: 'seal', name: 'ซีลข้อเหวี่ยง', en: 'Crank seal', text: 'ยางกันรั่วรอบเพลา ถ้าขาดอากาศจะรั่วเข้า ส่วนผสมบางลงและเครื่องร้อนจัด' },
    { id: 'crank', key: 1, name: 'เพลาข้อเหวี่ยง', en: 'Crankshaft', at: [.5, -.8, -.2], text: 'ล้อกลมเต็มวงกินที่ในห้องข้อเหวี่ยง ทำให้อัดไอดีได้แรงขึ้น และทำหน้าที่ล้อช่วยแรงไปในตัว' },
    { id: 'rod', name: 'ก้านสูบ', en: 'Connecting rod', text: 'เชื่อมลูกสูบกับเพลาข้อเหวี่ยง' },
    { id: 'pin', name: 'สลักลูกสูบ', en: 'Piston pin', text: 'ยึดลูกสูบกับก้านสูบ' },
    { id: 'bearing', name: 'แบริ่งเพลาข้อเหวี่ยง', en: 'Main bearing', text: 'ลูกปืนรองเพลา ได้น้ำมันหล่อลื่นจากละอองน้ำมัน 2T ในไอดี' },
    { id: 'plug', key: 1, name: 'หัวเทียน', en: 'Spark plug', at: [0, 7.2, .2], text: 'จุดประกายทุกครั้งที่ลูกสูบขึ้นถึงด้านบน คือทุกรอบของเพลา' },
    { id: 'head', name: 'ฝาสูบ', en: 'Cylinder head', text: 'ไม่มีวาล์วและเพลาลูกเบี้ยว จึงเบาและมีชิ้นส่วนน้อย' },
    { id: 'gasket', name: 'ปะเก็นฝาสูบ', en: 'Head gasket', text: 'กันแรงดันจากการเผาไหม้รั่วระหว่างฝาสูบกับกระบอกสูบ' },
    { id: 'cylinder', name: 'กระบอกสูบ', en: 'Cylinder', text: 'ผนังเจาะช่องพอร์ตไว้ที่ความสูงต่างกัน ช่องไอเสียอยู่สูงกว่าจึงเปิดก่อน' },
    { id: 'fins', key: 1, name: 'ครีบระบายความร้อน', en: 'Cooling fins', at: [2.2, 4, 0], text: 'ระเบิดทุกรอบจึงร้อนเร็ว ต้องมีครีบช่วยระบายความร้อน' }
  ],
  overview: `<p class="lead">เครื่องยนต์ 2 จังหวะทำงานครบรอบใน 2 ช่วงชัก เพลาหมุน 1 รอบก็ระเบิด 1 ครั้ง</p>
  <p>ไม่มีวาล์วและเพลาลูกเบี้ยว ใช้<b>ลูกสูบเลื่อนเปิดปิดช่องบนผนังกระบอกสูบ</b>แทน และใช้ห้องข้อเหวี่ยงด้านล่างเป็นปั๊มส่งไอดีขึ้นไป พบในเครื่องตัดหญ้า เลื่อยยนต์ และรถจักรยานยนต์รุ่นเก่า</p>
  <figure><figcaption>ลูกสูบทำหน้าที่แทนวาล์ว</figcaption>${ports}<p class="legend"><i style="--k:#9fd0f2"></i>พอร์ตไอดี <i style="--k:#e59184"></i>พอร์ตไอเสีย</p></figure>
  <h3>เทียบกับ 4 จังหวะ</h3>
  <table><thead><tr><th></th><th>2 จังหวะ</th><th>4 จังหวะ</th></tr></thead><tbody>
  <tr><td>ระเบิด 1 ครั้งต่อ</td><td>1 รอบ</td><td>2 รอบ</td></tr><tr><td>เปิดปิดทางไอดี</td><td>ลูกสูบ</td><td>วาล์ว</td></tr>
  <tr><td>น้ำมันหล่อลื่น</td><td>ผสมในเชื้อเพลิง</td><td>แยกในอ่าง</td></tr><tr><td>น้ำหนัก</td><td>เบา</td><td>หนักกว่า</td></tr><tr><td>ควันและมลพิษ</td><td>มากกว่า</td><td>น้อยกว่า</td></tr></tbody></table>
  <p class="note">ช่วงที่พอร์ตเปิดพร้อมกัน ไอดีบางส่วนหลุดออกไปกับไอเสีย จึงกินน้ำมันและมีมลพิษมากกว่า นี่คือเหตุผลหลักที่รถรุ่นใหม่เลิกใช้</p>`,
  steps: [
    { title: 'อัด และดูดเข้าห้องข้อเหวี่ยง', text: 'ลูกสูบเลื่อนขึ้น ด้านบนอัดส่วนผสม พร้อมกันนั้นด้านล่างความดันลดลง ลิ้นรีดเปิดให้ไอดีใหม่เข้าห้องข้อเหวี่ยง', set: { loop: [266, 352], deg: 266, fault: 'none' }, focus: 'reed' },
    { title: 'ระเบิด', text: 'หัวเทียนจุดประกายใกล้ศูนย์ตายบน แก๊สร้อนดันลูกสูบลง ด้านล่างลิ้นรีดปิด ไอดีในห้องข้อเหวี่ยงเริ่มถูกอัด', set: { loop: [350, 454], deg: 350, fault: 'none' }, focus: 'plug' },
    { title: 'พอร์ตไอเสียเปิด', text: 'ขอบบนลูกสูบเลื่อนพ้นพอร์ตไอเสียก่อน เพราะช่องนี้อยู่สูงกว่า ไอเสียแรงดันสูงพุ่งออกไป', set: { loop: [448, 482], deg: 448, fault: 'none' }, focus: 'expipe' },
    { title: 'ไอดีไล่ไอเสีย', text: 'ลูกสูบลงต่ำอีก พอร์ตถ่ายไอดีเปิด ไอดีที่ถูกอัดไว้ด้านล่างพุ่งขึ้นมาเติมและไล่ไอเสียที่เหลือ แล้วเริ่มรอบใหม่', set: { loop: [480, 600], deg: 480, fault: 'none' }, focus: 'transfer' }
  ],
  leaveSteps: { loop: null },
  controls: [
    { type: 'range', key: 'rpm', label: 'ความเร็วรอบ', min: 500, max: 9000, step: 100, fmt: v => v.toLocaleString() + ' รอบ/นาที' },
    { type: 'range', key: 'deg', label: 'หมุนเพลาด้วยมือ', min: 0, max: 359, step: 1, fmt: v => Math.round(v % 360) + '°', pause: true },
    { type: 'range', key: 'litre', label: 'น้ำมันเบนซินที่จะผสม', min: 1, max: 10, step: .5, fmt: v => v + ' ลิตร' },
    { type: 'seg', key: 'ratio', label: 'อัตราส่วน เบนซิน : น้ำมัน 2T', options: [['25', '25 : 1'], ['40', '40 : 1'], ['50', '50 : 1']] },
    { type: 'seg', key: 'fault', label: 'จำลองอาการเสีย', options: [['none', 'ปกติ'], ['reed', 'ลิ้นรีดแตก'], ['oil', 'ไม่ผสมน้ำมัน 2T']] }
  ],
  readout: st => ({
    big: [Math.round(oilMl(st.litre, +st.ratio)).toLocaleString(), 'มิลลิลิตร น้ำมัน 2T ที่ต้องเติม'],
    rows: [['คิดจาก', `${st.litre} × 1,000 ÷ ${st.ratio}`], ['ระเบิดต่อวินาที', (st.rpm / 60).toFixed(1) + ' ครั้ง'], ['ถ้าเป็นเครื่อง 4 จังหวะ', (st.rpm / 120).toFixed(1) + ' ครั้ง']],
    note: FAULTS[st.fault] || 'ใช้อัตราส่วนตามคู่มือของเครื่องนั้นเสมอ น้ำมัน 2T น้อยไปลูกสูบติด มากไปควันขาวและหัวเทียนบอด',
    warn: st.fault !== 'none'
  }),
  quiz: [
    { q: 'เครื่อง 2 จังหวะ เพลาหมุนกี่รอบจึงระเบิด 1 ครั้ง', c: ['ครึ่งรอบ', '1 รอบ', '2 รอบ', '4 รอบ'], a: 1, why: 'ขึ้นหนึ่งครั้ง ลงหนึ่งครั้ง เท่ากับ 1 รอบ แล้วระเบิดใหม่' },
    { q: 'ส่วนใดเปิดปิดพอร์ตไอเสีย', c: ['เพลาลูกเบี้ยว', 'ลิ้นรีด', 'ลูกสูบ', 'หัวเทียน'], a: 2, why: 'ลูกสูบเลื่อนผ่านช่องบนผนังกระบอกสูบ จึงเปิดปิดช่องไปในตัว' },
    { q: 'ทำไมพอร์ตไอเสียต้องเปิดก่อนพอร์ตถ่ายไอดี', c: ['ให้ไอเสียแรงดันสูงออกไปก่อน', 'ให้หัวเทียนเย็นลง', 'ให้น้ำมัน 2T ไหลออก', 'ให้เพลาหมุนกลับทาง'], a: 0, why: 'ถ้าไอดีเปิดก่อน ไอเสียที่แรงดันสูงกว่าจะดันย้อนลงห้องข้อเหวี่ยง' },
    { q: 'ผสมน้ำมัน 5 ลิตร ที่อัตราส่วน 25 : 1 ใช้น้ำมัน 2T เท่าไร', c: ['25 มล.', '125 มล.', '200 มล.', '250 มล.'], a: 2, why: '5 × 1,000 ÷ 25 = 200 มิลลิลิตร' },
    { q: 'ถ้าลืมผสมน้ำมัน 2T จะเกิดอะไรขึ้น', c: ['เครื่องแรงขึ้น', 'ลูกสูบเสียดสีแห้งจนติด', 'ลิ้นรีดไม่เปิด', 'ไอเสียเย็นลง'], a: 1, why: 'เครื่องแบบนี้ได้น้ำมันหล่อลื่นจากน้ำมันที่ผสมในเชื้อเพลิงเท่านั้น' }
  ]
};
