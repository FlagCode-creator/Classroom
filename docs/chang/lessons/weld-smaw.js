import { THREE, add, group, mat, box, cyl, slab, poly, tube, curve, dots, clear, D } from '../kit.js';
import { pins, wire, flow, tile, step, Q, K } from './elec-kit.js';
import { arc, stick, machine, clampOn, strip, tint, M } from './weld-kit.js';

export const HEAT = { ep: ['ลวดเป็นบวก (DCEP)', 'ซึมลึก'], en: ['ลวดเป็นลบ (DCEN)', 'ซึมตื้น ลวดละลายไว'], ac: ['กระแสสลับ (AC)', 'ซึมปานกลาง'] };
/** แรงดันและกระแสตามท่าของลวด; สายดินไม่ต่อ = ไม่ครบวงจร */
export function solve({ pose, earth, a }) {
  if (earth === 'off') return { u: 70, i: 0, lit: false, name: 'วงจรไม่ครบ', say: 'สายดินไม่ได้หนีบชิ้นงาน กระแสไม่มีทางกลับ' };
  if (pose === 'off') return { u: 70, i: 0, lit: false, name: 'ยังไม่แตะ', say: 'มีแรงดันรออยู่ที่ปลายลวด แต่กระแสยังไม่ไหล' };
  if (pose === 'touch') return { u: 5, i: Math.round(a * 1.3), lit: false, name: 'แตะชิ้นงาน', say: 'ลัดวงจรชั่วครู่ ปลายลวดร้อนจัด ค้างไว้ลวดจะติด' };
  if (pose === 'far') return { u: 70, i: 0, lit: false, name: 'ยกสูงเกิน', say: 'ช่องว่างกว้างเกินกว่าอาร์กจะข้ามได้' };
  return { u: Math.round(20 + .04 * a), i: a, lit: true, name: 'เกิดอาร์ก', say: 'กระแสกระโดดข้ามช่องว่างผ่านแก๊สร้อนที่นำไฟฟ้า' };
}
function build(root, st) {
  // ---------- ภาพทั้งวงจร ----------
  const A = group(root); pins(A, { machine: [-5, 2.7, -.6], holder: [3.2, 4.4, .3], rod: [2.3, 2.6, .3], earth: [6.1, 1.4, .3], lead: [-1.2, .25, 2.7], back: [1.2, .2, -2.6], work: [.6, 1.25, 1.2] });
  add(A, box(17, .3, 9, .04), mat(0xb9bec4, 'cast'), { at: [0, -.15, 0] });
  const mc = machine(A, { at: [-5, 0, -1], k: 1.05 });
  add(A, box(6.4, .3, 3.6), M.steel(), { at: [3, .75, .2], part: 'work' }); for (const x of [.2, 5.8]) for (const z of [-1.3, 1.7]) add(A, box(.3, .6, .3), mat(0x3a4250, 'powder'), { at: [x, .3, z], part: 'work' });
  for (const z of [-.55, .95]) add(A, box(4.4, .28, 1.46), M.cut(), { at: [2.6, 1.04, z], part: 'work' }); const old = strip(A, 1.7, { at: [1.3, 1.18, .2], part: 'work', n: 120, pitch: .13 }); old.set(() => [.5, .14]); tint(A, 1.8, .46, { at: [1.3, 1.18, .2], d: .3 });
  const s = stick(A, { d: .13, len: 3.2, k: .8, cable: 'holder', tail: null }); s.g.rotation.z = -.22;
  clampOn(A, { at: [6.15, .78, .3], k: .62 });
  const hot = wire(A, [mc.plus, [mc.plus[0], .16, 2.2], [mc.plus[0] + .4, .16, 3], [5.4, .16, 3], [7.6, .16, 3], [7.6, 3.8, 2.2], [6.2, 4.2, .4], [5.35, 3.6, .2]], 0xb8322a, { r: .15, part: 'lead', bend: .9 }), cold = wire(A, [mc.minus, [mc.minus[0], .16, 1.7], [-2.4, .16, 1.7], [-2.4, .16, -2.6], [7.6, .16, -2.6], [7.9, .78, .3], [7.4, .78, .3]], 0x24272e, { r: .15, part: 'back', bend: .8 });
  const F1 = flow(A, [hot], 40, 0xffd83a, .2), F2 = flow(A, [cold.slice().reverse()], 40, 0x7fd0ff, .2), a1 = arc(A, { at: [2.2, 1.2, .2], k: .5, part: 'work', reach: 16 });
  const sign = tile(A, { at: [-1.1, 1.5, -2], w: 3, h: 1.5, d: .14, size: .5, part: 'machine' });
  // ---------- ภาพขยายปลายลวด ผ่ากลาง ----------
  const Z = group(root, { at: [0, 1.4, 1] }); pins(Z, { core: [2.05, 5.4, .1], flux: [2.75, 4.7, .1], arc: [.55, .75, 0], drop: [.2, 1.15, 0], gas: [2.6, 1, 0], pool: [-.3, -.35, .05], bead: [-3.6, .1, .05], slag: [-4.6, .72, .05] });
  const seg = (list, m, part, d = 3.4, z = 0) => add(Z, slab(poly(list), d, z, .02), m, { part });
  seg([[-8, -3], [8, -3], [8, 0], [1.5, 0], [1.1, -.45], [.4, -.85], [-.6, -1.05], [-2, -1], [-8, -1]], [M.cut(), M.steel()], 'base');
  seg([[-8, -1], [-2, -1], [-1.5, -.4], [-1.75, .1], [-2.2, .42], [-3, .55], [-8, .55]], [mat(0xc9d1d8, 'cut'), M.bead()], 'bead', 2.2);
  const lava = new THREE.MeshBasicMaterial({ color: 0xffa63a, toneMapped: false }); seg([[-2, -1], [-.6, -1.05], [.4, -.85], [1.1, -.45], [1.5, 0], [.9, -.16], [.2, -.22], [-.7, 0], [-1.6, .36], [-2.2, .42], [-1.75, .1], [-1.5, -.4]], lava, 'pool', 2);
  seg([[-8, .55], [-3, .55], [-2.2, .42], [-1.6, .36], [-1.1, .2], [-1.5, .56], [-2.3, .82], [-3.2, .98], [-8, .98]], M.slag(), 'slag', 2.3);
  // ลวดผ่าครึ่ง: เปลือกฟลักซ์ครึ่งหลัง แกนเต็มเส้น
  const R = group(Z, { at: [.08, .32, 0], rot: [0, 0, -15 * D] }), glowTip = mat(0xffc27a, 'steel', { emissive: 0xff7a1a, emissiveIntensity: 1 });
  add(R, new THREE.CylinderGeometry(1.02, 1.02, 7, 36, 1, true, Math.PI / 2, Math.PI), mat(0xa99a86, 'paper', { side: THREE.DoubleSide }), { at: [0, 3.7, 0], part: 'flux', hull: false }); for (const q of [-1, 1]) add(R, box(.48, 7, .05, .01), mat(0xcdbfa9, 'paper'), { at: [q * .78, 3.7, 0], part: 'flux' });
  add(R, cyl(.52, 6.6), mat(0xc8ced5, 'turned'), { at: [0, 3.95, 0], part: 'core' }); add(R, cyl(.52, .3, .54), glowTip, { at: [0, .56, 0], part: 'core', hull: false });
  const gas = add(Z, new THREE.SphereGeometry(1, 36, 20, 0, Math.PI * 2, 0, Math.PI / 2), clear(0x9fd4ff, .2, { side: THREE.DoubleSide }), { at: [0, 0, 0], part: 'gas', hull: false }); gas.scale.set(3.1, 2.3, 1.9); gas.renderOrder = 3;
  const gd = dots(Z, 46, .09, 0xa9dcff), dr = dots(group(Z, { part: 'drop' }), 5, .2, 0xffd08a), a2 = arc(Z, { at: [.05, -.12, .1], k: 1.25, part: 'arc', n: 30, reach: 13 }), ball0 = add(Z, new THREE.SphereGeometry(.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd08a, toneMapped: false }), { at: [.1, .4, .3], part: 'drop', hull: false });
  add(Z, tube(curve([[3.6, .5, 0], [5.6, .5, 0]]), .07, 10), mat(0xe07b28), { part: 'base', hull: false }); add(Z, cyl(.22, .5, .01), mat(0xe07b28), { at: [5.8, .5, 0], rot: [0, 0, -Math.PI / 2], part: 'base', hull: false }); tile(Z, { at: [4.6, 1.1, 0], w: 2.4, h: .6, d: .05, text: 'ทิศที่เดิน', size: .34, part: 'base' });
  let t = 0, y = 1.4;
  return { settled: () => st.view, update(dt) {
    t += st.playing ? dt : 0; const r = solve(st), zoom = st.view === 'zoom'; A.visible = !zoom; Z.visible = zoom;
    const to = st.pose === 'off' ? 1.5 : st.pose === 'far' ? .95 : st.pose === 'touch' ? .01 : .17; y += (to - y) * (dt ? 1 - Math.exp(-dt * 7) : 1); s.g.position.set(2.2 - (st.pose === 'off' ? .4 : 0), 1.2 + y, .2);
    const k = r.i ? 1 : 0, q = st.pol === 'ac' ? .02 * Math.sin(t * 6) : t * .09 * (st.pol === 'en' ? -1 : 1); F1(q, k); F2(q, k); a1.set(t, r.lit ? 1 : st.pose === 'touch' && r.i ? .35 : 0, .16, .7); s.tip.visible = r.i > 0;
    mc.show.set(String(st.a)); mc.turn((st.a - 110) / 40); sign.set(`${r.u} V\n${r.i} A`, r.lit ? 0xbfe6cb : r.i ? 0xf5d9a8 : 0xffffff);
    const on = r.lit; a2.set(t, on ? .75 + st.a / 440 : 0, .95, .55); lava.color.set(on ? 0xffa63a : 0x7d858e); lava.color.offsetHSL(0, 0, on ? Math.sin(t * 9) * .02 : 0); gas.visible = on; glowTip.emissiveIntensity = on ? 1 : 0; ball0.visible = on;
    gd.set(i => { const f = (i / 46 + t * .5) % 1, a = i * 2.4, w = .8 + f * 2.2; return [.25 + Math.cos(a) * w, .6 + Math.sin(f * 3.1) * .9 * (i % 3 / 3 + .4), Math.sin(a) * w * .55, on ? 1 - f : 0]; });
    const f = (t * 1.6) % 1; ball0.position.set(.12 - f * .1, .55 - f * .75, .25); ball0.scale.setScalar(.6 + Math.min(1, f * 3) * .6); dr.set(i => { const g = (t * 1.6 + i / 5) % 1; return [.12 - g * .12 + (i % 2 ? .12 : -.1), .5 - g * .7, .3, on ? .35 : 0]; });
  } };
}
const SET = { show: { view: 'set' } }, ZOOM = { show: { view: 'zoom', pose: 'arc', earth: 'on' } };
const N = { view: 'set', pose: 'arc', earth: 'on', pol: 'ep', a: 110 };
export default {
  id: 'smaw', title: 'เชื่อมธูป (SMAW)', en: 'Shielded metal arc welding', view: { from: [2, 9, 22], at: [.4, 2.3, 0], size: [17.4, 9.6], turn: 75 }, state: { ...N }, build, live_: {},
  live: st => { const r = solve(st); return `<b>${r.name}</b><span>${r.u} V · ${r.i} A</span>`; },
  parts: [K('machine', 'เครื่องเชื่อม', 'Welding machine', 'ลดแรงดันให้ต่ำแต่จ่ายกระแสได้สูง', SET), K('holder', 'คีมจับลวด', 'Electrode holder', 'หนีบปลายลวดด้านที่ไม่มีฟลักซ์ ด้ามหุ้มฉนวน', SET), K('rod', 'ลวดเชื่อม (ธูป)', 'Electrode', 'เป็นทั้งขั้วไฟฟ้าและเนื้อโลหะเติม สั้นลงเรื่อย ๆ', SET), K('earth', 'คีมสายดิน', 'Work clamp', 'หนีบเนื้อเหล็กที่ขัดสะอาด หลวมหรือมีสนิมแล้วอาร์กจะแกว่ง', SET), K('lead', 'สายเชื่อม', 'Electrode cable', 'สายทองแดงเส้นใหญ่จากเครื่องไปคีมจับลวด', SET), K('back', 'สายดินงาน', 'Work cable', 'ทางกลับของกระแส ขนาดเท่าสายเชื่อม', SET), K('work', 'ชิ้นงาน', 'Workpiece', 'ขัดสนิม สี และน้ำมันออกก่อนเชื่อม', SET), K('core', 'แกนลวด', 'Core wire', 'เหล็กที่ละลายไปเติมในแนวเชื่อม', ZOOM), K('flux', 'ฟลักซ์หุ้มลวด', 'Flux coating', 'ไหม้เป็นแก๊สคลุม และละลายเป็นสแลก', ZOOM), K('arc', 'อาร์ก', 'Arc', 'กระแสวิ่งผ่านแก๊สร้อนจัดในช่องว่าง', ZOOM), K('drop', 'หยดโลหะ', 'Metal droplet', 'ปลายลวดละลายแล้วพุ่งข้ามอาร์กลงบ่อหลอม', ZOOM), K('gas', 'แก๊สคลุม', 'Shielding gas', 'กันออกซิเจนและไนโตรเจนในอากาศ', ZOOM), K('pool', 'บ่อหลอมละลาย', 'Weld pool', 'เหล็กเหลวของลวดกับชิ้นงานผสมกัน มองบ่อนี้ตอนเชื่อม ไม่มองอาร์ก', ZOOM), K('bead', 'แนวเชื่อม', 'Weld bead', 'บ่อหลอมที่แข็งตัวแล้ว', ZOOM), K('slag', 'สแลก', 'Slag', 'เปลือกคลุมให้เย็นช้า เคาะออกหลังเย็นและก่อนเชื่อมทับ', ZOOM)],
  overview: `<p class="lead">ใช้ลวดหุ้มฟลักซ์เป็นขั้วไฟฟ้า อาร์กละลายทั้งปลายลวดและชิ้นงานให้รวมเป็นเนื้อเดียวกัน</p>
  <h3>จุดอาร์กสองวิธี</h3><ul><li><b>ขีด</b> ลากปลายลวดเบา ๆ เหมือนขีดไม้ขีด เหมาะกับมือใหม่</li><li><b>เคาะ</b> แตะแล้วยกตรง ๆ รอยที่ผิวน้อยกว่า</li></ul><p>แตะแล้วยกขึ้นราวเท่าขนาดแกนลวด ลวด 3.2 มม. ก็ห่างราว 3 มม.</p>
  <h3>แรงดันเปลี่ยนอย่างไร</h3><table><tr><th>จังหวะ</th><th>แรงดัน</th><th>กระแส</th></tr>${[['ยังไม่แตะ', 'off'], ['แตะ', 'touch'], ['เกิดอาร์ก', 'arc']].map(([n, p]) => { const r = solve({ ...N, pose: p }); return `<tr><td>${n}</td><td>${r.u} V</td><td>${r.i} A</td></tr>`; }).join('')}</table>
  <h3>ขั้วไฟ</h3><p>ลวดแต่ละชนิดใช้ขั้วต่างกัน E6013 ใช้ได้ทั้ง AC และ DC ส่วน E7018 ใช้ DC ลวดเป็นบวก หรือ AC ดูข้างกล่องลวดเสมอ</p>
  <p class="note">แรงดันและกระแสเป็นค่าตัวอย่างของลวด 3.2 มม. สแลกที่ร้อนกระเด็นเข้าตาได้ สวมแว่นนิรภัยตอนเคาะ</p>`,
  steps: [step('ต่อวงจรให้ครบ', 'ไฟออกจากเครื่อง ผ่านสายเชื่อม ลวด ชิ้นงาน แล้วกลับทางสายดิน', { ...N, pose: 'off' }, 'machine'), step('ลืมหนีบสายดิน', 'แตะเท่าไรก็ไม่ติด กระแสไม่มีทางกลับ', { ...N, pose: 'touch', earth: 'off' }, 'earth'), step('แตะแล้วยก', 'แตะให้กระแสไหลก่อน แล้วยกขึ้นให้ห่างราว 3 มม. อาร์กจะเกิด', { ...N, pose: 'touch' }, 'rod'), step('อาร์กติดแล้ว', 'แรงดันลดเหลือราว 24 V กระแส 110 A', { ...N }, 'holder'), step('ซูมดูปลายลวด', 'หยดเหล็กข้ามอาร์กลงบ่อหลอม แก๊สจากฟลักซ์คลุมไว้', { ...N, view: 'zoom' }, 'drop'), step('สแลกลอยขึ้นคลุม', 'สแลกเบากว่าเหล็กจึงลอยขึ้น แข็งตัวเป็นเปลือก รอเย็นแล้วเคาะออก', { ...N, view: 'zoom' }, 'slag')],
  controls: [{ type: 'seg', key: 'view', label: 'มุมมอง', options: [['set', 'ทั้งวงจร'], ['zoom', 'ซูมปลายลวด']] }, { type: 'seg', key: 'pose', label: 'ปลายลวด', options: [['off', 'ยังไม่แตะ'], ['touch', 'แตะ'], ['arc', 'ห่าง 3 มม.'], ['far', 'ห่าง 15 มม.']] }, { type: 'seg', key: 'earth', label: 'คีมสายดิน', options: [['on', 'หนีบแน่น'], ['off', 'ไม่ได้หนีบ']] }, { type: 'seg', key: 'pol', label: 'ขั้วไฟ', options: [['ep', 'ลวด +'], ['en', 'ลวด −'], ['ac', 'AC']] }, { type: 'range', key: 'a', label: 'กระแส', min: 90, max: 130, step: 5, fmt: v => v + ' A' }],
  readout: st => { const r = solve(st); return { big: [r.i + ' A', r.name], rows: [['แรงดันที่ปลายลวด', r.u + ' V'], ['กำลังที่อาร์ก', r.lit ? (r.u * r.i / 1000).toFixed(1) + ' kW' : '0 kW'], ['ขั้วไฟ', HEAT[st.pol][0]], ['ผลต่อแนวเชื่อม', HEAT[st.pol][1]]], note: r.say, warn: !r.lit }; },
  quiz: [Q('ฟลักซ์ที่หุ้มลวดทำหน้าที่อะไร', ['สร้างแก๊สคลุมและสแลก', 'ทำให้ลวดแข็ง', 'กันลวดเป็นสนิมอย่างเดียว', 'เพิ่มแรงดันไฟ'], 0, 'ทั้งแก๊สและสแลกกันอากาศไม่ให้ทำปฏิกิริยากับเหล็กเหลว'), Q('แตะลวดแล้วไม่เกิดอะไรเลย ควรตรวจอะไรก่อน', ['คีมสายดิน', 'สีของชิ้นงาน', 'ความยาวโต๊ะ', 'เบอร์กระจก'], 0, 'วงจรไม่ครบ กระแสก็ไม่ไหล'), Q('ระยะอาร์กที่เหมาะกับลวด 3.2 มม. คือ', ['ราว 3 มม.', 'ราว 15 มม.', 'แตะตลอด', 'ราว 10 มม.'], 0, 'ใกล้เคียงขนาดแกนลวด'), Q('ตอนเชื่อมควรมองที่ใดเพื่อคุมแนว', ['บ่อหลอมละลาย', 'แสงอาร์ก', 'คีมจับลวด', 'หน้าปัดเครื่อง'], 0, 'ความกว้างของบ่อบอกว่าเดินเร็วหรือช้าไป'), Q('ทำไมต้องเคาะสแลกก่อนเชื่อมทับ', ['สแลกจะฝังในแนว', 'ให้เครื่องเย็น', 'ให้ลวดยาวขึ้น', 'ให้สีสวย'], 0, 'สแลกไม่หลอมรวมกับเหล็ก กลายเป็นจุดอ่อน')]
};
