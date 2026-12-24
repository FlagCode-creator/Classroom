/* รายละเอียดและของตกแต่งของรถทั้งคัน: รหัสชิ้น → ฟังก์ชันวาดเพิ่มลงบนชิ้นนั้น (เรียกจาก car-kit.js ก่อนรวมชิ้น) */
import { THREE, D, add, many, group, mat, rbox, cyl, ball, lathe, slab, poly, disc, holes, ring, coil, bolts, paint, mix } from '../kit.js';
import { metals } from './engine-kit.js';
import { around } from './chassis-kit.js';

/** กล่องขอบคม 12 สามเหลี่ยม ชิ้นเล็กจนไม่เห็นขอบมน */
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const H = Math.PI / 2, FX = -4.3, RX = 3.45, EX = -4.15, CY = 1.5;
export const F = (px, w = 700) => `${w} ${px}px Kanit, "IBM Plex Sans Thai", sans-serif`;
/** สติกเกอร์: แผ่นภาพพื้นใส หันหน้า +z */
export function decal(g, w, h, draw, opt, res = 256) {
  const { tex } = paint(Math.round(res * w / h), res, (c, a, b) => { c.textAlign = 'center'; c.textBaseline = 'middle'; draw(c, a, b); });
  return add(g, new THREE.PlaneGeometry(w, h), mat(0xffffff, 'plastic', { map: tex, transparent: true }), { hull: false, shadow: false, ...opt });
}
export const word = (s, col, px = .8) => (c, w, h) => { c.fillStyle = col; let k = h * px; c.font = F(k); const m = c.measureText(s).width; if (m > w * .94) c.font = F(k *= w * .94 / m); c.fillText(s, w / 2, h * .54); };
const plate = (c, w, h) => { c.fillStyle = '#fbfaf4'; c.fillRect(0, 0, w, h); c.strokeStyle = '#20242c'; c.lineWidth = h * .05; c.strokeRect(h * .06, h * .06, w - h * .12, h * .88); c.fillStyle = '#20242c'; c.font = F(h * .5); c.fillText('ช่าง 2569', w / 2, h * .4); c.font = F(h * .22, 500); c.fillText('ห้องช่าง 3 มิติ', w / 2, h * .78); };
export const dial = (top, unit, n) => (c, w) => {
  const m = w / 2; c.fillStyle = '#11151c'; c.beginPath(); c.arc(m, m, m * .97, 0, 7); c.fill(); c.strokeStyle = '#5fb4ff'; c.lineWidth = m * .05; c.stroke();
  c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.font = F(m * .22, 600);
  for (let i = 0; i <= n; i++) { const a = (140 + i / n * 260) * D, x = Math.cos(a), y = Math.sin(a); c.lineWidth = m * .035; c.beginPath(); c.moveTo(m + x * m * .86, m + y * m * .86); c.lineTo(m + x * m * .74, m + y * m * .74); c.stroke(); c.fillText(top / n * i, m + x * m * .55, m + y * m * .55); }
  c.font = F(m * .17, 500); c.fillText(unit, m, m * 1.62); c.strokeStyle = '#ff5a36'; c.lineWidth = m * .06; c.beginPath(); c.moveTo(m, m); c.lineTo(m + Math.cos(140 * D) * m * .7, m + Math.sin(140 * D) * m * .7); c.stroke(); c.fillStyle = '#ff5a36'; c.beginPath(); c.arc(m, m, m * .09, 0, 7); c.fill();
};
const map = (c, w, h) => { c.fillStyle = '#dfeaf2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = h * .07; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(w * i * .25, 0); c.lineTo(w * (i * .25 - .12), h); c.moveTo(0, h * i * .28); c.lineTo(w, h * (i * .28 + .1)); c.stroke(); } c.strokeStyle = '#2d6cdf'; c.lineWidth = h * .06; c.beginPath(); c.moveTo(w * .1, h * .95); c.lineTo(w * .36, h * .6); c.lineTo(w * .6, h * .55); c.lineTo(w * .8, h * .18); c.stroke(); c.fillStyle = '#c7352c'; c.beginPath(); c.arc(w * .8, h * .18, h * .08, 0, 7); c.fill(); c.fillStyle = '#1b2433'; c.fillRect(0, 0, w, h * .14); c.fillStyle = '#fff'; c.font = F(h * .1, 500); c.fillText('09:30   วิทยาลัย', w / 2, h * .075); };

export const extras = ({ W, side, sheet, nose, belt, bar, line, X, paintC, paintIn, lamp }) => {
  const { steel, forged, rubber, black, hole, alu, brass, copper } = metals();
  const chrome = mat(0xe4e8ec, 'steel'), trim = mat(0x3b414c, 'plastic'), dark = mat(0x2b303a, 'powder'), silver = mat(0xb9c0c8, 'brushed'), red = mat(0xc62a20, 'paint'), yellow = mat(0xf2b01e, 'paint'), pipe = mat(0xe08a3c, 'plastic'), pad = mat(0x4a4f58, 'rubber'), white = mat(0xf4f2ea, 'plastic');
  /** ลายข้างรถสองเส้น พาดยาวต่อกันทุกชิ้น */
  const y0 = x => 1.98 + .035 * (x + 5.5), stripe = (g, s, a, b, dy = 0) => { for (const [o, h] of [[0, .13], [-.12, .05]]) add(g, side(s, a, b, x => y0(x) + o + dy, x => y0(x) + o + h + dy, { nu: 26, nv: 1, th: .03, inset: -.022 }), lamp.stripe, { hull: false }); };
  const flap = (g, s, x) => { add(g, rbox(.62, .8, .05, .06), rubber, { at: [x, .92, s * 1.96], rot: [0, H, 0] }); decal(g, .5, .16, word('KRUFLAG', '#e8e6df'), { at: [x + .032, .78, s * 1.96], rot: [0, H, 0] }, 96); };
  const inner = (g, s, a, b) => {   // แผงในประตู: ที่เปิด สวิตช์กระจก ลำโพง ช่องเก็บของ
    const z = s * (W(0, 2) - .19), m = (a + b) / 2;
    add(g, ring(.26, .2, .03), chrome, { at: [m - .4, 1.82, z - s * .02], hull: false }); many(g, cyl(.022, .02), chrome, around(8, .13).map(([p, q]) => [m - .4 + p, 1.82 + q, z - s * .03, H]), { hull: false });
    add(g, box(.24, .07, .05), chrome, { at: [a + .5, 2.66, z - s * .03] }); add(g, box(.34, .04, .13), trim, { at: [m + .05, 2.52, z - s * .1] }); many(g, box(.06, .03, .05), white, [-.1, 0, .1].map(d => [m + .05 + d, 2.55, z - s * .1]), { hull: false });
    add(g, box(.7, .22, .1), black, { at: [m + .35, 1.72, z - s * .03] }); add(g, box(b - a - .3, .03, .03), pipe, { at: [m, 2.32, z - s * .02], hull: false });
    many(g, box(.06, .16, .1), steel, [1.75, 2.55].map(y => [a + .02, y, s * (W(a, y) - .1)]), { hull: false });
  };
  return {
    /* ตัวถัง */
    hood(g) {
      add(g, rbox(.95, .15, 1.15, .06), paintC, { at: [-4.05, 3.13, 0], rot: [0, 0, .04] }); add(g, box(.05, .09, .95), hole, { at: [-4.53, 3.13, 0] });
      add(g, box(1.9, .04, 2.4), pad, { at: [-4.2, 2.78, 0], rot: [0, 0, .1] }); many(g, cyl(.03, .05), black, [-.7, .7].map(z => [-3.02, 3.17, z])); for (const z of [-1.6, 1.6]) add(g, box(.3, .05, .1), steel, { at: [-2.95, 2.83, z] });
    },
    fender(g, s) {
      stripe(g, s, -3.05, -2.66); flap(g, s, -2.98); const z = s * (W(-2.95, 2.62) + .005);
      add(g, box(.4, .14, .03), black, { at: [-2.95, 2.64, z] }); many(g, box(.36, .022, .03), chrome, [2.6, 2.64, 2.68].map(y => [-2.95, y, z + s * .012]), { hull: false });
    },
    fbumper(g) {
      add(g, sheet((u, v) => { const [x, z] = nose(mix(-.5, .5, u), 1.02); return [x - .02 + v * .16, mix(1.0, .82, v), z]; }, 20, 2, [.06, .04, 0]), silver); many(g, box(.05, .03, .16), hole, [-.6, -.2, .2, .6].map(z => [-6.47, .92, z]), { hull: false });
      for (const z of [-1.05, 1.05]) add(g, new THREE.TorusGeometry(.1, .032, 10, 24), red, { at: [-6.42, 1.06, z], rot: [0, 0, 0] });
      for (const s of [-1, 1]) { const [x, z] = nose(s * .56, 1.02); add(g, new THREE.TorusGeometry(.19, .022, 8, 32), lamp.drl, { at: [x - .16, 1.36, z], rot: [0, H + s * .35, 0], hull: false }); }
      many(g, cyl(.035, .03), black, [-.62, -.36, .36, .62].map(t => { const [x, z] = nose(t, 1.02); return [x - .11, 1.72, z, 0, 0, H]; }), { hull: false }); decal(g, 1, .29, plate, { at: [-6.72, 1.73, 0], rot: [0, -H, 0] });
    },
    grille(g) {
      many(g, box(.03, .46, .022), chrome, Array.from({ length: 17 }, (_, i) => { const [x, z] = nose(-.33 + i * .04125, .92); return [x - .02, 2.24, z]; }), { hull: false });
      add(g, cyl(.19, .05), chrome, { at: [-6.52, 2.24, 0], rot: [0, 0, H] }); add(g, cyl(.155, .06), mat(0x1c2330, 'gloss'), { at: [-6.53, 2.24, 0], rot: [0, 0, H], hull: false }); decal(g, .26, .2, word('KF', '#fff'), { at: [-6.565, 2.24, 0], rot: [0, -H, 0] }, 128);
    },
    windshield(g) {
      const at = (v, z) => { const n = z / 2; return [mix(-2.72, -1.45, v) - .2 * (1 - n * n) - .06, mix(2.99, 4.3, v) + .02, z]; };
      for (const [a, b] of [[-1.35, -.35], [.15, 1.15]]) { const p = at(.03, a), q = at(.1, a + .3), r = at(.34, b); bar(g, p, q, .016, black); bar(g, q, r, .014, black); bar(g, at(.12, a + .1), at(.52, b + .05), .015, rubber); add(g, cyl(.05, .06), black, { at: p }); }
      add(g, box(.07, .2, .58), black, { at: [-1.5, 3.96, 0], rot: [0, 0, -.2] }); add(g, box(.02, .15, .5), chrome, { at: [-1.455, 3.95, 0], rot: [0, 0, -.2] }); bar(g, [-1.52, 4, 0], [-1.62, 4.16, 0], .025, black);
      for (const [y, c] of [[.14, 0x4aa06a], [.28, 0xd9a13a]]) { const p = at(y, 1.5); add(g, box(.012, .13, .16), mat(c), { at: [p[0] + .1, p[1], 1.5], rot: [0, 0, -.77], hull: false }); }
    },
    rglass(g) { many(g, box(.01, .008, 2.9), mat(0xb5602c), Array.from({ length: 9 }, (_, i) => { const v = .14 + i * .09; return [mix(2.02, 1.78, v) + .03, mix(3.02, 4.25, v), 0]; }), { hull: false }); add(g, box(.05, .07, .7), lamp.tail, { at: [1.86, 4.3, 0] }); },
    roof(g) {
      add(g, slab(poly([[-.26, 0], [.24, 0], [.2, .1], [.12, .2], [.02, .2]]), .07, .035, .015), black, { at: [1.45, 4.42, 0] });
      for (const x of [-.7, .3, 1.2]) bar(g, [x, 4.58, -1.7], [x, 4.58, 1.7], .035, chrome);
    },
    doorf(g, s) { stripe(g, s, -2.57, -.53); inner(g, s, -2.6, -.5); add(g, cyl(.03, .03), chrome, { at: [-.72, 2.55, s * (W(-.7, 2.55) + .01)], rot: [H, 0, 0], hull: false }); add(g, side(s, -2.5, -.55, 2.93, 2.97, { nu: 6, nv: 1, th: .06, inset: -.02 }), black); },
    doorr(g, s) { stripe(g, s, -.43, 1.47); inner(g, s, -.46, 1.5); add(g, side(s, -.43, 1.45, 2.93, 2.97, { nu: 6, nv: 1, th: .06, inset: -.02 }), black); },
    mirror(g, s) { add(g, box(.03, .05, .34), lamp.amber, { at: [-2.42, 3.1, s * 2.55], hull: false }); add(g, box(.05, .09, .46), black, { at: [-2.4, 3.02, s * 2.52], hull: false }); },
    cab(g) {
      for (const s of [-1, 1]) {
        bar(g, [-2.55, 1.02, s * 2.3], [1.55, 1.02, s * 2.3], .085, chrome); for (const x of [-2.2, -.5, 1.2]) bar(g, [x, 1.02, s * 2.3], [x, 1.24, s * 2.02], .045, dark); for (const x of [-1.55, .5]) { add(g, box(.8, .05, .2), black, { at: [x, 1.1, s * 2.3] }); many(g, box(.03, .02, .18), silver, Array.from({ length: 9 }, (_, i) => [x - .32 + i * .08, 1.13, s * 2.3]), { hull: false }); }
        stripe(g, s, 1.56, 1.96);
        bar(g, [-.4, 3.95, s * 1.72], [-.36, 1.7, s * 2.02], .022, black); add(g, box(.3, .06, .07), trim, { at: [-1, 4.18, s * 1.7] });
      }
      add(g, box(4.4, .03, 3.9), mat(0x3a3f49, 'rubber'), { at: [-.34, 1.44, 0], hull: false }); for (const z of [-1, 1]) add(g, rbox(1, .03, 1.1, .06), mat(0x23272f, 'rubber'), { at: [-1.9, 1.47, z] });
    },
    bed(g) {
      for (const s of [-1, 1]) {
        stripe(g, s, 2.1, 2.42); stripe(g, s, 4.72, 6.4, -.12); flap(g, s, 4.82);
        lamp.words.push(decal(g, 1.35, .32, word('PICKUP', '#ffffff'), { at: [5.52, 2.68, s * (W(5.5, 2.68) + .02)], rot: [-s * .14, s > 0 ? 0 : Math.PI, 0] }).material);
        bar(g, [2.5, 3.02, s * 1.72], [2.42, 4.05, s * 1.5], .075, chrome); bar(g, [2.42, 4.05, s * 1.5], [3.5, 3.06, s * 1.76], .055, chrome); add(g, ball(.075, 14), chrome, { at: [2.42, 4.05, s * 1.5] }); add(g, box(.5, .06, .24), black, { at: [2.6, 3.06, s * 1.76] });
        many(g, new THREE.TorusGeometry(.06, .016, 8, 20), steel, [2.6, 4.2, 5.9].map(x => [x, 2.72, s * 1.8]), { hull: false }); add(g, box(4.3, .025, .03), chrome, { at: [4.25, 3.06, s * 2.2], hull: false });
      }
      bar(g, [2.42, 4.05, -1.5], [2.42, 4.05, 1.5], .075, chrome); bar(g, [2.46, 3.55, -1.6], [2.46, 3.55, 1.6], .045, chrome);
      for (const z of [-.75, .75]) { add(g, cyl(.15, .16), black, { at: [2.36, 4.2, z], rot: [0, 0, H] }); add(g, cyl(.12, .18), lamp.lens, { at: [2.35, 4.2, z], rot: [0, 0, H], hull: false }); }
      add(g, box(.42, .34, .02), paintIn, { at: [2.75, 2.62, W(2.75, 2.62) + .004], hull: false }); add(g, ring(.17, .15, .02), black, { at: [2.75, 2.62, W(2.75, 2.62) + .018], hull: false });
    },
    tailgate(g) {
      decal(g, 2.5, .4, word('KRUFLAG', '#f4f6f8', .95), { at: [6.552, 2.42, 0], rot: [0, H, 0] }); add(g, box(.05, .05, 3.5), black, { at: [6.42, 3.01, 0] }); add(g, cyl(.035, .06), hole, { at: [6.56, 2.72, 0], rot: [0, 0, H] });
      add(g, box(.03, .5, 2.9), paintIn, { at: [6.33, 2.5, 0] }); for (const z of [-1.7, 1.7]) add(g, cyl(.06, .2), steel, { at: [6.42, 2.06, z], rot: [H, 0, 0] });
    },
    taillight(g, s) { add(g, box(.03, .66, .05), lamp.drlR, { at: [6.555, 2.52, s * 1.9], hull: false }); many(g, box(.03, .045, .2), lamp.drlR, [2.24, 2.62].map(y => [6.555, y, s * 1.98]), { hull: false }); },
    rbumper(g) { decal(g, .92, .27, plate, { at: [6.85, 1.56, 0], rot: [0, H, 0] }); many(g, cyl(.04, .03), black, [-1.7, -.8, .8, 1.7].map(z => [6.8, 1.6, z, 0, 0, H]), { hull: false }); add(g, box(.5, .08, .14), dark, { at: [6.75, 1.2, 0] }); add(g, cyl(.05, .14), chrome, { at: [6.95, 1.26, 0] }); add(g, ball(.095, 18), chrome, { at: [6.95, 1.35, 0] }); many(g, box(.26, .02, .05), silver, [-1.6, -1.3, -1, 1, 1.3, 1.6].map(z => [6.62, 1.78, z]), { hull: false }); },
    /* ห้องโดยสาร */
    dash(g) {
      for (const [z, d] of [[-1.24, dial(200, 'กม./ชม.', 5)], [-.78, dial(8, 'x1000 รอบ', 8)]]) decal(g, .36, .36, d, { at: [-1.8, 2.99, z], rot: [0, H, 0] });
      decal(g, .68, .34, map, { at: [-1.79, 2.55, 0], rot: [0, H, .1] }); add(g, box(.03, .03, 3.7), pipe, { at: [-1.86, 2.76, 0], hull: false });
      for (const z of [-1.75, 1.75, .62]) { many(g, box(.03, .02, .3), silver, [2.62, 2.66, 2.7].map(y => [-1.815, y, z]), { hull: false }); }
      many(g, cyl(.055, .06), chrome, [-.22, 0, .22].map(z => [-1.84, 2.27, z, 0, 0, H])); add(g, box(.02, .3, .8), trim, { at: [-1.9, 2.42, 1.15] }); add(g, box(.04, .04, .2), chrome, { at: [-1.88, 2.52, 1.15] });
      add(g, rbox(1.9, .42, .42, .08), dark, { at: [-1.02, 1.72, 0] }); add(g, rbox(.5, .75, .7, .08), dark, { at: [-2.1, 1.85, 0] }); many(g, cyl(.1, .04), hole, [-.62, -.88].map(x => [x, 1.94, 0]), { hull: false }); add(g, rbox(.62, .14, .4, .05), mat(0x6c5a4c, 'rubber'), { at: [-.3, 1.99, 0] });
    },
    steer(g) {
      const q = group(g, { at: [-1.5, 2.72, -1], rot: [0, 0, -.42] }); add(q, rbox(.3, .24, .06, .08), dark, { at: [.06, 0, 0], rot: [0, H, 0] }); decal(q, .16, .11, word('KF', '#e8edf2'), { at: [.1, 0, 0], rot: [0, H, 0] }, 96);
      for (const z of [-.24, .24]) add(q, box(.03, .06, .12), silver, { at: [.05, .02, z], hull: false }); for (const z of [-1, 1]) bar(q, [-.2, 0, z * .1], [-.16, .05, z * .42], .018, black); add(q, new THREE.TorusGeometry(.42, .053, 10, 16, 1.1), pipe, { rot: [0, H, -.55], hull: false });
      bar(g, [-2.2, 2.42, -1], [-2.36, 2.1, -1], .05, dark); add(g, box(.1, .1, .75), dark, { at: [-2.36, 2.12, -1] });
      for (const [z, w] of [[-1.28, .1], [-1, .18], [-.72, .16]]) { bar(g, [-2.35, 2.1, z], [-2.28, 1.72, z], .022, steel); add(g, box(.04, .17, w), black, { at: [-2.25, 1.7, z], rot: [0, 0, .4] }); }
    },
    seatf(g, s) {
      const z = s * .98; for (const d of [-.5, .5]) { add(g, rbox(.86, .2, .16, .07), mat(0x4a3f37, 'rubber'), { at: [-1, 1.92, z + d] }); add(g, rbox(.2, .95, .15, .07), mat(0x4a3f37, 'rubber'), { at: [-.6, 2.46, z + d], rot: [0, 0, -.16] }); }
      many(g, box(.02, .02, .66), pipe, [2.18, 2.42, 2.66].map(y => [-.695 + (y - 2.44) * .16, y, z]), { hull: false }); many(g, box(.02, .02, .8), pipe, [-1.3, -1, -.75].map(x => [x, 1.94, z]), { hull: false }); for (const d of [-.12, .12]) bar(g, [-.38, 3, z + d], [-.32, 3.2, z + d], .018, chrome);
      add(g, box(.07, .16, .05), red, { at: [-.72, 1.96, z - s * .6] });
    },
    seatr(g) { many(g, box(.02, .85, .02), pipe, [-1.1, -.55, .55, 1.1].map(z => [1.29, 2.42, z, 0, 0, -.16]), { hull: false }); add(g, rbox(.16, .6, .5, .05), mat(0x4a3f37, 'rubber'), { at: [1.32, 2.45, 0], rot: [0, 0, -.16] }); many(g, box(.07, .12, .05), red, [-.7, .3, .7].map(z => [1.2, 1.98, z]), { hull: false }); for (const z of [-1, 1]) for (const d of [-.12, .12]) bar(g, [1.62, 3, z + d], [1.68, 3.16, z + d], .018, chrome); },
    /* เครื่องยนต์ */
    cover(g) {
      decal(g, 1.2, .17, word('DOHC 16V', '#ffffff', .95), { at: [EX, 2.884, 0], rot: [-H, 0, 0] }); many(g, box(1.6, .03, .025), silver, [-.24, -.3, .3].map(z => [EX, 2.8, z]), { hull: false });
      for (let i = 0; i < 4; i++) line(g, [[X(i), 2.97, 0], [X(i) + .02, 3.04, -.16], [X(i) + .1, 2.92, -.42], [EX + .95, 2.74, -.5]], .02, black, 14); add(g, cyl(.05, .03), yellow, { at: [EX + .75, 2.9, .26], hull: false });
    },
    head(g) { bolts(g, [-.95, -.48, 0, .48, .95].flatMap(x => [-.1, .1].map(z => [EX + x * .97, 2.44, z])), .025); for (const s of [-1, 1]) many(g, ring(.115, .09, .02), steel, [0, 1, 2, 3].map(i => [X(i), 2.32, s * .415]), { hull: false }); add(g, cyl(.07, .14), alu, { at: [EX - 1.05, 2.3, .2], rot: [0, 0, H] }); },
    block(g) {
      line(g, [[EX + .85, 1.5, .5], [EX + .9, 1.9, .55], [EX + .86, 2.25, .52]], .016, steel, 12); add(g, new THREE.TorusGeometry(.05, .016, 8, 20), yellow, { at: [EX + .86, 2.3, .52] }); add(g, cyl(.135, .03), red, { at: [EX + .55, 1.62, .73], rot: [H, 0, 0], hull: false }); many(g, box(.02, .02, .27), mat(0xcfd3d6), around(10, .131).map(([a, b]) => [EX + .55 + a, 1.62 + b, .58]), { hull: false });
      decal(g, .5, .13, word('1.6 L', '#dfe5ea'), { at: [EX - .45, 2.06, .416] }, 96); for (const s of [-1, 1]) many(g, box(1.85, .03, .03), mat(0x76808c, 'cast'), [1.62, 2.12].map(y => [EX, y, s * .41]), { hull: false }); bolts(g, [-.85, -.42, .02, .45, .88].map(x => [EX + x, 1.35, .46, H]), .022);
    },
    belt(g) { const x = EX - 1.18; for (const [y, z, r] of [[CY, 0, .2], [1.95, .62, .1], [2.12, -.1, .16]]) { many(g, new THREE.TorusGeometry(r * .99, .008, 6, 32), hole, [-.03, 0, .03].map(d => [x + d, y, z, 0, H]), { hull: false }); if (r > .12) many(g, cyl(r * .17, .105), hole, around(5, r * .62).map(([a, b]) => [x, y + a, z + b, 0, 0, H]), { hull: false }); } add(g, cyl(.09, .1), black, { at: [x, 1.72, -.32], rot: [0, 0, H] }); },
    alt(g) { add(g, coil(.13, .16, 5, .018), copper, { at: [EX - .98, 1.95, .62], rot: [0, 0, H], hull: false }); add(g, cyl(.03, .08), red, { at: [EX - .67, 2.02, .66], rot: [0, 0, H] }); line(g, [[EX - .64, 2.02, .66], [EX - .5, 2.12, .7], [EX - .4, 2.02, .72]], .018, red, 10); },
    intake(g) { bar(g, [EX - .9, 2.52, -.6], [EX + .9, 2.52, -.6], .035, red); for (let i = 0; i < 4; i++) { add(g, cyl(.035, .14), green(), { at: [X(i), 2.44, -.54], rot: [.6, 0, 0] }); add(g, box(.05, .05, .06), black, { at: [X(i), 2.5, -.5], hull: false }); } many(g, new THREE.TorusGeometry(.172, .012, 6, 32), silver, [-.6, -.2, .2, .6].map(x => [EX + x, 2.4, -1, 0, H]), { hull: false }); add(g, cyl(.09, .21), brass, { at: [EX + .99, 2.4, -1], rot: [0, 0, H], hull: false }); },
    exman(g) { add(g, slab(poly([[-.7, -.18], [.55, -.18], [.7, .12], [-.6, .16]]), .02, .01, .005), silver, { at: [EX, 2.18, .93], rot: [-.3, 0, 0] }); add(g, cyl(.035, .16), steel, { at: [EX + .7, 1.55, .9], rot: [0, 0, 1] }); line(g, [[EX + .76, 1.51, .9], [EX + .9, 1.6, .92], [EX + .92, 1.95, .85]], .014, black, 10); },
    airbox(g) { many(g, box(.04, .14, .06), silver, [-.25, .25].flatMap(z => [-.44, .44].map(x => [-3.4 + x, 2.36, -1.55 + z])), { hull: false }); decal(g, .5, .16, word('กรองอากาศ', '#e9ecef'), { at: [-3.4, 2.565, -1.68], rot: [-H, 0, 0] }, 96); many(g, box(.6, .02, .03), trim, [-1.8, -1.86].map(z => [-3.4, 2.565, z]), { hull: false }); },
    flywheel(g) { many(g, cyl(.045, .1), hole, around(6, .27).map(([a, b]) => [EX + 1.1, CY + a, b, 0, 0, H]), { hull: false }); },
    clutch(g) { many(g, coil(.03, .1, 4, .01), green(), around(6, .2).map(([a, b], i) => [EX + 1.2, CY + a, b, i / 6 * Math.PI * 2, 0, 0]), { hull: false }); bolts(g, around(6, .385).map(([a, b]) => [EX + 1.31, CY + a, b, 0, 0, -H]), .02); },
    starter(g) { add(g, cyl(.03, .08), copper, { at: [EX + .52, 1.62, .66], rot: [0, 0, H] }); line(g, [[EX + .5, 1.62, .66], [EX + .36, 1.72, .72], [EX + .3, 1.6, .76]], .02, red, 10); decal(g, .3, .09, word('12 V', '#fff'), { at: [EX + .7, 1.4, .752] }, 64); },
    pan(g) { many(g, box(.03, .16, .6), dark, [-.75, -.55].map(x => [EX + x, 1.12, 0])); },
    /* ใต้ท้องรถ */
    gearbox(g) { many(g, box(.62, .05, .03), alu, around(8, .36).map(([a, b], i) => [-2.5, 1.42 + a * .98, b * .98, -i / 8 * Math.PI * 2 + H]), { hull: false }); bolts(g, around(10, .47).map(([a, b]) => [-2.76, 1.42 + a, b, 0, 0, -H]), .025); add(g, lathe([[.2, 0], [.14, .08], [.16, .1], [.1, .18], [.12, .2], [.05, .3]], 20), rubber, { at: [-1.48, 1.78, 0] }); add(g, cyl(.05, .06), brass, { at: [-1.7, 1.15, .2], rot: [H, 0, 0] }); decal(g, .18, .18, (c, w) => { c.strokeStyle = '#fff'; c.lineWidth = w * .08; c.beginPath(); for (const x of [.25, .5, .75]) { c.moveTo(w * x, w * .22); c.lineTo(w * x, w * .78); } c.moveTo(w * .25, w * .5); c.lineTo(w * .75, w * .5); c.stroke(); }, { at: [-1.35, 2.612, 0], rot: [-H, 0, H] }, 64); },
    radiator(g) { many(g, box(.03, .03, .76), black, around(5, .2).map(([a, b], i) => [-5.6, 1.9 + a, b, i / 5 * Math.PI * 2 + 0]), { hull: false }); add(g, cyl(.11, .1), black, { at: [-5.58, 1.9, 0], rot: [0, 0, H] }); line(g, [[-5.7, 1.46, -.8], [-5.4, 1.4, -.7], [-5.15, 1.55, -.5]], .06, rubber, 14); decal(g, .5, .11, word('ร้อน ห้ามเปิดฝา', '#ffd23c'), { at: [-5.75, 2.474, -.5], rot: [-H, 0, H] }, 64); for (const z of [-1.12, 1.12]) add(g, box(.16, .9, .06), silver, { at: [-5.75, 1.9, z] }); },
    battery(g) { decal(g, .46, .18, (c, w, h) => { c.fillStyle = '#20242c'; c.font = F(h * .72); c.fillText('12 V', w / 2, h * .55); }, { at: [-5.05, 2.12, 1.682] }); add(g, box(.12, .02, .03), white, { at: [-4.8, 2.51, 1.45], hull: false }); for (const [a, b] of [[.12, .03], [.03, .12]]) add(g, box(a, .02, b), white, { at: [-5.3, 2.51, 1.45], hull: false }); line(g, [[-5.3, 2.48, 1.4], [-5.4, 2.6, 1.2], [-5.2, 2.55, 1]], .025, red, 12); line(g, [[-4.8, 2.48, 1.4], [-4.7, 2.6, 1.2], [-4.8, 2.5, 1]], .025, black, 12); },
    frame(g) {
      for (const s of [-1, 1]) { many(g, cyl(.05, .22), hole, [-5.2, -3, -1.6, -.9, .8, 1.2, 5.3, 5.8].map(x => [x, x > 4.9 ? 1.22 : x < -5 ? 1.21 : 1.18, s, H]), { hull: false }); line(g, [[-5.6, 1.36, s * 1.13], [-4.3, 1.48, s * 1.13], [-2.8, 1.24, s * 1.13], [1.4, 1.24, s * 1.13], [3.2, 1.64, s * 1.13]], .016, copper, 50, { hull: false }); }
      bolts(g, [-5.8, -2.6, -.2, 1.7, 6.2].flatMap(x => [-.88, .88].map(z => [x, x > 6 || x < -5 ? 1.28 : 1.28, z])), .035);
    },
    prop(g) { add(g, cyl(.104, .05), yellow, { at: [1.3, 1.2, 0], rot: [0, 0, H - .12], hull: false }); add(g, box(.14, .03, .1), forged, { at: [2.3, 1.18, 0], rot: [0, 0, -.12] }); for (const x of [-.25, 2.86]) many(g, cyl(.045, .3), steel, [[x, x < 0 ? 1.39 : 1.01, 0, H]], { hull: false }); },
    axle(g) { many(g, box(.5, .04, .05), dark, [-.2, 0, .2].map(z => [RX, 1.36 - Math.abs(z) * .25, z])); add(g, cyl(.05, .05), brass, { at: [RX + .43, 1.08, 0], rot: [0, 0, H] }); line(g, [[RX - .1, 1.36, 0], [RX - .16, 1.12, .6], [RX - .14, 1.1, 1.55]], .016, copper, 20); line(g, [[RX - .1, 1.36, 0], [RX - .16, 1.12, -.6], [RX - .14, 1.1, -1.55]], .016, copper, 20); many(g, ring(.5, .44, .03), silver, [-1.86, 1.86].map(z => [RX, .95, z]), { hull: false }); },
    leaf(g, s) { bar(g, [RX - .3, .5, s * .86], [RX - .8, 1.05, s * .82], .07, yellow); bar(g, [RX - .8, 1.05, s * .82], [RX - 1.05, 1.34, s * .8], .035, steel); many(g, box(.06, .34, .3), forged, [-.8, .8].map(x => [RX + x, .66, s * 1.05]), { hull: false }); },
    spring(g, s) { const q = group(g, { at: [FX, .85, s * 1.5], rot: [-s * .24, 0, 0] }); bolts(q, around(3, .16).map(([a, b]) => [a, 1.27, b]), .03); add(q, lathe([[.07, .5], [.12, .55], [.08, .6], [.12, .65], [.08, .7], [.12, .75], [.07, .8]], 20), rubber, { hull: false }); },
    disc(g, s) { decal(g, .3, .12, word('KF', '#fff'), { at: [FX + .46, 1.05, s * 2.016], rot: [0, s > 0 ? 0 : Math.PI, 0] }, 96); line(g, [[FX + .5, 1.24, s * 1.85], [FX + .62, 1.42, s * 1.6], [FX + .5, 1.5, s * 1.35]], .022, rubber, 14); },
    arm(g, s) { add(g, cyl(.05, .5), silver, { at: [FX - .22, 1, s * 1.35], rot: [.1, 0, 0] }); many(g, lathe([[.05, 0], [.1, .03], [.07, .07], [.04, .1]].reverse(), 16), rubber, [[FX, .77, s * 1.76], [FX, 1.42, s * 1.76]], { hull: false }); },
    tank(g) { many(g, box(1.6, .03, .03), dark, [-1.4, -1.55, -1.7].map(z => [1.05, 1.255, z]), { hull: false }); add(g, cyl(.09, .08), black, { at: [2.4, 1.72, -1.97], rot: [H, 0, 0] }); add(g, box(.12, .08, .1), white, { at: [.85, 1.3, -1.55] }); decal(g, .8, .2, word('75 ลิตร', '#cfd6dd'), { at: [1.05, 1.02, -1.916], rot: [0, Math.PI, 0] }, 96); },
    exhaust(g) { many(g, ring(.12, .07, .05), silver, [[-2.35, .8, .61, 0, H], [-1.05, .8, .59, 0, H], [4.3, .8, .7, 0, H], [5.8, .94, .79, 0, H]]); many(g, box(.05, .22, .05), rubber, [[4.6, 1.1, .7], [5.5, 1.14, .78], [2, .86, .55]]); many(g, box(1.1, .02, .03), silver, [.6, .75, .9].map(z => [5.05, 1.055, z]), { hull: false }); add(g, cyl(.115, .4), chrome, { at: [6.82, .92, 1.42], rot: [0, 0, H] }); add(g, cyl(.085, .42), hole, { at: [6.83, .92, 1.42], rot: [0, 0, H], hull: false }); },
    wheel(g) { const { tex } = paint(1024, 1024, (c, w) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#e9e7df'; for (const [s, px, n] of [['KRUFLAG', 74, 2], ['265/65 R17', 44, 2]]) for (let k = 0; k < n; k++) { const base = k * Math.PI + (px < 60 ? H : 0), step = px * .74 / 412; [...s].forEach((ch, i) => { c.save(); c.translate(w / 2, w / 2); c.rotate(base + (i - (s.length - 1) / 2) * step); c.font = F(px); c.fillText(ch, 0, -412); c.restore(); }); } }); add(g, new THREE.RingGeometry(1.42, 1.82, 64), mat(0xffffff, 'plastic', { map: tex, transparent: true }), { at: [0, 0, .665], hull: false, shadow: false }); add(g, cyl(.13, .04), red, { at: [0, 0, .58], rot: [H, 0, 0], hull: false }); }
  };
  function green() { return mat(0x2f9d85, 'paint'); }
};
