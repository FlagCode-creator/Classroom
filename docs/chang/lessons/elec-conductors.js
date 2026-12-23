import { THREE, D, add, many, group, mat, clear, sheen, box, cyl, rbox, rect, holes, slab, lathe, coil, tube, curve, bolts, screws, dots, glow, paint, clamp, mix } from '../kit.js';

/* ---------- การคำนวณ ---------- */
export const BULB = 10;               // โอห์ม (หลอด 3 V 0.3 A ถือว่าคงที่)
export const RATED = .3;              // แอมแปร์
export const MATERIALS = {
  copper: { name: 'ลวดทองแดง', r: 0, kind: 'ตัวนำ', color: 0xd9793a, text: 'ทองแดงมีอิเล็กตรอนอิสระมาก กระแสไหลผ่านง่าย จึงใช้ทำสายไฟ' },
  nail: { name: 'ตะปูเหล็ก', r: 0, kind: 'ตัวนำ', color: 0x9aa6b5, text: 'เหล็กเป็นโลหะจึงนำไฟฟ้าได้ แม้ไม่ดีเท่าทองแดง แต่ตะปูสั้น ๆ มีความต้านทานน้อยมาก' },
  pencil: { name: 'ไส้ดินสอ', r: 15, kind: 'ตัวนำที่มีความต้านทาน', color: 0x3a4150, text: 'ไส้ดินสอมีแกรไฟต์ นำไฟฟ้าได้แต่ต้านกระแสมากกว่าโลหะ หลอดจึงหรี่ลง' },
  wood: { name: 'ไม้แห้ง', r: Infinity, kind: 'ฉนวน', color: 0xdcae72, text: 'ไม้แห้งแทบไม่มีอิเล็กตรอนอิสระ กระแสผ่านไม่ได้ แต่ถ้าเปียกจะนำไฟฟ้าได้และเป็นอันตราย' },
  plastic: { name: 'พลาสติก', r: Infinity, kind: 'ฉนวน', color: 0x4fb4d8, text: 'พลาสติกกันกระแสได้ดี จึงใช้หุ้มสายไฟและทำด้ามเครื่องมือช่าง' }
};
const KEYS = Object.keys(MATERIALS);
export function solve({ on, material, cells }) {
  const v = cells * 1.5, rx = MATERIALS[material].r, i = on && isFinite(rx) ? v / (BULB + rx) : 0;
  return { v, rx, i, p: i * i * BULB, over: i > RATED * 1.25 };
}
const mA = i => Math.round(i * 1000) + ' mA';

/* ---------- โมเดล ---------- */
function build(root, st) {
  const wood = mat(0xc98f52, 'wood'), brass = mat(0xe0b04a, 'steel'), brushedBrass = mat(0xd9a640, 'brushed'), nickel = mat(0xd3d8dd, 'steel'), bake = mat(0x2b211d, 'gloss'), black = mat(0x24272e, 'plastic'), rubber = mat(0x26282d, 'rubber');
  // แผ่นไม้ฐาน ขายาง และสกรูมุม
  add(root, rbox(10.4, 6.6, .35, .4), mat(0xe6bd84, 'wood'), { at: [0, -.18, 0], rot: [Math.PI / 2, 0, 0] });
  many(root, cyl(.32, .16), rubber, [[-4.6, -.42, 2.7], [4.6, -.42, 2.7], [-4.6, -.42, -2.7], [4.6, -.42, -2.7]]);
  screws(root, [[-4.75, 0, 2.85, -Math.PI / 2], [4.75, 0, 2.85, -Math.PI / 2], [-4.75, 0, -2.85, -Math.PI / 2], [4.75, 0, -2.85, -Math.PI / 2]], .14);
  const plateT = paint(512, 96, (g, w, h) => { g.fillStyle = '#d9b04f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a3615'; g.lineWidth = 4; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = '#3b2a10'; g.textAlign = 'center'; g.font = '600 46px Kanit, sans-serif'; g.fillText('ชุดทดลองวงจรไฟฟ้า', w / 2, 64); }).tex;
  add(root, box(2.6, .03, .48), [brass, brass, mat(0xffffff, 'brushed', { map: plateT }), brass, brass, brass], { at: [3.42, .01, 2.42] });
  screws(root, [[2.22, .03, 2.42, -Math.PI / 2], [4.62, .03, 2.42, -Math.PI / 2]], .05, brass, { hull: false });
  /** หลักต่อสาย: แหวนรอง สกรู และหัวหมุนลายกันลื่น */
  const post = (p, list, part) => {
    const o = { part };
    many(p, cyl(.2, .05), nickel, list.map(([x, y, z]) => [x, y - .05, z]), o);
    many(p, lathe([[0, 0], [.155, 0], [.165, .04], [.165, .15], [.13, .18], [.13, .24], [0, .24]], 28), brass, list, o);
    many(p, box(.02, .11, .03), mat(0x9a7426, 'steel'), list.flatMap(([x, y, z]) => Array.from({ length: 14 }, (_, i) => { const a = i / 7 * Math.PI; return [x + .166 * Math.cos(a), y + .095, z + .166 * Math.sin(a), 0, -a]; })), { ...o, hull: false, shadow: false });
  };

  // รางถ่าน: ผนัง สปริงขั้วลบ แผ่นขั้วบวก และเครื่องหมายขั้ว
  const bat = group(root, { at: [0, 0, 1.75], part: 'battery' });
  add(bat, rbox(4.2, 2.05, .3, .15), black, { at: [0, .17, 0], rot: [Math.PI / 2, 0, 0] });
  for (const x of [-2.04, 2.04]) add(bat, box(.12, .72, 2.02), black, { at: [x, .5, 0] });
  for (const z of [-.98, .98]) add(bat, box(4, .4, .08), black, { at: [0, .4, z] });
  for (const z of [-.31, .31]) add(bat, box(3.9, .22, .05), black, { at: [0, .36, z] });
  const label = [0, 1].map(k => { const t = paint(1024, 512, (g, w, h) => {
    g.fillStyle = '#17352b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c98a3a'; g.fillRect(0, 0, 250, h); g.fillStyle = '#e8b765'; g.fillRect(250, 0, 12, h); g.fillStyle = '#f3e3c0'; g.fillRect(274, 0, 5, h);
    g.fillStyle = '#e8b765'; g.fillRect(w - 40, 0, 14, h);
    g.save(); g.translate(630, 256); g.rotate(k ? Math.PI : 0); g.textAlign = 'center'; g.fillStyle = '#fff7e6'; g.font = '700 172px Kanit, sans-serif'; g.fillText('1.5 V', 0, 34); g.font = '600 62px "IBM Plex Sans Thai", sans-serif'; g.fillStyle = '#e8c48a'; g.fillText('ถ่านอัลคาไลน์ · AA', 0, 122); g.restore();
    g.fillStyle = '#1b1510'; g.font = '700 190px sans-serif'; g.textAlign = 'center'; g.fillText('+', 126, 318);
  }).tex; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
  const cells = [-.62, 0, .62].map((z, k) => {
    const c = group(bat, { at: [0, .62, z], rot: [0, k % 2 ? Math.PI : 0, 0] });
    // ลายฉลากพันรอบตัวถ่าน: หมุนพิกัดภาพให้อ่านตามแนวยาว
    const g = new THREE.CylinderGeometry(.29, .29, 3.2, 48), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, 1 - v, u * 2); }
    add(c, g, [mat(0xffffff, 'gloss', { map: label[k % 2] }), nickel, nickel], { rot: [0, 0, Math.PI / 2] });
    add(c, lathe([[0, 0], [.27, 0], [.27, .02], [.13, .03], [.12, .05], [.12, .17], [.1, .2], [0, .2]]), nickel, { at: [-1.6, 0, 0], rot: [0, 0, Math.PI / 2] });
    add(c, lathe([[0, 0], [.27, 0], [.27, .03], [.2, .05], [0, .05]]), nickel, { at: [1.6, 0, 0], rot: [0, 0, -Math.PI / 2] });
    add(c, coil(.17, .32, 4, .02), nickel, { at: [1.64, 0, 0], rot: [0, 0, -Math.PI / 2], hull: false });
    return c;
  });
  for (const x of [-1.96, 1.96]) many(bat, box(.03, .46, .5), nickel, [-.62, 0, .62].map(z => [x, .58, z]));
  add(bat, cyl(.14, .3), mat(0xc42b20, 'gloss'), { at: [-2.2, .62, 0], rot: [0, 0, Math.PI / 2] }); add(bat, cyl(.14, .3), rubber, { at: [2.2, .62, 0], rot: [0, 0, Math.PI / 2] });

  // สวิตช์ใบมีด: ฐานเบกาไลต์ ก้ามปูทองเหลือง ด้ามกลึง
  const sw = group(root, { at: [-3.8, 0, -.35], part: 'switch' });
  add(sw, rbox(1.2, 2.7, .3, .14), bake, { at: [0, .17, 0], rot: [Math.PI / 2, 0, 0] });
  add(sw, rbox(.9, 2.4, .06, .1), mat(0x3a2c26, 'gloss'), { at: [0, .33, 0], rot: [Math.PI / 2, 0, 0], hull: false });
  for (const z of [-.8, .8]) {
    for (const x of [-.12, .12]) add(sw, box(.05, .56, .34), brushedBrass, { at: [x, .6, z], rot: [0, 0, z > 0 ? -x * .7 : 0] });
    add(sw, box(.34, .05, .62), brushedBrass, { at: [0, .36, z + Math.sign(z) * .1] });
  }
  post(sw, [[0, .4, -1.12], [0, .4, 1.12]]);
  add(sw, cyl(.06, .42), nickel, { at: [0, .66, -.8], rot: [0, 0, Math.PI / 2] }); bolts(sw, [[.17, .66, -.8, 0, 0, -Math.PI / 2], [-.17, .66, -.8, 0, 0, Math.PI / 2]], .08, { mat: nickel });
  const blade = group(sw, { at: [0, .66, -.8] });
  add(blade, box(.1, .24, 1.95), mat(0xd98a4e, 'brushed'), { at: [0, 0, .87] });
  add(blade, lathe([[0, 0], [.1, 0], [.13, .05], [.13, .12], [.1, .18], [.14, .3], [.18, .55], [.17, .75], [.1, .88], [0, .9]]), mat(0xa81f18, 'gloss'), { at: [0, .01, 1.72], rot: [Math.PI / 2, 0, 0] });

  // ช่องทดสอบวัสดุ: เสาหนีบมีสกรูหมุน
  const gap = group(root, { at: [0, 0, -2.15] });
  add(gap, rbox(4.3, 1.35, .3, .14), bake, { at: [0, .17, 0], rot: [Math.PI / 2, 0, 0], part: 'clip' });
  for (const x of [-1.5, 1.5]) {
    add(gap, slab(holes(rect(.62, 1.3, .1, 0, .98), rect(.34, .36, .05, 0, 1.21)), .26, .13), mat(0xc8ced4, 'brushed'), { at: [x, 0, 0], rot: [0, Math.PI / 2, 0], part: 'clip' });
    add(gap, cyl(.07, .5), nickel, { at: [x, 1.72, 0], part: 'clip' });
    add(gap, lathe([[0, 0], [.2, 0], [.22, .05], [.22, .15], [.16, .2], [0, .2]], 10), brass, { at: [x, 1.86, 0], part: 'clip' });
  }
  post(gap, [[-1.83, .4, 0], [1.83, .4, 0]], 'clip');
  const test = group(gap, { at: [0, 1.22, 0], part: 'sample' }), Z = [0, 0, Math.PI / 2];
  const samples = {};
  const mk = (k, f) => { const g = group(test); f(g, MATERIALS[k].color); samples[k] = g; };
  mk('copper', g => {   // ลวดทองแดงตีเกลียว 5 เส้น
    for (let i = 0; i < 5; i++) add(g, coil(.085, 4, 3, .062), mat(0xd07a45, 'steel'), { at: [-2, 0, 0], rot: [i / 2.5 * Math.PI, 0, -Math.PI / 2] });
  });
  mk('nail', g => { add(g, lathe([[0, -2.15], [.13, -1.75], [.13, 1.5], [.14, 1.52], [.13, 1.54], [.14, 1.58], [.13, 1.6], [.14, 1.64], [.13, 1.66], [.13, 1.8], [.3, 1.84], [.32, 1.88], [.32, 1.94], [0, 1.95]]), mat(0xa7afb8, 'oiled'), { rot: [0, 0, -Math.PI / 2] }); });
  mk('pencil', g => add(g, cyl(.115, 3.9), mat(0x3b3f47, 'oiled'), { rot: Z }));
  mk('wood', g => add(g, box(4, .22, .5, .03), mat(0xe2b77d, 'wood')));
  const ruler = paint(1024, 128, (g, w, h) => {
    g.fillStyle = '#53b7dc'; g.fillRect(0, 0, w, h); g.fillStyle = '#0d3b52'; g.textAlign = 'center'; g.font = '600 34px sans-serif';
    for (let i = 0; i <= 100; i++) { const x = 22 + i * 9.8; g.fillRect(x, 0, 2.5, i % 10 ? i % 5 ? 24 : 36 : 50); if (i % 10 === 0) g.fillText(i / 10, x, 90); }
  }).tex;
  mk('plastic', g => { const p = mat(0x4fb4d8, 'gloss'); add(g, box(4, .12, .5, .03), [p, p, mat(0xffffff, 'gloss', { map: ruler }), p, p, p]); });

  // หลอดไฟขั้วเกลียว
  const lamp = group(root, { at: [3.8, 0, -.35], part: 'bulb' });
  add(lamp, rbox(1.8, 2.1, .3, .16), bake, { at: [0, .17, 0], rot: [Math.PI / 2, 0, 0] });
  add(lamp, lathe([[0, .3], [.62, .3], [.62, .4], [.5, .46], [.46, .74], [.4, .78], [.36, .78], [.36, .6], [0, .6]]), black);
  screws(lamp, [[-.7, .32, 0, -Math.PI / 2], [.7, .32, 0, -Math.PI / 2]], .1);
  add(lamp, lathe([[0, .66], [.33, .66], ...Array.from({ length: 5 }, (_, i) => [[.33, .72 + i * .1], [.375, .77 + i * .1]]).flat(), [.33, 1.22], [.33, 1.28], [0, 1.28]]), brass);
  post(lamp, [[0, .4, -.72], [0, .4, .72]]);
  const bulbPts = [[.32, 1.24], [.33, 1.32], [.42, 1.46], [.66, 1.68], [.8, 1.95], [.8, 2.2], [.68, 2.47], [.44, 2.67], [.2, 2.76], [0, 2.78]];
  const bulbG = new THREE.LatheGeometry(new THREE.SplineCurve(bulbPts.map(p => new THREE.Vector2(...p))).getPoints(40), 48);
  const glassM = clear(0xffffff, .13, { roughness: .05, side: THREE.DoubleSide });
  const glass = add(lamp, bulbG, glassM, { hull: true }), shine = add(lamp, bulbG, sheen(), { hull: false });
  shine.raycast = () => {};
  const filM = new THREE.MeshBasicMaterial({ color: 0x5b4634, toneMapped: false });
  add(lamp, lathe([[0, 1.2], [.14, 1.2], [.1, 1.4], [.07, 1.62], [.1, 1.68], [0, 1.72]]), mat(0xdfeaf0, 'ceramic', { transparent: true, opacity: .55 }));
  for (const s of [-1, 1]) add(lamp, tube(curve([[s * .06, 1.35, 0], [s * .1, 1.65, 0], [s * .32, 1.98, 0], [s * .34, 2.08, 0]]), .018, 24), nickel, { hull: false });
  const fc = curve([[-.34, 2.08, 0], [-.17, 2.18, .04], [0, 2.2, .05], [.17, 2.18, .04], [.34, 2.08, 0]]), fp = [];
  for (let i = 0; i <= 260; i++) { const p = fc.getPoint(i / 260), a = i / 260 * 26 * Math.PI * 2; fp.push(new THREE.Vector3(p.x, p.y + .038 * Math.cos(a), p.z + .038 * Math.sin(a))); }
  add(lamp, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fp), 420, .012, 6), filM, { hull: false });
  const halo = glow(0xffd24a); halo.position.set(0, 2.1, 0); lamp.add(halo);
  const light = new THREE.PointLight(0xffc850, 0, 14, 1.4); light.position.set(3.8, 2.6, -.35); root.add(light);

  // สายไฟ
  const T = {
    p: [-2.35, .62, 1.75], n: [2.35, .62, 1.75], s1: [-3.8, .48, .77], s2: [-3.8, .48, -1.47], g1: [-1.83, .48, -2.15], g2: [1.83, .48, -2.15], b1: [3.8, .48, -1.07], b2: [3.8, .48, .37]
  };
  const W = [
    [T.p, [-3, .66, 1.9], [-3.9, .35, 1.7], T.s1], [T.s2, [-3.9, .5, -2.2], [-3, .3, -2.6], [-2.3, .5, -2.3], T.g1],
    [T.g2, [2.3, .5, -2.3], [3, .3, -2.6], [3.8, .5, -1.9], T.b1], [T.b2, [3.9, .35, 1.3], [3.1, .6, 1.95], T.n]
  ];
  W.forEach((w, i) => {
    const c = curve(w);
    add(root, tube(c, .095, 64), mat(i < 3 ? 0xc42b20 : 0x22262e, 'gloss'), { part: 'wire' });
    // ปลอกหุ้มปลายสายกับทองแดงที่ปอกไว้
    for (const q of [.05, .95]) {
      if ((i === 0 && q < .5) || (i === 3 && q > .5)) continue;
      const p = c.getPointAt(q), d = c.getTangentAt(q), r = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
      add(root, cyl(.125, .3), mat(i < 3 ? 0x8e1c15 : 0x14171c, 'rubber'), { at: p.toArray(), rot: [r.x, r.y, r.z], part: 'wire' });
    }
  });
  const loop = [];
  const push = c => c.getSpacedPoints(24).forEach(p => loop.push([p.x, p.y, p.z]));
  push(curve(W[0])); loop.push([-3.8, .72, .45], [-3.8, .72, -1.15]); push(curve(W[1])); loop.push([-1.5, 1.22, -2.15], [1.5, 1.22, -2.15]);
  push(curve(W[2])); loop.push([3.8, 1, -.7], [3.5, 2.05, -.35], [4.1, 2.05, -.35], [3.8, 1, 0]); push(curve(W[3])); loop.push([1.6, .62, 1.75], [-1.6, .62, 1.75]);
  // เดินตามระยะทางจริง ให้จุดวิ่งเร็วสม่ำเสมอ
  const acc = [0];
  loop.push(loop[0]);
  for (let i = 1; i < loop.length; i++) acc.push(acc[i - 1] + Math.hypot(...loop[i].map((v, j) => v - loop[i - 1][j])));
  const total = acc.at(-1);
  const along = q => { const d = (q % 1) * total; let i = 1; while (acc[i] < d) i++; const k = (d - acc[i - 1]) / (acc[i] - acc[i - 1] || 1); return loop[i].map((v, j) => mix(loop[i - 1][j], v, k)); };
  const N = 44, flow = dots(root, N, .128, 0xffd83a);
  let ang = st.on ? 0 : -50, f = 0;
  return {
    update(dt) {
      const s = solve(st);
      ang = mix(ang, st.on ? 0 : -50, 1 - Math.exp(-dt * 12));
      blade.rotation.x = ang * D;
      cells.forEach((c, i) => c.visible = i < st.cells);
      for (const k of KEYS) samples[k].visible = k === st.material;
      const b = clamp(s.i / RATED, 0, 1.6);
      halo.scale.setScalar(.01 + b * 5.2); halo.material.opacity = clamp(b * .8, 0, .95);
      light.intensity = b * 14;
      glassM.color.set(b > .02 ? 0xffe27a : 0xffffff); glassM.opacity = .13 + clamp(b) * .38;
      filM.color.set(b > .02 ? 0xfff6c8 : 0x5b4634);
      if (st.playing) f += dt * clamp(s.i, 0, .6) * .35;
      flow.set(i => [...along((i / N + f) % 1), s.i > 0 ? 1 : 0]);
      glass.renderOrder = 2; shine.renderOrder = 4; halo.renderOrder = 3;
    },
    pick(part) {
      if (part === 'switch') return { on: !st.on };
      if (part === 'sample' || part === 'clip') return { material: KEYS[(KEYS.indexOf(st.material) + 1) % KEYS.length] };
    }
  };
}

/* ---------- ผังวงจร ---------- */
function schematic(st) {
  const s = solve(st), live = s.i > 0, c = live ? 'var(--acc)' : '#1b2233', m = MATERIALS[st.material];
  return `<svg viewBox="0 0 360 190" role="img" aria-label="ผังวงจร ${s.v} โวลต์ ${m.name} กระแส ${mA(s.i)}" fill="none" stroke="${c}" stroke-width="2.5">
  <path d="M40 78V34h70M250 34h70v42M320 120v36H40v-40"/><path d="M110 34h30M220 34h30"/>
  <path d="M24 88h32M31 106h18" stroke-width="4"/><path d="M40 78v10M40 106v12"/>
  <circle cx="82" cy="34" r="3.5" fill="#fff"/><circle cx="114" cy="34" r="3.5" fill="#fff"/><path d="M85 33L${st.on ? '111 33' : '110 14'}" stroke="#1b2233"/><path d="M87 34h23" stroke="var(--panel)" stroke-width="5"/><path d="M85 33L${st.on ? '111 33' : '110 14'}" stroke="${c}"/>
  <rect x="140" y="20" width="80" height="28" rx="4" fill="#fff"/>
  <circle cx="320" cy="98" r="22" fill="${live ? '#ffd84d' : '#fff'}"/><path d="M304.500 82.500l31 31M335.500 82.500l-31 31"/>
  ${live ? '<path d="M180 150l-10 6 10 6M66 28l9 6-9 6" />' : ''}
  <g fill="#1b2233" stroke="none" font-size="13"><text x="180" y="39" text-anchor="middle">${m.name}</text><text x="64" y="102">${s.v.toFixed(1)} V</text><text x="98" y="62" text-anchor="middle">สวิตช์</text><text x="290" y="102" text-anchor="end">หลอด 10 Ω</text><text x="200" y="176" text-anchor="middle" font-weight="600">I = ${mA(s.i)}</text></g></svg>`;
}

export default {
  id: 'conductors', title: 'ตัวนำและฉนวน', en: 'Conductors & insulators',
  view: { from: [7.5, 12, 15], at: [0, .5, 0], size: [12.6, 8.6] },
  state: { on: true, material: 'copper', cells: 2 },
  build,
  live: st => { const s = solve(st); return `<b>${s.i ? 'ไฟติด' : 'ไฟไม่ติด'}</b><span>กระแส ${mA(s.i)}</span>`; },
  hint: 'แตะสวิตช์หรือวัสดุเพื่อลองเปลี่ยน',
  parts: [
    { id: 'battery', key: 1, name: 'ถ่านไฟฉาย', en: 'Battery', at: [-1, 1, 0], text: 'แหล่งจ่ายแรงดันไฟฟ้า ก้อนละ 1.5 โวลต์ ต่ออนุกรมกันแรงดันจะบวกกัน' },
    { id: 'switch', key: 1, name: 'สวิตช์', en: 'Switch', at: [0, .8, 1], text: 'ตัดหรือต่อเส้นทางของกระแส เปิดใบมีดออกวงจรขาด กดลงวงจรครบ' },
    { id: 'clip', key: 1, name: 'ขั้วทดสอบ', en: 'Test clips', at: [1.5, 1, 0], text: 'ช่องว่างในวงจรสำหรับวางวัสดุที่อยากทดสอบ' },
    { id: 'sample', key: 1, name: 'วัสดุทดสอบ', en: 'Test material', at: [-.5, .1, 0], text: 'เปลี่ยนวัสดุแล้วดูว่ากระแสผ่านได้หรือไม่ และหลอดสว่างเท่าไร' },
    { id: 'bulb', key: 1, name: 'หลอดไฟ', en: 'Light bulb', at: [0, 2.5, 0], text: 'หลอด 3 V 0.3 A ไส้หลอดร้อนจนเปล่งแสงเมื่อมีกระแสไหลผ่าน' },
    { id: 'wire', key: 1, name: 'สายไฟ', en: 'Wires', at: [3.3, .5, 1.85], text: 'ทองแดงด้านในเป็นตัวนำ ปลอกพลาสติกด้านนอกเป็นฉนวน' }
  ],
  overview: `<p class="lead">วัสดุบางชนิดยอมให้กระแสไฟฟ้าไหลผ่าน บางชนิดไม่ยอม ช่างไฟฟ้าต้องแยกให้ออกก่อนจับงานทุกครั้ง</p>
  <p>หลอดไฟจะติดเมื่อวงจร<b>ครบรอบ</b> คือกระแสออกจากขั้วบวก ผ่านสวิตช์ วัสดุ และหลอดไฟ แล้วกลับเข้าขั้วลบ ถ้าขาดช่วงใดช่วงหนึ่งไฟจะดับทันที</p>
  <div data-live="schematic"></div>
  <h3>ตัวนำ</h3><p>โลหะ เช่น ทองแดง อะลูมิเนียม และเหล็ก มีอิเล็กตรอนอิสระที่เคลื่อนที่ได้ง่าย กระแสจึงไหลผ่านได้ดี</p>
  <h3>ฉนวน</h3><p>พลาสติก ยาง แก้ว และไม้แห้ง แทบไม่มีอิเล็กตรอนอิสระ จึงใช้หุ้มสายไฟและทำด้ามเครื่องมือ</p>
  <h3>ตัวนำที่ต้านกระแส</h3><p>ไส้ดินสอนำไฟฟ้าได้แต่มีความต้านทาน หลอดจึงติดหรี่ ๆ คำนวณได้จากกฎของโอห์ม <b>I = V ÷ R</b></p>
  <p class="danger"><b>ห้ามทดลองกับไฟบ้าน 220 V</b> ชุดทดลองนี้ใช้ถ่านไฟฉายเท่านั้น ร่างกายคนและน้ำประปานำไฟฟ้าได้ ไฟบ้านทำให้เสียชีวิตได้</p>`,
  steps: [
    { title: 'วงจรเปิด', text: 'ยกสวิตช์ขึ้น เส้นทางขาดออกจากกัน ไม่มีกระแสไหล หลอดจึงดับ คำว่า "วงจรเปิด" จึงหมายถึงไฟไม่เดิน', set: { on: false, material: 'copper', cells: 2 }, focus: 'switch' },
    { title: 'วงจรปิด', text: 'กดสวิตช์ลง กระแสไหลครบรอบ จุดสีเหลืองแสดงทิศกระแสสมมติ คือออกจากขั้วบวกไปขั้วลบ', set: { on: true, material: 'copper', cells: 2 }, focus: 'switch' },
    { title: 'ลองตะปูเหล็ก', text: 'เหล็กเป็นโลหะ หลอดจึงสว่างเท่าเดิม แสดงว่าตะปูเป็นตัวนำ', set: { on: true, material: 'nail', cells: 2 }, focus: 'sample' },
    { title: 'ลองไส้ดินสอ', text: 'กระแสลดจาก 300 mA เหลือ 120 mA เพราะไส้ดินสอเพิ่มความต้านทานเข้าไปในวงจร', set: { on: true, material: 'pencil', cells: 2 }, focus: 'sample' },
    { title: 'ลองพลาสติก', text: 'สวิตช์ปิดอยู่แต่หลอดไม่ติด เพราะพลาสติกเป็นฉนวน กระแสผ่านไม่ได้', set: { on: true, material: 'plastic', cells: 2 }, focus: 'sample' }
  ],
  controls: [
    { type: 'html', live: 'schematic' },
    { type: 'seg', key: 'on', label: 'สวิตช์', options: [[true, 'ต่อวงจร'], [false, 'ตัดวงจร']] },
    { type: 'seg', key: 'material', label: 'วัสดุทดสอบ', options: KEYS.map(k => [k, MATERIALS[k].name]) },
    { type: 'range', key: 'cells', label: 'จำนวนถ่าน', min: 1, max: 3, step: 1, fmt: v => v + ' ก้อน' }
  ],
  live_: { schematic },
  readout: st => {
    const s = solve(st), m = MATERIALS[st.material], rt = BULB + s.rx;
    return {
      big: [mA(s.i), m.kind],
      rows: [['แรงดันรวม', s.v.toFixed(1) + ' V'], ['ความต้านทานรวม', !st.on ? 'วงจรขาด' : isFinite(rt) ? rt + ' Ω' : 'สูงมาก'], ['กระแส I = V ÷ R', s.i ? `${s.v.toFixed(1)} ÷ ${rt} = ${s.i.toFixed(2)} A` : '0 A'], ['กำลังที่หลอด', s.p.toFixed(2) + ' W']],
      note: s.over ? '<b>กระแสเกินพิกัดหลอด</b> หลอดนี้รับได้ 0.3 A ใช้ถ่านแรงดันสูงเกินไป ไส้หลอดอาจขาด' : !st.on ? 'สวิตช์ตัดวงจรอยู่ ไม่ว่าวัสดุใดไฟก็ไม่ติด' : m.text,
      warn: s.over
    };
  },
  quiz: [
    { q: 'วัสดุใดเป็นฉนวนไฟฟ้า', c: ['ทองแดง', 'ตะปูเหล็ก', 'พลาสติก', 'อะลูมิเนียม'], a: 2, why: 'พลาสติกแทบไม่มีอิเล็กตรอนอิสระ กระแสจึงผ่านไม่ได้' },
    { q: '"วงจรเปิด" หมายถึงอะไร', c: ['ไฟติดสว่าง', 'เส้นทางขาด ไม่มีกระแสไหล', 'กระแสไหลมากผิดปกติ', 'ถ่านเต็ม'], a: 1, why: 'วงจรเปิดคือเส้นทางขาดจากกัน เหมือนยกสะพานขึ้น' },
    { q: 'ถ่าน 1.5 V สองก้อนต่ออนุกรม ได้แรงดันเท่าไร', c: ['0.75 V', '1.5 V', '3 V', '4.5 V'], a: 2, why: 'ต่ออนุกรมแรงดันบวกกัน 1.5 + 1.5 = 3 V' },
    { q: 'แรงดัน 3 V ความต้านทานรวม 25 Ω กระแสเท่าไร', c: ['0.12 A', '0.3 A', '8.3 A', '75 A'], a: 0, why: 'I = V ÷ R = 3 ÷ 25 = 0.12 A' },
    { q: 'ทำไมไขควงช่างไฟฟ้าต้องมีด้ามหุ้มพลาสติกหรือยาง', c: ['ให้เบาลง', 'กันสนิม', 'กันกระแสผ่านมาถึงมือ', 'ให้นำไฟฟ้าดีขึ้น'], a: 2, why: 'ด้ามฉนวนกันไม่ให้กระแสไหลผ่านร่างกาย แต่ก็ยังต้องตัดไฟก่อนทำงานทุกครั้ง' }
  ]
};
