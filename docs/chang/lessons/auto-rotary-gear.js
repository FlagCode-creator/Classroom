import { THREE, D, add, many, group, mat, box, cyl, poly, slab, rbox, ring, gear, coil, lathe, curve, tube, bolts, dots, clamp, mix } from '../kit.js';
import { ds, metals, bearing } from './engine-kit.js';
import { mesh, around, ease } from './chassis-kit.js';
import { half } from './show-kit.js';

const H = Math.PI / 2, MY = 1.9, CY = -1.3, C = MY - CY;
/** ฟันเฟือง [เพลาหลัก, เพลารอง] ของแต่ละเกียร์ */
export const T = [[13, 34], [18, 28], [22, 25], [24, 22]];
export const PRI = 69 / 17, FIN = 36 / 14;
/** ความเร็วจากรอบและเกียร์ (0 = ว่าง) */
export function wave(st) {
  const g = +st.gear, r = g ? T[g - 1][1] / T[g - 1][0] : 0, grip = clamp((st.rpm - 1700) / 900) * (st.fault === 'slip' ? .72 : 1) * (st.pedal === 'down' ? 0 : 1), total = PRI * r * FIN;
  return { r, total, grip, main: st.rpm / PRI * grip, kmh: g ? st.rpm / total * grip * 1.79 * .06 : 0 };
}
/** เกียร์วน: จาก 4 ไป N ได้เฉพาะรถหยุด */
export const next = (g, kmh) => g < 4 ? g + 1 : kmh < 3 ? 0 : 4;
const NM = ['ว่าง', '1', '2', '3', '4'], SHIFT = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]], FAULTS = { slip: '<b>แผ่นคลัตช์สึก</b> เร่งแล้วรอบขึ้นแต่รถไม่พุ่ง ตั้งคลัตช์ก่อน ไม่หายให้เปลี่ยนแผ่น', drag: '<b>คลัตช์ไม่จาก</b> เข้าเกียร์กระตุก หาเกียร์ว่างยาก ตั้งสกรูคลัตช์และเช็กน้ำมันเครื่อง', fork: '<b>ก้ามปูงอหรือสึก</b> เกียร์หลุดเอง ต้องผ่าเครื่องเปลี่ยน' };

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu, cut } = metals(), ax = [0, 0, -H], gold = mat(0xe0a53a, 'steel'), blue = mat(0x3f86cf, 'steel'), grey = mat(0xaeb6bf, 'steel'), red = mat(0xd8402c, 'paint'), X = [-3, 1, -1, 3];   // ลำดับบนเพลา: 1 3 2 4
  // เรือนเครื่องด้านหลัง
  add(root, slab(poly([[-5.4, -4.4], [6.6, -4.4], [7.4, -3], [7.4, 4.8], [6.4, 5.4], [-4.8, 5.4], [-5.6, 4.4], [-5.8, -3.4]]), .5, -3.2, .15), mat(0x8b949f, 'cast'), { part: 'case' }); for (const x of [-4.6, 4.3]) add(root, slab(poly([[-2.6, -3.4], [2, -3.4], [2, 3.6], [-2.6, 3.6]]), .3, .15, .08), mat(0x9ca5af, 'cast'), { at: [x, .4, -1.1], rot: [0, H, 0], part: 'case' });
  const main = group(root, { at: [0, MY, 0] }), sub = group(root, { at: [0, CY, 0] }); add(main, cyl(.27, 11.6), mat(0xdfe4e8, 'turned'), { rot: ax, at: [.9, 0, 0], part: 'main' }); add(sub, cyl(.3, 11), mat(0xdfe4e8, 'turned'), { rot: ax, at: [-.7, 0, 0], part: 'counter' }); for (const [g, y] of [[main, 0], [sub, 0]]) { many(g, box(8, .05, .09), forged, around(12, .3, 0, () => [0, 0, 0]).map(([p, q]) => [0, p, q, Math.atan2(p, q), 0, 0]), { hull: false, part: g === main ? 'main' : 'counter' }); for (const x of [-4.6, 4.3]) bearing(root, [x, g === main ? MY : CY, 0], .68, 'bearing').rotation.y = H; }
  // เฟืองสี่คู่: ตัวเลื่อนหนา 3 ล่าง (C3) และ 2 บน (M2)
  const slideC = group(sub, { part: 'slideC' }), slideM = group(main, { part: 'slideM' }), dogs = (g, x, r, m, part) => { for (let i = 0; i < 4; i++) { const a = i * H; add(g, rbox(.42, .3, .34, .04), m, { at: [x, r * Math.cos(a), r * Math.sin(a)], rot: [a, 0, 0], part }); } }, G = T.map(([a, b], i) => {
    const ra = C * a / (a + b), rb = C - ra, mk = (par, r, n, w, m, part) => { const g = group(par, { at: [X[i], 0, 0], part }), q = add(g, gear(r, n, w, .32, C / (a + b) * 1.5), m, { rot: [0, H, 0] }); if (r > .95) { add(g, ring(r - .28, .6, w + .03), mat(0x6d747e, 'steel'), { rot: [0, H, 0], hull: false }); } return { g, q, n, r }; };
    return { m: mk(i === 1 ? slideM : main, ra, a, i === 1 ? .8 : i === 2 ? 1.2 : .95, i === 1 ? red : i === 0 ? gold : grey, i === 1 ? 'slideM' : 'gear' + (i + 1)), c: mk(i === 2 ? slideC : sub, rb, b, i === 2 ? .8 : i === 1 ? 1.2 : .95, i === 2 ? blue : i === 3 ? gold : grey, i === 2 ? 'slideC' : 'gear' + (i + 1)) };
  }); dogs(slideC, X[2] - .55, .72, brass, 'dog'); dogs(slideC, X[2] + .55, .72, brass, 'dog'); dogs(slideM, X[1] - .55, .7, brass, 'dog'); dogs(slideM, X[1] + .55, .7, brass, 'dog'); const hol = (g, x, r) => { for (let i = 0; i < 4; i++) { const a = i * H; add(g, box(.06, .42, .56), black, { at: [x, r * Math.cos(a), r * Math.sin(a)], rot: [a, 0, 0], hull: false, part: 'dog' }); } }; hol(G[0].c.g, .5, .72); hol(G[1].c.g, -.62, .72); hol(G[2].m.g, .62, .7); hol(G[3].m.g, -.5, .7);
  // ร่องของตัวเลื่อนและก้ามปู
  for (const [g, x] of [[slideC, X[2]], [slideM, X[1]]]) { add(g, ring(.98, .5, .2), forged, { at: [x + (g === slideC ? .52 : -.52), 0, 0], rot: [0, H, 0] }); }
  add(root, cyl(.16, 9), mat(0xc3cad1, 'turned'), { at: [0, .35, 2.7], rot: ax, part: 'fork' }); const fork = (cy, m) => { const g = group(root, { part: 'fork' }); const arc = new THREE.TorusGeometry(1.16, .13, 10, 30, 2.6); add(g, arc, m, { at: [0, cy, 0], rot: [0, H, 0] }); return { g, arc: g.children[0] }; }, fC = fork(CY, mat(0x35a56b, 'paint')), fM = fork(MY, mat(0x9a5fd0, 'paint')); fC.arc.rotation.set(0, H, 0); fM.arc.rotation.set(0, H, 0); for (const [f, cy] of [[fC, CY], [fM, MY]]) { f.arc.geometry.rotateZ(Math.PI - 1.3); add(f.g, slab(poly([[1.05, cy - .2], [1.05, cy + .2], [2.5, .58], [2.5, .1]]), .22, .11), f.arc.material, { rot: [0, -H, 0] }); add(f.g, cyl(.3, .7), f.arc.material, { at: [0, .35, 2.7], rot: ax }); add(f.g, cyl(.11, .75), brass, { at: [0, -.2, 3.1], rot: [-.6, 0, 0], part: 'pin' }); }
  // ลูกเบี้ยวเปลี่ยนเกียร์: ทรงกระบอกมีร่องคดสองร่อง
  const dr = group(root, { at: [0, -1.1, 3.6], part: 'drum' }), RD = .95; add(dr, cyl(RD, 7.4, RD, 60), mat(0xc3cad1, 'turned'), { rot: ax }); const gx = [X[2], X[1]].map((x0, k) => a => { const n = 5, q = ((a / (Math.PI * 2) * n) % n + n) % n, i = Math.floor(q), f = clamp((q - i - .3) / .4); return x0 + mix(SHIFT[i][k], SHIFT[(i + 1) % n][k], f * f * (3 - 2 * f)) * .48; }); gx.forEach((f, k) => { const pts = Array.from({ length: 90 }, (_, i) => { const a = i / 90 * Math.PI * 2; return new THREE.Vector3(f(a), (RD + .005) * Math.cos(a), (RD + .005) * Math.sin(a)); }); add(dr, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 160, .13, 8, true), mat(k ? 0x5c3f7a : 0x21613f, 'steel'), { hull: false, part: 'groove' }); }); const star = group(dr, { at: [3.95, 0, 0], part: 'star' }); add(star, slab(poly(Array.from({ length: 60 }, (_, i) => { const a = i / 60 * Math.PI * 2, r = .98 + .16 * Math.cos(a * 5); return [r * Math.cos(a), r * Math.sin(a)]; })), .28, .14), gold, { rot: [0, H, 0] }); many(star, cyl(.09, .5), steel, Array.from({ length: 5 }, (_, i) => { const a = i / 5 * Math.PI * 2 + .63; return [.25, .62 * Math.cos(a), .62 * Math.sin(a), 0, 0, H]; }));
  // คันเกียร์
  const ped = group(root, { at: [5.6, -1.1, 3.6], part: 'pedal' }); add(ped, cyl(.2, 3), steel, { rot: ax, at: [.3, 0, 0] }); add(ped, slab(poly([[-2.6, -.16], [2.6, -.16], [2.6, .16], [-2.6, .16]]), .2, .1), steel, { at: [1.8, 0, 0], rot: [0, H, 0] }); for (const s of [-1, 1]) add(ped, rbox(1.1, .26, .7, .1), rubber, { at: [2.2, .1, s * 2.5] }); const arm = add(root, slab(poly([[-.16, 0], [.16, 0], [.2, 1.05], [-.2, 1.05]]), .16, .08), gold, { at: [4.75, -1.1, 3.6], rot: [0, H, 0], part: 'pedal' });
  // คลัตช์หลายแผ่น ผ่าครึ่ง
  const cl = group(root, { at: [6.3, MY, 0] }), RB = 2.05; half(cl, [[RB, -.8], [RB + .16, -.8], [RB + .16, .9], [RB, .9]], ds(0x8b96a2, 'cast'), { rot: ax, part: 'basket' }); half(cl, [[.5, -.95], [RB + .16, -.95], [RB + .16, -.8], [.5, -.8]], ds(0x8b96a2, 'cast'), { rot: ax, part: 'basket' }); const pg = add(cl, gear(2.5, 69, .34, 1.9, .1), gold, { at: [-1.1, 0, 0], rot: [0, H, 0], part: 'primary' }); half(cl, [[.3, -.7], [1.05, -.7], [1.05, .5], [.3, .5]], alu, { rot: ax, part: 'hub' }); const pl = Array.from({ length: 7 }, (_, i) => { const f = i % 2 === 0, g = group(cl, { part: f ? 'friction' : 'plate' }); half(g, f ? [[1.2, -.055], [1.98, -.055], [1.98, .055], [1.2, .055]] : [[1.08, -.035], [1.85, -.035], [1.85, .035], [1.08, .035]], f ? mat(0xa8683a, 'paper') : steel, { rot: ax, cut: f ? mat(0xc98a52, 'paper') : cut }); return { g, f, i }; }), press = group(cl, { part: 'press' }); half(press, [[.3, 0], [1.9, 0], [1.9, .2], [.3, .2]], alu, { rot: ax }); [[1.45, 0], [-1.45, 0], [0, -1.45]].map(([y, z]) => add(cl, coil(.17, .55, 5, .035), red, { at: [.7, y, z], rot: ax, part: 'press' })); add(cl, cyl(.16, 1.2), brass, { at: [1.35, 0, 0], rot: ax, part: 'lifter' }); const lift = group(root, { at: [7.9, MY, 0], part: 'lifter' }); add(lift, slab(poly([[-.2, .3], [.2, .3], [.2, -2.6], [-.2, -2.6]]), .2, .1), gold, { rot: [0, H, 0] }); add(lift, cyl(.3, .3), gold, { rot: ax }); const rodP = add(root, cyl(.09, 1, .09, 12), gold, { part: 'lifter' });
  // เฟืองข้อเหวี่ยง และสเตอร์หน้า
  const pr = 2.5 * 17 / 69, cg = group(root, { at: [5.2, MY + 2.5 + pr, 0], part: 'crank' }); add(cg, gear(pr, 17, .4, .2, .1), blue, { rot: [0, H, 0] }); add(root, cyl(.22, 4.4), steel, { at: [6, MY + 2.5 + pr, 0], rot: ax, part: 'crank' }); const sprk = group(root, { at: [-6.3, CY, 0], part: 'sprocket' }); add(sprk, gear(.92, 14, .2, .3, .22), forged, { rot: [0, H, 0] }); const chain = many(root, rbox(.3, .15, .34, .05), steel, Array.from({ length: 40 }, () => [0, 0, 0]), { part: 'sprocket' }); chain.frustumCulled = false; chain.children.forEach(c => { c.frustumCulled = false; }); const fl = dots(root, 34, .1, 0xff7a1a), o = new THREE.Object3D(), smoke = dots(root, 14, .08, 0xffb35a);
  let a = 0, m = 0, c = 0, th = 0, op = 0, sc = 0, sm = 0, p = 0, shown = +st.gear, phase = 1, t = 0, ch = 0;
  return {
    settled: () => shown === +st.gear && phase >= 1,
    update(dt) {
      const run = st.playing ? dt : 0, g = +st.gear; t += run; if (!dt) { shown = g; phase = 1; } if (g !== shown && phase >= 1) phase = 0; if (phase < 1) { phase = Math.min(1, phase + dt * .8); if (phase > .5) shown = g; }
      const busy = phase < 1, open = st.pedal === 'down' || (busy && phase > .12 && phase < .85) ? 1 : 0; op = ease(op, open, dt, 9); const q = wave({ ...st, gear: shown }), V = st.rpm / 1400, grip = q.grip * (1 - op); p = ease(p, busy ? Math.sin(clamp(phase / .85) * Math.PI) : st.pedal === 'down' ? .55 : 0, dt, 10);
      const want = shown * Math.PI * 2 / 5; const df = ((want - th) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; th += dt ? df * (1 - Math.exp(-dt * 7)) : df; dr.rotation.x = -th; const jump = st.fault === 'fork' && shown ? Math.max(0, Math.sin(t * 2.2)) * .5 : 0, sx = SHIFT[shown]; sc = ease(sc, sx[0] * .48 * (1 - jump), dt, 9); sm = ease(sm, sx[1] * .48 * (1 - jump), dt, 9); slideC.position.x = sc; slideM.position.x = sm; fC.g.position.x = X[2] + sc + .52; fM.g.position.x = X[1] + sm - .52;
      a += run * V; m += run * V * 17 / 69 * grip; const ri = q.r || 3; c += shown && phase >= 1 | !busy ? run * V * 17 / 69 * grip / ri * (shown ? 1 : 0) : 0; cg.rotation.x = a; pg.rotation.set(0, H, a * 17 / 69, 'YXZ'); main.rotation.x = -m; sub.rotation.x = c; slideM.rotation.x = slideC.rotation.x = 0; sprk.rotation.x = c;
      // เฟืองอิสระหมุนตามคู่ขบ ไม่ใช่ตามเพลา
      G.forEach((k, i) => { const r = k.c.n / k.m.n, am = m, ac = c; if (i === 0 || i === 1) k.c.g.rotation.x = am / r - ac; else k.m.g.rotation.x = -(ac * r) + am; k.on = shown === i + 1; });
      pl.forEach(k => { const gap = .15 + op * .07; k.g.position.x = -.62 + k.i * gap; k.g.rotation.x = 0; }); press.position.x = -.62 + 6.4 * (.15 + op * .07); lift.rotation.x = -op * .22; const y0 = MY - 2.5, y1 = -1.1; rodP.position.set(7.4, (y0 + y1) / 2, 1.8); rodP.scale.y = Math.hypot(y0 - y1, 3.4); rodP.rotation.x = Math.atan2(3.4, y1 - y0); ped.rotation.x = -p * .3; arm.rotation.set(-p * .5, H, 0);
      // เส้นทางกำลังสีส้ม
      const i = shown - 1, on = shown && grip > .05, pts = on ? [[5.2, MY + 2.5, .4], [5.2, MY + .6, .7], [X[i], MY + .55, .7], [X[i], MY - G[i].m.r, .8], [X[i], CY + .55, .8], [-6.3, CY + .55, .6]] : [[5.2, MY + 2.5, .4], [5.2, MY + .6, .7], [3.6, MY + .55, .7]]; let L = 0; const seg = pts.slice(1).map((e, j) => { const l = Math.hypot(...e.map((v, k) => v - pts[j][k])); L += l; return l; }); fl.set(k => { let s = ((k / 34 + t * .22) % 1) * L, j = 0; while (j < seg.length - 1 && s > seg[j]) s -= seg[j++]; const e = clamp(s / seg[j]); return [...pts[j].map((v, n) => mix(v, pts[j + 1][n], e)), grip > .02 ? 1.2 : 0]; });
      ch += run * V * 17 / 69 * grip / ri * (shown ? 1 : 0) * .92; for (let k = 0; k < 40; k++) { const s = ((k * .33 + ch) % 13.2 + 13.2) % 13.2, h = 5.15, w = Math.PI * .92; let y, z, r; if (s < h) { y = .92; z = -s; r = 0; } else if (s < h + w * .5) { y = .92; z = -h - (s - h); r = 0; } else if (s < 2 * h) { y = -.92; z = -(2 * h - s); r = 0; } else { const e = (s - 2 * h) / .92; y = -.92 * Math.cos(e); z = .92 * Math.sin(e); r = e; } o.position.set(-6.3, CY + y, z); o.rotation.set(-r, H, 0, 'XYZ'); o.updateMatrix(); chain.setMatrixAt(k, o.matrix); chain.children[0]?.setMatrixAt(k, o.matrix); } chain.instanceMatrix.needsUpdate = true; if (chain.children[0]) chain.children[0].instanceMatrix.needsUpdate = true; const slip = st.fault === 'slip' && st.rpm > 2500 || (st.fault === 'drag' && busy); smoke.set(k => { const e = (k / 14 + t) % 1, f = k * 2.4; return [6.3 + (k % 3 - 1) * .4, MY + (1.6 + e) * Math.cos(f), (1.6 + e) * Math.abs(Math.sin(f)) * .5, slip ? 1.6 * (1 - e) : 0]; });
    }
  };
}

const N = { gear: 0, rpm: 3500, pedal: 'up', fault: 'none' };
export default {
  id: 'rotary-gear', title: 'คลัตช์และเกียร์วน', en: 'Motorcycle clutch and rotary gearbox',
  view: { from: [7, 8, 30], at: [.6, .6, .6], size: [19.4, 13.8], turn: 60 },
  state: { ...N, gear: 1 }, build,
  live: st => { const q = wave(st); return `<b>เกียร์ ${NM[st.gear]}${+st.gear ? ` ${q.kmh.toFixed(0)} กม./ชม.` : ''}</b><span>${st.pedal === 'down' ? 'เหยียบคันเกียร์ค้าง คลัตช์จาก' : +st.gear ? `อัตราทดรวม ${q.total.toFixed(1)} : 1` : 'ไม่มีเฟืองคู่ใดล็อกกับเพลา'}</span>`; },
  parts: [
    { id: 'crank', key: 1, still: 1, name: 'เฟืองข้อเหวี่ยง', en: 'Crank gear', at: [.4, .5, .3], text: '17 ฟัน ส่งกำลังจากเครื่อง' },
    { id: 'primary', key: 1, still: 1, name: 'เฟืองหน้าคลัตช์', en: 'Primary driven gear', at: [-1.2, 2.3, .3], text: '69 ฟัน ทดรอบลง 69 ÷ 17 = 4.06 เท่า' },
    { id: 'basket', name: 'เสื้อคลัตช์', en: 'Clutch basket', text: 'หมุนกับเครื่อง จับขอบแผ่นผ้าคลัตช์' },
    { id: 'friction', key: 1, name: 'แผ่นผ้าคลัตช์', en: 'Friction plates', at: [0, -1.9, .2], text: 'แช่น้ำมันเครื่อง ใช้น้ำมันรถเก๋งบางชนิดแล้วลื่น ต้องใช้มาตรฐาน JASO MA' },
    { id: 'plate', name: 'แผ่นเหล็กคลัตช์', en: 'Steel plates', text: 'จับกับดุม สลับกับแผ่นผ้า ไหม้เป็นสีน้ำเงินต้องเปลี่ยน' },
    { id: 'hub', name: 'ดุมคลัตช์', en: 'Clutch hub', text: 'สวมร่องกับเพลาหลัก' },
    { id: 'press', name: 'แผ่นกดและสปริง', en: 'Pressure plate', text: 'กดแผ่นทั้งชุดให้แน่น' },
    { id: 'lifter', key: 1, name: 'ชุดปลดคลัตช์', en: 'Clutch lifter', at: [.2, -1.2, .2], text: 'ต่อกับคันเกียร์ เหยียบแล้วคลัตช์จากเอง จึงไม่ต้องมีคันบีบ' },
    { id: 'main', name: 'เพลาหลัก', en: 'Mainshaft', text: 'รับกำลังจากคลัตช์' },
    { id: 'counter', name: 'เพลารอง', en: 'Countershaft', text: 'ส่งกำลังออกสเตอร์หน้า' },
    { id: 'gear1', key: 1, still: 2, name: 'คู่เกียร์ 1', en: 'First gear pair', at: [0, 1.1, .5], text: '13 กับ 34 ฟัน แรงมากที่สุด' },
    { id: 'gear2', name: 'คู่เกียร์ 2', en: 'Second gear pair', text: '18 กับ 28 ฟัน' },
    { id: 'gear3', name: 'คู่เกียร์ 3', en: 'Third gear pair', text: '22 กับ 25 ฟัน' },
    { id: 'gear4', name: 'คู่เกียร์ 4', en: 'Fourth gear pair', text: '24 กับ 22 ฟัน เพลารองหมุนเร็วกว่าเพลาหลัก' },
    { id: 'slideC', key: 1, still: 2, name: 'เฟืองเลื่อนล่าง', en: 'Lower sliding gear', at: [-1, -1.6, .5], text: 'เลื่อนซ้ายล็อกเกียร์ 1 เลื่อนขวาล็อกเกียร์ 2' },
    { id: 'slideM', key: 1, still: 2, name: 'เฟืองเลื่อนบน', en: 'Upper sliding gear', at: [1, 1.2, .3], text: 'เลื่อนซ้ายล็อกเกียร์ 3 เลื่อนขวาล็อกเกียร์ 4' },
    { id: 'dog', name: 'เขี้ยวเฟือง', en: 'Dogs', text: 'เสียบเข้าร่องของเฟืองข้าง ๆ ให้หมุนไปพร้อมเพลา มนแล้วเกียร์หลุด' },
    { id: 'fork', key: 1, name: 'ก้ามปู', en: 'Shift forks', at: [0, .4, 2.8], text: 'เกาะร่องเฟืองเลื่อน ปลายล่างวิ่งในร่องลูกเบี้ยว' },
    { id: 'pin', name: 'สลักก้ามปู', en: 'Fork pin', text: 'วิ่งตามร่องคด' },
    { id: 'drum', key: 1, still: 1, name: 'ลูกเบี้ยวเปลี่ยนเกียร์', en: 'Shift drum', at: [-3.2, -.6, .7], text: 'ห้าตำแหน่ง ว่าง 1 2 3 4 หมุนครบรอบจึงวนกลับมาว่าง' },
    { id: 'groove', name: 'ร่องลูกเบี้ยว', en: 'Drum grooves', text: 'คดซ้ายขวาเพื่อผลักก้ามปูทีละตัว จึงไม่มีทางเข้าสองเกียร์พร้อมกัน' },
    { id: 'star', name: 'ดาวล็อกตำแหน่ง', en: 'Detent star', text: 'ให้ลูกเบี้ยวหยุดตรงเกียร์พอดี' },
    { id: 'pedal', key: 1, name: 'คันเกียร์', en: 'Shift pedal', at: [2.2, .4, 2.6], text: 'เหยียบหน้าเพื่อขึ้นเกียร์ เหยียบหลังเพื่อลง' },
    { id: 'sprocket', key: 1, still: 1, name: 'สเตอร์หน้าและโซ่', en: 'Front sprocket and chain', at: [-.2, 1, .2], text: '14 ฟัน ส่งต่อไปล้อหลัง' },
    { id: 'bearing', name: 'ลูกปืนเพลา', en: 'Bearings', text: 'แตกแล้วหอนทุกเกียร์' },
    { id: 'case', name: 'แคร้งเครื่อง', en: 'Crankcase', text: 'น้ำมันเครื่องหล่อลื่นทั้งคลัตช์และเกียร์' }
  ],
  overview: `<p class="lead">เฟืองทุกคู่ขบกันตลอดเวลา การเข้าเกียร์คือการเลื่อนเขี้ยวไปล็อกเฟืองหนึ่งตัวกับเพลา ที่เหลือหมุนฟรี</p>
  <h3>เหยียบครั้งเดียวเกิดสามเรื่อง</h3><ol><li>ครึ่งแรกของคันเกียร์ ปลดคลัตช์</li><li>ครึ่งหลัง หมุนลูกเบี้ยวไปหนึ่งตำแหน่ง ก้ามปูเลื่อนเฟือง</li><li>ปล่อยเท้า คลัตช์จับใหม่</li></ol>
  <h3>อัตราทด</h3><table><thead><tr><th>เกียร์</th><th>ฟัน</th><th>อัตราทด</th></tr></thead><tbody><tr><td>1</td><td>34 ÷ 13</td><td>2.62</td></tr><tr><td>2</td><td>28 ÷ 18</td><td>1.56</td></tr><tr><td>3</td><td>25 ÷ 22</td><td>1.14</td></tr><tr><td>4</td><td>22 ÷ 24</td><td>0.92</td></tr></tbody></table>
  <h3>ทำไมเรียกเกียร์วน</h3><p>จากเกียร์ 4 เหยียบต่อแล้ววนไปว่าง สะดวกตอนจอดไฟแดง รุ่นที่มีตัวล็อกจะยอมให้วนเมื่อรถหยุดแล้วเท่านั้น</p>
  <div class="danger"><b>อันตราย</b> รถเก่าที่ไม่มีตัวล็อก เหยียบเลยเกียร์ 4 ขณะวิ่งเร็วแล้วเข้าเกียร์ 1 ล้อหลังล็อก รถล้มทันที ลดเกียร์ทีละขั้นหลังชะลอความเร็ว ห้ามแตะโซ่ขณะเครื่องติด</div>`,
  steps: [
    { title: 'เกียร์ว่าง', text: 'เพลาหลักหมุน แต่ไม่มีเฟืองล็อกกับเพลารอง', set: { ...N }, focus: 'main' },
    { title: 'เหยียบคันเกียร์', text: 'คลัตช์จากก่อน แผ่นแยกจากกัน', set: { ...N, pedal: 'down' }, focus: 'lifter' },
    { title: 'เข้าเกียร์ 1', text: 'ลูกเบี้ยวผลักก้ามปูสีเขียว เฟืองสีน้ำเงินล็อกซ้าย', set: { ...N, gear: 1 }, focus: 'slideC' },
    { title: 'ขึ้นเกียร์ 2', text: 'เฟืองสีน้ำเงินเลื่อนไปล็อกทางขวา', set: { ...N, gear: 2, rpm: 5000 }, focus: 'drum' },
    { title: 'เกียร์ 4', text: 'เฟืองสีแดงบนเพลาหลักเลื่อนไปล็อกทางขวา', set: { ...N, gear: 4, rpm: 6500 }, focus: 'slideM' }
  ],
  controls: [
    { type: 'seg', key: 'gear', label: 'เกียร์', options: [[0, 'ว่าง'], [1, '1'], [2, '2'], [3, '3'], [4, '4']] },
    { type: 'range', key: 'rpm', label: 'รอบเครื่อง', min: 1400, max: 8500, step: 100, fmt: v => (+v).toLocaleString() + ' รอบ/นาที' },
    { type: 'seg', key: 'pedal', label: 'คันเกียร์', options: [['up', 'ปล่อย'], ['down', 'เหยียบค้าง']] },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['slip', 'คลัตช์ลื่น'], ['drag', 'คลัตช์ไม่จาก'], ['fork', 'เกียร์หลุด']] }
  ],
  readout: st => { const q = wave(st), n = next(+st.gear, q.kmh); return { big: [q.kmh.toFixed(0) + ' กม./ชม.', 'เกียร์ ' + NM[st.gear]], rows: [['อัตราทดเกียร์', +st.gear ? q.r.toFixed(2) + ' : 1' : '—'], ['อัตราทดรวมทั้งคัน', +st.gear ? q.total.toFixed(1) + ' : 1' : '—'], ['คลัตช์จับ', (q.grip * 100).toFixed(0) + '%'], ['เหยียบขึ้นอีกครั้งได้', n === 4 && +st.gear === 4 ? 'ล็อกไว้ รถยังวิ่ง' : 'เกียร์ ' + NM[n]]], note: FAULTS[st.fault] || (st.rpm < 1900 && +st.gear ? 'รอบต่ำ คลัตช์แรงเหวี่ยงของเครื่องยังไม่จับ รถไม่ดับ' : 'อัตราทดรวม = 4.06 × เกียร์ × 36 ÷ 14'), warn: st.fault !== 'none' }; },
  quiz: [
    { q: 'การเข้าเกียร์จริง ๆ แล้วคืออะไร', c: ['เลื่อนเขี้ยวไปล็อกเฟืองกับเพลา', 'เปลี่ยนเฟืองใหม่', 'เปลี่ยนโซ่', 'เพิ่มน้ำมัน'], a: 0, why: 'เฟืองทุกคู่ขบกันอยู่แล้ว' },
    { q: 'รถเกียร์วนไม่มีคันบีบคลัตช์ เพราะอะไร', c: ['ไม่มีคลัตช์', 'คันเกียร์ปลดคลัตช์ให้ก่อนเปลี่ยน', 'ใช้ไฟฟ้า', 'ใช้สายพาน'], a: 1, why: 'ครึ่งแรกของการเหยียบไปดันชุดปลดคลัตช์' },
    { q: 'เฟืองหลัก 18 ฟัน เฟืองรอง 27 ฟัน อัตราทดเท่าใด', c: ['0.67', '1.5', '9', '45'], a: 1, why: '27 ÷ 18 = 1.5' },
    { q: 'เร่งแล้วรอบขึ้นแต่รถไม่พุ่ง ควรทำอะไรก่อน', c: ['ตั้งคลัตช์และเช็กน้ำมันเครื่อง', 'เปลี่ยนยาง', 'เปลี่ยนหลอดไฟ', 'ผ่าเครื่องทันที'], a: 0, why: 'คลัตช์ลื่น เริ่มจากสิ่งที่ตั้งได้ก่อน' },
    { q: 'เหตุใดห้ามวนจากเกียร์ 4 ไปเกียร์ 1 ขณะวิ่งเร็ว', c: ['ล้อหลังล็อก รถล้ม', 'เปลืองน้ำมัน', 'ไฟดับ', 'เสียงดัง'], a: 0, why: 'เกียร์ 1 บังคับให้ล้อช้าลงมากทันที' }
  ]
};
