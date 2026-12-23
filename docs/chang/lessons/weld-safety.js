import { THREE, add, many, group, mat, box, cyl, ball, rbox, slab, poly, tube, curve, dots, glow, clamp } from '../kit.js';
import { pins, person, tile, step, Q, K } from './elec-kit.js';
import { arc, stick, machine, helmet, M } from './weld-kit.js';

/* กระจกกรองแสงสำหรับเชื่อมธูป: [กระแสไม่เกิน, เบอร์ต่ำสุด, เบอร์แนะนำ] ตามแนวทาง ANSI Z49.1 และ OSHA 1910.133 */
export const SHADE = [[59, 7, 8], [160, 8, 10], [250, 10, 12], [550, 11, 14]];
export const shade = a => { const [, min, rec] = SHADE.find(r => a <= r[0]); return { min, rec }; };
/* ความต้านทานรวมตัวอย่างระหว่างมือถึงพื้น */
const OHM = { dry: 100000, damp: 5000, bare: 1500 }, OCV = 80;
export const shock = skin => OCV / OHM[skin] * 1000;
export function solve(st) {
  const s = shade(st.amp), mA = shock(st.skin), eye = st.mask === 'off' || st.shade < s.min ? 2 : st.shade < s.rec ? 1 : 0;
  const R = [
    ['แสงอาร์ก', eye, st.mask === 'off' ? 'ตาอักเสบจากรังสียูวี' : eye === 2 ? `มืดไม่พอ ต้องเบอร์ ${s.min} ขึ้นไป` : eye ? `ผ่านขั้นต่ำ แนะนำเบอร์ ${s.rec}` : `เบอร์ ${st.shade} ใช้ได้`],
    ['ควันเชื่อม', st.vent === 'on' ? 0 : 2, st.vent === 'on' ? 'ดูดออกก่อนถึงหน้า' : 'ลอยผ่านจมูก'],
    ['ไฟดูด', mA > 30 ? 2 : mA > 5 ? 1 : 0, `ราว ${mA < 1 ? mA.toFixed(1) : Math.round(mA)} mA`],
    ['ไฟไหม้', st.fuel === 'near' ? 2 : 0, st.fuel === 'near' ? 'สะเก็ดตกใส่เชื้อเพลิง' : 'คลุมผ้ากันไฟแล้ว']];
  return { s, mA, R, worst: Math.max(...R.map(r => r[1])), n: R.filter(r => r[1]).length };
}
const TIP = [1.05, 2.92, -.75];
function build(root, st) {
  pins(root, { mask: [-2.2, 5.6, 0], lens: [-1.3, 5.05, .1], glove: [-.55, 3.2, -.75], apron: [-1.65, 2.5, .3], hood: [2.7, 5.2, -.9], fume: [.8, 3.9, -.75], arc: TIP, machine: [5, 2.6, -1.2], fuel: [2.9, .9, 2.3], ext: [6.1, 1.8, 2], curtain: [-3.4, 4.6, -3] });
  add(root, box(17, .3, 9.4, .04), mat(0xb9bec4, 'cast'), { at: [.8, -.15, 0] });
  // คน หน้ากาก ถุงมือ เอี๊ยมหนัง
  const p = person(root, { at: [-2.2, 0, 0], ry: Math.PI / 2, part: 'body', shirt: 0x3d5f86 }); p.look(-1);
  const gear = group(root, { at: [-2.2, 0, 0], rot: [0, Math.PI / 2, 0] }), H = helmet(gear, { at: [0, 5, 0], k: .98 }), le = M.leather();
  add(gear, rbox(1.36, 3, .16, .12), le, { at: [0, 2.7, .5], part: 'apron' }); for (const s of [-1, 1]) add(gear, box(.16, 1, .1), le, { at: [s * .4, 4.3, .42], rot: [-.2, 0, 0], part: 'apron' });
  const gl = group(gear, { part: 'glove' }); for (const [x, y, z, a] of [[.8, 3.12, 1.6, -1], [-.8, 2.45, 0, 0]]) { add(gl, ball(.32), le, { at: [x, y, z] }); add(gl, cyl(.26, .7, .34), le, { at: [x, y + Math.cos(a) * .5, z + Math.sin(a) * .5], rot: [a, 0, 0] }); }
  const red = glow(0xff2a1a); red.position.set(-1.5, 5.05, 0); root.add(red); const zap = glow(0xffd23a); zap.position.set(-.55, 3.2, -.75); root.add(zap);
  // โต๊ะ ชิ้นงาน หัวเชื่อม
  add(root, box(4.4, .22, 2.8), M.steel(), { at: [1.8, 2.6, -.6], part: 'table' }); many(root, box(.22, 2.5, .22), mat(0x3a4250, 'powder'), [[-.2, 1.25, -1.8], [3.8, 1.25, -1.8], [-.2, 1.25, .6], [3.8, 1.25, .6]], { part: 'table' });
  for (const z of [-1.2, -.3]) add(root, box(2.8, .16, .88), M.cut(), { at: [1.7, 2.79, z], part: 'table' });
  const s = stick(root, { d: .07, len: 1.7, k: .42, rod: 'table', holder: 'table', tail: null }); s.g.position.set(...TIP); s.g.rotation.set(0, Math.PI, 0); s.R.rotation.z = 0; s.g.rotation.order = 'YXZ'; s.g.rotation.x = 0; s.g.rotateZ(-.72);
  const A = arc(root, { at: TIP, k: .34, reach: 20 });
  // ฮูดดูดควัน
  const hd = group(root, { part: 'hood' }), gv = mat(0xc9d0d6, 'brushed'); add(hd, cyl(.95, .8, .4, 28, true), mat(0xc9d0d6, 'brushed', { side: THREE.DoubleSide }), { at: [2.65, 4.5, -.9], rot: [0, 0, -.55] }); add(hd, tube(curve([[2.85, 4.85, -.9], [3.4, 5.9, -1.2], [4.6, 6.5, -1.9], [6.4, 6.6, -2.7]]), .36, 60), mat(0x59636f, 'rubber')); many(hd, new THREE.TorusGeometry(.38, .035, 8, 22), gv, [[3.3, 5.75, -1.15, 0, 1.2, -.5], [4.1, 6.35, -1.6, 0, 1.2, 0], [5.2, 6.58, -2.2, 0, 1.2, 0]], { hull: false });
  const fg = group(root, { part: 'fume' }), F = dots(fg, 54, .2, 0x6d7278); F.mesh.material.transparent = true; F.mesh.material.opacity = .4; F.mesh.material.depthWrite = false;
  const up = curve([[1, 3.1, -.75], [.5, 3.9, -.6], [-.7, 4.7, -.2], [-1.4, 5.2, 0], [-1.6, 6.6, 0]]), into = curve([[1, 3.1, -.75], [1.3, 3.7, -.8], [2.1, 4.2, -.9], [2.8, 4.8, -.9]]);
  machine(root, { at: [5, 0, -1.6], k: .86, text: '110' });
  // เชื้อเพลิง ผ้ากันไฟ ถังดับเพลิง ม่าน
  const fu = group(root, { part: 'fuel' }); add(fu, box(1.2, .9, 1), mat(0xc79a62, 'paper'), { at: [2.3, .46, 2.4] }); add(fu, rbox(.7, 1.1, .5, .12), mat(0xc5301f, 'plastic'), { at: [3.4, .55, 2.4] }); add(fu, cyl(.12, .3), mat(0xe8b923), { at: [3.6, 1.2, 2.4] });
  const bl = group(root, { part: 'fuel' }); add(bl, rbox(2.5, .1, 1.7, .04), mat(0xd8d3c4, 'paper'), { at: [2.85, 1.24, 2.4] }); for (const z of [1.58, 3.22]) add(bl, box(2.5, 1.2, .06), mat(0xd8d3c4, 'paper'), { at: [2.85, .62, z] }); for (const x of [1.62, 4.08]) add(bl, box(.06, 1.2, 1.66), mat(0xd8d3c4, 'paper'), { at: [x, .62, 2.4] }); tile(bl, { at: [2.85, .72, 3.27], w: 1.7, h: .44, d: .04, color: 0xd8d3c4, text: 'ผ้ากันไฟ', size: .3 });
  const fire = glow(0xff7a1a); fire.position.set(2.5, 1.2, 2.5); root.add(fire);
  const ex = group(root, { at: [6.1, 0, 2], part: 'ext' }); add(ex, cyl(.44, 1.7), mat(0xc9281c, 'gloss'), { at: [0, .88, 0] }); add(ex, cyl(.18, .3, .12), mat(0x2b303a), { at: [0, 1.86, 0] }); add(ex, box(.7, .1, .16), mat(0x2b303a), { at: [.14, 2.06, 0], rot: [0, 0, .2] }); add(ex, tube(curve([[-.12, 1.9, 0], [-.7, 1.7, .1], [-.62, .9, .2], [-.5, .5, .25]]), .07, 30), mat(0x22252b, 'rubber')); tile(ex, { at: [0, 1, .43], w: .6, h: .6, d: .04, text: 'CO₂', size: .22 });
  const cu = group(root, { at: [-3.2, 0, -3.4], part: 'curtain' }), wave = Array.from({ length: 61 }, (_, i) => [i / 60 * 7.4 - 2.6, Math.sin(i * .9) * .16]); add(cu, slab(poly([...wave, ...wave.slice().reverse().map(([x, z]) => [x, z + .05])]), 5.2, 0, 0), new THREE.MeshStandardMaterial({ color: 0xc8501e, transparent: true, opacity: .72, roughness: .35, side: THREE.DoubleSide }), { rot: [-Math.PI / 2, 0, 0], at: [0, 5.8, 0], hull: false }); add(cu, cyl(.09, 7.8), M.steel(), { at: [1.1, 5.9, 0], rot: [0, 0, Math.PI / 2] }); for (const x of [-2.7, 4.9]) add(cu, cyl(.09, 6), M.steel(), { at: [x, 3, 0] });
  let t = 0;
  return { update(dt) {
    t += st.playing ? dt : 0; const r = solve(st), bad = r.R.map(x => x[1]);
    H.g.visible = st.mask !== 'off'; H.lens.color.setHSL(.4, .5, clamp(.36 - (st.shade - 5) * .04, .03, .4)); gl.visible = st.skin !== 'bare'; bl.visible = st.fuel !== 'near'; fu.visible = !bl.visible;
    A.set(t, .7 + st.amp / 400, .12, .8); red.scale.setScalar(bad[0] ? .6 + bad[0] * .7 + Math.sin(t * 9) * .2 : .01); zap.scale.setScalar(bad[2] ? .8 + bad[2] * .8 + Math.sin(t * 23) * .3 : .01); fire.scale.setScalar(st.fuel === 'near' ? 2.2 + Math.sin(t * 13) * .5 : .01);
    const c = st.vent === 'on' ? into : up; F.set(i => { const q = (i / 54 + t * .3) % 1, v = c.getPoint(q), a = i * 2.4, w = st.vent === 'on' ? .22 : .16 + q * .55; return [v.x + Math.cos(a) * w * (i % 5 / 5), v.y + Math.sin(a) * w * (i % 7 / 7), v.z + Math.sin(a * 1.7) * w, (.5 + q * (st.vent === 'on' ? .5 : 1.5)) * (1 - q ** 4)]; });
  } };
}
const OK = { mask: 'on', shade: 10, amp: 110, skin: 'dry', vent: 'on', fuel: 'far' };
export default {
  id: 'safety', title: 'ความปลอดภัยงานเชื่อม', en: 'Welding safety', view: { from: [6, 8, 19], at: [1.3, 3, 0], size: [16.6, 9.6], turn: 80 }, state: { ...OK }, build, live_: {},
  live: st => { const r = solve(st); return `<b>${r.n ? `พบ ${r.n} จุดเสี่ยง` : 'พร้อมเชื่อม'}</b><span>${r.n ? r.R.filter(x => x[1]).map(x => x[0]).join(' · ') : 'ครบทั้งสี่เรื่อง'}</span>`; },
  parts: [K('mask', 'หน้ากากเชื่อม', 'Welding helmet', 'บังหน้าและคอจากแสง ความร้อน และสะเก็ด'), K('lens', 'กระจกกรองแสง', 'Filter lens', 'กันรังสียูวีและอินฟราเรด เลขมากยิ่งมืด เลือกตามกระแส'), K('glove', 'ถุงมือหนัง', 'Leather gloves', 'กันร้อนและกันไฟดูด ใช้ได้เฉพาะตอนแห้งและไม่ขาด'), K('apron', 'เอี๊ยมหนัง', 'Leather apron', 'กันสะเก็ดโลหะ ผ้าใยสังเคราะห์ละลายติดผิวได้'), K('hood', 'ฮูดดูดควัน', 'Fume extractor', 'ตั้งปากดูดใกล้อาร์ก ให้ควันไม่ผ่านหน้า'), K('fume', 'ควันเชื่อม', 'Welding fume', 'ฝุ่นโลหะละเอียดและแก๊ส เหล็กชุบสังกะสีให้ควันที่ทำให้เป็นไข้'), K('arc', 'อาร์ก', 'Arc', 'ร้อนหลายพันองศา ปล่อยยูวีแรงจนผิวไหม้คล้ายแดดเผา'), K('machine', 'เครื่องเชื่อม', 'Welding machine', 'มีไฟที่หัวเชื่อมแม้ยังไม่เชื่อม ปิดเครื่องก่อนเปลี่ยนสาย'), K('fuel', 'เชื้อเพลิงใกล้งาน', 'Combustibles', 'กล่อง น้ำมัน ผ้า ย้ายออกอย่างน้อย 11 เมตร ย้ายไม่ได้ให้คลุมผ้ากันไฟ'), K('ext', 'ถังดับเพลิง', 'Fire extinguisher', 'วางให้หยิบถึงก่อนเริ่มงานทุกครั้ง'), K('curtain', 'ม่านกันแสง', 'Welding curtain', 'กันแสงอาร์กเข้าตาคนที่เดินผ่าน')],
  overview: `<p class="lead">งานเชื่อมมีอันตรายหลักสี่เรื่อง แสง ควัน ไฟดูด และไฟไหม้ ตรวจครบก่อนจุดอาร์กทุกครั้ง</p>
  <h3>เลือกกระจกตามกระแส</h3><table><tr><th>กระแสเชื่อมธูป</th><th>เบอร์ต่ำสุด</th><th>เบอร์แนะนำ</th></tr>${[['ต่ำกว่า 60 A', 0], ['60–160 A', 1], ['161–250 A', 2], ['251–550 A', 3]].map(([n, i]) => `<tr><td>${n}</td><td>${SHADE[i][1]}</td><td>${SHADE[i][2]}</td></tr>`).join('')}</table>
  <h3>ก่อนเริ่มงาน</h3><ol><li>สวมหน้ากาก แว่นนิรภัย ถุงมือแห้ง เอี๊ยมหนัง และรองเท้าหุ้มข้อ</li><li>เปิดพัดลมดูดควัน ตั้งปากดูดใกล้จุดเชื่อม</li><li>ตรวจสาย หัวจับ และสายดิน ไม่มีรอยแตก พื้นแห้ง</li><li>ย้ายหรือคลุมเชื้อเพลิง วางถังดับเพลิงใกล้มือ</li><li>บอกคนรอบข้าง แล้วค่อยลดหน้ากาก</li></ol>
  <p>เลิกงานแล้วเฝ้าดูต่ออย่างน้อย 30 นาที สะเก็ดที่ซ่อนอยู่ติดไฟทีหลังได้</p>
  <div class="danger"><b>ห้ามทำ</b> เชื่อมถังที่เคยใส่น้ำมันหรือสารไวไฟ เชื่อมในที่อับอากาศคนเดียว หรือมองอาร์กด้วยตาเปล่า ฝึกจริงต้องมีครูช่างเชื่อมคุมทุกครั้ง</div>`,
  steps: [step('มองอาร์กด้วยตาเปล่า', 'ยูวีเผากระจกตาในไม่กี่วินาที แต่มักเริ่มปวดตอนกลางคืน ช่างเรียกว่าตาเชื่อม', { ...OK, mask: 'off' }, 'mask'), step('ก้มหน้าอยู่เหนือควัน', 'ควันลอยตามอากาศร้อนขึ้นมาผ่านหน้าพอดี หน้ากากเชื่อมธรรมดาไม่กรองควัน', { ...OK, vent: 'off' }, 'fume'), step('มือเปียกจับหัวเชื่อม', 'ไฟ 80 V ผ่านมือเปียกได้ราว 53 mA เกินระดับที่กล้ามเนื้อเกร็งจนปล่อยมือไม่ได้', { ...OK, skin: 'bare' }, 'glove'), step('เชื้อเพลิงอยู่ใกล้', 'สะเก็ดร้อนกระเด็นไปได้ไกลถึง 11 เมตร', { ...OK, fuel: 'near' }, 'fuel'), step('พร้อมเชื่อม', 'สวมครบ ดูดควัน มือแห้ง คลุมเชื้อเพลิง ถังดับเพลิงใกล้มือ', { ...OK }, 'ext')],
  controls: [{ type: 'range', key: 'amp', label: 'กระแสเชื่อม', min: 50, max: 300, step: 10, fmt: v => v + ' A' }, { type: 'seg', key: 'mask', label: 'หน้ากาก', options: [['on', 'สวม'], ['off', 'ไม่สวม']] }, { type: 'range', key: 'shade', label: 'กระจกเบอร์', min: 5, max: 14, step: 1, fmt: v => 'เบอร์ ' + v }, { type: 'seg', key: 'skin', label: 'มือ', options: [['dry', 'ถุงมือแห้ง'], ['damp', 'ถุงมือชื้น'], ['bare', 'มือเปล่าเปียก']] }, { type: 'seg', key: 'vent', label: 'ดูดควัน', options: [['on', 'เปิด'], ['off', 'ปิด']] }, { type: 'seg', key: 'fuel', label: 'เชื้อเพลิงใกล้งาน', options: [['far', 'คลุมผ้ากันไฟ'], ['near', 'วางเปิดไว้']] }],
  readout: st => { const r = solve(st); return { big: [r.n ? r.n + ' จุด' : 'ปลอดภัย', r.n ? 'ต้องแก้ก่อนเชื่อม' : 'ผ่านทั้งสี่เรื่อง'], rows: r.R.map(x => [x[0], x[2]]), note: `กระแส ${st.amp} A ใช้กระจกเบอร์ ${r.s.rec} ค่ากระแสผ่านร่างกายเป็นค่าตัวอย่าง คิดจากไฟขณะยังไม่เชื่อม 80 V`, warn: r.worst > 0 }; },
  quiz: [Q('เชื่อมธูปที่ 110 A ควรใช้กระจกเบอร์ใด', ['เบอร์ 10', 'เบอร์ 5', 'เบอร์ 7', 'แว่นกันแดด'], 0, 'ช่วง 60–160 A ต่ำสุดเบอร์ 8 แนะนำเบอร์ 10'), Q('อาการปวดตาจากแสงเชื่อมมักเกิดเมื่อใด', ['หลายชั่วโมงหลังมองอาร์ก', 'ทันทีที่มอง', 'หลังหนึ่งเดือน', 'เฉพาะคนใส่แว่น'], 0, 'ยูวีทำให้กระจกตาอักเสบ อาการมาช้า'), Q('ถุงมือหนังที่ชื้นเหงื่อควรทำอย่างไร', ['เปลี่ยนคู่แห้ง', 'ใส่ต่อได้', 'พรมน้ำให้เย็น', 'ถอดแล้วใช้มือเปล่า'], 0, 'ความชื้นทำให้ไฟผ่านง่ายขึ้นหลายสิบเท่า'), Q('ปากดูดควันควรอยู่ตรงไหน', ['ใกล้จุดเชื่อม', 'เหนือศีรษะช่าง', 'หน้าประตู', 'ใต้โต๊ะ'], 0, 'ควันถูกดูดก่อนลอยผ่านหน้า'), Q('เชื่อมเสร็จแล้วต้องเฝ้าไฟต่ออย่างน้อยเท่าไร', ['30 นาที', '1 นาที', 'ไม่ต้องเฝ้า', '5 นาที'], 0, 'สะเก็ดที่ซ่อนอยู่อาจลุกทีหลัง')]
};
