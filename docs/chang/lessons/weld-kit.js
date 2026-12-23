/* ของที่บทช่างเชื่อมใช้ร่วมกัน: แบบจำลองแนวเชื่อม เครื่องเชื่อม คีมจับลวด ประกายอาร์ก ผิวแนวเชื่อม
   ค่ากระแสและเกณฑ์ทั้งหมดเป็นค่าตัวอย่างสำหรับสอน ใช้งานจริงดูข้างกล่องลวดและให้ครูช่างเชื่อมตรวจ */
import { THREE, add, many, group, mat, box, cyl, ball, lathe, rbox, slab, rect, dots, glow, clamp } from '../kit.js';
import { wire, tile } from './elec-kit.js';

/* ---------- แบบจำลองแนวเชื่อม SMAW อย่างง่าย ---------- */
/** ขนาดลวด E6013 (มม.) → ช่วงกระแสตัวอย่าง (A) */
export const RODS = { 2.6: [60, 90], 3.2: [90, 130], 4: [130, 180] };
export const mid = d => (RODS[d][0] + RODS[d][1]) / 2;
export const FAULT = {
  stick: ['ลวดติดชิ้นงาน', 'ยกหัวขึ้นอีกนิด หรือเพิ่มกระแส'], out: ['อาร์กดับ', 'ลดระยะอาร์กให้ใกล้ขนาดลวด'], hole: ['ทะลุ', 'ลดกระแส หรือเดินเร็วขึ้น'],
  pore: ['รูพรุน', 'ลดระยะอาร์ก แก๊สจะคลุมบ่อหลอมทัน'], under: ['กัดขอบ', 'ลดกระแส หรือเดินช้าลง'], shallow: ['ซึมลึกไม่พอ', 'เพิ่มกระแส หรือเดินช้าลง'],
  lap: ['แนวนูนและเกย', 'เดินเร็วขึ้น'], spat: ['สะเก็ดมาก', 'ลดระยะอาร์กหรือกระแส'], slag: ['เสี่ยงสแลกฝังใน', 'เอียงลวด 5–20° ให้อาร์กดันสแลกไปข้างหลัง']
};
/** แนวเชื่อมจากค่าที่ตั้ง: a กระแส A, d ลวด มม., gap ระยะอาร์ก มม., v ความเร็ว มม./นาที, tilt มุมเอียง °, t ความหนา มม.
    คืน กว้าง สูง ซึมลึก (มม.) แรงดัน ความร้อน (kJ/มม.) และรายการข้อบกพร่อง
    ponytail: สูตรประมาณให้แนวโน้มถูกทิศ ไม่ใช่ผลทดสอบจริง ถ้ามีข้อมูลจากโรงฝึกให้ปรับตัวคูณตรงนี้ */
export function weld({ a, d, gap, v, tilt, t }) {
  const q = a / mid(d), u = 20 + .04 * a + 2.2 * (gap - d), bad = [];
  if (gap < .8 || q < .6 && gap < 2) return { u: 5, w: 0, h: 0, p: 0, heat: 0, bad: ['stick'], lit: false };
  if (gap > 2.6 * d) return { u: 70, w: 0, h: 0, p: 0, heat: 0, bad: ['out'], lit: false };
  const long = gap / d, s = 150 / v, heat = .8 * u * a * 60 / v / 1000, k = (d / 3.2) ** .25;
  const w = 3.1 * d * q ** .9 * s ** .4 * (1 + .18 * Math.max(0, long - 1)) / k, h = 1.5 * 21 * a / v / 1.0 / w, p = .62 * d * q ** 1.2 * s ** .3 / Math.max(.8, long) ** .35 * (tilt > 35 || tilt < 0 ? .75 : 1);
  if (heat / t > .32) bad.push('hole');
  if (long > 1.6) bad.push('pore');
  if (q > 1.22 || v > 240) bad.push('under');
  if (q < .8 || v > 260 || p < d * .4) bad.push('shallow');
  if (v < 95) bad.push('lap');
  if (long > 1.6 || q > 1.3) bad.push('spat');
  if (tilt < 0 || tilt > 35) bad.push('slag');
  return { u, w, h, p, heat, bad, lit: true };
}
/** คะแนน 0–100 ของช่องที่เดินแล้ว: ส่วนที่ไม่มีข้อบกพร่อง */
export const grade = cells => { const c = cells.filter(Boolean); return c.length ? Math.round(c.filter(x => !x.bad.length).length / c.length * 100) : 0; };

/* ---------- โมเดล ---------- */
export const M = { steel: () => mat(0x8d96a1, 'brushed'), cut: () => mat(0xb4bdc7, 'cut'), bead: () => mat(0xaab2ba, 'steel'), slag: () => mat(0x3d3633, 'cast'), flux: () => mat(0xa99a86, 'paper'), leather: () => mat(0xb8803f, 'rubber'), brass: () => mat(0xd6a748, 'steel') };
/** ผิวแนวเชื่อมตามแกน x กึ่งกลางที่จุดกำเนิด; set(f, hot) f(0–1) → [กว้าง, สูง] hot(0–1) → ความร้อนแดง 0–1 */
export function strip(parent, len, { part = 'bead', at, rot, m = M.bead(), n = 420, pitch = .24 } = {}) {
  const J = 10, geo = new THREE.BufferGeometry(), P = new Float32Array((n + 1) * (J + 1) * 3), C = new Float32Array(P.length), ix = [], g = group(parent, { at, rot, part });
  for (let i = 1; i <= n; i++) for (let j = 1; j <= J; j++) { const o = i * (J + 1) + j, q = o - J - 1; ix.push(q - 1, q, o - 1, o - 1, q, o); }
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.setIndex(ix);
  const body = add(g, geo, m, { hull: false }), heat = add(g, geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), { hull: false, shadow: false });
  body.frustumCulled = heat.frustumCulled = false; heat.raycast = () => {};
  return {
    g, body, set(f, hot = () => 0) {
      for (let i = 0; i <= n; i++) { const u = i / n, x = (u - .5) * len, [w, h] = f(u), T = clamp(hot(u)); for (let j = 0; j <= J; j++) { const v = j / J * 2 - 1, o = (i * (J + 1) + j) * 3, e = 1 - v * v, r = 1 + .075 * Math.sin((x / pitch + v * v * 1.1) * Math.PI * 2) * Math.sqrt(e); P[o] = x; P[o + 1] = w ? h * e * r - .015 * v * v : -.06; P[o + 2] = v * w / 2; C[o] = T; C[o + 1] = T * T * .62; C[o + 2] = T ** 5 * .5; } }
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); geo.computeBoundingBox();
    }
  };
}
/** ประกายอาร์กที่จุด at; set(เวลา, แรง 0–1.4, ความยาวอาร์ก, สะเก็ด 0–1) */
export function arc(parent, { at = [0, 0, 0], k = 1, part = 'arc', n = 46, reach = 9 } = {}) {
  const g = group(parent, { at, part }), m = new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: .92, toneMapped: false, depthWrite: false }), cone = add(g, cyl(.34 * k, 1, .13 * k, 20, true), m, { hull: false }), core = glow(0xffffff), halo = glow(0x74b4ff), L = new THREE.PointLight(0xc4deff, 0, reach * k, 1.5), d = dots(g, n, .05 * k, 0xffc25a);
  g.add(core, halo, L); L.position.y = .8 * k;
  return { g, light: L, set(t, p, gap = .4, sp = .5) {
    const f = p > 0 ? p * (.86 + .14 * Math.sin(t * 71) * Math.sin(t * 43)) : 0; cone.visible = p > 0; cone.scale.set(1, Math.max(.05, gap), 1); cone.position.y = gap / 2; core.position.y = halo.position.y = gap / 2;
    core.scale.setScalar(.01 + f * 1.5 * k); halo.scale.setScalar(.01 + f * 5.2 * k); halo.material.opacity = .62; L.intensity = f * 60 * k;
    d.set(i => { const q = (t * (1.1 + i % 4 * .15) + i * .618) % 1, a = i * 2.4 + Math.floor(t * 1.1 + i) * 1.7, r = (1 + i % 5 * .55) * k * q * 1.5, y = (2.1 + i % 3 * .7) * k * q - 3.6 * k * q * q; return [Math.cos(a) * r, Math.max(.03, y), Math.sin(a) * r, p > 0 && i < n * sp ? 1.2 - q : 0]; });
  } };
}
/** ลวดเชื่อมกับคีมจับ ปลายลวดอยู่ที่จุดกำเนิด ตัวลวดชี้ขึ้น y; set(ความยาวลวดที่เหลือ) */
export function stick(parent, { d = .32, len = 6, k = 1, rod = 'rod', holder = 'holder', cable = 'lead', tail = [[4.6, -.2, 0], [6.6, -2.4, -.6]] } = {}) {
  const g = group(parent), R = group(g, { part: rod }), H = group(g, { part: holder }), gray = mat(0xc2c8cf, 'steel'), black = mat(0x23272f, 'rubber'), red = mat(0xb8322a, 'plastic');
  const coat = add(R, new THREE.CylinderGeometry(d * .95, d * .95, 1, 24), M.flux()), tip = add(R, cyl(d * .5, .1), mat(0xff9a3a, 'steel', { emissive: 0xff5a10, emissiveIntensity: 1.2 }), { at: [0, .03, 0], hull: false }), bare = add(R, new THREE.CylinderGeometry(d * .5, d * .5, 1, 18), gray);
  add(H, rbox(1.15 * k, .5 * k, .62 * k, .12 * k), M.brass(), { at: [.1 * k, 0, 0] }); add(H, rbox(1.3 * k, .26 * k, .7 * k, .1 * k), black, { at: [.12 * k, .38 * k, 0], rot: [0, 0, .1] }); add(H, rbox(1.2 * k, .22 * k, .7 * k, .1 * k), black, { at: [.12 * k, -.36 * k, 0] });
  add(H, lathe([[0, 0], [.34, 0], [.4, .2], [.34, .5], [.4, 1], [.37, 2.3], [.44, 2.7], [.3, 2.9], [0, 2.9]].map(([a, b]) => [a * k, b * k])), red, { at: [.6 * k, 0, 0], rot: [0, 0, -Math.PI / 2] }); add(H, rbox(1.5 * k, .16 * k, .3 * k, .07 * k), black, { at: [1.05 * k, .62 * k, 0], rot: [0, 0, -.16] });
  if (tail) wire(H, [[3.4 * k, 0, 0], ...tail], 0x24272e, { r: .2 * k, part: cable, bend: 1.4 });
  const set = l => { const b = .9 * k, c = Math.max(.2, l - b); coat.scale.y = c; coat.position.y = c / 2 + .06; bare.scale.y = b; bare.position.y = c + b / 2 + .05; H.position.y = l - .3 * k; }; set(len);
  return { g, R, H, tip, set };
}
/** เครื่องเชื่อมอินเวอร์เตอร์ตั้งพื้น; plus minus = จุดเสียบสายในพิกัดของ parent */
export function machine(parent, { at = [0, 0, 0], k = 1, part = 'machine', text = '110', name = 'ARC 200' } = {}) {
  const g = group(parent, { at, part }), dark = mat(0x23272f, 'plastic'), y = mat(0x1f5a94, 'powder'); g.scale.setScalar(k);
  add(g, rbox(2.6, 2.7, 4, .22), y, { at: [0, 1.55, 0] }); add(g, rbox(2.3, 2.35, .16, .14), dark, { at: [0, 1.55, 2.02] }); for (const s of [-1, 1]) add(g, box(.3, .2, 3.6), dark, { at: [s * .95, .1, 0] });
  for (const s of [-1, 1]) many(g, box(.04, .1, 1.7), dark, Array.from({ length: 7 }, (_, i) => [s * 1.31, .9 + i * .22, -.5]), { hull: false });
  for (const s of [-1, 1]) add(g, cyl(.1, .4), dark, { at: [0, 3.08, s * 1.2] }); add(g, cyl(.13, 2.9), dark, { at: [0, 3.3, 0], rot: [Math.PI / 2, 0, 0] });
  const show = tile(g, { at: [0, 2.32, 2.12], w: 1.5, h: .56, d: .05, color: 0x101820, tint: '#7dffb0', text, size: .42 }); tile(g, { at: [0, 2.95 - .16, 2.0], w: 1.2, h: .2, d: .02, color: 0x1f5a94, tint: '#fff', text: name, size: .17 });
  const knob = group(g, { at: [0, 1.55, 2.12] }); add(knob, cyl(.32, .26), mat(0xd9dde2, 'turned'), { rot: [Math.PI / 2, 0, 0], at: [0, 0, .12] }); add(knob, box(.06, .26, .04), mat(0xd23b2a), { at: [0, .16, .26], hull: false });
  for (const [x, c, t] of [[-.68, 0xc42b20, '+'], [.68, 0x22262e, '−']]) { add(g, cyl(.27, .24), mat(c, 'plastic'), { at: [x, .82, 2.14], rot: [Math.PI / 2, 0, 0] }); add(g, cyl(.13, .28), M.brass(), { at: [x, .82, 2.16], rot: [Math.PI / 2, 0, 0], hull: false }); tile(g, { at: [x, 1.24, 2.11], w: .3, h: .26, d: .02, color: 0x23272f, tint: '#fff', text: t, size: .3 }); }
  const w = (x, y, z) => [at[0] + x * k, at[1] + y * k, at[2] + z * k];
  return { g, show, turn: v => { knob.rotation.z = -v; }, plus: w(-.68, .82, 2.3), minus: w(.68, .82, 2.3) };
}
/** คีมสายดินหนีบขอบแผ่น ปากหนีบอยู่ที่จุดกำเนิด ด้ามชี้ +x */
export function clampOn(parent, { at, rot, k = 1, part = 'earth' } = {}) {
  const g = group(parent, { at, rot, part }), c = mat(0xc08a3e, 'cast'), b = mat(0x23272f, 'rubber'); g.scale.setScalar(k);
  for (const s of [-1, 1]) { add(g, rbox(1.5, .2, .62, .08), c, { at: [.35, s * .3, 0], rot: [0, 0, s * .16] }); add(g, rbox(1.5, .22, .66, .1), b, { at: [1.7, s * .52, 0], rot: [0, 0, s * .16] }); add(g, box(.3, .14, .5), M.brass(), { at: [-.28, s * .13, 0] }); }
  add(g, cyl(.2, .8), mat(0xc9ced4, 'steel'), { at: [.95, 0, 0], rot: [Math.PI / 2, 0, 0] }); return g;
}
/** ถังแก๊สสูง h มีหัวปรับแรงดัน */
export function bottle(parent, { at = [0, 0, 0], h = 6, r = .85, text = 'Ar', color = 0x8a949e, part = 'gas' } = {}) {
  const g = group(parent, { at, part }), br = M.brass(); add(g, lathe([[0, 0], [r, 0], [r, h * .78], [r * .82, h * .87], [r * .34, h * .93], [r * .34, h], [0, h]]), mat(color, 'paint')); add(g, cyl(r * .2, .5), br, { at: [0, h + .22, 0] }); add(g, cyl(r * .3, .16), mat(0x2b303a), { at: [0, h + .55, 0] });
  add(g, cyl(.13, 1), br, { at: [.5, h + .2, 0], rot: [0, 0, Math.PI / 2] }); for (const s of [0, 1]) { add(g, cyl(.32, .16), br, { at: [.55 + s * .5, h + .62 - s * .34, .12 + s * .1], rot: [Math.PI / 2, 0, 0] }); add(g, cyl(.27, .02), mat(0xffffff, 'paper'), { at: [.55 + s * .5, h + .62 - s * .34, .21 + s * .1], rot: [Math.PI / 2, 0, 0], hull: false }); }
  const t = tile(g, { at: [0, h * .5, r + .01], w: r * 1.5, h: r * 1.1, d: .06, text, size: .42 }); return { g, set: t.set, out: [at[0] + 1.05, at[1] + h + .1, at[2]] };
}
/** หน้ากากเชื่อม หันหน้าไป +z กึ่งกลางศีรษะที่จุดกำเนิด */
export function helmet(parent, { at, rot, k = 1, part = 'mask', lens = 'lens' } = {}) {
  const g = group(parent, { at, rot, part }), b = mat(0x20252e, 'gloss'); g.scale.setScalar(k);
  add(g, new THREE.SphereGeometry(.78, 30, 20, 0, Math.PI * 2, 0, 1.75), b); add(g, slab(rect(1.24, 1.55, .3), .5, .86, .12), b, { at: [0, -.22, 0] }); for (const s of [-1, 1]) { add(g, box(.1, 1.2, .8, .04), b, { at: [s * .62, -.3, .35], rot: [0, 0, s * .06] }); add(g, cyl(.15, .12), mat(0x5b636e), { at: [s * .78, .02, 0], rot: [0, 0, Math.PI / 2] }); }
  add(g, slab(rect(.98, .56, .07), .08, .93), mat(0x5b636e, 'plastic'), { at: [0, .02, 0] }); const l = mat(0x0f2a1e, 'gloss').clone(); add(g, slab(rect(.8, .4, .04), .05, .97), l, { at: [0, .02, 0], part: lens }); return { g, lens: l };
}
export { THREE, ball };
