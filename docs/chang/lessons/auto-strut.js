import { THREE, D, add, many, group, mat, clear, box, cyl, ball, poly, slab, rbox, ring, coil, lathe, curve, tube, bolts, clamp, mix } from '../kit.js';
import { ds, metals } from './engine-kit.js';
import { makeWheel, makeDisc, strut, meet, ease } from './chassis-kit.js';
import { half, screen, ink } from './show-kit.js';

const H = Math.PI / 2, IN = [1.7, -1.05], TOP = [2.55, 5.5], BJ0 = [4.7, -1.35], LEN = Math.hypot(...BJ0.map((v, i) => v - IN[i]));
/** ตำแหน่งช่วงล่างเมื่อล้อขยับ z (หน่วยภาพ บวก = ยุบ): ลูกหมากล่าง มุมแคมเบอร์ และความยาวโช้ค */
export function pose(z) {
  const y = BJ0[1] + z, x = IN[0] + Math.sqrt(LEN ** 2 - (y - IN[1]) ** 2), len = Math.hypot(TOP[0] - x, TOP[1] - y), a0 = Math.atan2(BJ0[0] - TOP[0], TOP[1] - BJ0[1]), a = Math.atan2(x - TOP[0], TOP[1] - y);
  return { bj: [x, y], len, tilt: a - a0, camber: -(a - a0) / D };
}
const FAULTS = { mount: '<b>เบ้าโช้คแตก</b> ดังกึกตอนหมุนพวงมาลัยหรือตกหลุม พวงมาลัยฝืด', leak: '<b>โช้ครั่ว</b> รถเด้งหลายครั้ง มีคราบน้ำมันที่กระบอก เปลี่ยนเป็นคู่ซ้ายขวา', ball: '<b>ลูกหมากปีกนกหลวม</b> ดังกุกกัก ล้อส่าย หลุดแล้วล้อพับ อันตรายมาก' };

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu, cut, hole } = metals(), R = 2.55, body = mat(0x2f8f7a, 'paint'), dark = mat(0x3d4652, 'powder');
  // ตัวถังส่วนหน้าและเบ้ารับ
  for (const s of [-1, 1]) { add(root, slab(poly([[s * 1.35, 5.95], [s * 1.35, 5.65], [s * 1.7, 5.65], [s * 1.7, 2.2], [s * 1.1, .4], [s * .7, .4], [s * 1.35, 2.5]]), 2.4, .6), body, { part: 'body' }); add(root, slab(ringS(TOP[0] * s, .55, 1.15), .22, .11), body, { at: [0, 5.8, 0], rot: [H, 0, 0], part: 'body' }); } add(root, rbox(3, .3, 2.2, .08), body, { at: [0, 5.75, -.5], part: 'body' }); add(root, rbox(3.9, .7, 1.7, .14), dark, { at: [0, -1, -.1], part: 'frame' }); for (const x of [-1.2, 1.2]) bolts(root, [[x, -.62, .3]], .17, { part: 'frame' });
  add(root, rbox(2.4, 1.5, 1.9, .2), mat(0x7d8792, 'cast'), { at: [0, .5, -.9], part: 'engine' }); for (let i = 0; i < 4; i++) add(root, box(2.2, .08, .1), mat(0x5b636e, 'cast'), { at: [0, .05 + i * .3, .07], part: 'engine' });
  add(root, cyl(.27, 5), steel, { at: [0, -.25, .95], rot: [0, 0, H], part: 'rack' });
  const S = [-1, 1], cor = S.map(s => {
    const up = group(root), wh = group(up, { rot: [0, 0, -s * Math.atan2(BJ0[0] - TOP[0], TOP[1] - BJ0[1])] }), kn = group(wh, { part: 'knuckle' });   // จุดกำเนิดของ up คือลูกหมากล่าง แกน y ชี้ไปเบ้าโช้ค
    add(kn, slab(poly([[0, -.1], [s * .35, -.05], [s * .75, 1.1], [s * .55, 2.1], [-s * .3, 3.6], [-s * 1, 3.4], [-s * .5, 2.2], [-s * .05, 1.3]]), .7, .35), mat(0x8b96a2, 'cast')); add(kn, cyl(.62, .9), mat(0x8b96a2, 'cast'), { at: [s * .7, 1.45, 0], rot: [0, 0, H] }); add(kn, slab(poly([[-.2, 0], [.2, 0], [.16, 1.2], [-.16, 1.2]]), .3, .15), mat(0x8b96a2, 'cast'), { at: [s * .1, 1.15, .1], rot: [H, 0, 0] }); add(up, ball(.3), steel, { part: 'ball' }); add(up, lathe([[.2, .1], [.36, .22], [.3, .42], [.16, .5]]), rubber, { part: 'ball' });
    const dk = makeDisc(wh, { R: 1.75, ri: .7, t: .3, at: [s * 1.3, 1.45, 0], rot: [0, H, 0] }), w = makeWheel(wh, { R, r: 1.7, w: 1.7, at: [s * 2.05, 1.45, 0], rot: [0, s * H, 0] }); add(wh, rbox(.9, 1.1, .8, .12), mat(0xc62f22, 'paint'), { at: [s * 1.2, 2.55, -.95], part: 'disc' });
    // กระบอกโช้คติดดุม ก้านติดเบ้า
    const tb = group(up, { at: [0, 2.6, 0], part: 'tube' }); half(tb, [[.36, 0], [.5, 0], [.5, 2.1], [.36, 2.1]], ds(0x2f3740, 'paint')); add(tb, cyl(.5, .1), mat(0x2f3740, 'paint')); add(tb, cyl(.35, 1.9, .35, 30, false, H, Math.PI), clear(0xe09a2a, .75), { at: [0, 1, -.01], part: 'oil' }); for (const y of [.15, .75]) add(tb, box(.34, .3, 1.1), forged, { at: [s * .1, y, 0] }), bolts(tb, [[s * .28, y, .5, H], [s * .28, y, -.55, -H]], .11); const seat = group(up, { at: [0, 3.7, 0], part: 'seat' }); add(seat, lathe([[.5, 0], [1.02, 0], [1.1, .14], [1.02, .16], [.98, .08], [.5, .08]]), mat(0x39414d, 'powder'));
    const spr = add(up, coil(.84, 2.4, 6, .1), mat(0xd8402c, 'paint'), { at: [0, 3.82, 0], part: 'spring' }), rod = group(up, { part: 'rod' }); add(rod, cyl(.12, 3.4), mat(0xeef1f4, 'steel'), { at: [0, -1.7, 0] }); add(rod, cyl(.34, .22), brass, { at: [0, -3.35, 0], part: 'piston' }); add(rod, lathe([[.12, 0], [.26, 0], [.32, .12], [.25, .22], [.32, .34], [.24, .5], [.12, .5]]), mat(0xf0c02e, 'rubber'), { at: [0, -.85, 0] });
    const top = group(up, { part: 'mount' }); add(top, lathe([[.13, -.22], [1, -.22], [1.05, -.1], [.95, -.05], [.62, .02], [.13, .02]]), mat(0x39414d, 'powder')); half(top, [[.2, .02], [.62, .02], [.7, .3], [.2, .34]], ds(0x23272f, 'rubber'), { cut: mat(0x4a525d, 'rubber') }); add(top, ring(.6, .4, .1), steel, { at: [0, .06, 0], rot: [H, 0, 0] }); bolts(top, [[0, .4, 0]], .17);
    const arm = group(root, { part: 'arm' }), L = LEN; add(arm, slab(poly([[-.1, -.95], [.25, -1.1], [L * .55, -.55], [L, -.26], [L + .28, 0], [L, .26], [L * .5, .45], [.25, 1.1], [-.1, .95], [.2, .55], [L * .42, 0], [.2, -.55]].map(([x, y]) => [x * s, y])), .26, .13), dark, { rot: [-H, 0, 0] }); for (const z of [-1, 1]) { add(arm, cyl(.3, .6), rubber, { at: [0, 0, z], rot: [H, 0, 0], part: 'bush' }); add(arm, cyl(.12, .8), steel, { at: [0, 0, z], rot: [H, 0, 0], part: 'bush' }); }
    return { s, up, wh, w, dk, seat, spr, rod, top, arm, tie: strut(root, .11, steel, { part: 'rack' }), link: strut(root, .08, steel, { part: 'bar' }), drv: strut(root, .17, mat(0xb8c0c8, 'turned'), { part: 'drive' }) };
  });
  const bar = add(root, tube(curve([[-3.3, -.9, 2], [-2.5, -1.2, 2.1], [-1.6, -1.6, 1.5], [1.6, -1.6, 1.5], [2.5, -1.2, 2.1], [3.3, -.9, 2]]), .12, 80), mat(0x3f86cf, 'paint'), { part: 'bar' }), bump = S.map(s => add(root, new THREE.CylinderGeometry(.5, .8, 1, 30).translate(0, .5, 0), mat(0x59626d, 'rubber'), { at: [s * 6.75, -2.7, 0], part: 'road' })); add(root, box(18, .2, 7), mat(0x7d8590, 'rubber'), { at: [0, -2.8, 0], part: 'road' });
  const scr = screen(root, { at: [0, 7.85, -2], w: 9, h: 2.6, px: 100, draw: (g, w, h) => { g.fillStyle = '#16222e'; g.fillRect(0, 0, w, h); S.forEach((s, i) => { const p = pose((i ? st.R : st.L) / 118), x = i ? 480 : 30; ink(g, i ? 'ล้อขวาในภาพ' : 'ล้อซ้ายในภาพ', x, 52, 36, '#ffd58a'); ink(g, `แคมเบอร์ ${p.camber > 0 ? '+' : ''}${p.camber.toFixed(1)}°`, x, 120, 44); ink(g, `โช้คยาว ${(p.len * 11.8).toFixed(0)} ซม.`, x, 190, 40, '#9fd8ff'); }); } });
  let z = [0, 0], t = 0, roll = 0, last = '', osc = [0, 0], vel = [0, 0];
  return {
    update(dt) {
      const run = st.playing ? dt : 0; t += run; roll += run * 1.5; const tg = [st.L / 40, st.R / 40]; z = z.map((v, i) => { if (!dt) return tg[i]; const k = 90, c = st.fault === 'leak' ? 1.4 : 15; vel[i] += (k * (tg[i] - v) - c * vel[i]) * Math.min(dt, .03); return v + vel[i] * Math.min(dt, .03); }); void osc;
      cor.forEach((c, i) => {
        const p = pose(z[i]), s = c.s, x = p.bj[0] * s, y = p.bj[1], wob = st.fault === 'ball' ? Math.sin(t * 15) * .02 : 0; c.up.position.set(x, y, 0); const an = Math.atan2(x - TOP[0] * s, TOP[1] - y); c.up.rotation.z = an + wob; const Y0 = 3.82, Y1 = p.len + (st.fault === 'mount' ? Math.abs(Math.sin(t * 9)) * .12 : 0) - .22; c.spr.scale.y = (Y1 - Y0) / 2.4; c.rod.position.y = p.len; c.top.position.y = p.len; const steer = st.steer * D; c.up.rotation.y = 0; c.w.rotation.set(0, s * H - steer, -s * roll, 'YXZ'); c.dk.g.rotation.set(0, H - steer, -roll, 'YXZ');
        c.arm.position.set(IN[0] * s, IN[1], 0); c.arm.rotation.z = Math.atan2(y - IN[1], (x - IN[0] * s) * s) * s; const q = c.wh.localToWorld(new THREE.Vector3(s * .1, 1.15, 1.2)); root.worldToLocal(q); c.tie([s * 2.4 - st.steer * .02, -.25, .95], [q.x - st.steer * .02, q.y, q.z]); c.link([s * 3.3, -.9 + z[i] * .5, 2], [x - s * .5, y + .2, .7]); const h = root.worldToLocal(c.wh.localToWorld(new THREE.Vector3(s * .7, 1.45, 0))); c.drv([s * 1.1, .4, -.3], h.toArray()); bump[i].scale.y = Math.max(.02, z[i] + .02);
      });
      const now = st.L + '|' + st.R; if (now !== last) { last = now; scr(); }
    }
  };
}
const ringS = (x, ri, ro) => { const s = new THREE.Shape(); s.absarc(x, 0, ro, 0, 7); const h = new THREE.Path(); h.absarc(x, 0, ri, 0, 7); s.holes.push(h); return s; };

const N = { L: 0, R: 0, steer: 0, fault: 'none' };
export default {
  id: 'strut', title: 'แม็กเฟอร์สันสตรัต', en: 'MacPherson strut',
  view: { from: [3, 7, 30], at: [0, 2.7, 0], size: [18, 16], turn: 60 },
  hint: 'ภาพขยายการขยับของล้อ 3 เท่า ค่าที่อ่านเป็นขนาดจริง',
  state: { ...N, R: 30 }, build,
  live: st => { const a = pose(st.L / 118), b = pose(st.R / 118); return `<b>${st.L || st.R ? 'ล้อขยับคนละระดับ' : 'รถจอดนิ่ง'}</b><span>แคมเบอร์ ${a.camber.toFixed(1)}° และ ${b.camber.toFixed(1)}°</span>`; },
  parts: [
    { id: 'mount', key: 1, name: 'เบ้าโช้คบน', en: 'Top mount', at: [-.7, .2, .2], text: 'ยางและลูกปืน ให้ทั้งชุดหมุนตามพวงมาลัยได้' },
    { id: 'spring', key: 1, name: 'สปริงขด', en: 'Coil spring', at: [-.8, 5, .3], text: 'รับน้ำหนักรถ สวมรอบโช้คจึงประหยัดที่' },
    { id: 'rod', key: 1, name: 'ก้านโช้ค', en: 'Damper rod', at: [.1, -1.2, .1], text: 'รับแรงด้านข้างด้วย จึงใหญ่กว่าโช้คธรรมดา' },
    { id: 'tube', key: 1, name: 'กระบอกโช้ค', en: 'Strut body', at: [-.5, 1.6, 0], text: 'ขันติดกับดุมล้อ ทำหน้าที่แทนปีกนกบน' },
    { id: 'oil', name: 'น้ำมันโช้ค', en: 'Damper oil', text: 'หน่วงการเด้ง' },
    { id: 'piston', name: 'ลูกสูบโช้ค', en: 'Piston', text: 'มีรูเล็กให้น้ำมันผ่าน' },
    { id: 'seat', name: 'จานรองสปริง', en: 'Spring seat', text: 'เชื่อมติดกระบอกโช้ค' },
    { id: 'arm', key: 1, name: 'ปีกนกล่าง', en: 'Lower arm', at: [-1.6, .15, .7], text: 'มีแขนเดียวต่อข้าง คุมล้อไม่ให้ถ่างหรือหุบ' },
    { id: 'bush', name: 'บูชยางปีกนก', en: 'Bushes', text: 'แตกแล้วรถส่ายตอนเบรก' },
    { id: 'ball', key: 1, name: 'ลูกหมากล่าง', en: 'Ball joint', at: [0, .2, .3], text: 'หมุนได้รอบทิศ เส้นจากลูกหมากถึงเบ้าบนคือแกนเลี้ยว' },
    { id: 'knuckle', key: 1, name: 'ดุมเลี้ยว', en: 'Knuckle', at: [-.4, 1.9, .4], text: 'ยึดล้อ จานเบรก และโช้คเข้าด้วยกัน' },
    { id: 'wheel', name: 'ล้อ', en: 'Wheel', text: 'หมุนรอบดุม' },
    { id: 'tyre', name: 'ยาง', en: 'Tyre', text: 'สัมผัสพื้นเพียงเท่าฝ่ามือ' },
    { id: 'disc', name: 'เบรก', en: 'Brake', text: 'จานและคาลิปเปอร์ยึดกับดุม' },
    { id: 'drive', key: 1, name: 'เพลาขับ', en: 'Driveshaft', at: [0, .5, .2], text: 'ไม่มีปีกนกบน เพลาขับล้อหน้าจึงผ่านได้สะดวก' },
    { id: 'rack', key: 1, name: 'แร็คและคันชัก', en: 'Steering rack', at: [-1.4, 0, 1.2], text: 'ดันดุมให้หมุนรอบแกนเลี้ยว' },
    { id: 'bar', key: 1, name: 'เหล็กกันโคลง', en: 'Anti-roll bar', at: [1, -1.6, 1.7], text: 'ล้อสองข้างขยับไม่เท่ากันแล้วบิด ช่วยให้รถเอียงน้อยลง' },
    { id: 'frame', name: 'คานล่าง', en: 'Subframe', text: 'รับปีกนกและเครื่อง' },
    { id: 'body', key: 1, name: 'ซุ้มล้อตัวถัง', en: 'Strut tower', at: [1.7, 4.6, .6], text: 'รับแรงทั้งหมดจากเบ้าบน สนิมกินตรงนี้อันตราย' },
    { id: 'engine', name: 'เกียร์และเครื่อง', en: 'Transaxle', text: 'วางขวาง มีที่ว่างเพราะช่วงล่างแบบนี้กินที่น้อย' },
    { id: 'road', name: 'พื้นและลูกระนาด', en: 'Road and bump', text: 'ใช้แถบเลื่อนดันล้อทีละข้าง' },
    { id: 'screen', name: 'จอค่ามุม', en: 'Readout', text: 'ดูแคมเบอร์ขณะล้อขยับ' }
  ],
  overview: `<p class="lead">รวมโช้ค สปริง และแกนเลี้ยวไว้เป็นแท่งเดียว ใช้ปีกนกล่างแค่แขนเดียว รถเก๋งขับหน้าส่วนใหญ่จึงใช้แบบนี้</p>
  <h3>ข้อดีและข้อเสีย</h3><table><thead><tr><th>ดี</th><th>เสีย</th></tr></thead><tbody><tr><td>ชิ้นน้อย ราคาถูก</td><td>มุมแคมเบอร์เปลี่ยนตามการยุบ คุมได้ไม่ดีเท่าปีกนกคู่</td></tr><tr><td>กินที่น้อย วางเครื่องขวางได้</td><td>ชุดโช้คสูง ฝากระโปรงต้องสูง</td></tr></tbody></table>
  <h3>แกนเลี้ยวอยู่ตรงไหน</h3><p>ลากเส้นจากลูกหมากล่างถึงเบ้าโช้คบน เวลาหมุนพวงมาลัย ทั้งแท่งโช้คหมุนตามไปด้วย</p>
  <h3>ตรวจอะไรบ้าง</h3><ul><li>คราบน้ำมันที่กระบอก</li><li>ยางเบ้าแตกหรือทรุด</li><li>ลูกหมาก: ยกล้อแล้วโยก</li></ul>
  <div class="danger"><b>อันตรายถึงชีวิต</b> สปริงถูกอัดด้วยแรงหลายร้อยกิโลกรัม ห้ามคลายน็อตก้านโช้คตัวบนก่อนใช้เครื่องอัดสปริงจับครบสองข้าง สปริงดีดแล้วเสียชีวิตได้ นักเรียนต้องมีครูคุมทุกครั้ง</div>`,
  steps: [
    { title: 'รับน้ำหนักรถ', text: 'แรงจากตัวถังลงเบ้าบน ผ่านสปริงสู่ล้อ', set: { ...N }, focus: 'spring' },
    { title: 'ล้อขวาขึ้นลูกระนาด', text: 'ปีกนกล่างหมุนขึ้น โช้คหดสั้น', set: { ...N, R: 40 }, focus: 'arm' },
    { title: 'มุมล้อเปลี่ยน', text: 'แท่งโช้คเอียงน้อยลง แคมเบอร์จึงเปลี่ยน ดูที่จอ', set: { ...N, R: 50, L: -30 }, focus: 'knuckle' },
    { title: 'หมุนพวงมาลัย', text: 'ทั้งแท่งหมุนรอบเส้นจากลูกหมากถึงเบ้า', set: { ...N, steer: 25 }, focus: 'mount' },
    { title: 'เหล็กกันโคลงช่วย', text: 'ล้อสองข้างต่างระดับ เหล็กบิดต้านการเอียง', set: { ...N, L: 40, R: -20 }, focus: 'bar' }
  ],
  controls: [
    { type: 'range', key: 'L', label: 'ล้อซ้ายในภาพ', min: -40, max: 60, step: 5, fmt: v => +v ? (v > 0 ? 'ยุบ ' : 'ยืด ') + Math.abs(v) + ' มม.' : 'ปกติ' },
    { type: 'range', key: 'R', label: 'ล้อขวาในภาพ', min: -40, max: 60, step: 5, fmt: v => +v ? (v > 0 ? 'ยุบ ' : 'ยืด ') + Math.abs(v) + ' มม.' : 'ปกติ' },
    { type: 'range', key: 'steer', label: 'เลี้ยว', min: -30, max: 30, step: 1, fmt: v => +v ? Math.abs(v) + '°' : 'ตรง' },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['mount', 'เบ้าแตก'], ['leak', 'โช้ครั่ว'], ['ball', 'ลูกหมากหลวม']] }
  ],
  readout: st => { const a = pose(st.L / 118), b = pose(st.R / 118), z = pose(0); return { big: [b.camber.toFixed(1) + '°', 'แคมเบอร์ล้อขวาที่เปลี่ยนไป'], rows: [['แคมเบอร์ล้อซ้าย', a.camber.toFixed(1) + '°'], ['โช้คขวาหด', ((z.len - b.len) * 118).toFixed(0) + ' มม.'], ['ล้อขวาขยับ', st.R + ' มม.'], ['ความกว้างล้อเปลี่ยน', ((a.bj[0] + b.bj[0] - 2 * z.bj[0]) * 118).toFixed(1) + ' มม.']], note: FAULTS[st.fault] || 'ลองดันล้อขึ้น 60 มม. แล้วเทียบกับบทปีกนกคู่', warn: st.fault !== 'none' }; },
  quiz: [
    { q: 'แม็กเฟอร์สันสตรัตใช้สิ่งใดแทนปีกนกบน', c: ['แท่งโช้ค', 'เพลาขับ', 'แหนบ', 'เหล็กกันโคลง'], a: 0, why: 'กระบอกโช้คขันติดดุมและพิงเบ้าบน' },
    { q: 'แกนเลี้ยวลากจากจุดใดถึงจุดใด', c: ['ลูกหมากล่างถึงเบ้าโช้คบน', 'ล้อซ้ายถึงล้อขวา', 'พวงมาลัยถึงแร็ค', 'บูชถึงบูช'], a: 0, why: 'ทั้งแท่งหมุนรอบเส้นนี้' },
    { q: 'ก่อนคลายน็อตก้านโช้คตัวบนต้องทำอะไร', c: ['อัดสปริงด้วยเครื่องมือให้หย่อนก่อน', 'ถอดยาง', 'เติมน้ำมัน', 'ดึงเบรกมือ'], a: 0, why: 'สปริงดีดออกมาแรงมาก ทำให้เสียชีวิตได้' },
    { q: 'หมุนพวงมาลัยแล้วดังกึกที่ซุ้มล้อ ควรสงสัยอะไร', c: ['เบ้าโช้คบน', 'หัวเทียน', 'หม้อน้ำ', 'ท่อไอเสีย'], a: 0, why: 'ลูกปืนหรือยางเบ้าเสีย ชุดโช้คหมุนไม่ลื่น' },
    { q: 'เหตุใดรถขับหน้าขนาดเล็กนิยมแบบนี้', c: ['กินที่น้อย วางเครื่องขวางได้', 'คุมมุมล้อดีที่สุด', 'หนักกว่า', 'ไม่มีโช้ค'], a: 0, why: 'ไม่มีปีกนกบนมาขวางห้องเครื่อง' }
  ]
};
