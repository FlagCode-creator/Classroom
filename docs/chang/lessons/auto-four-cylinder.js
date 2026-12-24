import { THREE, D, add, many, group, mat, clear, box, cyl, slab, rect, disc, holes, ring, gear, bolts, glow, paint, clamp } from '../kit.js';
import { bump, strokeOf, STROKES, ds, metals, bearing, wholePiston, makeRod, makeValve, makePlug, makeChain, webShape, pose, turn, gasTone, slabGear } from './engine-kit.js';

const P = 2.7, IN_MID = 100, EX_MID = 620, HALF = 110, LIFT = .34, TOP = 4.55, H = Math.PI / 2;
export const X = i => (i - 1.5) * P;
export const ORDERS = { 1342: [1, 3, 4, 2], 1243: [1, 2, 4, 3] };
/** มุมในรอบการทำงานของสูบที่ n (1–4) เมื่อเพลาอยู่ที่ deg */
export const cylDeg = (deg, n, order = '1342') => ((deg - ORDERS[order].indexOf(n) * 180) % 720 + 720) % 720;
/** สูบที่อยู่ในจังหวะระเบิด */
export const firing = (deg, order) => [1, 2, 3, 4].find(n => strokeOf(cylDeg(deg, n, order)) === 2);

function build(root, st) {
  const { cut, alu, deep, steel, forged, rubber, black, gasket } = metals(), casing = group(root), W = P * 4 + .5;
  // เสื้อสูบผ่าหน้า เห็นผนังระหว่างกระบอกสูบ
  const posts = Array.from({ length: 5 }, (_, i) => X(i) - P / 2);
  for (const [i, x] of posts.entries()) add(casing, box(i % 4 ? .4 : .55, 2.95, 1.6, .02), [cut, alu][0], { at: [x + (i === 0 ? -.08 : i === 4 ? .08 : 0), 3, -.82], part: 'block' });
  many(casing, new THREE.CylinderGeometry(1.15, 1.15, 2.95, 40, 1, true, H, Math.PI), ds(0x868f9b, 'turned'), posts.slice(0, 4).map(x => [x + P / 2, 3, 0]), { part: 'block', hull: false });
  add(casing, box(W, 2.95, .1), alu, { at: [0, 3, -1.6], part: 'block' });
  for (const x of posts) { const g = group(casing, { at: [x, 0, 0], rot: [0, H, 0], part: 'block' }); add(g, slab(holes(rect(2.9, 1.9, .3, .1, .62), disc(.5)), .26, .13), mat(0x8f98a3, 'cast')); }
  add(casing, box(W, 3.2, .1), deep, { at: [0, 0, -1.65], part: 'block' });
  // อ่างน้ำมันเครื่อง
  add(casing, box(W, .1, 2.7), mat(0x3a4048, 'powder'), { at: [0, -1.75, -.35], part: 'pan' }); add(casing, box(W, .55, .1), mat(0x3a4048, 'powder'), { at: [0, -1.5, .98], part: 'pan' });
  add(casing, box(W - .15, .22, 2.5, .01), clear(0xc87f14, .8, { roughness: .06 }), { at: [0, -1.6, -.35], part: 'pan' });
  bolts(casing, Array.from({ length: 9 }, (_, i) => [-5 + i * 1.25, -1.34, 1.04, H]), .07, { part: 'pan' });

  // ฝาสูบและฝาครอบ เปิดหน้าให้เห็นชุดวาล์ว
  add(casing, box(W, .05, 1.25), gasket, { at: [0, 4.5, -1], part: 'head' });
  add(casing, box(W, 1, 1.2), alu, { at: [0, 5.03, -1.02], part: 'head' });
  many(casing, box(.95, .5, .06), mat(0x2a3038, 'rubber'), [0, 1, 2, 3].map(i => [X(i), 5.05, -.41]), { part: 'head', hull: false, shadow: false });
  const red = mat(0xb5231d, 'paint');
  add(casing, box(W, 2.5, .1), mat(0x8c1d19, 'paint'), { at: [0, 6.8, -1.55], part: 'cover' }); add(casing, box(W, .14, 1.7), red, { at: [0, 8.08, -.76], part: 'cover' });
  many(casing, box(W - 1.2, .06, .09), red, [-1.3, -1.05, -.45, -.2].map(z => [0, 8.18, z]), { part: 'cover', hull: false });
  for (const x of posts) add(casing, box(.22, 1.5, .5), alu, { at: [x, 6.3, -.6], part: 'head' });
  many(casing, ring(.27, .16, .24), alu, posts.map(x => [x, 6.98, 0, 0, H, 0]), { part: 'head' });
  add(casing, cyl(.15, W + 1.1), mat(0x8f98a4, 'turned'), { at: [-.3, 6.99, 0], rot: [0, 0, H], part: 'cam' });

  // ป้ายเลขสูบ
  const plates = [1, 2, 3, 4].map((n, i) => {
    const t = paint(128, 128, (g, w) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = '#1b2233'; g.font = '700 84px Kanit, sans-serif'; g.textAlign = 'center'; g.fillText(n, 64, 95); }).tex;
    const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false });
    add(root, new THREE.PlaneGeometry(.95, .95), m, { at: [X(i), 8.75, 0], hull: false, shadow: false }); return m;
  });

  // กลไกของแต่ละสูบ แกนข้อเหวี่ยงขนานกับแกน x
  const units = [0, 1, 2, 3].map(i => {
    const u = group(root, { at: [X(i), 0, 0], rot: [0, H, 0] }), crank = group(u, { part: 'crank' }), web = mat(0x9aa3ae, 'brushed');
    for (const z of [.5, -.24]) add(crank, slab(webShape(), .26, z, .04), [web, mat(0x737c88, 'cast')]);
    add(crank, cyl(.24, .6), mat(0xe2e6ea, 'steel'), { at: [0, .9, 0], rot: [H, 0, 0] });
    many(crank, cyl(.33, P / 2 - .48), mat(0xc3cad1, 'turned'), [-1, 1].map(s => [0, 0, s * (P / 4 + .25), H]));
    const piston = wholePiston(u), rod = makeRod(u);
    const v = [[-.5, 'invalve', 0x5f9fd8], [.5, 'exvalve', 0xc7604a]].map(([z, part, color]) => makeValve(group(u, { at: [0, 0, z] }), { x: 0, y: TOP, part, color, lift: LIFT, half: HALF, r: .36, wheel: false }));
    makePlug(root, { at: [X(i), TOP - .05, .18], rot: [.72, 0, 0], k: .62 });
    const m = clear(0x8cc8f0, .5), gas = add(root, new THREE.CylinderGeometry(1.1, 1.1, 1, 36), m, { at: [X(i), 4, 0] }); gas.raycast = () => {};
    const spark = glow(0xffe08a); spark.position.set(X(i), TOP - .1, .5); root.add(spark);
    return { crank, piston, rod, v, m, gas, spark };
  });
  bolts(root, posts.flatMap(x => [-.75, .75].map(z => [x, -.34, z, Math.PI])), .1, { part: 'bearing' });
  for (const x of posts) { const g = group(root, { at: [x, 0, 0], rot: [0, H, 0] }); const b = bearing(g, [0, 0, 0], .72); b.position.z = 0; }

  // ชุดขับเพลาลูกเบี้ยวด้านซ้าย
  const drive = group(root, { at: [-P * 2 - .62, 0, 0], rot: [0, H, 0] }), g1 = group(drive, { part: 'chain' }), g2 = group(drive, { at: [0, 6.99, 0], part: 'chain' });
  add(g1, slabGear(.42, 14, .2), forged); add(g1, cyl(.33, .5), mat(0xc3cad1, 'turned'), { rot: [H, 0, 0] });
  add(g2, slabGear(.84, 28, .2), forged); many(g2, cyl(.15, .21), metals().hole, Array.from({ length: 5 }, (_, i) => { const a = i / 2.5 * Math.PI; return [.5 * Math.cos(a), .5 * Math.sin(a), 0, H]; }), { hull: false, shadow: false });
  bolts(g2, [[0, 0, -.1, -H]], .16);
  const chain = makeChain(drive, [[0, 0, .46], [0, 6.99, .88]], { gap: .17, size: [.13, .09, .2] });
  const pulley = group(root, { at: [-P * 2 - 1.05, 0, 0], rot: [0, 0, H], part: 'pulley' });
  add(pulley, cyl(.95, .16), black); add(pulley, cyl(.84, .24), mat(0x555d68, 'cast')); add(pulley, cyl(.95, .1), black, { at: [0, .15, 0] }); bolts(pulley, [[0, .2, 0]], .2); many(pulley, cyl(.13, .02), rubber, [0, 1, 2, 3].map(i => [.52 * Math.cos(i * H), .21, .52 * Math.sin(i * H)]), { hull: false });
  // ล้อช่วยแรงด้านขวา
  const fly = group(root, { at: [P * 2 + .75, 0, 0], rot: [0, H, 0], part: 'flywheel' });
  add(fly, gear(1.72, 72, .3, .3, .045), mat(0xa2abb6, 'turned')); add(fly, ring(1.35, .3, .4), mat(0x7a838f, 'cast')); bolts(fly, Array.from({ length: 6 }, (_, i) => [.55 * Math.cos(i * 60 * D), .55 * Math.sin(i * 60 * D), .2, H]), .09);
  add(fly, cyl(.33, .9), steel, { at: [0, 0, -.4], rot: [H, 0, 0] });

  const on = new THREE.Color(0xffb020), off = new THREE.Color(0xffffff), dead = new THREE.Color(0x9aa3af);
  return {
    update() {
      const th = st.deg * D;
      units.forEach((u, i) => {
        const n = i + 1, d = cylDeg(st.deg, n, st.order), s = strokeOf(d), ok = st.fault !== 'miss' || n !== 2, y = pose(d, u);
        u.v[0].set(bump(d, IN_MID, HALF) * LIFT, d - IN_MID); u.v[1].set(bump(d, EX_MID, HALF) * LIFT, d - EX_MID);
        gasTone(u.m.color, s, d % 180 / 180, ok); u.m.opacity = s === 2 && ok ? .82 : .45;
        const h = Math.max(4.5 - y - .5, .03); u.gas.scale.y = h; u.gas.position.y = 4.5 - h / 2;
        u.spark.scale.setScalar(.01 + (ok ? clamp(1 - Math.abs(d - 358) / 18) * 2.8 : 0));
        plates[i].color.copy(s === 2 ? ok ? on : dead : off);
      });
      g1.rotation.z = -th; g2.rotation.z = -th / 2; chain(th * .46);
      pulley.rotation.x = fly.rotation.x = th;
      casing.visible = st.casing !== 'hide';
    }
  };
}

const tone = ['#9fd0f2', '#4d93d6', '#ffb13b', '#e59184'];
/** ตารางจังหวะของทั้งสี่สูบ ช่องของช่วงปัจจุบันมีกรอบ */
function chart(st) {
  const now = Math.floor((st.deg % 720) / 180);
  return `<figcaption>จังหวะของแต่ละสูบ</figcaption><table><thead><tr><th>สูบ</th>${[0, 180, 360, 540].map(a => `<th>${a}–${a + 180}°</th>`).join('')}</tr></thead><tbody>${[1, 2, 3, 4].map(n => `<tr><td><b>${n}</b></td>${[0, 1, 2, 3].map(c => { const s = strokeOf(cylDeg(c * 180 + 90, n, st.order)), miss = st.fault === 'miss' && n === 2 && s === 2; return `<td style="background:${miss ? '#d5d8dd' : tone[s]};color:#1b2233;${c === now ? 'box-shadow:inset 0 0 0 3px #1b2233;font-weight:700' : ''}">${miss ? 'ไม่ติด' : STROKES[s]}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
}

export default {
  id: 'four-cylinder', title: 'สี่สูบทำงานสลับกัน', en: 'Inline-four engine',
  view: { from: [-10, 7.5, 24], at: [-.1, 3.3, 0], size: [15.2, 12.2], turn: 75 },
  state: { deg: 400, rpm: 1500, order: '1342', fault: 'none', casing: 'show', loop: null },
  build,
  tick: turn(720),
  live: st => { const n = firing(st.deg, st.order), dead = st.fault === 'miss' && n === 2; return `<b>${dead ? 'สูบ 2 ไม่จุดระเบิด' : `สูบ ${n} กำลังระเบิด`}</b><span>เพลาข้อเหวี่ยง ${Math.round(st.deg)}°</span>`; },
  live_: { chart },
  parts: [
    { id: 'piston', key: 1, name: 'ลูกสูบ', en: 'Piston', at: [0, -.1, 1.1], text: 'มี 4 ลูก ลูกที่ 1 กับ 4 ขึ้นลงพร้อมกัน ลูกที่ 2 กับ 3 ขึ้นลงพร้อมกัน แรงจึงถ่วงกันพอดี' },
    { id: 'rings', name: 'แหวนลูกสูบ', en: 'Piston rings', text: 'กันแก๊สรั่วและกวาดน้ำมันเครื่องออกจากผนัง' },
    { id: 'pin', name: 'สลักลูกสูบ', en: 'Piston pin', text: 'ยึดลูกสูบกับก้านสูบ' },
    { id: 'rod', key: 1, name: 'ก้านสูบ', en: 'Connecting rod', at: [0, 1.5, .1], text: 'ส่งแรงจากลูกสูบแต่ละลูกไปยังเพลาข้อเหวี่ยงเส้นเดียวกัน' },
    { id: 'crank', key: 1, name: 'เพลาข้อเหวี่ยง', en: 'Crankshaft', at: [0, 0, .5], text: 'ข้อเหวี่ยงของสูบ 1 และ 4 อยู่ตรงข้ามกับสูบ 2 และ 3 คือห่างกัน 180°' },
    { id: 'bearing', name: 'แบริ่งหลัก', en: 'Main bearing', text: 'รองรับเพลาข้อเหวี่ยง 5 จุด คั่นทุกสูบ เพลาจึงไม่แอ่น' },
    { id: 'invalve', key: 1, name: 'วาล์วไอดี', en: 'Intake valve', at: [0, .9, .1], text: 'สีฟ้า เปิดในจังหวะดูดของสูบนั้น' },
    { id: 'exvalve', name: 'วาล์วไอเสีย', en: 'Exhaust valve', text: 'สีแดง เปิดในจังหวะคายของสูบนั้น' },
    { id: 'spring', name: 'สปริงวาล์ว', en: 'Valve spring', text: 'ดันวาล์วให้ปิดสนิท' },
    { id: 'cam', key: 1, name: 'เพลาลูกเบี้ยว', en: 'Camshaft', at: [3.9, 6.99, .15], text: 'ลูกเบี้ยวของแต่ละสูบวางทำมุมต่างกัน จึงเปิดวาล์วตามลำดับการจุดระเบิด' },
    { id: 'plug', key: 1, name: 'หัวเทียน', en: 'Spark plug', at: [0, 2.6, 0], text: 'มีสูบละหัว จุดประกายตามลำดับ ไม่ได้จุดพร้อมกัน' },
    { id: 'chain', key: 1, still: 1, name: 'โซ่ราวลิ้น', en: 'Timing chain', at: [-2.69, 2.18, 0.0], text: 'พาเพลาลูกเบี้ยวหมุนครึ่งหนึ่งของเพลาข้อเหวี่ยง ถ้าโซ่ข้ามฟันจังหวะจะเพี้ยนทั้งเครื่อง' },
    { id: 'pulley', key: 1, still: 1, name: 'พูลเลย์หน้าเครื่อง', en: 'Crank pulley', at: [0, .2, .8], text: 'ขับสายพานไปหมุนไดชาร์จ ปั๊มน้ำ และคอมเพรสเซอร์แอร์' },
    { id: 'flywheel', key: 1, still: 1, name: 'ล้อช่วยแรง', en: 'Flywheel', at: [-1.2, 1, 0], text: 'เก็บแรงหมุนให้เรียบ ฟันรอบขอบให้มอเตอร์สตาร์ตมาขบตอนติดเครื่อง' },
    { id: 'block', name: 'เสื้อสูบ', en: 'Cylinder block', text: 'โครงหลักของเครื่อง หล่อเป็นชิ้นเดียวมีกระบอกสูบเรียงกัน 4 กระบอก' },
    { id: 'head', name: 'ฝาสูบ', en: 'Cylinder head', text: 'ปิดด้านบนทั้งสี่สูบ มีช่องไอดีและไอเสียของแต่ละสูบ' },
    { id: 'cover', name: 'ฝาครอบวาล์ว', en: 'Valve cover', text: 'กันน้ำมันเครื่องกระเด็นออก และกันฝุ่นเข้าชุดวาล์ว' },
    { id: 'pan', key: 1, name: 'อ่างน้ำมันเครื่อง', en: 'Oil pan', at: [3.6, -1.5, 1], text: 'เก็บน้ำมันเครื่องไว้ด้านล่าง ให้ปั๊มดูดขึ้นไปหล่อลื่น' }
  ],
  overview: `<p class="lead">เครื่องสูบเดียวให้กำลังเพียง 1 ใน 4 จังหวะ พอมีสี่สูบสลับกันระเบิด จะมีสูบหนึ่งให้กำลังอยู่เสมอ</p>
  <p>ทุก ๆ 180° ที่เพลาหมุน จะมีการระเบิด 1 ครั้ง เครื่องจึงเดินเรียบกว่าและสั่นน้อยกว่าสูบเดียวมาก เลขบนโมเดลที่เป็น<b>สีส้ม</b>คือสูบที่กำลังระเบิด</p>
  <h3>ลำดับการจุดระเบิด 1-3-4-2</h3>
  <p>ถ้าจุดเรียง 1-2-3-4 จะทำไม่ได้ เพราะสูบ 2 กับ 3 ขึ้นถึงด้านบนพร้อมกัน ลำดับ <b>1-3-4-2</b> ตรงกับรูปเพลา และกระจายแรงไม่ให้กดอยู่ปลายเพลาด้านเดียวติดกันนาน</p>
  <table><thead><tr><th>จำนวนสูบ</th><th>ระเบิดทุก ๆ</th><th>คิดจาก</th></tr></thead><tbody><tr><td>1 สูบ</td><td>720°</td><td>720 ÷ 1</td></tr><tr><td>2 สูบ</td><td>360°</td><td>720 ÷ 2</td></tr><tr><td>4 สูบ</td><td>180°</td><td>720 ÷ 4</td></tr><tr><td>6 สูบ</td><td>120°</td><td>720 ÷ 6</td></tr></tbody></table>
  <p class="note">บางรุ่นใช้ลำดับ 1-2-4-3 ซึ่งใช้กับเพลาแบบเดียวกันได้ ต่อสายหัวเทียนผิดลำดับเครื่องจะสะดุดหรือไม่ติด ให้ดูลำดับจากคู่มือหรือที่ตัวเครื่องเสมอ</p>`,
  steps: [
    { title: 'สูบ 1 ระเบิด', text: 'เพลา 360–540° สูบ 1 ถูกดันลง สูบ 4 ลงพร้อมกันแต่อยู่ในจังหวะดูด', set: { loop: [360, 540], deg: 360, order: '1342', fault: 'none' }, focus: 'piston' },
    { title: 'สูบ 3 ระเบิด', text: 'เพลา 540–720° ถึงคิวสูบ 3 ส่วนสูบ 1 เลื่อนขึ้นไล่ไอเสียออก', set: { loop: [540, 720], deg: 540, order: '1342', fault: 'none' }, focus: 'plug' },
    { title: 'สูบ 4 ระเบิด', text: 'เพลาเริ่มรอบใหม่ 0–180° สูบ 4 ให้กำลัง สูบ 1 ลงพร้อมกันเพื่อดูดไอดี', set: { loop: [0, 180], deg: 0, order: '1342', fault: 'none' }, focus: 'crank' },
    { title: 'สูบ 2 ระเบิด', text: 'เพลา 180–360° สูบ 2 ให้กำลังเป็นสูบสุดท้าย แล้ววนกลับไปที่สูบ 1', set: { loop: [180, 360], deg: 180, order: '1342', fault: 'none' }, focus: 'cam' }
  ],
  leaveSteps: { loop: null },
  controls: [
    { type: 'html', live: 'chart' },
    { type: 'range', key: 'rpm', label: 'ความเร็วรอบ', min: 500, max: 7000, step: 100, fmt: v => v.toLocaleString() + ' รอบ/นาที' },
    { type: 'range', key: 'deg', label: 'หมุนเพลาด้วยมือ', min: 0, max: 719, step: 1, fmt: v => Math.round(v) + '°', pause: true },
    { type: 'seg', key: 'order', label: 'ลำดับการจุดระเบิด', options: [['1342', '1-3-4-2'], ['1243', '1-2-4-3']] },
    { type: 'seg', key: 'casing', label: 'ตัวเรือนเครื่อง', options: [['show', 'แสดง'], ['hide', 'ซ่อน']] },
    { type: 'seg', key: 'fault', label: 'จำลองอาการเสีย', options: [['none', 'ปกติ'], ['miss', 'สูบ 2 ไม่จุดระเบิด']] }
  ],
  readout: st => {
    const n = st.fault === 'miss' ? 3 : 4;
    return {
      big: [(st.rpm / 120 * n).toLocaleString('en', { maximumFractionDigits: 1 }), 'ครั้งต่อวินาที ที่เกิดการระเบิด'],
      rows: [['คิดจาก', `${st.rpm.toLocaleString()} ÷ 120 × ${n} สูบ`], ['สูบเดียวได้', (st.rpm / 120).toFixed(1) + ' ครั้ง/วินาที'], ['ห่างกันครั้งละ', '180° ของเพลา']],
      note: n === 3 ? '<b>สูบ 2 ไม่ทำงาน</b> เครื่องสั่นเป็นจังหวะ เร่งไม่ขึ้น กินน้ำมัน ช่างหาสูบที่เสียโดยถอดปลั๊กหัวเทียนหรือหัวฉีดทีละสูบ สูบที่ถอดแล้วรอบเครื่องไม่ตก คือสูบที่ไม่ทำงาน' : 'ยิ่งจำนวนสูบมาก แรงบิดยิ่งต่อเนื่อง เครื่องจึงเดินเรียบขึ้น',
      warn: n === 3
    };
  },
  quiz: [
    { q: 'เครื่อง 4 สูบ 4 จังหวะ ระเบิดทุก ๆ กี่องศาของเพลาข้อเหวี่ยง', c: ['90°', '180°', '360°', '720°'], a: 1, why: 'ครบรอบ 720° แบ่งให้ 4 สูบ เท่ากับสูบละ 180°' },
    { q: 'ลำดับ 1-3-4-2 เมื่อสูบ 3 ระเบิดเสร็จ สูบใดระเบิดต่อ', c: ['สูบ 1', 'สูบ 2', 'สูบ 4', 'สูบ 3 อีกครั้ง'], a: 2, why: 'ลำดับคือ 1 แล้ว 3 แล้ว 4 แล้ว 2' },
    { q: 'ขณะสูบ 1 เลื่อนลงในจังหวะระเบิด สูบใดเลื่อนลงพร้อมกัน', c: ['สูบ 2', 'สูบ 3', 'สูบ 4', 'ไม่มี'], a: 2, why: 'ข้อเหวี่ยงของสูบ 1 และ 4 อยู่ด้านเดียวกัน โดยสูบ 4 อยู่ในจังหวะดูด' },
    { q: 'เครื่อง 4 สูบหมุน 3,000 รอบ/นาที ระเบิดวินาทีละกี่ครั้ง', c: ['25', '50', '100', '200'], a: 2, why: '3,000 ÷ 120 = 25 ครั้งต่อสูบ คูณ 4 สูบ เท่ากับ 100' },
    { q: 'ถอดปลั๊กหัวเทียนสูบ 2 แล้วรอบเครื่องไม่เปลี่ยน แปลว่าอะไร', c: ['สูบ 2 ไม่ทำงานอยู่แล้ว', 'สูบ 2 แข็งแรงที่สุด', 'แบตเตอรี่หมด', 'น้ำมันเครื่องมากไป'], a: 0, why: 'ถ้าสูบนั้นทำงานปกติ ถอดออกแล้วรอบต้องตกและเครื่องสั่นขึ้น' }
  ]
};
