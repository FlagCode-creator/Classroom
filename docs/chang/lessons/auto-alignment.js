import { THREE, D, add, many, group, mat, box, cyl, poly, slab, rbox, ring, curve, tube, bolts, dots, paint, clamp, mix } from '../kit.js';
import { ds, metals } from './engine-kit.js';
import { makeWheel, makeDisc, strut, ease } from './chassis-kit.js';
import { screen, ink } from './show-kit.js';

const H = Math.PI / 2, SPEC = { camber: [-1.2, .2], caster: [2, 5], toe: [-.1, .3] };
/** ผลของมุมล้อ: การสึกของดอกยางด้านในและนอก แรงคืนพวงมาลัย และรถดึง */
export function align(st) {
  const inn = clamp(1 + Math.max(0, -st.camber - 1.2) * .7 + Math.max(0, -st.toe - .1) * 1.4, 1, 6), out = clamp(1 + Math.max(0, st.camber - .2) * .7 + Math.max(0, st.toe - .3) * 1.4, 1, 6), ok = k => st[k] >= SPEC[k][0] - 1e-9 && st[k] <= SPEC[k][1] + 1e-9;
  return { inn, out, life: 50000 / Math.max(inn, out), back: st.caster, side: Math.abs(st.toe) * Math.PI / 180 * 1000, good: ok('camber') && ok('caster') && ok('toe'), ok };
}

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu } = metals(), S = [-1, 1], X = 5.6, R = 2.7, dark = mat(0x3d4652, 'powder');
  add(root, box(3.4, .24, 9), mat(0x3b4a5a, 'powder'), { at: [-X, -R - .12, 0], part: 'rack' }); add(root, box(3.4, .24, 9), mat(0x3b4a5a, 'powder'), { at: [X, -R - .12, 0], part: 'rack' }); for (const s of S) { add(root, cyl(1.5, .12), steel, { at: [s * X, -R + .02, 0], part: 'rack' }); many(root, box(.08, .03, .3), mat(0xffd34a), Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2; return [s * X + 1.32 * Math.sin(a), -R + .1, 1.32 * Math.cos(a), 0, a, 0]; }), { hull: false, part: 'rack' }); }
  add(root, rbox(7, .7, 1.4, .12), dark, { at: [0, -.9, -.4], part: 'frame' }); for (const s of S) { add(root, rbox(.7, 5, .9, .1), dark, { at: [s * 2.7, 1.3, -.4], part: 'frame' }); add(root, slab(poly([[0, 1.1], [0, .5], [s * 2.1, -.2], [0, -.5], [0, -1.1], [s * 2.5, -.35], [s * 2.6, .25]]), .22, .1), dark, { at: [s * 2.9, 2.3, -.3], rot: [-H, 0, 0], part: 'arm' }); add(root, slab(poly([[0, 1.5], [0, .8], [s * 1.8, -.2], [0, -.7], [0, -1.4], [s * 2.3, -.35], [s * 2.4, .25]]), .26, .13), dark, { at: [s * 2.9, -1.35, -.3], rot: [-H, 0, 0], part: 'arm' }); }
  add(root, cyl(.2, 6), steel, { at: [0, -.55, 1.5], rot: [0, 0, H], part: 'tie' }); const tr = S.map(() => strut(root, .12, steel, { part: 'tie' })), nut = S.map(() => add(root, cyl(.24, .4, .24, 6), brass, { part: 'tie' }));
  // ล้อ: caster แกนเอนหน้าหลัง camber ล้มเข้าออก toe หันเข้า
  const wh = S.map(s => { const p = group(root, { at: [s * X, 0, 0] }), t = group(p), c = group(t), kn = group(c, { part: 'knuckle' }); add(kn, slab(poly([[-.4, -1.3], [.4, -1.3], [.55, 0], [.35, 2.2], [-.35, 2.2], [-.55, 0]]), .4, .2), forged, { at: [-s * 1.1, 0, 0], rot: [0, H, 0] }); const kp = group(t, { at: [-s * 1.1, 0, 0], part: 'pin' }); add(kp, cyl(.07, 7.4), new THREE.MeshBasicMaterial({ color: 0xff5a2c }), { hull: false }); for (const y of [-1.25, 2.3]) add(kp, new THREE.SphereGeometry(.28, 20, 16), steel, { at: [0, y, 0] }); const dk = makeDisc(c, { R: 1.5, ri: .6, t: .26, at: [-s * .5, 0, 0], rot: [0, H, 0] }), w = makeWheel(c, { R, r: 1.7, w: 1.75, rot: [0, s * H, 0], part: 'wheel' }); add(c, cyl(.05, 7.6), new THREE.MeshBasicMaterial({ color: 0x2f8fff }), { at: [s * .95, 0, 0], hull: false, part: 'camberline' }); add(c, cyl(.05, 7.6), new THREE.MeshBasicMaterial({ color: 0x24a35a }), { at: [0, R + .3, 0], rot: [H, 0, 0], hull: false, part: 'toeline' }); const wear = [-1, 1].map(q => { const m = new THREE.MeshBasicMaterial({ color: 0xff3a1a, transparent: true, opacity: 0, toneMapped: false }); add(c, new THREE.CylinderGeometry(R + .025, R + .025, .42, 60, 1, true), m, { at: [s * q * .55, 0, 0], rot: [0, 0, H], hull: false, shadow: false, part: 'tyre' }); return m; }); return { p, t, c, kp, dk, w, wear, s }; });
  // เส้นอ้างอิงตั้งฉาก
  for (const s of S) { many(root, box(.05, .3, .05), new THREE.MeshBasicMaterial({ color: 0x23303d }), Array.from({ length: 13 }, (_, i) => [s * (X + .95), -3 + i * .55, 0]), { hull: false, part: 'camberline' }); many(root, box(.05, .05, .3), new THREE.MeshBasicMaterial({ color: 0x23303d }), Array.from({ length: 13 }, (_, i) => [s * X, R + .3, -3.3 + i * .55]), { hull: false, part: 'toeline' }); }
  // หัวจับเซนเซอร์ตั้งศูนย์
  for (const w of wh) { const h = group(w.c, { at: [w.s * 1.5, 0, 0], part: 'sensor' }); for (const a of [0, 1, 2, 3]) add(h, box(.12, 1.7, .16), mat(0xf0c02e, 'paint'), { at: [0, Math.cos(a * H + .78) * .85, Math.sin(a * H + .78) * .85], rot: [a * H + .78, 0, 0] }); add(h, rbox(.5, .9, .9, .1), mat(0x2f6fb8, 'gloss'), { at: [w.s * .35, 0, 0] }); add(h, box(.04, .3, .5), mat(0x9fe8ff, 'gloss', { emissive: 0x2a7f9a }), { at: [w.s * .62, .15, 0] }); }
  const scr = screen(root, { at: [0, 6.1, -2], w: 10.6, h: 3.9, px: 100, draw: (g, w, h) => { const q = align(st); g.fillStyle = '#16222e'; g.fillRect(0, 0, w, h); ink(g, 'เครื่องตั้งศูนย์', 30, 52, 42, '#ffd58a'); ink(g, q.good ? 'ผ่าน' : 'ต้องปรับ', w - 30, 52, 42, q.good ? '#35c07a' : '#ff6a4a', 'right'); [['camber', 'แคมเบอร์', -5, 5], ['caster', 'แคสเตอร์', -2, 10], ['toe', 'โท', -2, 2]].forEach(([k, n, a, b], i) => { const y = 92 + i * 96, X = v => 250 + (v - a) / (b - a) * 560; ink(g, n, 30, y + 42, 40); g.fillStyle = '#2b3b4b'; g.fillRect(250, y + 10, 560, 40); g.fillStyle = '#2c7d53'; g.fillRect(X(SPEC[k][0]), y + 10, X(SPEC[k][1]) - X(SPEC[k][0]), 40); g.fillStyle = q.ok(k) ? '#fff' : '#ff6a4a'; g.fillRect(X(clamp(st[k], a, b)) - 6, y, 12, 60); ink(g, (st[k] > 0 ? '+' : '') + (+st[k]).toFixed(1) + '°', w - 30, y + 44, 42, q.ok(k) ? '#fff' : '#ff8a6a', 'right'); }); } });
  let a = [0, 0, 0], last = '', roll = 0;
  return {
    update(dt) {
      const q = align(st), run = st.playing ? dt : 0; a = a.map((v, i) => ease(v, [st.camber, st.caster, st.toe][i], dt)); roll += run * 1.2; const [cm, cs, to] = a;
      wh.forEach((w, i) => { const s = w.s; w.t.rotation.y = s * -to * 5 * D * 1; w.t.rotation.x = 0; w.c.rotation.z = -s * cm * 2.4 * D; w.kp.rotation.x = -cs * 2 * D; w.w.rotation.set(0, s * H, -s * roll, 'YXZ'); w.dk.g.rotation.set(0, H, -roll, 'YXZ'); w.wear[s > 0 ? 0 : 1].opacity = clamp((q.inn - 1) / 3) * .75; w.wear[s > 0 ? 1 : 0].opacity = clamp((q.out - 1) / 3) * .75; const an = s * -to * 5 * D, ex = s * (X - 1.1) + Math.sin(an) * 1.5, ez = 1.5 * Math.cos(an); tr[i]([s * 3, -.55, 1.5], [ex, -.55, ez]); nut[i].position.set(mix(s * 3, ex, .55), -.55, 1.5); nut[i].rotation.set(to * 4, 0, H); });
      const now = [st.camber, st.caster, st.toe].join(); if (now !== last) { last = now; scr(); }
    }
  };
}

const N = { camber: -.5, caster: 3.5, toe: .1 };
export default {
  id: 'alignment', title: 'มุมล้อและการตั้งศูนย์', en: 'Wheel alignment',
  view: { from: [3, 8, 29], at: [0, 2.2, 0], size: [19, 14.8], turn: 65 },
  hint: 'มุมในภาพขยายเกินจริงเพื่อให้มองเห็น',
  state: { ...N }, build,
  live: st => { const q = align(st); return `<b>${q.good ? 'ศูนย์ล้ออยู่ในเกณฑ์' : 'มุมล้อเกินเกณฑ์'}</b><span>คาดว่ายางใช้ได้ ${Math.round(q.life / 1000)},000 กม.</span>`; },
  parts: [
    { id: 'camberline', key: 1, name: 'แนวแคมเบอร์', en: 'Camber', at: [-.95, 3.6, 0], text: 'มองจากหน้ารถ เส้นสีฟ้าคือแนวล้อ เส้นประดำคือแนวดิ่ง ล้มเข้าหารถเป็นลบ ล้มออกเป็นบวก' },
    { id: 'pin', key: 1, name: 'แกนเลี้ยว (แคสเตอร์)', en: 'Caster', at: [0, 3.2, 0], text: 'มองจากข้างรถ แกนสีส้มเอนไปข้างหลังเหมือนตะเกียบจักรยาน ทำให้พวงมาลัยคืนเอง' },
    { id: 'toeline', key: 1, name: 'แนวโท', en: 'Toe', at: [0, 3, 3.4], text: 'มองจากข้างบน เส้นสีเขียวคือแนวล้อ ปลายหน้าหุบเข้าเป็นบวก กางออกเป็นลบ' },
    { id: 'tie', key: 1, name: 'คันชักปรับโท', en: 'Tie-rod adjuster', at: [-3.4, -.4, 1.6], text: 'หมุนเกลียวให้ยาวหรือสั้นลง เป็นจุดที่ปรับบ่อยที่สุด' },
    { id: 'wheel', name: 'ล้อ', en: 'Wheel', text: 'ก่อนตั้งศูนย์ต้องถ่วงล้อและตรวจว่ากระทะไม่คด' },
    { id: 'tyre', key: 1, still: 2, name: 'หน้ายาง', en: 'Tyre tread', at: [2.6, 0.0, 0.9], text: 'แถบสีแดงคือด้านที่สึกเร็ว ดูรอยสึกแล้วเดามุมที่ผิดได้' },
    { id: 'arm', key: 1, name: 'ปีกนก', en: 'Control arm', at: [-3.6, 2.5, .3], text: 'หลายรุ่นมีแผ่นรองหรือน็อตเยื้องศูนย์ให้ปรับแคมเบอร์และแคสเตอร์' },
    { id: 'knuckle', name: 'ดุมเลี้ยว', en: 'Knuckle', text: 'คดจากการชนแล้วปรับอย่างไรก็ไม่เข้า ต้องเปลี่ยน' },
    { id: 'disc', name: 'จานเบรก', en: 'Disc', text: 'หมุนไปกับล้อ' },
    { id: 'frame', name: 'คานหน้า', en: 'Crossmember', text: 'ยึดช่วงล่างกับตัวถัง' },
    { id: 'sensor', key: 1, name: 'หัววัดมุม', en: 'Alignment head', at: [.4, .5, .3], text: 'หนีบกับกระทะล้อ ส่งค่าไปที่เครื่อง' },
    { id: 'rack', name: 'แท่นและจานหมุน', en: 'Turntable', text: 'ให้ล้อหันได้อิสระขณะวัด' },
    { id: 'screen', key: 1, name: 'จอค่ามุมล้อ', en: 'Readout', at: [-4.9, .6, .2], text: 'แถบสีเขียวคือเกณฑ์ตัวอย่าง ของจริงดูตามคู่มือรถ' }
  ],
  overview: `<p class="lead">ล้อไม่ได้ตั้งตรงเป๊ะ แต่เอียงอย่างตั้งใจสามมุม ผิดไปเพียงครึ่งองศา ยางก็สึกเร็วขึ้นหลายเท่า</p>
  <h3>สามมุม สามด้านที่มอง</h3><table><thead><tr><th>มุม</th><th>มองจาก</th><th>ผิดแล้ว</th></tr></thead><tbody><tr><td>แคมเบอร์</td><td>หน้ารถ</td><td>ยางสึกขอบเดียว</td></tr><tr><td>แคสเตอร์</td><td>ข้างรถ</td><td>พวงมาลัยไม่คืน หรือหนัก</td></tr><tr><td>โท</td><td>บนรถ</td><td>ยางสึกเป็นฟันเลื่อย กินน้ำมัน</td></tr></tbody></table>
  <h3>โทผิดนิดเดียวแย่แค่ไหน</h3><p>โท 1 องศา ล้อถูกลากไปด้านข้าง 17 เมตรในทุก 1 กิโลเมตร (1,000 × sin 1° = 17.5)</p>
  <h3>ลำดับการตั้ง</h3><ol><li>ตรวจลมยาง ลูกหมาก ลูกปืน</li><li>ปรับแคสเตอร์</li><li>ปรับแคมเบอร์</li><li>ปรับโทเป็นอย่างสุดท้าย เพราะสองมุมแรกทำให้โทเปลี่ยน</li></ol>
  <div class="danger"><b>ความปลอดภัย</b> ลูกหมากหลวมห้ามตั้งศูนย์ ต้องเปลี่ยนก่อน ขันน็อตคันชักด้วยประแจปอนด์และตรวจซ้ำก่อนนำรถออกวิ่ง</div>`,
  steps: [
    { title: 'แคมเบอร์', text: 'มองจากหน้ารถ ล้อล้มเข้าด้านบน ขอบในสึก', set: { ...N, camber: -4 }, focus: 'camberline' },
    { title: 'แคสเตอร์', text: 'แกนเลี้ยวเอนไปหลัง พวงมาลัยจึงคืนเอง', set: { ...N, caster: 8 }, focus: 'pin' },
    { title: 'โทอิน', text: 'หน้าล้อหุบเข้า ขอบนอกสึก', set: { ...N, toe: 1.6 }, focus: 'toeline' },
    { title: 'ปรับที่คันชัก', text: 'หมุนเกลียวให้โทกลับเข้าแถบสีเขียว', set: { ...N, toe: .8 }, focus: 'tie' },
    { title: 'อยู่ในเกณฑ์', text: 'ทุกค่าอยู่ในแถบสีเขียว ยางสึกเสมอ', set: { ...N }, focus: 'screen' }
  ],
  controls: [
    { type: 'range', key: 'camber', label: 'แคมเบอร์', min: -5, max: 5, step: .1, fmt: v => (+v).toFixed(1) + '°' },
    { type: 'range', key: 'caster', label: 'แคสเตอร์', min: -2, max: 10, step: .1, fmt: v => (+v).toFixed(1) + '°' },
    { type: 'range', key: 'toe', label: 'โท', min: -2, max: 2, step: .05, fmt: v => (+v).toFixed(2) + '° ' + (v > 0 ? 'หุบเข้า' : v < 0 ? 'กางออก' : '') }
  ],
  readout: st => { const q = align(st); return { big: [Math.round(q.life / 1000) + ',000 กม.', 'อายุยางโดยประมาณ'], rows: [['ขอบในสึกเร็ว', q.inn.toFixed(1) + ' เท่า'], ['ขอบนอกสึกเร็ว', q.out.toFixed(1) + ' เท่า'], ['ล้อถูกลากข้างต่อ 1 กม.', q.side.toFixed(1) + ' ม.'], ['พวงมาลัยคืนเอง', q.back < 1 ? 'ไม่คืน รถส่าย' : q.back > 6 ? 'คืนแรง พวงมาลัยหนัก' : 'พอดี']], note: q.good ? 'เกณฑ์ในบทนี้เป็นค่าตัวอย่าง: แคมเบอร์ −1.2 ถึง 0.2 แคสเตอร์ 2 ถึง 5 โท −0.1 ถึง 0.3 องศา' : 'ปรับค่าที่เป็นสีแดงบนจอให้กลับเข้าแถบสีเขียว ปรับโทเป็นอย่างสุดท้าย', warn: !q.good }; },
  quiz: [
    { q: 'ยางหน้าสึกขอบในทั้งสองล้อ ควรสงสัยอะไร', c: ['แคมเบอร์ลบมากเกินหรือโทกางออก', 'ลมยางแข็ง', 'แคสเตอร์มาก', 'เบรกติด'], a: 0, why: 'น้ำหนักและการลากไปอยู่ที่ขอบใน' },
    { q: 'มุมใดทำให้พวงมาลัยคืนตรงเอง', c: ['แคมเบอร์', 'แคสเตอร์', 'โท', 'ไม่มี'], a: 1, why: 'เหมือนล้อหน้าจักรยานที่แกนเอนไปหลัง' },
    { q: 'ควรปรับมุมใดเป็นลำดับสุดท้าย', c: ['แคสเตอร์', 'แคมเบอร์', 'โท', 'ใดก็ได้'], a: 2, why: 'ปรับสองมุมแรกแล้วโทเปลี่ยนตาม' },
    { q: 'ก่อนตั้งศูนย์ต้องตรวจอะไร', c: ['ลมยางและลูกหมาก', 'น้ำฉีดกระจก', 'ไฟหน้า', 'แอร์'], a: 0, why: 'หลวมหรือลมไม่เท่ากัน ค่าที่วัดจะผิด' },
    { q: 'โทมีค่าบวกหมายถึงอะไร', c: ['ปลายหน้าล้อหุบเข้าหากัน', 'ปลายหน้าล้อกางออก', 'ล้อล้มออก', 'ล้อลอย'], a: 0, why: 'เรียกว่าโทอิน' }
  ]
};
