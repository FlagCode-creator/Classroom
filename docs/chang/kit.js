/* เครื่องมือวาดโมเดล 3 มิติแบบสมจริง: วัสดุตามฟิสิกส์ของแสง ขอบมน และผิวสัมผัส ใช้ร่วมกันทุกบทเรียน */
import * as THREE from './vendor/three.module.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
export { THREE };

export const D = Math.PI / 180;

/* ---------- วัสดุ ----------
   m = ความเป็นโลหะ, r = ความด้าน, f = ความถี่ของผิว [แกน x, y, z], b = ความนูนของผิว, v = ความไม่สม่ำเสมอของสีและความเงา */
const FINISH = {
  plastic: { m: 0, r: .42, f: [26, 26, 26], b: .05, v: .05 },
  gloss: { m: 0, r: .16, f: [3, 3, 3], b: .01, v: .04, coat: .6 },
  paint: { m: .1, r: .3, f: [22, 22, 22], b: .035, v: .05, coat: .8 },
  powder: { m: .08, r: .58, f: [34, 34, 34], b: .06, v: .04 },
  rubber: { m: 0, r: .82, f: [20, 20, 20], b: .1, v: .1 },
  ceramic: { m: 0, r: .12, f: [2, 2, 2], b: 0, v: .02, coat: 1 },
  paper: { m: 0, r: .95, f: [26, 26, 26], b: .12, v: .08 },
  wood: { m: 0, r: .55, f: [3, 34, 34], b: .12, v: .05, wood: 1 },
  cast: { m: .5, r: .58, f: [24, 24, 24], b: .17, v: .13 },
  cut: { m: .7, r: .34, f: [2, 26, 2], b: .05, v: .1 },
  steel: { m: .95, r: .27, f: [12, 12, 12], b: .02, v: .12 },
  brushed: { m: .92, r: .36, f: [1.5, 30, 30], b: .1, v: .12 },
  turned: { m: .95, r: .3, f: [2, 30, 2], b: .09, v: .1 },
  oiled: { m: .75, r: .3, f: [6, 6, 6], b: .06, v: .25 }
};
const NOISE = `
  varying vec3 vO; uniform vec3 uF; uniform float uB, uV; uniform mat3 normalMatrix;
  float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
/* ผิวคำนวณจากตำแหน่งบนชิ้นงาน จึงไม่ต้องโหลดไฟล์ภาพ และเม็ดผิวเท่ากันทุกชิ้น */
function skin(m, F) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uF: { value: new THREE.Vector3(...F.f) }, uB: { value: F.b }, uV: { value: F.v } });
    s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 sp = vO * uF, sw = fwidth(sp);
        float n0 = ns(sp), big = ns(vO * 1.7 + 4.), fine = 1. - smoothstep(.4, 1.3, max(sw.x, max(sw.y, sw.z)));
        diffuseColor.rgb *= 1. + (big - .5) * uV * 1.6 + (n0 - .5) * uV * fine;
        ${F.wood ? `float gr = ns(vec3(vO.x * .3, vO.y * 2.1, vO.z * 2.1)) * 7.;
        diffuseColor.rgb *= mix(vec3(.74, .66, .58), vec3(1.08), smoothstep(-.8, .9, sin(gr * 6.283))) * (1. - .16 * ns(vec3(vO.x * 1.2, vO.yz * 22.)));` : ''}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor + (big - .5) * uV * 1.4 + (n0 - .5) * uV * fine, .04, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (uB > 0. && fine > 0.) { const float e = .35; vec3 gd = vec3(ns(sp + vec3(e,0,0)), ns(sp + vec3(0,e,0)), ns(sp + vec3(0,0,e))) - n0;
          gd = normalMatrix * (gd / e * uF / max(uF.x, max(uF.y, uF.z))); normal = normalize(normal - uB * fine * (gd - normal * dot(gd, normal))); }`);
  };
  m.customProgramCacheKey = () => 'skin' + (F.wood ? 'w' : '');
  return m;
}
const cache = new Map();
/** วัสดุ: สี + ชนิดผิวจาก FINISH; ค่าเดียวกันใช้วัสดุก้อนเดียวกัน */
export function mat(color, finish = 'plastic', opt = {}) {
  const key = opt.map ? null : color + finish + JSON.stringify(opt);
  if (key && cache.has(key)) return cache.get(key);
  const F = FINISH[finish], M = F.coat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  const m = skin(new M({ color, metalness: F.m, roughness: F.r, ...(F.coat ? { clearcoat: F.coat, clearcoatRoughness: .12 } : {}), ...opt }), F);
  if (opt.transparent) m.depthWrite = false;
  if (!F.coat && !F.wood && !Object.keys(opt).length) m.userData.kind = KINDS.indexOf(finish);
  if (key) cache.set(key, m);
  return m;
}
const KINDS = Object.keys(FINISH);
let all;
/** วัสดุก้อนเดียวแทนผิวไม่เคลือบทุกชนิด: จุดยอดแต่ละจุดบอกสีและชนิดผิวเองใน aC (r, g, b, ลำดับใน FINISH) ใช้กับชิ้นที่รวมแล้ว ลดจำนวนครั้งที่วาด */
export function fused() {
  if (all) return all;
  const L = Object.values(FINISH), uT = { value: L.map(F => new THREE.Vector3(...F.f)) }, uS = { value: L.map(F => new THREE.Vector4(F.m, F.r, F.b, F.v)) }, vary = 'varying vec3 vC, vF; varying vec4 vS;\n';
  all = skin(new THREE.MeshStandardMaterial(), FINISH.plastic); const base = all.onBeforeCompile;
  all.onBeforeCompile = s => {
    base(s); Object.assign(s.uniforms, { uT, uS });
    s.vertexShader = `attribute vec4 aC; uniform vec3 uT[${L.length}]; uniform vec4 uS[${L.length}];\n` + vary + s.vertexShader.replace('vO = position;', 'vO = position; vC = aC.rgb; int k = int(aC.w * 65535. + .5); vF = uT[k]; vS = uS[k];');
    s.fragmentShader = vary + s.fragmentShader.replace('uniform vec3 uF; uniform float uB, uV;', '\n#define uF vF\n#define uB vS.z\n#define uV vS.w\n')
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= vC;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = vS.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vS.x;');
  };
  all.customProgramCacheKey = () => 'fused';
  return all;
}
/** เนื้อโปร่งใสที่เปลี่ยนสีได้ระหว่างเล่น เช่น แก๊ส */
export const clear = (color, opacity, opt = {}) => new THREE.MeshStandardMaterial({ color, transparent: true, opacity, depthWrite: false, roughness: .25, ...opt });
/** แสงสะท้อนบนผิวแก้ว: บวกทับภาพข้างหลังโดยไม่บังไส้ใน */
export const sheen = () => new THREE.MeshStandardMaterial({ color: 0, metalness: 0, roughness: .04, envMapIntensity: 1.6, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });

/** ห้องสตูดิโอจำลอง: แผงไฟนุ่มรอบด้าน ให้โลหะมีแสงสะท้อนเหมือนถ่ายภาพสินค้า */
export function studio(gl) {
  const s = new THREE.Scene(), box = new THREE.BoxGeometry(), geo = box;
  const wall = (v, side) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...v), side });
  const put = (v, at, size, side = THREE.DoubleSide) => { const m = new THREE.Mesh(geo, wall(v, side)); m.position.set(...at); m.scale.set(...size); s.add(m); };
  put([.62, .61, .6], [0, 6, 0], [40, 26, 40], THREE.BackSide);
  put([.42, .37, .32], [0, -6.6, 0], [39, .2, 39]);
  put([9, 9, 9], [0, 18.5, 2], [16, .2, 9]);
  put([7, 7.2, 7.6], [-18, 8, 6], [.2, 15, 7]);
  put([4.2, 4, 3.7], [18, 7, 8], [.2, 17, 4]);
  put([3.4, 3.4, 3.4], [5, 11, 19], [9, 6, .2]);
  put([.05, .05, .06], [11, 4, 18.5], [3, 20, .2]); put([.05, .05, .06], [-9, 4, 18.5], [3, 20, .2]); put([.08, .08, .09], [0, 3, -19], [26, 9, .2]);
  const g = new THREE.PMREMGenerator(gl), t = g.fromScene(s, .02).texture;
  g.dispose(); geo.dispose();
  return t;
}

/* ---------- เส้นขอบ: ผิวกลับด้านที่ขยายออกเป็นจำนวนพิกเซลคงที่ ---------- */
export const res = { value: new THREE.Vector2(800, 600) };
function rim(color, px) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
  m.onBeforeCompile = s => {
    s.uniforms.uRes = res; s.uniforms.uPx = { value: px };
    s.vertexShader = 'uniform vec2 uRes; uniform float uPx;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec3 hv = normal;
      #ifdef USE_INSTANCING
        hv = mat3(instanceMatrix) * hv;
      #endif
      vec4 hn = projectionMatrix * vec4(normalMatrix * hv, 0.0);
      vec2 hd = hn.xy * uRes; hd /= max(length(hd), 1e-4);
      gl_Position.xy += hd * uPx * 2.0 / uRes * gl_Position.w;`);
  };
  m.customProgramCacheKey = () => 'rim';
  return m;
}
const INK = rim(0x1b2030, 1.15), HOT = rim(0xff7a1a, 3.6);
export const setAccent = c => HOT.color.set(c);

const code = (p, i) => (Math.round(p.getX(i) * 1000) + 32768) * 4294967296 + (Math.round(p.getY(i) * 1000) + 32768) * 65536 + Math.round(p.getZ(i) * 1000) + 32768;
/* รวมจุดที่ซ้อนกันให้ผิวต่อเนื่อง เส้นเน้นจึงไม่ขาดที่มุม */
const hulls = new WeakMap();
function hullGeo(g) {
  if (hulls.has(g)) return hulls.get(g);
  const p = g.attributes.position, ix = g.index, map = new Map(), pos = [], ref = [], out = [];
  for (let i = 0; i < p.count; i++) {
    const k = code(p, i);
    if (!map.has(k)) { map.set(k, pos.length / 3); pos.push(p.getX(i), p.getY(i), p.getZ(i)); }
    ref.push(map.get(k));
  }
  const n = ix ? ix.count : p.count;
  for (let i = 0; i < n; i += 3) {
    const [a, b, c] = [0, 1, 2].map(j => ref[ix ? ix.getX(i + j) : i + j]);
    if (a !== b && b !== c && a !== c) out.push(a, b, c);
  }
  const h = new THREE.BufferGeometry();
  h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  h.setIndex(out);
  h.computeVertexNormals();
  hulls.set(g, h);
  return h;
}
/** เน้นชิ้นส่วนด้วยเส้นขอบหนาสีหลักของหน้า */
export function highlight(root, part) {
  root.traverse(o => { if (o.userData.hull) o.material = part && partOf(o) === part ? HOT : INK; });
}
export const partOf = o => { while (o) { if (o.userData.part) return o.userData.part; o = o.parent; } return null; };

/** เพิ่มชิ้นงานลงใน parent; opt: at, rot, part, hull (เส้นขอบ), shadow */
/** ink.later = true: จดไว้ว่าชิ้นไหนต้องมีเส้นขอบ แล้วให้คนรวมชิ้นสร้างทีเดียว */
export const ink = { later: false };
export function add(parent, geo, material, opt = {}) {
  const m = typeof material === 'number' ? mat(material) : material;
  return place(parent, new THREE.Mesh(geo, m), opt);
}
function place(parent, mesh, opt) {
  const clear = [mesh.material].flat().some(x => x.transparent);
  if (opt.at) mesh.position.set(...opt.at);
  if (opt.rot) mesh.rotation.set(...opt.rot);
  if (opt.part) mesh.userData.part = opt.part;
  mesh.castShadow = opt.shadow ?? !clear;
  mesh.receiveShadow = !clear;
  if ((opt.hull ?? !clear) && ink.later) mesh.userData.ink = true;
  else if (opt.hull ?? !clear) {
    const g = hullGeo(mesh.geometry), h = mesh.isInstancedMesh ? new THREE.InstancedMesh(g, INK, mesh.count) : new THREE.Mesh(g, INK);
    if (mesh.isInstancedMesh) { h.instanceMatrix = mesh.instanceMatrix; h.boundingSphere = mesh.boundingSphere; }
    h.userData.hull = true; h.raycast = () => {};
    mesh.add(h);
  }
  parent.add(mesh);
  return mesh;
}
/** ชิ้นเหมือนกันหลายชิ้นในคำสั่งวาดเดียว; list = [[x, y, z, หมุนx, หมุนy, หมุนz, ขนาด], …] */
export function many(parent, geo, material, list, opt = {}) {
  const m = new THREE.InstancedMesh(geo, typeof material === 'number' ? mat(material) : material, list.length), q = new THREE.Object3D();
  list.forEach(([x, y, z, a = 0, b = 0, c = 0, s = 1], i) => { q.position.set(x, y, z); q.rotation.set(a, b, c); q.scale.setScalar(s); q.updateMatrix(); m.setMatrixAt(i, q.matrix); });
  m.computeBoundingBox(); m.computeBoundingSphere();
  return place(parent, m, opt);
}
export function group(parent, opt = {}) {
  const g = new THREE.Group();
  if (opt.at) g.position.set(...opt.at);
  if (opt.rot) g.rotation.set(...opt.rot);
  if (opt.part) g.userData.part = opt.part;
  parent.add(g);
  return g;
}

/* ---------- รูปทรง ---------- */
const shapes = new Map();
const memo = (key, make) => { if (!shapes.has(key)) shapes.set(key, make()); return shapes.get(key); };
/** ผิวโค้งเรียบต่อกัน แต่มุมที่หักเกินกำหนดยังคม */
export function crease(geo, deg = 40) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = p.count, F = new Float32Array(n), U = new Float32Array(n), N = new Float32Array(n * 3), at = new Map(), lim = Math.cos(deg * D);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c);
    F[i] = b.x; F[i + 1] = b.y; F[i + 2] = b.z;
    const l = b.length() || 1; U[i] = b.x / l; U[i + 1] = b.y / l; U[i + 2] = b.z / l;
    for (let j = 0; j < 3; j++) { const k = code(p, i + j); at.has(k) ? at.get(k).push(i) : at.set(k, [i]); }
  }
  for (let i = 0; i < n; i++) {
    const f = i - i % 3; let x = 0, y = 0, z = 0;
    for (const q of at.get(code(p, i))) if (U[q] * U[f] + U[q + 1] * U[f + 1] + U[q + 2] * U[f + 2] > lim) { x += F[q]; y += F[q + 1]; z += F[q + 2]; }
    const l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  return g;
}
/** กล่องขอบมน; r = รัศมีขอบ */
export const box = (w, h, d, r = Math.min(.035, Math.min(w, h, d) * .22)) => memo(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 2, r));
/** ทรงกลึงรอบแกน y จากเส้นรอบรูป [[รัศมี, สูง], …] */
export const lathe = (pts, seg = 36, ...arc) => crease(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg, ...arc));
/** ทรงกระบอกลบมุม; ใส่ rest เมื่ออยากได้ผิวเปิดหรือผ่าครึ่ง */
export const cyl = (r, h, r2 = r, seg = 32, ...rest) => memo(`c${r},${h},${r2},${seg},${rest}`, () => {
  if (rest.length) return new THREE.CylinderGeometry(r2, r, h, seg, 1, ...rest);
  const b = Math.min(.03, h * .2, Math.max(r, .02) * .25), y = h / 2;
  return lathe([[0, -y], [Math.max(r - b, .001), -y], [r, b - y], [r2, y - b], [Math.max(r2 - b, .001), y], [0, y]], seg);
});
export const ball = (r, s = 24) => memo(`s${r},${s}`, () => new THREE.SphereGeometry(r, s, s * .7 | 0));
export const poly = pts => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
/** แผ่นหนาขอบมนจากรูปหน้าตัด ด้านหน้าอยู่ที่ z = z1 หนาไปทางด้านหลัง; วัสดุ [หน้าตัด, ผิวข้าง] */
export function slab(shape, depth, z1 = 0, b = Math.min(.025, depth * .2)) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - b * 2, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 32 });
  g.translate(0, 0, z1 - depth + b);
  return crease(g);
}
export const rect = (w, h, r = .1, x = 0, y = 0) => { const s = new THREE.Shape(), a = x - w / 2, b = y - h / 2; s.moveTo(a + r, b); s.lineTo(a + w - r, b); s.quadraticCurveTo(a + w, b, a + w, b + r); s.lineTo(a + w, b + h - r); s.quadraticCurveTo(a + w, b + h, a + w - r, b + h); s.lineTo(a + r, b + h); s.quadraticCurveTo(a, b + h, a, b + h - r); s.lineTo(a, b + r); s.quadraticCurveTo(a, b, a + r, b); return s; };
export const disc = (r, x = 0, y = 0) => { const s = new THREE.Shape(); s.absarc(x, y, r, 0, Math.PI * 2); return s; };
/** เจาะรูในแผ่น */
export const holes = (shape, ...hs) => { shape.holes.push(...hs); return shape; };
export const rbox = (w, h, d, r = .15) => memo(`r${w},${h},${d},${r}`, () => slab(rect(w, h, r), d, d / 2, Math.min(.05, d * .25)));
/** แหวนแบน หน้าอยู่ในระนาบ xy กึ่งกลางที่ z = 0 */
export const ring = (ro, ri, d) => memo(`o${ro},${ri},${d}`, () => slab(holes(disc(ro), disc(ri)), d, d / 2, Math.min(.02, d * .2, (ro - ri) * .25)));
/** เฟือง: n ฟัน รัศมีพิตช์ r */
export function gear(r, n, d, bore = r * .3, tooth = r * .09) {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 4; i++) { const q = r + (i % 4 < 2 ? tooth : -tooth), a = (i + (i % 4 === 0 ? .3 : i % 4 === 1 ? -.3 : 0)) / n / 4 * Math.PI * 2; s[i ? 'lineTo' : 'moveTo'](q * Math.cos(a), q * Math.sin(a)); }
  return slab(holes(s, disc(bore)), d, d / 2);
}
class Helix extends THREE.Curve { constructor(r, h, n) { super(); this.a = [r, h, n]; } getPoint(t, v = new THREE.Vector3()) { const [r, h, n] = this.a, a = t * n * Math.PI * 2; return v.set(r * Math.cos(a), t * h, r * Math.sin(a)); } }
/** ลวดขดแกน y เริ่มที่ y = 0 */
export const coil = (r, h, turns, wire) => new THREE.TubeGeometry(new Helix(r, h, turns), turns * 20 | 0, wire, 8);
export const curve = (pts, tension = .5) => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', tension);
export const tube = (c, r, seg = 48) => new THREE.TubeGeometry(c, seg, r, 14);

/** ท่อผ่าครึ่งมีความหนา th รัศมีเท่ากันตลอดหรือกำหนดทีละจุด: วัสดุ [ผิวใน, ผิวนอก, รอยตัด] */
export function trough(pts, r0, th = .08) {
  const v = [], ix = [[], [], []], M = 14, S = (M + 1) * 2 + 4;
  pts.forEach(([x, y], i) => {
    const r = Array.isArray(r0) ? r0[i] : r0, a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
    for (const q of [r, r + th]) for (let j = 0; j <= M; j++) { const t = Math.PI * j / M; v.push(x + nx * Math.cos(t) * q, y + ny * Math.cos(t) * q, -Math.sin(t) * q); }
    for (const s of [1, -1]) for (const q of [r, r + th]) v.push(x + nx * q * s, y + ny * q * s, .012);
    if (!i) return;
    const o = i * S, p = o - S, quad = (k, m, n) => ix[k].push(p + m, o + m, p + n, p + n, o + m, o + n);
    for (let j = 1; j <= M; j++) { quad(0, j - 1, j); quad(1, M + 1 + j - 1, M + 1 + j); }
    quad(2, S - 4, S - 3); quad(2, S - 2, S - 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(ix.flat());
  let s = 0; ix.forEach((q, k) => { g.addGroup(s, q.length, k); s += q.length; });
  g.computeVertexNormals();
  return g;
}
/** ทางเดินสายพานหรือโซ่รอบวงกลม [[x, y, r], …] เรียงตามเข็มนาฬิกา คืนจุดระยะห่างเท่ากัน */
export function belt(cs, gap) {
  const T = cs.map(([x, y, r], i) => { const [X, Y, R] = cs[(i + 1) % cs.length], l = Math.hypot(X - x, Y - y), dx = (X - x) / l, dy = (Y - y) / l, k = (r - R) / l, q = Math.sqrt(1 - k * k); return Math.atan2(dy * k + dx * q, dx * k - dy * q); }), pts = [];
  cs.forEach(([x, y, r], i) => { let a = T[(i + cs.length - 1) % cs.length], b = T[i]; while (b > a) b -= Math.PI * 2; for (let j = 0; j <= 16; j++) { const t = a + (b - a) * j / 16; pts.push(new THREE.Vector3(x + Math.cos(t) * r, y + Math.sin(t) * r, 0)); } });
  const c = new THREE.CurvePath(); pts.forEach((p, i) => c.add(new THREE.LineCurve3(p, pts[(i + 1) % pts.length])));
  const n = Math.round(c.getLength() / gap);
  return { n, len: c.getLength(), at: q => c.getPointAt(((q % 1) + 1) % 1) };
}

/* ---------- ของชิ้นเล็กที่ใช้บ่อย ---------- */
/** ใบพัดลมโค้งบิดทั้งชุดในรูปทรงเดียว */
export function fanBlades(R, n = 9) {
  const v = [], ix = [], A = 9, B = 7;
  for (let k = 0; k < n; k++) for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
    const q = i / A, r = R * mix(.34, .93, q), a = k / n * Math.PI * 2 + (j / B - .5) * mix(.62, .5, q) + q * q * .42, o = v.length / 3;
    v.push(r * Math.cos(a), r * Math.sin(a), (j / B - .5) * mix(.26, .15, q) * Math.min(1.4, R + .3));
    if (i && j) ix.push(o - B - 2, o - 1, o - B - 1, o - B - 1, o - 1, o);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals();
  return g;
}
/** หัวน็อตหกเหลี่ยมพร้อมแหวนรอง; แกนชี้ขึ้นตาม y ก่อนหมุน */
export function bolts(parent, list, r = .13, opt = {}) {
  const m = opt.mat || mat(0xc2c8cf, 'steel');
  many(parent, lathe([[0, 0], [r * 1.45, 0], [r * 1.45, r * .22], [0, r * .22]], 24), m, list, opt);
  many(parent, memo('bolt' + r, () => { const g = lathe([[0, r * .2], [r, r * .2], [r, r * .95], [r * .8, r * 1.1], [0, r * 1.1]], 6); return g; }), m, list, opt);
}
/** สกรูหัวแฉก แกนชี้ตาม z */
export function screws(parent, list, r = .1, m = mat(0xc9ced4, 'steel'), opt = {}) {
  many(parent, memo('scr' + r, () => slab(holes(disc(r), poly([[-.62, -.13], [-.13, -.13], [-.13, -.62], [.13, -.62], [.13, -.13], [.62, -.13], [.62, .13], [.13, .13], [.13, .62], [-.13, .62], [-.13, .13], [-.62, .13]].map(p => p.map(q => q * r)))), r * .5, r * .5, r * .1)), m, list, opt);
  many(parent, cyl(r * .7, r * .1), mat(0x20242c), list.map(([x, y, z, a = 0, b = 0, c = 0]) => [x, y, z, a + Math.PI / 2, b, c]), { ...opt, shadow: false });
}
/** ตัวสุ่มที่ได้ค่าเดิมทุกครั้ง */
export const rnd = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/** จุดวิ่งตามเส้นทาง ใช้แสดงอากาศ กระแสไฟฟ้า หรือข้อมูล */
export function dots(parent, n, r, color) {
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color, toneMapped: false }), n);
  m.userData.fx = true;
  m.frustumCulled = false;
  m.raycast = () => {};
  const q = new THREE.Object3D();
  parent.add(m);
  return {
    mesh: m,
    /** f(i) คืน [x, y, z, ขนาด] */
    set(f) {
      for (let i = 0; i < n; i++) {
        const [x, y, z, s = 1] = f(i);
        q.position.set(x, y, z); q.scale.setScalar(Math.max(s, 1e-4)); q.updateMatrix();
        m.setMatrixAt(i, q.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    }
  };
}
/** Safari บน iOS 26.5 วาดข้อความไทยที่จัดกึ่งกลางหรือชิดขวาเป็นชิดซ้าย (WebKit 316235) แต่วัดความกว้างถูก จึงคำนวณตำแหน่งเองแล้ววาดชิดซ้ายเสมอ */
export function steady(g) {
  const fill = g.fillText.bind(g);
  g.fillText = (s, x, y) => {
    const a = g.textAlign, k = a === 'center' ? .5 : a === 'right' || a === 'end' ? 1 : 0;
    if (!k) return fill(s, x, y);
    const w = g.measureText(s).width; g.textAlign = 'left'; fill(s, x - w * k, y); g.textAlign = a;
  };
  return g;
}
/** พื้นผิวจากภาพที่วาดด้วย canvas; ถ้าฟอนต์ยังโหลดไม่เสร็จตอนวาด จะวาดซ้ำให้เองเมื่อโหลดเสร็จ */
export function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c), g = steady(c.getContext('2d'));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  let last, wait = false;
  const redraw = (...a) => {
    last = a; g.clearRect(0, 0, w, h); draw(g, w, h, ...a); t.needsUpdate = true;
    if (!wait && document.fonts?.status === 'loading') { wait = true; document.fonts.ready.then(() => { wait = false; redraw(...last); }); }
  };
  redraw();
  return { tex: t, redraw };
}
export function glow(color) {
  const { tex } = paint(128, 128, g => {
    const r = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, toneMapped: false }));
  s.raycast = () => {};
  return s;
}
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export function hostOf(root, id) { let h = null; root.traverse(o => { if (!h && o.userData.part === id) h = o; }); return h.isMesh ? h.parent : h; }
/** จุดชี้ของป้าย p.at อยู่ในพิกัดของชิ้นส่วน; still = n: ไม่หมุนตามชิ้นและกลุ่มที่ครอบอยู่ รวม n ชั้น (เรียกหลัง updateMatrixWorld) */
export function pinOf(root, p) {
  const host = hostOf(root, p.id); if (!p.still) return { host, at: v => host.localToWorld(v.set(...p.at)) };
  let a = host; for (let i = 1; i < p.still; i++) a = a.parent;
  const off = a.parent.worldToLocal(host.localToWorld(new THREE.Vector3(...p.at))).sub(a.position);
  return { host, at: v => a.parent.localToWorld(v.copy(off).add(a.position)) };
}
