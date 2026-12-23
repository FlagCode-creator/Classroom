import { THREE, D, add, many, group, mat, box, cyl, poly, slab, rbox, rect, disc, holes, ring, lathe, tube, curve, belt, bolts, dots, clamp, mix } from '../kit.js';
import { ds, metals, bearing } from './engine-kit.js';
import { around, ease } from './chassis-kit.js';

const H = Math.PI / 2, P = .4, CIRC = 1.85, F = [-5, 3.3], B = [4.2, 3.6];
/** รัศมีวงพิตช์ของสเตอร์ n ฟัน (หน่วยภาพ) */
export const pitchR = n => P / 2 / Math.sin(Math.PI / n);
/** อัตราทด ความเร็ว และแรง; rpm = รอบเพลาสเตอร์หน้า */
export function drive(st) {
  const ratio = st.rear / st.front, wheel = st.rpm / ratio, eff = { none: .98, dry: .9, worn: .94 }[st.fault];
  return { ratio, wheel, kmh: wheel * CIRC * .06, gain: ratio * eff, eff, slack: st.slack > 35 ? 'loose' : st.slack < 15 ? 'tight' : 'ok' };
}
const SLACK = { loose: ['โซ่หย่อนเกินไป', 'เสี่ยงโซ่ตก'], ok: ['โซ่ตึงพอดี', 'ขยับได้ 15–35 มม.'], tight: ['โซ่ตึงเกินไป', 'ลูกปืนและโซ่สึกเร็ว'] };
/** รูปสเตอร์ n ฟัน; worn = ฟันเอนแหลมเหมือนครีบฉลาม */
function sprocket(n, worn, bore) {
  const r = pitchR(n), s = new THREE.Shape(), T = worn ? [[0, -.12], [.2, -.11], [.42, .02], [.62, .15], [.68, .14], [.74, .02], [.86, -.1]] : [[0, -.12], [.17, -.1], [.31, .02], [.43, .13], [.57, .13], [.69, .02], [.83, -.1]];
  for (let i = 0; i < n; i++) T.forEach(([q, d], j) => { const a = (i + q) / n * Math.PI * 2, k = r + d; s[i + j ? 'lineTo' : 'moveTo'](k * Math.cos(a), k * Math.sin(a)); });
  s.holes.push(disc(bore)); if (r > 1.6) for (let i = 0; i < 6; i++) { const a = i / 3 * Math.PI + .52; s.holes.push(disc((r - 1.1) * .32, (r * .5 + .5) * Math.cos(a), (r * .5 + .5) * Math.sin(a))); }
  return slab(s, .16, .08);
}

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu, cut, hole } = metals(), gold = mat(0xe0ac3a, 'steel');
  // ล้อหลังซี่ลวด
  const w = group(root, { at: [B[0], B[1], -1.25] }), R = 4.15, tr = group(w, { rot: [H, 0, 0], part: 'tyre' }); add(tr, lathe([[3.25, -.42], [3.35, -.55], [3.8, -.66], [4.02, -.5], [R, -.22], [R, .22], [4.02, .5], [3.8, .66], [3.35, .55], [3.25, .42]], 90), rubber); many(tr, box(.1, .3, .16, .02), rubber, [-1, 1].flatMap(s => Array.from({ length: 54 }, (_, i) => { const a = i / 27 * Math.PI + (s > 0 ? .058 : 0); return [(R - .02) * Math.cos(a), s * .24, (R - .02) * Math.sin(a), 0, -a, s * .3]; })), { hull: false });
  add(w, lathe([[3.05, -.36], [3.3, -.5], [3.4, -.46], [3.3, -.3], [3.18, 0], [3.3, .3], [3.4, .46], [3.3, .5], [3.05, .36], [3, 0]], 80), mat(0xd8dde2, 'steel'), { rot: [H, 0, 0], part: 'rim' }); add(w, lathe([[0, -.7], [.95, -.7], [1.05, -.6], [1.05, .1], [.7, .2], [.62, .6], [.5, .7], [0, .7]], 48), alu, { rot: [H, 0, 0], part: 'hub' }); many(w, ring(1.08, 1, .05), alu, [-.45, -.25, -.05].map(z => [0, 0, z]), { part: 'hub', hull: false });
  many(w, cyl(.028, 2.35, .028, 8), steel, Array.from({ length: 36 }, (_, i) => { const a = i / 18 * Math.PI, s = i % 2 ? 1 : -1, t = (i % 4 < 2 ? 1 : -1) * .32; return [2 * Math.cos(a + t * .3), 2 * Math.sin(a + t * .3), s * .3 * (i % 2 ? 1 : .9), -s * .1 * Math.sin(0), 0, a - H + t]; }), { part: 'rim', hull: false });
  add(root, cyl(.2, 3.6), steel, { at: [B[0], B[1], -.8], rot: [H, 0, 0], part: 'axle' }); bolts(root, [[B[0], B[1], .85, H]], .3, { part: 'axle' });
  // สวิงอาร์มและตัวตั้งโซ่
  const red = mat(0xb5231d, 'paint'); add(root, slab(holes(poly([[-3.4, 2.9], [-3.4, 3.9], [-2.2, 4], [3, 3.95], [5.9, 4], [5.9, 3.2], [3, 3.2], [-2.2, 2.95]]), rect(2.2, .34, .15, 4.55, B[1])), .34, .72), red, { part: 'swing' }); add(root, cyl(.5, 3), red, { at: [-3.35, 3.4, -.7], rot: [H, 0, 0], part: 'swing' }); bolts(root, [[-3.35, 3.4, .8, H]], .26, { part: 'swing' });
  const adj = group(root, { part: 'adjust' }); add(adj, rbox(.95, .7, .1, .12), steel, { at: [B[0], B[1], .78] }); add(adj, cyl(.08, 1.7), steel, { at: [5.3, B[1], .6], rot: [0, 0, H] }); bolts(adj, [[6, B[1], .6, 0, 0, -H], [6.2, B[1], .6, 0, 0, -H]], .15); many(root, box(.03, .16, .02), mat(0xffffff), Array.from({ length: 8 }, (_, i) => [3.5 + i * .3, B[1] + .27, .735]), { hull: false, part: 'adjust' });
  // เรือนเครื่องด้านสเตอร์หน้า
  add(root, slab(poly([[-9.4, 1.2], [-3.9, 1.2], [-3.6, 2.3], [-3.7, 4.4], [-4.4, 5.4], [-7.4, 5.6], [-9, 4.8], [-9.6, 3]]), 1.8, -.55, .12), mat(0x9ca5af, 'cast'), { part: 'engine' }); add(root, slab(poly([[-9, 1.7], [-6.6, 1.6], [-6.4, 3], [-6.6, 4.8], [-8.5, 4.6], [-9.2, 3]]), .5, -.1, .14), mat(0x7d8792, 'cast'), { part: 'engine' }); add(root, ring(.95, .4, .16), mat(0x7d8792, 'cast'), { at: [F[0], F[1], -.5], part: 'engine' }); bolts(root, [[-8.7, 1.95], [-6.9, 1.9], [-6.85, 4.5], [-8.4, 4.3]].map(([x, y]) => [x, y, -.1, H]), .13, { part: 'engine' }); for (let i = 0; i < 6; i++) add(root, box(2.6 - i * .05, .13, 1.7), mat(0x8b949f, 'cast'), { at: [-7.2, 5.85 + i * .32, -1.4], part: 'engine' }); add(root, box(1.9, 2, 1.3), mat(0x7d8792, 'cast'), { at: [-7.2, 6.6, -1.4], part: 'engine' });
  add(root, slab(poly([[-2.6, 5.35], [3.6, 6.25], [5.2, 5.9], [5.35, 6.1], [3.7, 6.52], [-2.7, 5.6]]), .6, .35), mat(0x2b3038, 'plastic'), { part: 'guard' });
  // สเตอร์ สร้างใหม่เมื่อเปลี่ยนจำนวนฟัน
  const fg = group(root, { at: [F[0], F[1], 0], part: 'front' }), bg = group(root, { at: [B[0], B[1], 0], part: 'rear' }); add(fg, cyl(.24, 1.1), steel, { at: [0, 0, -.2], rot: [H, 0, 0] }); bolts(fg, [[0, 0, .1, H]], .24); add(bg, ring(.85, .22, .3), alu, { at: [0, 0, -.18] }); bolts(bg, around(6, .66, .06, () => [H, 0, 0]), .11);
  let fs, bs, key = '', way, n = 0, rest = 0;
  const MAX = 90, plate = (r, waist) => { const s = new THREE.Shape(); s.absarc(P / 2, 0, r, -2.2, 2.2, false); s.quadraticCurveTo(0, waist, -P / 2 + r * Math.cos(Math.PI - 2.2), r * Math.sin(2.2)); s.absarc(-P / 2, 0, r, Math.PI - 2.2, Math.PI + 2.2, false); s.quadraticCurveTo(0, -waist, P / 2 + r * Math.cos(2.2), -r * Math.sin(2.2)); return poly(s.extractPoints(5).shape.map(p => [p.x, p.y])); };
  const zero = () => Array.from({ length: MAX }, () => [0, 0, 0]), chainM = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .9, roughness: .3 }), dark = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: .85, roughness: .35 }), mk = (g, m) => { const x = many(root, g, m, zero(), { part: 'chain' }); x.frustumCulled = false; x.children.forEach(c => c.frustumCulled = false); return x; };
  const roll = mk(cyl(.115, .26, .115, 16), mat(0xe3e7eb, 'steel')), pin = mk(cyl(.055, .56, .055, 12), mat(0xb9a05c, 'steel')), outer = [.24, -.24].map(z => [mk(slab(plate(.155, .1), .055, .0275, 0), chainM), z]), inner = [.165, -.165].map(z => [mk(slab(plate(.165, .1), .055, .0275, 0), dark), z]), q = new THREE.Object3D();
  // ไม้บรรทัดวัดความหย่อน
  const rl = group(root, { at: [-.2, 0, .55], part: 'ruler' }), rt = 2.6; add(rl, box(.5, rt, .06), mat(0xf6d04a, 'plastic'), { at: [0, .75, 0] }); many(rl, box(.2, .025, .01), hole, Array.from({ length: 12 }, (_, i) => [-.14, -.4 + i * .21, .035]), { hull: false }); const mk1 = add(rl, box(.9, .05, .05), mat(0xd8402c), { at: [0, 0, .05], hull: false });
  const flow = dots(root, 16, .1, 0xff7a1a), rust = dots(root, 14, .05, 0x9a4a1c), shine = new THREE.Color(0xd3b063), bare = new THREE.Color(0xc9ced4), old = new THREE.Color(0x8a4f2c);
  let s = 0, sag = .3, t = 0, fr = 0, k = 0;
  return {
    settled: () => rest,
    update(dt) {
      const id = `${st.front},${st.rear},${st.fault === 'worn'}`; if (id !== key) {
        key = id; rest++; for (const [g, o] of [[fg, fs], [bg, bs]]) if (o) { g.remove(o); o.geometry.dispose(); }
        fs = add(fg, sprocket(+st.front, st.fault === 'worn', .24), mat(0xc3cad1, 'steel')); bs = add(bg, sprocket(+st.rear, st.fault === 'worn', .5), gold); fs.position.z = bs.position.z = 0;
        const a = [...F, pitchR(st.front)], b = [...B, pitchR(st.rear)]; let c = belt([a, b], P); n = c.n - c.n % 2; way = c; k = a[2];
      }
      const run = st.playing ? dt : 0, d = drive(st), v = st.rpm / 60 * .35; t += run; fr -= run * v * 2 * Math.PI / 6; s = -fr * k; sag = ease(sag, st.slack / 50 * .95, dt); const rf = pitchR(st.front), rr = pitchR(st.rear);
      const at = i => { const p = way.at(i / n + fr * 0 - s / way.len), x = p.x, u = (x - F[0]) / (B[0] - F[0]), mid = mix(F[1] - rf, B[1] - rr, u); if (u > 0 && u < 1 && p.y < mix(F[1], B[1], u)) { p.y = Math.min(p.y, mid + .06) - sag * 4 * u * (1 - u) + (run ? Math.sin(t * 13 + x) * .05 * clamp(sag - .5) * 4 * u * (1 - u) : 0); } return p; };
      const pts = Array.from({ length: n + 1 }, (_, i) => at(i)), place = (m, i, x, y, z, a, on = 1) => { q.position.set(x, y, z); q.rotation.set(0, 0, a); q.scale.setScalar(on ? 1 : .0001); q.updateMatrix(); m.setMatrixAt(i, q.matrix); };
      for (let i = 0; i < MAX; i++) {
        const on = i < n, p = pts[on ? i : 0], o = pts[on ? i + 1 : 1]; q.position.set(p.x, p.y, 0); q.rotation.set(H, 0, 0); q.scale.setScalar(on ? 1 : .0001); q.updateMatrix(); roll.setMatrixAt(i, q.matrix); pin.setMatrixAt(i, q.matrix);
        const a = Math.atan2(o.y - p.y, o.x - p.x), x = (p.x + o.x) / 2, y = (p.y + o.y) / 2, e = i % 2 === 0; for (const [m, z] of outer) place(m, i, x, y, z, a, on && e); for (const [m, z] of inner) place(m, i, x, y, z, a, on && !e);
      }
      for (const m of [roll, pin, ...outer.map(x => x[0]), ...inner.map(x => x[0])]) m.instanceMatrix.needsUpdate = true;
      // หมุนสเตอร์ให้ร่องฟันตรงกับลูกกลิ้งที่ขบอยู่
      const mesh = (c, side, r, teeth, th) => { let b = null; for (const p of pts) if (!b || (p.x - b.x) * side > 0) b = p; const w0 = Math.PI * 2 / teeth, e = Math.atan2(b.y - c[1], b.x - c[0]) - th; return th + e - Math.round(e / w0) * w0; };
      fg.rotation.z = mesh(F, -1, rf, st.front, -s / rf * -1); bg.rotation.z = mesh(B, 1, rr, st.rear, s / rr); w.rotation.z = bg.rotation.z;
      const L = st.fault === 'dry'; chainM.color.copy(L ? old : shine); chainM.roughness = L ? .8 : .3; dark.color.copy(L ? old : bare); dark.roughness = L ? .85 : .35;
      const low = mix(F[1] - rf, B[1] - rr, (rl.position.x - F[0]) / (B[0] - F[0])); rl.position.y = low - 1.3; mk1.position.y = 1.3 - sag;
      flow.set(i => { const u = (i / 16 + t * .4) % 1; return [mix(B[0], F[0], u), mix(B[1] + rr, F[1] + rf, u) + .34, .1, st.rpm > 0 ? 1 : 0]; }); rust.set(i => { const u = (i / 14 + t * .7) % 1; return [mix(-3, 3, i * .618 % 1), 2 - u * 1.8, .1, L || st.fault === 'worn' ? 1 - u : 0]; });
    }
  };
}

const N = { front: 14, rear: 36, rpm: 1500, slack: 25, fault: 'none' };
export default {
  id: 'chain', title: 'โซ่และสเตอร์', en: 'Chain and sprockets',
  view: { from: [-3, 7, 30], at: [-.5, 3.9, 0], size: [18.6, 9.6], turn: 60 },
  state: { ...N },
  build,
  live: st => { const d = drive(st), k = SLACK[d.slack]; return `<b>อัตราทด ${d.ratio.toFixed(2)} : 1</b><span>${st.fault === 'none' ? k[0] : st.fault === 'dry' ? 'โซ่แห้งเป็นสนิม' : 'ฟันสเตอร์สึก'} · ${d.kmh.toFixed(0)} กม./ชม.</span>`; },
  parts: [
    { id: 'front', key: 1, still: 1, name: 'สเตอร์หน้า', en: 'Drive sprocket', at: [-.5, .5, .15], text: 'ตัวเล็ก ติดกับเพลาเกียร์ เป็นตัวขับ เพิ่ม 1 ฟันมีผลราวเท่ากับลดสเตอร์หลัง 2–3 ฟัน' },
    { id: 'rear', key: 1, still: 1, name: 'สเตอร์หลัง', en: 'Driven sprocket', at: [1.1, -1.1, .15], text: 'ตัวใหญ่ ติดกับดุมล้อ ฟันมากแรงดี ฟันน้อยวิ่งเร็ว' },
    { id: 'chain', key: 1, name: 'โซ่ลูกกลิ้ง', short: 'โซ่', en: 'Roller chain', at: [-1.2, 5, .2], text: 'ลูกกลิ้งหมุนได้ จึงลงร่องฟันโดยไม่เสียดสีมาก แผ่นนอกกับแผ่นในสลับกันทีละข้อ' },
    { id: 'ruler', key: 1, name: 'ไม้วัดความหย่อน', en: 'Slack gauge', at: [.25, .3, .1], text: 'วัดกึ่งกลางเส้นล่าง ดันขึ้นลงแล้วดูว่าขยับกี่มิลลิเมตร ขีดสีแดงคือตำแหน่งโซ่' },
    { id: 'adjust', key: 1, name: 'ตัวตั้งโซ่', en: 'Chain adjuster', at: [6, 3.6, .6], text: 'หมุนน็อตดึงล้อไปหลัง ขีดซ้ายขวาต้องตรงกัน ไม่อย่างนั้นล้อเอียง' },
    { id: 'axle', key: 1, name: 'แกนล้อหลัง', en: 'Rear axle', at: [4.2, 3.4, .95], text: 'คลายน็อตนี้ก่อนตั้งโซ่ และขันกลับตามแรงบิดในคู่มือ' },
    { id: 'swing', key: 1, name: 'สวิงอาร์ม', en: 'Swing arm', at: [-1.4, 3.6, .75], text: 'แขนที่ล้อหลังขยับขึ้นลง คนนั่งแล้วโซ่ตึงขึ้น จึงต้องเผื่อหย่อนไว้' },
    { id: 'guard', key: 1, name: 'บังโซ่', en: 'Chain guard', at: [2.6, 6.2, .4], text: 'กันชายผ้าและนิ้วเข้าโซ่ ห้ามถอดทิ้ง พระและสามเณรระวังชายจีวรเป็นพิเศษ' },
    { id: 'engine', key: 1, name: 'เครื่องยนต์และเกียร์', short: 'เครื่องยนต์', en: 'Engine and gearbox', at: [-8.2, 4.6, 0], text: 'ส่งกำลังออกทางเพลาสเตอร์หน้า' },
    { id: 'tyre', key: 1, still: 2, name: 'ยางหลัง', en: 'Rear tyre', at: [2.6, .66, 2.8], text: 'เส้นรอบวงราว 1.85 เมตร ล้อหมุนหนึ่งรอบรถไปได้เท่านี้' },
    { id: 'rim', name: 'วงล้อและซี่ลวด', en: 'Rim and spokes', text: 'ซี่ลวดดึงสลับกันสองทาง หย่อนแล้ววงล้อแกว่ง' },
    { id: 'hub', name: 'ดุมล้อ', en: 'Hub', text: 'ข้างในมียางกันกระชาก ลดแรงกระตุกจากโซ่' }
  ],
  overview: `<p class="lead">โซ่พาแรงจากเครื่องยนต์ไปล้อหลัง ขนาดสเตอร์สองตัวกำหนดว่ารถจะแรงหรือเร็ว</p>
  <h3>อัตราทด</h3><p><b>ฟันสเตอร์หลัง ÷ ฟันสเตอร์หน้า</b> เช่น 36 ÷ 14 = 2.57 สเตอร์หน้าหมุน 2.57 รอบ ล้อหมุน 1 รอบ แรงบิดเพิ่มราว 2.57 เท่า</p>
  <table><thead><tr><th>เปลี่ยน</th><th>ได้</th><th>เสีย</th></tr></thead><tbody><tr><td>หน้าเล็กลง หรือหลังใหญ่ขึ้น</td><td>ออกตัวแรง ขึ้นเขาดี</td><td>ความเร็วลด รอบสูง</td></tr><tr><td>หน้าใหญ่ขึ้น หรือหลังเล็กลง</td><td>วิ่งเร็ว รอบต่ำ</td><td>อืด ขึ้นเขายาก</td></tr></tbody></table>
  <h3>ดูแลโซ่</h3><ul><li>ล้างและหยอดน้ำมันโซ่ทุกราว 500 กม. หรือหลังลุยฝน</li><li>ตั้งความหย่อนตามคู่มือ มักอยู่ที่ 15–35 มม.</li><li>โซ่และสเตอร์สึกไปด้วยกัน เปลี่ยนทั้งชุด</li></ul>
  <div class="danger"><b>อันตราย นิ้วขาด</b> ดับเครื่องและดึงกุญแจออกก่อนจับโซ่ทุกครั้ง ห้ามเช็ดหรือหยอดน้ำมันขณะติดเครื่องเข้าเกียร์ หมุนล้อด้วยมือเท่านั้น เก็บชายผ้าให้พ้นโซ่</div>`,
  steps: [
    { title: 'สเตอร์หน้าดึงโซ่', text: 'เครื่องหมุนสเตอร์หน้า โซ่เส้นบนตึงเพราะเป็นด้านที่รับแรง เส้นล่างหย่อน', set: { ...N }, focus: 'front' },
    { title: 'ลูกกลิ้งลงร่องฟัน', text: 'แต่ละข้อห่างเท่ากับระยะฟัน แรงจึงกระจายหลายฟันพร้อมกัน', set: { ...N, rpm: 600 }, focus: 'chain' },
    { title: 'สเตอร์หลังหมุนช้าแต่แรง', text: 'ฟันมากกว่าจึงหมุนช้ากว่า แรงบิดเพิ่มตามอัตราทด', set: { ...N }, focus: 'rear' },
    { title: 'วัดความหย่อน', text: 'ตั้งขาตั้งกลาง วัดกึ่งกลางเส้นล่าง หมุนล้อวัดหลายจุดเพราะโซ่ยืดไม่เท่ากัน', set: { ...N, slack: 45, rpm: 0 }, focus: 'ruler' },
    { title: 'ตั้งโซ่', text: 'คลายแกนล้อ หมุนตัวตั้งสองข้างเท่ากันจนหย่อนพอดี แล้วขันแกนล้อกลับให้แน่น', set: { ...N, slack: 25, rpm: 0 }, focus: 'adjust' }
  ],
  controls: [
    { type: 'range', key: 'front', label: 'สเตอร์หน้า', min: 13, max: 16, step: 1, fmt: v => v + ' ฟัน' },
    { type: 'range', key: 'rear', label: 'สเตอร์หลัง', min: 32, max: 44, step: 1, fmt: v => v + ' ฟัน' },
    { type: 'range', key: 'rpm', label: 'รอบเพลาสเตอร์หน้า', min: 0, max: 3000, step: 100, fmt: v => v.toLocaleString() + ' รอบ/นาที' },
    { type: 'range', key: 'slack', label: 'ความหย่อนโซ่', min: 5, max: 60, step: 5, fmt: v => v + ' มม.' },
    { type: 'seg', key: 'fault', label: 'สภาพโซ่', options: [['none', 'ดี'], ['dry', 'แห้งเป็นสนิม'], ['worn', 'ฟันสเตอร์สึก']] }
  ],
  readout: st => {
    const d = drive(st), k = SLACK[d.slack], bad = st.fault !== 'none';
    return { big: [d.ratio.toFixed(2) + ' : 1', k[0]], rows: [['ความเร็วรถ', d.kmh.toFixed(0) + ' กม./ชม.'], ['ล้อหลังหมุน', d.wheel.toFixed(0) + ' รอบ/นาที'], ['แรงบิดที่ล้อ', d.gain.toFixed(2) + ' เท่าของสเตอร์หน้า'], ['ความหย่อน', `${st.slack} มม. ${k[1]}`]],
      note: st.fault === 'dry' ? '<b>โซ่แห้ง</b> เสียดสีมาก เสียงดัง กินแรงและยืดเร็ว ล้าง เช็ดแห้ง แล้วหยอดน้ำมันโซ่' : st.fault === 'worn' ? '<b>ฟันแหลมเอนเหมือนครีบฉลาม</b> โซ่จะกระโดดข้ามฟัน เปลี่ยนโซ่และสเตอร์ทั้งชุด' : d.slack === 'loose' ? '<b>โซ่หย่อน</b> กระตุกตอนเร่งและอาจตกไปขัดล้อจนล้ม ตั้งโซ่ก่อนใช้รถ' : d.slack === 'tight' ? '<b>โซ่ตึง</b> พอคนนั่งแล้วสวิงอาร์มขยับ โซ่จะยิ่งตึง ลูกปืนพังเร็ว' : 'ระยะระหว่างสเตอร์ในภาพย่อให้สั้นลงเพื่อให้เห็นชัด ค่าความหย่อนให้ยึดคู่มือรถ', warn: bad || d.slack !== 'ok' };
  },
  quiz: [
    { q: 'สเตอร์หน้า 15 ฟัน สเตอร์หลัง 45 ฟัน อัตราทดเท่าใด', c: ['0.33', '3', '30', '60'], a: 1, why: '45 ÷ 15 = 3' },
    { q: 'อยากให้รถขึ้นเขาดีขึ้น ควรทำอย่างไร', c: ['ลดฟันสเตอร์หลัง', 'เพิ่มฟันสเตอร์หลัง', 'ทำโซ่ให้หย่อน', 'เพิ่มฟันสเตอร์หน้า'], a: 1, why: 'อัตราทดมากขึ้น แรงบิดที่ล้อมากขึ้น' },
    { q: 'ขณะเร่งเครื่อง โซ่เส้นใดตึง', c: ['เส้นบน', 'เส้นล่าง', 'ตึงเท่ากัน', 'ไม่มีเส้นใดตึง'], a: 0, why: 'สเตอร์หน้าดึงโซ่เส้นบนมาหาตัว' },
    { q: 'ทำไมต้องเผื่อโซ่หย่อนไว้เล็กน้อย', c: ['ให้ประหยัดน้ำมันโซ่', 'สวิงอาร์มขยับแล้วโซ่ตึงขึ้น', 'ให้มีเสียง', 'ให้ถอดง่าย'], a: 1, why: 'ระยะระหว่างสเตอร์เปลี่ยนตามการยุบของช่วงล่าง' },
    { q: 'หยอดน้ำมันโซ่อย่างไรจึงปลอดภัย', c: ['ติดเครื่องเข้าเกียร์แล้วหยอด', 'ดับเครื่อง ดึงกุญแจ แล้วหมุนล้อด้วยมือ', 'ให้เพื่อนเร่งเครื่อง', 'ใช้นิ้วป้ายขณะหมุน'], a: 1, why: 'โซ่ที่หมุนด้วยเครื่องยนต์ตัดนิ้วขาดได้ในพริบตา' }
  ]
};
