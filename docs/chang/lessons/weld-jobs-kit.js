/* ชิ้นงานของบทลองเชื่อมเอง: รูปทรงแผ่นและท่อ เส้นทางแนวเชื่อม และหน้าตัดของแต่ละแนว
   1 หน่วย = 10 มม. ทุกแนวยาว 150 มม. */
import { THREE, add, group, many, mat, box, cyl, lathe, slab, poly, clamp } from '../kit.js';
import { M } from './weld-kit.js';

const A = Math.SQRT1_2, L = 15, R = L / Math.PI, H = Math.PI / 2;
/** แนวตรงตามแกน x ที่ (y, z) หันออกทาง n */
const line = (y, z, n) => u => ({ p: [(u - .5) * L, y, z], t: [1, 0, 0], n });
/** เลื่อนกรอบไป b, n แล้วเอียงรอบทิศเดิน f เรเดียน */
const shift = (o, b, n, f) => { const T = new THREE.Vector3(...o.t), N = new THREE.Vector3(...o.n), B = new THREE.Vector3().crossVectors(T, N), P = new THREE.Vector3(...o.p).addScaledVector(B, b).addScaledVector(N, n); return { p: P.toArray(), t: o.t, n: N.multiplyScalar(Math.cos(f)).addScaledVector(B, -Math.sin(f)).toArray() }; };
/* แนวโค้ง: คลื่นหนึ่งลูก แบ่งจุดตามความยาวจริงให้ครบ 150 มม. */
const wave = (() => { const n = 600, a = 1.35, run = s => { const P = [[-s / 2, 0]]; let l = 0; const D = [0]; for (let i = 1; i <= n; i++) { const x = (i / n - .5) * s, z = -a * Math.sin(i / n * Math.PI * 2); l += Math.hypot(x - P[i - 1][0], z - P[i - 1][1]); P.push([x, z]); D.push(l); } return { P, D, l }; }; let lo = 10, hi = 15; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; run(m).l > L ? hi = m : lo = m; } const { P, D, l } = run(lo);
  return { span: lo, at(u) { const q = clamp(u) * l; let i = 1; while (i < n && D[i] < q) i++; const f = (q - D[i - 1]) / (D[i] - D[i - 1]), [x, z] = P[i - 1], [X, Z] = P[i]; return { p: [x + (X - x) * f, 0, z + (Z - z) * f], t: [X - x, 0, Z - z], n: [0, 1, 0] }; } }; })();
const half = T => .1 + T * .577;   // ครึ่งความกว้างร่องวี 60° ที่ระยะ T เหนือราก
const FLAT = [[-1, 0], [1, 0]], WALL = [[-A, A], [A, A]], OUT = [[-A, -A], [A, -A]];
const Z0 = () => [[0, 0], [0, 0]], flat = () => ({ toe: Z0, dir: FLAT, grow: .5 });   // grow: สีจากความร้อนเริ่มห่างจากกลางแนวกี่เท่าของความกว้าง
/** ฟิลเลตขายาว leg: ผิวหน้าอยู่ห่างมุม leg/√2 */
const fil = (leg, h) => [leg * 2 * A, h * .3, leg * A], wall = { toe: Z0, dir: WALL, grow: A };
const many3 = T => T < .5 ? 1 : 3;

/* n(T) จำนวนแนว · path(k, T) เส้นทางของแนวที่ k · sec(k, w, h, T) → [กว้าง, สูง, ฐาน] · low ระยะถึงโต๊ะ · yaw หมุนให้เห็นแนว · lift ตั้งลวดชันขึ้น · over ความสูงที่สายต้องข้าม · turn หมุนชิ้นงานต่อแนว · toe dir ผิวแผ่นสองข้างแนว */
export const JOB = {
  bead: { name: 'แนวบนแผ่น', en: 'Bead on plate', say: 'ฝึกมือก่อนต่อจริง คุมความเร็วและระยะอาร์กให้นิ่ง', n: () => 1, path: () => line(0, 0, [0, 1, 0]), sec: (k, w, h) => [w, h, 0], ...flat() },
  surf: { name: 'เชื่อมพอก', en: 'Surfacing', say: 'วางแนวเรียงกัน ทับแนวเดิมราวหนึ่งในสาม ใช้เสริมผิวที่สึก', n: () => 5, path: k => line(0, (k - 2) * .68, [0, 1, 0]), sec: (k, w, h) => [w, h, 0], ...flat() },
  wave: { name: 'แนวโค้ง', en: 'Curved bead', say: 'เลี้ยวตามเส้นชอล์ก หมุนข้อมือให้ลวดชี้ไปตามทางเดิน', n: () => 1, path: () => wave.at, sec: (k, w, h) => [w, h, 0], span: wave.span, ...flat() },
  butt: { name: 'ต่อชน ร่องตรง', en: 'Square butt', say: 'แผ่นบางวางชิดกัน เชื่อมแนวเดียว', n: () => 1, path: () => line(0, 0, [0, 1, 0]), sec: (k, w, h) => [w, h, 0], ...flat() },
  vee: { name: 'ต่อชน ร่องวี', en: 'V-groove', say: 'แผ่นหนาต้องบากมุม แล้วเติมเป็นชั้น ราก เติม ปิดหน้า', n: T => T < .5 ? 2 : T < .8 ? 3 : 4, path: () => line(0, 0, [0, 1, 0]), sec(k, w, h, T) { const n = this.n(T), d = T * (1 - (k + 1) / n); return k === n - 1 ? [Math.max(w * .8, half(T) * 2 + .26), h, 0] : [half(T - d) * 2 + .03, h * .4, -d]; }, toe: T => [[-half(T) - .1, 0], [half(T) + .1, 0]], dir: FLAT },
  tee: { stack: 1, over: 4.1, name: 'ต่อตัวที', en: 'T-joint fillet', say: 'ชี้ลวดเข้ามุม แบ่งความร้อนให้สองแผ่น แผ่นหนาใช้สามแนว', n: many3, yaw: .62, path: k => u => { const o = line(0, 0, [0, A, A])(u); return k ? k === 1 ? shift(o, .335, .585, .33) : shift(o, -.3, .7, -.06) : o; }, sec: (k, w, h) => k ? [.86, h * .9, -.03] : fil(clamp(w * .62, .25, .85), h), ...wall },
  lap: { name: 'ต่อเกย', en: 'Lap fillet', say: 'ซ้อนแผ่นแล้วเชื่อมขอบ ระวังขอบแผ่นบนละลายหาย', n: () => 1, yaw: .5, path: () => line(0, 0, [0, A, A]), sec: (k, w, h, T) => fil(Math.min(clamp(w * .62, .25, .85), T), h), toe: T => { const l = Math.min(T, .6) * A; return [[-T * A, T * A], [l, l]]; }, dir: [[-A, -A], [A, A]] },
  corner: { name: 'ต่อมุมนอก', en: 'Outside corner', say: 'ใช้กับกล่องและถัง เติมร่องมุมให้โค้งมนพอดี', n: () => 1, yaw: .5, path: (k, T) => line(-T, 0, [0, A, A]), sec: (k, w, h, T) => [T * 2 * A + .04, .1 + h * .5, T * A], toe: T => [[-T * A, T * A], [T * A, T * A]], dir: OUT, low: T => -T - 2.7 },
  edge: { name: 'ต่อขอบ', en: 'Edge joint', say: 'สองแผ่นประกบกัน เชื่อมปิดสันด้านบน ใช้กับแผ่นบาง', n: () => 1, yaw: .35, path: () => line(0, 0, [0, 1, 0]), sec: (k, w, h, T) => [Math.min(w, T * 2 - .04), h, 0], toe: T => [[-T, 0], [T, 0]], dir: [[0, -1], [0, -1]], low: () => -3.2 },
  flange: { name: 'ท่อกับแผ่น', en: 'Pipe to plate', say: 'เดินรอบโคนท่อครึ่งวง แล้วหมุนงานเชื่อมอีกครึ่ง', n: () => 2, k: .86, lift: .9, over: 3.4, span: R * 2, turn: 'y', path: k => u => { const a = Math.PI * u + k * Math.PI, c = Math.cos(a), s = Math.sin(a); return { p: [-R * c, 0, R * s], t: [s, 0, c], n: [-A * c, A, A * s] }; }, sec: (k, w, h) => fil(clamp(w * .55, .25, .75), h), ...wall },
  pipe: { name: 'ท่อชนท่อ', en: 'Pipe butt', say: 'เดินข้ามหลังท่อทีละครึ่งวง ตั้งลวดเข้าหาแกนท่อเสมอ', n: () => 2, k: .6, span: R * 2, turn: 'z', path: k => u => { const a = Math.PI * u + k * Math.PI, c = Math.cos(a), s = Math.sin(a); return { p: [-R * c, R * s, 0], t: [s, c, 0], n: [-c, s, 0] }; }, sec: (k, w, h) => [w, h, 0], ...flat(), low: () => -R - 1.24 }
};
export const low = (j, T) => JOB[j].low?.(T) ?? -T - .5;

/** สร้างแผ่นหรือท่อของงาน j หนา T ใน g; คืนตำแหน่งป้ายชื่อและคีมสายดิน */
export function pieces(g, fix, j, T) {
  const face = M.mill(), cut = M.cut(), dark = mat(0x3a4250, 'powder'), W = L + .5, P = { part: 'plate' };
  const pl = (w, h, d, at, to = g) => add(to, box(w, h, d, .03), face, { at, ...P }), Z = z => (z < 0 ? -1 : 1) * 1.75;
  const O = { plate: [-5.4, .02, 2.3], earth: [L / 2 + .05, -T / 2, -1.9], ruler: true };
  if (j === 'bead' || j === 'surf' || j === 'wave') pl(W, T, 7, [0, -T / 2, 0]);
  if (j === 'butt') for (const s of [-1, 1]) pl(W, T, 3.48, [0, -T / 2, Z(s)]);
  if (j === 'vee') { const a = half(T); for (const s of [-1, 1]) { const q = [[.1 * s, -T], [3.5 * s, -T], [3.5 * s, 0], [a * s, 0]]; add(g, slab(poly(s > 0 ? q : q.reverse()), W, W / 2, .015), [cut, face], { rot: [0, H, 0], ...P }); } for (const s of [-1, 1]) add(g, box(W - .1, .012, T / Math.cos(.5236) - .03, .003), cut, { at: [0, -T / 2 + .006, s * (.1 + a) / 2], rot: [-s * 1.0472, 0, 0], hull: false, ...P }); }
  if (j === 'tee') { pl(W, T, 7, [0, -T / 2, 0]); pl(W, 3.2, T, [0, 1.6, -T / 2]); O.plate = [-5.6, 2.6, .02]; O.earth = [L / 2 + .05, -T / 2, 2.4]; }
  if (j === 'lap') { pl(W, T, 5.6, [0, -T / 2, .7]); pl(W, T, 4.4, [0, T / 2, -2.2]); add(fix, box(W, T, 1.6), dark, { at: [0, -T / 2, -3.6], part: 'table' }); O.plate = [-5.4, T + .02, -2.2]; }
  if (j === 'corner') { pl(W, T, 4.6, [0, -T / 2, -2.3]); pl(W, 2.7, T, [0, -T - 1.35, T / 2]); for (const x of [-5.6, 0, 5.6]) add(fix, box(1, 2.7, 1), dark, { at: [x, -T - 1.35, -3.4], part: 'table' }); O.plate = [-5.4, .02, -2.6]; O.ruler = false; }
  if (j === 'edge') { for (const s of [-1, 1]) pl(W, 3.2, T - .015, [0, -1.6, s * T / 2]); for (const x of [-5.4, 5.4]) for (const s of [-1, 1]) { add(fix, box(1.5, 1.5, .5), dark, { at: [x, -2.45, s * (T + .25)], part: 'table' }); add(fix, cyl(.2, .6), M.brass(), { at: [x, -2.3, s * (T + .75)], rot: [H, 0, 0], part: 'table' }); } O.plate = [-5.4, -1.2, T]; O.earth = [L / 2 + .05, -1.4, 0]; O.ruler = false; }
  if (j === 'flange') { pl(12.6, T, 12.6, [0, -T / 2, 0]); add(g, lathe([[R - .5, 0], [R, 0], [R, 3], [R - .5, 3], [R - .5, 0]], 72), face, P); add(g, lathe([[R - .46, 3.005], [R - .04, 3.005]], 72), cut, { hull: false, ...P }); for (const x of [-5.5, 5.5]) for (const z of [-5.5, 5.5]) { add(g, cyl(.42, .02), mat(0x15181e), { at: [x, .008, z], hull: false, shadow: false }); } O.plate = [-3.2, 2.4, 3.4]; O.earth = [6.3, -T / 2, -3.2]; O.ruler = false; }
  if (j === 'pipe') { const t = Math.max(.35, T * .8), q = [[R - t, .02], [R, .02], [R, 4.6], [R - t, 4.6], [R - t, .02]]; for (const s of [-1, 1]) { add(g, lathe(q, 80), face, { rot: [s * H, 0, 0], ...P }); add(g, lathe([[R - t + .03, 4.605], [R - .03, 4.605]], 72), cut, { rot: [s * H, 0, 0], hull: false, ...P }); }
    for (const x of [-1, 1]) { const o = [x * (R + .72) * .56, -(R + .72) * .8285, 0]; add(fix, cyl(.72, 7.6), mat(0x2b303a, 'rubber'), { at: o, rot: [H, 0, 0], part: 'table' }); add(fix, cyl(.2, 8.8), M.steel(), { at: o, rot: [H, 0, 0], part: 'table' }); for (const z of [-4.2, 4.2]) add(fix, box(1, 1.6, .4), dark, { at: [o[0], o[1] - .3, z], part: 'table' }); } for (const z of [-4.2, 4.2]) add(fix, box(8.4, .3, .7), dark, { at: [0, -R - 1.09, z], part: 'table' }); O.plate = [-2.4, R * .87, 2.6]; O.earth = [R * .9, R * .1, 4.5]; O.ruler = false; }
  return O;
}
/** โต๊ะเชื่อมเจาะรู ผิวบนที่ y = top พร้อมค้อนเคาะสแลก แปรงลวด และกระบอกลวดเชื่อม */
export function fixture(root, top) {
  const g = group(root, { at: [0, top, 0], part: 'table' }), iron = mat(0x7d8793, 'powder'), hole = [], line = [];
  add(g, box(23, .5, 13.4, .08), iron, { at: [0, -.25, 0] }); for (let i = -5; i <= 5; i++) for (let j = -3; j <= 3; j++) hole.push([i * 2, .004, j * 1.9]);
  many(g, cyl(.31, .012), mat(0x9aa3ae, 'turned'), hole, { hull: false, shadow: false }); many(g, cyl(.25, .02), mat(0x0e1116), hole, { hull: false, shadow: false });
  for (let j = -2; j <= 3; j++) line.push([0, .002, (j - .5) * 1.9]); many(g, box(22.8, .01, .025, .002), mat(0x3c434d), line, { hull: false, shadow: false }); for (const x of [-10.2, 10.2]) for (const z of [-5.4, 5.4]) add(g, box(.9, 2.2, .9), mat(0x2f3641, 'powder'), { at: [x, -1.6, z] });
  const T = group(g, { at: [-9.6, 0, -4.9], rot: [0, .35, 0], part: 'tools' }), wood = mat(0xb9824a, 'wood'); // ค้อนเคาะสแลก แปรงลวด
  add(T, cyl(.13, 3.4), wood, { at: [1.5, .28, 0], rot: [0, 0, H] }); add(T, cyl(.24, 1, .24), M.steel(), { at: [3.3, .28, 0], rot: [H, 0, 0] }); add(T, cyl(.24, .8, .02), M.steel(), { at: [3.3, .28, .86], rot: [H, 0, 0] }); add(T, box(.05, .2, .7), M.steel(), { at: [3.3, .28, -.75] });
  add(T, box(4, .24, .62, .08), wood, { at: [1.9, .52, 1.35] }); many(T, box(.09, .4, .5, .01), M.brass(), Array.from({ length: 12 }, (_, i) => [.7 + i * .25, .2, 1.35]), { hull: false });
  const C = group(g, { at: [9.4, 0, -4.7], part: 'tools' }); add(C, lathe([[0, 0], [.7, 0], [.7, 2.2], [.62, 2.2], [.62, .1], [0, .1]]), mat(0xc7352c, 'paint')); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? .36 : 0; add(C, cyl(.12, 3.1), M.flux(), { at: [Math.cos(a) * r, 1.75, Math.sin(a) * r], rot: [Math.sin(a) * .07, 0, -Math.cos(a) * .07] }); } return g;
}
