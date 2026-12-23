import { THREE, D, add, many, group, mat, box, cyl, ball, rbox, rect, disc, ring, holes, poly, slab, tube, curve, screws, fanBlades, rnd, dots, paint, clamp, mix } from '../kit.js';

/* ---------- ค่าจำลอง ---------- */
export const sim = load => ({ temp: Math.round(38 + load * .37), fan: Math.round((800 + load * 14) / 10) * 10 });
export const FAULTS = {
  none: { name: 'ใส่ครบ', screen: 'ok', text: 'ทุกชิ้นอยู่ครบ เครื่องเปิดติดและเข้าระบบปฏิบัติการได้' },
  ram: { name: 'RAM', screen: 'none', text: '<b>ไม่มี RAM:</b> พัดลมหมุนแต่จอไม่มีภาพ เมนบอร์ดหลายรุ่นส่งเสียงบี๊บหรือมีไฟเตือน' },
  gpu: { name: 'การ์ดจอ', screen: 'none', text: '<b>ไม่มีการ์ดจอ:</b> จอที่เคยเสียบกับการ์ดจอไม่มีภาพ ถ้าซีพียูมีกราฟิกในตัว ให้ย้ายสายจอไปเสียบที่เมนบอร์ด' },
  ssd: { name: 'SSD', screen: 'boot', text: '<b>ไม่มี SSD:</b> เปิดติดและมีภาพ แต่หาระบบปฏิบัติการไม่พบ ข้อความบนจอต่างกันตามรุ่นเมนบอร์ด' },
  cpu: { name: 'ซีพียู', screen: 'none', text: '<b>ไม่มีซีพียู:</b> ไม่มีตัวประมวลผลคำสั่ง จอไม่มีภาพ พัดลมอาจหมุนหรือเครื่องอาจดับเอง' },
  psu: { name: 'PSU', screen: 'off', text: '<b>ไม่มีแหล่งจ่ายไฟ:</b> กดปุ่มแล้วเงียบสนิท ไม่มีไฟและพัดลมไม่หมุน' }
};

/* ---------- โมเดล: เปิดฝาข้าง มองเข้าหาเมนบอร์ด ---------- */
export function build(root, st) {
  const dark = mat(0x23272f, 'powder'), black = mat(0x1d2026, 'plastic'), silver = mat(0xc6ccd3, 'brushed'), steel = mat(0xcfd4da, 'steel'), gold = mat(0xe6b545, 'steel'), chip = mat(0x1a1c21, 'plastic'), tin = mat(0xc9ced4, 'steel'), hole = mat(0x0f1115, 'rubber');
  const flat = (m, f, i = 4) => Array.from({ length: 6 }, (_, k) => k === i ? f : m), X90 = Math.PI / 2;
  // ตัวเครื่อง
  const cs = group(root, { part: 'case' }), shell = mat(0xe4e1da, 'powder'), tray = mat(0xb9bdc2, 'powder'), accent = mat(0xef8443, 'paint');
  add(cs, box(8.6, 8.8, .15), tray, { at: [0, 4.6, -1.9] });
  add(cs, box(8.78, .16, 3.8), shell, { at: [0, .2, 0] }); add(cs, box(8.78, .16, 3.8), shell, { at: [0, 9, 0] });
  add(cs, box(.16, 8.98, 3.8), shell, { at: [4.31, 4.6, 0] }); add(cs, box(.12, 8.7, 3.7), tray, { at: [-4.3, 4.6, 0] });
  for (const y of [.31, 8.89]) add(cs, box(8.5, .06, .12), accent, { at: [0, y, 1.84] });
  many(cs, cyl(.42, .3, .36), black, [[-3.5, -.02, 1.2], [3.5, -.02, 1.2], [-3.5, -.02, -1.2], [3.5, -.02, -1.2]]);
  screws(cs, [[-4.22, 8.6, 1.905], [-4.22, .7, 1.905], [4.31, 8.6, 1.905], [4.31, .7, 1.905]], .07, steel);
  // ช่องลมหลังเครื่อง ช่องร้อยสาย หน้ากากช่องการ์ด
  many(cs, box(.03, .1, .9, .01), hole, Array.from({ length: 13 }, (_, i) => [-4.235, 7.2 + i * .12, 1]), { hull: false, shadow: false });
  many(cs, box(.05, .17, 2.6), silver, Array.from({ length: 5 }, (_, i) => [-4.22, 4.55 - i * .52, -.35]));
  for (const [x, y, h] of [[2.72, 7.1, 2], [2.72, 4.3, 2], [-2.6, 1.85, .4]]) add(cs, box(.52, h, .05, .02), hole, { at: [x + .55, y, -1.81], hull: false });
  many(cs, cyl(.09, .2), gold, [-3.75, -.95, 1.85].flatMap(x => [2.55, 5.45, 8.35].map(y => [x, y, -1.74, X90])));
  // แผงหน้า: ตะแกรงลม ปุ่มเปิดเครื่อง พอร์ต
  many(cs, box(.03, .05, 2.9, .01), hole, Array.from({ length: 42 }, (_, i) => [4.395, 1.4 + i * .145, 0]), { hull: false, shadow: false });
  add(cs, cyl(.22, .08), steel, { at: [4.42, 8.25, 1], rot: [0, 0, X90] }); add(cs, new THREE.TorusGeometry(.2, .03, 8, 28), new THREE.MeshBasicMaterial({ color: 0x35e07f }), { at: [4.46, 8.25, 1], rot: [0, X90, 0], hull: false });
  for (const z of [.3, -.15]) add(cs, box(.05, .14, .34), mat(0x2a6fd0), { at: [4.4, 8.25, z] });

  // แต่ละชิ้นเลื่อนออกด้านหน้าเมื่อ "แยกชิ้น"
  const G = {}, outBy = { mb: 0, psu: 2.2, ssd: 2.2, cpu: 1.6, cooler: 5, ram: 3.2, gpu: 4.4, fan: 0 };
  const mk = (id, at) => G[id] = Object.assign(group(root, { at, part: id }), { z0: at[2] });

  /* เมนบอร์ด: ลายทองแดง จุดเชื่อม และตัวพิมพ์วาดบนภาพ ส่วนอุปกรณ์เป็นชิ้นจริง */
  const mb = mk('mb', [-.95, 5.45, -1.6]), R = rnd(7);
  const pcb = paint(1220, 1260, (g, w, h) => {
    const X = x => (x + 3.05) * 200, Y = y => (3.15 - y) * 200, r = rnd(21);
    g.fillStyle = '#14503c'; g.fillRect(0, 0, w, h);
    g.lineCap = 'round'; g.lineJoin = 'round';
    const bus = (n, pts, gap, dx, dy) => { for (let i = 0; i < n; i++) { g.beginPath(); pts.forEach(([x, y], k) => g[k ? 'lineTo' : 'moveTo'](X(x) + dx[k] * i * gap, Y(y) + dy[k] * i * gap)); g.stroke(); } };
    g.strokeStyle = '#2f7d5c'; g.lineWidth = 3.4;
    bus(22, [[.7, 2.2], [1.05, 2.2], [1.2, 2.1], [1.5, 2.1]], 8, [0, 0, 0, 0], [1, 1, 1, 1]);
    bus(16, [[-1.2, .3], [-1.2, -.3], [-1.9, -.95], [-1.9, -1.1]], 8, [1, 1, 1, 1], [0, 0, 0, 0]);
    bus(12, [[.2, .3], [.2, -.6], [1.4, -1.5], [1.4, -1.8]], 8, [1, 1, 1, 1], [0, -1, -1, 0]);
    bus(14, [[1.5, -2.2], [.6, -2.2], [.2, -1.9], [-2.4, -1.9]], 7, [0, 0, 0, 0], [1, 1, 1, 1]);
    bus(9, [[2.3, -1.2], [2.3, -.4], [2.75, .1], [2.75, 2.8]], 7, [1, 1, 1, 1], [0, 0, 0, 0]);
    bus(10, [[-2.9, -.6], [-2.2, -.6], [-1.6, -.1], [-1.6, .3]], 7, [0, 0, 1, 1], [1, 1, 0, 0]);
    for (let i = 0; i < 420; i++) { const x = r() * w, y = r() * h; g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); g.fillStyle = '#0c2f24'; g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(240,246,240,.85)'; g.fillStyle = 'rgba(240,246,240,.9)'; g.lineWidth = 3;
    const box2 = (x, y, a, b) => g.strokeRect(X(x) - a * 100, Y(y) - b * 100, a * 200, b * 200), txt = (t, x, y, s = 24, rot = 0) => { g.save(); g.translate(X(x), Y(y)); g.rotate(rot); g.font = `600 ${s}px "IBM Plex Sans Thai", sans-serif`; g.textAlign = 'center'; g.fillText(t, 0, 0); g.restore(); };
    box2(-.35, 1.35, 2.25, 2.25); box2(2, -1.9, 1.3, 1.3); box2(-.35, -1.9, 2.9, .9);
    txt('CPU', -.35, .08, 28); txt('DIMM 1-4', 2.06, -.42, 24); txt('PCIe x16', -.4, -1.44, 26); txt('PCIe x4', -.4, -2.83, 24); txt('M.2 SSD', -.35, -2.32, 26); txt('SATA', 2.6, -2.95, 22); txt('ATX 24', 2.62, 1.98, 20, -X90); txt('CHA-3D · ห้องช่าง', -1.95, -3.02, 28);
    for (let i = 0; i < 80; i++) { g.font = '500 13px sans-serif'; g.fillText('RCUL'[i % 4] + (i * 7 % 97), r() * w, r() * h); }
  }).tex, edge = mat(0x0f3d2e);
  add(mb, box(6.1, 6.3, .1, .01), flat(edge, mat(0xffffff, 'gloss', { map: pcb })));
  screws(mb, [-2.8, 0, 2.8].flatMap(x => [-2.9, 0, 2.9].filter(y => x || y).map(y => [x, y, .05])), .09, steel);
  // อุปกรณ์จิ๋ว: ตัวต้านทาน ตัวเก็บประจุ ไอซี
  const free = (x, y) => !(Math.abs(x + .35) < 1.2 && Math.abs(y - 1.35) < 1.2) && !(x > 1.35 && x < 2.8 && y > -.3) && !(Math.abs(y + 1.15) < .22 || Math.abs(y + 2.55) < .22) && !(x < -2.35 && y > -.2) && !(Math.hypot(x - 2, y + 1.9) < .85) && !(x < 1.2 && y < -1.4 && y > -2.4), spots = [];
  while (spots.length < 190) { const x = (R() - .5) * 5.8, y = (R() - .5) * 6; if (free(x, y)) spots.push([x, y, .075, 0, 0, R() < .5 ? 0 : X90]); }
  many(mb, box(.075, .06, .05, .01), mat(0xb28a5d, 'ceramic'), spots.slice(0, 100), { hull: false }); many(mb, box(.09, .055, .035, .008), chip, spots.slice(100), { hull: false });
  many(mb, box(.115, .05, .04, .008), tin, spots, { hull: false, shadow: false });
  const ics = [[1.05, -.55, .3], [-1.75, -.55, .34], [-2.3, -2.95, .3], [.4, -.62, .26], [2.75, -.75, .24]];
  for (const [x, y, s] of ics) { add(mb, box(s, s, .07), chip, { at: [x, y, .085] }); many(mb, box(.022, .05, .02, .004), tin, Array.from({ length: 24 }, (_, i) => { const k = i % 6, d = i / 6 | 0, u = (k - 2.5) * s / 6.5, v = s / 2 + .025; return [x + [u, v, u, -v][d], y + [v, u, -v, u][d], .065, 0, 0, d % 2 * X90]; }), { hull: false, shadow: false }); }
  // ซ็อกเก็ตซีพียูพร้อมคานล็อก
  add(mb, slab(holes(rect(1.95, 1.95, .1), rect(1.42, 1.42, .05)), .12, .17), steel, { at: [-.35, 1.35, 0] }); add(mb, box(1.44, 1.44, .06), mat(0x2b2e35), { at: [-.35, 1.35, .08] });
  add(mb, tube(curve([[.66, .4, .2], [.7, .5, .22], [.7, 2.2, .22], [.8, 2.32, .22]], .1), .025), steel);
  many(mb, ball(.022, 8), gold, Array.from({ length: 196 }, (_, i) => [-.35 + (i % 14 - 6.5) * .095, 1.35 + ((i / 14 | 0) - 6.5) * .095, .11]), { hull: false, shadow: false });
  // ช่องแรมพร้อมตัวล็อก และช่องการ์ด
  for (let i = 0; i < 4; i++) { const x = 1.55 + i * .33, m = mat(i % 2 ? 0x23262d : 0x596274); add(mb, box(.17, 3.1, .22), m, { at: [x, 1.35, .15] }); add(mb, box(.05, 2.9, .03), hole, { at: [x, 1.35, .26], hull: false }); many(mb, box(.15, .17, .34), mat(0xe9e6df), [[x, 2.96, .2], [x, -.26, .2]]); }
  for (const [y, w, c] of [[-1.15, 4.6, 0x23262d], [-2.55, 2.4, 0x596274]]) { const x0 = -2.7 + w / 2; add(mb, box(w, .22, .24), mat(c), { at: [x0, y, .16] }); add(mb, box(w - .16, .05, .03), hole, { at: [x0, y, .28], hull: false }); add(mb, box(.2, .26, .3), mat(0xe9e6df), { at: [x0 + w / 2 + .06, y, .18] }); }
  // ภาคจ่ายไฟ: ขดลวด ตัวเก็บประจุ แผ่นระบายความร้อนมีครีบ
  many(mb, box(.27, .27, .22), mat(0x4a4f58, 'cast'), Array.from({ length: 6 }, (_, i) => [-1.68, 2.45 - i * .34, .16])); many(mb, box(.27, .27, .22), mat(0x4a4f58, 'cast'), Array.from({ length: 4 }, (_, i) => [-.92 + i * .34, 2.62, .16]));
  const caps = [...Array.from({ length: 5 }, (_, i) => [-1.42, 2.3 - i * .36]), [1.15, .1], [1.15, 2.75], [-2.65, -1.5], [2.72, -1.1], [.95, -2.95], [1.2, -2.95]];
  many(mb, cyl(.1, .3), steel, caps.map(([x, y]) => [x, y, .2, X90])); many(mb, box(.19, .07, .012, .004), mat(0x23407c), caps.map(([x, y]) => [x, y + .045, .352]), { hull: false, shadow: false });
  add(mb, box(.42, 2.3, .4), mat(0x3a404a, 'brushed'), { at: [-2.1, 1.65, .3] }); many(mb, box(.46, .05, .46, .01), mat(0x4b525e, 'brushed'), Array.from({ length: 15 }, (_, i) => [-2.1, .62 + i * .147, .34]));
  // พอร์ตด้านหลัง
  const io = [[2.72, .56, 0x2a6fd0], [2.05, .56, 0x2a6fd0], [1.4, .5, 0xb9bfc6], [.72, .62, 0xb9bfc6], [.05, .5, 0x23262d]];
  for (const [y, h, c] of io) { add(mb, box(.72, h, .66), mat(0xc2c8cf, 'brushed'), { at: [-2.72, y, .38] }); many(mb, box(.03, .13, .46), mat(c), h > .6 ? [[-3.085, y, .38]] : [[-3.085, y + .12, .38], [-3.085, y - .12, .38]], { hull: false }); }
  // ชิปเซต คอนเนกเตอร์ไฟ SATA และถ่านไบออส
  add(mb, box(1.15, 1.15, .22), mat(0x2f343d, 'brushed'), { at: [2, -1.9, .18] }); many(mb, box(1.05, .06, .1, .01), mat(0x5b636f, 'brushed'), Array.from({ length: 7 }, (_, i) => [2, -2.32 + i * .14, .33])); add(mb, box(.3, 1.15, .03), accent, { at: [2.32, -1.9, .39], hull: false });
  add(mb, box(.24, 1.45, .32), black, { at: [2.92, 1.15, .2] }); many(mb, box(.075, .075, .02, .005), hole, Array.from({ length: 24 }, (_, i) => [2.875 + i % 2 * .1, .5 + (i / 2 | 0) * .118, .362]), { hull: false, shadow: false });
  many(mb, box(.32, .15, .28), black, [-2.2, -2.42, -2.64].map(y => [2.86, y, .18]));
  add(mb, cyl(.3, .08), mat(0x23262d), { at: [.9, -1.85, .08], rot: [X90, 0, 0] }); add(mb, cyl(.26, .09), steel, { at: [.9, -1.85, .12], rot: [X90, 0, 0] });

  const cpu = mk('cpu', [-1.3, 6.8, -1.34]);
  add(cpu, box(1.4, 1.4, .08), mat(0x1c5b44, 'gloss')); many(cpu, box(.07, .04, .04, .008), mat(0xb28a5d, 'ceramic'), Array.from({ length: 18 }, (_, i) => [(i % 9 - 4) * .13, i < 9 ? .635 : -.635, .05]), { hull: false });
  const lid = paint(512, 512, (g, w) => { const s = g.createLinearGradient(0, 0, w, w); s.addColorStop(0, '#eef1f4'); s.addColorStop(1, '#c7cdd4'); g.fillStyle = s; g.fillRect(0, 0, w, w); g.fillStyle = '#4a5260'; g.textAlign = 'center'; g.font = '700 150px Kanit, sans-serif'; g.fillText('CPU', 256, 270); g.font = '500 44px "IBM Plex Sans Thai", sans-serif'; g.fillText('6 คอร์ · 3.6 GHz', 256, 350); g.beginPath(); g.moveTo(30, 482); g.lineTo(30, 440); g.lineTo(72, 482); g.fill(); }).tex;
  add(cpu, box(1.24, .8, .07), silver, { at: [0, 0, .06] }); add(cpu, box(1.1, 1.1, .1), flat(silver, mat(0xffffff, 'brushed', { map: lid })), { at: [0, 0, .1] });

  /* พัดลม: กรอบเหลี่ยม เสายึด ใบโค้ง และดุมติดฉลาก */
  const orange = mat(0xf08a45, 'gloss', { side: THREE.DoubleSide }), hub = paint(256, 256, (g, w) => { g.fillStyle = '#22262e'; g.fillRect(0, 0, w, w); g.strokeStyle = '#f08a45'; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 96, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 58px Kanit, sans-serif'; g.fillText('FAN', 128, 128); g.font = '500 36px sans-serif'; g.fillText('12 V', 128, 172); }).tex;
  const fanOf = (g, r, z, square = true) => {
    const T = .34;
    if (square) add(g, slab(holes(rect(r * 2.24, r * 2.24, r * .22), disc(r * 1.01)), T, T / 2), black, { at: [0, 0, z] }); else add(g, ring(r * 1.1, r * 1.01, T), black, { at: [0, 0, z] });
    if (square) screws(g, [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => [x * r * .95, y * r * .95, z + T / 2 - .03]), r * .08, steel);
    many(g, box(r * .8, .05, .04), black, [0, 1, 2, 3].map(i => { const a = i * X90 + .5; return [Math.cos(a) * r * .65, Math.sin(a) * r * .65, z - T / 2 + .03, 0, 0, a]; }));
    const b = group(g, { at: [0, 0, z] });
    add(b, fanBlades(r), orange, { hull: false }); add(b, cyl(r * .35, .26), black, { rot: [X90, 0, 0] });
    add(b, new THREE.CircleGeometry(r * .31, 32), mat(0xffffff, 'gloss', { map: hub }), { at: [0, 0, .134], hull: false, shadow: false });
    return b;
  };
  const cooler = mk('cooler', [-1.3, 6.8, -.72]);
  many(cooler, box(1.96, .035, .82, .008), mat(0xd3d8dd, 'brushed'), Array.from({ length: 19 }, (_, i) => [0, -.92 + i * .102, .02]), { hull: false });
  add(cooler, box(1.1, 1.1, .16), mat(0xc77a48, 'brushed'), { at: [0, 0, -.42] });
  for (const x of [-.62, -.3, .3, .62]) add(cooler, cyl(.07, 2.12), mat(0xcf7f4c, 'steel'), { at: [x, 0, -.12] });
  for (const x of [-.99, .99]) add(cooler, box(.04, 2, .84), mat(0xb3bac2, 'brushed'), { at: [x, 0, .02] });
  const f1 = fanOf(cooler, .92, .62);

  /* แรม: ซิงก์ระบายความร้อน ฉลาก และหน้าสัมผัสทอง */
  const ram = mk('ram', [.6, 6.8, -.98]), rl = paint(512, 128, (g, w, h) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f5fbf'; g.fillRect(0, 0, 130, h); g.fillStyle = '#fff'; g.font = '700 50px Kanit, sans-serif'; g.textAlign = 'center'; g.fillText('RAM', 65, 82); g.fillStyle = '#1b2233'; g.fillText('8 GB DDR4', 325, 82); }).tex;
  for (const x of [.33, .99]) {
    add(ram, box(.05, 3, .8, .008), mat(0x14503c, 'gloss'), { at: [x, 0, -.02] });
    many(ram, box(.012, .055, .12, .003), gold, Array.from({ length: 80 }, (_, i) => [x + (i % 2 ? .029 : -.029), -1.42 + (i / 2 | 0) * .0728, -.36]), { hull: false, shadow: false });
    const hs = rect(2.94, .62, .05); hs.holes.push(...[-1.1, 1.1].map(q => rect(.3, .06, .02, q, .2)));
    for (const s of [-1, 1]) add(ram, slab(hs, .05, .025), mat(0x2f62c4, 'brushed'), { at: [x + s * .06, 0, .13], rot: [0, X90, X90] });
    add(ram, box(.17, 2.9, .06), mat(0x1c3f86, 'brushed'), { at: [x, 0, .45] });
    const lab = new THREE.PlaneGeometry(1.5, .36); add(ram, lab, mat(0xffffff, 'gloss', { map: rl }), { at: [x + .092, 0, .12], rot: [0, X90, X90], hull: false, shadow: false });
  }

  /* การ์ดจอ: แผ่นหลัง ฝาครอบเหลี่ยม ครีบ ท่อความร้อน และแผงพอร์ต */
  const gpu = mk('gpu', [-1.2, 4.35, -.35]);
  add(gpu, box(5.4, .07, 2.1, .01), mat(0x14503c, 'gloss')); const back = paint(1024, 400, (g, w, h) => { g.fillStyle = '#2b3038'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ef8443'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 330); g.lineTo(330, 330); g.lineTo(430, 80); g.lineTo(1024, 80); g.stroke(); g.fillStyle = '#e8eaed'; g.font = '700 92px Kanit, sans-serif'; g.fillText('GRAPHICS', 480, 250); g.font = '500 44px "IBM Plex Sans Thai", sans-serif'; g.fillStyle = '#aeb6c0'; g.fillText('การ์ดจอ 8 GB', 484, 320); }).tex;
  add(gpu, box(5.2, .06, 1.95), flat(mat(0x2b3038, 'brushed'), mat(0xffffff, 'brushed', { map: back }), 2), { at: [.02, .08, 0] }); screws(gpu, [[-2.4, .11, .8, -X90], [2.45, .11, .8, -X90], [-2.4, .11, -.8, -X90], [2.45, .11, -.8, -X90]], .06, steel);
  many(gpu, box(.03, .42, 1.75, .006), mat(0xc3c9d0, 'brushed'), Array.from({ length: 50 }, (_, i) => [-2.4 + i * .1, -.27, .02]), { hull: false });
  for (const z of [.5, .05]) add(gpu, cyl(.06, 4.9), mat(0xcf7f4c, 'steel'), { at: [.05, -.3, z], rot: [0, 0, X90] });
  add(gpu, slab(poly([[-2.6, -.05], [-2.6, -.62], [-2.3, -.78], [2.35, -.78], [2.68, -.5], [2.68, -.05], [2.1, -.05], [1.9, -.24], [.35, -.24], [.15, -.05], [-.35, -.05], [-.55, -.24], [-1.95, -.24], [-2.15, -.05]]), .1, .05), mat(0x2f343d, 'powder'), { at: [0, 0, 1.02] });
  add(gpu, slab(holes(rect(5.2, 2.02, .12), disc(.86, -1.35, 0), disc(.86, 1.2, 0)), .1, .05), mat(0x2f343d, 'powder'), { at: [0, -.76, .03], rot: [X90, 0, 0] });
  add(gpu, box(1.5, .07, .03), accent, { at: [-.1, -.6, 1.08], hull: false });
  add(gpu, box(.07, 1.55, 2.25), silver, { at: [-2.78, -.2, 0] }); many(gpu, box(.05, .2, .5), hole, [[-2.8, -.05, .55], [-2.8, -.05, -.1], [-2.8, -.05, -.7]], { hull: false }); many(gpu, box(.05, .05, .5), hole, Array.from({ length: 6 }, (_, i) => [-2.8, -.35 - (i % 3) * .14, i < 3 ? .5 : -.35]), { hull: false });
  many(gpu, box(.05, .075, .2, .006), gold, Array.from({ length: 42 }, (_, i) => [-1.75 + i * .074, 0, -1.12]), { hull: false });
  const f2 = [-1.35, 1.2].map(x => fanOf(group(gpu, { at: [x, -.72, .03], rot: [X90, 0, 0] }), .8, .02, false));

  const ssd = mk('ssd', [-1.3, 3.55, -1.42]), sl = paint(512, 192, (g, w, h) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#c2410c'; g.fillRect(0, 0, w, 34); g.fillStyle = '#1b2233'; g.font = '700 64px Kanit, sans-serif'; g.fillText('SSD 500 GB', 24, 118); g.fillRect(26, 142, 300, 5); for (let i = 0; i < 44; i++) g.fillRect(350 + i * 3.2, 136, i * 7 % 3 + .6, 36); }).tex;
  add(ssd, box(2.7, .74, .06, .01), mat(0x14406b, 'gloss')); many(ssd, box(.58, .58, .08), chip, [[-.75, 0, .06], [-.08, 0, .06]]); add(ssd, box(.34, .34, .07), chip, { at: [.62, .05, .06] }); add(ssd, new THREE.PlaneGeometry(1.42, .52), mat(0xffffff, 'gloss', { map: sl }), { at: [-.42, 0, .106], hull: false, shadow: false });
  many(ssd, box(.12, .025, .012, .003), gold, Array.from({ length: 16 }, (_, i) => [1.29, -.3 + i * .04, .034]), { hull: false, shadow: false }); screws(ssd, [[-1.32, 0, .03]], .08, steel);
  many(ssd, box(.05, .035, .03, .006), mat(0xb28a5d, 'ceramic'), Array.from({ length: 12 }, (_, i) => [.9 + i % 4 * .08, -.2 + (i / 4 | 0) * .2, .04]), { hull: false });

  /* พาวเวอร์ซัพพลาย: ตะแกรงพัดลมด้านข้าง ฉลาก และช่องเสียบสาย */
  const psu = mk('psu', [-2.1, 1.25, -.1]);
  add(psu, box(3.9, 1.85, 3, .05), mat(0x2a2e36, 'powder'));
  const pl = paint(1024, 512, (g, w, h) => { g.fillStyle = '#f6efe2'; g.fillRect(0, 0, w, h); g.fillStyle = '#c2410c'; g.fillRect(0, 0, w, 100); g.fillStyle = '#fff'; g.font = '600 56px Kanit, sans-serif'; g.fillText('POWER SUPPLY', 36, 70); g.fillStyle = '#1b2233'; g.font = '700 150px Kanit, sans-serif'; g.fillText('550 W', 36, 250); g.font = '500 40px "IBM Plex Sans Thai", sans-serif'; g.fillText('ไฟเข้า 220 V~ 50 Hz', 40, 322); g.lineWidth = 3; g.strokeStyle = '#1b2233'; [['+12 V', '45 A'], ['+5 V', '20 A'], ['+3.3 V', '20 A']].forEach(([a, b], i) => { g.strokeRect(40 + i * 215, 360, 215, 116); g.fillText(a, 58 + i * 215, 408); g.fillText(b, 58 + i * 215, 460); }); g.fillStyle = '#f7c21e'; g.beginPath(); g.moveTo(860, 180); g.lineTo(965, 360); g.lineTo(755, 360); g.fill(); g.fillStyle = '#1b2233'; g.beginPath(); g.moveTo(872, 215); g.lineTo(826, 292); g.lineTo(856, 292); g.lineTo(840, 345); g.lineTo(896, 270); g.lineTo(864, 270); g.fill(); }).tex;
  add(psu, box(2.5, 1.25, .03, .005), flat(mat(0xf6efe2), mat(0xffffff, 'gloss', { map: pl })), { at: [-.45, 0, 1.51], hull: false });
  screws(psu, [[-1.8, .78, 1.5], [1.8, .78, 1.5], [-1.8, -.78, 1.5], [1.8, -.78, 1.5]], .06, steel);
  many(psu, box(.62, .05, .03, .01), hole, Array.from({ length: 9 }, (_, i) => [1.4, -.5 + i * .12, 1.505]), { hull: false, shadow: false });
  many(psu, box(.12, .34, .5), black, [[1.97, .4, .8], [1.97, .4, .1], [1.97, .4, -.6], [1.97, -.2, .8], [1.97, -.2, .1]]);

  const fan = mk('fan', [3.75, 6.3, 0]), f3 = fanOf(group(fan, { rot: [0, -X90, 0] }), 1.2, .1);

  // สายไฟถักจาก PSU ไปเมนบอร์ด เรียงเป็นแพพร้อมหวีจัดสาย
  const cable = group(root, { part: 'psu' }), cols = [0xd6402c, 0xf0b93a, 0x23262d, 0xe8e4da, 0xef8443, 0x23262d, 0xd6402c, 0xf0b93a];
  cols.forEach((c, i) => { const d = (i - 3.5) * .105, z = i % 2 * .1; add(cable, tube(curve([[-.05, 1.62, .7 - d], [1.3, 1.75 + d * .3, .6 - d], [2.75 - d * .5, 3, .2 + z - d * .4], [2.95 - d * .4, 4.9, -.4 + z], [2.6, 6.1 + d, -.55 + z], [1.99, 6.55 + d * 1.6, -1.2 + z * .4]]), .05, 64), mat(c, 'rubber')); });
  add(cable, box(.3, 1.42, .3), black, { at: [1.97, 6.6, -1.12] });
  add(cable, box(1, .12, .34), black, { at: [2.72, 3, .24], rot: [.2, .4, 0] });

  // จอภาพ
  const mon = group(root, { at: [9.2, 0, -.4], rot: [0, -14 * D, 0], part: 'monitor' }), alu = mat(0xb7bdc4, 'brushed');
  add(mon, rbox(2.8, 1.8, .12, .35), alu, { at: [0, 0, 0], rot: [X90, 0, 0] });
  add(mon, slab(poly([[-.34, .05], [.34, .05], [.24, 2.6], [-.24, 2.6]]), .16, .08, .03), alu, { at: [0, 0, -.32], rot: [.03, 0, 0] });
  add(mon, cyl(.12, .02), hole, { at: [0, .75, -.23], rot: [X90, 0, 0], hull: false });
  add(mon, rbox(6.6, 4.05, .16, .12), black, { at: [0, 3.92, .06] }); add(mon, rbox(3.6, 2.4, .3, .3), dark, { at: [0, 3.7, -.16] });
  add(mon, cyl(.035, .02), new THREE.MeshBasicMaterial({ color: 0x35e07f }), { at: [2.95, 1.99, .145], rot: [X90, 0, 0], hull: false }); add(mon, cyl(.03, .02), hole, { at: [0, 5.87, .145], rot: [X90, 0, 0], hull: false });
  const scr = paint(1280, 760, (g, w, h, mode = 'ok', temp = 40) => {
    const c = (t, y, s, f = '#fff', wt = 600) => { g.fillStyle = f; g.font = `${wt} ${s}px "IBM Plex Sans Thai", sans-serif`; g.fillText(t, w / 2, y); };
    const win = (x, y, a, b, t) => { g.shadowColor = 'rgba(40,15,0,.35)'; g.shadowBlur = 26; g.fillStyle = '#fffaf3'; g.fillRect(x, y, a, b); g.shadowBlur = 0; g.fillStyle = '#262c3a'; g.fillRect(x, y, a, 44); ['#ff6b57', '#f7c21e', '#38c172'].forEach((k, i) => { g.fillStyle = k; g.beginPath(); g.arc(x + a - 26 - i * 28, y + 22, 8, 0, 7); g.fill(); }); g.fillStyle = '#fff'; g.font = '600 24px "IBM Plex Sans Thai", sans-serif'; g.fillText(t, x + 18, y + 31); };
    if (mode === 'ok') {
      const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#ffb27a'); s.addColorStop(.6, '#ffd9b0'); s.addColorStop(1, '#f39a5e'); g.fillStyle = s; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff1dc'; g.beginPath(); g.arc(1010, 210, 92, 0, 7); g.fill();
      [['#e98b55', 520, 90], ['#c9663a', 600, 70], ['#8d4229', 670, 50]].forEach(([k, y, a], n) => { g.fillStyle = k; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, y - Math.abs(Math.sin(x * .0042 * (n + 1.2) + n * 2)) * a - Math.sin(x * .021 + n) * 9); g.lineTo(w, h); g.fill(); });
      ['#2a6fd0', '#38a169', '#f7c21e', '#c2410c'].forEach((k, i) => { g.fillStyle = k; g.fillRect(36, 40 + i * 112, 62, 62); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(50, 58 + i * 112, 34, 6); g.fillRect(50, 72 + i * 112, 24, 6); });
      g.textAlign = 'left'; win(150, 70, 560, 380, 'ตรวจสภาพเครื่อง');
      g.fillStyle = '#1b2233'; g.font = '700 46px Kanit, sans-serif'; g.fillText('พร้อมใช้งาน', 180, 176); g.font = '500 34px "IBM Plex Sans Thai", sans-serif'; g.fillText(`ซีพียู ${temp}°C`, 180, 228);
      g.fillStyle = '#f1e7d8'; g.fillRect(180, 256, 500, 164); g.strokeStyle = '#dccdb6'; g.lineWidth = 2; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(180, 256 + i * 33); g.lineTo(680, 256 + i * 33); g.stroke(); }
      g.strokeStyle = '#c2410c'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 50; i++) g[i ? 'lineTo' : 'moveTo'](180 + i * 10, 400 - (temp - 30) * 2.3 - Math.sin(i * .7) * 9 - Math.sin(i * 1.9) * 5); g.stroke();
      win(760, 330, 420, 260, 'ไฟล์งาน'); ['แบบฝึกหัด', 'รูปกิจกรรม', 'รายงาน'].forEach((k, i) => { g.fillStyle = '#f7c21e'; g.fillRect(790, 400 + i * 60, 44, 32); g.fillRect(790, 394 + i * 60, 20, 8); g.fillStyle = '#1b2233'; g.font = '500 30px "IBM Plex Sans Thai", sans-serif'; g.fillText(k, 856, 427 + i * 60); });
      g.fillStyle = 'rgba(27,32,45,.92)'; g.fillRect(0, 700, w, 60); ['#ef8443', '#fff', '#5aa2f0', '#38c172', '#f7c21e'].forEach((k, i) => { g.fillStyle = k; g.fillRect(470 + i * 72, 714, 32, 32); }); g.fillStyle = '#fff'; g.font = '500 28px sans-serif'; g.fillText('09:00', 1180, 740);
    } else {
      g.textAlign = 'center'; g.fillStyle = mode === 'boot' ? '#14306b' : '#0b0e14'; g.fillRect(0, 0, w, h);
      if (mode === 'boot') { c('ไม่พบอุปกรณ์สำหรับบูต', 350, 78); c('No bootable device', 450, 56, '#b9cdf5', 400); } else if (mode === 'none') c('ไม่มีสัญญาณภาพ', 400, 74, '#7d879b');
    }
  });
  add(mon, new THREE.PlaneGeometry(6.3, 3.74), new THREE.MeshBasicMaterial({ map: scr.tex, toneMapped: false }), { at: [0, 3.95, .146], hull: false, shadow: false });

  // เส้นทางข้อมูล
  const P = { psu: [-.6, 1.6, 1.6], mb: [1.9, 5.3, -.9], ssd: [-1.3, 3.55, -1], ram: [1.2, 6.8, -.3], cpu: [-1.3, 6.8, .3], gpu: [-1.2, 4.3, .9], mon: [9, 4, .3] };
  const hop = (a, b, up = 1.6) => curve([a, [mix(a[0], b[0], .5), mix(a[1], b[1], .5), Math.max(a[2], b[2]) + up], b]);
  const FLOW = { power: [hop(P.psu, P.mb)], load: [hop(P.ssd, P.ram, 2.4)], work: [hop(P.ram, P.cpu), hop(P.cpu, P.ram, 2.6)], draw: [hop(P.cpu, P.gpu)], show: [curve([P.gpu, [2.5, 4, 3], [5.5, 3, 2.4], P.mon])] };
  const N = 14, bits = dots(root, N * 2, .16, 0xff5a1f);
  let e = st.explode / 100, t = 0, spin = 0, shown = '';
  return {
    G, cable, cs, mon, scr, fans: { cooler: [f1], gpu: f2, fan: [f3] },   // บทประกอบและซ่อมใช้ต่อ; st.own = วาดจอเอง
    update(dt) {
      t += st.playing ? dt : 0;
      e = mix(e, st.explode / 100, 1 - Math.exp(-dt * 8));
      const off = st.fault, dead = off === 'psu', s = sim(st.load);
      for (const k in G) { G[k].position.z = G[k].z0 + (outBy[k] || 0) * e; G[k].visible = k !== off; }
      if (off === 'cpu') G.cooler.visible = false;
      cable.visible = !dead; cable.scale.z = 1;
      spin += st.playing && !dead ? dt * s.fan / 240 : 0;
      f1.rotation.z = f3.rotation.z = -spin; f2.forEach(f => f.rotation.z = -spin * .8);
      const mode = FAULTS[off].screen, key = mode + (mode === 'ok' ? s.temp : '') + (document.fonts?.status || '');
      if (!st.own && key !== shown) { shown = key; scr.redraw(mode, s.temp); }
      const paths = FLOW[st.flow];
      bits.mesh.visible = !!paths && off === 'none';
      if (paths) bits.set(i => { const c = paths[i % paths.length], q = (i / (N * 2) * 1 + t * .45) % 1, p = c.getPoint(q); return [p.x, p.y, p.z, Math.sin(q * Math.PI) * .7 + .4]; });
    }
  };
}

function flowMap() {
  const b = (x, y, t, s, f) => `<g><rect x="${x}" y="${y}" width="86" height="46" rx="8" fill="${f}" stroke="#1b2233" stroke-width="2"/><text x="${x + 43}" y="${y + 21}" text-anchor="middle" font-weight="600" font-size="14">${t}</text><text x="${x + 43}" y="${y + 37}" text-anchor="middle" font-size="11">${s}</text></g>`;
  return `<svg viewBox="0 0 372 150" role="img" aria-label="ข้อมูลเดินทางจาก SSD ไป RAM ไปซีพียู ไปการ์ดจอ และออกจอภาพ"><g fill="none" stroke="var(--acc)" stroke-width="3"><path d="M94 33h40m-9-6l9 6-9 6M230 27h40m-9-6l9 6-9 6M274 41h-40m9-6l-9 6 9 6M317 60v32m-6-9l6 9 6-9M270 117h-40m9-6l-9 6 9 6"/></g>
  ${b(6, 10, 'SSD', 'เก็บถาวร', '#d6e8f5')}${b(140, 10, 'RAM', 'พักชั่วคราว', '#dfe6fb')}${b(278, 10, 'ซีพียู', 'ประมวลผล', '#ffe2cc')}${b(278, 94, 'การ์ดจอ', 'สร้างภาพ', '#ffe2cc')}${b(140, 94, 'จอภาพ', 'แสดงผล', '#e2f2e6')}</svg>`;
}

export default {
  id: 'parts', title: 'ส่วนประกอบคอมพิวเตอร์', en: 'Inside the computer',
  view: { from: [9, 8.5, 25], at: [3.9, 4.3, 0], size: [18.6, 11.5], turn: 65 },
  state: { explode: 30, load: 20, fault: 'none', flow: null },
  build,
  live: st => { const s = sim(st.load); return st.fault === 'none' ? `<b>เครื่องทำงานปกติ</b><span>ซีพียู ${s.temp}°C</span>` : `<b>ถอด ${FAULTS[st.fault].name} ออก</b><span>${{ none: 'ไม่มีภาพ', boot: 'บูตไม่ได้', off: 'เปิดไม่ติด' }[FAULTS[st.fault].screen]}</span>`; },
  parts: [
    { id: 'cpu', key: 1, name: 'ซีพียู', en: 'CPU', at: [.4, -.4, .15], text: 'สมองของเครื่อง ทำตามคำสั่งและคำนวณข้อมูลทั้งหมด' },
    { id: 'cooler', key: 1, name: 'ชุดระบายความร้อนซีพียู', short: 'พัดลมซีพียู', en: 'CPU cooler', at: [-.5, .6, .6], text: 'ดึงความร้อนออกจากซีพียู ต้องทาซิลิโคนนำความร้อนระหว่างผิวสัมผัส' },
    { id: 'ram', key: 1, name: 'แรม (RAM)', short: 'RAM', en: 'Memory', at: [.8, 1.2, .3], text: 'พักข้อมูลที่กำลังใช้งาน เร็วมาก แต่ข้อมูลหายเมื่อปิดเครื่อง' },
    { id: 'ssd', key: 1, name: 'เอสเอสดี (SSD)', short: 'SSD', en: 'Storage', at: [-.9, 0, .1], text: 'เก็บไฟล์ โปรแกรม และระบบปฏิบัติการไว้ถาวร ปิดเครื่องแล้วข้อมูลยังอยู่' },
    { id: 'gpu', key: 1, name: 'การ์ดจอ', en: 'Graphics card', at: [1.6, -.4, 1], text: 'คำนวณและสร้างภาพส่งไปที่จอ จำเป็นกับงาน 3 มิติ ตัดต่อ และเกม' },
    { id: 'mb', key: 1, name: 'เมนบอร์ด', en: 'Mainboard', at: [2.4, -2.6, .1], text: 'แผงวงจรหลัก เชื่อมทุกชิ้นส่วนให้ส่งไฟและข้อมูลถึงกัน' },
    { id: 'psu', key: 1, name: 'พาวเวอร์ซัพพลาย', short: 'PSU', en: 'Power supply', at: [-.8, -.2, 1.5], text: 'แปลงไฟบ้าน 220 V เป็นไฟกระแสตรงแรงดันต่ำที่ชิ้นส่วนใช้ ห้ามแกะฝาออกเอง' },
    { id: 'fan', name: 'พัดลมเคส', en: 'Case fan', text: 'พาลมเย็นเข้าและไล่ลมร้อนออกจากตัวเครื่อง' },
    { id: 'case', name: 'เคส', en: 'Case', text: 'โครงยึดและป้องกันชิ้นส่วนทั้งหมด' },
    { id: 'monitor', key: 1, name: 'จอภาพ', en: 'Monitor', at: [1, 5.8, .1], text: 'อุปกรณ์แสดงผล รับสัญญาณภาพจากการ์ดจอ' }
  ],
  overview: `<p class="lead">คอมพิวเตอร์ทุกเครื่อง ตั้งแต่โทรศัพท์ถึงเครื่องเซิร์ฟเวอร์ มีชิ้นส่วนหลักชุดเดียวกัน ต่างกันที่ขนาดและความเร็ว</p>
  <p>โมเดลนี้เปิดฝาข้างให้เห็นด้านใน ลองเลื่อน "แยกชิ้นส่วน" ในแท็บปรับค่า แล้วดูว่าแต่ละชิ้นอยู่ตรงไหน</p>
  <figure><figcaption>ข้อมูลเดินทางอย่างไรเมื่อเปิดโปรแกรม</figcaption>${flowMap()}</figure>
  <h3>RAM กับ SSD ต่างกันอย่างไร</h3>
  <p>SSD เหมือน<b>ตู้เก็บหนังสือ</b> เก็บได้มากและเก็บถาวร ส่วน RAM เหมือน<b>โต๊ะเรียน</b> หยิบใช้ได้เร็วแต่พื้นที่จำกัด เลิกเรียนแล้วต้องเก็บโต๊ะให้ว่าง</p>
  <table><thead><tr><th></th><th>RAM</th><th>SSD</th></tr></thead><tbody><tr><td>หน้าที่</td><td>พักข้อมูลที่ใช้อยู่</td><td>เก็บข้อมูลถาวร</td></tr><tr><td>ความเร็ว</td><td>เร็วกว่ามาก</td><td>ช้ากว่า</td></tr><tr><td>ปิดเครื่อง</td><td>ข้อมูลหาย</td><td>ข้อมูลยังอยู่</td></tr></tbody></table>
  <p class="danger"><b>ก่อนเปิดฝาเครื่องจริง</b> ปิดเครื่อง ถอดปลั๊ก แล้วแตะโลหะที่ตัวเคสเพื่อคายไฟฟ้าสถิต ห้ามแกะฝาพาวเวอร์ซัพพลาย เพราะด้านในอาจมีไฟแรงสูงค้างอยู่</p>`,
  steps: [
    { title: 'กดปุ่มเปิดเครื่อง', text: 'พาวเวอร์ซัพพลายแปลงไฟบ้านแล้วจ่ายไฟแรงดันต่ำให้เมนบอร์ดและทุกชิ้นส่วน', set: { flow: 'power', fault: 'none', explode: 0 }, focus: 'psu' },
    { title: 'โหลดจาก SSD เข้า RAM', text: 'ระบบปฏิบัติการและโปรแกรมที่เก็บใน SSD ถูกคัดลอกมาไว้ใน RAM เพื่อให้เรียกใช้ได้เร็ว', set: { flow: 'load', fault: 'none', explode: 0 }, focus: 'ram' },
    { title: 'ซีพียูประมวลผล', text: 'ซีพียูอ่านคำสั่งและข้อมูลจาก RAM คำนวณ แล้วเขียนผลกลับ วนแบบนี้หลายพันล้านครั้งต่อวินาที', set: { flow: 'work', fault: 'none', explode: 0 }, focus: 'cpu' },
    { title: 'การ์ดจอสร้างภาพ', text: 'ซีพียูสั่งว่าต้องวาดอะไร การ์ดจอคำนวณสีของจุดภาพทุกจุดบนหน้าจอพร้อม ๆ กัน', set: { flow: 'draw', fault: 'none', explode: 0 }, focus: 'gpu' },
    { title: 'แสดงผลบนจอ', text: 'การ์ดจอส่งภาพออกทางสายไปที่จอ โดยทั่วไป 60 ภาพต่อวินาทีหรือมากกว่า ตาจึงเห็นเป็นภาพเคลื่อนไหว', set: { flow: 'show', fault: 'none', explode: 0 }, focus: 'monitor' }
  ],
  leaveSteps: { flow: null, explode: 30 },
  controls: [
    { type: 'range', key: 'explode', label: 'แยกชิ้นส่วน', min: 0, max: 100, step: 1, fmt: v => Math.round(v) + '%' },
    { type: 'range', key: 'load', label: 'งานที่ซีพียูทำ', min: 0, max: 100, step: 1, fmt: v => v + '%' },
    { type: 'seg', key: 'fault', label: 'ลองถอดชิ้นส่วนออก', options: Object.keys(FAULTS).map(k => [k, FAULTS[k].name]) }
  ],
  readout: st => {
    const s = sim(st.load), f = FAULTS[st.fault], run = st.fault === 'none';
    return {
      big: run ? [s.temp + '°C', 'อุณหภูมิซีพียู (ค่าจำลอง)'] : [{ none: 'ไม่มีภาพ', boot: 'บูตไม่ได้', off: 'เปิดไม่ติด' }[f.screen], 'อาการที่พบ'],
      rows: run ? [['ความเร็วพัดลม', s.fan.toLocaleString() + ' รอบ/นาที'], ['งานของซีพียู', st.load + '%']] : [['ชิ้นที่ถอด', f.name], ['ไฟเข้าเครื่อง', st.fault === 'psu' ? 'ไม่มี' : 'มี']],
      note: run ? (s.temp > 68 ? 'งานหนักทำให้ซีพียูร้อนขึ้น พัดลมจึงหมุนเร็วขึ้น ถ้าฝุ่นอุดตันเครื่องจะร้อนและทำงานช้าลง' : f.text) : f.text,
      warn: !run
    };
  },
  quiz: [
    { q: 'ปิดเครื่องแล้ว ข้อมูลในชิ้นส่วนใดหายไป', c: ['SSD', 'RAM', 'ฮาร์ดดิสก์', 'แฟลชไดรฟ์'], a: 1, why: 'RAM ต้องมีไฟเลี้ยงตลอดเวลาจึงจะเก็บข้อมูลไว้ได้' },
    { q: 'กดเปิดแล้วพัดลมหมุนแต่ไม่มีภาพ ควรตรวจอะไรก่อน', c: ['เปลี่ยนเมาส์', 'ลงโปรแกรมใหม่', 'สายจอ RAM และการ์ดจอ', 'เปลี่ยนเคส'], a: 2, why: 'พัดลมหมุนแปลว่ามีไฟเข้า ให้ตรวจสายจอ แล้วถอดเสียบ RAM และการ์ดจอใหม่ โดยปิดเครื่องและถอดปลั๊กก่อน' },
    { q: 'ชิ้นส่วนใดแปลงไฟบ้านให้คอมพิวเตอร์ใช้', c: ['เมนบอร์ด', 'ซีพียู', 'พาวเวอร์ซัพพลาย', 'การ์ดจอ'], a: 2, why: 'พาวเวอร์ซัพพลายแปลงไฟกระแสสลับ 220 V เป็นไฟกระแสตรงแรงดันต่ำ' },
    { q: 'จอขึ้นว่าไม่พบอุปกรณ์สำหรับบูต น่าจะเกี่ยวกับอะไร', c: ['SSD หรือระบบปฏิบัติการ', 'พัดลมเคส', 'ลำโพง', 'คีย์บอร์ด'], a: 0, why: 'เครื่องหาระบบปฏิบัติการซึ่งเก็บอยู่ใน SSD ไม่พบ' },
    { q: 'ก่อนถอดเปลี่ยน RAM ต้องทำอะไร', c: ['เปิดเครื่องค้างไว้', 'ปิดเครื่อง ถอดปลั๊ก คายไฟฟ้าสถิต', 'ฉีดน้ำทำความสะอาด', 'ถอดจอภาพก่อน'], a: 1, why: 'ป้องกันไฟดูดและไฟฟ้าสถิตที่ทำให้ชิ้นส่วนเสียหาย' }
  ]
};
