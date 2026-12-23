import { THREE, D, add, many, group, mat, clear, box, cyl, poly, slab, lathe, trough, tube, curve, bolts, dots, glow, paint, clamp, mix } from '../kit.js';
import { R, L, pinY, bump, strokeOf, STROKES, both, ds, slabGear, metals, jacket as wrap, makePiston, makeRod, makeCrank, makeValve, makePlug, makeBlock, makeHead, makeCover, makeChain, pose, turn, gasTone, along as at, A, SX, SY, STEM, W, IN, EX } from './engine-kit.js';
export { R, L, pinY, strokeOf, STROKES };

export const LIFT = .38, IN_MID = 100, EX_MID = 620, HALF = 110;
export const intake = deg => bump(deg, IN_MID, HALF);
export const exhaust = deg => bump(deg, EX_MID, HALF);
const FAULTS = {
  none: '',
  spark: '<b>หัวเทียนไม่จุดประกาย</b> ส่วนผสมถูกอัดแล้วแต่ไม่เผาไหม้ จังหวะระเบิดจึงไม่มีแรงดัน เครื่องสตาร์ตไม่ติด และมีไอน้ำมันดิบออกทางท่อไอเสีย',
  intake: '<b>วาล์วไอดีไม่เปิด</b> อากาศกับเชื้อเพลิงเข้ากระบอกสูบไม่ได้ ถึงหัวเทียนจุดประกายก็ไม่มีอะไรให้เผาไหม้ เครื่องจึงไม่มีกำลัง'
};

/* ---------- โมเดล ---------- */
function build(root, st) {
  const { steel, forged, rubber, brass } = metals(), casing = group(root);
  const jacket = (...a) => wrap(root, ...a);

  makeBlock(casing); makeHead(casing); makeCover(casing);

  // ท่อไอดี: หน้าแปลน ยางต่อท่อพร้อมเข็มขัดรัด เรือนลิ้นเร่ง
  const inPath = IN.path;
  add(root, trough(inPath, W, .07), [mat(0x8fbbe0, 'cast', { side: THREE.DoubleSide }), mat(0xb4bcc5, 'cast', { side: THREE.DoubleSide }), mat(0xdfe5ea, 'cut', { side: THREE.DoubleSide })], { part: 'inpipe' });
  jacket(-2.32, -2.5, W + .07, .62, ds(0xc3cad1, 'cut'), 'inpipe');
  bolts(root, [[-2.52, 6.24, -.25, 0, 0, Math.PI / 2], [-2.52, 5.26, -.25, 0, 0, Math.PI / 2]], .085, { part: 'inpipe' });
  jacket(-3.22, -4.12, W + .07, .56, ds(0xb9c0c8, 'cast'), 'throttle');
  jacket(-4.05, -4.5, W + .07, .53, ds(0x2a2d33, 'rubber'), 'inpipe');
  for (const x of [-4.2, -4.4]) jacket(x, x - .09, .53, .57, ds(0xd6dbe0, 'steel'), 'inpipe');
  const plate = group(root, { at: [-3.68, 5.75, -.02], part: 'throttle' });
  add(plate, cyl(.325, .035, .325, 36, false, Math.PI / 2, Math.PI), brass, { rot: [0, 0, Math.PI / 2] });
  add(plate, cyl(.05, 1), steel, { at: [0, 0, -.42], rot: [Math.PI / 2, 0, 0] });
  many(plate, cyl(.035, .05), steel, [[.03, 0, -.12, 0, 0, Math.PI / 2], [.03, 0, -.24, 0, 0, Math.PI / 2]], { hull: false });

  // กรองอากาศ: กล่องพลาสติกผ่าครึ่ง ไส้กรองกระดาษจีบ
  const af = group(root, { part: 'filter' }), shellM = mat(0x2b3039, 'powder'), afw = (x, y, w, h) => add(af, box(w, h, 1.25, .04), shellM, { at: [x, y, -.6] });
  afw(-5.4, 7.02, 2, .12); afw(-5.4, 4.48, 2, .12); afw(-6.36, 6.62, .12, .8); afw(-6.36, 4.88, .12, .8); afw(-4.46, 6.6, .12, .84); afw(-4.46, 4.9, .12, .84);
  add(af, box(2, 2.6, .1), mat(0x3a404a, 'powder'), { at: [-5.4, 5.75, -1.2] });
  const zig = [], N0 = 26;
  for (let i = 0; i <= N0; i++) zig.push([i % 2 ? -5.08 : -5.72, mix(4.68, 6.82, i / N0)]);
  add(af, slab(poly([...zig.map(([x, y]) => [x - .022, y + .02]), ...zig.reverse().map(([x, y]) => [x + .022, y - .02])]), 1.05, -.03, 0), mat(0xf0dcae, 'paper'));
  for (const y of [4.62, 6.88]) add(af, box(.86, .13, 1.1), mat(0xd9541e, 'rubber'), { at: [-5.4, y, -.6] });
  many(af, box(.3, .1, .16), steel, [[-5.9, 7.12, -.3], [-4.9, 7.12, -.3], [-5.9, 7.12, -1], [-4.9, 7.12, -1]]);
  add(af, trough([[-6.32, 5.75], [-6.6, 5.75], [-6.95, 5.75]], .42, .07), both(ds(0x2b3039, 'powder')));

  // หัวฉีด + รางน้ำมัน + ละอองที่ฉีด
  const inj = group(root, { at: [-2.95, 6.35, 0], rot: [0, 0, 35 * D], part: 'injector' });
  add(inj, lathe([[0, -.42], [.055, -.42], [.065, -.2], [.1, -.2], [.1, 0], [.15, .02], [.15, .3], [.11, .34], [.11, .48], [0, .48]]), steel);
  add(inj, cyl(.165, .26), mat(0x1f6fd0, 'plastic'), { at: [0, .18, 0] });
  add(inj, box(.3, .2, .2), mat(0x1f6fd0, 'plastic'), { at: [-.24, .22, 0], rot: [0, 0, .5] });
  many(inj, new THREE.TorusGeometry(.1, .03, 8, 24), rubber, [[0, -.1, 0, Math.PI / 2], [0, .42, 0, Math.PI / 2]], { hull: false });
  add(inj, cyl(.17, 1.3), steel, { at: [0, .64, -.4], rot: [Math.PI / 2, 0, 0] });
  add(inj, tube(curve([[0, .64, -1], [-.1, 1, -1.3], [-.9, 1.7, -1.5]]), .085), rubber);
  const mist = add(inj, new THREE.ConeGeometry(.24, .62, 24, 1, true), clear(0x4ea3ee, .4, { side: THREE.DoubleSide }), { at: [0, -.72, 0] });

  // ท่อไอเสีย: หน้าแปลน แนวเชื่อม หม้อพักแบ่งห้อง
  const bend = Array.from({ length: 13 }, (_, i) => { const a = (90 - i * 7.5) * D; return [2.75 + Math.cos(a) * 1.05, 4.7 + Math.sin(a) * 1.05]; });
  const bend2 = Array.from({ length: 13 }, (_, i) => { const a = (180 + i * 7.5) * D; return [4.7 + Math.cos(a) * .9, .1 + Math.sin(a) * .9]; });
  const exPath = [...EX.path, ...bend, [3.8, 3], [3.8, 1.4], ...bend2, [5.2, -.8]];
  add(root, trough(exPath, W, .07), [ds(0xc25a49, 'cast'), ds(0xa79a92, 'oiled'), ds(0xded6d0, 'cut')], { part: 'expipe' });
  jacket(2.32, 2.5, W + .07, .64, ds(0xb9b0a8, 'cut'), 'expipe');
  bolts(root, [[2.52, 6.26, -.25, 0, 0, -Math.PI / 2], [2.52, 5.24, -.25, 0, 0, -Math.PI / 2]], .09, { part: 'expipe', mat: brass });
  for (const [x, y, a] of [[3.8, 4.55, 0], [3.8, .25, 0]]) add(root, new THREE.TorusGeometry(W + .08, .028, 8, 24, Math.PI), mat(0x8c7f86, 'oiled'), { at: [x, y, 0], rot: [-Math.PI / 2, 0, a], part: 'expipe' });
  const mf = group(root, { part: 'muffler' }), sheet = mat(0xb6bcc3, 'brushed'), mw = (x, y, w, h) => add(mf, box(w, h, .95, .03), sheet, { at: [x, y, -.46] });
  mw(6.35, .02, 2.7, .1); mw(6.35, -1.62, 2.7, .1); mw(5.04, -.17, .1, .4); mw(5.04, -1.43, .1, .4); mw(7.66, -.28, .1, .58); mw(7.66, -1.32, .1, .58);
  add(mf, box(2.7, 1.72, .08), mat(0x5a616b, 'brushed'), { at: [6.35, -.8, -.93] });
  const perf = paint(128, 256, (g, w, h) => { g.fillStyle = '#c9ced4'; g.fillRect(0, 0, w, h); g.fillStyle = '#23272e'; for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.arc(16 + x * 32, 16 + y * 32, 8, 0, 7); g.fill(); } }).tex;
  for (const [x, y] of [[5.9, -.42], [6.75, -1.18]]) add(mf, box(.07, 1, .84), mat(0xffffff, 'brushed', { map: perf }), { at: [x, y, -.45] });
  add(mf, trough([[7.62, -.8], [7.9, -.8], [8.3, -.8]], .24, .05), both(ds(0xd3d8dd, 'steel')));
  many(mf, box(.05, .06, 1), mat(0x8b929b, 'oiled'), [[5.2, .08, -.46], [7.5, .08, -.46], [5.2, -1.68, -.46], [7.5, -1.68, -.46]], { hull: false });
  add(mf, box(.3, .34, .08), sheet, { at: [6.35, .2, -.46] });

  const plug = group(root, { part: 'plug' });
  makePlug(plug, { at: [0, 4.8, .02] });
  add(plug, tube(curve([[0, 8.1, 0], [0, 8.5, -.1], [.8, 8.8, -.6], [2.2, 8.7, -1.2]]), .09), mat(0x25282f, 'gloss'));
  const spark = glow(0xfff2a0); spark.position.set(0, 4.8, .3); root.add(spark);

  const mkValve = (s, part, color) => makeValve(root, { x: s * SX, y: SY, tilt: -s * A, part, color, lift: LIFT, half: HALF, stem: STEM });
  const vi = mkValve(-1, 'invalve', 0x5f9fd8), ve = mkValve(1, 'exvalve', 0xc7604a);
  const piston = makePiston(root), rod = makeRod(root), crank = makeCrank(root);
  add(crank, slabGear(.27, 10), forged, { at: [0, 0, -1.4], part: 'chain' });

  // โซ่ราวลิ้น
  const cx = SX + Math.sin(A) * (STEM + .34), cy = SY + Math.cos(A) * (STEM + .34);
  const chain = makeChain(root, [[0, 0, .29], [-cx, cy, .56], [cx, cy, .56]], { z: -1.4 });

  // แก๊สในกระบอกสูบ
  const gasM = clear(0x8cc8f0, .62, { side: THREE.DoubleSide, roughness: .6 });
  const gas = add(root, slab(poly([[-1.13, -.5], [1.13, -.5], [1.13, .5], [-1.13, .5]]), 1, -.12, 0), gasM);
  add(root, slab(poly([[-1.13, 4.5], [1.13, 4.5], [.94, 4.66], [0, 5], [-.94, 4.66]]), .9, -.12, 0), gasM);
  gas.raycast = () => {};
  const airD = dots(root, 16, .1, 0x1c6fc0), exD = dots(root, 20, .1, 0xa32d20);
  // ลูกศรทิศลูกสูบ
  const arrowOn = mat(0xe02b20, 'gloss'), arrowOff = mat(0x5b6880, 'gloss');
  const arrow = add(root, slab(poly([[-.11, .35], [.11, .35], [.11, -.05], [.3, -.05], [0, -.4], [-.3, -.05], [-.11, -.05]]), .08, .3), arrowOn, { shadow: false });

  const inFlow = [[-6.6, 5.75], [-5.4, 5.75], ...[...inPath].reverse()], exFlow = [...exPath, [6, -1.2], [6.8, -.4], [7.4, -.8], [8.8, -.8]];
  let t = 0;
  return {
    objs: { casing },
    update(dt) {
      t += dt;
      const deg = st.deg, th = deg * D, y = pose(deg, { piston, rod, crank }), sIdx = strokeOf(deg), noIn = st.fault === 'intake', noFire = st.fault !== 'none';
      const li = noIn ? 0 : intake(deg) * LIFT, le = exhaust(deg) * LIFT;
      vi.set(li, deg - IN_MID); ve.set(le, deg - EX_MID);
      if (noIn) vi.c.rotation.z = Math.PI;
      vi.k.rotation.z = ve.k.rotation.z = -deg / 2 * D;
      chain(th * .29);
      plate.rotation.z = -mix(12, 82, clamp((st.rpm - 500) / 8500)) * D;
      casing.visible = st.casing !== 'hide';
      const top = y + .5, h = Math.max(4.5 - top, .02);
      gas.scale.y = h; gas.position.y = top + h / 2;
      const k = (deg % 180) / 180;
      gasTone(gasM.color, sIdx, k, !noFire);
      gasM.opacity = noIn ? .1 : sIdx === 2 && !noFire ? .85 : .62;
      const sp = st.fault === 'spark' ? 0 : clamp(1 - Math.abs(deg - 356) / 16);
      spark.scale.setScalar(.01 + sp * 2.6);
      const run = st.playing ? 1 : 0;
      st.flow = (st.flow || 0) + dt * run * (.35 + st.rpm / 9000);
      const fi = clamp(li * 5), fe = clamp(le * 5);
      airD.set(i => { const q = (i / 16 + st.flow) % 1; if (q < .85) return [...at(inFlow, q / .85), -.1, fi]; const u = (q - .85) / .15; return [-.62 + (i % 5) * .3 * u, mix(4.7, top + .1, u), -.1, fi]; });
      exD.set(i => [...at(exFlow, (i / 20 + st.flow) % 1), -.12, noIn ? 0 : fe]);
      exD.mesh.material.color.set(noFire ? 0x5f93b8 : 0xa32d20);
      mist.material.opacity = .42 * fi; mist.visible = fi > .01;
      const down = sIdx === 0 || sIdx === 2;
      arrow.position.set(0, y - .02, .25); arrow.rotation.z = down ? 0 : Math.PI;
      arrow.material = sIdx === 2 && !noFire ? arrowOn : arrowOff;
    }
  };
}

/* ---------- ภาพประกอบ ---------- */
function mini(i) {
  const top = [30, 62, 34, 62][i], bot = [62, 34, 66, 34][i], y = [48, 40, 46, 46][i], fill = ['#9fd0f2', '#4d93d6', '#ffb13b', '#e59184'][i], down = i % 2 === 0;
  const pinx = down ? 66 : 34;
  return `<g transform="translate(${i * 92 + 6} 0)"><rect x="18" y="16" width="44" height="66" rx="3" fill="#f7f2e6" stroke="#1b2233" stroke-width="2.5"/>
  <rect x="20" y="18" width="40" height="${y - 16}" fill="${fill}"/>
  <path d="M28 ${i === 0 ? 24 : 17}h10M42 ${i === 3 ? 24 : 17}h10" stroke="#1b2233" stroke-width="3.5"/>
  <path d="M33 ${i === 0 ? 24 : 17}V4M47 ${i === 3 ? 24 : 17}V4" stroke="${i === 0 ? '#2f7fd0' : '#1b2233'}" stroke-width="2"/>
  ${i === 2 ? '<path d="M40 14l-5 11h5l-3 10 10-13h-6l4-8z" fill="#e02b20" stroke="#fff" stroke-width="1"/>' : ''}
  <rect x="20" y="${y}" width="40" height="15" rx="2" fill="#c3ccd6" stroke="#1b2233" stroke-width="2"/>
  <path d="M40 ${y + 8}L${40 + (down ? 13 : -13)} 101" stroke="#1b2233" stroke-width="4"/><circle cx="40" cy="101" r="15" fill="none" stroke="#1b2233" stroke-width="2.5"/>
  <path d="M72 ${down ? 40 : 66}V${down ? 62 : 44}m-5 ${down ? -6 : 6}l5 ${down ? 6 : -6} 5 ${down ? -6 : 6}" fill="none" stroke="#c7352c" stroke-width="2.5"/>
  <text x="40" y="136" text-anchor="middle" font-size="14" font-weight="600">${i + 1} ${STROKES[i]}</text></g>`;
}

export default {
  id: 'four-stroke', title: 'เครื่องยนต์ 4 จังหวะ', en: 'Four-stroke engine',
  view: { from: [3.2, 3.6, 25], at: [.75, 3.1, 0], size: [15.9, 12], turn: 65 },
  state: { deg: 40, rpm: 1500, fault: 'none', casing: 'show', loop: null },
  build,
  tick: turn(720),
  live: st => `<b>จังหวะที่ ${strokeOf(st.deg) + 1}: ${STROKES[strokeOf(st.deg)]}</b><span>เพลาข้อเหวี่ยง ${Math.round(st.deg)}°</span>`,
  parts: [
    { id: 'piston', key: 1, name: 'ลูกสูบ', en: 'Piston', at: [.7, 0, .1], follow: 1, text: 'เลื่อนขึ้นลงในกระบอกสูบ รับแรงดันจากแก๊สร้อนแล้วส่งต่อให้ก้านสูบ' },
    { id: 'rings', name: 'แหวนลูกสูบ', en: 'Piston rings', text: 'กันแก๊สรั่วลงห้องข้อเหวี่ยง และกวาดน้ำมันเครื่องออกจากผนังกระบอกสูบ' },
    { id: 'pin', name: 'สลักลูกสูบ', en: 'Piston pin', text: 'ยึดลูกสูบกับก้านสูบ และให้ก้านสูบแกว่งได้' },
    { id: 'rod', key: 1, name: 'ก้านสูบ', en: 'Connecting rod', at: [0, 1.4, .1], text: 'เชื่อมลูกสูบกับเพลาข้อเหวี่ยง เปลี่ยนการขึ้นลงให้เป็นการหมุน' },
    { id: 'crank', key: 1, name: 'เพลาข้อเหวี่ยง', en: 'Crankshaft', at: [0, -.8, -.2], text: 'รับแรงจากก้านสูบมาเป็นแรงหมุน ตุ้มถ่วงช่วยพาให้หมุนผ่านจังหวะที่ไม่มีแรงระเบิด' },
    { id: 'bearing', name: 'แบริ่งเพลาข้อเหวี่ยง', en: 'Main bearing', text: 'ลูกปืนรองรับเพลาข้อเหวี่ยง ให้หมุนได้คล่องและรับแรงกดจากลูกสูบ' },
    { id: 'flywheel', name: 'ล้อช่วยแรง', en: 'Flywheel', text: 'ล้อหนักที่ปลายเพลาข้อเหวี่ยง เก็บแรงหมุนไว้พาเครื่องผ่านจังหวะดูด อัด และคาย' },
    { id: 'invalve', key: 1, name: 'วาล์วไอดี', en: 'Intake valve', at: [0, 1, .1], text: 'เปิดให้อากาศกับเชื้อเพลิงเข้ากระบอกสูบในจังหวะดูด' },
    { id: 'exvalve', key: 1, name: 'วาล์วไอเสีย', en: 'Exhaust valve', at: [0, 1, .1], text: 'เปิดให้แก๊สที่เผาไหม้แล้วออกไปในจังหวะคาย' },
    { id: 'spring', name: 'สปริงวาล์ว', en: 'Valve spring', text: 'ดันวาล์วให้ปิดสนิทเมื่อลูกเบี้ยวหมุนพ้นไป' },
    { id: 'cam', key: 1, name: 'เพลาลูกเบี้ยว', en: 'Camshaft', at: [0, .1, .3], text: 'ลูกเบี้ยวกดวาล์วให้เปิดตามเวลา หมุน 1 รอบต่อเพลาข้อเหวี่ยง 2 รอบ' },
    { id: 'chain', name: 'โซ่ราวลิ้น', en: 'Timing chain', text: 'พาเพลาลูกเบี้ยวให้หมุนตรงจังหวะกับเพลาข้อเหวี่ยง เฟืองตัวบนมีฟันมากกว่าตัวล่าง 2 เท่า จึงหมุนช้ากว่าครึ่งหนึ่ง' },
    { id: 'plug', key: 1, name: 'หัวเทียน', en: 'Spark plug', at: [0, 7.4, .2], text: 'จุดประกายไฟเผาส่วนผสม ก่อนลูกสูบขึ้นถึงจุดบนสุดเล็กน้อย' },
    { id: 'injector', key: 1, name: 'หัวฉีด', en: 'Fuel injector', at: [0, .4, .1], text: 'ฉีดน้ำมันเป็นฝอยละเอียดให้ผสมกับอากาศในท่อไอดี' },
    { id: 'throttle', name: 'ลิ้นเร่ง', en: 'Throttle valve', text: 'บิดคันเร่งแล้วลิ้นเปิดกว้างขึ้น อากาศเข้าได้มากขึ้น' },
    { id: 'filter', key: 1, name: 'กรองอากาศ', en: 'Air filter', at: [-5.4, 6.8, 0], text: 'ดักฝุ่นก่อนอากาศเข้าเครื่องยนต์' },
    { id: 'inpipe', name: 'ท่อไอดี', en: 'Intake pipe', text: 'ทางเดินของอากาศและเชื้อเพลิงไปยังวาล์วไอดี' },
    { id: 'expipe', key: 1, name: 'ท่อไอเสีย', en: 'Exhaust pipe', at: [3.8, 2.4, 0], text: 'พาแก๊สร้อนที่เผาไหม้แล้วออกจากเครื่องยนต์' },
    { id: 'muffler', name: 'หม้อพักไอเสีย', en: 'Muffler', text: 'ลดเสียงดังของไอเสียก่อนปล่อยออก' },
    { id: 'fins', key: 1, name: 'ครีบระบายความร้อน', en: 'Cooling fins', at: [-2.2, 2.7, 0], text: 'เพิ่มพื้นที่ผิวให้ลมพาความร้อนออก พบในเครื่องยนต์ที่ระบายความร้อนด้วยอากาศ' },
    { id: 'head', name: 'ฝาสูบ', en: 'Cylinder head', text: 'ปิดด้านบนกระบอกสูบ เป็นที่อยู่ของวาล์วและหัวเทียน' },
    { id: 'gasket', name: 'ปะเก็น', en: 'Gasket', text: 'แผ่นบางคั่นระหว่างฝาสูบกับเสื้อสูบ กันแก๊ส น้ำมันเครื่อง และแรงดันรั่ว' },
    { id: 'oil', key: 1, name: 'น้ำมันเครื่อง', en: 'Engine oil', at: [-1.4, -1.7, 0], text: 'หล่อลื่น ลดการสึกหรอ และช่วยพาความร้อนออกจากชิ้นส่วน' }
  ],
  overview: `<p class="lead">เครื่องยนต์เปลี่ยนการเผาไหม้ของน้ำมันให้เป็นการหมุน โดยทำงานวนซ้ำ 4 จังหวะ คือ ดูด อัด ระเบิด คาย</p>
  <p>โมเดลนี้เป็นเครื่องยนต์สูบเดียวแบบผ่าครึ่ง ลูกสูบเลื่อนขึ้นหรือลงหนึ่งครั้งนับเป็น <b>1 จังหวะ</b> ก้านสูบส่งแรงไปหมุนเพลาข้อเหวี่ยง คล้ายขาที่ถีบบันไดจักรยาน</p>
  <figure><figcaption>4 จังหวะในหนึ่งรอบการทำงาน</figcaption><svg viewBox="0 0 376 144" role="img" aria-label="ภาพ 4 จังหวะ ดูด อัด ระเบิด คาย">${[0, 1, 2, 3].map(mini).join('')}</svg>
  <p class="legend"><i style="--k:#9fd0f2"></i>ไอดี <i style="--k:#4d93d6"></i>ไอดีที่ถูกอัด <i style="--k:#ffb13b"></i>เผาไหม้ <i style="--k:#e59184"></i>ไอเสีย</p></figure>
  <p>มีเพียง<b>จังหวะระเบิด</b>ที่ให้กำลัง อีก 3 จังหวะอาศัยแรงเฉื่อยของเพลาข้อเหวี่ยงกับล้อช่วยแรงพาไป</p>
  <h3>หมุน 2 รอบ ระเบิด 1 ครั้ง</h3>
  <p>ครบ 4 จังหวะ เพลาข้อเหวี่ยงหมุน 720° หรือ 2 รอบ ส่วนวาล์วแต่ละตัวเปิดเพียงครั้งเดียว เพลาลูกเบี้ยวจึงหมุนช้ากว่าครึ่งหนึ่ง คืออัตราส่วน <b>2 : 1</b></p>
  <table><thead><tr><th>จังหวะ</th><th>เพลาข้อเหวี่ยง</th><th>ลูกสูบ</th><th>ไอดี</th><th>ไอเสีย</th></tr></thead><tbody>
  <tr><td>ดูด</td><td>0–180°</td><td>ลง</td><td>เปิด</td><td>ปิด</td></tr><tr><td>อัด</td><td>180–360°</td><td>ขึ้น</td><td>ปิด</td><td>ปิด</td></tr>
  <tr><td>ระเบิด</td><td>360–540°</td><td>ลง</td><td>ปิด</td><td>ปิด</td></tr><tr><td>คาย</td><td>540–720°</td><td>ขึ้น</td><td>ปิด</td><td>เปิด</td></tr></tbody></table>
  <p class="note">ตารางนี้เป็นแบบอย่างง่าย เครื่องจริงวาล์วเปิดก่อนและปิดหลังเล็กน้อย ในโมเดลจึงเห็นวาล์วทั้งสองแง้มพร้อมกันช่วงสั้น ๆ</p>`,
  steps: [
    { title: 'ดูด', text: 'ลูกสูบเลื่อนลง วาล์วไอดีเปิด ความดันในกระบอกสูบลดลง อากาศกับละอองน้ำมันจึงไหลเข้ามา', set: { loop: [0, 180], deg: 0, fault: 'none' }, focus: 'invalve' },
    { title: 'อัด', text: 'วาล์วปิดทั้งสองตัว ลูกสูบเลื่อนขึ้นอัดส่วนผสมให้เหลือที่เล็ก ๆ ด้านบน ความดันและอุณหภูมิสูงขึ้น', set: { loop: [180, 360], deg: 180, fault: 'none' }, focus: 'piston' },
    { title: 'ระเบิด', text: 'หัวเทียนจุดประกาย ส่วนผสมเผาไหม้อย่างรวดเร็ว แก๊สร้อนขยายตัวดันลูกสูบลง นี่คือจังหวะเดียวที่ให้กำลัง', set: { loop: [345, 540], deg: 345, fault: 'none' }, focus: 'plug' },
    { title: 'คาย', text: 'วาล์วไอเสียเปิด ลูกสูบเลื่อนขึ้นไล่แก๊สที่เผาไหม้แล้วออกทางท่อไอเสีย จากนั้นเริ่มจังหวะดูดใหม่', set: { loop: [540, 720], deg: 540, fault: 'none' }, focus: 'exvalve' }
  ],
  leaveSteps: { loop: null },
  controls: [
    { type: 'range', key: 'rpm', label: 'ความเร็วรอบ', min: 500, max: 9000, step: 100, fmt: v => v.toLocaleString() + ' รอบ/นาที' },
    { type: 'range', key: 'deg', label: 'หมุนเพลาด้วยมือ', min: 0, max: 719, step: 1, fmt: v => Math.round(v) + '°', pause: true },
    { type: 'seg', key: 'casing', label: 'ตัวเรือนเครื่อง', options: [['show', 'แสดง'], ['hide', 'ซ่อน']] },
    { type: 'seg', key: 'fault', label: 'จำลองอาการเสีย', options: [['none', 'ปกติ'], ['spark', 'ไม่มีไฟจุด'], ['intake', 'วาล์วไอดีไม่เปิด']] }
  ],
  readout: st => ({
    big: [(st.fault === 'none' ? st.rpm / 120 : 0).toLocaleString('en', { maximumFractionDigits: 1 }), 'ครั้งต่อวินาที ที่เกิดการระเบิด'],
    rows: [['เพลาข้อเหวี่ยงหมุน', (st.rpm / 60).toFixed(1) + ' รอบ/วินาที'], ['เพลาลูกเบี้ยวหมุน', (st.rpm / 2).toLocaleString() + ' รอบ/นาที'], ['เวลาต่อ 1 จังหวะ', (30000 / st.rpm).toFixed(1) + ' มิลลิวินาที']],
    note: FAULTS[st.fault] || 'จำนวนการระเบิดต่อวินาที = ความเร็วรอบ ÷ 120 เพราะหมุน 2 รอบจึงระเบิด 1 ครั้ง ภาพเคลื่อนไหวช้ากว่าเครื่องจริงมากเพื่อให้มองทัน',
    warn: st.fault !== 'none'
  }),
  quiz: [
    { q: 'จังหวะใดให้กำลังแก่เครื่องยนต์', c: ['ดูด', 'อัด', 'ระเบิด', 'คาย'], a: 2, why: 'แก๊สร้อนขยายตัวดันลูกสูบลงในจังหวะระเบิดเท่านั้น' },
    { q: 'ในจังหวะอัด วาล์วอยู่ในสภาพใด', c: ['ไอดีเปิด ไอเสียปิด', 'ปิดทั้งสองตัว', 'ไอดีปิด ไอเสียเปิด', 'เปิดทั้งสองตัว'], a: 1, why: 'ต้องปิดทั้งสองตัว ส่วนผสมจึงถูกอัดได้โดยไม่รั่วออก' },
    { q: 'ครบ 4 จังหวะ เพลาข้อเหวี่ยงหมุนกี่รอบ', c: ['ครึ่งรอบ', '1 รอบ', '2 รอบ', '4 รอบ'], a: 2, why: 'จังหวะละ 180° รวม 4 จังหวะเท่ากับ 720° หรือ 2 รอบ' },
    { q: 'เครื่องยนต์หมุน 3,000 รอบ/นาที เพลาลูกเบี้ยวหมุนเท่าไร', c: ['1,500 รอบ/นาที', '3,000 รอบ/นาที', '6,000 รอบ/นาที', '750 รอบ/นาที'], a: 0, why: 'เพลาลูกเบี้ยวหมุนช้ากว่าเพลาข้อเหวี่ยงครึ่งหนึ่ง 3,000 ÷ 2 = 1,500' },
    { q: 'หัวเทียนไม่จุดประกาย จะเกิดอะไรขึ้น', c: ['เครื่องแรงขึ้น', 'ส่วนผสมไม่เผาไหม้ สตาร์ตไม่ติด', 'วาล์วไม่เปิด', 'ลูกสูบหยุดทันที'], a: 1, why: 'ไม่มีประกายไฟก็ไม่มีการเผาไหม้ จึงไม่มีแรงดันลูกสูบ' }
  ]
};
