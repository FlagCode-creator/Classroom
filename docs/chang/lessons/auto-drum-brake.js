import { THREE, D, add, many, group, mat, clear, box, cyl, poly, slab, holes, disc, rbox, ring, gear, coil, lathe, curve, tube, bolts, dots, clamp, mix } from '../kit.js';
import { ds, metals } from './engine-kit.js';
import { around, ease, strut } from './chassis-kit.js';
import { stream } from './show-kit.js';

const H = Math.PI / 2, RD = 4;
/** แรงกดของฝักเบรกนำและตาม และแรงเบรก; pedal hand เป็นร้อยละ */
export function drum(st) {
  const leak = st.fault === 'leak' && st.pedal > 0, gap = st.fault === 'worn' ? 1.6 : .5, bar = leak ? 5 : Math.max(0, st.pedal * .9 - gap * 8), foot = bar * .32, cable = st.fault === 'cable' ? 0 : Math.max(0, st.hand * .28 - gap * 2), mu = st.fault === 'oil' ? .1 : .38, N = Math.max(foot, 0) + cable;
  const lead = N * mu * 2.6, trail = N * mu * .9; return { bar, N, lead, trail, sum: lead + trail, gap, share: N ? lead / (lead + trail) : 0, touch: N > .5 };
}
const FAULTS = { worn: '<b>ผ้าเบรกบางและไม่ได้ตั้งระยะ</b> แป้นลึกหรือเบรกมือดึงขึ้นสูง ตั้งเฟืองดาวหรือเปลี่ยนฝักเบรก', leak: '<b>ลูกสูบเบรกรั่ว</b> น้ำมันเบรกพร่อง แป้นจม อันตรายมาก ห้ามขับ', oil: '<b>ผ้าเบรกเปื้อนน้ำมัน</b> ลื่น เบรกดึงข้าง ต้องแก้จุดรั่วและเปลี่ยนฝักทั้งคู่', cable: '<b>สายเบรกมือขาดหรือค้าง</b> เบรกเท้ายังใช้ได้ แต่จอดทางลาดแล้วรถไหล' };

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu, cut, hole } = metals(), u = group(root);
  add(u, slab(holes(disc(4.05), disc(1.1)), .16, -.7), mat(0x4a5563, 'powder'), { part: 'plate' }); for (const a of [40, 140, 220, 320]) add(u, cyl(.28, .08), mat(0x5d6978, 'powder'), { at: [2.9 * Math.cos(a * D), 2.9 * Math.sin(a * D), -.66], rot: [H, 0, 0], part: 'plate' }); add(u, cyl(1.05, .6), forged, { at: [0, 0, -.6], rot: [H, 0, 0], part: 'hub' }); const hb = group(u, { part: 'hub' }); add(hb, cyl(.95, .5), mat(0x9aa3ae, 'turned'), { at: [0, 0, 0], rot: [H, 0, 0] }); many(hb, cyl(.12, .9), steel, around(5, .68, .5, () => [H, 0, 0])); add(hb, cyl(.34, .3), forged, { at: [0, 0, .4], rot: [H, 0, 0] });
  // ดรัมผ่าหน้า: เหลือขอบ
  const dm = group(u, { part: 'drum' }); add(dm, ring(4.62, RD + .2, 1.5), [cut, mat(0x6d747e, 'cast')], { at: [0, 0, .05] }); many(dm, box(.12, .2, 1.4), mat(0x59616d, 'cast'), around(48, 4.68, .05, a => [0, 0, a - H])); const hotM = new THREE.MeshStandardMaterial({ color: 0xb4bcc5, metalness: .85, roughness: .35, side: 2 }); add(dm, new THREE.CylinderGeometry(RD + .19, RD + .19, 1.5, 90, 1, true), hotM, { rot: [H, 0, 0], at: [0, 0, .05], hull: false }); add(dm, box(.5, .16, .04), mat(0xffd34a), { at: [4.42, 0, .82], hull: false });
  // ฝักเบรกสองข้าง หมุนรอบจุดยึดล่าง
  const arcS = (a, b, ri, ro) => { const s = new THREE.Shape(); s.absarc(0, 0, ro, a * D, b * D, false); s.absarc(0, 0, ri, b * D, a * D, true); return s; }, lin = [], shoes = [-1, 1].map(s => { const g = group(u, { at: [s * .55, -3.05, 0], part: 'shoe' }), q = group(g, { at: [-s * .55, 3.05, 0] }), A = s > 0 ? [-62, 62] : [118, 242]; add(q, slab(arcS(A[0] - 6, A[1] + 6, 3.52, 3.66), 1, .5), mat(0x3f86cf, 'paint')); const web = new THREE.Shape(); web.absarc(0, 0, 3.56, (A[0] - 6) * D, (A[1] + 6) * D, false); web.absarc(0, 0, 2.72, (A[1] + 2) * D, (A[0] - 2) * D, true); for (const a of s > 0 ? [-26, 26] : [154, 206]) web.holes.push(new THREE.Path().absarc(3.15 * Math.cos(a * D), 3.15 * Math.sin(a * D), .17, 0, 7)); add(q, slab(web, .16, .08), mat(0x3f86cf, 'paint')); const lm = mat(0xb0703a, 'paper'); const l = group(q, { part: 'lining' }); add(l, slab(arcS(A[0], A[1], 3.67, 3.98), .96, .48), lm); many(l, cyl(.09, .04), brass, (s > 0 ? [-50, -30, -10, 10, 30, 50] : [130, 150, 170, 190, 210, 230]).map(a => [3.83 * Math.cos(a * D), 3.83 * Math.sin(a * D), .49, H, 0, 0]), { hull: false }); lin.push(l); const pinX = 3.15 * s; add(q, cyl(.26, .1), steel, { at: [pinX, 0, .22], rot: [H, 0, 0], part: 'hold' }); add(q, coil(.18, .3, 3, .035), steel, { at: [pinX, 0, .1], rot: [H, 0, 0], part: 'hold' }); return { g, q, s }; });
  add(u, rbox(1.7, .6, .7, .1), forged, { at: [0, -3.15, -.2], part: 'anchor' }); bolts(u, [[-.5, -3.15, .2, H], [.5, -3.15, .2, H]], .16, { part: 'anchor' });
  // กระบอกเบรกล้อผ่าครึ่ง
  const wc = group(u, { at: [0, 2.95, 0], part: 'cylinder' }); add(wc, cyl(.56, 2.1, .56, 36, true, H, Math.PI), ds(0x8b96a2, 'cast'), { rot: [0, 0, H] }); for (const y of [-.5, .5]) add(wc, box(2.1, .12, .06), cut, { at: [0, y, 0] }); add(wc, box(.5, .5, .5), mat(0x8b96a2, 'cast'), { at: [0, .1, -.6] }); const oil = add(wc, new THREE.CylinderGeometry(.44, .44, 1, 30, 1, false, H, Math.PI), new THREE.MeshBasicMaterial({ color: 0xe8a422, transparent: true, opacity: .8 }), { rot: [0, 0, H], hull: false, part: 'fluid' }), pis = [-1, 1].map(s => { const g = group(wc, { part: 'piston' }); add(g, cyl(.44, .5), mat(0xdfe4e8, 'steel'), { rot: [0, 0, H] }); add(g, cyl(.45, .14), black, { at: [-s * .3, 0, 0], rot: [0, 0, H] }); add(g, cyl(.14, .5), steel, { at: [s * .42, 0, 0], rot: [0, 0, H] }); return g; }), ws = add(wc, coil(.26, 1, 5, .03), steel, { part: 'piston' });
  // สปริงดึงกลับ
  const spr = [2.35, -2.3].map(y => { const g = group(u, { part: 'return' }), c = add(g, coil(.17, 1, 14, .035), mat(y > 0 ? 0xd9512f : 0x35a56b, 'paint'), { rot: [0, 0, -H] }), h = [-1, 1].map(s => add(g, cyl(.04, .7), steel, { rot: [0, 0, H] })); return { y, c, h }; });
  // ตัวตั้งระยะเฟืองดาว
  const aj = group(u, { at: [0, 1.45, .1], part: 'adjuster' }), setA = [-1, 1].map(() => strut(aj, .11, steel)), star = group(aj, { rot: [0, H, 0] }); add(star, gear(.34, 16, .16, .08, .05), brass);
  // คันเบรกมือและสาย
  const lv = group(u, { at: [2.72, 2.15, .28], part: 'parklever' }); add(lv, slab(poly([[-.2, .25], [.2, .25], [.12, -2.2], [-.35, -4.1], [-.62, -4], [-.2, -2.2]]), .12, .06), mat(0xe0a53a, 'steel')); add(lv, cyl(.13, .3), steel, { rot: [H, 0, 0] }); const pr = strut(u, .1, mat(0xe0a53a, 'steel'), { part: 'parklever' });
  add(u, tube(curve([[1.1, -2.1, .3], [-.6, -2.5, .5], [-2.4, -3.3, .8], [-4, -4.4, .8], [-6.5, -4.4, .4], [-8.4, -3, .2]]), .11), black, { part: 'cable' }); const inn = strut(u, .05, steel, { part: 'cable' });
  // คันเบรกมือในรถ
  const hd = group(root, { at: [-8.4, -2.6, 0], part: 'handle' }); add(root, slab(poly([[-9.8, -3.9], [-7, -3.9], [-7.4, -2.5], [-8.6, -2.2], [-9.4, -2.6]]), .9, .45), mat(0x39414d, 'powder'), { part: 'handle' }); add(hd, slab(poly([[-.2, -.2], [.25, -.2], [.45, 3.2], [.1, 3.25]]), .3, .15), steel); add(hd, cyl(.27, 1.7), black, { at: [.36, 3.5, 0], rot: [0, 0, -.1] }); add(hd, cyl(.13, .3), steel, { at: [.45, 4.5, 0] });
  const pipe = curve([[0, 3.05, -.9], [-.6, 4.4, -1.3], [-2.6, 5.4, -1.1], [-5.6, 5, -.6], [-7.6, 4.2, 0]]); add(root, tube(pipe, .1, 60), mat(0xb8602f, 'steel'), { part: 'pipe' }); const fl = stream(root, pipe.getPoints(40).map(v => [v.x, v.y, v.z + .14]).reverse(), 12, .11, 0xe8a422); const pd = group(root, { at: [-8.6, 6.2, 0], part: 'pedal' }); add(pd, slab(poly([[-.14, .15], [.14, .15], [.18, -2], [-.15, -3.3], [-.45, -3.25], [-.1, -2]]), .28, .14), mat(0x39414d, 'powder')); add(pd, box(.2, .9, 1.3, .05), rubber, { at: [-.38, -3.2, 0] }); add(root, rbox(1.6, .7, .9, .1), alu, { at: [-7.4, 4.2, 0], part: 'pedal' }); add(root, box(1.6, .3, 1), mat(0x39414d, 'powder'), { at: [-8.4, 6.5, 0], part: 'pedal' });
  const spark = dots(root, 30, .06, 0xffb03a), drip = dots(root, 8, .1, 0xe8a422), cool = new THREE.Color(0xb4bcc5), hot = new THREE.Color(0xff6a2a); let a = 0, t = 0, op = 0, w = 0, heat = 0, h = 0, p = 0, wear = 1;
  return {
    update(dt) {
      const q = drum(st), run = st.playing ? dt : 0; t += run; wear = ease(wear, st.fault === 'worn' ? .35 : 1, dt); h = ease(h, st.hand / 100, dt); p = ease(p, st.pedal / 100, dt); w = ease(w, q.sum > 45 ? 0 : 1 - q.sum / 60, dt, 2); a += run * 2.4 * w; dm.rotation.z = hb.rotation.z = -a; op = ease(op, q.touch ? 1 : Math.min(.9, (st.pedal + st.hand) / 60), dt, 8);
      const ext = .08 + op * (.055 + (1 - wear) * .1); shoes.forEach(s => { s.g.rotation.z = s.s * -(ext - .11); }); lin.forEach(l => { l.scale.setScalar(1); l.children[0].scale.set(mix(.93, 1, wear), mix(.93, 1, wear), 1); }); const tip = .92 + (ext - .11) * 6; pis.forEach((g, i) => { g.position.x = (i ? 1 : -1) * (tip - .25); }); oil.scale.y = Math.max(.05, 2 * (tip - .62)); ws.rotation.z = -H; ws.position.x = -(tip - .65); ws.scale.y = 2 * (tip - .65);
      spr.forEach(s => { const x = s.y > 0 ? 2.2 + (ext - .11) * 5.2 : 1.9 + (ext - .11) * .7; s.c.position.set(-x * .55, s.y, -.25); s.c.scale.y = x * 1.1; s.h[0].position.set(-x * .8, s.y, -.25); s.h[1].position.set(x * .8, s.y, -.25); s.h.forEach(m => { m.scale.y = x * .7; }); }); const ax = 2.5 + (ext - .11) * 4; setA[0]([-ax, 0, 0], [-.1, 0, 0]); setA[1]([ax, 0, 0], [.1, 0, 0]);
      lv.position.x = 2.72 + (ext - .11) * 5; const hv = st.fault === 'cable' ? 0 : h; lv.rotation.z = -hv * .13; pr([lv.position.x - .1, 1.9, .3], [-2.55 - (ext - .11) * 4.4, 1.9, .3]); const cx = lv.position.x - .5 + Math.sin(lv.rotation.z) * 4; inn([cx, -1.85, .3], st.fault === 'cable' ? [1.9, -2.6, .5] : [1.05, -2.1, .3]); hd.rotation.z = .85 - h * .62; pd.rotation.z = p * (st.fault === 'leak' ? .42 : .24) * 1; fl(p * .6, st.fault === 'leak' && p > .1 ? 1 : .8);
      heat = clamp(heat + run * (q.sum / 260 * w - .06)); hotM.color.lerpColors(cool, hot, heat * .8); hotM.emissive.setRGB(heat * .5, heat * .1, 0); spark.set(i => { const k = i % 2 ? -1 : 1, th = (k > 0 ? mix(-50, 50, i / 30) : mix(130, 230, i / 30)) * D + t * 3 % .2, u2 = (i * .37 + t * 2) % 1; return [(4 + u2 * .1) * Math.cos(th), (4 + u2 * .1) * Math.sin(th), .5 + u2 * .9, q.touch && w > .1 && wear < .6 ? 1.3 * (1 - u2) : 0]; }); drip.set(i => { const k = (i / 8 + t * .7) % 1; return [i % 2 ? .9 : -.9, 2.5 - k * k * 5, .4, st.fault === 'leak' ? 1 : 0]; });
    }
  };
}

const N = { pedal: 0, hand: 0, fault: 'none' };
export default {
  id: 'drum-brake', title: 'ดรัมเบรกและเบรกมือ', en: 'Drum brake and parking brake',
  view: { from: [4, 5, 28], at: [-2.2, .8, 0], size: [18.6, 12.8], turn: 60 },
  state: { ...N, pedal: 60 }, build,
  live: st => { const q = drum(st); return `<b>${q.sum > 1 ? `แรงเบรก ${q.sum.toFixed(0)} หน่วย` : 'ล้อหมุนอิสระ'}</b><span>${q.touch ? `ฝักนำออกแรง ${(q.share * 100).toFixed(0)}%` : 'ฝักเบรกยังไม่แตะดรัม'}</span>`; },
  parts: [
    { id: 'drum', key: 1, still: 1, name: 'ดรัม', en: 'Drum', at: [3.3, 3.2, .7], text: 'หมุนไปกับล้อ ผ่าหน้าออกให้เห็นข้างใน มีครีบระบายความร้อน' },
    { id: 'shoe', key: 1, name: 'ฝักเบรก', en: 'Brake shoe', at: [-2.4, 3.8, .2], text: 'เหล็กโค้งสองข้าง กางออกไปหาดรัม' },
    { id: 'lining', key: 1, name: 'ผ้าเบรก', en: 'Lining', at: [-3.7, 1.2, .5], text: 'บางกว่า 1.5–2 มม. ต้องเปลี่ยน เปลี่ยนเป็นคู่ทั้งซ้ายขวา' },
    { id: 'cylinder', key: 1, name: 'กระบอกเบรกล้อ', en: 'Wheel cylinder', at: [.5, .5, 0], text: 'น้ำมันดันลูกสูบสองข้างออกพร้อมกัน' },
    { id: 'piston', name: 'ลูกสูบและยาง', en: 'Pistons and cups', text: 'ยางเสื่อมแล้วน้ำมันรั่วเปื้อนผ้าเบรก' },
    { id: 'fluid', name: 'น้ำมันเบรก', en: 'Brake fluid', text: 'ส่งแรงจากเท้ามาถึงล้อ' },
    { id: 'return', key: 1, name: 'สปริงดึงกลับ', en: 'Return springs', at: [.6, 2.4, -.1], text: 'ดึงฝักเบรกกลับเมื่อปล่อยแป้น ล้าแล้วเบรกติด' },
    { id: 'adjuster', key: 1, name: 'เฟืองดาวตั้งระยะ', en: 'Star adjuster', at: [0, .3, .1], text: 'หมุนให้ก้านยาวขึ้นเมื่อผ้าเบรกสึก หลายรุ่นตั้งเองตอนถอยหลังเหยียบเบรก' },
    { id: 'parklever', key: 1, name: 'คันกางเบรกมือ', en: 'Parking lever', at: [-.1, -1.6, .1], text: 'สายดึงปลายล่าง คานงัดฝักเบรกทั้งสองข้างให้กาง' },
    { id: 'cable', key: 1, name: 'สายเบรกมือ', en: 'Parking cable', at: [-5, -4.3, .6], text: 'ทำงานด้วยสายล้วน ๆ ไม่ใช้น้ำมัน จึงเป็นเบรกสำรองได้' },
    { id: 'handle', key: 1, name: 'คันเบรกมือ', en: 'Hand lever', at: [.4, 3, .2], text: 'ดึงได้ราว 5–8 แก๊ก มากกว่านี้ต้องตั้งสาย' },
    { id: 'pedal', name: 'แป้นเบรกและแม่ปั๊ม', en: 'Pedal and master cylinder', text: 'เท้าเหยียบแล้วสร้างแรงดันน้ำมัน' },
    { id: 'pipe', name: 'ท่อน้ำมันเบรก', en: 'Brake pipe', text: 'ตรวจสนิมและรอยบวม' },
    { id: 'anchor', name: 'จุดยึดล่าง', en: 'Anchor', text: 'ฝักเบรกหมุนกางรอบจุดนี้' },
    { id: 'hold', name: 'สลักยึดฝัก', en: 'Hold-down', text: 'กดฝักเบรกให้แนบจานหลัง' },
    { id: 'plate', name: 'จานหลัง', en: 'Backing plate', text: 'ยึดทุกชิ้น อยู่กับที่ไม่หมุน' },
    { id: 'hub', name: 'ดุมล้อ', en: 'Hub', text: 'ล้อขันกับสลักเกลียวห้าตัวนี้' }
  ],
  overview: `<p class="lead">ดรัมเบรกใช้ฝักโค้งสองข้างกางออกไปถูด้านในของถังที่หมุน นิยมใช้ล้อหลัง เพราะราคาถูกและทำเบรกมือได้ง่าย</p>
  <h3>ฝักนำกับฝักตาม</h3><p>ฝักที่หันตามทิศหมุนถูกดรัมลากให้กดแน่นขึ้นเอง เรียกว่าฝักนำ ออกแรงเบรกมากกว่าอีกข้างเกือบ 3 เท่า</p>
  <table><thead><tr><th></th><th>ดรัม</th><th>ดิสก์</th></tr></thead><tbody><tr><td>แรงเหยียบ</td><td>เบา ช่วยกดเอง</td><td>ต้องใช้หม้อลม</td></tr><tr><td>ระบายความร้อน</td><td>แย่กว่า</td><td>ดี</td></tr><tr><td>ลุยน้ำ</td><td>น้ำขัง ลื่นนาน</td><td>แห้งเร็ว</td></tr></tbody></table>
  <h3>ตั้งระยะ</h3><p>ผ้าเบรกห่างดรัมราว 0.3–0.5 มม. หมุนล้อด้วยมือแล้วได้ยินเสียงเสียดเบา ๆ คือพอดี</p>
  <div class="danger"><b>อันตราย</b> ฝุ่นเบรกอาจมีสารที่ทำลายปอด ห้ามเป่าลม ใช้น้ำยาล้างเบรกและใส่หน้ากาก สปริงแรงมาก ใช้คีมถอดสปริงและใส่แว่น หนุนล้อหน้าก่อนปลดเบรกมือทุกครั้ง</div>`,
  steps: [
    { title: 'ปล่อยเบรก', text: 'สปริงดึงฝักกลับ ดรัมหมุนอิสระ', set: { ...N }, focus: 'return' },
    { title: 'เหยียบเบรก', text: 'น้ำมันดันลูกสูบสองข้างออก', set: { ...N, pedal: 25 }, focus: 'cylinder' },
    { title: 'ฝักกางแตะดรัม', text: 'ผ้าเบรกถูกับดรัม ความเร็วกลายเป็นความร้อน', set: { ...N, pedal: 80 }, focus: 'lining' },
    { title: 'ดึงเบรกมือ', text: 'สายดึงคันกาง ไม่ใช้น้ำมันเลย', set: { ...N, hand: 80 }, focus: 'parklever' },
    { title: 'ผ้าเบรกสึก ต้องตั้งระยะ', text: 'หมุนเฟืองดาวให้ก้านยาวขึ้น', set: { ...N, pedal: 60, fault: 'worn' }, focus: 'adjuster' }
  ],
  controls: [
    { type: 'range', key: 'pedal', label: 'แป้นเบรก', min: 0, max: 100, step: 5, fmt: v => v + '%' },
    { type: 'range', key: 'hand', label: 'เบรกมือ', min: 0, max: 100, step: 5, fmt: v => +v ? Math.ceil(v / 12.5) + ' แก๊ก' : 'ปลด' },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['worn', 'ผ้าเบรกสึก'], ['leak', 'ลูกสูบรั่ว'], ['oil', 'เปื้อนน้ำมัน'], ['cable', 'สายขาด']] }
  ],
  readout: st => { const q = drum(st); return { big: [q.sum.toFixed(0) + ' หน่วย', q.touch ? 'แรงเบรกรวม' : 'ยังไม่แตะดรัม'], rows: [['ความดันน้ำมัน', q.bar.toFixed(0) + ' บาร์'], ['ฝักนำ', q.lead.toFixed(0) + ' หน่วย'], ['ฝักตาม', q.trail.toFixed(0) + ' หน่วย'], ['ระยะห่างผ้าเบรก', q.gap.toFixed(1) + ' มม.']], note: FAULTS[st.fault] || (st.hand > 0 && st.pedal == 0 ? 'เบรกมือใช้สายล้วน ๆ น้ำมันเบรกรั่วหมดก็ยังใช้ได้' : 'แรงเบรกเป็นหน่วยเปรียบเทียบสำหรับเรียน'), warn: st.fault !== 'none' }; },
  quiz: [
    { q: 'ฝักเบรกข้างใดออกแรงมากกว่า', c: ['ฝักนำ', 'ฝักตาม', 'เท่ากัน', 'ไม่มีข้างใด'], a: 0, why: 'ดรัมลากฝักนำให้กดแน่นขึ้นเอง' },
    { q: 'เบรกมือส่งแรงด้วยอะไร', c: ['น้ำมัน', 'สายเหล็ก', 'ลม', 'ไฟฟ้าเสมอ'], a: 1, why: 'แยกจากระบบน้ำมันเพื่อใช้สำรอง' },
    { q: 'ทำความสะอาดฝุ่นเบรกอย่างไรจึงปลอดภัย', c: ['เป่าลมแรง ๆ', 'ใช้น้ำยาล้างเบรกและใส่หน้ากาก', 'ใช้ปากเป่า', 'ปัดด้วยมือเปล่า'], a: 1, why: 'ฝุ่นฟุ้งเข้าปอดอันตราย' },
    { q: 'ดึงเบรกมือได้ 12 แก๊กกว่าจะอยู่ ควรทำอะไร', c: ['ปล่อยไว้', 'ตั้งระยะผ้าเบรกแล้วตั้งสาย', 'เติมน้ำมันเครื่อง', 'เปลี่ยนยาง'], a: 1, why: 'ปกติราว 5–8 แก๊ก ตั้งที่เฟืองดาวก่อนแล้วจึงตั้งสาย' },
    { q: 'พบน้ำมันเบรกเปื้อนผ้าเบรก ต้องทำอย่างไร', c: ['เช็ดแล้วใช้ต่อ', 'ซ่อมจุดรั่วและเปลี่ยนฝักทั้งคู่', 'ขัดกระดาษทราย', 'ตากแดด'], a: 1, why: 'ผ้าเบรกซึมน้ำมันแล้วลื่นตลอด ล้างไม่ออก' }
  ]
};
