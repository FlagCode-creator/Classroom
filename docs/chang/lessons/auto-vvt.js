import { THREE, D, add, many, group, mat, box, cyl, poly, slab, rbox, ring, gear, lathe, trough, tube, curve, bolts, dots, glow, clamp, mix } from '../kit.js';
import { bump, strokeOf, STROKES, arc, sector, both, ds, metals, jacket, makePiston, makeRod, makeCrank, makeValve, makePlug, makeBlock, makeHead, makeCover, makeChain, makeGas, lobe, slabGear, pose, turn, gasTone, along, A, SX, SY, STEM, W, IN, EX } from './engine-kit.js';

const IN_MID = 112, EX_MID = 610, EX_HALF = 110, H = Math.PI / 2, SWITCH = 5000;
const LOW = { mm: 7, half: 105 }, HIGH = { mm: 11, half: 128 }, mm = v => v / 11 * .4;
const MAP = [[800, 0], [1500, 10], [3000, 40], [4500, 30], [6000, 15], [8000, 10]];
/** องศาที่เลื่อนเพลาลูกเบี้ยวไอดีให้เปิดเร็วขึ้น (องศาเพลาข้อเหวี่ยง) */
export const advance = rpm => { const i = Math.max(1, MAP.findIndex(p => p[0] >= rpm)), [a, b] = [MAP[i - 1], MAP[i]]; return mix(a[1], b[1], clamp((rpm - a[0]) / (b[0] - a[0]))); };
/** ค่าที่ระบบเลือกใช้: องศาเลื่อน ระยะยก ช่วงเปิด และช่วงวาล์วเหลื่อม */
export function tune(st) {
  const auto = st.mode === 'auto', adv = st.fault === 'stuck' ? 40 : auto ? advance(st.rpm) : 0, high = auto && st.fault === 'none' && st.rpm >= SWITCH, p = high ? HIGH : LOW, mid = IN_MID - adv;
  return { adv, high, ...p, mid, open: mid - p.half, overlap: Math.max(0, EX_MID + EX_HALF - 720 - (mid - p.half)) };
}

function build(root, st) {
  const { steel, forged, black, rubber, brass, hole, alu } = metals(), casing = group(root);
  makeBlock(casing, { water: true }); makeHead(casing); makeCover(casing);
  add(root, trough(IN.path.filter(p => p[0] > -3.3), W, .07), [ds(0x8fbbe0, 'cast'), ds(0xb4bcc5, 'cast'), ds(0xdfe5ea, 'cut')], { part: 'inpipe' }); jacket(root, -2.32, -2.5, W + .07, .62, ds(0xc3cad1, 'cut'), 'inpipe');
  const exPath = [...EX.path, [2.7, 5.74], [3.1, 5.62], [3.45, 5.38]];
  add(root, trough(exPath, W, .07), [ds(0xc25a49, 'cast'), ds(0xa79a92, 'oiled'), ds(0xded6d0, 'cut')], { part: 'expipe' }); jacket(root, 2.32, 2.5, W + .07, .64, ds(0xb9b0a8, 'cut'), 'expipe');
  makePlug(root, { at: [0, 4.8, .02] });
  const spark = glow(0xfff2a0); spark.position.set(0, 4.8, .3); root.add(spark);

  // วาล์วไอดี: ลูกเบี้ยวเตี้ย (ฟ้า) อยู่หน้า ลูกเบี้ยวสูง (ส้ม) อยู่หลัง
  const vi = makeValve(root, { x: -SX, y: SY, tilt: A, part: 'invalve', color: 0x5f9fd8, lift: mm(LOW.mm), half: LOW.half, stem: STEM, thick: .55, camColor: 0x4f97d6 });
  const ve = makeValve(root, { x: SX, y: SY, tilt: -A, part: 'exvalve', color: 0xc7604a, lift: mm(9), half: EX_HALF, stem: STEM });
  add(vi.c, slab(lobe(.28, mm(HIGH.mm), HIGH.half), .24, -.05), mat(0xf08a2c, 'steel'), { part: 'highcam' });
  const outer = group(vi.g, { at: [0, STEM, 0], part: 'tappet' });
  add(outer, cyl(.43, .26, .43, 36, true, H, Math.PI), ds(0xf0a35a, 'steel'), { at: [0, -.07, 0] }); many(outer, box(.1, .26, .05), mat(0xf0a35a, 'steel'), [[-.385, -.07, 0], [.385, -.07, 0]]);
  const pin = add(outer, cyl(.045, .2), mat(0x35c46a, 'steel'), { at: [.4, -.07, .03], rot: [0, 0, H], part: 'pin' });

  const piston = makePiston(root), rod = makeRod(root), crank = makeCrank(root), gas = makeGas(root);
  add(root, slab(poly([[-1.13, 4.5], [1.13, 4.5], [.94, 4.66], [0, 5], [-.94, 4.66]]), .9, -.12, 0), gas.m).raycast = () => {};
  add(crank, slabGear(.27, 10), forged, { at: [0, 0, -1.4], part: 'chain' });
  const cx = SX + Math.sin(A) * (STEM + .34), cy = SY + Math.cos(A) * (STEM + .34), chain = makeChain(root, [[0, 0, .29], [-cx, cy, .56], [cx, cy, .56]], { z: -1.4 });

  /* ชุดปรับองศา (เฟสเซอร์) ขยายใหญ่บนแท่นโชว์ เฟืองนอกตามโซ่ ใบพัดในติดกับเพลาลูกเบี้ยว */
  const PX = -6, PY = 5.4, ph = group(root, { at: [PX, PY, .3], part: 'phaser' }), shellM = mat(0xaab2bb, 'turned'), web = mat(0x8a939e, 'cut');
  add(ph, slab(poly(arc(1.95, 0, 360, 72).slice(1)), .1, -.3), mat(0x565e69, 'cast'));
  add(ph, gear(2.03, 44, .22, 1.7, .07), forged, { at: [0, 0, -.22] }); add(ph, ring(1.93, 1.56, .66), shellM);
  for (let k = 0; k < 4; k++) {
    add(ph, slab(sector(.82, 1.6, k * 90 - 22, k * 90 + 22), .62, .33), web);
    bolts(ph, [[1.3 * Math.cos(k * H), 1.3 * Math.sin(k * H), .33, H]], .11);
  }
  const rotor = group(ph, { part: 'vane' }), red = mat(0xe2622e, 'gloss'), blue = mat(0x3d8fdc, 'gloss'), C = 55.5;
  add(rotor, ring(.8, .3, .58), brass);
  for (let k = 0; k < 4; k++) {
    const a = C + k * 90;
    add(rotor, slab(sector(.7, 1.53, a - 11.5, a + 11.5), .58, .29), brass);
    add(rotor, slab(sector(.8, 1.56, a + 11.5, a + 35), .4, .16, 0), red, { part: 'advoil', hull: false }); add(rotor, slab(sector(.8, 1.56, a - 35, a - 11.5), .4, .16, 0), blue, { part: 'retoil', hull: false });
  }
  bolts(rotor, [[0, 0, .28, H]], .26); many(rotor, cyl(.06, .02), hole, [0, 1, 2, 3].map(k => [.6 * Math.cos(k * H + .3), .6 * Math.sin(k * H + .3), .3, H]), { hull: false, shadow: false });
  // แท่นและเส้นบอกตำแหน่งจริง
  const wood = mat(0x39414d, 'powder');
  add(root, rbox(3.6, 1.7, .22, .2), wood, { at: [PX, -2.3, .1], rot: [H, 0, 0] }); add(root, cyl(.13, 5.4), steel, { at: [PX, .5, -.35] }); add(root, cyl(.24, .5), forged, { at: [PX, PY, -.2], rot: [H, 0, 0] });
  const from = new THREE.Vector3(PX + .2, PY + .25, -.6), to = new THREE.Vector3(-cx - .1, cy, -.75), ang = Math.atan2(to.y - from.y, to.x - from.x);
  many(root, box(.17, .035, .035, .01), new THREE.MeshBasicMaterial({ color: 0xc7352c }), Array.from({ length: 15 }, (_, i) => { const p = from.clone().lerp(to, (i + .5) / 15); return [p.x, p.y, p.z, 0, 0, ang]; }), { hull: false, shadow: false });

  // วาล์วควบคุมน้ำมัน (OCV): แกนเลื่อนเลือกว่าน้ำมันเข้าห้องไหน
  const oc = group(root, { at: [PX, 1.35, .3], part: 'ocv' });
  add(oc, trough([[-1.1, 0], [0, 0], [1.5, 0]], .3, .13), [ds(0x59616d, 'cast'), alu, ds(0xe3e7eb, 'cut')]);
  const spool = group(oc); add(spool, lathe([[0, -1.1], [.1, -1.1], [.1, -.8], [.28, -.8], [.28, -.45], [.12, -.45], [.12, -.12], [.28, -.12], [.28, .24], [.12, .24], [.12, .6], [.28, .6], [.28, .95], [.1, .95], [.1, 1.05], [0, 1.05]]), brass, { rot: [0, 0, -H] });
  add(oc, cyl(.5, 1.1), black, { at: [-1.7, 0, 0], rot: [0, 0, H] }); add(oc, box(.5, .4, .4, .06), mat(0x2f6fd0), { at: [-1.75, .62, 0] }); add(oc, tube(curve([[-1.75, .8, 0], [-1.8, 1.3, -.2], [-2.3, 1.7, -.8]]), .07), rubber);
  add(oc, tube(curve([[.5, .4, -.1], [.5, 1, -.1], [.55, 1.7, -.1], [.75, 2.2, -.1]]), .09), red); add(oc, tube(curve([[-.4, .4, -.1], [-.4, 1, -.1], [-.45, 1.7, -.1], [-.75, 2.2, -.1]]), .09), blue);
  many(oc, cyl(.15, .16), brass, [[.5, .45, -.1], [-.4, .45, -.1]]);

  const airD = dots(root, 16, .1, 0x1c6fc0), exD = dots(root, 14, .1, 0xa32d20), inFlow = [...IN.path.filter(p => p[0] > -3.8)].reverse(), exFlow = [...exPath, [4.2, 4.9]];
  let adv = 0, flow = 0, sw = 0;
  return {
    update(dt) {
      const T = tune(st), deg = st.deg, y = pose(deg, { piston, rod, crank }), s = strokeOf(deg), ease = clamp(dt * 4);
      adv += (T.adv - adv) * (ease || 1); sw += ((T.high ? 1 : 0) - sw) * (ease || 1);
      const mid = IN_MID - adv, lo = bump(deg, mid, LOW.half) * mm(LOW.mm), hi = bump(deg, mid, HIGH.half) * mm(HIGH.mm), li = T.high ? Math.max(lo, hi) : lo, le = bump(deg, EX_MID, EX_HALF) * mm(9);
      vi.set(li, deg - mid); ve.set(le, deg - EX_MID); vi.k.rotation.z = ve.k.rotation.z = -deg / 2 * D;
      outer.position.y = STEM - hi; pin.position.x = mix(.4, .27, sw);
      chain(deg * D * .29);
      ph.rotation.z = -deg / 2 * D; rotor.rotation.z = -adv / 2 * D;
      spool.position.x = mix(-.12, .16, clamp(adv / 40));
      gas.fit(y + .5, 4.5); gasTone(gas.m.color, s, deg % 180 / 180);
      gas.m.opacity = s === 2 ? .85 : .6;
      spark.scale.setScalar(.01 + clamp(1 - Math.abs(deg - 356) / 16) * 2.6);
      if (st.playing) flow += dt * (.35 + st.rpm / 9000);
      airD.set(i => [...along(inFlow, (i / 16 + flow) % 1), -.1, i / 16 < li * 2.6 ? 1 : 0]); exD.set(i => [...along(exFlow, (i / 14 + flow) % 1), -.12, clamp(le * 5)]);
    }
  };
}

/** กราฟระยะยกวาล์วเทียบองศาเพลา แรเงาช่วงที่เปิดพร้อมกัน */
function chart(st) {
  const T = tune(st), x = d => 20 + (d - 480) / 500 * 330, y = v => 118 - v * 8.4, line = (mid, half, h) => { const p = []; for (let d = mid - half; d <= mid + half; d += 5) p.push(`${x(d).toFixed(1)} ${y(h * bump(d, mid, half)).toFixed(1)}`); return 'M' + p.join('L'); };
  const d0 = st.deg < 260 ? st.deg + 720 : st.deg, a = x(720 + T.open), b = x(720), now = d0 >= 480 && d0 <= 980 ? `<path d="M${x(d0).toFixed(1)} 14V118" stroke="#1b2233" stroke-width="1.5" stroke-dasharray="4 3"/>` : '';
  return `<figcaption>ระยะยกวาล์วใน 1 รอบการทำงาน</figcaption><svg viewBox="0 0 370 150" role="img" aria-label="กราฟระยะยกวาล์วไอเสียและไอดี">
  ${T.overlap ? `<rect x="${a.toFixed(1)}" y="14" width="${(b - a).toFixed(1)}" height="104" fill="#f7c21e" opacity=".45"/>` : ''}<path d="M20 118H352M${x(720)} 118v5" stroke="#1b2233" stroke-width="1.5"/>
  <path d="${line(EX_MID, EX_HALF, 9)}" fill="none" stroke="#c7452f" stroke-width="3"/><path d="${line(720 + T.mid, T.half, T.mm)}" fill="none" stroke="#2f7fd0" stroke-width="3"/>${now}
  <text x="${x(610)}" y="${y(9) - 6}" text-anchor="middle" font-size="13" fill="#c7452f">ไอเสีย</text><text x="${x(720 + T.mid).toFixed(1)}" y="${(y(T.mm) - 6).toFixed(1)}" text-anchor="middle" font-size="13" fill="#1f5fa8">ไอดี ${T.mm} มม.</text><text x="${x(720)}" y="138" text-anchor="middle" font-size="12">ศูนย์ตายบน</text></svg>
  <p class="legend"><i style="--k:#f7c21e"></i>วาล์วเหลื่อม ${Math.round(T.overlap)}°</p>`;
}

export default {
  id: 'vvt', title: 'วาล์วแปรผัน', en: 'Variable valve timing and lift',
  view: { from: [-6, 5, 25], at: [-2.3, 3, 0], size: [13.4, 11.8], turn: 60 },
  state: { deg: 40, rpm: 3000, mode: 'auto', fault: 'none', loop: null },
  build,
  tick: turn(720),
  live: st => { const T = tune(st); return `<b>เปิดไอดีเร็วขึ้น ${Math.round(T.adv)}°</b><span>${T.high ? 'ลูกเบี้ยวสูง' : 'ลูกเบี้ยวเตี้ย'} · จังหวะ${STROKES[strokeOf(st.deg)]}</span>`; },
  live_: { chart },
  parts: [
    { id: 'phaser', key: 1, name: 'ชุดปรับองศาลูกเบี้ยว', short: 'ชุดปรับองศา', en: 'Cam phaser', at: [0, 1.75, .3], text: 'ของจริงติดอยู่ปลายเพลาลูกเบี้ยวไอดี ในโมเดลขยายใหญ่ให้เห็นข้างใน เฟืองด้านนอกหมุนตามโซ่' },
    { id: 'vane', key: 1, name: 'ใบพัดด้านใน', en: 'Vane rotor', at: [.5, 0, .3], text: 'ยึดกับเพลาลูกเบี้ยว ขยับได้เล็กน้อยเทียบกับเฟืองด้านนอก จึงเลื่อนเวลาเปิดวาล์วได้' },
    { id: 'advoil', name: 'น้ำมันฝั่งเปิดเร็ว', en: 'Advance chamber', text: 'สีส้ม น้ำมันเครื่องแรงดันสูงเข้าห้องนี้ ดันใบพัดให้หมุนล้ำหน้า วาล์วจึงเปิดเร็วขึ้น' },
    { id: 'retoil', name: 'น้ำมันฝั่งเปิดช้า', en: 'Retard chamber', text: 'สีฟ้า น้ำมันเข้าห้องนี้ ดันใบพัดกลับ วาล์วจึงเปิดช้าลง' },
    { id: 'ocv', key: 1, name: 'วาล์วควบคุมน้ำมัน', en: 'Oil control valve', at: [1.1, .2, 0], text: 'กล่อง ECU สั่งขดลวดให้เลื่อนแกนทองเหลือง เลือกว่าน้ำมันจะไปห้องสีส้มหรือสีฟ้า' },
    { id: 'cam', key: 1, name: 'ลูกเบี้ยวเตี้ย', en: 'Low-lift cam', at: [0, .28, .3], text: 'สีฟ้า ยกวาล์ว 7 มม. ใช้ตอนรอบต่ำและรอบกลาง อากาศไหลเร็วและผสมกับน้ำมันได้ดี' },
    { id: 'highcam', name: 'ลูกเบี้ยวสูง', en: 'High-lift cam', text: 'สีส้ม ยกวาล์ว 11 มม. และเปิดนานกว่า ใช้ตอนรอบสูงที่ต้องการอากาศมาก' },
    { id: 'tappet', key: 1, name: 'ถ้วยรับลูกเบี้ยว', en: 'Switchable tappet', at: [-.4, -.05, .05], text: 'วงนอกขยับตามลูกเบี้ยวสูงตลอดเวลา แต่จะกดวาล์วก็ต่อเมื่อสลักล็อกไว้กับวงใน' },
    { id: 'pin', name: 'สลักล็อก', en: 'Locking pin', text: 'สีเขียว แรงดันน้ำมันดันให้ล็อกวงนอกกับวงในที่ 5,000 รอบ/นาที วาล์วจึงเปลี่ยนไปใช้ลูกเบี้ยวสูง' },
    { id: 'invalve', key: 1, name: 'วาล์วไอดี', en: 'Intake valve', at: [0, .9, .1], text: 'ตัวที่ถูกปรับเวลาและระยะยก' },
    { id: 'exvalve', key: 1, name: 'วาล์วไอเสีย', en: 'Exhaust valve', at: [0, .9, .1], text: 'ในโมเดลนี้เปิดปิดเวลาเดิมเสมอ บางรุ่นปรับได้ทั้งสองฝั่ง' },
    { id: 'spring', name: 'สปริงวาล์ว', en: 'Valve spring', text: 'ดันวาล์วให้ปิดตามหลังลูกเบี้ยว' },
    { id: 'chain', key: 1, name: 'โซ่ราวลิ้น', en: 'Timing chain', at: [.5, .2, -1.4], text: 'หมุนเฟืองของชุดปรับองศาตามเพลาข้อเหวี่ยง' },
    { id: 'plug', name: 'หัวเทียน', en: 'Spark plug', text: 'จุดประกายปลายจังหวะอัด' },
    { id: 'piston', key: 1, name: 'ลูกสูบ', en: 'Piston', at: [.8, -.2, .1], text: 'เลื่อนลงดูดอากาศผ่านวาล์วไอดี' },
    { id: 'jacket', key: 1, name: 'ช่องน้ำหล่อเย็น', en: 'Water jacket', at: [1.75, 3, 0], text: 'น้ำไหลรอบกระบอกสูบเพื่อพาความร้อนออก' },
    { id: 'head', name: 'ฝาสูบ', en: 'Cylinder head', text: 'ที่อยู่ของวาล์วและเพลาลูกเบี้ยวคู่' }
  ],
  overview: `<p class="lead">เครื่องยนต์รอบต่ำกับรอบสูงต้องการเวลาเปิดวาล์วไม่เท่ากัน วาล์วแปรผันจึงปรับเวลาและระยะยกให้เหมาะกับแต่ละรอบ</p>
  <p>ถ้าลูกเบี้ยวตายตัว ช่างต้องเลือกว่าจะให้แรงรอบต่ำหรือรอบสูง ระบบนี้ให้ได้ทั้งสองอย่าง โดยใช้<b>แรงดันน้ำมันเครื่อง</b>เป็นตัวขยับ</p>
  <h3>ปรับได้ 2 แบบ</h3>
  <table><thead><tr><th>แบบ</th><th>ปรับอะไร</th><th>ทำอย่างไร</th></tr></thead><tbody><tr><td>ปรับองศา</td><td>เปิดเร็วหรือช้า</td><td>หมุนเพลาลูกเบี้ยวล้ำหน้าโซ่</td></tr><tr><td>ปรับระยะยก</td><td>เปิดมากหรือน้อย</td><td>สลับลูกเบี้ยวเตี้ยกับสูง</td></tr></tbody></table>
  <p>แต่ละค่ายตั้งชื่อต่างกัน เช่น VVT-i และ VTEC บางรุ่นมีแบบเดียว บางรุ่นมีทั้งสองแบบ กลไกข้างในก็ไม่เหมือนกันทุกยี่ห้อ โมเดลนี้แสดงหลักการร่วมกัน</p>
  <h3>วาล์วเหลื่อมคืออะไร</h3><p>ช่วงสั้น ๆ ที่วาล์วไอเสียยังปิดไม่สนิท แต่วาล์วไอดีเปิดแล้ว ที่รอบกลางและสูง ไอเสียที่พุ่งออกช่วยดึงไอดีตามเข้ามา แต่ที่รอบเดินเบาถ้าเหลื่อมมาก ไอเสียจะย้อนกลับ เครื่องจะสั่น</p>
  <p class="note">ค่าองศาและระยะยกในบทนี้เป็นค่าตัวอย่างเพื่อการเรียน ของจริงต่างกันไปตามรุ่น</p>`,
  steps: [
    { title: 'รอบเดินเบา', text: 'ไม่เลื่อนองศา ใช้ลูกเบี้ยวเตี้ย วาล์วไม่เหลื่อมกัน เครื่องจึงเดินเรียบ', set: { rpm: 800, mode: 'auto', fault: 'none' }, focus: 'vane' },
    { title: 'รอบกลาง เปิดไอดีเร็วขึ้น', text: 'น้ำมันเข้าห้องสีส้ม ดันใบพัดล้ำหน้า 20° ของเพลาลูกเบี้ยว เท่ากับ 40° ของเพลาข้อเหวี่ยง ได้แรงบิดดีและประหยัด', set: { rpm: 3000, mode: 'auto', fault: 'none' }, focus: 'advoil' },
    { title: 'รอบสูง เปลี่ยนลูกเบี้ยว', text: 'เกิน 5,000 รอบ/นาที สลักสีเขียวล็อก วาล์วเปลี่ยนไปใช้ลูกเบี้ยวสีส้ม ยก 11 มม. อากาศเข้าได้มากขึ้น', set: { rpm: 6000, mode: 'auto', fault: 'none' }, focus: 'pin' },
    { title: 'ใครเป็นคนสั่ง', text: 'กล่อง ECU อ่านรอบเครื่อง คันเร่ง และอุณหภูมิ แล้วสั่งวาล์วควบคุมน้ำมันให้เลื่อนแกนไปตำแหน่งที่ต้องการ', set: { rpm: 4000, mode: 'auto', fault: 'none' }, focus: 'ocv' }
  ],
  controls: [
    { type: 'html', live: 'chart' },
    { type: 'range', key: 'rpm', label: 'ความเร็วรอบ', min: 800, max: 8000, step: 100, fmt: v => v.toLocaleString() + ' รอบ/นาที' },
    { type: 'range', key: 'deg', label: 'หมุนเพลาด้วยมือ', min: 0, max: 719, step: 1, fmt: v => Math.round(v) + '°', pause: true },
    { type: 'seg', key: 'mode', label: 'ระบบวาล์วแปรผัน', options: [['auto', 'ทำงาน'], ['off', 'ปิด']] },
    { type: 'seg', key: 'fault', label: 'จำลองอาการเสีย', options: [['none', 'ปกติ'], ['stuck', 'วาล์วน้ำมันค้าง']] }
  ],
  readout: st => {
    const T = tune(st), bad = st.fault === 'stuck', o = Math.round(T.open);
    return {
      big: [Math.round(T.overlap) + '°', 'ช่วงที่วาล์วเปิดเหลื่อมกัน'],
      rows: [['วาล์วไอดีเริ่มเปิด', o < 0 ? `ก่อนศูนย์ตายบน ${-o}°` : `หลังศูนย์ตายบน ${o}°`], ['ระยะยก', T.mm + ' มม.'], ['เปิดนาน', T.half * 2 + '°'], ['เพลาลูกเบี้ยวเลื่อน', (T.adv / 2).toFixed(0) + '°']],
      note: bad ? '<b>วาล์วควบคุมน้ำมันค้าง</b> องศาค้างที่ตำแหน่งเปิดเร็วตลอด ที่รอบเดินเบาไอเสียย้อนเข้า เครื่องจะสั่นหรือดับ สาเหตุที่พบบ่อยคือน้ำมันเครื่องสกปรกหรือไม่เปลี่ยนตามกำหนด' : st.mode === 'off' ? 'ปิดระบบแล้วค่าคงที่ทุกรอบ ลองเลื่อนรอบเครื่อง จะเห็นว่ากราฟไม่เปลี่ยน' : 'เพลาลูกเบี้ยวหมุนครึ่งหนึ่งของเพลาข้อเหวี่ยง เลื่อนเพลาลูกเบี้ยว 20° จึงเท่ากับ 40° ของเพลาข้อเหวี่ยง',
      warn: bad
    };
  },
  quiz: [
    { q: 'ระบบวาล์วแปรผันส่วนใหญ่ใช้อะไรเป็นแรงขยับ', c: ['แรงดันน้ำมันเครื่อง', 'แรงดันลมยาง', 'น้ำหล่อเย็น', 'ไอเสีย'], a: 0, why: 'น้ำมันเครื่องแรงดันสูงดันใบพัดและสลักล็อก น้ำมันเครื่องจึงต้องสะอาดและได้ระดับ' },
    { q: 'รอบเดินเบาควรมีวาล์วเหลื่อมมากหรือน้อย', c: ['มากที่สุด', 'น้อยหรือไม่มี', 'เท่ารอบสูง', 'ไม่เกี่ยวกัน'], a: 1, why: 'เหลื่อมมากที่รอบต่ำ ไอเสียย้อนเข้าไปปนไอดี เครื่องจะสั่น' },
    { q: 'รอบสูงใช้ลูกเบี้ยวสูงเพื่ออะไร', c: ['ลดเสียง', 'ให้อากาศเข้าได้มากในเวลาสั้น', 'ให้หัวเทียนเย็น', 'ลดน้ำหนัก'], a: 1, why: 'รอบสูงแต่ละจังหวะสั้นมาก วาล์วต้องเปิดกว้างและนานขึ้น' },
    { q: 'เพลาลูกเบี้ยวเลื่อนไป 15° เท่ากับกี่องศาของเพลาข้อเหวี่ยง', c: ['7.5°', '15°', '30°', '60°'], a: 2, why: 'เพลาข้อเหวี่ยงหมุนเร็วกว่า 2 เท่า 15 × 2 = 30' },
    { q: 'ไม่เปลี่ยนน้ำมันเครื่องนาน ๆ กระทบระบบนี้อย่างไร', c: ['ไม่กระทบ', 'วาล์วควบคุมน้ำมันอาจค้าง', 'สายพานขาด', 'ยางแบน'], a: 1, why: 'คราบสกปรกทำให้แกนวาล์วควบคุมน้ำมันติด ปรับองศาไม่ได้' }
  ]
};
