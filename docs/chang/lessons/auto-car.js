import { THREE, clamp, group, paint } from '../kit.js';
import { ease } from './chassis-kit.js';
import { makeCar } from './car-kit.js';

const VIEW = { from: [-17, 11, 27], at: [0, 4.4, 0], size: [25, 15.5] };
/** สีรถ: ชื่อ, สี */
const PAINT = { blue: ['น้ำเงิน', 0x2470b6], red: ['แดง', 0xc4241c], white: ['ขาว', 0xf3f4f2], gray: ['เทาเข้ม', 0x4a515c], orange: ['ส้ม', 0xe8701a], green: ['เขียว', 0x2b7d55] };
export const SHOW = { all: 'ทั้งคัน', body: 'ตัวถัง', cabin: 'ห้องโดยสาร', engine: 'เครื่องยนต์', under: 'ใต้ท้องรถ' };
/** ป้ายที่ขึ้นในแต่ละมุมมอง ไม่ให้แน่นเกินไป */
const TAGS = {
  shut: ['hood', 'windshield', 'roof', 'doorf', 'doorr', 'mirror', 'bed', 'tailgate', 'headlight', 'fbumper', 'wheel', 'fender'],
  all: ['hood', 'roof', 'cab', 'doorf', 'bed', 'cover', 'block', 'gearbox', 'frame', 'axle', 'wheel', 'seatf'],
  body: ['hood', 'fender', 'fbumper', 'headlight', 'windshield', 'roof', 'doorf', 'glass', 'cab', 'rglass', 'bed', 'tailgate'],
  cabin: ['dash', 'steer', 'seatf', 'seatr'],
  engine: ['cover', 'cam', 'head', 'gasket', 'piston', 'block', 'crank', 'pan', 'belt', 'intake', 'exman', 'flywheel'],
  under: ['radiator', 'gearbox', 'frame', 'prop', 'axle', 'leaf', 'spring', 'arm', 'disc', 'wheel', 'tank', 'exhaust']
};
export const tagged = (st, id) => TAGS[st.show === 'all' && st.e < 30 ? 'shut' : st.show].includes(id);
const smooth = t => t * t * (3 - 2 * t);
/** ชิ้นที่เริ่มออกที่จังหวะ t0 ออกไปแล้วกี่ส่วนเมื่อแยกทั้งคันไปแล้ว e (0–1) */
export const part = (e, t0) => smooth(clamp((e - t0) / .62));

function build(root, st) {
  const car = group(root), rig = makeCar(car), { list } = rig, at = new THREE.Vector3(...VIEW.at), look = new THREE.Vector3(...VIEW.from).sub(at).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(look).normalize(), up = look.clone().cross(right), all = new THREE.Box3(), b = new THREE.Box3(), v = new THREE.Vector3();
  const [w, h] = VIEW.size, top = h * .46, bot = -h * .35, far = new THREE.Vector3(...VIEW.from).distanceTo(at);
  const Y = new THREE.Vector3(0, 1, 0), turned = () => st.show === 'cabin' ? -1.25 : 0;   // ห้องโดยสารหันคอนโซลมาหากล้อง
  let yaw = turned(), eye = at.y;   // ความสูงที่กล้องมอง เลื่อนตามรถให้ภาพอยู่กลางกรอบ และหมุนรอบตัวรถเสมอ
  let cur = st.e / 100, held = null, scale = 1, was = st.e;
  const pos = new THREE.Vector3(), goal = new THREE.Vector3();
  /** ย่อขยายรถให้ทุกชิ้นที่เห็นอยู่พอดีจอ ชิ้นล่างสุดแตะพื้นเสมอ */
  function fit(dt) {
    yaw = ease(yaw, turned(), dt, 5); all.makeEmpty(); for (const p of list) if (p.g.visible) all.union(b.copy(p.box).translate(p.now));
    const cx = (all.min.x + all.max.x) / 2, cz = (all.min.z + all.max.z) / 2; let R = 0, U = 0, L = 0; const off = eye * look.y;
    for (const p of list) if (p.g.visible) { b.copy(p.box).translate(p.now); for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z); v.x -= cx; v.y -= all.min.y; v.z -= cz; v.applyAxisAngle(Y, yaw); const k = far / (far + off - v.dot(look) * scale), u = v.dot(up) * k; R = Math.max(R, Math.abs(v.dot(right)) * k); U = Math.max(U, u); L = Math.max(L, -u); } }
    const s = Math.min(w * .47 / R, (top - bot) / (U + L), 4.2); eye = ease(eye, (s * (U - L) - top - bot) / 2 / up.y, dt, 5);
    scale = ease(scale, s, dt, 5); goal.set(-cx * s, -all.min.y * s, -cz * s).applyAxisAngle(Y, yaw); pos.set(ease(pos.x, goal.x, dt, 5), ease(pos.y, goal.y, dt, 5), ease(pos.z, goal.z, dt, 5));
    car.rotation.y = yaw; car.scale.setScalar(scale); car.position.copy(pos);
  }
  // วงจอดรถบนพื้น
  const { tex } = paint(1024, 1024, (c, w) => {
    const m = w / 2, f = c.createRadialGradient(m, m, 0, m, m, m * .96); f.addColorStop(0, 'rgba(255,255,255,.75)'); f.addColorStop(.7, 'rgba(255,255,255,.35)'); f.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = f; c.beginPath(); c.arc(m, m, m * .96, 0, 7); c.fill();
    c.strokeStyle = '#c4241c'; c.lineWidth = 7; c.globalAlpha = .55; c.beginPath(); c.arc(m, m, m * .92, 0, 7); c.stroke(); c.strokeStyle = '#7a5c36'; c.lineWidth = 2; c.beginPath(); c.arc(m, m, m * .87, 0, 7); c.stroke();
    for (let i = 0; i < 72; i++) { const a = i / 36 * Math.PI, r = i % 6 ? .895 : .84; c.lineWidth = i % 6 ? 2 : 5; c.beginPath(); c.moveTo(m + Math.cos(a) * m * .87, m + Math.sin(a) * m * .87); c.lineTo(m + Math.cos(a) * m * r, m + Math.sin(a) * m * r); c.stroke(); }
  });
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(25, 25), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })); pad.rotation.x = -Math.PI / 2; pad.position.y = -.015; pad.renderOrder = -1; pad.raycast = () => {}; root.add(pad);
  // เส้นประบอกแนวที่แต่ละชิ้นเลื่อนออกมา
  const way = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(list.length * 6), 3)), new THREE.LineDashedMaterial({ color: 0x7a5c36, dashSize: .14, gapSize: .1, transparent: true, opacity: .55, depthWrite: false })); way.frustumCulled = false; way.raycast = () => {}; car.add(way);
  function ways() { const a = way.geometry.attributes.position; way.visible = st.show !== 'all' && cur > .05; if (!way.visible) return; list.forEach((p, i) => { p.box.getCenter(v); a.setXYZ(i * 2, v.x, v.y, v.z); if (p.g.visible) v.add(p.g.position); a.setXYZ(i * 2 + 1, v.x, v.y, v.z); }); a.needsUpdate = true; way.computeLineDistances(); }
  let hue = '', clock = 0;
  const home = () => list.forEach(p => p.pull.set(0, 0, 0));
  const drag = {
    through: new THREE.Vector3(),
    can: () => true,
    start(id, o) { let g = o; while (g && !list.some(p => p.g === g)) g = g.parent; held = list.find(p => p.g === g); if (!held) return false; held.g.updateMatrixWorld(true); b.setFromObject(held.g).getCenter(drag.through); held.from = held.pull.clone(); held.p0 = null; st.last = id; return true; },
    move(p) { held.p0 ??= p.clone(); held.pull.copy(p).sub(held.p0).divideScalar(scale).applyAxisAngle(Y, -yaw).add(held.from); },
    // วางใกล้ที่เดิมของชิ้นนั้น ถือว่าใส่กลับ
    end(near) { const h = held; held = null; if (h && (!near || near(h.p0.clone().add(h.from.clone().multiplyScalar(-scale).applyAxisAngle(Y, yaw))) < .6)) h.pull.set(0, 0, 0); }
  };
  return {
    drag, reset: home, eye: () => eye,
    settled: () => st.show + (cur > .3),
    update(dt) {
      cur = ease(cur, st.e / 100, dt, 5); if (Math.abs(cur - st.e / 100) < .001) cur = st.e / 100;
      if (st.e === 0 && was > 0) home(); was = st.e;   // ประกอบคืนทั้งคัน ชิ้นที่ลากออกไปกลับด้วย
      const shut = cur < .01 && !list.some(p => p === held || p.pull.lengthSq() > 0);   // ปิดฝากระโปรงอยู่ ไม่ต้องวาดเครื่องยนต์
      for (const p of list) { p.g.visible = p.grp === st.show || st.show === 'all' && !(shut && p.grp === 'engine'); p.now.copy(p.off).multiplyScalar(part(cur, p.t0)); v.copy(p.now).add(p.pull); if (p === held || !dt) p.g.position.copy(v); else p.g.position.lerp(v, 1 - Math.exp(-dt * 12)); }
      fit(dt); ways();
      if (hue !== st.paint) rig.paint(PAINT[hue = st.paint][1]);
      clock += dt; rig.lights(st.lamp !== 'off', st.lamp === 'haz' && clock % .9 < .45);
    }
  };
}

const P = (id, name, en, at, text, short) => ({ id, name, en, at, text, ...(short ? { short } : {}) });
const GRP = { body: 'body', cabin: 'cabin', engine: 'engine', under: 'under' };
const LIST = {
  body: [
    P('hood', 'ฝากระโปรงหน้า', 'Hood', [-4.4, 2.95, .5], 'ปิดห้องเครื่อง ยึดด้วยบานพับสองตัวและกลอนหน้า'),
    P('fender', 'แก้มหน้า', 'Front fender', [-3.2, 2.3, 2.25], 'แผ่นข้างเหนือล้อหน้า ขันน็อตยึด เปลี่ยนเป็นแผ่นได้'),
    P('fbumper', 'กันชนหน้า', 'Front bumper', [-6.4, 1.5, 1.2], 'รับแรงชนเบา ๆ มีช่องลมและไฟตัดหมอก'),
    P('grille', 'กระจังหน้า', 'Grille', [-6.45, 2.2, .3], 'ช่องให้ลมผ่านเข้าหม้อน้ำ ห้ามปิดทึบ'),
    P('headlight', 'ไฟหน้า', 'Headlight', [-6.2, 2.25, 1.6], 'ไฟต่ำ ไฟสูง และไฟหรี่ เปลี่ยนหลอดแล้วควรตั้งระดับไฟ'),
    P('windshield', 'กระจกบังลมหน้า', 'Windshield', [-2.3, 3.6, .6], 'กระจกสองชั้นมีฟิล์มกลาง แตกแล้วไม่ร่วงเป็นชิ้น ติดด้วยกาว'),
    P('roof', 'หลังคา', 'Roof panel', [.2, 4.5, .6], 'รถจริงเชื่อมติดกับโครงห้องโดยสาร ภาพนี้แยกให้เห็นเฉย ๆ'),
    P('doorf', 'ประตูหน้า', 'Front door', [-1.6, 2.2, 2.3], 'มีแผ่นนอก แผงใน คานกันกระแทก และรางกระจก'),
    P('doorr', 'ประตูหลัง', 'Rear door', [.5, 2.2, 2.3], 'มีล็อกกันเด็กเปิดจากด้านใน'),
    P('glass', 'กระจกประตู', 'Door glass', [-1.2, 3.6, 2.05], 'กระจกนิรภัยชั้นเดียว แตกเป็นเม็ดเล็ก เลื่อนขึ้นลงในราง'),
    P('mirror', 'กระจกมองข้าง', 'Side mirror', [-2.3, 3.2, 2.7], 'ปรับให้เห็นข้างรถเพียงเล็กน้อย เพื่อลดจุดบอด'),
    P('cab', 'โครงห้องโดยสาร', 'Cab shell', [1.8, 3.4, 2.05], 'เสาและพื้นที่ปกป้องคนนั่ง ตัดหรือดัดเองไม่ได้', 'โครงห้องโดยสาร'),
    P('rglass', 'กระจกหลัง', 'Rear glass', [1.95, 3.6, .6], 'บานหลังห้องโดยสาร บางรุ่นเลื่อนเปิดได้'),
    P('bed', 'กระบะท้าย', 'Cargo bed', [5.4, 2.4, 2.25], 'ขันน็อตยึดกับแชสซี ยกออกได้ทั้งใบ'),
    P('tailgate', 'ฝาท้าย', 'Tailgate', [6.5, 2.6, .8], 'เปิดลงเพื่อขนของ มีสลิงหรือแขนรับน้ำหนัก'),
    P('taillight', 'ไฟท้าย', 'Tail light', [6.5, 2.6, 2.1], 'รวมไฟหรี่ ไฟเบรก ไฟเลี้ยว และไฟถอย'),
    P('rbumper', 'กันชนท้าย', 'Rear bumper', [6.7, 1.6, 1.4], 'ใช้เหยียบขึ้นกระบะได้ และเป็นจุดยึดป้ายทะเบียน')
  ],
  cabin: [
    P('dash', 'คอนโซลหน้า', 'Dashboard', [-1.95, 2.7, 1], 'รวมมาตรวัด จอ และช่องแอร์ มีถุงลมซ่อนอยู่ข้างใน'),
    P('steer', 'พวงมาลัย', 'Steering wheel', [-1.5, 3.1, -1], 'รถไทยอยู่ด้านขวา กลางพวงมาลัยมีถุงลม'),
    P('seatf', 'เบาะหน้า', 'Front seats', [-.6, 2.7, 1.1], 'ยึดกับพื้นด้วยราง ใต้เบาะอาจมีสายถุงลม ถอดขั้วแบตก่อนยก'),
    P('seatr', 'เบาะหลัง', 'Rear seat', [1.4, 2.6, .8], 'พับหรือถอดเพื่อเข้าถึงแม่แรงและเครื่องมือ')
  ],
  engine: [
    P('cover', 'ฝาครอบวาล์ว', 'Valve cover', [-4.3, 2.8, .2], 'กันน้ำมันกระเด็น มีฝาเติมน้ำมันเครื่องอยู่ด้านบน'),
    P('cam', 'เพลาลูกเบี้ยว', 'Camshafts', [-3.3, 2.52, .2], 'กดวาล์วให้เปิดปิดตามจังหวะ ฝั่งหนึ่งไอดี อีกฝั่งไอเสีย'),
    P('head', 'ฝาสูบ', 'Cylinder head', [-4.6, 2.32, .4], 'มีวาล์ว หัวเทียน และทางเดินไอดีไอเสีย ขันน็อตตามลำดับในคู่มือ'),
    P('gasket', 'ปะเก็นฝาสูบ', 'Head gasket', [-3.2, 2.19, .3], 'กั้นแรงอัด น้ำ และน้ำมันไม่ให้ปนกัน ใช้ครั้งเดียวแล้วเปลี่ยนใหม่'),
    P('piston', 'ลูกสูบและก้านสูบ', 'Pistons and rods', [-4.8, 1.95, .16], 'สี่ชุด รับแรงระเบิดแล้วส่งลงเพลาข้อเหวี่ยง', 'ลูกสูบ'),
    P('block', 'เสื้อสูบ', 'Engine block', [-3.4, 1.8, .42], 'โครงหลักของเครื่อง มีกระบอกสูบสี่กระบอกเรียงแถว'),
    P('crank', 'เพลาข้อเหวี่ยง', 'Crankshaft', [-4.15, 1.5, .1], 'เปลี่ยนการขึ้นลงของลูกสูบเป็นการหมุน'),
    P('pan', 'อ่างน้ำมันเครื่อง', 'Oil pan', [-3.8, 1.05, .37], 'เก็บน้ำมันเครื่อง น็อตถ่ายน้ำมันอยู่จุดต่ำสุด'),
    P('belt', 'พูลเลย์และสายพาน', 'Pulleys and belt', [-5.35, 1.9, .7], 'พาไดชาร์จและปั๊มน้ำหมุน แตกลายงาแล้วควรเปลี่ยน', 'สายพาน'),
    P('alt', 'ไดชาร์จ', 'Alternator', [-5, 1.95, .8], 'ปั่นไฟเลี้ยงรถและชาร์จแบตเตอรี่ขณะเครื่องเดิน'),
    P('starter', 'มอเตอร์สตาร์ต', 'Starter motor', [-3.4, 1.4, .74], 'ดันเฟืองเล็กไปหมุนล้อช่วยแรงตอนสตาร์ต'),
    P('intake', 'ท่อร่วมไอดี', 'Intake manifold', [-4.15, 2.5, -1], 'แบ่งอากาศเข้าแต่ละสูบให้เท่ากัน'),
    P('exman', 'ท่อร่วมไอเสีย', 'Exhaust manifold', [-4, 2.1, .8], 'รวมไอเสียจากสี่สูบลงท่อเดียว ร้อนมาก ห้ามจับตอนเครื่องร้อน'),
    P('airbox', 'หม้อกรองอากาศ', 'Air filter box', [-3.4, 2.5, -1.4], 'ดักฝุ่นก่อนอากาศเข้าเครื่อง ไส้กรองตันแล้วเครื่องอืด'),
    P('flywheel', 'ล้อช่วยแรง', 'Flywheel', [-3.05, 1.8, .2], 'เก็บแรงหมุนให้เครื่องเดินเรียบ ฟันรอบวงรับเฟืองสตาร์ต'),
    P('clutch', 'ชุดคลัตช์', 'Clutch', [-2.8, 1.65, .25], 'ตัดและต่อกำลังระหว่างเครื่องกับเกียร์')
  ],
  under: [
    P('radiator', 'หม้อน้ำและพัดลม', 'Radiator and fan', [-5.7, 2.1, .7], 'ระบายความร้อนให้น้ำหล่อเย็น ห้ามเปิดฝาตอนร้อน', 'หม้อน้ำ'),
    P('battery', 'แบตเตอรี่', 'Battery', [-5.05, 2.2, 1.65], 'ก่อนซ่อมระบบไฟ ถอดขั้วลบก่อน ตอนใส่ให้ใส่ขั้วลบทีหลัง'),
    P('gearbox', 'ชุดเกียร์', 'Gearbox', [-1.9, 1.6, .25], 'เปลี่ยนแรงบิดและความเร็วให้เหมาะกับทาง'),
    P('frame', 'แชสซี', 'Ladder frame', [.8, 1.3, 1.1], 'คานเหล็กคู่ที่ทุกอย่างยึดอยู่ จุดเด่นของรถกระบะ'),
    P('prop', 'เพลากลาง', 'Propeller shaft', [1.4, 1.2, .1], 'ส่งกำลังจากเกียร์ไปเฟืองท้าย มีข้อต่อกากบาทหัวท้าย'),
    P('axle', 'เฟืองท้ายและเพลาหลัง', 'Rear axle', [3.45, 1.1, .4], 'หักทิศการหมุนไปสองล้อหลัง ปลายสองข้างเป็นดรัมเบรก', 'เฟืองท้าย'),
    P('leaf', 'แหนบหลัง', 'Leaf spring', [4.4, .8, 1.15], 'แผ่นเหล็กซ้อนกัน รับน้ำหนักบรรทุกและยึดเพลาหลัง'),
    P('spring', 'โช้คอัพและสปริงหน้า', 'Coil-over strut', [-4.3, 1.5, 1.45], 'สปริงรับแรงกระแทก โช้คอัพทำให้รถหยุดเด้ง', 'โช้คและสปริง'),
    P('arm', 'ปีกนกหน้า', 'Control arms', [-4, .68, 1.3], 'แขนบนล่างที่ให้ล้อเต้นขึ้นลง ปลายเป็นลูกหมาก'),
    P('disc', 'ดิสก์เบรกหน้า', 'Front disc brake', [-4.5, 1.2, 1.95], 'คาลิปเปอร์สีแดงบีบผ้าเบรกเข้ากับจาน'),
    P('wheel', 'ล้อและยาง', 'Wheel and tyre', [-4.3, 1.5, 2.3], 'ขันน็อตล้อสลับแบบดาว แล้วย้ำด้วยประแจปอนด์'),
    P('rack', 'แร็คพวงมาลัย', 'Steering rack', [-4.92, .95, .4], 'เปลี่ยนการหมุนพวงมาลัยเป็นการเลื่อนซ้ายขวา'),
    P('tank', 'ถังน้ำมัน', 'Fuel tank', [1.05, 1.1, -1.3], 'อยู่ข้างแชสซี ห่างจากท่อไอเสีย ห้ามมีประกายไฟขณะถอด'),
    P('exhaust', 'ท่อไอเสียและหม้อพัก', 'Exhaust system', [5, 1, .95], 'แคตตาไลติกลดก๊าซพิษ หม้อพักลดเสียง', 'ท่อไอเสีย')
  ]
};
const parts = Object.entries(LIST).flatMap(([g, l]) => l.map(p => ({ ...p, key: 1, grp: GRP[g], when: st => tagged(st, p.id), show: st => (st.show !== 'all' && st.show !== g || g !== 'body' && st.e < 60 && p.id !== 'wheel') && { e: Math.max(st.e, 100), show: g } })));
const count = l => l.length;

export default {
  id: 'car', title: 'รถทั้งคัน แยกชิ้นส่วน', en: 'Whole car, exploded view',
  view: VIEW, slide: 'e', hint: 'ลากชิ้นส่วนออกมาได้ ลากที่ว่างเพื่อหมุน',
  state: { e: 0, show: 'all', auto: 'off', paint: 'blue', lamp: 'off', t: 0, last: '' },
  build,
  tick(st, dt) { if (!st.playing || st.auto !== 'on') return; st.t += dt; st.e = Math.round(50 - 50 * Math.cos(st.t * .7)); },
  live: st => `<b>${st.e === 0 ? 'ประกอบครบ' : st.e === 100 ? 'แยกครบทุกชิ้น' : `แยกแล้ว ${st.e}%`}</b><span>${SHOW[st.show]} ${st.show === 'all' ? parts.length : LIST[st.show].length} ชิ้นส่วน</span>`,
  live_: {},
  parts,
  overview: `<p class="lead">รถกระบะหนึ่งคันมีชิ้นใหญ่อะไรบ้าง ลากแถบ "แยกส่วน" ใต้โมเดล ทุกชิ้นจะเลื่อนออกจากที่ของมัน แล้วลากกลับเพื่อประกอบคืน</p>
  <h3>ลองทำสามอย่าง</h3><p>ลากแถบแยกส่วนช้า ๆ แล้วดูว่าอะไรออกก่อน ใช้นิ้วหรือเมาส์ลากชิ้นใดชิ้นหนึ่งออกมาดูใกล้ ๆ แล้ววางกลับที่เดิม และแตะชิ้นส่วนเพื่ออ่านหน้าที่</p>
  <h3>ดูทีละหมวด</h3><p>แท็บปรับค่าเลือกดูเฉพาะตัวถัง ห้องโดยสาร เครื่องยนต์ หรือใต้ท้องรถได้ ภาพจะขยายให้เห็นชิ้นเล็กชัดขึ้น</p>
  <h3>ทำไมต้องรถกระบะ</h3><p>รถกระบะมีแชสซีแยกจากตัวถัง ห้องโดยสารและกระบะท้ายวางบนแชสซีแล้วขันน็อต จึงเห็นชัดว่าอะไรยึดกับอะไร รถเก๋งส่วนใหญ่เชื่อมตัวถังกับพื้นเป็นชิ้นเดียว</p>
  <div class="danger"><b>ความปลอดภัย</b> ภาพนี้แยกทุกชิ้นพร้อมกันเพื่อให้เห็นตำแหน่ง งานจริงต้องถอดตามลำดับในคู่มือ ถอดขั้วลบแบตเตอรี่ก่อน รองขาตั้งก่อนมุดใต้ท้องรถ และห้ามยืนใต้เครื่องยนต์ที่แขวนอยู่</div>`,
  steps: [
    { title: 'รถประกอบครบ', text: 'เห็นเฉพาะตัวถัง กระจก และล้อ ชิ้นที่ทำให้รถวิ่งซ่อนอยู่ข้างใน', set: { show: 'all', e: 0, auto: 'off' }, focus: 'bed' },
    { title: 'แผ่นตัวถังออกก่อน', text: 'ฝากระโปรง กันชน ประตู และกระจก เปิดทางให้เห็นห้องเครื่องและห้องโดยสาร', set: { show: 'body', e: 100, auto: 'off' }, focus: 'hood' },
    { title: 'ห้องโดยสาร', text: 'คอนโซล พวงมาลัย และเบาะ ยึดกับพื้นห้องโดยสาร', set: { show: 'cabin', e: 100, auto: 'off' }, focus: 'dash' },
    { title: 'ผ่าเครื่องยนต์', text: 'จากบนลงล่าง ฝาครอบวาล์ว เพลาลูกเบี้ยว ฝาสูบ ปะเก็น ลูกสูบ เสื้อสูบ เพลาข้อเหวี่ยง และอ่างน้ำมันเครื่อง', set: { show: 'engine', e: 100, auto: 'off' }, focus: 'piston' },
    { title: 'กำลังไปถึงล้อ', text: 'เครื่องยนต์ คลัตช์ เกียร์ เพลากลาง เฟืองท้าย แล้วถึงล้อหลัง ทุกชิ้นยึดกับแชสซี', set: { show: 'under', e: 100, auto: 'off' }, focus: 'prop' },
    { title: 'เห็นทั้งคัน', text: 'ทุกชิ้นอยู่ตรงแนวที่มันประกอบเข้าไป ลากแถบกลับเป็น 0 เพื่อประกอบคืน', set: { show: 'all', e: 100, auto: 'off' }, focus: 'frame' }
  ],
  leaveSteps: { auto: 'off' },
  controls: [
    { type: 'range', key: 'e', label: 'แยกส่วน', min: 0, max: 100, step: 1, fmt: v => v + '%', run: (st, v) => { st.e = v; st.auto = 'off'; } },
    { type: 'seg', key: 'show', label: 'ดูเฉพาะ', options: Object.entries(SHOW) },
    { type: 'seg', key: 'auto', label: 'แยกและประกอบให้ดูเอง', options: [['off', 'หยุด'], ['on', 'เล่นวน']], run: (st, v) => { st.auto = v; if (v === 'on') { st.t = Math.acos(1 - st.e / 50) / .7; st.playing = true; } } },
    { type: 'seg', key: 'paint', label: 'สีรถ', options: Object.entries(PAINT).map(([k, [n]]) => [k, n]) },
    { type: 'seg', key: 'lamp', label: 'ไฟรถ', options: [['off', 'ปิด'], ['on', 'เปิดไฟหน้า'], ['haz', 'ไฟฉุกเฉิน']] }
  ],
  readout: st => ({
    big: [st.e + '%', st.e === 0 ? 'ประกอบครบ' : 'ระยะที่แยกออก'],
    rows: Object.entries(LIST).map(([g, l]) => [SHOW[g], count(l) + ' ชิ้นส่วน']),
    note: st.last ? `ชิ้นที่ลากล่าสุด: ${parts.find(p => p.id === st.last).name} วางใกล้ที่เดิมเพื่อใส่กลับ หรือลากแถบไปที่ 0 เพื่อประกอบคืนทั้งคัน` : 'ล้อ ประตู และชิ้นที่มีซ้ายขวา นับเป็นหนึ่งชนิด'
  }),
  quiz: [
    { q: 'ชิ้นใดเป็นโครงหลักที่เครื่องยนต์ กระบะท้าย และช่วงล่างของรถกระบะยึดอยู่', c: ['หลังคา', 'แชสซี', 'กันชนหน้า', 'คอนโซล'], a: 1, why: 'แชสซีเป็นคานเหล็กคู่ยาวตลอดคัน ชิ้นอื่นขันยึดกับมัน' },
    { q: 'เรียงจากบนลงล่างของเครื่องยนต์ ข้อใดถูก', c: ['อ่างน้ำมันเครื่อง เสื้อสูบ ฝาสูบ', 'เสื้อสูบ ฝาครอบวาล์ว ฝาสูบ', 'ฝาครอบวาล์ว ฝาสูบ เสื้อสูบ', 'ฝาสูบ อ่างน้ำมันเครื่อง เสื้อสูบ'], a: 2, why: 'ฝาครอบวาล์วอยู่บนสุด ถัดมาคือฝาสูบ เสื้อสูบ และอ่างน้ำมันเครื่องอยู่ล่างสุด' },
    { q: 'อะไรอยู่ระหว่างฝาสูบกับเสื้อสูบ', c: ['ปะเก็นฝาสูบ', 'ชุดคลัตช์', 'แหนบ', 'หม้อน้ำ'], a: 0, why: 'ปะเก็นกั้นแรงอัด น้ำ และน้ำมันไม่ให้รั่วหรือปนกัน' },
    { q: 'กำลังจากชุดเกียร์ไปเฟืองท้ายผ่านชิ้นใด', c: ['แร็คพวงมาลัย', 'ท่อไอเสีย', 'เพลากลาง', 'ปีกนก'], a: 2, why: 'เพลากลางทอดยาวใต้ท้องรถ เชื่อมท้ายเกียร์กับเฟืองท้าย' },
    { q: 'ก่อนถอดชิ้นส่วนไฟฟ้าหรือเบาะที่มีถุงลม ควรทำอะไรก่อน', c: ['สตาร์ตเครื่อง', 'ถอดขั้วลบแบตเตอรี่', 'เติมน้ำมัน', 'เปิดไฟหน้า'], a: 1, why: 'ตัดไฟก่อน กันลัดวงจรและกันถุงลมทำงานเอง แล้วรอตามเวลาที่คู่มือกำหนด' }
  ]
};
