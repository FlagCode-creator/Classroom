import { THREE, D, add, many, group, mat, clear, box, cyl, ball, poly, slab, gear, lathe, trough, tube, curve, bolts, dots, glow, clamp } from '../kit.js';
import { bump, strokeOf, STROKES, ds, metals, jacket, makePiston, makeRod, makeCrank, makeValve, makeBlock, makeHead, makeCover, makeChain, makeGas, slabGear, pose, turn, gasTone, along, port, STEM, W } from './engine-kit.js';

const VX = .7, VY = 4.5, BASE = .24, LIFT = .27, IN_MID = 105, EX_MID = 615, HALF = 108, H = Math.PI / 2, NEED = 500;
const IN = port(-1, { sx: VX, sy: VY, tilt: 0, ey: 5.6 }, [[-2.8, 5.6], [-3.4, 5.6], [-4.1, 5.6]]), EX = port(1, { sx: VX, sy: VY, tilt: 0, ey: 5.6 }, [[2.7, 5.58], [3.1, 5.46], [3.45, 5.22]]);
/** อุณหภูมิ (°C) และความดัน (บาร์) ปลายจังหวะอัด; เลขชี้กำลัง 1.35 คืออากาศที่เสียความร้อนให้ผนังบ้าง */
export const squeeze = (ratio, t0 = 40) => ({ T: (273 + t0) * ratio ** .35 - 273, P: ratio ** 1.35 });
/** ผลของการตั้งค่า: อุณหภูมิ ความดัน และติดไฟหรือไม่ */
export function ignite(st) {
  const r = st.fault === 'leak' ? st.ratio / 2 : st.ratio, { T, P } = squeeze(r, st.temp);
  return { r, T, P, ok: st.fault !== 'air' && T >= (st.glow === 'on' ? NEED - 100 : NEED) };
}
const FAULTS = {
  leak: '<b>กำลังอัดรั่ว</b> แหวนลูกสูบสึกหรือวาล์วปิดไม่สนิท อากาศรั่วออกระหว่างอัด จึงร้อนไม่ถึงจุดติดไฟ เครื่องสตาร์ตยากโดยเฉพาะตอนเช้า มีควันขาวจากน้ำมันที่ไม่เผาไหม้',
  air: '<b>มีอากาศในระบบน้ำมัน</b> ฟองอากาศถูกอัดได้ แรงดันจึงไม่พอให้หัวฉีดเปิด มักเกิดหลังปล่อยน้ำมันหมดถัง ต้องไล่ลมออกจากระบบก่อน'
};

function build(root, st) {
  const { alu, steel, forged, black, rubber, brass } = metals(), casing = group(root);
  makeBlock(casing, { water: true }); makeHead(casing, { inn: IN, ex: EX, flat: true }); makeCover(casing, { color: 0x24527f, back: 0x193a5b });
  add(root, trough(IN.path, W, .07), [ds(0xb5d3ea, 'cast'), ds(0xb4bcc5, 'cast'), ds(0xdfe5ea, 'cut')], { part: 'inpipe' }); jacket(root, -2.32, -2.5, W + .07, .62, ds(0xc3cad1, 'cut'), 'inpipe', 5.6); jacket(root, -3.6, -4.15, W + .07, .53, ds(0x2a2d33, 'rubber'), 'inpipe', 5.6);
  add(root, trough(EX.path, W, .07), [ds(0xc25a49, 'cast'), ds(0xa79a92, 'oiled'), ds(0xded6d0, 'cut')], { part: 'expipe' }); jacket(root, 2.32, 2.5, W + .07, .64, ds(0xb9b0a8, 'cut'), 'expipe', 5.59);

  const valve = (s, part, color) => makeValve(root, { x: s * VX, y: VY, part, color, lift: LIFT, half: HALF, base: BASE, stem: STEM });
  const vi = valve(-1, 'invalve', 0x5f9fd8), ve = valve(1, 'exvalve', 0xc7604a);
  const piston = makePiston(root, { bowl: true }), rod = makeRod(root), crank = makeCrank(root), gas = makeGas(root);
  add(piston, slab(poly([[-.68, .5], [-.66, .24], [-.5, .13], [-.3, .15], [0, .31], [.3, .15], [.5, .13], [.66, .24], [.68, .5]]), .6, -.05, 0), gas.m, { hull: false }).raycast = () => {};
  add(crank, slabGear(.27, 10), forged, { at: [0, 0, -1.4], part: 'chain' });
  const cy = VY + STEM + .06 + BASE, chain = makeChain(root, [[0, 0, .29], [-VX, cy, .56], [VX, cy, .56]], { z: -1.4 });

  // หัวฉีดตรงกลางห้องเผาไหม้
  const inj = group(root, { at: [0, 0, .02], part: 'injector' });
  add(inj, lathe([[0, 4.36], [.03, 4.38], [.055, 4.46], [.055, 4.78], [.1, 4.86], [.1, 5.5], [.135, 5.56], [.135, 7.7], [.2, 7.76], [.2, 8.5], [.12, 8.56], [.12, 8.8], [0, 8.8]]), steel);
  add(inj, cyl(.21, .5), mat(0x2c313a), { at: [0, 8.55, 0] }); add(inj, box(.5, .28, .3, .05), mat(0x3a7d44), { at: [-.3, 8.6, 0] }); many(inj, new THREE.TorusGeometry(.14, .03, 8, 24), rubber, [[0, 6.05, 0, H], [0, 7.55, 0, H]], { hull: false });
  add(inj, cyl(.02, 3.1), brass, { at: [0, 6.1, .13], hull: false });
  const spray = group(root, { at: [0, 4.38, -.02] }), mist = clear(0xf4d06a, .75, { side: THREE.DoubleSide });
  for (const [a, b] of [[62, 0], [-62, 0], [40, -60], [-40, -60]]) { const g = group(spray, { rot: [b * D, 0, a * D] }); add(g, new THREE.ConeGeometry(.11, .62, 18, 1, true), mist, { at: [0, -.31, 0] }); }
  const fire = glow(0xffa62b); fire.position.set(0, 4.3, .25); root.add(fire);
  // หัวเผา
  const gp = group(root, { at: [-.255, 0, .02], part: 'glowplug' }), hot = new THREE.MeshStandardMaterial({ color: 0x8b929b, metalness: .8, roughness: .35, emissive: 0xff5a10, emissiveIntensity: 0 });
  add(gp, lathe([[0, 4.24], [.028, 4.26], [.032, 4.62], [0, 4.62]]), hot); add(gp, lathe([[0, 4.6], [.05, 4.6], [.06, 5.3], [.07, 5.3], [.07, 6.1], [0, 6.1]]), brass); add(gp, cyl(.1, .1, .1, 6), steel, { at: [0, 6.2, 0] });
  add(gp, tube(curve([[0, 6.25, 0], [-.05, 6.36, .3], [-.8, 6.3, .5], [-2.2, 6.45, .35], [-3.2, 6.7, -.3]]), .045), mat(0xd6402c, 'rubber'));

  // รางแรงดันสูง ท่อเหล็ก และปั๊ม
  const rail = group(root, { at: [3.7, 7.5, -.6], part: 'rail' });
  add(rail, cyl(.27, 2.6), mat(0xb9c0c8, 'brushed'), { rot: [H, 0, 0] }); many(rail, cyl(.31, .16), forged, [[0, 0, 1.3, H], [0, 0, -1.3, H]]);
  many(rail, cyl(.12, .3), forged, [.9, .3, -.3, -.9].map(z => [-.02, .32, z])); bolts(rail, [.9, .3, -.3, -.9].map(z => [-.02, .42, z]), .13); add(rail, box(.36, .3, .3, .05), mat(0x3a7d44), { at: [.05, 0, 1.5] });
  const pipeM = mat(0xdfe4e8, 'steel'), pipe = (pts, part, r = .075, m = pipeM) => add(root, tube(curve(pts), r, 70), m, { part });
  pipe([[.12, 8.7, .02], [.7, 9, 0], [2.4, 8.9, .1], [3.4, 8.55, .3], [3.68, 8, .3]], 'pipe');
  pipe([[3.68, 7.95, -.9], [4.3, 8.2, -1], [4.75, 7, -1], [4.75, 3.6, -.8], [4.3, 2.4, -.5], [3.85, 1.75, -.4]], 'pipe');
  const pump = group(root, { at: [3.75, .45, -.5], part: 'pump' });
  add(pump, cyl(.78, 1), alu, { rot: [H, 0, 0] }); add(pump, cyl(.4, .9), alu, { at: [0, .85, 0] }); add(pump, cyl(.24, .3), forged, { at: [0, 1.36, 0] }); bolts(pump, [[0, 1.45, 0]], .15);
  add(pump, box(1.5, .3, .8), alu, { at: [-.75, -.3, -.1] }); bolts(pump, Array.from({ length: 6 }, (_, i) => [.6 * Math.cos(i * 60 * D), .6 * Math.sin(i * 60 * D), .5, H]), .085);
  const pg = group(pump, { at: [0, 0, .72] }); add(pg, gear(.52, 20, .2, .12, .05), forged); bolts(pg, [[0, 0, .1, H]], .12);
  // กรองดีเซลพร้อมถ้วยดักน้ำ
  const ff = group(root, { at: [6.1, 1.4, -.5], part: 'ffilter' });
  add(ff, cyl(.62, 1.5), mat(0xf4f1ea, 'paint'), { at: [0, .3, 0] }); add(ff, cyl(.7, .36), alu, { at: [0, 1.2, 0] }); add(ff, cyl(.55, .7), clear(0xe9b949, .55), { at: [0, -.82, 0], hull: true }); add(ff, cyl(.5, .2), clear(0x4f9fe0, .7), { at: [0, -1.05, 0] }); add(ff, cyl(.12, .2), black, { at: [0, -1.26, 0] });
  add(ff, cyl(.628, .4), mat(0x2f7d4a, 'paint'), { at: [0, .35, 0], hull: false }); add(ff, box(.16, 3.9, .3), mat(0x39414d, 'powder'), { at: [0, -1.4, -.9] }); add(ff, box(.5, .3, .9), mat(0x39414d, 'powder'), { at: [0, 1.2, -.5] }); add(ff, box(1.6, .14, 1.4), mat(0x39414d, 'powder'), { at: [0, -3.4, -.4] });
  pipe([[5.5, 2.6, -.5], [5, 2.7, -.4], [4.9, 1.6, -.2], [4.5, .8, -.4]], 'ffilter', .1, rubber);

  const fuel = dots(root, 22, .085, 0xe8a91c), airD = dots(root, 16, .1, 0x5aa9de), exD = dots(root, 14, .1, 0xa32d20);
  const way = [[5.4, 2.6], [5, 2.68], [4.9, 1.6], [4.5, .8], [3.9, 1.9], [4.3, 2.4], [4.75, 3.6], [4.75, 7], [4.3, 8.2], [3.68, 7.9], [3.4, 8.55], [2.4, 8.9], [.7, 9], [0, 8.7]], inFlow = [...IN.path].reverse(), exFlow = [...EX.path, [4.1, 4.7]], warm = new THREE.Color(0xf0874a);
  let flow = 0;
  return {
    update(dt) {
      const deg = st.deg, y = pose(deg, { piston, rod, crank }), s = strokeOf(deg), k = deg % 180 / 180, I = ignite(st), li = bump(deg, IN_MID, HALF) * LIFT, le = bump(deg, EX_MID, HALF) * LIFT;
      vi.set(li, deg - IN_MID); ve.set(le, deg - EX_MID); vi.k.rotation.z = ve.k.rotation.z = -deg / 2 * D; chain(deg * D * .29); pg.rotation.z = deg / 2 * D;
      if (st.playing) flow += dt * (.3 + st.rpm / 6000);
      gas.fit(y + .5, 4.5);
      if (s === 1) gas.m.color.set(0x8cc8f0).lerp(warm, k * k * clamp((I.T - 100) / 450)); else gasTone(gas.m.color, s, k, I.ok);
      gas.m.opacity = s === 2 && I.ok ? .85 : .6;
      const jet = st.fault === 'air' ? 0 : clamp(Math.min(deg - 350, 388 - deg) / 8);
      spray.visible = jet > 0; spray.scale.setScalar(.3 + .7 * jet); mist.opacity = .8 * jet;
      fire.scale.setScalar(.01 + (I.ok ? clamp(Math.min(deg - 357, 430 - deg) / 20) * 3.4 : 0));
      hot.emissiveIntensity = st.glow === 'on' ? 2.6 : 0;
      fuel.set(i => [...along(way, (i / 22 + flow * .35) % 1), .12, st.fault === 'air' && i % 3 ? 0 : 1]);
      airD.set(i => [...along(inFlow, (i / 16 + flow) % 1), -.1, clamp(li * 6)]); exD.set(i => [...along(exFlow, (i / 14 + flow) % 1), -.12, clamp(le * 6)]);
      exD.mesh.material.color.set(I.ok ? 0xa32d20 : 0xe9edf0);
    }
  };
}

/** แท่งเทียบอุณหภูมิหลังอัด กับเส้นที่ดีเซลต้องร้อนถึง */
function chart(st) {
  const I = ignite(st), g = squeeze(10, st.temp), need = st.glow === 'on' ? NEED - 100 : NEED, w = v => Math.max(0, v) / 750 * 230;
  const bar = (y, name, v, c) => `<text x="0" y="${y + 17}" font-size="13">${name}</text><rect x="86" y="${y}" width="${w(v).toFixed(1)}" height="24" rx="6" fill="${c}"/><text x="388" y="${y + 17}" text-anchor="end" font-size="13" font-weight="600">${Math.round(v)}°C</text>`;
  return `<figcaption>อากาศร้อนแค่ไหนเมื่ออัดสุด</figcaption><svg viewBox="0 0 390 112" role="img" aria-label="อุณหภูมิหลังอัด ดีเซล ${Math.round(I.T)} องศา เบนซิน ${Math.round(g.T)} องศา">${bar(20, 'เครื่องนี้', I.T, I.ok ? '#e2622e' : '#9aa3af')}${bar(56, 'เบนซิน 10 : 1', g.T, '#5aa2e0')}<path d="M${(86 + w(need)).toFixed(1)} 12V88" stroke="#1b2233" stroke-width="2" stroke-dasharray="5 4"/><text x="${(86 + w(need)).toFixed(1)}" y="102" text-anchor="middle" font-size="12">ต้องร้อนถึง ${need}°C</text></svg>`;
}

export default {
  id: 'diesel', title: 'เครื่องยนต์ดีเซล', en: 'Diesel engine',
  view: { from: [4, 4.6, 25], at: [1.2, 3.35, 0], size: [13.4, 12.4], turn: 65 },
  state: { deg: 200, rpm: 1200, ratio: 18, temp: 40, glow: 'off', fault: 'none', loop: null },
  build,
  tick: turn(720),
  live: st => `<b>จังหวะที่ ${strokeOf(st.deg) + 1}: ${STROKES[strokeOf(st.deg)]}</b><span>${ignite(st).ok ? `เพลาข้อเหวี่ยง ${Math.round(st.deg)}°` : 'อากาศร้อนไม่พอ ไม่ติดไฟ'}</span>`,
  live_: { chart },
  parts: [
    { id: 'injector', key: 1, name: 'หัวฉีดดีเซล', en: 'Diesel injector', at: [.05, 7.2, .15], text: 'ฉีดน้ำมันเป็นฝอยละเอียดเข้าห้องเผาไหม้โดยตรง ปลายจังหวะอัด แรงดันสูงมากระดับพันบาร์ขึ้นไป' },
    { id: 'glowplug', key: 1, name: 'หัวเผา', en: 'Glow plug', at: [0, 5.7, .1], text: 'แท่งความร้อนไฟฟ้า ช่วยอุ่นห้องเผาไหม้ตอนสตาร์ตเครื่องเย็น ไม่ได้จุดประกายเหมือนหัวเทียน' },
    { id: 'piston', key: 1, name: 'ลูกสูบหัวหลุม', en: 'Bowl piston', at: [.85, -.2, .1], text: 'หลุมบนหัวลูกสูบทำให้อากาศหมุนวน น้ำมันจึงผสมและเผาไหม้ได้หมด' },
    { id: 'rings', name: 'แหวนลูกสูบ', en: 'Piston rings', text: 'สำคัญมากในเครื่องดีเซล ถ้าสึก กำลังอัดจะตกและสตาร์ตไม่ติด' },
    { id: 'rail', key: 1, name: 'รางคอมมอนเรล', en: 'Common rail', at: [.1, .4, .9], text: 'ท่อเก็บน้ำมันแรงดันสูง จ่ายให้หัวฉีดทุกสูบเท่ากัน' },
    { id: 'pipe', key: 1, name: 'ท่อแรงดันสูง', en: 'High-pressure pipe', at: [4.75, 5, -.8], text: 'ท่อเหล็กหนา ห้ามคลายหรือเอามืออังหารอยรั่วขณะเครื่องทำงาน' },
    { id: 'pump', key: 1, name: 'ปั๊มแรงดันสูง', en: 'High-pressure pump', at: [.3, .1, .5], text: 'เครื่องยนต์หมุนปั๊มให้อัดน้ำมันส่งขึ้นราง' },
    { id: 'ffilter', key: 1, name: 'กรองดีเซลและดักน้ำ', short: 'กรองดีเซล', en: 'Fuel filter', at: [0, .5, .6], text: 'กรองสิ่งสกปรก และแยกน้ำที่หนักกว่าลงก้นถ้วย ต้องเปิดก๊อกถ่ายน้ำทิ้งตามกำหนด' },
    { id: 'invalve', key: 1, name: 'วาล์วไอดี', en: 'Intake valve', at: [0, 1, .1], text: 'ให้เฉพาะอากาศเข้า ไม่มีน้ำมันปน' },
    { id: 'exvalve', key: 1, name: 'วาล์วไอเสีย', en: 'Exhaust valve', at: [0, 1, .1], text: 'เปิดให้ไอเสียออกในจังหวะคาย' },
    { id: 'cam', name: 'เพลาลูกเบี้ยว', en: 'Camshaft', text: 'กดวาล์วให้เปิดตามจังหวะ' },
    { id: 'spring', name: 'สปริงวาล์ว', en: 'Valve spring', text: 'ดันวาล์วกลับให้ปิดสนิท' },
    { id: 'inpipe', key: 1, name: 'ท่อไอดี', en: 'Intake pipe', at: [-3, 5.9, 0], text: 'เครื่องดีเซลส่วนใหญ่ไม่ใช้ลิ้นเร่งคุมกำลัง อากาศเข้าเต็มที่ทุกครั้ง' },
    { id: 'jacket', name: 'ช่องน้ำหล่อเย็น', en: 'Water jacket', text: 'น้ำรอบกระบอกสูบพาความร้อนไปหม้อน้ำ' },
    { id: 'rod', name: 'ก้านสูบ', en: 'Connecting rod', text: 'แข็งแรงและหนักกว่าเครื่องเบนซิน เพราะรับแรงดันสูงกว่า' },
    { id: 'crank', key: 1, name: 'เพลาข้อเหวี่ยง', en: 'Crankshaft', at: [-.5, -.8, -.2], text: 'เปลี่ยนแรงดันจากการเผาไหม้ให้เป็นแรงหมุน' },
    { id: 'flywheel', name: 'ล้อช่วยแรง', en: 'Flywheel', text: 'มักหนักกว่าเครื่องเบนซิน เพื่อพาเครื่องผ่านจังหวะอัดที่ต้านแรงมาก' }
  ],
  overview: `<p class="lead">เครื่องดีเซลไม่มีหัวเทียน แต่อัดอากาศจนร้อนจัด แล้วฉีดน้ำมันเข้าไปให้ลุกติดไฟเอง</p>
  <p>เหมือนสูบลมจักรยานเร็ว ๆ แล้วปลายกระบอกสูบร้อน อากาศที่ถูกบีบจะร้อนขึ้น เครื่องดีเซลบีบแรงกว่าเบนซินเกือบ 2 เท่า อากาศจึงร้อนเกิน 500°C</p>
  <table><thead><tr><th></th><th>ดีเซล</th><th>เบนซิน</th></tr></thead><tbody><tr><td>ดูดอะไรเข้า</td><td>อากาศอย่างเดียว</td><td>อากาศผสมน้ำมัน*</td></tr><tr><td>อัตราส่วนการอัด</td><td>ราว 15–22 : 1</td><td>ราว 9–13 : 1</td></tr><tr><td>จุดไฟด้วย</td><td>ความร้อนจากการอัด</td><td>หัวเทียน</td></tr><tr><td>คุมกำลังด้วย</td><td>ปริมาณน้ำมันที่ฉีด</td><td>ปริมาณอากาศ</td></tr><tr><td>จุดเด่น</td><td>แรงบิดสูง ประหยัด</td><td>เบา รอบจัด เงียบ</td></tr></tbody></table>
  <p class="note">*ยกเว้นเบนซินแบบฉีดตรงเข้าห้องเผาไหม้ ซึ่งดูดอากาศอย่างเดียวเช่นกัน</p>
  <h3>อัตราส่วนการอัดคืออะไร</h3><p>ปริมาตรตอนลูกสูบอยู่ล่างสุด หารด้วยปริมาตรตอนอยู่บนสุด เช่น 18 : 1 แปลว่าบีบอากาศ 18 ส่วนให้เหลือ 1 ส่วน</p>
  <div class="danger"><b>อันตราย</b> น้ำมันแรงดันสูงที่พุ่งจากรอยรั่วทะลุผิวหนังได้ ถ้าโดนต้องไปโรงพยาบาลทันทีแม้แผลเล็ก ห้ามใช้มือคลำหารอยรั่ว ให้ใช้กระดาษแข็งแทน</div>`,
  steps: [
    { title: 'ดูดอากาศ', text: 'ลูกสูบเลื่อนลง วาล์วไอดีเปิด ดูดอากาศอย่างเดียวเข้ามาจนเต็ม', set: { loop: [0, 180], deg: 0, fault: 'none', ratio: 18, temp: 40 }, focus: 'invalve' },
    { title: 'อัดจนร้อนจัด', text: 'วาล์วปิด ลูกสูบเลื่อนขึ้นบีบอากาศ 18 เท่า สีเปลี่ยนจากฟ้าเป็นส้มเพราะร้อนขึ้นเกือบ 600°C', set: { loop: [180, 356], deg: 180, fault: 'none', ratio: 18, temp: 40 }, focus: 'piston' },
    { title: 'ฉีดน้ำมันและลุกติดเอง', text: 'หัวฉีดพ่นน้ำมันเข้าหลุมบนหัวลูกสูบ ละอองเจออากาศร้อนแล้วลุกติดทันที แก๊สขยายตัวดันลูกสูบลง', set: { loop: [345, 540], deg: 345, fault: 'none', ratio: 18, temp: 40 }, focus: 'injector' },
    { title: 'คายไอเสีย', text: 'วาล์วไอเสียเปิด ลูกสูบเลื่อนขึ้นไล่ไอเสียออก แล้วเริ่มดูดอากาศใหม่', set: { loop: [540, 720], deg: 540, fault: 'none', ratio: 18, temp: 40 }, focus: 'exvalve' }
  ],
  leaveSteps: { loop: null },
  controls: [
    { type: 'html', live: 'chart' },
    { type: 'range', key: 'ratio', label: 'อัตราส่วนการอัด', min: 8, max: 22, step: 1, fmt: v => v + ' : 1' },
    { type: 'range', key: 'temp', label: 'อุณหภูมิอากาศที่เข้า', min: 0, max: 60, step: 5, fmt: v => v + '°C' },
    { type: 'range', key: 'deg', label: 'หมุนเพลาด้วยมือ', min: 0, max: 719, step: 1, fmt: v => Math.round(v) + '°', pause: true },
    { type: 'range', key: 'rpm', label: 'ความเร็วรอบ', min: 500, max: 4500, step: 100, fmt: v => v.toLocaleString() + ' รอบ/นาที' },
    { type: 'seg', key: 'glow', label: 'หัวเผา', options: [['off', 'ปิด'], ['on', 'เปิด']] },
    { type: 'seg', key: 'fault', label: 'จำลองอาการเสีย', options: [['none', 'ปกติ'], ['leak', 'กำลังอัดรั่ว'], ['air', 'อากาศในระบบ']] }
  ],
  readout: st => {
    const I = ignite(st);
    return {
      big: [Math.round(I.T) + '°C', I.ok ? 'ร้อนพอ น้ำมันลุกติดเอง' : 'ไม่ติดไฟ'],
      rows: [['ความดันปลายจังหวะอัด', Math.round(I.P) + ' บาร์'], ['เทียบกับลมยางรถยนต์', 'ราว ' + Math.round(I.P / 2.2) + ' เท่า'], ['ระเบิดต่อวินาที', (I.ok ? st.rpm / 120 : 0).toFixed(1) + ' ครั้ง']],
      note: FAULTS[st.fault] || (I.ok ? 'ค่าประมาณจากการอัดอากาศที่เสียความร้อนให้ผนังบ้าง โมเดลใช้ 500°C เป็นเกณฑ์ติดไฟเพื่อการเรียน' : 'อากาศร้อนไม่ถึงเกณฑ์ ลองเพิ่มอัตราส่วนการอัด หรือเปิดหัวเผาช่วยตอนอากาศเย็น'),
      warn: !I.ok
    };
  },
  quiz: [
    { q: 'เครื่องดีเซลจุดไฟด้วยอะไร', c: ['หัวเทียน', 'หัวเผา', 'ความร้อนจากอากาศที่ถูกอัด', 'แบตเตอรี่'], a: 2, why: 'อากาศที่ถูกบีบแรงร้อนพอให้น้ำมันลุกติดเอง หัวเผาช่วยแค่ตอนเครื่องเย็น' },
    { q: 'จังหวะดูดของเครื่องดีเซล มีอะไรเข้ากระบอกสูบ', c: ['อากาศอย่างเดียว', 'น้ำมันอย่างเดียว', 'อากาศผสมน้ำมัน', 'ไอเสีย'], a: 0, why: 'น้ำมันถูกฉีดตามเข้าไปทีหลัง ตอนปลายจังหวะอัด' },
    { q: 'ปริมาตรล่างสุด 900 ลบ.ซม. บนสุด 50 ลบ.ซม. อัตราส่วนการอัดเท่าไร', c: ['9 : 1', '15 : 1', '18 : 1', '45 : 1'], a: 2, why: '900 ÷ 50 = 18' },
    { q: 'รถดีเซลน้ำมันหมดถัง เติมแล้วยังสตาร์ตไม่ติด ควรทำอะไรก่อน', c: ['เปลี่ยนหัวเทียน', 'ไล่ลมออกจากระบบน้ำมัน', 'เติมน้ำกลั่น', 'เปลี่ยนล้อช่วยแรง'], a: 1, why: 'อากาศค้างในท่อทำให้แรงดันไม่พอ หัวฉีดจึงไม่ฉีด' },
    { q: 'หารอยรั่วของท่อแรงดันสูงอย่างไรจึงปลอดภัย', c: ['ใช้มือคลำ', 'ใช้กระดาษแข็งอัง', 'ใช้ไฟแช็กส่อง', 'ใช้ปากเป่า'], a: 1, why: 'น้ำมันแรงดันสูงทะลุผิวหนังได้ และห้ามใช้เปลวไฟเด็ดขาด' }
  ]
};
