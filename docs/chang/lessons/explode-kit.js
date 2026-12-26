/* บทแยกชิ้นส่วนรถทั้งคัน: เวที การลาก การรวมชิ้น และปุ่มควบคุมที่ใช้ร่วมกัน */
import { THREE, add, clamp, crease, fused, group, ink, paint } from '../kit.js';
import { ease } from './chassis-kit.js';

/** แผ่นโค้งหนา d จากฟังก์ชันผิว P(u, v) */
export function sheet(P, nu, nv, d) {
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
/** รวมชิ้นย่อยที่วัสดุเดียวกันให้เหลือคำสั่งวาดเดียว รถทั้งคันจึงลื่นบนมือถือ */
export function bake(g) {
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
/** กล่องครอบแต่ละชิ้นขณะประกอบ ใช้คำนวณขนาดภาพให้พอดีจอ */
export function boxes(car, list) { car.updateMatrixWorld(true); for (const p of list) { p.box = new THREE.Box3().setFromObject(p.g); p.pull = new THREE.Vector3(); p.now = new THREE.Vector3(); } }

const smooth = t => t * t * (3 - 2 * t);
/** ชิ้นที่เริ่มออกที่จังหวะ t0 ออกไปแล้วกี่ส่วนเมื่อแยกทั้งคันไปแล้ว e (0–1) */
export const part = (e, t0) => smooth(clamp((e - t0) / .62));

/** เวทีแยกชิ้นส่วน ใช้ร่วมกันทั้งรถยนต์และจักรยานยนต์
 * view = มุมกล้อง, make(car) คืน { list, paint, lights }, paint = ตารางสี, inside(p) = ชิ้นที่อยู่ข้างใน ไม่ต้องวาดตอนประกอบครบ, turn(st) = มุมหันของรถ */
export const stage = ({ view: VIEW, make, paint: PAINT, inside, turn = () => 0 }) => function build(root, st) {
  const car = group(root), rig = make(car), { list } = rig, at = new THREE.Vector3(...VIEW.at), look = new THREE.Vector3(...VIEW.from).sub(at).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(look).normalize(), up = look.clone().cross(right), all = new THREE.Box3(), b = new THREE.Box3(), v = new THREE.Vector3();
  const [w, h] = VIEW.size, top = h * .46, bot = -h * .35, far = new THREE.Vector3(...VIEW.from).distanceTo(at);
  const Y = new THREE.Vector3(0, 1, 0), turned = () => turn(st);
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
      for (const p of list) { p.g.visible = p.grp === st.show || st.show === 'all' && !(shut && inside(p)); p.now.copy(p.off).multiplyScalar(part(cur, p.t0)); v.copy(p.now).add(p.pull); if (p === held || !dt) p.g.position.copy(v); else p.g.position.lerp(v, 1 - Math.exp(-dt * 12)); }
      fit(dt); ways();
      if (hue !== st.paint) rig.paint(PAINT[hue = st.paint][1]);
      clock += dt; rig.lights(st.lamp !== 'off', st.lamp === 'haz' && clock % .9 < .45);
    }
  };
};

/** ข้อมูลบทที่ได้จากรายการชิ้น: LIST = { หมวด: [ชิ้น] }, SHOW = ชื่อหมวด, tagged(st, id) = ชิ้นที่ขึ้นป้าย, skin = หมวดเปลือกนอก */
export function lesson({ LIST, SHOW, PAINT, tagged, skin, seen = [], lamp }) {
  const parts = Object.entries(LIST).flatMap(([g, l]) => l.map(p => ({ ...p, key: 1, grp: g, when: st => tagged(st, p.id), show: st => (st.show !== 'all' && st.show !== g || g !== skin && st.e < 60 && !seen.includes(p.id)) && { e: Math.max(st.e, 100), show: g } })));
  return {
    parts, hunt: { show: SHOW, ids: g => parts.filter(p => g === 'all' || p.grp === g).map(p => p.id) }, slide: 'e', hint: 'ลากชิ้นส่วนออกมาได้ ลากที่ว่างเพื่อหมุน', live_: {}, leaveSteps: { auto: 'off' },
    state: { e: 0, show: 'all', auto: 'off', paint: Object.keys(PAINT)[0], lamp: 'off', t: 0, last: '' },
    tick(st, dt) { if (!st.playing || st.auto !== 'on') return; st.t += dt; st.e = Math.round(50 - 50 * Math.cos(st.t * .7)); },
    live: st => `<b>${st.e === 0 ? 'ประกอบครบ' : st.e === 100 ? 'แยกครบทุกชิ้น' : `แยกแล้ว ${st.e}%`}</b><span>${SHOW[st.show]} ${st.show === 'all' ? parts.length : LIST[st.show].length} ชิ้นส่วน</span>`,
    controls: [
      { type: 'range', key: 'e', label: 'แยกส่วน', min: 0, max: 100, step: 1, fmt: v => v + '%', run: (st, v) => { st.e = v; st.auto = 'off'; } },
      { type: 'seg', key: 'show', label: 'ดูเฉพาะ', options: Object.entries(SHOW) },
      { type: 'seg', key: 'auto', label: 'แยกและประกอบให้ดูเอง', options: [['off', 'หยุด'], ['on', 'เล่นวน']], run: (st, v) => { st.auto = v; if (v === 'on') { st.t = Math.acos(1 - st.e / 50) / .7; st.playing = true; } } },
      { type: 'seg', key: 'paint', label: 'สีรถ', options: Object.entries(PAINT).map(([k, [n]]) => [k, n]) },
      { type: 'seg', key: 'lamp', label: 'ไฟรถ', options: lamp }
    ],
    readout: st => ({
      big: [st.e + '%', st.e === 0 ? 'ประกอบครบ' : 'ระยะที่แยกออก'],
      rows: Object.entries(LIST).map(([g, l]) => [SHOW[g], l.length + ' ชิ้นส่วน']),
      note: st.last ? `ชิ้นที่ลากล่าสุด: ${parts.find(p => p.id === st.last).name} วางใกล้ที่เดิมเพื่อใส่กลับ หรือลากแถบไปที่ 0 เพื่อประกอบคืนทั้งคัน` : 'ชิ้นที่มีซ้ายขวา นับเป็นหนึ่งชนิด'
    })
  };
}
/** ข้อมูลหนึ่งชิ้น */
export const P = (id, name, en, at, text, short) => ({ id, name, en, at, text, ...(short ? { short } : {}) });
