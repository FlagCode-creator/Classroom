import { THREE, D, add, many, group, mat, clear, box, cyl, poly, slab, rbox, ring, gear, coil, lathe, curve, tube, bolts, dots, glow, clamp, mix } from '../kit.js';
import { ds, metals } from './engine-kit.js';
import { makeWheel, makeDisc, around, ease } from './chassis-kit.js';
import { half, stream, screen, ink } from './show-kit.js';

const H = Math.PI / 2, PEAK = { dry: .95, wet: .6, ice: .18 }, R = .3, G = 9.81;
/** สัมประสิทธิ์แรงยึดตามอัตราลื่น s (0–1): สูงสุดราว 15% แล้วตกเมื่อล้อล็อก */
export const mu = (s, road) => { const p = PEAK[road], q = s / .15; return s <= .15 ? p * q * (2 - q) : p * mix(1, .72, (s - .15) / .85); };
/** เดินเวลา dt วินาที: v = ความเร็วรถ, w = ความเร็วขอบล้อ, p = ความดัน 0–1 */
export function brakeStep(b, st, dt) {
  const on = b.v > .3 && st.brake > 0, slip = b.v > .1 ? clamp((b.v - b.w) / b.v) : 0, work = st.abs === 'on' && st.fault === 'none', want = st.brake / 100;
  if (work && on && b.v > 1.6) { if (slip > .2) b.phase = 'drop'; else if (slip > .13 && b.phase !== 'drop') b.phase = 'hold'; else if (slip < .1) b.phase = 'build'; } else b.phase = 'build';
  if (!on) b.p = Math.max(0, b.p - dt * 6); else if (b.phase === 'drop') b.p = Math.max(.03, b.p - dt * 7); else if (b.phase === 'build') b.p = Math.min(want, b.p + dt * (work ? 3.4 : 6));
  const f = mu(slip, st.road) * G; if (st.brake > 0) { b.v = Math.max(0, b.v - f * dt); b.dist += b.v * dt; }
  b.w = clamp(b.w + (f * 6 - b.p * 95) * dt, 0, b.v); if (st.brake == 0) b.w = b.v; b.t += b.v > .05 && st.brake > 0 ? dt : 0; b.slip = slip; return b;
}
const fresh = kmh => ({ v: kmh / 3.6, w: kmh / 3.6, p: 0, phase: 'build', dist: 0, t: 0, slip: 0 });
/** ระยะเบรกจนหยุดของเงื่อนไขหนึ่ง (เมตร) */
export function stop(st) { const b = fresh(st.kmh), q = { ...st, brake: 100 }; for (let i = 0; i < 40000 && b.v > .3; i++) brakeStep(b, q, .002); return b.dist; }
const TH = { build: 'เพิ่มแรงดัน', hold: 'คงแรงดัน', drop: 'ลดแรงดัน' };

function build(root, st) {
  const { steel, forged, brass, black, rubber, alu, cut, hole } = metals(), W = [-7, .4, 0];
  // ล้อ จานฟัน เซนเซอร์ และคาลิปเปอร์
  const wg = group(root, { at: W, rot: [0, -.5, 0] }), w = makeWheel(wg, { R: 3.1, r: 2.1, w: 1.8, at: [0, 0, -1.6] }); add(w, box(.36, .06, 1.5), mat(0xffd34a), { at: [0, 3.09, 0], hull: false }); const dk = makeDisc(wg, { R: 1.9, ri: .85, t: .3, at: [0, 0, .1] }), hb = group(wg); add(hb, cyl(.75, 1), forged, { at: [0, 0, .1], rot: [H, 0, 0], part: 'disc' }); const tone = group(wg, { at: [0, 0, .75], part: 'tone' }); add(tone, gear(1.1, 44, .3, .62, .07), mat(0xe0a53a, 'steel')); add(tone, box(.3, .1, .02), mat(0xffffff), { at: [.86, 0, .16], hull: false });
  const cal = group(wg, { at: [-1.35, .75, .1], rot: [0, 0, .5], part: 'caliper' }); add(cal, rbox(.9, 1.5, 1.1, .16), mat(0xc62f22, 'paint')); bolts(cal, [[0, .45, .57, H], [0, -.45, .57, H]], .13); const sn = group(wg, { at: [1.02, 1.02, .8], rot: [0, 0, -.78], part: 'sensor' }); add(sn, cyl(.2, .8), black, { at: [0, .45, 0] }); add(sn, cyl(.13, .12), steel, { at: [0, .02, 0] }); add(sn, rbox(.7, .2, .36, .05), black, { at: [.3, .7, 0] }); const pulse = [0, 1, 2].map(i => add(sn, new THREE.TorusGeometry(.2 + i * .14, .02, 6, 24, 2.2), new THREE.MeshBasicMaterial({ color: 0x58c8ff, transparent: true }), { at: [0, 0, .2], rot: [0, 0, Math.PI + .45], hull: false }));
  add(root, box(8, .2, 7), new THREE.MeshStandardMaterial({ color: 0x50565f, roughness: .9 }), { at: [-6.4, -2.85, -1], part: 'road' }); const rm = root.children.at(-1).material, dash = [0, 1, 2, 3].map(i => add(root, box(1, .02, .2), mat(0xffffff), { at: [0, -2.74, 1.8], hull: false, shadow: false, part: 'road' })), tar = { dry: new THREE.Color(0x50565f), wet: new THREE.Color(0x44617a), ice: new THREE.Color(0xc4e6f5) };
  // ชุดไฮดรอลิกผ่าหน้า: วาล์วเข้า วาล์วออก ปั๊ม ถังพัก
  const hu = group(root, { at: [3.4, .2, 0] }); add(hu, slab(poly([[-3.6, -2.6], [3.6, -2.6], [3.6, 2.6], [-3.6, 2.6]]), 1.6, 0), [mat(0xc3cad1, 'cut'), alu], { part: 'block' }); const chan = (pts, p) => { const c = curve(pts, .1); add(hu, tube(c, .16, 60), new THREE.MeshStandardMaterial({ color: 0x5b4a2a, roughness: .4 }), { part: 'block', hull: false }); return stream(hu, c.getPoints(40).map(v => [v.x, v.y, v.z + .16]), p, .12, 0xffc24a); };
  const fi = chan([[0, 2.6, .02], [0, 1.9, .02], [-1.8, 1.9, .02], [-1.8, -.4, .02], [-3.5, -.4, .02]], 14), fo = chan([[-1.8, -.4, .02], [-.2, -.4, .02], [1.2, -.4, .02], [1.2, -1.7, .02]], 10), fr = chan([[1.2, -1.7, .02], [2.7, -1.7, .02], [2.7, 1.9, .02], [0, 1.9, .02]], 14);
  const valve = (x, y, id, c, name) => { const g = group(hu, { at: [x, y, .1], part: id }), lamp = new THREE.MeshStandardMaterial({ color: c, roughness: .45, emissive: c, emissiveIntensity: 0 }); add(g, ring(.62, .3, .5), lamp, { at: [0, .75, .2] }); half(g, [[.3, -.1], [.62, -.1], [.62, 1.2], [.3, 1.2]], ds(0x39414d, 'paint'), { at: [0, .1, .25] }); add(g, coil(.42, .9, 7, .05), mat(0xb8602f, 'steel'), { at: [0, .3, .25] }); const n = group(g, { at: [0, 0, .28] }); add(n, cyl(.17, 1.2), steel, { at: [0, .55, 0] }); add(n, cyl(.05, .3, .17), steel, { at: [0, -.18, 0] }); void name; g.children[0].visible = false; return { n, lamp, g }; };
  const vi = valve(-1.8, .5, 'inlet', 0x35c07a), vo = valve(-.2, -.2, 'outlet', 0xff6a3a); for (const v of [vi, vo]) { v.led = add(v.g, new THREE.SphereGeometry(.16, 16, 12), v.lamp, { at: [0, 1.62, .3], hull: false }); }
  const ac = group(hu, { at: [1.2, -2, .1], part: 'accum' }); half(ac, [[.55, -.5], [.75, -.5], [.75, .55], [.55, .55]], ds(0x8b96a2, 'steel')); const ap = add(ac, cyl(.53, .18), steel); add(ac, coil(.36, .4, 4, .05), brass, { at: [0, -.48, 0] }); const pu = group(hu, { at: [2.7, .1, .15], part: 'pump' }); add(pu, ring(.85, .7, .4), alu); const ecc = group(pu); add(ecc, cyl(.45, .36), mat(0x3f86cf, 'steel'), { at: [.14, 0, 0], rot: [H, 0, 0] }); add(ecc, cyl(.14, .5), steel, { rot: [H, 0, 0] }); add(pu, rbox(.3, .5, .3, .05), brass, { at: [0, .75, 0] });
  add(hu, cyl(1.1, 2.4), black, { at: [2.4, 0, -2.6], rot: [H, 0, 0], part: 'pump' });
  // แม่ปั๊มและแป้น
  const mc = group(root, { at: [3.4, 5.2, 0], part: 'pedal' }); add(mc, cyl(.5, 2.4), alu, { rot: [0, 0, H] }); add(mc, rbox(1.8, .7, .9, .12), clear(0xf6f1e2, .7), { at: [0, .85, 0] }); add(mc, cyl(.12, 1.6), steel, { at: [1.8, 0, 0], rot: [0, 0, H] }); const pd = group(root, { at: [6.3, 7, 0], part: 'pedal' }); add(pd, slab(poly([[-.14, .1], [.14, .1], [.18, -2], [.5, -3.3], [.2, -3.4], [-.14, -2]]), .28, .14), mat(0x39414d, 'powder')); add(pd, box(.2, .9, 1.2, .05), rubber, { at: [.42, -3.3, 0], rot: [0, 0, .2] }); const kick = add(root, tube(curve([[3.4, 4.7, 0], [3.4, 3.6, .2], [3.4, 2.7, .02]]), .15), mat(0xb8602f, 'steel'), { part: 'pipe' }); void kick;
  const wp = curve([[-.1, -.2, 0], [-1.4, -.4, .8], [-3.2, -.6, 1.6], [-5.6, .2, 2], [-7.6, 1.2, 1.4]]); add(root, tube(wp, .14, 70), rubber, { part: 'pipe' });
  // กล่องควบคุมและสาย
  const ec = group(root, { at: [9.1, .4, 0], part: 'ecu' }); add(ec, rbox(2.4, 3, .7, .14), mat(0x2f3a46, 'plastic')); add(ec, rbox(1.8, .5, .5, .08), black, { at: [0, -1.6, 0] }); const lamp = new THREE.MeshStandardMaterial({ color: 0x5a3a10, emissive: 0xffa01a, emissiveIntensity: 0 }); add(ec, ring(.62, .5, .06), lamp, { at: [0, .5, .37] }); for (const s of [-1, 1]) add(ec, slab(poly(Array.from({ length: 11 }, (_, i) => { const a = (-40 + i * 8) * D; return [.82 * Math.cos(a), .82 * Math.sin(a)]; }).concat(Array.from({ length: 11 }, (_, i) => { const a = (40 - i * 8) * D; return [.72 * Math.cos(a), .72 * Math.sin(a)]; }))), .05, .38), lamp, { at: [0, .5, 0], rot: [0, 0, s < 0 ? Math.PI : 0] }); const sc = curve([[-6, 2.3, 1], [-4.6, 3.4, 1.4], [-1.4, 3.6, 1], [.6, -3.2, 1], [6, -3.4, .6], [9.1, -1.4, .2]]); add(root, tube(sc, .07, 90), mat(0x3f86cf, 'gloss'), { part: 'wire' }); const sg = stream(root, sc.getPoints(60).map(v => [v.x, v.y, v.z + .1]), 16, .1, 0x9fd8ff); add(root, tube(curve([[8, .8, 0], [7.5, 1.4, .3], [6.9, 1.2, .1]]), .1), mat(0xf0c02e, 'gloss'), { part: 'wire' });
  // กราฟความเร็ว
  const hist = [], scr = screen(root, { at: [-3.4, 7.1, -1.6], w: 9.6, h: 3.9, px: 90, draw: (g, w0, h0) => { g.fillStyle = '#16222e'; g.fillRect(0, 0, w0, h0); g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 3; g.beginPath(); g.moveTo(30, h0 - 30); g.lineTo(w0 - 20, h0 - 30); g.stroke(); for (const [k, c, lw] of [[2, '#ff7a3a', 4], [0, '#58c8ff', 8], [1, '#ffd34a', 6]]) { g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); hist.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](30 + i / 220 * (w0 - 50), h0 - 30 - p[k] * (h0 - 110))); g.stroke(); } ink(g, 'ความเร็วรถ', 30, 46, 34, '#58c8ff'); ink(g, 'ความเร็วล้อ', 250, 46, 34, '#ffd34a'); ink(g, 'แรงดันเบรก', 480, 46, 34, '#ff7a3a'); } });
  const smoke = dots(root, 26, .13, 0xffffff); let a = 0, d = 0, t = 0, tick = 0, e = 0, p = 0;
  return {
    update(dt) {
      const b = st.b, run = st.playing ? dt : 0, act = st.abs === 'on' && st.fault === 'none' && st.brake > 0 && b.v > 1.6; t += run; a += run * b.w * .28; d += run * b.v * .55; w.rotation.z = tone.rotation.z = -a; dk.g.rotation.z = -a; p = ease(p, b.p, dt, 14); dash.forEach((m, i) => { m.position.x = -6.4 + 4 - ((d + i * 2.1) % 8.4) * .92; m.visible = Math.abs(m.position.x + 6.4) < 3.5; });
      rm.color.lerp(tar[st.road], dt ? 1 - Math.exp(-dt * 5) : 1); rm.roughness = st.road === 'dry' ? .9 : .15; pulse.forEach((m, i) => { m.material.opacity = st.fault === 'sensor' ? 0 : b.w > .3 ? .35 + .5 * Math.sin(t * 20 - i) ** 2 : .15; });
      const ic = act && b.phase !== 'build', oo = act && b.phase === 'drop'; vi.n.position.y = ease(vi.n.position.y, ic ? -.12 : .22, dt, 22); vo.n.position.y = ease(vo.n.position.y, oo ? .22 : -.12, dt, 22); vi.lamp.emissiveIntensity = ic ? 1.6 : 0; vo.lamp.emissiveIntensity = oo ? 1.8 : 0; fi(t * .9, st.brake > 0 && !ic ? 1 : .001); fo(t * 1.2, oo ? 1 : .001); fr(t * 1.2, act ? 1 : .001); e += run * (act ? 16 : 0); ecc.rotation.z = e; ap.position.y = ease(ap.position.y, oo ? -.1 : .3, dt, 8);
      pd.rotation.z = -st.brake / 100 * .3 + (act ? Math.sin(t * 38) * .025 : 0); lamp.emissiveIntensity = st.fault !== 'none' || st.abs === 'off' ? 1.7 : act ? .5 + .5 * Math.sin(t * 20) : 0; sg(t * .8, st.fault === 'sensor' ? 0 : 1);
      const lock = b.slip > .6 && b.v > 1; smoke.set(i => { const u = (i / 26 + t * 1.3) % 1; return [-6 + u * 3.4, -2.5 + u * 1.2 + (i % 3) * .2, .4 + (i * .618 % 1 - .5) * 1.4, lock && st.road !== 'ice' ? 2.4 * (1 - u) : 0]; });
      if (st.reset) { st.reset = 0; hist.length = 0; } if (run && st.brake > 0 && b.v > .05 && ++tick % 2 === 0 && hist.length < 220) { const k = st.kmh / 3.6; hist.push([b.v / k, b.w / k, b.p]); if (tick % 6 === 0) scr(); } else if (!hist.length) { if (tick !== -1) { scr(); tick = -1; } }
    }
  };
}

const N = { kmh: 80, road: 'wet', abs: 'on', brake: 100, fault: 'none' };
export default {
  id: 'abs', title: 'ABS', en: 'Anti-lock braking system',
  view: { from: [1, 6, 33], at: [.4, 2.1, 0], size: [21.6, 14.6], turn: 50 },
  state: { ...N, b: fresh(80), key: '', wait: 0, reset: 0 }, build,
  tick(st, dt) {
    const k = [st.kmh, st.road, st.abs, st.fault, st.brake > 0].join(); if (k !== st.key) { st.key = k; st.b = fresh(st.kmh); st.wait = 0; st.reset = 1; }
    if (!st.playing) return; const q = dt * .5; for (let i = 0; i < 12; i++) brakeStep(st.b, st, q / 12); if (st.b.v < .3 && st.brake > 0) { st.b.v = st.b.w = 0; st.wait += dt; if (st.wait > 3) st.key = ''; }
  },
  live: st => { const b = st.b; return `<b>${b.v < .3 ? `หยุดแล้ว ใช้ระยะ ${b.dist.toFixed(1)} ม.` : `${(b.v * 3.6).toFixed(0)} กม./ชม. ลื่น ${(b.slip * 100).toFixed(0)}%`}</b><span>${b.v < .3 ? 'กำลังเริ่มรอบใหม่' : b.slip > .6 ? 'ล้อล็อก บังคับทิศไม่ได้' : st.abs === 'on' && st.fault === 'none' && st.brake > 0 ? TH[b.phase] : 'ล้อยังหมุน'}</span>`; },
  parts: [
    { id: 'wheel', name: 'ล้อ', en: 'Wheel', text: 'แถบสีเหลืองช่วยดูว่าล้อหมุนหรือล็อก' },
    { id: 'tyre', key: 1, still: 2, name: 'ยาง', en: 'Tyre', at: [0.18, 1.5, -2.55], text: 'ยึดถนนดีที่สุดตอนลื่นราว 15% ล็อกแล้วแรงยึดลดลงและเลี้ยวไม่ได้' },
    { id: 'disc', name: 'จานเบรก', en: 'Disc', text: 'รับแรงบีบจากคาลิปเปอร์' },
    { id: 'tone', key: 1, still: 1, name: 'จานฟันวัดความเร็ว', en: 'Tone ring', at: [-.6, -.7, .2], text: 'หมุนไปกับล้อ 44 ฟัน' },
    { id: 'sensor', key: 1, name: 'เซนเซอร์ความเร็วล้อ', en: 'Wheel speed sensor', at: [.3, .8, .2], text: 'นับฟันที่ผ่าน เปื้อนผงเหล็กแล้วอ่านผิด ไฟ ABS ติด' },
    { id: 'caliper', key: 1, name: 'คาลิปเปอร์', en: 'Caliper', at: [-.2, .4, .6], text: 'แรงดันถูกสั่งเพิ่ม คง และลดหลายครั้งต่อวินาที' },
    { id: 'block', key: 1, name: 'ชุดไฮดรอลิก', en: 'Hydraulic unit', at: [3.4, 2.4, .1], text: 'อยู่ระหว่างแม่ปั๊มกับล้อทั้งสี่ ภาพนี้แสดงช่องของล้อเดียว' },
    { id: 'inlet', key: 1, name: 'วาล์วเข้า', en: 'Inlet valve', at: [-.4, 1.2, .4], text: 'ปกติเปิด ปิดเมื่อล้อเริ่มจะล็อก เท้ากดเพิ่มก็ไม่ถึงล้อ' },
    { id: 'outlet', key: 1, name: 'วาล์วออก', en: 'Outlet valve', at: [.4, 1.2, .4], text: 'ปกติปิด เปิดเพื่อระบายแรงดันให้ล้อกลับมาหมุน' },
    { id: 'accum', name: 'ถังพักน้ำมัน', en: 'Accumulator', text: 'รับน้ำมันที่ระบายออกชั่วคราว' },
    { id: 'pump', key: 1, name: 'ปั๊มดูดกลับ', en: 'Return pump', at: [.5, -.5, .3], text: 'ดันน้ำมันกลับไปแม่ปั๊ม แป้นจึงสั่นใต้เท้า เป็นเรื่องปกติ' },
    { id: 'pedal', key: 1, name: 'แป้นและแม่ปั๊ม', en: 'Pedal and master cylinder', at: [-1, .9, .3], text: 'เหยียบให้สุดและค้างไว้ อย่าย้ำ' },
    { id: 'ecu', key: 1, name: 'กล่อง ABS', en: 'ABS controller', at: [.8, 1.2, .4], text: 'เทียบความเร็วสี่ล้อ ล้อไหนช้าผิดปกติแปลว่ากำลังจะล็อก' },
    { id: 'pipe', name: 'ท่อเบรก', en: 'Brake lines', text: 'ส่งแรงดันไปล้อ' },
    { id: 'wire', name: 'สายสัญญาณ', en: 'Wiring', text: 'ขาดที่ซุ้มล้อบ่อยเพราะล้อขยับตลอด' },
    { id: 'road', name: 'พื้นถนน', en: 'Road', text: 'เลือกแห้ง เปียก หรือน้ำแข็ง' },
    { id: 'screen', key: 1, name: 'กราฟความเร็ว', en: 'Speed trace', at: [-4.4, 1.4, .2], text: 'เส้นสีเหลืองไม่ควรตกถึงศูนย์ก่อนเส้นสีฟ้า' }
  ],
  overview: `<p class="lead">ล้อที่ล็อกแล้วไถลไปกับถนน เบรกได้แย่กว่าและเลี้ยวไม่ได้ ABS ปล่อยและกดเบรกสลับกันเร็วมาก ล้อจึงเกือบล็อกแต่ไม่ล็อก</p>
  <h3>สามจังหวะที่วนซ้ำ</h3><ol><li><b>เพิ่ม</b> วาล์วเข้าเปิด แรงดันถึงล้อ</li><li><b>คง</b> ล้อเริ่มช้าผิดปกติ ปิดวาล์วเข้า</li><li><b>ลด</b> เปิดวาล์วออก ล้อกลับมาหมุน</li></ol>
  <h3>ประโยชน์จริงคือยังเลี้ยวได้</h3><p>บนถนนแห้งระยะเบรกสั้นลงเล็กน้อย แต่ยังหักหลบสิ่งกีดขวางได้ บนกรวดหรือทรายหนา ระยะอาจยาวขึ้น</p>
  <div class="danger"><b>ข้อควรรู้</b> มี ABS แล้วต้องเว้นระยะเท่าเดิม ถนนเปียกเว้นเป็นสองเท่า ฉุกเฉินให้เหยียบสุดค้างไว้แล้วบังคับทิศ อย่าย้ำแป้น ก่อนซ่อมชุดไฮดรอลิกต้องระบายแรงดันตามคู่มือ</div>`,
  steps: [
    { title: 'วิ่งปกติ', text: 'เซนเซอร์นับฟันตลอดเวลา', set: { ...N, brake: 0 }, focus: 'sensor' },
    { title: 'ไม่มี ABS ล้อล็อก', text: 'เส้นสีเหลืองตกถึงศูนย์ทันที รถไถล', set: { ...N, abs: 'off' }, focus: 'tyre' },
    { title: 'ล้อเริ่มช้าผิดปกติ', text: 'วาล์วเข้าปิด แรงดันไม่เพิ่ม', set: { ...N }, focus: 'inlet' },
    { title: 'ระบายแรงดัน', text: 'วาล์วออกเปิด ล้อกลับมาหมุน', set: { ...N, road: 'ice', kmh: 60 }, focus: 'outlet' },
    { title: 'ปั๊มดูดน้ำมันกลับ', text: 'แป้นสั่นใต้เท้า เหยียบค้างไว้', set: { ...N }, focus: 'pump' }
  ],
  controls: [
    { type: 'range', key: 'kmh', label: 'ความเร็วเริ่มเบรก', min: 30, max: 120, step: 10, fmt: v => v + ' กม./ชม.' },
    { type: 'range', key: 'brake', label: 'แรงเหยียบเบรก', min: 0, max: 100, step: 10, fmt: v => +v ? v + '%' : 'ไม่เหยียบ' },
    { type: 'seg', key: 'road', label: 'พื้นถนน', options: [['dry', 'แห้ง'], ['wet', 'เปียก'], ['ice', 'น้ำแข็ง']] },
    { type: 'seg', key: 'abs', label: 'ABS', options: [['on', 'ทำงาน'], ['off', 'ปิด']] },
    { type: 'seg', key: 'fault', label: 'อาการเสีย', options: [['none', 'ปกติ'], ['sensor', 'เซนเซอร์เสีย']] }
  ],
  readout: st => { const a = stop({ ...st, abs: 'on', fault: 'none' }), o = stop({ ...st, abs: 'off' }), now = st.abs === 'on' && st.fault === 'none' ? a : o; return { big: [now.toFixed(1) + ' ม.', 'ระยะเบรกเมื่อเหยียบสุด'], rows: [['มี ABS', a.toFixed(1) + ' ม.'], ['ล้อล็อก', o.toFixed(1) + ' ม.'], ['ยังเลี้ยวได้หรือไม่', now === a ? 'ได้' : 'ไม่ได้'], ['ระยะก่อนเหยียบเบรก 1 วินาที', (st.kmh / 3.6).toFixed(1) + ' ม.']], note: st.fault === 'sensor' ? '<b>เซนเซอร์เสียหรือสายขาด</b> ไฟ ABS ติดค้าง ระบบปิดตัวเอง เบรกธรรมดายังใช้ได้แต่ล้อล็อกได้' : 'ระยะหยุดจริงต้องบวกระยะที่รถวิ่งไปก่อนเหยียบเบรกด้วย ภาพช้ากว่าจริงสองเท่า', warn: st.fault !== 'none' || st.abs === 'off' }; },
  quiz: [
    { q: 'ประโยชน์สำคัญที่สุดของ ABS คืออะไร', c: ['รถเร็วขึ้น', 'ยังบังคับทิศได้ขณะเบรกเต็มแรง', 'ประหยัดผ้าเบรก', 'ไม่ต้องเว้นระยะ'], a: 1, why: 'ล้อที่ยังหมุนเลี้ยวได้ ล้อที่ล็อกเลี้ยวไม่ได้' },
    { q: 'เบรกฉุกเฉินในรถมี ABS ต้องทำอย่างไร', c: ['ย้ำแป้นถี่ ๆ', 'เหยียบสุดค้างไว้และบังคับทิศ', 'ปล่อยเบรก', 'ดึงเบรกมือ'], a: 1, why: 'ระบบย้ำให้เองเร็วกว่าคนมาก' },
    { q: 'แป้นเบรกสั่นตอนเบรกแรงบนถนนลื่น แปลว่าอะไร', c: ['เบรกเสีย', 'ABS กำลังทำงาน', 'ยางแบน', 'น้ำมันหมด'], a: 1, why: 'ปั๊มดันน้ำมันกลับมาที่แม่ปั๊ม' },
    { q: 'ไฟ ABS ติดค้าง เบรกยังใช้ได้หรือไม่', c: ['ใช้ไม่ได้เลย', 'ใช้ได้แบบธรรมดา แต่ล้ออาจล็อก', 'แรงขึ้น', 'ใช้ได้เฉพาะล้อหลัง'], a: 1, why: 'กล่องปิดเฉพาะส่วน ABS ให้รีบตรวจเซนเซอร์และสาย' },
    { q: 'วิ่ง 72 กม./ชม. ใช้เวลาตัดสินใจ 1 วินาที รถไปไกลเท่าใดก่อนเริ่มเบรก', c: ['7.2 ม.', '10 ม.', '20 ม.', '72 ม.'], a: 2, why: '72 ÷ 3.6 = 20 เมตรต่อวินาที' }
  ]
};
