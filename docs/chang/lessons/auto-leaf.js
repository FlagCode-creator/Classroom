import { THREE, D, add, many, group, mat, box, cyl, poly, slab, rbox, ring, lathe, curve, tube, bolts, clamp, mix } from '../kit.js';
import { ds, metals } from './engine-kit.js';
import { makeWheel, makeDisc, strut, ease } from './chassis-kit.js';
import { screen, ink } from './show-kit.js';

const H = Math.PI / 2, LEAVES = [1, .92, .76, .6, .44, .3];
/** ระยะยุบของแหนบ (มม.) ; load กก. ต่อข้าง, n แผ่น, แหนบช่วยทำงานเมื่อยุบเกิน 60 มม. */
export function sag(load, n = 5, helper = false) { const k = 6 * n, k2 = helper ? 38 : 0, f = load * 9.81 / k; return f <= 60 || !k2 ? f : 60 + (load * 9.81 - 60 * k) / (k + k2); }
const FAULTS = { broken: '<b>แหนบหัก</b> รถเอียงข้างเดียว ดังเอี๊ยดหรือกึก ห้ามบรรทุกต่อ เพลาอาจหลุดศูนย์', ubolt: '<b>สาแหรกหลวม</b> แหนบขยับบนเพลา แล้วขาดตรงกลาง ขันตามค่าแรงบิดและขันซ้ำหลังวิ่ง 500 กม.', bush: '<b>บูชหูแหนบแห้ง</b> ดังเอี๊ยดอ๊าดทุกหลุม อัดจาระบีหรือเปลี่ยนบูช' };

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu } = metals(), HL = 6, FE = [-HL, 3.1], tone = mat(0x4b5563, 'steel'), tone2 = mat(0x5d6978, 'steel');   // หูหน้ายึดตาย หูหลังอยู่บนโตงเตง
  const fr = group(root); add(fr, slab(poly([[-9, 4.2], [9.4, 4.2], [9.4, 5.4], [-9, 5.4]]), .7, .35), mat(0x2f3740, 'powder'), { part: 'frame' }); add(fr, slab(poly([[-9, 4.35], [9.4, 4.35], [9.4, 5.25], [-9, 5.25]]), .04, .37), mat(0x3d4652, 'powder'), { hull: false, part: 'frame' }); for (const x of [-8, -3, 2, 7.6]) { add(fr, cyl(.18, .1), steel, { at: [x, 4.8, .4], rot: [H, 0, 0], part: 'frame' }); add(fr, rbox(.7, .8, 7, .08), mat(0x2f3740, 'powder'), { at: [x, 4.8, -3.6], part: 'frame' }); }
  add(fr, slab(poly([[-6.7, 4.3], [-5.3, 4.3], [-5.55, 2.75], [-6.45, 2.75]]), .95, .48), forged, { part: 'hanger' }); add(fr, slab(poly([[5.6, 4.3], [7.2, 4.3], [6.85, 3.6], [6, 3.6]]), .95, .48), forged, { part: 'hanger' }); bolts(fr, [[-6, 3.1, .6, H], [6.42, 3.85, .6, H]], .24, { part: 'hanger' });
  // กระบะและของบรรทุก
  add(fr, rbox(17, .25, 7.4, .05), mat(0xb5231d, 'paint'), { at: [0, 5.75, -3.4], part: 'bed' }); add(fr, rbox(17, 1.8, .16, .05), mat(0xb5231d, 'paint'), { at: [0, 6.7, -7], part: 'bed' }); for (const x of [-8.4, 8.4]) add(fr, rbox(.16, 1.8, 7.2, .05), mat(0xb5231d, 'paint'), { at: [x, 6.7, -3.4], part: 'bed' }); const sacks = Array.from({ length: 12 }, (_, i) => add(fr, rbox(2.5, .85, 2, .3), mat([0xd9c08a, 0xcdb27a, 0xe2cd9c][i % 3], 'paper'), { at: [-4.2 + i % 4 * 2.8, 6.3 + (i / 4 | 0) * .88, -2.2 - i % 2 * .5], rot: [0, (i * 1.7 % 1 - .5) * .1, 0], part: 'load' }));
  // เพลาแข็ง
  const axl = group(root); add(axl, cyl(.62, 9), mat(0x59697a, 'cast'), { at: [0, 0, -3], rot: [H, 0, 0], part: 'axle' }); add(axl, new THREE.SphereGeometry(1.5, 40, 28), mat(0x59697a, 'cast'), { at: [0, 0, -5.6], part: 'axle' }); const w = makeWheel(axl, { R: 2.9, r: 1.65, w: 1.9, at: [0, 0, 2.75] }); w.traverse(o => { if (o.userData.hull) o.visible = false; if (!o.material) return; const f = m => { m = m.clone(); m.transparent = true; m.opacity = .16; m.depthWrite = false; return m; }; o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material); o.castShadow = false; }); add(axl, cyl(1.35, .5), mat(0x6d747e, 'cast'), { at: [0, 0, 1.5], rot: [H, 0, 0], part: 'drum' }); add(axl, rbox(1.9, .24, 1.3, .06), forged, { at: [0, .72, 0], part: 'axle' });
  const ub = [-.62, .62].map(x => { const g = group(axl, { at: [x, 0, 0], part: 'ubolt' }), c = curve([[0, 2.2, .52], [0, -.1, .66], [0, -.5, .56], [0, -.78, 0], [0, -.5, -.56], [0, -.1, -.66], [0, 2.2, -.52]], .2); add(g, tube(c, .1, 60), steel); for (const z of [-.52, .52]) add(g, cyl(.19, .22, .19, 6), brass, { at: [0, 2.05, z] }); return g; }); void ub; const plate = add(axl, rbox(1.9, .2, 1.5, .06), forged, { at: [0, 1.86, 0], part: 'ubolt' }); const cb = add(axl, cyl(.13, 1.5), brass, { at: [0, 1.2, .0], part: 'center' }); void cb;
  // แหนบ: รูปทรงเปลี่ยนทุกเฟรม
  const NS = 40, leaves = LEAVES.map((k, i) => { const m = add(root, box(1, .16, .95, .03), i % 2 ? tone2 : tone, { hull: false, part: i ? 'leaf' : 'main' }); m.removeFromParent(); const g = new THREE.BufferGeometry(), p = new Float32Array((NS + 1) * 4 * 3), ix = []; for (let j = 0; j < NS; j++) for (let q = 0; q < 4; q++) { const a = j * 4 + q, b = j * 4 + (q + 1) % 4; ix.push(a, b, a + 4, b, b + 4, a + 4); } ix.push(0, 2, 1, 0, 3, 2); const e = NS * 4; ix.push(e, e + 1, e + 2, e, e + 2, e + 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(ix); const mm = add(root, g.toNonIndexed(), mat([0x4b5a6b, 0x66788c][i % 2], 'steel', { side: 2, flatShading: true }), { hull: false, part: i ? 'leaf' : 'main' }); mm.frustumCulled = false; return { m: mm, k, ix, i }; }), help = leaves.length; void help;
  const helper = group(axl, { at: [0, 2.05, 0], part: 'helper' }); add(helper, slab(poly([[-3.9, .62], [-2, .2], [0, 0], [2, .2], [3.9, .62], [3.9, .84], [2, .42], [0, .22], [-2, .42], [-3.9, .84]]), .95, .475), mat(0xe0a53a, 'steel')); for (const x of [-3.8, 3.8]) add(fr, rbox(.9, .5, 1.1, .08), rubber, { at: [x, 4, 0], part: 'helper' });
  const eyes = [0, 1].map(() => { const g = group(root, { part: 'eye' }); add(g, ring(.42, .26, .96), tone); add(g, ring(.26, .13, 1.02), rubber, { part: 'bush' }); add(g, cyl(.13, 1.3), steel, { rot: [H, 0, 0], part: 'bush' }); return g; }), sh = group(root, { at: [6.42, 3.85, 0], part: 'shackle' }); for (const z of [-.6, .6]) add(sh, slab(poly([[-.26, .3], [.26, .3], [.26, -1.35], [-.26, -1.35]]), .14, z + .07), mat(0xd9512f, 'paint')); for (const y of [0, -1.05]) bolts(sh, [[0, y, .72, H]], .2);
  const clips = [-2.6, 2.6].map(() => { const g = group(root, { part: 'clip' }); add(g, box(.3, 1, 1.12, .03), mat(0x8b96a2, 'steel')); return g; });
  // โช้ค
  const dl = strut(root, .34, mat(0x2f6fb8, 'paint'), { part: 'damper' }), du = strut(root, .13, mat(0xeef1f4, 'steel'), { part: 'damper' }); const bump = add(fr, lathe([[0, -.9], [.4, -.7], [.5, -.35], [.42, -.2], [.55, 0], [0, 0]]), mat(0xf0c02e, 'rubber'), { at: [0, 4.2, 0], part: 'stop' }); void bump; const road = add(root, box(20, .3, 8), mat(0x7d8590, 'rubber'), { at: [0, -4.4, 0], part: 'road' }); road.position.y = -3.05 - .0; const hump = add(root, new THREE.CylinderGeometry(1, 1.5, 1, 40).translate(0, .5, 0).scale(1, 1, 1.6), mat(0x59626d, 'rubber'), { at: [0, -2.9, 2.4], part: 'road' });
  const scr = screen(root, { at: [0, 10.6, -7], w: 10, h: 3.1, px: 90, draw: (g, w0, h0) => { const X = v => 80 + v / 1200 * (w0 - 120), Y = v => 70 + v / 220 * (h0 - 110); g.fillStyle = '#16222e'; g.fillRect(0, 0, w0, h0); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(80, 66); g.lineTo(80, h0 - 34); g.moveTo(80, 70); g.lineTo(w0 - 30, 70); g.stroke(); g.strokeStyle = st.helper === 'on' ? '#35c07a' : '#ffb33a'; g.lineWidth = 9; g.beginPath(); for (let v = 0; v <= 1200; v += 20) g[v ? 'lineTo' : 'moveTo'](X(v), Math.min(h0 - 30, Y(sag(v, st.n, st.helper === 'on')))); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(st.load), Math.min(h0 - 30, Y(sag(st.load, st.n, st.helper === 'on'))), 12, 0, 7); g.fill(); ink(g, 'น้ำหนักต่อข้าง', w0 - 30, 50, 32, '#9fb4c8', 'right'); ink(g, 'ยุบลงเท่าใด', 24, 50, 32, '#ffd58a'); } });
  let s = 0, b = 0, t = 0, last = '', roll = 0;
  const arcY = (u, c) => c * (1 - u * u);
  return {
    update(dt) {
      const run = st.playing ? dt : 0; t += run; roll += run * 1.2; const mm = Math.min(200, sag(st.load, st.n, st.helper === 'on') * (st.fault === 'broken' ? 1.35 : 1)); s = ease(s, mm / 100, dt, 5); b = ease(b, st.bump / 100, dt, 6);
      // แกนเพลาอยู่ที่ y = ay; ตัวถังที่ dy; ส่วนโค้งแหนบ c ลดลงเมื่อยุบ
      const c = 2.2 - s - b * .55, dy = -s + b * .45, ay = b; fr.position.y = dy; axl.position.y = ay; w.rotation.z = -roll; const y0 = ay + 1.0 + .08; hump.scale.y = Math.max(.02, b);
      const span = HL * Math.sqrt(Math.max(.86, 1 - (c * c - 4.84) * .012)), ex = -HL, base = y0 + .16 * 0; let xr = ex + 2 * span; const front = [ex, FE[1] + dy]; void base;
      const top = y0 + (st.n - 1) * .17, cc = front[1] - top; sh.position.y = 3.85 + dy; const need = Math.max(-1, Math.min(1, (front[1] - (3.85 + dy)) / -1.05)); void need; const L0 = 12.35, rise = cc; xr = ex + L0 - Math.max(0, rise * rise) * .32 + .5; const sx = clamp((xr - 6.42) / 1.05, -.85, .85), ang = Math.asin(sx); sh.rotation.z = ang; const re = [6.42 + 1.05 * Math.sin(ang), 3.85 + dy - 1.05 * Math.cos(ang)]; eyes[0].position.set(front[0], front[1], 0); eyes[1].position.set(re[0], re[1], 0);
      const yAt = x => { const hf = x < 0 ? front : re, u = Math.abs(x / hf[0]); return top + (hf[1] - top) * u ** 1.75; };
      leaves.forEach(l => { const on = l.i < st.n; l.m.visible = on; if (!on) return; const pos = l.m.geometry.attributes.position, off = -l.i * .17 + (st.fault === 'broken' && l.i === 1 ? 0 : 0), P = []; const brk = st.fault === 'broken' && l.i === 1; for (let j = 0; j <= NS; j++) { let u = (j / NS * 2 - 1) * l.k; const x = u < 0 ? u * -front[0] : u * re[0]; let y = yAt(x) + off * mix(1, .92, Math.abs(u)) - (l.i ? 0 : 0); if (brk && u > .3) y -= (u - .3) * 1.6; P.push([x, y - .075, .47], [x, y + .075, .47], [x, y + .075, -.47], [x, y - .075, -.47]); } l.ix.forEach((k, q) => pos.setXYZ(q, ...P[k])); pos.needsUpdate = true; l.m.geometry.computeVertexNormals(); });
      clips.forEach((g, i) => { const x = i ? 2.6 : -2.6; g.position.set(x, yAt(x) - Math.min(st.n - 1, 3) * .085, 0); g.scale.y = .3 + Math.min(st.n, 4) * .19; g.rotation.z = Math.atan2(yAt(x + .1) - yAt(x - .1), .2); }); plate.position.y = top - ay + .22; const loose = st.fault === 'ubolt' ? Math.abs(Math.sin(t * 8)) * .15 : 0; plate.position.y += loose; ub.forEach(g => { g.position.y = loose; g.scale.y = (top - ay + .55) / 2.2; }); helper.position.y = top - ay + .32; helper.visible = st.helper === 'on';
      dl([1.1, ay + .2, -1.1], mixP([1.1, ay + .2, -1.1], [3.4, 4.5 + dy, -1.1], .6)); du(mixP([1.1, ay + .2, -1.1], [3.4, 4.5 + dy, -1.1], .4), [3.4, 4.5 + dy, -1.1]); sacks.forEach((m, i) => { m.visible = st.load > 60 + i * 90; }); const now = [st.load, st.n, st.helper].join(); if (now !== last) { last = now; scr(); }
    }
  };
}
const mixP = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

const N = { load: 300, n: 5, helper: 'off', bump: 0, fault: 'none' };
export default {
  id: 'leaf', title: 'แหนบและเพลาแข็ง', en: 'Leaf spring and solid axle',
  view: { from: [4, 6, 32], at: [.2, 3.9, 0], size: [20.6, 17.4], turn: 55 },
  state: { ...N }, build,
  live: st => { const m = sag(st.load, st.n, st.helper === 'on'); return `<b>แหนบยุบ ${m.toFixed(0)} มม.</b><span>บรรทุกข้างละ ${st.load} กก. ใช้ ${st.n} แผ่น</span>`; },
  parts: [
    { id: 'main', key: 1, name: 'แหนบแม่', en: 'Main leaf', at: [-4.2, 2.6, .5], text: 'แผ่นยาวที่สุด ม้วนเป็นหูทั้งสองปลาย รับแรงดึงและดันเพลาด้วย' },
    { id: 'leaf', key: 1, name: 'แหนบซ้อน', en: 'Graduated leaves', at: [-1.7, 1.2, .5], text: 'สั้นลงเรื่อย ๆ รับแรงมากตรงกลาง แผ่นเสียดสีกันช่วยหน่วงการเด้ง' },
    { id: 'eye', key: 1, name: 'หูแหนบ', en: 'Spring eye', at: [-.3, .2, .5], text: 'หูหน้ายึดตายตัว เป็นตัวกำหนดตำแหน่งเพลา' },
    { id: 'bush', name: 'บูชและสลักหูแหนบ', en: 'Bush and pin', text: 'อัดจาระบีตามระยะ' },
    { id: 'shackle', key: 1, name: 'โตงเตง', en: 'Shackle', at: [.3, -.5, .7], text: 'แกว่งได้ เพราะแหนบยาวขึ้นเมื่อแบนลง' },
    { id: 'hanger', name: 'หูช้าง', en: 'Hanger', text: 'ยึดกับแชสซี' },
    { id: 'ubolt', key: 1, name: 'สาแหรก', en: 'U-bolt', at: [.1, 1.9, .5], text: 'รัดแหนบกับเพลา ใช้ครั้งเดียวแล้วเปลี่ยน ขันไขว้ตามแรงบิด' },
    { id: 'center', name: 'น็อตกลางตับ', en: 'Centre bolt', text: 'เรียงแผ่นให้ตรงและล็อกตำแหน่งบนเพลา' },
    { id: 'clip', name: 'เหล็กรัดแหนบ', en: 'Rebound clip', text: 'กันแผ่นกระจายตอนล้อยืด' },
    { id: 'helper', key: 1, name: 'แหนบช่วย', en: 'Helper spring', at: [3.4, .7, .5], text: 'แตะยางเมื่อบรรทุกหนักเท่านั้น รถเปล่าจึงไม่แข็ง' },
    { id: 'axle', key: 1, name: 'เพลาแข็ง', en: 'Solid axle', at: [-.9, .2, -.8], text: 'ล้อซ้ายขวาต่อกันเป็นท่อนเดียว ล้อหนึ่งขึ้นอีกล้อเอียงตาม' },
    { id: 'drum', name: 'ดรัมเบรก', en: 'Drum', text: 'อยู่หลังล้อ' },
    { id: 'wheel', name: 'ล้อ', en: 'Wheel', text: 'ทำให้โปร่งเพื่อเห็นแหนบ' },
    { id: 'tyre', name: 'ยาง', en: 'Tyre', text: 'รถบรรทุกต้องเติมลมตามน้ำหนัก' },
    { id: 'damper', key: 1, name: 'โช้คอัพ', en: 'Damper', at: [0, .5, .3], text: 'หยุดการเด้ง แหนบอย่างเดียวหน่วงไม่พอ' },
    { id: 'stop', name: 'ยางกันกระแทก', en: 'Bump stop', text: 'กันเพลากระแทกแชสซี' },
    { id: 'frame', key: 1, name: 'แชสซี', en: 'Frame rail', at: [8.6, 4.8, .4], text: 'คานเหล็กตลอดคัน' },
    { id: 'bed', name: 'กระบะ', en: 'Cargo bed', text: 'วางบนแชสซี' },
    { id: 'load', key: 1, name: 'กระสอบ', en: 'Load', at: [-2.4, 6.9, -1.2], text: 'เพิ่มน้ำหนักแล้วดูแหนบแบนลง' },
    { id: 'road', name: 'พื้นและลูกระนาด', en: 'Road and bump', text: 'ดันล้อขึ้นทั้งเพลา' },
    { id: 'screen', name: 'กราฟการยุบ', en: 'Deflection chart', text: 'เส้นหักขึ้นเมื่อแหนบช่วยเริ่มรับแรง ช่วงบรรทุกหนักจึงแข็งขึ้น' }
  ],
  overview: `<p class="lead">แผ่นเหล็กสปริงซ้อนกัน ทำสองหน้าที่ในชิ้นเดียว คือรับน้ำหนักและจับเพลาไว้กับที่ ทนและซ่อมง่าย รถกระบะและรถบรรทุกจึงยังใช้</p>
  <h3>ทำไมต้องหลายแผ่น</h3><p>แผ่นหนาแผ่นเดียวดัดแล้วหัก แผ่นบางหลายแผ่นดัดได้มากกว่าโดยไม่หัก และแข็งขึ้นตามจำนวนแผ่น</p>
  <h3>คำนวณการยุบ</h3><p>บทนี้ให้แต่ละแผ่นแข็ง 6 นิวตันต่อมิลลิเมตร 5 แผ่น = 30 บรรทุก 300 กก. ยุบ 300 × 9.81 ÷ 30 = 98 มม.</p>
  <h3>ข้อดีข้อเสีย</h3><table><thead><tr><th>ดี</th><th>เสีย</th></tr></thead><tbody><tr><td>รับหนักได้ ราคาถูก ซ่อมง่าย</td><td>กระด้างตอนรถเปล่า ล้อสองข้างไม่อิสระ</td></tr></tbody></table>
  <div class="danger"><b>ความปลอดภัย</b> ห้ามเสริมแหนบเพื่อบรรทุกเกินพิกัด เบรก ยาง และเพลาไม่ได้แข็งแรงขึ้นตาม รองแชสซีด้วยขาตั้งก่อนคลายสาแหรก และรองเพลาแยกอีกจุดเสมอ</div>`,
  steps: [
    { title: 'รถเปล่า', text: 'แหนบโค้งมาก โตงเตงเอนไปหน้า', set: { ...N, load: 60 }, focus: 'main' },
    { title: 'บรรทุกของ', text: 'แหนบแบนและยาวขึ้น โตงเตงแกว่งไปหลัง', set: { ...N, load: 500 }, focus: 'shackle' },
    { title: 'แผ่นซ้อนช่วยกัน', text: 'แผ่นยิ่งมาก ยุบยิ่งน้อย', set: { ...N, load: 500, n: 6 }, focus: 'leaf' },
    { title: 'แหนบช่วยแตะยาง', text: 'บรรทุกหนักแล้วแผ่นสีเหลืองจึงเริ่มทำงาน', set: { ...N, load: 900, helper: 'on' }, focus: 'helper' },
    { title: 'ขึ้นลูกระนาด', text: 'เพลาทั้งท่อนขยับขึ้นพร้อมกัน', set: { ...N, bump: 60 }, focus: 'axle' }
  ],
  controls: [
    { type: 'range', key: 'load', label: 'น้ำหนักต่อข้าง', min: 60, max: 1200, step: 20, fmt: v => v + ' กก.' },
    { type: 'range', key: 'n', label: 'จำนวนแผ่น', min: 3, max: 6, step: 1, fmt: v => v + ' แผ่น' },
    { type: 'seg', key: 'helper', label: 'แหนบช่วย', options: [['off', 'ไม่มี'], ['on', 'มี']] },
    { type: 'range', key: 'bump', label: 'ลูกระนาด', min: 0, max: 80, step: 5, fmt: v => +v ? v + ' มม.' : 'ราบ' },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['broken', 'แหนบหัก'], ['ubolt', 'สาแหรกหลวม'], ['bush', 'บูชแห้ง']] }
  ],
  readout: st => { const m = sag(st.load, st.n, st.helper === 'on'), over = m > 170; return { big: [m.toFixed(0) + ' มม.', over ? 'ยุบเกิน กระแทกแชสซี' : 'ระยะยุบ'], rows: [['ความแข็งรวม', 6 * st.n + (st.helper === 'on' && m > 60 ? 38 : 0) + ' N/มม.'], ['แรงกด', (st.load * 9.81).toFixed(0) + ' N'], ['แหนบช่วย', st.helper === 'off' ? 'ไม่มี' : m > 60 ? 'ทำงาน' : 'ยังไม่แตะ'], ['เหลือก่อนกระแทก', Math.max(0, 170 - m).toFixed(0) + ' มม.']], note: FAULTS[st.fault] || (over ? '<b>บรรทุกเกิน</b> เพลาจะกระแทกยางกันกระแทก ลดน้ำหนักลง' : 'ค่าความแข็งเป็นตัวอย่างสำหรับเรียน'), warn: over || st.fault !== 'none' }; },
  quiz: [
    { q: 'โตงเตงมีไว้ทำไม', c: ['ให้แหนบยืดตัวได้เมื่อแบนลง', 'ตกแต่ง', 'ปรับพวงมาลัย', 'ระบายความร้อน'], a: 0, why: 'ระยะระหว่างหูแหนบยาวขึ้นเมื่อแหนบแบน' },
    { q: 'แหนบ 4 แผ่น แผ่นละ 6 นิวตันต่อมม. รับแรง 2,400 นิวตัน ยุบเท่าใด', c: ['24 มม.', '60 มม.', '100 มม.', '400 มม.'], a: 2, why: '2,400 ÷ (4 × 6) = 100' },
    { q: 'สาแหรกทำหน้าที่ใด', c: ['รัดแหนบกับเพลา', 'หน่วงการเด้ง', 'ส่งกำลัง', 'เบรก'], a: 0, why: 'หลวมแล้วแหนบหักตรงกลาง' },
    { q: 'รถเอียงข้างเดียวขณะจอดบนพื้นราบ ควรสงสัยอะไร', c: ['แหนบหักหรือล้าข้างนั้น', 'แบตเตอรี่อ่อน', 'น้ำมันหมด', 'หลอดไฟขาด'], a: 0, why: 'ข้างที่แหนบอ่อนจะทรุดลง' },
    { q: 'เสริมแหนบแล้วบรรทุกเกินพิกัดได้หรือไม่', c: ['ได้ทุกกรณี', 'ไม่ได้ เบรกและยางรับไม่ไหว', 'ได้เฉพาะกลางคืน', 'ได้ถ้าขับช้า'], a: 1, why: 'พิกัดกำหนดจากทุกส่วนของรถ ไม่ใช่แค่แหนบ' }
  ]
};
