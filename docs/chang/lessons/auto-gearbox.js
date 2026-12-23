import { THREE, D, add, many, group, mat, clear, box, cyl, ball, poly, slab, holes, rbox, ring, gear, lathe, curve, tube, bolts, dots, paint, clamp, mix } from '../kit.js';
import { ds, metals, bearing } from './engine-kit.js';
import { around, ease, mesh } from './chassis-kit.js';

const H = Math.PI / 2, M = .05, C = 2.5;
/** คู่เฟือง: x = ตำแหน่ง, c = ฟันเพลารอง, m = ฟันเพลาส่ง */
const PAIR = { 3: { x: -1.7, c: 27, m: 23, color: 0x3f86cf }, 2: { x: .2, c: 21, m: 29, color: 0x35a56b }, 1: { x: 3, c: 14, m: 36, color: 0xd9512f }, R: { x: 4.7, c: 12, m: 34, color: 0xb98cf0 } }, IN = [20, 30];
export const ratio = g => g === '4' ? 1 : g === 'N' ? 0 : IN[1] / IN[0] * PAIR[g].m / PAIR[g].c * (g === 'R' ? -1 : 1);
export function box5(st) {
  const r = ratio(st.gear), out = r ? st.rpm / r : 0, tq = st.pedal === 'down' ? 0 : 120 * r;
  return { r, out: st.pedal === 'down' ? 0 : out, tq, kmh: Math.abs(out) / 3.9 * 60 * 1.95 / 1000 * (st.pedal === 'down' ? 0 : 1) };
}
const NAME = { N: 'เกียร์ว่าง', 1: 'เกียร์ 1', 2: 'เกียร์ 2', 3: 'เกียร์ 3', 4: 'เกียร์ 4 ตรง', R: 'เกียร์ถอยหลัง' }, KNOB = { N: [0, 0], 1: [-1, 1], 2: [-1, -1], 3: [0, 1], 4: [0, -1], R: [1, -1] };

function build(root, st) {
  const { steel, forged, brass, black, alu, cut, hole, rubber } = metals(), P = mat(0xf0c02e, 'steel');
  // เสื้อเกียร์ผ่าหน้า
  const out = [[-5.6, 1.7], [-4.9, 2.35], [1, 2.35], [1.3, 3.1], [5.4, 3.1], [5.9, 2.3], [7.4, 1.5], [7.4, -1.2], [6.3, -3.9], [-4.9, -4.6], [-5.6, -3.9]], inn = [[-5.3, 1.4], [-4.75, 2.05], [1.25, 2.05], [1.55, 2.8], [5.2, 2.8], [5.6, 2.1], [7.1, 1.2], [7.1, -1], [6, -3.6], [-4.75, -4.3], [-5.3, -3.7]].reverse();
  const hp = new THREE.Path(inn.map(p => new THREE.Vector2(...p))); add(root, slab(holes(poly(out), hp), 2.9, 0), [cut, ds(0x8b96a2, 'cast')], { part: 'case' }); add(root, slab(poly(out), .16, -2.8), ds(0x77828e, 'cast'), { part: 'case' }); add(root, slab(poly([[-7.9, 3.4], [-5.5, 2.6], [-5.5, -4.2], [-7.9, -5]]), .2, -2.6), ds(0x77828e, 'cast'), { part: 'case' }); bolts(root, [[-4, 2.45, -.8], [-1, 2.45, -.8], [2.4, 3.2, -.8], [4.6, 3.2, -.8]], .15, { part: 'case' });
  add(root, slab(poly([[-5.25, -3.6], [6.05, -3.5], [6, -3.58], [-4.75, -4.28], [-5.25, -3.68]]), 2.5, -.06), clear(0xc98a1c, .8), { part: 'oil', shadow: false });
  const ax = (x, y, p) => group(root, { at: [x, y, 0], rot: [0, H, 0], part: p }), gm = (r, n, d, c, b = .34) => [gear(r, n, d, b, .07), mat(c, 'steel')];
  const mark = (g, r) => add(g, box(.08, r * .42, .02), mat(0xffffff), { at: [0, r * .68, .34], hull: false });
  // เพลารับ
  const inp = ax(-4, 0, 'input'); add(inp, ...gm(1, 20, .62, 0xf0c02e, .2)); add(inp, cyl(.36, 4), P, { at: [0, 0, -2.2], rot: [H, 0, 0] }); many(inp, box(.05, .09, 1.3), forged, around(14, .37, -3.5, a => [0, 0, a])); add(inp, ring(.72, .3, .3), P, { at: [0, 0, .42] });
  const clutch = ax(-7.6, 0, 'plate'); add(clutch, ring(2.3, 1.35, .22), mat(0x7a5a3c, 'cast')); add(clutch, ring(1.4, .38, .1), steel); many(clutch, cyl(.2, .3), mat(0x3f86cf, 'paint'), around(4, .95, 0, () => [H, 0, 0])); add(clutch, box(.1, .8, .02), mat(0xffffff), { at: [0, 1.8, .13], hull: false });
  // เพลารอง
  const cn = ax(0, -C, 'counter'); add(cn, cyl(.36, 11), mat(0x9aa4af, 'steel'), { at: [0, 0, .4], rot: [H, 0, 0] }); const cg = [[-4, 30, 0xf0c02e, 'input'], ...Object.entries(PAIR).map(([k, p]) => [p.x, p.c, p.color, 'g' + k])].map(([x, n, c, id]) => { const g = group(cn, { at: [0, 0, x], part: 'counter' }), G = group(g); add(G, ...gm(n * M, n, .66, c)); mark(G, n * M); return { G, n, id }; });
  // เพลาส่งและเฟืองลอย
  const os = ax(0, 0, 'output'); add(os, cyl(.3, 11.6), mat(0xc9d0d7, 'steel'), { at: [0, 0, 2.7], rot: [H, 0, 0] }); many(os, box(.05, .08, 1.2), forged, around(12, .3, 7.9, a => [0, 0, a])); add(os, box(.05, .03, 5), mat(0xffffff), { at: [0, .3, 6.2], hull: false });
  const mg = Object.entries(PAIR).map(([k, p]) => { const g = ax(p.x, 0, 'g' + k), G = group(g); add(G, ...gm(p.m * M, p.m, k === 'R' ? .5 : .62, p.color)); mark(G, p.m * M); if (k !== 'R') { const s = k === '1' ? -1 : k === '3' ? -1 : 1; add(G, gear(.62, 26, .16, .34, .04), brass, { at: [0, 0, s * .42] }); add(G, lathe([[.4, 0], [.66, 0], [.54, .2], [.4, .2]]), brass, { rot: [s * H, 0, 0], at: [0, 0, s * .52] }); } return { G, n: p.m, c: p.c, k }; });
  // ปลอกซิงโคร
  const sl = [[-2.95, 'syncA'], [1.6, 'syncB']].map(([x, id]) => { const g = ax(x, 0, 'synchro'); add(g, gear(.6, 26, .5, .3, .04), forged); const q = group(g); add(q, lathe([[.66, -.36], [.95, -.36], [.95, -.14], [.82, -.12], [.82, .12], [.95, .14], [.95, .36], [.66, .36]]), mat(0xdfe5ea, 'turned'), { rot: [H, 0, 0] }); add(q, box(.1, .06, .7), mat(0x23272f), { at: [0, .95, 0], hull: false }); return { g, q, x }; });
  // ก้ามปูและราง
  const fk = sl.map((s, i) => { const y = i ? 2.35 : 1.75, g = group(root, { at: [s.x, 0, 0], part: 'fork' }), m = mat(0xc9b37a, 'steel'); add(g, slab(arcPlate(.86, 1.1), .16, .08), m, { rot: [0, H, 0] }); add(g, box(.18, y - 1, .3), m, { at: [0, (y + 1) / 2, 0] }); add(g, ring(.3, .14, .4), m, { at: [0, y, 0], rot: [0, H, 0] }); return g; }); add(root, cyl(.13, 6.2), steel, { at: [-2.2, 1.75, 0], rot: [0, 0, H], part: 'fork' }); add(root, cyl(.13, 4.3), steel, { at: [3.1, 2.35, 0], rot: [0, 0, H], part: 'fork' });
  // เฟืองกลับทาง
  const idl = group(root, { at: [5.7, -1.976, .967], part: 'idler' }), idG = group(idl, { rot: [0, H, 0] }), idq = group(idG); add(idq, ...gm(.5, 10, .5, 0xe07ab8, .16)); add(root, cyl(.15, 2.6), steel, { at: [5.6, -1.976, .967], rot: [0, 0, H], part: 'idler' });
  for (const [x, y, k] of [[-5.2, 0, 1.1], [6.7, 0, .95], [-5.05, -C, .95], [5.7, -C, .95]]) bearing(root, [x, y, 0], k, 'bearing').rotation.y = H;
  // คันเกียร์และแผนผัง
  const lv = group(root, { at: [3.4, 3.2, 0], part: 'lever' }); add(root, lathe([[0, 0], [.9, 0], [.85, .2], [.4, .55], [.3, .6]]), rubber, { at: [3.4, 3.1, 0], part: 'lever' }); add(lv, cyl(.1, 2.6), steel, { at: [0, 1.5, 0] }); add(lv, ball(.36), black, { at: [0, 2.9, 0] });
  const pt = paint(512, 420, g => { g.fillStyle = '#21303f'; g.fillRect(0, 0, 512, 420); g.strokeStyle = '#7e93a8'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); for (const x of [120, 256]) { g.moveTo(x, 110); g.lineTo(x, 310); } g.moveTo(120, 210); g.lineTo(392, 210); g.lineTo(392, 310); g.stroke(); g.textAlign = 'center'; for (const [k, x, y] of [['1', 120, 80], ['2', 120, 382], ['3', 256, 80], ['4', 256, 382], ['R', 392, 382]]) { g.font = '700 66px Kanit, sans-serif'; g.fillStyle = st.gear === k ? '#ffb33a' : '#fff'; g.fillText(k, x, y); } const [a, b] = KNOB[st.gear]; g.fillStyle = '#ff5a2c'; g.beginPath(); g.arc(256 + a * 136, 210 - b * 100, 26, 0, 7); g.fill(); });
  const sign = group(root, { at: [-1.4, 4.3, -1], part: 'pattern' }); add(sign, rbox(3.5, 2.9, .2, .14), black); add(sign, new THREE.PlaneGeometry(3.2, 2.62), new THREE.MeshBasicMaterial({ map: pt.tex, toneMapped: false }), { at: [0, 0, .11], hull: false });
  const flow = dots(root, 46, .13, 0xff7a1a); let a = 0, o = 0, t = 0, last = '', w = 1, sx = [0, 0], id = 0;
  return {
    update(dt) {
      const run = st.playing ? dt : 0, r = ratio(st.gear), v = st.rpm / 3000 * 5; w = ease(w, st.pedal === 'down' ? 0 : 1, dt, 3); const om = v * w; a += run * om; o += r ? run * om / r : 0; t += run * w;
      const ca = -a * 20 / 30; spin(inp, -H - Math.PI / 80 + a); spin(clutch, a); cg.forEach(q => mesh(q.G, q.n, H, 1, ca)); mg.forEach(q => { if (q.k === 'R') q.G.rotation.z = o; else mesh(q.G, q.n, -H, 0, -ca * q.c / q.n); }); spin(os, o);
      const to = st.gear === '4' ? [-.42, 0] : st.gear === '3' ? [.42, 0] : st.gear === '2' ? [0, -.5] : st.gear === '1' ? [0, .5] : [0, 0]; sx = sx.map((s, i) => ease(s, to[i], dt, 7)); sl.forEach((s, i) => { s.g.children[0].rotation.z = s.q.rotation.z = o; s.q.position.z = sx[i]; fk[i].position.x = s.x + sx[i]; }); id = ease(id, st.gear === 'R' ? 1 : 0, dt, 6); idl.position.x = 5.75 - id * 1.05; idq.rotation.z = -ca * 12 / 10 * (st.gear === 'R' ? 1 : 0);
      const [kx, ky] = KNOB[st.gear]; lv.rotation.z = ease(lv.rotation.z, -ky * .22, dt); lv.rotation.x = ease(lv.rotation.x, kx * -.22, dt); if (last !== st.gear) { last = st.gear; pt.redraw(); }
      const px = PAIR[st.gear]?.x, path = st.gear === 'N' ? null : st.gear === '4' ? [[-8, .1], [8.4, .1]] : [[-8, .1], [-4, .1], [-4, -C], [px, -C], [px, .1], [8.4, .1]], len = path && path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1])), sum = len && len.reduce((x, y) => x + y); flow.set(i => { if (!path) return [0, 0, 0, 0]; let u = ((i / 46 + t * .13) % 1) * sum, k = 0; while (k < len.length - 1 && u > len[k]) u -= len[k++]; const f = u / len[k]; return [mix(path[k][0], path[k + 1][0], f), mix(path[k][1], path[k + 1][1], f), 1.9 - (Math.abs(mix(path[k][1], path[k + 1][1], f) + C) < .4 ? .2 : 0), w]; });
    }
  };
}
/** หมุนรอบแกนตัวเองของกลุ่มที่หันแกน z ไปทาง +x */
const spin = (g, a) => g.rotation.set(0, H, a, 'YXZ');
function arcPlate(ri, ro) { const s = new THREE.Shape(); s.absarc(0, 0, ro, -.35, Math.PI + .35, false); s.absarc(0, 0, ri, Math.PI + .35, -.35, true); return s; }

const N = { gear: '1', rpm: 2000, pedal: 'up' };
export default {
  id: 'gearbox', title: 'เกียร์ธรรมดา', en: 'Manual gearbox',
  view: { from: [3, 6, 30], at: [-.2, .4, 0], size: [18.6, 13.6], turn: 55 },
  state: { ...N }, build,
  live: st => { const b = box5(st); return `<b>${NAME[st.gear]}${b.r ? ` ทด ${Math.abs(b.r).toFixed(2)}` : ''}</b><span>เพลาส่ง ${Math.abs(b.out).toFixed(0)} รอบ/นาที${st.gear === 'R' ? ' หมุนกลับทาง' : ''}</span>`; },
  parts: [
    { id: 'plate', key: 1, still: 1, name: 'แผ่นคลัตช์', en: 'Clutch disc', at: [.4, 1.7, .1], text: 'รับกำลังจากเครื่อง เหยียบคลัตช์แล้วแยกออก เข้าเกียร์ได้โดยไม่ครูด' },
    { id: 'input', key: 1, still: 1, name: 'เพลารับ', en: 'Input shaft', at: [-.1, .7, .2], text: 'เฟืองสีเหลือง 20 ฟัน ขับเพลารองตลอดเวลา' },
    { id: 'counter', key: 1, name: 'เพลารอง', en: 'Countershaft', at: [-.3, .9, -4], text: 'เพลาล่าง เฟืองทุกตัวติดตายกับเพลา หมุนพร้อมกันหมด' },
    { id: 'g3', name: 'เฟืองเกียร์ 3', en: 'Third gear', text: '27 ขับ 23 ฟัน' },
    { id: 'g2', name: 'เฟืองเกียร์ 2', en: 'Second gear', text: '21 ขับ 29 ฟัน' },
    { id: 'g1', key: 1, name: 'เฟืองเกียร์ 1', en: 'First gear', at: [-.2, 1.2, .2], text: '14 ขับ 36 ฟัน ช้าที่สุดแต่แรงที่สุด ใช้ออกตัว' },
    { id: 'gR', key: 1, name: 'เฟืองถอยหลัง', en: 'Reverse gear', at: [-.2, -1.1, .2], text: 'ไม่ขบกับเพลารองโดยตรง ต้องมีเฟืองคั่นกลาง' },
    { id: 'idler', key: 1, name: 'เฟืองกลับทาง', en: 'Reverse idler', at: [0, .35, .4], text: 'เลื่อนเข้าไปคั่นกลาง เพลาส่งจึงหมุนกลับทาง' },
    { id: 'synchro', key: 1, name: 'ปลอกซิงโครเมช', en: 'Synchro sleeve', at: [-.2, .85, 0], text: 'ปรับรอบให้เท่ากันก่อนแล้วจึงล็อกเฟืองติดกับเพลา เฟืองไม่ได้เลื่อน ปลอกต่างหากที่เลื่อน' },
    { id: 'output', key: 1, still: 1, name: 'เพลาส่ง', en: 'Output shaft', at: [0, .3, 7.4], text: 'ส่งกำลังไปเพลากลาง เฟือง 1 2 3 บนเพลานี้หมุนฟรีจนกว่าปลอกจะล็อก' },
    { id: 'fork', key: 1, name: 'ก้ามปูเกียร์', en: 'Shift fork', at: [0, 1.3, .2], text: 'ดันปลอกซิงโครไปซ้ายหรือขวา' },
    { id: 'lever', key: 1, name: 'คันเกียร์', en: 'Gear lever', at: [.2, 2.6, .2], text: 'โยกแล้วเลือกรางและดันก้ามปู' },
    { id: 'pattern', name: 'แผนผังเกียร์', en: 'Shift pattern', text: 'จุดสีส้มคือตำแหน่งคันเกียร์ตอนนี้ แต่ละรุ่นวางไม่เหมือนกัน' },
    { id: 'bearing', name: 'ลูกปืน', en: 'Bearings', text: 'เสียแล้วหอน เหยียบคลัตช์แล้วเสียงหายแปลว่าลูกปืนเพลารับ' },
    { id: 'case', name: 'เสื้อเกียร์', en: 'Case', text: 'อะลูมิเนียม ผ่าหน้าออกให้เห็นข้างใน' },
    { id: 'oil', name: 'น้ำมันเกียร์', en: 'Gear oil', text: 'เพลารองวักน้ำมันขึ้นหล่อเลี้ยงทั้งชุด ใช้เบอร์ตามคู่มือ' }
  ],
  overview: `<p class="lead">เครื่องยนต์แรงเฉพาะบางรอบ เกียร์แลกความเร็วกับแรงบิดให้พอดีกับงาน ออกตัวต้องการแรง วิ่งทางไกลต้องการรอบต่ำ</p>
  <h3>อัตราทดของกล่องนี้</h3><table><thead><tr><th>เกียร์</th><th>คิดอย่างไร</th><th>ทด</th></tr></thead><tbody><tr><td>1</td><td>30/20 × 36/14</td><td>3.86</td></tr><tr><td>2</td><td>30/20 × 29/21</td><td>2.07</td></tr><tr><td>3</td><td>30/20 × 23/27</td><td>1.28</td></tr><tr><td>4</td><td>ต่อตรง</td><td>1.00</td></tr><tr><td>ถอย</td><td>30/20 × 34/12</td><td>4.25</td></tr></tbody></table>
  <h3>เข้าใจผิดกันบ่อย</h3><p>เข้าเกียร์แล้วเฟืองไม่ได้เลื่อนไปขบกัน เฟือง 1 2 3 ขบกันอยู่ตลอด สิ่งที่เลื่อนคือปลอกซิงโคร มีแต่เกียร์ถอยของกล่องแบบนี้ที่เฟืองเลื่อนจริง</p>
  <h3>อาการเสีย</h3><ul><li>เข้าเกียร์ครูด: คลัตช์จากไม่ขาดหรือซิงโครสึก</li><li>เกียร์หลุดเอง: ก้ามปูหรือสปริงล็อกสึก</li><li>หอน: ลูกปืนหรือน้ำมันแห้ง</li></ul>
  <div class="danger"><b>ความปลอดภัย</b> กล่องเกียร์หนักหลายสิบกิโลกรัม ใช้แม่แรงยกเกียร์และขาตั้งรองรถเสมอ ห้ามมุดใต้รถที่ขึ้นด้วยแม่แรงอย่างเดียว ถอดขั้วลบแบตเตอรี่ก่อน</div>`,
  steps: [
    { title: 'เกียร์ว่าง', text: 'เฟืองหมุนครบ แต่ไม่มีปลอกไหนล็อก เพลาส่งจึงนิ่ง', set: { ...N, gear: 'N' }, focus: 'synchro' },
    { title: 'เหยียบคลัตช์', text: 'ตัดกำลังจากเครื่อง เฟืองชะลอลง', set: { ...N, gear: 'N', pedal: 'down' }, focus: 'plate' },
    { title: 'เข้าเกียร์ 1', text: 'ก้ามปูดันปลอกไปล็อกเฟืองสีแดง แรงบิดมากที่สุด', set: { ...N }, focus: 'g1' },
    { title: 'เกียร์ 4 ต่อตรง', text: 'ปลอกต่อเพลารับกับเพลาส่ง ไม่ผ่านเพลารอง', set: { ...N, gear: '4' }, focus: 'output' },
    { title: 'ถอยหลัง', text: 'เฟืองกลับทางเลื่อนเข้าคั่น เพลาส่งหมุนกลับ', set: { ...N, gear: 'R', rpm: 1000 }, focus: 'idler' }
  ],
  controls: [
    { type: 'seg', key: 'gear', label: 'เกียร์', options: [['N', 'ว่าง'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['R', 'ถอย']] },
    { type: 'seg', key: 'pedal', label: 'แป้นคลัตช์', options: [['up', 'ปล่อย'], ['down', 'เหยียบ']] },
    { type: 'range', key: 'rpm', label: 'รอบเครื่อง', min: 800, max: 6000, step: 100, fmt: v => (+v).toLocaleString() + ' รอบ/นาที' }
  ],
  readout: st => { const b = box5(st); return { big: [b.r ? Math.abs(b.r).toFixed(2) + ' : 1' : 'ว่าง', NAME[st.gear]], rows: [['เพลาส่ง', Math.abs(b.out).toFixed(0) + ' รอบ/นาที'], ['แรงบิดเข้า', st.pedal === 'down' ? '0 N·m' : '120 N·m'], ['แรงบิดออก', Math.abs(b.tq).toFixed(0) + ' N·m'], ['ความเร็วรถโดยประมาณ', b.kmh.toFixed(0) + ' กม./ชม.']], note: st.pedal === 'down' ? 'คลัตช์จาก เครื่องหมุนแต่ไม่มีกำลังเข้าเกียร์' : st.gear === 'R' ? 'ต้องหยุดรถสนิทก่อนเข้าเกียร์ถอยทุกครั้ง' : 'แรงบิดออก = แรงบิดเข้า × อัตราทด (ยังไม่หักแรงเสียดทาน)', warn: false }; },
  quiz: [
    { q: 'เฟือง 20 ฟันขับ 30 ฟัน แล้ว 14 ฟันขับ 36 ฟัน อัตราทดรวมเท่าใด', c: ['1.50', '2.57', '3.86', '5.36'], a: 2, why: '30/20 × 36/14 = 1.5 × 2.571 = 3.86' },
    { q: 'เข้าเกียร์ 2 ชิ้นส่วนใดเลื่อน', c: ['เฟืองเกียร์ 2', 'ปลอกซิงโครเมช', 'เพลารอง', 'เสื้อเกียร์'], a: 1, why: 'เฟืองขบกันตลอด ปลอกเลื่อนไปล็อกเฟืองติดเพลา' },
    { q: 'เฟืองกลับทางมีไว้ทำไม', c: ['เพิ่มความเร็ว', 'ทำให้เพลาส่งหมุนกลับทาง', 'กรองน้ำมัน', 'ลดเสียง'], a: 1, why: 'เพิ่มเฟืองอีกหนึ่งตัว ทิศหมุนจึงกลับ' },
    { q: 'แรงบิดเข้า 100 นิวตันเมตร เกียร์ทด 2.07 ได้แรงบิดออกเท่าใด', c: ['48', '100', '207', '414'], a: 2, why: '100 × 2.07 = 207 นิวตันเมตร' },
    { q: 'เข้าเกียร์แล้วครูดทุกเกียร์ ควรตรวจอะไรก่อน', c: ['คลัตช์จากไม่ขาด', 'ลมยาง', 'หัวเทียน', 'หม้อน้ำ'], a: 0, why: 'คลัตช์ยังลากอยู่ เพลารับจึงไม่หยุด' }
  ]
};
