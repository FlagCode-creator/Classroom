import { THREE, D, add, many, group, mat, clear, box, cyl, ball, poly, slab, rbox, rect, ring, coil, lathe, curve, tube, bolts, dots, paint, clamp, mix } from '../kit.js';
import { ds, metals, arc } from './engine-kit.js';
import { makeWheel, makeDisc, around, ease } from './chassis-kit.js';

const H = Math.PI / 2, M = 350, G = 9.81;
const DAMP = { broken: 120, soft: 700, ok: 1900, hard: 5200 }, SPRING = { soft: 15000, ok: 22000, hard: 38000 };
/** ความสูงพื้นถนน (เมตร) ที่ระยะ s เมตร */
export const road = (s, kind) => {
  if (kind === 'wave') return .03 * Math.sin(s / 7 * 2 * Math.PI);
  const q = ((s % 24) + 24) % 24; return kind === 'bump' && q < 1.2 ? .08 * Math.sin(q / 1.2 * Math.PI) ** 2 : 0;
};
const mass = st => M + st.load * 80;
/** ค่าของระบบ: f = ความถี่ธรรมชาติ (เฮิรตซ์), z = อัตราส่วนการหน่วง, sag = ระยะยุบจากน้ำหนัก (เมตร) */
export function tune(st) { const m = mass(st), k = SPRING[st.spring], c = DAMP[st.damper]; return { m, k, c, f: Math.sqrt(k / m) / 2 / Math.PI, z: c / 2 / Math.sqrt(k * m), sag: m * G / k }; }
/** เดินเวลา: st.y = ตัวถังสูงจากจุดสมดุล (เมตร), st.vy = ความเร็วขึ้นลง, st.s = ระยะทาง */
export function go(st, dt) {
  const { m, k, c } = tune(st), v = st.speed / 3.6, n = Math.ceil(dt / .002), h = dt / n;
  for (let i = 0; i < n; i++) {
    const r0 = road(st.s, st.road); st.s += v * h; const r = road(st.s, st.road), vr = (r - r0) / h;
    st.acc = (-k * (st.y - r) - c * (st.vy - vr)) / m; st.vy += st.acc * h; st.y = clamp(st.y + st.vy * h, -.16, .2);
  }
}
const FEEL = st => { const z = tune(st).z; return z < .1 ? ['เด้งไม่หยุด', 'โช้คเสีย ยางลอยจากพื้นเป็นช่วง'] : z < .22 ? ['นุ่มแต่โยน', 'เด้งหลายครั้งกว่าจะนิ่ง'] : z < .6 ? ['พอดี', 'เด้งขึ้นลงแล้วนิ่งเร็ว'] : ['แข็ง', 'กระแทกถึงผู้โดยสาร']; };

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu, cut, hole } = metals(), U = 6.4, SX = 1.55, R = 2.1;   // U = หน่วยภาพต่อเมตรแนวตั้ง, SX = แนวนอน
  // ถนนเปลี่ยนรูปตามระยะทาง
  const N = 150, W0 = -7.5, W1 = 7.5, pos = new Float32Array((N + 1) * 4 * 3), ix = []; for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 4; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); rg.setIndex(ix); const rm = add(root, rg, mat(0x565d67, 'rubber', { side: THREE.DoubleSide }), { hull: false, part: 'road' }); rm.frustumCulled = false; rm.castShadow = false;
  const dash = many(root, box(.9, .03, .16), mat(0xffffff), Array.from({ length: 8 }, () => [0, 0, 0]), { hull: false, shadow: false, part: 'road' }), q = new THREE.Object3D(); dash.frustumCulled = false; dash.castShadow = false;
  const shape = s => (road(s, st.road) * U);
  // ล้อ ดุม และแกนยึดโช้คด้านล่าง
  const arm = group(root, { part: 'arm' }), un = group(root); const w = makeWheel(un, { R, r: 1.36, w: 1.3, at: [0, R, -2.1] });
  add(arm, slab(poly([[-6, -.28], [-6, .28], [-3, .3], [.5, .42], [.5, -.42], [-3, -.4]]), .5, .25), mat(0x4b5563, 'powder')); add(arm, slab(poly([[-5.2, -.12], [-3, -.18], [-.6, -.2], [-.6, .2], [-3, .1], [-5.2, .12]]), .06, .29), hole, { hull: false }); add(arm, cyl(.42, 1), mat(0x4b5563, 'powder'), { at: [-6, 0, 0], rot: [H, 0, 0] }); add(arm, cyl(.27, 1.06), rubber, { at: [-6, 0, 0], rot: [H, 0, 0], part: 'bush' }); add(arm, cyl(.13, 1.2), steel, { at: [-6, 0, 0], rot: [H, 0, 0], part: 'bush' });
  add(un, cyl(.34, 1.7), forged, { at: [0, R, -.75], rot: [H, 0, 0], part: 'arm' }); add(un, cyl(.42, .5), forged, { at: [0, R, .1], rot: [H, 0, 0], part: 'arm' }); bolts(un, [[0, R, .36, H]], .2, { part: 'arm' });
  // กระบอกโช้คผ่าครึ่ง
  const lo = group(un, { at: [0, R + .55, .1] }), L = 3.6, shell = (r, c, h, y, p, f = 'paint') => { add(lo, cyl(r, h, r, 40, true, H, Math.PI), ds(c, f), { at: [0, y + h / 2, 0], part: p }); };
  add(lo, ring(.3, .13, .5), forged, { at: [0, -.12, 0], part: 'tube' }); add(lo, cyl(.13, .7), steel, { at: [0, -.12, 0], rot: [H, 0, 0], part: 'tube' }); shell(.72, 0x2f6fb8, L, .2, 'tube'); shell(.52, 0xc3cad1, L - .35, .42, 'inner', 'turned'); for (const s of [-1, 1]) { add(lo, box(.07, L, .05), cut, { at: [s * .7, L / 2 + .2, 0], part: 'tube' }); add(lo, box(.05, L - .35, .05), cut, { at: [s * .52, L / 2 + .25, 0], part: 'inner' }); }
  add(lo, cyl(.72, .16, .72, 40, false, H, Math.PI), mat(0x2f6fb8, 'paint'), { at: [0, .22, 0], part: 'tube' });
  const amber = clear(0xe09a2a, .7, { roughness: .08 }), low = add(lo, cyl(.5, 1, .5, 36, false, H, Math.PI), amber, { part: 'oil' }), upp = add(lo, cyl(.5, 1, .5, 36, false, H, Math.PI), clear(0xf0b850, .6, { roughness: .08 }), { part: 'oil' }); add(lo, cyl(.7, 1.9, .7, 36, true, H, Math.PI), clear(0xe09a2a, .8, { side: THREE.DoubleSide }), { at: [0, 1.25, .015], part: 'oil' });
  const bv = group(lo, { at: [0, .5, 0], part: 'basevalve' }); add(bv, cyl(.49, .18), brass); many(bv, cyl(.06, .2), hole, around(6, .3).map(([x, y]) => [x, .005, y]), { hull: false }); add(lo, lathe([[.13, 0], [.72, 0], [.72, .2], [.5, .3], [.13, .3]]), black, { at: [0, L + .1, 0], part: 'oilseal' }); add(lo, cyl(.2, .16), rubber, { at: [0, L + .42, 0], part: 'oilseal' });
  add(lo, lathe([[.72, 0], [1.35, 0], [1.45, .12], [1.4, .16], [1.3, .08], [.72, .08]]), mat(0x3a4049, 'powder'), { at: [0, 1.5, 0], part: 'seat' });
  const spr = add(root, coil(1.12, 4.18, 5, .14), mat(0xd8402c, 'paint'), { part: 'spring' });
  // ก้านและลูกสูบโช้ค ติดกับตัวถัง
  const TOP = R + .55 + 6.1, bd = group(root), rd = group(bd, { at: [0, TOP, .1] }); add(rd, cyl(.12, 4), mat(0xeef1f4, 'steel'), { at: [0, -2, 0], part: 'rod' });
  const pt = group(rd, { at: [0, -4, 0], part: 'piston' }); add(pt, cyl(.49, .3), mat(0xc3cad1, 'steel')); add(pt, cyl(.495, .09), mat(0x24262b), { hull: false }); many(pt, cyl(.065, .32), hole, around(6, .31).map(([x, y]) => [x, 0, y]), { hull: false }); add(pt, cyl(.42, .04), brass, { at: [0, .2, 0] }); add(pt, cyl(.42, .04), brass, { at: [0, -.2, 0] }); bolts(pt, [[0, -.22, 0, Math.PI]], .13); add(rd, lathe([[.13, 0], [.3, 0], [.36, .12], [.3, .24], [.38, .36], [.3, .48], [.34, .62], [.13, .62]]), mat(0xf0c02e, 'rubber'), { at: [0, -1.05, 0], part: 'bump' });
  add(rd, lathe([[.14, -.3], [1.35, -.3], [1.42, -.16], [1.3, -.1], [.9, .05], [.9, .4], [.14, .4]]), mat(0x3a4049, 'powder'), { part: 'mount' }); add(rd, cyl(.75, .3), rubber, { at: [0, .5, 0], part: 'mount' }); bolts(rd, [[0, .64, 0]], .2, { part: 'mount' });
  // ตัวถัง: แก้มรถและคานรับโช้ค
  const shell2 = mat(0x2f8f7a, 'paint'), arch = arc(2.75, 180, 0, 30).map(([x, y]) => [x, y + R]), car = group(bd, { part: 'body' });
  const nose = curve([[6.5, 1.7, 0], [6.95, 2.3, 0], [7, 3.1, 0], [6.75, 4, 0], [6, 4.7, 0], [4.4, 5.25, 0], [2, 5.65, 0], [-1.2, 6, 0]]).getPoints(40).map(p => [p.x, p.y]);
  add(car, slab(poly([[-7.6, 1.5], [-2.75, 1.5], ...arch, [2.75, 1.5], ...nose, [-3.6, 8], [-7.6, 8.3]]), .9, -3), shell2); add(car, new THREE.TorusGeometry(2.78, .1, 10, 40, Math.PI), black, { at: [0, R, -3] });
  add(car, slab(poly([[-7.5, 6.15], [-2.3, 6.15], [-3.75, 7.75], [-7.5, 8.05]]), .06, -2.96), mat(0x1c2a36, 'gloss')); add(car, slab(poly([[-7.5, 6.05], [-1.6, 6.05], [-1.6, 6.14], [-7.5, 6.14]]), .08, -2.95), steel, { hull: false });   // กระจกและคิ้ว
  add(car, slab(poly([[4.7, 4.55], [6.35, 3.55], [6.6, 3.75], [6.5, 4.15], [5.9, 4.6], [4.9, 4.95]]), .12, -2.93), black); add(car, slab(poly([[5, 4.55], [6.25, 3.78], [6.42, 3.9], [6.3, 4.15], [5.8, 4.5], [5.05, 4.78]]), .06, -2.88), mat(0xfff6dc, 'gloss', { emissive: 0x5a4a20 })); add(car, cyl(.24, .05), steel, { at: [5.75, 4.32, -2.86], rot: [H, 0, 0] });   // ไฟหน้า
  add(car, slab(poly([[2.95, 1.35], [6.45, 1.35], [7.1, 1.75], [7.15, 2.5], [6.9, 2.6], [3.2, 2.35]]), 1, -2.92), mat(0x2b3038, 'plastic')); add(car, cyl(.2, .06), mat(0xfff6dc, 'gloss'), { at: [6.2, 1.95, -2.9], rot: [H, 0, 0] }); add(car, slab(rect(.55, .18, .08, 3.35, 4.35), .06, -2.94), mat(0xf08a24, 'gloss'));   // กันชน ไฟตัดหมอก ไฟเลี้ยว
  for (const [x, y, w0, h0] of [[-3.15, 3.8, .04, 4.4], [2.2, 5.1, 3.6, .04]]) add(car, box(w0, h0, .03), mat(0x17584a), { at: [x, y, -2.985], rot: [0, 0, x > 0 ? -.12 : 0], hull: false }); add(car, slab(rect(.95, .2, .09, -4, 5.35), .14, -2.88), steel); add(car, box(4.4, .12, .06), mat(0x24705f, 'paint'), { at: [-5.4, 3.3, -2.97], hull: false });   // รอยต่อประตู มือจับ
  add(bd, box(2.6, .3, 4.2), mat(0x56616e, 'powder'), { at: [0, TOP + .85, -1.6], part: 'frame' }); add(bd, slab(poly([[-7, 0], [2.4, 0], [2.4, .6], [-7, .6]]), .8, -2.2), mat(0x56616e, 'powder'), { at: [0, TOP - .3, 0], part: 'frame' }); add(bd, slab(poly([[-6.5, 1.8], [-5.5, 1.8], [-5.3, 8.4], [-6.7, 8.4]]), .7, -.62), mat(0x56616e, 'powder'), { part: 'frame' });
  const bags = [0, 1, 2, 3].map(i => add(bd, rbox(1.25, .8, 1.3, .25), mat(i % 2 ? 0xc9a56b : 0xb8915a, 'paper'), { at: [-.7 + (i % 2) * 1.4, TOP + 1.42 + (i >> 1) * .82, -1.2], part: 'load' }));
  // กราฟการเคลื่อนที่
  const hist = [], gx = group(root, { at: [10.8, 5.6, -1], part: 'graph' }), chart = paint(900, 640, (g, w0, h0) => {
    g.fillStyle = '#16222e'; g.fillRect(0, 0, w0, h0); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * h0 / 6); g.lineTo(w0, i * h0 / 6); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.moveTo(0, h0 / 2 + 40); g.lineTo(w0, h0 / 2 + 40); g.stroke();
    for (const [k, c, lw] of [[1, '#9aa7b4', 7], [0, '#ffb33a', 10]]) { g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); hist.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](w0 - (hist.length - 1 - i) * w0 / 160, h0 / 2 + 40 - p[k] * 1750)); g.stroke(); }
    g.font = '600 40px "IBM Plex Sans Thai", sans-serif'; g.fillStyle = '#ffb33a'; g.fillText('ตัวถัง', 34, 62); g.fillStyle = '#c3ccd6'; g.fillText('พื้นถนน', 170, 62);
  }); add(gx, rbox(5.5, 4, .24, .16), black); add(gx, new THREE.PlaneGeometry(5.2, 3.7), new THREE.MeshBasicMaterial({ map: chart.tex, toneMapped: false }), { at: [0, 0, .13], hull: false }); add(gx, cyl(.1, 4), steel, { at: [0, -3.6, -.1] }); add(gx, rbox(2.6, .16, 1.6, .07), black, { at: [0, -5.6, 0] });
  const oil = dots(root, 24, .06, 0xb86a00), heat = new THREE.Color(); let tick = 0, spin = 0, fl = 0, y = 0, load = st.load, stiff = 1, first = true;
  return {
    update(dt) {
      const run = st.playing ? dt : 0, t = tune(st), r = road(st.s, st.road); load = ease(load, st.load, dt); spin += run * st.speed / 3.6 * .5 * 1.55 / R * 1.2;
      const wy = r * U, sag = -(t.sag - M * G / SPRING.ok) * U * .8; y = ease(y, sag, dt); const by = st.y * U + y, d = by - wy;
      un.position.y = wy; w.rotation.z = -spin; bd.position.y = by; arm.position.set(0, R + wy, .75); arm.rotation.z = Math.atan2(wy - by, 6) * .9;
      const y0 = R + .55 + 1.62 + wy, y1 = TOP - .3 + by; spr.position.set(0, y0, .1); spr.scale.y = (y1 - y0) / 4.18; stiff = ease(stiff, { soft: .8, ok: 1, hard: 1.25 }[st.spring], dt); spr.scale.x = spr.scale.z = mix(1, stiff, .3);
      const p = 6.1 - 4 + d, pb = .6, pe = L + .08; low.scale.y = Math.max(p - .15 - pb, .02); low.position.y = (p - .15 + pb) / 2; upp.scale.y = Math.max(pe - p - .15, .02); upp.position.y = (pe + p + .15) / 2;
      const rel = st.vy - (road(st.s + .02, st.road) - road(st.s - .02, st.road)) / .04 * st.speed / 3.6; fl += run * clamp(rel, -1.5, 1.5) * 1.6; oil.set(i => { const a = i % 6 / 3 * Math.PI, u = (((i / 24 * 4 - fl) % 1) + 1) % 1, z = .31 * Math.sin(a); return [.31 * Math.cos(a) * (1 + Math.abs(u - .5) * .5), R + .55 + wy + p + (u - .5) * 1.7, .1 + z, z > -.1 && Math.abs(rel) > .02 ? 1 : 0]; });
      bags.forEach((b, i) => { b.visible = st.load > i; });
      if (run || first) { const a = rg.attributes.position.array; for (let i = 0; i <= N; i++) { const x = mix(W0, W1, i / N), h = shape(st.s + x / SX), k = i * 12; [[h - .9, .35], [h, .35], [h, -4.2], [h - .9, -4.2]].forEach(([yy, z], j) => { a[k + j * 3] = x; a[k + j * 3 + 1] = yy; a[k + j * 3 + 2] = z; }); } rg.attributes.position.needsUpdate = true; rg.computeVertexNormals();
        for (let i = 0; i < 8; i++) { const x = ((i * 2 - st.s * SX) % 16 + 16) % 16 - 8; q.position.set(x, shape(st.s + x / SX) + .02, -.35); q.scale.setScalar(Math.abs(x) < 7 ? 1 : .001); q.updateMatrix(); dash.setMatrixAt(i, q.matrix); } dash.instanceMatrix.needsUpdate = true; }
      if (run && ++tick % 2 === 0) { hist.push([st.y, r]); if (hist.length > 160) hist.shift(); if (tick % 4 === 0) chart.redraw(); } first = false;
    }
  };
}

const N0 = { damper: 'ok', spring: 'ok', load: 0, road: 'bump', speed: 40 };
export default {
  id: 'spring-damper', title: 'สปริงและโช้คอัพ', en: 'Spring and shock absorber',
  view: { from: [6, 8, 32], at: [2.7, 4.75, -.8], size: [21.4, 12.6], turn: 55 },
  state: { ...N0, y: 0, vy: 0, s: -6, acc: 0 },
  build,
  tick(st, dt) { if (st.playing) go(st, dt * .5); },
  live: st => { const f = FEEL(st); return `<b>${f[0]}</b><span>${f[1]}</span>`; },
  parts: [
    { id: 'spring', key: 1, name: 'สปริงขด', en: 'Coil spring', at: [-1.1, 6.6, .3], text: 'รับน้ำหนักรถและดูดแรงกระแทก แต่หยุดตัวเองไม่ได้ ถูกกดแล้วจะเด้งไปเรื่อย ๆ' },
    { id: 'tube', key: 1, name: 'กระบอกโช้คอัพ', en: 'Outer tube', at: [-.7, .8, .1], text: 'กระบอกนอกเก็บน้ำมันสำรอง มีคราบน้ำมันเยิ้มแปลว่าซีลรั่ว' },
    { id: 'inner', name: 'กระบอกใน', en: 'Working cylinder', text: 'ลูกสูบเลื่อนในกระบอกนี้ ผิวเรียบมาก บุบแล้วลูกสูบติด' },
    { id: 'piston', key: 1, name: 'ลูกสูบมีรูน้ำมัน', short: 'ลูกสูบโช้ค', en: 'Piston with orifices', at: [.3, 0, .4], text: 'น้ำมันต้องไหลผ่านรูเล็ก จึงต้านการเคลื่อนที่ แผ่นวาล์วบางคุมความหนืดขาขึ้นและขาลง' },
    { id: 'oil', key: 1, name: 'น้ำมันโช้คอัพ', en: 'Damper oil', at: [.25, 0, .1], text: 'เปลี่ยนพลังงานการเด้งเป็นความร้อน โช้คทำงานหนักจึงร้อนจนจับไม่ได้' },
    { id: 'basevalve', name: 'วาล์วก้นกระบอก', en: 'Base valve', text: 'คุมน้ำมันที่ก้านแทนที่ให้ไหลไปกระบอกนอก' },
    { id: 'rod', key: 1, name: 'แกนโช้คอัพ', en: 'Piston rod', at: [.1, -1.35, .1], text: 'ชุบโครเมียมเงา ห้ามใช้คีมจับ เป็นรอยแล้วซีลขาด' },
    { id: 'oilseal', name: 'ซีลน้ำมัน', en: 'Rod seal', text: 'กันน้ำมันออกและฝุ่นเข้า' },
    { id: 'bump', key: 1, name: 'ยางกันกระแทก', en: 'Bump stop', at: [.35, .3, .1], text: 'รับแรงช่วงยุบสุด ไม่ให้เหล็กชนเหล็ก' },
    { id: 'mount', key: 1, name: 'เบ้าโช้คบน', en: 'Top mount', at: [1, .3, .4], text: 'ยางรองลดเสียงและแรงสั่นที่เข้าห้องโดยสาร' },
    { id: 'seat', name: 'จานรองสปริง', en: 'Spring seat', text: 'ยึดปลายสปริงด้านล่างติดกับกระบอกโช้ค' },
    { id: 'arm', key: 1, name: 'แขนยึดล้อ', en: 'Trailing arm', at: [-3.6, .1, .3], text: 'ให้ล้อขยับขึ้นลงได้แต่ไม่เลื่อนหน้าหลัง' },
    { id: 'bush', name: 'บูชยาง', en: 'Rubber bush', text: 'จุดหมุนของแขนยึดล้อ แตกแล้วมีเสียงเอี๊ยดและล้อไม่ตรง' },
    { id: 'wheel', key: 1, still: 1, name: 'ล้อ', en: 'Wheel', at: [1, -.6, .6], text: 'ต้องแนบถนนตลอด ถ้าล้อลอย จะเบรกและเลี้ยวไม่ได้' },
    { id: 'tyre', name: 'ยาง', en: 'Tyre', text: 'ด่านแรกที่รับแรงกระแทก โช้คเสียแล้วยางสึกเป็นบั้ง' },
    { id: 'disc', name: 'จานเบรก', en: 'Brake disc', text: 'อยู่ด้านในล้อ เป็นน้ำหนักใต้สปริงเช่นเดียวกับล้อ' },
    { id: 'body', key: 1, name: 'ตัวถังรถ', en: 'Car body', at: [4.4, 3, -2.9], text: 'น้ำหนักเหนือสปริง คือส่วนที่เราอยากให้นิ่ง' },
    { id: 'frame', name: 'โครงรถ', en: 'Frame', text: 'รับแรงจากเบ้าโช้คและแขนยึดล้อ' },
    { id: 'load', name: 'สัมภาระ', en: 'Load', text: 'ถุงละ 80 กิโลกรัม เพิ่มแล้วสปริงยุบมากขึ้นและเด้งช้าลง' },
    { id: 'road', name: 'พื้นถนน', en: 'Road', text: 'เลือกลูกระนาดหรือถนนเป็นคลื่นได้' },
    { id: 'graph', key: 1, name: 'กราฟการเด้ง', en: 'Motion graph', at: [-1, 1.95, .2], text: 'เส้นสีส้มคือตัวถัง เส้นสีเทาคือพื้นถนน เส้นสีส้มยิ่งเรียบและนิ่งเร็วยิ่งดี' }
  ],
  overview: `<p class="lead">สปริงรับแรงกระแทก โช้คอัพหยุดการเด้ง สองตัวนี้ทำงานคู่กัน ขาดตัวใดตัวหนึ่งไม่ได้</p>
  <h3>ใครทำหน้าที่อะไร</h3><table><thead><tr><th>ชิ้น</th><th>หน้าที่</th><th>ถ้าไม่มี</th></tr></thead><tbody><tr><td>สปริง</td><td>รับน้ำหนัก ยุบตามพื้น</td><td>กระแทกเต็มแรง</td></tr><tr><td>โช้คอัพ</td><td>ดูดพลังงานการเด้ง</td><td>เด้งไม่หยุด ยางลอย</td></tr></tbody></table>
  <h3>โช้คอัพทำงานอย่างไร</h3><p>ลูกสูบถูกดึงและดันในน้ำมัน น้ำมันไหลผ่านรูเล็กได้ช้า จึงเกิดแรงต้าน พลังงานกลายเป็นความร้อน</p>
  <h3>ทดสอบเบื้องต้น</h3><p>กดมุมรถแรง ๆ แล้วปล่อย ควรเด้งกลับแล้วนิ่ง ถ้าเด้งเกิน 2 ครั้งให้ตรวจโช้ค</p>
  <div class="danger"><b>อันตราย สปริงที่ถูกกด</b> เก็บแรงหลายร้อยกิโลกรัม ห้ามคลายน็อตหัวแกนโช้คโดยไม่ใช้เครื่องรัดสปริง สปริงที่ดีดออกมาทำให้เสียชีวิตได้ ห้ามเจาะหรือเผาโช้คแก๊ส ให้ครูช่างคุมทุกครั้ง</div>`,
  steps: [
    { title: 'ล้อขึ้นลูกระนาด', text: 'ล้อถูกดันขึ้น สปริงยุบ ตัวถังจึงไม่ถูกกระแทกทั้งแรง', set: { ...N0 }, focus: 'spring' },
    { title: 'สปริงดันกลับ', text: 'สปริงคืนพลังงานเกือบทั้งหมด ถ้าปล่อยไว้ตัวถังจะเด้งขึ้นลงต่อ', set: { ...N0 }, focus: 'body' },
    { title: 'น้ำมันไหลผ่านรูลูกสูบ', text: 'ยิ่งเด้งเร็วยิ่งต้านมาก ดูจุดน้ำมันวิ่งผ่านลูกสูบ', set: { ...N0 }, focus: 'piston' },
    { title: 'นิ่งในหนึ่งถึงสองจังหวะ', text: 'พลังงานกลายเป็นความร้อน เส้นสีส้มในกราฟกลับมาราบ', set: { ...N0 }, focus: 'graph' },
    { title: 'โช้คเสีย', text: 'เหลือแต่สปริง ตัวถังเด้งต่อเนื่อง ยางเกาะถนนไม่สม่ำเสมอ ระยะเบรกยาวขึ้น', set: { ...N0, damper: 'broken' }, focus: 'oil' }
  ],
  controls: [
    { type: 'seg', key: 'damper', label: 'โช้คอัพ', options: [['broken', 'เสีย'], ['soft', 'อ่อน'], ['ok', 'พอดี'], ['hard', 'แข็งมาก']] },
    { type: 'seg', key: 'spring', label: 'สปริง', options: [['soft', 'อ่อน'], ['ok', 'มาตรฐาน'], ['hard', 'แข็ง']] },
    { type: 'seg', key: 'road', label: 'พื้นถนน', options: [['bump', 'ลูกระนาด'], ['wave', 'เป็นคลื่น'], ['flat', 'เรียบ']] },
    { type: 'range', key: 'speed', label: 'ความเร็ว', min: 10, max: 80, step: 5, fmt: v => v + ' กม./ชม.' },
    { type: 'range', key: 'load', label: 'น้ำหนักบรรทุก', min: 0, max: 4, step: 1, fmt: v => v * 80 + ' กก.' }
  ],
  readout: st => {
    const t = tune(st), f = FEEL(st), wave = st.road === 'wave' ? st.speed / 3.6 / 7 : 0, near = wave && Math.abs(wave / t.f - 1) < .22;
    return { big: f, rows: [['เด้งตามธรรมชาติ', t.f.toFixed(2) + ' ครั้ง/วินาที'], ['อัตราส่วนการหน่วง', t.z.toFixed(2)], ['สปริงยุบจากน้ำหนัก', (t.sag * 100).toFixed(0) + ' ซม.'], ['น้ำหนักบนล้อนี้', t.m + ' กก.']],
      note: near ? '<b>จังหวะถนนตรงกับจังหวะเด้งของรถ</b> ตัวถังโยนแรงขึ้นเรื่อย ๆ เรียกว่าการสั่นพ้อง ลดหรือเพิ่มความเร็วแล้วจะหาย' : st.damper === 'broken' ? '<b>โช้คอัพหมดสภาพ</b> เปลี่ยนเป็นคู่ซ้ายขวา รถยังวิ่งได้แต่เบรกและเข้าโค้งอันตราย' : 'อัตราส่วนการหน่วงราว 0.25–0.4 เหมาะกับรถเก๋ง ภาพช้ากว่าของจริง 2 เท่า ตัวเลขเป็นค่าตัวอย่าง', warn: near || st.damper === 'broken' };
  },
  quiz: [
    { q: 'หน้าที่หลักของโช้คอัพคืออะไร', c: ['รับน้ำหนักรถ', 'หยุดการเด้งของสปริง', 'หมุนล้อ', 'เก็บน้ำมันเครื่อง'], a: 1, why: 'น้ำหนักเป็นหน้าที่ของสปริง โช้คดูดพลังงานการเด้ง' },
    { q: 'พลังงานจากการเด้งหายไปไหน', c: ['กลายเป็นความร้อนในน้ำมัน', 'กลับไปที่เครื่องยนต์', 'หายไปเฉย ๆ', 'กลายเป็นไฟฟ้า'], a: 0, why: 'น้ำมันถูกบีบผ่านรูเล็ก เกิดความร้อน' },
    { q: 'กดมุมรถแล้วปล่อย รถเด้ง 4–5 ครั้ง แปลว่าอะไร', c: ['โช้คอัพเสื่อม', 'สปริงใหม่', 'ปกติ', 'ลมยางพอดี'], a: 0, why: 'โช้คที่ดีจะทำให้นิ่งภายใน 1–2 จังหวะ' },
    { q: 'ทำไมต้องใช้เครื่องรัดสปริงก่อนถอดน็อตหัวโช้ค', c: ['กันสีถลอก', 'สปริงถูกกดอยู่ ปล่อยทันทีจะดีดแรงมาก', 'ให้ถอดเร็วขึ้น', 'ไม่จำเป็น'], a: 1, why: 'แรงที่เก็บอยู่ในสปริงทำให้บาดเจ็บสาหัสได้' },
    { q: 'บรรทุกหนักขึ้น รถจะเด้งอย่างไร', c: ['เร็วขึ้น', 'ช้าลง และสปริงยุบมากขึ้น', 'ไม่เปลี่ยน', 'หยุดเด้ง'], a: 1, why: 'มวลมากขึ้นแต่สปริงเท่าเดิม ความถี่จึงต่ำลง' }
  ]
};
