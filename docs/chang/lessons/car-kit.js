/* รถกระบะ 4 ประตูทั้งคัน แยกเป็นชิ้นใหญ่ได้ทุกชิ้น: หน้ารถชี้ไปทาง -x พื้นถนนอยู่ที่ y = 0 */
import { THREE, D, add, many, group, mat, box, rbox, cyl, ball, lathe, slab, poly, rect, disc, holes, ring, gear, coil, curve, tube, bolts, crease, mix, clamp, fanBlades, ink, glow, sheen, fused } from '../kit.js';
import { metals, wholePiston, makeRod, webShape } from './engine-kit.js';
import { makeWheel, makeDisc, around } from './chassis-kit.js';
import { extras } from './car-trim-kit.js';

const brick = (w, h, d) => new THREE.BoxGeometry(w, h, d);   // ชิ้นเล็กจำนวนมาก ไม่ต้องลบขอบ
const H = Math.PI / 2, FX = -4.3, RX = 3.45, ARCH = 1.2;   // เพลาหน้า เพลาหลัง รัศมีซุ้มล้อ
/** แผ่นโค้งหนา d จากฟังก์ชันผิว P(u, v) */
function sheet(P, nu, nv, d) {
  const O = [], q = [], at = (i, j, k) => { const p = O[i * (nv + 1) + j]; return k ? p.map((v, n) => v + d[n]) : p; };
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) O.push(P(i / nu, j / nv));
  const quad = (a, b, c, e) => q.push(a, b, c, a, c, e);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); quad(at(i, j, 1), at(i, j + 1, 1), at(i + 1, j + 1, 1), at(i + 1, j, 1)); }
  for (let i = 0; i < nu; i++) { quad(at(i, 0, 1), at(i + 1, 0, 1), at(i + 1, 0), at(i, 0)); quad(at(i, nv), at(i + 1, nv), at(i + 1, nv, 1), at(i, nv, 1)); }
  for (let j = 0; j < nv; j++) { quad(at(0, j), at(0, j + 1), at(0, j + 1, 1), at(0, j, 1)); quad(at(nu, j, 1), at(nu, j + 1, 1), at(nu, j + 1), at(nu, j)); }
  // หันผิวออกด้านนอกเสมอ
  const V = p => new THREE.Vector3(...p), m = nu >> 1, k = nv >> 1, a = V(at(m, k)), n = V(at(Math.min(m + 1, nu), k)).sub(a).cross(V(at(m, Math.min(k + 1, nv))).sub(a));
  if (n.dot(V(d)) > 0) for (let i = 0; i < q.length; i += 3) [q[i + 1], q[i + 2]] = [q[i + 2], q[i + 1]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.flat(), 3));
  return crease(g, 32);
}
/** ครึ่งความกว้างของตัวถังที่ตำแหน่ง x, y */
const W = (x, y) => (y < 2.95 ? 2.3 - .1 * ((y - 2.15) / .8) ** 2 : 2.2 - (y - 2.95) * .27) - (x < -4.2 ? .05 * (x + 4.2) ** 2 : x > 5.2 ? .05 * (x - 5.2) ** 2 : 0);
/** แนวขอบบนของแก้มและฝากระโปรง */
const belt = x => 2.95 - .42 * clamp((-2.7 - x) / 3.6, 0, 1.2) ** 1.7;
const arch = (c, y0) => x => Math.abs(x - c) < ARCH ? Math.max(y0, .95 + Math.sqrt(ARCH * ARCH - (x - c) ** 2)) : y0;
const fn = v => typeof v === 'function' ? v : () => v;
/** แผ่นข้างตัวถัง; s = ข้าง (+1 ซ้ายรถ, -1 ขวารถ) ขอบทั้งสี่เป็นตัวเลขหรือฟังก์ชัน */
function side(s, xl, xr, yb, yt, { nu = 12, nv = 8, th = .1, inset = 0 } = {}) {
  [xl, xr, yb, yt] = [xl, xr, yb, yt].map(fn);
  return sheet((u, v) => { let x = mix(xl(2), xr(2), u), y = 2; for (let i = 0; i < 8; i++) { y = mix(yb(x), yt(x), v); x = mix(xl(y), xr(y), u); } return [x, y, s * (W(x, y) - inset)]; }, nu, nv, [0, 0, -s * th]);
}
/** แนวหน้ารถมองจากบน: t = -1 ถึง 1 จากขวารถไปซ้ายรถ */
const nose = (t, k = 1) => { const a = t * H, s = Math.sin(a); return [-5.5 - k * Math.sqrt(Math.max(0, Math.cos(a))), 2.24 * Math.sign(s) * Math.abs(s) ** .75]; };
const noseX = (z, k) => { const s = Math.min(1, (Math.abs(z) / 2.24) ** (4 / 3)); return -5.5 - k * (1 - s * s) ** .25; };

/** รวมชิ้นย่อยที่วัสดุเดียวกันให้เหลือคำสั่งวาดเดียว รถทั้งคันจึงลื่นบนมือถือ */
function bake(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), art = [];
  g.traverse(o => { if (!o.isMesh) return; if (o.material.map) return art.push(o); const k = (o.material.userData.kind >= 0 ? 'fused' : o.material.uuid) + !!o.userData.ink; by.has(k) ? by.get(k).push(o) : by.set(k, [o]); });
  const lots = [...by.values()].map(list => {
    const jobs = list.flatMap(o => { const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, w = o.matrixWorld.clone().premultiply(inv); return o.isInstancedMesh ? Array.from({ length: o.count }, (_, i) => (o.getMatrixAt(i, m), [geo, w.clone().multiply(m), o.material])) : [[geo, w, o.material]]; });
    const n = jobs.reduce((s, [q]) => s + q.attributes.position.count, 0) * 3, P = new Float32Array(n), N = new Float32Array(n), one = list[0].material.userData.kind >= 0, C = one && new Uint16Array(n / 3 * 4); let i = 0;
    for (const [q, w, M] of jobs) { if (C) { const c = [M.color.r, M.color.g, M.color.b].map(x => Math.round(x * 65535)); c.push(M.userData.kind); for (let j = 0, a = i / 3 * 4; j < q.attributes.position.count; j++, a += 4) C.set(c, a); } const p = q.attributes.position, r = q.attributes.normal; nm.getNormalMatrix(w); for (let j = 0; j < p.count; j++, i += 3) { v.fromBufferAttribute(p, j).applyMatrix4(w).toArray(P, i); v.fromBufferAttribute(r, j).applyMatrix3(nm).normalize().toArray(N, i); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    if (C) geo.setAttribute('aC', new THREE.BufferAttribute(C, 4, true));
    return [geo, C ? fused() : list[0].material, { hull: !!list[0].userData.ink, shadow: list[0].castShadow }];
  });
  for (const o of art) { o.matrixWorld.clone().premultiply(inv).decompose(o.position, o.quaternion, o.scale); o.raycast = () => {}; }   // สติกเกอร์มีภาพของตัวเอง ไม่รวม
  g.clear(); if (art.length) g.add(...art); ink.later = false; lots.forEach(l => add(g, ...l)); ink.later = true;
  return g;
}

/** สร้างรถ คืนรายการชิ้น { id, grp, g, off, t0, box }; off = ระยะที่ชิ้นเลื่อนออกเมื่อแยกสุด, t0 = จังหวะที่เริ่มออก (0–1) */
export function makeCar(car) {
  ink.later = true;
  const M = metals(), list = [];
  const { steel, forged, rubber, black, hole, alu, brass, copper, iron } = M;
  const coat = { metalness: .5, roughness: .36, clearcoat: 1, clearcoatRoughness: .04, name: 'car' }, paintC = mat(0x2470b6, 'paint', coat), paintIn = mat(0x1d5a93, 'powder', { name: 'car' }), dark = mat(0x2b303a, 'powder'), trim = mat(0x3b414c, 'plastic'), cloth = mat(0x6c5a4c, 'rubber'), clothD = mat(0x4a3f37, 'rubber');
  const chrome = mat(0xe4e8ec, 'steel'), glass = mat(0x9cc9dc, 'gloss', { transparent: true, opacity: .42 }), rail = mat(0x30353f, 'powder'), rust = mat(0x8a6148, 'cast'), redP = mat(0xb5231d, 'paint'), yellow = mat(0xf2b01e, 'paint'), green = mat(0x2f9d85, 'paint');
  const L = (c, e = 0) => mat(c, 'gloss', { emissive: e, name: 'lamp' });
  const lamp = { lens: L(0xf4f8fb), drl: L(0xffffff), tail: L(0xb3150f), drlR: L(0xff4a3a), amber: L(0xf08a1c), stripe: mat(0xe9edf1, 'gloss', { name: 'stripe' }), words: [] };
  /** ชิ้นใหม่; make(g, s) วาดชิ้น; pair = มีคู่ซ้ายขวา (ระยะ z กลับข้างให้เอง) */
  const piece = (id, grp, off, t0, make, pair) => { for (const s of pair ? [1, -1] : [1]) { const g = group(car, { part: id }); make(g, s) || (more[id]?.(g, s), bake(g)); list.push({ id, grp, g, s, t0, off: new THREE.Vector3(off[0], off[1], off[2] * s) }); } };
  const line = (g, pts, r, m, seg = 24, opt) => add(g, tube(curve(pts), r, seg), m, opt);
  /** ท่อหักมุม: ต่อกันเป็นท่อนตรง */
  const bar = (g, a, b, r, m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b).sub(A), o = add(g, cyl(r, +B.length().toFixed(3), r, 16), m); o.position.copy(A).addScaledVector(B, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.normalize()); };
  const shine = Object.assign(sheen(), { envMapIntensity: .55, roughness: .1 }), pane = (g, P, d, edge = .035) => { const q = sheet(P, 10, 8, d); add(g, q, glass, { hull: false }); add(g, q, shine, { hull: false, shadow: false }); const loop = [...[0, .25, .5, .75, 1].map(u => P(u, 0)), ...[.5, 1].map(v => P(1, v)), ...[.75, .5, .25, 0].map(u => P(u, 1)), P(0, .5)]; for (let i = 0; i < loop.length; i++) bar(g, loop[i], loop[(i + 1) % loop.length], edge, rubber); };

  const EX = -4.15, CY = 1.5, B = .46, X = i => EX + (i - 1.5) * B;
  const more = extras({ W, side, sheet, nose, belt, bar, line, X, paintC, paintIn, lamp });

  /* ---------- ตัวถัง ---------- */
  piece('hood', 'body', [-3.2, 4.2, 0], 0, g => {
    const P = (u, v) => { const n = v * 2 - 1; let x = -4, z = 0; for (let i = 0; i < 6; i++) { z = n * (W(x, belt(x)) - .07); x = mix(noseX(z, .92) + .02, -2.78, u); } return [x, belt(x) + .03 + .19 * (1 - n ** 4) * Math.min(1, .35 + u) + .05 * Math.exp(-(((Math.abs(n) - .55) / .07) ** 2)) - .2 * Math.max(0, 1 - u / .1) ** 2, z]; };
    add(g, sheet(P, 26, 40, [0, -.07, 0]), paintC); add(g, box(2.4, .08, .12), paintIn, { at: [-4.3, 2.72, .8], rot: [0, 0, .1] }); add(g, box(2.4, .08, .12), paintIn, { at: [-4.3, 2.72, -.8], rot: [0, 0, .1] });
  });
  piece('fender', 'body', [-1.4, 1.6, 3.2], .08, (g, s) => {
    add(g, side(s, -5.5, -2.64, arch(FX, 1.3), belt, { nu: 44, nv: 8, th: .08 }), paintC);
    add(g, new THREE.TorusGeometry(ARCH + .01, .07, 10, 40, 157 * D), black, { at: [FX, .95, s * (W(FX, 1.7) - .02)], rot: [0, 0, 11.500 * D] });
    add(g, box(.3, .08, .03), lamp.amber, { at: [-3, 2.45, s * (W(-3, 2.45) + .01)] });
  }, 1);
  piece('fbumper', 'body', [-5, .1, 0], 0, g => {
    const P = (u, v) => { const [x, z] = nose(u * 2 - 1, 1.02), b = .1 * Math.sin(v * Math.PI) ** .7; return [x - b, mix(1, 1.98, v), z * (1 + b * .02)]; };
    add(g, sheet(P, 56, 10, [.1, 0, 0]), paintC);
    const Q = (a, b, y0, y1) => (u, v) => { const [x, z] = nose(mix(a, b, u), 1.02); return [x - .14, mix(y0, y1, v), z]; };
    add(g, sheet(Q(-.33, .33, 1.18, 1.52), 20, 3, [.1, 0, 0]), black); many(g, brick(.05, .035, 2.1), trim, [1.26, 1.35, 1.44].map(y => [-6.68, y, 0]), { hull: false });
    for (const s of [-1, 1]) { const [x, z] = nose(s * .56, 1.02); add(g, cyl(.17, .1), black, { at: [x - .1, 1.36, z], rot: [0, s * .35, H] }); add(g, cyl(.12, .06), chrome, { at: [x - .15, 1.36, z], rot: [0, s * .35, H] }); }
    add(g, box(.05, .3, 1.05), mat(0xf6f4ee, 'paper'), { at: [-6.69, 1.73, 0] });
  });
  piece('grille', 'body', [-3.4, 1, 0], .06, g => {
    const Q = (a, b, y0, y1, k) => (u, v) => { const [x, z] = nose(mix(a, b, u), .92); return [x - k, mix(y0, y1, v), z]; };
    add(g, sheet(Q(-.36, .36, 2, 2.48, 0), 20, 4, [.08, 0, 0]), black);
    for (const y of [2.04, 2.17, 2.31, 2.44]) add(g, sheet(Q(-.36, .36, y - .025, y + .025, .05), 20, 1, [.06, 0, 0]), chrome);
    add(g, cyl(.15, .06), chrome, { at: [-6.5, 2.24, 0], rot: [0, 0, H] });
  });
  piece('headlight', 'body', [-3.1, .9, 1.6], .06, (g, s) => {
    const brow = u => 2.46 + .1 * clamp((u - .45) / .5) ** 1.5, S = (a, b, lo, hi, k, o = 1) => (u, v) => { const t = mix(a, b, u), [x, z] = nose(s * t, k); return [x, mix(lo, hi ?? brow((t - .38) / .605), v), z * o]; };
    add(g, sheet(S(.38, .985, 2.01, null, .82, .985), 18, 4, [.12, 0, 0]), mat(0x353c48, 'gloss')); add(g, sheet(S(.38, .985, 1.98, 2.03, .94), 18, 1, [.12, 0, 0]), chrome);
    for (const t of [.47, .63]) { const [x, z] = nose(s * t, .84); add(g, cyl(.165, .1), chrome, { at: [x - .03, 2.27, z], rot: [0, s * .3, H] }); add(g, cyl(.135, .12), hole, { at: [x - .035, 2.27, z], rot: [0, s * .3, H], hull: false }); add(g, ball(.115), lamp.lens, { at: [x - .06, 2.27, z] }); }
    add(g, sheet(S(.4, .97, 2.05, 2.1, .9), 18, 1, [.05, 0, 0]), lamp.drl, { hull: false }); add(g, sheet(S(.86, .975, 2.16, 2.42, .87), 6, 2, [.05, 0, 0]), lamp.amber, { hull: false });
    const q = sheet(S(.38, .985, 2.01, null, .95, 1.004), 18, 4, [.02, 0, 0]); add(g, q, mat(0xd9ecf5, 'gloss', { transparent: true, opacity: .2 }), { hull: false }); add(g, q, shine, { hull: false, shadow: false });
    add(g, sheet((u, v) => { const [x, z] = nose(s * mix(.38, .985, u), .95); return [x - .01, brow(u) + v * .045, z]; }, 18, 1, [.1, 0, 0]), black);
  }, 1);
  const wind = (u, v) => { const n = u * 2 - 1; return [mix(-2.72, -1.45, v) - .2 * (1 - n * n), mix(2.99, 4.3, v), n * mix(2.05, 1.72, v)]; };
  piece('windshield', 'body', [-1.2, 4.9, 0], .1, g => pane(g, wind, [.04, -.03, 0], .05));
  piece('rglass', 'body', [2.6, 4.4, 0], .12, g => pane(g, (u, v) => { const n = u * 2 - 1; return [mix(2.02, 1.78, v) + .08 * (1 - n * n), mix(3.02, 4.25, v), n * mix(1.8, 1.58, v)]; }, [-.04, 0, 0], .05));
  piece('roof', 'body', [.4, 5.7, 0], .1, g => {
    const P = (u, v) => { const n = v * 2 - 1, q = u * 2 - 1; return [mix(-1.52, 1.82, u) - .12 * (1 - n * n) * (1 - u), 4.33 + .15 * (1 - n ** 4) - .06 * q ** 4, n * (1.84 - .04 * q * q)]; };
    add(g, sheet(P, 16, 26, [0, -.07, 0]), paintC); many(g, brick(2.7, .04, .1), paintC, [-1, -.5, 0, .5, 1].map(z => [.2, 4.48 - .01 * z * z, z]), { hull: false });
    for (const s of [-1, 1]) line(g, [[-1.1, 4.42, s * 1.66], [-1, 4.56, s * 1.66], [1.4, 4.56, s * 1.66], [1.5, 4.42, s * 1.66]], .04, chrome);
  });
  /* ประตู: ผิวนอก กรอบหน้าต่าง แผงใน มือจับ */
  const DOORS = { doorf: { x: [-2.6, -.5], win: [[-2.52, 2.95], [-1.42, 4.2], [-.55, 4.2], [-.55, 2.95]] }, doorr: { x: [-.46, 1.5], win: [[-.41, 2.95], [-.41, 4.2], [1.32, 4.2], [1.45, 2.95]] } };
  const inWin = ([A, B, C, E], s) => (u, v) => { const x = mix(mix(A[0], E[0], u), mix(B[0], C[0], u), v), y = mix(mix(A[1], E[1], u), mix(B[1], C[1], u), v); return [x, y, s * (W(x, y) - .06)]; };
  const doorOff = { doorf: [-.9, 1.9, 3.8], doorr: [1.1, 1.9, 3.8] };
  for (const k in DOORS) {
    const { x: [a, b], win } = DOORS[k];
    piece(k, 'body', doorOff[k], .04, (g, s) => {
      add(g, side(s, a, b, 1.42, 2.95, { nu: 14, nv: 12, th: .09 }), paintC); add(g, side(s, a + .1, b - .1, 1.52, 2.86, { nu: 8, nv: 6, th: .06, inset: .1 }), trim);
      const w = win.map(([x, y]) => [x, y, s * (W(x, y) - .04)]); for (let i = 0; i < 3; i++) bar(g, w[i], w[i + 1], .055, paintC); add(g, ball(.055, 12), paintC, { at: w[1] }); add(g, ball(.055, 12), paintC, { at: w[2] });
      const hx = b - .32; add(g, box(.36, .08, .07), chrome, { at: [hx, 2.68, s * (W(hx, 2.68) + .03)] }); add(g, side(s, a + .03, b - .03, 1.72, 1.82, { nu: 8, nv: 1, th: .05, inset: -.035 }), black);
      add(g, box(.7, .1, .16), black, { at: [(a + b) / 2, 2.45, s * (W(0, 2.4) - .24)] }); add(g, cyl(.24, .05), hole, { at: [(a + b) / 2 - .4, 1.82, s * (W(0, 1.8) - .18)], rot: [H, 0, 0] });
    }, 1);
  }
  piece('glass', 'body', [.1, 2.9, 5.6], .14, (g, s) => { for (const k in DOORS) pane(g, inWin(DOORS[k].win, s), [0, 0, -s * .03], .028); }, 1);
  piece('mirror', 'body', [-2.2, 3.4, 3.2], .02, (g, s) => { add(g, rbox(.22, .4, .5, .08), paintC, { at: [-2.3, 3.18, s * 2.52] }); add(g, box(.03, .32, .42), chrome, { at: [-2.18, 3.18, s * 2.52] }); bar(g, [-2.3, 2.98, s * 2.16], [-2.3, 3.06, s * 2.4], .05, black); }, 1);
  piece('cab', 'body', [.2, 3.3, 0], .2, g => {
    const at = (x, y, s) => [x, y, s * (W(x, y) - .12)];
    for (const s of [-1, 1]) {
      add(g, side(s, y => y < 2.95 ? 1.53 : mix(1.5, 1.38, (y - 2.95) / 1.25), y => y < 2.95 ? 1.99 : mix(1.99, 1.8, (y - 2.95) / 1.3), 1.25, 4.3, { nu: 4, nv: 26, th: .12 }), paintC); add(g, side(s, -2.62, 1.6, 1.22, 1.42, { nu: 10, nv: 2, th: .2 }), paintC);
      bar(g, at(-2.66, 2.95, s), at(-1.46, 4.3, s), .085, paintC); bar(g, at(-1.46, 4.3, s), at(1.76, 4.3, s), .08, paintC); bar(g, at(-.48, 1.4, s), at(-.48, 4.3, s), .085, paintC); bar(g, at(-2.66, 1.4, s), at(-2.66, 2.95, s), .1, paintC);
    }
    for (const x of [-1.46, 1.76]) bar(g, at(x, 4.3, -1), at(x, 4.3, 1), .07, paintC);
    add(g, box(4.6, .08, 4.1), paintIn, { at: [-.34, 1.38, 0] }); add(g, box(.08, 1.5, 4.1), paintIn, { at: [-2.7, 2.2, 0] }); add(g, box(.08, 1.6, 4.1), paintIn, { at: [1.94, 2.18, 0] });
    add(g, new THREE.CylinderGeometry(.5, .5, 4.4, 24, 1, false, 0, Math.PI), paintIn, { at: [-.4, 1.38, 0], rot: [0, 0, H] });
  });
  piece('bed', 'body', [3.6, 1.8, 0], .16, g => {
    for (const s of [-1, 1]) {
      add(g, side(s, 2.06, 6.44, arch(RX, 1.3), 3, { nu: 60, nv: 8, th: .1 }), paintC); add(g, new THREE.TorusGeometry(ARCH + .01, .07, 10, 40, 157 * D), black, { at: [RX, .95, s * (W(RX, 1.7) - .02)], rot: [0, 0, 11.500 * D] });
      add(g, box(4.36, 1.02, .07), paintIn, { at: [4.25, 2.46, s * 1.86] }); add(g, box(4.4, .06, .34), black, { at: [4.25, 3.02, s * 2.05] }); add(g, rbox(2, .45, .34, .12), paintIn, { at: [RX, 2.2, s * 1.68] });
    }
    add(g, box(4.36, .08, 3.8), paintIn, { at: [4.25, 1.96, 0] }); many(g, brick(4.2, .05, .16), paintC, Array.from({ length: 8 }, (_, i) => [4.25, 2.02, -1.26 + i * .36]), { hull: false }); add(g, box(.08, 1.66, 4.1), paintC, { at: [2.1, 2.16, 0] });
  });
  piece('tailgate', 'body', [6, 1, 0], .02, g => { add(g, rbox(3.62, .98, .16, .06), paintC, { at: [6.42, 2.5, 0], rot: [0, H, 0] }); add(g, rbox(2.9, .5, .05, .08), paintIn, { at: [6.52, 2.4, 0], rot: [0, H, 0] }); add(g, box(.06, .13, .55), black, { at: [6.53, 2.82, 0] }); });
  piece('taillight', 'body', [4.7, 1, 1.6], .04, (g, s) => { add(g, box(.24, .8, .32, .05), lamp.tail, { at: [6.42, 2.52, s * 2] }); add(g, box(.05, .18, .24), mat(0xf7f3ea, 'gloss'), { at: [6.54, 2.42, s * 2] }); add(g, box(.05, .16, .24), lamp.amber, { at: [6.54, 2.76, s * 2] }); }, 1);
  piece('rbumper', 'body', [5.6, -.4, 0], 0, g => { add(g, rbox(4.3, .34, .36, .1), chrome, { at: [6.62, 1.56, 0], rot: [0, H, 0] }); add(g, box(.3, .04, 3.2), black, { at: [6.62, 1.75, 0] }); add(g, box(.04, .24, .95), mat(0xf6f4ee, 'paper'), { at: [6.82, 1.56, 0] }); });

  /* ---------- ห้องโดยสาร ---------- */
  const seat = (g, x, z, w) => { add(g, rbox(1, .3, w, .1), cloth, { at: [x, 1.78, z] }); add(g, rbox(.28, 1.25, w * .94, .1), cloth, { at: [x + .52, 2.46, z], rot: [0, 0, -.16] }); add(g, rbox(.12, .9, w * .6, .05), clothD, { at: [x + .37, 2.44, z], rot: [0, 0, -.16] }); add(g, box(.8, .14, w * .8), black, { at: [x, 1.56, z] }); };
  piece('dash', 'cabin', [-1.6, 2.7, 0], .3, g => {
    add(g, slab(poly([[-2.62, 2.25], [-2.2, 2.05], [-1.92, 2.3], [-1.86, 2.72], [-2.05, 2.92], [-2.62, 2.96]]), 3.9, 1.95, .05), dark); add(g, rbox(.06, .42, .8, .02), black, { at: [-1.86, 2.55, 0], rot: [0, 0, .1] }); add(g, box(.03, .3, .66), mat(0x2d6cdf, 'gloss', { emissive: 0x16356f }), { at: [-1.82, 2.55, 0], rot: [0, 0, .1] });
    add(g, rbox(.3, .28, .95, .1), black, { at: [-1.98, 2.98, -1] }); for (const z of [-1.24, -.78]) add(g, cyl(.13, .03), mat(0xf6f4ee, 'gloss'), { at: [-1.82, 2.98, z], rot: [0, 0, H] }); for (const z of [-1.75, 1.75, .62]) add(g, box(.04, .16, .34), hole, { at: [-1.84, 2.66, z] });
  });
  piece('steer', 'cabin', [.3, 2.6, -1.3], .32, g => {
    const q = group(g, { at: [-1.5, 2.72, -1], rot: [0, 0, -.42] }); add(q, new THREE.TorusGeometry(.42, .05, 14, 48), black, { rot: [0, H, 0] }); add(q, cyl(.14, .12), trim, { rot: [0, 0, H] }); for (const a of [0, 2.1, 4.2]) add(q, box(.05, .36, .09), trim, { at: [0, -.2 * Math.cos(a), .2 * Math.sin(a)], rot: [a, 0, 0] }); bar(q, [0, 0, 0], [-.75, 0, 0], .06, steel);
  });
  piece('seatf', 'cabin', [-.2, 1.1, .35], .3, (g, s) => { seat(g, -1, s * .98, 1.1); add(g, rbox(.18, .32, .55, .08), cloth, { at: [-.3, 3.28, s * .98] }); }, 1);
  piece('seatr', 'cabin', [.6, 1.1, 0], .3, g => { seat(g, 1, 0, 3.3); for (const z of [-1, 1]) add(g, rbox(.16, .26, .5, .08), cloth, { at: [1.7, 3.24, z] }); });

  /* ---------- เครื่องยนต์: เพลาข้อเหวี่ยงขนานกับแกน x ---------- */
  const K = .15, LEN = 2, bores = () => [0, 1, 2, 3].map(i => disc(.172, X(i) - EX, 0)), flat = (sh, d, y, m, g) => add(g, slab(sh, d, d / 2, Math.min(.02, d * .2)), m, { at: [EX, y, 0], rot: [-H, 0, 0] });
  piece('cover', 'engine', [0, 3.4, 0], .22, g => { add(g, rbox(LEN, .22, .84, .06), redP, { at: [EX, 2.68, 0] }); add(g, rbox(1.7, .1, .2, .04), redP, { at: [EX, 2.82, 0] }); many(g, cyl(.05, .16), black, [0, 1, 2, 3].map(i => [X(i), 2.9, 0])); add(g, cyl(.09, .1), black, { at: [EX + .75, 2.83, .26] }); bolts(g, [-.9, -.3, .3, .9].flatMap(x => [-.37, .37].map(z => [EX + x, 2.77, z])), .025); });
  piece('cam', 'engine', [0, 2.85, 0], .26, g => { for (const z of [-.2, .2]) { add(g, cyl(.04, LEN + .1), steel, { at: [EX, 2.52, z], rot: [0, 0, H] }); add(g, gear(.17, 24, .06, .05, .012), forged, { at: [EX - LEN / 2 - .08, 2.52, z], rot: [0, H, 0] }); [0, 1, 2, 3].forEach(i => [-.08, .08].forEach(d => { const a = i * 1.57 + (z > 0 ? 1.9 : 0); add(g, slab(poly(Array.from({ length: 20 }, (_, n) => { const t = n / 10 * Math.PI, r = .062 + .045 * Math.max(0, Math.cos(t)) ** 3; return [r * Math.cos(t + a), r * Math.sin(t + a)]; })), .06, .03), brass, { at: [X(i) + d, 2.52, z], rot: [0, H, 0] }); })); } });
  piece('head', 'engine', [0, 2.25, 0], .28, g => {
    add(g, rbox(LEN, .24, .82, .04), alu, { at: [EX, 2.32, 0] }); for (const z of [-.2, .2]) for (let i = 0; i < 4; i++) for (const d of [-.08, .08]) add(g, coil(.045, .13, 4, .011), green, { at: [X(i) + d, 2.42, z] });
    for (const s of [-1, 1]) many(g, cyl(.09, .03), hole, [0, 1, 2, 3].map(i => [X(i), 2.32, s * .41, H]), { hull: false }); many(g, cyl(.035, .14), mat(0xfbf9f4, 'ceramic'), [0, 1, 2, 3].map(i => [X(i), 2.46, 0]));
    many(g, cyl(.05, .1), steel, [0, 1, 2, 3].flatMap(i => [[X(i), 2.18, .08], [X(i), 2.18, -.08]]));
  });
  piece('gasket', 'engine', [0, 1.85, 0], .3, g => flat(holes(rect(LEN, .8, .05), ...bores()), .03, 2.185, copper, g));
  piece('piston', 'engine', [0, 1.15, 0], .32, g => [0, 1, 2, 3].forEach(i => { const up = i % 3 ? -1 : 1, q = group(g, { at: [X(i), CY, 0], rot: [0, H, 0] }); q.scale.setScalar(K); const p = wholePiston(q); p.position.y = 3 + up * .9; const r = makeRod(q); r.position.y = up * .9; r.traverse(o => { o.userData.ink = false; }); }));
  piece('block', 'engine', [0, .35, 0], .34, g => {
    flat(holes(rect(LEN, .8, .06), ...bores()), .62, 1.86, mat(0x76808c, 'cast'), g); add(g, box(LEN, .3, .06), iron, { at: [EX, 1.44, .43] }); add(g, box(LEN, .3, .06), iron, { at: [EX, 1.44, -.43] });
    for (const s of [-1, 1]) { many(g, cyl(.08, .04), brass, [-.6, 0, .6].map(x => [EX + x, 1.86, s * .41, H])); many(g, brick(.05, .5, .05), iron, [-.9, -.3, .3, .9].map(x => [EX + x, 1.84, s * .42])); add(g, box(.3, .16, .34), black, { at: [EX, 1.52, s * .6] }); }
    add(g, cyl(.13, .3), mat(0xf2f2ee, 'paint'), { at: [EX + .55, 1.62, .58], rot: [H, 0, 0] });
  });
  piece('crank', 'engine', [0, -.35, 0], .36, g => { const web = mat(0x9aa3ae, 'brushed'); for (let i = 0; i < 4; i++) { const q = group(g, { at: [X(i), CY, 0], rot: [i % 3 ? Math.PI : 0, H, 0] }); q.scale.setScalar(K); for (const z of [.55, -.29]) add(q, slab(webShape(), .26, z, .04), web); add(q, cyl(.24, .7), steel, { at: [0, .9, 0], rot: [H, 0, 0] }); } many(g, cyl(.06, .17), steel, [-2, -1, 0, 1, 2].map(i => [EX + i * B, CY, 0, 0, 0, H])); bar(g, [EX - 1.25, CY, 0], [EX - .9, CY, 0], .05, steel); add(g, cyl(.13, .05), steel, { at: [EX + 1.02, CY, 0], rot: [0, 0, H] }); });
  piece('pan', 'engine', [0, -.8, 0], .36, g => { add(g, box(LEN, .06, .92), dark, { at: [EX, 1.3, 0] }); add(g, rbox(LEN - .1, .2, .8, .06), dark, { at: [EX, 1.18, 0] }); add(g, rbox(1, .24, .74, .08), dark, { at: [EX + .4, 1.0, 0] }); add(g, cyl(.05, .06), brass, { at: [EX + .4, .87, 0] }); bolts(g, [-.85, -.4, 0, .4, .85].flatMap(x => [-.43, .43].map(z => [EX + x, 1.33, z])), .025); });
  piece('belt', 'engine', [-1.5, 0, 0], .24, g => { const x = EX - 1.18, C = [[CY, 0, .2], [1.95, .62, .1], [2.12, -.1, .16]]; for (const [y, z, r] of C) { add(g, cyl(r, .1), forged, { at: [x, y, z], rot: [0, 0, H] }); add(g, cyl(r * .35, .14), steel, { at: [x, y, z], rot: [0, 0, H] }); } const pts = [[1.3, .02], [1.36, .16], [1.88, .71], [2, .7], [2.28, -.08], [2.2, -.24], [2.05, -.26], [1.5, -.21], [1.34, -.13]].map(([y, z]) => new THREE.Vector3(x, y, z)); add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', .35), 60, .035, 8, true), rubber); });
  piece('alt', 'engine', [-1, .3, 1.6], .22, g => { add(g, cyl(.2, .4), alu, { at: [EX - .9, 1.95, .62], rot: [0, 0, H] }); many(g, brick(.03, .1, .02), hole, around(12, .2, 0).map(([a, b, , ], i) => [EX - .78, 1.95 + a, .62 + b, -i / 6 * Math.PI]), { hull: false }); add(g, cyl(.05, .16), steel, { at: [EX - 1.14, 1.95, .62], rot: [0, 0, H] }); add(g, box(.12, .3, .1), alu, { at: [EX - .8, 1.76, .52] }); });
  piece('starter', 'engine', [.5, -.7, 1.6], .24, g => { add(g, cyl(.13, .5), dark, { at: [EX + .72, 1.4, .62], rot: [0, 0, H] }); add(g, cyl(.08, .34), forged, { at: [EX + .74, 1.6, .66], rot: [0, 0, H] }); add(g, gear(.07, 10, .1, .02, .015), steel, { at: [EX + 1.03, 1.4, .62], rot: [0, H, 0] }); });
  piece('intake', 'engine', [0, 1.7, -2], .22, g => { add(g, cyl(.17, 1.75), alu, { at: [EX, 2.4, -1], rot: [0, 0, H] }); for (let i = 0; i < 4; i++) { line(g, [[X(i), 2.32, -.44], [X(i), 2.4, -.65], [X(i), 2.42, -.95]], .075, alu, 12); add(g, box(.24, .2, .04), forged, { at: [X(i), 2.32, -.44] }); } add(g, cyl(.13, .2), forged, { at: [EX + .98, 2.4, -1], rot: [0, 0, H] }); });
  piece('exman', 'engine', [.2, 1.3, 2.2], .22, g => { for (let i = 0; i < 4; i++) { line(g, [[X(i), 2.32, .44], [mix(X(i), EX + .5, .3), 2.24, .7], [mix(X(i), EX + .5, .8), 1.9, .82], [EX + .55, 1.6, .82]], .065, rust, 16); add(g, box(.22, .2, .04), forged, { at: [X(i), 2.32, .44] }); } add(g, cyl(.12, .3), rust, { at: [EX + .55, 1.5, .82] }); add(g, cyl(.18, .05), forged, { at: [EX + .55, 1.35, .82] }); });
  piece('airbox', 'engine', [1, 2.4, -2.6], .14, g => { add(g, rbox(.85, .3, .8, .08), black, { at: [-3.4, 2.2, -1.55] }); add(g, rbox(.85, .2, .8, .08), trim, { at: [-3.4, 2.46, -1.55] }); add(g, box(.88, .05, .83), yellow, { at: [-3.4, 2.36, -1.55] }); line(g, [[-3.7, 2.48, -1.4], [-3.45, 2.6, -1.15], [-3.15, 2.42, -1]], .1, black, 16); });
  piece('flywheel', 'engine', [1.1, -.1, 0], .32, g => { add(g, gear(.44, 60, .08, .08, .012), mat(0xa2abb6, 'turned'), { at: [EX + 1.1, CY, 0], rot: [0, H, 0] }); bolts(g, around(6, .13).map(([a, b]) => [EX + 1.14, CY + a, b, 0, 0, -H]), .025); });
  piece('clutch', 'engine', [1.9, -.1, 0], .3, g => { add(g, ring(.36, .1, .05), mat(0xb87a45, 'turned'), { at: [EX + 1.2, CY, 0], rot: [0, H, 0] }); add(g, lathe([[.12, .1], [.3, .1], [.4, 0], [.42, -.06], [.36, -.06], [.12, .06]].reverse(), 40), dark, { at: [EX + 1.32, CY, 0], rot: [0, 0, -H] }); many(g, brick(.02, .22, .03), steel, around(12, .2).map(([a, b], i) => [EX + 1.42, CY + a, b, i / 6 * Math.PI]), { hull: false }); });

  /* ---------- ใต้ท้องรถ ---------- */
  piece('gearbox', 'under', [.9, .1, 0], .3, g => { const y = 1.42; add(g, lathe([[0, 0], [.5, 0], [.5, .08], [.42, .3], [.3, .62], [.3, 1.6], [.24, 1.7], [.16, 2.3], [.12, 2.42], [0, 2.42]], 32), alu, { at: [-2.85, y, 0], rot: [0, 0, -H] }); many(g, new THREE.TorusGeometry(.3, .025, 8, 32), alu, [-2, -1.75, -1.5].map(x => [x, y, 0, 0, H]), { hull: false }); add(g, box(.8, .16, .4), alu, { at: [-1.75, y + .28, 0] }); bar(g, [-1.5, y + .3, 0], [-1.35, y + 1.05, 0], .035, steel); add(g, ball(.09), black, { at: [-1.35, y + 1.1, 0] }); add(g, box(.25, .1, 1.1), dark, { at: [-1, y - .3, 0] }); });
  piece('radiator', 'under', [-2.5, .5, 0], .2, g => { add(g, box(.12, .95, 2.2), mat(0x59616d, 'brushed'), { at: [-5.75, 1.9, 0] }); many(g, brick(.02, .02, 2.16), alu, Array.from({ length: 17 }, (_, i) => [-5.82, 1.5 + i * .05, 0]), { hull: false }); for (const y of [1.4, 2.4]) add(g, rbox(.2, .14, 2.3, .05), black, { at: [-5.75, y, 0] }); add(g, cyl(.09, .06), steel, { at: [-5.75, 2.5, .6] }); add(g, ring(.46, .41, .1), black, { at: [-5.6, 1.9, 0], rot: [0, H, 0] }); const f = add(g, fanBlades(.4, 7), mat(0x2b303a, 'plastic', { side: 2 }), { at: [-5.56, 1.9, 0], rot: [0, H, 0] }); f.scale.z = .3; line(g, [[-5.7, 2.36, .7], [-5.4, 2.44, .6], [-5.2, 2.36, .35]], .06, rubber, 14); });
  piece('battery', 'under', [-1.6, 2.6, 2.4], .12, g => { add(g, rbox(.7, .46, .44, .04), black, { at: [-5.05, 2.12, 1.45] }); add(g, rbox(.72, .08, .46, .03), trim, { at: [-5.05, 2.38, 1.45] }); for (const [x, c] of [[-.25, 0xd3261c], [.25, 0x20242c]]) { add(g, cyl(.045, .1), brass, { at: [-5.05 + x, 2.46, 1.45] }); add(g, box(.14, .06, .14), mat(c), { at: [-5.05 + x, 2.47, 1.45] }); } add(g, box(.5, .2, .01), yellow, { at: [-5.05, 2.12, 1.675] }); });
  piece('frame', 'under', [0, -1.2, 0], .3, g => {
    const pr = (x, k) => 1.18 + .42 * Math.max(0, 1 - Math.abs(x - RX) / 1.7) ** .7 + .12 * Math.max(0, 1 - Math.abs(x - FX) / 1.2) + k;
    const xs = Array.from({ length: 41 }, (_, i) => mix(-5.9, 6.3, i / 40)), sh = poly([...xs.map(x => [x, pr(x, .14)]), ...xs.toReversed().map(x => [x, pr(x, -.14)])]);
    for (const z of [-1, 1]) add(g, slab(sh, .2, z + .1, .02), rail); for (const x of [-5.8, -2.6, -.2, 1.7, 4.9, 6.2]) add(g, box(.24, .18, 1.9), rail, { at: [x, pr(x, 0), 0] }); for (const x of [-2.2, .2, 1.7]) for (const s of [-1, 1]) { add(g, box(.24, .12, .6), rail, { at: [x, 1.2, s * 1.35] }); add(g, cyl(.1, .1), rubber, { at: [x, 1.31, s * 1.5] }); }
  });
  piece('prop', 'under', [.4, -.55, 0], .28, g => { const a = [-.35, 1.4, 0], b = [2.95, 1, 0]; bar(g, a, b, .1, steel); for (const p of [a, b]) { add(g, box(.24, .24, .1), forged, { at: p }); add(g, box(.24, .1, .24), forged, { at: p }); } add(g, cyl(.19, .06), forged, { at: [3.08, .98, 0], rot: [0, 0, H] }); add(g, cyl(.13, .3), forged, { at: [-.1, 1.37, 0], rot: [0, 0, H - .12] }); });
  piece('axle', 'under', [1, -1.4, 0], .26, g => { add(g, ball(.42), dark, { at: [RX, .95, 0] }); add(g, cyl(.17, .4), dark, { at: [RX - .42, .96, 0], rot: [0, 0, H] }); add(g, cyl(.36, .1), dark, { at: [RX + .36, .95, 0], rot: [0, 0, H] }); bolts(g, around(8, .3).map(([a, b]) => [RX + .41, .95 + a, b, 0, 0, -H]), .03); for (const s of [-1, 1]) { bar(g, [RX, .95, s * .3], [RX, .95, s * 1.7], .12, dark); add(g, cyl(.52, .26), iron, { at: [RX, .95, s * 1.72], rot: [H, 0, 0] }); many(g, cyl(.035, .16), steel, around(5, .2).map(([a, b]) => [RX + a, .95 + b, s * 1.9, H])); } });
  piece('leaf', 'under', [2.4, -2.4, .5], .24, (g, s) => { for (const [i, h] of [1.6, 1.25, .9, .55].entries()) add(g, slab(poly([...Array.from({ length: 15 }, (_, n) => { const q = n / 7 - 1; return [RX + q * h, .7 - i * .06 + .3 * (q * h / 1.6) ** 2]; }), ...Array.from({ length: 15 }, (_, n) => { const q = 1 - n / 7; return [RX + q * h, .65 - i * .06 + .3 * (q * h / 1.6) ** 2]; })]), .24, s * 1.05 + .12, .008), i % 2 ? forged : iron); for (const x of [-1.6, 1.6]) add(g, ring(.1, .04, .26), forged, { at: [RX + x, 1, s * 1.05] }); for (const x of [-.18, .18]) bar(g, [RX + x, .42, s * 1.05], [RX + x, 1.1, s * 1.05], .03, steel); add(g, box(.5, .06, .32), dark, { at: [RX, .43, s * 1.05] }); }, 1);
  piece('spring', 'under', [-.4, 1.3, 1.3], .22, (g, s) => { const q = group(g, { at: [FX, .85, s * 1.5], rot: [-s * .24, 0, 0] }); add(q, cyl(.09, .7), dark, { at: [0, .35, 0] }); add(q, cyl(.05, .6), steel, { at: [0, .9, 0] }); add(q, coil(.21, .85, 6, .04), yellow, { at: [0, .35, 0] }); add(q, cyl(.24, .05), forged, { at: [0, .33, 0] }); add(q, cyl(.24, .07), black, { at: [0, 1.23, 0] }); add(q, ring(.09, .04, .14), forged, { at: [0, 0, 0] }); }, 1);
  piece('arm', 'under', [-.2, -2, 1.2], .24, (g, s) => { for (const [y, w, h] of [[.68, .62, .09], [1.36, .4, .07]]) { const q = group(g, { at: [FX, y, 0], rot: [H, 0, 0] }); add(q, slab(holes(poly([[-w, s * 1.05], [w, s * 1.05], [.16, s * 1.8], [-.16, s * 1.8]]), poly([[-w * .5, s * 1.18], [w * .5, s * 1.18], [.05, s * 1.5], [-.05, s * 1.5]])), h, h / 2), dark); for (const x of [-w, w]) add(g, cyl(.09, .22), rubber, { at: [FX + x, y, s * 1.05], rot: [0, 0, H] }); add(g, cyl(.09, .16), forged, { at: [FX, y, s * 1.76] }); } bar(g, [FX, .68, s * 1.76], [FX, 1.36, s * 1.76], .1, forged); }, 1);
  piece('disc', 'under', [-.6, -1.2, 2.1], .16, (g, s) => { const q = makeDisc(g, { at: [FX, .95, s * 1.88] }).g; q.scale.setScalar(.21); add(g, cyl(.27, .16), forged, { at: [FX, .95, s * 1.92], rot: [H, 0, 0] }); many(g, cyl(.035, .2), steel, around(5, .18).map(([a, b]) => [FX + a, .95 + b, s * 2, H])); add(g, rbox(.28, .5, .26, .08), redP, { at: [FX + .46, 1.02, s * 1.88] }); }, 1);
  const one = bake(group(car)); { const q = group(one); q.scale.setScalar(.475); makeWheel(q, { w: 1.2 }); more.wheel(q); bake(one); one.removeFromParent(); }   // ล้อทั้งสี่ใช้รูปทรงชุดเดียว
  for (const [k, x, o] of [['wheel', FX, [-1, -1.3, 3.9]], ['wheel', RX, [1, -1.3, 3.9]]]) piece(k, 'under', o, .02, (g, s) => { const q = one.clone(); q.position.set(x, .95, s * 2.02); q.rotation.y = s > 0 ? 0 : Math.PI; g.add(q); return true; }, 1);
  piece('rack', 'under', [-1.6, -1.6, 0], .22, g => { const x = FX - .62; add(g, cyl(.09, 1.7), dark, { at: [x, .95, 0], rot: [H, 0, 0] }); bar(g, [x, .95, -1.7], [x, .95, 1.7], .04, steel); for (const s of [-1, 1]) { add(g, lathe([.09, .13, .09, .13, .08, .12, .07, .1, .06].map((r, i) => [r, i * .04]), 20), rubber, { at: [x, .95, s * .85], rot: [s * H, 0, 0] }); add(g, ball(.09), forged, { at: [x, .95, s * 1.7] }); } add(g, cyl(.11, .24), forged, { at: [x, 1.05, -.6] }); bar(g, [x, 1.1, -.6], [x + .8, 1.75, -.85], .035, steel); });
  piece('tank', 'under', [.4, -2.1, -1.5], .2, g => { add(g, rbox(1.9, .5, .72, .14), mat(0x3a4048, 'plastic'), { at: [1.05, 1, -1.55] }); for (const x of [.55, 1.55]) add(g, box(.1, .54, .76), steel, { at: [x, 1, -1.55] }); add(g, cyl(.16, .06), brass, { at: [1.05, 1.27, -1.55] }); line(g, [[1.9, 1.12, -1.6], [2.2, 1.3, -1.75], [2.4, 1.7, -1.95]], .06, black, 14); });
  piece('exhaust', 'under', [.5, -2.5, .9], .2, g => { line(g, [[-3.6, 1.3, .82], [-3.4, .95, .78], [-2.6, .8, .62], [-.4, .8, .58], [2.2, .72, .55], [3.2, .5, .62], [4.3, .8, .7], [5.9, .95, .8], [6.5, .95, 1.35], [6.75, .92, 1.4]], .075, mat(0xb9b2a6, 'turned'), 90); add(g, lathe([[.08, -.5], [.2, -.32], [.2, .32], [.08, .5]], 28), mat(0xc9b08a, 'turned'), { at: [-1.7, .8, .6], rot: [0, 0, H] }); add(g, rbox(1.3, .34, .5, .15), mat(0xa9aeb5, 'turned'), { at: [5.05, .88, .75] }); add(g, cyl(.18, .05), forged, { at: [-3.6, 1.3, .82] }); });

  ink.later = false;
  // กล่องครอบแต่ละชิ้นขณะประกอบ ใช้คำนวณขนาดภาพให้พอดีจอ
  car.updateMatrixWorld(true);
  for (const p of list) { p.box = new THREE.Box3().setFromObject(p.g); p.pull = new THREE.Vector3(); p.now = new THREE.Vector3(); }
  // แสงไฟฟุ้งและลำแสง ติดไปกับชิ้นโคม
  const at = (id, p, col, k, set) => list.filter(q => q.id === id).forEach(q => { const o = glow(col); o.position.set(p[0], p[1], p[2] * q.s); o.scale.setScalar(k); o.userData.fx = true; o.visible = false; q.g.add(o); set.push(o); });
  const front = [], haz = []; for (const t of [.47, .63]) { const [x, z] = nose(t, .84); at('headlight', [x - .3, 2.27, z], 0xfff3d0, 1.15, front); } at('taillight', [6.7, 2.45, 1.95], 0xff3020, 1.5, front); at('headlight', [-5.75, 2.3, 2.15], 0xffa030, 1.2, haz); at('taillight', [6.7, 2.76, 2], 0xffa030, 1.1, haz); at('mirror', [-2.5, 3.1, 2.55], 0xffa030, .7, haz);
  const E = (m, c, k) => { m.emissive.set(c); m.emissiveIntensity = k; };
  return {
    list,
    paint(c) { paintC.color.set(c); paintIn.color.set(c).multiplyScalar(.62); const k = paintC.color.getHSL({}).l > .8 ? 0x2b303a : 0xe9edf1; lamp.stripe.color.set(k); lamp.words.forEach(m => m.color.set(k)); },
    /** on = ไฟหน้าและไฟท้ายติด, blink = ไฟเลี้ยวติดในจังหวะนี้ */
    lights(on, blink) { front.forEach(o => { o.visible = on; }); haz.forEach(o => { o.visible = blink; }); E(lamp.lens, 0xfff0c8, on ? 1.6 : .12); E(lamp.drl, 0xffffff, on ? 1.3 : .35); E(lamp.tail, 0xff1a10, on ? .9 : .06); E(lamp.drlR, 0xff3a28, on ? 1.4 : .15); E(lamp.amber, 0xff9010, blink ? 1.5 : .08); }
  };
}
